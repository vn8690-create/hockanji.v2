# PROJECT AUDIT REPORT — HOCKANJI V2 → KANJI QUEST

> **Milestone 0 Deliverable (Agent 1 – Architecture & Orchestrator)**  
> **Ngày thực hiện:** 2026-12-09 (UTC)  
> **Repository:** `https://github.com/vn8690-create/hockanji.v2`  
> **Website đang triển khai:** `https://vn8690-create.github.io/hockanji.v2/`  
> **Baseline Commit (`main`):** `6e40bcc` (`Merge branch 'feat/jlpt-authentic-mock-exams' into main`)  
> **Working Branch (chỉ tài liệu M0/M1):** `feat/kanji-quest-m0-m1-audit-design`  
> **Trạng thái thay đổi code / data / DB:** **0 file code, 0 file JSON, 0 thay đổi DB** (tuân thủ nghiêm ngặt phạm vi M0 & M1).

---

## 1. Tóm Tắt Điều Hành (Executive Summary)

Ứng dụng **Hockanji V2** (`Học tiếng Nhật · JLPT N5–N1`) là một Single-Page Application (SPA) thuần **HTML5 / CSS3 / Vanilla JavaScript** không dùng bundler hay framework, triển khai trực tiếp trên **GitHub Pages**, lưu toàn bộ dữ liệu học tập bằng `localStorage` phía trình duyệt.

Ứng dụng hiện đã có **khối lượng nội dung học thuật và bộ đề thi thử JLPT N5–N1 có giá trị rất cao** (49 tệp JSON, 791 Kanji duy nhất, 379 mẫu ngữ pháp, 43 bài đọc riêng + kho bài đọc mock, 18 tệp ngân hàng đề thi thử chuẩn cấu trúc JLPT kèm bộ test tự động xác thực). Tuy nhiên, kiến trúc mã nguồn, giao diện và tầng dữ liệu đã chạm ngưỡng bão hòa do phát triển chắp vá theo thời gian:

1. **Monolith JS 3.077 dòng (`script.js`)** với hơn 50 biến toàn cục (`global mutable state`), xử lý DOM thủ công bằng `onclick="..."` inline và trộn lẫn 10 phân hệ vào cùng một scope.
2. **Chưa có Supabase / Backend nào được tích hợp:** Hiện tại ứng dụng chạy 100% offline-local (`localStorage` với 21 mẫu key rời rạc, chưa có xác thực người dùng, chưa có đồng bộ đám mây).
3. **Giao diện phân mảnh 3 phong cách hình ảnh đối lập** (`Cyber-Neon`, `Slate/Teal Pro`, và `Light Paper`), tồn tại 21 màn hình `<section>` với điều hướng 4 tab dưới đáy áp đặt lên cả Desktop gây che khuất nội dung trên màn hình laptop (`1280×712`).
4. **Nhiều lỗi chức năng và kỹ thuật âm thầm:** TTS đọc lặp `<rt>` furigana trong Đọc hiểu; tiến độ Kanji theo ngày không cập nhật lên lộ trình N5/N4; lỗi cú pháp CSS bỏ ngỏ tại `style.css:710`; 2 key từ vựng sai/kết quả chỉ ghi mà không bao giờ đọc; phụ thuộc mạng ngoài không ghim phiên bản (`KanjiVG @master`).

---

## 2. Trạng Thái Git, Backup & Tài Liệu Hiện Có

### 2.1. Kiểm tra Git & Tài liệu dự án
- **Nhánh gốc:** `main` tại commit `6e40bcc` (working tree sạch trước khi audit).
- **Lịch sử Git gần đây (20 commits):** Tập trung ổn định hóa bộ đề N1 Beta 01–05, mở rộng kho Từ vựng N5–N1, xây dựng nền tảng test M1 (`verify-golden-data.cjs` + Playwright smoke), sửa 4 lỗi trọng yếu M2.1 (`0491d0e`), và chuẩn hóa đề thi thử JLPT N5–N1 (`e9e7296`).
- **`AGENTS.md` / `GEMINI.md`:** **Không tồn tại** trong repository hoặc lịch sử gần đây.
- **Tài liệu hiện có:**
  - `README.md` (13 bytes — chỉ chứa tiêu đề ngắn).
  - `docs/n1-beta-02-03-review.md` & `docs/n1-beta-04-05-review.md`: Ghi nhận quy chuẩn cấu trúc đề N1 Beta 01–05 (68 câu, 13 Mondai, 110 phút, không nghe, giữ nguyên cụm bài đọc, chỉ xáo đáp án, giải thích tiếng Việt sau khi nộp bài).
