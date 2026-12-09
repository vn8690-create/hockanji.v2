# RISK & MIGRATION REPORT — HOCKANJI V2 → KANJI QUEST

> **Milestone 1 Deliverable (Agent 5 – QA & Orchestrator)**  
> **Mục tiêu:** Nhận diện đầy đủ các rủi ro kỹ thuật, dữ liệu, bảo mật và trải nghiệm; thiết lập quy trình bảo vệ dữ liệu bằng SHA-256 và kế hoạch di chuyển dữ liệu người học không mất mát từ Hockanji V2 sang Kanji Quest + Supabase.

---

## 1. Sổ Đăng Ký Rủi Ro (Risk Register)

| ID | Nhóm | Rủi ro cụ thể | Mức độ | Biện pháp phòng ngừa & kiểm soát |
|---|---|---|:---:|---|
| **`R-01`** | Dữ liệu | **Vô tình sửa/hỏng 49 tệp JSON gốc** hoặc thêm tệp `.json` mới làm hỏng `verify-golden-data.cjs`. | **Rất Cao** | Đóng băng 49 tệp JSON gốc (bảng SHA-256 ở `DATA_QUALITY_REPORT.md` + bản sao lưu `hockanji_v2_6e40bcc.tar.gz`). Content Engine chỉ đọc qua Adapter; mọi dữ liệu dẫn xuất mới (như bộ thủ xác minh) lưu ở `.js`. Chạy kiểm tra SHA-256 ở cuối mỗi Milestone. |
| **`R-02`** | Học thuật | **Suy diễn sai bộ thủ (Radical Puzzle)** hoặc tạo từ ghép/ví dụ không kiểm chứng bằng AI. | **Rất Cao** | Nghiêm cấm tự bịa bộ thủ/từ ghép. Radical Puzzle chỉ nhận Kanji có cờ `verified: true` từ nguồn mở kiểm chứng (**KanjiVG** + **KRADFILE/EDRDG**). Các mục chưa đủ dữ liệu (như N1 `moji_goi` thiếu ví dụ) hiển thị thông báo minh bạch thay vì chế dữ liệu giả. |
| **`R-03`** | Học thuật | **14 câu ngữ pháp N3–N1 trộn tiếng Việt**, **31/40 câu `n5_vocab_test.json` lộ đáp án**, và **lỗi đọc `懸念` (`けんねん` vs `けねん`) ở `n1_mock_01.json` Q1** lọt vào game. | **Cao** | `GrammarAdapter` tự động gắn cờ & lọc 14 câu lỗi khỏi mọi game sinh câu hỏi; tuyệt đối không dùng `n5_vocab_test.json`; trình danh sách bản vá dữ liệu gốc riêng để Owner quyết định có mở PR sửa dữ liệu + cập nhật Golden Manifest hay không. |
| **`R-04`** | Đề thi JLPT | **Phá vỡ cấu trúc đề thi JLPT chuẩn** (tách cụm bài đọc `passageId`, sai quota, lộ giải thích khi đang thi, mất pause/resume). | **Rất Cao** | Tái sử dụng nguyên lõi `JLPTExamAdapter` + chạy bắt buộc `npm run test:jlpt-mocks` và `npm run test:n1-state` (5/5 bộ) như cổng chặn ở mọi PR từ M2 đến M6. |
| **`R-05`** | Kiểm thử | **Gãy 4 bộ test Node `vm` (`m2-1`, `vocab-levels`, `n1-mock-state`, `jlpt-mock-authenticity`)** do các test này nạp `script.js` theo global scope và kiểm tra DOM ID cũ (`#n5-mock-test-button`, `#man-n2-vocab`, `#race-message`...). | **Cao** | Trong M2, giữ lớp **Compatibility Bridge** (`script.js` export global hoặc cập nhật bộ test song song với sự đồng thuận của Owner) — KHÔNG xóa bất kỳ test cũ nào mà không có bộ test thay thế phủ toàn bộ hợp đồng cũ. Đồng thời sửa `verify-golden-data.cjs` hỗ trợ đường dẫn manifest tương đối (không phụ thuộc cứng `D:\AI-Development\...`). |
| **`R-06`** | Hạ tầng ngoài | **KanjiVG CDN (`@master`) đổi nhánh, bị chặn hoặc người dùng mất mạng** làm treo tính năng Luyện viết & Chấm điểm. | **Cao** | Ghim rõ commit hash / release ổn định của KanjiVG (thay cho `@master`), lưu cache SVG vào `CacheStorage`/`IndexedDB` sau lần tải đầu tiên, và thiết kế chế độ tập viết dự phòng an toàn khi offline (không khóa UI). |
| **`R-07`** | Âm thanh | **Web Speech API (`speechSynthesis`) không có giọng `ja-JP`** trên một số máy Android/Linux, hoặc Chrome ngắt đọc sau 15 giây. | **Trung bình** | `AudioService` lắng nghe `voiceschanged`, tự chia nhỏ đoạn văn dài theo dấu câu `。！？`, lọc sạch `<rt>` furigana; nếu thiết bị không có giọng Nhật → tự động hiện cảnh báo nhẹ + fallback sang chế độ chữ/Kana cho *Listen & Choose*. |
| **`R-08`** | Mobile UX | **Thanh Bottom Nav 5 nút bị tràn ngang hoặc chật nút** trên màn hình nhỏ (`320px–360px`); kéo-thả (Drag & Drop) xung đột với thao tác vuốt cuộn trang trên smartphone. | **Cao** | Giới hạn nhãn ngắn 1–2 từ (`Trang chủ`, `Kanji`, `Từ vựng`, `Ngữ pháp`, `Thử thách`), icon SVG gọn, kiểm thử bắt buộc ở `360px` & `390px`. `DragDropEngine` luôn hỗ trợ **Tap-to-Slot song song với Drag & Drop** để dùng 1 tay cực dễ và không chặn cuộn trang. |
| **`R-09`** | Di chuyển dữ liệu | **Người học Hockanji V2 hiện tại bị mất XP, Streak, Sổ câu sai, Từ đã nhớ, hoặc bài thi đang tạm dừng** sau khi deploy Kanji Quest. | **Cao** | Xây dựng `StorageMigrationV2ToKQ` chạy tự động, idempotent và không phá hủy (giữ nguyên key cũ làm bản dự phòng, đọc sang schema mới có đánh số `kq_schema_version: 2`). |
| **`R-10`** | Bảo mật & Supabase | **Lộ `service_role` key lên frontend**, sai cấu hình RLS làm lộ dữ liệu giữa người dùng, hoặc XSS qua `innerHTML`. | **Rất Cao** | Chỉ sử dụng `SUPABASE_ANON_KEY` (publishable); bắt buộc bật RLS với `auth.uid() = user_id` trên 100% bảng; thay toàn bộ `innerHTML` bằng hàm dựng DOM an toàn hoặc bộ lọc whitelist chặt (chỉ cho phép `<ruby>`, `<rt>`, `<u>`, `<br>`, `<strong>` từ nguồn tĩnh đã kiểm chứng, luôn `textContent` cho mọi dữ liệu người dùng nhập). |
| **`R-11`** | Gian lận XP | **Lặp thưởng XP bằng cách bấm F5 / Refresh** hoặc chơi lại liên tục 1 câu dễ. | **Trung bình** | Mọi phiên chơi sinh `sessionId` + `idempotencyKey`; XP chỉ ghi nhận 1 lần khi phiên hoàn tất hợp lệ; áp dụng giảm dần XP khi ôn lại cùng bài trong ngày. |

