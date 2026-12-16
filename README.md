# Tây Du Ký — Video Remotion (*Tôn Ngộ Không yếu đi thật, hay có lý do khác?*)

Dự án dựng video 2D chibi minh họa theo phong cách tranh truyện cổ điển cho kênh **Coder Kể Chuyện**, xây dựng bằng **Remotion (React + TypeScript)** cùng bộ vẽ nhân vật chibi 2D bằng Node.js và nhạc/SFX tổng hợp bằng Python.

## Cấu trúc thư mục

| Thư mục | Nội dung |
| --- | --- |
| `kich-ban/` | Kịch bản chính (`ngo-khong-yeu-di.md`) và cấu hình nhịp giọng đọc (`nhip-giong-doc.json`) |
| `giong-doc/` | 88 đoạn thoại MP3 (`1.mp3` – `88.mp3`) |
| `boi-canh/` | 19 tranh nền 16:9 (`*.png`) phong cách truyện tranh nét mực nâu |
| `nhan-vat/` | 41 nhân vật chibi (`config.json`, `meta.json`, `sheet.png`, `layers/*.png`) |
| `am-thanh/` | Nhạc nền ngũ cung (`nhac/`), hiệu ứng tiếng động (`sfx/`) và script tổng hợp (`tao-am-thanh/`) |
| `remotion/` | Ứng dụng Remotion render video, storyboard, rig nhân vật và VFX |
| `.agents/skills/chibi-character-creator/` | Bộ công cụ Node.js dựng & kiểm tra nhân vật chibi (`render-cast.mjs`, `character-pack.mjs`) |

## Lệnh thường dùng

### Remotion (chạy trong `remotion/`)

```powershell
cd remotion
npm install
npm run dev            # Mở Remotion Studio xem trực tiếp
npm run typecheck      # Kiểm tra TypeScript (strict + unused checks)
npm run sync:manifest  # Đồng bộ audio-manifest.json và characters-meta.json từ kịch bản & asset
npm run render         # Render video đầy đủ ra remotion/out/ngo-khong-yeu-di.mp4
npm run still          # Xuất ảnh kiểm tra nhanh tại frame 90
```

### Nhân vật chibi (chạy từ thư mục gốc)

```powershell
node .agents/skills/chibi-character-creator/scripts/render-cast.mjs --all
node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate --all
```

### Âm thanh tự tạo (cần Python + NumPy + FFmpeg)

Xem hướng dẫn chi tiết tại [am-thanh/README.md](am-thanh/README.md).