- **Backup Baseline:** Đã đóng gói toàn bộ repo tại commit `6e40bcc` thành bản sao lưu độc lập (`hockanji_v2_6e40bcc.tar.gz`), chụp ảnh giao diện live (`docs/baseline/live-home-desktop.png`), và ghi nhận SHA-256 của toàn bộ 49 tệp JSON (xem chi tiết trong `DATA_QUALITY_REPORT.md`).

---

## 3. Kiểm Toán Kiến Trúc & Công Nghệ (Tech Stack Audit)

### 3.1. Kiến trúc Runtime & Triển khai
| Thành phần | Hiện trạng | Ghi chú triển khai |
|---|---|---|
| **Frontend Core** | `index.html` (478 dòng, 38.4 KB), `style.css` (1.507 dòng, 54.0 KB), `script.js` (3.077 dòng, 167.0 KB) | 100% static Vanilla HTML/CSS/JS, không bundler, không TypeScript, không PWA Service Worker. |
| **Hosting** | GitHub Pages (`vn8690-create.github.io/hockanji.v2/`) | Phục vụ trực tiếp từ nhánh `main` (root directory). Mọi thay đổi trong tương lai **phải giữ nguyên khả năng chạy tĩnh không cần bước build phức tạp**. |
| **Data Layer** | 49 tệp JSON tĩnh (42 ở root + 7 ở `reading/`) + 2 mảng hardcode trong `script.js` (`N3_MOJI_BANK`, `N3_SYNONYM_BANK`) | Lazy fetch bằng `fetch('./...json?v=...')`. |
| **External CDNs** | **Không có CDN CSS/JS** trong `index.html`. Chỉ có **1 cuộc gọi mạng ngoài lúc runtime**: `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex5}.svg` (`script.js:1082`) | **Rủi ro cao:** Không ghim commit/tag (`@master`), không có cache IndexedDB/local fallback → mất mạng hoặc CDN đổi cấu trúc là hỏng hoàn toàn tính năng thứ tự nét và chấm điểm viết tay! |
| **Dev Dependencies** | `package.json`: `dependencies: {}`, `devDependencies: { "playwright": "1.49.1" }` | Phục vụ bộ test Node `vm` và Playwright E2E. |
| **Offline Authoring Scripts** | 12 tệp trong `scripts/*.mjs` (Node ESM) | Tạo dữ liệu N2/N4 và 2 script kiểm định `validate_n2_mock.mjs`, `validate_n2_reading.mjs`. |

### 3.2. Chiến lược Cache-Busting không nhất quán
`index.html` và `script.js` đang pha trộn 3 cơ chế cache-busting mâu thuẫn:
- Version tag thủ công trong `index.html`: `./style.css?v=20260910-vocab-menu-v1` (L12), `./script.js?v=20261127-jlpt-mocks-v1` (L476).
- Timestamp phá cache hoàn toàn (`?v=${new Date().getTime()}`) tại `script.js:454, 563, 1477, 1481` — khiến trình duyệt tải lại JSON Kanji/Grammar mỗi lần bấm tab.
- Số phiên bản rời rạc (`?v=1`..`?v=5`) và ngày (`?v=20260910-sets12345-v2`) ở các loader khác.

---

## 4. Kiểm Toán Phân Hệ Kỹ Thuật Trọng Yếu

### 4.1. Luồng Điều Hướng & Cấu Trúc Màn Hình (`index.html` + `script.js`)
- Ứng dụng có **21 `<section class="man-hinh">`** (chuyển đổi bằng class `.active` qua hàm `ChuyenTab(idManHinh)` tại `script.js:364-379`).
- **Bottom Nav cố định 4 mục:** `#btn-nav-home`, `#btn-nav-study`, `#btn-nav-reading`, `#btn-nav-test`.
- **Hiệu ứng phụ (side-effects) ẩn trong `ChuyenTab()`:**
  1. Tự động gọi `LuuTienDoThiThu()` nếu rời khỏi `#man-lam-bai-test` khi đang thi thử.
  2. Reset `dangHocTheoNgay = false` nếu rời khỏi `['man-hoc-chi-tiet', 'man-luyen-viet']` (chốt chặn chống lỗi rò rỉ Kanji sang Ngữ pháp từ M2.1).
  3. Gọi `ClearAllTimers()` và `window.speechSynthesis.cancel()`.
- **Thiếu Custom Modal:** Dùng `confirm()` (`script.js:900, 1875, 2300`) và `alert()` (`script.js:2107`) mặc định của trình duyệt.

