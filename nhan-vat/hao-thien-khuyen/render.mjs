#!/usr/bin/env node
/**
 * Standalone custom 2D cel-shaded renderer for Hạo Thiên Khuyển (Celestial Hound).
 * Completely independent from chibi-character-creator skill:
 * - True four-legged alert celestial hound silhouette (seated/standing ready to pounce)
 * - Fluffy wagging tail (phia-sau), four paws + crimson collar + golden bell (than),
 *   tapered hound head + snout + dark nose (dau), expressive hound ears + celestial mark (toc-sung),
 *   6 eye/brow expressions, 5 dog-specific mouths (:3 smile, fanged snarl, bark, etc.)
 * - Warm umber ink (#2B1D14) & multi-tone cel-shading harmonized with project backgrounds
 * - Exports 2x transparent PNG layers (984x1100), meta.json, config.json, and preview sheet.png
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LAYERS_DIR = path.join(__dirname, "layers");

// Canvas matching project 2x standard so Remotion ChibiRig aligns seamlessly
const W1 = 984;
const H1 = 1100;
const SS = 2; // 2x internal supersampling -> 1968x2200 -> crisp 4x effective AA at 1x display
const W = W1 * SS;
const H = H1 * SS;
const S = SS; // scale helper (1 logical px at 2x canvas = 2 internal px)

const GROUND_Y1 = 1004;
const BODY_CX1 = 460;
const NECK_X1 = 568;
const NECK_Y1 = 682;
const HEAD_CX1 = 596;
const HEAD_CY1 = 576;

const INK = [77, 59, 46, 255]; // #4D3B2E warm sepia storybook ink
const INNER_INK = [98, 76, 58, 255];
const WHITE_FUR = [250, 245, 235, 255];
const FUR_CREAM = [255, 251, 244, 255];
const SLATE_FUR = [92, 99, 114, 255];
const SLATE_DARK = [64, 70, 84, 255];
const COLLAR_RED = [204, 56, 46, 255];
const GOLD = [242, 196, 76, 255];
const GOLD_HI = [255, 238, 168, 255];
const NOSE_DARK = [46, 32, 26, 255];
const IRIS_WARM = [96, 58, 38, 255];
const MOUTH_PINK = [208, 96, 94, 255];
const TONGUE_PINK = [242, 134, 132, 255];
const BLUSH = [242, 146, 138, 165];
const SUBTLE_BLUSH = [240, 148, 138, 56];
const PURE_WHITE = [255, 253, 248, 255];

// ---------- PNG Encoder ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function writePng(filePath, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  fs.writeFileSync(filePath, Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]));
}

// ---------- Raster & SDF Primitives ----------

function createRgba(w = W, h = H) {
  return new Uint8ClampedArray(w * h * 4);
}
function createMask(w = W, h = H) {
  return new Float32Array(w * h);
}
function clampByte(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : Math.round(v));
}
function mixCol(a, b, t) {
  const k = t < 0 ? 0 : (t > 1 ? 1 : t);
  const mk = 1 - k;
  return [
    clampByte(a[0] * mk + b[0] * k),
    clampByte(a[1] * mk + b[1] * k),
    clampByte(a[2] * mk + b[2] * k),
    clampByte((a[3] ?? 255) * mk + (b[3] ?? 255) * k)
  ];
}
function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
function blendPixel(buf, idx, r, g, b, aNorm) {
  if (aNorm <= 0) return;
  const sa = aNorm > 1 ? 1 : aNorm;
  const da = buf[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / outA);
  buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / outA);
  buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}
function compositeRgba(dst, dw, dh, src, sw, sh, ox = 0, oy = 0) {
  const x0 = Math.max(0, -ox);
  const y0 = Math.max(0, -oy);
  const x1 = Math.min(sw, dw - ox);
  const y1 = Math.min(sh, dh - oy);
  for (let y = y0; y < y1; y += 1) {
    const dy = y + oy;
    for (let x = x0; x < x1; x += 1) {
      const si = (y * sw + x) * 4;
      const sa = src[si + 3] / 255;
      if (sa <= 0) continue;
      blendPixel(dst, (dy * dw + (x + ox)) * 4, src[si], src[si + 1], src[si + 2], sa);
    }
  }
}
function downsampleRgba(src, sw, sh, factor) {
  const dw = Math.floor(sw / factor);
  const dh = Math.floor(sh / factor);
  const dst = createRgba(dw, dh);
  const area = factor * factor;
  for (let y = 0; y < dh; y += 1) {
    for (let x = 0; x < dw; x += 1) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let ky = 0; ky < factor; ky += 1) {
        const sy = y * factor + ky;
        for (let kx = 0; kx < factor; kx += 1) {
          const si = (sy * sw + (x * factor + kx)) * 4;
          const pa = src[si + 3] / 255;
          r += src[si] * pa;
          g += src[si + 1] * pa;
          b += src[si + 2] * pa;
          a += pa;
        }
      }
      const di = (y * dw + x) * 4;
      if (a > 0) {
        dst[di] = Math.round(r / a);
        dst[di + 1] = Math.round(g / a);
        dst[di + 2] = Math.round(b / a);
        dst[di + 3] = Math.round((a / area) * 255);
      }
    }
  }
  return { width: dw, height: dh, data: dst };
}

function sdCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) - r;
}
function sdEllipse(x, y, cx, cy, rx, ry) {
  const nx = (x - cx) / rx;
  const ny = (y - cy) / ry;
  const k0 = Math.hypot(nx, ny);
  if (k0 === 0) return -Math.min(rx, ry);
  const k1 = Math.hypot(nx / rx, ny / ry);
  return (k0 * (k0 - 1)) / k1;
}
function sdRotEllipse(x, y, cx, cy, rx, ry, rad) {
  const dx = x - cx, dy = y - cy;
  const c = Math.cos(rad), s = Math.sin(rad);
  return sdEllipse(dx * c + dy * s, -dx * s + dy * c, 0, 0, rx, ry);
}
function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}
function sdTaperedCapsule(px, py, ax, ay, bx, by, ra, rb) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h) - (ra * (1 - h) + rb * h);
}
function sdQuadBezier(px, py, x0, y0, cx, cy, x1, y1, r0, r1, steps = 20) {
  let minD = Infinity;
  let px0 = x0, py0 = y0;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    const qx = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const qy = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const ra = r0 * (1 - (i - 1) / steps) + r1 * ((i - 1) / steps);
    const rb = r0 * (1 - t) + r1 * t;
    const d = sdTaperedCapsule(px, py, px0, py0, qx, qy, ra, rb);
    if (d < minD) minD = d;
    px0 = qx;
    py0 = qy;
  }
  return minD;
}

function drawFilledEllipse(rgba, cx, cy, rx, ry, col) {
  const x0 = Math.max(0, Math.floor(cx - rx - 3));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx + 3));
  const y0 = Math.max(0, Math.floor(cy - ry - 3));
  const y1 = Math.min(H - 1, Math.ceil(cy + ry + 3));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const a = 1 - smoothstep(-0.9, 0.9, sdEllipse(x, y, cx, cy, rx, ry));
      if (a > 0) blendPixel(rgba, (y * W + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}
function drawFilledCircle(rgba, cx, cy, r, col) {
  drawFilledEllipse(rgba, cx, cy, r, r, col);
}
function drawSoftGlow(rgba, cx, cy, rx, ry, col, power = 1.6) {
  const x0 = Math.max(0, Math.floor(cx - rx - 2));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx + 2));
  const y0 = Math.max(0, Math.floor(cy - ry - 2));
  const y1 = Math.min(H - 1, Math.ceil(cy + ry + 2));
  const baseA = (col[3] ?? 255) / 255;
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y - cy) / ry;
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / rx;
      const r2 = nx * nx + ny * ny;
      if (r2 >= 1) continue;
      const f = Math.pow(1 - Math.sqrt(r2), power);
      if (f > 0.002) blendPixel(rgba, (y * W + x) * 4, col[0], col[1], col[2], f * baseA);
    }
  }
}
function drawCapsule(rgba, ax, ay, bx, by, thick, col) {
  const half = thick * 0.5;
  const pad = Math.ceil(half + 2);
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - pad));
  const x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + pad));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by) - pad));
  const y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + pad));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const a = 1 - smoothstep(-0.9, 0.9, sdSegment(x, y, ax, ay, bx, by) - half);
      if (a > 0) blendPixel(rgba, (y * W + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}
function drawQuadStroke(rgba, x0, y0, cx, cy, x1, y1, thick, col, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps, mt = 1 - t;
    pts.push([mt * mt * x0 + 2 * mt * t * cx + t * t * x1, mt * mt * y0 + 2 * mt * t * cy + t * t * y1]);
  }
  const half = thick * 0.5;
  const pad = Math.ceil(half + 3);
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const rx0 = Math.max(0, Math.floor(minX - pad));
  const rx1 = Math.min(W - 1, Math.ceil(maxX + pad));
  const ry0 = Math.max(0, Math.floor(minY - pad));
  const ry1 = Math.min(H - 1, Math.ceil(maxY + pad));
  for (let y = ry0; y <= ry1; y += 1) {
    for (let x = rx0; x <= rx1; x += 1) {
      let minD = Infinity;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const d = sdSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d < minD) minD = d;
      }
      const a = 1 - smoothstep(-0.9, 0.9, minD - half);
      if (a > 0) blendPixel(rgba, (y * W + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}

/**
 * Direct exact-SDF outlined shape renderer: crisp anti-aliased warm-ink outline
 * with zero blur distortion and super fast bounding-box evaluation.
 */
