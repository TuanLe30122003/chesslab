import Foundation
import Testing
@testable import ChessLab

struct SiteTests {
    private func file(_ page: String) throws -> URL? {
        Site.bundled.file(for: try #require(Site.url(for: page)))
    }

    @Test(arguments: ["/", "/analysis", "/analysis/", "/openings", "/study?id=1"])
    func opensPages(page: String) throws {
        #expect(try file(page)?.lastPathComponent == "index.html")
    }

    @Test func servesTheSmallEngineOnly() throws {
        #expect(try file("/engine/stockfish-19-lite-single.js") != nil)
        #expect(try file("/engine/stockfish-19-lite-single.wasm") != nil)
        #expect(try file("/engine/stockfish-19-lite.wasm") == nil)
        #expect(try file("/engine/stockfish-19.wasm") == nil)
    }

    @Test(arguments: [
        "chesslab://app/chesslab/missing.png",
        "chesslab://app/chesslab/../Info.plist",
        "chesslab://app/chesslab/%2e%2e/Info.plist",
        "chesslab://app/elsewhere/index.html",
        "chesslab://app/chesslabs/index.html",
    ])
    func refusesEverythingElse(address: String) throws {
        #expect(Site.bundled.file(for: try #require(URL(string: address))) == nil)
    }

    @Test func staysInsideItsOwnFolder() throws {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        for name in ["site", "site-old"] {
            let part = folder.appending(path: name)
            try FileManager.default.createDirectory(at: part, withIntermediateDirectories: true)
            try Data().write(to: part.appending(path: "page.html"))
        }
        let site = Site(root: folder.appending(path: "site"))
        let inside = try #require(URL(string: "chesslab://app/chesslab/page.html"))
        let outside = try #require(URL(string: "chesslab://app/chesslab/%2e%2e/site-old/page.html"))
        #expect(site.file(for: inside) != nil)
        #expect(site.file(for: outside) == nil)
    }

    @Test(arguments: [
        ("a.js", "text/javascript; charset=utf-8"),
        ("a.wasm", "application/wasm"),
        ("a.woff2", "font/woff2"),
        ("a.svg", "image/svg+xml"),
        ("a.unknown", "application/octet-stream"),
    ])
    func namesContentTypes(name: String, type: String) {
        #expect(Site.contentType(of: URL(filePath: "/\(name)")) == type)
    }
}
