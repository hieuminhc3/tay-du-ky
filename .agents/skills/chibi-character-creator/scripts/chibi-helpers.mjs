/**
 * Hàm vẽ dùng chung cho các hàm vẽ nhân vật (đạo cụ dài, đầu chuẩn, râu vỏ sò, vòng tròn, đai và gấu áo).
 * Bộ vẽ truyền các hàm này vào createRenderers(helpers) của từng mô-đun vẽ trong dự án.
 */
import {
  createChibiContext,
  createMask,
  createRgba,
  compositeRgba,
  drawCapsuleStroke,
  drawFilledCircle,
  drawFilledEllipse,
  drawQuadBezierStroke,
  drawTaperedQuadBezier,
  drawSoftRadialGlow,
  hexToRgba,
  mixRgba,
  paintSdfToMask,
  sdCircle,
  sdEllipse,
  sdRotatedEllipse,
  sdRoundedBox,
  sdSegment,
  smax,
  smin,
  smoothstep,
  warmShade,
  warmTint,
  WARM_INK_HEX
} from "./chibi-engine.mjs";
import { applyStorybookCostumeDetails } from "./costume-details.mjs";

export function staffGeometry(ctx, angleDeg = 12, topExtendD = 0.48) {
  const { D, groundY, handCx, handCy, headCy } = ctx;
  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.sin(rad);
  const uy = -Math.cos(rad); // UP along staff
  const nx = -uy; // perpendicular right
  const ny = ux;

  const tBottom = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBottom;
  const by = groundY - D * 0.035;

  const staffTopY = headCy - D * topExtendD;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop;
  const ty = handCy + uy * tTop;

  return { ux, uy, nx, ny, bx, by, tx, ty };
}

export function drawBeltAndHemSeams(ctx, bodyRgba, smoothed, beltCol, claspCol, opts = {}) {
  applyStorybookCostumeDetails(ctx, bodyRgba, smoothed, beltCol, claspCol, opts);
}

export function renderStandardHead(ctx, skinCol, opts = {}) {
  const { D, CHAR_W, CHAR_H, headCx, headCy, OUTLINE_W, renderOutlinedMask, applyHeadCelShading } = ctx;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const { rgba, smoothed } = renderOutlinedMask(mask, OUTLINE_W, () => skinCol);
  applyHeadCelShading(rgba, smoothed, opts);
  return { rgba, smoothed };
}

export function renderScallopBeard(ctx, mask, yTopD = 0.21, yBotD = 0.44, widthScale = 1.0) {
  const { D, CHAR_W, CHAR_H, faceCx, eyeY } = ctx;
  const cx = faceCx - D * 0.015;
  const cy = eyeY + D * ((yTopD + yBotD) * 0.5);
  // Soft multi-lobe scalloped beard hugging lower chin
  const lobes = [
    { dx: -0.17 * widthScale, dy: yTopD + 0.07, rx: 0.11, ry: 0.10 },
    { dx: -0.09 * widthScale, dy: yBotD - 0.04, rx: 0.11, ry: 0.11 },
    { dx: 0.0, dy: yBotD, rx: 0.125 * widthScale, ry: 0.12 },
    { dx: 0.09 * widthScale, dy: yBotD - 0.04, rx: 0.11, ry: 0.11 },
    { dx: 0.16 * widthScale, dy: yTopD + 0.07, rx: 0.10, ry: 0.095 }
  ];
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => {
    let d = sdEllipse(x, y, cx, cy, D * 0.21 * widthScale, D * 0.13);
    for (const lb of lobes) {
      d = smin(d, sdEllipse(x, y, cx + D * lb.dx, eyeY + D * lb.dy, D * lb.rx, D * lb.ry), D * 0.04);
    }
    return d;
  });
}

export function renderRingProp(ctx, ringCol, innerHighlight = [255, 255, 255, 190]) {
  const { D, CHAR_W, CHAR_H, handCx, handCy, OUTLINE_W, renderOutlinedMask, applyPropCelShading } = ctx;
  const rcx = handCx + D * 0.12;
  const rcy = handCy - D * 0.04;
  const outerR = D * 0.29;
  const innerR = D * 0.175;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => Math.max(sdCircle(x, y, rcx, rcy, outerR), -sdCircle(x, y, rcx, rcy, innerR)));
  const { rgba, smoothed } = renderOutlinedMask(mask, OUTLINE_W * 0.88, (x, y) => {
    return ringCol;
  }, ctx.GAUSS_SIGMA * 0.75);
  // Crisp metallic glint arcs
  const ov = createRgba(CHAR_W, CHAR_H);
  drawFilledEllipse(ov, CHAR_W, CHAR_H, rcx + outerR * 0.51, rcy - outerR * 0.61, D * 0.033, D * 0.017, innerHighlight);
  ctx.applyClampedOverlay(rgba, ov, smoothed);
  applyPropCelShading(rgba, smoothed, { refX: rcx, refY: rcy });
  return rgba;
}
