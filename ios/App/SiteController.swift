import UIKit
import WebKit

@MainActor
final class SiteController: NSObject {
    static let shared = SiteController()
    static let publicSite = "https://tuanle30122003.github.io"
    static let backgroundTime = Duration.seconds(25)
    static let finishingTime = Duration.seconds(20)

    let view = UIView()
    private(set) var webView: WKWebView
    private let card = GameCardController.shared
    private var downloads: [ObjectIdentifier: URL] = [:]
    private var wasAway = true
    private var isFinishing = false

    private override init() {
        webView = Self.makeWebView()
        super.init()
        adopt(webView)
    }

    private static func makeWebView() -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(SiteHandler(), forURLScheme: Site.scheme)
        configuration.userContentController.addScriptMessageHandler(
            CardBridge(card: .shared),
            contentWorld: .page,
            name: "chesslab"
        )
        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = .clear
        #if DEBUG
            webView.isInspectable = true
        #endif
        return webView
    }

    private func adopt(_ webView: WKWebView) {
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.frame = view.bounds
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(webView)
    }

    private func openPinnedPage() {
        let page = card.state.pinned ? card.game?.page : nil
        guard let url = page.flatMap(Site.url(for:)) ?? Site.url(for: "/") else { return }
        webView.load(URLRequest(url: url))
    }

    private func startOver() {
        let old = webView
        webView = Self.makeWebView()
        adopt(webView)
        old.navigationDelegate = nil
        old.uiDelegate = nil
        old.removeFromSuperview()
        openPinnedPage()
    }

    func start() {
        guard webView.url == nil else { return }
        card.onChange = { [weak self] _ in
            guard UIApplication.shared.applicationState == .active else { return }
            self?.tellSite()
        }
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(becameActive),
            name: UIApplication.didBecomeActiveNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(wentAway),
            name: UIApplication.didEnterBackgroundNotification,
            object: nil
        )
        card.watchForDismissal()
        openPinnedPage()
    }

    @objc private func becameActive() {
        if card.unseenPly != nil || !card.state.pinned { tellSite() }
        tellAboutPicture()
        guard wasAway else { return }
        wasAway = false
        Task {
            await ScreenshotWatch.shared.collect(into: .shared)
            tellAboutPicture()
        }
    }

    @objc private func wentAway() {
        wasAway = true
        ScreenshotWatch.shared.appLeft()
        guard card.state.pinned else { return }
        isFinishing = true
        Task {
            _ = await Self.within(Self.finishingTime) { await self.catchUp() }
            isFinishing = false
        }
    }

    func readNewScreenshots() async -> CatchUp {
        guard ScreenshotWatch.shared.isAllowed else { return .failed }
        return await Self.within(Self.backgroundTime) {
            await ScreenshotWatch.shared.collect(into: .shared)
            if self.hasSlept { self.startOver() }
            return await self.catchUp()
        }
    }

    private var hasSlept: Bool {
        guard webView.url != nil, UIApplication.shared.applicationState == .background else { return false }
        return !isFinishing
    }

    static func within(
        _ limit: Duration,
        _ work: @escaping @MainActor () async -> CatchUp
    ) async -> CatchUp {
        await withCheckedContinuation { continuation in
            var waiting = true
            let answer = { (outcome: CatchUp) in
                guard waiting else { return }
                waiting = false
                continuation.resume(returning: outcome)
            }
            Task { answer(await work()) }
            Task {
                try? await Task.sleep(for: limit)
                answer(.failed)
            }
        }
    }

    func catchUp() async -> CatchUp {
        start()
        let application = UIApplication.shared
        var hold = UIBackgroundTaskIdentifier.invalid
        let release = {
            application.endBackgroundTask(hold)
            hold = .invalid
        }
        hold = application.beginBackgroundTask(withName: "catch-up") { release() }
        defer { release() }
        guard await siteIsReady() else { return .failed }
        if card.unseenPly != nil { await showCardOnSite() }
        let outcome = try? await webView.callAsyncJavaScript(
            "return await window.chesslabCatchUp()",
            contentWorld: .page
        )
        return (outcome as? String).flatMap(CatchUp.init) ?? .failed
    }

    private func siteIsReady() async -> Bool {
        for _ in 0..<100 {
            let kind = try? await webView.evaluateJavaScript("typeof window.chesslabCatchUp")
            if kind as? String == "function" { return true }
            try? await Task.sleep(for: .milliseconds(100))
        }
        return false
    }

    private func tellSite() {
        Task { await showCardOnSite() }
    }

    private func showCardOnSite() async {
        _ = try? await webView.callAsyncJavaScript(
            "window.dispatchEvent(new CustomEvent('chesslab-card', { detail: { pinned, ply } }))",
            arguments: card.state.reply,
            contentWorld: .page
        )
        card.markSeen()
    }

    func tellAboutPicture() {
        guard webView.url != nil, !PictureInbox.shared.isEmpty else { return }
        webView.evaluateJavaScript("window.dispatchEvent(new Event('chesslab-picture'))")
    }

    private func openOutside(_ url: URL) {
        if url.scheme == Site.scheme {
            let query = url.query().map { "?\($0)" } ?? ""
            guard let page = URL(string: Self.publicSite + url.path() + query) else { return }
            UIApplication.shared.open(page)
        } else if ["http", "https"].contains(url.scheme) {
            UIApplication.shared.open(url)
        }
    }
}

extension CardState {
    var reply: [String: Any] {
        ["pinned": pinned, "ply": ply.map { $0 as Any } ?? NSNull()]
    }
}

extension SiteController: WKNavigationDelegate {
    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction
    ) async -> WKNavigationActionPolicy {
        if action.shouldPerformDownload { return .download }
        guard let url = action.request.url else { return .cancel }
        if [Site.scheme, "about", "blob"].contains(url.scheme) { return .allow }
        openOutside(url)
        return .cancel
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

extension SiteController: WKUIDelegate {
    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for action: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = action.request.url { openOutside(url) }
        return nil
    }
}

extension SiteController: WKDownloadDelegate {
    func download(
        _ download: WKDownload,
        decideDestinationUsing response: URLResponse,
        suggestedFilename: String
    ) async -> URL? {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appending(path: suggestedFilename)
        downloads[ObjectIdentifier(download)] = file
        return file
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = webView
        webView.window?.rootViewController?.present(sheet, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
        downloads.removeValue(forKey: ObjectIdentifier(download))
    }
}
