# Tây Du Ký — Video Remotion (*Tôn Ngộ Không yếu đi thật, hay có lý do khác?*)

Dự án dựng video 2D chibi minh họa theo phong cách tranh truyện cổ điển cho kênh **Coder Kể Chuyện**, xây dựng bằng **Remotion (React + TypeScript)** cùng bộ vẽ nhân vật chibi 2D bằng Node.js và nhạc/SFX tổng hợp bằng Python.

**Quy trình làm video từ ý tưởng tới lúc đăng YouTube:** xem [QUY-TRINH.md](QUY-TRINH.md).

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
npm run render:smart   # Dùng lại các chương đã render, xuất ra cùng đường dẫn
npm run still          # Xuất ảnh kiểm tra nhanh tại frame 90
npm run moc-chuong     # In mốc thời gian từng phần để dán vào mô tả YouTube
npm run danh-sach-cau  # Liệt kê từng câu cần thu giọng và tên file giong-doc/cau/<đoạn>-<câu>.mp3
npm run ghep-cau       # Ghép file câu thành file đoạn (sync:manifest đã tự làm bước này)
```

### Tăng tốc render

`npm run render` tự chuẩn bị bộ nhớ đệm trong `remotion/.remotion/`. Lần đầu, script loại bỏ viền trong suốt trên bản sao của từng lớp nhân vật và dùng chung các ảnh trùng nhau. Những lần sau chỉ cần tạo lại lớp có nội dung thay đổi hoặc bị thiếu. Remotion Studio và `npm run still` vẫn dùng ảnh gốc.

### Render thông minh theo chương

Chạy trong `remotion/`. Sau khi thay kịch bản, giọng đọc hoặc cấu hình nhân vật, chạy `npm run sync:manifest` như khi dựng thông thường.

```powershell
npm run render:smart -- --plan           # Xem chương nào cần dựng, chưa xuất video
npm run render:smart                     # Dựng và ghép bản đầy đủ
npm run render:smart -- --frames=1940-1964 --is-production=false  # Thử điểm nối phần 2–3
```

Lần đầu cần dựng đủ 9 phần. Mỗi phần đã hoàn tất được lưu trong `.remotion/chapters/full/` cùng âm thanh WAV và mã kiểm tra SHA-256. Nếu bị gián đoạn, chạy lại cùng lệnh để dùng lại các phần đã xong. Bản thử dùng cache riêng và thêm số khung vào tên MP4.

Hệ thống kiểm tra cảnh, nhân vật, phông nền, lời thoại, hiệu ứng âm thanh và nhạc dùng trong từng phần. Thay đổi sát điểm chuyển cảnh có thể ảnh hưởng cả phần liền kề. Đổi thời lượng có thể làm dịch các phần sau. Đổi mã dựng chung hoặc phông chữ sẽ làm mới toàn bộ các phần.

Các chương dùng trục thời gian của bản đầy đủ, gồm cả thẻ chương và nhạc chuyển tiếp. Khi ghép, FFmpeg đi kèm Remotion sao chép luồng H.264 và mã hóa âm thanh AAC một lần. Nếu đầu ra và toàn bộ cache còn khớp, lệnh bỏ qua cả bước ghép. Có thể xóa riêng thư mục `.remotion/chapters/` khi cần thu hồi dung lượng.

### Xuất riêng một chương

Để xuất bản độc lập với mốc thời gian riêng, có thể thay `Phan-3` và tên tệp đầu ra theo chương cần xuất.

```powershell
npm run prerender
npx remotion render src/render.ts Phan-3 out/phan-3.mp4 --public-dir=.remotion/public
```

### Nhân vật chibi (chạy từ thư mục gốc)

```powershell
node .agents/skills/chibi-character-creator/scripts/render-cast.mjs --all
node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate --all
```

### Âm thanh tự tạo (cần Python + NumPy + FFmpeg)

Xem hướng dẫn chi tiết tại [am-thanh/README.md](am-thanh/README.md).
