#!/usr/bin/env node
/**
 * Deterministic 2D Chibi renderer for Duong Tang (nhan-vat/duong-tang).
 * Implements:
 * - Supersampling 3x3
 * - Signed-distance mask rasterization
 * - Separable Gaussian mask smoothing (~0.011D)
 * - Exact Euclidean Distance Transform outline (#060503, ~0.031D)
 * - Transparent layer exports + meta.json + full character sheet.png
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG_PATH = path.join(__dirname, "config.json");
const META_PATH = path.join(__dirname, "meta.json");
const LAYERS_DIR = path.join(__dirname, "layers");
const SHEET_PATH = path.join(__dirname, "sheet.png");

const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
const P = cfg.proportions;
const PAL = cfg.palette;
const D1 = cfg.headDiameterPx; // 193 * k
const SS = 3; // 3x3 supersampling
const D = D1 * SS;

// Single-character layer canvas in 1x pixels
const CHAR_W1 = Math.round(D1 * 2.45);
const CHAR_H1 = Math.round(D1 * 2.75);
const CHAR_W = CHAR_W1 * SS;
const CHAR_H = CHAR_H1 * SS;

// Anchor geometry in SS space
const groundY = Math.round(D * 2.52);
const bodyCx = Math.round(D * 0.95);
const bodyBottomY = groundY;
const bodyTopY = bodyBottomY - D * P.bodyHeightD;
const headCx = bodyCx + D * P.headOffsetXD;
const headCy = bodyTopY + D * P.headOverlapTopD - D * 0.5;
const neckJointY = bodyTopY + D * (P.headOverlapTopD * 0.5);
const faceCx = headCx + D * P.faceOffsetXD;
const eyeY = headCy;
const handCx = headCx + D * P.handOffsetFromHeadXD;
const handCy = bodyTopY + D * (P.bodyHeightD * 0.5);

const OUTLINE_W = D * P.outlineBodyD;
const EYE_STROKE_W = D * P.outlineEyeBrowD;
const INNER_STROKE_W = D * 0.018;
const GAUSS_SIGMA = D * P.maskSmoothGaussianD;

// ---------- Color & PNG Utilities ----------

function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    alpha
  ];
}

const COL_OUTLINE = hexToRgba(PAL.outline);
const COL_SKIN = hexToRgba(PAL.skin);
const COL_BG = hexToRgba(PAL.background);
const COL_GRID = hexToRgba(PAL.backgroundGrid);
const COL_PRIMARY = hexToRgba(PAL.primary);
const COL_PRIMARY_SHADE = [174, 48, 37, 255]; // 1 simple subtle shade on kasaya
const COL_SECONDARY = hexToRgba(PAL.secondary);
const COL_ACCENT = hexToRgba(PAL.accent);
const COL_HEM = hexToRgba(PAL.hemDark);
const COL_WOOD = hexToRgba(PAL.wood);
const COL_WHITE = [255, 255, 255, 255];
const COL_BLUSH = [244, 162, 156, 175];
const COL_MOUTH_FILL = [201, 93, 93, 255];
const COL_SHADOW = [6, 5, 3, 42];
const MOUTH_STROKE_W = D * 0.025;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function writePng(filePath, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter None
    const srcStart = y * width * 4;
    raw.set(rgba.subarray(srcStart, srcStart + width * 4), rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const out = Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
  fs.writeFileSync(filePath, out);
}

// ---------- Canvas / Mask / Smoothing / EDT ----------

function createRgba(w, h) {
  return new Uint8ClampedArray(w * h * 4);
}

function createMask(w, h) {
  return new Float32Array(w * h);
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
      const di = (dy * dw + (x + ox)) * 4;
      blendPixel(dst, di, src[si], src[si + 1], src[si + 2], sa);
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

function gaussianBlurMask(mask, w, h, sigma) {
  if (sigma < 0.3) return new Float32Array(mask);
  const radius = Math.max(1, Math.ceil(sigma * 2.5));
  const kLen = radius * 2 + 1;
  const kernel = new Float32Array(kLen);
  let sum = 0;
  for (let i = -radius; i <= radius; i += 1) {
    const val = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = val;
    sum += val;
  }
  for (let i = 0; i < kLen; i += 1) kernel[i] /= sum;

  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);

  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      let acc = 0;
      for (let k = -radius; k <= radius; k += 1) {
        const sx = x + k < 0 ? 0 : (x + k >= w ? w - 1 : x + k);
        acc += mask[row + sx] * kernel[k + radius];
      }
      tmp[row + x] = acc;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let acc = 0;
      for (let k = -radius; k <= radius; k += 1) {
        const sy = y + k < 0 ? 0 : (y + k >= h ? h - 1 : y + k);
        acc += tmp[sy * w + x] * kernel[k + radius];
      }
      out[y * w + x] = acc;
    }
  }
  return out;
}

// Felzenszwalb & Huttenlocher 1D squared distance transform
function edt1d(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q += 1) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k -= 1;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1] < q) k += 1;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

function euclideanDistanceOutside(binaryMask, w, h) {
  const INF = 1e12;
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    grid[i] = binaryMask[i] >= 0.5 ? 0 : INF;
  }
  const maxDim = Math.max(w, h);
  const f = new Float32Array(maxDim);
  const d = new Float32Array(maxDim);
  const v = new Int32Array(maxDim);
  const z = new Float32Array(maxDim + 1);

  // Columns
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y += 1) grid[y * w + x] = d[y];
  }
  // Rows
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) f[x] = grid[row + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x += 1) grid[row + x] = Math.sqrt(d[x]);
  }
  return grid;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Takes a raw shape mask, applies Gaussian smoothing (~0.011D), thresholds smoothly,
 * expands via Euclidean distance transform to draw outline (#060503), and fills interior
 * via fillFn(x, y) -> [r, g, b, a].
 */
