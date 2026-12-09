# UI/UX DESIGN SPECIFICATION — KANJI QUEST (日本語冒険)

> **Milestone 1 Deliverable (Agent 4 – UI/UX)**  
> **Phong cách thẩm mỹ:** **Modern Japanese RPG Educational ("Washi, Indigo & Vermilion")** — Tươi sáng, tinh tế, đậm chất Nhật Bản hiện đại, có cảm giác game phiêu lưu nhập vai nhưng **trưởng thành, không quá trẻ con**, chấm dứt hoàn toàn tình trạng pha trộn Cyber-Neon + Slate cũ.

---

## 1. Hệ Thống Thiết Kế Thống Nhất (Unified Design System)

### 1.1. Bảng Màu Cốt Lõi (CSS Custom Properties — `css/tokens.css`)

Mặc định sử dụng **Chủ đề Giấy Washi Sáng Ấm (Daylight Scroll — dễ đọc chữ Hán lâu không mỏi mắt)** và hỗ trợ chuyển sang **Chủ đề Đêm Hoàng Thành (Twilight Indigo — Dark Mode chuẩn mực, tương phản WCAG AA ≥ 4.5:1)** bằng 1 nút chuyển duy nhất.

```css
:root {
  /* === BỀ MẶT (SURFACES — WARM WASHI DAYLIGHT) === */
  --bg-canvas:        #F7F4EC;   /* Giấy Washi kem ấm */
  --bg-surface:       #FFFFFF;   /* Thẻ bài nổi */
  --bg-surface-soft:  #EFECE2;   /* Khung lồng / ô trống */
  --bg-elevated:      #FFFDF8;   /* Modal / Kanji Tile */
  --border-subtle:    #E2DCCB;
  --border-strong:    #C7BEAA;

  /* === CHỮ & TƯƠNG PHẢN (INK TYPOGRAPHY) === */
  --ink-primary:      #1C2434;   /* Mực Sumi xanh đen */
  --ink-secondary:    #4E5B70;
  --ink-muted:        #7A8699;
  --ink-inverse:      #FFFFFF;

  /* === MÀU THƯƠNG HIỆU NHẬT BẢN (RPG ACCENTS) === */
  --brand-indigo:     #2B4C7E;   /* Chàm Aizome — điều hướng & nút chính */
  --brand-indigo-hov: #213B63;
  --brand-vermilion:  #D94E3B;   /* Đỏ son Torii — CTA, Battle, Kunyomi */
  --brand-jade:       #1F9D7A;   /* Ngọc bích — Đúng, Hoàn thành, N4 */
  --brand-amber:      #E59A24;   /* Vàng Koban — XP, Coin, Streak, Ngôi sao */
  --brand-sakura:     #E06C88;   /* Hồng anh đào — N5, điểm nhấn ấm */
  --brand-wisteria:   #6D5BD0;   /* Tím tử đằng — N1, thành tích hiếm */

  /* === TRẠNG THÁI HỌC TẬP (SEMANTIC FEEDBACK) === */
  --state-correct-bg: #E7F7F1;
  --state-correct:    #16795E;
  --state-wrong-bg:   #FDECEC;
  --state-wrong:      #C2362B;
  --state-hint-bg:    #FFF6E4;
  --state-hint:       #A66908;

  /* === HÌNH HỌC & ĐỘ SÂU === */
  --radius-sm:        10px;
  --radius-md:        16px;
  --radius-lg:        22px;
  --radius-pill:      999px;
  --shadow-card:      0 4px 14px rgba(28, 36, 52, 0.06);
  --shadow-tile:      0 3px 0 #C7BEAA, 0 6px 12px rgba(28, 36, 52, 0.08);
  --shadow-tile-act:  0 1px 0 #C7BEAA, 0 2px 4px rgba(28, 36, 52, 0.08);

  /* === KÍCH THƯỚC CHẠM & NHỊP ĐIỆU === */
  --tap-min:          44px;
  --nav-bottom-h:     66px;
  --rail-desktop-w:   236px;
  --topbar-h:         58px;

  /* === CHUYỂN ĐỘNG (60FPS MOBILE-SAFE) === */
  --ease-spring:      cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast:         140ms;
  --dur-med:          240ms;
}

[data-theme="twilight"] {
  --bg-canvas:        #0F1624;
  --bg-surface:       #182235;
  --bg-surface-soft:  #202D44;
  --bg-elevated:      #1D2940;
  --border-subtle:    #2A3954;
  --border-strong:    #3D5275;
  --ink-primary:      #F3F6FB;
  --ink-secondary:    #B7C4D8;
  --ink-muted:        #7E90AC;
  --shadow-card:      0 6px 18px rgba(0, 0, 0, 0.28);
  --shadow-tile:      0 3px 0 #0A0F1A, 0 6px 14px rgba(0, 0, 0, 0.35);
}
```

