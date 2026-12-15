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
| Đứng thở (idle) | Chu kỳ `48 frame`, `scaleY: 1 → 1,03` | Chu kỳ `2,0s` (`60 frame` ở 30 fps) |
| Chớp mắt | Mỗi `60–96 frame` | Mỗi `2,5s – 4,0s` |
| Đổi biểu cảm | **Cắt thẳng**, không nội suy, giữ tối thiểu `8 frame` | Giữ tối thiểu `0,33s` (`10 frame` ở 30 fps) |
| Bóng đổ | Elip `0,8×0,15D`, thu nhỏ khi nhân vật nhảy/lên cao | Tương đương |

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
