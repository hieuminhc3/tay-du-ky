# Quy trình làm một video Tây Du Ký (kênh Coder Kể Chuyện)

Tài liệu này gom toàn bộ cách dự án đang làm video thành một quy trình đi từ ý tưởng tới lúc đăng YouTube. Nó dựa trên tập đầu tiên, *Tôn Ngộ Không yếu đi thật, hay có lý do khác?*: 88 đoạn lời đọc, 9 phần, 41 nhân vật, 19 bối cảnh, dài 13:53.

Lệnh `npm run ...` chạy trong `remotion/`. Lệnh `node .agents/...` chạy ở thư mục gốc.

---

## 0. Bức tranh tổng thể

```text
 Ý tưởng + nghiên cứu nguyên tác
        │
        ▼
 1. Kịch bản  kich-ban/<tap>.md  ──────────────┐  (mỗi đoạn văn = 1 cảnh; mỗi câu = 1 file MP3)
        │  npm run danh-sach-cau               │
        ▼                                      │
 2. Giọng đọc giong-doc/cau/<đoạn>-<câu>.mp3   │
    └─ tự ghép thành giong-doc/<đoạn>.mp3      │
    └─ chỉnh nhịp: kich-ban/nhip-giong-doc.json│
        │                                      │
 3. Tài sản hình & tiếng (làm song song)       │
    ├─ nhan-vat/<slug>/   (vẽ bằng code)       │
    ├─ boi-canh/<slug>.png (AI, theo prompt)   │
    └─ am-thanh/nhac, sfx (tổng hợp bằng code) │
        │                                      ▼
 4. npm run sync:manifest  → audio-manifest.json, audio-envelopes.json, characters-meta.json
        │
        ▼
 5. Storyboard   storyboard.ts → storyboard-nang-cap.ts → chapter-direction.ts
    + thẻ chương (chapters.ts) + nhạc nền (MusicBed.tsx)
        │
        ▼
 6. Kiểm tra: Studio, typecheck, still, test, bản thử theo khung
        │
        ▼
 7. Render: npm run render:smart  → remotion/out/<tap>.mp4
        │
        ▼
 8. Đóng gói YouTube: youtube/<tap>/ (tiêu đề, mô tả + mốc chương, 3–4 thumbnail)
```

Nguyên tắc chung trong toàn dự án:

- Tên file, thư mục dùng `kebab-case` tiếng Việt không dấu. Không thêm `-v2`, `_final`, `_new`; sửa thì ghi đè đúng file cũ.
- Thời gian video do lời đọc quyết định. Hình chạy theo tiếng, không làm ngược lại.
- Chỉ render video khi thật sự cần, vì lần đầu mất khoảng 1 giờ.

---

## 1. Chuẩn bị máy (làm một lần)

| Công cụ | Dùng cho | Kiểm tra |
| --- | --- | --- |
| Node.js (máy đang dùng v26) | Remotion, vẽ nhân vật, mọi script | `node -v` |
| FFmpeg bản *full* có `rubberband`, nằm trong PATH | `sync:manifest` đọc thời lượng MP3; chỉnh nhịp giọng | `ffmpeg -filters` có dòng `rubberband` |
| Python 3 + NumPy | Chỉ khi tạo lại nhạc/SFX | `python -c "import numpy"` |

```powershell
cd remotion
npm install
```

`npm install` tự chạy `link-assets.mjs`, tạo liên kết `remotion/public/{boi-canh,giong-doc,am-thanh,nhan-vat}` trỏ về thư mục gốc. Không chép tài sản vào `remotion/public/`.

Lưu ý: bước render dùng FFmpeg đi kèm Remotion. Còn `sync:manifest` và `chinh-nhip-giong-doc.mjs` gọi `ffmpeg`/`ffprobe` của hệ thống, nên vẫn phải cài FFmpeg riêng.

---

## 2. Giai đoạn 1: Ý tưởng và nghiên cứu

1. **Chọn một câu hỏi trung tâm** mà người xem phim 1986 hay thắc mắc. Cả video chỉ trả lời câu hỏi đó. Ví dụ tập 1: *"Tôn Ngộ Không yếu đi thật, hay có lý do khác?"*
2. **Kể theo nguyên tác 100 hồi của Ngô Thừa Ân.** Chỗ nào truyện khác phim thì để dành một phần riêng gần cuối.
3. **Lập bảng tham chiếu hồi** cho từng tích truyện. Bảng này về sau thành phần *Phụ lục cho người dựng* trong kịch bản.
4. **Lên danh sách nhân vật và địa điểm** cần có. So với `nhan-vat/` và `boi-canh/` để biết phải làm thêm gì (xem giai đoạn 4).
5. Có thể dùng thêm vidIQ để xem nhu cầu tìm kiếm của chủ đề và chấm điểm tiêu đề trước khi viết.

