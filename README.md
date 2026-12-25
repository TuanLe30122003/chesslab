# ChessLab

Bàn làm việc cá nhân để học khai cuộc và phân tích thế cờ.

Dùng thử: https://tuanle30122003.github.io/chesslab/

## Chạy trên máy

Cần Node.js 22 trở lên và PostgreSQL (Postgres.app hoặc Homebrew).

```bash
cp .env.example .env
npm install
npm run db:up
npm run dev
```

Mở http://localhost:3000.

`npm run db:up` tạo một cụm PostgreSQL riêng trong thư mục `.postgres/` ở cổng 5463, không đụng tới PostgreSQL khác trên máy. Nếu thích dùng Docker, chạy `docker compose up -d` rồi `npx prisma migrate deploy`.

Khi cơ sở dữ liệu tắt, bàn cờ, engine và tra cứu khai cuộc vẫn chạy. Chỉ Nghiên cứu, Repertoire và bộ nhớ đệm phân tích cần cơ sở dữ liệu.

## Bản trên GitHub Pages

Cập nhật trang: `npm run deploy:pages`. Lệnh này build bản tĩnh trên máy rồi đẩy vào nhánh `gh-pages`.

[pages.yml](.github/workflows/pages.yml) làm việc đó bằng GitHub Actions. Muốn dùng, vào Settings → Pages và đổi Source sang GitHub Actions.

| | Trên máy | GitHub Pages |
| --- | --- | --- |
| Nghiên cứu, Repertoire | PostgreSQL | `localStorage` của trình duyệt, không đồng bộ giữa các máy |
| Bộ nhớ đệm phân tích | PostgreSQL | Chỉ trong lúc mở trang |
| Dùng khi không có mạng | Không cần mạng, nhưng phải bật máy chủ | Có, sau lần mở đầu tiên |
| Stockfish đa luồng | Header của máy chủ | Lần đầu dùng 1 luồng; service worker thêm header nên từ lần tải sau có đa luồng |

### Cài như app và dùng offline

- iPhone, iPad: mở bằng Safari, bấm ••• rồi Chia sẻ, kéo bảng lên và chọn Thêm vào Màn hình chính. App có chỗ lưu riêng với Safari, nên nghiên cứu tạo trong Safari không tự chuyển sang.
- Android, máy tính: bấm "Cài ChessLab" ở trang Tổng quan khi trình duyệt hỗ trợ.

[worker.js](scripts/pages/worker.js) lưu sẵn các trang chính, dữ liệu khai cuộc và engine Lite (khoảng 3,5 MB). 164 bài viết khai cuộc (khoảng 6 MB) tự tải trong app đã cài, hoặc tải bằng nút ở Tổng quan. Engine đầy đủ được giữ lại sau lần dùng đầu tiên.

Có mạng thì trang luôn lấy bản mới nhất. [offline-files.mjs](scripts/offline-files.mjs) ghi danh sách file và mã phiên bản lúc build; bản lưu cũ bị xóa khi mọi cửa sổ đang mở đã đóng.

Thử bản tĩnh trên máy: `npm run build:pages` rồi `npm run preview:pages`, mở http://localhost:3200/chesslab/. Biến `BASE_PATH` đổi đường dẫn gốc.

## Các trang

| Trang | Dùng để |
| --- | --- |
| Tổng quan | Gõ nước đi để tìm nhanh, mở lại việc đang làm |
| Khai cuộc | Tìm theo tên (Anh hoặc Việt), ECO, nước đi, FEN, PGN; duyệt cây khai cuộc |
| Chi tiết khai cuộc | Mục tiêu khai cuộc, kế hoạch trung cuộc cho từng bên, hướng dẫn tàn cuộc |
| Phân tích | Đi cho cả hai bên, Stockfish chấm từng nước; tab Top 5 liệt kê 5 nước tốt nhất của thế cờ đang xem |
| Nghiên cứu | Cây nhiều nhánh, ghi chú, mũi tên, tự lưu |
| Repertoire | Khai cuộc của bạn theo màu quân, tiến độ học, nước cần nhớ |

## Chỉnh Stockfish theo Elo

