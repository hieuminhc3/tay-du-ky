#!/usr/bin/env node
/**
 * Unified Mức 2 high-quality Chibi character renderer for all 16 Tây Du Ký characters.
 * Usage:
 *   node render-cast.mjs ton-ngo-khong
 *   node render-cast.mjs ton-ngo-khong quan-am-bo-tat
 *   node render-cast.mjs --all
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createChibiContext,
  createMask,
  createRgba,
  compositeRgba,
  drawCapsuleStroke,
  drawFilledCircle,
  drawFilledEllipse,
  drawQuadBezierStroke,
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
import { createSupportingRenderers } from "./render-cast-supporting.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(__dirname, "../../../..");
const NHAN_VAT_ROOT = path.join(WORKSPACE_ROOT, "nhan-vat");

const EXPORT_SCALE_FACTOR = 2; // Crisp 2x PNG layers (D1 = 386px, canvas 984x1100)

// ---------- Shared Prop & Body Helpers ----------

function staffGeometry(ctx, angleDeg = 12, topExtendD = 0.48) {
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

function drawBeltAndHemSeams(ctx, bodyRgba, smoothed, beltCol, claspCol, opts = {}) {
  applyStorybookCostumeDetails(ctx, bodyRgba, smoothed, beltCol, claspCol, opts);
}

function renderStandardHead(ctx, skinCol, opts = {}) {
  const { D, CHAR_W, CHAR_H, headCx, headCy, OUTLINE_W, renderOutlinedMask, applyHeadCelShading } = ctx;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const { rgba, smoothed } = renderOutlinedMask(mask, OUTLINE_W, () => skinCol);
  applyHeadCelShading(rgba, smoothed, opts);
  return { rgba, smoothed };
}

function renderScallopBeard(ctx, mask, yTopD = 0.21, yBotD = 0.44, widthScale = 1.0) {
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

function renderRingProp(ctx, ringCol, innerHighlight = [255, 255, 255, 190]) {
  const { D, CHAR_W, CHAR_H, handCx, handCy, OUTLINE_W, renderOutlinedMask, applyPropCelShading } = ctx;
  const rcx = handCx + D * 0.12;
  const rcy = handCy - D * 0.04;
  const outerR = D * 0.29;
  const innerR = D * 0.175;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => Math.max(sdCircle(x, y, rcx, rcy, outerR), -sdCircle(x, y, rcx, rcy, innerR)));
  const { rgba, smoothed } = renderOutlinedMask(mask, OUTLINE_W * 0.88, (x, y) => {
    const nx = (x - rcx) / outerR;
    const ny = (y - rcy) / outerR;
    const metallic = nx * 0.55 - ny * 0.65;
    if (metallic > 0.35) return warmTint(ringCol, 0.35);
    if (metallic < -0.35) return warmShade(ringCol, 0.22);
    return ringCol;
  }, ctx.GAUSS_SIGMA * 0.75);
  // Crisp metallic glint arcs
  const ov = createRgba(CHAR_W, CHAR_H);
  drawSoftRadialGlow(ov, CHAR_W, CHAR_H, rcx + outerR * 0.45, rcy - outerR * 0.52, D * 0.07, D * 0.04, innerHighlight, 1.4);
  ctx.applyClampedOverlay(rgba, ov, smoothed);
  applyPropCelShading(rgba, smoothed, { refX: rcx, refY: rcy });
  return rgba;
}

// ---------- Individual Character Renderers (All 16) ----------

const RENDERERS = {
  // 1. TÔN NGỘ KHÔNG
  "ton-ngo-khong": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Curved monkey tail
    const backMask = createMask(CHAR_W, CHAR_H);
    const tailPts = [
      [bodyCx - D * 0.26, bodyBottomY - D * 0.22],
      [bodyCx - D * 0.62, bodyBottomY - D * 0.34],
      [bodyCx - D * 0.74, bodyBottomY - D * 0.58],
      [bodyCx - D * 0.56, bodyBottomY - D * 0.78]
    ];
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
      let minD = Infinity;
      for (let i = 0; i < tailPts.length - 1; i += 1) {
        const d = sdSegment(x, y, tailPts[i][0], tailPts[i][1], tailPts[i + 1][0], tailPts[i + 1][1]) - D * 0.052;
        if (d < minD) minD = d;
      }
      return minD;
    });
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.92, (x, y) => {
      const grad = (x - (bodyCx - D * 0.72)) / (D * 0.45);
      return grad < 0.4 ? warmShade(colors.fur, 0.16) : colors.fur;
    });

    // Prop: Như Ý Kim Cô Bổng
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.44);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft);
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      const fromBot = (x - st.bx) * st.ux + (y - st.by) * st.uy;
      const perp = (x - st.bx) * st.nx + (y - st.by) * st.ny;
      const isGold = fromTop > -D * 0.22 || fromBot < D * 0.20;
      const base = isGold ? colors.gold : colors.secondary;
      if (perp > halfShaft * 0.22) return warmTint(base, isGold ? 0.30 : 0.18);
      if (perp < -halfShaft * 0.25) return warmShade(base, 0.22);
      return base;
    });
    const propOv = createRgba(CHAR_W, CHAR_H);
    for (const along of [-D * 0.22, -D * 0.16, -(Math.hypot(st.tx - st.bx, st.ty - st.by) - D * 0.20), -(Math.hypot(st.tx - st.bx, st.ty - st.by) - D * 0.14)]) {
      const px = st.tx + st.ux * along;
      const py = st.ty + st.uy * along;
      drawCapsuleStroke(propOv, CHAR_W, CHAR_H, px - st.nx * halfShaft * 1.1, py - st.ny * halfShaft * 1.1, px + st.nx * halfShaft * 1.1, py + st.ny * halfShaft * 1.1, INNER_STROKE_W * 0.95, colInnerInk);
    }
    applyClampedOverlay(propRes.rgba, propOv, propRes.smoothed);

    // Body: Golden tunic, crimson neck scarf, red belt with gold buckle, tiger-skin skirt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const spots = [
      { dx: -0.22, dy: 0.12, rx: 0.068, ry: 0.036 },
      { dx: 0.04, dy: 0.17, rx: 0.075, ry: 0.040 },
      { dx: 0.25, dy: 0.11, rx: 0.062, ry: 0.035 },
      { dx: -0.10, dy: 0.26, rx: 0.060, ry: 0.032 },
      { dx: 0.18, dy: 0.25, rx: 0.068, ry: 0.036 }
    ];
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y > beltY + beltHalf) return colors.gold;
      // Red scarf across upper shoulders
      const scarfY = bodyTopY + D * 0.185 + Math.sin(((x - bodyCx) / D) * 3.0) * D * 0.015;
      if (y < scarfY) return colors.secondary;
      return colors.primary;
    });
    const bodyOv = createRgba(CHAR_W, CHAR_H);
    drawQuadBezierStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.45, bodyTopY + D * 0.18, bodyCx, bodyTopY + D * 0.21, bodyCx + D * 0.45, bodyTopY + D * 0.18, INNER_STROKE_W, colInnerInk);
    // Clean hand-drawn tiger-skin stripe arcs along lower skirt
    for (const stp of [
      [-0.36, 0.08, -0.14, 0.12],
      [-0.08, 0.16, 0.14, 0.14],
      [0.18, 0.08, 0.38, 0.12],
      [-0.28, 0.23, -0.04, 0.25],
      [0.08, 0.24, 0.30, 0.22]
    ]) {
      drawQuadBezierStroke(
        bodyOv, CHAR_W, CHAR_H,
        bodyCx + D * stp[0], beltY + beltHalf + D * stp[1],
        bodyCx + D * ((stp[0] + stp[2]) * 0.5), beltY + beltHalf + D * ((stp[1] + stp[3]) * 0.5 - 0.032),
        bodyCx + D * stp[2], beltY + beltHalf + D * stp[3],
        INNER_STROKE_W * 2.1, [colors.fur[0], colors.fur[1], colors.fur[2], 220], 16
      );
    }
    applyClampedOverlay(bodyRes.rgba, bodyOv, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.gold);

    // Head: Monkey fur circle + round left monkey ear + peach heart-shaped face mask
    const headMask = createMask(CHAR_W, CHAR_H);
    const earCx = headCx - D * 0.48;
    const earCy = headCy + D * 0.01;
    paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => smin(sdCircle(x, y, headCx, headCy, D * 0.5), sdCircle(x, y, earCx, earCy, D * 0.145), D * 0.025));
    const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
      // Inner peach ear
      if (sdCircle(x, y, earCx + D * 0.015, earCy + D * 0.005, D * 0.082) < 0) return colors.skin;
      // Heart-shaped peach monkey face mask (two brow arches + lower cheek/chin oval)
      const dL = sdCircle(x, y, faceCx - D * 0.14, eyeY - D * 0.04, D * 0.21);
      const dR = sdCircle(x, y, faceCx + D * 0.15, eyeY - D * 0.04, D * 0.205);
      const dChin = sdEllipse(x, y, faceCx + D * 0.01, eyeY + D * 0.145, D * 0.31, D * 0.27);
      const dFace = smin(smin(dL, dR, D * 0.035), dChin, D * 0.08);
      if (dFace < 0) return colors.skin;
      return colors.fur;
    });
    applyHeadCelShading(headRes.rgba, headRes.smoothed, { shadowStrength: 0.17 });

    // HairHat: Iconic golden Kim Cô circlet with scroll waves + metallic sheen
    const hatMask = createMask(CHAR_W, CHAR_H);
    const bandY = (x) => {
      const dx = (x - headCx) / D;
      return headCy - D * (0.315 - 0.07 * dx - 0.11 * dx * dx);
    };
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const bandD = Math.max(
        Math.abs(y - bandY(x)) - D * 0.048,
        Math.abs(x - (headCx + D * 0.04)) - D * 0.44
      );
      const scrollC = sdCircle(x, y, faceCx - D * 0.02, bandY(faceCx) - D * 0.068, D * 0.076);
      const scrollL = sdCircle(x, y, faceCx - D * 0.15, bandY(faceCx - D * 0.15) - D * 0.048, D * 0.056);
      const scrollR = sdCircle(x, y, faceCx + D * 0.11, bandY(faceCx + D * 0.11) - D * 0.048, D * 0.056);
      return smin(bandD, Math.min(scrollC, scrollL, scrollR), D * 0.025);
    });
    const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.88, (x, y) => {
      const dy = y - bandY(x);
      if (dy < -D * 0.025) return warmTint(colors.gold, 0.28);
      if (dy > D * 0.025) return warmShade(colors.gold, 0.16);
      return colors.gold;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.30, glossY: headCy - D * 0.36 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 2. ĐƯỜNG TĂNG
  "duong-tang": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Tích trượng 9 vòng
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.48);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft);
    const finialCx = st.tx + st.ux * (D * 0.14);
    const finialCy = st.ty + st.uy * (D * 0.14);
    const ringOff = D * 0.145;
    const ringR = D * 0.068;
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const dLoop = sdCircle(x, y, finialCx, finialCy, D * 0.145);
      const dCollar = sdSegment(x, y, st.tx - st.nx * D * 0.075, st.ty - st.ny * D * 0.075, st.tx + st.nx * D * 0.075, st.ty + st.ny * D * 0.075) - D * 0.042;
      const dRL = sdCircle(x, y, finialCx - st.nx * ringOff - st.ux * D * 0.03, finialCy - st.ny * ringOff - st.uy * D * 0.03, ringR);
      const dRR = sdCircle(x, y, finialCx + st.nx * ringOff - st.ux * D * 0.03, finialCy + st.ny * ringOff - st.uy * D * 0.03, ringR);
      const dRL2 = sdCircle(x, y, finialCx - st.nx * (ringOff * 0.85) - st.ux * D * 0.11, finialCy - st.ny * (ringOff * 0.85) - st.uy * D * 0.11, ringR * 0.82);
      const dRR2 = sdCircle(x, y, finialCx + st.nx * (ringOff * 0.85) - st.ux * D * 0.11, finialCy + st.ny * (ringOff * 0.85) - st.uy * D * 0.11, ringR * 0.82);
      const dTip = sdCircle(x, y, finialCx + st.ux * D * 0.14, finialCy + st.uy * D * 0.14, D * 0.055);
      return Math.min(dLoop, dCollar, dRL, dRR, dRL2, dRR2, dTip);
    });
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, finialCx, finialCy, D * 0.07), "subtract");
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      const fromBot = (x - st.bx) * st.ux + (y - st.by) * st.uy;
      if (fromTop > -D * 0.07 || fromBot < D * 0.11) return colors.secondary;
      return colors.wood;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);
    drawFilledCircle(propRes.rgba, CHAR_W, CHAR_H, finialCx - st.nx * ringOff - st.ux * D * 0.03, finialCy - st.ny * ringOff - st.uy * D * 0.03, ringR * 0.34, colInnerInk);
    drawFilledCircle(propRes.rgba, CHAR_W, CHAR_H, finialCx + st.nx * ringOff - st.ux * D * 0.03, finialCy + st.ny * ringOff - st.uy * D * 0.03, ringR * 0.34, colInnerInk);

    // Body: Kasaya robe + diagonal gold sash + white inner collar + prayer beads
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      const collarLine = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.05)) * 0.55;
      if (y < collarLine && x > bodyCx - D * 0.14) return colors.accent;
      const diagY = bodyTopY + D * 0.18 + (x - (bodyCx - D * 0.25)) * 0.72;
      if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.045) return colors.secondary;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    const sx0 = bodyCx - D * 0.34, sy0 = bodyTopY + D * 0.12;
    const sx1 = bodyCx + D * 0.42, sy1 = bodyTopY + D * 0.66;
    const clipY = beltY - beltHalf;
    const clip = (ax, ay, bx, by) => by <= clipY ? [ax, ay, bx, by] : [ax, ay, ax + (bx - ax) * ((clipY - ay) / (by - ay || 1)), clipY];
    const [u0x, u0y, u1x, u1y] = clip(sx0, sy0 - D * 0.045, sx1, sy1 - D * 0.045);
    const [l0x, l0y, l1x, l1y] = clip(sx0, sy0 + D * 0.045, sx1, sy1 + D * 0.045);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, u0x, u0y, u1x, u1y, INNER_STROKE_W * 0.9, colInnerInk);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, l0x, l0y, l1x, l1y, INNER_STROKE_W * 0.9, colInnerInk);
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      const bx = bodyCx - D * 0.12 + t * D * 0.42;
      const by = bodyTopY + D * 0.14 + Math.sin(t * Math.PI) * D * 0.17;
      drawFilledCircle(ov, CHAR_W, CHAR_H, bx, by, D * 0.036, colInnerInk);
      drawFilledCircle(ov, CHAR_W, CHAR_H, bx, by, D * 0.024, colors.wood);
      drawFilledCircle(ov, CHAR_W, CHAR_H, bx + D * 0.007, by - D * 0.008, D * 0.008, [255, 240, 220, 175]);
    }
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.primary);

    // Head
    const headRes = renderStandardHead(ctx, colors.skin);

    // Hat: Mũ Tỳ Lư with soft curved side flap (no sharp 90° corner!)
    const hatMask = createMask(CHAR_W, CHAR_H);
    const headR = D * 0.5;
    const brimCurveY = (x) => {
      const dx = (x - headCx) / D;
      return headCy - D * (0.31 - 0.05 * dx - 0.09 * dx * dx);
    };
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, { topBrimD: 0.305, leftSideD: 0.25, bottomCutD: 0.23, cornerSmoothD: 0.10, fringe: false, sideTaperD: 0 });
      return cap;
    });
    const petals = [
      { dx: -0.27, dy: -0.45, rx: 0.105, ry: 0.135 },
      { dx: -0.12, dy: -0.53, rx: 0.115, ry: 0.16 },
      { dx: 0.05, dy: -0.57, rx: 0.125, ry: 0.18 },
      { dx: 0.21, dy: -0.52, rx: 0.11, ry: 0.15 },
      { dx: 0.34, dy: -0.43, rx: 0.092, ry: 0.12 }
    ];
    for (const pt of petals) {
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => sdEllipse(x, y, headCx + D * pt.dx, headCy + D * pt.dy, D * pt.rx, D * pt.ry));
    }
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.63, D * 0.072));
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.63, D * 0.068) < 0) return colors.secondary;
      const rimY = brimCurveY(x) - D * 0.032;
      if (y > rimY - D * 0.036 && y < brimCurveY(x) + D * 0.03 && x > headCx - D * 0.30) return colors.secondary;
      if (sdCircle(x, y, headCx, headCy, headR + D * 0.04) > 0 && y < headCy - D * 0.36) {
        const inCore =
          sdEllipse(x, y, headCx + D * 0.05, headCy - D * 0.54, D * 0.075, D * 0.115) < 0 ||
          sdEllipse(x, y, headCx - D * 0.12, headCy - D * 0.51, D * 0.065, D * 0.10) < 0 ||
          sdEllipse(x, y, headCx + D * 0.21, headCy - D * 0.49, D * 0.06, D * 0.092) < 0;
        return inCore ? colors.primary : colors.secondary;
      }
      return colors.primary;
    });
    const hatOv = createRgba(CHAR_W, CHAR_H);
    drawQuadBezierStroke(hatOv, CHAR_W, CHAR_H, headCx - D * 0.29, brimCurveY(headCx - D * 0.29) - D * 0.065, headCx + D * 0.05, brimCurveY(headCx + D * 0.05) - D * 0.075, headCx + D * 0.41, brimCurveY(headCx + D * 0.41) - D * 0.065, INNER_STROKE_W * 0.9, colInnerInk);
    drawFilledCircle(hatOv, CHAR_W, CHAR_H, headCx + D * 0.05, headCy - D * 0.53, D * 0.032, colors.secondary);
    applyClampedOverlay(hatRes.rgba, hatOv, hatRes.smoothed);
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.25, glossY: headCy - D * 0.52 });

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 3. QUAN ÂM BỒ TÁT
  "quan-am-bo-tat": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Graceful flowing ivory veil billowing softly behind her
    const backMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
      smin(
        sdRotatedEllipse(x, y, bodyCx - D * 0.34, bodyTopY + D * 0.42, D * 0.24, D * 0.44, 0.22),
        sdRotatedEllipse(x, y, bodyCx - D * 0.42, bodyBottomY - D * 0.28, D * 0.16, D * 0.26, 0.30),
        D * 0.08
      )
    );
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.9, (x, y) => {
      const t = (y - bodyTopY) / (D * 1.1);
      return mixRgba(colors.primary, colors.hemDark, smoothstep(0.3, 1.0, t) * 0.45);
    });

    // Prop: Bình Ngọc Tịnh + cành dương liễu xanh ngọc
    const propMask = createMask(CHAR_W, CHAR_H);
    const vx = handCx + D * 0.03;
    const vy = handCy - D * 0.07;
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const vBody = sdEllipse(x, y, vx, vy + D * 0.05, D * 0.135, D * 0.175);
      const vNeck = sdSegment(x, y, vx, vy - D * 0.09, vx + D * 0.02, vy - D * 0.25) - D * 0.048;
      const vLip = sdEllipse(x, y, vx + D * 0.025, vy - D * 0.26, D * 0.072, D * 0.030);
      const branch = sdSegment(x, y, vx + D * 0.02, vy - D * 0.26, vx + D * 0.14, vy - D * 0.44) - D * 0.020;
      const leaf1 = sdRotatedEllipse(x, y, vx + D * 0.19, vy - D * 0.46, D * 0.078, D * 0.036, -0.35);
      const leaf2 = sdRotatedEllipse(x, y, vx + D * 0.12, vy - D * 0.38, D * 0.068, D * 0.032, -0.75);
      const leaf3 = sdRotatedEllipse(x, y, vx + D * 0.22, vy - D * 0.38, D * 0.065, D * 0.030, 0.20);
      return smin(smin(vBody, Math.min(vNeck, vLip), D * 0.04), Math.min(branch, leaf1, leaf2, leaf3), D * 0.02);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.85, (x, y) => {
      if (y < vy - D * 0.27) return colors.secondary;
      return mixRgba(colors.primary, colors.secondary, 0.14);
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: vx, refY: vy });

    // Body: Serene ivory robe, subtle jade inner collar, golden waist sash with lotus clasp
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
      // Graceful subtle V-collar
      const vL = bodyTopY + D * 0.26 + (x - (bodyCx + D * 0.08)) * 0.62;
      const vR = bodyTopY + D * 0.26 - (x - (bodyCx + D * 0.08)) * 0.62;
      if (y < Math.min(vL, vR) && y > bodyTopY + D * 0.02) return mixRgba(colors.primary, colors.secondary, 0.38);
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.08, bodyTopY + D * 0.04, bodyCx + D * 0.08, bodyTopY + D * 0.24, INNER_STROKE_W * 0.9, colInnerInk);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.24, bodyTopY + D * 0.04, bodyCx + D * 0.08, bodyTopY + D * 0.24, INNER_STROKE_W * 0.9, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.16, neckShadowStrength: 0.20 });
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

    // Head
    const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.14 });

    // HairHat: Soft arched ivory hood/veil (NO square 90° cut!) + top chignon bun + golden lotus forehead ornament
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const hood = sdHairCap(x, y, { topBrimD: 0.275, leftSideD: 0.22, bottomCutD: 0.56, cornerSmoothD: 0.14, archCurve: 0.14, fringe: false, sideTaperD: 0 });
      const bun = sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.52, D * 0.18, D * 0.155);
      return smin(hood, bun, D * 0.04);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      // Soft jade edge accent along hood hem
      if (sdCircle(x, y, headCx, headCy, D * 0.5) < -D * 0.04 && y > headCy - D * 0.22) {
        return mixRgba(colors.primary, colors.secondary, 0.12);
      }
      return colors.primary;
    });
    const hatOv = createRgba(CHAR_W, CHAR_H);
    // Golden lotus/jewel mark on forehead hood brim
    const jx = faceCx - D * 0.02;
    const jy = headCy - D * 0.36;
    drawFilledCircle(hatOv, CHAR_W, CHAR_H, jx, jy, D * 0.056, colInnerInk);
    drawFilledCircle(hatOv, CHAR_W, CHAR_H, jx, jy, D * 0.044, colors.accent);
    drawFilledCircle(hatOv, CHAR_W, CHAR_H, jx + D * 0.012, jy - D * 0.014, D * 0.014, [255, 252, 236, 200]);
    applyClampedOverlay(hatRes.rgba, hatOv, hatRes.smoothed);
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { shadowStrength: 0.14, glossStrength: 0.20, glossY: headCy - D * 0.52 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 4. NGỌC HOÀNG
  "ngoc-hoang": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Hốt ngọc (imperial jade tablet)
    const propMask = createMask(CHAR_W, CHAR_H);
    const hx = handCx + D * 0.03;
    const hy = handCy - D * 0.10;
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const dx = x - hx;
      const dy = y - hy;
      const c = Math.cos(0.18), s = Math.sin(0.18);
      const lx = dx * c + dy * s;
      const ly = -dx * s + dy * c;
      return sdRoundedBox(lx, ly, 0, 0, D * 0.088, D * 0.24, D * 0.055);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, () => colors.accent);
    applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: hx, refY: hy });

    // Body: Golden imperial dragon robe, crimson upper mantle, crimson belt with jade buckle
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < beltY - beltHalf) return colors.secondary;
      return colors.primary;
    });
    // Subtle golden imperial diagonal lapel on upper crimson robe
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.22, bodyTopY + D * 0.04, bodyCx + D * 0.14, beltY - beltHalf, D * 0.045, colors.primary);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.22, bodyTopY + D * 0.04, bodyCx + D * 0.14, beltY - beltHalf, INNER_STROKE_W * 0.85, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

    // Head + scalloped black beard
    const headRes = renderStandardHead(ctx, colors.skin);
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.22, 0.45, 0.95);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, (x, y) => {
      const grad = (y - (eyeY + D * 0.22)) / (D * 0.28);
      return grad > 0.55 ? warmShade(colors.hair, 0.16) : colors.hair;
    });
    // Subtle hand-drawn beard flow strokes so dark beard reads as soft illustrated hair
    const bdOv = createRgba(CHAR_W, CHAR_H);
    for (const dx of [-0.11, -0.03, 0.05, 0.12]) {
      drawQuadBezierStroke(bdOv, CHAR_W, CHAR_H, faceCx + D * dx, eyeY + D * 0.23, faceCx + D * (dx * 0.85), eyeY + D * 0.34, faceCx + D * (dx * 0.65), eyeY + D * 0.44, INNER_STROKE_W * 0.65, [118, 102, 92, 110], 14);
    }
    applyClampedOverlay(beardRes.rgba, bdOv, beardRes.smoothed);

    // HairHat: Soft arched hair + golden imperial Miện crown + flat board + pearl beads
    const NH_CAP = { topBrimD: 0.28, leftSideD: 0.24, bottomCutD: 0.30, cornerSmoothD: 0.11, fringeDepthD: 0.065 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const hair = sdHairCap(x, y, NH_CAP);
      const crown = sdRoundedBox(x, y, headCx + D * 0.02, headCy - D * 0.44, D * 0.24, D * 0.14, D * 0.05);
      const board = sdRoundedBox(x, y, headCx + D * 0.02, headCy - D * 0.57, D * 0.42, D * 0.042, D * 0.025);
      return Math.min(smin(hair, crown, D * 0.03), board);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (y < headCy - D * 0.525) return colors.hair;
      if (y < headCy - D * 0.29 && x > headCx - D * 0.26 && x < headCx + D * 0.30) return colors.primary;
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.46 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...NH_CAP, hairCol: colors.hair, strandLenD: 0, ring: false,
      clipFn: (x, y) => !(y < headCy - D * 0.29 && x > headCx - D * 0.27 && x < headCx + D * 0.31) });
    // Hanging beaded tassels on both sides of the flat Miện board
    for (const dx of [-0.30, 0.34]) {
      const tx = headCx + D * dx;
      drawCapsuleStroke(hatRes.rgba, CHAR_W, CHAR_H, tx, headCy - D * 0.52, tx, headCy - D * 0.26, INNER_STROKE_W * 0.7, colInnerInk);
      for (let i = 0; i < 4; i += 1) {
        const by = headCy - D * (0.48 - i * 0.068);
        drawFilledCircle(hatRes.rgba, CHAR_W, CHAR_H, tx, by, D * 0.024, colInnerInk);
        drawFilledCircle(hatRes.rgba, CHAR_W, CHAR_H, tx, by, D * 0.015, colors.accent);
      }
    }
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "bearded" }
    };
  },

  // 5. PHẬT TỔ NHƯ LAI
  "phat-to-nhu-lai": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Radiant golden halo with soft glowing aura
    const backRgba = createRgba(CHAR_W, CHAR_H);
    drawSoftRadialGlow(backRgba, CHAR_W, CHAR_H, headCx, headCy - D * 0.05, D * 0.88, D * 0.88, [255, 224, 128, 125], 1.7);
    const haloMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(haloMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy - D * 0.05, D * 0.67));
    const haloRes = renderOutlinedMask(haloMask, OUTLINE_W * 0.78, (x, y) => {
      const dist = Math.hypot(x - headCx, y - (headCy - D * 0.05)) / (D * 0.67);
      if (Math.abs(dist - 0.86) < 0.025 || Math.abs(dist - 0.72) < 0.018) return warmShade(colors.secondary, 0.12);
      if (dist > 0.84) return warmTint(colors.halo, 0.25);
      return mixRgba(warmTint(colors.halo, 0.35), colors.halo, smoothstep(0.3, 0.84, dist));
    }, ctx.GAUSS_SIGMA, mixRgba(colInnerInk, colors.secondary, 0.45));
    compositeRgba(backRgba, CHAR_W, CHAR_H, haloRes.rgba, CHAR_W, CHAR_H);

    // Prop: Golden blooming lotus pedestal
    const propMask = createMask(CHAR_W, CHAR_H);
    const lx = handCx + D * 0.04;
    const ly = handCy - D * 0.08;
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const pC = sdEllipse(x, y, lx, ly - D * 0.05, D * 0.115, D * 0.13);
      const pL = sdRotatedEllipse(x, y, lx - D * 0.11, ly + D * 0.01, D * 0.115, D * 0.085, 0.35);
      const pR = sdRotatedEllipse(x, y, lx + D * 0.11, ly + D * 0.01, D * 0.115, D * 0.085, -0.35);
      const base = sdEllipse(x, y, lx, ly + D * 0.08, D * 0.16, D * 0.075);
      return smin(Math.min(pC, pL, pR), base, D * 0.03);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.85, (x, y) => {
      const t = (y - (ly - D * 0.16)) / (D * 0.30);
      return mixRgba(warmTint(colors.halo, 0.30), colors.primary, smoothstep(0.1, 0.9, t));
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: lx, refY: ly });

    // Body: Draped saffron-gold kasaya over left shoulder, bare right shoulder skin
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      const drapeY = bodyTopY + D * 0.08 + (x - (bodyCx - D * 0.24)) * 0.88;
      if (y < drapeY && x > bodyCx - D * 0.10) return colors.skin;
      if (Math.abs(y - beltY) <= beltHalf * 0.8) return colors.secondary;
      if (y < drapeY + D * 0.09) return colors.secondary;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.18, bodyTopY + D * 0.06, bodyCx + D * 0.42, bodyTopY + D * 0.62, INNER_STROKE_W * 0.9, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.18 });
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);

    // Head + glowing golden-red bạch hào (urna)
    const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.13 });
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.21, D * 0.036, colors.secondary);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.21, D * 0.022, colors.halo);

    // HairHat: Scalloped snail-shell spiral hair + ushnisha crown
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, { topBrimD: 0.27, leftSideD: 0.23, bottomCutD: 0.20, cornerSmoothD: 0.11, archCurve: 0.10, fringe: false, sideTaperD: 0.04 });
      const bun = sdCircle(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.175);
      // Soft scalloped bumps along crown silhouette
      let bumps = smin(cap, bun, D * 0.03);
      for (const b of [[-0.28, -0.40], [-0.14, -0.49], [0.14, -0.47], [0.28, -0.38], [-0.42, -0.22], [-0.45, -0.05]]) {
        bumps = smin(bumps, sdCircle(x, y, headCx + D * b[0], headCy + D * b[1], D * 0.088), D * 0.025);
      }
      return bumps;
    });
    const hatRes = renderHairBlock(hatMask, () => colors.accent);
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.54 });

    return {
      back: backRgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 6. THÁI THƯỢNG LÃO QUÂN
  "thai-thuong-lao-quan": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    const propRgba = renderRingProp(ctx, colors.ring);

    // Body: Deep indigo Daoist robe with ivory crossed collar + golden belt & Bagua clasp
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
      const collarLine = bodyTopY + D * 0.30 + (x - (bodyCx + D * 0.06)) * 0.65;
      if (y < collarLine && x > bodyCx - D * 0.16) return colors.secondary;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.18, bodyTopY + D * 0.10, bodyCx + D * 0.34, beltY - beltHalf, INNER_STROKE_W * 0.9, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

    // Head + silver scalloped beard
    const headRes = renderStandardHead(ctx, colors.skin);
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.21, 0.47, 1.05);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, () => colors.secondary);

    // HairHat: Soft arched silver hair + silver bun + golden Daoist crown
    const TT_CAP = { topBrimD: 0.27, leftSideD: 0.22, bottomCutD: 0.44, cornerSmoothD: 0.13, archCurve: 0.11, fringePeriodD: 0.24, fringeDepthD: 0.07 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, TT_CAP);
      const bun = sdCircle(x, y, headCx - D * 0.01, headCy - D * 0.56, D * 0.155);
      return smin(cap, bun, D * 0.035);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (y < headCy - D * 0.45 && y > headCy - D * 0.54 && Math.abs(x - headCx) < D * 0.16) return colors.accent;
      return colors.secondary;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { shadowStrength: 0.15, glossStrength: 0.20, glossY: headCy - D * 0.56 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...TT_CAP, hairCol: colors.secondary, strandLenD: 0.10,
      clipFn: (x, y) => !(y < headCy - D * 0.44 && Math.abs(x - headCx) < D * 0.17) });
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return {
      prop: propRgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "bearded" }
    };
  },

  // 7. BỒ ĐỀ TỔ SƯ
  "bo-de-to-su": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Phất trần (wood handle + fluffy scalloped ivory whisk)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.36);
    const halfShaft = (D * 0.068) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const w1 = sdEllipse(x, y, st.tx + st.ux * D * 0.13, st.ty + st.uy * D * 0.13, D * 0.155, D * 0.145);
      const w2 = sdCircle(x, y, st.tx + st.ux * D * 0.23 - st.nx * D * 0.05, st.ty + st.uy * D * 0.23 - st.ny * D * 0.05, D * 0.095);
      const w3 = sdCircle(x, y, st.tx + st.ux * D * 0.20 + st.nx * D * 0.08, st.ty + st.uy * D * 0.20 + st.ny * D * 0.08, D * 0.09);
      return smin(shaft, smin(w1, Math.min(w2, w3), D * 0.04), D * 0.025);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.02) return colors.secondary;
      return colors.wood;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Slate Daoist robe with warm sand-gold crossed lapel + ivory belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      const collarLine = bodyTopY + D * 0.26 + (x - (bodyCx + D * 0.06)) * 0.65;
      if (y < collarLine && x > bodyCx - D * 0.15) return colors.accent;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.20, bodyTopY + D * 0.08, bodyCx + D * 0.34, beltY - beltHalf, INNER_STROKE_W * 0.9, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

    // Head + silver beard
    const headRes = renderStandardHead(ctx, colors.skin);
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.21, 0.46, 1.0);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, () => colors.secondary);

    // HairHat: Soft arched silver hair + bun + wooden hairpin
    const BD_CAP = { topBrimD: 0.27, leftSideD: 0.22, bottomCutD: 0.40, cornerSmoothD: 0.13, archCurve: 0.11, fringePeriodD: 0.24, fringeDepthD: 0.07 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, BD_CAP);
      const bun = sdCircle(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.15);
      const pin = sdSegment(x, y, headCx - D * 0.22, headCy - D * 0.56, headCx + D * 0.18, headCy - D * 0.52) - D * 0.026;
      return Math.min(smin(cap, bun, D * 0.03), pin);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      const onPin = sdSegment(x, y, headCx - D * 0.22, headCy - D * 0.56, headCx + D * 0.18, headCy - D * 0.52) < D * 0.028 && Math.abs(x - headCx) > D * 0.11;
      if (onPin) return colors.wood;
      return colors.secondary;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { shadowStrength: 0.15, glossStrength: 0.20, glossY: headCy - D * 0.54 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...BD_CAP, hairCol: colors.secondary, strandLenD: 0.10,
      clipFn: (x, y) => sdSegment(x, y, headCx - D * 0.22, headCy - D * 0.56, headCx + D * 0.18, headCy - D * 0.52) > D * 0.04 });
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "bearded" }
    };
  },

  // 8. NHỊ LANG THẦN
  "nhi-lang-than": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Sweeping crimson war cape
    const backMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
      sdRotatedEllipse(x, y, bodyCx - D * 0.36, bodyTopY + D * 0.52, D * 0.25, D * 0.50, 0.16)
    );
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.92, (x, y) => {
      return x < bodyCx - D * 0.44 ? warmShade(colors.accent, 0.22) : colors.accent;
    });

    // Prop: Tam Tiêm Lưỡng Nhận Đao (three-pronged spear)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.42);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.46;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const centerBlade = sdSegment(x, y, st.tx, st.ty, st.tx + st.ux * D * 0.28, st.ty + st.uy * D * 0.28) - D * 0.040;
      const leftProng = sdSegment(x, y, st.tx - st.nx * D * 0.11, st.ty - st.ny * D * 0.11 + D * 0.04, st.tx - st.nx * D * 0.13 + st.ux * D * 0.22, st.ty - st.ny * D * 0.13 + st.uy * D * 0.22) - D * 0.032;
      const rightProng = sdSegment(x, y, st.tx + st.nx * D * 0.11, st.ty + st.ny * D * 0.11 + D * 0.04, st.tx + st.nx * D * 0.13 + st.ux * D * 0.22, st.ty + st.ny * D * 0.13 + st.uy * D * 0.22) - D * 0.032;
      const crossBar = sdSegment(x, y, st.tx - st.nx * D * 0.12, st.ty - st.ny * D * 0.12, st.tx + st.nx * D * 0.12, st.ty + st.ny * D * 0.12) - D * 0.036;
      return Math.min(shaft, centerBlade, leftProng, rightProng, crossBar);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.04) return colors.steel;
      return colors.primary;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Steel-blue celestial armor + gold chest mirror + crimson belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
      if (sdCircle(x, y, bodyCx + D * 0.10, bodyTopY + D * 0.28, D * 0.135) < 0) return colors.secondary;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.10, bodyTopY + D * 0.28, D * 0.135, [0, 0, 0, 0]);
    // Chest mirror rim & metallic shine
    drawSoftRadialGlow(ov, CHAR_W, CHAR_H, bodyCx + D * 0.14, bodyTopY + D * 0.24, D * 0.08, D * 0.06, [255, 250, 224, 140], 1.5);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

    // Head + vertical third eye on forehead (preserved across all expressions!)
    const headRes = renderStandardHead(ctx, colors.skin);
    const tEx = faceCx;
    const tEy = eyeY - D * 0.22;
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, tEx, tEy, D * 0.036, D * 0.062, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, tEx, tEy, D * 0.022, D * 0.044, colors.secondary);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, tEx, tEy, D * 0.014, colInnerInk);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, tEx - D * 0.005, tEy - D * 0.012, D * 0.006, colors.white);

    // HairHat: Dark steel hair cap + golden winged war coronet
    const NL_CAP = { topBrimD: 0.335, leftSideD: 0.25, bottomCutD: 0.30, cornerSmoothD: 0.10, fringeDepthD: 0.06, fringePhaseD: 0.125 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, NL_CAP);
      const crown = sdEllipse(x, y, headCx + D * 0.02, headCy - D * 0.52, D * 0.24, D * 0.12);
      const wingL = sdRotatedEllipse(x, y, headCx - D * 0.21, headCy - D * 0.54, D * 0.12, D * 0.065, -0.35);
      const wingR = sdRotatedEllipse(x, y, headCx + D * 0.25, headCy - D * 0.54, D * 0.12, D * 0.065, 0.35);
      return smin(cap, Math.min(crown, wingL, wingR), D * 0.03);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (y < headCy - D * 0.40) return colors.secondary;
      return colors.hemDark;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.53 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...NL_CAP, hairCol: colors.hemDark, strandLenD: 0.075, ring: false,
      clipFn: (x, y) => y > headCy - D * 0.39 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 9. VƯƠNG LINH QUAN
  "vuong-linh-quan": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Roi thép Kim Tiên (segmented steel whip)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.42);
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      let d = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.038;
      for (let i = 1; i <= 6; i += 1) {
        const t = i / 6.5;
        const nx = st.bx + (st.tx - st.bx) * t;
        const ny = st.by + (st.ty - st.by) * t;
        d = smin(d, sdCircle(x, y, nx, ny, D * 0.056), D * 0.018);
      }
      return d;
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromBot = (x - st.bx) * st.ux + (y - st.by) * st.uy;
      if (fromBot < D * 0.34) return colors.primary;
      return colors.accent;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Golden celestial armor + crimson collar & belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < bodyTopY + D * 0.17) return colors.secondary;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.primary);

    // Head: Fierce vermilion red face + black war beard
    const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [110, 32, 24, 255] });
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.20, 0.46, 1.08);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, () => colors.hair);

    // HairHat: Golden war helmet + round crimson top plume
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, { topBrimD: 0.27, leftSideD: 0.25, bottomCutD: 0.30, cornerSmoothD: 0.11, fringe: false, sideTaperD: 0 });
      const plume = sdCircle(x, y, headCx + D * 0.01, headCy - D * 0.56, D * 0.13);
      return smin(cap, plume, D * 0.025);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (sdCircle(x, y, headCx + D * 0.01, headCy - D * 0.56, D * 0.125) < 0) return colors.secondary;
      if (y > headCy + D * 0.10) return colors.hair;
      return colors.primary;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.44 });
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "bearded" }
    };
  },

  // 10. NA TRA
  "na-tra": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Flowing crimson Hỗn Thiên Lăng silk ribbon
    const backMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
      const outer = sdEllipse(x, y, bodyCx - D * 0.30, bodyTopY + D * 0.36, D * 0.36, D * 0.32);
      const inner = sdEllipse(x, y, bodyCx - D * 0.26, bodyTopY + D * 0.36, D * 0.22, D * 0.19);
      return Math.max(outer, -inner);
    });
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.88, (x, y) => {
      return y < bodyTopY + D * 0.36 ? warmTint(colors.primary, 0.14) : colors.primary;
    });

    // Prop: Hỏa Tiêm Thương
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.36);
    const halfShaft = (D * 0.068) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const tip = sdRotatedEllipse(x, y, st.tx + st.ux * D * 0.14, st.ty + st.uy * D * 0.14, D * 0.085, D * 0.18, -(ctx.cfg.prop.angleDeg * Math.PI) / 180);
      return smin(shaft, tip, D * 0.025);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.02) return mixRgba(colors.secondary, colors.primary, smoothstep(0.0, D * 0.28, fromTop) * 0.35);
      return colors.hemDark;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Ivory tunic + crimson lotus bib + golden belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < beltY - beltHalf) {
        if (Math.abs(x - (bodyCx + D * 0.08)) < D * 0.22 && y > bodyTopY + D * 0.08) return colors.primary;
        return colors.accent;
      }
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);

    // Head
    const headRes = renderStandardHead(ctx, colors.skin);

    // HairHat: Soft arched hair + two cute round buns tied with red ribbons
    const NT_CAP = { topBrimD: 0.27, leftSideD: 0.23, bottomCutD: 0.30, cornerSmoothD: 0.11 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, NT_CAP);
      const bunL = sdCircle(x, y, headCx - D * 0.26, headCy - D * 0.44, D * 0.165);
      const bunR = sdCircle(x, y, headCx + D * 0.28, headCy - D * 0.44, D * 0.165);
      return smin(cap, Math.min(bunL, bunR), D * 0.03);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      const bandL = Math.abs(Math.hypot(x - (headCx - D * 0.26), y - (headCy - D * 0.44)) - D * 0.115) < D * 0.034 && y > headCy - D * 0.43;
      const bandR = Math.abs(Math.hypot(x - (headCx + D * 0.28), y - (headCy - D * 0.44)) - D * 0.115) < D * 0.034 && y > headCy - D * 0.43;
      if (bandL || bandR) return colors.primary;
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.46 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...NT_CAP, hairCol: colors.hair, ringRadiusD: 0.36,
      clipFn: (x, y) => y > headCy - D * 0.40 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 11. HỒNG HÀI NHI
  "hong-hai-nhi": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Blazing Tam Muội Chân Hỏa fire burst behind him
    const backRgba = createRgba(CHAR_W, CHAR_H);
    drawSoftRadialGlow(backRgba, CHAR_W, CHAR_H, bodyCx - D * 0.28, bodyTopY + D * 0.30, D * 0.55, D * 0.48, [255, 165, 45, 95], 1.6);
    const fireMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(fireMask, CHAR_W, CHAR_H, (x, y) => {
      const f1 = sdCircle(x, y, bodyCx - D * 0.34, bodyTopY + D * 0.24, D * 0.18);
      const f2 = sdCircle(x, y, bodyCx - D * 0.44, bodyTopY + D * 0.42, D * 0.16);
      const f3 = sdCircle(x, y, bodyCx + D * 0.28, bodyTopY + D * 0.32, D * 0.14);
      return smin(smin(f1, f2, D * 0.05), f3, D * 0.05);
    });
    const fireRes = renderOutlinedMask(fireMask, OUTLINE_W * 0.85, (x, y) => {
      const t = (y - (bodyTopY + D * 0.08)) / (D * 0.50);
      return mixRgba(colors.accent, colors.secondary, smoothstep(0.1, 0.85, t));
    });
    compositeRgba(backRgba, CHAR_W, CHAR_H, fireRes.rgba, CHAR_W, CHAR_H);

    // Prop: Hỏa Tiêm Thương
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.38);
    const halfShaft = (D * 0.070) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const tip = sdRotatedEllipse(x, y, st.tx + st.ux * D * 0.15, st.ty + st.uy * D * 0.15, D * 0.095, D * 0.19, -(ctx.cfg.prop.angleDeg * Math.PI) / 180);
      return smin(shaft, tip, D * 0.025);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.02) return mixRgba(colors.accent, colors.secondary, smoothstep(0.0, D * 0.26, fromTop) * 0.65);
      return colors.primary;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Fiery red armor bib with gold collar & gold belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
      if (y < bodyTopY + D * 0.16) return colors.secondary;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, null);

    // Head
    const headRes = renderStandardHead(ctx, colors.skin);

    // HairHat: Soft arched hair + two upright child topknots tied with red ribbons
    const HH_CAP = { topBrimD: 0.27, leftSideD: 0.23, bottomCutD: 0.30, cornerSmoothD: 0.11 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, HH_CAP);
      const knotL = sdRotatedEllipse(x, y, headCx - D * 0.22, headCy - D * 0.50, D * 0.115, D * 0.15, -0.22);
      const knotR = sdRotatedEllipse(x, y, headCx + D * 0.24, headCy - D * 0.50, D * 0.115, D * 0.15, 0.22);
      return smin(cap, Math.min(knotL, knotR), D * 0.03);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (y > headCy - D * 0.46 && y < headCy - D * 0.37 && (Math.abs(x - (headCx - D * 0.21)) < D * 0.12 || Math.abs(x - (headCx + D * 0.23)) < D * 0.12)) {
        return colors.primary;
      }
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.48 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...HH_CAP, hairCol: colors.hair, ringRadiusD: 0.36,
      clipFn: (x, y) => y > headCy - D * 0.36 });

    return {
      back: backRgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },

  // 12. TRƯ BÁT GIỚI
  "tru-bat-gioi": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Đinh ba chín răng
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.38);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.48;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      let d = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const bar = sdSegment(x, y, st.tx - st.nx * D * 0.24, st.ty - st.ny * D * 0.24, st.tx + st.nx * D * 0.24, st.ty + st.ny * D * 0.24) - D * 0.044;
      d = smin(d, bar, D * 0.02);
      for (let i = -2; i <= 2; i += 1) {
        const off = i * D * 0.105;
        const p0x = st.tx + st.nx * off;
        const p0y = st.ty + st.ny * off;
        const p1x = p0x + st.ux * D * 0.16;
        const p1y = p0y + st.uy * D * 0.16;
        d = Math.min(d, sdSegment(x, y, p0x, p0y, p1x, p1y) - D * 0.028);
      }
      return d;
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.06) return colors.accent;
      return colors.primary;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Dark monk tunic with center button placket + brick-red belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      return colors.primary;
    });
    const ov = createRgba(CHAR_W, CHAR_H);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.10, bodyTopY + D * 0.05, bodyCx + D * 0.10, beltY - beltHalf, INNER_STROKE_W, colInnerInk);
    for (const dy of [0.16, 0.28, 0.40]) {
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.04, bodyTopY + D * dy, bodyCx + D * 0.16, bodyTopY + D * dy, INNER_STROKE_W * 1.1, colors.secondary);
    }
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.18 });
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);

    // Head: Rosy pig head + two big floppy pig ears + oval pink snout with 2 nostrils
    const headMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
      const h = sdCircle(x, y, headCx, headCy, D * 0.5);
      const earL = sdRotatedEllipse(x, y, headCx - D * 0.46, headCy + D * 0.04, D * 0.19, D * 0.26, 0.35);
      const earR = sdRotatedEllipse(x, y, headCx + D * 0.48, headCy + D * 0.03, D * 0.14, D * 0.22, -0.30);
      return smin(h, Math.min(earL, earR), D * 0.04);
    });
    const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
      if (sdRotatedEllipse(x, y, headCx - D * 0.47, headCy + D * 0.06, D * 0.10, D * 0.15, 0.35) < 0) return colors.snout;
      return colors.skin;
    });
    applyHeadCelShading(headRes.rgba, headRes.smoothed, { shadowStrength: 0.15 });
    // Cute pink oval pig snout + 2 dark nostrils
    const snX = faceCx;
    const snY = eyeY + D * 0.145;
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, snX, snY, D * 0.145, D * 0.092, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, snX, snY, D * 0.125, D * 0.074, colors.snout);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, snX - D * 0.045, snY, D * 0.022, D * 0.030, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, snX + D * 0.045, snY, D * 0.022, D * 0.030, colInnerInk);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, snX + D * 0.055, snY - D * 0.035, D * 0.016, [255, 244, 240, 150]);

    // HairHat: Sleek black monk cap with brick-red rim on top
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const dx = (x - headCx) / D;
      const brim = headCy - D * (0.295 - 0.08 * dx * dx);
      return Math.max(sdCircle(x, y, headCx, headCy, D * 0.505), y - brim);
    });
    const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.88, (x, y) => {
      const dx = (x - headCx) / D;
      const brim = headCy - D * (0.295 - 0.08 * dx * dx);
      if (y > brim - D * 0.045) return colors.secondary;
      return colors.primary;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.24, glossY: headCy - D * 0.40 });

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "snout" }
    };
  },

  // 13. TRÂU XANH
  "trau-xanh": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    const propRgba = renderRingProp(ctx, colors.ring);

    // Body: Steel-blue armor with golden collar & belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < bodyTopY + D * 0.16) return colors.secondary;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);

    // Head: Cool slate-blue bull head + bull ears + golden nose ring
    const headMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
      const h = sdCircle(x, y, headCx, headCy, D * 0.5);
      const earL = sdRotatedEllipse(x, y, headCx - D * 0.46, headCy - D * 0.10, D * 0.15, D * 0.085, 0.25);
      const earR = sdRotatedEllipse(x, y, headCx + D * 0.45, headCy - D * 0.10, D * 0.12, D * 0.075, -0.25);
      return smin(h, Math.min(earL, earR), D * 0.03);
    });
    const headRes = renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
    applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: false, shadeCol: [32, 48, 60, 255] });
    // Bull nostrils + gleaming golden nose ring
    const nx = faceCx;
    const ny = eyeY + D * 0.155;
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, nx, ny, D * 0.13, D * 0.075, warmShade(colors.skin, 0.15));
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, nx - D * 0.048, ny - D * 0.006, D * 0.022, colInnerInk);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, nx + D * 0.048, ny - D * 0.006, D * 0.022, colInnerInk);
    // Nose ring
    const ringY = ny + D * 0.038;
    const ringMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(ringMask, CHAR_W, CHAR_H, (x, y) => Math.max(sdCircle(x, y, nx, ringY, D * 0.072), -sdCircle(x, y, nx, ringY, D * 0.036)));
    const nrRes = renderOutlinedMask(ringMask, OUTLINE_W * 0.55, () => colors.secondary, ctx.GAUSS_SIGMA * 0.5);
    compositeRgba(headRes.rgba, CHAR_W, CHAR_H, nrRes.rgba, CHAR_W, CHAR_H);

    // HairHat: Curved ivory bull horns + dark tuft between horns
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const hL1 = sdSegment(x, y, headCx - D * 0.28, headCy - D * 0.36, headCx - D * 0.49, headCy - D * 0.50) - D * 0.075;
      const hL2 = sdSegment(x, y, headCx - D * 0.49, headCy - D * 0.50, headCx - D * 0.38, headCy - D * 0.72) - D * 0.056;
      const hR1 = sdSegment(x, y, headCx + D * 0.28, headCy - D * 0.36, headCx + D * 0.49, headCy - D * 0.50) - D * 0.075;
      const hR2 = sdSegment(x, y, headCx + D * 0.49, headCy - D * 0.50, headCx + D * 0.38, headCy - D * 0.72) - D * 0.056;
      const tuft = sdEllipse(x, y, headCx, headCy - D * 0.47, D * 0.17, D * 0.085);
      return Math.min(smin(hL1, hL2, D * 0.04), smin(hR1, hR2, D * 0.04), tuft);
    });
    const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.88, (x, y) => {
      if (sdEllipse(x, y, headCx, headCy - D * 0.47, D * 0.165, D * 0.08) < 0) return colors.hemDark;
      return colors.horn;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.25, glossY: headCy - D * 0.58 });

    return {
      prop: propRgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      handCol: colors.skin,
      mouthOpts: { mode: "snout" }
    };
  },

  // 14. GẤU ĐEN
  "gau-den": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Trường thương đen (black spear with steel leaf blade)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.38);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.48;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const blade = sdRotatedEllipse(x, y, st.tx + st.ux * D * 0.16, st.ty + st.uy * D * 0.16, D * 0.075, D * 0.19, -(ctx.cfg.prop.angleDeg * Math.PI) / 180);
      return smin(shaft, blade, D * 0.02);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.02) return colors.steel;
      return colors.primary;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Black armor with stolen red-and-gold kasaya sash draped diagonally + gold belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
      const diagY = bodyTopY + D * 0.16 + (x - (bodyCx - D * 0.25)) * 0.72;
      if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.085) {
        if (Math.abs(y - diagY) >= D * 0.056) return colors.accent;
        return colors.secondary;
      }
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.15, rimStrength: 0.20 });
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, null);

    // Head: Charcoal bear head + two round bear ears + tan muzzle & button nose
    const headMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
      const h = sdCircle(x, y, headCx, headCy, D * 0.5);
      const earL = sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.39, D * 0.155);
      const earR = sdCircle(x, y, headCx + D * 0.34, headCy - D * 0.39, D * 0.145);
      return smin(h, Math.min(earL, earR), D * 0.03);
    });
    const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
      if (sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.39, D * 0.082) < 0) return colors.skin;
      if (sdCircle(x, y, headCx + D * 0.34, headCy - D * 0.39, D * 0.075) < 0) return colors.skin;
      if (sdEllipse(x, y, faceCx, eyeY + D * 0.06, D * 0.31, D * 0.27) < 0) return colors.skin;
      return colors.primary;
    });
    applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: false, shadowStrength: 0.14, highlightStrength: 0.22 });
    // Bear nose
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.125, D * 0.064, D * 0.044, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx + D * 0.015, eyeY + D * 0.112, D * 0.022, D * 0.012, [255, 250, 240, 120]);

    return {
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: null,
      handCol: colors.primary,
      mouthOpts: { mode: "snout" }
    };
  },

  // 15. CHIM ĐẠI BẰNG
  "dai-bang": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Layered golden feathered wings
    const backMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
      const w1 = sdRotatedEllipse(x, y, bodyCx - D * 0.44, bodyTopY + D * 0.34, D * 0.26, D * 0.14, -0.35);
      const w2 = sdRotatedEllipse(x, y, bodyCx - D * 0.46, bodyTopY + D * 0.48, D * 0.24, D * 0.13, -0.10);
      const w3 = sdRotatedEllipse(x, y, bodyCx - D * 0.38, bodyTopY + D * 0.62, D * 0.22, D * 0.12, 0.20);
      const wR = sdRotatedEllipse(x, y, bodyCx + D * 0.34, bodyTopY + D * 0.36, D * 0.20, D * 0.12, 0.30);
      return smin(smin(w1, w2, D * 0.04), Math.min(w3, wR), D * 0.04);
    });
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.9, (x, y) => {
      const t = (y - (bodyTopY + D * 0.18)) / (D * 0.58);
      return mixRgba(colors.skin, colors.primary, smoothstep(0.0, 0.85, t));
    });

    // Prop: Trường kích vàng (golden halberd)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.36);
    const halfShaft = (D * ctx.cfg.prop.thicknessD) * 0.46;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const tip = sdSegment(x, y, st.tx, st.ty, st.tx + st.ux * D * 0.22, st.ty + st.uy * D * 0.22) - D * 0.044;
      const sideBlade = sdRotatedEllipse(x, y, st.tx + st.nx * D * 0.11 + st.ux * D * 0.06, st.ty + st.ny * D * 0.11 + st.uy * D * 0.06, D * 0.10, D * 0.12, -0.2);
      return smin(Math.min(shaft, tip), sideBlade, D * 0.025);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.06) return colors.skin;
      return colors.hemDark;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Golden feathered tunic + cream chest + crimson belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < bodyTopY + D * 0.24) return colors.accent;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);

    // Head: Golden eagle head + orange beak
    const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [148, 102, 28, 255] });
    // Closed cute golden-orange beak
    const bx = faceCx + D * 0.01;
    const by = eyeY + D * 0.145;
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, bx, by, D * 0.088, D * 0.058, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, bx, by, D * 0.068, D * 0.042, colors.beak);
    drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, bx + D * 0.022, by - D * 0.014, D * 0.016, [255, 248, 224, 175]);

    // HairHat: Scalloped golden eagle crest + crimson crown headband
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const band = sdRoundedBox(x, y, headCx + D * 0.02, headCy - D * 0.36, D * 0.36, D * 0.062, D * 0.04);
      const c1 = sdEllipse(x, y, headCx + D * 0.03, headCy - D * 0.56, D * 0.14, D * 0.17);
      const c2 = sdEllipse(x, y, headCx - D * 0.14, headCy - D * 0.50, D * 0.12, D * 0.14);
      const c3 = sdEllipse(x, y, headCx + D * 0.20, headCy - D * 0.48, D * 0.11, D * 0.13);
      return smin(band, Math.min(c1, c2, c3), D * 0.035);
    });
    const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.88, (x, y) => {
      if (y > headCy - D * 0.405) return colors.secondary;
      return colors.primary;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.56 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      handCol: colors.skin,
      mouthOpts: { mode: "beak" }
    };
  },

  // 16. BẠCH CỐT TINH
  "bach-cot-tinh": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Back: Ghostly cool slate-lavender flowing silk shawl
    const backMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
      sdRotatedEllipse(x, y, bodyCx - D * 0.34, bodyTopY + D * 0.48, D * 0.24, D * 0.44, 0.20)
    );
    const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.9, (x, y) => {
      const t = (y - bodyTopY) / (D * 1.1);
      return mixRgba(colors.secondary, colors.hemDark, smoothstep(0.2, 0.95, t) * 0.45);
    });

    // Prop: Trượng xương trắng (pale ivory bone staff with twin knuckle head)
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.42);
    const halfShaft = (D * 0.068) * 0.5;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - halfShaft;
      const kL = sdCircle(x, y, st.tx - st.nx * D * 0.07 + st.ux * D * 0.06, st.ty - st.ny * D * 0.07 + st.uy * D * 0.06, D * 0.072);
      const kR = sdCircle(x, y, st.tx + st.nx * D * 0.07 + st.ux * D * 0.06, st.ty + st.ny * D * 0.07 + st.uy * D * 0.06, D * 0.072);
      return smin(shaft, Math.min(kL, kR), D * 0.025);
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, () => colors.skin);
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: Pale silver-white silk robe with cool slate-purple upper drape & belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.primary;
      const vTop = bodyTopY + D * 0.16 + Math.abs(x - (bodyCx + D * 0.06)) * 0.72;
      if (y < vTop) return colors.secondary;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.18 });
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.primary, null);

    // Head: Pale cool porcelain skin (no warm cheeks, eerie cool lavender cel shadow)
    const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [96, 102, 128, 255], shadowStrength: 0.16 });

    // HairHat: Soft arched ink-black hair + high bun + white bone hairpin
    // Long side lock reaching past the jaw gives her a more feminine, eerie silhouette
    const BC_CAP = { topBrimD: 0.27, leftSideD: 0.24, bottomCutD: 0.46, cornerSmoothD: 0.13, archCurve: 0.11, fringePeriodD: 0.26, fringeDepthD: 0.075, sideTaperD: 0.09 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const cap = sdHairCap(x, y, BC_CAP);
      const bun = sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.56, D * 0.15, D * 0.14);
      const pin = sdSegment(x, y, headCx - D * 0.24, headCy - D * 0.52, headCx + D * 0.22, headCy - D * 0.50) - D * 0.026;
      const pkL = sdCircle(x, y, headCx - D * 0.25, headCy - D * 0.52, D * 0.044);
      const pkR = sdCircle(x, y, headCx + D * 0.23, headCy - D * 0.50, D * 0.044);
      return Math.min(smin(cap, bun, D * 0.03), pin, pkL, pkR);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      const onPin = (sdSegment(x, y, headCx - D * 0.24, headCy - D * 0.52, headCx + D * 0.22, headCy - D * 0.50) < D * 0.030 || sdCircle(x, y, headCx - D * 0.25, headCy - D * 0.52, D * 0.044) < 0 || sdCircle(x, y, headCx + D * 0.23, headCy - D * 0.50, D * 0.044) < 0) && Math.abs(x - headCx) > D * 0.12;
      if (onPin) return colors.skin;
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.24, glossY: headCy - D * 0.55 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...BC_CAP, hairCol: colors.hair, strandLenD: 0.13,
      clipFn: (x, y) => sdSegment(x, y, headCx - D * 0.24, headCy - D * 0.52, headCx + D * 0.22, headCy - D * 0.50) > D * 0.05 });

    return {
      back: backRes.rgba,
      prop: propRes.rgba,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat: hatRes.rgba,
      mouthOpts: { mode: "standard" }
    };
  },
  // ================= BỔ SUNG (rà soát kịch bản "Ngộ Không yếu đi") =================

  // 17. ĐÔNG HẢI LONG VƯƠNG
  "dong-hai-long-vuong": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Ngọc minh châu (glowing sea pearl) resting on the hand
    const px = handCx + D * 0.02;
    const py = handCy - D * 0.19;
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, px, py, D * 0.135));
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const t = Math.hypot(x - (px + D * 0.04), y - (py - D * 0.05)) / (D * 0.17);
      return mixRgba(colors.white, colors.pearl, smoothstep(0.1, 1.0, t));
    });
    const pOv = createRgba(CHAR_W, CHAR_H);
    drawSoftRadialGlow(pOv, CHAR_W, CHAR_H, px + D * 0.045, py - D * 0.05, D * 0.05, D * 0.035, [255, 255, 255, 230], 1.4);
    applyClampedOverlay(propRes.rgba, pOv, propRes.smoothed);
    const glow = createRgba(CHAR_W, CHAR_H);
    drawSoftRadialGlow(glow, CHAR_W, CHAR_H, px, py, D * 0.28, D * 0.28, [190, 240, 235, 90], 1.8);
    compositeRgba(glow, CHAR_W, CHAR_H, propRes.rgba, CHAR_W, CHAR_H);

    // Body: deep sea-blue robe, scalloped wave hem, gold belt with pearl clasp
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      const waveY = hemTopY + D * 0.035 * Math.cos(((x - bodyCx) / D) * Math.PI * 6);
      if (y >= waveY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (y < bodyTopY + D * 0.15) return colors.accent;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.pearl);
    const bOv = createRgba(CHAR_W, CHAR_H);
    for (const sx of [-0.30, -0.10, 0.10, 0.30]) {
      drawQuadBezierStroke(bOv, CHAR_W, CHAR_H, bodyCx + D * (sx - 0.07), hemTopY + D * 0.13, bodyCx + D * sx, hemTopY + D * 0.06, bodyCx + D * (sx + 0.07), hemTopY + D * 0.13, INNER_STROKE_W, [205, 236, 240, 150]);
    }
    applyClampedOverlay(bodyRes.rgba, bOv, bodyRes.smoothed);

    // Head: pale sea-green dragon face
    const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [40, 96, 92, 255], shadowStrength: 0.16 });

    // Hair/Hat: two branching golden antlers + small crown + long whiskers + white beard
    const hatMask = createMask(CHAR_W, CHAR_H);
    const antler = (x, y, s) => {
      const bx = headCx + s * D * 0.20, by = headCy - D * 0.40;
      const tx = headCx + s * D * 0.38, ty = headCy - D * 0.72;
      let d = sdSegment(x, y, bx, by, tx, ty) - D * 0.042;
      d = smin(d, sdSegment(x, y, bx + s * D * 0.09, by - D * 0.18, bx + s * D * 0.27, by - D * 0.25) - D * 0.034, D * 0.02);
      d = smin(d, sdSegment(x, y, bx + s * D * 0.14, by - D * 0.26, bx + s * D * 0.07, by - D * 0.38) - D * 0.03, D * 0.02);
      return d;
    };
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const crown = sdRoundedBox(x, y, headCx + D * 0.02, headCy - D * 0.46, D * 0.16, D * 0.07, D * 0.04);
      const gem = sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.55, D * 0.06);
      return Math.min(antler(x, y, -1), antler(x, y, 1), smin(crown, gem, D * 0.02));
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.55, D * 0.045) < 0) return colors.pearl;
      if (y > headCy - D * 0.54 && Math.abs(x - headCx - D * 0.02) < D * 0.17) return colors.secondary;
      return colors.horn;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.50 });

    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.24, 0.47, 0.82);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, (x, y) => (y > eyeY + D * 0.40 ? warmShade(colors.beard, 0.12) : colors.beard));
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);
    // Long curling dragon whiskers (thick ink strokes, drawn above the beard)
    const wOv = createRgba(CHAR_W, CHAR_H);
    for (const s of [-1, 1]) {
      const sx = faceCx + s * D * 0.07, sy = eyeY + D * 0.16;
      drawQuadBezierStroke(wOv, CHAR_W, CHAR_H, sx, sy, sx + s * D * 0.30, sy - D * 0.06, sx + s * D * 0.42, sy + D * 0.20, D * 0.03, colInnerInk, 32);
      drawQuadBezierStroke(wOv, CHAR_W, CHAR_H, sx + s * D * 0.42, sy + D * 0.20, sx + s * D * 0.46, sy + D * 0.32, sx + s * D * 0.36, sy + D * 0.34, D * 0.026, colInnerInk, 16);
    }
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, wOv, CHAR_W, CHAR_H);

    return { prop: glow, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
  },

  // 18. DIÊM VƯƠNG
  "diem-vuong": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Bút phán quan (giant judge's brush) planted like a staff
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.30);
    const ang = -(ctx.cfg.prop.angleDeg * Math.PI) / 180;
    const propMask = createMask(CHAR_W, CHAR_H);
    const tipC = [st.tx + st.ux * D * 0.10, st.ty + st.uy * D * 0.10];
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.042;
      const ferrule = sdRotatedEllipse(x, y, st.tx, st.ty, D * 0.07, D * 0.05, ang);
      // brush head: teardrop pointing up
      const bulb = sdRotatedEllipse(x, y, tipC[0], tipC[1], D * 0.085, D * 0.13, ang);
      const point = sdSegment(x, y, tipC[0], tipC[1], tipC[0] + st.ux * D * 0.20, tipC[1] + st.uy * D * 0.20) - D * 0.018;
      return Math.min(shaft, ferrule, smin(bulb, point, D * 0.05));
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > D * 0.045) return colors.hair;
      if (fromTop > -D * 0.05) return colors.secondary;
      return colors.wood;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: oxblood judge robe, black collar band, gold belt with jade clasp
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      const vY = bodyTopY + D * 0.02 + Math.abs(x - (bodyCx + D * 0.05)) * 1.1;
      if (y < vY + D * 0.10 && y > vY - D * 0.02) return colors.accent;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.jade);
    // Embroidered gold "phán" roundel on chest
    const ov = createRgba(CHAR_W, CHAR_H);
    const rx = bodyCx + D * 0.05, ry = bodyTopY + D * 0.34;
    drawFilledCircle(ov, CHAR_W, CHAR_H, rx, ry, D * 0.085, colInnerInk);
    drawFilledCircle(ov, CHAR_W, CHAR_H, rx, ry, D * 0.072, colors.secondary);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, rx - D * 0.035, ry, rx + D * 0.035, ry, INNER_STROKE_W, colInnerInk);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, rx, ry - D * 0.035, rx, ry + D * 0.035, INNER_STROKE_W, colInnerInk);
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);

    // Head: ruddy stern face + big black beard
    const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [96, 40, 30, 255], shadowStrength: 0.18 });
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.19, 0.50, 1.12);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, (x, y) => (y > eyeY + D * 0.42 ? warmShade(colors.hair, 0.2) : colors.hair));

    // Hair/Hat: black hair + judge's cap with two long horizontal wings (mũ cánh chuồn)
    const DV_CAP = { topBrimD: 0.30, leftSideD: 0.24, bottomCutD: 0.24, cornerSmoothD: 0.10, fringeDepthD: 0.055 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    const wingY = headCy - D * 0.46;
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const hair = sdHairCap(x, y, DV_CAP);
      const cap = sdRoundedBox(x, y, headCx + D * 0.01, headCy - D * 0.47, D * 0.27, D * 0.13, D * 0.09);
      const top = sdEllipse(x, y, headCx - D * 0.01, headCy - D * 0.60, D * 0.20, D * 0.09);
      const wingL = sdRoundedBox(x, y, headCx - D * 0.47, wingY, D * 0.21, D * 0.035, D * 0.03);
      const wingR = sdRoundedBox(x, y, headCx + D * 0.49, wingY, D * 0.21, D * 0.035, D * 0.03);
      const tipL = sdEllipse(x, y, headCx - D * 0.66, wingY, D * 0.07, D * 0.06);
      const tipR = sdEllipse(x, y, headCx + D * 0.68, wingY, D * 0.07, D * 0.06);
      return Math.min(smin(hair, smin(cap, top, D * 0.04), D * 0.02), wingL, wingR, tipL, tipR);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (Math.abs(y - (headCy - D * 0.36)) < D * 0.025 && Math.abs(x - headCx) < D * 0.27) return colors.secondary;
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.24, glossY: headCy - D * 0.56 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...DV_CAP, hairCol: colors.hair, strandLenD: 0, ring: false });
    const gOv = createRgba(CHAR_W, CHAR_H);
    drawFilledCircle(gOv, CHAR_W, CHAR_H, headCx + D * 0.03, headCy - D * 0.47, D * 0.05, colInnerInk);
    drawFilledCircle(gOv, CHAR_W, CHAR_H, headCx + D * 0.03, headCy - D * 0.47, D * 0.038, colors.jade);
    applyClampedOverlay(hatRes.rgba, gOv, hatRes.smoothed);
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
  },

  // 19. SA TĂNG
  "sa-tang": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Hàng Yêu Bảo Trượng — staff topped with a crescent-moon spade
    const st = staffGeometry(ctx, ctx.cfg.prop.angleDeg, 0.34);
    const ang = -(ctx.cfg.prop.angleDeg * Math.PI) / 180;
    const mC = [st.tx + st.ux * D * 0.13, st.ty + st.uy * D * 0.13];
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.045;
      // crescent: big disc minus offset disc (opening upward)
      const outer = sdCircle(x, y, mC[0], mC[1], D * 0.16);
      const inner = sdCircle(x, y, mC[0] + st.ux * D * 0.10, mC[1] + st.uy * D * 0.10, D * 0.15);
      const crescent = Math.max(outer, -inner);
      const collar = sdRotatedEllipse(x, y, st.tx, st.ty, D * 0.07, D * 0.045, ang);
      return Math.min(shaft, smin(crescent, collar, D * 0.03));
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
      const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
      if (fromTop > -D * 0.03) return colors.steel;
      return colors.wood;
    });
    applyPropCelShading(propRes.rgba, propRes.smoothed);

    // Body: slate-blue monk robe + brown sash + skull-bead necklace
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      const diagY = bodyTopY + D * 0.05 + (x - (bodyCx - D * 0.30)) * 0.85;
      if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.06) return colors.secondary;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, null);
    const nOv = createRgba(CHAR_W, CHAR_H);
    const nCx = bodyCx + D * 0.08, nCy = bodyTopY - D * 0.02;
    for (let i = 0; i < 7; i += 1) {
      const a = Math.PI * (0.14 + 0.72 * (i / 6));
      const sx = nCx + Math.cos(a) * D * 0.30, sy = nCy + Math.sin(a) * D * 0.22;
      drawFilledCircle(nOv, CHAR_W, CHAR_H, sx, sy, D * 0.048, colInnerInk);
      drawFilledCircle(nOv, CHAR_W, CHAR_H, sx, sy, D * 0.038, colors.bone);
      drawFilledCircle(nOv, CHAR_W, CHAR_H, sx - D * 0.013, sy - D * 0.002, D * 0.008, colInnerInk);
      drawFilledCircle(nOv, CHAR_W, CHAR_H, sx + D * 0.013, sy - D * 0.002, D * 0.008, colInnerInk);
    }
    applyClampedOverlay(bodyRes.rgba, nOv, bodyRes.smoothed);

    // Head: tan skin, short rust-red crop hair + bushy rust beard
    const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.15 });
    const ST_CAP = { topBrimD: 0.33, leftSideD: 0.27, bottomCutD: 0.16, cornerSmoothD: 0.10, fringePeriodD: 0.13, fringeDepthD: 0.05, sideTaperD: 0.05 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => sdHairCap(x, y, ST_CAP));
    const hatRes = renderHairBlock(hatMask, () => colors.hair);
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.42 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...ST_CAP, hairCol: colors.hair, strandLenD: 0.08 });
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.20, 0.47, 1.12);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, (x, y) => (y > eyeY + D * 0.40 ? warmShade(colors.hair, 0.2) : colors.hair));
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
  },

  // 20. THÁC THÁP THIÊN VƯƠNG LÝ TỊNH
  "ly-thien-vuong": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Prop: Linh Lung Bảo Tháp (small golden pagoda) held up on the palm
    const tx = handCx + D * 0.02;
    const baseY = handCy - D * 0.10;
    const tiers = [
      { w: 0.17, h: 0.075 }, { w: 0.145, h: 0.07 }, { w: 0.12, h: 0.065 }, { w: 0.095, h: 0.06 }
    ];
    const propMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
      let d = 1e9;
      let yy = baseY;
      for (const t of tiers) {
        const roofY = yy - D * t.h;
        d = Math.min(d, sdRoundedBox(x, y, tx, yy - D * t.h * 0.5, D * t.w * 0.62, D * t.h * 0.5, D * 0.012));
        d = Math.min(d, sdRoundedBox(x, y, tx, roofY, D * t.w, D * 0.022, D * 0.018));
        yy = roofY - D * 0.012;
      }
      d = Math.min(d, sdSegment(x, y, tx, yy, tx, yy - D * 0.10) - D * 0.016);
      d = Math.min(d, sdCircle(x, y, tx, yy - D * 0.11, D * 0.03));
      return d;
    });
    const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.85, (x, y) => colors.gold, ctx.GAUSS_SIGMA * 0.7);
    applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: tx, refY: baseY - D * 0.2 });
    const tOv = createRgba(CHAR_W, CHAR_H);
    {
      let yy = baseY;
      for (const t of tiers) {
        drawFilledEllipse(tOv, CHAR_W, CHAR_H, tx + D * 0.005, yy - D * t.h * 0.5, D * 0.018, D * 0.022, colors.hemDark);
        yy = yy - D * t.h - D * 0.012;
      }
    }
    applyClampedOverlay(propRes.rgba, tOv, propRes.smoothed);

    // Body: golden armor, teal chest plate, crimson belt
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const plateC = [bodyCx + D * 0.05, bodyTopY + D * 0.30];
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return colors.hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
      if (sdEllipse(x, y, plateC[0], plateC[1], D * 0.19, D * 0.13) < 0) return colors.accent;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.gold);
    const ov = createRgba(CHAR_W, CHAR_H);
    // scale-armour arcs on skirt
    for (let r = 0; r < 2; r += 1) {
      for (let i = -2; i <= 2; i += 1) {
        const sx = bodyCx + D * (i * 0.16 + (r ? 0.08 : 0));
        const sy = beltY + beltHalf + D * (0.07 + r * 0.09);
        drawQuadBezierStroke(ov, CHAR_W, CHAR_H, sx - D * 0.075, sy - D * 0.03, sx, sy + D * 0.04, sx + D * 0.075, sy - D * 0.03, INNER_STROKE_W * 0.9, [70, 44, 12, 120]);
      }
    }
    applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);

    // Head + long black beard
    const headRes = renderStandardHead(ctx, colors.skin);
    const beardMask = createMask(CHAR_W, CHAR_H);
    renderScallopBeard(ctx, beardMask, 0.23, 0.52, 0.80);
    const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, (x, y) => (y > eyeY + D * 0.44 ? warmShade(colors.hair, 0.2) : colors.hair));

    // Hair/Hat: black hair + golden helmet band with flared side wings and red tassel
    const LT_CAP = { topBrimD: 0.30, leftSideD: 0.24, bottomCutD: 0.30, cornerSmoothD: 0.10, fringeDepthD: 0.06 };
    const hatMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
      const hair = sdHairCap(x, y, LT_CAP);
      const helm = Math.max(sdCircle(x, y, headCx, headCy, D * 0.53), y - (headCy - D * 0.32));
      const flareL = sdRotatedEllipse(x, y, headCx - D * 0.40, headCy - D * 0.46, D * 0.14, D * 0.05, -0.6);
      const flareR = sdRotatedEllipse(x, y, headCx + D * 0.42, headCy - D * 0.46, D * 0.14, D * 0.05, 0.6);
      const tassel = sdCircle(x, y, headCx + D * 0.01, headCy - D * 0.60, D * 0.075);
      return Math.min(hair, smin(helm, Math.min(flareL, flareR), D * 0.025), tassel);
    });
    const hatRes = renderHairBlock(hatMask, (x, y) => {
      if (sdCircle(x, y, headCx + D * 0.01, headCy - D * 0.60, D * 0.07) < 0) return colors.secondary;
      if (y < headCy - D * 0.32 || Math.abs(x - headCx) > D * 0.36 && y < headCy - D * 0.38) return colors.gold;
      return colors.hair;
    });
    applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.48 });
    applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...LT_CAP, hairCol: colors.hair, strandLenD: 0, ring: false, clipFn: (x, y) => y > headCy - D * 0.31 });
    compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

    return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
  },

  // 21. HAO THIÊN KHUYỂN (chó thần của Nhị Lang)
  "hao-thien-khuyen": (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyClampedOverlay } = ctx;
    const hemTopY = bodyBottomY - D * P.hemHeightD;
    const collarY = bodyTopY + D * 0.16;

    // Back: curled fluffy tail
    const tailMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(tailMask, CHAR_W, CHAR_H, (x, y) => {
      const a = sdCircle(x, y, bodyCx - D * 0.44, bodyTopY + D * 0.62, D * 0.12);
      const b = sdCircle(x, y, bodyCx - D * 0.56, bodyTopY + D * 0.44, D * 0.11);
      const c = sdCircle(x, y, bodyCx - D * 0.50, bodyTopY + D * 0.30, D * 0.09);
      return smin(smin(a, b, D * 0.06), c, D * 0.06);
    });
    const tailRes = renderOutlinedMask(tailMask, OUTLINE_W, (x, y) => (y < bodyTopY + D * 0.36 ? colors.white : colors.primary));

    // Body: white fur coat with grey back patch, red collar + gold bell, paws hem
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (Math.abs(y - collarY) <= D * 0.05) return colors.secondary;
      if (y >= hemTopY) return colors.hemDark;
      if (sdEllipse(x, y, bodyCx + D * 0.10, bodyTopY + D * 0.62, D * 0.22, D * 0.30) < 0) return colors.white;
      return colors.primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.16 });
    const bOv = createRgba(CHAR_W, CHAR_H);
    const bx = bodyCx + D * 0.08, by = collarY + D * 0.08;
    drawFilledCircle(bOv, CHAR_W, CHAR_H, bx, by, D * 0.062, colInnerInk);
    drawFilledCircle(bOv, CHAR_W, CHAR_H, bx, by, D * 0.050, colors.gold || colors.accent);
    drawCapsuleStroke(bOv, CHAR_W, CHAR_H, bx - D * 0.03, by + D * 0.012, bx + D * 0.03, by + D * 0.012, INNER_STROKE_W, colInnerInk);
    drawFilledCircle(bOv, CHAR_W, CHAR_H, bx + D * 0.015, by - D * 0.02, D * 0.012, [255, 252, 236, 200]);
    // paw toes on hem
    for (const sx of [-0.22, 0.26]) {
      for (const t of [-0.05, 0, 0.05]) {
        drawCapsuleStroke(bOv, CHAR_W, CHAR_H, bodyCx + D * (sx + t), bodyBottomY - D * 0.09, bodyCx + D * (sx + t), bodyBottomY - D * 0.03, INNER_STROKE_W, colInnerInk);
      }
    }
    applyClampedOverlay(bodyRes.rgba, bOv, bodyRes.smoothed);
    applyClampedOverlay(bodyRes.rgba, createRgba(CHAR_W, CHAR_H), bodyRes.smoothed);

    // Head: white dog head, grey ear patches, snout + nose
    const headMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
      const h = sdCircle(x, y, headCx, headCy, D * 0.5);
      const muzzle = sdEllipse(x, y, faceCx + D * 0.04, eyeY + D * 0.17, D * 0.21, D * 0.15);
      return smin(h, muzzle, D * 0.04);
    });
    const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
      if (sdEllipse(x, y, headCx - D * 0.26, headCy - D * 0.12, D * 0.22, D * 0.30) < 0) return colors.primary;
      return colors.white;
    });
    applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: true, shadowStrength: 0.12 });
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx + D * 0.07, eyeY + D * 0.13, D * 0.065, D * 0.046, colInnerInk);
    drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx + D * 0.085, eyeY + D * 0.118, D * 0.022, D * 0.012, [255, 250, 240, 140]);

    // Hair/Hat layer: floppy ears (separate layer so they can bounce)
    const earMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(earMask, CHAR_W, CHAR_H, (x, y) => {
      const l = sdRotatedEllipse(x, y, headCx - D * 0.36, headCy - D * 0.20, D * 0.12, D * 0.26, 0.45);
      const r = sdRotatedEllipse(x, y, headCx + D * 0.38, headCy - D * 0.30, D * 0.11, D * 0.22, -0.55);
      return Math.min(l, r);
    });
    const earRes = renderOutlinedMask(earMask, OUTLINE_W * 0.92, () => colors.ear);
    applyHairHatCelShading(earRes.rgba, earRes.smoothed, { glossStrength: 0.18, glossY: headCy - D * 0.40 });

    return { back: tailRes.rgba, prop: null, body: bodyRes.rgba, head: headRes.rgba, hairHat: earRes.rgba, handCol: colors.white, mouthOpts: { mode: "snout" } };
  },

  ...createSupportingRenderers({
    staffGeometry,
    drawBeltAndHemSeams,
    renderStandardHead,
    renderScallopBeard
  })

};

export function renderCharacter(slug) {
  const fn = RENDERERS[slug];
  if (!fn) {
    throw new Error(`No renderer defined for character slug "${slug}"`);
  }
  const charDir = path.join(NHAN_VAT_ROOT, slug);
  const cfgPath = path.join(charDir, "config.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

  // Persist upgraded config metadata (2x scaleFactor + warm ink outline)
  cfg.scaleFactor = EXPORT_SCALE_FACTOR;
  cfg.headDiameterPx = Math.round(193 * EXPORT_SCALE_FACTOR);
  cfg.palette.outline = WARM_INK_HEX;
  fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");

  const ctx = createChibiContext(cfg, { scaleFactor: EXPORT_SCALE_FACTOR });
  const t0 = Date.now();
  const custom = fn(ctx);

  const eyes = {};
  const brows = {};
  for (const expr of cfg.expressions) {
    eyes[expr] = ctx.renderDefaultEyes(expr, custom.eyeOpts);
    brows[expr] = ctx.renderDefaultBrows(expr, custom.browOpts);
  }
  const mouths = ctx.renderDefaultMouths(custom.mouthOpts || { mode: "standard" });
  const shadow = ctx.renderShadow();
  const hand = ctx.renderHand(custom.handCol || ctx.colors.skin);

  const res = ctx.exportCharacterPack(charDir, {
    shadow,
    back: custom.back || null,
    prop: custom.prop || null,
    body: custom.body,
    head: custom.head,
    hairHat: custom.hairHat || null,
    eyes,
    brows,
    mouths,
    hand
  });
  const ms = Date.now() - t0;
  console.log(`Rendered ${slug} (${res.canvas.width}x${res.canvas.height}, ${res.layerCount} layers) in ${(ms / 1000).toFixed(2)}s`);
}

const args = process.argv.slice(2);
if (args.length > 0) {
  const targets = args.includes("--all") ? Object.keys(RENDERERS) : args;
  for (const slug of targets) {
    renderCharacter(slug);
  }
}
