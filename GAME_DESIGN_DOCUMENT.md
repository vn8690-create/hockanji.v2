# GAME DESIGN DOCUMENT — KANJI QUEST (日本語冒険)

> **Milestone 1 Deliverable (Agent 3 – Game Design)**  
> **Triết lý thiết kế:** *"Học được thật, chơi được thật, dữ liệu đúng."* — Kết hợp chiều sâu học thuật của WaniKani & Kanji Study, nhịp độ gây nghiện tích cực của Duolingo, và cảm giác phiêu lưu nhập vai của RPG Nhật Bản (hoàn toàn nguyên bản, không sao chép tài sản độc quyền).

---

## 1. Vòng Lặp RPG Cốt Lõi (Core RPG Loop)

Người chơi nhập vai **Lữ Khách Nhật Ngữ (冒険者)** băng qua **5 Vùng Đất JLPT** trên bản đồ Nhật Bản cách điệu:

| Cấp độ | Tên Vùng Đất (RPG Region) | Chủ đề thị giác | Mục tiêu học thuật chính | Boss Thử Thách Cổng Vùng |
|:---:|---|---|---|---|
| **N5** | **Làng Hoa Anh Đào (桜の里)** | Sắc hồng anh đào & giấy Washi ấm | 99 Kanji, 30+ từ vựng (171 từ ghép), 60 ngữ pháp, 24 bài đọc | Cổng JLPT N5 (43 câu / 60 phút) |
| **N4** | **Phố Cổ Kyoto (古都の道)** | Đỏ son Torii & tre xanh lục bảo | 186 Kanji, 60 từ vựng, 63 ngữ pháp, 16 bài đọc | Cổng JLPT N4 (57 câu / 80 phút) |
| **N3** | **Cảng Biển Yokohama (青海の港)** | Xanh chàm Aizome & sóng biển | 367 Kanji, 49+ từ vựng, 114 ngữ pháp sạch, Bài đọc N3 | Cổng JLPT N3 (74 câu / 100 phút) |
| **N2** | **Đỉnh Núi Phú Sĩ (富士の峰)** | Xanh hoàng hôn & vàng kim Kintsugi | 210 Kanji, 120 từ vựng, 123 ngữ pháp sạch, Bài đọc N2 | Cổng JLPT N2 (71 câu / 105 phút) |
| **N1** | **Hoàng Thành Ánh Trăng (月光の城)** | Tím indigo đêm & bạc nguyệt quang | 134 Kanji, 83 từ vựng, Ngữ pháp & Đọc hiểu N1 | Đại Thử Thách JLPT N1 (5 bộ × 68 câu / 110 phút) |

> **Lưu ý mở khóa linh hoạt:** Người học ở trình độ trung/cao cấp (ví dụ đã có N4/N3) **KHÔNG bị khóa cứng phải cày từ N5** — có thể chọn ngay Vùng mục tiêu để luyện tập tự do, đồng thời tiến trình RPG vẫn ghi nhận riêng từng vùng và tổng cấp độ nhân vật.

### Vòng Lặp Hành Động (Play-Learn-Reward Loop)
1. **Khởi hành (HOME):** Xem Nhiệm vụ hàng ngày, Streak, và thẻ *"Gợi ý hôm nay"* (chọn tự động từ `ReviewEngine` dựa trên câu sai/kỹ năng yếu).
2. **Học & Chơi (KANJI / VOCABULARY / GRAMMAR):** Hoàn thành phiên ngắn **3–5 phút** (8–10 câu hoặc 1 trận đấu) với phản hồi tức thì + giải thích tiếng Việt.
3. **Thu hoạch (REWARD):** Nhận XP hợp lệ, Coin (Koban 小判), tăng Combo, tiến độ Nhiệm vụ ngày, và cập nhật thẻ SRS.
4. **Chinh phục (CHALLENGE):** Vượt Đọc hiểu, Sổ Câu Sai (Mistake Boss), và Đề thi thử JLPT chuẩn để nhận Huy hiệu Vùng & phân tích điểm yếu.

---

