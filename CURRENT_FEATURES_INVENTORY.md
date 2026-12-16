# CURRENT FEATURES INVENTORY — HOCKANJI V2 BASELINE

> **Milestone 0 Deliverable (Agent 1 + Agent 5 + Live Site Audit)**  
> **Website kiểm chứng trực tiếp:** `https://vn8690-create.github.io/hockanji.v2/` (HTTP 200, 0 lỗi console, 0 lỗi mạng)  
> **Ảnh chụp baseline:** [`docs/baseline/live-home-desktop.png`](docs/baseline/live-home-desktop.png)  
> **Nguyên tắc bảo toàn:** *Không xóa bất kỳ chức năng nào đang hoạt động nếu chưa có phương án thay thế tương đương hoặc tốt hơn được Owner phê duyệt.*

---

## 1. Bảng Kiểm Kê Toàn Bộ 21 Màn Hình & Chức Năng Hiện Có

| # | Khu vực hiện tại | DOM Section ID | Chức năng đang hoạt động | Nơi chuyển đến trong KANJI QUEST (5 khu vực mới) |
|---:|---|---|---|---|
| 1 | Trang Chủ | `#man-home` | Hero CTA "Tiếp tục học", thẻ hồ sơ học viên (`JLPT-XXXXXX`), chuỗi ngày Streak, thẻ Nhiệm vụ hôm nay (3 mục: 30 XP, 10 câu, giữ sạch sổ sai), hướng dẫn 4 bước | **1. HOME** (nâng cấp thành Bản đồ hành trình N5–N1 + Nhân vật RPG + Gợi ý điểm yếu) |
| 2 | Hồ Sơ | `#man-profile` | Đổi tên hiển thị, xem mã học viên local, chọn 6 avatar emoji, tùy chọn quyền riêng tư bảng xếp hạng | **1. HOME → Ngăn Hồ sơ / Drawer Nhân vật** (giữ nguyên guest local + mở rộng đồng bộ Supabase ở M5) |
| 3 | Trung Tâm Học | `#man-study-hub` | Banner lộ trình N5 & N4 + 5 thẻ kỹ năng (Kanji, Từ vựng, Ngữ pháp, Đọc hiểu, Thi viết) | **Phân bổ trực tiếp vào 5 khu vực chính** (loại bỏ lớp menu trung gian thừa) |
| 4 | Lộ Trình N5 | `#man-n5-path` | Vòng tròn sẵn sàng (Readiness %) + 5 chặng học N5 (Kanji, Ngữ pháp, Đọc hiểu, Sổ câu sai, Thi thử N5) | **1. HOME → Bản đồ Hành trình (Vùng N5)** |
| 5 | Lộ Trình N4 | `#man-n4-path` | Vòng tròn sẵn sàng (Readiness %) + 6 chặng học N4 (Kanji, Từ vựng, Ngữ pháp, Đọc hiểu, Sổ câu sai, Thi thử N4) | **1. HOME → Bản đồ Hành trình (Vùng N4)** (và mở rộng đầy đủ N3, N2, N1) |
| 6 | Chọn Cấp Từ Vựng | `#man-vocab-levels` | Bộ chọn N5–N1 cho Kho Từ Vựng | **3. VOCABULARY** (bộ lọc cấp độ trực tiếp trên đầu trang) |
| 7 | Kho Từ Vựng | `#man-n2-vocab` | Vòng tiến độ, phiên "Học 10 từ tiếp theo", tìm kiếm, lọc cấp độ/chủ đề/trạng thái, đánh dấu "Đã nhớ", TTS phát âm, thẻ mở rộng ví dụ/đồng nghĩa/trái nghĩa | **3. VOCABULARY → Sổ Từ Vựng (Word Bank)** song song với 5 chế độ game |
| 8 | Trắc Nghiệm Từ Vựng | `#man-n2-vocab-quiz` | Quiz nhanh 10 câu (đọc / nghĩa / điền ngữ cảnh cloze) + tổng kết điểm | **3. VOCABULARY → Game Fill in the Blank / Match Word** |
| 9 | Chọn Thi Viết | `#man-writing-test-levels` | Chọn 5 / 10 / 20 câu thi viết Kanji N5, hiển thị điểm cao nhất | **2. KANJI → Game 5: Kanji Writing (Chế độ Thử thách N5–N1)** |
| 10 | Kết Quả Thi Viết | `#man-writing-results` | Điểm trung bình 0–100, số chữ đạt chuẩn, tổng XP nhận được | **2. KANJI → Game 5: Kanji Writing (Màn tổng kết RPG)** |
| 11 | Chọn Cấp Đọc Hiểu | `#man-reading-levels` | Danh sách cấp độ Đọc hiểu N5–N1 (số bài hoàn thành) | **Tích hợp vào Hành trình (HOME) & 5. CHALLENGE → Luyện Đọc (Dokkai)** (không tạo tab rời rạc) |
| 12 | Danh Sách Bài Đọc | `#man-reading-lessons` | Danh sách bài đọc theo cấp (N5: 24, N4: 16, N3/N2/N1: 1) + dấu tick hoàn thành | **5. CHALLENGE → Chế độ Đọc Hiểu & Lộ trình theo vùng** |
| 13 | Chi Tiết Bài Đọc | `#man-reading-detail` | Đoạn văn tiếng Nhật, nút đọc TTS, bật/tắt bản dịch tiếng Việt, câu hỏi trắc nghiệm + giải thích tức thì + lưu sổ câu sai | **5. CHALLENGE → Chế độ Đọc Hiểu** (sửa triệt để lỗi TTS đọc lặp `<rt>`) |
| 14 | Chọn Cấp Kanji | `#man-kanji` | Bộ chọn Kanji N5–N1 | **2. KANJI (Kanji Workshop)** |
| 15 | Chia Ngày Kanji | `#man-hinh-chon-ngay` | Lưới 4 cột "Ngày 1..N" (10 Kanji/ngày) | **2. KANJI → Chế độ Học Theo Chặng / Ngày** (sửa lỗi không lưu tiến độ ngày) |
| 16 | Chọn Cấp Ngữ Pháp | `#man-grammar-levels` | Bộ chọn Ngữ pháp N5–N1 | **4. GRAMMAR (Grammar Arena)** |
| 17 | Chọn Cấp Kiểm Tra | `#man-test-levels` | Đấu trường Test N5–N1 | **5. CHALLENGE (Đấu Trường Thử Thách)** |
| 18 | Chọn Thể Loại Test | `#man-test-the-loai` | Tiếp tục bài thi thử đang tạm dừng, Test Âm Hán Việt, Cách đọc Kanji, Từ Vựng, Ngữ Pháp, Bộ chọn N1 Beta 01–05, Thi thử tổng hợp | **5. CHALLENGE** (phân tách rõ: JLPT Mock Exam chuẩn ở Challenge; các bài luyện kỹ năng gắn thẳng vào Kanji/Vocab/Grammar + giữ lối tắt nhanh ở Challenge) |
| 19 | Flashcard Chi Tiết | `#man-hoc-chi-tiet` | Học Kanji & Ngữ pháp theo timeline 4 bước tự động, bật/tắt On/Kun, tự chuyển bài, tắt tiếng, nút mở Luyện viết | **2. KANJI (Học Flashcard)** & **4. GRAMMAR (Thư viện Mẫu câu)** — tách riêng 2 view để không rò checkbox Kanji sang Ngữ pháp |
| 20 | Luyện Viết Kanji | `#man-luyen-viet` | KanjiVG thứ tự nét (chạy tự động/từng nét) + bảng viết tay tracing canvas (opacity, undo, xóa) + chấm điểm tự động 0–100 | **2. KANJI → Game 5: KANJI WRITING** (tái sử dụng lõi `ChamDiemChuViet` & nâng cấp) |
| 21 | Chạy Bài Test / Thi Thử | `#man-lam-bai-test` | Bộ chạy Quiz / Ôn Sổ Câu Sai (SRS 1-3-7-14 ngày) / Đề Thi Thử JLPT chuẩn có đồng hồ đếm ngược, tạm dừng/khôi phục, bài đọc gộp nhóm, và xem lời giải `<details>` sau khi nộp | **5. CHALLENGE → JLPT Exam Runner (BẢO TOÀN 100% CẤU TRÚC ĐỀ GỐC)** |

