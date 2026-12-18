#!/usr/bin/env node
/**
 * Kiểm tra ảnh nền bối cảnh cho video Tây Du Ký.
 *
 *   node kiem-tra-nen.mjs                    # kiểm tra mọi file trong boi-canh/
 *   node kiem-tra-nen.mjs nui-hoa-qua        # một hoặc nhiều slug
 *   node kiem-tra-nen.mjs duong/dan/anh.png  # ảnh mới chưa đặt tên (kiểm tra trước khi nhận)
 *   node kiem-tra-nen.mjs --preview <thu-muc> [...]  # xuất ảnh phủ vùng đứng + bóng nhân vật
 *   ... --root <thư mục dự án>              # chỉ định dự án (mặc định tự tìm, xem project.mjs)
 *
 * Chỉ dùng Node.js (không cần Python/Pillow, không phụ thuộc skill khác). Đọc PNG 8 bit không interlace.
 * Số đo sân khấu và đường dẫn Remotion lấy từ video-project.json của dự án (có giá trị mặc định).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync, deflateSync } from "node:zlib";
import { loadProject, takeRootArg } from "./project.mjs";

const args = process.argv.slice(2);
const project = loadProject(takeRootArg(args));
const BG_DIR = project.backgroundsDir;
const TYPES = project.at(project.config.remotion.backgroundTypes);
const ENV_FX = project.at(project.config.remotion.environmentEffects);
const DEFAULT_BG = project.config.remotion.defaultBackground;
const S = project.config.stage;

// Khung video và cách nền được đặt: objectFit cover, phóng backgroundScale quanh tâm.
const VIDEO = { w: S.width, h: S.height, bgScale: S.backgroundScale };
// Nhân vật: chân ở groundY, đứng trong [xMin, xMax], cao ~2,1D với D = 193 * actorScale.
const ACTOR_D = 193 * S.actorScale;
const STAGE = { groundY: S.groundY, xMin: S.xMin, xMax: S.xMax, heightPx: Math.round(2.1 * ACTOR_D) };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function writePng(filePath, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(filePath, Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", deflateSync(raw, { level: 6 })), pngChunk("IEND", Buffer.alloc(0))]));
}
// Ngưỡng hiệu chỉnh trên 19 nền của tập 1 (đều đạt).
const LIMITS = {
  minWidth: 1600,          // dưới mức này cận cảnh 1,35× sẽ vỡ
  goodWidth: 1920,
  aspect: 16 / 9,
  aspectTol: 0.01,
  floorEdgeMax: 0.06,     // tỉ lệ điểm có nét trong vùng đặt chân
  floorStdMax: 30,        // độ lệch độ sáng trong vùng đặt chân
  bodyEdgeMax: 0.16,      // vùng thân nhân vật: cho phép kiến trúc xa, không rối
};

function decodePng(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("Không phải PNG");
  let pos = 8, width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const name = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === "IHDR") {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      depth = data[8]; type = data[9]; interlace = data[12];
    } else if (name === "PLTE") palette = data;
    else if (name === "IDAT") idat.push(data);
    else if (name === "IEND") break;
    pos += 12 + len;
  }
  if (depth !== 8 || interlace) throw new Error(`PNG cần 8 bit, không interlace (đang là ${depth} bit, interlace ${interlace})`);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!channels) throw new Error(`Kiểu màu PNG ${type} chưa hỗ trợ`);
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = px.subarray(y * stride, (y + 1) * stride);
    const up = y ? px.subarray((y - 1) * stride, y * stride) : null;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? out[i - channels] : 0;
      const b = up ? up[i] : 0;
      const c = up && i >= channels ? up[i - channels] : 0;
      let v = src[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[i] = v & 255;
    }
  }
  // Chuyển về RGB
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    if (type === 2 || type === 6) {
      rgb[i * 3] = px[i * channels]; rgb[i * 3 + 1] = px[i * channels + 1]; rgb[i * 3 + 2] = px[i * channels + 2];
    } else if (type === 3) {
      const k = px[i] * 3; rgb[i * 3] = palette[k]; rgb[i * 3 + 1] = palette[k + 1]; rgb[i * 3 + 2] = palette[k + 2];
    } else {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = px[i * channels];
    }
  }
  return { width, height, rgb, hasAlpha: type === 4 || type === 6 };
}

// Đổi tọa độ khung video 1920×1080 sang tọa độ ảnh (cover + scale 1.03 quanh tâm).
function videoToImage(img, vx, vy) {
  const cover = Math.max(VIDEO.w / img.width, VIDEO.h / img.height) * VIDEO.bgScale;
  return [img.width / 2 + (vx - VIDEO.w / 2) / cover, img.height / 2 + (vy - VIDEO.h / 2) / cover];
}

function regionStats(img, x0, y0, x1, y1) {
  const { width, rgb } = img;
  const L = (x, y) => { const i = (y * width + x) * 3; return 0.299 * rgb[i] + 0.587 * rgb[i + 1] + 0.114 * rgb[i + 2]; };
  let n = 0, sum = 0, sum2 = 0, edges = 0;
  for (let y = Math.max(1, Math.round(y0)); y < Math.min(img.height - 1, Math.round(y1)); y += 2) {
    for (let x = Math.max(1, Math.round(x0)); x < Math.min(width - 1, Math.round(x1)); x += 2) {
      const l = L(x, y);
      const g = Math.abs(L(x + 1, y) - L(x - 1, y)) + Math.abs(L(x, y + 1) - L(x, y - 1));
      n++; sum += l; sum2 += l * l; if (g > 40) edges++;
    }
  }
  const mean = sum / n;
  return { mean, std: Math.sqrt(Math.max(0, sum2 / n - mean * mean)), edge: edges / n };
}

function wholeStats(img) {
  const { rgb } = img;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < rgb.length; i += 3 * 7) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; n++; }
  r /= n; g /= n; b /= n;
  return { lum: 0.299 * r + 0.587 * g + 0.114 * b, warmth: r - b };
}

function zones(img) {
  const feetTop = STAGE.groundY - 70, feetBottom = Math.min(VIDEO.h - 10, STAGE.groundY + 60);
  const headTop = STAGE.groundY - STAGE.heightPx;
  const [fx0, fy0] = videoToImage(img, STAGE.xMin - 100, feetTop);
  const [fx1, fy1] = videoToImage(img, STAGE.xMax + 100, feetBottom);
  const [bx0, by0] = videoToImage(img, STAGE.xMin, headTop);
  const [bx1, by1] = videoToImage(img, STAGE.xMax, feetTop);
  return { floor: [fx0, fy0, fx1, fy1], body: [bx0, by0, bx1, by1] };
}

// Kiểm tra tích hợp Remotion chỉ chạy khi video-project.json khai đường dẫn và file có thật.
function readProjectLists() {
  const hasTypes = Boolean(TYPES && fs.existsSync(TYPES));
  const hasFx = Boolean(ENV_FX && fs.existsSync(ENV_FX));
  const types = hasTypes ? fs.readFileSync(TYPES, "utf8") : "";
  const block = types.match(/export type BackgroundSlug =([\s\S]*?);/);
  const slugs = hasTypes && block ? new Set([...block[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1])) : null;
  const fx = hasFx ? fs.readFileSync(ENV_FX, "utf8") : "";
  const biome = hasFx ? new Set([...fx.matchAll(/background === '([a-z0-9-]+)'/g)].map((m) => m[1])) : null;
  return { slugs, biome };
}

function check(file, lists) {
  const slug = path.basename(file, ".png");
  const errors = [], warns = [], info = [];
  let img;
  try { img = decodePng(file); } catch (e) { return { slug, errors: [e.message], warns, info }; }
  const { width, height } = img;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errors.push("Tên file phải là kebab-case không dấu, không số phiên bản");
  if (/(^|-)(v\d+|final|new|moi|ban-\d+)$/.test(slug)) errors.push("Tên file không được gắn phiên bản (v2, final, moi...)");
  if (Math.abs(width / height - LIMITS.aspect) / LIMITS.aspect > LIMITS.aspectTol)
    errors.push(`Tỉ lệ ${width}×${height} không phải 16:9`);
  if (width < LIMITS.minWidth) errors.push(`Rộng ${width}px, cần ≥ ${LIMITS.minWidth}px`);
  else if (width < LIMITS.goodWidth) info.push(`Rộng ${width}px: dùng được, ảnh mới nên ≥ ${LIMITS.goodWidth}px để cận cảnh 1,35× còn nét`);
  if (img.hasAlpha) warns.push("Ảnh có kênh alpha: nền nên là RGB đặc");

  const z = zones(img);
  const floor = regionStats(img, ...z.floor);
  const body = regionStats(img, ...z.body);
  const all = wholeStats(img);
  if (floor.edge > LIMITS.floorEdgeMax || floor.std > LIMITS.floorStdMax)
    errors.push(`Vùng đặt chân không đủ trống (nét ${(floor.edge * 100).toFixed(1)}% / ≤ ${LIMITS.floorEdgeMax * 100}%, lệch sáng ${floor.std.toFixed(0)} / ≤ ${LIMITS.floorStdMax})`);
  if (body.edge > LIMITS.bodyEdgeMax)
    warns.push(`Vùng sau thân nhân vật hơi rối (nét ${(body.edge * 100).toFixed(1)}% / ≤ ${LIMITS.bodyEdgeMax * 100}%): nhân vật có thể chìm vào nền`);
  const tone = all.lum < 90 ? "tối (hợp mood dark/dramatic)" : all.lum > 150 ? "sáng" : "trung bình";
  info.push(`Độ sáng ${all.lum.toFixed(0)} (${tone}), độ ấm R−B ${all.warmth.toFixed(0)}, vùng chân: nét ${(floor.edge * 100).toFixed(1)}%, thân: nét ${(body.edge * 100).toFixed(1)}%`);

  const inBgDir = path.resolve(path.dirname(file)) === path.resolve(BG_DIR);
  if (inBgDir) {
    if (lists.slugs && !lists.slugs.has(slug)) errors.push(`Chưa có trong BackgroundSlug (${path.relative(project.root, TYPES)})`);
    // Nền không có nhánh hiệu ứng riêng thì rơi xuống nhánh mặc định.
    if (lists.biome && !lists.biome.has(slug) && slug !== DEFAULT_BG)
      warns.push(`Chưa có nhóm hiệu ứng riêng trong ${path.basename(ENV_FX)}: sẽ dùng hiệu ứng mặc định${DEFAULT_BG ? ` (của ${DEFAULT_BG})` : ""}`);
  }
  return { slug, img, z, errors, warns, info };
}

function preview(result, outDir) {
  const { img, z, slug } = result;
  const { width, height, rgb } = img;
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    out[i * 4] = rgb[i * 3]; out[i * 4 + 1] = rgb[i * 3 + 1]; out[i * 4 + 2] = rgb[i * 3 + 2]; out[i * 4 + 3] = 255;
  }
  const tint = ([x0, y0, x1, y1], c, a) => {
    for (let y = Math.max(0, y0 | 0); y < Math.min(height, y1 | 0); y++)
      for (let x = Math.max(0, x0 | 0); x < Math.min(width, x1 | 0); x++) {
        const i = (y * width + x) * 4;
        for (let k = 0; k < 3; k++) out[i + k] = out[i + k] * (1 - a) + c[k] * a;
      }
  };
  tint(z.body, [80, 140, 255], 0.14);
  tint(z.floor, [60, 200, 90], 0.22);
  // Bóng nhân vật mẫu: 4 khối đầu tròn + thân, chân trên đường đất.
  const cover = Math.max(VIDEO.w / width, VIDEO.h / height) * VIDEO.bgScale;
  const D = ACTOR_D / cover;
  const span = STAGE.xMax - STAGE.xMin;
  for (const vx of [0.1, 0.4, 0.7, 1].map((t) => Math.round(STAGE.xMin + span * t))) {
    const [cx, gy] = videoToImage(img, vx, STAGE.groundY);
    tint([cx - 0.42 * D, gy - 1.17 * D, cx + 0.42 * D, gy], [30, 20, 15], 0.55);
    const hx = cx + 0.15 * D, hy = gy - 1.17 * D - 0.44 * D;
    for (let y = (hy - D / 2) | 0; y < hy + D / 2; y++)
      for (let x = (hx - D / 2) | 0; x < hx + D / 2; x++)
        if ((x - hx) ** 2 + (y - hy) ** 2 < (D / 2) ** 2) tint([x, y, x + 1, y + 1], [30, 20, 15], 0.55);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const target = path.join(outDir, `${slug}-kiem-tra.png`);
  writePng(target, width, height, out);
  return target;
}

let previewDir = null;
const pi = args.indexOf("--preview");
if (pi >= 0) { previewDir = path.resolve(args[pi + 1] || "."); args.splice(pi, 2); }
if (!args.length && !fs.existsSync(BG_DIR)) {
  console.log(`Chưa có thư mục ảnh nền ${path.relative(project.root, BG_DIR)} trong dự án ${project.root}.`);
  process.exit(0);
}
const files = (args.length ? args : fs.readdirSync(BG_DIR).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)))
  .map((a) => (a.endsWith(".png") ? path.resolve(a) : path.join(BG_DIR, `${a}.png`)));

const lists = readProjectLists();
let failed = 0;
for (const file of files) {
  if (!fs.existsSync(file)) { console.log(`LỖI ${file}: không tìm thấy`); failed++; continue; }
  const r = check(file, lists);
  const ok = r.errors.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "LỖI"} ${r.slug}`);
  for (const e of r.errors) console.log(`     ✗ ${e}`);
  for (const w of r.warns) console.log(`     ! ${w}`);
  for (const i of r.info) console.log(`     · ${i}`);
  if (previewDir && r.img) console.log(`     → ${preview(r, previewDir)}`);
}
console.log(`Đã kiểm tra ${files.length} ảnh nền, ${failed} ảnh lỗi.`);
process.exit(failed ? 1 : 0);
