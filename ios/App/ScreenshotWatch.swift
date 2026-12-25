import Photos

final class ScreenshotWatch: Sendable {
    static let shared = ScreenshotWatch()
    static let longestWait: TimeInterval = 6 * 60 * 60

    private let seenKey = "screenshots-seen"

    static func start(seen: Date?, now: Date) -> Date {
        max(seen ?? .distantPast, now.addingTimeInterval(-longestWait))
    }

    func markSeen(until date: Date = .now) {
        UserDefaults.standard.set(date, forKey: seenKey)
    }

    func appLeft() {
        if isAllowed { markSeen() }
    }

    var isAllowed: Bool {
        Self.allows(PHPhotoLibrary.authorizationStatus(for: .readWrite))
    }

    func collect(into inbox: PictureInbox) async {
        guard await mayLook() else { return }
        let seen = UserDefaults.standard.object(forKey: seenKey) as? Date
        for screenshot in screenshots(after: Self.start(seen: seen, now: .now)) {
            if let data = await data(of: screenshot), BoardFinder(data: data)?.hasBoard() == true {
                inbox.put(data)
            }
            if let date = screenshot.creationDate { markSeen(until: date) }
        }
    }

    private func mayLook() async -> Bool {
        var status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        if status == .notDetermined {
            status = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
        }
        return Self.allows(status)
    }

    private static func allows(_ status: PHAuthorizationStatus) -> Bool {
        status == .authorized || status == .limited
    }

    private func screenshots(after date: Date) -> [PHAsset] {
        let options = PHFetchOptions()
        options.predicate = NSPredicate(
            format: "(mediaSubtypes & %d) != 0 AND creationDate > %@",
            PHAssetMediaSubtype.photoScreenshot.rawValue,
            date as NSDate
        )
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        options.fetchLimit = PictureInbox.limit
        let found = PHAsset.fetchAssets(with: .image, options: options)
        return found.objects(at: IndexSet(0..<found.count)).reversed()
    }

    private func data(of screenshot: PHAsset) async -> Data? {
        let options = PHImageRequestOptions()
        options.isNetworkAccessAllowed = false
        options.deliveryMode = .highQualityFormat
        return await withCheckedContinuation { continuation in
            PHImageManager.default().requestImageDataAndOrientation(
                for: screenshot,
                options: options
            ) { data, _, _, _ in
                continuation.resume(returning: data)
            }
        }
    }
}