function renderSdfShape(rgba, bbox, outlineW, sdfFn, fillFn, outlineCol = INK) {
  const pad = Math.ceil(outlineW + 4);
  const x0 = Math.max(0, Math.floor(bbox.x0 - pad));
  const x1 = Math.min(W - 1, Math.ceil(bbox.x1 + pad));
  const y0 = Math.max(0, Math.floor(bbox.y0 - pad));
  const y1 = Math.min(H - 1, Math.ceil(bbox.y1 + pad));

  for (let y = y0; y <= y1; y += 1) {
    const row = y * W;
    for (let x = x0; x <= x1; x += 1) {
      const sd = sdfFn(x, y);
      if (sd > outlineW + 1.5) continue;
      const pi = (row + x) * 4;
      const outA = 1 - smoothstep(outlineW - 0.9, outlineW + 0.9, sd);
      if (outA > 0) {
        blendPixel(rgba, pi, outlineCol[0], outlineCol[1], outlineCol[2], outA * (outlineCol[3] / 255));
      }
      const fillA = 1 - smoothstep(-0.9, 0.9, sd);
      if (fillA > 0) {
        const c = fillFn(x, y, sd);
        if (c && c[3] > 0) blendPixel(rgba, pi, c[0], c[1], c[2], fillA * (c[3] / 255));
      }
    }
  }
}

