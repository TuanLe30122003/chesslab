import AppIntents

struct RefreshIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Đọc ảnh chụp màn hình mới"
    static let isDiscoverable = false

    func perform() async throws -> some IntentResult {
        await GameCardController.shared.refresh()
        return .result()
    }
}