## 2. Thiết Kế Chi Tiết 6 Game Mode Trong KANJI WORKSHOP

### GAME 1: KANJI COMBINATION (Ghép Từ Kanji)
- **Mục tiêu học tập:** Hiểu cách 2–4 chữ Kanji ghép lại tạo thành từ vựng có nghĩa mới và nắm vững cách đọc Kana.
- **Cơ chế chơi:**
  - Trên bảng hiển thị **khay đích (2–3 ô vuông trống)** kèm **gợi ý nghĩa tiếng Việt** (và tùy chọn độ khó nâng cao: ẩn nghĩa, chỉ hiện câu ví dụ có ô trống).
  - Phía dưới là **lưới 6–9 ô Kanji vuông** (gồm các chữ cấu thành từ đúng + chữ gây nhiễu cùng cấp JLPT).
  - Người chơi **kéo-thả (Drag & Drop)** HOẶC **chạm liên tiếp (Tap-to-Slot)** HOẶC **dùng phím mũi tên + Enter/Space** để đặt Kanji vào khay.
  - **Ví dụ:** Ô gợi ý *"Bệnh viện"* → người chơi chọn/kéo `病` + `院` → ghép thành **`病院`** (`びょういん`).
- **Kiểm tra đáp án & Phản hồi:**
  - `AnswerValidationEngine` đối chiếu với **từ điển 404+ từ ghép đã xác minh** (kể cả trường hợp người chơi ghép được một từ hợp lệ khác tồn tại trong dataset → ghi nhận hợp lệ hoặc báo *"Từ hợp lệ, nhưng hãy tìm từ có nghĩa [X]"*).
  - **Khi đúng:** Hiệu ứng khớp ô vuông phát sáng + thẻ kết quả hiện **Từ ghép + Kana + Âm Hán Việt từng chữ + Nghĩa tiếng Việt + Câu ví dụ (nếu có) + nút nghe TTS**.
  - **Khi sai:** Rung nhẹ ô sai, **gợi ý từng bước** (Mức 1: hiện âm Hán Việt của từng ô trống; Mức 2: khóa sẵn chữ đầu tiên), và giải thích nghĩa của các chữ người chơi vừa ghép nhầm.

### GAME 2: RADICAL PUZZLE (Ghép Bộ Thủ / Thành Phần)
- **Mục tiêu học tập:** Hiểu cấu tạo trực quan của Kanji để nhớ mặt chữ bền vững theo phương pháp WaniKani.
- **Ràng buộc dữ liệu nghiêm ngặt:** Chỉ chạy trên tập Kanji có bản ghi `verified === true` trích xuất từ **KanjiVG / KRADFILE** + tên/nghĩa bộ thủ chuẩn 214 bộ Khang Hy. **Không bao giờ tự suy diễn bộ thủ.**
- **Cơ chế chơi:**
  - Hiển thị **khung bố cục cấu trúc Kanji** (Trái–Phải `hen/tsukuri` ⿰, Trên–Dưới `kanmuri/ashi` ⿱, Bao quanh `kamae/tare/nyo` ⿵/⿸/⿺) cùng nghĩa đích (VD: *"Thanh — trong sạch"*).
  - Người chơi kéo hoặc chạm đúng các mảnh bộ thủ (VD: `氵` *Thủy/Nước* + `青` *Thanh/Xanh*) đặt vào đúng vị trí bố cục → hợp nhất thành **`清`**.
  - **Chế độ học & gợi ý:** Chạm vào mảnh bộ thủ hiện tooltip ngắn tên bộ + nghĩa gốc; khi sai, highlight vùng vị trí bố cục và giải thích vai trò ngữ nghĩa/âm đọc của từng thành phần.