const OUTLINE = 5.8 * S; // Fine sepia storybook ink matching upgraded 2x characters (~5.8px at 2x canvas)
const INNER_LINE = 3.8 * S;
const EYE_STROKE = 7.8 * S;
const MOUTH_STROKE = 6.2 * S;

// ---------- Layer Renderers ----------

function renderShadow() {
  const rgba = createRgba();
  // Wide soft ground shadow spanning under all four paws
  drawSoftGlow(rgba, 465 * S, (GROUND_Y1 + 4) * S, 265 * S, 44 * S, [48, 30, 18, 56], 1.7);
  drawSoftGlow(rgba, 465 * S, (GROUND_Y1 + 2) * S, 195 * S, 26 * S, [34, 20, 12, 82], 1.4);
  return rgba;
}

function renderTail() {
  // Lush curved fluffy hound tail wagging gracefully behind rump
  const rgba = createRgba();
  const tailSdf = (x, y) => {
    const curve = sdQuadBezier(x, y, 295 * S, 815 * S, 175 * S, 765 * S, 188 * S, 610 * S, 36 * S, 52 * S, 24);
    const tip = sdRotEllipse(x, y, 206 * S, 594 * S, 54 * S, 34 * S, -0.55);
    const tuft = sdCircle(x, y, 168 * S, 646 * S, 32 * S);
    return smin(smin(curve, tip, 28 * S), tuft, 20 * S);
  };
  renderSdfShape(rgba, { x0: 110 * S, y0: 520 * S, x1: 350 * S, y1: 880 * S }, OUTLINE * 0.94, tailSdf, (x, y) => {
    const isTip = y < 678 * S + (x - 190 * S) * 0.28;
    const base = isTip ? WHITE_FUR : SLATE_FUR;
    // Cel-shade lower-left edge of tail
    const shade = smoothstep(235 * S, 155 * S, x) * smoothstep(620 * S, 800 * S, y);
    if (shade > 0.35) return mixCol(base, [44, 30, 24, 255], 0.22);
    if (x > 195 * S && y < 650 * S) return mixCol(base, FUR_CREAM, 0.28);
    return base;
  });
  return rgba;
}