Trong Phân tích và Nghiên cứu, mở Cài đặt engine và chọn "Sức cờ" từ 1320 đến 3190, hoặc Tối đa (mặc định). Mũi tên tím trên bàn cờ là nước mà Stockfish chọn ở mức đó, "Chọn lại" cho một nước khác cùng mức. Điểm số, Top 5 và lời chấm luôn tính ở sức mạnh đầy đủ. Đây là Elo của Stockfish, không khớp hẳn với Chess.com hay Lichess.

## Dùng trên điện thoại

Bàn cờ đứng yên, các tab nằm trong tấm bên dưới và cuộn riêng. Kéo tấm lên (hoặc chạm tay nắm) thì bàn cờ thu nhỏ để đọc được nhiều hơn, kéo xuống thì trở lại. Xoay ngang thì bàn cờ nằm bên trái, tab bên phải. Để vẽ mũi tên hoặc tô ô bằng ngón tay, mở tab Ghi chú và bật Vẽ.

## Đọc bàn cờ từ ảnh chụp màn hình

Chụp màn hình một bàn cờ 2D (Chess.com, Lichess, video, sách điện tử), ChessLab dựng lại thế cờ, ghi các nước vừa đi và phân tích ngay. Việc đọc ảnh chạy trên máy của bạn, ảnh không gửi đi đâu.

- **App iPhone:** chụp màn hình trong lúc chơi rồi mở ChessLab. App tự tìm ảnh chụp màn hình mới có bàn cờ, theo đúng thứ tự chụp. Lần đầu iOS hỏi quyền xem ảnh, chọn "Cho phép truy cập đầy đủ" để app thấy được ảnh mới. App chỉ xem ảnh chụp màn hình, tối đa 20 ảnh trong 6 giờ gần nhất, và bỏ qua ảnh chụp chính ChessLab khi đang mở.
- **Trên web:** dán ảnh (⌘V) ở bất kỳ trang nào, hoặc mở Nhập rồi bấm "Đọc từ ảnh".
- **Phím tắt (iOS 26 trở lên):** hành động "Đọc bàn cờ từ ảnh" nhận một ảnh và mở thế cờ. Nếu đang ghim ván ở Phân tích thì hành động này chỉ cập nhật thẻ, không mở app. Trên iOS 27 có thể gắn vào mục tự động hóa khi ảnh chụp màn hình được lưu.

Nước đi được suy ra bằng cách tìm chuỗi nước hợp lệ ngắn nhất từ ván đang mở (hoặc từ thế ban đầu, hoặc từ sách khai cuộc) tới thế cờ trong ảnh. Chụp sau mỗi lượt thì ván được ghi đủ. Hai ảnh cách nhau từ 4 nước trở lên thì thế cờ vẫn đúng nhưng thứ tự nước có thể khác, và cách quá xa thì app mở riêng thế cờ đó. Khi đó lượt đi lấy từ nước chiếu hoặc hai ô tô màu, không có thì app hỏi, còn quyền nhập thành được coi là còn nếu vua và xe đứng ở ô ban đầu. Ô nào đọc chưa chắc sẽ được tô xanh để bạn sửa. Ảnh chụp bàn cờ thật không được hỗ trợ.

Mạng nhận dạng quân (`src/lib/vision/pieces.json`, 85 KB) được huấn luyện từ hình quân của react-chessboard, Lucide và ba font hệ thống của macOS. Huấn luyện lại mất khoảng 7 phút, cần Python có numpy và Pillow:

```bash
node scripts/vision/render-pieces.mjs /tmp/chess-pieces
python3 scripts/vision/train.py /tmp/chess-pieces --output src/lib/vision/pieces.json
```

## Ghim ván cờ trên điện thoại

Nút "Ghim ván cờ" ở Phân tích và Nghiên cứu (chỉ hiện trên máy cảm ứng) đưa ván cờ lên thẻ đang phát của hệ thống. Trên iPhone, thẻ nằm ở Trung tâm thông báo, Trung tâm điều khiển, màn hình khóa và Dynamic Island.

