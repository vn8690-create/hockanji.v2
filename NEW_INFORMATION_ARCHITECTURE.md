# NEW INFORMATION ARCHITECTURE — KANJI QUEST (日本語冒険)

> **Milestone 1 Deliverable (Agent 1 – Architecture & Agent 4 – UI/UX)**  
> **Tên sản phẩm:** **KANJI QUEST – 日本語冒険**  
> **Ngôn ngữ giao diện:** Tiếng Việt | **Nội dung học:** Tiếng Nhật (JLPT N5–N1)  
> **Nguyên tắc kiến trúc:** 5 khu vực điều hướng duy nhất · Độc lập giữa Content Engine, Game Engine và UI Layer · Tương thích GitHub Pages tĩnh · Sẵn sàng Supabase + Guest Mode.

---

## 1. Cấu Trúc Điều Hướng Chính (Chính Xác 5 Khu Vực)

Loại bỏ hoàn toàn mô hình 4 tab cũ + 21 màn hình rời rạc. Toàn bộ ứng dụng quy chuẩn về **đúng 5 khu vực chính** trên thanh điều hướng:

| # | Khu vực (Nav ID) | Nhãn Tiếng Việt | Biểu tượng (SVG) | Vai trò cốt lõi |
|---:|---|---|---|---|
| 1 | **`HOME`** | **Trang chủ** | Cổng Torii / La bàn | Nhân vật RPG, XP/Level/Streak, Bản đồ hành trình N5–N1, Nhiệm vụ hàng ngày, Tiếp tục bài dang dở, Gợi ý theo điểm yếu, Thành tích. |
| 2 | **`KANJI`** | **Kanji** | Ô Hán tự `漢` | **Kanji Workshop:** Học Kanji theo chặng/ngày + **6 Game Mode** (Combination, Radical Puzzle, Reading, Memory, Writing, Kanji Battle). |
| 3 | **`VOCABULARY`** | **Từ vựng** | Cuộn sách `語` | **Vocabulary World:** Sổ từ vựng N5–N1 (Word Bank) + **5 Game Mode** (Match Word, Listen & Choose, Fill in the Blank, Word Memory, Sentence Completion). |
| 4 | **`GRAMMAR`** | **Ngữ pháp** | Đền cấu trúc `文` | **Grammar Arena:** Thư viện ngữ pháp N5–N1 + **5 Game Mode** (Sentence Builder, Particle Challenge, Grammar Quiz, Find the Mistake, Conversation Challenge). |
| 5 | **`CHALLENGE`** | **Thử thách** | Khiên / Cúp `試` | **JLPT & Boss Arena:** Đề thi thử JLPT N5–N1 chuẩn cấu trúc gốc, Luyện Đọc hiểu (Dokkai), Luyện Nghe (TTS/Audio Missions), Ôn Sổ Câu Sai (Mistake Boss), và Phân tích điểm yếu. |

### Quy tắc tích hợp READING và LISTENING (Không tạo menu chính thứ 6/7)
- **READING (読解 – Đọc hiểu):**
  1. Gắn trực tiếp làm **Chặng Đọc hiểu** bên trong từng Vùng N5–N1 trên **Bản đồ Hành trình (`HOME`)** (VD: Chặng 4 của Làng Khởi Nguyên N5).
  2. Tập trung đầy đủ danh sách 43+ bài đọc & bộ lọc N5–N1 trong **`CHALLENGE → Luyện Đọc Hiểu (Dokkai)`** (cạnh Đề thi thử JLPT).
- **LISTENING (聴解 / Nghe hiểu):**
  1. Tích hợp vào **`VOCABULARY → Game 2: Listen & Choose`** (nghe phát âm tiếng Nhật chọn từ đúng).
  2. Tích hợp nút **Nghe câu mẫu / Nghe đoạn văn** (`AudioService` có tốc độ `0.75x / 1.0x`) trong **Kanji Reading**, **Grammar Conversation Challenge**, và **Reading Missions** tại `CHALLENGE`.
  3. Không tạo đề thi Nghe JLPT giả khi chưa có audio gốc kiểm chứng.

