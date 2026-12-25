import SwiftUI

@main
struct ChessLabApp: App {
    init() {
        GameCardController.shared.onRefresh = { await SiteController.shared.readNewScreenshots() }
    }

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
        return SiteController.shared.view
    }

    func updateUIView(_ view: UIView, context: Context) {}
}