### GAME 3: KANJI READING (Đọc Đúng Onyomi / Kunyomi)
- **Mục tiêu học tập:** Phân biệt rạch ròi âm On (Hán Nhật — thường dùng trong từ ghép) và âm Kun (thuần Nhật — thường đứng riêng/kèm okurigana).
- **Cơ chế chơi:**
  - Hiển thị thẻ Kanji lớn kèm thẻ nhiệm vụ rõ ràng: **"Chọn âm ONYOMI"** (màu chàm) hoặc **"Chọn âm KUNYOMI"** (màu đỏ son), kèm 1 từ ví dụ ngữ cảnh.
  - 4 đáp án là cách đọc cùng cấp JLPT (1 đáp án đúng + 3 đáp án nhiễu có hình thái tương đồng từ dataset).
  - Sau khi trả lời, `AudioService` tự động đọc phát âm (nếu không mute) và hiển thị đầy đủ cả On, Kun, Hán Việt và ví dụ.
  - **An toàn dữ liệu `"None"`:** Tự động chỉ hỏi Onyomi nếu chữ có Onyomi hợp lệ; chỉ hỏi Kunyomi nếu chữ có Kunyomi hợp lệ.

### GAME 4: KANJI MEMORY (Lật / Ghép Cặp Trí Nhớ)
- **Mục tiêu học tập:** Tăng tốc độ phản xạ nhận diện mặt chữ.
- **3 chế độ con linh hoạt:**
  1. **Kanji ↔ Âm Hán Việt** (VD: `山` ↔ `SƠN`)
  2. **Kanji ↔ Nghĩa Tiếng Việt** (VD: `山` ↔ `Núi`)
  3. **Kanji ↔ Cách Đọc Kana** (VD: `山` ↔ `やま / サン`)
- **Cơ chế chơi:**
  - Lưới **4×3 (6 cặp)** trên Mobile hoặc **4×4 (8 cặp)** trên Desktop để ô đủ lớn dễ chạm.
  - Hai chế độ nhỏ: *Ghép trực tiếp (Match Board — 2 cột)* cho nhịp nhanh và *Lật bài (Flip Memory)* cho rèn trí nhớ.
  - Chuỗi ghép đúng liên tiếp tăng **Combo Multiplier (`×1.5`, `×2`)**; hoàn thành ít lượt sai đạt 3 sao.

### GAME 5: KANJI WRITING (Xưởng Luyện Viết & Chấm Điểm)
- **Kế thừa & nâng cấp trực tiếp từ module cũ (`script.js:907–1449`):**
  - Tái sử dụng lõi `KanjiVG` + thuật toán lấy mẫu 24 điểm + `ChamDiemChuViet`.
  - **Mở khóa đầy đủ N5 → N1** (thay vì chỉ N5).
  - **2 chế độ:**
    1. *Luyện tập có dẫn hướng:* Xem hoạt ảnh thứ tự nét, bật/tắt lưới nét mờ, chỉnh độ mờ, nút *"Gợi ý nét tiếp theo"* vẽ đường nét đứt động cho nét kế tiếp.
    2. *Thử thách Viết Nhớ (Blind Write):* Ẩn chữ mẫu, chỉ hiện Hán Việt + Nghĩa + Cách đọc; chấm điểm 0–100 (phản hồi màu xanh/vàng/đỏ theo từng nét + báo sai số nét).

### GAME 6: KANJI BATTLE (Chiến Đấu RPG)
- **Mục tiêu học tập:** Ôn tập tổng hợp đa kỹ năng dưới áp lực nhẹ kích thích ghi nhớ chủ động.
- **Cơ chế chơi:**
  - Mỗi Vùng N5–N1 có các **Linh thú / Thủ vệ** (VD: *Hồ Ly Anh Đào* N5, *Tengu Kyoto* N4, *Long Vương Biển Cả* N3, *Thần Núi Phú Sĩ* N2, *Tướng Quân Ánh Trăng* N1) với thanh HP (100–200 HP).
  - Người chơi có **3–5 Tim (HP)** và thanh **Nộ khí Combo**.
  - Mỗi lượt ra 1 câu hỏi hỗn hợp (Reading / Hán Việt / Nghĩa / Ghép từ nhanh):
    - **Trả lời đúng:** Gây sát thương (`20 dmg` chuẩn; `35 dmg` chí mạng khi Combo ≥ 3 hoặc trả lời nhanh < 4 giây).
    - **Trả lời sai:** Đối thủ phản công (-1 Tim), hiện ngay **thẻ giải thích nhanh** và đưa chữ đó vào hàng đợi `ReviewEngine` (SRS).
    - **Kỹ năng hỗ trợ (1 lần/trận):** *Khiên Gợi Ý* (loại 2 đáp án sai) hoặc *Hồi Phục* (khi đạt Combo 5).
  - **Chiến thắng:** Nhận XP + Coin + mở khóa Achievement/Danh hiệu vùng.