function renderOutlinedMask(rawMask, w, h, outlineWidth, fillFn, sigma = GAUSS_SIGMA) {
  const smoothed = gaussianBlurMask(rawMask, w, h, sigma);
  const dist = euclideanDistanceOutside(smoothed, w, h);
  const rgba = createRgba(w, h);

  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const idx = row + x;
      const dOut = dist[idx];
      if (dOut > outlineWidth + 1.5) continue;

      const pi = idx * 4;
      // Outline alpha from distance transform
      const outlineAlpha = 1 - smoothstep(outlineWidth - 0.8, outlineWidth + 0.8, dOut);
      if (outlineAlpha > 0) {
        blendPixel(rgba, pi, COL_OUTLINE[0], COL_OUTLINE[1], COL_OUTLINE[2], outlineAlpha);
      }

      // Interior fill alpha from smoothed mask
      const fillAlpha = smoothstep(0.42, 0.58, smoothed[idx]);
      if (fillAlpha > 0) {
        const col = fillFn(x, y);
        if (col && col[3] > 0) {
          blendPixel(rgba, pi, col[0], col[1], col[2], fillAlpha * (col[3] / 255));
        }
      }
    }
  }
  return { rgba, smoothed };
}

// ---------- SDF & Drawing Primitives ----------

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

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

// Rounded bullet-shaped trapezoid body
function sdBulletBody(x, y) {
  const h = D * P.bodyHeightD;
  const topW = D * P.bodyTopWidthD;
  const botW = D * P.bodyBottomWidthD;
  const rTop = D * P.bodyTopRadiusD;
  const rBot = D * P.bodyBottomRadiusD;

  const ty = Math.max(0, Math.min(1, (y - bodyTopY) / h));
  const halfW = (topW * (1 - ty) + botW * ty) * 0.5;
  const r = rTop * (1 - ty) + rBot * ty;

  const dx = Math.abs(x - bodyCx) - (halfW - r);
  const dyTop = (bodyTopY + rTop) - y;
  const dyBot = y - (bodyBottomY - rBot);
  const dy = Math.max(dyTop, dyBot);

  if (dx > 0 && dy > 0) return Math.hypot(dx, dy) - r;
  return Math.max(dx, dy) - r;
}

function paintSdfToMask(mask, w, h, sdfFn, mode = "union") {
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const sd = sdfFn(x, y);
      const val = 1 - smoothstep(-1.0, 1.0, sd);
      if (mode === "union") {
        if (val > mask[row + x]) mask[row + x] = val;
      } else if (mode === "subtract") {
        mask[row + x] = Math.min(mask[row + x], 1 - val);
      }
    }
  }
}

function drawCapsuleStroke(rgba, w, h, ax, ay, bx, by, thickness, col) {
  const halfT = thickness * 0.5;
  const pad = Math.ceil(halfT + 2);
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - pad));
  const x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + pad));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by) - pad));
  const y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + pad));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const sd = sdSegment(x, y, ax, ay, bx, by) - halfT;
      const a = 1 - smoothstep(-0.9, 0.9, sd);
      if (a > 0) {
        blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
      }
    }
  }
}

function drawQuadBezierStroke(rgba, w, h, x0, y0, cx, cy, x1, y1, thickness, col, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push([
      mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
      mt * mt * y0 + 2 * mt * t * cy + t * t * y1
    ]);
  }
  const halfT = thickness * 0.5;
  const pad = Math.ceil(halfT + 3);
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const rx0 = Math.max(0, Math.floor(minX - pad));
  const rx1 = Math.min(w - 1, Math.ceil(maxX + pad));
  const ry0 = Math.max(0, Math.floor(minY - pad));
  const ry1 = Math.min(h - 1, Math.ceil(maxY + pad));

  for (let y = ry0; y <= ry1; y += 1) {
    for (let x = rx0; x <= rx1; x += 1) {
      let minD = Infinity;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const d = sdSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d < minD) minD = d;
      }
      const a = 1 - smoothstep(-0.9, 0.9, minD - halfT);
      if (a > 0) {
        blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
      }
    }
  }
}

