# IMPLEMENTATION ROADMAP — HOCKANJI V2 → KANJI QUEST

> **Milestone 1 Deliverable (Orchestrator & Full Team)**  
> **Quy tắc bắt buộc:** Sau **MỖI Milestone**, team phải bàn giao đủ: *(1) Kết quả thực tế, (2) Danh sách file thay đổi, (3) Test report đầy đủ, (4) Git commit sạch trên feature branch, (5) Ảnh chụp giao diện Desktop & Mobile, (6) Các vấn đề còn tồn tại* — và **DỪNG CHỜ OWNER PHÊ DUYỆT** trước khi bước sang Milestone tiếp theo. Không tự ý merge vào `main` hay push lên remote.

---

## 1. Quyết Định Kiến Trúc Cốt Lõi (Technology Decision Record)

- **Giữ nguyên nền tảng Static HTML5 / CSS3 / Modular Vanilla JavaScript trên GitHub Pages:** Không chuyển sang React/Vue/Next/Vite để đảm bảo zero-dependency runtime, triển khai trực tiếp trên GitHub Pages không cần CI build phức tạp, và giữ tương thích với hệ thống kiểm thử Node `vm` + Playwright hiện có.
- **Tổ chức theo 4 tầng tách biệt (`css/`, `src/content/`, `src/engine/`, `src/services/`, `src/ui/`):** Mỗi tầng có unit test độc lập.
- **Bảo toàn 100% 49 tệp JSON gốc:** Không sửa tệp JSON gốc; mọi tệp cấu hình/dữ liệu dẫn xuất mới (như bảng bộ thủ xác minh từ KanjiVG/KRADFILE ở M3) lưu dưới dạng module `.js` để không kích hoạt cảnh báo `added .json` của `verify-golden-data.cjs`.
- **Tách chiến lược sửa dữ liệu gốc:** 14 câu ví dụ ngữ pháp N3–N1 bị trộn tiếng Việt, lỗi đọc `懸念` ở `n1_mock_01.json` Q1, và 31 câu lộ đáp án ở `n5_vocab_test.json` được **cô lập ở tầng Adapter trước**; chỉ vá JSON gốc trong một nhánh dữ liệu riêng nếu Owner phê duyệt cập nhật Golden Manifest.

---

## 2. Lộ Trình Chi Tiết Các Milestone (M0 → M6)

### MILESTONE 0 – AUDIT *(HOÀN THÀNH — CHỜ DUYỆT)*
- **Phạm vi đã thực hiện:** Kiểm toán repo (`6e40bcc`), backup baseline (`hockanji_v2_6e40bcc.tar.gz`), chụp ảnh live site (`docs/baseline/live-home-desktop.png`), ghi nhận SHA-256 toàn bộ 49 tệp JSON, chạy xác thực 5 bộ test thuần Node, kiểm toán chất lượng N5–N4 & N3–N1, kiểm toán Supabase & `localStorage`.
- **Tài liệu bàn giao:** `PROJECT_AUDIT.md`, `DATA_QUALITY_REPORT.md`, `CURRENT_FEATURES_INVENTORY.md`.

### MILESTONE 1 – PRODUCT & UX DESIGN *(HOÀN THÀNH — CHỜ DUYỆT)*
- **Phạm vi đã thực hiện:** Kiến trúc thông tin 5 khu vực, mô hình dữ liệu chuẩn hóa, bản thiết kế 16+ chế độ chơi & Game Engine 8 module, Design System RPG Nhật Bản + Wireframes Mobile/Desktop, thiết kế lược đồ Supabase + RLS, báo cáo rủi ro & di chuyển dữ liệu.
- **Tài liệu bàn giao:** `NEW_INFORMATION_ARCHITECTURE.md`, `GAME_DESIGN_DOCUMENT.md`, `UI_UX_DESIGN_SPEC.md`, `IMPLEMENTATION_ROADMAP.md`, `RISK_AND_MIGRATION_REPORT.md`.
- **Cổng phê duyệt #1 (Hiện tại):** Chờ Owner duyệt toàn bộ 8 tài liệu M0 & M1 trước khi bắt đầu viết dòng code đầu tiên ở M2.

---