Đầu ra: dàn ý 7–9 phần, mỗi phần có thời lượng dự kiến.

---

## 3. Giai đoạn 2: Viết kịch bản

File: `kich-ban/<slug-tap>.md`. `build-manifest.mjs` đọc file này theo đúng các quy tắc dưới đây, nên phải viết đúng định dạng.

### 3.1. Định dạng máy đọc được

| Viết trong kịch bản | Máy hiểu là |
| --- | --- |
| `# Tiêu đề` | Bỏ qua |
| Dòng bắt đầu bằng `*` (in nghiêng, không phải `**`) | Ghi chú, bỏ qua |
| `---` | Bỏ qua |
| `## 3. Tên phần (~4 phút)` | Bắt đầu phần mới. Số thứ tự và `(~…)` bị cắt khỏi tên |
| Một đoạn văn (một dòng không trống) | **Một đoạn lời đọc = một cảnh**, đánh số từ 1 theo thứ tự. Mỗi câu trong đoạn thu thành một file `giong-doc/cau/<đoạn>-<câu>.mp3` (mục 4.1) |
| `**chữ đậm**` trong đoạn | Vẫn đọc. Dấu `**` bị bỏ khi hiển thị |
| `[Hồi 6]` hay ghi chú bất kỳ trong ngoặc vuông, đứng riêng một dòng | Gắn vào đoạn **ngay trước** làm trích dẫn. Sau đoạn đó nghỉ 0,6 giây |
| `[Dừng 1 nhịp]`, `[Dừng 2 nhịp]`, `[Nghỉ 1.5s]`, `[Dừng 0,8 giây]` | Thêm khoảng nghỉ sau đoạn trước (1 nhịp = 1,2 giây) |
| `## Phụ lục…` | Từ đây trở đi máy không đọc nữa |

Hệ quả cần nhớ:

- **Đổi cách chia đoạn hay chia câu là đổi tên file MP3** và toàn bộ storyboard (vì storyboard gắn với số đoạn). Chốt kịch bản trước khi thu giọng.
- Ghi chú dựng hình phải đứng riêng một dòng trong `[...]`. Nếu viết lẫn vào giữa đoạn văn, nó sẽ bị đọc thành tiếng.

### 3.2. Giọng văn của kênh

- Xưng "tôi", gọi người xem là "các bác". Mở đầu bằng cảnh gây tò mò, rồi mới chào: *"Xin chào các bác, lại là tôi, Coder Kể Chuyện đây."*
- Giải thích từ Hán Việt ngay sau khi nói (*"chiêu an nghĩa là…"*).
- So sánh với đời thường, công sở (*"nhân viên bộ phận chuồng ngựa, không có trong sơ đồ tổ chức"*).
- Gài chi tiết để gọi lại sau (*"Các bác nhớ kỹ cái vòng Kim Cương Trác này giúp tôi"*), rồi trả ở phần sau.
- Câu chốt ngắn, đứng riêng một đoạn (*"Ba lần."*). Máy tự cho nghỉ dài hơn quanh đoạn ≤ 12 chữ.
- Câu hỏi cho người xem đứng cuối đoạn, kết thúc bằng `?`. Máy tự cho nghỉ 0,9 giây để người xem kịp nghĩ.
- Ý kiến riêng đánh dấu bằng *"theo tôi thấy"*. Tách bạch với điều nguyên tác viết.

### 3.3. Cấu trúc đã dùng ở tập 1

| Phần | Vai trò | Thời lượng thật |
| --- | --- | --- |
| 1. Cold open | Cảnh gây sốc, chưa giải thích | ~26 giây |
| 2. Nguồn và câu hỏi trung tâm | Nói nguồn, nêu câu hỏi, chào kênh | ~40 giây |
| 3–6. Thân bài | Dẫn chứng theo thời gian, có callback | ~9 phút |
| 7. Trả lời câu hỏi | 3 luận điểm | ~2,5 phút |
| 8. Nguyên tác và phim | Khác biệt truyện và phim | ~1 phút |
| 9. Kết | Câu hỏi mở cho bình luận, mồi tập sau, xin đăng ký | ~45 giây |

