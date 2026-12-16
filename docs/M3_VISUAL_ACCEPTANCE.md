# KANJI QUEST — MILESTONE 3 FULL VISUAL ACCEPTANCE & QA REPORT

**Nhánh Git:** `feat/kanji-quest-m0-m1-audit-design`  
**Phạm vi:** Toàn bộ 6 chế độ chơi của **KANJI WORKSHOP** (M3.1–M3.6)  
**Kiểm thử trình duyệt thật:** Headless Chrome Desktop `1280×800` & Mobile `390×844` (`deviceScaleFactor: 2`)  
**Kết quả:** `0` console error · `0` JS exception · `0` lỗi tràn ngang (`scrollWidth <= innerWidth`) · **8/8 bộ test PASS** · **49/49 JSON SHA-256 nguyên vẹn**.

---

## 1. Bảng tổng hợp 6/6 Game Mode đã triển khai

| # | Game Mode | Engine & UI | Nguồn dữ liệu xác minh | N5–N1 | Chống farm XP |
|---|---|---|---|---|---|
| 1 | **Kanji Combination** | `kanji-combination-engine.js` / `kanji-combination-view.js` | 404 từ ghép thuần Kanji từ `*_moji_goi.json` + `n5..n1.json` | ✅ N5–N1 (3 độ khó) | ✅ `sessionKey` |
| 2 | **Radical Puzzle** | `kanji-games-engine.js` / `kanji-games-view.js` | **280 chữ** tách máy từ `KanjiVG@r20240807` + 214 bộ Khang Hy (`verified-radicals.js`) | ✅ N5–N1 | ✅ `sessionKey` |
| 3 | **Kanji Reading** | `kanji-games-engine.js` / `kanji-games-view.js` | `KanjiAdapter` (Onyomi / Kunyomi / Cả 2, **0 lọt `"None"`**) | ✅ N5–N1 | ✅ `sessionKey` |
| 4 | **Kanji Memory** | `kanji-games-engine.js` / `kanji-games-view.js` | `KanjiAdapter` (Hán Việt bỏ quốc tự `枠` / Nghĩa / Cách đọc, nhãn duy nhất) | ✅ N5–N1 | ✅ `sessionKey` |
| 5 | **Kanji Writing** | `kanji-writing-engine.js` / `kanji-writing-view.js` | `KanjiVG@r20240807` + CacheStorage + 24-pt resampling & chấm nét 0–100 | ✅ N5–N1 | ✅ Idempotent |
| 6 | **Kanji Battle RPG** | `kanji-games-engine.js` / `kanji-games-view.js` | 5 Thủ vệ vùng JLPT (HP 100→180), Combo Crit ×3, Khiên 50/50, Hồi Tim | ✅ N5–N1 | ✅ `sessionKey` |

---

## 2. Ảnh chụp giao diện thực tế (Desktop 1280px & Mobile 390px)

### 2.1. Xưởng Kanji — 6/6 Chế độ chơi đã mở khóa (Desktop 1280px)
![Kanji Workshop 6 Games Desktop](./m3-full-screenshots/01-kanji-workshop-6games-1280.png)

### 2.2. Game 2: Radical Puzzle — Ghép bộ thủ xác minh KanjiVG@r20240807 (Desktop 1280px)
![Radical Puzzle Desktop](./m3-full-screenshots/02-radical-puzzle-1280.png)

### 2.3. Game 3: Kanji Reading — Chọn âm Onyomi/Kunyomi sạch "None" + Phát âm (Desktop 1280px)
![Kanji Reading Desktop](./m3-full-screenshots/03-kanji-reading-1280.png)

### 2.4. Game 4: Kanji Memory — Lật thẻ ghép cặp Kanji ↔ Hán Việt / Nghĩa / Cách đọc (Desktop 1280px)
![Kanji Memory Desktop](./m3-full-screenshots/04-kanji-memory-1280.png)

### 2.5. Game 5: Kanji Writing — Hoạt ảnh thứ tự nét KanjiVG & Bảng viết tay chấm điểm (Desktop 1280px)
![Kanji Writing Desktop](./m3-full-screenshots/05-kanji-writing-1280.png)

### 2.6. Game 6: Kanji Battle RPG — Đấu Thủ vệ vùng JLPT & Khiên 50/50 (Desktop 1280px)
![Kanji Battle Desktop](./m3-full-screenshots/06-kanji-battle-1280.png)

### 2.7. Mobile-First 390px — Kanji Battle RPG (`scrollWidth: 390`, 0 tràn ngang)
![Kanji Battle Mobile 390px](./m3-full-screenshots/07-kanji-battle-mobile-390.png)

### 2.8. Mobile-First 390px — Radical Puzzle bố cục Trên–Dưới (`scrollWidth: 390`, 0 tràn ngang)
![Radical Puzzle Mobile 390px](./m3-full-screenshots/08-radical-puzzle-mobile-390.png)

---

## 3. Kết quả kiểm thử tự động (8/8 Suite PASS)

- `node tests/kanji-quest-m3-full.test.cjs` — **7/7 PASS**
- `node tests/kanji-combination-m3-1.test.cjs` — **6/6 PASS**
- `node tests/kanji-quest-m2.test.cjs` — **10/10 PASS**
- `npm run test:golden-self` — **9/9 PASS**
- `npm run test:vocab` — **PASS**
- `npm run test:m2-1` — **4/4 PASS**
- `npm run test:n1-state` — **5/5 (N1-BETA-01..05) PASS**
- `npm run test:jlpt-mocks` — **PASS**
- **SHA-256 49/49 JSON:** `44` file baseline + `5` file PR #1 khớp **49/49**, `0` file sửa ngoài phạm vi, `0` file `.json` thêm mới.
- **Legacy localStorage (21 khóa):** Giữ nguyên 100%, chỉ ghi vào `kq_v2_state` & `kq_v2_theme`.