---

## 3. Thiết Kế 5 Game Mode Trong VOCABULARY WORLD

Mọi thẻ từ vựng bắt buộc hiển thị đầy đủ thông tin có sẵn từ `VocabAdapter`: **Kanji (nếu có) · Kana · Nghĩa tiếng Việt · Ví dụ + dịch (nếu có) · Cấp JLPT · Nút phát âm TTS**.

| # | Game Mode | Cơ chế cốt lõi | Dữ liệu đầu vào & Phản hồi |
|---:|---|---|---|
| 1 | **Match Word** | Nối 5 cặp Từ Nhật (Kanji/Kana) ↔ Nghĩa tiếng Việt trong 2 cột trực quan (chạm cặp hoặc kéo nối). | `VocabAdapter` (N5–N1). Sai rung nhẹ + hiện cặp đúng; xong hiện bảng tóm tắt kèm TTS. |
| 2 | **Listen & Choose** | `AudioService` phát âm từ (có nút nghe lại & nút chậm `0.75x`); người chơi chọn 1 trong 4 thẻ từ đúng. | `VocabAdapter` + TTS `ja-JP`. Nếu trình duyệt không có giọng Nhật → tự động hiện cảnh báo và chuyển sang chế độ *Nhìn Kana chọn Kanji/Nghĩa*. |
| 3 | **Fill in the Blank** | Câu ví dụ tiếng Nhật bị khuyết từ khóa `（　）` kèm bản dịch tiếng Việt (tùy chọn ẩn/hiện gợi ý); chọn hoặc kéo từ đúng vào chỗ trống. | Ưu tiên `cloze` gốc (`n4_moji_goi`), hoặc tự động tạo cloze an toàn từ `exampleJa` (`n5`, `n3`, `n2`). Hiển thị đầy đủ câu hoàn chỉnh + âm thanh sau lượt. |
| 4 | **Word Memory** | Lật thẻ ghép cặp Từ vựng ↔ Nghĩa / Kana theo từng Chủ đề (`topicId` như Đời sống, Công việc, Học tập). | `VocabAdapter` lọc theo `level` & `topicId`. |
| 5 | **Sentence Completion** | Hoàn thiện câu theo ngữ cảnh tự nhiên (chọn từ phù hợp sắc thái collocation/ngữ cảnh từ 4 phương án gần nghĩa). | Kết hợp `VocabAdapter` (`synonym`/`contrast`/`collocation`) + câu Mondai 文脈規定 trong ngân hàng N5–N2. Giải thích sắc thái sau mỗi lượt. |

---

## 4. Thiết Kế 5 Game Mode Trong GRAMMAR ARENA

**Quy tắc bắt buộc chung cho cả 5 chế độ:** Sau MỖI lượt trả lời (dù đúng hay sai), hệ thống **phải mở ngăn giải thích ngắn gọn** gồm: Mẫu ngữ pháp · Nghĩa tiếng Việt · Cách dùng/Giải thích · Câu hoàn chỉnh có Furigana + bản dịch tiếng Việt.

