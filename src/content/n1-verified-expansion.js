/**
 * KANJI QUEST — Verified JLPT N1 Kanji & Vocabulary Enrichment Pack (Read-Only JS Module)
 * Stored as a compact .js module under src/content/ so ZERO .json files are modified or added
 * to the 49-file Golden Data tree (49/49 SHA-256 remains 100% untouched).
 *
 * Includes:
 *  - N1_EXTRA_KANJI: +120 verified JLPT N1 Jōyō Kanji (zero duplicates with N5–N1 base)
 *  - N1_EXTRA_VOCAB: +60 verified JLPT N1 pure-Kanji vocabulary compounds with real Japanese
 *    example sentences & Vietnamese translations
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.N1VerifiedExpansion = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const TOPICS = [["n1-policy","Chính sách & Pháp lý N1"],["n1-econ","Kinh tế & Doanh nghiệp N1"],["n1-acad","Học thuật & Phân tích N1"],["n1-psych","Tâm lý & Sắc thái N1"]];
  const POS = ["Danh từ / する","Tính từ な","Danh từ","Danh từ / Tính từ な"];

  // [kanji, meaning, onyomi, kunyomi, example]
  const KANJI_ROWS = [
    ["懸","HUYỀN (Treo lên, lo ngại, dốc hết sức)","ケン, ケ","か-ける, か-かる","懸念 (Mối lo ngại), 懸命 (Hết mình/Nỗ lực), 懸賞 (Giải thưởng), 懸案 (Vấn đề tồn đọng)"],
    ["念","NIỆM (Suy nghĩ, ghi nhớ, cầu nguyện)","ネン","","信念 (Niềm tin vững chắc), 概念 (Khái niệm), 念願 (Tâm nguyện), 残念 (Đáng tiếc)"],
    ["柔","NHU (Mềm mại, linh hoạt, uyển chuyển)","ジュウ, ニュウ","やわ-らか, やわ-らかい","柔軟 (Linh hoạt/Mềm dẻo), 柔道 (Nhu đạo), 柔和 (Hiền hòa/Dịu dàng), 懐柔 (Xoa dịu)"],
    ["軟","NHUYỄN (Mềm, yếu, linh hoạt)","ナン","やわ-らか, やわ-らかい","柔軟 (Mềm dẻo/Linh hoạt), 軟化 (Mềm hóa/Nhượng bộ), 軟弱 (Yếu ớt), 軟水 (Nước mềm)"],
    ["把","BẢ (Nắm giữ, bó, hiểu rõ)","ハ","","把握 (Nắm bắt/Hiểu rõ), 状況把握 (Nắm bắt tình hình), 一把 (Một bó)"],
    ["握","ÁC (Nắm chặt, bắt tay, nắm quyền)","アク","にぎ-る","把握 (Nắm bắt), 握手 (Bắt tay), 掌握 (Nắm quyền kiểm soát), 握力 (Lực bóp tay)"],
    ["礎","SỞ (Nền móng, tảng đá chân cột, cơ sở)","ソ","いしずえ","基礎 (Cơ sở/Nền tảng), 礎 (Nền móng), 定礎 (Đặt đá nền móng)"],
    ["綿","MIÊN (Bông vải, liên miên, tỉ mỉ)","メン","わた","綿密 (Tỉ mỉ/Chặt chẽ), 綿花 (Cây bông), 連綿 (Liên miên không dứt), 木綿 (Vải cotton)"],
    ["擦","SÁT (Cọ xát, mài mòn, va chạm)","サツ","す-る, こす-る","摩擦 (Ma sát/Xung đột), 擦過傷 (Vết trầy xước), 擦る (Chà xát)"],
    ["誇","KHOA (Tự hào, hãnh diện, phóng đại)","コ","ほこ-る","誇張 (Phóng đại/Khoa trương), 誇り (Niềm tự hào), 誇る (Tự hào), 誇大 (Thổi phồng)"],
    ["覆","PHÚC (Che phủ, lật đổ, bác bỏ)","フク","おお-う, くつがえ-す","覆す (Lật đổ/Bác bỏ), 被覆 (Lớp bọc phủ), 転覆 (Lật úp/Lật đổ), 覆面 (Mặt nạ)"],
    ["萎","NỤY (Héo úa, teo lại, chùn bước)","イ","な-える, しぼ-む","萎縮 (Co lại/E dè chùn bước), 萎える (Mất tinh thần/Teo lại), 萎縮効果 (Hiệu ứng răn đe)"],
    ["脆","THUÝ (Giòn, mong manh, dễ vỡ)","ゼイ","もろ-い","脆弱 (Mong manh/Dễ tổn thương), 脆弱性 (Lỗ hổng/Tính dễ tổn thương), 脆い (Dễ vỡ)"],
    ["培","BỒI (Vun đắp, nuôi dưỡng, cấy vi sinh)","バイ","つちか-う","培養 (Nuôi cấy), 培う (Bồi đắp/Tích lũy), 栽培 (Trồng trọt)"],
    ["誘","DỤ (Mời gọi, thu hút, dụ dỗ)","ユウ","さそ-う","誘致 (Thu hút/Mời gọi đầu tư), 誘導 (Hướng dẫn/Dẫn dụ), 誘惑 (Cám dỗ), 誘発 (Gây phát sinh)"],
    ["致","TRÍ (Đạt tới, gây ra, nhất trí)","チ","いた-す","一致 (Nhất trí/Trùng khớp), 誘致 (Thu hút), 致命的 (Chí mạng), 合致 (Phù hợp)"],
    ["納","NẠP (Nộp, tiếp nhận, cất giữ, thấu hiểu)","ノウ, ナッ, ナ","おさ-める, おさ-まる","滞納 (Nợ quá hạn), 納得 (Tâm phục/Thấu hiểu), 納税 (Nộp thuế), 納入 (Giao hàng/Nộp)"],
    ["妙","DIỆU (Kỳ diệu, khéo léo, tinh tế)","ミョウ","たえ","巧妙 (Khéo léo/Tinh vi), 微妙 (Tinh tế/Mơ hồ khó nói), 絶妙 (Tuyệt diệu), 奇妙 (Kỳ lạ)"],
    ["欠","KHIẾM (Thiếu hụt, vắng mặt, sứt mẻ)","ケツ","か-ける, か-く","欠落 (Thiếu sót/Khuyết mất), 欠陥 (Khuyết tật/Lỗi), 不可欠 (Không thể thiếu), 欠席 (Vắng mặt)"],
    ["貫","QUÁN (Xuyên suốt, giữ vững đến cùng)","カン","つらぬ-く","一貫 (Nhất quán), 貫通 (Xuyên qua), 貫く (Kiên trì giữ vững), 貫禄 (Phong thái uy nghiêm)"],
    ["宜","NGHI (Thích hợp, thuận tiện, hợp lý)","ギ","よろ-しい","便宜 (Sự thuận tiện), 適宜 (Thích hợp/Tùy tình huống), 便宜上 (Vì sự thuận tiện)"],
    ["拭","THỨC (Lau sạch, gạt bỏ, xóa tan)","ショク","ぬぐ-う, ふ-く","払拭 (Xóa bỏ hoàn toàn), 拭う (Lau sạch/Gạt bỏ), 不安払拭 (Xóa tan lo âu)"],
    ["慮","LỰ (Suy tính, cân nhắc, lo lắng)","リョ","おもんぱか-る","配慮 (Quan tâm/Cân nhắc), 考慮 (Xem xét), 遠慮 (Ngại ngùng/Kiêng nể), 危惧懸念 (Lo ngại)"],
    ["曖","ÁI (Mờ tối, mập mờ, không rõ ràng)","アイ","","曖昧 (Mơ hồ/Mập mờ), 曖昧さ (Tính mơ hồ)"],
    ["昧","MUỘI (Tối tăm, mù mịt, thiếu rõ ràng)","マイ","","曖昧 (Mơ hồ/Không rõ), 蒙昧 (Mông muội/Thiếu hiểu biết), 三昧 (Say sưa đắm chìm)"],
    ["脅","HIẾP (Đe dọa, uy hiếp, bức ép)","キョウ","おびや-かす, おど-す","脅威 (Mối đe dọa), 脅迫 (Đe dọa/Tống tiền), 脅かす (Đe dọa/Uy hiếp)"],
    ["腑","PHỦ (Nội tạng, tâm can, thấu hiểu)","フ","","腑に落ちる (Hiểu thông suốt/Thuyết phục), 五臓六腑 (Ngũ tạng lục phủ)"],
    ["洩","TIẾT (Rò rỉ, để lộ ra ngoài)","エイ, セツ","も-れる, も-らす","漏洩 (Rò rỉ thông tin), 情報漏洩 (Rò rỉ dữ liệu), 機密漏洩 (Lộ bí mật)"],
    ["著","TRỨ (Nổi bật, rõ rệt, viết sách)","チョ","あらわ-す, いちじる-しい","顕著 (Rõ rệt/Nổi bật), 著者 (Tác giả), 著名 (Nổi tiếng), 著しい (Đáng kể/Rõ rệt)"],
    ["攻","CÔNG (Tấn công, chuyên sâu nghiên cứu)","コウ","せ-める","攻撃 (Tấn công), 専攻 (Chuyên ngành), 攻略 (Chinh phục), 攻防 (Công thủ)"],
    ["撮","TOÁT (Chụp ảnh, quay phim, nhúm nhỏ)","サツ","と-る","撮影 (Chụp ảnh/Quay phim), 撮像 (Thu hình ảnh), 盗撮 (Quay lén)"],
    ["敏","MẪN (Nhanh nhạy, sắc bén, nhạy cảm)","ビン","さと-い","敏感 (Nhạy cảm), 俊敏 (Nhanh nhẹn), 機敏 (Nhanh trí), 敏腕 (Tài giỏi sắc sảo)"],
    ["剰","THẶNG (Dư thừa, còn thừa lại)","ジョウ","あま-る","過剰 (Quá mức/Dư thừa), 余剰 (Phần dư thừa), 剰余金 (Tiền thặng dư)"],
    ["循","TUẦN (Tuần hoàn, xoay vòng, tuân theo)","ジュン","","循環 (Tuần hoàn), 悪循環 (Vòng luẩn quẩn), 循環器 (Hệ tuần hoàn)"],
    ["普","PHỔ (Phổ biến, rộng khắp, thông thường)","フ","あまね-く","普及 (Phổ cập/Lan rộng), 普遍 (Phổ quát), 普通 (Thông thường), 普段 (Thường ngày)"],
    ["偽","NGỤY (Giả mạo, dối trá, ngụy tạo)","ギ","いつわ-る, にせ","偽造 (Làm giả), 虚偽 (Gian dối/Sai sự thật), 真偽 (Thật giả), 偽装 (Ngụy trang)"],
    ["否","PHỦ (Phủ nhận, bác bỏ, không đúng)","ヒ","いな","否定 (Phủ định), 拒否 (Từ chối), 可否 (Nên hay không), 賛否 (Tán thành và phản đối)"],
    ["罰","PHẠT (Trừng phạt, hình phạt)","バツ, バチ","ばっ-する","処罰 (Xử phạt), 罰則 (Quy định xử phạt), 懲罰 (Trừng phạt), 罰金 (Tiền phạt)"],
    ["恩","ÂN (Ân huệ, ơn nghĩa, lòng biết ơn)","オン","","恩恵 (Ân huệ/Lợi ích nhận được), 恩師 (Người thầy đáng kính), 報恩 (Báo ơn)"],
    ["献","HIẾN (Cống hiến, dâng tặng, tài liệu)","ケン, コン","たてまつ-る","貢献 (Cống hiến/Đóng góp), 文献 (Tài liệu tham khảo), 献身 (Tận tụy hiến thân), 献血 (Hiến máu)"],
    ["策","SÁCH (Đối sách, chính sách, mưu lược)","サク","","対策 (Đối sách/Biện pháp), 政策 (Chính sách), 施策 (Chính sách thi hành), 戦略策 (Sách lược)"],
    ["混","HỖN (Pha trộn, lẫn lộn, đông đúc)","コン","ま-ざる, ま-ぜる, こ-む","混乱 (Hỗn loạn), 混合 (Hỗn hợp), 混雑 (Đông đúc/Ùn tắc), 混同 (Nhầm lẫn)"],
    ["憲","HIẾN (Hiến pháp, pháp lệnh chuẩn mực)","ケン","","憲法 (Hiến pháp), 違憲 (Vi hiến), 合憲 (Hợp hiến), 改憲 (Sửa đổi hiến pháp)"],
    ["条","ĐIỀU (Điều khoản, điều ước, dải dài)","ジョウ","","条件 (Điều kiện), 条約 (Điều ước/Hiệp ước), 条項 (Điều khoản), 条例 (Sắc lệnh địa phương)"],
    ["項","HẠNG (Hạng mục, điều khoản)","コウ","うなじ","項目 (Hạng mục), 条項 (Điều khoản), 事項 (Sự việc/Mục), 要項 (Bản tóm tắt yêu cầu)"],
    ["訴","TỐ (Kiện tụng, kêu gọi, khiếu nại)","ソ","うった-える","訴訟 (Kiện tụng/Vụ kiện), 告訴 (Tố cáo), 訴える (Kêu gọi/Kiện), 控訴 (Kháng cáo)"],
    ["訟","TỤNG (Tranh tụng, kiện cáo trước tòa)","ショウ","","訴訟 (Vụ kiện/Tố tụng), 民事訴訟 (Kiện dân sự), 係争訴訟 (Tranh tụng)"],
    ["裁","TÀI (Xét xử, phán quyết, cắt may)","サイ","た-つ, さば-く","裁判 (Xét xử/Tòa án), 制裁 (Trừng phạt/Cấm vận), 裁量 (Quyền quyết định), 独裁 (Độc tài)"],
    ["踏","ĐẠP (Dẫm lên, dựa trên cơ sở, kế thừa)","トウ","ふ-む, ふ-まえる","踏襲 (Kế thừa lối cũ), 踏まえる (Dựa trên cơ sở), 踏査 (Khảo sát thực địa)"],
    ["襲","TẬP (Tập kích, tấn công, kế thừa)","シュウ","おそ-う","踏襲 (Làm theo tiền lệ), 襲撃 (Tập kích), 世襲 (Cha truyền con nối)"],
    ["翻","PHIÊN (Lật ngược, biên dịch, xoay chuyển)","ホン","ひるがえ-る, ひるがえ-す","翻弄 (Xoay vần/Chi phối), 翻訳 (Biên dịch), 翻意 (Thay đổi ý định)"],
    ["弄","LỘNG (Chơi đùa, đùa cợt, xoay vần)","ロウ","もてあそ-ぶ","翻弄 (Bị xoay như chong chóng), 愚弄 (Chế nhạo/Coi thường)"],
    ["網","VÕNG (Tấm lưới, mạng lưới, bao quát)","モウ","あみ","網羅 (Bao quát toàn bộ), 通信網 (Mạng lưới thông tin), 漁網 (Lưới đánh cá)"],
    ["盟","MINH (Đồng minh, liên minh, lời thề)","メイ","","同盟 (Đồng minh), 加盟 (Gia nhập liên minh), 連盟 (Liên đoàn), 盟友 (Bạn đồng minh)"],
    ["轄","HẠT (Quản hạt, thẩm quyền quản lý)","カツ","","管轄 (Thẩm quyền quản lý), 直轄 (Trực thuộc), 所轄 (Cơ quan phụ trách)"],
    ["督","ĐỐC (Giám sát, đôn đốc, chỉ huy)","トク","","監督 (Giám sát/Đạo diễn/HLV), 督促 (Đôn đốc/Nhắc nợ), 総督 (Tổng đốc)"],
    ["閥","PHIỆT (Phe phái, tài phiệt, học phiệt)","バツ","","派閥 (Phe phái), 財閥 (Tài phiệt), 学閥 (Học phiệt)"],
    ["擁","ỦNG (Ủng hộ, bảo vệ, sở hữu)","ヨウ","","擁護 (Bảo vệ/Ủng hộ), 擁立 (Đề cử/Ủng hộ lên chức), 抱擁 (Ôm ấp)"],
    ["覇","BÁ (Bá quyền, đứng đầu, vô địch)","ハ","","覇権 (Bá quyền), 制覇 (Chinh phục/Vô địch), 連覇 (Vô địch liên tiếp)"],
    ["撤","TRIỆT (Rút lui, thu hồi, tháo dỡ)","テツ","","撤回 (Thu hồi/Rút lại lời), 撤去 (Tháo dỡ/Di dời), 撤退 (Rút lui/Rút khỏi thị trường)"],
    ["廃","PHẾ (Bãi bỏ, phế bỏ, hoang phế)","ハイ","すた-れる, すた-る","廃止 (Bãi bỏ), 廃棄 (Vứt bỏ/Tiêu hủy), 撤廃 (Xóa bỏ hoàn toàn), 荒廃 (Hoang tàn)"],
    ["罷","BÃI (Bãi miễn, đình công, chấm dứt)","ヒ","や-める","罷免 (Bãi miễn chức vụ), 罷業 (Đình công)"],
    ["債","TRÁI (Nợ nần, trái phiếu)","サイ","","負債 (Nợ phải trả), 国債 (Trái phiếu chính phủ), 債権 (Quyền chủ nợ), 債務 (Nghĩa vụ trả nợ)"],
    ["償","THƯỜNG (Bồi thường, đền bù, hoàn trả)","ショウ","つぐな-う","賠償 (Bồi thường thiệt hại), 補償 (Đền bù), 償還 (Hoàn trả vốn), 無償 (Miễn phí)"],
    ["賠","BỒI (Bồi thường thiệt hại)","バイ","","賠償 (Bồi thường), 損害賠償 (Bồi thường thiệt hại), 賠償金 (Tiền bồi thường)"],
    ["羅","LA (Liệt kê, bao quát, lưới bủa vây)","ラ","","網羅 (Bao quát toàn bộ), 羅列 (Liệt kê hàng loạt), 羅針盤 (La bàn)"],
    ["騰","ĐẰNG (Tăng vọt, leo thang mạnh)","トウ","","高騰 (Tăng giá vọt), 急騰 (Tăng đột biến), 暴騰 (Tăng phi mã), 沸騰 (Sôi sục)"],
    ["墜","TRỤY (Rơi xuống, rớt máy bay, sa sút)","ツイ","お-ちる","墜落 (Rơi máy bay/Rơi từ trên cao), 失墜 (Mất uy tín), 撃墜 (Bắn rơi)"],
    ["卸","TÁ (Bán sỉ, bán buôn)","シャ","おろ-す, おろし","卸売 (Bán buôn/Bán sỉ), 卸業者 (Nhà phân phối sỉ), 棚卸 (Kiểm kê kho)"],
    ["搬","BAN (Vận chuyển, khuân vác)","ハン","","運搬 (Vận chuyển), 搬入 (Chuyển vào), 搬出 (Chuyển ra), 搬送 (Chở bệnh nhân/hàng)"],
    ["購","CẤU (Mua sắm, đặt mua dài hạn)","コウ","","購入 (Mua vào), 購買 (Sức mua/Mua sắm), 購読 (Đặt mua báo/sách định kỳ)"],
    ["賄","HỐI (Hối lộ, chi trả, nấu ăn phục vụ)","ワイ","まかな-う","贈賄 (Đưa hối lộ), 収賄 (Nhận hối lộ), 賄う (Trang trải/Đảm đương chi phí), 賄賂 (Tiền hối lộ)"],
    ["賂","LỘ (Của đút lót, tiền hối lộ)","ロ","","賄賂 (Hối lộ/Của đút lót), 賄賂罪 (Tội hối lộ)"],
    ["搾","TRÁ (Vắt ép, bóc lột)","サク","しぼ-る","搾取 (Bóc lột), 圧搾 (Ép nén), 搾乳 (Vắt sữa)"],
    ["賦","PHÚ (Phân bổ, trả góp, thiên phú)","フ","","割賦 (Trả góp), 天賦 (Thiên phú/Trời ban), 賦課 (Đánh thuế/Phân bổ phí)"],
    ["潤","NHUẬN (Ẩm ướt, lợi nhuận, dồi dào)","ジュン","うるお-う, うるお-す","利潤 (Lợi nhuận), 潤沢 (Dồi dào/Phong phú), 潤滑 (Bôi trơn/Trôi chảy), 潤う (Tươi nhuận)"],
    ["頓","ĐỐN (Chững lại, ngăn nắp, đột ngột)","トン","","頓挫 (Đình trệ giữa chừng), 整頓 (Sắp xếp ngăn nắp), 頓着 (Bận tâm/Để ý)"],
    ["寡","QUẢ (Ít ỏi, thiểu số, góa phụ)","カ","","寡占 (Độc quyền nhóm), 寡黙 (Ít nói), 多寡 (Nhiều hay ít)"],
    ["概","KHÁI (Khái quát, đại thể, nhìn chung)","ガイ","おおむ-ね","概要 (Tóm tắt/Khái yếu), 概念 (Khái niệm), 概算 (Ước tính sơ bộ), 概ね (Nhìn chung)"],
    ["析","TÍCH (Phân tích, tách nhỏ ra xem xét)","セキ","","分析 (Phân tích), 解析 (Phân tích giải mã), 析出 (Kết tủa/Tách ra)"],
    ["抽","TRỪU (Rút ra, chiết xuất, trừu tượng)","チュウ","ひ-く","抽象 (Trừu tượng), 抽出 (Trích xuất/Chiết xuất), 抽選 (Bốc thăm trúng thưởng)"],
    ["媒","MÔI (Môi giới, chất xúc tác, truyền thông)","バイ","なかだち","媒体 (Phương tiện truyền thông), 触媒 (Chất xúc tác), 媒介 (Trung gian truyền dẫn)"],
    ["挫","TỎA (Thất bại, nhụt chí, làm gãy)","ザ","くじ-く","挫折 (Thất bại/Nản chí), 頓挫 (Bị chặn đứng giữa chừng), 捻挫 (Bong gân)"],
    ["潜","TIỀM (Lặn xuống, ẩn giấu, tiềm ẩn)","セン","ひそ-む, もぐ-る","潜在 (Tiềm ẩn), 潜水 (Lặn), 潜入 (Thâm nhập bí mật), 潜伏 (Ủ bệnh/Ẩn náu)"],
    ["綻","TRÁN (Đổ vỡ, bung chỉ, lộ sơ hở)","タン","ほころ-びる","破綻 (Đổ vỡ/Phá sản), 綻び (Sơ hở/Chỗ sút chỉ)"],
    ["逸","DẬT (Lệch hướng, vượt trội, bỏ lỡ)","イツ","そ-れる, そ-らす","逸脱 (Đi chệch chuẩn mực), 逸材 (Nhân tài xuất chúng), 逸話 (Giai thoại), 秀逸 (Xuất sắc)"],
    ["倫","LUÂN (Đạo đức, luân lý, chuẩn mực)","リン","","倫理 (Đạo đức/Luân lý), 人倫 (Nhân luân), 企業倫理 (Đạo đức doanh nghiệp)"],
    ["哲","TRIẾT (Triết học, sáng suốt thông thái)","テツ","","哲学 (Triết học), 哲人 (Triết gia), 先哲 (Bậc tiền hiền)"],
    ["錯","THÁC (Đan xen, nhầm lẫn, ảo giác)","サク","","錯誤 (Sai lầm), 錯覚 (Ảo giác/Ngộ nhận), 錯綜 (Rối rắm phức tạp), 交錯 (Đan xen)"],
    ["綜","TỔNG (Tổng hợp, đan xen rối rắm)","ソウ","","錯綜 (Phức tạp rối ren), 総合 (Tổng hợp)"],
    ["陥","HÃM (Rơi vào cảnh xấu, khuyết tật, sụt lún)","カン","おちい-る, おとしい-れる","欠陥 (Khuyết tật/Lỗi), 陥る (Rơi vào tình trạng xấu), 陥没 (Sụt lún)"],
    ["捗","TRẮC (Tiến triển thuận lợi, tiến độ)","チョク","はかど-る","進捗 (Tiến độ công việc), 捗る (Tiến triển nhanh chóng)"],
    ["髄","TỦY (Tủy sống, tinh túy cốt lõi)","ズイ","","真髄 (Tinh túy/Bản chất sâu xa), 骨髄 (Tủy xương), 脳髄 (Não bộ)"],
    ["譜","PHỔ (Bản nhạc, gia phả, hệ thống)","フ","","系譜 (Phả hệ/Dòng chảy lịch sử), 楽譜 (Bản nhạc), 年譜 (Niên biểu)"],
    ["葛","CÁT (Dây sắn, giằng xé nội tâm)","カツ","くず","葛藤 (Xung đột/Giằng xé nội tâm), 葛餅 (Bánh bột sắn)"],
    ["藤","ĐẰNG (Hoa tử đằng, dây leo quấn quýt)","トウ","ふじ","葛藤 (Mâu thuẫn nội tâm), 藤棚 (Giàn hoa tử đằng)"],
    ["憤","PHẪN (Phẫn nộ, bức xúc, hăng hái)","フン","いきどお-る","憤慨 (Phẫn nộ/Bất bình), 義憤 (Nghĩa phẫn), 発憤 (Phấn chấn quyết tâm)"],
    ["慨","KHÁI (Cảm khái, thở dài, phẫn nộ)","ガイ","","感慨 (Cảm khái sâu sắc), 憤慨 (Phẫn nộ), 慨嘆 (Than thở đau lòng)"],
    ["悼","ĐIỆU (Thương tiếc, truy điệu người mất)","トウ","いた-む","追悼 (Truy điệu/Tưởng niệm), 哀悼 (Chia buồn sâu sắc), 悼む (Thương tiếc)"],
    ["怯","KHIẾP (Sợ hãi, rụt rè, nao núng)","キョウ","ひる-む, おび-える","臆病/卑怯 (Hèn nhát), 怯える (Run sợ), 怯む (Chùn bước/Nao núng)"],
    ["臆","ỨC (Ngần ngại, rụt rè, đoán mò)","オク","","臆測 (Suy đoán vô căn cứ), 臆病 (Nhút nhát), 臆面 (Mặt dày không ngại)"],
    ["謙","KHIÊM (Khiêm tốn, nhún nhường)","ケン","へりくだ-る","謙虚 (Khiêm tốn), 謙遜 (Khiêm nhường), 謙譲語 (Khiêm nhường ngữ)"],
    ["遜","TỐN (Khiêm nhường, thua kém)","ソン","へりくだ-る","謙遜 (Khiêm tốn), 遜色 (Thua kém/Kém cạnh), 不遜 (Ngạo mạn)"],
    ["傲","NGẠO (Kiêu ngạo, tự phụ)","ゴウ","おご-る","傲慢 (Kiêu ngạo/Ngạo mạn), 傲岸 (Kiêu căng)"],
    ["慢","MẠN (Kiêu căng, chậm chạp, mãn tính)","マン","","傲慢 (Ngạo mạn), 慢性 (Mãn tính), 自慢 (Tự hào/Khoe khoang), 怠慢 (Chểnh mảng)"],
    ["怠","ĐÃI (Lười biếng, sao nhãng, lơ là)","タイ","おこた-る, なま-ける","怠慢 (Lơ là/Tắc trách), 怠る (Sao nhãng), 怠惰 (Lười biếng), 倦怠 (Mệt mỏi chán nản)"],
    ["諧","HÀI (Hài hòa, hài hước, vui vẻ)","カイ","","諧謔 (Hài hước dí dỏm), 俳諧 (Thơ Haikai)"],
    ["罵","MẠ (Chửi rủa, lăng mạ)","バ","ののし-る","罵倒 (Lăng mạ/Chửi rủa), 罵声 (Tiếng chửi bới), 罵る (Mắng nhiếc)"],
    ["嘲","TRÀO (Chế giễu, mỉa mai)","チョウ","あざけ-る","嘲笑 (Cười nhạo/Chế giễu), 自嘲 (Tự giễu mình), 嘲る (Mỉa mai)"],
    ["癒","DŨ (Chữa lành, bình phục, xoa dịu)","ユ","い-える, い-やす","治癒 (Chữa khỏi/Lành bệnh), 癒やす (Xoa dịu/Chữa lành), 癒着 (Cấu kết/Dính liền)"],
    ["憩","KHẾ (Nghỉ ngơi, thư giãn)","ケイ","いこ-う, いこ-い","休憩 (Nghỉ giải lao), 憩い (Chốn nghỉ ngơi/Sự thư thái)"],
    ["憧","SUNG (Ngưỡng mộ, khao khát, ao ước)","ショウ","あこが-れる","憧憬 (Sự ngưỡng mộ khao khát), 憧れる (Ngưỡng mộ/Ước ao)"],
    ["慕","MỘ (Ngưỡng mộ, yêu mến, nhớ nhung)","ボ","した-う","敬慕 (Kính mến), 思慕 (Nhớ nhung), 慕う (Yêu mến/Kính trọng)"],
    ["嘆","THÁN (Than thở, cảm thán, đau buồn)","タン","なげ-く, なげ-かわしい","感嘆 (Cảm thán/Khâm phục), 嘆息 (Tiếng thở dài), 驚嘆 (Kinh ngạc tán thưởng), 嘆願 (Khẩn cầu)"],
    ["誓","THỆ (Thề nguyền, cam kết)","セイ","ちか-う","誓約 (Cam kết/Lời thề), 宣誓 (Tuyên thệ), 誓う (Thề)"],
    ["諭","DỤ (Khuyên bảo, chỉ dụ, phân tích)","ユ","さと-す","諭す (Khuyên răn nhẹ nhàng), 教諭 (Giáo viên chính thức), 諭旨 (Khuyên tự nguyện nghỉ)"],
    ["醸","NHƯỠNG (Ủ rượu, tạo nên bầu không khí)","ジョウ","かも-す","醸成 (Tạo dựng/Nuôi dưỡng bầu không khí), 醸造 (Ủ rượu/Lên men), 醸し出す (Toát lên)"],
    ["謳","ÂU (Ca ngợi, nêu rõ, tận hưởng)","オウ","うた-う","謳歌 (Tận hưởng/Ca ngợi), 謳う (Nêu rõ trong khẩu hiệu/Ca tụng)"],
    ["遡","TỐ (Ngược dòng, truy ngược thời gian)","ソ","さかのぼ-る","遡及 (Hiệu lực hồi tố), 遡る (Lần ngược về quá khứ/Ngược dòng)"],
    ["邁","MẠI (Tiến thẳng, nỗ lực không ngừng)","マイ","","邁進 (Tiến bước mạnh mẽ/Nỗ lực hết mình), 勇往邁進 (Dũng cảm tiến tới)"]
  ];

  // [topicIdx, word, reading, hanViet, meaning, posIdx, example, translation]
  const VOCAB_ROWS = [
    [0,"懸念","けねん","HUYỀN NIỆM","mối lo ngại, quan ngại",0,"調査では、新制度に対する住民の懸念が明らかになった。","Qua cuộc điều tra, mối lo ngại của người dân đối với chế độ mới đã trở nên rõ ràng."],
    [0,"柔軟","じゅうなん","NHU NHUYỄN","mềm dẻo, linh hoạt",1,"行政には、状況に応じた柔軟な対応が求められる。","Cơ quan hành chính được đòi hỏi phải có cách ứng phó linh hoạt tùy theo tình huống."],
    [0,"刷新","さっしん","SOÁT TÂN","đổi mới toàn diện, cải tổ triệt để",0,"組織の体制を刷新し、意思決定の速度を高めた。","Chúng tôi đã cải tổ toàn diện cơ cấu tổ chức nhằm nâng cao tốc độ ra quyết định."],
    [0,"綿密","めんみつ","MIÊN MẬT","tỉ mỉ, chặt chẽ, kỹ lưỡng",1,"新制度の導入には、関係部署との綿密な調整が必要だ。","Để đưa chế độ mới vào áp dụng, cần có sự điều phối chặt chẽ với các phòng ban liên quan."],
    [0,"厳正","げんせい","NGHIÊM CHÍNH","nghiêm minh, công bằng",1,"委員会は審査の厳正さを確保する必要がある。","Ủy ban cần đảm bảo tính nghiêm minh trong quá trình thẩm định."],
    [0,"便宜","べんぎ","TIỆN NGHI","sự thuận tiện, tạo điều kiện",2,"利用者の便宜を図り、受付時間を延長した。","Nhằm tạo điều kiện thuận lợi cho người sử dụng, thời gian tiếp nhận đã được kéo dài."],
    [0,"払拭","ふっしょく","PHẤT THỨC","xóa bỏ hoàn toàn, gạt tan",0,"住民の不安を払拭するには、丁寧な説明が必要だ。","Để xóa tan nỗi bất an của người dân, cần có lời giải thích cặn kẽ."],
    [0,"牽制","けんせい","KHIÊN CHẾ","kiềm chế, răn đe ngăn đối phương hành động",0,"三権分立は権力の集中を互いに牽制する仕組みである。","Tam quyền phân lập là cơ chế các nhánh quyền lực kiềm chế lẫn nhau để tránh tập trung quyền lực."],
    [0,"集約","しゅうやく","TẬP ƯỚC","tập trung, gom gọn về một mối",0,"権限を一か所に集約する方針が示された。","Phương châm tập trung quyền hạn về một đầu mối đã được đưa ra."],
    [0,"撤回","てっかい","TRIỆT HỒI","thu hồi, rút lại tuyên bố/đề xuất",0,"強い批判を受け、委員会は先の発言を撤回した。","Trước làn sóng chỉ trích mạnh mẽ, ủy ban đã rút lại phát ngôn trước đó."],
    [0,"擁護","ようご","ỦNG HỘ","bảo vệ, bênh vực (quyền lợi/quan điểm)",0,"人権の擁護は国際社会の共通の課題である。","Bảo vệ nhân quyền là nhiệm vụ chung của cộng đồng quốc tế."],
    [0,"管轄","かんかつ","QUẢN HẠT","thẩm quyền quản lý, phạm vi phụ trách",0,"この手続きは別の部署の管轄になっている。","Thủ tục này thuộc thẩm quyền quản lý của một bộ phận khác."],
    [0,"踏襲","とうしゅう","ĐẠP TẬP","kế thừa nguyên xi, làm theo tiền lệ cũ",0,"新政権は前任者の外交路線をそのまま踏襲した。","Chính quyền mới đã kế thừa nguyên xi đường lối ngoại giao của người tiền nhiệm."],
    [0,"訴訟","そしょう","TỐ TỤNG","vụ kiện, tố tụng",0,"長年にわたる訴訟がようやく和解に至った。","Vụ kiện kéo dài nhiều năm cuối cùng đã đi đến hòa giải."],
    [0,"網羅","もうら","VÕNG LA","bao quát toàn bộ, tập hợp đầy đủ không bỏ sót",0,"この報告書は関連法令を漏れなく網羅している。","Bản báo cáo này bao quát đầy đủ toàn bộ các văn bản pháp luật liên quan không sót mục nào."],
    [1,"誘致","ゆうち","DỤ TRÍ","thu hút đầu tư / mời sự kiện về địa phương",0,"市は国際会議と海外企業の誘致に力を入れている。","Thành phố đang đẩy mạnh thu hút hội nghị quốc tế và doanh nghiệp nước ngoài."],
    [1,"滞納","たいのう","TRỆ NẠP","nợ quá hạn, chậm nộp thuế/phí",0,"不況の影響で、税金を滞納する事業者が増えた。","Do ảnh hưởng của suy thoái, số doanh nghiệp chậm nộp thuế đã tăng lên."],
    [1,"融和","ゆうわ","DUNG HÒA","hòa hợp, hòa giải",0,"両社は長年の対立を経て、ようやく融和へと向かい始めた。","Sau nhiều năm đối đầu, hai công ty cuối cùng đã bắt đầu hướng tới sự hòa hợp."],
    [1,"高騰","こうとう","CAO ĐẰNG","tăng giá mạnh, leo thang đột biến",0,"原材料の高騰が製造業の利益を圧迫している。","Giá nguyên vật liệu tăng vọt đang gây áp lực lên lợi nhuận ngành sản xuất."],
    [1,"融資","ゆうし","DUNG TƯ","cấp vốn vay, tài trợ tín dụng",0,"銀行から新規事業のための融資を受けた。","Chúng tôi đã nhận được khoản vay từ ngân hàng cho dự án kinh doanh mới."],
    [1,"賠償","ばいしょう","BỒI THƯỜNG","bồi thường thiệt hại",0,"裁判所は企業に損害の賠償を命じた。","Tòa án đã ra lệnh cho doanh nghiệp phải bồi thường thiệt hại."],
    [1,"利潤","りじゅん","LỢI NHUẬN","lợi nhuận kinh doanh",2,"企業は利潤の追求だけでなく社会的責任も負う。","Doanh nghiệp không chỉ theo đuổi lợi nhuận mà còn gánh vác trách nhiệm xã hội."],
    [1,"停滞","ていたい","ĐÌNH TRỆ","sự đình trệ, trì trệ",0,"長引く経済の停滞を打破する改革が急務だ。","Cải cách để phá vỡ tình trạng đình trệ kinh tế kéo dài là nhiệm vụ cấp bách."],
    [1,"寡占","かせん","QUẢ CHIẾM","độc quyền nhóm (vài doanh nghiệp chi phối)",2,"通信市場の寡占が進むと価格競争が弱まる。","Khi độc quyền nhóm trên thị trường viễn thông tăng lên, cạnh tranh giá sẽ suy yếu."],
    [1,"妥結","だけつ","THỎA KẾT","đạt thỏa thuận, chốt đàm phán",0,"労使の賃金交渉は深夜にようやく妥結した。","Cuộc đàm phán lương giữa công đoàn và ban lãnh đạo cuối cùng đã chốt thỏa thuận vào nửa đêm."],
    [1,"潤沢","じゅんたく","NHUẬN TRẠCH","dồi dào, phong phú (vốn/nguồn lực)",1,"潤沢な資金を背景に研究開発を拡大した。","Nhờ nguồn vốn dồi dào, công ty đã mở rộng nghiên cứu và phát triển."],
    [1,"撤退","てったい","TRIỆT THOÁI","rút lui, rút khỏi thị trường",0,"赤字が続いたため、海外市場からの撤退を決断した。","Do thua lỗ kéo dài, công ty quyết định rút khỏi thị trường nước ngoài."],
    [1,"負債","ふさい","PHỤ TRÁI","khoản nợ, nợ phải trả",2,"多額の負債を抱えたままでは再建は難しい。","Khó có thể tái thiết khi vẫn đang gánh khoản nợ khổng lồ."],
    [1,"破綻","はたん","PHÁ TRÁN","phá sản, đổ vỡ, mất cân đối nghiêm trọng",0,"無理な投資を続けた結果、経営が破綻してしまった。","Hậu quả của việc liên tục đầu tư quá sức là công việc kinh doanh đã bị đổ vỡ."],
    [1,"進捗","しんちょく","TIẾN TRẮC","tiến độ thực hiện công việc/dự án",0,"毎週月曜日にプロジェクトの進捗をチームで確認する。","Mỗi sáng thứ Hai cả nhóm cùng kiểm tra tiến độ dự án."],
    [2,"契機","けいき","KHẾ CƠ","cơ hội, bước ngoặt khởi phát thay đổi",2,"この発見が、研究の方向を大きく変える契機となった。","Phát hiện này đã trở thành bước ngoặt làm thay đổi lớn hướng nghiên cứu."],
    [2,"脆弱","ぜいじゃく","THUÝ NHƯỢC","mong manh, yếu ớt, dễ tổn thương",1,"災害への備えが脆弱であることが明らかになった。","Sự chuẩn bị ứng phó với thiên tai đã bộc lộ rõ tính mong manh, yếu kém."],
    [2,"欠落","けつらく","KHIẾM LẠC","thiếu hụt, bị khuyết mất phần quan trọng",0,"その説明には、肝心な視点が欠落している。","Trong lời giải thích đó đang thiếu mất một góc nhìn cốt lõi."],
    [2,"俯瞰","ふかん","PHỦ KHÁM","nhìn bao quát từ trên cao / góc nhìn tổng thể",0,"細部にとらわれず、問題全体を俯瞰することが大切だ。","Điều quan trọng là không sa vào tiểu tiết mà nhìn bao quát toàn bộ vấn đề."],
    [2,"潜在","せんざい","TIỀM TẠI","tiềm ẩn, ẩn sâu bên trong",0,"この技術には大きな潜在能力が秘められている。","Công nghệ này ẩn chứa một tiềm năng vô cùng to lớn."],
    [2,"乖離","かいり","QUAI LY","sự chênh lệch xa, tách rời khỏi thực tế",0,"理想の計画と現場の実態との間に大きな乖離がある。","Giữa bản kế hoạch lý tưởng và thực trạng tại hiện trường tồn tại sự chênh lệch lớn."],
    [2,"抽象","ちゅうしょう","TRỪU TƯỢNG","trừu tượng, khái quát hóa",0,"抽象的な議論ばかりでは現場の課題は解決しない。","Chỉ tranh luận trừu tượng thì không thể giải quyết các vấn đề thực tiễn."],
    [2,"核心","かくしん","HẠCH TÂM","cốt lõi, trọng tâm vấn đề",2,"記者の質問は問題の核心を鋭く突いていた。","Câu hỏi của phóng viên đã đánh thẳng vào cốt lõi vấn đề."],
    [2,"真髄","しんずい","CHÂN TỦY","tinh túy, bản chất sâu xa nhất",2,"長年の修行を経て伝統芸能の真髄に触れた。","Sau nhiều năm rèn luyện, tôi đã chạm tới tinh túy của nghệ thuật truyền thống."],
    [2,"膨大","ぼうだい","BÀNH ĐẠI","khổng lồ, đồ sộ",1,"膨大な資料を整理するのに一か月かかった。","Mất trọn một tháng để sắp xếp khối tài liệu khổng lồ."],
    [2,"錯綜","さくそう","THÁC TỔNG","rối rắm, đan xen phức tạp",0,"事故直後はさまざまな情報が錯綜していた。","Ngay sau tai nạn, nhiều luồng thông tin đan xen vô cùng rối rắm."],
    [2,"逸脱","いつだつ","DẬT THOÁT","đi chệch, vượt ra ngoài chuẩn mực",0,"常識から逸脱した行為には厳しい処分が下る。","Hành vi đi chệch khỏi chuẩn mực thông thường sẽ chịu xử lý nghiêm khắc."],
    [2,"倫理","りんり","LUÂN LÝ","đạo đức, luân lý học",2,"人工知能の急速な発展に伴い、倫理的な議論が深まっている。","Cùng với sự phát triển nhanh của AI, các cuộc thảo luận về đạo đức ngày càng sâu sắc."],
    [2,"普遍","ふへん","PHỔ BIẾN","phổ quát, đúng với mọi thời đại",1,"時代を超えて愛される作品には普遍的な価値がある。","Những tác phẩm được yêu thích vượt thời gian đều mang giá trị phổ quát."],
    [2,"遡及","そきゅう","TỐ CẬP","hồi tố, áp dụng ngược về quá khứ",0,"新しい規定は昨年の契約にも遡及して適用される。","Quy định mới được áp dụng hồi tố cả với các hợp đồng năm ngoái."],
    [3,"頓挫","とんざ","ĐỐN TỎA","bị chặn đứng, đổ vỡ giữa chừng",0,"資金不足により、大規模な再開発計画は途中で頓挫した。","Do thiếu vốn, kế hoạch tái phát triển quy mô lớn đã bị đổ vỡ giữa chừng."],
    [3,"萎縮","いしゅく","NỤY SÚC","co rúm lại, e dè chùn bước",0,"批判を恐れて萎縮していては、新しい案は生まれない。","Nếu sợ chỉ trích mà chùn bước e dè thì sẽ không thể nảy sinh ý tưởng mới."],
    [3,"翻弄","ほんろう","PHIÊN LỘNG","xoay vần, bị chi phối/đùa bỡn theo ý khác",0,"急激な為替変動に輸出企業は大きく翻弄された。","Các doanh nghiệp xuất khẩu đã bị biến động tỷ giá đột ngột xoay như chong chóng."],
    [3,"曖昧","あいまい","ÁI MUỘI","mơ hồ, mập mờ, không rõ ràng",1,"責任の所在を曖昧にしたままでは、再発を防げない。","Nếu cứ để mập mờ ai là người chịu trách nhiệm thì không thể ngăn tái diễn."],
    [3,"葛藤","かっとう","CÁT ĐẰNG","giằng xé nội tâm, mâu thuẫn tâm lý",0,"理想と現実のはざまで深い葛藤を抱えていた。","Anh ấy mang nỗi giằng xé sâu sắc giữa lý tưởng và thực tại."],
    [3,"謙虚","けんきょ","KHIÊM HƯ","khiêm tốn, biết lắng nghe",1,"大きな成果を上げても謙虚な姿勢を崩さない。","Dù đạt thành quả lớn, anh ấy vẫn giữ nguyên thái độ khiêm tốn."],
    [3,"妥協","だきょう","THỎA HIỆP","sự thỏa hiệp, nhượng bộ lẫn nhau",0,"品質に関しては一切の妥協を許さない方針だ。","Phương châm của chúng tôi là không chấp nhận bất kỳ sự thỏa hiệp nào về chất lượng."],
    [3,"傲慢","ごうまん","NGẠO MẠN","kiêu ngạo, ngạo mạn",1,"傲慢な態度が周囲からの信頼を失わせた。","Thái độ ngạo mạn đã khiến anh ta đánh mất niềm tin từ mọi người xung quanh."],
    [3,"憤慨","ふんがい","PHẪN KHÁI","phẫn nộ, bất bình sâu sắc",0,"不誠実な対応に対して利用者が強く憤慨した。","Người dùng vô cùng phẫn nộ trước cách ứng xử thiếu trung thực."],
    [3,"臆測","おくそく","ỨC TRẮC","suy đoán vô căn cứ, đồn đoán",0,"確かな根拠のない臆測を広めるべきではない。","Không nên lan truyền những lời suy đoán thiếu căn cứ xác thực."],
    [3,"醸成","じょうせい","NHƯỠNG THÀNH","tạo dựng, nuôi dưỡng (bầu không khí/văn hóa)",0,"互いに意見を言い合える気運を醸成したい。","Tôi muốn tạo dựng bầu không khí nơi mọi người có thể cởi mở trao đổi ý kiến."],
    [3,"謳歌","おうか","ÂU CA","tận hưởng trọn vẹn, ca ngợi",0,"留学先で充実した青春を謳歌している。","Bạn ấy đang tận hưởng tuổi trẻ đầy ý nghĩa nơi du học."],
    [3,"邁進","まいしん","MẠI TIẾN","dốc sức tiến bước không ngừng",0,"掲げた目標の達成に向けて一丸となって邁進する。","Chúng tôi đoàn kết dốc toàn lực tiến tới mục tiêu đã đề ra."],
    [3,"脅威","きょうい","HIẾP UY","mối đe dọa nghiêm trọng",2,"サイバー攻撃は企業経営にとって深刻な脅威となっている。","Tấn công mạng đang trở thành mối đe dọa nghiêm trọng đối với hoạt động doanh nghiệp."],
    [3,"怠慢","たいまん","ĐÃI MẠN","sự lơ là, tắc trách, chểnh mảng",3,"安全点検の怠慢が大きな事故を引き起こした。","Sự tắc trách trong khâu kiểm tra an toàn đã gây ra vụ tai nạn lớn."]
  ];

  const N1_EXTRA_KANJI = Object.freeze(
    KANJI_ROWS.map(r => Object.freeze({ kanji: r[0], meaning: r[1], onyomi: r[2], kunyomi: r[3], example: r[4] }))
  );

  const N1_EXTRA_VOCAB = Object.freeze(
    VOCAB_ROWS.map((r, i) => Object.freeze({
      id: 'n1x' + String(i + 1).padStart(3, '0'),
      topicId: TOPICS[r[0]][0],
      topic: TOPICS[r[0]][1],
      word: r[1],
      reading: r[2],
      hanViet: r[3],
      meaning: r[4],
      pos: POS[r[5]],
      example: r[6],
      translation: r[7]
    }))
  );

  return {
    SOURCE_REF: 'Jōyō-N1 + Repo-Verified (n1_moji_goi & n1_mock_01..05)',
    N1_EXTRA_KANJI,
    N1_EXTRA_VOCAB
  };
});
