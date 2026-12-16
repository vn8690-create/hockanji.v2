# DATA QUALITY REPORT — HOCKANJI V2 → KANJI QUEST

> **Milestone 0 Deliverable (Agent 2 – Content Data)**  
> **Baseline Commit:** `6e40bcc` | **Tổng số tệp JSON kiểm toán:** **49 tệp** (1.519.291 bytes) + 2 mảng inline trong `script.js` (`N3_MOJI_BANK`, `N3_SYNONYM_BANK`).  
> **Nguyên tắc bảo vệ dữ liệu:** Tuyệt đối **KHÔNG sửa trực tiếp tệp JSON gốc** trong M0/M1 (và cả giai đoạn xây dựng Adapter ở M2). Mọi chuẩn hóa runtime thực hiện tại **Content Engine Layer**; mọi đề xuất sửa dữ liệu gốc (nếu có) chỉ được làm sau khi Owner phê duyệt riêng.

---

## 1. Bảng Bảo Vệ Toàn Vẹn Dữ Liệu Bằng SHA-256 (Baseline Freeze)

### 1.1. Nhóm Dữ Liệu N5–N4 & Dùng Chung (BẮT BUỘC BẢO VỆ SHA-256 TRƯỚC TRIỂN KHAI)

| # | Cấp độ | Phân loại | Đường dẫn tương đối | Dung lượng (B) | Số bản ghi | SHA-256 |
|---:|:---:|---|---|---:|---:|---|
| 1 | SHARED | Hán Việt Map | `han_viet_map.json` | 18.202 | 1.005 keys | `c7c4a0c038d36f4ee2871f2bb9827e44d54aa2ffcd40028d7b36a1b407f74857` |
| 2 | N5 | Kanji | `n5.json` | 18.695 | 99 | `6f3ac719d64cae8f368eb01d17fba5484febe557ffaa4c5e62bb492109d320d6` |
| 3 | N5 | Vocabulary | `n5_moji_goi.json` | 9.330 | 30 | `cd4044a70f2c4c0fe1e3cf98e0a549463efeacb100a60d0a5522aabc6053699e` |
| 4 | N5 | Grammar | `n5_grammar.json` | 22.868 | 60 | `88a6934bfdcdf65a66e0ef6e1d421e2c9f34e48e62a9d29bea5c8b65f86bb469` |
| 5 | N5 | Kanji Quiz | `n5_quiz.json` | 43.982 | 198 | `96621dd65aa46d88626dee6a4b78ffbb90f2c5410995351f159a18cfa5444383` |
| 6 | N5 | Vocab Test *(unused)* | `n5_vocab_test.json` | 32.333 | 40 | `dc207214864240c16005da3aade650be305d5ba6d02dd01bee064e008ec089c3` |
| 7 | N5 | Reading | `reading/n5.json` | 8.634 | 8 bài (16 Q) | `27ed0cd0194af37d297b8d16d2490c0bbe85ff9e05bb756438f4898aac15a0e1` |
| 8 | N5 | Reading Ext | `reading/n5_extended.json` | 15.246 | 16 bài (32 Q) | `47f7f9a6f155133981612da3faf90b816cfb7268b7fb886adf8354d2de04b595` |
| 9 | N5 | JLPT Mock | `n5_mock_july_style.json` | 22.959 | 43 Q | `c7b22fb8f71d660fb3075701c994f5d9a63f016d4a6d08e5854b7321cf8ed455` |
| 10 | N5 | JLPT Mock Extra | `n5_mock_bank_extra.json` | 42.354 | 86 Q | `98e16bc0aaeb23e71f0c8348bd7f328c805eb0c97ea0e33a2f5273b6b0924b49` |
| 11 | N4 | Kanji | `n4.json` | 31.415 | 186 | `e9100028c2b8c4b4ff28d1d56e7f1ad4fb1f020efd2a9dfe54768eb85dfdfe06` |
| 12 | N4 | Vocabulary | `n4_moji_goi.json` | 29.503 | 60 | `5b2ca6b8f78ab2003a441312069a137386b4739b1d2efa88d2fa55ca97fbce93` |
| 13 | N4 | Grammar | `n4_grammar.json` | 28.688 | 63 | `7cf80f9d3d7cdb6d6c9ff050a252ef8ff95992d0cadd4790a6fe442d276548a8` |
| 14 | N4 | Kanji Quiz *(legacy)* | `n4_quiz.json` | 4.756 | 60 | `ce5ccb97937bef30a44e6578a48f59a0a381caefde2a78ea8711ffaf29ea7c66` |
| 15 | N4 | Reading | `reading/n4.json` | 2.834 | 2 bài (4 Q) | `aa6341478a736496db7eb5021ee10c35cc33383bd872bd1762f7c213031db12d` |
| 16 | N4 | Reading Ext | `reading/n4_extended.json` | 14.329 | 14 bài (28 Q) | `7031e5a9511d1e142611a47264f8e355792b94db0fea03adadc5a47a749e98f5` |
| 17 | N4 | JLPT Mock | `n4_mock_official_bank.json` | 32.670 | 59 Q | `d2142965bb3602521a2b64ec254f82584fc17c6fe9c2cfaecdb7454269461cda` |
| 18 | N4 | JLPT Mock Set 02 | `n4_mock_set02_bank.json` | 32.860 | 59 Q | `382aa5521fb36435b6f1400696a89151325d089b75dc016aee1292df91798d9e` |
| 19 | N4 | JLPT Mock Set 03 | `n4_mock_set03_bank.json` | 32.190 | 59 Q | `a56265c549f7d1530dac00ba80e01aa7291fa16a89f051bcc87932408b261410` |
| 20 | N4 | JLPT Mock Reading | `n4_mock_reading_expansion04.json` | 10.559 | 11 Q | `b5d549f3c2783cafb75da444d40df5170de3f963689adbcf5bc4640c7bcde29b` |
| 21 | N4 | JLPT Mock Reading | `n4_mock_reading_r05_r06.json` | 15.162 | 20 Q | `386d55db77e64cf3f8e2a9e35746864e6af4afa41f6c01b5ca0ac63e5449586b` |

