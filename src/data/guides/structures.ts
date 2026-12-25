import type { PawnStructure, StructureId } from "@/lib/openings/types";

export const STRUCTURES: Record<StructureId, PawnStructure> = {
  "symmetric-center": {
    id: "symmetric-center",
    name: "Trung tâm đối xứng, cột e mở",
    example: "e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O",
    description:
      "Hai bên có tốt d đối đầu và cột e mở hoàn toàn. Không bên nào có điểm yếu sẵn, nên ưu thế đến từ tốc độ phát triển và việc chiếm cột e.",
    keySquares: [
      "e4 và e5 là hai tiền đồn tự nhiên cho Mã, vì được tốt d4 hoặc d5 bảo vệ.",
      "Cột e: bên nào đưa Xe lên trước và giữ được sẽ quyết định nhịp trao đổi.",
    ],
    strongPieces: ["Mã đứng vững ở e5 (Trắng) hoặc e4 (Đen).", "Xe trên cột e."],
    weakPieces: ["Tượng c8 hoặc c1 nếu bị chính quân mình chặn quá lâu."],
    exchanges: [
      "Đổi hết Xe trên cột e gần như đưa ván cờ về hòa. Muốn thắng thì tránh đổi sớm.",
      "Nên đổi con Mã tiền đồn của đối phương khi còn đủ quân để chiếm lại ô đó.",
    ],
    endgame: {
      types: ["Tàn cuộc Tượng và Mã với tốt đối xứng", "Tàn cuộc Xe trên cột e"],
      goodStructure:
        "Giữ tốt d và c linh hoạt. Đẩy c4 (hoặc c5) để tạo mất cân bằng, đổi lại phải chấp nhận tốt d cô lập.",
      king: "Vua vào trung tâm sớm vì ít tốt thông, d3 hoặc d6 là điểm dừng an toàn.",
      conversion:
        "Thế đối xứng khó thắng. Cần tạo thêm điểm yếu thứ hai ở cánh kia rồi mới đột phá.",
      principles: [
        "Bên có quân hoạt động hơn nên giữ lại một cặp Xe.",
        "Đẩy tốt cánh vua chỉ khi Vua đối phương không kịp xâm nhập.",
      ],
      mistakes: [
        "Đổi quân tự động khi đang có thế chủ động hơn.",
        "Để tốt cùng màu ô với Tượng của mình.",
      ],
    },
  },
  spanish: {
    id: "spanish",
    name: "Trung tâm Tây Ban Nha",
    example:
      "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4",
    description:
      "Trắng dựng c3, d4, e4 đối đầu với d6, e5 của Đen. Trung tâm còn căng, và cả ván xoay quanh việc Trắng đóng bằng d5, mở bằng dxe5 hay tiếp tục giữ.",
    keySquares: [
      "f5: ô đến quan trọng nhất của Mã Trắng, thường theo đường d2, f1, g3.",
      "d5 và d4: bên nào khiến đối phương phải giải tỏa trung tâm trước sẽ được chọn cấu trúc.",
      "c4 và a4: nơi Đen tìm phản công ở cánh hậu.",
    ],
    strongPieces: [
      "Tượng c2 của Trắng sau khi trung tâm mở.",
      "Mã Trắng ở f5 hoặc g3.",
      "Mã Đen ở c4 khi Trắng không đuổi được.",
    ],
    weakPieces: [
      "Mã Đen ở a5 nếu không có đường quay lại.",
      "Tượng c2 của Trắng khi trung tâm bị khóa bằng d5.",
    ],
    exchanges: [
      "Trắng giữ Tượng ô trắng vì nó hỗ trợ tấn công cánh vua.",
      "Đen muốn đổi một cặp quân nhẹ để bớt chật.",
      "Khi trung tâm khóa, Đen nên đổi Tượng ô đen bị chặn sau tốt d6.",
    ],
    endgame: {
      types: [
        "Tàn cuộc Xe và quân nhẹ sau khi cột a hoặc c mở",
        "Tàn cuộc Mã chống Tượng với chuỗi tốt khóa",
      ],
      goodStructure:
        "Trắng giữ c3 và e4 chắc, Đen giữ được cặp tốt c5 và d6 không bị tách. Tốt b5 dễ thành mục tiêu sau a4.",
      king: "Vua Trắng đi e3 rồi d3, Vua Đen đi e7 để giữ d6.",
      conversion:
        "Mở cột a bằng a4 đúng lúc, chiếm cột rồi ép vào tốt b5 và d6.",
      principles: [
        "Trung tâm khóa thì Mã thường tốt hơn Tượng.",
        "Có nhiều không gian hơn thì tránh đổi quân.",
      ],
      mistakes: [
        "Trắng đẩy d5 quá sớm làm Tượng c2 mất tầm.",
        "Đen đẩy c4 mà không kiểm soát được d4.",
      ],
    },
  },
  italian: {
    id: "italian",
    name: "Trung tâm Ý chậm (d3 và e4)",
    example: "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O",
    description:
      "Hai bên giữ e4, d3 và e5, d6. Trung tâm chưa mở nên cả hai có thời gian điều Mã, rồi mới chọn thời điểm đẩy d4 hoặc d5.",
    keySquares: [
      "d5 và d4: nước đẩy tốt d là cách phá trung tâm chính của cả hai bên.",
      "f5 và f4: ô đến của Mã qua d2, f1, g3 hoặc e7, g6.",
    ],
    strongPieces: ["Tượng c4 (hoặc b3) nhắm f7.", "Mã ở f5 hoặc f4."],
    weakPieces: ["Tượng c1 của Trắng khi Mã còn đứng ở d2."],
    exchanges: [
      "Đổi Tượng ô đen bằng Be3 mở cột f cho Trắng nếu Đen ăn e3.",
      "Bên bị tấn công nên đổi quân nhẹ của đối phương đang nhắm vào cánh vua.",
    ],
    endgame: {
      types: ["Tàn cuộc nhiều quân nhẹ", "Tàn cuộc Xe sau khi cột d mở"],
      goodStructure:
        "Cấu trúc gần đối xứng. Bên nào còn tốt c và d linh hoạt hơn sẽ dễ tạo tốt thông.",
      king: "Vua đi f8, e7 hoặc f1, e2 khi đã đổi Hậu.",
      conversion: "Chiếm cột d sau khi trung tâm mở, rồi đưa Xe vào hàng 7.",
      principles: [
        "Tượng tốt hơn Mã khi trung tâm mở và có tốt ở cả hai cánh.",
        "Trước khi đẩy tốt cánh vua, kiểm tra ô d5 và d4.",
      ],
      mistakes: ["Đẩy d4 khi e4 chưa được bảo vệ đủ.", "Đẩy h3, g4 khi trung tâm còn mở được."],
    },
  },
  "open-e4": {
    id: "open-e4",
    name: "Tốt e4 trước cột d nửa mở",
    example: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nc3 Bb4 Nxc6 bxc6 Bd3 d5",
    description:
      "Đen đã đổi tốt e5 lấy d4. Trắng có tốt e4 và cột d nửa mở, Đen có cột e nửa mở và cơ hội giải phóng bằng d5.",
    keySquares: [
      "d5: Trắng muốn kiểm soát, Đen muốn đẩy tốt tới đó.",
      "e4: mục tiêu chính của Đen dọc theo cột e.",
      "f5: ô tốt cho Mã Trắng sau khi tốt e5 biến mất.",
    ],
    strongPieces: ["Mã Trắng ở d4 hoặc f5.", "Xe Đen ở e8 gây áp lực lên e4."],
    weakPieces: ["Tượng c8 của Đen khi tốt d6 và c6 chưa động."],
    exchanges: [
      "Đen có ít không gian hơn nên được lợi khi đổi quân nhẹ.",
      "Trắng tránh đổi cặp Mã ở d4 nếu việc đó củng cố trung tâm cho Đen bằng bxc6.",
    ],
    endgame: {
      types: ["Tàn cuộc 4 tốt chống 3 tốt ở cánh vua", "Tàn cuộc Tượng chống Mã trong thế mở"],
      goodStructure:
        "Trắng có đa số tốt cánh vua, có thể đẩy f4 và e5. Đen có đa số cánh hậu nhưng dễ bị tốt chồng ở c.",
      king: "Vua Trắng đi trước đa số tốt cánh vua, tới e3 rồi d4.",
      conversion: "Đẩy đa số tốt để tạo tốt thông e, dùng Vua hộ tống.",
      principles: [
        "Đẩy tốt không có đối thủ đứng trước mặt trước tiên.",
        "Tốt chồng c6, c7 yếu ở tàn cuộc, nhưng vẫn kiểm soát được d5 ở trung cuộc.",
      ],
      mistakes: [
        "Trắng đẩy e5 mà không giữ được tốt đó.",
        "Đen để nguyên tốt c chồng trong tàn cuộc Xe mà không có phản công.",
      ],
    },
  },
  "kings-gambit": {
    id: "kings-gambit",
    name: "Cột f mở sau khi thí tốt f",
    example: "e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5",
    description:
      "Trắng bỏ tốt f để lấy trung tâm d4, e4 và cột f. Đen hơn tốt nhưng cánh vua thường bị xới lên bởi g5 và g4.",
    keySquares: ["f7: mục tiêu của Xe f1, Tượng c4 và Mã e5.", "f4: Trắng lấy lại được tốt này là đã có thế dễ chơi.", "e5: ô mạnh cho Mã Trắng."],
    strongPieces: ["Tượng c4 và Xe f1 cùng nhắm f7.", "Tượng g7 của Đen bảo vệ cánh vua và chặn d4."],
    weakPieces: ["Vua Trắng khi đường chéo g1 tới a7 mở.", "Xe h8 của Đen nếu tốt h bị ghim."],
    exchanges: [
      "Đen hơn tốt nên muốn đổi Hậu.",
      "Trắng tránh đổi quân tấn công cho tới khi lấy lại được tốt.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe với cột f mở", "Tàn cuộc Đen hơn một tốt cánh vua"],
      goodStructure:
        "Trắng có hai tốt trung tâm. Đen có đa số tốt cánh vua nhưng thường tách rời.",
      king: "Vua Trắng ở f2 hoặc g1 vẫn cần chú ý cột g và h đã mở.",
      conversion:
        "Trắng dùng trung tâm d4, e5 để tạo tốt thông. Đen trả lại tốt đúng lúc để thoát bị động.",
      principles: ["Hoạt động của quân quan trọng hơn một tốt.", "Trả lại tốt để hoàn tất phát triển là cách phòng thủ chuẩn."],
      mistakes: ["Đen cố giữ mọi tốt và chậm phát triển.", "Trắng đổi quân khi đang thiếu tốt mà chưa có bù đắp."],
    },
  },
  "small-center": {
    id: "small-center",
    name: "Trung tâm nhỏ Sicilia (d6 và e6 hoặc e5)",
    example: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6",
    description:
      "Đen đổi tốt c lấy tốt d nên hơn một tốt trung tâm và có cột c nửa mở. Trắng có không gian và phát triển nhanh hơn.",
    keySquares: [
      "d5: Trắng nhắm đặt Mã vào đó, Đen muốn đẩy tốt d tới đó để giải phóng.",
      "c4 và c3: điểm tựa cho Xe và Mã Đen trên cột c.",
      "e5: tiền đồn của Mã Đen khi tốt f Trắng chưa đuổi được.",
    ],
    strongPieces: ["Mã Trắng ở d5 hoặc f5.", "Xe Đen ở c8.", "Mã Đen ở e5 hoặc c4."],
    weakPieces: ["Tượng e7 của Đen nếu tốt d6 không động.", "Tượng ô trắng của Trắng khi bị tốt e4 chặn."],
    exchanges: [
      "Đen thường thích đổi Xe lấy Mã c3 khi phá được tốt cánh hậu của Trắng.",
      "Trắng muốn đổi Tượng ô trắng của Đen để chiếm d5.",
      "Đổi Hậu thường làm dịu đòn tấn công của Trắng, có lợi cho Đen.",
    ],
    endgame: {
      types: [
        "Tàn cuộc Xe với cột c cho Đen",
        "Tàn cuộc Mã d5 chống Tượng xấu khi Đen đã đẩy e5",
      ],
      goodStructure:
        "Đen có đa số tốt trung tâm nên tàn cuộc thường dễ chịu, miễn là d6 không thành điểm yếu cố định.",
      king: "Vua Đen đứng tốt ở e7, vừa bảo vệ d6 vừa sát trung tâm.",
      conversion:
        "Đen dùng áp lực cột c và đẩy b5, b4 để làm yếu a2, b2. Trắng ép vào d6 và chiếm d5.",
      principles: [
        "Đa số tốt trung tâm càng ít quân càng có giá trị.",
        "Ô d5 quyết định tàn cuộc Mã chống Tượng.",
      ],
      mistakes: [
        "Trắng lao vào tàn cuộc khi đòn tấn công đã hết.",
        "Đen đẩy e5 mà không tính tới ô d5 bị bỏ trống.",
      ],
    },
  },
  dragon: {
    id: "dragon",
    name: "Con Rồng Sicilia",
    example:
      "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O",
    description:
      "Tượng g7 kiểm soát đường chéo dài tới b2. Khi hai bên nhập thành khác cánh, Trắng mở cột h còn Đen đánh dọc cột c.",
    keySquares: [
      "d5: ô cho Mã Trắng, cũng là điểm Đen muốn đẩy tốt.",
      "c4 và c3: nơi Mã và Xe Đen gây áp lực.",
      "h7 và h6: mục tiêu của Hậu và Xe Trắng.",
    ],
    strongPieces: ["Tượng g7 của Đen.", "Tượng b3 của Trắng nhắm f7.", "Xe c8 của Đen."],
    weakPieces: ["Vua Trắng khi Tượng ô đen đã bị đổi."],
    exchanges: [
      "Trắng muốn đổi Tượng g7 bằng Bh6, Đen muốn giữ.",
      "Đen thường thí Xe ăn Mã c3 để phá vỡ cánh hậu của Trắng.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe với cột c", "Tàn cuộc Đen thí chất đổi lấy tốt và cấu trúc"],
      goodStructure:
        "Cấu trúc Đen không có điểm yếu thật sự ngoài d6. Trắng dễ bị tốt chồng ở cột c.",
      king: "Đổi Hậu xong, Vua Đen ra f8 rồi e8, Vua Trắng về d2.",
      conversion: "Đen thắng bằng áp lực vào c2, b2. Trắng thắng bằng Mã d5 và cột h.",
      principles: [
        "Tượng g7 mạnh nhất khi các tốt Trắng nằm trên ô đen.",
        "Một tốt và cấu trúc hỏng của đối phương thường đủ bù cho chất.",
      ],
      mistakes: ["Đen đổi Tượng g7 mà không được gì.", "Trắng chậm một nhịp ở cánh vua khi nhập thành xa."],
    },
  },
  sveshnikov: {
    id: "sveshnikov",
    name: "Lỗ hổng d5 (Sicilia với e5)",
    example:
      "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5 Nd5",
    description:
      "Đen chấp nhận lỗ hổng d5 và tốt lùi d6 để đổi lấy cặp Tượng, nhịp phát triển và quyền đẩy f5.",
    keySquares: ["d5: cả ván xoay quanh ô này.", "f5: nước đẩy tốt giải phóng của Đen.", "c4: ô cho Mã a3 của Trắng quay lại."],
    strongPieces: ["Mã Trắng ở d5.", "Cặp Tượng của Đen khi thế cờ mở."],
    weakPieces: ["Mã Trắng ở a3.", "Tượng ô đen của Đen khi bị d6, e5 chặn."],
    exchanges: [
      "Trắng muốn đổi các quân có thể đánh vào d5, đặc biệt là Mã f6 và Tượng ô trắng.",
      "Đen đổi được Mã d5 mà Trắng phải ăn lại bằng tốt thì lỗ hổng biến mất.",
    ],
    endgame: {
      types: ["Tàn cuộc Mã d5 chống Tượng ô đen", "Tàn cuộc Tượng khác màu ô"],
      goodStructure: "Trắng có đa số cánh hậu và ô d5. Đen có đa số cánh vua sau khi đẩy f5.",
      king: "Vua Đen ở g7 hoặc f7 hỗ trợ đa số cánh vua.",
      conversion: "Trắng cố định d6, đẩy c4 rồi mở cánh hậu. Đen đẩy e4 hoặc f4 để tạo tốt thông.",
      principles: [
        "Mã tiền đồn không bị đuổi có giá trị gần bằng Xe trong thế khóa.",
        "Tượng khác màu ô giúp bên tấn công ở trung cuộc và giúp bên phòng thủ ở tàn cuộc.",
      ],
      mistakes: ["Đen thụ động giữ d6 mà không đẩy f5.", "Trắng ăn lại d5 bằng tốt khi chưa cần."],
    },
  },
  maroczy: {
    id: "maroczy",
    name: "Kìm kẹp Maróczy (c4 và e4)",
    example: "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Bg7 Be3 Nf6 Nc3 O-O",
    description:
      "Tốt c4 và e4 của Trắng khóa nước d5 của Đen. Trắng có không gian, Đen có thế chắc và chờ phá bằng b5 hoặc f5.",
    keySquares: ["d5: Trắng kiểm soát chặt.", "c5 và b4: ô cho Mã Đen.", "b5 và f5: hai cú phá của Đen."],
    strongPieces: ["Mã Trắng ở d5.", "Tượng g7 của Đen trên đường chéo dài."],
    weakPieces: ["Tượng ô trắng của Trắng bị c4, e4 chặn."],
    exchanges: [
      "Đen cần đổi một đến hai cặp quân nhẹ để dễ thở.",
      "Trắng tránh đổi Tượng ô đen vì các ô d4, c5 sẽ yếu.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe và quân nhẹ, Trắng có không gian", "Tàn cuộc Mã d5 chống Tượng"],
      goodStructure: "Trắng giữ c4 và e4 trên ô trắng, nên Tượng ô đen của Trắng là quân tốt.",
      king: "Vua Trắng tới e3 hoặc d3, đủ sức đỡ cả c4 và e4.",
      conversion: "Đẩy b4, c5 để tạo tốt thông hoặc làm yếu d6.",
      principles: ["Bên nhiều không gian không vội.", "Bên chật tìm cú phá tốt, không ngồi chờ."],
      mistakes: ["Trắng đẩy f4, e5 vội làm rơi trung tâm.", "Đen không chuẩn bị b5 nên bị bóp nghẹt dần."],
    },
  },
  "french-chain": {
    id: "french-chain",
    name: "Chuỗi tốt Pháp (d4, e5 chống d5, e6)",
    example: "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3",
    description:
      "Chuỗi tốt chỉ về cánh vua nên Trắng chơi ở đó. Đen đánh vào gốc chuỗi ở d4 bằng c5, và vào đầu chuỗi e5 bằng f6.",
    keySquares: [
      "d4: gốc chuỗi, nơi Đen dồn Mã c6, Hậu b6, Mã f5.",
      "e5: Mã hoặc Tượng Trắng chiếm ô này khi tốt đã đổi.",
      "f5: ô tốt nhất cho Mã Đen.",
    ],
    strongPieces: ["Tượng d3 của Trắng nhắm h7.", "Mã f5 của Đen.", "Mã Trắng ở e5 hoặc g5."],
    weakPieces: ["Tượng c8 của Đen, bị tốt e6 và d5 nhốt."],
    exchanges: [
      "Đen rất muốn đổi Tượng c8, thường qua b6 và a6 hoặc d7 và b5.",
      "Trắng giữ Tượng ô trắng để tấn công, và sẵn sàng đổi Tượng ô đen.",
    ],
    endgame: {
      types: ["Tàn cuộc Mã chống Tượng xấu", "Tàn cuộc Xe trên cột c"],
      goodStructure:
        "Trắng có không gian. Đen có thế chắc và mục tiêu rõ ở d4. Tượng ô trắng của Đen vẫn là vấn đề lớn.",
      king: "Vua Trắng đi d2, e3 giữ d4. Vua Đen đi d7 hoặc e7.",
      conversion:
        "Trắng ép vào tốt e6 và cánh vua, chiếm ô đen. Đen dùng cột c để vào hàng 2.",
      principles: [
        "Đánh vào gốc chuỗi tốt, không đánh vào đầu.",
        "Mã tốt chống Tượng xấu là tàn cuộc thắng điển hình của Trắng.",
      ],
      mistakes: [
        "Trắng để mất d4 mà không có bù đắp.",
        "Đen đổi hết quân nhẹ khác và chỉ còn Tượng c8.",
      ],
    },
  },
  "caro-slav": {
    id: "caro-slav",
    name: "Tam giác c6 và e6 trước tốt d4",
    example:
      "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6",
    description:
      "Đen đã đổi tốt d, còn c6 và e6 kiểm soát d5. Trắng có tốt d4 và nhiều không gian hơn. Đen chắc và phá bằng c5 hoặc e5.",
    keySquares: ["e5: tiền đồn của Mã Trắng.", "d5: ô vững cho Mã Đen.", "c5 và e5: hai nước phá của Đen."],
    strongPieces: ["Mã Trắng ở e5.", "Mã Đen ở d5.", "Tượng ô trắng của Đen khi đã ra ngoài chuỗi tốt."],
    weakPieces: ["Tượng c8 nếu Đen đẩy e6 trước khi đưa nó ra."],
    exchanges: [
      "Đen đổi Tượng ô trắng là hợp lý vì tốt c6, e6 đứng trên ô trắng.",
      "Trắng có nhiều không gian nên giữ quân.",
    ],
    endgame: {
      types: ["Tàn cuộc đa số cánh hậu của Trắng", "Tàn cuộc Xe và quân nhẹ gần cân bằng"],
      goodStructure:
        "Trắng có đa số 3 chống 2 ở cánh hậu khi tốt c đã đổi. Đen có đa số cánh vua, chắc nhưng chậm.",
      king: "Vua Đen đi e7, d6. Vua Trắng đi e2, d3 ủng hộ c4.",
      conversion: "Trắng đẩy c4, d5 để tạo tốt thông. Đen phá bằng c5 rồi chiếm cột d.",
      principles: ["Tốt thông xa kéo Vua đối phương khỏi cánh kia.", "Thế chắc không có nghĩa là thụ động, phải chọn lúc đẩy c5."],
      mistakes: ["Trắng đẩy h5, h4 rồi để chúng thành điểm yếu.", "Đen chậm c5 và bị bóp ở cột d."],
    },
  },
  carlsbad: {
    id: "carlsbad",
    name: "Cấu trúc Carlsbad",
    example:
      "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Qc2 Nbd7 Bd3 O-O",
    description:
      "Trắng có cột c nửa mở, Đen có cột e nửa mở. Trắng thường chơi đòn thiểu số b4, b5. Đen chiếm e4 và đánh cánh vua.",
    keySquares: ["c6: mục tiêu sau khi Trắng đẩy b5.", "e4: tiền đồn của Mã Đen.", "c5 và e5: hai tiền đồn của Mã Trắng."],
    strongPieces: ["Xe Trắng ở b1 và c1.", "Mã Đen ở e4 hoặc d6.", "Tượng d3 của Trắng."],
    weakPieces: ["Tượng c8 của Đen, bị cản bởi tốt c6 và d5."],
    exchanges: [
      "Đen được lợi khi đổi Tượng ô trắng, thường qua f5 hoặc g6.",
      "Trắng đổi Tượng ô đen để tăng áp lực lên các ô đen ở cánh hậu.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe với tốt c6 lùi", "Tàn cuộc Mã với tiền đồn c5"],
      goodStructure:
        "Sau bxc6 bxc6, Đen có tốt c6 yếu trên cột nửa mở. Nếu Đen kịp ăn bằng axb5 và giữ c6 vững thì đủ phòng thủ.",
      king: "Vua Trắng ở f1, e2. Vua Đen đi e7, d6 để giữ c6.",
      conversion:
        "Cố định c6, dồn Xe vào cột c, rồi mở mặt trận thứ hai bằng e4 hoặc g4.",
      principles: [
        "Hai điểm yếu mới đủ thắng, một mình c6 thường chưa đủ.",
        "Bên phòng thủ dùng Xe hoạt động trên cột e hoặc a.",
      ],
      mistakes: [
        "Trắng đẩy b5 khi Đen đã sẵn sàng c5.",
        "Đen thụ động giữ c6 mà không phản công cánh vua.",
      ],
    },
  },
  isolani: {
    id: "isolani",
    name: "Tốt cô lập d",
    example:
      "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O cxd4 exd4",
    description:
      "Bên có tốt d cô lập được không gian, tiền đồn e5 (hoặc e4) và đường mở cho quân. Bên kia có ô d5 (hoặc d4) và tàn cuộc tốt hơn.",
    keySquares: [
      "Ô ngay trước tốt cô lập: bên phòng thủ phải chặn bằng Mã.",
      "e5 (hoặc e4): tiền đồn để tấn công cánh vua.",
    ],
    strongPieces: ["Mã chặn trước tốt cô lập.", "Mã tiền đồn và Tượng nhắm h7 của bên có tốt cô lập."],
    weakPieces: ["Xe của bên có tốt cô lập khi phải đứng giữ tốt."],
    exchanges: [
      "Bên chống tốt cô lập muốn đổi quân nhẹ, nhất là Mã.",
      "Bên có tốt cô lập giữ quân và tìm cú đẩy d5.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe và quân nhẹ với tốt d yếu", "Tàn cuộc Tượng cùng màu ô với tốt cô lập"],
      goodStructure: "Tàn cuộc nghiêng về bên không có tốt cô lập, vì tốt đó cần quân canh giữ.",
      king: "Vua bên phòng thủ có thể đứng ngay ô trước tốt cô lập.",
      conversion:
        "Chặn, dồn quân vào tốt d, rồi mở điểm yếu thứ hai ở cánh vua hoặc cánh hậu.",
      principles: [
        "Chặn trước, đánh sau, ăn sau cùng.",
        "Đẩy được d5 đúng lúc thì điểm yếu biến mất.",
      ],
      mistakes: [
        "Bên có tốt cô lập đổi quân mà không có lý do.",
        "Bên phòng thủ ăn tốt sớm và để đối phương có đòn trên cột mở.",
      ],
    },
  },
  hanging: {
    id: "hanging",
    name: "Cặp tốt treo c và d",
    example:
      "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6 Qa4 c5 Qa3 Rc8 Bb5 a6 dxc5 bxc5",
    description:
      "Hai tốt c và d đứng cạnh nhau, không có tốt bên cạnh hỗ trợ. Chúng cho không gian và cú đẩy d4 (hoặc d5), nhưng là mục tiêu khi bị buộc phải tiến.",
    keySquares: ["Các ô ngay trước cặp tốt: đẩy một tốt sẽ để lại ô yếu bên cạnh.", "Cột b và e cho bên có cặp tốt."],
    strongPieces: ["Xe đứng sau cặp tốt.", "Tượng trên đường chéo dài nhắm vào cặp tốt."],
    weakPieces: ["Quân nhẹ phải đứng canh hai tốt."],
    exchanges: [
      "Bên chống cặp tốt muốn đổi quân nhẹ và giữ Hậu cùng Xe để gây áp lực.",
      "Bên có cặp tốt giữ quân để chuẩn bị cú đẩy tốt d.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe chống tốt c và d yếu"],
      goodStructure: "Cặp tốt mạnh khi còn đứng cạnh nhau. Bị ép đẩy một tốt là bắt đầu yếu.",
      king: "Vua bên phòng thủ tiến vào ô trống trước cặp tốt.",
      conversion: "Dùng b4 hoặc e4 (đối với Trắng) để ép cặp tốt phải chọn, rồi chiếm ô vừa bỏ trống.",
      principles: ["Tấn công cặp tốt từ phía trước bằng Xe, từ xa bằng Tượng.", "Đẩy tốt d đúng lúc thường mở đường tấn công Vua."],
      mistakes: ["Đẩy c4 khi chưa kiểm soát d4.", "Đứng yên bảo vệ và để đối phương dồn đủ quân."],
    },
  },
  stonewall: {
    id: "stonewall",
    name: "Tường đá Stonewall",
    example: "d4 f5 c4 Nf6 g3 e6 Bg2 d5 Nf3 c6 O-O Bd6",
    description:
      "Tốt c6, d5, e6, f5 khóa các ô trắng và cho Đen tiền đồn e4. Đổi lại, e5 là lỗ hổng vĩnh viễn.",
    keySquares: ["e4: tiền đồn của Đen.", "e5: tiền đồn của Trắng.", "Các ô đen quanh Vua Đen."],
    strongPieces: ["Mã Đen ở e4.", "Mã Trắng ở e5 hoặc d3.", "Tượng d6 của Đen."],
    weakPieces: ["Tượng c8 của Đen, cần đường d7, e8, h5 để ra."],
    exchanges: [
      "Trắng muốn đổi Tượng ô đen, thường bằng b3 và Ba3.",
      "Đen giữ Tượng d6 và tìm cách đổi Tượng c8.",
    ],
    endgame: {
      types: ["Tàn cuộc Mã tốt chống Tượng xấu", "Tàn cuộc Xe trên cột c"],
      goodStructure: "Tốt trên ô trắng làm Tượng ô trắng của Đen kém. Thế khóa khiến Mã có giá trị cao.",
      king: "Vua Đen đi f6 hoặc e7 để che các ô đen.",
      conversion: "Trắng mở cánh hậu bằng cxd5 và b4. Đen đẩy g5, f4 mở cánh vua.",
      principles: ["Đổi quân đang canh lỗ hổng trước khi chiếm nó.", "Trong thế khóa, chuẩn bị quan trọng hơn tốc độ."],
      mistakes: ["Đen đổi Tượng ô đen dễ dàng.", "Trắng đẩy f3, e4 khi Đen đã kiểm soát e4."],
    },
  },
  "kings-indian": {
    id: "kings-indian",
    name: "Trung tâm khóa Ấn Độ Vua (d5 chống e5)",
    example:
      "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7",
    description:
      "Trung tâm khóa nên hai bên chạy đua ở hai cánh. Trắng phá bằng c5 ở cánh hậu, Đen phá bằng f5 rồi f4, g5 ở cánh vua.",
    keySquares: ["c5 và c7: đường vào của Trắng.", "f5, f4 và g4: đường tấn công của Đen.", "e4: ô cho Mã Trắng sau khi tốt e và f đổi nhau."],
    strongPieces: ["Mã Đen ở f4.", "Mã Trắng ở c4 hoặc b5.", "Tượng c8 của Đen, rất quan trọng trong đòn thí ở h3."],
    weakPieces: ["Tượng g7 của Đen khi e5 còn khóa.", "Tượng e2 của Trắng bị e4 chặn."],
    exchanges: [
      "Đen giữ Tượng c8 bằng mọi giá khi tấn công cánh vua.",
      "Trắng muốn đổi Tượng ô trắng của Đen để dập đòn tấn công.",
    ],
    endgame: {
      types: ["Tàn cuộc Trắng vào cột c và hàng 7", "Tàn cuộc Tượng g7 xấu chống Mã"],
      goodStructure:
        "Khi đòn tấn công của Đen tắt, tàn cuộc thường thuộc về Trắng vì cánh hậu mở và d6 yếu.",
      king: "Vua Đen ở f7, e7 giữ d6. Vua Trắng ở f2, e2.",
      conversion: "Trắng mở cột c, chiếm c7 và ăn dần b7, d6.",
      principles: ["Chạy đua hai cánh thì mỗi nhịp đều đáng tính.", "Đổi Hậu thường có lợi cho Trắng."],
      mistakes: ["Đen đổi Hậu khi đang cần tấn công.", "Trắng bỏ qua phòng thủ g2, h2 để ăn tốt cánh hậu."],
    },
  },
  benoni: {
    id: "benoni",
    name: "Cấu trúc Benoni",
    example:
      "d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7 Be2 O-O O-O Re8",
    description:
      "Trắng có đa số tốt trung tâm và nhắm e5. Đen có đa số cánh hậu, cột e nửa mở và Tượng g7 mạnh.",
    keySquares: ["e5: cú đẩy của Trắng, cũng là ô của Mã Đen.", "c4: ô lý tưởng cho Mã Trắng, ép vào d6.", "b5: cú đẩy chính của Đen."],
    strongPieces: ["Tượng g7 của Đen.", "Mã Trắng ở c4.", "Xe e8 của Đen."],
    weakPieces: ["Mã b8 của Đen, khó tìm ô tốt.", "Tượng c8 của Đen."],
    exchanges: ["Đen chật nên muốn đổi quân nhẹ, thường là Tượng g4 lấy Mã f3.", "Trắng giữ quân để bóp không gian."],
    endgame: {
      types: ["Tàn cuộc đa số cánh hậu của Đen", "Tàn cuộc Trắng ép d6"],
      goodStructure: "Đen có tốt thông tiềm năng ở cánh hậu. Trắng có tốt thông tiềm năng ở e.",
      king: "Vua Trắng vào trung tâm chặn tốt c. Vua Đen ở f8, e7.",
      conversion: "Đen đẩy b5, c4, b4 với Tượng g7 yểm trợ. Trắng đẩy e5 mở d6.",
      principles: ["Tốt thông có Tượng đường chéo dài yểm trợ rất nguy hiểm.", "Chặn cánh hậu bằng a4 trước khi hành động ở trung tâm."],
      mistakes: ["Trắng đẩy e5 thiếu quân hỗ trợ.", "Đen chậm b5 và bị bóp nghẹt."],
    },
  },
  benko: {
    id: "benko",
    name: "Cột a và b mở của Benko",
    example:
      "d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6 e4 Bxf1 Kxf1 g6",
    description:
      "Đen thí một tốt để lấy hai cột a, b và đường chéo dài. Áp lực lên a2, b2 kéo dài tới tận tàn cuộc.",
    keySquares: ["b4 và c4: ô cho quân Đen.", "b5: ô Trắng muốn chiếm để cắt áp lực.", "a2 và b2: hai mục tiêu."],
    strongPieces: ["Tượng g7 của Đen.", "Xe Đen ở a8 và b8."],
    weakPieces: ["Xe Trắng bị buộc giữ a2, b2."],
    exchanges: [
      "Đen không ngại đổi Hậu, áp lực vẫn còn.",
      "Trắng muốn đổi Tượng g7 hoặc một cặp Xe để giảm áp lực.",
    ],
    endgame: {
      types: ["Tàn cuộc Xe và Tượng, Đen kém tốt nhưng chủ động"],
      goodStructure: "Đen chỉ có một nhóm tốt liền khối. Trắng có hai tốt a, b nối nhau nhưng khó đẩy.",
      king: "Vua Trắng về e2, d3 đỡ cánh hậu. Vua Đen ở f8, e8.",
      conversion: "Trắng cần đẩy được b4 hoặc a4, a5. Đen ép a2, b2 rồi lấy lại tốt với lợi thế.",
      principles: ["Quân hoạt động bù cho một tốt.", "Trắng nên trả lại tốt khi nhờ đó cắt được áp lực."],
      mistakes: ["Trắng ngồi giữ tốt một cách thụ động.", "Đen vội lấy lại tốt mà đánh mất áp lực."],
    },
  },
  grunfeld: {
    id: "grunfeld",
    name: "Trung tâm Grünfeld (c3, d4, e4)",
    example:
      "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5",
    description:
      "Trắng có trung tâm tốt lớn. Đen dùng Tượng g7, tốt c5 và Mã c6 để đánh vào d4, rồi khai thác đa số tốt cánh hậu.",
    keySquares: ["d4: mục tiêu chính của Đen.", "d5: cú đẩy tạo tốt thông của Trắng.", "c4 và c3: ô Đen chiếm trên cột c."],
    strongPieces: ["Tượng g7 của Đen.", "Xe Trắng sau tốt trung tâm.", "Mã Đen ở c4 hoặc a5."],
    weakPieces: ["Tốt a2 và c3 của Trắng."],
    exchanges: [
      "Đen muốn đổi quân đang giữ d4, thường là Mã f3 bằng Tượng g4.",
      "Trắng tránh đổi Hậu trừ khi có tốt thông d.",
    ],
    endgame: {
      types: ["Tàn cuộc tốt thông d chống đa số cánh hậu", "Tàn cuộc Xe trên cột c"],
      goodStructure: "Đen có 2 chống 1 ở cánh hậu. Trắng có tốt trung tâm, mạnh khi được Xe yểm trợ.",
      king: "Vua Trắng ở e2, d3 đỡ trung tâm. Vua Đen ở f8, e7 chặn tốt d.",
      conversion: "Đen chặn tốt d rồi đẩy b5, a5. Trắng đẩy d5, d6 cắt đôi thế trận Đen.",
      principles: ["Tốt thông phải được chặn bằng Mã hoặc Vua.", "Tàn cuộc sớm thường ổn cho Đen nếu d4 bị chặn."],
      mistakes: ["Trắng đẩy d5 khi c3 hoặc a1 còn treo.", "Đen ăn tốt cánh hậu và để tốt d chạy."],
    },
  },
  "nimzo-doubled": {
    id: "nimzo-doubled",
    name: "Tốt chồng c3, c4",
    example:
      "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3 Nc6 Bd3",
    description:
      "Đen đổi Tượng lấy Mã c3 để lại tốt chồng. Trắng có cặp Tượng và trung tâm, Đen có mục tiêu c4 và cố khóa thế cờ.",
    keySquares: ["c4: Đen dồn quân bằng Mã a5, Tượng a6.", "e4: cú đẩy mở thế cho cặp Tượng Trắng.", "f5: Đen chặn cánh vua."],
    strongPieces: ["Mã Đen trong thế khóa.", "Tượng d3 của Trắng khi trung tâm mở."],
    weakPieces: ["Tượng c1 của Trắng khi trung tâm khóa."],
    exchanges: [
      "Đen muốn đổi Tượng ô trắng của Trắng để c4 mất người bảo vệ.",
      "Trắng giữ cặp Tượng và tránh khóa.",
    ],
    endgame: {
      types: ["Tàn cuộc Mã chống Tượng với c4 yếu", "Tàn cuộc cặp Tượng trong thế mở"],
      goodStructure: "Tốt chồng c là điểm yếu lâu dài nếu không giải tỏa được. Thế mở có lợi cho cặp Tượng.",
      king: "Vua Trắng đi e2, d3 giữ c4.",
      conversion: "Đen cố định c4 bằng c5 rồi ăn nó. Trắng mở thế bằng f3, e4, d5.",
      principles: ["Khóa thế khi có Mã, mở thế khi có Tượng.", "Điểm yếu chỉ có ý nghĩa khi đánh tới được."],
      mistakes: ["Trắng để trung tâm khóa hẳn.", "Đen mở thế quá sớm và làm sống lại cặp Tượng."],
    },
  },
  "queens-indian": {
    id: "queens-indian",
    name: "Kiểm soát ô e4 từ xa",
    example:
      "d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7 O-O O-O Nc3 Ne4",
    description:
      "Đen chưa đưa tốt vào trung tâm mà kiểm soát e4 bằng Tượng b7 và Mã f6. Cấu trúc sau đó có thể thành tốt treo, Nhím hoặc Carlsbad.",
    keySquares: ["e4: hai bên tranh giành ngay từ đầu.", "d5: cú đẩy lấy không gian của Trắng.", "c5: cú phá của Đen."],
    strongPieces: ["Tượng b7 trên đường chéo dài.", "Mã Đen ở e4."],
    weakPieces: ["Tượng b7 khi Trắng đẩy được d5 và giữ vững."],
    exchanges: [
      "Đen đổi một đến hai cặp quân nhẹ ở e4 để giải tỏa.",
      "Trắng tránh đổi khi đang có không gian.",
    ],
    endgame: {
      types: ["Tàn cuộc gần đối xứng", "Tàn cuộc với cặp tốt treo"],
      goodStructure: "Hai bên ít điểm yếu. Cột c và d là đường trao đổi Xe.",
      king: "Vua vào trung tâm sớm, thường tới e7 hoặc e2.",
      conversion: "Giành cột mở duy nhất rồi gây áp lực vào a7, c7 hoặc a2, c2.",
      principles: ["Thế cân bằng thì kỹ thuật và sự kiên nhẫn quyết định.", "Tượng ở đường chéo dài mạnh khi có tốt hai cánh."],
      mistakes: ["Đen đẩy c5 khi d5 của Trắng quá mạnh.", "Trắng đổi quân máy móc và hòa sớm."],
    },
  },
  london: {
    id: "london",
    name: "Tam giác London (c3, d4, e3)",
    example:
      "d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O",
    description:
      "Trắng dựng c3, d4, e3 với Tượng ô đen ở ngoài chuỗi tốt. Thế chắc, ít lý thuyết, dễ chuyển sang tấn công cánh vua bằng Mã e5.",
    keySquares: ["e5: tiền đồn của Mã Trắng.", "e4: cú đẩy mở trung tâm của Trắng.", "b2 và c4: nơi Đen gây áp lực."],
    strongPieces: ["Tượng f4 hoặc g3.", "Mã Trắng ở e5.", "Tượng d3 nhắm h7."],
    weakPieces: ["Mã d2 khi chưa có ô tiếp theo.", "Tượng c8 của Đen nếu e6 đi sớm."],
    exchanges: [
      "Đen muốn đổi Tượng ô đen của Trắng bằng Bd6 hoặc Mã h5.",
      "Trắng chỉ nên đổi ở d6 khi được lợi nhịp.",
    ],
    endgame: {
      types: ["Tàn cuộc đối xứng sau dxc5 hoặc cxd4", "Tàn cuộc cấu trúc Carlsbad đổi màu"],
      goodStructure: "Cấu trúc Trắng rất ít điểm yếu. Sau cxd4 exd4, Đen có thể chơi đòn thiểu số.",
      king: "Vua Trắng ở g1 an toàn, vào trung tâm qua f1, e2.",
      conversion: "Dùng cột e nửa mở và Mã e5 để ép f7, hoặc đẩy đa số cánh hậu.",
      principles: ["Thế chắc cho phép thử nhiều kế hoạch mà không rủi ro.", "Đừng để Đen đổi hết quân nhẹ hoạt động."],
      mistakes: ["Quên bảo vệ b2 trước Hậu b6.", "Đẩy e4 khi quân chưa sẵn sàng."],
    },
  },
  "reversed-sicilian": {
    id: "reversed-sicilian",
    name: "Sicilia đổi màu",
    example: "c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6",
    description:
      "Trắng chơi cấu trúc Sicilia với thêm một nhịp. Đen có không gian trung tâm, Trắng có cột c nửa mở và Tượng g2.",
    keySquares: ["d5: Trắng kiểm soát bằng c4, Mã c3, Tượng g2.", "c5: ô cho Mã Trắng.", "d4: ô cho Mã Đen."],
    strongPieces: ["Tượng g2 của Trắng.", "Xe Trắng ở c1.", "Mã Đen ở d4."],
    weakPieces: ["Mã Đen ở b6, khá xa trung tâm."],
    exchanges: ["Trắng đổi Mã c6 của Đen để mở đường cho Tượng g2.", "Đen đổi Tượng g2 để làm yếu Vua Trắng."],
    endgame: {
      types: ["Tàn cuộc áp lực cột c của Trắng", "Tàn cuộc đa số trung tâm"],
      goodStructure: "Trắng có đa số tốt trung tâm và áp lực vào c7, b7.",
      king: "Vua Trắng đi e1, d2 khi trung tâm yên.",
      conversion: "Dồn Xe vào cột c, đẩy b4, b5 đuổi Mã c6.",
      principles: ["Thêm một nhịp có giá trị khi thế cờ mở.", "Đòn thiểu số b4, b5 làm yếu cánh hậu đối phương."],
      mistakes: ["Trắng chơi vô hướng vì nghĩ thế nào cũng tốt hơn.", "Đen đẩy e4 mà không giữ được."],
    },
  },
  fianchetto: {
    id: "fianchetto",
    name: "Trung tâm tốt lớn chống Tượng g7",
    example: "e4 g6 d4 Bg7 Nc3 d6 Be3 a6 Qd2 b5",
    description:
      "Một bên chiếm trung tâm bằng tốt, bên kia dùng Tượng đường chéo dài và chờ đánh trả bằng c5 hoặc e5.",
    keySquares: ["d4 và e5: nơi bên fianchetto đánh vào.", "h6: ô để đổi Tượng fianchetto.", "e5: cú đẩy lấy không gian."],
    strongPieces: ["Tượng đường chéo dài.", "Mã ở e5 hoặc c5 sau khi trung tâm vỡ."],
    weakPieces: ["Tượng fianchetto khi trung tâm bị khóa trên đường chéo của nó."],
    exchanges: [
      "Bên có trung tâm muốn đổi Tượng fianchetto để làm yếu Vua.",
      "Bên fianchetto muốn đổi một quân nhẹ để đỡ chật.",
    ],
    endgame: {
      types: ["Tàn cuộc sau dxe5 dxe5 trên cột d mở", "Tàn cuộc Tượng chống Mã"],
      goodStructure: "Bên có trung tâm giữ tốt cạnh nhau. Bên fianchetto có cấu trúc liền khối, ít điểm yếu.",
      king: "Nếu Hậu đổi sớm ở d8, Vua mất nhập thành vẫn an toàn ở c7 hoặc e8.",
      conversion: "Chiếm cột d mở và ô d5 hoặc d4 làm tiền đồn.",
      principles: ["Trung tâm chỉ mạnh khi giữ được.", "Chờ đối phương phát triển xong mới đánh vào trung tâm thường là quá muộn."],
      mistakes: ["Bên có trung tâm đẩy tốt quá sâu.", "Bên fianchetto chờ quá lâu mới đánh trả."],
    },
  },
};