---

## 2. Quy Trình Bảo Vệ Dữ Liệu Gốc (Data Protection Protocol)

1. **Snapshot Baseline đã thực hiện ở M0:**
   - Commit chuẩn: `6e40bcc` trên nhánh `main` (bất biến trong suốt M0–M5).
   - File nén sao lưu nguyên trạng: `hockanji_v2_6e40bcc.tar.gz`.
   - Bảng SHA-256 toàn bộ **49 tệp JSON** (21 tệp nhóm N5–N4 & chung + 28 tệp nhóm N3–N1) đã niêm yết đầy đủ trong `DATA_QUALITY_REPORT.md`.
2. **Quy tắc kiểm tra trước mỗi commit (từ M2 trở đi):**
   - Chạy kiểm tra SHA-256 trên toàn bộ 49 tệp JSON gốc → **phải khớp 49/49 (0 changed, 0 missing, 0 renamed, 0 added JSON)**.
3. **Danh mục đề xuất vá nội dung gốc (ĐỂ TRỐNG CHỜ OWNER QUYẾT ĐỊNH — CHƯA SỬA):**
   - *Hạng mục A (Khuyến nghị sửa ở PR dữ liệu riêng sau khi duyệt):* `n1_mock_01.json` câu 1 (`懸念` đọc chuẩn `けねん`, hiện chấm nhầm `けんねん`).
   - *Hạng mục B (Khuyến nghị sửa ở PR dữ liệu riêng sau khi duyệt):* 14 câu ví dụ ngữ pháp N3–N1 chứa tiếng Việt/Romaji và thẻ `<s>` ở `n5_grammar.json[0]`.
   - *Hạng mục C (Khuyến nghị quyết định giữ/xóa/vá):* `n5_vocab_test.json` (31/40 câu lộ đáp án, hiện không được app sử dụng) và tách `N3_MOJI_BANK` từ `script.js` sang tệp chuẩn hóa.
   - *Hạng mục D (Hợp nhất Kanji trùng N3–N1):* 6 bản trùng N3, 52 bản trùng N2, 66 bản trùng N1 — xử lý **không phá hủy ở tầng `KanjiAdapter`** (gộp thông tin giàu nhất từ các bản trùng theo thứ tự ưu tiên đã kiểm định).

---

## 3. Kế Hoạch Di Chuyển Dữ Liệu Người Học (LocalStorage V2 → Kanji Quest → Supabase)

### 3.1. Bảng Ánh Xạ Di Chuyển 21 Khóa `localStorage` Hiện Tại (Zero Data Loss)

