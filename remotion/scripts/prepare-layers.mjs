import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
import {writePng} from '../../.agents/skills/chibi-character-creator/scripts/chibi-engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const cache = path.join(root, '.remotion');
const output = path.join(cache, 'public', 'layers');
const manifest = path.join(cache, 'layers.generated.json');
const cast = JSON.parse(fs.readFileSync(path.join(root, 'src/data/characters-meta.json')));
fs.mkdirSync(output, {recursive: true});

// chibi-engine writes RGBA8, a single IDAT chunk and unfiltered scanlines.
// Pass other PNG formats through unchanged, including hand-edited replacements.
function trim(png, {width, height}, target) {
  const original = () => {
    fs.writeFileSync(target, png);
    return {left: 0, top: 0, width, height};
  };
  if (png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height ||
      png[24] !== 8 || png[25] !== 6 || png[28] !== 0 ||
      png.toString('ascii', 37, 41) !== 'IDAT' || png.readUInt32BE(33) !== png.length - 57) {
    return original();
  }
  const stride = width * 4 + 1;
  const raw = inflateSync(png.subarray(41, -16), {maxOutputLength: stride * height});
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    if (raw[row] !== 0) return original();
    for (let x = 0; x < width; x++) {
      if (!raw[row + 4 + x * 4]) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y);
      y1 = y + 1;
    }
  }
  if (!x1) return original();
  // Keep transparent padding and align the sampling grid for downscaled images.
  const left = Math.max(0, Math.floor(x0 / 8) * 8 - 8);
  const top = Math.max(0, Math.floor(y0 / 8) * 8 - 8);
  const w = Math.min(width, Math.ceil(x1 / 8) * 8 + 8) - left;
  const h = Math.min(height, Math.ceil(y1 / 8) * 8 + 8) - top;
  const pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const start = (top + y) * stride + 1 + left * 4;
    raw.copy(pixels, y * w * 4, start, start + w * 4);
  }
  writePng(target, w, h, pixels);
  return {left, top, width: w, height: h};
}

const previous = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest)) : {};
const layers = {};
const byHash = new Map();
let built = 0;
for (const [slug, {canvas}] of Object.entries(cast)) {
  const dir = path.resolve(root, '../nhan-vat', slug, 'layers');
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.png'))) {
    const key = slug + '/' + file;
    const png = fs.readFileSync(path.join(dir, file));
    const hash = createHash('sha256').update('v1:' + canvas.width + 'x' + canvas.height).update(png).digest('hex');
    const name = hash + '.png';
    const target = path.join(output, name);
    if (!byHash.has(name)) {
      if (previous[key]?.name === name && fs.existsSync(target)) {
        byHash.set(name, previous[key]);
      } else {
        byHash.set(name, {name, ...trim(png, canvas, target)});
        built++;
      }
    }
    layers[key] = byHash.get(name);
  }
}
fs.writeFileSync(manifest, JSON.stringify(layers));
console.log(`Character layers: ${Object.keys(layers).length}, unique: ${byHash.size}, rebuilt: ${built}`);