Ước lượng thời lượng: **khoảng 3.000 chữ ra khoảng 14 phút** (kể cả nghỉ và thẻ chương). Dòng đầu kịch bản tập 1 ghi "18–20 phút" là ước đoán cũ, thực tế chỉ 13:53.

### 3.4. Phụ lục cho người dựng

Cuối kịch bản luôn có `## Phụ lục cho người dựng (không đọc)` gồm bảng tham chiếu hồi và gợi ý hình ảnh (overlay, split-screen, callback). Đây là đầu vào trực tiếp cho storyboard.

---

## 4. Giai đoạn 3: Giọng đọc

### 4.1. Thu giọng theo từng câu (mỗi câu một file MP3)

Từ tập sau, giọng đọc **gửi theo từng câu**, mỗi câu một file MP3. Máy tự ghép các câu lại thành đoạn, nên storyboard vẫn gắn với số đoạn như cũ.

**Bước 1: lấy danh sách câu và tên file.** Chạy sau khi đã chốt kịch bản:

```powershell
npm run danh-sach-cau
```

Lệnh in ra từng câu kèm tên file, và ghi `kich-ban/danh-sach-cau.tsv` (mở bằng Excel được) với các cột: `file`, `phan`, `doan`, `cau`, `loi_doc`. Ví dụ:

```text
8-1.mp3    Bởi vì nếu chỉ xem phim, các bác sẽ thấy một chuyện rất vô lý.
8-2.mp3    Lúc trẻ thì đánh cả trời.
8-3.mp3    Lúc đi làm thì gặp con gấu đen cũng phải về gọi người.
```

Tên file là `<số đoạn>-<số câu>.mp3`. Câu được tách sau dấu `.` `?` `!` `…` khi theo sau là khoảng trắng. Tập 1 có 240 câu trong 88 đoạn.

**Bước 2: thu từng câu**, lưu vào `giong-doc/cau/` đúng tên ở cột `file`.

- Đọc đúng chữ trong cột `loi_doc`. Muốn đổi câu chữ thì sửa kịch bản rồi chạy lại `danh-sach-cau`, vì sửa kịch bản có thể làm đổi số câu.
- Dùng một giọng, một tốc độ cho cả tập. Dự án hiện chưa ghi lại công cụ đã dùng để tạo giọng. Nên ghi tên công cụ và giọng vào đây để các tập sau đồng đều.
- Khoảng lặng đầu và cuối file không cần cắt tay. Máy tự cắt phần nhỏ hơn −50 dB.

**Bước 3: ghép.** Chạy `npm run sync:manifest` như thường lệ. Lệnh này tự làm trước các việc sau:

- Đoạn nào có đủ file câu thì ghép thành `giong-doc/<số đoạn>.mp3`. Giữa hai câu chèn lặng **0,35 giây**, sau câu hỏi chèn **0,5 giây** (sửa trong `GAP` ở `remotion/scripts/ghep-cau.mjs`).
- Chỉ ghép lại đoạn có file câu thay đổi. Mã kiểm tra được lưu ở `giong-doc/cau/.da-ghep.json`.
- Đoạn **thiếu câu**, hoặc có file câu không khớp câu nào trong kịch bản, thì dừng lại và báo rõ tên file.
- Đoạn không có file câu nào thì giữ nguyên `giong-doc/<số đoạn>.mp3` cũ. Tập 1 vẫn chạy như trước.

Muốn chỉ ghép mà chưa đồng bộ thì chạy `npm run ghep-cau`.

Thu lại một câu: thay đúng file đó trong `giong-doc/cau/`, rồi chạy `npm run sync:manifest`. Chỉ đoạn chứa câu đó được ghép lại và render lại.

### 4.2. Chỉnh nhịp mà không phải thu lại

Khi nghe thấy đoạn đọc vội hoặc câu hỏi không có nhịp treo, ghi vào `kich-ban/nhip-giong-doc.json`:

```json
{ "so": 16, "chen": [{ "tai": 1.45, "them": 0.45 }], "ly_do": "Hỏi rồi trả lời ngay" },
{ "so": 54, "tempo": 0.85, "ly_do": "Đọc rất vội (5,9 âm tiết/giây)" }
```

