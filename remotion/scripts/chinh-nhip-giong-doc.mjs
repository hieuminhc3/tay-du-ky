// Chỉnh nhịp các file giọng đọc theo kich-ban/nhip-giong-doc.json, không cần tạo lại audio.
// Mặc định ghi ra giong-doc-thu/ để nghe thử; file gốc trong giong-doc/ không bị đụng tới.
//   node remotion/scripts/chinh-nhip-giong-doc.mjs            -> ghi ra giong-doc-thu/
//   node remotion/scripts/chinh-nhip-giong-doc.mjs --ap-dung  -> sao lưu bản gốc vào .ban-sao/giong-doc-goc/ rồi chép bản đã chỉnh vào giong-doc/
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'kich-ban', 'nhip-giong-doc.json'), 'utf8'));
const SRC = path.join(ROOT, 'giong-doc');
const OUT = path.join(ROOT, 'giong-doc-thu');
const BACKUP = path.join(ROOT, '.ban-sao', 'giong-doc-goc');
const apply = process.argv.includes('--ap-dung');

fs.mkdirSync(OUT, { recursive: true });

for (const d of cfg.doan) {
  // Luôn đọc từ bản gốc (nếu đã áp dụng trước đó thì bản gốc nằm trong .ban-sao) để không chỉnh chồng hai lần.
  const backupFile = path.join(BACKUP, `${d.so}.mp3`);
  const input = fs.existsSync(backupFile) ? backupFile : path.join(SRC, `${d.so}.mp3`);
  const cuts = [...(d.chen ?? [])].sort((a, b) => a.tai - b.tai);
  const parts = [];
  const labels = [];
  let prev = 0;
  cuts.forEach((c, i) => {
    parts.push(`[0:a]atrim=${prev}:${c.tai},asetpts=PTS-STARTPTS[p${i}]`);
    parts.push(`anullsrc=r=44100:cl=mono,atrim=0:${c.them}[s${i}]`);
    labels.push(`[p${i}]`, `[s${i}]`);
    prev = c.tai;
  });
  parts.push(`[0:a]atrim=start=${prev},asetpts=PTS-STARTPTS[pend]`);
  labels.push('[pend]');
  let chain = `${labels.join('')}concat=n=${labels.length}:v=0:a=1`;
  if (d.tempo && d.tempo !== 1) chain += `,rubberband=tempo=${d.tempo}`;
  parts.push(`${chain}[out]`);
  const outFile = path.join(OUT, `${d.so}.mp3`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', input, '-filter_complex', parts.join(';'),
    '-map', '[out]', '-ac', '1', '-ar', '44100', '-b:a', '128k', outFile]);
  console.log(`#${d.so}: ${d.ly_do}`);
}

if (apply) {
  fs.mkdirSync(BACKUP, { recursive: true });
  for (const d of cfg.doan) {
    const orig = path.join(SRC, `${d.so}.mp3`);
    const backupFile = path.join(BACKUP, `${d.so}.mp3`);
    if (!fs.existsSync(backupFile)) fs.copyFileSync(orig, backupFile);
    fs.copyFileSync(path.join(OUT, `${d.so}.mp3`), orig);
  }
  console.log('Đã áp dụng vào giong-doc/. Chạy lại: cd remotion && node scripts/build-manifest.mjs');
} else {
  console.log(`Bản nghe thử ở ${path.relative(ROOT, OUT)}/ (giong-doc/ chưa bị thay đổi).`);
}