---

## 2. Sơ Đồ Cây Thông Tin (Sitemap & Luồng Điều Hướng)

```mermaid
flowchart TD
    APP["KANJI QUEST – 日本語冒険"] --> HOME["1. HOME (Trang chủ)"]
    APP --> KANJI["2. KANJI (Kanji Workshop)"]
    APP --> VOCAB["3. VOCABULARY (Vocabulary World)"]
    APP --> GRAMMAR["4. GRAMMAR (Grammar Arena)"]
    APP --> CHALLENGE["5. CHALLENGE (Thử thách & JLPT)"]

    HOME --> H1["Nhân vật & Hồ sơ (Drawer: Guest / Supabase Sync)"]
    HOME --> H2["Bản đồ Hành trình 5 Vùng (N5 → N1)"]
    HOME --> H3["Nhiệm vụ hàng ngày & Streak"]
    HOME --> H4["Tiếp tục bài dang dở & Gợi ý điểm yếu"]
    HOME --> H5["Phòng Thành tích & Phần thưởng"]

    H2 --> H2A["Chặng trong Vùng: Kanji → Vocab → Grammar → Reading → Boss/JLPT"]

    KANJI --> K0["Học Kanji (Theo chặng / 10 chữ-ngày / Flashcard)"]
    KANJI --> K1["Game 1: Kanji Combination (Ghép từ)"]
    KANJI --> K2["Game 2: Radical Puzzle (Ghép bộ thủ)"]
    KANJI --> K3["Game 3: Kanji Reading (On/Kun)"]
    KANJI --> K4["Game 4: Kanji Memory (Ghép cặp)"]
    KANJI --> K5["Game 5: Kanji Writing (Viết tay + Chấm điểm)"]
    KANJI --> K6["Game 6: Kanji Battle (Chiến đấu RPG)"]

    VOCAB --> V0["Kho Từ Vựng N5–N1 (Lọc chủ đề, Tìm kiếm, Đánh dấu đã nhớ)"]
    VOCAB --> V1["Game 1: Match Word"]
    VOCAB --> V2["Game 2: Listen & Choose"]
    VOCAB --> V3["Game 3: Fill in the Blank"]
    VOCAB --> V4["Game 4: Word Memory"]
    VOCAB --> V5["Game 5: Sentence Completion"]

    GRAMMAR --> G0["Thư viện Ngữ pháp N5–N1 (Giải thích & Ví dụ sạch)"]
    GRAMMAR --> G1["Game 1: Sentence Builder"]
    GRAMMAR --> G2["Game 2: Particle Challenge"]
    GRAMMAR --> G3["Game 3: Grammar Quiz"]
    GRAMMAR --> G4["Game 4: Find the Mistake"]
    GRAMMAR --> G5["Game 5: Conversation Challenge"]

    CHALLENGE --> C1["Đề Thi Thử JLPT N5–N1 (Nguyên bản cấu trúc & thời gian)"]
    CHALLENGE --> C2["Thử thách Đọc hiểu (Dokkai N5–N1)"]
    CHALLENGE --> C3["Phản xạ Nghe (Audio / TTS Drills)"]
    CHALLENGE --> C4["Sổ Câu Sai & SRS Review (Mistake Boss)"]
    CHALLENGE --> C5["Báo cáo Phân tích Điểm yếu theo Kỹ năng"]
```