### 4.2. Phân Hệ Luyện Viết & Thứ Tự Nét (`script.js:907–1449`)
Đây là một trong những module kỹ thuật tốt nhất của bản cũ, **cần tái sử dụng lõi thuật toán và nâng cấp**:
- **Hai chế độ dùng chung DOM (`#man-luyen-viet`):**
  1. *Luyện viết tự do (`MoLuyenViet`):* Hiển thị SVG thứ tự nét từ KanjiVG + canvas nét mờ (`opacity` 0–30%, mặc định 16%) + nút hoàn thành `+10 XP` (chỉ nhận 1 lần/chữ qua `writing_done_${kanji}`).
  2. *Thử thách viết nhớ (`BatDauBaiTestViet('n5')`):* Chỉ khóa ở N5 (`5/10/20` câu), ẩn chữ mẫu, hiện Hán Việt + nghĩa, chấm điểm 0–100.
- **Lõi chấm điểm (`ChamDiemChuViet`, `L1273–1352`):**
  - Lấy mẫu đều 24 điểm theo độ dài cung (`LayMauTheoDoDai` cho nét tay, `path.getPointAtLength()` qua `LayMauPathSVG` cho SVG mẫu).
  - Chuẩn hóa hộp giới hạn (`ChuanHoaNhomNet`) bảo toàn tỷ lệ khung hình về `[0, 1] × [0, 1]`.
  - So sánh cặp nét thứ `i` với nét mẫu thứ `i` (kiểm tra đồng thời **hình dạng + đúng thứ tự + đúng chiều nét**): 30 điểm số nét + 70 điểm hình dạng, đạt khi `score >= 62 && strokeDiff <= 1`.
- **Điểm cần nâng cấp khi sang Kanji Quest:**
  - Cache KanjiVG SVG vào `IndexedDB`/`CacheStorage` và ghim commit hash rõ ràng; có fallback nếu offline.
  - Sửa lỗi `VeDoanNet` (`L1223`) gọi `getBoundingClientRect()` trên **mỗi đoạn nét** gây layout thrashing trên điện thoại.
  - Sửa lỗi nét chấm 1 điểm bị lọc bỏ (`net.length >= 2`, `L1326`).
  - Mở rộng chọn cấp độ **N5–N1** (hiện chỉ có N5) và bổ sung phản hồi trực quan từng nét (xanh/đỏ) + gợi ý nét kế tiếp.

### 4.3. Phân Hệ Âm Thanh / TTS (`script.js:820–891`, `L2814`, `L3041`)
- Hoàn toàn dùng **Web Speech API (`window.speechSynthesis`)**; **không có bất kỳ tệp audio `.mp3/.ogg/.wav` nào trong repository**, cũng không có Web Audio SFX.
- **3 hàm TTS tách biệt, không đồng nhất:**
  1. `DocGiongMay` (`L820`): Dùng cho Flashcard Kanji/Grammar; có lọc `<rt>`, chọn giọng `otoya`/`kyoko`/`ja*`, tôn trọng `isMuted`.
  2. `DocTuVungN2` (`L2814`): Gọi `speechSynthesis` trực tiếp, bỏ qua `isMuted`, bỏ qua ưu tiên giọng, đọc luôn dấu `。` thừa nếu thiếu ví dụ (như toàn bộ N1).
  3. `DocThanhTieng` (`L3041`): Đọc thẳng `#reading-passage.textContent` → **LỖI NGHIÊM TRỌNG: đọc cả Kanji lẫn chữ Furigana `<rt>` bên trong `<ruby>`, khiến máy đọc lặp hai lần liên tục!** Ngoài ra chưa xử lý giới hạn ~15 giây của Chrome trên bài đọc dài N2/N1 và chưa lắng nghe sự kiện `voiceschanged`.