### 1.2. Nhóm Dữ Liệu N3–N1 (Theo Dõi SHA-256 & Báo Cáo Chất Lượng Riêng)

| # | Cấp độ | Phân loại | Đường dẫn tương đối | Dung lượng (B) | Số bản ghi | SHA-256 |
|---:|:---:|---|---|---:|---:|---|
| 22 | N3 | Kanji | `n3.json` | 68.871 | 373 (367 unique) | `46413288f50838806516ac7005786a94b128a8f0f06a272750db72ab609bf1b7` |
| 23 | N3 | Grammar | `n3_grammar.json` | 52.051 | 116 (114 unique) | `4706f4ad44bc0bbffdc14a2999256cc2089d5c3ded0489235a3549659fe742d4` |
| 24 | N3 | Reading | `reading/n3.json` | 1.786 | 1 bài (2 Q) | `046af2d75200fa31d45e72159e4cc7d4cab9f625b592c556839804908aed5e75` |
| 25 | N3 | JLPT Mock 01 | `n3_mock_01.json` | 46.023 | 74 Q (12 Mondai) | `fda9b002cfa04561c18a6903077dd5dcfe9521e21368506f22af46f4b715951c` |
| 26 | N3 | JLPT Mock 02 | `n3_mock_02.json` | 51.238 | 74 Q (12 Mondai) | `d5245091dc07597a4887afbb45b9bf327f3801193439a327e019f8bf05f10737` |
| 27 | N3 | Mock Profiles *(unused)* | `n3_mock_profiles.json` | 1.239 | 6 profiles | `55831e28ccc5f45beb60c43778100788cf469ffb24b0c987e9c869169a68946a` |
| 28 | N3 | Mock Reading *(unused)* | `n3_mock_reading_bank.json` | 15.375 | 3 packs (48 Q) | `7b49ea20924ef8a5202b5e676f18771efb3b7af2cdb8d1fa7f5da7040d920b02` |
| 29 | N2 | Kanji | `n2.json` | 47.330 | 262 (210 unique) | `bb7ef9cd4ca5d9bfebcd7057defd732326ad6a0649e3021712132a0d64dea3a6` |
| 30 | N2 | Vocabulary | `n2_moji_goi.json` | 58.033 | 120 | `c399decb772b89cdd20f0591ad18a34ed90abb8e49bb839fa35491ec4acce3f3` |
| 31 | N2 | Grammar | `n2_grammar.json` | 57.255 | 125 (123 unique) | `dc20e56eaccfcad74639aa79eb6890fea492ec3b072e04224ce488ddbcfd1c1e` |
| 32 | N2 | Reading | `reading/n2.json` | 1.750 | 1 bài (2 Q) | `106d40445bb8fb033de63471ddb93262d61dab1db7e6bb90b8a20a16d0d7d680` |
| 33 | N2 | JLPT Mock Core 01 | `n2_mock_verified_core.json` | 28.270 | 51 Q | `fc0015c9b1aa5fb7c8ff51651a8afd75ae6f265a9ba9d0751d1b405313f09fc8` |
| 34 | N2 | JLPT Mock Core 02 | `n2_mock_set02_core.json` | 26.848 | 51 Q | `14d58374cdcb1714fb0b6aaca5d8d495901d203ee3ca482c9f99699aa4b95e81` |
| 35 | N2 | JLPT Mock Reading R01-02 | `n2_mock_beta_reading.json` | 35.186 | 20 Q | `85462224be39c530b320c3395e0907f1e1294ce9718d562f01145ba7587bf9b5` |
| 36 | N2 | JLPT Mock Reading S02 | `n2_mock_set02_reading.json` | 33.491 | 20 Q | `4ae776e23e9de100990f75921036b02233939f958574b7a0d1f55685e2673688` |
| 37 | N2 | JLPT Mock Reading R03 | `n2_mock_reading_r03.json` | 33.596 | 20 Q | `65f9bf42eaa2a495e282a2e1831d6b93d875a86d7db363fc2dadaf834ee13468` |
| 38 | N2 | JLPT Mock Reading R04 | `n2_mock_reading_r04.json` | 34.144 | 20 Q | `ebfbed179ea2011629dfd31ff72964e16b7c539078843cbf8daf815dd356a65e` |
| 39 | N2 | JLPT Mock Reading R05 | `n2_mock_reading_r05.json` | 33.142 | 20 Q | `79929f90b48c1f44b283ddb9ae3b197eae3ff638156337cb23cadd9954cb6eb4` |
| 40 | N2 | JLPT Mock Reading R06 | `n2_mock_reading_r06.json` | 33.226 | 20 Q | `efe9d1b028605375608d1ceeefa8bff4701d0b2221864f99e179f3c814ef019b` |
| 41 | N1 | Kanji | `n1.json` | 38.019 | 200 (134 unique) | `8c68eda79d1dec7741468a039c2721b5367f6a027fd38bbc4ccff6fec1544e5b` |
| 42 | N1 | Vocabulary | `n1_moji_goi.json` | 10.215 | 83 | `57d51fd5b59bf7e4f9870d63ae77115ba8aaef9d611bcb5591816231112b96e3` |
| 43 | N1 | Grammar | `n1_grammar.json` | 13.173 | 15 | `e83df3104fa3d21cdc5d78af4565e0bff83f88882c9e394fb559d8176f8b8f15` |
| 44 | N1 | Reading | `reading/n1.json` | 2.163 | 1 bài (2 Q) | `9886cc9b4c34e01f76393f93ff5884fd6ea768f47635b9e1813636c926bd38ca` |
| 45 | N1 | JLPT Mock 01 | `n1_mock_01.json` | 52.058 | 68 Q (13 Mondai) | `e56578978808fbc33b42800cf045a3b4e5a3d319425c202b972624bd6868f7d9` |
| 46 | N1 | JLPT Mock 02 | `n1_mock_02.json` | 65.008 | 68 Q (13 Mondai) | `63f2a09ed7204afebd2b99d76caaa1dc28fe4473e3c6c4370e74c9f3b0402c87` |
| 47 | N1 | JLPT Mock 03 | `n1_mock_03.json` | 65.780 | 68 Q (13 Mondai) | `9d3358fb5c0a5b44f8ba89b1948cd80676f05d2d389deb34ba78c2f8f0fe7f35` |
| 48 | N1 | JLPT Mock 04 | `n1_mock_04.json` | 61.856 | 68 Q (13 Mondai) | `64a74d90e79e79eb526b0224b5c7878e6f9c3fd7f49c7089feb73f1db6e36272` |
| 49 | N1 | JLPT Mock 05 | `n1_mock_05.json` | 62.406 | 68 Q (13 Mondai) | `b7fa8e000fb5ca76dcfff146d2731634946b2853015e641a0df0c675928255db` |

