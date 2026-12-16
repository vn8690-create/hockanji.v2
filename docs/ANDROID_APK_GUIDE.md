# Hướng Dẫn Đóng Gói & Cài Đặt KANJI QUEST Trên Android (PWA & File `.apk`)

Dự án **KANJI QUEST – 日本語冒険** hỗ trợ chạy trên điện thoại Android theo **2 cách** (cả 2 đều chạy offline 100% với đầy đủ 49 bộ dữ liệu N5–N1, 16 game mode, SRS 6 bậc và 12 đề thi JLPT chuẩn):

---

## Cách 1: Cài đặt Android PWA trực tiếp từ Chrome *(Nhanh nhất — 0 cần file `.apk`)*

1. Đẩy nhánh code lên `main` để GitHub Pages cập nhật tại `https://vn8690-create.github.io/hockanji.v2/`.
2. Mở link trên bằng **Google Chrome** trên điện thoại Android.
3. Bấm menu **`⋮`** góc phải trên → chọn **"Cài đặt ứng dụng"** (hoặc **"Thêm vào màn hình chính"**).
4. Ứng dụng sẽ tạo biểu tượng **漢 KANJI QUEST** ngoài màn hình chính, mở **toàn màn hình không thanh địa chỉ** nhờ `manifest.webmanifest`, và lưu cache offline tự động bằng `sw.js`.

---

## Cách 2: Tải file `kanji-quest-android.apk` do GitHub Actions tự động build

Repository đã được tích hợp sẵn pipeline **Capacitor 6 + Gradle Android** tại:
- Workflow: `.github/workflows/build-android-apk.yml`
- Script đóng gói web sạch: `scripts/prepare_android_www.mjs` (đóng gói đúng 49/49 JSON + web app vào `tmp/android-app/www`, không làm nặng repo và không thêm file `.json` vào cây Golden Data).

### Các bước bấm build & tải file `.apk` trên GitHub (không cần cài Android Studio):
1. Sau khi code trên nhánh `feat/kanji-quest-m0-m1-audit-design` (hoặc `main`) đã được push lên `https://github.com/vn8690-create/hockanji.v2`:
2. Mở tab **Actions** trên GitHub → chọn workflow **`Build KANJI QUEST Android APK`** ở cột bên trái.
3. Bấm nút **`Run workflow`** (chọn nhánh bạn vừa push, có thể để mặc định `1.0.0` / `1`) → bấm **`Run workflow`**.
4. Chờ khoảng 3–4 phút để GitHub Actions tự động:
   - Chạy kiểm định toàn bộ **11/11 bộ test hồi quy**
   - Tạo dự án Capacitor 6 Android + chuyển icon `assets/icon-kanji-quest.svg` thành bộ icon `mipmap-*` sắc nét
   - Build file **`kanji-quest-android.apk`** + file kiểm tra **`SHA256SUMS.txt`**
5. Khi chạy xong xanh (✅), kéo xuống mục **Artifacts** ở cuối trang chạy workflow → bấm tải **`kanji-quest-android-apk`** → giải nén lấy file **`kanji-quest-android.apk`** chép sang điện thoại Android và bấm cài đặt!

### Tự động phát hành GitHub Release kèm file `.apk`:
Chỉ cần tạo & push tag phiên bản:
```bash
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions sẽ tự động build và đính kèm `kanji-quest-android.apk` + `SHA256SUMS.txt` thẳng vào mục **Releases** của repository.