### MILESTONE 2 – FOUNDATION (Kiến Trúc Nền, Navigation 5 Khu Vực & Content/Game Core)
- **Mục tiêu:** Dựng khung ứng dụng KANJI QUEST hoàn chỉnh với 5 khu vực điều hướng, Design System mới, tầng Content Adapter đọc 49 JSON gốc, lõi Game Engine & `AudioService`, đồng thời **đảm bảo 100% tính năng cũ và bộ đề JLPT vẫn chạy trơn tru**.
- **Hạng mục kỹ thuật:**
  1. Tạo `css/tokens.css`, `css/base.css`, `css/components.css`, `css/areas.css` (Daylight Washi + Twilight Indigo, sửa lỗi CSS `style.css:710`, bỏ `alert()`/`confirm()`, nút Back chuẩn, responsive Mobile Bottom Nav 5 tab ↔ Desktop Left Rail).
  2. Xây dựng **Content Engine (`src/content/*`)**: `ContentRegistry`, `KanjiAdapter` (gộp trùng, lọc `"None"`, map `han_viet_map.json`), `VocabAdapter` (đọc `*_moji_goi.json` + `N3_MOJI_BANK` + 404 từ ghép `n5/n4_quiz`), `GrammarAdapter` (cô lập 14 câu lỗi tiếng Việt + sửa hiển thị thẻ `<s>`), `ReadingAdapter`, `JLPTExamAdapter`.
  3. Xây dựng **Game Engine Foundation (`src/engine/*`)**: `QuestionEngine` (Fisher-Yates duy nhất), `AnswerValidationEngine`, `DragDropEngine` (Touch + Mouse + Keyboard), `XPEngine` (chống farm refresh), `ProgressEngine` (lưu/khôi phục bài dang dở, sửa lỗi tiến độ ngày Kanji).
  4. Xây dựng `AudioService` thống nhất (sửa triệt để lỗi TTS đọc lặp `<rt>`, chia câu chống cắt 15s trên Chrome, xử lý `voiceschanged`) & `StorageService` (đọc/migrate không mất dữ liệu từ 21 key `localStorage` cũ).
  5. Dựng **HOME** mới (Nhân vật, XP/Level/Streak, Bản đồ 5 vùng N5–N1, Nhiệm vụ ngày không auto-complete giả, Tiếp tục bài học) và cầu nối giữ nguyên luồng cũ cho các màn chưa nâng cấp tới M3/M4.
- **Tiêu chí nghiệm thu & Test Gate M2:**
  - 49/49 tệp JSON pass SHA-256 Golden Verification (0 byte thay đổi).
  - Pass `test:jlpt-mocks`, `test:n1-state` (5/5), unit tests mới cho Content Adapter & Game Engine.
  - Playwright E2E chụp ảnh 5 khu vực trên `390×844` và `1280×800`, 0 tràn ngang, 0 lỗi console.

---

### MILESTONE 3 – KANJI QUEST (Kanji Workshop & Đủ 6 Game Mode)
- **Mục tiêu:** Biến khu vực **KANJI** thành trải nghiệm học & chơi Kanji RPG hoàn chỉnh với đủ 6 chế độ chơi thật, chấm điểm thật.
- **Hạng mục kỹ thuật:**
  1. **Học Kanji theo Chặng / Ngày (10 chữ/ngày):** Tách hoàn toàn khỏi màn Ngữ pháp, lưu đúng tiến độ vào Vùng N5–N1.
  2. **Game 1 – Kanji Combination:** Kéo-thả & chạm ghép ô vuông trên kho 404+ từ ghép đã xác minh, hỗ trợ đa đáp án hợp lệ, gợi ý 2 tầng, hiện Kana + Hán Việt + Nghĩa + Ví dụ + TTS.
  3. **Game 2 – Radical Puzzle:** Trích xuất dữ liệu bộ thủ **đã xác minh từ KanjiVG/KRADFILE** vào module đọc-only `src/content/verified-radicals.js` (kèm bảng 214 bộ Khang Hy tiếng Việt); chỉ mở game cho chữ `verified === true`, hướng dẫn vị trí cấu tạo.
  4. **Game 3 – Kanji Reading:** Chọn Onyomi / Kunyomi an toàn (lọc `"None"`), kèm ví dụ và âm thanh.
  5. **Game 4 – Kanji Memory:** 3 chế độ con (Hán Việt / Nghĩa / Cách đọc) với Combo multiplier.
  6. **Game 5 – Kanji Writing:** Tái sử dụng & nâng cấp `ChamDiemChuViet` + `KanjiVG` (ghim commit hash, CacheStorage/IndexedDB offline cache, sửa `getBoundingClientRect()` thrashing, mở đủ N5–N1, phản hồi từng nét xanh/đỏ).
  7. **Game 6 – Kanji Battle:** Hệ thống Boss/Linh thú 5 vùng, thanh HP, sát thương chí mạng theo Combo, khiên gợi ý, thả thưởng XP/Coin/Achievement.
- **Tiêu chí nghiệm thu & Test Gate M3:**
  - Unit test cho cả 6 game mode + DragDrop keyboard/touch + Writing scorer (kể cả nét 1 điểm & offline fallback).
  - Playwright E2E chơi hết 1 vòng ở cả 6 game mode + ảnh chụp Mobile & Desktop.