function drawFilledEllipse(rgba, w, h, cx, cy, rx, ry, col) {
  const x0 = Math.max(0, Math.floor(cx - rx - 3));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx + 3));
  const y0 = Math.max(0, Math.floor(cy - ry - 3));
  const y1 = Math.min(h - 1, Math.ceil(cy + ry + 3));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const sd = sdEllipse(x, y, cx, cy, rx, ry);
      const a = 1 - smoothstep(-0.9, 0.9, sd);
      if (a > 0) {
        blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
      }
    }
  }
}

function drawFilledCircle(rgba, w, h, cx, cy, r, col) {
  drawFilledEllipse(rgba, w, h, cx, cy, r, r, col);
}

// ---------- Layer Generators ----------

function renderShadowLayer() {
  const rgba = createRgba(CHAR_W, CHAR_H);
  drawFilledEllipse(rgba, CHAR_W, CHAR_H, bodyCx, groundY, D * 0.4, D * 0.075, COL_SHADOW);
  return rgba;
}

function renderPropLayer() {
  // Tich truong 9 vong: tilted 12 deg top leaning right, passing through handCx, handCy, bottom touching groundY
  const rad = (cfg.prop.angleDeg * Math.PI) / 180;
  const ux = Math.sin(rad);
  const uy = -Math.cos(rad); // pointing UP along staff
  const nx = -uy; // perpendicular right
  const ny = ux;

  const tBottom = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBottom;
  const by = groundY - D * 0.04;

  const staffTopY = headCy - D * 0.48;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop;
  const ty = handCy + uy * tTop;

  const halfShaft = (D * cfg.prop.thicknessD) * 0.5;
  const mask = createMask(CHAR_W, CHAR_H);

  // Main wooden shaft
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdSegment(x, y, bx, by, tx, ty) - halfShaft);

  // Golden finial collar + lotus leaf loop + side rings at top of staff
  const finialCx = tx + ux * (D * 0.14);
  const finialCy = ty + uy * (D * 0.14);
  const ringOffsetX = D * 0.145;
  const ringR = D * 0.068;

  // Finial solid silhouette (loop + side rings + bottom gold ferrule)
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => {
    const dLoop = sdCircle(x, y, finialCx, finialCy, D * 0.145);
    const dCollar = sdSegment(
      x, y,
      tx - nx * D * 0.075, ty - ny * D * 0.075,
      tx + nx * D * 0.075, ty + ny * D * 0.075
    ) - D * 0.042;
    const dRingL = sdCircle(x, y, finialCx - nx * ringOffsetX - ux * D * 0.03, finialCy - ny * ringOffsetX - uy * D * 0.03, ringR);
    const dRingR = sdCircle(x, y, finialCx + nx * ringOffsetX - ux * D * 0.03, finialCy + ny * ringOffsetX - uy * D * 0.03, ringR);
    const dRingL2 = sdCircle(x, y, finialCx - nx * (ringOffsetX * 0.85) - ux * D * 0.11, finialCy - ny * (ringOffsetX * 0.85) - uy * D * 0.11, ringR * 0.82);
    const dRingR2 = sdCircle(x, y, finialCx + nx * (ringOffsetX * 0.85) - ux * D * 0.11, finialCy + ny * (ringOffsetX * 0.85) - uy * D * 0.11, ringR * 0.82);
    const dTip = sdCircle(x, y, finialCx + ux * D * 0.14, finialCy + uy * D * 0.14, D * 0.055);
    return Math.min(dLoop, dCollar, dRingL, dRingR, dRingL2, dRingR2, dTip);
  });

  // Cut subtle hole inside main finial loop so it reads as a Buddhist staff ring
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, finialCx, finialCy, D * 0.07), "subtract");

  const { rgba } = renderOutlinedMask(mask, CHAR_W, CHAR_H, OUTLINE_W * 0.92, (x, y) => {
    // Projection along staff from top
    const alongFromTop = (x - tx) * ux + (y - ty) * uy;
    const alongFromBot = (x - bx) * ux + (y - by) * uy;
    if (alongFromTop > -D * 0.07) return COL_SECONDARY; // gold finial & collar
    if (alongFromBot < D * 0.10) return COL_SECONDARY; // gold bottom tip
    return COL_WOOD;
  }, GAUSS_SIGMA * 0.85);

  // Subtle inner details on the finial rings
  drawFilledCircle(rgba, CHAR_W, CHAR_H, finialCx - nx * ringOffsetX - ux * D * 0.03, finialCy - ny * ringOffsetX - uy * D * 0.03, ringR * 0.36, COL_OUTLINE);
  drawFilledCircle(rgba, CHAR_W, CHAR_H, finialCx + nx * ringOffsetX - ux * D * 0.03, finialCy + ny * ringOffsetX - uy * D * 0.03, ringR * 0.36, COL_OUTLINE);

  return rgba;
}