> **Trạng thái cú pháp:** 49/49 tệp JSON hợp lệ UTF-8 và parse thành công (0 lỗi cú pháp).

---

## 2. Báo Cáo Chất Lượng Chi Tiết: Nhóm N5–N4 (Nền Tảng Ổn Định)

Nhìn chung dữ liệu N5–N4 có chất lượng cao nhất trong toàn dự án, không trùng lặp nội bộ và có độ phủ Đọc hiểu + Đề thi thử tốt. Tuy nhiên vẫn có các điểm bất thường cần xử lý ở tầng Adapter (hoặc đánh dấu chờ duyệt):

### 2.1. Kanji (`n5.json`, `n4.json`)
- **Số lượng:** N5 = `99` chữ (99 duy nhất, 0 trùng nội bộ); N4 = `186` chữ (186 duy nhất, 0 trùng nội bộ).
- **Trùng chéo N5 ∩ N4:** **23 chữ** (`金, 曜, 門, 間, 西, 田, 力, 去, 見, 飲, 空, 白, 言, 話, 語...`).
- **Lỗi chuỗi `"None"` & bất nhất định dạng đọc:**
  - `n5.json`: 7 chữ để `kunyomi: ""` (chuỗi rỗng).
  - `n4.json`: **32 chữ để `kunyomi: "None"`** (chuỗi chữ `"None"` thay vì rỗng/null).