| # | Game Mode | Cơ chế cốt lõi | Cơ chế kiểm tra & Nguồn dữ liệu |
|---:|---|---|---|
| 1 | **Sentence Builder** | Sắp xếp các khối cụm từ tiếng Nhật thành câu hoàn chỉnh bằng kéo-thả hoặc chạm theo thứ tự (tương tự cơ chế xếp câu JLPT ★ nhưng sinh động dạng thẻ RPG). | Lấy từ câu ví dụ **đã qua bộ lọc sạch** (`isClean === true`) của `n5..n1_grammar.json` và câu ★ trong ngân hàng mock. |
| 2 | **Particle Challenge** | Điền đúng trợ từ (`は, が, を, に, で, へ, と, から, まで, も, の...`) vào ô trống trong câu có ngữ cảnh rõ ràng. | Trích xuất từ tập câu ngữ pháp N5–N3 đã xác minh 1 đáp án duy nhất; giải thích rõ vai trò ngữ pháp của trợ từ đúng vs trợ từ gây nhiễu. |
| 3 | **Grammar Quiz** | Trắc nghiệm chọn mẫu ngữ pháp đúng theo ngữ cảnh hoặc chọn nghĩa/cách dùng đúng của mẫu câu. | `GrammarAdapter` (375 mẫu duy nhất) + câu `文の文法` từ ngân hàng mock. |
| 4 | **Find the Mistake** | Hiển thị 1 câu tiếng Nhật chia thành 4 đoạn gạch chân (`A / B / C / D`); người chơi chạm vào đoạn chứa lỗi ngữ pháp/trợ từ và xem cách sửa đúng. | Dựng từ bộ quy tắc đối chiếu mẫu ngữ pháp kiểm chứng (chỉ 1 lỗi duy nhất, giải thích rõ nguyên nhân). |
| 5 | **Conversation Challenge** | Hội thoại 2 nhân vật (A nói → B đáp); người chơi chọn lời đáp tự nhiên và đúng ngữ pháp/kính ngữ nhất. | Nguồn từ hội thoại trong `reading/n5*.json`, `n4*.json` và câu hội thoại trong ngân hàng mock N5–N3; hỗ trợ nút nghe TTS lời nhân vật A. |

---

## 5. Thiết Kế Khu Vực CHALLENGE (JLPT N5–N1 + Đọc/Nghe + Phân Tích Điểm Yếu)

- **Đề thi thử JLPT N5–N1 (Tuyệt đối nguyên bản):**
  - Giữ nguyên **100%** cấu trúc đã kiểm chứng: N5 (`43Q / 60p`), N4 (`57Q / 80p`), N3 (`74Q / 100p × 2 bộ`), N2 (`71Q / 105p × 9 vòng`), N1 (`68Q / 110p × 5 bộ Beta`).
  - Giữ nguyên cụm bài đọc liên tiếp (`passageId`), đồng hồ đếm ngược, tạm dừng/khôi phục khi reload, và ẩn giải thích trong lúc thi.
  - **Nâng cấp sau khi nộp bài:** Bổ sung **Bảng Phân Tích Điểm Yếu theo Kỹ Năng** (Chữ Hán · Từ vựng · Ngữ pháp · Đọc hiểu — biểu đồ thanh % đúng) + nút **"Luyện ngay kỹ năng yếu nhất"** dẫn thẳng tới đúng game mode tương ứng, và tự động đưa câu sai vào `ReviewEngine`.
- **Reading Missions (Đọc hiểu Dokkai):** Tích hợp toàn bộ 43 bài đọc riêng N5–N1 + chế độ luyện cụm đọc hiểu; sửa dứt điểm lỗi TTS đọc lặp Furigana `<rt>`.
- **Mistake Boss (Ôn Sổ Câu Sai):** Biến danh sách câu sai SRS thành thử thách thanh tẩy lỗi sai để giữ sạch Sổ Câu Sai và nhận thưởng XP phục hồi.

---

## 6. Kiến Trúc Game Engine Độc Lập (8 Module Tách Rời Content Engine)

Game Engine được thiết kế hoàn toàn **stateless/pure theo sự kiện**, giao tiếp với Content Engine qua interface chuẩn và chỉ emit state sang UI Layer:

