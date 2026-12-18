---
name: scene-background-creator
description: >-
  Tạo, kiểm tra và đưa vào video ảnh nền bối cảnh 2D (tranh nền làm sân khấu cho nhân vật chibi) ở bất kỳ dự án video nào. Dùng khi cần nền cho địa điểm mới, vẽ lại một nền, viết prompt sinh ảnh nền đồng bộ phong cách với bộ nền hiện có, lập hồ sơ phong cách nền cho dự án mới, kiểm tra ảnh nền có chừa đủ chỗ cho nhân vật đứng không, hoặc gắn nền mới vào code dựng video.
---

# Scene Background Creator

Skill làm ảnh nền bối cảnh cho video có nhân vật chibi. Nền là **sân khấu cho nhân vật**, không phải tranh để ngắm riêng: phần dưới phải là mặt đất trống, phẳng, đủ chỗ cho 2–4 nhân vật đứng mà không chìm vào chi tiết.

Skill tự đứng được: chép cả thư mục `.agents/` sang dự án khác là dùng được, không cần skill nào khác, chỉ cần Node.js.

## Cấu hình dự án

Skill đọc `video-project.json` ở gốc dự án (không có thì dùng mặc định). Các khóa skill này dùng:

| Khóa | Mặc định | Ý nghĩa |
|---|---|---|
| `dirs.backgrounds` | `boi-canh` | Thư mục ảnh nền |
| `backgrounds.profile` | (không) | File hồ sơ phong cách + danh mục nền của dự án |
| `stage.width`, `stage.height` | `1920`, `1080` | Khung video |
| `stage.groundY` | `950` | Đường chân nhân vật (px trong khung video) |
| `stage.xMin`, `stage.xMax` | `300`, `1560` | Khoảng nhân vật đứng |
| `stage.actorScale` | `0.819` | Cỡ nhân vật trên màn (D trên màn = 193 × actorScale) |
| `stage.backgroundScale` | `1.03` | Nền được phóng bao nhiêu quanh tâm |
| `integration.backgroundList` | (không) | File trong code dựng khai danh sách nền (kiểu, enum, JSON…); nền phải xuất hiện trong đó dạng `'<slug>'` |
| `integration.backgroundEffects` | (không) | File gắn hiệu ứng môi trường theo nền; nền chưa có `'<slug>'` trong đó thì cảnh báo |
| `integration.defaultBackground` | (không) | Nền dùng hiệu ứng mặc định (không cảnh báo) |

Các khóa `integration.*` không phụ thuộc công cụ dựng: script chỉ tìm chuỗi `'<slug>'`, `"<slug>"` hoặc `` `<slug>` `` trong file. Khóa cũ `remotion.backgroundTypes/environmentEffects/defaultBackground` vẫn đọc được.

Gốc dự án được tìm theo thứ tự: `--root <thư mục>`, biến `VIDEO_PROJECT_ROOT`, thư mục gần nhất có `video-project.json` (đi ngược từ thư mục đang chạy lệnh), thư mục chứa `.agents/`, rồi thư mục đang chạy lệnh.

Lệnh dưới đây viết cho trường hợp skill nằm trong `.agents/skills/` và chạy từ gốc dự án.

## Quy ước

- File: `<dirs.backgrounds>/<slug>.png`, `kebab-case` không dấu theo tên địa điểm. **Không gắn số phiên bản**; sửa thì ghi đè.
- PNG 8 bit, **16:9**, **rộng từ 1920px trở lên** (tốt nhất 2560×1440) để cảnh cận phóng `1,35×` còn nét. Script chấp nhận tối thiểu 1600px.
- Mỗi địa điểm lớn một nền riêng. Một nền không nên lặp quá 2–3 cảnh liền.

## Quy trình

### Bước 1: Đọc hồ sơ dự án, chốt địa điểm
1. Mở file `backgrounds.profile` nếu dự án có: phong cách riêng, danh mục nền đã có, nhóm hiệu ứng. Nếu địa điểm đã có nền gần giống, ưu tiên dùng lại.
2. Dự án chưa có hồ sơ phong cách: lập theo mục 1 của [quy chuẩn bố cục & khuôn prompt](./references/style-and-prompt.md), rồi ghi đường dẫn vào `backgrounds.profile`.
3. Chốt: `slug`, địa điểm (theo kịch bản), tông (sáng hay tối), nhóm hiệu ứng môi trường sẽ gắn (nếu dự án có).

