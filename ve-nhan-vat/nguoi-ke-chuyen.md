# Hồ sơ nhân vật kể chuyện: Coder Kể Chuyện (ngoại lệ)

Người dẫn kênh xuất hiện ở đoạn chào (*"Xin chào các bác, lại là tôi, Coder Kể Chuyện đây."*). Đây là **ngoại lệ duy nhất** của bộ quy chuẩn chibi: nhân vật này là "người thật" của kênh, nói trực tiếp với người xem, nên được phép có miệng nhép theo giọng, đeo kính và có cánh tay vẫy. Mọi nhân vật Tây Du Ký vẫn theo quy chuẩn chibi đầy đủ.

## 1. Nằm ở đâu

| Mục | Vị trí |
|---|---|
| Hình nhân vật | Component `Presenter` trong `remotion/src/components/NarratorIntro.tsx`, vẽ thẳng bằng SVG (không có `nhan-vat/<slug>/`, không có `meta.json`, không qua `ChibiRig`, không chạy `character-pack validate`) |
| Bối cảnh | `StoryStudy` trong `remotion/src/components/StoryStudy.tsx` (phòng đọc sách, nến, cuốn sách). Người kể đặt ở `translate(960 491) scale(.88)` trong khung 1920×1080 |
| Đoạn dùng | Đoạn lời đọc số 4 (`greeting`), nối sang đoạn 5 (`StudySources`: sách *Tây Du Ký – Ngô Thừa Ân – 100 hồi* bay lên, cuộn phim) |
| Composition riêng | `Gioi-thieu-nguoi-ke` (component `NarratorIntro`) trong `remotion/src/Root.tsx`, để xem riêng trong Studio |

## 2. Tạo hình nhận diện (giữ cố định giữa các tập)

| Thành phần | Mô tả | Màu |
|---|---|---|
| Viền | Nét tròn đầu, dày `9` (mắt kính `12`, nét mày/kính phụ `11`) | Xanh đêm `#101d38` (khác mực nâu `#3A2418` của nhân vật chibi) |
| Da | Mặt tròn hơi vuông cằm, tai hai bên | `#ffd6ad`, tai `#ffbb94`, mảng bóng má `#f4b28f`, cổ `#e5a078` |
| Tóc | Tóc ngắn rẽ ngôi lởm chởm, ôm sát đầu, có mảng sáng | `#202f50`, sáng `#36496e` |
| Kính | Hai mắt kính bo tròn chữ nhật, kính trong mờ, hai vệt sáng chéo, cầu kính cong | Tròng `#fffbee` độ đục `.55`, vệt sáng trắng |
| Mắt | Oval đứng `14×22` + chấm sáng, nằm sau kính; chớp mắt ở khung `26–30` và `92–96` | `#101d38` |
| Má hồng | Elip mờ dưới kính | `#f39482`, độ đục `.62` |
| Mũi | Nét gấp nhỏ | `#cc8666` |
| Miệng | Hình chén mở, độ mở theo giọng (mục 3) | `#8b3639` |
| Áo | Áo hoodie đỏ cam, mũ trùm gấp sau gáy, hai dây rút | Thân `#ea5039`, mảng tối `#be3133`, mũ `#c43632`, khoen dây `#672631`, dây `#ffeed8` |
| Logo ngực | Ký hiệu `< / >` bên phải ngực | `#ffefd7` |
| Tay vẫy | Một cánh tay áo hoodie với bàn tay **có ngón** (khác tay tròn không ngón của chibi), vẫy chào ở khung `0–48` | Tay áo `#ef5339`, cổ tay `#c93731`, da `#ffd6ad` |

Tóm tắt nhận diện 4 nét: **kính bo tròn, tóc xanh đen rẽ ngôi, hoodie đỏ cam, logo `</>`**. Đổi một trong bốn nét này là đổi nhận diện kênh, phải hỏi người dùng trước.

## 3. Chuyển động

- **Miệng nhép theo giọng thật:** dùng `getVoiceEnergy(4, frame)` (và đoạn 5 trong 30 khung nối). Đang nói khi năng lượng `> 0,14`; độ mở `4 + energy × 26 × (0,75 + 0,25·|sin(f·0,72)|)` khi năng lượng `> 0,12`, còn lại đóng. Không có dữ liệu giọng thì dùng các khoảng nói dự phòng ghi trong code.
- **Gật đầu:** `sin(f·0,22)`, biên độ `2,2°` khi nói, `0,65°` khi nghỉ; đầu nhún dọc `±4px`.
- **Vẫy tay:** tay đưa lên trong `10` khung, vẫy lắc `±7°`, hạ xuống ở khung `34–48`.
- **Rời cảnh:** người kể mờ dần trong `10` khung, bắt đầu sau khung `greeting.durationInFrames + 23`, khi cuốn sách nguồn bay lên.

## 4. Khi sửa hoặc vẽ lại

1. Sửa thẳng trong `Presenter` (`NarratorIntro.tsx`). Giữ nguyên bảng màu và 4 nét nhận diện ở mục 2 trừ khi người dùng muốn đổi.
2. Nếu muốn đưa người kể sang dạng chibi chuẩn (`nhan-vat/coder-ke-chuyen/`, qua `ChibiRig`), đó là quyết định đổi nhận diện kênh: hỏi người dùng trước. Khi làm thì vẫn giữ ngoại lệ miệng nhép và kính.
3. Người kể không nằm trong `characters-meta.json` nên không cần `sync:manifest`. Mọi file trong `remotion/src/` (kể cả `NarratorIntro.tsx`) nằm trong khóa cache render chung (`chapter-plan.mjs`), nên sửa xong thì lần render sau sẽ dựng lại **toàn bộ** các phần, không chỉ phần 2. Gom các sửa đổi lại rồi mới render.
4. Kiểm tra: `npm run typecheck` trong `remotion/`, rồi mở composition `Gioi-thieu-nguoi-ke` trong Remotion Studio xem vài khung (đầu, giữa lúc nói, lúc vẫy, lúc chuyển sang sách).
5. Đổi số đoạn lời chào khi làm tập mới: xem mục 11 của `QUY-TRINH.md` (đoạn chào đang gắn cứng là đoạn 4–5).