function renderBodyLayer() {
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, sdBulletBody);

  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = (D * P.beltThicknessD) * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;

  const { rgba, smoothed } = renderOutlinedMask(mask, CHAR_W, CHAR_H, OUTLINE_W, (x, y) => {
    // Bottom hem band (0.22D)
    if (y >= hemTopY) return COL_HEM;

    // Belt (0.14D at ~50% height)
    if (Math.abs(y - beltY) <= beltHalf) return COL_SECONDARY;

    // Upper-right white inner monk collar (v-shape near neck/right shoulder)
    const collarLine = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.05)) * 0.55;
    if (y < collarLine && x > bodyCx - D * 0.14) {
      return COL_ACCENT;
    }

    // Diagonal golden kasaya trim from left shoulder down to right waist
    const diagY = bodyTopY + D * 0.18 + (x - (bodyCx - D * 0.25)) * 0.72;
    if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.045) {
      return COL_SECONDARY;
    }

    // Simple 1-tone left-side shade on kasaya
    if (x < bodyCx - D * 0.18 && y < hemTopY) {
      return COL_PRIMARY_SHADE;
    }

    return COL_PRIMARY;
  });

  // Thin internal seams (clamped inside smoothed body mask)
  const overlay = createRgba(CHAR_W, CHAR_H);
  // Belt top & bottom thin lines
  drawCapsuleStroke(overlay, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY - beltHalf, bodyCx + D * 0.5, beltY - beltHalf, INNER_STROKE_W, COL_OUTLINE);
  drawCapsuleStroke(overlay, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY + beltHalf, bodyCx + D * 0.5, beltY + beltHalf, INNER_STROKE_W, COL_OUTLINE);
  // Belt center clasp (small red-gold rectangle/circle)
  drawFilledCircle(overlay, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.048, COL_OUTLINE);
  drawFilledCircle(overlay, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.032, COL_PRIMARY);
  // Hem line
  drawCapsuleStroke(overlay, CHAR_W, CHAR_H, bodyCx - D * 0.5, hemTopY, bodyCx + D * 0.5, hemTopY, INNER_STROKE_W, COL_OUTLINE);

  // Diagonal kasaya sash thin borders (clipped cleanly above belt)
  const sx0 = bodyCx - D * 0.34, sy0 = bodyTopY + D * 0.12;
  const sx1 = bodyCx + D * 0.42, sy1 = bodyTopY + D * 0.66;
  const sashClipY = beltY - beltHalf;
  const clipLineToBelt = (ax, ay, bx, by) => {
    if (by <= sashClipY) return [ax, ay, bx, by];
    const t = (sashClipY - ay) / (by - ay || 1);
    return [ax, ay, ax + (bx - ax) * t, sashClipY];
  };
  const [u0x, u0y, u1x, u1y] = clipLineToBelt(sx0, sy0 - D * 0.045, sx1, sy1 - D * 0.045);
  const [l0x, l0y, l1x, l1y] = clipLineToBelt(sx0, sy0 + D * 0.045, sx1, sy1 + D * 0.045);
  drawCapsuleStroke(overlay, CHAR_W, CHAR_H, u0x, u0y, u1x, u1y, INNER_STROKE_W * 0.9, COL_OUTLINE);
  drawCapsuleStroke(overlay, CHAR_W, CHAR_H, l0x, l0y, l1x, l1y, INNER_STROKE_W * 0.9, COL_OUTLINE);

  // Prayer beads (trang hat) draped across upper chest
  const beadCount = 7;
  for (let i = 0; i < beadCount; i += 1) {
    const t = i / (beadCount - 1);
    const bx = bodyCx - D * 0.12 + t * D * 0.42;
    const by = bodyTopY + D * 0.14 + Math.sin(t * Math.PI) * D * 0.17;
    drawFilledCircle(overlay, CHAR_W, CHAR_H, bx, by, D * 0.036, COL_OUTLINE);
    drawFilledCircle(overlay, CHAR_W, CHAR_H, bx, by, D * 0.023, COL_WOOD);
  }

  // Mask internal details cleanly inside body silhouette
  for (let i = 0; i < CHAR_W * CHAR_H; i += 1) {
    const m = smoothstep(0.45, 0.55, smoothed[i]);
    if (m <= 0) continue;
    const pi = i * 4;
    const oa = (overlay[pi + 3] / 255) * m;
    if (oa > 0) {
      blendPixel(rgba, pi, overlay[pi], overlay[pi + 1], overlay[pi + 2], oa);
    }
  }

  return rgba;
}

function renderHeadLayer() {
  const mask = createMask(CHAR_W, CHAR_H);
  const headR = D * 0.5;
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, headR));
  const { rgba } = renderOutlinedMask(mask, CHAR_W, CHAR_H, OUTLINE_W, () => COL_SKIN);
  return rgba;
}