- **Thiếu trường cho Game mới:** Cả N5 và N4 đều **thiếu hoàn toàn** `radical`/`components` (bộ thủ), `strokes` (số nét / thứ tự nét), `audio`, và trường `hanviet` tách riêng (hiện gộp trong `meaning` theo mẫu `"Nhất (Một)"`, dù `han_viet_map.json` đã phủ 100% 285 chữ N5–N4).

### 2.2. Từ vựng & Quiz N5–N4 (`n5_moji_goi.json`, `n4_moji_goi.json`, `n5_quiz.json`, `n4_quiz.json`, `n5_vocab_test.json`)
- `n5_moji_goi.json`: 30 từ (đủ `word`, `reading`, `meaning`, `example`, `translation`, `topic`; **thiếu `hanViet`, `cloze`, `audio`**). Có 17 từ ghép thuần Kanji 2–4 chữ.
- `n4_moji_goi.json`: 60 từ (đủ `word`, `reading`, `meaning`, `example`, `translation`, **60/60 có sẵn `cloze` rất tốt cho game Fill-in-the-Blank**; nhưng `hanViet`, `synonym`, `contrast`, `collocation` bị để rỗng `""` trên toàn bộ 60 từ). Có 46 từ ghép thuần Kanji.
- `n5_quiz.json` (198 mục) & `n4_quiz.json` (60 mục): Chứa **169 (N5) + 46 (N4)** từ ghép thuần Kanji có sẵn `reading` (`correct`) và `meaning`, là nguồn cực tốt cho **Game 1: Kanji Combination**; riêng `n4_quiz.json` không có mảng `options` (chỉ có đáp án đúng).
- **CẢNH BÁO NGHIÊM TRỌNG — `n5_vocab_test.json` (40 câu, hiện không dùng trong runtime):**
  - **31/40 câu (77,5%) bị LỘ ĐÁP ÁN NGAY TRONG ĐỀ BÀI** trong ngoặc đơn! Ví dụ:
    - Câu 1: `"...hướng về phía 「東（ひがし）」."` → đáp án là `ひがし`.
    - Câu 2: `"「いま（今）」なんじですか。"` → đáp án là `今`.
    - Câu 17: `"「にほんご（日本語）」のクラスは楽しいです。"` → đáp án là `日本語`.
  - **Kết luận:** Tuyệt đối **KHÔNG đưa `n5_vocab_test.json` vào bất kỳ game nào** trừ khi được Owner phê duyệt bản vá loại bỏ đáp án lộ.