- `tempo < 1`: đọc chậm lại, giữ cao độ.
- `chen`: chèn lặng `them` giây tại giây `tai`. Chọn `tai` đúng chỗ nghỉ sẵn có trong file.
- Mốc tham khảo: trên **khoảng 5,5 âm tiết/giây** là nghe vội. Thường dùng tempo 0,85–0,93.

```powershell
node scripts/chinh-nhip-giong-doc.mjs            # ghi bản nghe thử ra giong-doc-thu/
node scripts/chinh-nhip-giong-doc.mjs --ap-dung  # sao lưu gốc vào .ban-sao/giong-doc-goc/ rồi thay vào giong-doc/
```

Script luôn đọc từ bản gốc đã sao lưu, nên chạy lại nhiều lần không bị chỉnh chồng. Sau khi áp dụng, chạy lại `npm run sync:manifest`.

Khi thu theo câu, cách chỉnh nhịp dễ hơn thường là thu lại đúng câu đọc vội. `nhip-giong-doc.json` vẫn dùng được trên file đoạn đã ghép. Nếu một đoạn được ghép lại vì có câu thay đổi, bản sao lưu cũ của đoạn đó bị xóa và máy nhắc chạy lại `--ap-dung`.

---

## 5. Giai đoạn 4: Tài sản hình và tiếng

Ba việc này làm song song với giai đoạn 3.

### 5.1. Nhân vật chibi (vẽ bằng code)

Quy chuẩn nằm trong skill `.agents/skills/chibi-character-creator/`: tỉ lệ theo đường kính đầu D, nét viền mực nâu `#3A2418`, không miệng ở sheet, 6 biểu cảm, tách lớp. Phần riêng của dự án nằm ngoài skill, trong `ve-nhan-vat/`: danh sách nhân vật đã thống nhất (`danh-sach-nhan-vat.md`), hồ sơ người kể chuyện (`nguoi-ke-chuyen.md`, ngoại lệ có miệng, kính, tay) và code vẽ riêng từng nhân vật (`nhom-chinh.mjs`, `nhom-phu.mjs`, `trang-phuc.mjs`). Cấu hình dự án (thư mục, tỉ lệ xuất, màu viền, sân khấu) ở `video-project.json`.

```powershell
# Tạo khung cho nhân vật mới
node .agents/skills/chibi-character-creator/scripts/character-pack.mjs init <slug> --name "<Tên>" --role "<Vai trò>"
# Vẽ lại sheet + layers (một nhân vật hoặc tất cả)
node .agents/skills/chibi-character-creator/scripts/render-cast.mjs --all
# Kiểm tra cấu trúc
node .agents/skills/chibi-character-creator/scripts/character-pack.mjs validate --all
```

Sau đó mở `nhan-vat/<slug>/sheet.png` xem bằng mắt. Thêm slug mới vào `CharacterSlug` trong `remotion/src/types.ts`.

Chi tiết theo nguyên tác cần giữ: Ngộ Không **chưa đội vòng Kim Cô trước hồi 14** (dùng `hideHeadband: true`), và mất gậy khi bị Kim Cương Trác hút (`hideProp`).

### 5.2. Bối cảnh (tranh nền)

Quy chuẩn nằm trong skill `.agents/skills/scene-background-creator/`: phong cách, bố cục sân khấu, khuôn prompt (`references/style-and-prompt.md`). Phong cách riêng của Tây Du Ký và danh mục 19 nền hiện có nằm trong dự án, ở `boi-canh/README.md`.

- Tạo bằng AI sinh ảnh theo khuôn prompt của skill. Bắt buộc: hai cánh gà, chân trời ở ~62% chiều cao, **35–40% dưới là đất trống phẳng** (nhân vật đứng ở y ≈ 950/1080).
- Ảnh cũ là 1672×941. Ảnh mới 16:9, nên từ 1920×1080 trở lên.
- Kiểm tra trước khi nhận (xuất cả ảnh phủ bóng nhân vật để xem):

```powershell
node .agents/skills/scene-background-creator/scripts/kiem-tra-nen.mjs <anh.png> --preview <thu-muc-nhap>
```

- Lưu `boi-canh/<slug>.png`, thêm slug vào `BackgroundSlug` trong `remotion/src/types.ts`, gắn nhóm hiệu ứng trong `EnvironmentEffects.tsx`.
- Mỗi địa điểm lớn trong truyện nên có nền riêng, để tránh một nền lặp quá 2–3 cảnh liền.