function renderHatLayer() {
  // Mu Ty Lu (Five-Buddha Crown) hugging the head contour on top/back-left
  // Forehead brim sits clearly above -0.27D so all 6 eyebrow expressions (up to -0.23D) stay unobstructed
  const headR = D * 0.5;
  const mask = createMask(CHAR_W, CHAR_H);

  const brimCurveY = (x) => {
    const dx = (x - headCx) / D;
    // Gentle arch over the forehead, slightly lower on the far left temple
    return headCy - D * (0.315 - 0.06 * dx - 0.09 * dx * dx);
  };

  // 1. Base cap + left side flap strictly aligned with head outer circle (viền ngoài trùng vòng đầu)
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, headR);
    const dCut = y - brimCurveY(x);
    // Back/side cloth flap on left side hugging the head circle smoothly
    const dBackFlap = Math.max(
      dHead,
      x - (headCx - D * 0.25),
      y - (headCy + D * 0.22)
    );
    return Math.min(Math.max(dHead, dCut), dBackFlap);
  });

  // 2. Five-petal rounded lotus crown (scallop lobes, soft & rounded) rising above top of head
  const petals = [
    { dx: -0.27, dy: -0.45, rx: 0.105, ry: 0.135 },
    { dx: -0.12, dy: -0.53, rx: 0.115, ry: 0.16 },
    { dx: 0.05, dy: -0.57, rx: 0.125, ry: 0.18 }, // center main lotus petal
    { dx: 0.21, dy: -0.52, rx: 0.11, ry: 0.15 },
    { dx: 0.34, dy: -0.43, rx: 0.092, ry: 0.12 }
  ];
  for (const pt of petals) {
    paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) =>
      sdEllipse(x, y, headCx + D * pt.dx, headCy + D * pt.dy, D * pt.rx, D * pt.ry)
    );
  }

  // 3. Small gold jewel orb on top-back crown dome
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) =>
    sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.63, D * 0.072)
  );

  const { rgba, smoothed } = renderOutlinedMask(mask, CHAR_W, CHAR_H, OUTLINE_W * 0.95, (x, y) => {
    // Gold jewel orb at top
    if (sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.63, D * 0.068) < 0) {
      return COL_SECONDARY;
    }
    // Gold headband rim hugging the forehead brim
    const rimY = brimCurveY(x) - D * 0.032;
    if (y > rimY - D * 0.036 && y < brimCurveY(x) + D * 0.02 && x > headCx - D * 0.30) {
      return COL_SECONDARY;
    }
    // Gold edge highlight on lotus petals above head circle
    const dMainHead = sdCircle(x, y, headCx, headCy, headR + D * 0.04);
    if (dMainHead > 0 && y < headCy - D * 0.36) {
      const inCenterCore =
        sdEllipse(x, y, headCx + D * 0.05, headCy - D * 0.54, D * 0.075, D * 0.115) < 0 ||
        sdEllipse(x, y, headCx - D * 0.12, headCy - D * 0.51, D * 0.065, D * 0.10) < 0 ||
        sdEllipse(x, y, headCx + D * 0.21, headCy - D * 0.49, D * 0.06, D * 0.092) < 0;
      return inCenterCore ? COL_PRIMARY : COL_SECONDARY;
    }
    return COL_PRIMARY;
  }, GAUSS_SIGMA * 0.9);

  // Subtle inner gold band divider line inside hat
  const overlay = createRgba(CHAR_W, CHAR_H);
  drawQuadBezierStroke(
    overlay, CHAR_W, CHAR_H,
    headCx - D * 0.30, brimCurveY(headCx - D * 0.30) - D * 0.068,
    headCx + D * 0.05, brimCurveY(headCx + D * 0.05) - D * 0.078,
    headCx + D * 0.42, brimCurveY(headCx + D * 0.42) - D * 0.068,
    INNER_STROKE_W * 0.9, COL_OUTLINE
  );
  // Center gold dot on central lotus petal
  drawFilledCircle(overlay, CHAR_W, CHAR_H, headCx + D * 0.05, headCy - D * 0.53, D * 0.03, COL_SECONDARY);

  for (let i = 0; i < CHAR_W * CHAR_H; i += 1) {
    const m = smoothstep(0.45, 0.55, smoothed[i]);
    if (m <= 0) continue;
    const pi = i * 4;
    const oa = (overlay[pi + 3] / 255) * m;
    if (oa > 0) blendPixel(rgba, pi, overlay[pi], overlay[pi + 1], overlay[pi + 2], oa);
  }

  return rgba;
}

function renderHandLayer() {
  const mask = createMask(CHAR_W, CHAR_H);
  const handR = (D * P.handDiameterD) * 0.5;
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, handCx, handCy, handR));
  const { rgba } = renderOutlinedMask(mask, CHAR_W, CHAR_H, OUTLINE_W, () => COL_SKIN);
  return rgba;
}

