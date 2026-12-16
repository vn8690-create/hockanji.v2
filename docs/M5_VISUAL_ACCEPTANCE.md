# KANJI QUEST — MILESTONE 5 VISUAL ACCEPTANCE & QA REPORT

**Nhánh Git:** `feat/kanji-quest-m0-m1-audit-design`  
**Phạm vi:** **PLAYER SYSTEM (XP, Level, Streak Freeze, Claimable Daily Quests & Achievements, Interactive 6-Stage SRS Review, Adventure Game History, Portable JSON Backup & Opt-in RLS-Safe Supabase Sync)**  
**Kiểm thử trình duyệt thật:** Headless Chrome Desktop `1280×800` & Mobile `390×844` (`deviceScaleFactor: 2`)  
**Kết quả:** `0` console error · `0` JS exception · `0` tràn ngang (`scrollWidth === innerWidth`) · **10/10 bộ test PASS** · **49/49 JSON SHA-256 nguyên vẹn**.

---

## 1. Kiến trúc & Bảo mật Milestone 5

- **Nhiệm vụ hàng ngày & Thành tích nhận thưởng chống trùng lặp:** Khóa idempotent `dateKey:questId` và `achievementId` trong `src/engine/player-system-engine.js`, không thể refresh để nhận Koban lặp lại.
- **Khiên giữ chuỗi (Streak Freeze Shop):** Đổi 60 Koban lấy +1 Khiên (tối đa 3), tự động cứu chuỗi khi gián đoạn 1 ngày.
- **Phiên Ôn tập SRS thông minh 6 bậc (`4h → 1d → 3d → 7d → 14d → 30d`):** Chạy ngay trong khu vực **HOME** (`src/ui/srs-review-view.js`), không tạo thêm menu chính thứ 6; đọc được cả sổ sai cũ mà không xóa khóa `localStorage` cũ.
- **Nhật ký phiêu lưu (Game History):** Tự động lưu 40 phiên chơi gần nhất (Kanji, Từ vựng, Ngữ pháp, Đọc hiểu, SRS, JLPT) kèm XP, Koban và độ chính xác.
- **Supabase Sync (Opt-in · RLS chặt · Guest Offline mặc định):**
  - Đề xuất SQL Migration đầy đủ với **Row Level Security (`auth.uid() = user_id`) trên 6/6 bảng** tại `supabase/m5_player_system_migration.sql` (chờ Owner duyệt trước khi chạy trên Supabase SQL Editor).
  - `src/services/supabase-sync-service.js` chủ động **CHẶN** mọi `service_role` JWT / `sb_secret_` key ở frontend, hỗ trợ đồng bộ 2 chiều không làm giảm XP/chuỗi của khách Guest, kèm tính năng Sao lưu / Khôi phục JSON offline (đã loại bỏ hoàn toàn auth token).

---

## 2. Ảnh chụp giao diện thực tế (Desktop 1280px & Mobile 390px)

### 2.1. HOME — Hệ thống Người chơi, Khiên giữ chuỗi, Nhiệm vụ nhận thưởng & Ôn tập SRS (Desktop 1280px)
![M5 Home Player System Desktop](./m5-screenshots/m5-01-home-player-system-1280.png)

### 2.2. Phiên Ôn tập SRS thông minh 6 bậc kèm Phát âm TTS (Desktop 1280px)
![M5 SRS Review Session Desktop](./m5-screenshots/m5-02-srs-review-session-1280.png)

### 2.3. Hồ sơ Người chơi & Cửa hàng Khiên giữ chuỗi Streak Freeze (Desktop 1280px)
![M5 Profile & Streak Freeze Modal](./m5-screenshots/m5-03-profile-streak-freeze-1280.png)

### 2.4. Đồng bộ Supabase (Opt-in · RLS) & Cơ chế tự động CHẶN `service_role` key (Desktop 1280px)
![M5 Supabase Sync RLS Modal](./m5-screenshots/m5-04-supabase-sync-rls-modal-1280.png)

### 2.5. Mobile-First 390px — HOME Player System (`scrollWidth: 390`, 0 tràn ngang)
![M5 Home Mobile 390px](./m5-screenshots/m5-05-home-player-mobile-390.png)

---

## 3. Kết quả kiểm thử tự động (10/10 Suite PASS)

- `node tests/kanji-quest-m5.test.cjs` — **7/7 PASS**
- `node tests/kanji-quest-m4.test.cjs` — **7/7 PASS**
- `node tests/kanji-quest-m3-full.test.cjs` — **7/7 PASS**
- `node tests/kanji-combination-m3-1.test.cjs` — **6/6 PASS**
- `node tests/kanji-quest-m2.test.cjs` — **10/10 PASS**
- 5 bộ test nền (`golden-self`, `vocab`, `m2-1`, `n1-state`, `jlpt-mocks`) — **PASS 100%**
- **SHA-256 49/49 JSON:** **49/49 KHỚP**, `0` file `.json` thêm/sửa.
- **21 khóa `localStorage` cũ:** Giữ nguyên 100%.
