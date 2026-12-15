---
name: chibi-character-creator
description: >-
  Thiết kế, vẽ bằng code, chuẩn hóa sheet và tách lớp nhân vật chibi 2D cho dự án video Tây Du Ký (kênh Coder Kể Chuyện) trong Antigravity. Dùng khi cần tạo nhân vật mới, chuẩn hóa tạo hình/biểu cảm/đạo cụ, xuất sprite sheet hoặc tách lớp PNG + meta.json để animate bằng HyperFrames hoặc code.
---

# Chibi Character Creator (Dự án Tây Du Ký)

Skill tạo và quản lý nhân vật chibi 2D đồng bộ cho toàn bộ series **Tây Du Ký** trong Antigravity. Mọi kích thước đều tính theo **D = đường kính đầu** (mặc định `D = 193px` ở khổ chuẩn; khi xuất gấp `k` lần thì nhân mọi số `px` với `k`).

## Quy ước thư mục & đặt tên trong dự án

Toàn bộ tài nguyên nhân vật lưu tập trung tại `nhan-vat/<slug-nhan-vat>/` ở gốc workspace:

```text
nhan-vat/<slug-nhan-vat>/
├── config.json          # Thông số D, k, bảng màu (3–6 màu), đặc điểm, đạo cụ
├── sheet.png            # Bảng chuẩn: tư thế cầm đạo cụ + đứng không tay + 6 biểu cảm
├── meta.json            # Thứ tự lớp và tọa độ điểm xoay (pivot) để animate
└── layers/              # Các lớp PNG nền trong suốt (khi cần animate)
    ├── bong-do.png
    ├── phia-sau.png
    ├── dao-cu.png
    ├── than.png
    ├── dau.png
    ├── toc-sung.png
    ├── mat-binh-thuong.png
    ├── mat-vui.png
    ├── mat-gian.png
    ├── mat-buon.png
    ├── mat-ngac-nhien.png
    ├── mat-nham.png
    ├── may.png
    ├── mieng-cuoi.png       # Lớp miệng tùy chọn (Phương án A, tắt mặc định)
    ├── mieng-gian.png
    ├── mieng-buon.png
    ├── mieng-ngac-nhien.png
    ├── mieng-noi.png
    ├── ban-tay.png
    └── hieu-ung.png
```

**Quy tắc đặt tên bắt buộc:**
- Dùng `kebab-case` tiếng Việt không dấu (ví dụ: `ton-ngo-khong`, `trau-xanh`, `quan-am-bo-tat`).
- **Không gắn số phiên bản** (`v1`, `v2`, `_final`, `_new`). Khi chỉnh sửa, ghi đè trực tiếp lên file cũ.

## Quy trình tạo nhân vật

### Bước 1: Chốt hồ sơ nhân vật & khởi tạo cấu hình
1. Nếu là nhân vật trong kịch bản Tây Du Ký, tra cứu trước trong [danh sách nhân vật dự án](./references/tay-du-ky-cast.md) để giữ đồng bộ tên gọi, dạng người/phi nhân vật, đạo cụ và đặc điểm nhận diện.
2. Xác định đủ 5 thông tin trước khi vẽ:
   - Tên, vai trò và `<slug-nhan-vat>`
   - Dạng người (`isHumanoid: true/false`)
   - Vũ khí / đạo cụ đặc trưng (nếu có)
   - `3–6` màu chủ đạo (ngoài màu viền `#060503` và nền)
   - `2–4` đặc điểm nhận diện (vòng kim cô, sừng, tai khỉ, râu, mũ, vết bớt...)
3. Khởi tạo khung thư mục và `config.json` chuẩn từ [template cấu hình](./resources/character-config.template.json) bằng lệnh:
   ```powershell
   node .agents/skills/chibi-character-creator/scripts/character-pack.mjs init <slug-nhan-vat> --name "<Tên>" --role "<Vai trò>"
   ```