### Bước 2: Viết prompt theo khuôn
Theo [quy chuẩn bố cục & khuôn prompt](./references/style-and-prompt.md). Bắt buộc ở mọi dự án:
- Bố cục sân khấu đối xứng: **hai cánh gà** ở hai mép, địa điểm chính ở giữa, xa.
- Chân trời ở khoảng **60–68% chiều cao**; **35–40% dưới là mặt đất trống phẳng**, không vật cản.
- Nét viền cùng họ màu với viền nhân vật, màu phẳng, không 3D.
- Không người, không động vật, không chữ, không chữ ký.

### Bước 3: Sinh ảnh
- Dùng công cụ sinh ảnh mà người dùng có. Nếu môi trường không có công cụ sinh ảnh, đưa họ prompt hoàn chỉnh, sẵn để dán, kèm prompt phủ định.
- Sinh 3–4 bản, chọn bản có mặt đất trống nhất và chân trời đúng tầm, không chọn bản đẹp nhất nếu đất bị đá, cỏ, nước chiếm.
- Đưa kèm 1–2 ảnh nền cũ làm tham chiếu phong cách nếu công cụ cho phép.
- Lưu tạm ra ngoài thư mục nền cho tới khi qua Bước 4.

### Bước 4: Kiểm tra bằng script
```powershell
node .agents/skills/scene-background-creator/scripts/kiem-tra-nen.mjs <duong-dan-anh.png> --preview <thu-muc-nhap>
```
Script báo:
- **Lỗi (phải sửa):** sai tên, không 16:9, rộng < 1600px, **vùng đặt chân không đủ trống** (tỉ lệ nét > 6% hoặc độ lệch sáng > 30), và (nếu dự án khai `integration.backgroundList`) nền chưa khai trong file đó.
- **Cảnh báo:** vùng sau thân nhân vật quá rối (nét > 16%), ảnh có alpha, chưa có nhóm hiệu ứng riêng (nếu dự án khai `integration.backgroundEffects`).
- **Thông tin:** độ sáng (gợi ý mood), độ ấm, số đo từng vùng.

`--preview` xuất `<slug>-kiem-tra.png`: tô xanh lá vùng đặt chân, xanh dương vùng thân, và 4 bóng nhân vật mẫu đúng cỡ thật trải đều từ `stage.xMin` tới `stage.xMax`, chân trên `stage.groundY`. **Mở ảnh này ra xem**: bóng nhân vật không được đè lên đá, nước, cột, bậc thang.

Chạy không tham số để kiểm tra cả thư mục nền. Ngưỡng được hiệu chỉnh trên một bộ 19 nền tranh vẽ 2D đã dùng thật (đều đạt); dự án có phong cách nền khác hẳn có thể cần xem lại ngưỡng ở đầu script.

### Bước 5: Đưa vào video
1. Chép ảnh đạt vào `<dirs.backgrounds>/<slug>.png`.
2. Khai nền trong code dựng theo cách dự án đó nạp ảnh nền (hồ sơ dự án thường ghi rõ):
   - Thêm `'<slug>'` vào file `integration.backgroundList` nếu dự án có.
   - Gắn nhóm hiệu ứng môi trường phù hợp trong file `integration.backgroundEffects` nếu dự án có.
   - Chạy kiểm tra của dự án (kiểu, lint…) rồi xem một khung hình có nhân vật đứng trên nền mới. Giữ đúng số đo sân khấu trong `stage`.
3. Chạy lại script kiểm tra không tham số. **Chỉ render video khi người dùng yêu cầu.**

## Sửa một nền cũ

- Chỉ sinh lại khi nền gây lỗi thật (nhân vật chìm, đất không đủ chỗ, sai kịch bản). Ghi đè đúng tên cũ để mọi cảnh vẫn trỏ đúng.
- Nền bị cảnh báo "vùng thân hơi rối" vẫn dùng được; khi sinh lại thì đẩy chi tiết ra xa, ra hai mép.
- Cập nhật danh mục trong hồ sơ dự án khi thêm hay đổi nền.
