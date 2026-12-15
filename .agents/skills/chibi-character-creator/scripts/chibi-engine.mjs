/**
 * Shared deterministic 2D Chibi rendering engine for Antigravity (chibi-character-creator).
 * Pure Node.js (zero external npm dependencies):
 * - High-res 2x export with supersampled anti-aliasing
 * - Signed-distance mask rasterization + smooth bevel / capsule / bezier primitives
 * - Separable Gaussian mask smoothing (~0.010D)
 * - Exact Euclidean Distance Transform warm-ink outline (#2B1D14)
 * - Multi-tone cel-shading, warm rim highlights, neck contact shadow, feathered ground shadow
 * - Rich two-sparkle eyes with lower iris crescent
 * - Transparent PNG layer export + meta.json + full character sheet.png
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export const WARM_INK_HEX = "#4D3B2E";

/**
 * Gently harmonize raw digital hex colors into a warm storybook watercolor/gouache
 * palette so characters blend naturally into hand-illustrated backgrounds.
 */
export function harmonizeStorybookColor(rgba) {
  const [r, g, b, a = 255] = rgba;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max > 0 ? (max - min) / max : 0;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const desatAmt = sat > 0.42 ? (sat - 0.42) * 0.24 : 0;
  let dr = r + (lum - r) * desatAmt;
  let dg = g + (lum - g) * desatAmt;
  let db = b + (lum - b) * desatAmt;
  // Lift near-black hairs/beards slightly toward warm ink-charcoal so they never look like harsh flat cutouts
  if (lum < 48) {
    dr = dr * 0.72 + 64 * 0.28;
    dg = dg * 0.72 + 50 * 0.28;
    db = db * 0.72 + 42 * 0.28;
  }
  const warmPull = lum > 55 ? 0.085 : 0.05;
  return [
    clampByte(dr * (1 - warmPull) + 246 * warmPull),
    clampByte(dg * (1 - warmPull) + 235 * warmPull),
    clampByte(db * (1 - warmPull) + 214 * warmPull),
    a
  ];
}

/**
 * Deterministic fine watercolor paper texture (-1 .. +1) for organic hand-painted feel.
 */
export function paperGrain(x, y) {
  const n1 = Math.sin(x * 0.19 + y * 0.13) * Math.cos(x * 0.07 - y * 0.23);
  const n2 = Math.sin(x * 0.47 - y * 0.31 + n1 * 1.7) * 0.5;
  const n3 = Math.sin(x * 0.045 + y * 0.052) * Math.cos(x * 0.038 - y * 0.041) * 0.65;
  return (n1 * 0.35 + n2 * 0.30 + n3 * 0.35);
}

export function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    alpha
  ];
}

export function clampByte(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : Math.round(v));
}

export function mixRgba(a, b, t) {
  const k = t < 0 ? 0 : (t > 1 ? 1 : t);
  const mk = 1 - k;
  return [
    clampByte(a[0] * mk + b[0] * k),
    clampByte(a[1] * mk + b[1] * k),
    clampByte(a[2] * mk + b[2] * k),
    clampByte((a[3] ?? 255) * mk + (b[3] ?? 255) * k)
  ];
}

export function shadeColor(rgba, factor = 0.82) {
  return [
    clampByte(rgba[0] * factor),
    clampByte(rgba[1] * factor),
    clampByte(rgba[2] * factor),
    rgba[3] ?? 255
  ];
}

/**
 * Warm cel-shading shadow: darkens while shifting slightly toward warm umber/plum
 * so shadows feel illustrated rather than muddy grey.
 */
export function warmShade(rgba, amount = 0.18) {
  const f = 1 - amount;
  return [
    clampByte(rgba[0] * (f + amount * 0.10)),
    clampByte(rgba[1] * (f - amount * 0.04)),
    clampByte(rgba[2] * (f - amount * 0.02)),
    rgba[3] ?? 255
  ];
}

/**
 * Warm sunlight highlight: brightens slightly toward soft cream (#FFF7E6).
 */
export function warmTint(rgba, amount = 0.22) {
  return mixRgba(rgba, [255, 247, 230, rgba[3] ?? 255], amount);
}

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

export function writePng(filePath, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    const srcStart = y * width * 4;
    raw.set(rgba.subarray(srcStart, srcStart + width * 4), rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const out = Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
  fs.writeFileSync(filePath, out);
}

export function createRgba(w, h) {
  return new Uint8ClampedArray(w * h * 4);
}

export function createMask(w, h) {
  return new Float32Array(w * h);
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function blendPixel(buf, idx, r, g, b, aNorm) {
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

export function compositeRgba(dst, dw, dh, src, sw, sh, ox = 0, oy = 0) {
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

export function downsampleRgba(src, sw, sh, factor) {
  if (factor === 1) return { width: sw, height: sh, data: src };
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

export function gaussianBlurMask(mask, w, h, sigma) {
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

export function euclideanDistanceOutside(binaryMask, w, h) {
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

  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y += 1) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) f[x] = grid[row + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x += 1) grid[row + x] = Math.sqrt(d[x]);
  }
  return grid;
}

export function sdCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) - r;
}

export function sdEllipse(x, y, cx, cy, rx, ry) {
  const nx = (x - cx) / rx;
  const ny = (y - cy) / ry;
  const k0 = Math.hypot(nx, ny);
  if (k0 === 0) return -Math.min(rx, ry);
  const k1 = Math.hypot(nx / rx, ny / ry);
  return (k0 * (k0 - 1)) / k1;
}

export function sdRotatedEllipse(x, y, cx, cy, rx, ry, angleRad) {
  const dx = x - cx;
  const dy = y - cy;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const lx = dx * c + dy * s;
  const ly = -dx * s + dy * c;
  return sdEllipse(lx, ly, 0, 0, rx, ry);
}

export function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

export function sdRoundedBox(px, py, cx, cy, hx, hy, r) {
  const qx = Math.abs(px - cx) - hx + r;
  const qy = Math.abs(py - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Smooth minimum for organic SDF blending (avoids sharp 90-degree joints).
 */
export function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/**
 * Smooth maximum for soft rounded cutouts (eliminates harsh square corners).
 */
export function smax(a, b, k) {
  return -smin(-a, -b, k);
}

export function paintSdfToMask(mask, w, h, sdfFn, mode = "union") {
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const sd = sdfFn(x, y);
      const val = 1 - smoothstep(-1.0, 1.0, sd);
      if (mode === "union") {
        if (val > mask[row + x]) mask[row + x] = val;
      } else if (mode === "subtract") {
        mask[row + x] = Math.min(mask[row + x], 1 - val);
      } else if (mode === "intersect") {
        mask[row + x] = Math.min(mask[row + x], val);
      }
    }
  }
}

export function drawCapsuleStroke(rgba, w, h, ax, ay, bx, by, thickness, col) {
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
      if (a > 0) blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}

export function drawQuadBezierStroke(rgba, w, h, x0, y0, cx, cy, x1, y1, thickness, col, steps = 28) {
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
      if (a > 0) blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}

/**
 * Tapered ink-brush quadratic Bezier stroke for calligraphy brows, lashes, hair & cloth folds.
 */
export function drawTaperedQuadBezier(rgba, w, h, x0, y0, cx, cy, x1, y1, rStart, rMid, rEnd, col, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const r = mt * mt * rStart + 2 * mt * t * rMid + t * t * rEnd;
    pts.push([px, py, r * 0.5]);
  }
  const maxR = Math.max(rStart, rMid, rEnd) * 0.5;
  const pad = Math.ceil(maxR + 3);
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
      let minSd = Infinity;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [ax, ay, ar] = pts[i];
        const [bx, by, br] = pts[i + 1];
        const pax = x - ax, pay = y - ay;
        const bax = bx - ax, bay = by - ay;
        const denom = bax * bax + bay * bay;
        const t = denom === 0 ? 0 : Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom));
        const d = Math.hypot(pax - bax * t, pay - bay * t) - (ar * (1 - t) + br * t);
        if (d < minSd) minSd = d;
      }
      const a = 1 - smoothstep(-0.9, 0.9, minSd);
      if (a > 0) blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}

