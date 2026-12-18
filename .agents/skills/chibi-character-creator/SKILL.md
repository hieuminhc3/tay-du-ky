---
name: chibi-character-creator
description: >-
  Thiết kế, vẽ bằng code, chuẩn hóa sheet và tách lớp nhân vật chibi 2D (đầu tròn, thân viên đạn, không tay, không miệng ở sheet) cho bất kỳ dự án video nào. Dùng khi cần tạo hoặc sửa nhân vật chibi, chuẩn hóa tạo hình/biểu cảm/đạo cụ, xuất sheet, tách lớp PNG + meta.json để diễn hoạt bằng code (công cụ dựng nào cũng được), hoặc kiểm tra bộ nhân vật của dự án.
---

# Chibi Character Creator

Skill tạo và quản lý nhân vật chibi 2D đồng bộ trong một dự án video. Mọi kích thước tính theo **D = đường kính đầu**: khổ chuẩn `D = 193px`, xuất gấp `k = characters.exportScale` lần (mặc định `2`, tức `386px`).

Skill tự đứng được: chép cả thư mục `.agents/` sang dự án khác là dùng được, chỉ cần Node.js (không cần npm package, Python hay trình duyệt).

## Skill và dự án: cái gì nằm ở đâu

| Nằm trong skill (dùng chung) | Nằm trong dự án (riêng từng dự án) |
|---|---|
| Bộ vẽ `chibi-engine.mjs`, hàm vẽ dùng chung `chibi-helpers.mjs`, hoa văn áo `costume-details.mjs` | `video-project.json`: thư mục, tỉ lệ xuất, màu viền, mô-đun vẽ riêng |
| Bộ vẽ mặc định `default-renderer.mjs` (vẽ từ `config.json`, không cần code) | Thư mục nhân vật (`nhan-vat/<slug>/`: config, meta, sheet, layers) |
| CLI `render-cast.mjs`, `character-pack.mjs` | Mô-đun vẽ riêng từng nhân vật (ví dụ `ve-nhan-vat/*.mjs`) |
| Quy chuẩn tỉ lệ, biểu cảm, tách lớp, diễn hoạt, nhịp dựng | Danh sách nhân vật, hồ sơ phong cách, nhân vật ngoại lệ (`characters.profile`) |
| | Component rig trong code dựng (công cụ dựng nào cũng được) |

## Cấu hình dự án (`video-project.json` ở gốc dự án)

Không có file thì dùng mặc định. Các khóa skill này dùng:

```json
{
  "dirs": { "characters": "nhan-vat" },
  "characters": {
    "exportScale": 2,
    "outline": "#3A2418",
    "renderers": ["ve-nhan-vat/nhan-vat.mjs"],
    "manifest": "video/src/data/characters-meta.json",
    "profile": "ve-nhan-vat/README.md"
  }
}
```

- `renderers`: mô-đun vẽ riêng của dự án. Mỗi mô-đun export `createRenderers(helpers)` trả `{ "<slug>": (ctx) => ({ body, head, hairHat?, prop?, back?, eyeOpts?, browOpts?, mouthOpts?, handCol? }) }`; có thể export thêm `costumeStyles` và `costumeSkip`. Mô-đun import bộ vẽ theo đường dẫn tương đối tới `.agents/skills/chibi-character-creator/scripts/chibi-engine.mjs`.
- `manifest`: file gom `meta.json` mà code dựng đọc (để validate so rig). Không có thì bỏ qua.
- `profile`: hồ sơ nhân vật của dự án (danh sách, đặc điểm, ngoại lệ). Đọc trước khi tạo nhân vật.

Gốc dự án được tìm theo thứ tự: `--root <thư mục>`, biến `VIDEO_PROJECT_ROOT`, thư mục gần nhất có `video-project.json` (đi ngược từ thư mục đang chạy lệnh), thư mục chứa `.agents/`, rồi thư mục đang chạy lệnh. Lệnh dưới đây viết cho trường hợp skill nằm trong `.agents/skills/` và chạy từ gốc dự án.

## Quy ước đặt tên

```text
<thư mục nhân vật>/<slug>/
├── config.json      # D, k, bảng màu (3–6 màu + viền), đặc điểm, đạo cụ, look, costume
├── sheet.png        # Tư thế cầm đạo cụ + đứng không tay + 6 biểu cảm
├── meta.json        # Canvas, groundY, thứ tự lớp, pivot
├── render.mjs       # (tùy chọn) script vẽ độc lập cho rig đặc biệt, ví dụ thú bốn chân
└── layers/          # PNG nền trong suốt, cùng kích thước canvas:
                     # bong-do, phia-sau, dao-cu, than, dau, toc-sung,
                     # mat-<bieu-cam> ×6, may + may-<bieu-cam> ×6,
                     # mieng-<cuoi|gian|buon|ngac-nhien|noi>, ban-tay, (hieu-ung)
```

