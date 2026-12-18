# Quy chuẩn bố cục & khuôn prompt ảnh nền

Phần dưới đây dùng chung cho mọi dự án video có nhân vật chibi đứng trên nền 2D. **Phong cách** (thể loại tranh, kiến trúc, bảng màu) là của từng dự án, lấy từ hồ sơ dự án (`backgrounds.profile` trong `video-project.json`).

## 1. Hồ sơ phong cách của dự án

Trước khi viết prompt, đọc hồ sơ phong cách của dự án. Nếu dự án chưa có:

1. **Dự án đã có vài ảnh nền:** mở 3–5 ảnh, ghi lại: thể loại tranh, màu và độ dày nét viền, bảng màu chủ đạo, chất liệu nền (giấy, màu nước, phẳng), motif lặp lại (mây, lá, sóng), kiến trúc. Chạy `kiem-tra-nen.mjs` để lấy độ sáng và độ ấm làm số tham chiếu.
2. **Dự án mới tinh:** hỏi người dùng thể loại và tông họ muốn, hoặc đề xuất mặc định bên dưới cho hợp với nhân vật chibi.
3. Ghi hồ sơ vào file (ví dụ `<thư mục nền>/README.md`) gồm: một **khối `<PHONG CÁCH>`** tiếng Anh 3–5 dòng để dán thẳng vào prompt, bảng chi tiết phong cách, biến thể nền tối nếu có, và bảng biến thể theo nhóm địa điểm. Khai đường dẫn ở `backgrounds.profile`.

**Phong cách mặc định** (khi chưa có gì, hợp với nhân vật chibi viền mực ấm):
```text
2D storybook illustration for a children's animated series, flat warm colors
on soft paper texture, clean even dark-brown ink outlines, soft rounded shapes,
no shading gradients
```

Nguyên tắc để nền ăn với nhân vật chibi: nét viền cùng họ màu với viền nhân vật (`characters.outline`), màu phẳng, không đổ bóng 3D, không ảnh chụp.

## 2. Bố cục sân khấu (bắt buộc, mọi dự án)

Tọa độ tính theo phần trăm ảnh, ứng với sân khấu mặc định (`stage` trong `video-project.json`: khung 1920×1080, chân nhân vật ở y = 950, đứng trong x = 300–1560). Dự án đổi số đo sân khấu thì vùng đo của script đổi theo.

```text
 0% ┌──────────────────────────────────────────────┐
    │ trời / trần: đơn giản, ít chi tiết            │  ← chữ overlay hay đặt ở dải trên cùng
    │ cánh gà trái       địa điểm chính      cánh gà│
    │                    (ở giữa, xa)         phải  │
~62%│──────── chân trời / chân công trình ──────────│  ← 60–68%
    │                                              │
    │      MẶT ĐẤT TRỐNG, PHẲNG                     │  ← nhân vật đứng: chân ở ~87%,
    │      không đá, cỏ cao, nước, bậc, vật thể     │     đầu ở ~57%, x 15%–85%
100%└──────────────────────────────────────────────┘
```

- **Hai cánh gà** chiếm `≤ 12–15%` bề ngang mỗi bên, được phép tràn xuống tận đáy ảnh nhưng **không lấn vào giữa**.
- Vùng giữa `x 15–85%`, `y 75–95%` gần như trơn: chỉ đường gạch lát mảnh, vân đất nhẹ. Script đo vùng này (tỉ lệ nét ≤ 6%).
- Vùng sau thân nhân vật (`y 57–87%`) có thể là cảnh xa, nhưng tương phản thấp, không chi tiết dày (tỉ lệ nét ≤ 16%).
- Địa điểm chính đặt ở giữa, xa, đủ nhỏ để không tranh chỗ với nhân vật.
- Phối cảnh một điểm tụ ở giữa, nhìn chính diện.
- Giữ 3% mép ảnh không có chi tiết quan trọng: video phóng nền nhẹ và trượt parallax.

## 3. Khuôn prompt

Viết prompt bằng tiếng Anh (công cụ sinh ảnh hiểu tốt hơn). Khối `<PHONG CÁCH>` lấy từ hồ sơ dự án; phần bố cục giữ nguyên; chỉ thay các chỗ `<...>` khác.

```text
<PHONG CÁCH>
Scene: <địa điểm bằng tiếng Anh, 1 câu>.
Composition: symmetrical stage set, straight-on view, one-point perspective.
Left and right edges framed by <cánh gà: pillars and eaves / trees and rocks / ...>.
In the distant center: <địa điểm chính>. Horizon at about 62% of the image height.
Bottom 40% of the image is a wide, empty, flat <mặt đất: stone-tiled courtyard /
packed earth clearing / sandy floor>, completely clear of objects, rocks, plants
and water, as open stage space for characters.
Sky: <trời>. Palette: <3–5 màu>.
16:9, 1920x1080 or larger, no people, no animals, no text, no signature.
```

**Prompt phủ định** (nếu công cụ có ô riêng):
```text
people, characters, animals, text, letters, watermark, signature, photo,
3D render, realistic lighting, heavy shadows, black outlines, cluttered
foreground, rocks or water in the foreground, stairs in the foreground
```

Nếu công cụ nhận ảnh tham chiếu, đưa kèm 1–2 ảnh nền cũ cùng tông (một sáng, một tối) để giữ phong cách.

## 4. Lỗi thường gặp khi chọn ảnh

- Đất bị cỏ, đá, vũng nước lấn vào giữa (lỗi hay gặp nhất: công cụ sinh ảnh thích "trang trí" tiền cảnh). Loại, sinh lại với câu "completely clear of objects" nhấn mạnh hơn.
- Chân trời quá thấp (`> 72%`): nhân vật đứng lơ lửng trước công trình. Quá cao (`< 55%`): đất chiếm hết, nền trống trải.
- Bậc thang ở tiền cảnh: chân nhân vật trông như trượt trên bậc.
- Viền đen tuyền, đổ bóng 3D, phối cảnh nghiêng: lệch bộ, nhìn ra ngay khi đặt cạnh nền cũ.
- Có chữ giả (biển hiệu, câu đối): xóa hoặc sinh lại, chữ nên thêm bằng overlay trong video.