### 2.3. Ngữ pháp & Đọc hiểu N5–N4
- `n5_grammar.json`: 60 mẫu (61 ví dụ), 0 trùng lặp, 0 rò tiếng Việt. **1 lỗi thẻ HTML:** mục đầu tiên (`～ は ～`) dùng thẻ gạch ngang `<s>ベトナム人</s>` thay vì nhấn mạnh.
- `n4_grammar.json`: 63 mẫu (72 ví dụ), 0 trùng lặp, 0 lỗi HTML, có `<ruby><rt>` đầy đủ — **tệp ngữ pháp sạch nhất dự án**.
- Cả N5 và N4 Grammar đều **chưa có trường `formation` (cách kết hợp)** và **chưa có câu hỏi quiz đính kèm**.
- Reading N5 (`24 bài / 48 Q`) & Reading N4 (`16 bài / 32 Q`): Đủ `title`, `passage`, `translation`, `questions` và `explanation` 100%.

### 2.4. Đề Thi Thử JLPT N5–N4
- N5 (`43 câu / 10 Mondai / 60 phút`, nguồn 129 câu across 2 file) và N4 (`57 câu / 11 Mondai / 80 phút`, 5 vòng xoay từ 5 file): **100% pass `test:jlpt-mocks`**, 0 rò tiếng Việt, giữ nguyên cụm bài đọc, đầy đủ giải thích tiếng Việt.
- **Thiếu phần Nghe hiểu (聴解):** 0 câu nghe, 0 tệp âm thanh.

---

## 3. Báo Cáo Chất Lượng Riêng: Nhóm N3–N1 (Nhiều Vấn Đề Cần Kiểm Soát)

### 3.1. Bảng Tổng Hợp Bất Thường N3–N1