function renderEyeLayer(expr) {
  const rgba = createRgba(CHAR_W, CHAR_H);

  if (expr === "binh-thuong" || expr === "gian") {
    const gap = D * 0.31;
    const rx = D * 0.06;
    const ry = D * 0.075;
    for (const dir of [-1, 1]) {
      const ex = faceCx + dir * (gap * 0.5);
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, eyeY, rx, ry, COL_OUTLINE);
      drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.018, eyeY - D * 0.028, D * 0.022, COL_WHITE);
    }
  } else if (expr === "vui") {
    const gap = D * 0.38;
    const arcW = D * 0.23;
    const arcH = D * 0.07;
    for (const dir of [-1, 1]) {
      const ex = faceCx + dir * (gap * 0.5);
      drawQuadBezierStroke(
        rgba, CHAR_W, CHAR_H,
        ex - arcW * 0.5, eyeY + arcH * 0.45,
        ex, eyeY - arcH * 1.15,
        ex + arcW * 0.5, eyeY + arcH * 0.45,
        EYE_STROKE_W, COL_OUTLINE
      );
      // Blush 0.15 x 0.08D
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex + dir * D * 0.02, eyeY + D * 0.11, D * 0.075, D * 0.04, COL_BLUSH);
    }
  } else if (expr === "buon") {
    const gap = D * 0.31;
    const rx = D * 0.06;
    const ry = D * 0.066;
    const yOff = eyeY + D * 0.022;
    for (const dir of [-1, 1]) {
      const ex = faceCx + dir * (gap * 0.5);
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, yOff, rx, ry, COL_OUTLINE);
      drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.016, yOff - D * 0.022, D * 0.019, COL_WHITE);
    }
  } else if (expr === "ngac-nhien") {
    const gap = D * 0.31;
    const rx = D * 0.065;
    const ry = D * 0.085;
    for (const dir of [-1, 1]) {
      const ex = faceCx + dir * (gap * 0.5);
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, eyeY, rx, ry, COL_OUTLINE);
      drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.019, eyeY - D * 0.032, D * 0.025, COL_WHITE);
    }
  } else if (expr === "nham") {
    const gap = D * 0.32;
    const arcW = D * 0.23;
    const arcH = D * 0.05;
    for (const dir of [-1, 1]) {
      const ex = faceCx + dir * (gap * 0.5);
      drawQuadBezierStroke(
        rgba, CHAR_W, CHAR_H,
        ex - arcW * 0.5, eyeY - arcH * 0.3,
        ex, eyeY + arcH * 1.35,
        ex + arcW * 0.5, eyeY - arcH * 0.3,
        EYE_STROKE_W, COL_OUTLINE
      );
    }
  }
  return rgba;
}

function renderBrowLayer(expr) {
  const rgba = createRgba(CHAR_W, CHAR_H);
  const gap = expr === "vui" ? D * 0.36 : D * 0.31;
  const browHalfW = D * 0.075;

  for (const dir of [-1, 1]) {
    const bx = faceCx + dir * (gap * 0.5);
    if (expr === "binh-thuong" || expr === "vui" || expr === "nham") {
      const by = eyeY - D * 0.15;
      drawQuadBezierStroke(
        rgba, CHAR_W, CHAR_H,
        bx - browHalfW, by + D * 0.015,
        bx, by - D * 0.038,
        bx + browHalfW, by + D * 0.015,
        EYE_STROKE_W * 0.9, COL_OUTLINE
      );
    } else if (expr === "gian") {
      // Inner end lower than outer end by 0.06D
      const by = eyeY - D * 0.145;
      const innerX = bx - dir * browHalfW;
      const outerX = bx + dir * browHalfW;
      drawCapsuleStroke(
        rgba, CHAR_W, CHAR_H,
        innerX, by + D * 0.03,
        outerX, by - D * 0.03,
        EYE_STROKE_W * 0.95, COL_OUTLINE
      );
    } else if (expr === "buon") {
      // Inner end higher than outer end by 0.05D
      const by = eyeY - D * 0.145;
      const innerX = bx - dir * browHalfW;
      const outerX = bx + dir * browHalfW;
      drawCapsuleStroke(
        rgba, CHAR_W, CHAR_H,
        innerX, by - D * 0.025,
        outerX, by + D * 0.025,
        EYE_STROKE_W * 0.92, COL_OUTLINE
      );
    } else if (expr === "ngac-nhien") {
      // Raised high, 0.23D above eye
      const by = eyeY - D * 0.23;
      drawQuadBezierStroke(
        rgba, CHAR_W, CHAR_H,
        bx - browHalfW, by + D * 0.02,
        bx, by - D * 0.045,
        bx + browHalfW, by + D * 0.02,
        EYE_STROKE_W * 0.9, COL_OUTLINE
      );
    }
  }
  return rgba;
}