### 5.3. Nhạc nền và tiếng động

Toàn bộ do code tổng hợp, kênh sở hữu, không dính Content ID (xem `am-thanh/README.md`).

```powershell
cd ..\am-thanh\tao-am-thanh
python tieng-dong.py ../sfx
python nhac.py ../nhac-wav
# rồi đổi wav → mp3 bằng ffmpeg, giữ nguyên tên file trong am-thanh/nhac/
```

Có 4 bản nhạc theo không khí: `hung-trang` (đánh nhau), `phieu-luu` (kể chuyện), `cang-thang` (hồi hộp), `tram-lang` (suy ngẫm, kết). Muốn thay bằng nhạc khác thì giữ đúng tên file.

---

## 6. Giai đoạn 5: Đồng bộ dữ liệu

```powershell
npm run sync:manifest
```

Chạy lại **mỗi khi** đổi kịch bản, giọng đọc hoặc nhân vật. Lệnh này sinh ra:

| File | Nội dung |
| --- | --- |
| `src/data/audio-manifest.json` | Mỗi đoạn: chữ, phần, trích dẫn, thời lượng, khung bắt đầu, khoảng nghỉ |
| `src/data/audio-envelopes.json` | Độ lớn giọng từng khung (0–9), dùng cho khẩu hình và gật đầu |
| `src/data/characters-meta.json` | Gộp `meta.json` + tên + bảng màu của 41 nhân vật |

Khoảng nghỉ sau mỗi đoạn lấy giá trị **lớn nhất** trong các luật đang khớp:

| Tình huống | Nghỉ |
| --- | --- |
| Chuyển đoạn thường | 0,5 s |
| Hết một tích truyện (đoạn có `[Hồi …]`) | 0,6 s |
| Trước/sau câu chốt ≤ 12 chữ | 0,7 s |
| Câu hỏi kết bằng `?` | 0,9 s |
| Hết một phần | 1,2 s |
| `[Dừng n nhịp]` | n × 1,2 s |
| Cuối video | 1,5 s |

Ngoài ra, mỗi phần từ 3 trở đi có một thẻ chương 3 giây chèn trước, không đè lên lời.

Muốn thử mà không ghi đè dữ liệu thật:

```powershell
$env:REMOTION_MANIFEST_DIR = "..\.ban-sao\manifest-thu"; node scripts/build-manifest.mjs; Remove-Item Env:REMOTION_MANIFEST_DIR
```

---

## 7. Giai đoạn 6: Storyboard và dựng cảnh

Mỗi đoạn lời đọc có một cảnh. Cảnh cuối cùng được ghép qua 3 lớp, theo thứ tự trong `getSceneDirection()`:

1. **`src/data/storyboard.ts`**: cảnh gốc cho đủ N đoạn. Thiếu một số là báo lỗi `Missing storyboard segment`.
2. **`src/data/storyboard-nang-cap.ts`**: bản nâng cấp cho các cảnh quan trọng (cold open, khoảnh khắc phép thuật). Mỗi mục là một hàm nhận cảnh gốc và trả cảnh mới, nên cảnh gốc vẫn còn để so sánh.
3. **`src/data/chapter-direction.ts`**: tinh chỉnh vị trí, va chạm cho từng đoạn từ đoạn 5 trở đi.

### 7.1. Một cảnh gồm gì

```ts
12: {
  background: 'thien-dinh',          // BackgroundSlug
  camera: 'close-up',                // ken-burns-in/out, pan-left/right, push-in, pull-back, low-angle, shake, static
  cameraFocus: { x: 900, y: 600, zoom: 1.3, shakeAt: 42 },
  mood: 'warm',                      // neutral, dramatic, warm, dark, golden
  actors: [actor('ton-ngo-khong', 700, { expression: 'gian', action: 'attack', vfx: 'anger' })],
  props: [{ type: 'kim-cuong-trac', ... }],
  overlay: { type: 'three-losses', ... },
  splitScreen: { ... },              // đối chiếu hai cảnh
  beats: [{ at: 0 }, { at: atWord(12, 'Kim Cương Trác'), camera: 'shake' }],
}
```

Bộ từ vựng đầy đủ (hành động, biểu cảm, VFX, đạo cụ, overlay) nằm trong `src/types.ts`. Một số loại hay dùng:

