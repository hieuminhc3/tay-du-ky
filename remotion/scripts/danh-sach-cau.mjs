// Liệt kê từng câu cần thu giọng và tên file MP3 tương ứng.
//   npm run danh-sach-cau
// Ghi ra kich-ban/danh-sach-cau.tsv (mở được bằng Excel) và in ra màn hình.
// Mỗi câu thu thành một file, lưu vào giong-doc/cau/ đúng tên ở cột đầu.
import fs from 'node:fs';
import path from 'node:path';
import {parseScript, splitSentences, WORKSPACE_ROOT} from './kich-ban.mjs';

const rows = [['file', 'phan', 'doan', 'cau', 'loi_doc']];
for (const entry of parseScript()) {
  splitSentences(entry.text).forEach((sentence, i) => {
    rows.push([`${entry.index}-${i + 1}.mp3`, entry.sectionIndex, entry.index, i + 1, sentence]);
  });
}

const out = path.join(WORKSPACE_ROOT, 'kich-ban', 'danh-sach-cau.tsv');
// BOM để Excel nhận đúng tiếng Việt.
fs.writeFileSync(out, '\uFEFF' + rows.map((r) => r.join('\t')).join('\r\n') + '\r\n', 'utf8');
for (const [file, , , , text] of rows.slice(1)) console.log(`${file.padEnd(10)} ${text}`);
console.log(`\n${rows.length - 1} câu. Đã ghi ${path.relative(WORKSPACE_ROOT, out)}`);