| Miền dữ liệu | N3 | N2 | N1 | Đánh giá chất lượng |
|---|---|---|---|---|
| **Kanji (Raw → Unique)** | 373 → **367** (6 trùng) | 262 → **210** (**52 trùng!**) | 200 → **134** (**66 trùng = 33%!**) | **Yếu ở N2/N1:** Nhiều chữ lặp 2–3 lần với nghĩa/ví dụ khác nhau (vd: `糾`, `摩`, `箇`, `険`). |
| **Chuỗi `"None"` trong Kanji** | 85 (`kunyomi`) | 77 (`kunyomi`) | **84** (7 `onyomi` + 77 `kunyomi`) | **Cần làm sạch ở Adapter** (hiện `LamSachKhoKanji` mới vá tạm + hardcode 12 chữ trong `SUA_KANJI_N1`). |
| **Trùng chéo Kanji giữa các cấp** | N4∩N3: 35 · **N3∩N2: 91** | N4∩N2: 22 · N2∩N1: 24 | N3∩N1: 12 · N2∩N1: 24 | Cần ID ổn định ở cấp độ Canonical Kanji (`kanji:U+XXXX`) + gắn danh sách `jlptLevels: ['N3','N2']` thay vì coi là 2 thực thể rời rạc. |
| **Từ vựng (`moji_goi`)** | **Không có file JSON!** (49 từ hardcode trong `script.js:N3_MOJI_BANK`) | 120 từ (104 có `hanViet`, 120 có ví dụ/dịch, 115 có đồng nghĩa — **rất tốt**) | 83 từ (**0 ví dụ, 0 bản dịch, 0 chủ đề, 0 từ loại!**) | **Bất đối xứng lớn:** N2 rất tốt; N3 thiếu file JSON riêng; N1 thiếu toàn bộ câu ví dụ → không dùng được cho game Fill-in-the-Blank/Sentence Completion nếu không bổ sung nguồn kiểm chứng. |
| **Ngữ pháp (`_grammar.json`)** | 116 mẫu (2 trùng: `～としたら`, `～にすぎない`) + **5 câu ví dụ tiếng Nhật bị trộn tiếng Việt!** | 125 mẫu (2 trùng: `～かねない`, `～くせに`) + **7 câu ví dụ tiếng Nhật bị trộn tiếng Việt!** | **Chỉ có 15 mẫu!** + **2 câu ví dụ bị trộn tiếng Việt/Anh/Romaji!** | **NGHIÊM TRỌNG:** Không thể dùng thẳng các câu ví dụ bị hỏng vào game Sentence Builder / Grammar Quiz mà không lọc/cô lập! |
| **Đọc hiểu riêng (`reading/*.json`)** | **Chỉ 1 bài (2 Q)** | **Chỉ 1 bài (2 Q)** | **Chỉ 1 bài (2 Q)** | **Quá mỏng** ở khu luyện đọc riêng; tuy nhiên kho đề thi thử có sẵn nhiều bài đọc (N3: 32Q + 48Q bank, N2: 120Q/6 bank, N1: 120Q/5 bank). |
| **Đề thi thử JLPT** | 2 bộ cố định (`74Q / 100p`) — pass `test:jlpt-mocks` | 9 vòng xoay (`71Q / 105p`) — pass `test:jlpt-mocks` | 5 bộ Beta (`68Q / 110p`) — pass `test:jlpt-mocks` | **Phát hiện 1 lỗi học thuật thực tế ở `n1_mock_01.json` câu 1:** `懸念` bị chấm đáp án là `けんねん` (index `1`) và giải thích ghi `懸念（けんねん）`, trong khi cách đọc chuẩn tiếng Nhật là **`けねん`** (index `0`)! |

### 3.2. Danh Sách Chi Tiết 14 Câu Ví Dụ Ngữ Pháp N3–N1 Bị Hỏng (Lộ Tiếng Việt / Tiếng Anh / Romaji Trong Câu Tiếng Nhật)

1. **`n3_grammar.json` [idx 12] `～をはじめ`:** `"社長 をはじめ 、社員 toàn thể nhiệt tình."`
2. **`n3_grammar.json` [idx 37] `～ず`:** `"<ruby>諦<rt>あきら</rt></ruby>めず に, cố lên bro."`
3. **`n3_grammar.json` [idx 61] `～だけあって`:** `"高い だけあって 、この車 là xe sang."`
4. **`n3_grammar.json` [idx 80] `～というより`:** `"二人は友達 というより 、 anh em tốt."`
5. **`n3_grammar.json` [idx 106] `～は抜きにして`:** `"挨拶 は抜きにして 、さっそk bàn công việc."`
6. **`n2_grammar.json` [idx 0] `～ことにする`:** `"健康のために、 hằng ngày <ruby>運動<rt>うんどう</rt></ruby>する ことにする。"`
7. **`n2_grammar.json` [idx 23] `～にかけては`:** `"車の運転 にかけては 、 anh ấy là số một."`
8. **`n2_grammar.json` [idx 29] `～たうえで`:** `"よく 相談したうえで 、Quyết định cuối cùng."`
9. **`n2_grammar.json` [idx 51] `なにしろ ～`:** `" なにしろ 初めてなもので, u sầu."`
10. **`n2_grammar.json` [idx 52] `～かたわら`:** `"彼は大学に通う かたわら 、xưởng làm việc."`
11. **`n2_grammar.json` [idx 72] `～かねない`:** `"秘密を漏らすと, rắc rối かねない 。"`
12. **`n2_grammar.json` [idx 92] `～ことに`:** `"驚いた ことに 、làm việc ở xưởng."`
13. **`n1_grammar.json` [idx 2] `～いかんだ`:** `"<ruby>努力<rt>どりょく</rt></ruby>いかんで、 or <ruby>結果<rt>けっか</rt></ruby>は như thế nào cũng <ruby>変<rt>か</rt></ruby>わる。"`
14. **`n1_grammar.json` [idx 6] `～あるまじき`:** `"プロの選手せんしゅにあるまじき無責任むせきにんな発言 hatsugenだ。"`

