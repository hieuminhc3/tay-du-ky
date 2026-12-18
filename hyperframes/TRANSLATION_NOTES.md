# Ghi chú chuyển đổi Remotion → HyperFrames

Sinh tự động bởi `scripts/build.mjs`. Danh sách dưới đây là những phần **chưa chuyển** hoặc mới chuyển gần đúng, cập nhật mỗi lần sinh.

- Hiệu ứng môi trường (EnvironmentEffects) và tia sáng va chạm chưa chuyển.
- Hành động nhân vật chưa chuyển (tạm diễn như đứng yên): attack, bounce, cower, cry, defeat, faint, flee, fly, hit, pain.
- Overlay chữ (backing-table) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (novel-vs-film) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (outro-card) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (source-book) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (three-losses) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (three-reasons) chưa chuyển: tạm hiện nền mờ.
- Overlay chữ (title-card) chưa chuyển: tạm hiện nền mờ.
- Phần 1 (cold open, Opening.tsx): đã chuyển camera và tiếng; tư thế riêng của nhân vật chưa chuyển.
- Thẻ chương mới là bản đơn giản (nền, tiêu đề, triện); hoạ tiết vẽ tay của ChapterTemplates chưa chuyển.
- Đoạn 4 (người kể chào kênh, NarratorIntro) chưa chuyển: tạm dựng từ storyboard.
- Đạo cụ, hào quang, hiệu ứng phép (Effects/Magic/HaloEffects/ChapterVisuals) chưa chuyển.

## Đã chuyển

- Trục thời gian: 88 cảnh và 7 thẻ chương, đúng từng khung với bản Remotion (25009 khung = 833.6333 giây).
- Hoà tan chéo 8 khung giữa các cảnh đổi nền / overlay / chia đôi.
- Toàn bộ âm thanh: 88 đoạn giọng đọc, nhạc nền theo đoạn (lặp, fade, hạ nhạc cuối cold open) bằng đường âm lượng `data-automation`, 371 tiếng động đúng khung.
- Camera: đủ các kiểu (ken-burns, pan, close-up, pull-back, push-in, low-angle, cận cảnh khi khóc, dí sát khi va chạm), nén thành tween GSAP.
- Nhân vật: đủ lớp theo meta.json, đúng điểm xoay; vào cảnh (spring), di chuyển, thở, đung đưa tay, chớp mắt, biểu cảm theo cue, khẩu hình theo giọng đọc thật.
- Chia đôi màn hình: hai khung, nền, nhân vật, nhãn.