---

## 2. Kết Quả Kiểm Chứng Trực Tiếp Trên Website Live (`vn8690-create.github.io/hockanji.v2`)

### 2.1. Điểm mạnh đã xác nhận
- Tải trang sạch: **0 lỗi console**, **0 request lỗi 4xx/5xx**, không có ảnh hỏng.
- Mobile (`390×844`): Không tràn ngang (`scrollWidth <= innerWidth`), thanh điều hướng đáy 4 nút (mỗi nút `97.5px × 74px`) dễ bấm một tay.
- Mọi chức năng cốt lõi (Kanji ngày 1–10, KanjiVG + trace canvas, Vocab N5 30 từ có lọc, Grammar N5 60 mẫu, Reading N5 24 bài, Test Arena N5–N1) đều chạy thật trên production.

### 2.2. 8 Lỗi Giao Diện & Trải Nghiệm Phát Hiện Trên Live
1. **Desktop `1280×712` bị thanh Bottom Nav che mất nhiệm vụ thứ 3 & nút CTA `"BẮT ĐẦU 10 PHÚT HỌC →"`** ngay khi mở trang.
2. **Không reset vị trí cuộn (`scrollTop`) khi chuyển màn hình:** Cuộn ở Trang Chủ rồi bấm sang Học tập / Luyện viết / Hồ sơ khiến tiêu đề và nút Quay lại bị trượt khuất khỏi khung nhìn.
3. **Nút `"QUAY LẠI"` bị mất CSS (hiển thị dạng nút xám mặc định của trình duyệt)** trên hầu hết các màn hình con, lệch tông hoàn toàn với nền tối.
4. **Độ tương phản thấp ở nút `"⚡ Kiểm tra nhanh"`** trong Kho Từ Vựng (chữ trắng trên nền vàng sáng).
5. **Thẻ Kanji dư khoảng trắng lớn và lệch nhãn:** Nhãn `"ÂM HÁN: NHẤT"` màu hồng neon dính sát viền trái, khoảng trống thừa lớn phía trên nút `"LUYỆN VIẾT TAY"`.
6. **Checkbox `"Hiển thị Onyomi/Kunyomi"` bị lộ trên màn hình Ngữ Pháp N5** do dùng chung DOM `#man-hoc-chi-tiet` với Kanji.
7. **Mất trạng thái active trên thanh điều hướng đáy** khi vào các màn con như `#man-test-the-loai`, `#man-vocab-levels`, `#man-lam-bai-test`.
8. **Lưới 2 cột trên Desktop để lẻ thẻ thứ 5** ở cả `Học tập` (5 kỹ năng) và `Đọc hiểu` (5 cấp N5–N1).

