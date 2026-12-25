import SwiftUI

@main
struct ChessLabApp: App {
    var body: some Scene {
        WindowGroup {
            SiteView()
                .ignoresSafeArea(edges: .bottom)
                .background(Color(red: 0.071, green: 0.075, blue: 0.063))
                .preferredColorScheme(.dark)
        }
    }
}

struct SiteView: UIViewRepresentable {
    func makeUIView(context: Context) -> UIView {
        SiteController.shared.start()
        return SiteController.shared.webView
    }

    func updateUIView(_ view: UIView, context: Context) {}
}