### Quy tắc Router & Responsive Navigation
- **Mobile (`< 768px`):** Bottom Navigation Bar cố định 5 nút bằng nhau (`20%` mỗi nút, chiều cao `64px + env(safe-area-inset-bottom)`), nằm gọn trong vùng ngón cái thao tác một tay. Khi đang trong phiên chơi Game hoặc Thi thử toàn màn hình, Bottom Nav thu gọn thành thanh thoát/tạm dừng ở mép trên để tránh bấm nhầm.
- **Tablet & Desktop (`≥ 768px` / `≥ 1024px`):** Chuyển sang **Left Navigation Rail / Sidebar (`76px` trên tablet, `240px` trên desktop)** + Top Status Bar hiển thị Level, thanh XP, Streak, Coin, và nút Hồ sơ/Đồng bộ. **Chấm dứt hoàn toàn tình trạng Bottom Nav kiểu điện thoại che nội dung trên Desktop!**
- **Bảo toàn Side-Effects khi chuyển màn hình (Router Guards):**
  1. Tự động reset `scrollTop = 0` trên khung nội dung mỗi khi đổi route.
  2. Tự động dừng toàn bộ timers + hủy `AudioService.stop()`.
  3. Nếu đang làm đề thi JLPT hoặc bài học dang dở → tự động lưu snapshot tiến độ trước khi rời màn hình.
  4. Đồng bộ trạng thái active của đúng 1 trong 5 khu vực cha ngay cả khi đang ở màn hình con sâu (ví dụ vào `Kanji Writing` vẫn sáng tab `KANJI`).

---

## 3. Kiến Trúc Tầng Mã Nguồn (Layered Architecture — Zero-Bundler Static Web)

Giữ nguyên triển khai tĩnh trên **GitHub Pages** (không ép chuyển sang React/Next/Vite), chia mã nguồn thành **4 tầng độc lập rõ ràng**:

```
/ (GitHub Pages Root)
├── index.html                  # App Shell tối giản (5 Nav Areas + Stage Container + Modal Root)
├── css/
│   ├── tokens.css              # Design System Tokens (Màu sắc, Font, Spacing, Shadow, Motion)
│   ├── base.css                # Reset, Typography, Layout Shell (Mobile Bottom Nav / Desktop Rail)
│   ├── components.css          # Kanji Tile, RPG Bar, Card, Modal, Toast, XP Pop-up
│   └── areas.css               # Theme vùng N5–N1 & layout riêng 5 khu vực + Game Stages
├── src/
│   ├── content/                # TẦNG 1: CONTENT ENGINE (Read-Only Adapters trên 49 JSON gốc)
│   │   ├── content-registry.js # Bộ nạp & cache có phiên bản, không sửa JSON gốc
│   │   ├── kanji-adapter.js    # Chuẩn hóa n5..n1.json + han_viet_map.json + lọc "None" & trùng
│   │   ├── radical-adapter.js  # Bộ thủ đã xác minh từ KanjiVG/KRADFILE (chỉ-đọc, không bịa)
│   │   ├── vocab-adapter.js    # Chuẩn hóa *_moji_goi.json + N3_MOJI_BANK + n5/n4_quiz compounds
│   │   ├── grammar-adapter.js  # Chuẩn hóa *_grammar.json + cô lập 14 câu ví dụ lỗi tiếng Việt
│   │   ├── reading-adapter.js  # Chuẩn hóa reading/*.json + lọc <rt> cho TTS
│   │   └── jlpt-exam-adapter.js# Tái sử dụng 100% lõi tạo đề & kiểm định JLPT N5–N1
│   ├── engine/                 # TẦNG 2: GAME ENGINE (100% Pure Logic, không phụ thuộc DOM)
│   │   ├── question-engine.js  # Sinh bộ câu hỏi có seed/chống lặp theo cấp độ & điểm yếu
│   │   ├── validation-engine.js# Chấm đáp án chuẩn theo dữ liệu nguồn + sinh giải thích
│   │   ├── drag-drop-engine.js # Kéo thả + Tap-to-place hỗ trợ Touch, Mouse & Keyboard
│   │   ├── xp-engine.js        # Tính XP, Level, chống farm XP bằng refresh (Idempotency Token)
│   │   ├── reward-engine.js    # Coin, Streak, Daily Quest, Rương thưởng chặng
│   │   ├── progress-engine.js  # Theo dõi tiến độ vùng N5–N1, lưu & khôi phục bài dang dở
│   │   ├── review-engine.js    # SRS hợp nhất (Kanji + Vocab + Grammar + Reading + Mistake Bank)
│   │   ├── achievement-engine.js# Huy hiệu & danh hiệu mở khóa dựa trên sự kiện thật
│   │   └── writing-engine.js   # Tái sử dụng & nâng cấp KanjiVG + ChamDiemChuViet (24-pt math)
│   ├── services/               # TẦNG 3: DỊCH VỤ HẠ TẦNG
│   │   ├── audio-service.js    # Web Speech API thống nhất + chia câu + Web Audio SFX nhẹ
│   │   ├── storage-service.js  # Kho lưu localStorage v2 có schema version + Migration từ V2 cũ
│   │   └── supabase-service.js # Đồng bộ Supabase (M5), Auth Guest→Account, Offline Queue
│   └── ui/                     # TẦNG 4: GIAO DIỆN 5 KHU VỰC & CÁC GAME SCREEN
│       ├── router.js           # Điều hướng 5 khu vực + Lifecycle Guards
│       ├── home-view.js
│       ├── kanji-workshop-view.js
│       ├── vocab-world-view.js
│       ├── grammar-arena-view.js
│       └── challenge-view.js
├── script.js                   # Cầu nối tương thích (Compatibility Bridge) cho bộ test hiện có ở M2
└── [49 tệp JSON gốc]           # ĐÓNG BĂNG NGUYÊN BẢN (SHA-256 Protected)
```

