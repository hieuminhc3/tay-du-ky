# Tách lớp, điểm xoay và quy tắc chuyển động

## 1. Thứ tự lớp PNG nền trong suốt (từ sau ra trước)

Xuất mỗi lớp thành một file PNG riêng nền trong suốt trong `nhan-vat/<slug>/layers/`:

| Thứ tự (`zIndex`) | Tên file gợi ý | Nội dung lớp | Ghi chú |
|---|---|---|---|
| 1 | `bong-do.png` | Bóng đổ dưới chân | Elip `0,8×0,15D` |
| 2 | `phia-sau.png` | Các phần phía sau | Đuôi, bờm sau, dải lụa sau, hào quang |
| 3 | `dao-cu.png` | Vũ khí / đạo cụ | Gậy, quạt, hồ lô, kiếm, sách... |
| 4 | `than.png` | Thân áo hình viên đạn | Gồm thắt lưng và gấu áo |
| 5 | `dau.png` | Khối đầu trần | Không vẽ mắt/mày/tóc |
| 6 | `toc-sung.png` | Tóc, sừng, tai, mũ, vòng đeo đầu | Ôm theo viền đầu |
| 7 | `mat-<bieu-cam>.png` | Mắt + má hồng theo biểu cảm | Tách riêng 6 file ứng với 6 biểu cảm |
| 8 | `may-<bieu-cam>.png` (kèm `may.png` dự phòng) | Lông mày | **Tách riêng khỏi mắt**, mỗi biểu cảm một file. Rig dùng bản theo biểu cảm, để mày nhướng/chau độc lập với mắt (ví dụ mắt nhắm nhưng mày vẫn ngạc nhiên) |
| 9 | `mieng-<trang-thai>.png` | Miệng tùy chọn (Phương án A) | **Tắt mặc định** (`defaultVisible: false`); bật khi thoại/nhấn cảm xúc (`cuoi`, `gian`, `buon`, `ngac-nhien`, `noi`). Cách rig chọn miệng: xem mục 4 |
| 10 | `ban-tay.png` | Bàn tay tròn không ngón | Đè lên trước cán đạo cụ |
| 11 | `hieu-ung.png` | Hiệu ứng phụ (tùy chọn) | Hiện chưa nhân vật nào xuất lớp này: mồ hôi, `!`, `?`, nước mắt, sao choáng... vẽ bằng code dựng (prop `vfx` của rig) |

---

## 2. Điểm xoay chuẩn trong `meta.json`

Mỗi nhân vật có file `nhan-vat/<slug>/meta.json` khai báo kích thước khung, thứ tự lớp và tọa độ điểm xoay (`pivot`):

- **Thân (`than`):** xoay quanh **giữa đáy thân** (`bottom-center` của khối thân).
- **Đầu (`dau`):** xoay quanh **điểm nối với thân** (tâm vùng giao giữa đáy đầu và mép trên thân).
- **Đạo cụ (`dao-cu`):** xoay quanh **tâm bàn tay** (`x = tâm đầu + 0,5D`, `y ≈ giữa thân`).
- **Tóc/sừng, mặt, mày:** kế thừa transform từ `dau` (nhóm cha-con), có thể thêm độ trễ cho tóc/đuôi.

---

## 3. Quy tắc chuyển động cơ bản

Quy chuẩn gốc thiết kế ở **24 fps**. Video của dự án dựng ở **30 fps** (Remotion), quy đổi frame theo tỷ lệ `× 1,25` (hoặc giữ theo giây `s`).

