# Quy chuẩn tỉ lệ, nét, màu và biểu cảm

Mọi thông số dưới đây tính theo **D = đường kính đầu**.
- Khổ chuẩn: `D = 193px`; dự án chọn hệ số xuất `k` ở `characters.exportScale` (mặc định `2`, tức `D = 386px`)
- Xuất gấp `k` lần: nhân toàn bộ giá trị `px` với `k`.

---

## 1. Tỉ lệ khung nhân vật

| Hạng mục | Quy tắc chuẩn theo `D` |
|---|---|
| Đầu | Hình tròn `Ø = 1D` |
| Thân | Hình "viên đạn", không có chân: cao `1,17D`, rộng `0,63–0,70D` ở trên, `0,78–0,93D` ở đáy. Bo góc trên `~0,09D`, góc dưới `~0,12D` |
| Tổng chiều cao | `~2,1D` (tỉ lệ khoảng 2 đầu) |
| Đầu so với thân | Đầu đè lên mép trên thân `0,06D`, tâm đầu lệch phải `+0,15D` so với tâm thân |
| Gấu áo | Dải màu tối cao `~0,22D` ở đáy thân |
| Thắt lưng | Dày `~0,14D`, nằm khoảng `45–55%` chiều cao thân |
| Nhiều nhân vật đứng cạnh nhau | Tâm cách tâm `2,7D`, đặt trên cùng một đường đất |

---

## 2. Nét vẽ, làm mượt và bảng màu

- **Màu viền:** theo `characters.outline` trong `video-project.json` của dự án (mặc định mực nâu ấm `#3A2418`, `WARM_INK_HEX` trong `chibi-engine.mjs`). `render-cast.mjs` luôn ghi màu này vào `palette.outline`. Validator còn chấp nhận các màu mực cũ `#4D3B2E`, `#433327`, `#2B1D14`, `#060503`
- **Độ dày viền:**
  - Đầu và thân: `~0,031D`
  - Mắt và mày: `~0,035D`
  - Chi tiết bên trong: mảnh hơn viền ngoài (`< 0,031D`)
- **Làm mượt & dựng viền:**
  - Vẽ từng mảng màu thành mask, bo tròn mọi góc nhọn bằng làm mượt mask (Gaussian `~0,011D`) trước khi tạo viền.
  - Mép lông, tóc, râu dùng sóng thưa kiểu vỏ sò, **không** dùng răng cưa dày.
  - Tạo viền bằng cách nới rộng mask (`distance transform`).
  - Khử răng cưa bằng supersample `≥ 3×3`.
- **Màu sắc mặc định:**
  - Da người mặc định: `#fde4dc`
  - Màu áo: phẳng, không đổ bóng phức tạp, tối đa 1 mảng sáng/tối đơn giản.
  - Tổng số màu chủ đạo mỗi nhân vật: `3–6` màu.
  - Nền `sheet.png`: kem nhạt `#f7f6f1`, kẻ ô mờ `#ecebe6`.

---

## 3. Mặt, cơ thể và đạo cụ

- **Hướng mặt (3/4 sang phải):**
  - Tâm mặt lệch `+0,125D` theo trục X so với tâm đầu.
  - Đường mắt nằm ngang tâm đầu (trục Y đi qua tâm đầu).
