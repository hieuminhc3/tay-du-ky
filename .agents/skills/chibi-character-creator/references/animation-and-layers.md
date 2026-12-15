# Tách lớp, điểm xoay và quy tắc chuyển động

## 1. Thứ tự lớp PNG nền trong suốt (từ sau ra trước)

Xuất mỗi lớp thành một file PNG riêng nền trong suốt trong `nhan-vat/<slug>/layers/`:

| Thứ tự (`zIndex`) | Tên file gợi ý | Nội dung lớp | Ghi chú |
|---|---|---|---|
| 1 | `bong-do.png` | Bóng đổ dưới chân | Elip `0,8×0,15D` |
| 2 | `phia-sau.png` | Các phần phía sau | Đuôi, bờm sau, dải lụa sau, hào quang |
| 3 | `dao-cu.png` | Vũ khí / đạo cụ | Gậy, quạt, hồ lô, vòng Kim Cương Trác... |
| 4 | `than.png` | Thân áo hình viên đạn | Gồm thắt lưng và gấu áo |
| 5 | `dau.png` | Khối đầu trần | Không vẽ mắt/mày/tóc |
| 6 | `toc-sung.png` | Tóc, sừng, tai, mũ, vòng kim cô | Ôm theo viền đầu |
| 7 | `mat-<bieu-cam>.png` | Mắt + má hồng theo biểu cảm | Tách riêng 6 file ứng với 6 biểu cảm |
| 8 | `may.png` (hoặc `may-<bieu-cam>.png`) | Lông mày | **Nên tách riêng khỏi mắt** để nhún/nhướng độc lập |
| 9 | `mieng-<trang-thai>.png` | Miệng tùy chọn (Phương án A) | **Tắt mặc định** (`defaultVisible: false`); bật khi thoại/nhấn cảm xúc (`cuoi`, `gian`, `buon`, `ngac-nhien`, `noi`) |
| 10 | `ban-tay.png` | Bàn tay tròn không ngón | Đè lên trước cán đạo cụ |
| 11 | `hieu-ung.png` | Hiệu ứng phụ | Mồ hôi, dấu chấm than, tia lửa, khói... |

---

## 2. Điểm xoay chuẩn trong `meta.json`

Mỗi nhân vật có file `nhan-vat/<slug>/meta.json` khai báo kích thước khung, thứ tự lớp và tọa độ điểm xoay (`pivot`):

- **Thân (`than`):** xoay quanh **giữa đáy thân** (`bottom-center` của khối thân).
- **Đầu (`dau`):** xoay quanh **điểm nối với thân** (tâm vùng giao giữa đáy đầu và mép trên thân).
- **Đạo cụ (`dao-cu`):** xoay quanh **tâm bàn tay** (`x = tâm đầu + 0,5D`, `y ≈ giữa thân`).
- **Tóc/sừng, mặt, mày:** kế thừa transform từ `dau` (nhóm cha-con), có thể thêm độ trễ cho tóc/đuôi.

---

## 3. Quy tắc chuyển động cơ bản

Quy chuẩn gốc thiết kế ở **24 fps**. Khi dựng trong **HyperFrames** (mặc định **30 fps**), quy đổi frame theo tỷ lệ `× 1,25` (hoặc giữ theo giây `s`).

| Chuyển động | Thông số chuẩn (`24 fps`) | Quy đổi giây / `30 fps` (HyperFrames) |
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
   - `talk`: Trong video giọng narrator ngôi thứ ba, nhân vật chỉ gật đầu nhẹ (`±1,5°`) và nhép miệng theo cụm (`~1,5s` nói – `~1s` nghỉ), không nhún thân liên tục.
   - `float` (Phật Tổ, Quan Âm, Lão Quân): Trôi chậm, uy nghiêm (`~3,7s/chu kỳ`, biên độ `±8px`, xoay `≤ 0,6°`). **Tắt độ trễ (`hairExtraRotate = 0`) cho lớp hào quang `phia-sau`** để hào quang không bị lắc lệch đầu.
   - **Giới hạn độ trễ lớp phụ (`phia-sau`, `toc-sung`):** Luôn kẹp góc xoay trễ trong `[-3,5°, 3,5°]` để đuôi/dải lụa không văng rời khỏi thân.
2. **Tắt/bật lớp theo mốc cốt truyện:**
   - `hideHeadband`: Tắt lớp `toc-sung` cho `ton-ngo-khong` ở các cảnh trước Hồi 14 (khi chưa đội vòng Kim Cô).
   - `hideProp`: Tắt đồng thời `dao-cu` và `ban-tay` khi nhân vật chưa có vũ khí hoặc bị tước vũ khí (ví dụ bị Kim Cương Trác hút gậy).
3. **Khóa nhân vật vào Camera Rig:**
   - Camera (`pan`, `zoom`, `close-up`, `shake`) phải bọc **cả nền và nhân vật** (chỉ tách parallax nền nhẹ `~15%`) để loại bỏ hoàn toàn lỗi trượt chân trên mặt đất (*foot sliding*).

---

## 4. Tích hợp vào HyperFrames hoặc Remotion

1. **Nguyên tắc cấu hình tập trung:** Toàn bộ tọa độ pivot, `D`, bảng màu, thời lượng nhịp thở/chớp mắt phải đọc từ `config.json` và `meta.json` của nhân vật — không viết số liệu chết rải rác trong code cảnh quay.
2. **Với HyperFrames (ưu tiên trong Antigravity):**
   - Dùng cấu trúc DOM lồng nhau cho khớp xoay (`rig-than` → `rig-dau` → `toc-sung`, `mat`, `may`) đặt `transform-origin` đúng với `pivot` trong `meta.json`.
   - Mọi chuyển động phải là hàm của timeline GSAP đã đăng ký vào `window.__timelines[...]`; **không** dùng `repeat: -1`, `Date.now()`, hoặc `Math.random()` không seed (dùng số vòng lặp hữu hạn khớp `data-duration` của scene).
   - Thay đổi biểu cảm bằng cách bật/tắt `autoAlpha` dứt khoát (`steps(1)` hoặc `set` tại timestamp rời rạc), giữ tối thiểu `0,33s`.
3. **Với Remotion (khi được yêu cầu riêng):**
   - Nạp trực tiếp `config.json` + `meta.json` làm props/config cho component `<ChibiRig />`.
4. **Quy tắc render:** Chỉ chạy lệnh render video cuối cùng khi người dùng yêu cầu rõ ràng.
