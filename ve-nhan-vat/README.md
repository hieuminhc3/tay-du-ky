# Hồ sơ nhân vật dự án Tây Du Ký

Phần riêng của dự án cho skill `chibi-character-creator` (khai ở `video-project.json` → `characters.profile`). Skill nằm ở `.agents/skills/chibi-character-creator/` và dùng chung cho mọi dự án; mọi thứ chỉ của Tây Du Ký nằm ở đây.

| File | Nội dung |
|---|---|
| [danh-sach-nhan-vat.md](./danh-sach-nhan-vat.md) | Danh sách 41 nhân vật đã thống nhất: slug, dạng người, đạo cụ, đặc điểm nhận diện |
| [nguoi-ke-chuyen.md](./nguoi-ke-chuyen.md) | Người dẫn kênh Coder Kể Chuyện: ngoại lệ duy nhất (có miệng, kính, tay), vẽ bằng SVG trong `NarratorIntro.tsx` |
| `nhom-chinh.mjs` | Hàm vẽ riêng 20 nhân vật chính (Ngộ Không, Đường Tăng, Bát Giới, Sa Tăng, thiên đình…) |
| `nhom-phu.mjs` | Hàm vẽ riêng 20 nhân vật phụ |
| `trang-phuc.mjs` | Kiểu trang phục (`costumeStyles`) và chi tiết bỏ bớt (`costumeSkip`) theo nhân vật |
| `../nhan-vat/hao-thien-khuyen/render.mjs` | Rig riêng cho Hạo Thiên Khuyển (thú bốn chân) |

Quy ước riêng của dự án:

- Màu viền `#3A2418`, xuất gấp 2 (`D = 386px`), canvas `984×1100` (khai trong `video-project.json`).
- Ngộ Không chưa đội vòng Kim Cô trước Hồi 14 (`hideHeadband`), mất gậy khi bị Kim Cương Trác hút (`hideProp`).
- Vẽ lại cả bộ (PowerShell): `$env:CHIBI_JOBS=4; node .agents/skills/chibi-character-creator/scripts/render-cast.mjs --all` (khoảng 4 phút).