### 4.4. Kiểm Toán Supabase, Auth & Persistence
- **Hiện trạng Backend / Supabase:** **CHƯA TỒN TẠI.** Không có SDK Supabase, không có URL/Key, không có schema SQL, không có màn hình đăng nhập/đăng ký. Màn hình `#man-profile` (`index.html:64`) ghi rõ: *"Dữ liệu hiện chỉ được lưu trên thiết bị này. App chưa gửi thông tin lên máy chủ."*
- **Hiện trạng `localStorage`:** Rải rác **21 mẫu khóa (key patterns)** không có tầng quản lý tập trung hay đánh số phiên bản schema (trừ `jlpt_paused_exam_*` có `version: 1`):
  - Tiến độ/Profile: `kanji_pure_xp`, `jlpt_user_profile`, `jlpt_daily_mission`, `jlpt_learning_streak`.
  - Kanji/Grammar/Writing: `tien_do_${file}`, `writing_done_${kanji}` (phình to theo từng chữ!), `writing_test_best_${level}_${count}`.
  - Vocab: `${level}_vocab_mastered`, `${level}_vocab_wrong` *(chỉ ghi, không đọc)*, `${level}_vocab_quiz_last` *(chỉ ghi, không đọc)*.
  - Reading: `reading_completed`, `${level}_reading_stats` *(chỉ ghi cho N5/N4)*.
  - Test & Mock: `jlpt_paused_exam_${level}`, `${level}_mistake_bank`, `${level}_test_stats`, `${level}_exam_history_v2`, `${level}_exam_usage_v2`, `${level}_last_exam_code`, `n4_mock_rotation_last`, `n3_mock_set_last`, `n2_mock_set_last`.
- **Định hướng Supabase (Milestone 5 — chưa triển khai DB ở M0/M1):**
  - Thiết kế schema chuẩn hóa trên Supabase (Postgres + Auth + RLS chặt `auth.uid() = user_id`), chế độ Guest tiếp tục hoạt động 100% offline trên `localStorage`, hỗ trợ đồng bộ 1 chạm khi người chơi đăng nhập, tuyệt đối chỉ dùng `anon` publishable key ở frontend (không bao giờ đưa `service_role` key). Chi tiết schema đề xuất xem tại `NEW_INFORMATION_ARCHITECTURE.md` và `RISK_AND_MIGRATION_REPORT.md`.

---

## 5. Danh Sách Các Vấn Đề Kiến Trúc & Lỗi Kỹ Thuật Cần Sửa

| Mức độ | Mã | Vị trí | Mô tả vấn đề |
|---|---|---|---|
| **Cao** | `ARCH-01` | `script.js` (toàn tệp) | Monolith 3.077 dòng, 50+ biến toàn cục, coupling chặt giữa UI DOM, dữ liệu và logic thi thử. |
| **Cao** | `BUG-01` | `script.js:3044` | `DocThanhTieng()` đọc `.textContent` bao gồm `<rt>`, gây đọc lặp âm Furigana trong Đọc hiểu; đứt tiếng trên Chrome với bài đọc dài. |
| **Cao** | `BUG-02` | `script.js:631` | Học Kanji chế độ theo ngày (`dangHocTheoNgay === true`) bỏ qua lưu `tien_do_*` → thanh tiến độ Kanji trên Lộ trình N5/N4 luôn đứng ở 0%. |
| **Cao** | `BUG-03` | `script.js:3018` | `TraLoiDocHieu()` ghi đè biến toàn cục `capDoTestChon = readingLevel` làm side-effect ẩn để lưu Sổ câu sai. |
| **Cao** | `BUG-04` | `script.js:1082, 1368` | KanjiVG nạp từ `@master` không ghim phiên bản, không cache; khi lỗi mạng, chấm điểm thử thách viết bị khóa cứng. |
| **Trung bình** | `BUG-05` | `style.css:710–712` | Lỗi cú pháp CSS: dòng `transition: ...` nằm trơ ngoài block rule giữa `.nav-item.active` và `.nav-icon`. |
| **Trung bình** | `BUG-06` | `script.js:374–378` | Thanh điều hướng đáy mất highlight active khi vào `#man-vocab-levels`, `#man-test-the-loai`, `#man-lam-bai-test`, `#man-profile`. |
| **Trung bình** | `BUG-07` | `index.html:12` & Desktop `1280×712` | Desktop vẫn dùng thanh Bottom Nav kiểu mobile đè lên nhiệm vụ thứ 3 & nút CTA; chuyển tab không cuộn `<main>` lên đầu (`scrollTop = 0`). |
| **Trung bình** | `BUG-08` | `script.js` (nhiều chỗ) | ~15 chỗ vẫn dùng `.sort(() => Math.random() - 0.5)` (xáo thiên lệch) dù đã có Fisher-Yates `TronMang()`; cộng XP bị lặp ở 3 nơi thay vì qua 1 cổng duy nhất. |
| **Trung bình** | `BUG-09` | `script.js:2905, 2927` | `${level}_vocab_wrong` và `${level}_vocab_quiz_last` chỉ ghi mà không dùng ở đâu; SRS sổ câu sai bị xóa ngay lập tức nếu làm đúng 1 lần ở chế độ thường (`L2078`). |
| **Trung bình** | `SEC-01` | `script.js` (nhiều chỗ) | Render `innerHTML` không đồng bộ `EscapeHtml` ngoài khu N1/N3/Vocab; cần chuẩn hóa render DOM an toàn khi mở rộng sang Supabase/User Profile. |
| **Thấp** | `UI-01` | `style.css`, `index.html` | Nút `QUAY LẠI` không được style (nút xám mặc định trình duyệt), nút `Kiểm tra nhanh` chữ trắng trên nền vàng kém tương phản, checkbox `Onyomi/Kunyomi` bị lộ trên màn Ngữ pháp, grid 5 thẻ bị lẻ hàng trên Desktop. |
| **Thấp** | `DEAD-01` | `script.js`, root | Nhiều mã/tệp chết: `TaoDeN3Beta`, `DINH_MUC_DE_N3_A/B`, `N3_SYNONYM_BANK`, `MoKhoTuVungN2`, `#vung-nut-chuyen-trang`, `n3_mock_profiles.json`, `n3_mock_reading_bank.json`, `n5_vocab_test.json`, `index.html.backup`. |

