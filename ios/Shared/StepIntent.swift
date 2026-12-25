import AppIntents

struct StepIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Đi lùi hoặc tiến một nước"
    static let isDiscoverable = false

    @Parameter(title: "Số nước")
    var offset: Int

    init() {}

    init(offset: Int) {
        self.offset = offset
    }

    func perform() async throws -> some IntentResult {
        await GameCardController.shared.step(offset)
        return .result()
    }
}