---

## 4. Ma Trận Nguồn Dữ Liệu Cho Từng Game Mode (Data Source Mapping)

Mọi game mode đều lấy dữ liệu **100% qua Content Engine**, tuyệt đối không tự bịa chữ Hán hay từ ghép:

| Khu vực | Game Mode / Tính năng | Nguồn dữ liệu đã xác minh | Điều kiện lọc chất lượng tại Adapter |
|---|---|---|---|
| **KANJI** | **1. Kanji Combination** | `n5/n4/n2/n1_moji_goi.json` + `N3_MOJI_BANK` + `n5_quiz.json` + `n4_quiz.json` (**404 từ ghép thuần 2–4 Kanji đủ Kana + Nghĩa**) + đối chiếu `n5..n1.json` cho nghĩa từng chữ | Chỉ chọn từ khớp regex `^[\u4E00-\u9FFF]{2,4}$` có đủ `kana` & `meaningVi`; hiển thị thêm câu ví dụ nếu bản ghi gốc có `exampleJa`. |
| **KANJI** | **2. Radical Puzzle** | Bảng dẫn xuất **chỉ từ nguồn kiểm chứng KanjiVG SVG (`kvg:element`/`kvg:radical`) + KRADFILE/EDRDG** + bảng 214 bộ Khang Hy tiếng Việt | **BẮT BUỘC `verified === true`.** Chữ nào chưa có dữ liệu bộ thủ xác minh sẽ ẩn khỏi Radical Puzzle (tuyệt đối không tự suy diễn). |
| **KANJI** | **3. Kanji Reading** | `n5..n1.json` (791 Kanji duy nhất sau gộp trùng) + `AudioService` (TTS `ja-JP`) | Lọc sạch `"None"` và chuỗi rỗng: chỉ sinh câu hỏi Onyomi cho chữ có `onyomi.length > 0`, chỉ sinh câu hỏi Kunyomi cho chữ có `kunyomi.length > 0`. |
| **KANJI** | **4. Kanji Memory** | `n5..n1.json` + `han_viet_map.json` (1.005 mục phủ 100% 791 Kanji) | Loại bỏ chữ quốc tự không có âm Hán Việt (như `枠`) khỏi bộ ghép Kanji↔Hán Việt; tách sạch nghĩa thuần Việt khỏi ngoặc đơn. |
| **KANJI** | **5. Kanji Writing** | `n5..n1.json` + `han_viet_map.json` + **KanjiVG SVG** (ghim commit + CacheStorage) | Mở khóa đủ N5–N1; chỉ mở chế độ chấm điểm khi SVG đã tải thành công (có fallback chế độ tập tô tự do nếu offline). |
| **KANJI** | **6. Kanji Battle** | Tổng hợp câu hỏi kiểm chứng từ `KanjiAdapter` (Reading + Meaning + Hán Việt + Combination) theo đúng vùng N5–N1 | Độ khó quái/Boss tỷ lệ với JLPT Level; mỗi đòn đánh gắn ID thực thể để cập nhật SRS nếu trả lời sai. |
| **VOCAB** | **1. Match Word** | `n5/n4/n2/n1_moji_goi.json` + `N3_MOJI_BANK` (342 từ) + mở rộng từ `n5_quiz`/`n4_quiz` | Đảm bảo mỗi cặp có `word`, `kana`, `meaningVi`, `level` và không trùng nghĩa trong cùng 1 bảng ghép. |
| **VOCAB** | **2. Listen & Choose** | `VocabAdapter` (342 từ) + `AudioService` (Web Speech API `ja-JP`) | Chỉ bật khi thiết bị hỗ trợ giọng `ja-JP` (nếu không có giọng, tự động hiển thị cảnh báo thân thiện + nút chuyển sang chế độ đọc Kana). |
| **VOCAB** | **3. Fill in the Blank** | `n4_moji_goi.json` (60/60 có sẵn `cloze`) + `n5/n2_moji_goi.json` & `N3_MOJI_BANK` (có `exampleJa` chứa đúng `word`) | Chỉ chọn các từ mà `exampleJa` tồn tại và chứa chính xác từ mục tiêu để tạo ô trống `（　）`. N1 hiện thiếu `example` nên tự động hiển thị trạng thái *"Đang chờ bổ sung ví dụ N1"*, không bịa câu! |
| **VOCAB** | **4. Word Memory** | `VocabAdapter` (đủ N5–N1) | Ghép thẻ Từ/Kanji ↔ Kana hoặc Từ ↔ Nghĩa tiếng Việt theo chủ đề (`topicId`). |
| **VOCAB** | **5. Sentence Completion** | `n5/n4/n2_moji_goi.json` + `N3_MOJI_BANK` + câu ngữ cảnh (Mondai 文脈規定) trong ngân hàng mock N5–N2 | Giữ nguyên câu ngữ cảnh chuẩn Nhật, điền từ phù hợp kèm dịch nghĩa đầy đủ sau mỗi lượt. |
| **GRAMMAR** | **1. Sentence Builder** | Câu ví dụ sạch trong `n5..n1_grammar.json` + câu xếp sao ★ (`文の組み立て`) đã xác minh trong `*_mock_*.json` | **Loại bỏ 100% 14 câu lỗi tiếng Việt/Romaji** và loại thẻ `<s>` ở `n5_grammar[0]`. |
| **GRAMMAR** | **2. Particle Challenge** | Câu ví dụ sạch trong `n5/n4/n3_grammar.json` (tập trung trợ từ `は, が, を, に, で, へ, と, から, まで, も, の`) + câu văn pháp trong mock N5–N4 | Chỉ cắt trợ từ khi tồn tại duy nhất đáp án đúng hợp ngữ cảnh, có giải thích chức năng trợ từ sau mỗi lượt. |
| **GRAMMAR** | **3. Grammar Quiz** | `n5..n1_grammar.json` (375 mẫu duy nhất sau loại 4 bản trùng) + câu `文の文法` từ ngân hàng mock | Luôn hiển thị `pattern`, `meaningVi`, `explanationVi`, và câu ví dụ sạch sau khi chọn đáp án. |
| **GRAMMAR** | **4. Find the Mistake** | Mẫu câu đối chiếu từ `GrammarAdapter` (câu chuẩn + biến thể sai có quy tắc rõ ràng như sai trợ từ / sai kết hợp từ cặp mẫu tương phản đã có trong dataset) | Chỉ dùng cặp lỗi xác định chắc chắn 1 đáp án sai duy nhất kèm giải thích tại sao sai và cách sửa đúng. |
| **GRAMMAR** | **5. Conversation Challenge** | Các đoạn hội thoại ngắn đã kiểm chứng từ `reading/n5*.json`, `reading/n4*.json` và câu đối thoại ngữ pháp trong `n5/n4/n3_mock` | Hiển thị bối cảnh hội thoại A ↔ B, chọn câu phản hồi đúng ngữ pháp và giải thích sắc thái. |
| **CHALLENGE** | **JLPT Mock Exams (N5–N1)** | **100% nguyên bản 18 tệp `*_mock_*.json`** qua `JLPTExamAdapter` | **KHÔNG sửa cấu trúc đề thi, không tách cụm `passageId`, không rút ngắn thời gian gốc.** |
| **CHALLENGE** | **Reading Missions** | `reading/n5*.json`, `n4*.json`, `n3.json`, `n2.json`, `n1.json` + tùy chọn luyện bài đọc rời từ kho mock N3–N1 | Giữ nguyên câu hỏi gắn với đoạn văn; nút Audio TTS đã sửa lỗi lọc `<rt>`. |