---

## 6. Chiến Lược Tái Sử Dụng vs. Tái Cấu Trúc (Reuse vs. Refactor)

Tuân thủ nguyên tắc **"Ưu tiên tái sử dụng công nghệ và thư viện hiện có; không migrate framework chỉ vì sở thích cá nhân"**, Kanji Quest tiếp tục chạy trên **Static Vanilla HTML5 / CSS3 / Modular JavaScript trên GitHub Pages** (tổ chức thành các module JS sạch theo tầng: `src/content/`, `src/engine/`, `src/storage/`, `src/ui/`, giữ cầu nối tương thích cho bộ test Node `vm` và GitHub Pages không cần build step bắt buộc):

| Module hiện tại | Quyết định | Phương án xử lý cho Kanji Quest |
|---|---|---|
| **49 tệp JSON gốc** | **BẢO TOÀN 100%** | Không sửa trực tiếp JSON gốc; truy cập qua **Content Engine Adapter** (tầng chuẩn hóa đọc-only). |
| **Bộ lọc dữ liệu (`LamSachKhoKanji`, `SUA_KANJI_N1`, `DinhDangTuGhep`)** | **TÁI SỬ DỤNG & TÁCH MODULE** | Đưa vào `KanjiAdapter` & `VocabAdapter` để làm sạch `"None"`, gộp trùng lặp có kiểm soát và tra Hán Việt thống nhất. |
| **Lõi đề thi JLPT (`TaoDeTheoDinhMuc`, `ChonNhomTheoDinhMuc`, `TaoDeN1TuBoCoDinh`, `TaoDeN3TuBoCoDinh`)** | **TÁI SỬ DỤNG LÕI** | Đóng gói thành `JLPTExamEngine` độc lập khỏi DOM; bảo toàn 100% quota, cụm bài đọc, thời gian và xáo đáp án Fisher-Yates. |
| **Lõi Luyện Viết (`KanjiVG` + `ChamDiemChuViet`)** | **TÁI SỬ DỤNG & NÂNG CẤP** | Giữ thuật toán lấy mẫu 24 điểm + bbox normalize; thêm CacheStorage/IndexedDB, ghim commit KanjiVG, tối ưu canvas mobile, mở N5–N1. |
| **Sổ câu sai & SRS (`LaySoCauSai`, `LuuCauSai`)** | **TÁI CẤU TRÚC** | Nâng cấp thành `ReviewEngine` thống nhất cho cả Kanji, Vocab, Grammar, Reading và JLPT Mistake Bank. |
| **Audio / TTS (`DocGiongMay`, `DocTuVungN2`, `DocThanhTieng`)** | **VIẾT LẠI THỐNG NHẤT** | Tạo `AudioService` duy nhất (sửa lỗi đọc `<rt>`, chia câu chống đứt 15s trên Chrome, xử lý `voiceschanged`, thêm SFX Web Audio nhẹ tùy chọn). |
| **State, Navigation, CSS, HTML (`index.html`, `style.css`, 50 globals)** | **THIẾT KẾ LẠI TOÀN DIỆN** | Thay bằng 5 khu vực điều hướng thống nhất + Design System RPG Nhật Bản + Game Engine độc lập + lớp tương thích di chuyển dữ liệu `localStorage` cũ. |
| **Bộ test tự động (`tests/*.cjs`, `scripts/validate_*.mjs`)** | **BẢO TOÀN & MỞ RỘNG** | Giữ toàn bộ chốt chặn `verify-golden-data`, `jlpt-mock-authenticity`, `n1-mock-state` làm regression gate cho M2–M6. |
