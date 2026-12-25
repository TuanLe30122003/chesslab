import AppIntents
import UniformTypeIdentifiers

@available(iOS 26, *)
struct ReadBoardIntent: AppIntent {
    static let title: LocalizedStringResource = "Đọc bàn cờ từ ảnh"
    static let description = IntentDescription(
        "Tìm bàn cờ trong ảnh rồi mở thế cờ đó trong Phân tích. Đang ghim ván thì chỉ cập nhật thẻ. Ảnh không có bàn cờ thì bỏ qua."
    )
    static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]

    static var parameterSummary: some ParameterSummary {
        Summary("Đọc bàn cờ từ \(\.$picture)")
    }

    @Parameter(
        title: "Ảnh",
        supportedContentTypes: [.image],
        inputConnectionBehavior: .connectToPreviousIntentResult
    )
    var picture: IntentFile

    func perform() async throws -> some IntentResult {
        let data = picture.data
        guard BoardFinder(data: data)?.hasBoard() == true else { return .result() }
        PictureInbox.shared.put(data)
        ScreenshotWatch.shared.markSeen()
        if await GameCardController.shared.takesPictures {
            await GameCardController.shared.refresh()
            return .result()
        }
        try? await continueInForeground(alwaysConfirm: false)
        await SiteController.shared.tellAboutPicture()
        return .result()
    }
}