### 1.2. Màu Nền & Bản Sắc Theo 5 Vùng JLPT (Region Themes)
Mỗi vùng đất áp dụng một dải gradient nhẹ ở phần header banner và bản đồ (không làm chói chữ):
- **N5 – Làng Hoa Anh Đào:** `--region-accent: #E06C88` · nền dịu `#FDF1F4` (sáng) / `#251926` (tối)
- **N4 – Phố Cổ Kyoto:** `--region-accent: #1F9D7A` · nền dịu `#ECF8F3` (sáng) / `#132625` (tối)
- **N3 – Cảng Biển Yokohama:** `--region-accent: #2B6CB0` · nền dịu `#EDF5FD` (sáng) / `#142336` (tối)
- **N2 – Đỉnh Núi Phú Sĩ:** `--region-accent: #D97706` · nền dịu `#FEF6E8` (sáng) / `#272017` (tối)
- **N1 – Hoàng Thành Ánh Trăng:** `--region-accent: #6D5BD0` · nền dịu `#F2EFFD` (sáng) / `#1D1933` (tối)

### 1.3. Hệ Thống Chữ (Typography — Tiếng Việt + Tiếng Nhật Sắc Nét)
- **Chữ Tiếng Việt UI:** `'Be Vietnam Pro', 'Inter', system-ui, -apple-system, sans-serif` (ưu tiên font hệ thống không chặn hiển thị, tự chọn font tiếng Việt không lệch dấu).
- **Chữ Nhật & Kanji:** `'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Noto Sans JP', sans-serif` (chữ nét đều rõ ràng cho game) và `'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif` riêng cho **Canvas luyện viết & Kanji nổi bật**.
- **Thang kích thước:**
  - Kanji Tile: `28px–36px` (đậm 700, căn giữa tuyệt đối)
  - Kanji Hero (Flashcard / Reading / Battle): `64px–88px`
  - Tiêu đề màn hình: `22px–26px` (bold 800)
  - Nội dung / Câu ví dụ tiếng Nhật: `17px–19px` (`line-height: 1.7` để đủ chỗ cho `<ruby><rt>` furigana!)
  - Chữ phụ / Nhãn nav: `12px–14px` (tối thiểu `11px` trên bottom nav 5 nút, không nhỏ hơn).

---

## 2. Thư Viện Component Cốt Lõi (Reusable RPG Components)

1. **Kanji Square Tile (`.kq-tile`):**
   - Hình vuông (`56×56px` trên mobile, `68×68px` trên desktop), bo góc `14px`, hiệu ứng phím nổi 3D nhẹ (`--shadow-tile`), khi bấm lún xuống `translateY(2px)`.
   - 5 trạng thái rõ ràng: `default`, `selected` (viền indigo 2px), `dragging` (nâng bóng + `scale(1.06)`), `correct` (ngọc bích + pulse), `wrong` (đỏ son + shake `220ms`).
2. **RPG Progress & XP Bar (`.kq-bar`):**
   - Thanh bo tròn `999px`, chiều cao `10px–14px`, có vệt sáng tinh tế bên trong, chuyển động mượt bằng `transform: scaleX()` (không animate `width` để đạt 60fps trên smartphone).
3. **XP & Combo Pop-up (`.kq-xp-toast`):**
   - Bay lên nhẹ từ vị trí hoàn thành (`+15 XP`, `COMBO ×3!`) bằng `transform` + `opacity`, tự biến mất sau `900ms`, tôn trọng `@media (prefers-reduced-motion: reduce)`.