function renderMouthLayer(kind) {
  const rgba = createRgba(CHAR_W, CHAR_H);
  const mx = faceCx;
  const my = eyeY + D * 0.145;
  const sw = MOUTH_STROKE_W;
  if (kind === "cuoi") {
    const w = D * 0.12, h = D * 0.042;
    drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my - h * 0.35, mx, my + h * 1.15, mx + w * 0.5, my - h * 0.35, sw, COL_OUTLINE);
  } else if (kind === "gian") {
    const w = D * 0.105, h = D * 0.036;
    drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my + h * 0.55, mx, my - h * 0.95, mx + w * 0.5, my + h * 0.55, sw * 1.05, COL_OUTLINE);
  } else if (kind === "buon") {
    const w = D * 0.10, h = D * 0.032;
    drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my + h * 0.45, mx, my - h * 0.85, mx + w * 0.5, my + h * 0.45, sw * 0.95, COL_OUTLINE);
  } else if (kind === "ngac-nhien") {
    const rx = D * 0.034, ry = D * 0.044;
    drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx + sw * 0.45, ry + sw * 0.45, COL_OUTLINE);
    drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx, ry, COL_MOUTH_FILL);
  } else if (kind === "noi") {
    const rx = D * 0.048, ry = D * 0.038;
    drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx + sw * 0.45, ry + sw * 0.45, COL_OUTLINE);
    drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx, ry, COL_MOUTH_FILL);
  }
  return rgba;
}

// ---------- Sheet Builder ----------

function drawBackgroundGrid(rgba, w, h, gridStep) {
  for (let y = 0; y < h; y += 1) {
    const isGridY = (y % gridStep) < 2;
    for (let x = 0; x < w; x += 1) {
      const isGridX = (x % gridStep) < 2;
      const col = (isGridX || isGridY) ? COL_GRID : COL_BG;
      const idx = (y * w + x) * 4;
      rgba[idx] = col[0];
      rgba[idx + 1] = col[1];
      rgba[idx + 2] = col[2];
      rgba[idx + 3] = 255;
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
      out[di] = src[si];
      out[di + 1] = src[si + 1];
      out[di + 2] = src[si + 2];
      out[di + 3] = src[si + 3];
    }
  }
  return out;
}