- **Không vẽ miệng ở trạng thái mặc định (`binh-thuong`, `nham`):**
  - Toàn bộ trạng thái tĩnh/đứng nghe thể hiện cảm xúc qua mắt, mày và má hồng.
  - **Lớp miệng tùy chọn (Phương án A):** Tách riêng thành bộ lớp `layers/mieng-*.png` (mặc định tắt trong `meta.json`), chỉ bật khi nhân vật thoại hoặc nhấn cảm xúc (`vui`, `gian`, `buon`, `ngac-nhien`, `noi`).
  - **Vị trí & nét miệng chuẩn:** căn theo `faceCx`, cao độ `y = eyeY + 0,14D`, nét dày `~0,025D` màu viền `#3A2418`, bề ngang gọn `0,09–0,13D`:
    - `mieng-cuoi.png`: cung nhỏ `◡` (`0,12×0,04D`).
    - `mieng-gian.png`: cung ngược gắt (`0,10×0,035D`).
    - `mieng-buon.png`: cung ngược mềm (`0,10×0,035D`).
    - `mieng-ngac-nhien.png`: oval `o` nhỏ (`0,06×0,08D`).
    - `mieng-noi.png`: oval mở (`0,09×0,07D`, tô hồng đất `#c26058` (`colors.mouthFill`), có chấm lưỡi sáng hơn, viền `#3A2418`) cho thoại.
  - **Ngoại lệ theo tạo hình:**
    - *Nhân vật có râu:* đặt miệng gọn hơn (`0,85×`) ngay phía trên mép râu (`y = eyeY + 0,13D`).
    - *Nhân vật có mõm/mũi thú:* đặt miệng nhỏ sát dưới mõm (`y = eyeY + 0,25D`), giữ tắt mặc định.
    - *Nhân vật có mỏ chim (`dai-bang`):* không vẽ miệng người; lớp `mieng-*.png` thể hiện trạng thái mỏ há (`mo-ha`) đặt trùng vị trí mỏ.
- **Không vẽ cánh tay:**
  - Bàn tay chỉ xuất hiện khi nhân vật thao tác (cầm, chỉ, dùng đồ).
  - Bàn tay là khối tròn kiểu "tay tròn không ngón" `Ø ~0,28D`, không có ngón hay vạch chia ngón, đặt đè lên trước cán đạo cụ.
  - Tọa độ tâm bàn tay: `x = tâm đầu + 0,5D`, `y` ở khoảng giữa chiều cao thân.
- **Tóc, râu, lông, bờm:**
  - Ôm theo viền đầu, viền ngoài trùng với vòng đầu (`Ø 1D`).
- **Đạo cụ dài (gậy, thương, tích trượng...):**
  - Nghiêng `~12°`, đầu trên ngả sang phải.
  - Cán đi qua tâm bàn tay, đầu dưới chạm đất, độ dày cán `~0,1D`.

---

## 4. Bảng 6 biểu cảm (nhân vật dạng người)

| # | Slug lớp | Tên biểu cảm | Mắt | Mày |
|---|---|---|---|---|
| 1 | `binh-thuong` | Bình thường | Oval đen `0,12×0,15D`, có chấm sáng trắng; hai mắt cách `0,31D` | Cung `⌒`, cao hơn mắt `0,15D` |
| 2 | `vui` | Vui | Cung `^` `0,23×0,07D`; hai mắt cách `0,38D`; má hồng `0,15×0,08D` | Cung `⌒` |
| 3 | `gian` | Giận | Như bình thường | Vạch xếch, đầu trong thấp hơn đầu ngoài `0,06D` |
| 4 | `buon` | Buồn | Oval thấp hơn bình thường | Vạch ngược, đầu trong cao hơn đầu ngoài `0,05D` |
| 5 | `ngac-nhien` | Ngạc nhiên | Oval to `0,13×0,17D` | Nhướng cao, cách mắt `0,23D` |
| 6 | `nham` | Nhắm / thanh thản | Cung `‿` `0,23×0,05D` | Cung `⌒` |

### Quy tắc cho nhân vật không phải dạng người
- Tự chọn hình dạng mắt/mày phù hợp đặc trưng loài (yêu quái, linh thú, thần thú), nhưng **vẫn giữ nguyên tắc không vẽ miệng**.
- Các đặc điểm nhận diện cố định quanh mặt (vòng quanh mắt khỉ, râu hổ/trâu, vằn, vương miện...) **giữ nguyên ở cả 6 biểu cảm**.