4. **Character & Avatar Frame (`.kq-avatar-frame`):**
   - Khung nhân vật hình tròn/lục giác bo góc hiển thị Avatar + Huy hiệu Cấp độ (`Lv.12`) + Danh hiệu vùng hiện tại (VD: *Lữ Khách Kyoto*).
5. **Unified Back Bar & Accessible Modal (`.kq-modal`):**
   - **Xóa sạch `alert()`/`confirm()` và nút QUAY LẠI chưa style cũ!**
   - Mọi màn hình con có thanh tiêu đề thống nhất (nút Quay lại dạng pill chuẩn `44×44px` + Tiêu đề + Chỉ báo tiến độ).
   - Modal xác nhận thoát thi/chỉnh sửa hồ sơ hỗ trợ bẫy focus bàn phím (`Esc` để đóng, `role="dialog"`, `aria-modal="true"`).

---

## 3. Wireframe Chi Tiết Toàn Bộ 5 Khu Vực (Mobile-First 390px + Desktop 1280px)

### 3.1. Khung Ứng Dụng Responsive (App Shell)

```text
[ MOBILE 390×844 — 1 Tay ]              [ DESKTOP 1280×800 — Sidebar + Main ]
+-------------------------------+       +----------------+---------------------------------------+
| ⛩️ KANJI QUEST   🔥5  ⚡420   |       | ⛩️ KANJI QUEST | Top Bar: Vùng N5 ▾ | 🔥5 | 🪙120 | ☀️/🌙 |
+-------------------------------+       +----------------+---------------------------------------+
|                               |       | 🏠 Trang chủ   |                                       |
|      NỘI DUNG KHU VỰC         |       | 漢 Kanji       |         NỘI DUNG KHU VỰC              |
|     (Cuộn độc lập,            |       | 語 Từ vựng     |        (Max-width 1040px,             |
|      tự reset scrollTop=0     |       | 文 Ngữ pháp    |         lưới 2–3 cột cân đối,         |
|      khi chuyển màn hình)     |       | 試 Thử thách   |         KHÔNG còn bottom nav đè!)     |
|                               |       | -------------- |                                       |
|                               |       | [🦊 Lv.7]      |                                       |
+-------------------------------+       | Thanh XP       |                                       |
| 🏠  | 漢  | 語  | 文  | 試   |       | Đồng bộ Cloud  |                                       |
|Home |Kanji|Vựng |Pháp |Thi   |       +----------------+---------------------------------------+
+-------------------------------+
```

### 3.2. KHU VỰC 1: HOME (Trang Chủ & Bản Đồ Hành Trình)

```text
[ MOBILE — HOME ]
+---------------------------------------+
| [🦊 Lv.7 Lữ khách Anh Đào]  🔥5 🪙180 |
|  XP: ████████░░ 240/300   [Hồ sơ ⚙]   |
+---------------------------------------+
| ▶ TIẾP TỤC HÀNH TRÌNH (CTA nổi bật)   |
|  "Vùng N5 · Chặng 3: Kanji Combination"|
|  [ TIẾP TỤC NGAY → ]                  |
+---------------------------------------+
| 🎯 GỢI Ý THEO ĐIỂM YẾU (ReviewEngine) |
|  "Bạn có 6 chữ Kanji & 4 từ cần ôn"   |
|  [ Ôn 3 phút (+30 XP) ]               |
+---------------------------------------+
| 📜 NHIỆM VỤ HÔM NAY (1/3)             |
|  [✓] Kiếm 40 XP          40/40        |
|  [ ] Ghép đúng 5 từ      2/5          |
|  [ ] Hoàn thành 1 bài đọc 0/1         |
+---------------------------------------+
| 🗺️ BẢN ĐỒ HÀNH TRÌNH N5 → N1          |
|  (N5) 🌸 Làng Anh Đào   [72% ★★★]     |
|     └── ●Kanji ●Vựng ◉Pháp ○Đọc 🏰JLPT|
|  (N4) ⛩️ Phố Cổ Kyoto   [18% ★☆☆]     |
|  (N3) ⚓ Cảng Yokohama  [0%  Mở tự do]|
|  (N2) 🗻 Đỉnh Phú Sĩ    [0%  Mở tự do]|
|  (N1) 🌙 Hoàng Thành    [0%  Mở tự do]|
+---------------------------------------+
| 🏆 THÀNH TÍCH GẦN ĐÂY   [Xem tất cả >]|
|  [🌸 Khởi hành] [✍️ Nét vàng] [🔥 7d] |
+---------------------------------------+
```

