import Foundation

final class PictureInbox: @unchecked Sendable {
    static let shared = PictureInbox(
        folder: URL.applicationSupportDirectory.appending(path: "pictures")
    )
    static let path = "/__picture"
    static let limit = 20

    private let folder: URL
    private let lock = NSLock()
    private var count = 0

    init(folder: URL) {
        self.folder = folder
    }

    var isEmpty: Bool {
        lock.withLock { files().isEmpty }
    }

    func put(_ data: Data) {
        lock.withLock {
            count += 1
            let time = Int(Date().timeIntervalSince1970 * 1000)
            let name = String(format: "%015ld-%05ld", time, count)
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try? data.write(to: folder.appending(path: name), options: .atomic)
            for file in files().dropLast(Self.limit) {
                try? FileManager.default.removeItem(at: file)
            }
        }
    }

    func take() -> Data? {
        lock.withLock {
            for file in files() {
                let data = try? Data(contentsOf: file)
                try? FileManager.default.removeItem(at: file)
                if let data { return data }
            }
            return nil
        }
    }

    private func files() -> [URL] {
        let found = try? FileManager.default.contentsOfDirectory(
            at: folder,
            includingPropertiesForKeys: nil
        )
        return (found ?? []).sorted { $0.lastPathComponent < $1.lastPathComponent }
    }
}