- `kebab-case` không dấu (`co-be-ban-hoa`, `ong-lao-danh-ca`). **Không gắn số phiên bản**; sửa thì ghi đè.
- Thư mục nhân vật chỉ chứa thư mục nhân vật (code dựng có thể quét toàn bộ). Code vẽ riêng để ở thư mục khác.

## Quy trình tạo nhân vật

### Bước 1: Chốt hồ sơ & khởi tạo
1. Đọc hồ sơ nhân vật của dự án (`characters.profile`) nếu có, để giữ đồng bộ tên, đạo cụ, đặc điểm. Nhân vật mới thì thêm vào hồ sơ.
2. Chốt 5 thông tin: tên + vai + `slug`; dạng người hay không; đạo cụ; `3–6` màu chủ đạo; `2–4` đặc điểm nhận diện.
3. Khởi tạo:
   ```powershell
   node .agents/skills/chibi-character-creator/scripts/character-pack.mjs init <slug> --name "<Tên>" --role "<Vai trò>"
   ```
   Lệnh tạo `config.json` (từ [template](./resources/character-config.template.json), đã điền tỉ lệ xuất và màu viền của dự án) và `meta.json`.
4. Sửa `config.json`: bảng màu (`primary` áo, `secondary` đai, `hemDark` gấu áo, `accent`, `hair`, `prop`, `skin`), `look` (`hair`: `cap`/`bald`/`bun`, `beard`), `costume.style` (`armor`, `imperial`, `buddhist`, `daoist`, `silk`, `folk`, `armor-light`) và `costume.skip`.

### Bước 2: Vẽ
1. Đọc [quy chuẩn tỉ lệ, nét, màu và 6 biểu cảm](./references/style-and-proportions.md).
2. Vẽ ngay bằng bộ vẽ mặc định để có bản cơ bản (đầu, thân, đai, gấu, tóc, gậy, 6 biểu cảm, miệng, bóng):
   ```powershell
   node .agents/skills/chibi-character-creator/scripts/render-cast.mjs <slug>
   ```
3. Thêm đặc điểm nhận diện (tai, sừng, mũ, đuôi, đạo cụ riêng): viết hàm vẽ cho `<slug>` trong một mô-đun vẽ của dự án, khai mô-đun ở `characters.renderers`, rồi chạy lại lệnh trên. Lấy hàm vẽ có sẵn gần giống làm mẫu. Khung chung (đầu `1D`, thân viên đạn `1,17D`, không cánh tay) **không được phá**.
4. Rig đặc biệt không theo khung chung (thú bốn chân…): viết `<thư mục nhân vật>/<slug>/render.mjs` tự xuất pack; `render-cast.mjs` sẽ chạy file đó.
5. Không dùng AI sinh ảnh raster thay bước vẽ bằng code: không giữ được tỉ lệ `D`, màu viền và tách lớp sạch.

Thứ tự ưu tiên khi vẽ một `slug`: `render.mjs` riêng → hàm vẽ trong `characters.renderers` → bộ vẽ mặc định. `--all` vẽ mọi thư mục có `config.json` hoặc `render.mjs`; đặt `CHIBI_JOBS=4` để chạy song song.

### Bước 3: Sheet và lớp
`render-cast.mjs` xuất `sheet.png` (nền kem `#f7f6f1`, ô `#ecebe6`), toàn bộ `layers/` và `meta.json` theo [quy chuẩn tách lớp & chuyển động](./references/animation-and-layers.md). Mọi lớp giữ nguyên kích thước canvas để pivot đúng.

### Bước 4: Đưa vào video
Theo mục 4 của [animation-and-layers.md](./references/animation-and-layers.md): gom `meta.json` thành manifest cho code dựng, rig đọc pivot từ đó. Skill không kèm component rig; nếu dự án khác đã có rig dùng chung bộ lớp này thì chép sang (hồ sơ dự án đó thường ghi file nào). Nhịp dựng theo [scene-directing.md](./references/scene-directing.md). **Chỉ render video khi người dùng yêu cầu.**

## Nhân vật ngoại lệ

Dự án có thể có nhân vật không theo quy chuẩn chibi (ví dụ người dẫn kênh có miệng, kính, tay vẫy, vẽ thẳng trong code dựng). Ngoại lệ phải được ghi trong hồ sơ dự án (`characters.profile`); không tự áp ngoại lệ cho nhân vật khác.

## Kiểm tra & nghiệm thu

1. ```powershell
   node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate <slug>
   node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate --all
   ```
2. Mở `sheet.png` bằng công cụ đọc ảnh: tỉ lệ 2 đầu (`~2,1D`), mặt lệch phải 3/4, sheet không có miệng, không có cánh tay thừa, nét viền mềm đúng màu viền dự án, không răng cưa.
3. Nếu đã gắn vào video: chạy kiểm tra kiểu của dự án và xem still một cảnh có nhân vật.