### 3.3. KHU VỰC 2: KANJI WORKSHOP (Học + 6 Game Mode)

```text
[ KANJI WORKSHOP HUB ]                   [ GAME 1: KANJI COMBINATION ]
+-----------------------------------+    +-----------------------------------+
| ← KANJI WORKSHOP    [N5][N4][N3]▾ |    | ✕  Câu 3/10  ████░░░  🔥Combo 2 |
+-----------------------------------+    +-----------------------------------+
| 📖 Học theo Chặng / Ngày (10 chữ) |    |   Ghép chữ có nghĩa:              |
|   Tiến độ N5: 40/99 chữ [Học →]   |    |      "BỆNH VIỆN"                  |
+-----------------------------------+    |                                   |
| 🎮 6 CHẾ ĐỘ CHƠI (Lưới 2 cột Mob, |    |       [ 病 ]  +  [ ? ]            |
|    3 cột trên Desktop — KHÔNG lẻ!)|    |       (Thả hoặc chạm để đặt)      |
| +---------------+---------------+ |    +-----------------------------------+
| | 🧩 Ghép Từ    | 🧱 Bộ Thủ     | |    |   [ 山 ]   [ 院 ]   [ 電 ]        |
| | Combination   | Radical Puzzle| |    |   [ 学 ]   [ 病 ]   [ 車 ]        |
| +---------------+---------------+ |    |   [ 口 ]   [ 水 ]   [ 生 ]        |
| | 🔊 Cách Đọc   | 🃏 Trí Nhớ    | |    +-----------------------------------+
| | On / Kun      | Kanji Memory  | |    | [💡 Gợi ý]     [ KIỂM TRA ✓ ]     |
| +---------------+---------------+ |    +-----------------------------------+
| | ✍️ Luyện Viết | ⚔️ Chiến Đấu  | |
| | Stroke + Điểm | Kanji Battle  | |    (Sau khi đúng: Hiện thẻ 病院 · びょういん
| +---------------+---------------+ |     BỆNH VIỆN + câu ví dụ + nút 🔊 nghe!)
```

### 3.4. KHU VỰC 3: VOCABULARY WORLD (Kho Từ + 5 Game Mode)

```text
[ VOCABULARY WORLD ]
+-----------------------------------------------+
| TỪ VỰNG (VOCABULARY WORLD)   [N5|N4|N3|N2|N1] |
+-----------------------------------------------+
| Tiến độ N4: 24/60 từ đã nhớ  ████████░░░░ 40% |
| Chủ đề: [Tất cả] [Đời sống] [Học tập] [Đi lại]|
+-----------------------------------------------+
| 🎮 5 GAME MODE (Cuộn ngang chip / Grid 2-3):  |
|  [🔗 Match Word]  [🎧 Listen & Choose]        |
|  [✏️ Fill Blank]  [🃏 Word Memory]            |
|  [💬 Sentence Completion]                     |
+-----------------------------------------------+
| 📚 SỔ TỪ VỰNG (Tìm kiếm | Lọc Chưa nhớ/Đã nhớ)|
| +-------------------------------------------+ |
| | 世界  せかい  [N4]               [🔊] [☆] | |
| | Thế giới · Danh từ                        | |
| | VD: 世界にはいろいろな文化があります。     | |
| |     Trên thế giới có nhiều nền văn hóa.   | |
| +-------------------------------------------+ |
```

### 3.5. KHU VỰC 4: GRAMMAR ARENA (Thư Viện + 5 Game Mode)