---

### MILESTONE 4 – VOCABULARY WORLD, GRAMMAR ARENA & READING/LISTENING INTEGRATION
- **Mục tiêu:** Hoàn thiện khu vực **VOCABULARY** (5 game), **GRAMMAR** (5 game), và tích hợp mượt **READING + LISTENING** vào Hành trình & Challenge.
- **Hạng mục kỹ thuật:**
  1. **Vocabulary World:** Nâng cấp Sổ từ vựng N5–N1 (sửa grid 4 cột lọc, sửa độ tương phản nút) + triển khai 5 game: *Match Word*, *Listen & Choose* (có fallback nếu thiếu giọng Nhật), *Fill in the Blank* (hiển thị trạng thái trung thực cho N1 thiếu ví dụ), *Word Memory*, *Sentence Completion*.
  2. **Grammar Arena:** Thư viện 375 mẫu sạch + triển khai 5 game: *Sentence Builder*, *Particle Challenge*, *Grammar Quiz*, *Find the Mistake*, *Conversation Challenge* — bắt buộc hiển thị ngăn giải thích ngữ pháp sau mỗi lượt.
  3. **Reading & Listening Integration:** Gắn chặng Đọc hiểu vào Bản đồ 5 Vùng (HOME) và tập trung tại `CHALLENGE → Dokkai`; kiểm chứng `AudioService` đọc bài dài không lặp `<rt>` và không đứt tiếng trên Chrome.
- **Tiêu chí nghiệm thu & Test Gate M4:**
  - Zero câu lỗi tiếng Việt (14 mẫu N3–N1) xuất hiện trong bất kỳ game Grammar nào.
  - Pass `test:vocab` (hoặc bản cập nhật tương đương) + E2E 10 game mode mới + Reading TTS test.

---

### MILESTONE 5 – PLAYER SYSTEM, SRS REVIEW & SUPABASE SYNC
- **Mục tiêu:** Hoàn thiện hệ thống RPG dài hạn và tích hợp backend **Supabase** an toàn, giữ nguyên chế độ Guest offline-first.
- **Hạng mục kỹ thuật:**
  1. Hoàn thiện `XPEngine` (Level 1–50, chống farm refresh), `RewardEngine` (Coin, Daily Quests, Streak Freeze), `AchievementEngine` (25+ huy hiệu), và `ReviewEngine` (SRS 6 bậc hợp nhất, gợi ý bài học theo điểm yếu ngay trên HOME).
  2. Thiết lập **Supabase Migration SQL** (trình Owner duyệt trước khi áp dụng lên project Supabase thật): 8 bảng `public.*` + **RLS nghiêm ngặt (`auth.uid() = user_id`)** + trigger/check chống gian lận cơ bản.
  3. Tích hợp `SupabaseService` (Auth Email/OAuth tùy chọn + **Guest Mode mặc định không ép đăng nhập** + đồng bộ 2 chiều có hàng đợi offline + nhập tự động dữ liệu từ `localStorage` cũ của Hockanji V2).
- **Tiêu chí nghiệm thu & Test Gate M5:**
  - Kiểm thử bảo mật: xác nhận 0 `service_role` key trong mã nguồn frontend, kiểm tra RLS chặn truy cập chéo user.
  - Kiểm thử offline Guest Mode, nâng cấp Guest → User, và chống nhận XP trùng khi F5.

---

### MILESTONE 6 – JLPT AUTHENTICITY, FULL QA & RELEASE READINESS
- **Mục tiêu:** Kiểm định toàn diện trước khi Owner xem xét merge vào `main` và phát hành GitHub Pages.
- **Hạng mục kỹ thuật:**
  1. Bảo toàn & xác thực 100% đề thi thử JLPT N5–N1 (`test:jlpt-mocks`, `test:n1-state`, `validate_n2_mock`, `validate_n2_reading`) + bảng phân tích điểm yếu sau thi.
  2. Regression test toàn diện (Golden SHA-256, tất cả 5 khu vực, tất cả 16+ game mode, di chuyển dữ liệu `localStorage` người dùng cũ).
  3. Mobile QA đa kích thước (`360px`, `390px`, `768px`, `1280px`), kiểm tra 1 tay, touch/keyboard a11y.
  4. Performance audit (tổng tải trang đầu, thời gian phản hồi canvas/animation 60fps, dọn dẹp timer/memory leak).
  5. Security review (XSS/innerHTML audit, KanjiVG SVG sanitizer, Supabase RLS & CSP readiness).
  6. Lập **Release Readiness Report** cho Owner phê duyệt merge & deploy GitHub Pages.
