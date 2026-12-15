# Âm thanh video

Toàn bộ nhạc nền và tiếng động trong thư mục này được **tạo bằng code** (tổng hợp sóng âm bằng numpy),
không lấy mẫu từ bất kỳ bản ghi hay thư viện nào. Kênh sở hữu toàn bộ, dùng trên YouTube không cần ghi nguồn
và không bị Content ID.

- `nhac/`: 4 bản nhạc nền ngũ cung, lặp được
  - `hung-trang.mp3`: trống taiko + đàn tranh, cho đoạn đánh nhau, đại náo
  - `phieu-luu.mp3`: vui, nhẹ, cho đoạn kể chuyện, đường thỉnh kinh
  - `cang-thang.mp3`: trầm, hồi hộp, cho các trận cầu cứu, yêu quái
  - `tram-lang.mp3`: chậm, suy ngẫm, cho đoạn lý luận và kết
- `sfx/`: tiếng động (keng, vèo, bụp, bùm, sấm, lửa, mưa, cồng, trống...)
- `tao-am-thanh/`: script tạo lại. Chạy `python3 tieng-dong.py ../sfx` và `python3 nhac.py ../nhac-wav`
  (cần numpy), rồi đổi wav sang mp3 bằng ffmpeg.

Muốn thay bằng nhạc khác thì chỉ cần giữ tên file, ví dụ nhạc từ YouTube Audio Library
(studio.youtube.com, mục Thư viện âm thanh) chọn loại "Không yêu cầu ghi nguồn".