| Chuyển động | Thông số chuẩn (`24 fps`) | Quy đổi giây / `30 fps` (Remotion) |
|---|---|---|
| Squash & stretch (thường) | `0,92 – 1,08`, giữ nguyên diện tích (`scaleX * scaleY = 1`) | Giữ nguyên hệ số scale |
| Squash & stretch (mạnh) | `0,78 – 1,25`, giữ nguyên diện tích | Giữ nguyên hệ số scale |
| Đầu co giãn theo thân | Mức co giãn của đầu = `1/2` mức của thân | Tương đương |
| Độ trễ đầu so với thân | Trễ `2 frame` | `~0,083s` (`~2–3 frame` ở 30 fps) |
| Độ trễ tóc, đuôi, gấu áo | Trễ `3–4 frame` | `~0,125–0,167s` (`~4–5 frame` ở 30 fps) |
| Đứng thở (idle) | Chu kỳ `48–54 frame`, `scaleY: 1 → 1,022` | Chu kỳ `2,2s` (`66 frame` ở 30 fps) |
| Chớp mắt | Mỗi `60–96 frame` | Mỗi `2,5s – 4,0s` |
| Đổi biểu cảm | **Cắt thẳng**, không nội suy, giữ tối thiểu `8 frame` | Giữ tối thiểu `0,33s` (`10 frame` ở 30 fps) |
| Bóng đổ | Elip `0,8×0,15D`, thu nhỏ khi nhân vật nhảy/lên cao | Tương đương |

---

## 3.5. Quy tắc diễn xuất tiết chế (tránh trạng thái bị "lố")

Phong cách chibi thân viên đạn tối giản rất dễ bị "tăng động / đồ chơi lên dây cót" nếu dùng sóng `Math.sin` biên độ lớn lặp vô hạn suốt cảnh 10–20 giây. Bắt buộc tuân thủ:

1. **Nguyên tắc Nhấn – Nghỉ (Burst & Rest):**
   - `attack`: Không vung vũ khí lặp liên tục mỗi 0,6s. Dùng **1 nhịp đánh dứt khoát** (`wind-up → strike → follow-through` trong ~1s), rồi giữ thế thủ (`guard`) ít nhất `2,5–3s` trước khi lặp lại. Ưu tiên dùng trạng thái `guard` (thủ tĩnh, thở sâu) cho các cảnh đối đầu kéo dài.
   - `bounce`: Nhảy 1–2 nhịp nhẹ (`≤ 16px`, co giãn `0,975–1,045`) để nhấn mở đầu, sau đó về đứng đung đưa êm (`±1,2°`), chỉ nhảy nhẹ lại sau mỗi `4–5s`.
   - `bow`: Cúi xuống (`~0,7s`) → giữ (`~1,3s`) → ngẩng lên về `idle`; **không** cúi rạp cứng suốt cả cảnh 10–15s.
   - `defeat` / `faint`: Luôn có pha chuyển tiếp `spring` từ thẳng đứng → nghiêng/khuỵu (`-6,5°` cho `defeat`, `-13,5°` cho `faint`), tránh đứng nghiêng cứng ngay từ frame 0.
   - `cry`: Nấc chậm (`~1,5s/nhịp`, xoay `±1,1°`) kết hợp hiệu ứng **giọt nước mắt rơi** ở lớp `hieu-ung`, tuyệt đối không rung 4–5 nhịp/giây.
   - `talk`: Trong video giọng narrator ngôi thứ ba, nhân vật chỉ gật đầu nhẹ (`±1,5°`), không nhún thân liên tục. Miệng nhép theo **độ lớn giọng đọc thật** nếu dự án có dữ liệu giọng (xem ví dụ ở mục 4), nghỉ thì về miệng theo biểu cảm. Không có dữ liệu giọng thì nhép theo cụm (`~1,5s` nói – `~1s` nghỉ).
   - `float` (thần tiên, nhân vật bay; ví dụ Phật Tổ, Quan Âm, Lão Quân): Trôi chậm, uy nghiêm (`~3,7s/chu kỳ`, biên độ `±8px`, xoay `≤ 0,6°`). **Tắt độ trễ (`hairExtraRotate = 0`) cho lớp hào quang `phia-sau`** để hào quang không bị lắc lệch đầu.
   - **Giới hạn độ trễ lớp phụ (`phia-sau`, `toc-sung`):** Luôn kẹp góc xoay trễ trong `[-3,5°, 3,5°]` để đuôi/dải lụa không văng rời khỏi thân.