- Thẻ có ảnh bàn cờ, nước vừa đi, điểm engine và các nước gần nhất. Thanh thời gian là số nước: 0:04 nghĩa là đang ở nước thứ 4.
- Nút lùi và tiến của thẻ đi lùi, đi tiến một nước.
- Thẻ tồn tại nhờ một đoạn âm thanh im lặng, nên nhạc từ app khác sẽ dừng. Trong [app iOS](#app-ios), nút này dùng Live Activity và không đụng tới nhạc.
- Âm thanh nằm trong một iframe ẩn. Dừng phát hay xóa nội dung thì iOS vẫn giữ một thẻ trống, chỉ khi gỡ iframe thẻ mới biến mất.

Mã nằm ở `src/lib/live-card` và [live-card-button.tsx](src/components/workbench/live-card-button.tsx).

## App iOS

[ios/ChessLab.xcodeproj](ios/ChessLab.xcodeproj) là app iPhone (iOS 17 trở lên) mang sẵn bản tĩnh của trang web, nên chạy được khi không có mạng. "Ghim ván cờ" trong app tạo một Live Activity: bàn cờ, thanh đánh giá, nước vừa đi, nước tốt nhất tiếp theo (kèm mũi tên), khai cuộc và nút lùi, tiến trên màn hình khóa, Trung tâm thông báo và Dynamic Island. Bấm nút trên thẻ thì bàn cờ trong app đi theo, kể cả khi app đã tắt.

Thẻ của ván ở Phân tích có thêm nút ↻: app chạy trong nền, đọc các ảnh chụp màn hình mới, ghi nước đi rồi cập nhật thẻ mà không cần mở app. iOS không cho app tự chạy khi có ảnh mới, nên phải bấm nút, hoặc gắn hành động "Đọc bàn cờ từ ảnh" vào mục tự động hóa của Phím tắt. Rời app khi đang đọc ảnh hay phân tích dở thì app làm nốt trong nền rồi mới cập nhật thẻ.

### Cài lên iPhone

1. Chạy `npm run build:pages`. App lấy nội dung từ `out/`.
2. Mở `ios/ChessLab.xcodeproj` bằng Xcode. Vào Xcode → Settings → Accounts và đăng nhập Apple ID nếu chưa có.
3. Chọn project ChessLab, mở Signing & Capabilities, chọn Team cho cả hai target ChessLab và ChessLabCard.
4. Nếu Xcode báo bundle ID đã có người dùng, đổi `io.github.tuanle30122003.chesslab` thành tên khác. ID của ChessLabCard phải là ID của app cộng thêm `.card`.
5. Cắm iPhone, chọn nó ở thanh trên cùng rồi bấm Run. Lần đầu, iPhone yêu cầu bật Chế độ nhà phát triển (Cài đặt → Quyền riêng tư & Bảo mật) và tin cậy chứng chỉ (Cài đặt → Cài đặt chung → Quản lý VPN & Thiết bị).
6. Ghim ván đầu tiên, kéo Trung tâm thông báo xuống và bấm Cho phép.

Apple ID miễn phí ký được app trong 7 ngày, hết hạn thì bấm Run lại. TestFlight cần tài khoản Apple Developer trả phí.

### Khác với bản web

- Engine chạy một luồng bằng Stockfish Lite, vì trang mở trong app không có `SharedArrayBuffer`. Hai bản đa luồng không được đóng gói.
- Nghiên cứu và Repertoire nằm trong app, không chung với Safari hay bản cài từ Safari.
- iOS tự kết thúc Live Activity sau khoảng 8 giờ, và khi cài lại app. Khi đó cần ghim lại.
- Trang web đổi thì chạy lại `npm run build:pages` và cài lại app.

### Cấu trúc

- `ios/App`: vỏ app. [SiteHandler.swift](ios/App/SiteHandler.swift) phục vụ file trong app qua `chesslab://`, [CardBridge.swift](ios/App/CardBridge.swift) nhận tin từ trang web.
- `ios/Card`: giao diện Live Activity. `ios/Shared`: ván đang ghim và phần điều khiển thẻ.
- [native-app.ts](src/lib/native-app.ts), [native-card-button.tsx](src/components/workbench/native-card-button.tsx): phía trang web. [catch-up.ts](src/lib/catch-up.ts): việc app gọi khi chạy trong nền.

## Phím tắt trên bàn cờ

| Phím | Tác dụng |
| --- | --- |
| ← → | Lùi, tiến một nước |
| ↑ ↓ | Chuyển giữa các nhánh cùng cấp |
| Home, End | Về đầu, đến cuối |
| F | Lật bàn |
| M | Về biến thể chính |
| ⌘Z, ⇧⌘Z | Hoàn tác, làm lại |
| Kéo chuột phải | Vẽ mũi tên (giữ Shift, Alt để đổi màu) |
| Bấm chuột phải | Tô ô |

## Lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy khi phát triển |
| `npm run build` rồi `npm start` | Chạy bản tối ưu, mượt hơn |
| `npm test` | Unit test |
| `npm run test:e2e` | Test trên Chrome, cần `npm run build` và `npm run db:up` trước; dùng cơ sở dữ liệu riêng `chesslab_test` |
| `npm run build:pages`, `npm run preview:pages` | Build và xem bản tĩnh cho GitHub Pages |
| `npm run deploy:pages` | Build bản tĩnh và cập nhật trang trên GitHub Pages |
| `npm run test:e2e:pages` | Test bản tĩnh trên Chrome, cần `npm run build:pages` trước; đặt `SITE_URL` để test trang trên mạng |
| `npm run test:ios` | Test app iOS trên Simulator iPhone 17 Pro, cần `npm run build:pages` trước |
| `npm run typecheck`, `npm run lint` | Kiểm tra mã |
| `npm run db:up`, `db:down`, `db:status` | Bật, tắt, xem trạng thái PostgreSQL |
| `npm run db:migrate` | Tạo migration sau khi sửa schema |
| `npm run openings:build` | Tạo lại `public/data/openings.json` |

## Cách chấm nước đi

Điểm engine được đổi sang cơ hội thắng theo đường cong của Lichess, rồi so trước và sau nước đi, tính theo bên vừa đi. Mất từ 0,1 là thiếu chính xác, 0,2 là sai lầm, 0,3 là sai lầm nghiêm trọng (thang từ -1 đến 1). Vì vậy mất một tốt khi thế cân bằng bị trừ nặng hơn khi đã thắng rõ.

## Kiến trúc

- `src/lib/chess`, `src/lib/analysis`: luật chơi, cây biến thể, PGN. Không phụ thuộc React.
- `src/lib/engine`: một Web Worker Stockfish duy nhất và bộ lập lịch. Đổi thế cờ thì việc cũ bị dừng; kết quả được nhớ theo thế cờ ở bộ nhớ và PostgreSQL.
- `src/lib/openings`, `src/data/guides`: dữ liệu khai cuộc và nội dung chiến lược.
- `src/library`: lớp lưu trữ mà giao diện gọi tới. `index.ts` và `views.tsx` dùng PostgreSQL; bản tĩnh thay bằng `src/library/browser` qua `resolveAlias` trong `next.config.ts`.
- `src/server`, `src/app/api`, `prisma`: lưu trữ trên PostgreSQL. File `*.server.ts(x)` chỉ có trong bản chạy trên máy, `*.static.tsx` chỉ có trong bản tĩnh.

Dữ liệu khai cuộc là file tĩnh, không nằm trong PostgreSQL: nó không đổi, nhỏ (136 KB nén) và cần tra tức thì khi gõ. Cơ sở dữ liệu chỉ giữ thứ bạn tạo ra. Mỗi thế cờ được nhận diện bằng 4 trường đầu của FEN, nên cùng một thế đến từ hai thứ tự nước đi khác nhau vẫn dùng chung kết quả phân tích.

## Nguồn và giấy phép

- Tên khai cuộc và ECO: bộ dữ liệu [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0), lấy qua gói `chess-openings-graph` (MIT). Bộ này không có số ván hay tỷ lệ thắng, nên ứng dụng ghi rõ là chưa có thống kê.
- Engine: [Stockfish](https://github.com/nmrugg/stockfish.js), GPL-3.0. Trang tĩnh phân phối engine kèm giấy phép tại `engine/COPYING.txt` và link tới mã nguồn trong cài đặt engine.
- Nội dung chiến lược được biên soạn cho dự án từ lý thuyết khai cuộc phổ thông, chưa trích dẫn từng nguồn.