- **Hành động:** idle, talk, attack, guard, hit, defeat, fly, walk, flee, cower, cry, laugh, bow, faint…
- **VFX cảm xúc:** alert, question, sweat, anger, tear, dizzy, fire-eyes, headache, các loại hào quang.
- **Đạo cụ kể chuyện:** kim-cuong-trac, can-dau-van, so-sinh-tu, kim-co-hat, ao-ca-sa, nhu-y-bong, buddha-palm, bat-quai-lo, tam-muoi-fire…
- **Overlay cấu trúc:** title-card, three-losses, backing-table, three-reasons, novel-vs-film, outro-card.

`atWord(số đoạn, 'cụm từ')` đặt beat đúng lúc lời đọc nói tới cụm từ đó. Dùng hàm này thay cho phần trăm đoán mò.

### 7.2. Quy tắc dựng (tóm tắt `references/scene-directing.md`)

- Không để một khung hình đứng yên quá 6–8 giây. Đoạn dài ≥ 9 giây phải có 2–3 `beats`.
- Không dùng cùng một nền quá 2–3 cảnh liền. Nếu bắt buộc thì đổi cỡ cảnh, bố cục, hoặc dùng split-screen.
- Luân phiên ít nhất 4 kiểu khung: toàn cảnh, cận cảnh (zoom 1,24–1,35), split-screen, chiều sâu (nhân vật trên mây nhỏ hơn).
- Rung màn hình chỉ ở đúng khung va chạm (`shakeAt`), ngắn khoảng 0,8 giây.
- Biểu cảm dùng icon comic tiết chế, không xoay hay nhảy thân chibi quá đà. Không gán `bounce` cho cảnh đang sợ hay chạy trốn.
- Overlay chỉ bật ở các điểm neo: câu hỏi trung tâm, đếm số lần, callback, bảng so sánh, luận điểm, outro. Đặt ở dải trên, không che mặt nhân vật.
- Callback thì dùng split-screen đặt hai cảnh cách xa nhau cạnh nhau.

### 7.3. Các phần cấu hình riêng theo tập

| File | Phải chỉnh |
| --- | --- |
| `src/data/chapters.ts` → `CHAPTER_CARDS` | Thẻ chương cho từng phần: kicker, tiêu đề, phụ đề, triện chữ Hán, nền, motif |
| `src/components/MusicBed.tsx` → `RANGES` | Bản nhạc cho từng khoảng đoạn, theo không khí |
| `src/components/NarratorIntro.tsx` | Đoạn chào kênh (tập 1 là đoạn 4, nối sang đoạn 5) |
| `src/components/Opening.tsx` | Dàn dựng riêng cho phần 1 (cold open) |
| `scripts/chapter-plan.mjs` → `cardCast` | Nhân vật xuất hiện trên từng motif thẻ chương (để cache render biết) |

Khi cảnh đổi nền, overlay hoặc split-screen, video tự hòa tan chéo 8 khung.

---

## 8. Giai đoạn 7: Kiểm tra trước khi render

Làm theo thứ tự, từ rẻ tới đắt:

```powershell
npm run typecheck                      # Lỗi kiểu, slug sai, thiếu trường
npm run dev                            # Remotion Studio: xem từng Phan-N, thẻ chương, Gioi-thieu-nguoi-ke
npm run still                          # Ảnh nhanh tại khung 90 → out/preview.png
npm run prerender; node --test scripts/chapter-plan.test.mjs   # Kiểm tra chia chương và cache
npm run render:smart -- --frames=1940-1964 --is-production=false  # Bản thử ngắn qua một điểm nối
```

Danh sách tự kiểm tra storyboard:

- [ ] Nhân vật nào có vai trong kịch bản cũng đã xuất hiện đúng cảnh.
- [ ] Biến thể theo mốc truyện đúng nguyên tác (vòng Kim Cô, mất gậy…).
- [ ] Không còn cảnh ≥ 10 giây chưa có `beats`.
- [ ] Hành động khớp sắc thái lời đọc.
- [ ] Đã xem still các cảnh tiêu biểu: toàn cảnh, cận cảnh, split-screen, overlay, đạo cụ.
- [ ] Đã nghe lại các đoạn có trong `nhip-giong-doc.json`.

---

## 9. Giai đoạn 8: Render

```powershell
npm run render:smart -- --plan    # Xem phần nào cần dựng lại, chưa xuất gì
npm run render:smart              # Dựng phần thiếu rồi ghép → out/ngo-khong-yeu-di.mp4
```