function renderBody() {
  const rgba = createRgba();

  // 1. Far legs (back-left & front-left) slightly darker for 3D depth separation
  const farRearLegSdf = (x, y) => {
    const leg = sdTaperedCapsule(x, y, 365 * S, 855 * S, 355 * S, 968 * S, 34 * S, 26 * S);
    const paw = sdEllipse(x, y, 374 * S, 976 * S, 38 * S, 24 * S);
    return smin(leg, paw, 16 * S);
  };
  renderSdfShape(rgba, { x0: 300 * S, y0: 800 * S, x1: 430 * S, y1: 1015 * S }, OUTLINE * 0.92, farRearLegSdf, (x, y) => {
    const base = y > 925 * S ? WHITE_FUR : SLATE_FUR;
    return mixCol(base, [56, 44, 42, 255], 0.14);
  });

  const farFrontLegSdf = (x, y) => {
    const leg = sdTaperedCapsule(x, y, 560 * S, 820 * S, 594 * S, 966 * S, 33 * S, 25 * S);
    const paw = sdEllipse(x, y, 614 * S, 974 * S, 38 * S, 24 * S);
    return smin(leg, paw, 16 * S);
  };
  renderSdfShape(rgba, { x0: 515 * S, y0: 780 * S, x1: 670 * S, y1: 1015 * S }, OUTLINE * 0.92, farFrontLegSdf, (x, y) => {
    const base = y > 915 * S ? WHITE_FUR : mixCol(WHITE_FUR, SLATE_FUR, 0.14);
    return mixCol(base, [46, 34, 30, 255], 0.16);
  });

  // 2. Main four-legged torso + proud chest + near hind leg + near front leg
  const torsoSdf = (x, y) => {
    // Sleek athletic hound back & deep chest
    const spine = sdTaperedCapsule(x, y, 316 * S, 835 * S, 558 * S, 762 * S, 82 * S, 98 * S);
    const chest = sdRotEllipse(x, y, 578 * S, 772 * S, 82 * S, 96 * S, -0.22);
    const neck = sdTaperedCapsule(x, y, 562 * S, 750 * S, 578 * S, 678 * S, 74 * S, 62 * S);
    const haunch = sdRotEllipse(x, y, 314 * S, 848 * S, 78 * S, 88 * S, 0.28);
    const nearRear = sdTaperedCapsule(x, y, 286 * S, 872 * S, 294 * S, 970 * S, 42 * S, 27 * S);
    const nearRearPaw = sdEllipse(x, y, 316 * S, 978 * S, 44 * S, 26 * S);
    const nearFront = sdTaperedCapsule(x, y, 514 * S, 824 * S, 524 * S, 970 * S, 38 * S, 27 * S);
    const nearFrontPaw = sdEllipse(x, y, 546 * S, 978 * S, 44 * S, 26 * S);

    let d = smin(spine, chest, 36 * S);
    d = smin(d, neck, 26 * S);
    d = smin(d, haunch, 28 * S);
    d = smin(d, smin(nearRear, nearRearPaw, 18 * S), 22 * S);
    d = smin(d, smin(nearFront, nearFrontPaw, 18 * S), 20 * S);
    return d;
  };

  renderSdfShape(rgba, { x0: 215 * S, y0: 615 * S, x1: 685 * S, y1: 1020 * S }, OUTLINE, torsoSdf, (x, y) => {
    // White socks on paws + fluffy white chest & belly + sleek slate-grey hound saddle on back & haunch
    const saddleD = sdRotEllipse(x, y, 376 * S, 788 * S, 148 * S, 94 * S, -0.20);
    const haunchPatch = sdEllipse(x, y, 302 * S, 868 * S, 76 * S, 78 * S);
    const inSaddle = (smin(saddleD, haunchPatch, 24 * S) < 0) && (y < 932 * S);
    let col = inSaddle ? SLATE_FUR : WHITE_FUR;

    // Fluffy cream chest ruff highlight
    if (x > 555 * S && y > 715 * S && y < 860 * S) {
      col = mixCol(col, FUR_CREAM, 0.45);
    }

    // Soft cel-shading on belly underside & left haunch shadow
    const bellyShadow = smoothstep(825 * S, 895 * S, y) * smoothstep(540 * S, 360 * S, x);
    const leftShadow = smoothstep(320 * S, 240 * S, x);
    const sAmt = Math.min(1, bellyShadow * 0.24 + leftShadow * 0.20);
    if (sAmt > 0.01) col = mixCol(col, [48, 30, 24, 255], sAmt);

    // Head contact shadow cast onto neck/shoulders
    const headSh = 1 - smoothstep(-20 * S, 45 * S, sdEllipse(x, y, 578 * S, 684 * S, 95 * S, 46 * S));
    if (headSh > 0.01) col = mixCol(col, [46, 28, 22, 255], headSh * 0.22);

    // Subtle warm sunlight rim highlight along upper back & right chest
    const backRim = (1 - smoothstep(0, 32 * S, Math.abs(y - (755 * S - (x - 320 * S) * 0.28)))) * smoothstep(290 * S, 510 * S, x);
    if (backRim > 0.25) col = mixCol(col, FUR_CREAM, 0.20);

    return col;
  });

  // Subtle paw toe crease lines & thigh contour fold
  drawCapsule(rgba, 336 * S, 976 * S, 342 * S, 994 * S, INNER_LINE * 0.85, INNER_INK);
  drawCapsule(rgba, 566 * S, 976 * S, 572 * S, 994 * S, INNER_LINE * 0.85, INNER_INK);
  drawQuadStroke(rgba, 360 * S, 848 * S, 346 * S, 886 * S, 338 * S, 914 * S, INNER_LINE * 0.72, [46, 30, 24, 52]);

  // 3. Crimson collar wrapped cleanly around neck
  const collarSdf = (x, y) => sdQuadBezier(x, y, 494 * S, 694 * S, 575 * S, 738 * S, 646 * S, 706 * S, 23 * S, 21 * S, 20);
  renderSdfShape(rgba, { x0: 460 * S, y0: 660 * S, x1: 685 * S, y1: 775 * S }, OUTLINE * 0.88, collarSdf, (x, y) => {
    const shade = smoothstep(565 * S, 490 * S, x) * 0.26;
    const hi = smoothstep(585 * S, 635 * S, x) * smoothstep(725 * S, 695 * S, y) * 0.25;
    let c = mixCol(COLLAR_RED, [48, 16, 12, 255], shade);
    if (hi > 0.01) c = mixCol(c, [255, 210, 180, 255], hi);
    return c;
  });

  // 4. Gleaming golden celestial bell hanging from front of collar
  const bellCx = 626 * S;
  const bellCy = 746 * S;
  const bellR = 30 * S;
  renderSdfShape(rgba, { x0: bellCx - 45 * S, y0: bellCy - 45 * S, x1: bellCx + 45 * S, y1: bellCy + 45 * S }, OUTLINE * 0.82,
    (x, y) => sdCircle(x, y, bellCx, bellCy, bellR),
    (x, y) => {
      const nx = (x - bellCx) / bellR;
      const ny = (y - bellCy) / bellR;
      if (nx * 0.55 - ny * 0.65 > 0.32) return GOLD_HI;
      if (nx * 0.55 - ny * 0.65 < -0.30) return mixCol(GOLD, [120, 68, 18, 255], 0.30);
      return GOLD;
    }
  );
  // Bell horizontal slit + little keyhole dot + white specular dot
  drawCapsule(rgba, bellCx - 16 * S, bellCy + 6 * S, bellCx + 16 * S, bellCy + 6 * S, INNER_LINE * 0.9, INNER_INK);
  drawFilledCircle(rgba, bellCx, bellCy + 6 * S, 5.5 * S, INNER_INK);
  drawFilledCircle(rgba, bellCx + 9 * S, bellCy - 10 * S, 6.5 * S, PURE_WHITE);

  return rgba;
}

