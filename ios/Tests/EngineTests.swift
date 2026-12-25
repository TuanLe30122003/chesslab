import Foundation
import Testing
import WebKit
@testable import ChessLab

@MainActor
struct EngineTests {
    @Test(.timeLimit(.minutes(1)))
    func stockfishAnswersInsideTheApp() async throws {
        let web = SiteController.shared.webView
        web.load(URLRequest(url: try #require(Site.url(for: "/analysis/"))))
        let script = """
        return JSON.stringify([
          location.pathname.includes('/analysis') && /Độ sâu 18\\/18/.test(document.body.innerText),
          globalThis.crossOriginIsolated === true,
          document.body.innerText.includes('Engine gặp lỗi'),
        ]);
        """
        var latest = ""
        while latest != "[true,false,false]" {
            try await Task.sleep(for: .milliseconds(300))
            latest = (try? await web.callAsyncJavaScript(script, contentWorld: .page)) as? String ?? ""
        }
        #expect(latest == "[true,false,false]")
    }
}