> **Biện pháp ở tầng Content Adapter:** Gắn cờ `qualityFlag: 'corrupted_ja_example'` cho 14 bản ghi trên để **tự động loại khỏi mọi mini-game sinh câu hỏi** (Sentence Builder, Grammar Quiz, Find the Mistake) cho tới khi Owner phê duyệt bản vá nội dung gốc.

---

## 4. Phân Tích Khả Năng Đáp Ứng Dữ Liệu Cho Các Game Mode Mới

### 4.1. Nguồn Từ Ghép Đã Xác Minh Cho Game 1 (KANJI COMBINATION)
Thống kê chỉ tính các từ ghép thuần 2–4 Kanji có đủ **Kana chuẩn + Nghĩa tiếng Việt** trong bộ dữ liệu gốc hiện tại (không tự bịa):

| Cấp độ | Từ `*_moji_goi` / `N3_MOJI_BANK` | Từ `n5_quiz` / `n4_quiz` | Tổng từ ghép thuần Kanji duy nhất (đủ Kana + Nghĩa) | Từ ghép trong `example` của `n5..n1.json` *(chưa có Kana)* |
|:---:|---:|---:|---:|---:|
| **N5** | 17 | 169 | **171** | 129 |
| **N4** | 46 | 46 | **44** *(trùng giao N5/N4)* | 249 |
| **N3** | 37 *(inline JS)* | 0 | **37** | 539 |
| **N2** | 82 | 0 | **74** | 391 |
| **N1** | 83 | 0 | **78** | 280 |
| **Tổng** | **265** | **215** | **404 từ ghép đã xác minh** | 1.588 *(chỉ dùng bổ trợ nếu đối chiếu Kana xác minh)* |

### 4.2. Khoảng Trống Dữ Liệu Bộ Thủ Cho Game 2 (RADICAL PUZZLE) — QUAN TRỌNG
- **Hiện trạng:** **0% tệp JSON trong repo chứa dữ liệu bộ thủ / cấu tạo thành phần Kanji.**
- **Nguyên tắc bất di bất dịch:** *"Không tự suy diễn bộ thủ nếu dữ liệu chưa được xác minh. Không tự tạo dữ liệu Kanji hoặc từ ghép không có nguồn kiểm chứng."*
- **Phương án kỹ thuật đạt chuẩn xác minh:**
  1. **Nguồn kiểm chứng mở tiêu chuẩn công nghiệp:**
     - **KanjiVG** (Ulrich Apel, giấy phép CC BY-SA 3.0 — dự án *đã đang sử dụng* cho thứ tự nét!): Mỗi tệp SVG của KanjiVG chứa cây XML `<g kvg:element="..." kvg:position="left|right|top|bottom|kamae|nyo|tare" kvg:radical="general|tradit">`.
     - **KRADFILE / RADKFILE** (EDRDG — Electronic Dictionary Research and Development Group, CC BY-SA 4.0): Danh mục phân rã bộ thủ chuẩn cho toàn bộ Joyo/JLPT Kanji.
  2. **Kiến trúc triển khai ở M3:** Xây dựng **bộ dữ liệu dẫn xuất chỉ-đọc** (`radical_verified_map.js` — file JS tĩnh, không thêm `.json` phá `verify-golden-data.cjs`) được trích xuất tự động từ nguồn KanjiVG/KRADFILE có gắn `source: "KanjiVG@<commit>"` và **bảng nghĩa tiếng Việt bộ thủ chuẩn 214 bộ Khang Hy**. Bất kỳ Kanji nào chưa có bản ghi `verified: true` sẽ **tự động ẩn khỏi Radical Puzzle** (tuyệt đối không suy đoán bằng AI).