| Khóa `localStorage` cũ (Hockanji V2) | Nơi lưu mới (Local `kq_v2_state`) | Bảng Supabase đích (M5) | Quy tắc chuyển đổi |
|---|---|---|---|
| `kanji_pure_xp` | `profile.totalXp` | `player_profiles.total_xp` | Chuyển nguyên giá trị, tự tính lại `level` theo đường cong XP mới (không giảm XP của người học). |
| `jlpt_user_profile` | `profile.{displayName, avatarId, legacyGuestId, publicOptIn}` | `player_profiles` | Bảo toàn tên, avatar emoji, mã `JLPT-XXXXXX`. |
| `jlpt_learning_streak` | `streak.{current, lastActiveDate}` | `daily_streaks` | Bảo toàn chuỗi ngày liên tục hiện có. |
| `jlpt_daily_mission` | `daily.{date, xp, questions, reviews}` | `daily_streaks` | Bảo toàn tiến độ trong ngày nếu trùng ngày hiện tại. |
| `tien_do_${file}` | `progress.kanjiBookmarks` / `progress.grammarBookmarks` | `learning_progress` | Chuyển chỉ số trang đã học thành số mục đã hoàn thành tương ứng. |
| `writing_done_${kanji}` | `progress.writtenKanji[]` (gộp về 1 mảng thay vì N key rời!) | `learning_progress` | Quét toàn bộ prefix `writing_done_*`, gom thành mảng chuẩn, tránh làm đầy `localStorage`. |
| `writing_test_best_${lvl}_${n}` | `stats.writingBest[lvl][n]` | `completed_lessons` | Bảo toàn điểm kỷ lục viết tay. |
| `${lvl}_vocab_mastered` | `progress.vocabMastered[lvl][]` | `learning_progress` | Bảo toàn 100% ID từ vựng đã đánh dấu nhớ. |
| `${lvl}_vocab_wrong` | `srs.items[]` | `srs_review_items` | **Kích hoạt lại giá trị bị bỏ phí:** đưa các từ từng trả lời sai vào hàng đợi SRS! |
| `${lvl}_vocab_quiz_last` | `stats.vocabQuizLast[lvl]` | `game_sessions` | Bảo toàn lịch sử kiểm tra gần nhất. |
| `reading_completed` & `${lvl}_reading_stats` | `progress.readingCompleted` & `stats.reading[lvl]` | `completed_lessons` | Bảo toàn trạng thái hoàn thành bài đọc & độ chính xác. |
| `${lvl}_mistake_bank` | `srs.items[]` (giữ đủ `reviewStage`, `mistakeCount`, `nextReviewAt`) | `srs_review_items` | Nâng cấp mượt sang SRS 6 bậc mà không mất lịch sử ôn. |
| `${lvl}_test_stats` | `stats.testAccuracy[lvl]` | `player_profiles` / `game_sessions` | Bảo toàn thống kê đúng/sai để vẽ biểu đồ điểm yếu ngay từ lần mở đầu tiên. |
| `jlpt_paused_exam_${lvl}` | `pausedSessions['jlpt_mock:' + lvl]` | `paused_sessions` | **Ưu tiên cao nhất:** Nếu người dùng đang tạm dừng dở đề thi JLPT trước khi nâng cấp, vẫn khôi phục làm tiếp bình thường! |
| `${lvl}_exam_history_v2`, `*_usage_v2`, `*_last_exam_code`, `n4/n3/n2_mock_*_last` | `examMeta[lvl]` | `paused_sessions` / local metadata | Bảo toàn chống lặp đề và vòng xoay bộ đề N5–N1. |

### 3.2. Chiến Lược Đồng Bộ Guest → Supabase (M5)
1. **Guest Mode mặc định:** App khởi động ngay lập tức không màn hình chặn đăng nhập; toàn bộ lưu trữ đọc/ghi vào `kq_v2_state` trên `localStorage`.
2. **Khi người chơi đăng nhập Supabase lần đầu (Upgrade Guest → Account):**
   - Hợp nhất (Merge) không ghi đè mất dữ liệu:
     - `total_xp`, `coins`, `longest_streak`: lấy `MAX` (hoặc tổng phiên chưa có `idempotency_key` trên server).
     - `vocab_mastered`, `reading_completed`, `written_kanji`, `achievements`: lấy **hợp tập (Union)**.
     - `srs_review_items`, `paused_sessions`: lấy bản có `updated_at` mới nhất theo từng bản ghi (`per-item LWW`).
   - Toàn bộ hoạt động offline được xếp vào hàng đợi `sync_queue` và đẩy lên Supabase khi có mạng trở lại.

### 3.3. Quy Trình Rollback An Toàn
- Vì toàn bộ quá trình phát triển diễn ra trên feature branch (`feat/kanji-quest-*`) và không chạm nhánh `main` hay 49 tệp JSON gốc:
  - **Trước khi merge:** Có thể hủy/quay về `main` (`6e40bcc`) tức thì bằng `git checkout main`.
  - **Sau khi deploy (M6+):** Vì migration `localStorage` giữ nguyên các key V2 cũ không xóa, nếu cần rollback bản GitHub Pages về commit `6e40bcc`, người dùng cũ vẫn mở lại được bản cũ mà không lỗi trắng trang.