2. **Tắt/bật lớp theo mốc cốt truyện:**
   - Tắt lớp `toc-sung` khi phụ kiện trên đầu chưa xuất hiện theo cốt truyện (ví dụ Tây Du Ký: `hideHeadband` cho Ngộ Không trước Hồi 14, khi chưa đội vòng Kim Cô).
   - Tắt đồng thời `dao-cu` và `ban-tay` khi nhân vật chưa có vũ khí hoặc bị tước vũ khí (ví dụ Tây Du Ký: `hideProp` khi gậy bị Kim Cương Trác hút).
3. **Khóa nhân vật vào Camera Rig:**
   - Camera (`pan`, `zoom`, `close-up`, `shake`) phải bọc **cả nền và nhân vật** (chỉ tách parallax nền nhẹ `~15%`) để loại bỏ hoàn toàn lỗi trượt chân trên mặt đất (*foot sliding*).

---

## 4. Tích hợp vào công cụ dựng

Skill chỉ xuất **dữ liệu** (lớp PNG + `meta.json`); component diễn hoạt (rig) nằm trong code dựng của từng dự án. Quy tắc chung:

1. **Một nguồn dữ liệu:** gom mọi `<thư mục nhân vật>/<slug>/meta.json` thành một file (manifest) cho code dựng đọc. Khai đường dẫn file đó ở `characters.manifest` trong `video-project.json` để `character-pack validate` phát hiện rig lệch. Không viết số liệu chết (pivot, canvas) rải rác trong code cảnh.
2. **Khớp xoay lồng nhau:** thân → đầu → (tóc/sừng, mắt, mày, miệng); `transformOrigin` đặt đúng pivot trong `meta.json`. Chuyển động là hàm của số khung hình, không dùng `Date.now()` hay `Math.random()` không seed.
3. **Đổi biểu cảm bằng cắt thẳng**, giữ tối thiểu `10 frame` ở 30 fps. Miệng: `none` thì suy theo biểu cảm (`vui→cuoi`, `gian`, `buon`, `ngac-nhien`; `binh-thuong`/`nham` không miệng), `closed` thì ép không miệng, `talk` thì nhép theo độ lớn giọng đọc.
4. **Giữ nguyên kích thước canvas** cho mọi lớp trong thư mục nhân vật. Nếu cần cắt nền trong suốt để render nhanh, làm ở bước chuẩn bị render (cache) và bù vị trí, không cắt file gốc.
5. **Chỉ render video khi người dùng yêu cầu.**

### Ví dụ đã làm: dự án Tây Du Ký (Remotion)

Dự án Tây Du Ký có sẵn bộ tích hợp đầy đủ, chép sang dự án Remotion khác rồi đổi kiểu `CharacterSlug` là dùng được:

| File | Việc |
|---|---|
| `remotion/scripts/build-manifest.mjs` (`npm run sync:manifest`) | Gom `meta.json` thành `remotion/src/data/characters-meta.json` |
| `remotion/src/components/ChibiRig.tsx` | Component rig: prop `slug`, `x`, `y`, `scale`, `flipX`, `expression`, `mouth`, `action`, `enterFrom`, `gesture` (`point`/`clasp`), `vfx`, `hideHeadband`, `hideProp`, `knockback`, `cues` |
| `remotion/src/components/rigLayers.ts` + `remotion/scripts/prepare-layers.mjs` (`npm run prerender`) | Cắt nền trong suốt từng lớp theo lưới 8px vào cache render, gộp lớp trùng, rig dùng `objectPosition` để giữ hộp canvas gốc |
| `remotion/src/data/voice.ts` (`getVoiceEnergy`) | Độ lớn giọng đọc theo khung để nhép miệng: mở `mieng-noi` khi `> 0,2`, chia âm tiết mỗi 3 frame khi `> 0,44` |