---

## 3. Kiểm Kê Bộ Test Tự Động Hiện Có & Kết Quả Baseline

Đã chạy kiểm chứng toàn bộ bộ test thuần Node trên commit baseline `6e40bcc`:

| Script (`package.json`) | Lệnh chạy | Kết quả Baseline | Phạm vi bảo vệ |
|---|---|---|---|
| `test:golden-self` | `node tests/verify-golden-data.test.cjs` | **PASS (9/9)** | Tự kiểm tra công cụ xác thực SHA-256 `verify-golden-data.cjs`. |
| `test:vocab` | `node tests/vocab-levels.test.cjs` | **PASS** | N5(30)/N4(60)/N3(49)/N2(120)/N1(83), lọc, chống race-condition, retry, quiz 4 đáp án. |
| `test:n1-state` | `node tests/n1-mock-state.test.cjs 01..05` | **PASS (5/5 bộ)** | 68Q/13 Mondai, 5 câu ★, 100 lượt xáo, giữ nguyên bài đọc, pause/reload/resume, 67/68 điểm, review gating, 340 ID duy nhất. |
| `test:m2-1` | `node tests/m2-1-bugfixes.test.cjs` | **PASS (4/4)** | Sửa lỗi Grammar/Kanji leak, Vocab bank routing, Fisher-Yates `TronMang` duy nhất, vòng đời `#race-message`. |
| `test:jlpt-mocks` | `node tests/jlpt-mock-authenticity.test.cjs` | **PASS** | N5 (43Q/60p), N4 (57Q/80p), N3 (74Q/100p ×2), N2 (71Q/105p ×9), N1 (68Q/110p ×5), 0 rò tiếng Việt, bài đọc nguyên cụm. |
| `test:golden` | `node tests/verify-golden-data.cjs` | **CHƯA CHẠY MẶC ĐỊNH** *(hardcode path Windows `D:\AI-Development\...`)* | Chạy được ngay trên Linux/CI khi truyền `--manifest <file>`. |
| `test:smoke` | `node tests/baseline-smoke.test.cjs` | **Cần Playwright Chromium** | E2E 390×844 & 1280×800 cho toàn bộ luồng cũ. |
| `test:n1-playwright` | `node tests/n1-mock.test.cjs` | **Cần Playwright Chromium** | E2E mobile cho N1 Beta 01 + DOM `.n1-exam-passage` & `.n1-exam-review`. |

### Các Hợp Đồng Bất Biến (Contracts) Không Được Phá Vỡ Trong Quá Trình Redesign
1. **Dữ liệu JSON gốc:** Không thêm, sửa, xóa, đổi tên bất kỳ tệp `.json` nào trong 49 tệp baseline (nếu thêm tệp tài nguyên mới như bản đồ bộ thủ xác minh, đặt dưới dạng `.js` hoặc tách rõ sau khi cập nhật manifest được duyệt).
2. **Đề thi JLPT chuẩn (`test:jlpt-mocks`, `test:n1-state`):** Giữ nguyên định mức câu hỏi, thời lượng, thứ tự cụm bài đọc liên tiếp (`passageId`), chỉ xáo đáp án, ẩn lời giải khi đang thi, và khôi phục bài thi khi reload/chuyển tab.
3. **Tính tương thích `localStorage`:** Đọc và chuyển đổi an toàn 21 mẫu khóa dữ liệu cũ (`kanji_pure_xp`, `jlpt_user_profile`, `*_mistake_bank`, `*_vocab_mastered`, `reading_completed`, `jlpt_paused_exam_*`, `*_test_stats`, v.v.) để người học hiện tại không mất một điểm XP hay lịch sử nào.
4. **Khoảng trống kiểm thử cần bổ sung từ M2–M6:** Chưa có test tự động cho Luyện viết canvas + KanjiVG offline fallback, Flashcard N4–N1, Đọc hiểu N4–N1, Game Engine (anti-refresh XP, drag-and-drop), Accessibility (a11y/keyboard), và đồng bộ Supabase/Guest.
