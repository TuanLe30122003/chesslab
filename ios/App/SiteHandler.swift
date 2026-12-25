import Foundation
import UniformTypeIdentifiers
import WebKit

struct Site {
    static let scheme = "chesslab"
    static let basePath = "/chesslab"

    let root: URL

    static let bundled = Site(root: Bundle.main.resourceURL!.appending(path: "site"))

    static func url(for page: String) -> URL? {
        guard page.hasPrefix("/") else { return nil }
        return URL(string: "\(scheme)://app\(basePath)\(page)")
    }

    func file(for url: URL) -> URL? {
        let path = url.path(percentEncoded: false)
        guard path == Self.basePath || path.hasPrefix(Self.basePath + "/") else { return nil }
        let found = root.appending(path: String(path.dropFirst(Self.basePath.count))).standardizedFileURL
        guard found.pathComponents.starts(with: root.standardizedFileURL.pathComponents) else { return nil }
        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: found.path(percentEncoded: false), isDirectory: &isDirectory) else {
            return nil
        }
        guard isDirectory.boolValue else { return found }
        let index = found.appending(path: "index.html")
        return FileManager.default.fileExists(atPath: index.path(percentEncoded: false)) ? index : nil
    }

    static func contentType(of file: URL) -> String {
        switch file.pathExtension {
        case "js": "text/javascript; charset=utf-8"
        case "html": "text/html; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "json": "application/json; charset=utf-8"
        case "txt": "text/plain; charset=utf-8"
        case "wasm": "application/wasm"
        case "woff2": "font/woff2"
        case "webmanifest": "application/manifest+json"
        default: UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}

final class SiteHandler: NSObject, WKURLSchemeHandler {
    private let site: Site
    private let inbox: PictureInbox

    init(site: Site = .bundled, inbox: PictureInbox = .shared) {
        self.site = site
        self.inbox = inbox
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        if url.path() == Site.basePath + PictureInbox.path {
            answerWithPicture(task, url)
            return
        }
        let found = site.file(for: url)
        let file = found ?? site.root.appending(path: "404.html")
        do {
            let data = try Data(contentsOf: file, options: .mappedIfSafe)
            let response = HTTPURLResponse(
                url: url,
                statusCode: found == nil ? 404 : 200,
                httpVersion: "HTTP/1.1",
                headerFields: [
                    "Content-Type": Site.contentType(of: file),
                    "Content-Length": String(data.count),
                ]
            )!
            task.didReceive(response)
            task.didReceive(data)
            task.didFinish()
        } catch {
            task.didFailWithError(error)
        }
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

    private func answerWithPicture(_ task: any WKURLSchemeTask, _ url: URL) {
        let picture = inbox.take()
        let response = HTTPURLResponse(
            url: url,
            statusCode: picture == nil ? 204 : 200,
            httpVersion: "HTTP/1.1",
            headerFields: ["Content-Type": "image/png", "Cache-Control": "no-store"]
        )!
        task.didReceive(response)
        if let picture { task.didReceive(picture) }
        task.didFinish()
    }
}