function renderHead() {
  const rgba = createRgba();
  const cx = HEAD_CX1 * S;
  const cy = HEAD_CY1 * S;

  // Far/right alert ear drawn cleanly BEHIND the head contour so it never overlaps the brow or forehead mark
  const earRSdf = (x, y) => {
    const base = sdTaperedCapsule(x, y, cx + 82 * S, cy - 108 * S, cx + 132 * S, cy - 196 * S, 34 * S, 16 * S);
    const lobe = sdRotEllipse(x, y, cx + 112 * S, cy - 154 * S, 34 * S, 56 * S, 0.44);
    return smin(base, lobe, 18 * S);
  };
  renderSdfShape(rgba, { x0: cx + 30 * S, y0: cy - 235 * S, x1: cx + 185 * S, y1: cy - 55 * S }, OUTLINE * 0.92, earRSdf, (x, y) => {
    const inner = sdRotEllipse(x, y, cx + 110 * S, cy - 150 * S, 15 * S, 30 * S, 0.44);
    if (inner < 0) return [236, 188, 178, 255];
    return SLATE_DARK;
  });

  // Expressive chibi hound head: rounded cranium + soft wide cheeks + cute protruding muzzle to the right
  const headSdf = (x, y) => {
    const cranium = sdEllipse(x, y, cx - 10 * S, cy - 12 * S, 146 * S, 136 * S);
    const cheeks = sdEllipse(x, y, cx - 6 * S, cy + 36 * S, 152 * S, 104 * S);
    const muzzle = sdRotEllipse(x, y, cx + 114 * S, cy + 38 * S, 68 * S, 54 * S, 0.12);
    return smin(smin(cranium, cheeks, 36 * S), muzzle, 34 * S);
  };

  renderSdfShape(rgba, { x0: cx - 190 * S, y0: cy - 180 * S, x1: cx + 215 * S, y1: cy + 175 * S }, OUTLINE, headSdf, (x, y) => {
    // Classic charming slate-grey hound patch around left eye/temple
    const patchD = sdRotEllipse(x, y, cx - 72 * S, cy - 12 * S, 84 * S, 92 * S, -0.18);
    let col = patchD < 0 ? mixCol(SLATE_FUR, WHITE_FUR, 0.12) : WHITE_FUR;

    // Spherical cel-shading on lower-left jaw & cheek
    const nx = (x - cx) / (155 * S);
    const ny = (y - cy) / (140 * S);
    const light = nx * 0.60 - ny * 0.58;
    const celS = (1 - smoothstep(-0.42, -0.04, light)) * 0.16;
    const chinS = smoothstep(0.54, 0.96, ny) * 0.12;
    const totS = Math.min(1, celS + chinS);
    if (totS > 0.005) col = mixCol(col, [110, 72, 58, 255], totS);

    // Upper-right soft warm forehead highlight
    const hi = 1 - smoothstep(-16 * S, 24 * S, sdRotEllipse(x, y, cx + 48 * S, cy - 72 * S, 52 * S, 26 * S, 0.45));
    if (hi > 0.01) col = mixCol(col, FUR_CREAM, hi * 0.35);

    return col;
  });

  // Subtle cute warm cheek tint (always-on, soft)
  drawSoftGlow(rgba, cx - 34 * S, cy + 44 * S, 30 * S, 18 * S, SUBTLE_BLUSH, 1.8);
  drawSoftGlow(rgba, cx + 106 * S, cy + 46 * S, 28 * S, 17 * S, SUBTLE_BLUSH, 1.8);

  // Cute glossy dark hound nose at tip of muzzle
  const noseX = cx + 128 * S;
  const noseY = cy + 20 * S;
  drawFilledEllipse(rgba, noseX, noseY, 27 * S, 19 * S, NOSE_DARK);
  drawFilledEllipse(rgba, noseX + 6 * S, noseY - 6 * S, 9 * S, 5 * S, [255, 250, 242, 185]);

  return rgba;
}

function renderEarsAndCrest() {
  // Near/left expressive hound ear + crisp centered golden celestial diamond crest
  const rgba = createRgba();
  const cx = HEAD_CX1 * S;
  const cy = HEAD_CY1 * S;

  // Near/left ear (expressive semi-folded hound ear curving gracefully along left temple)
  const earLSdf = (x, y) => {
    const upper = sdRotEllipse(x, y, cx - 106 * S, cy - 114 * S, 40 * S, 58 * S, -0.58);
    const tip = sdTaperedCapsule(x, y, cx - 118 * S, cy - 110 * S, cx - 170 * S, cy - 14 * S, 36 * S, 22 * S);
    return smin(upper, tip, 22 * S);
  };
  renderSdfShape(rgba, { x0: cx - 220 * S, y0: cy - 205 * S, x1: cx - 35 * S, y1: cy + 30 * S }, OUTLINE * 0.95, earLSdf, (x, y) => {
    const shade = smoothstep(cx - 110 * S, cx - 175 * S, x) * 0.24;
    const hi = 1 - smoothstep(-10 * S, 20 * S, sdRotEllipse(x, y, cx - 108 * S, cy - 122 * S, 26 * S, 13 * S, -0.52));
    let c = mixCol(SLATE_FUR, [34, 38, 48, 255], shade);
    if (hi > 0.01) c = mixCol(c, [185, 194, 210, 255], hi * 0.40);
    return c;
  });

  // Clean golden celestial diamond crest centered cleanly on forehead between the brows
  const mx = cx + 52 * S;
  const my = cy - 94 * S;
  renderSdfShape(rgba, { x0: mx - 24 * S, y0: my - 30 * S, x1: mx + 24 * S, y1: my + 30 * S }, OUTLINE * 0.45,
    (x, y) => sdEllipse(x, y, mx, my, 9.5 * S, 16 * S),
    (x, y) => y < my ? GOLD_HI : GOLD,
    INNER_INK
  );

  return rgba;
}

