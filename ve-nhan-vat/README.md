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

## Tích hợp Remotion của dự án

Skill chỉ xuất lớp PNG + `meta.json`; phần diễn hoạt nằm trong `remotion/`. Dự án Remotion khác dùng cùng skill có thể chép các file này rồi đổi kiểu `CharacterSlug`:

| File | Việc |
|---|---|
| `remotion/scripts/build-manifest.mjs` (`npm run sync:manifest`) | Gom `meta.json` thành `remotion/src/data/characters-meta.json` (khai ở `characters.manifest`) |
| `remotion/src/components/ChibiRig.tsx` | Component rig: prop `slug`, `x`, `y`, `scale`, `flipX`, `expression`, `mouth`, `action`, `enterFrom`, `gesture` (`point`/`clasp`), `vfx`, `hideHeadband`, `hideProp`, `knockback`, `cues` |
| `remotion/src/components/rigLayers.ts` + `remotion/scripts/prepare-layers.mjs` (`npm run prerender`) | Cắt nền trong suốt từng lớp theo lưới 8px vào cache render, gộp lớp trùng, rig dùng `objectPosition` để giữ hộp canvas gốc |
| `remotion/src/data/voice.ts` (`getVoiceEnergy`) | Độ lớn giọng đọc theo khung để nhép miệng: mở `mieng-noi` khi `> 0,2`, chia âm tiết mỗi 3 frame khi `> 0,44` |

## Ghi chú đạo diễn riêng Tây Du Ký

- Split-screen hay dùng để đối chiếu nguyên tác với phim 1986.
- Icon comic riêng: mắt lửa Hỏa Nhãn Kim Tinh, sóng đau đầu khi niệm Kim Cô.
- Bảo bối vẽ thành prop riêng khi lời đọc nhắc tới: Kim Cương Trác, Cân Đẩu Vân, Sổ Sinh Tử, Vòng Kim Cô, Áo Cà Sa, Sổ 81 kiếp nạn.
- Đại Bàng có mỏ: lớp `mieng-*` là trạng thái mỏ há.
- Nhân vật bay dùng `float`: Phật Tổ, Quan Âm, Lão Quân.
