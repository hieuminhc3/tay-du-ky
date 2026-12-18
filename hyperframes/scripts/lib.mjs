// Tiện ích chung cho bộ sinh HyperFrames: nạp dữ liệu TS của dự án, nén chuyển động thành tween GSAP.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

export const HF_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WORKSPACE = path.resolve(HF_ROOT, '..');
export const REMOTION = path.join(WORKSPACE, 'remotion');
export const FPS = 30;

/**
 * Nạp storyboard, lịch chương, nhạc, SFX… đúng như video đang dùng.
 * Nguồn dữ liệu vẫn là remotion/src/data (một nguồn duy nhất cho đến khi bỏ hẳn Remotion).
 */
export async function loadProjectData() {
  const require = createRequire(path.join(REMOTION, 'package.json'));
  const {buildSync} = require('esbuild');
  const outfile = path.join(REMOTION, '.remotion', `hf-data-${process.pid}.cjs`);
  fs.mkdirSync(path.dirname(outfile), {recursive: true});
  buildSync({
    stdin: {
      contents: `
        export {buildVideoSchedule, CHAPTER_CARDS, CHAPTER_CARD_FRAMES} from './src/data/chapters';
        export {getSceneDirection} from './src/data/storyboard';
        export {buildMusicRuns} from './src/components/MusicBed';
        export {openingAudio, openingCamera, openingHits} from './src/components/Opening';
        export {collectSfx, choreographBeat, impactEvents} from './src/components/Choreography';
        export {interpolate, Easing, spring} from 'remotion';
      `,
      resolveDir: REMOTION,
      loader: 'tsx',
    },
    outfile, platform: 'node', bundle: true, packages: 'external', format: 'cjs', jsx: 'automatic',
  });
  try {
    return createRequire(outfile)(outfile);
  } finally {
    fs.unlinkSync(outfile);
  }
}

export const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const sec = (frames) => +(frames / FPS).toFixed(4);
export const r3 = (v) => +(+v).toFixed(3);

// ---------------------------------------------------------------------------
// Nén chuỗi giá trị theo khung thành tween GSAP
// ---------------------------------------------------------------------------

const EASES = {
  none: (t) => t,
  'power1.inOut': (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  'power2.inOut': (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  'power1.out': (t) => 1 - (1 - t) ** 2,
  'power2.out': (t) => 1 - (1 - t) ** 3,
  'power1.in': (t) => t * t,
  'sine.inOut': (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};

/**
 * samples: { prop: number[] } cùng độ dài (một giá trị mỗi khung, khung 0 = start).
 * tol: { prop: sai số cho phép }.
 * Trả về các dòng mã GSAP thêm vào timeline `tl` cho phần tử `sel`, bắt đầu tại khung `offset`.
 * Đoạn đứng yên bỏ qua, đoạn đổi khớp một easing chuẩn thành một tween, còn lại nướng thành keyframes.
 */
export function compressTrack(sel, samples, tol, offset = 0, extra = {}) {
  const props = Object.keys(samples);
  const n = samples[props[0]].length;
  const lines = [];
  const at = (f) => sec(offset + f);
  const vals = (f) => Object.fromEntries(props.map((p) => [p, r3(samples[p][f])]));
  lines.push(setAt(sel, {...extra, ...vals(0)}, at(0)));
  const changed = (f) => props.some((p) => Math.abs(samples[p][f] - samples[p][f - 1]) > tol[p] * 0.05);
  let f = 1;
  while (f < n) {
    if (!changed(f)) { f++; continue; }
    const a = f - 1;
    let b = f;
    while (b + 1 < n && changed(b + 1)) b++;
    emitRun(a, b);
    f = b + 1;
  }
  return lines;

  function fits(a, b, ease) {
    const fn = EASES[ease];
    for (let g = a; g <= b; g++) {
      const t = (g - a) / (b - a);
      for (const p of props) {
        const pred = samples[p][a] + (samples[p][b] - samples[p][a]) * fn(t);
        if (Math.abs(pred - samples[p][g]) > tol[p]) return false;
      }
    }
    return true;
  }
  function emitRun(a, b) {
    const ease = Object.keys(EASES).find((e) => fits(a, b, e));
    if (ease) {
      lines.push(`tl.fromTo(${sel}, ${JSON.stringify(vals(a))}, ${JSON.stringify({...vals(b), duration: sec(b - a), ease, immediateRender: false})}, ${at(a)});`);
      return;
    }
    // Chia đôi đến khi khớp, đoạn quá ngắn thì nướng từng khung.
    if (b - a >= 8) {
      const mid = Math.floor((a + b) / 2);
      emitRun(a, mid);
      emitRun(mid, b);
      return;
    }
    const keyframes = [];
    for (let g = a + 1; g <= b; g++) keyframes.push({...vals(g), duration: sec(1), ease: 'none'});
    lines.push(`tl.to(${sel}, {keyframes: ${JSON.stringify(keyframes)}, immediateRender: false}, ${at(a)});`);
  }
}

/** tl.set ở đúng 0 không được vẽ khi đầu phát nằm ở 0: dùng gsap.set cho trạng thái đầu. */
export const setAt = (sel, v, t) => t === 0 ? `gsap.set(${sel}, ${JSON.stringify(v)});` : `tl.set(${sel}, ${JSON.stringify(v)}, ${t});`;

/** Chuỗi tl.set cho một giá trị rời rạc (ví dụ lớp mắt nào đang hiện), chỉ ghi lúc đổi. */
export function discreteTrack(values, offset, onChange) {
  const lines = [];
  let prev;
  values.forEach((v, f) => {
    if (v !== prev) lines.push(...onChange(v, prev, sec(offset + f)));
    prev = v;
  });
  return lines;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
}