function renderEyes(expr) {
  const rgba = createRgba();
  const faceX = (HEAD_CX1 + 52) * S;
  const eyeY = (HEAD_CY1 - 12) * S;

  const drawRichEye = (ex, ey, rx, ry) => {
    drawFilledEllipse(rgba, ex, ey, rx, ry, INK);
    drawFilledEllipse(rgba, ex + rx * 0.05, ey + ry * 0.36, rx * 0.58, ry * 0.35, IRIS_WARM);
    drawFilledCircle(rgba, ex - rx * 0.28, ey - ry * 0.34, rx * 0.38, PURE_WHITE);
    drawFilledCircle(rgba, ex + rx * 0.30, ey + ry * 0.28, rx * 0.17, PURE_WHITE);
  };

  if (expr === "binh-thuong" || expr === "gian") {
    const gap = 108 * S;
    for (const dir of [-1, 1]) {
      drawRichEye(faceX + dir * gap * 0.5, eyeY, 22 * S, 27 * S);
    }
  } else if (expr === "vui") {
    const gap = 122 * S;
    for (const dir of [-1, 1]) {
      const ex = faceX + dir * gap * 0.5;
      drawQuadStroke(rgba, ex - 36 * S, eyeY + 12 * S, ex, eyeY - 26 * S, ex + 36 * S, eyeY + 12 * S, EYE_STROKE, INK);
      drawSoftGlow(rgba, ex + dir * 8 * S, eyeY + 42 * S, 36 * S, 20 * S, BLUSH, 1.5);
    }
  } else if (expr === "buon") {
    const gap = 108 * S;
    for (const dir of [-1, 1]) {
      drawRichEye(faceX + dir * gap * 0.5, eyeY + 9 * S, 21 * S, 24 * S);
    }
  } else if (expr === "ngac-nhien") {
    const gap = 108 * S;
    for (const dir of [-1, 1]) {
      drawRichEye(faceX + dir * gap * 0.5, eyeY, 24 * S, 31 * S);
    }
  } else if (expr === "nham") {
    const gap = 112 * S;
    for (const dir of [-1, 1]) {
      const ex = faceX + dir * gap * 0.5;
      drawQuadStroke(rgba, ex - 35 * S, eyeY - 6 * S, ex, eyeY + 24 * S, ex + 35 * S, eyeY - 6 * S, EYE_STROKE * 0.95, INK);
    }
  }
  return rgba;
}

function renderBrows(expr) {
  const rgba = createRgba();
  const faceX = (HEAD_CX1 + 52) * S;
  const eyeY = (HEAD_CY1 - 12) * S;
  const gap = expr === "vui" ? 118 * S : 108 * S;
  const halfW = 26 * S;
  const thick = EYE_STROKE * 0.88;

  for (const dir of [-1, 1]) {
    const bx = faceX + dir * gap * 0.5;
    if (expr === "binh-thuong" || expr === "vui" || expr === "nham") {
      const by = eyeY - 52 * S;
      drawQuadStroke(rgba, bx - halfW, by + 6 * S, bx, by - 13 * S, bx + halfW, by + 6 * S, thick, INK);
    } else if (expr === "gian") {
      const by = eyeY - 48 * S;
      drawCapsule(rgba, bx - dir * halfW, by + 12 * S, bx + dir * halfW, by - 12 * S, thick * 1.06, INK);
    } else if (expr === "buon") {
      const by = eyeY - 50 * S;
      drawCapsule(rgba, bx - dir * halfW, by - 9 * S, bx + dir * halfW, by + 9 * S, thick, INK);
    } else if (expr === "ngac-nhien") {
      const by = eyeY - 72 * S;
      drawQuadStroke(rgba, bx - halfW, by + 7 * S, bx, by - 15 * S, bx + halfW, by + 7 * S, thick, INK);
    }
  }
  return rgba;
}