```text
[ GRAMMAR ARENA ]                        [ GAME 1: SENTENCE BUILDER ]
+-----------------------------------+    +-----------------------------------+
| NGỮ PHÁP           [N5|N4|N3|N2|N1]|   | ✕  Câu 4/8   █████░░░  +10 XP    |
+-----------------------------------+    +-----------------------------------+
| 🎮 5 CHẾ ĐỘ LUYỆN TẬP:            |    | Dịch sang tiếng Nhật đúng cấu trúc|
|  1. 🧱 Sentence Builder (Xếp câu) |    | "Cửa hàng này vừa rẻ lại vừa ngon"|
|  2. ⚡ Particle Challenge (Trợ từ)|    |                                   |
|  3. 📝 Grammar Quiz (Trắc nghiệm) |    | Khay câu của bạn:                 |
|  4. 🔍 Find the Mistake (Tìm lỗi) |    | [この店は] [安いし、] [____]      |
|  5. 💬 Conversation Challenge     |    +-----------------------------------+
+-----------------------------------+    | Các thẻ mảnh câu:                 |
| 📖 THƯ VIỆN MẪU CÂU (Tìm kiếm)    |    |  [おいしいです。] [高いし、]        |
|  • ～（も）～し、～し～  [Đã học] |    +-----------------------------------+
|    Vừa ~ vừa ~ · 2 ví dụ sạch     |    | === NGĂN GIẢI THÍCH (BẮT BUỘC) == |
|  • ～てみる              [Mới]    |    | ✓ Mẫu: ～し、～し (Liệt kê lý do) |
|    Thử làm gì đó                  |    | Giải thích: Dùng nối tính chất... |
+-----------------------------------+    +-----------------------------------+
```

### 3.6. KHU VỰC 5: CHALLENGE (Đấu Trường JLPT & Đọc/Nghe)

```text
[ CHALLENGE HUB ]
+-----------------------------------------------+
| ⚔️ THỬ THÁCH & THI THỬ JLPT  [N5|N4|N3|N2|N1] |
+-----------------------------------------------+
| ⏸ BÀI THI ĐANG DỞ: N1-BETA-01 (Câu 18/68)     |
|    Còn lại: 84:12        [ TIẾP TỤC THI → ]   |
+-----------------------------------------------+
| 🏁 ĐỀ THI THỬ JLPT CHUẨN (Bảo toàn 100%)      |
|  N5: 43 câu · 10 Mondai · 60 phút             |
|  (N1 hiển thị bộ chọn Beta 01–05 như cũ)      |
|  [ BẮT ĐẦU THI THỬ CHUẨN → ]                  |
+-----------------------------------------------+
| 📊 PHÂN TÍCH ĐIỂM YẾU CỦA BẠN                 |
|  Kanji    ████████░░ 80%                      |
|  Từ vựng  ██████░░░░ 62%                      |
|  Ngữ pháp ████░░░░░░ 45% ← [Luyện ngay →]     |
|  Đọc hiểu ███████░░░ 70%                      |
+-----------------------------------------------+
| 📖 LUYỆN ĐỌC HIỂU (DOKKAI)  | 🧹 SỔ CÂU SAI   |
|  N5: 24 bài · N4: 16 bài    |  12 câu đến hạn |
|  [Mở danh sách bài đọc →]   |  [Thanh tẩy →]  |
+-----------------------------------------------+
```

---

## 4. Chuẩn Trải Nghiệm Mobile-First & Hiệu Năng

1. **Thao tác một tay (One-Handed Thumb Ergonomics):**
   - Toàn bộ nút điều hướng chính (Bottom Nav 5 tab) và nút hành động chính trong game (`Kiểm tra`, `Tiếp theo`, `Lưới ô Kanji`) đặt ở **nửa dưới màn hình**.
   - Vùng trên màn hình chỉ hiển thị đề bài/thẻ đọc (không yêu cầu với tay lên góc trên liên tục).
   - Mọi mục bấm đạt tối thiểu **`44×44px`** (ô Kanji `56×56px`), khoảng cách giữa 2 nút ≥ `8px`.
2. **Hiệu năng mượt trên điện thoại tầm trung:**
   - Chỉ animate `transform` và `opacity` (tuyệt đối không animate `top/left/width/height/box-shadow`).
   - Canvas luyện viết cache `getBoundingClientRect()` một lần khi `pointerdown` & `resize` (sửa lỗi layout thrashing trong `script.js:1223`).
   - Tôn trọng `prefers-reduced-motion: reduce`.
3. **Không tràn ngang (Zero Horizontal Overflow):** Kiểm thử bắt buộc ở `360×800`, `390×844`, `768×1024`, và `1280×800`.
