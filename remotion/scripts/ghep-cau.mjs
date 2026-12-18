// Ghép giọng đọc theo câu thành giọng đọc theo đoạn.
//   giong-doc/cau/<đoạn>-<câu>.mp3  →  giong-doc/<đoạn>.mp3
// Chạy tự động trong `npm run sync:manifest`; chạy riêng: node scripts/ghep-cau.mjs
//
// - Đoạn không có file câu nào: giữ nguyên giong-doc/<đoạn>.mp3 như cũ.
// - Đoạn có file câu: phải đủ đúng số câu mà `npm run danh-sach-cau` liệt kê, thiếu hay thừa đều báo lỗi.
// - Chỉ ghép lại khi file câu thay đổi (so mã SHA-256 lưu ở giong-doc/cau/.da-ghep.json),
//   nên chỉnh nhịp bằng chinh-nhip-giong-doc.mjs --ap-dung sau đó vẫn được giữ.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseScript, SENTENCE_DIR, sentenceFile, splitSentences, VOICE_DIR, WORKSPACE_ROOT} from './kich-ban.mjs';

/** Khoảng lặng chèn giữa hai câu trong cùng một đoạn (giây). */
const GAP = {sentence: 0.35, afterQuestion: 0.5};
/** Cắt lặng ở đầu và cuối mỗi file câu (ngưỡng dB), để khoảng nghỉ giữa các câu đều nhau. */
const TRIM_DB = -50;
const STAMP = path.join(SENTENCE_DIR, '.da-ghep.json');
const BACKUP = path.join(WORKSPACE_ROOT, '.ban-sao', 'giong-doc-goc');

const hashFile = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function joinParagraph(files, sentences, output) {
  const parts = [];
  const labels = [];
  const trim = `silenceremove=start_periods=1:start_threshold=${TRIM_DB}dB`;
  files.forEach((_, i) => {
    parts.push(`[${i}:a]aresample=44100,aformat=channel_layouts=mono,${trim},areverse,${trim},areverse[c${i}]`);
    labels.push(`[c${i}]`);
    if (i < files.length - 1) {
      const gap = /\?["”»')]?$/u.test(sentences[i]) ? GAP.afterQuestion : GAP.sentence;
      parts.push(`anullsrc=r=44100:cl=mono,atrim=0:${gap}[g${i}]`);
      labels.push(`[g${i}]`);
    }
  });
  parts.push(`${labels.join('')}concat=n=${labels.length}:v=0:a=1[out]`);
  const tmp = output + '.tmp.mp3';
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((f) => ['-i', f]),
    '-filter_complex', parts.join(';'), '-map', '[out]', '-ac', '1', '-ar', '44100', '-b:a', '192k', tmp]);
  fs.renameSync(tmp, output);
}

export function ghepCau(entries) {
  if (!fs.existsSync(SENTENCE_DIR)) return;
  const stamp = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, 'utf8')) : {};
  const known = new Set();
  const errors = [];
  let joined = 0;
  let usingSentences = 0;

  for (const entry of entries) {
    const sentences = splitSentences(entry.text);
    const files = sentences.map((_, i) => sentenceFile(entry.index, i + 1));
    files.forEach((f) => known.add(path.basename(f)));
    const present = files.filter((f) => fs.existsSync(f));
    if (present.length === 0) continue;
    if (present.length < files.length) {
      const missing = files.filter((f) => !fs.existsSync(f)).map((f) => path.basename(f));
      errors.push(`Đoạn ${entry.index}: thiếu ${missing.join(', ')}`);
      continue;
    }
    usingSentences++;
    const output = path.join(VOICE_DIR, `${entry.index}.mp3`);
    const key = createHash('sha256')
      .update(JSON.stringify({GAP, TRIM_DB, sentences, files: files.map(hashFile)}))
      .digest('hex');
    if (stamp[entry.index] === key && fs.existsSync(output)) continue;

    joinParagraph(files, sentences, output);
    stamp[entry.index] = key;
    joined++;
    // Bản sao lưu của chinh-nhip-giong-doc.mjs đã cũ: bỏ đi để lần chỉnh nhịp sau đọc từ bản ghép mới.
    const staleBackup = path.join(BACKUP, `${entry.index}.mp3`);
    if (fs.existsSync(staleBackup)) {
      fs.unlinkSync(staleBackup);
      console.log(`Đoạn ${entry.index}: đã ghép lại, cần chạy lại chinh-nhip-giong-doc.mjs --ap-dung nếu đoạn này có chỉnh nhịp.`);
    }
  }

  const extra = fs.readdirSync(SENTENCE_DIR)
    .filter((f) => f.endsWith('.mp3') && !known.has(f));
  if (extra.length) errors.push(`File câu không khớp câu nào trong kịch bản: ${extra.join(', ')}`);
  if (errors.length) {
    throw new Error(`Giọng đọc theo câu chưa khớp kịch bản (xem npm run danh-sach-cau):\n  ${errors.join('\n  ')}`);
  }

  fs.writeFileSync(STAMP, JSON.stringify(stamp, null, 2));
  if (usingSentences) console.log(`Giọng đọc theo câu: ${usingSentences} đoạn, ghép mới ${joined} đoạn.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  ghepCau(parseScript());
}