function renderMouths() {
  const mx = (HEAD_CX1 + 114) * S;
  const my = (HEAD_CY1 + 56) * S;
  const make = (kind) => {
    const rgba = createRgba();
    if (kind === "cuoi") {
      // Cute classic dog `:3` / ω mouth + happy little pink tongue
      drawFilledEllipse(rgba, mx + 2 * S, my + 16 * S, 17 * S, 18 * S, INK);
      drawFilledEllipse(rgba, mx + 2 * S, my + 16 * S, 11 * S, 12 * S, TONGUE_PINK);
      drawQuadStroke(rgba, mx - 28 * S, my - 4 * S, mx - 12 * S, my + 16 * S, mx + 2 * S, my - 4 * S, MOUTH_STROKE, INK);
      drawQuadStroke(rgba, mx + 2 * S, my - 4 * S, mx + 16 * S, my + 16 * S, mx + 30 * S, my - 4 * S, MOUTH_STROKE, INK);
    } else if (kind === "gian") {
      // Fierce snarling hound mouth with two sharp white fangs
      drawFilledEllipse(rgba, mx - 2 * S, my + 6 * S, 28 * S, 16 * S, INK);
      drawFilledEllipse(rgba, mx - 2 * S, my + 6 * S, 21 * S, 10 * S, MOUTH_PINK);
      drawFilledEllipse(rgba, mx - 14 * S, my + 2 * S, 5.5 * S, 8 * S, PURE_WHITE);
      drawFilledEllipse(rgba, mx + 10 * S, my + 2 * S, 5.5 * S, 8 * S, PURE_WHITE);
    } else if (kind === "buon") {
      drawQuadStroke(rgba, mx - 22 * S, my + 12 * S, mx, my - 10 * S, mx + 22 * S, my + 12 * S, MOUTH_STROKE, INK);
    } else if (kind === "ngac-nhien") {
      drawFilledEllipse(rgba, mx, my + 6 * S, 18 * S, 22 * S, INK);
      drawFilledEllipse(rgba, mx, my + 6 * S, 11 * S, 15 * S, MOUTH_PINK);
    } else if (kind === "noi") {
      // Barking hound mouth with pink interior + tongue + cute little fang
      drawFilledEllipse(rgba, mx, my + 8 * S, 28 * S, 22 * S, INK);
      drawFilledEllipse(rgba, mx, my + 8 * S, 21 * S, 15 * S, MOUTH_PINK);
      drawFilledEllipse(rgba, mx + 2 * S, my + 14 * S, 13 * S, 8 * S, TONGUE_PINK);
      drawFilledEllipse(rgba, mx - 12 * S, my - 1 * S, 4.5 * S, 6.5 * S, PURE_WHITE);
    }
    return rgba;
  };
  return {
    cuoi: make("cuoi"),
    gian: make("gian"),
    buon: make("buon"),
    "ngac-nhien": make("ngac-nhien"),
    noi: make("noi")
  };
}

function drawGrid(rgba, w, h, step, bg, grid) {
  for (let y = 0; y < h; y += 1) {
    const gy = (y % step) < 2;
    for (let x = 0; x < w; x += 1) {
      const c = (gy || (x % step) < 2) ? grid : bg;
      const i = (y * w + x) * 4;
      rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = 255;
    }
  }
}

function cropRgba(src, sw, sh, cx0, cy0, cw, ch) {
  const out = createRgba(cw, ch);
  for (let y = 0; y < ch; y += 1) {
    const sy = cy0 + y;
    if (sy < 0 || sy >= sh) continue;
    for (let x = 0; x < cw; x += 1) {
      const sx = cx0 + x;
      if (sx < 0 || sx >= sw) continue;
      const si = (sy * sw + sx) * 4;
      const di = (y * cw + x) * 4;
      out[di] = src[si]; out[di + 1] = src[si + 1]; out[di + 2] = src[si + 2]; out[di + 3] = src[si + 3];
    }
  }
  return out;
}

// ---------- Main Export ----------

const t0 = Date.now();
fs.mkdirSync(LAYERS_DIR, { recursive: true });