- Video được chia theo 9 phần. Mỗi phần xong được lưu trong `.remotion/chapters/full/` kèm WAV và mã SHA-256. Bị ngắt giữa chừng thì chạy lại đúng lệnh đó, các phần đã xong được dùng lại.
- Lần đầu mất **hơn 1 giờ** trên máy này (khoảng 5 phút cho mỗi phút video; 6 phần đầu, dài khoảng 10 phút video, mất 49 phút). Sửa một cảnh chỉ phải dựng lại phần chứa nó, và có thể cả phần liền kề nếu cảnh nằm sát điểm chuyển.
- Sửa mã dựng chung (`src/components/…`), phông chữ hay `package-lock.json` sẽ làm mới toàn bộ các phần.
- Xuất riêng một phần với mốc thời gian riêng:

  ```powershell
  npm run prerender
  npx remotion render src/render.ts Phan-3 out/phan-3.mp4 --public-dir=.remotion/public
  ```

- `npm run render` (không smart) dựng nguyên khối, chỉ dùng khi nghi cache có vấn đề.
- Dọn dung lượng: xóa `remotion/.remotion/chapters/`.

Nghiệm thu file cuối: xem trọn một lượt, chú ý các điểm chuyển phần, lời đọc khớp hình, nhạc không lấn giọng.

---

## 10. Giai đoạn 9: Đóng gói và đăng YouTube

Thư mục: `youtube/<slug-tap>/`.

| File | Nội dung |
| --- | --- |
| `tieu-de.txt` | Tiêu đề chính, dạng `<câu hỏi gây tò mò> \| Tây Du Ký` |
| `mo-ta.txt` | 2–3 đoạn móc, mốc chương, câu hỏi mời bình luận |
| `prompt-thumbnail*.txt` | Prompt AI cho từng phương án thumbnail |
| `thumbnail*.jpg` | 3–4 phương án để thử A/B |

**Mốc chương trong mô tả:** in thẳng từ trục thời gian thật của video:

```powershell
npm run moc-chuong
```

Có thể đổi tên mốc cho hấp dẫn hơn (như tập 1), nhưng giữ nguyên thời gian. Mốc đầu phải là `00:00`.

**Thumbnail:** đưa ảnh tham chiếu vào công cụ AI (sheet nhân vật, một hoặc hai tranh nền, hoặc thumbnail cũ). Prompt luôn ghi rõ:

- Giữ phong cách tranh truyện nét nâu, giữ đúng tạo hình chibi trong sheet.
- Chữ tiêu đề ngắn (ví dụ "YẾU ĐI THẬT?"), viết đúng từng dấu tiếng Việt (Ế, Đ, Ậ) và chừa lề cho dấu.
- Khuôn mặt nhân vật thật to, biểu cảm rõ, chỉ một ý trong một cái nhìn (ví dụ trước–sau).
- Mỗi phương án đổi hẳn bố cục và bảng màu (đỏ son, xanh ngọc, tranh nền…).

Có thể dùng vidIQ để chấm điểm tiêu đề, thumbnail và nghiên cứu từ khóa trước khi đăng.

**Trước khi bấm đăng:**

- [ ] Video cuối đúng thời lượng `npm run moc-chuong` báo.
- [ ] Mốc chương trong mô tả khớp, bắt đầu từ `00:00`.
- [ ] Chữ tiếng Việt trên thumbnail đúng dấu.
- [ ] Nhạc và SFX đều là bản tự tạo hoặc thư viện không yêu cầu ghi nguồn.
- [ ] Câu hỏi cuối video trùng câu hỏi mời bình luận trong mô tả.

---

## 11. Làm tập mới: những chỗ đang gắn cứng với tập 1

Mã hiện viết cho một tập. Muốn làm tập 2 trong cùng repo thì phải đổi các chỗ sau (hoặc tách thành tham số dùng chung):

