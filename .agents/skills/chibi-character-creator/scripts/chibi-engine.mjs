/**
 * Shared deterministic 2D Chibi rendering engine for Antigravity (chibi-character-creator).
 * Pure Node.js (zero external npm dependencies):
 * - 3x3 supersampling
 * - Signed-distance mask rasterization
 * - Separable Gaussian mask smoothing (~0.011D)
 * - Exact Euclidean Distance Transform outline (#060503, ~0.031D)
 * - Transparent PNG layer export + meta.json + full character sheet.png
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    alpha
  ];
}

export function shadeColor(rgba, factor = 0.82) {
  return [
    Math.max(0, Math.min(255, Math.round(rgba[0] * factor))),
    Math.max(0, Math.min(255, Math.round(rgba[1] * factor))),
    Math.max(0, Math.min(255, Math.round(rgba[2] * factor))),
    rgba[3] ?? 255
  ];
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
 */
export function createChibiContext(cfg) {
  const P = cfg.proportions;
  const PAL = cfg.palette;
  const D1 = cfg.headDiameterPx;
  const SS = 3;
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

  const OUTLINE_W = D * P.outlineBodyD;
  const EYE_STROKE_W = D * P.outlineEyeBrowD;
  const INNER_STROKE_W = D * 0.018;
  const MOUTH_STROKE_W = D * 0.025;
  const GAUSS_SIGMA = D * P.maskSmoothGaussianD;

  const colors = {};
  for (const [k, v] of Object.entries(PAL)) {
    if (typeof v === "string" && v.startsWith("#")) colors[k] = hexToRgba(v);
  }
  colors.white = [255, 255, 255, 255];
  colors.blush = [244, 162, 156, 175];
  colors.mouthFill = [201, 93, 93, 255];
  colors.shadow = [6, 5, 3, 42];

  const colOutline = colors.outline;

  function renderOutlinedMask(rawMask, outlineWidth, fillFn, sigma = GAUSS_SIGMA) {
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
        const outlineAlpha = 1 - smoothstep(outlineWidth - 0.8, outlineWidth + 0.8, dOut);
        if (outlineAlpha > 0) {
          blendPixel(rgba, pi, colOutline[0], colOutline[1], colOutline[2], outlineAlpha);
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

  function renderShadow() {
    const rgba = createRgba(CHAR_W, CHAR_H);
    drawFilledEllipse(rgba, CHAR_W, CHAR_H, bodyCx, groundY, D * 0.4, D * 0.075, colors.shadow);
    return rgba;
  }

  function renderHand(handCol = colors.skin) {
    const mask = createMask(CHAR_W, CHAR_H);
    const handR = (D * P.handDiameterD) * 0.5;
    paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, handCx, handCy, handR));
    return renderOutlinedMask(mask, OUTLINE_W, () => handCol).rgba;
  }

  function renderDefaultEyes(expr, opts = {}) {
    const rgba = createRgba(CHAR_W, CHAR_H);
    const eyeCol = opts.eyeCol || colOutline;
    const dotCol = opts.dotCol || colors.white;
    const yShift = opts.yShift || 0;
    const ey = eyeY + yShift;

    if (expr === "binh-thuong" || expr === "gian") {
      const gap = D * 0.31;
      const rx = D * 0.06;
      const ry = D * 0.075;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, ey, rx, ry, eyeCol);
        drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.018, ey - D * 0.028, D * 0.022, dotCol);
      }
    } else if (expr === "vui") {
      const gap = D * 0.38;
      const arcW = D * 0.23;
      const arcH = D * 0.07;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawQuadBezierStroke(
          rgba, CHAR_W, CHAR_H,
          ex - arcW * 0.5, ey + arcH * 0.45,
          ex, ey - arcH * 1.15,
          ex + arcW * 0.5, ey + arcH * 0.45,
          EYE_STROKE_W, colOutline
        );
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex + dir * D * 0.02, ey + D * 0.11, D * 0.075, D * 0.04, colors.blush);
      }
    } else if (expr === "buon") {
      const gap = D * 0.31;
      const rx = D * 0.06;
      const ry = D * 0.066;
      const yOff = ey + D * 0.022;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, yOff, rx, ry, eyeCol);
        drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.016, yOff - D * 0.022, D * 0.019, dotCol);
      }
    } else if (expr === "ngac-nhien") {
      const gap = D * 0.31;
      const rx = D * 0.065;
      const ry = D * 0.085;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, ex, ey, rx, ry, eyeCol);
        drawFilledCircle(rgba, CHAR_W, CHAR_H, ex - D * 0.019, ey - D * 0.032, D * 0.025, dotCol);
      }
    } else if (expr === "nham") {
      const gap = D * 0.32;
      const arcW = D * 0.23;
      const arcH = D * 0.05;
      for (const dir of [-1, 1]) {
        const ex = faceCx + dir * (gap * 0.5);
        drawQuadBezierStroke(
          rgba, CHAR_W, CHAR_H,
          ex - arcW * 0.5, ey - arcH * 0.3,
          ex, ey + arcH * 1.35,
          ex + arcW * 0.5, ey - arcH * 0.3,
          EYE_STROKE_W, colOutline
        );
      }
    }
    return rgba;
  }

  function renderDefaultBrows(expr, opts = {}) {
    const rgba = createRgba(CHAR_W, CHAR_H);
    const browCol = opts.browCol || colOutline;
    const gap = expr === "vui" ? D * 0.36 : D * 0.31;
    const browHalfW = D * 0.075;
    const thick = EYE_STROKE_W * (opts.thickScale || 0.92);
    const yShift = opts.yShift || 0;
    const ey = eyeY + yShift;

    for (const dir of [-1, 1]) {
      const bx = faceCx + dir * (gap * 0.5);
      if (expr === "binh-thuong" || expr === "vui" || expr === "nham") {
        const by = ey - D * 0.15;
        drawQuadBezierStroke(
          rgba, CHAR_W, CHAR_H,
          bx - browHalfW, by + D * 0.015,
          bx, by - D * 0.038,
          bx + browHalfW, by + D * 0.015,
          thick, browCol
        );
      } else if (expr === "gian") {
        const by = ey - D * 0.145;
        const innerX = bx - dir * browHalfW;
        const outerX = bx + dir * browHalfW;
        drawCapsuleStroke(rgba, CHAR_W, CHAR_H, innerX, by + D * 0.03, outerX, by - D * 0.03, thick, browCol);
      } else if (expr === "buon") {
        const by = ey - D * 0.145;
        const innerX = bx - dir * browHalfW;
        const outerX = bx + dir * browHalfW;
        drawCapsuleStroke(rgba, CHAR_W, CHAR_H, innerX, by - D * 0.025, outerX, by + D * 0.025, thick, browCol);
      } else if (expr === "ngac-nhien") {
        const by = ey - D * 0.23;
        drawQuadBezierStroke(
          rgba, CHAR_W, CHAR_H,
          bx - browHalfW, by + D * 0.02,
          bx, by - D * 0.045,
          bx + browHalfW, by + D * 0.02,
          thick, browCol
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
        // Open beak variant aligned over Dai Bang's closed beak
        const bx = faceCx + D * 0.01;
        const by = eyeY + D * 0.16;
        const rx = D * (kind === "ngac-nhien" ? 0.095 : 0.09);
        const ry = D * (kind === "ngac-nhien" ? 0.075 : 0.068);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by + D * 0.012, rx, ry, colOutline);
        drawFilledEllipse(rgba, CHAR_W, CHAR_H, bx, by + D * 0.012, rx * 0.72, ry * 0.68, colors.mouthFill);
        // Upper beak lip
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

    // Compose sheet.png: Pose 1 (prop) + Pose 2 (idle, 2.7D apart) + 3x2 grid of 6 expressions
    const poseSpacing1 = Math.round(D1 * P.multiCharacterSpacingD);
    const sheetW1 = Math.round(D1 * 10.1);
    const sheetH1 = Math.round(D1 * 3.45);
    const sheet = createRgba(sheetW1, sheetH1);
    drawBackgroundGrid(sheet, sheetW1, sheetH1, Math.round(D1 * 0.25), colors.background, colors.backgroundGrid);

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
      return downsampleRgba(tmpSS, CHAR_W, CHAR_H, SS);
    };

    const poseProp = composePose1x(true, "binh-thuong");
    const poseIdle = composePose1x(false, "binh-thuong");

    const poseY = Math.round(D1 * 0.35);
    const pose1X = Math.round(D1 * 0.30);
    const pose2X = pose1X + poseSpacing1;

    compositeRgba(sheet, sheetW1, sheetH1, poseProp.data, poseProp.width, poseProp.height, pose1X, poseY);
    compositeRgba(sheet, sheetW1, sheetH1, poseIdle.data, poseIdle.width, poseIdle.height, pose2X, poseY);

    const headCropX1 = Math.round((headCx - D * 0.72) / SS);
    const headCropY1 = Math.round((headCy - D * 0.84) / SS);
    const headCropW1 = Math.round(D1 * 1.44);
    const headCropH1 = Math.round(D1 * 1.48);

    const gridStartX = Math.round(D1 * 5.45);
    const gridStartY = Math.round(D1 * 0.22);
    const cellW = Math.round(D1 * 1.50);
    const cellH = Math.round(D1 * 1.52);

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
      const ds = downsampleRgba(tmpSS, CHAR_W, CHAR_H, SS);
      const tile = cropRgba(ds.data, ds.width, ds.height, headCropX1, headCropY1, headCropW1, headCropH1);

      const col = idx % 3;
      const row = Math.floor(idx / 3);
      compositeRgba(sheet, sheetW1, sheetH1, tile, headCropW1, headCropH1, gridStartX + col * cellW, gridStartY + row * cellH);
    });

    writePng(path.join(charDir, "sheet.png"), sheetW1, sheetH1, sheet);
    return { sheetW1, sheetH1, layerCount: fs.readdirSync(layersDir).length };
  }

  return {
    cfg, P, PAL, D1, SS, D, CHAR_W1, CHAR_H1, CHAR_W, CHAR_H,
    groundY, bodyCx, bodyBottomY, bodyTopY, headCx, headCy, neckJointY,
    faceCx, eyeY, handCx, handCy,
    OUTLINE_W, EYE_STROKE_W, INNER_STROKE_W, GAUSS_SIGMA,
    colors,
    renderOutlinedMask, sdBulletBody, applyClampedOverlay,
    renderShadow, renderHand, renderDefaultEyes, renderDefaultBrows, renderDefaultMouths,
    exportCharacterPack
  };
}