### Bước 2: Dựng khung & áp dụng quy chuẩn vẽ
1. Đọc kỹ [quy chuẩn tỉ lệ, nét, màu và 6 biểu cảm](./references/style-and-proportions.md) trước khi viết code vẽ.
2. Dựng khung chung (đầu tròn `1D`, thân "viên đạn" `1,17D`, không cánh tay, không miệng) rồi mới đắp đặc điểm riêng. **Tuyệt đối không phá vỡ tỉ lệ khung.**
3. **Lựa chọn công cụ vẽ theo môi trường Antigravity:**
   - **Ưu tiên mặc định (Node.js / HTML5 Canvas / SVG):** Dùng HTML5 Canvas hoặc SVG dựng mask, làm mượt nét, nới viền, supersample `≥ 3×3` rồi xuất PNG qua headless browser / HyperFrames hoặc Node canvas/resvg.
   - **Python + Pillow/numpy:** Chỉ dùng nếu máy đã cài Python + `PIL` + `numpy` (kiểm tra trước khi chạy; không dùng khi môi trường chỉ có Node.js).
   - **Lưu ý về `image-generator`:** Không dùng AI sinh ảnh raster để thay thế bước vẽ bằng code khi cần đúng tuyệt đối tỉ lệ `D`, đường viền `#060503`, không miệng, và tách lớp sạch để animate. Chỉ dùng `image-generator` nếu người dùng chỉ xin minh họa tĩnh ngoài quy chuẩn sprite.

### Bước 3: Xuất `sheet.png` và tách lớp `layers/`
1. Xuất `nhan-vat/<slug-nhan-vat>/sheet.png` gồm 3 phần trên nền kem nhạt `#f7f6f1` kẻ ô mờ `#ecebe6`:
   - Tư thế cầm đạo cụ (có tay tròn không ngón đè trước cán)
   - Tư thế đứng không tay
   - Bảng 6 biểu cảm (bình thường, vui, giận, buồn, ngạc nhiên, nhắm/thanh thản)
2. Nếu nhân vật dùng để diễn hoạt (animate), xuất thêm toàn bộ lớp PNG nền trong suốt vào `layers/` và cập nhật điểm xoay trong `meta.json` theo [quy chuẩn tách lớp & chuyển động](./references/animation-and-layers.md).

### Bước 4: Tích hợp dựng video (HyperFrames / Remotion)
- Đọc toàn bộ thông số từ `config.json` và `meta.json`, không hardcode tọa độ rời rạc trong code scene.
- Tuân thủ quy tắc diễn xuất tiết chế (Burst & Rest, khóa Camera Rig chống trượt chân, tắt/bật lớp theo mốc cốt truyện) trong [animation-and-layers.md](./references/animation-and-layers.md) và quy chuẩn nhịp dựng (sub-beats, đa dạng cỡ cảnh, split-screen, Ambient/Action VFX) trong [scene-directing.md](./references/scene-directing.md).
- Với hệ sinh thái Antigravity hiện tại, ưu tiên dựng chuyển động trên **HyperFrames** (sử dụng skill `hyperframes` / `hyperframes-cli`); chỉ dùng Remotion nếu người dùng chỉ định.
- **Chỉ render file video đầu ra khi người dùng yêu cầu.**

## Kiểm tra & nghiệm thu

Sau khi tạo hoặc cập nhật nhân vật, luôn chạy đủ 2 bước kiểm tra:
1. Kiểm tra cấu trúc và metadata bằng script:
   ```powershell
   node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate <slug-nhan-vat>
   ```
2. Mở xem trực tiếp `nhan-vat/<slug-nhan-vat>/sheet.png` bằng `read_file` để xác nhận: đúng tỉ lệ 2 đầu (`~2,1D`), mặt lệch phải 3/4, không có miệng, không có cánh tay thừa, nét viền mềm `#060503` không răng cưa.
