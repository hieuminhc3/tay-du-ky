// In mốc thời gian từng phần của bản đầy đủ (đã tính thẻ chương) để dán vào mô tả YouTube.
//   npm run moc-chuong
// Đọc đúng trục thời gian mà video dùng (src/data/chapters.ts + audio-manifest.json),
// nên chạy lại sau mỗi lần npm run sync:manifest.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';

const outfile = path.resolve('.remotion', `moc-chuong-${process.pid}.cjs`);
fs.mkdirSync(path.dirname(outfile), {recursive: true});
buildSync({
  stdin: {contents: `export {buildVideoSchedule} from './src/data/chapters';`, resolveDir: process.cwd()},
  outfile, platform: 'node', bundle: true, packages: 'external', format: 'cjs',
});
let buildVideoSchedule;
try {
  ({buildVideoSchedule} = createRequire(import.meta.url)(outfile));
} finally {
  fs.unlinkSync(outfile);
}

const manifest = JSON.parse(fs.readFileSync('src/data/audio-manifest.json', 'utf8'));
const {segments, cards, totalFrames} = buildVideoSchedule(manifest.segments);
const fmt = frame => {
  const s = Math.floor(frame / manifest.fps);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

for (const entry of segments) {
  if (!entry.segment.isSectionStart) continue;
  const card = cards.find(c => c.sectionIndex === entry.segment.sectionIndex);
  console.log(`${fmt(card?.from ?? entry.from)} ${card?.config.title ?? entry.segment.sectionTitle}`);
}
console.log(`\nTổng thời lượng: ${fmt(totalFrames)} (${totalFrames} khung)`);
