# Ảnh nền bối cảnh dự án Tây Du Ký

Hồ sơ riêng của dự án cho skill `scene-background-creator` (khai ở `video-project.json` → `backgrounds.profile`). Skill giữ luật chung (bố cục sân khấu, khuôn prompt, script kiểm tra); file này giữ phong cách và danh mục nền của dự án.

## A. Hồ sơ phong cách

Rút ra từ 19 nền của tập 1. Khi dùng khuôn prompt của skill, điền khối `<PHONG CÁCH>` bằng:

```text
2D storybook illustration for a children's animated series, classic Chinese
fairy-tale style, flat warm colors on aged parchment paper texture,
clean even dark-brown ink outlines, soft rounded shapes, no shading gradients,
swirling auspicious clouds (xiangyun), inspired by Journey to the West
```

### Chi tiết phong cách

| Yếu tố | Quy chuẩn |
|---|---|
| Thể loại | Tranh minh họa truyện 2D, kiểu tranh hoạt hình cổ điển Á Đông, phẳng, không 3D, không ảnh chụp |
| Nét | Viền mực **nâu sẫm** (họ `#3A2418`, cùng tông nét nhân vật chibi), đều, mảnh–vừa, bo tròn. Không viền đen tuyền, không nét bút lông loang |
| Màu | Màu phẳng, tối đa một lớp sáng/tối đơn giản. Tông chủ đạo **giấy cũ ấm**: be, cam đất, vàng nghệ, đỏ son, xanh rêu. Độ ấm (R−B) của nền sáng thường `70–110` |
| Chất liệu | Nền giấy có vân hạt nhẹ trên trời và mặt đất (video còn phủ thêm `PaperGrain`, đừng để vân quá đậm) |
| Mây | Mây cuộn **tường vân** (xoắn ốc ở đầu cụm), màu kem, viền nâu. Là dấu hiệu nhận diện của cả bộ, nền ngoài trời nên có |
| Kiến trúc | Mái cong, ngói, cột đỏ, lan can đá trắng, đèn lồng; nhìn chính diện, phối cảnh một điểm tụ ở giữa |
| Ánh sáng | Không đổ bóng gắt. Hiệu ứng sáng chỉ dạng tia tỏa phẳng (Linh Sơn, Long Cung) hoặc quầng đèn lồng |

### Nền tối (âm phủ, động yêu quái, đêm)
Giữ nguyên nét và chất liệu, chỉ hạ sáng: tím than, xanh đêm, nâu xám; độ sáng toàn ảnh `55–100`. Điểm sáng ấm duy nhất là đèn lồng/đèn đá/lửa để có chỗ cho mắt nhìn. Mặt đất vẫn trống và sáng hơn trời một chút để nhân vật tách nền.


### Biến thể theo nhóm nền

| Nhóm | Cánh gà | Địa điểm chính | Mặt đất | Trời / bảng màu |
|---|---|---|---|---|
| Thiên giới (`thien-dinh`…) | Mái vàng cột đỏ | Điện mái vàng trên biển mây | Sân lát đá be | Be ấm, mây kem dày; vàng nghệ, đỏ son, kem |
| Linh Sơn / Phật | Lan can đá, mây | Tia sáng tỏa, núi/tượng | Bệ đá | Vàng cam, tia sáng phẳng |
| Lò lửa / động lửa | Vách đá, lò đồng | Lò bát quái / miệng động lửa | Nền đá nâu | Cam đỏ, tàn lửa |
| Long Cung | Cột rồng vàng, san hô | Cung điện mái đỏ dưới nước | Cát biển be | Xanh ngọc, tia sáng từ trên, bong bóng |
| Âm phủ / động yêu | Cột gỗ, đèn lồng / vách đá, cây khô | Điện xử án / cửa động | Sàn đá xám / đất nâu | Tối: xanh đêm, tím than; điểm sáng đèn ấm |
| Núi rừng / vườn đào | Cây đào, vách đá, thác | Đình nhỏ, núi xanh | Bãi đất be | Be cam, xanh rêu, hồng đào |
| Đường thỉnh kinh | Nhà gỗ, đèn lồng, cờ | Cổng thành, đường xa | Sân lát đá | Be ấm, xanh núi nhạt |


## B. Danh mục ảnh nền hiện có

19 nền của tập 1, đều `1672×941`, đều đạt `kiem-tra-nen.mjs`. "Số lần nhắc" là số chỗ slug xuất hiện trong `remotion/src/data` và `components` (ước lượng mức dùng). Độ sáng do script đo (0–255).

### 1. Thiên giới

| Slug | Địa điểm (nguyên tác) | Tông | Độ sáng | Số lần nhắc | Ghi chú |
|---|---|---|---|---|---|
| `thien-dinh` | Điện Linh Tiêu, thiên đình | Sáng ấm | 178 | 27 | Điện mái vàng trên biển mây, cột đỏ hai bên |
| `cong-nam-thien-mon` | Nam Thiên Môn (hồi 4) | Sáng ấm | 183 | 16 | Vùng thân hơi rối (14,6%) |
| `ngu-ma-giam` | Ngự Mã Giám, chuồng ngựa trời (hồi 4) | Sáng ấm | 163 | 3 | Vùng thân hơi rối (14,2%) |
| `vuon-ban-dao` | Vườn Bàn Đào (hồi 5) | Sáng ấm | 163 | 7 | Vùng thân hơi rối (13,7%) |
| `cung-dau-suat` | Cung Đâu Suất, lò Bát Quái (hồi 5, 7) | Trung bình, cam | 128 | 15 | Nhóm lửa |

