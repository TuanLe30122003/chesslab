import UIKit
import WebKit

@MainActor
final class SiteController: NSObject {
    static let shared = SiteController()
    static let publicSite = "https://tuanle30122003.github.io"

    let webView: WKWebView
    private let card = GameCardController.shared
    private var downloads: [ObjectIdentifier: URL] = [:]

    private override init() {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(SiteHandler(), forURLScheme: Site.scheme)
        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        configuration.userContentController.addScriptMessageHandler(
            CardBridge(card: card),
            contentWorld: .page,
            name: "chesslab"
        )
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = .clear
        #if DEBUG
            webView.isInspectable = true
        #endif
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
        card.watchForDismissal()
        let page = card.state.pinned ? card.game?.page : nil
        guard let url = page.flatMap(Site.url(for:)) ?? Site.url(for: "/") else { return }
        webView.load(URLRequest(url: url))
    }

    @objc private func becameActive() {
        if card.unseenPly != nil || !card.state.pinned { tellSite() }
    }

    private func tellSite() {
        let state = card.state
        Task {
            _ = try? await webView.callAsyncJavaScript(
                "window.dispatchEvent(new CustomEvent('chesslab-card', { detail: { pinned, ply } }))",
                arguments: state.reply,
                contentWorld: .page
            )
            card.markSeen()
        }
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
