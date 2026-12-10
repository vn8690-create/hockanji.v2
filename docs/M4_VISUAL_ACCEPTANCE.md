# KANJI QUEST — MILESTONE 4 VISUAL ACCEPTANCE & QA REPORT

**Nhánh Git:** `feat/kanji-quest-m0-m1-audit-design`  
**Phạm vi:** **VOCABULARY WORLD (5/5 game)** + **GRAMMAR ARENA (5/5 game)** + **READING & LISTENING INTEGRATION**  
**Kiểm thử trình duyệt thật:** Headless Chrome Desktop `1280×800` & Mobile `390×844` (`deviceScaleFactor: 2`)  
**Kết quả:** `0` console error · `0` JS exception · `0` tràn ngang (`scrollWidth === innerWidth`) · **9/9 bộ test PASS** · **49/49 JSON SHA-256 nguyên vẹn**.

---

## 1. Bảng tổng hợp 10 Game Mode M4 + Reading/Listening Integration

| Khu vực | # | Chế độ chơi | Nguồn dữ liệu chuẩn hóa | N5–N1 | Chống farm XP |
|---|---|---|---|---|---|
| **Vocabulary World** | 1 | **Match Word** | `VocabAdapter` (`*_moji_goi.json` + N3 bank), nhãn nghĩa duy nhất | ✅ N5–N1 | ✅ `sessionKey` |
| **Vocabulary World** | 2 | **Listen & Choose** | `AudioService` TTS ja-JP (3 tốc độ `0.75×/0.9×/1.05×` + gợi ý Kana) | ✅ N5–N1 | ✅ `sessionKey` |
| **Vocabulary World** | 3 | **Fill in the Blank** | `clozeJa` thật trên N5–N2 · Ngữ cảnh Hán Việt N1 trung thực (0 câu bịa) | ✅ N5–N1 | ✅ `sessionKey` |
| **Vocabulary World** | 4 | **Word Memory** | 12 thẻ lật ghép Từ ↔ Nghĩa duy nhất, chấm 1–3 sao | ✅ N5–N1 | ✅ `sessionKey` |
| **Vocabulary World** | 5 | **Sentence Completion** | `exampleJa` thật trên N5–N2 · Sắc thái nghĩa N1 trung thực | ✅ N5–N1 | ✅ `sessionKey` |
| **Grammar Arena** | 1 | **Sentence Builder** | `cleanExamples` (`GrammarAdapter`, lọc 14 câu lỗi) + `DragDropEngine` | ✅ N5–N1 | ✅ `sessionKey` |
| **Grammar Arena** | 2 | **Particle Challenge** | Trợ từ chuẩn lọc khỏi thể lịch sự `です/でした` + giải thích ngữ pháp | ✅ N5–N1 | ✅ `sessionKey` |
| **Grammar Arena** | 3 | **Grammar Quiz** | Mẫu câu ↔ Nghĩa & ví dụ Furigana sạch + giải thích mỗi lượt | ✅ N5–N1 | ✅ `sessionKey` |
| **Grammar Arena** | 4 | **Find the Mistake** | Lỗi trợ từ có kiểm soát + sửa chuẩn + giải thích quy tắc | ✅ N5–N1 | ✅ `sessionKey` |
| **Grammar Arena** | 5 | **Conversation Challenge** | Hội thoại tình huống NPC dùng câu Nhật thật + TTS + giải thích | ✅ N5–N1 | ✅ `sessionKey` |
| **Challenge (Tích hợp)** | — | **Reading & Listening** | `reading/n5..n1.json` + Tốc độ TTS `0.75×–1.05×` + Ẩn/Hiện chữ + Bật/Tắt Furigana | ✅ N5–N1 | ✅ `reading_lesson` |

---

## 2. Ảnh chụp giao diện thực tế (Desktop 1280px & Mobile 390px)

### 2.1. Vocabulary World — 5/5 Chế độ chơi đã mở khóa (Desktop 1280px)
![Vocabulary World 5 Games Desktop](./m4-screenshots/m4-01-vocab-world-5games-1280.png)

### 2.2. Vocab Game 1: Match Word — Nối từ tiếng Nhật ↔ Nghĩa tiếng Việt (Desktop 1280px)
![Vocab Match Word Desktop](./m4-screenshots/m4-02-vocab-match-word-1280.png)

### 2.3. Vocab Game 2: Listen & Choose — Luyện nghe 3 tốc độ + Gợi ý Kana + Phân tích từ (Desktop 1280px)
![Vocab Listen & Choose Desktop](./m4-screenshots/m4-03-vocab-listen-choose-1280.png)

### 2.4. Grammar Arena — 5/5 Chế độ chơi đã mở khóa (Desktop 1280px)
![Grammar Arena 5 Games Desktop](./m4-screenshots/m4-04-grammar-arena-5games-1280.png)

### 2.5. Grammar Game 1: Sentence Builder — Kéo thả / chạm mảnh ghép câu (Desktop 1280px)
![Grammar Sentence Builder Desktop](./m4-screenshots/m4-05-grammar-builder-1280.png)

### 2.6. Grammar Game 4: Find the Mistake — Tìm lỗi sai + Giải thích ngữ pháp chi tiết (Desktop 1280px)
![Grammar Find the Mistake Desktop](./m4-screenshots/m4-06-grammar-mistake-explain-1280.png)

### 2.7. Tích hợp Reading & Listening — Tốc độ TTS, Chế độ Luyện Nghe (Ẩn chữ) & Bật/Tắt Furigana (Desktop 1280px)
![Reading & Listening Integration Desktop](./m4-screenshots/m4-07-reading-listening-1280.png)

### 2.8. Mobile-First 390px — Grammar Conversation Challenge (`scrollWidth: 390`, 0 tràn ngang)
![Grammar Conversation Mobile 390px](./m4-screenshots/m4-08-grammar-conversation-mobile-390.png)

---

## 3. Kết quả kiểm thử tự động (9/9 Suite PASS)

- `node tests/kanji-quest-m4.test.cjs` — **7/7 PASS**
- `node tests/kanji-quest-m3-full.test.cjs` — **7/7 PASS**
- `node tests/kanji-combination-m3-1.test.cjs` — **6/6 PASS**
- `node tests/kanji-quest-m2.test.cjs` — **10/10 PASS**
- `npm run test:golden-self` / `test:vocab` / `test:m2-1` / `test:n1-state` / `test:jlpt-mocks` — **PASS 100%**
- **SHA-256 49/49 JSON:** **49/49 KHỚP**, `0` file `.json` thêm/sửa.
- **21 khóa `localStorage` cũ:** Giữ nguyên 100%.