### 2. Phật giới

| Slug | Địa điểm | Tông | Độ sáng | Số lần nhắc | Ghi chú |
|---|---|---|---|---|---|
| `tay-thien-linh-son` | Linh Sơn, Tây Thiên | Sáng ấm | 182 | 28 | |
| `ban-tay-phat` | Bàn tay Như Lai (hồi 7) | Sáng ấm | 186 | 9 | Năm ngón tay vàng giữa mây; vùng thân hơi rối (13,2%) |
| `nam-hai-pho-da` | Nam Hải Phổ Đà, chỗ Quan Âm | Sáng | 160 | 9 | Nhóm trúc |
| `nui-ngu-hanh` | Núi Ngũ Hành, nơi đè Ngộ Không (hồi 7–14) | Sáng ấm | 168 | 6 | |

### 3. Trần gian & đường đi

| Slug | Địa điểm | Tông | Độ sáng | Số lần nhắc | Ghi chú |
|---|---|---|---|---|---|
| `nui-hoa-qua` | Núi Hoa Quả, động Thủy Liêm (hồi 1) | Sáng ấm | 160 | 29 | Thác nước bên phải: nhân vật ở `x ≈ 1560` đứng sát mép nước |
| `dong-ta-nguyet-tam-tinh` | Động Tà Nguyệt Tam Tinh, Bồ Đề Tổ Sư (hồi 1–2) | Sáng ấm | 167 | 11 | |
| `duong-thinh-kinh` | Cổng thành, đường thỉnh kinh | Sáng ấm | 167 | 24 | Hiệu ứng mặc định (bụi đường, lá thu); cũng là nền thẻ chương |
| `nuoc-xa-tri` | Nước Xa Trì (hồi 44–46) | Trung bình | 132 | 2 | |

### 4. Thủy cung, âm phủ, yêu động

| Slug | Địa điểm | Tông | Độ sáng | Số lần nhắc | Ghi chú |
|---|---|---|---|---|---|
| `dong-hai-long-cung` | Đông Hải Long Cung (hồi 3) | Sáng, xanh | 168 | 11 | Độ ấm thấp (24), tia sáng từ trên |
| `am-phu` | Âm phủ, điện Diêm Vương (hồi 3) | **Tối** | 59 | 6 | Đèn lồng là điểm sáng duy nhất |
| `dong-yeu-quai` | Động yêu quái (dùng chung) | Tối vừa | 96 | 15 | |
| `dong-kim-dau` | Động Kim Đâu, núi Kim Đâu (hồi 50–52) | Sáng | 154 | 16 | Trâu xanh, Kim Cương Trác |
| `hoa-van-dong` | Hỏa Vân Động, Hồng Hài Nhi (hồi 40–42) | Trung bình, cam | 147 | 10 | Nhóm lửa |
| `su-da-linh` | Núi Sư Đà (hồi 74–77) | **Tối** tím | 83 | 6 | Thành trên núi, đèn đá |

### 5. Nhóm hiệu ứng môi trường (`EnvironmentEffects.tsx`)

| Nhóm | Nền đang gắn | Hiệu ứng |
|---|---|---|
| Thiên cung | `thien-dinh`, `cong-nam-thien-mon`, `ngu-ma-giam` | Mây trôi, chớp xa khi mood `dramatic`/`dark` |
| Linh Sơn | `tay-thien-linh-son`, `ban-tay-phat` | Hạt sáng vàng, tia sáng |
| Nam Hải | `nam-hai-pho-da` | Lấp lánh mặt biển, sương ven bờ, lá trúc |
| Lửa | `cung-dau-suat`, `hoa-van-dong` | Tàn lửa bay, ánh cam |
| Long Cung | `dong-hai-long-cung` | Tia sáng xuyên nước, bong bóng, cá xa |
| Âm phủ | `am-phu` | Làn khói ngọc, sương sát đất, tro giấy rơi |
| Động yêu | `dong-yeu-quai`, `dong-kim-dau`, `su-da-linh` | Sương mỏng, đốm sáng mờ |
| Núi / vườn đào | `nui-hoa-qua`, `vuon-ban-dao` | Cánh hoa đào rơi |
| Ngũ Hành | `nui-ngu-hanh` | Mây trôi nhanh (500 năm bị đè), tia ấn Phật vàng |
| Tà Nguyệt | `dong-ta-nguyet-tam-tinh` | Hạc trắng bay xa |
| Xa Trì | `nuoc-xa-tri` | Khói hương đàn tế cuộn lên |
| Mặc định | `duong-thinh-kinh` và mọi nền chưa gắn | Bụi đường, lá thu |

Lớp trước nhân vật (`ForegroundAtmosphere`) dùng các cờ `isHeaven`, `isFire`, `isSea`, `isDarkCave`, `isPeach`, `isBamboo`.

### 6. Địa điểm còn thiếu (gợi ý cho các tập sau)

Theo nguyên tác, những nơi hay xuất hiện mà chưa có nền: Trường An / cung vua Đường, sông Lưu Sa (Sa Tăng), Cao Lão Trang (Bát Giới), núi Bạch Hổ (Bạch Cốt Tinh), Hỏa Diệm Sơn (Thiết Phiến), nước Nữ Nhi, chùa Lôi Âm (nội điện). Kiểm tra lại với kịch bản tập mới trước khi tạo.