### 4.3. Khoảng Trống Âm Thanh & Nghe Hiểu (LISTENING)
- **Hiện trạng:** **0 tệp audio** (`.mp3/.ogg/.wav`), **0 câu hỏi 聴解 (Chokai)** trong tất cả 18 tệp JLPT mock.
- **Giải pháp thực tế & minh bạch:**
  - Dùng `AudioService` (Web Speech API `ja-JP` chuẩn hóa) cho các mini-game luyện nghe từ vựng (`Listen & Choose`) và luyện nghe câu mẫu/đọc hiểu (có nút điều chỉnh tốc độ `0.75x / 1.0x`, nút hiển thị transcript hỗ trợ nếu thiết bị không có giọng `ja-JP`).
  - Đối với JLPT Mock Exam: **Giữ nguyên thông báo trung thực** rằng đề thi thử hiện gồm 文字・語彙 + 文法 + 読解 (chưa có audio 聴解 gốc); không tự bịa phần nghe JLPT giả.

---

## 5. Mô Hình Dữ Liệu Chuẩn Hóa (Normalized Content Engine Model)

Content Engine đóng vai trò lớp trung gian **read-only** đọc từ 49 tệp JSON gốc (không ghi đè JSON gốc) và phát hành các thực thể có **ID ổn định** + `sourceRef`:

| Entity | Định dạng ID ổn định | Mapping nguồn gốc | Trường chuẩn hóa chính |
|---|---|---|---|
| `KanjiEntity` | `kanji:U+5C71` (theo Unicode codepoint) | `n5..n1.json` + `han_viet_map.json` | `id, char, codepoint, jlptLevels[], primaryLevel, hanViet, meaningsVi[], onyomi[], kunyomi[], examples[], hasVerifiedRadical, strokeSvgRef, sourceRefs[]` |
| `RadicalEntity` | `rad:U+6C35` | KanjiVG / KRADFILE (đã xác minh, chỉ đọc) | `id, glyph, variantOf, nameVi, meaningVi, positionHint, strokeCount, verified, sourceRef` |
| `VocabularyEntity` | `vocab:n5:n5-vocab-001` / `vocab:n3:情報` | `n5/n4/n2/n1_moji_goi.json`, `N3_MOJI_BANK`, `n5/n4_quiz.json` | `id, word, kana, hanViet, meaningVi, level, topicId, topicLabel, pos, exampleJa, exampleVi, clozeJa, synonym, contrast, collocation, isPureKanjiCompound, kanjiChars[], audioMode, sourceRef` |
| `GrammarEntity` | `gram:n5:001` | `n5..n1_grammar.json` | `id, pattern, level, meaningVi, explanationVi, examples[{ja, jaPlain, vi, isClean}], qualityFlags[], sourceRef` |
| `ReadingEntity` | `read:n5:r01` | `reading/n5..n1*.json` | `id, level, type, title, summary, minutes, passageHtml, passagePlain, translationVi, questions[], sourceRef` |
| `ExamQuestionEntity` | `exam:n1:n1-beta01-q01` | 18 tệp `*_mock_*.json` | `id, level, examSet, section, mondaiNo, instruction, passageId, passageHtml, questionHtml, options[], answerIndex, explanationVi, isStarOrder, sourceRef` |
| `StrokeOrderEntity` | `stroke:U+5C71` | KanjiVG SVG (pinned commit + local cache) | `id, char, svgText, strokeCount, pathDList[], cachedAt` |
| `AudioRefEntity` | `audio:tts:ja-JP:<hash>` | Web Speech API (hoặc URL audio tĩnh trong tương lai) | `id, textJa, lang, rate, fallbackAssetUrl` |