// Remove obsolete human-hand / prop files if present
for (const obsolete of ["ban-tay.png", "dao-cu.png"]) {
  const p = path.join(LAYERS_DIR, obsolete);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

const expressions = ["binh-thuong", "vui", "gian", "buon", "ngac-nhien", "nham"];
const shadow = renderShadow();
const tail = renderTail();
const body = renderBody();
const head = renderHead();
const ears = renderEarsAndCrest();
const eyes = {};
const brows = {};
for (const e of expressions) {
  eyes[e] = renderEyes(e);
  brows[e] = renderBrows(e);
}
const mouths = renderMouths();

const saveLayer = (filename, buf) => {
  const ds = downsampleRgba(buf, W, H, SS);
  writePng(path.join(LAYERS_DIR, filename), ds.width, ds.height, ds.data);
};

saveLayer("bong-do.png", shadow);
saveLayer("phia-sau.png", tail);
saveLayer("than.png", body);
saveLayer("dau.png", head);
saveLayer("toc-sung.png", ears);
for (const e of expressions) {
  saveLayer(`mat-${e}.png`, eyes[e]);
  saveLayer(`may-${e}.png`, brows[e]);
}
saveLayer("may.png", brows["binh-thuong"]);
for (const [k, buf] of Object.entries(mouths)) {
  saveLayer(`mieng-${k}.png`, buf);
}

const pivots = {
  center: { x: BODY_CX1, y: GROUND_Y1 },
  "body-bottom-center": { x: BODY_CX1, y: GROUND_Y1 },
  "neck-joint": { x: NECK_X1, y: NECK_Y1 },
  "head-center": { x: HEAD_CX1, y: HEAD_CY1 },
  "hand-center": { x: BODY_CX1, y: GROUND_Y1 }
};

const layersMeta = [
  { zIndex: 1, id: "bong-do", file: "bong-do.png", pivotRule: "center", pivot: pivots.center },
  { zIndex: 2, id: "phia-sau", file: "phia-sau.png", pivotRule: "body-bottom-center", pivot: pivots["body-bottom-center"] },
  { zIndex: 3, id: "than", file: "than.png", pivotRule: "body-bottom-center", pivot: pivots["body-bottom-center"] },
  { zIndex: 4, id: "dau", file: "dau.png", pivotRule: "neck-joint", pivot: pivots["neck-joint"] },
  { zIndex: 5, id: "toc-sung", file: "toc-sung.png", pivotRule: "neck-joint", pivot: pivots["neck-joint"] },
  { zIndex: 6, id: "mat", file: "mat-binh-thuong.png", pivotRule: "neck-joint", variants: expressions.map((e) => `mat-${e}.png`), pivot: pivots["neck-joint"] },
  { zIndex: 7, id: "may", file: "may-binh-thuong.png", pivotRule: "neck-joint", variants: expressions.map((e) => `may-${e}.png`), pivot: pivots["neck-joint"] },
  { zIndex: 8, id: "mieng", file: "mieng-noi.png", pivotRule: "neck-joint", defaultVisible: false, variants: Object.keys(mouths).map((m) => `mieng-${m}.png`), pivot: pivots["neck-joint"] }
];

const meta = {
  slug: "hao-thien-khuyen",
  headDiameterPx: 386,
  canvas: { width: W1, height: H1, groundY: GROUND_Y1 },
  pivots,
  layers: layersMeta
};
fs.writeFileSync(path.join(__dirname, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`, "utf8");

// Update config.json cleanly
const cfgPath = path.join(__dirname, "config.json");
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {};
cfg.slug = "hao-thien-khuyen";
cfg.name = "Hạo Thiên Khuyển";
cfg.role = "Chó thần của Nhị Lang Thần, cắn chân Ngộ Không (Hồi 6)";
cfg.isHumanoid = false;
cfg.scaleFactor = 2;
cfg.headDiameterPx = 386;
cfg.palette = {
  outline: "#4D3B2E",
  background: "#f7f6f1",
  backgroundGrid: "#ecebe6",
  skin: "#faf5eb",
  primary: "#5c6372",
  secondary: "#cc382e",
  accent: "#f2c44c"
};
cfg.traits = [
  "Thân chó thần bốn chân linh hoạt, lông trắng ngà đốm xám đá",
  "Vòng cổ lụa đỏ đeo chuông vàng sáng trước ngực",
  "Đuôi xù cong hai màu vẫy phía sau và dấu kim ấn trên trán"
];
cfg.prop = null;
fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");

// Compose visual preview sheet.png (Full pose normal + Full pose fierce bark + 6 expressions)
const sheetW = 1950;
const sheetH = 666;
const sheet = createRgba(sheetW, sheetH);
drawGrid(sheet, sheetW, sheetH, 48, [247, 246, 241, 255], [236, 235, 230, 255]);

const composePose = (expr, mouthKey) => {
  const buf = createRgba();
  compositeRgba(buf, W, H, shadow, W, H);
  compositeRgba(buf, W, H, tail, W, H);
  compositeRgba(buf, W, H, body, W, H);
  compositeRgba(buf, W, H, head, W, H);
  compositeRgba(buf, W, H, ears, W, H);
  compositeRgba(buf, W, H, eyes[expr], W, H);
  compositeRgba(buf, W, H, brows[expr], W, H);
  if (mouthKey && mouths[mouthKey]) compositeRgba(buf, W, H, mouths[mouthKey], W, H);
  return downsampleRgba(buf, W, H, 4); // 492x550 preview pose
};

const poseNormal = composePose("binh-thuong", "cuoi");
const poseFierce = composePose("gian", "gian");
compositeRgba(sheet, sheetW, sheetH, poseNormal.data, poseNormal.width, poseNormal.height, 28, 70);
compositeRgba(sheet, sheetW, sheetH, poseFierce.data, poseFierce.width, poseFierce.height, 490, 70);

const exprMouthMap = { vui: "cuoi", gian: "gian", buon: "buon", "ngac-nhien": "ngac-nhien" };
expressions.forEach((expr, idx) => {
  const buf = createRgba();
  compositeRgba(buf, W, H, head, W, H);
  compositeRgba(buf, W, H, ears, W, H);
  compositeRgba(buf, W, H, eyes[expr], W, H);
  compositeRgba(buf, W, H, brows[expr], W, H);
  if (exprMouthMap[expr]) compositeRgba(buf, W, H, mouths[exprMouthMap[expr]], W, H);
  const ds = downsampleRgba(buf, W, H, 4);
  const tile = cropRgba(ds.data, ds.width, ds.height, 175, 165, 290, 290);
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  compositeRgba(sheet, sheetW, sheetH, tile, 290, 290, 1020 + col * 305, 42 + row * 300);
});

writePng(path.join(__dirname, "sheet.png"), sheetW, sheetH, sheet);
console.log(`Rendered Hạo Thiên Khuyển (${W1}x${H1}, ${fs.readdirSync(LAYERS_DIR).length} layers) in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