| # | Module | Trách nhiệm chính | Quy tắc chống lỗi & chống gian lận |
|---:|---|---|---|
| 1 | **`QuestionEngine`** | Nhận `{area, mode, level, count, weakIds}` từ UI → truy vấn Content Engine → áp dụng **Fisher-Yates duy nhất** để tạo bộ câu hỏi không trùng lặp, ưu tiên 30% nội dung đến hạn SRS. | Không bao giờ sửa mảng nguồn; đảm bảo luôn đủ 4 phương án duy nhất khác nhau. |
| 2 | **`AnswerValidationEngine`** | Kiểm tra đáp án theo dữ liệu chuẩn (hỗ trợ nhiều đáp án đúng hợp lệ ở Kanji Combination & Kanji Reading) → trả về `{isCorrect, expected, explanation, breakdown, entityId}`. | Tuyệt đối không chấm dựa trên chỉ số DOM; luôn chấm theo dữ liệu chuẩn hóa. |
| 3 | **`DragDropEngine`** | Hỗ trợ song song **Pointer Events (Touch + Mouse)**, **Tap-to-Select → Tap-to-Place** (siêu mượt 1 tay trên điện thoại), và **Keyboard (`Tab` / `Arrow` / `Enter` / `Esc`)**. | Tự khóa `touch-action: none` chỉ trên tile đang kéo để không chặn cuộn trang bình thường. |
| 4 | **`XPEngine`** | Tính XP theo hành động hợp lệ + thưởng Combo + thưởng hoàn thành phiên. Công thức cấp độ: `xpForLevel(L) = 100 * L + 25 * L * (L - 1)` (Level 1→2 cần 100 XP, mượt ở giai đoạn đầu, sâu ở giai đoạn sau). | **Chống farm XP bằng Refresh:** Mỗi phiên chơi/bài học được cấp `sessionId` + `idempotencyKey`. Chỉ cộng XP **1 lần duy nhất** khi trạng thái chuyển `in_progress → completed` hợp lệ; refresh giữa chừng hoặc chơi lại cùng bài đã hoàn thành trong ngày áp dụng giảm dần (diminishing returns: 100% lần 1 → 30% ôn tập → trần XP ngày theo chế độ). |
| 5 | **`RewardEngine`** | Quản lý Coin (Koban), Nhiệm vụ hàng ngày (3 nhiệm vụ mới mỗi ngày không auto-complete giả như lỗi cũ!), Streak (kèm cơ chế **Bùa Giữ Chuỗi / Streak Freeze** mua bằng Coin), và Rương thưởng chặng. | Sửa lỗi cũ *"Giữ sạch sổ câu sai tự động đạt 33% khi chưa học gì"* → đổi thành *"Hoàn thành 1 phiên ôn tập hoặc trả lời đúng 5 câu liên tiếp"*. |
| 6 | **`ProgressEngine`** | Theo dõi tiến độ chi tiết theo từng Vùng N5–N1, từng kỹ năng, và **lưu snapshot phiên chơi đang dang dở** (`paused_sessions`) cho phép người chơi thoát ra rồi quay lại đúng câu đang làm. | Hợp nhất luôn chế độ học Kanji theo ngày vào tiến độ vùng (sửa triệt để `BUG-02`). |
| 7 | **`ReviewEngine`** | Lõi **Spaced Repetition System (SRS)** hợp nhất với 6 bậc (`[4 giờ, 1 ngày, 3 ngày, 7 ngày, 14 ngày, 30 ngày]`). Khi trả lời sai ở *bất kỳ game hay đề thi nào* → hạ bậc về 0 và đưa vào hàng đợi ôn; trả lời đúng trong phiên ôn → tăng 1 bậc (không xóa oan chỉ sau 1 lần làm đúng ngẫu nhiên!). | Thay thế hoàn toàn cơ chế xóa ngay ở `L2078` và tận dụng lại `*_vocab_wrong` cũ. |
| 8 | **`AchievementEngine`** | Lắng nghe sự kiện (`SESSION_COMPLETED`, `STREAK_UPDATED`, `WRITING_PERFECT`, `BOSS_DEFEATED`, `JLPT_PASSED`) để mở khóa 25+ huy hiệu (VD: *Khởi Hành Anh Đào*, *Bậc Thầy Ghép Chữ*, *Thư Pháp Gia ≥90đ*, *Chuỗi Lửa 7 Ngày*, *Vượt Cổng N5*). | Kiểm tra điều kiện idempotent, mỗi thành tích chỉ nhận thưởng XP/Coin 1 lần duy nhất. |