export function drawFilledEllipse(rgba, w, h, cx, cy, rx, ry, col) {
  const x0 = Math.max(0, Math.floor(cx - rx - 3));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx + 3));
  const y0 = Math.max(0, Math.floor(cy - ry - 3));
  const y1 = Math.min(h - 1, Math.ceil(cy + ry + 3));
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const sd = sdEllipse(x, y, cx, cy, rx, ry);
      const a = 1 - smoothstep(-0.9, 0.9, sd);
      if (a > 0) blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], a * (col[3] / 255));
    }
  }
}

export function drawSoftRadialGlow(rgba, w, h, cx, cy, rx, ry, col, power = 1.6) {
  const x0 = Math.max(0, Math.floor(cx - rx - 2));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx + 2));
  const y0 = Math.max(0, Math.floor(cy - ry - 2));
  const y1 = Math.min(h - 1, Math.ceil(cy + ry + 2));
  const baseA = (col[3] ?? 255) / 255;
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y - cy) / ry;
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x - cx) / rx;
      const r2 = nx * nx + ny * ny;
      if (r2 >= 1) continue;
      const falloff = Math.pow(1 - Math.sqrt(r2), power);
      if (falloff > 0.002) {
        blendPixel(rgba, (y * w + x) * 4, col[0], col[1], col[2], falloff * baseA);
      }
    }
  }
}

export function drawFilledCircle(rgba, w, h, cx, cy, r, col) {
  drawFilledEllipse(rgba, w, h, cx, cy, r, r, col);
}

export function drawBackgroundGrid(rgba, w, h, gridStep, bgCol, gridCol) {
  for (let y = 0; y < h; y += 1) {
    const isGridY = (y % gridStep) < 2;
    for (let x = 0; x < w; x += 1) {
      const isGridX = (x % gridStep) < 2;
      const col = (isGridX || isGridY) ? gridCol : bgCol;
      const idx = (y * w + x) * 4;
      rgba[idx] = col[0];
      rgba[idx + 1] = col[1];
      rgba[idx + 2] = col[2];
      rgba[idx + 3] = 255;
    }
  }
}