function main() {
  fs.mkdirSync(LAYERS_DIR, { recursive: true });

  console.log("Rendering Duong Tang layers at 3x3 supersampling...");
  const shadowSS = renderShadowLayer();
  const propSS = renderPropLayer();
  const bodySS = renderBodyLayer();
  const headSS = renderHeadLayer();
  const hatSS = renderHatLayer();
  const handSS = renderHandLayer();

  const eyeLayersSS = {};
  const browLayersSS = {};
  for (const expr of cfg.expressions) {
    eyeLayersSS[expr] = renderEyeLayer(expr);
    browLayersSS[expr] = renderBrowLayer(expr);
  }
  const mouthKinds = ["cuoi", "gian", "buon", "ngac-nhien", "noi"];
  const mouthLayersSS = {};
  for (const mk of mouthKinds) {
    mouthLayersSS[mk] = renderMouthLayer(mk);
  }

  // Export downsampled 1x transparent layers
  const saveLayer = (filename, bufSS) => {
    const ds = downsampleRgba(bufSS, CHAR_W, CHAR_H, SS);
    writePng(path.join(LAYERS_DIR, filename), ds.width, ds.height, ds.data);
  };

  saveLayer("bong-do.png", shadowSS);
  saveLayer("dao-cu.png", propSS);
  saveLayer("than.png", bodySS);
  saveLayer("dau.png", headSS);
  saveLayer("toc-sung.png", hatSS);
  saveLayer("ban-tay.png", handSS);
  for (const expr of cfg.expressions) {
    saveLayer(`mat-${expr}.png`, eyeLayersSS[expr]);
    saveLayer(`may-${expr}.png`, browLayersSS[expr]);
  }
  // Default brow alias for tools expecting may.png
  saveLayer("may.png", browLayersSS["binh-thuong"]);
  for (const mk of mouthKinds) {
    saveLayer(`mieng-${mk}.png`, mouthLayersSS[mk]);
  }

  // Update meta.json with exact 1x pixel pivots matching exported layers
  const meta = {
    slug: cfg.slug,
    headDiameterPx: D1,
    canvas: {
      width: CHAR_W1,
      height: CHAR_H1,
      groundY: Math.round(groundY / SS)
    },
    pivots: {
      "center": { x: Math.round(bodyCx / SS), y: Math.round(groundY / SS) },
      "body-bottom-center": { x: Math.round(bodyCx / SS), y: Math.round(bodyBottomY / SS) },
      "neck-joint": { x: Math.round(headCx / SS), y: Math.round(neckJointY / SS) },
      "head-center": { x: Math.round(headCx / SS), y: Math.round(headCy / SS) },
      "hand-center": { x: Math.round(handCx / SS), y: Math.round(handCy / SS) }
    },
    layers: [
      { zIndex: 1, id: "bong-do", file: "bong-do.png", pivotRule: "center" },
      { zIndex: 2, id: "dao-cu", file: "dao-cu.png", pivotRule: "hand-center" },
      { zIndex: 3, id: "than", file: "than.png", pivotRule: "body-bottom-center" },
      { zIndex: 4, id: "dau", file: "dau.png", pivotRule: "neck-joint" },
      { zIndex: 5, id: "toc-sung", file: "toc-sung.png", pivotRule: "neck-joint" },
      { zIndex: 6, id: "mat", file: "mat-binh-thuong.png", pivotRule: "neck-joint", variants: cfg.expressions.map((e) => `mat-${e}.png`) },
      { zIndex: 7, id: "may", file: "may-binh-thuong.png", pivotRule: "neck-joint", variants: cfg.expressions.map((e) => `may-${e}.png`) },
      { zIndex: 8, id: "mieng", file: "mieng-noi.png", defaultVisible: false, pivotRule: "neck-joint", variants: mouthKinds.map((mk) => `mieng-${mk}.png`) },
      { zIndex: 9, id: "ban-tay", file: "ban-tay.png", pivotRule: "hand-center" }
    ]
  };
  for (const l of meta.layers) l.pivot = meta.pivots[l.pivotRule];
  fs.writeFileSync(META_PATH, `${JSON.stringify(meta, null, 2)}\n`, "utf8");

  // ---------- Compose sheet.png ----------
  // Layout (1x pixels):
  // Top row: Pose 1 (holding staff) + Pose 2 (standing without hand), spaced 2.7D center-to-center on same baseline
  // Right block: 2x3 grid of the 6 expressions (head + hat + eye + brow)
  const poseSpacing1 = Math.round(D1 * P.multiCharacterSpacingD); // 2.7D
  const sheetW1 = Math.round(D1 * 9.8);
  const sheetH1 = Math.round(D1 * 3.35);
  const sheet = createRgba(sheetW1, sheetH1);
  drawBackgroundGrid(sheet, sheetW1, sheetH1, Math.round(D1 * 0.25));

  const composePose1x = (withProp, expr) => {
    const tmpSS = createRgba(CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, shadowSS, CHAR_W, CHAR_H);
    if (withProp) compositeRgba(tmpSS, CHAR_W, CHAR_H, propSS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, bodySS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, headSS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, hatSS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, eyeLayersSS[expr], CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, browLayersSS[expr], CHAR_W, CHAR_H);
    if (withProp) compositeRgba(tmpSS, CHAR_W, CHAR_H, handSS, CHAR_W, CHAR_H);
    return downsampleRgba(tmpSS, CHAR_W, CHAR_H, SS);
  };

  const poseProp = composePose1x(true, "binh-thuong");
  const poseIdle = composePose1x(false, "binh-thuong");

  const poseY = Math.round(D1 * 0.35);
  const pose1X = Math.round(D1 * 0.35);
  const pose2X = pose1X + poseSpacing1;

  compositeRgba(sheet, sheetW1, sheetH1, poseProp.data, poseProp.width, poseProp.height, pose1X, poseY);
  compositeRgba(sheet, sheetW1, sheetH1, poseIdle.data, poseIdle.width, poseIdle.height, pose2X, poseY);

  // 6 expression head tiles in 3 columns x 2 rows on the right side
  const headCropX1 = Math.round((headCx - D * 0.68) / SS);
  const headCropY1 = Math.round((headCy - D * 0.80) / SS);
  const headCropW1 = Math.round(D1 * 1.36);
  const headCropH1 = Math.round(D1 * 1.42);

  const gridStartX = Math.round(D1 * 5.25);
  const gridStartY = Math.round(D1 * 0.22);
  const cellW = Math.round(D1 * 1.48);
  const cellH = Math.round(D1 * 1.48);

  const exprToMouth = { "vui": "cuoi", "gian": "gian", "buon": "buon", "ngac-nhien": "ngac-nhien" };
  cfg.expressions.forEach((expr, idx) => {
    const tmpSS = createRgba(CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, headSS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, hatSS, CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, eyeLayersSS[expr], CHAR_W, CHAR_H);
    compositeRgba(tmpSS, CHAR_W, CHAR_H, browLayersSS[expr], CHAR_W, CHAR_H);
    const mKey = exprToMouth[expr];
    if (mKey && mouthLayersSS[mKey]) {
      compositeRgba(tmpSS, CHAR_W, CHAR_H, mouthLayersSS[mKey], CHAR_W, CHAR_H);
    }
    const ds = downsampleRgba(tmpSS, CHAR_W, CHAR_H, SS);
    const tile = cropRgba(ds.data, ds.width, ds.height, headCropX1, headCropY1, headCropW1, headCropH1);

    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const tx = gridStartX + col * cellW;
    const ty = gridStartY + row * cellH;
    compositeRgba(sheet, sheetW1, sheetH1, tile, headCropW1, headCropH1, tx, ty);
  });

  writePng(SHEET_PATH, sheetW1, sheetH1, sheet);
  console.log(`Done! Exported sheet.png (${sheetW1}x${sheetH1}) and ${fs.readdirSync(LAYERS_DIR).length} layers.`);
}

main();