| Chỗ | Đang gắn cứng |
| --- | --- |
| `remotion/scripts/build-manifest.mjs` | Kiểm tra **đúng 88 đoạn** |
| `giong-doc/`, `giong-doc/cau/` | Một thư mục chung, đánh số 1…N. Tập mới sẽ ghi đè tập cũ |
| `remotion/scripts/kich-ban.mjs` | Đường dẫn kịch bản `SCRIPT_PATH`, dùng chung cho sync, danh sách câu và ghép câu |
| `remotion/src/Root.tsx`, `scripts/render-smart.mjs`, `package.json` | Tên composition `NgoKhongYeuDi` và tên file ra `ngo-khong-yeu-di.mp4` |
| `src/data/storyboard.ts`, `storyboard-nang-cap.ts`, `chapter-direction.ts` | Cảnh gắn theo số đoạn của tập 1 |
| `src/data/chapters.ts` | Thẻ chương phần 3–9 |
| `src/components/MusicBed.tsx` | Khoảng nhạc theo số đoạn |
| `src/components/NarratorIntro.tsx`, `Opening.tsx` | Đoạn chào là đoạn 4–5, cold open là phần 1 |
| `scripts/chapter-plan.mjs` | `cardCast` và quy tắc lời chào ở phần ≤ 2 |

Cách an toàn nhất hiện nay: commit trọn tập 1, tạo nhánh hoặc thư mục cho tập mới, rồi đổi lần lượt từng dòng trong bảng trên. Nhân vật, bối cảnh, nhạc, SFX, phông chữ, toàn bộ engine rig, VFX và overlay dùng lại được nguyên vẹn.

---

## 12. Checklist một tập (bản rút gọn để copy)

```text
[ ] Câu hỏi trung tâm + dàn ý 7–9 phần + bảng tham chiếu hồi
[ ] kich-ban/<tap>.md đúng định dạng, đã chốt cách chia đoạn
[ ] npm run danh-sach-cau → thu từng câu vào giong-doc/cau/<đoạn>-<câu>.mp3, đã nghe
[ ] Câu đọc vội: thu lại câu đó (hoặc nhip-giong-doc.json → --ap-dung)
[ ] Nhân vật mới: init → render-cast → validate → xem sheet → thêm CharacterSlug
[ ] Bối cảnh mới: prompt cùng khuôn → boi-canh/<slug>.png → thêm BackgroundSlug
[ ] npm run sync:manifest
[ ] storyboard.ts đủ N cảnh; nâng cấp cảnh quan trọng; chapters.ts; MusicBed RANGES
[ ] typecheck → Studio → still → test → bản thử các điểm nối
[ ] render:smart --plan → render:smart → xem trọn bản cuối
[ ] youtube/<tap>/: tiêu đề, mô tả + npm run moc-chuong, 3–4 thumbnail
[ ] Commit
```

---

## 13. Kết quả rà soát dự án (18/12/2026)

**Đang chạy tốt** (đã kiểm tra):

- `npm run typecheck` qua.
- `sync:manifest` chạy thử ra thư mục riêng cho kết quả **khớp từng byte** với 3 file dữ liệu hiện có. Dữ liệu đang đồng bộ với kịch bản, giọng đọc và nhân vật.
- `chapter-plan.test.mjs`: 4/4 test qua.
- `character-pack validate --all`: 41/41 nhân vật đạt chuẩn.
- Mốc chương trong `youtube/ngo-khong-yeu-di/mo-ta.txt` khớp đúng trục thời gian thật.

**Còn dở hoặc cần chú ý:**

1. ~~Bản đầy đủ chưa xuất xong.~~ Đã xong ngày 18/12: dựng thêm phần 7–9 (phần 1–6 lấy từ cache), ra `out/ngo-khong-yeu-di.mp4`, 1920×1080, 30 fps, 25.009 khung, 13:53, H.264 + AAC.
2. **Nhiều thay đổi chưa commit**: các script render thông minh, `PaperGrain`, `ActiveSequences`, thư mục `youtube/`… Nên commit trước khi làm tiếp để có mốc quay lại.
3. **Nguồn giọng đọc chưa được ghi lại.** Cần ghi công cụ và giọng (mục 4.1), để tập sau nghe giống tập trước.
4. **Ước lượng thời lượng trong đầu kịch bản lệch** ("18–20 phút", thực tế 13:53).
5. ~~Skill nhân vật khuyên ưu tiên HyperFrames.~~ Đã sửa ngày 18/12: skill giờ hướng dẫn theo Remotion (`ChibiRig`, `sync:manifest`, `prepare-layers`), màu viền đúng `#3A2418`, và có hồ sơ người kể chuyện.
6. **`am-thanh/README.md` ghi `python3`.** Trên Windows lệnh là `python`.
7. **Mã đang gắn cứng cho một tập** (mục 11). Đây là việc lớn nhất cần làm nếu kênh định ra tập đều đặn.