export function cropRgba(src, sw, sh, cx0, cy0, cw, ch) {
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

/**
 * Create a full character rendering context from a character's config.json.
 * Supports scaleFactor k (default 2 for crisp 2x export).
 */
export function createChibiContext(cfg, opts = {}) {
  const P = cfg.proportions;
  const PAL = cfg.palette;
  const k = opts.scaleFactor ?? cfg.scaleFactor ?? 1;
  const baseD1 = Math.round(193 * k);
  const D1 = opts.scaleFactor ? baseD1 : (cfg.headDiameterPx || baseD1);
  // At 2x export (D1=386), SS=2 gives 772px internal head = effective 4x AA at 1x display.
  // At 1x export (D1=193), SS=3 gives 579px internal head.
  const SS = opts.ss ?? (D1 >= 300 ? 2 : 3);
  const D = D1 * SS;

  const CHAR_W1 = Math.round(D1 * 2.55);
  const CHAR_H1 = Math.round(D1 * 2.85);
  const CHAR_W = CHAR_W1 * SS;
  const CHAR_H = CHAR_H1 * SS;

  const groundY = Math.round(D * 2.60);
  const bodyCx = Math.round(D * 1.02);
  const bodyBottomY = groundY;
  const bodyTopY = bodyBottomY - D * P.bodyHeightD;
  const headCx = bodyCx + D * P.headOffsetXD;
  const headCy = bodyTopY + D * P.headOverlapTopD - D * 0.5;
  const neckJointY = bodyTopY + D * (P.headOverlapTopD * 0.5);
  const faceCx = headCx + D * P.faceOffsetXD;
  const eyeY = headCy;
  const handCx = headCx + D * P.handOffsetFromHeadXD;
  const handCy = bodyTopY + D * (P.bodyHeightD * 0.5);

  // Refined, delicate storybook ink line weights matching hand-illustrated backgrounds
  const OUTLINE_W = D * 0.0148;
  const EYE_STROKE_W = D * 0.0205;
  const INNER_STROKE_W = D * 0.0092;
  const MOUTH_STROKE_W = D * 0.0165;
  const GAUSS_SIGMA = D * 0.0068;

  const colors = {};
  for (const [key, v] of Object.entries(PAL)) {
    if (typeof v === "string" && v.startsWith("#")) {
      const raw = hexToRgba(v);
      colors[key] = (key === "background" || key === "backgroundGrid" || key === "outline")
        ? raw
        : harmonizeStorybookColor(raw);
    }
  }
  // Warm sepia ink matching watercolor storybook backgrounds (#433327)
  const warmInk = hexToRgba(opts.warmInkHex || WARM_INK_HEX);
  colors.outline = warmInk;
  colors.innerInk = mixRgba(warmInk, [106, 78, 56, 255], 0.34);
  colors.white = [255, 252, 244, 255];
  colors.blush = [235, 146, 134, 145];
  colors.subtleBlush = [235, 148, 134, 72];
  colors.mouthFill = [194, 96, 88, 255];
  colors.shadow = [62, 44, 30, 58];
  colors.irisWarm = [118, 74, 48, 255];

  const colOutline = colors.outline;
  const colInnerInk = colors.innerInk;

  function renderOutlinedMask(rawMask, outlineWidth, fillFn, sigma = GAUSS_SIGMA, outlineCol = colOutline) {
    const smoothed = gaussianBlurMask(rawMask, CHAR_W, CHAR_H, sigma);
    const dist = euclideanDistanceOutside(smoothed, CHAR_W, CHAR_H);
    const rgba = createRgba(CHAR_W, CHAR_H);

    for (let y = 0; y < CHAR_H; y += 1) {
      const row = y * CHAR_W;
      for (let x = 0; x < CHAR_W; x += 1) {
        const idx = row + x;
        const dOut = dist[idx];
        if (dOut > outlineWidth + 1.5) continue;

        const pi = idx * 4;
        const outlineAlpha = 1 - smoothstep(outlineWidth - 0.85, outlineWidth + 0.85, dOut);
        if (outlineAlpha > 0) {
          blendPixel(rgba, pi, outlineCol[0], outlineCol[1], outlineCol[2], outlineAlpha * (outlineCol[3] / 255));
        }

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

  function applyClampedOverlay(baseRgba, overlayRgba, smoothedMask) {
    for (let i = 0; i < CHAR_W * CHAR_H; i += 1) {
      const m = smoothstep(0.45, 0.55, smoothedMask[i]);
      if (m <= 0) continue;
      const pi = i * 4;
      const oa = (overlayRgba[pi + 3] / 255) * m;
      if (oa > 0) blendPixel(baseRgba, pi, overlayRgba[pi], overlayRgba[pi + 1], overlayRgba[pi + 2], oa);
    }
  }

  /**
   * Apply soft storybook watercolor/gouache shading, warm paper grain, vertical drape depth,
   * and head-to-body contact shadow onto any rendered body layer.
   */
  function applyBodyCelShading(bodyRgba, smoothedMask, opts = {}) {
    const shadowStrength = opts.shadowStrength ?? 0.17;
    const rimStrength = opts.rimStrength ?? 0.13;
    const neckShadowStrength = opts.neckShadowStrength ?? 0.22;
    const h = D * P.bodyHeightD;
    const topW = D * P.bodyTopWidthD;
    const botW = D * P.bodyBottomWidthD;

    const shadeOverlay = createRgba(CHAR_W, CHAR_H);
    const shadeCol = [68, 46, 34, 255];
    const rimCol = [255, 248, 232, 255];

    for (let y = Math.max(0, Math.floor(bodyTopY - D * 0.05)); y < Math.min(CHAR_H, Math.ceil(bodyBottomY + D * 0.05)); y += 1) {
      const ty = Math.max(0, Math.min(1, (y - bodyTopY) / h));
      const halfW = (topW * (1 - ty) + botW * ty) * 0.5;
      const row = y * CHAR_W;

      for (let x = Math.max(0, Math.floor(bodyCx - halfW - D * 0.05)); x < Math.min(CHAR_W, Math.ceil(bodyCx + halfW + D * 0.05)); x += 1) {
        const idx = row + x;
        const m = smoothstep(0.45, 0.55, smoothedMask[idx]);
        if (m <= 0) continue;

        const nx = (x - bodyCx) / (halfW || 1);
        const pi = idx * 4;
        const grain = paperGrain(x / SS, y / SS);

        // 1. Velvety watercolor side shadow on left + gentle bottom wash
        const sideWash = (1 - smoothstep(-0.75, 0.15, nx)) * shadowStrength * 0.78;
        const bottomWash = smoothstep(0.55, 1.0, ty) * shadowStrength * 0.34;
        const sideShadowA = Math.max(0, sideWash + bottomWash + grain * 0.022);
        if (sideShadowA > 0.002) {
          blendPixel(shadeOverlay, pi, shadeCol[0], shadeCol[1], shadeCol[2], sideShadowA * m);
        }

        // 2. Soft head contact shadow cast onto upper chest/collar
        const dHeadShadow = sdEllipse(x, y, headCx - D * 0.02, bodyTopY - D * 0.02, D * 0.48, D * 0.20);
        const neckA = (1 - smoothstep(-D * 0.09, D * 0.08, dHeadShadow)) * neckShadowStrength;
        if (neckA > 0.002) {
          blendPixel(shadeOverlay, pi, shadeCol[0], shadeCol[1], shadeCol[2], neckA * m);
        }

        // 3. Soft warm storybook daylight lift on upper-right + gentle paper grain highlight
        const lightWash = smoothstep(0.10, 0.85, nx) * (1 - smoothstep(0.55, 0.96, ty)) * rimStrength;
        const grainHi = grain < -0.15 ? (-grain - 0.15) * 0.03 : 0;
        const rimA = lightWash + grainHi;
        if (rimA > 0.002) {
          blendPixel(shadeOverlay, pi, rimCol[0], rimCol[1], rimCol[2], rimA * m);
        }
      }
    }

    compositeRgba(bodyRgba, CHAR_W, CHAR_H, shadeOverlay, CHAR_W, CHAR_H);
  }

  /**
   * Apply velvety storybook gouache shading, soft warm cheek tint, and paper texture
   * onto a rendered head layer (replaces harsh plastic cel-gloss).
   */
  function applyHeadCelShading(headRgba, smoothedMask, opts = {}) {
    const headR = D * 0.5;
    const shadowStrength = opts.shadowStrength ?? 0.13;
    const highlightStrength = opts.highlightStrength ?? 0.11;
    const addSubtleCheeks = opts.subtleCheeks ?? true;
    const shadeCol = opts.shadeCol || [142, 86, 66, 255];
    const hiCol = [255, 250, 238, 255];

    const overlay = createRgba(CHAR_W, CHAR_H);
    const y0 = Math.max(0, Math.floor(headCy - headR - 4));
    const y1 = Math.min(CHAR_H - 1, Math.ceil(headCy + headR + 4));
    const x0 = Math.max(0, Math.floor(headCx - headR - 4));
    const x1 = Math.min(CHAR_W - 1, Math.ceil(headCx + headR + 4));

    for (let y = y0; y <= y1; y += 1) {
      const ny = (y - headCy) / headR;
      const row = y * CHAR_W;
      for (let x = x0; x <= x1; x += 1) {
        const idx = row + x;
        const m = smoothstep(0.45, 0.55, smoothedMask[idx]);
        if (m <= 0) continue;
        const nx = (x - headCx) / headR;
        const pi = idx * 4;
        const grain = paperGrain(x / SS, y / SS);

        // Smooth velvety watercolor crescent on lower-left (wide transition, zero hard band)
        const lightDot = nx * 0.62 - ny * 0.58;
        const softShadow = (1 - smoothstep(-0.72, 0.18, lightDot)) * shadowStrength;
        const chinShadow = smoothstep(0.60, 0.98, ny) * shadowStrength * 0.55;
        const sA = Math.max(0, Math.min(1, softShadow + chinShadow + grain * 0.018));
        if (sA > 0.002) {
          blendPixel(overlay, pi, shadeCol[0], shadeCol[1], shadeCol[2], sA * m);
        }

        // Gentle matte paper-warm daylight wash on upper-right (NOT a plastic oval blob!)
        const softLight = smoothstep(0.15, 0.85, lightDot) * highlightStrength;
        if (softLight > 0.002) {
          blendPixel(overlay, pi, hiCol[0], hiCol[1], hiCol[2], softLight * m);
        }
      }
    }

    // Soft warm watercolor cheek tint
    if (addSubtleCheeks) {
      const blushCol = opts.cheekCol || colors.subtleBlush;
      for (const dir of [-1, 1]) {
        const cx = faceCx + dir * D * 0.215;
        const cy = eyeY + D * 0.118;
        drawSoftRadialGlow(overlay, CHAR_W, CHAR_H, cx, cy, D * 0.105, D * 0.062, blushCol, 1.9);
      }
    }

    applyClampedOverlay(headRgba, overlay, smoothedMask);
  }

  /**
   * Apply matte storybook watercolor shading + subtle paper grain on hair, hats, crowns, helmets.
   */
  function applyHairHatCelShading(layerRgba, smoothedMask, opts = {}) {
    const headR = D * 0.5;
    const shadowStrength = opts.shadowStrength ?? 0.16;
    const glossStrength = (opts.glossStrength ?? 0.16) * 0.58;
    const shadeCol = [48, 32, 24, 255];
    const hiCol = [255, 249, 234, 255];

    const overlay = createRgba(CHAR_W, CHAR_H);
    const y0 = Math.max(0, Math.floor(headCy - D * 0.92));
    const y1 = Math.min(CHAR_H - 1, Math.ceil(headCy + D * 0.72));
    const x0 = Math.max(0, Math.floor(headCx - D * 0.85));
    const x1 = Math.min(CHAR_W - 1, Math.ceil(headCx + D * 0.85));

    for (let y = y0; y <= y1; y += 1) {
      const ny = (y - headCy) / headR;
      const row = y * CHAR_W;
      for (let x = x0; x <= x1; x += 1) {
        const idx = row + x;
        const m = smoothstep(0.45, 0.55, smoothedMask[idx]);
        if (m <= 0) continue;
        const nx = (x - headCx) / headR;
        const pi = idx * 4;
        const grain = paperGrain(x / SS, y / SS);

        // Smooth left watercolor shade
        const leftShade = Math.max(0, (1 - smoothstep(-0.78, 0.12, nx - ny * 0.22)) * shadowStrength + grain * 0.02);
        if (leftShade > 0.002) {
          blendPixel(overlay, pi, shadeCol[0], shadeCol[1], shadeCol[2], leftShade * m);
        }

        // Soft matte top-right daylight wash (replaces plastic glossy pill)
        const topLight = smoothstep(-0.10, 0.75, nx * 0.55 - ny * 0.70) * glossStrength;
        if (topLight > 0.002) {
          blendPixel(overlay, pi, hiCol[0], hiCol[1], hiCol[2], topLight * m);
        }
      }
    }
    applyClampedOverlay(layerRgba, overlay, smoothedMask);
  }

  /**
   * Apply subtle painterly highlight, shadow & paper grain on prop layer.
   */
  function applyPropCelShading(propRgba, smoothedMask, opts = {}) {
    const shadeCol = [56, 38, 26, 255];
    const hiCol = [255, 250, 236, 255];
    const overlay = createRgba(CHAR_W, CHAR_H);
    const refX = opts.refX ?? handCx;
    const refY = opts.refY ?? (bodyTopY + D * 0.2);

    for (let y = 0; y < CHAR_H; y += 1) {
      const row = y * CHAR_W;
      for (let x = 0; x < CHAR_W; x += 1) {
        const idx = row + x;
        const m = smoothstep(0.45, 0.55, smoothedMask[idx]);
        if (m <= 0) continue;
        const pi = idx * 4;
        const dx = (x - refX) / D;
        const dy = (y - refY) / D;
        const grain = paperGrain(x / SS, y / SS);
        const hi = smoothstep(-0.08, 0.18, dx - dy * 0.18) * 0.13;
        const sh = Math.max(0, (1 - smoothstep(-0.22, 0.04, dx)) * 0.13 + grain * 0.018);
        if (hi > 0.002) blendPixel(overlay, pi, hiCol[0], hiCol[1], hiCol[2], hi * m);
        if (sh > 0.002) blendPixel(overlay, pi, shadeCol[0], shadeCol[1], shadeCol[2], sh * m);
      }
    }
    applyClampedOverlay(propRgba, overlay, smoothedMask);
  }

  /**
   * Soft feathered multi-layer warm-sepia contact shadow beneath feet.
   */
  function renderShadow() {
    const rgba = createRgba(CHAR_W, CHAR_H);
    drawSoftRadialGlow(rgba, CHAR_W, CHAR_H, bodyCx, groundY + D * 0.01, D * 0.54, D * 0.115, [62, 42, 26, 48], 1.8);
    drawSoftRadialGlow(rgba, CHAR_W, CHAR_H, bodyCx, groundY + D * 0.005, D * 0.36, D * 0.065, [48, 32, 20, 68], 1.5);
    return rgba;
  }

  /**
   * Painterly storybook round chibi hand with delicate ink outline.
   */
  function renderHand(handCol = colors.skin) {
    const mask = createMask(CHAR_W, CHAR_H);
    const handR = (D * P.handDiameterD) * 0.5;
    paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, handCx, handCy, handR));
    const { rgba, smoothed } = renderOutlinedMask(mask, OUTLINE_W * 0.94, (x, y) => {
      const nx = (x - handCx) / handR;
      const ny = (y - handCy) / handR;
      const light = nx * 0.55 - ny * 0.65;
      if (light < -0.35) return mixRgba(handCol, warmShade(handCol, 0.13), smoothstep(-0.35, -0.85, light));
      if (light > 0.35) return mixRgba(handCol, warmTint(handCol, 0.12), smoothstep(0.35, 0.85, light));
      return handCol;
    });
    return rgba;
  }

  /**
   * Expressive storybook chibi eyes: fine curved upper lash line, faint eyelid crease,
   * rich layered chestnut iris, crisp dual specular sparkles, and watercolor blush.
   */
  function renderDefaultEyes(expr, opts = {}) {
    const rgba = createRgba(CHAR_W, CHAR_H);
    const eyeCol = opts.eyeCol || colOutline;
    const irisCol = opts.irisCol || colors.irisWarm;
    const dotCol = opts.dotCol || colors.white;
    const yShift = opts.yShift || 0;
    const ey = eyeY + yShift;

    const drawRichOvalEye = (ex, cy, rx, ry, dir, lashLift = 1.0) => {
      // Main warm espresso-ink iris oval
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, cy, rx, ry, eyeCol);
      // Warm luminous lower-iris crescent
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex + rx * 0.03, cy + ry * 0.34, rx * 0.68, ry * 0.42, irisCol);
      // Deep central pupil core
      drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, cy - ry * 0.04, rx * 0.44, ry * 0.44, [38, 24, 18, 235]);
      // Delicate curved upper lash line hugging top edge (storybook charm!)
      drawTaperedQuadBezier(
        rgba, CHAR_W, CHAR_H,
        ex - rx * 1.18, cy - ry * 0.42,
        ex, cy - ry * (1.16 * lashLift),
        ex + rx * 1.24, cy - ry * 0.36,
        INNER_STROKE_W * 0.65, INNER_STROKE_W * 1.65, INNER_STROKE_W * 0.72,
        colOutline, 22
      );
      // Subtle delicate upper eyelid crease
      const creaseCol = [colInnerInk[0], colInnerInk[1], colInnerInk[2], 95];
      drawTaperedQuadBezier(
        rgba, CHAR_W, CHAR_H,
        ex - rx * 0.72, cy - ry * 1.08,
        ex, cy - ry * 1.38,
        ex + rx * 0.76, cy - ry * 1.04,
        INNER_STROKE_W * 0.35, INNER_STROKE_W * 0.68, INNER_STROKE_W * 0.32,
        creaseCol, 16
      );
      // Primary crisp catchlight (upper-left)
      drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - rx * 0.28, cy - ry * 0.32, rx * 0.38, dotCol);
      // Secondary lower-right sparkle
      drawFilledCircle(rgba, CHAR_W, CHAR_H, ex + rx * 0.30, cy + ry * 0.30, rx * 0.17, dotCol);
    };

    if (expr === "binh-thuong" || expr === "gian") {
      const gap = D * 0.315;
      const rx = D * 0.067;
      const ry = D * 0.082;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawRichOvalEye(ex, ey, rx, ry, dir, expr === "gian" ? 0.92 : 1.0);
      }
    } else if (expr === "vui") {
      const gap = D * 0.375;
      const arcW = D * 0.22;
      const arcH = D * 0.072;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          ex - arcW * 0.5, ey + arcH * 0.45,
          ex, ey - arcH * 1.15,
          ex + arcW * 0.5, ey + arcH * 0.45,
          EYE_STROKE_W * 0.52, EYE_STROKE_W * 1.12, EYE_STROKE_W * 0.52,
          colOutline, 24
        );
        // Soft watercolor rosy blush
        drawSoftRadialGlow(rgba, CHAR_W, CHAR_H, ex + dir * D * 0.02, ey + D * 0.115, D * 0.115, D * 0.065, colors.blush, 1.7);
      }
    } else if (expr === "buon") {
      const gap = D * 0.315;
      const rx = D * 0.064;
      const ry = D * 0.074;
      const yOff = ey + D * 0.022;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawRichOvalEye(ex, yOff, rx, ry, dir, 0.95);
      }
    } else if (expr === "ngac-nhien") {
      const gap = D * 0.315;
      const rx = D * 0.072;
      const ry = D * 0.094;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawRichOvalEye(ex, ey, rx, ry, dir, 1.06);
      }
    } else if (expr === "nham") {
      const gap = D * 0.32;
      const arcW = D * 0.22;
      const arcH = D * 0.052;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          ex - arcW * 0.5, ey - arcH * 0.28,
          ex, ey + arcH * 1.35,
          ex + arcW * 0.5, ey - arcH * 0.28,
          EYE_STROKE_W * 0.48, EYE_STROKE_W * 1.0, EYE_STROKE_W * 0.48,
          colOutline, 24
        );
      }
    }
    return rgba;
  }

  /**
   * Tapered calligraphy ink-brush eyebrows matching Chinese storybook illustration.
   */
  function renderDefaultBrows(expr, opts = {}) {
    const rgba = createRgba(CHAR_W, CHAR_H);
    const browCol = opts.browCol || colOutline;
    const gap = expr === "vui" ? D * 0.36 : D * 0.315;
    const browHalfW = D * 0.082;
    const thick = EYE_STROKE_W * (opts.thickScale || 0.94);
    const yShift = opts.yShift || 0;
    const ey = eyeY + yShift;

    for (const dir of [-1, 1]) {
      const bx = faceCx + dir * (gap * 0.5);
      const innerX = bx - dir * browHalfW;
      const outerX = bx + dir * browHalfW;
      if (expr === "binh-thuong" || expr === "vui" || expr === "nham") {
        const by = ey - D * 0.16;
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          innerX, by + D * 0.012,
          bx, by - D * 0.036,
          outerX, by + D * 0.016,
          thick * 1.08, thick * 0.95, thick * 0.42,
          browCol, 22
        );
      } else if (expr === "gian") {
        const by = ey - D * 0.15;
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          innerX, by + D * 0.032,
          bx, by - D * 0.004,
          outerX, by - D * 0.032,
          thick * 1.15, thick * 1.0, thick * 0.45,
          browCol, 22
        );
      } else if (expr === "buon") {
        const by = ey - D * 0.15;
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          innerX, by - D * 0.028,
          bx, by - D * 0.004,
          outerX, by + D * 0.026,
          thick * 1.02, thick * 0.9, thick * 0.42,
          browCol, 22
        );
      } else if (expr === "ngac-nhien") {
        const by = ey - D * 0.235;
        drawTaperedQuadBezier(
          rgba, CHAR_W, CHAR_H,
          innerX, by + D * 0.018,
          bx, by - D * 0.044,
          outerX, by + D * 0.022,
          thick * 1.05, thick * 0.92, thick * 0.40,
          browCol, 22
        );
      }
    }
    return rgba;
  }

  function renderDefaultMouths(opts = {}) {
    const mode = opts.mode || "standard"; // "standard" | "bearded" | "snout" | "beak"
    const scale = opts.scale ?? (mode === "bearded" ? 0.85 : mode === "snout" ? 0.80 : 1.0);
    const defaultYOffset = mode === "bearded" ? 0.125 : mode === "snout" ? 0.255 : 0.145;
    const my = eyeY + D * (opts.yOffsetD ?? defaultYOffset);
    const mx = faceCx + D * (opts.xOffsetD ?? 0);
    const sw = MOUTH_STROKE_W * scale;

    const make = (kind) => {
      const rgba = createRgba(CHAR_W, CHAR_H);
      if (mode === "beak") {
        const bx = faceCx + D * 0.01;
        const by = eyeY + D * 0.16;
        const rx = D * (kind === "ngac-nhien" ? 0.095 : 0.09);
        const ry = D * (kind === "ngac-nhien" ? 0.075 : 0.068);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by + D * 0.012, rx, ry, colOutline);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by + D * 0.012, rx * 0.72, ry * 0.68, colors.mouthFill);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by - D * 0.022, rx * 0.92, D * 0.028, colOutline);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by - D * 0.022, rx * 0.72, D * 0.016, colors.beak || colors.secondary);
        return rgba;
      }

      if (kind === "cuoi") {
        const w = D * 0.12 * scale;
        const h = D * 0.042 * scale;
        drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my - h * 0.35, mx, my + h * 1.15, mx + w * 0.5, my - h * 0.35, sw, colOutline);
      } else if (kind === "gian") {
        const w = D * 0.105 * scale;
        const h = D * 0.036 * scale;
        drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my + h * 0.55, mx, my - h * 0.95, mx + w * 0.5, my + h * 0.55, sw * 1.05, colOutline);
      } else if (kind === "buon") {
        const w = D * 0.10 * scale;
        const h = D * 0.032 * scale;
        drawQuadBezierStroke(rgba, CHAR_W, CHAR_H, mx - w * 0.5, my + h * 0.45, mx, my - h * 0.85, mx + w * 0.5, my + h * 0.45, sw * 0.95, colOutline);
      } else if (kind === "ngac-nhien") {
        const rx = D * 0.034 * scale;
        const ry = D * 0.044 * scale;
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx + sw * 0.45, ry + sw * 0.45, colOutline);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx, ry, colors.mouthFill);
      } else if (kind === "noi") {
        const rx = D * 0.048 * scale;
        const ry = D * 0.038 * scale;
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx + sw * 0.45, ry + sw * 0.45, colOutline);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.006, rx, ry, colors.mouthFill);
        // Tiny lighter tongue accent inside open mouth
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, mx, my + D * 0.020, rx * 0.62, ry * 0.45, warmTint(colors.mouthFill, 0.25));
      }
      return rgba;
    };

    return {
      "cuoi": make("cuoi"),
      "gian": make("gian"),
      "buon": make("buon"),
      "ngac-nhien": make("ngac-nhien"),
      "noi": make("noi")
    };
  }

  /**
   * Hair geometry shared by sdHairCap + applyHairDetails.
   * Fringe = row of rounded tufts hanging below the arched brim (swept toward the
   * face side for the 3/4 view); side lock tapers to a soft point instead of a
   * blunt square flap. Hoods/helmets pass { fringe: false, sideTaperD: 0 }.
   */
  function hairGeom(opts = {}) {
    return {
      topBrim: opts.topBrimD ?? 0.27,
      leftSide: opts.leftSideD ?? 0.20,
      flapBottom: opts.flapBottomD ?? opts.bottomCutD ?? 0.56,
      cornerSmooth: D * (opts.cornerSmoothD ?? 0.095),
      archCurve: opts.archCurve ?? 0.09,
      fringe: opts.fringe ?? true,
      fringePeriod: opts.fringePeriodD ?? 0.22,
      fringeDepth: opts.fringeDepthD ?? 0.095,
      fringePhase: opts.fringePhaseD ?? -0.04,
      sideTaper: opts.sideTaperD ?? 0.075
    };
  }

  function hairBrimY(x, g) {
    const dx = (x - headCx) / D;
    let y = headCy - D * (g.topBrim - g.archCurve * (dx - 0.12) * (dx - 0.12));
    if (g.fringe) {
      const t = (dx - g.fringePhase) / g.fringePeriod;
      const f = t - Math.floor(t);
      // Pointed tufts: tip in the middle of each period, smooth rounded gaps between
      const fs = Math.pow(f, 0.85); // sweep tips slightly toward the face side
      const u = Math.abs(2 * fs - 1);
      const bump = Math.pow(1 - u, 1.35);
      // Tufts are longest near the parting, shorter toward the right temple
      const fade = 1 - 0.40 * smoothstep(0.08, 0.45, dx);
      y += D * g.fringeDepth * bump * fade;
    }
    return y;
  }

  function sdHairCap(x, y, opts = {}) {
    const g = hairGeom(opts);
    const headR = D * 0.5;
    const dHead = sdCircle(x, y, headCx, headCy, headR);
    const dy = (y - headCy) / D;
    const taperT = smoothstep(-0.05, g.flapBottom, dy);
    const sideX = headCx - D * (g.leftSide - 0.05 * dy * dy + g.sideTaper * taperT * taperT);

    const dTopCap = y - hairBrimY(x, g);
    const dSideFlap = smax(x - sideX, y - (headCy + D * g.flapBottom), D * (g.sideTaper > 0 ? 0.08 : 0.055));
    const hairRegion = smin(dTopCap, dSideFlap, g.cornerSmooth);
    return Math.max(dHead, hairRegion);
  }

  /**
   * Hair detail pass: short curved strand lines rising from each fringe cusp,
   * a broken "angel ring" sheen band, and a soft shadow under the fringe tufts.
   * opts: same cap opts + { strandLenD, ring, ringRadiusD, ringStrength, hairCol, clipFn }
   * clipFn(x,y) -> true where details may be drawn (keeps them off crowns/ribbons).
   */
  function applyHairDetails(layerRgba, smoothedMask, opts = {}) {
    const g = hairGeom(opts);
    const ov = createRgba(CHAR_W, CHAR_H);
    const base = opts.hairCol || [30, 24, 22, 255];
    const lum = (base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11) / 255;
    const strandCol = lum < 0.25 ? [92, 84, 92, 170] : [...shadeColor(base, 0.66).slice(0, 3), 170];
    const sheenCol = lum < 0.25 ? [176, 168, 186, 255] : [255, 252, 240, 255];
    const strandLen = D * (opts.strandLenD ?? 0.15);
    const clip = opts.clipFn || (() => true);

    // 1) Strand lines rising from the gaps between fringe tufts toward the crown
    if (g.fringe && strandLen > 0) {
      const xMin = headCx - D * (g.leftSide - 0.04);
      const xMax = headCx + D * 0.42;
      const k0 = Math.ceil(((xMin - headCx) / D - g.fringePhase) / g.fringePeriod);
      const k1 = Math.floor(((xMax - headCx) / D - g.fringePhase) / g.fringePeriod);
      for (let k = k0; k <= k1; k += 1) {
        const cx0 = headCx + D * (g.fringePhase + k * g.fringePeriod);
        const cy0 = hairBrimY(cx0, g) + D * 0.004;
        if (sdCircle(cx0, cy0, headCx, headCy, D * 0.5) > -D * 0.06) continue;
        // curve toward a crown point up-left so lines fan out like combed hair
        const lean = (cx0 - (headCx - D * 0.05)) / D;
        const ex = cx0 - D * lean * 0.35;
        const ey = cy0 - strandLen;
        const qx = cx0 + D * 0.02 * Math.sign(lean || 1);
        const qy = cy0 - strandLen * 0.5;
        if (!clip(cx0, cy0) || !clip(ex, ey)) continue;
        drawQuadBezierStroke(ov, CHAR_W, CHAR_H, cx0, cy0, qx, qy, ex, ey, INNER_STROKE_W * 0.9, strandCol, 20);
      }
    }

    // 2) Sheen: a few soft curved highlight strokes along an arc concentric with the head
    const ringStrength = opts.ringStrength ?? 0.20;
    if (opts.ring !== false && ringStrength > 0) {
      const ringR = D * (opts.ringRadiusD ?? 0.385);
      const sheen = [...sheenCol.slice(0, 3), Math.round(255 * ringStrength)];
      const arcs = opts.ringArcs ?? [[-2.50, -2.05], [-1.92, -1.40]];
      for (const [a0, a1] of arcs) {
        const am = (a0 + a1) / 2;
        const p0 = [headCx + Math.cos(a0) * ringR, headCy + Math.sin(a0) * ringR];
        const p1 = [headCx + Math.cos(a1) * ringR, headCy + Math.sin(a1) * ringR];
        const bulge = ringR / Math.cos((a1 - a0) / 2);
        const q = [headCx + Math.cos(am) * bulge, headCy + Math.sin(am) * bulge];
        if (!clip(q[0], q[1])) continue;
        drawQuadBezierStroke(ov, CHAR_W, CHAR_H, p0[0], p0[1], q[0], q[1], p1[0], p1[1], D * 0.042, sheen, 20);
      }
    }

    // 3) Soft contact shadow on the skin side is handled by head shading; here a
    //    subtle darker rim just above the fringe edge gives the tufts thickness.
    if (g.fringe) {
      const shade = [...shadeColor(base, 0.55).slice(0, 3), 255];
      const x0 = Math.max(0, Math.floor(headCx - D * 0.5));
      const x1 = Math.min(CHAR_W - 1, Math.ceil(headCx + D * 0.5));
      for (let x = x0; x <= x1; x += 1) {
        const by = hairBrimY(x, g);
        for (let y = Math.floor(by - D * 0.07); y <= Math.ceil(by); y += 1) {
          if (y < 0 || y >= CHAR_H) continue;
          const t = smoothstep(by - D * 0.07, by, y) * 0.16;
          if (t > 0.003 && clip(x, y)) blendPixel(ov, (y * CHAR_W + x) * 4, shade[0], shade[1], shade[2], t);
        }
      }
    }

    applyClampedOverlay(layerRgba, ov, smoothedMask);
  }

  /**
   * Render hair/hat as ONE block with the head: the outer contour is traced once
   * around (head ∪ hair) so buns, crowns and side locks flow into the head outline
   * without seams, notches or double lines. Hair fill runs right up to that outline
   * (no skin sliver under the lock tip). Only the hairline over the face gets an
   * inner ink line, slightly thinner than the outer contour.
   * Use for layers that sit on the standard round head.
   */
  function renderHairBlock(rawHatMask, fillFn, opts = {}) {
    const R = D * 0.5;
    const sigma = opts.sigma ?? GAUSS_SIGMA;
    const outerW = opts.outlineW ?? OUTLINE_W;
    const innerW = opts.innerW ?? OUTLINE_W * 0.82;
    const N = CHAR_W * CHAR_H;

    // 1) Extend hair across the head rim so it reaches the outer outline.
    //    Each rim pixel copies the hair value found by marching toward the head
    //    centre until it is safely inside the head (works for round heads and for
    //    heads with ears / snouts passed in as opts.headMask).
    const ext = new Float32Array(rawHatMask);
    const probeDepth = sigma * 4 + 2;
    const bandOut = outerW + 3;
    let head;
    if (opts.headMask) {
      head = opts.headMask;
    } else {
      head = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(head, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, R));
    }
    const distOut = euclideanDistanceOutside(head, CHAR_W, CHAR_H);
    const inv = new Float32Array(N);
    for (let i = 0; i < N; i += 1) inv[i] = 1 - head[i];
    const distIn = euclideanDistanceOutside(inv, CHAR_W, CHAR_H);
    for (let y = 0; y < CHAR_H; y += 1) {
      for (let x = 0; x < CHAR_W; x += 1) {
        const idx = y * CHAR_W + x;
        if (!(distOut[idx] < bandOut && distIn[idx] < probeDepth)) continue;
        const dx = headCx - x, dy = headCy - y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        let px = x, py = y, found = -1;
        for (let k = 0; k < probeDepth + bandOut + 6; k += 1) {
          px += ux; py += uy;
          const j = Math.round(py) * CHAR_W + Math.round(px);
          if (distIn[j] >= probeDepth) { found = j; break; }
        }
        if (found >= 0 && rawHatMask[found] > ext[idx]) ext[idx] = rawHatMask[found];
      }
    }

    // 2) Silhouette = head ∪ hair (hair as drawn, before extension)
    const sil = new Float32Array(N);
    for (let i = 0; i < N; i += 1) sil[i] = Math.max(head[i], rawHatMask[i]);
    const silS = gaussianBlurMask(sil, CHAR_W, CHAR_H, sigma);
    const silDist = euclideanDistanceOutside(silS, CHAR_W, CHAR_H);
    const hairS = gaussianBlurMask(ext, CHAR_W, CHAR_H, sigma);
    const hairDist = euclideanDistanceOutside(hairS, CHAR_W, CHAR_H);

    const rgba = createRgba(CHAR_W, CHAR_H);
    const smoothed = new Float32Array(N);
    const ink = colOutline;
    for (let i = 0; i < N; i += 1) {
      const inSil = smoothstep(0.42, 0.58, silS[i]);
      const pi = i * 4;
      if (inSil > 0) {
        const hairA = smoothstep(0.42, 0.58, hairS[i]) * inSil;
        smoothed[i] = Math.min(hairS[i], silS[i]);
        if (hairA > 0) {
          const col = fillFn(i % CHAR_W, (i / CHAR_W) | 0);
          if (col && col[3] > 0) blendPixel(rgba, pi, col[0], col[1], col[2], hairA * (col[3] / 255));
        }
        // inner hairline (hair edge lying over the face)
        const dH = hairDist[i];
        if (dH > 0 && dH < innerW + 1.5) {
          const a = (1 - smoothstep(innerW - 0.85, innerW + 0.85, dH)) * inSil;
          if (a > 0) blendPixel(rgba, pi, ink[0], ink[1], ink[2], a);
        }
      }
      // outer contour of the merged head+hair block
      const dS = silDist[i];
      if (dS > 0 && dS < outerW + 1.5) {
        const a = 1 - smoothstep(outerW - 0.85, outerW + 0.85, dS);
        if (a > 0) blendPixel(rgba, pi, ink[0], ink[1], ink[2], a);
      }
    }
    return { rgba, smoothed };
  }

  function exportCharacterPack(charDir, layers) {
    const layersDir = path.join(charDir, "layers");
    fs.mkdirSync(layersDir, { recursive: true });

    const saveLayer = (filename, bufSS) => {
      if (!bufSS) return false;
      const ds = downsampleRgba(bufSS, CHAR_W, CHAR_H, SS);
      writePng(path.join(layersDir, filename), ds.width, ds.height, ds.data);
      return true;
    };

    const exportedOrder = [];
    let z = 1;
    const addMetaLayer = (id, file, pivotRule, extra = {}) => {
      exportedOrder.push({ zIndex: z++, id, file, pivotRule, ...extra });
    };

    saveLayer("bong-do.png", layers.shadow);
    addMetaLayer("bong-do", "bong-do.png", "center");

    if (layers.back) {
      saveLayer("phia-sau.png", layers.back);
      addMetaLayer("phia-sau", "phia-sau.png", "body-bottom-center");
    }
    if (layers.prop) {
      saveLayer("dao-cu.png", layers.prop);
      addMetaLayer("dao-cu", "dao-cu.png", "hand-center");
    }
    saveLayer("than.png", layers.body);
    addMetaLayer("than", "than.png", "body-bottom-center");

    saveLayer("dau.png", layers.head);
    addMetaLayer("dau", "dau.png", "neck-joint");

    if (layers.hairHat) {
      saveLayer("toc-sung.png", layers.hairHat);
      addMetaLayer("toc-sung", "toc-sung.png", "neck-joint");
    }

    for (const expr of cfg.expressions) {
      saveLayer(`mat-${expr}.png`, layers.eyes[expr]);
      saveLayer(`may-${expr}.png`, layers.brows[expr]);
    }
    saveLayer("may.png", layers.brows["binh-thuong"]);
    addMetaLayer("mat", "mat-binh-thuong.png", "neck-joint", { variants: cfg.expressions.map((e) => `mat-${e}.png`) });
    addMetaLayer("may", "may-binh-thuong.png", "neck-joint", { variants: cfg.expressions.map((e) => `may-${e}.png`) });

    if (layers.mouths) {
      const mouthKeys = Object.keys(layers.mouths);
      for (const mk of mouthKeys) {
        saveLayer(`mieng-${mk}.png`, layers.mouths[mk]);
      }
      addMetaLayer("mieng", "mieng-noi.png", "neck-joint", {
        defaultVisible: false,
        variants: mouthKeys.map((mk) => `mieng-${mk}.png`)
      });
    }

    if (layers.hand) {
      saveLayer("ban-tay.png", layers.hand);
      addMetaLayer("ban-tay", "ban-tay.png", "hand-center");
    }

    const pivots = {
      "center": { x: Math.round(bodyCx / SS), y: Math.round(groundY / SS) },
      "body-bottom-center": { x: Math.round(bodyCx / SS), y: Math.round(bodyBottomY / SS) },
      "neck-joint": { x: Math.round(headCx / SS), y: Math.round(neckJointY / SS) },
      "head-center": { x: Math.round(headCx / SS), y: Math.round(headCy / SS) },
      "hand-center": { x: Math.round(handCx / SS), y: Math.round(handCy / SS) }
    };
    for (const l of exportedOrder) l.pivot = pivots[l.pivotRule];

    const meta = {
      slug: cfg.slug,
      headDiameterPx: D1,
      canvas: { width: CHAR_W1, height: CHAR_H1, groundY: Math.round(groundY / SS) },
      pivots,
      layers: exportedOrder
    };
    fs.writeFileSync(path.join(charDir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`, "utf8");

    // Compose sheet.png at comfortable 1x preview resolution (head=193px) so sheets stay snappy to view
    const sheetDown = Math.round(D / 193);
    const Dsheet = Math.round(D / sheetDown);
    const poseSpacing1 = Math.round(Dsheet * P.multiCharacterSpacingD);
    const sheetW1 = Math.round(Dsheet * 10.1);
    const sheetH1 = Math.round(Dsheet * 3.45);
    const sheet = createRgba(sheetW1, sheetH1);
    drawBackgroundGrid(sheet, sheetW1, sheetH1, Math.round(Dsheet * 0.25), colors.background, colors.backgroundGrid);

    const composePose1x = (withProp, expr) => {
      const tmpSS = createRgba(CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.shadow, CHAR_W, CHAR_H);
      if (layers.back) compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.back, CHAR_W, CHAR_H);
      if (withProp && layers.prop) compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.prop, CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.body, CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.head, CHAR_W, CHAR_H);
      if (layers.hairHat) compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.hairHat, CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.eyes[expr], CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.brows[expr], CHAR_W, CHAR_H);
      if (withProp && layers.hand) compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.hand, CHAR_W, CHAR_H);
      return downsampleRgba(tmpSS, CHAR_W, CHAR_H, sheetDown);
    };

    const poseProp = composePose1x(true, "binh-thuong");
    const poseIdle = composePose1x(false, "binh-thuong");

    const poseY = Math.round(Dsheet * 0.35);
    const pose1X = Math.round(Dsheet * 0.30);
    const pose2X = pose1X + poseSpacing1;

    compositeRgba(sheet, sheetW1, sheetH1, poseProp.data, poseProp.width, poseProp.height, pose1X, poseY);
    compositeRgba(sheet, sheetW1, sheetH1, poseIdle.data, poseIdle.width, poseIdle.height, pose2X, poseY);

    const headCropX1 = Math.round((headCx - D * 0.72) / sheetDown);
    const headCropY1 = Math.round((headCy - D * 0.84) / sheetDown);
    const headCropW1 = Math.round(Dsheet * 1.44);
    const headCropH1 = Math.round(Dsheet * 1.48);

    const gridStartX = Math.round(Dsheet * 5.45);
    const gridStartY = Math.round(Dsheet * 0.22);
    const cellW = Math.round(Dsheet * 1.50);
    const cellH = Math.round(Dsheet * 1.52);

    const exprToMouth = {
      "vui": "cuoi",
      "gian": "gian",
      "buon": "buon",
      "ngac-nhien": "ngac-nhien"
    };

    cfg.expressions.forEach((expr, idx) => {
      const tmpSS = createRgba(CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.head, CHAR_W, CHAR_H);
      if (layers.hairHat) compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.hairHat, CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.eyes[expr], CHAR_W, CHAR_H);
      compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.brows[expr], CHAR_W, CHAR_H);
      const mKey = exprToMouth[expr];
      if (layers.mouths && mKey && layers.mouths[mKey]) {
        compositeRgba(tmpSS, CHAR_W, CHAR_H, layers.mouths[mKey], CHAR_W, CHAR_H);
      }
      const ds = downsampleRgba(tmpSS, CHAR_W, CHAR_H, sheetDown);
      const tile = cropRgba(ds.data, ds.width, ds.height, headCropX1, headCropY1, headCropW1, headCropH1);

      const col = idx % 3;
      const row = Math.floor(idx / 3);
      compositeRgba(sheet, sheetW1, sheetH1, tile, headCropW1, headCropH1, gridStartX + col * cellW, gridStartY + row * cellH);
    });

    writePng(path.join(charDir, "sheet.png"), sheetW1, sheetH1, sheet);
    return { sheetW1, sheetH1, layerCount: fs.readdirSync(layersDir).length, canvas: meta.canvas };
  }

  return {
    cfg, P, PAL, D1, SS, D, CHAR_W1, CHAR_H1, CHAR_W, CHAR_H,
    groundY, bodyCx, bodyBottomY, bodyTopY, headCx, headCy, neckJointY,
    faceCx, eyeY, handCx, handCy,
    OUTLINE_W, EYE_STROKE_W, INNER_STROKE_W, MOUTH_STROKE_W, GAUSS_SIGMA,
    colors, colOutline, colInnerInk,
    renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, hairBrimY: (x, o) => hairBrimY(x, hairGeom(o)), applyClampedOverlay,
    applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading,
    renderShadow, renderHand, renderDefaultEyes, renderDefaultBrows, renderDefaultMouths,
    exportCharacterPack
  };
}