---

## 5. Kiến Trúc Dữ Liệu Người Chơi & Supabase (Đề Xuất Cho M5 — Chưa Triển Khai DB)

Vì dự án hiện **chưa có Supabase**, thiết kế dưới đây đóng vai trò bản thiết kế chuẩn (chờ Owner duyệt trước M5):

### 5.1. Nguyên tắc Bảo mật & Guest-First
- **Chế độ Guest hoạt động 100% đầy đủ** trên `localStorage` (không bắt buộc đăng nhập để học hay chơi).
- Frontend **CHỈ** sử dụng `SUPABASE_URL` và `SUPABASE_ANON_KEY` (publishable). **Tuyệt đối không đưa `service_role` key lên frontend.**
- **Bật Row Level Security (RLS) bắt buộc trên mọi bảng:** mọi policy tuân thủ nghiêm ngặt `auth.uid() = user_id` (mỗi người dùng chỉ đọc/ghi dữ liệu của chính mình).

### 5.2. Lược Đồ Bảng Supabase Đề Xuất (PostgreSQL Draft)

| Bảng (`public.*`) | Khóa chính & Khóa ngoại | Các cột cốt lõi | Chính sách RLS |
|---|---|---|---|
| `player_profiles` | `user_id uuid PK → auth.users(id)` | `display_name, avatar_id, current_region (N5..N1), total_xp, level, coins, legacy_guest_id, public_opt_in, updated_at` | `SELECT/INSERT/UPDATE` chỉ khi `auth.uid() = user_id` |
| `learning_progress` | `(user_id, entity_id) PK` | `entity_type (kanji/vocab/grammar/reading), jlpt_level, status (new/learning/mastered), mastery_score, attempts, correct_count, last_seen_at` | `ALL` chỉ khi `auth.uid() = user_id` |
| `completed_lessons` | `(user_id, lesson_id) PK` | `region_level, area, best_score, stars (1..3), completed_at, xp_claimed_at` | `ALL` chỉ khi `auth.uid() = user_id` (chống nhận XP trùng) |
| `srs_review_items` | `(user_id, item_id) PK` | `skill_type, jlpt_level, payload_ref, stage (0..5), ease_factor, mistake_count, next_review_at, last_reviewed_at` | `ALL` chỉ khi `auth.uid() = user_id` |
| `daily_streaks` | `user_id uuid PK` | `current_streak, longest_streak, last_active_date (date), daily_xp, daily_questions, daily_reviews, freeze_tokens` | `ALL` chỉ khi `auth.uid() = user_id` |
| `player_achievements` | `(user_id, achievement_id) PK` | `unlocked_at, progress_value, reward_claimed` | `ALL` chỉ khi `auth.uid() = user_id` |
| `game_sessions` | `session_id uuid PK` | `user_id, area, game_mode, jlpt_level, score, max_score, xp_earned, coins_earned, duration_sec, idempotency_key UNIQUE, completed_at` | `SELECT/INSERT` chỉ khi `auth.uid() = user_id` |
| `paused_sessions` | `(user_id, slot_key) PK` | `session_type (jlpt_mock/lesson/game), jlpt_level, state_json, updated_at` | `ALL` chỉ khi `auth.uid() = user_id` |
