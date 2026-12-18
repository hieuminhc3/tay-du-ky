# Quy Chuẩn Đạo Diễn Cảnh Quay & Nhịp Dựng

Tài liệu bổ trợ cho `chibi-character-creator` khi dựng storyboard & video (công cụ dựng nào cũng được), nhằm giữ nhịp kể chuyện sinh động, không đơn điệu, không lặp lại và không lạm dụng chuyển động quá đà.

---

## 1. Quy tắc Nhịp Dựng (Pacing & Sub-beats)

1. **Không giữ 1 khung hình tĩnh quá 6–8 giây:**
   - Mọi đoạn thoại dài `≥ 9 giây` bắt buộc chia thành **2–3 `beats`** theo diễn biến câu chuyện (đổi cỡ cảnh, đổi góc nhìn, đưa nhân vật/đạo cụ mới vào, hoặc chuyển bối cảnh khi câu chuyện đổi địa điểm).
2. **Không lặp cùng 1 bối cảnh quá 2–3 cảnh liên tiếp:**
   - Khi nội dung buộc phải ở cùng 1 địa điểm liên tục, bắt buộc thay đổi **cỡ cảnh** (`wide` → `close-up` → `pull-back`), **bố cục nhân vật**, hoặc chuyển sang **split-screen đối chiếu**.
3. **Đa dạng cỡ cảnh (Shot Size Variety):**
   - Không xếp toàn bộ video ở 1 góc trung bình cố định (`x=620/1300`, `y=950`). Luân phiên ít nhất 4 kiểu khung hình:
     - **Toàn cảnh (Wide / Establishing):** Giới thiệu bối cảnh mới, đội hình 3–4 người hoặc đoàn quân.
     - **Cận cảnh (Close-up 1,24× – 1,35×):** Nhấn câu mỉa mai, đắt giá, phản ứng sững sờ hoặc cảm xúc lắng đọng.
     - **Chia đôi màn hình (Split-Screen):** Đối chiếu quá khứ vs hiện tại, không chống lưng vs có chống lưng, nguyên tác vs bản phim, hoặc callback 2 sự kiện cách xa nhau.
     - **Tạo chiều sâu (Depth Blocking):** Nhân vật đứng trên mây cao (`y` nhỏ, `scale` nhỏ hơn) vs nhân vật tiền cảnh.

---

## 2. Quy tắc Camera, VFX & Đạo Cụ

1. **Camera Rig đồng nhất:**
   - Mọi chuyển động `pan-left`, `pan-right`, `close-up`, `pull-back`, `shake` phải áp lên **container cha bọc cả nền lẫn nhân vật** (nền chỉ lệch parallax tối đa `15%`) để tránh lỗi trượt chân (*foot sliding*).
   - **Hạn chế lạm dụng `shake`:** Chỉ rung ngắn (`~0,8s` tắt dần) tại **đúng mốc frame va chạm (`shakeAt`)**, không rung ngay frame 0 cho mọi cảnh chiến đấu.
2. **Hiệu ứng môi trường nhẹ theo bối cảnh (Ambient VFX):**
   - Trên trời, chốn linh thiêng: mây trôi chậm, hạt bụi sáng vàng.
   - Lò rèn, hang lửa: tàn lửa bay lên, ánh cam nhấp nháy nhẹ.
   - Dưới nước: bong bóng nước & ánh sáng mặt nước.
   - Hang tối, cõi âm, đêm: sương mù mỏng sát đất, đốm sáng mờ.
   - Vườn hoa, rừng mùa thu: cánh hoa, lá rơi thưa.
   - Bảng nhóm hiệu ứng theo từng nền của dự án ghi trong hồ sơ nền (`backgrounds.profile`).
3. **Hiệu ứng biểu cảm & đạo cụ kể chuyện:**
   - Dùng icon comic tiết chế (`!`, `?`, mồ hôi, tức giận `#`, nước mắt, sao choáng, mắt bốc lửa, sóng đau đầu) thay vì phóng đại góc xoay/nhảy của thân chibi.
   - Với bảo bối/vật phẩm đóng vai trò cốt truyện (bảo vật, lá thư, chiếc chìa khóa, tấm bản đồ...), vẽ prop vector cùng màu viền nhân vật của dự án (`characters.outline`, ví dụ `#3A2418`) để animate độc lập đúng khoảnh khắc lời đọc nhắc tới.
4. **Overlay kể chuyện gọn mắt:**
   - Chỉ bật overlay ở các điểm neo cấu trúc (câu hỏi trung tâm, đếm số lần, callback, bảng liệt kê, 3 luận điểm, so sánh truyện vs phim, outro).
   - Đặt ở dải trên cùng (`top: 46–64px`), nhỏ gọn, không che mặt nhân vật bên dưới; dùng `activeRow` / `activeIndex` để sáng dần từng mục theo tiến độ lời đọc.

---

## 3. Kiểm Tra Trước Khi Chốt Storyboard

- [ ] Toàn bộ nhân vật đã tạo trong thư mục nhân vật (`dirs.characters`) có vai trong kịch bản đều đã được sử dụng đúng cảnh?
- [ ] Các biến thể theo mốc thời gian (phụ kiện chưa có, vũ khí bị tước…, ghi trong hồ sơ dự án) đã đúng kịch bản chưa?
- [ ] Có cảnh nào dài `≥ 10s` mà chưa có `beats` không?
- [ ] Có hành động nào gán sai sắc thái (ví dụ đang hoảng/sợ/trốn mà gán `bounce`) không?
- [ ] Đã render still kiểm tra các cảnh đại diện (wide, close-up, split-screen, overlay, prop)?
