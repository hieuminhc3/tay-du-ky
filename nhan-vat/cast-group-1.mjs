#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createChibiContext, createMask, createRgba, paintSdfToMask,
  sdCircle, sdEllipse, sdSegment, sdRoundedBox, shadeColor, hexToRgba,
  drawCapsuleStroke, drawQuadBezierStroke, drawFilledCircle, drawFilledEllipse
} from "../.agents/skills/chibi-character-creator/scripts/chibi-engine.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_TEMPLATE = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../.agents/skills/chibi-character-creator/resources/character-config.template.json"), "utf8")
);

function makeConfig(overrides) {
  return {
    ...BASE_TEMPLATE,
    ...overrides,
    palette: {
      outline: "#060503",
      skin: "#fde4dc",
      background: "#f7f6f1",
      backgroundGrid: "#ecebe6",
      ...overrides.palette
    },
    prop: { ...BASE_TEMPLATE.prop, ...overrides.prop },
    proportions: { ...BASE_TEMPLATE.proportions, ...(overrides.proportions || {}) }
  };
}

function writeConfig(slug, cfg) {
  const dir = path.join(__dirname, slug);
  fs.mkdirSync(path.join(dir, "layers"), { recursive: true });
  fs.writeFileSync(path.join(dir, "config.json"), `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
  return dir;
}

// =========================================================
// 1. TON NGO KHONG
// =========================================================
function buildTonNgoKhong() {
  const cfg = makeConfig({
    slug: "ton-ngo-khong",
    name: "Tôn Ngộ Không",
    role: "Đại đồ đệ, Tề Thiên Đại Thánh",
    episodeRef: "Hồi 1–100",
    isHumanoid: false,
    palette: {
      skin: "#fde4dc",
      primary: "#e8a832",
      secondary: "#c83e31",
      fur: "#9e6232",
      gold: "#f2cc59",
      hemDark: "#6b3b1e"
    },
    traits: [
      "Vòng Kim Cô vàng sáng trên đỉnh đầu",
      "Mảng lông nâu ôm đầu và mặt trái tim khỉ",
      "Tai khỉ tròn và đuôi khỉ cong phía sau",
      "Khăn đỏ cổ và váy da hổ vàng chấm nâu"
    ],
    prop: { name: "Như Ý Kim Cô Bổng", angleDeg: 12, thicknessD: 0.1, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors, P } = ctx;

  // Back layer: curved monkey tail on left side
  const backMask = createMask(CHAR_W, CHAR_H);
  const tailPts = [
    [bodyCx - D * 0.25, bodyBottomY - D * 0.28],
    [bodyCx - D * 0.62, bodyBottomY - D * 0.40],
    [bodyCx - D * 0.72, bodyBottomY - D * 0.74],
    [bodyCx - D * 0.54, bodyBottomY - D * 0.90]
  ];
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
    let minD = Infinity;
    for (let i = 0; i < tailPts.length - 1; i += 1) {
      const d = sdSegment(x, y, tailPts[i][0], tailPts[i][1], tailPts[i + 1][0], tailPts[i + 1][1]);
      if (d < minD) minD = d;
    }
    return minD - D * 0.052;
  });
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.92, () => colors.fur).rgba;

  // Prop: Nhu Y Kim Co Bong (red shaft, gold end caps with subtle ring bands)
  const rad = (cfg.prop.angleDeg * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.56;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const halfShaft = D * cfg.prop.thicknessD * 0.5;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => sdSegment(x, y, bx, by, tx, ty) - halfShaft);
  const { rgba: prop, smoothed: propSm } = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.92, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    const fromBot = (x - bx) * ux + (y - by) * uy;
    if (fromTop > -D * 0.24 || fromBot < D * 0.24) return colors.gold;
    return colors.secondary;
  });
  const propOv = createRgba(CHAR_W, CHAR_H);
  const nx = -uy, ny = ux;
  for (const distFromEnd of [0.24, 0.16]) {
    const px1 = tx - ux * D * distFromEnd, py1 = ty - uy * D * distFromEnd;
    drawCapsuleStroke(propOv, CHAR_W, CHAR_H, px1 - nx * D * 0.08, py1 - ny * D * 0.08, px1 + nx * D * 0.08, py1 + ny * D * 0.08, INNER_STROKE_W, colors.outline);
    const px2 = bx + ux * D * distFromEnd, py2 = by + uy * D * distFromEnd;
    drawCapsuleStroke(propOv, CHAR_W, CHAR_H, px2 - nx * D * 0.08, py2 - ny * D * 0.08, px2 + nx * D * 0.08, py2 + ny * D * 0.08, INNER_STROKE_W, colors.outline);
  }
  ctx.applyClampedOverlay(prop, propOv, propSm);

  // Body: yellow tunic, red scarf collar, red belt, tiger-skin skirt above dark hem
  const bodyMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(bodyMask, CHAR_W, CHAR_H, ctx.sdBulletBody);
  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = D * P.beltThicknessD * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;
  const primaryShade = shadeColor(colors.primary, 0.88);
  const { rgba: body, smoothed: bodySm } = ctx.renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    if (y < bodyTopY + D * 0.18) return colors.secondary; // red scarf collar
    if (y > beltY + beltHalf) {
      // Tiger skin spots on yellow skirt
      const s1 = sdEllipse(x, y, bodyCx - D * 0.18, beltY + D * 0.21, D * 0.065, D * 0.035);
      const s2 = sdEllipse(x, y, bodyCx + D * 0.14, beltY + D * 0.17, D * 0.055, D * 0.03);
      const s3 = sdEllipse(x, y, bodyCx + D * 0.02, beltY + D * 0.30, D * 0.07, D * 0.032);
      const s4 = sdEllipse(x, y, bodyCx + D * 0.27, beltY + D * 0.28, D * 0.055, D * 0.03);
      if (Math.min(s1, s2, s3, s4) < 0) return colors.fur;
      return colors.gold;
    }
    return x < bodyCx - D * 0.16 ? primaryShade : colors.primary;
  });
  const bodyOv = createRgba(CHAR_W, CHAR_H);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY - beltHalf, bodyCx + D * 0.5, beltY - beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY + beltHalf, bodyCx + D * 0.5, beltY + beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, hemTopY, bodyCx + D * 0.5, hemTopY, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.4, bodyTopY + D * 0.18, bodyCx + D * 0.4, bodyTopY + D * 0.18, INNER_STROKE_W, colors.outline);
  drawFilledCircle(bodyOv, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.048, colors.outline);
  drawFilledCircle(bodyOv, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.032, colors.gold);
  ctx.applyClampedOverlay(body, bodyOv, bodySm);

  // Head: brown monkey fur sphere with heart-shaped peach face mask + monkey ear on left
  const headR = D * 0.5;
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, headR);
    const dEarL = sdCircle(x, y, headCx - D * 0.49, headCy + D * 0.02, D * 0.125);
    return Math.min(dHead, dEarL);
  });
  const { rgba: head, smoothed: headSm } = ctx.renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
    // Heart-shaped peach face centered on faceCx, slightly taller around eyes
    const dLobeL = sdCircle(x, y, faceCx - D * 0.135, eyeY - D * 0.06, D * 0.22);
    const dLobeR = sdCircle(x, y, faceCx + D * 0.135, eyeY - D * 0.06, D * 0.22);
    const dChin = sdEllipse(x, y, faceCx, eyeY + D * 0.14, D * 0.30, D * 0.27);
    if (Math.min(dLobeL, dLobeR, dChin) < 0) return colors.skin;
    // Inner ear peach dot
    if (sdCircle(x, y, headCx - D * 0.49, headCy + D * 0.03, D * 0.065) < 0) return colors.skin;
    return colors.fur;
  });

  // Hair/Hat layer: Golden Kim Co headband (sitting cleanly high at -0.34D so eyebrows never collide!)
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const bandY = headCy - D * 0.35 + ((x - headCx) * (x - headCx)) / (D * 3.2);
    const inSpan = Math.abs(x - headCx) - D * 0.41;
    const dBand = Math.max(Math.abs(y - bandY) - D * 0.042, inSpan);
    // Iconic twin curled tips at forehead center-right
    const curlCx = faceCx;
    const curlCy = headCy - D * 0.36;
    const dCurlL = sdCircle(x, y, curlCx - D * 0.075, curlCy - D * 0.035, D * 0.062);
    const dCurlR = sdCircle(x, y, curlCx + D * 0.075, curlCy - D * 0.035, D * 0.062);
    return Math.min(dBand, dCurlL, dCurlR);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.85, () => colors.gold, GAUSS_SIGMA * 0.8).rgba;

  const eyes = {};
  const brows = {};
  for (const e of cfg.expressions) {
    eyes[e] = ctx.renderDefaultEyes(e);
    brows[e] = ctx.renderDefaultBrows(e);
  }

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, eyes, brows,
    mouths: ctx.renderDefaultMouths({ mode: "standard" }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 2. TRU BAT GIOI
// =========================================================
function buildTruBatGioi() {
  const cfg = makeConfig({
    slug: "tru-bat-gioi",
    name: "Trư Bát Giới",
    role: "Nhị đồ đệ, Thiên Bồng Nguyên Soái",
    episodeRef: "Hồi 18–100",
    isHumanoid: false,
    palette: {
      skin: "#f7cfc8",
      primary: "#2f3542",
      secondary: "#b84a39",
      accent: "#747d8c",
      snout: "#e89f97",
      hemDark: "#191d24"
    },
    traits: [
      "Đôi tai lợn to rủ mềm hai bên đầu",
      "Mũi lợn bầu dục hồng có hai lỗ mũi (không vẽ miệng)",
      "Mũ tăng đen nhỏ trên đỉnh đầu",
      "Áo tăng đen cài nẹp bụng tròn và thắt lưng đỏ gạch"
    ],
    prop: { name: "Đinh ba chín răng", angleDeg: 12, thicknessD: 0.1, touchesGround: true },
    proportions: { bodyTopWidthD: 0.70, bodyBottomWidthD: 0.92 }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors, P } = ctx;

  // Prop: Dinh ba 9 rang (iron rake head on dark staff)
  const rad = (cfg.prop.angleDeg * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const nx = -uy, ny = ux;
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.42;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const halfShaft = D * cfg.prop.thicknessD * 0.5;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    let d = sdSegment(x, y, bx, by, tx, ty) - halfShaft;
    // Crossbar
    const cx0 = tx - nx * D * 0.24, cy0 = ty - ny * D * 0.24;
    const cx1 = tx + nx * D * 0.24, cy1 = ty + ny * D * 0.24;
    d = Math.min(d, sdSegment(x, y, cx0, cy0, cx1, cy1) - D * 0.045);
    // 5 stylized rounded rake prongs (clean chibi silhouette for 9-tooth rake)
    for (const off of [-0.21, -0.105, 0, 0.105, 0.21]) {
      const px0 = tx + nx * D * off, py0 = ty + ny * D * off;
      const px1 = px0 + ux * D * 0.19, py1 = py0 + uy * D * 0.19;
      d = Math.min(d, sdSegment(x, y, px0, py0, px1, py1) - D * 0.028);
    }
    return d;
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    return fromTop > -D * 0.08 ? colors.accent : colors.hemDark;
  }, GAUSS_SIGMA * 0.85).rgba;

  // Body: dark monk coat, red belt, dark hem, subtle white collar
  const bodyMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(bodyMask, CHAR_W, CHAR_H, ctx.sdBulletBody);
  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = D * P.beltThicknessD * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;
  const coatShade = shadeColor(colors.primary, 0.84);
  const { rgba: body, smoothed: bodySm } = ctx.renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    if (y < bodyTopY + D * 0.20 && Math.abs(x - (bodyCx + D * 0.12)) < D * 0.12) return colors.accent;
    return x < bodyCx - D * 0.15 ? coatShade : colors.primary;
  });
  const bodyOv = createRgba(CHAR_W, CHAR_H);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.55, beltY - beltHalf, bodyCx + D * 0.55, beltY - beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.55, beltY + beltHalf, bodyCx + D * 0.55, beltY + beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.55, hemTopY, bodyCx + D * 0.55, hemTopY, INNER_STROKE_W, colors.outline);
  // Center coat seam + 2 buttons
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx + D * 0.12, bodyTopY + D * 0.16, bodyCx + D * 0.12, beltY - beltHalf, INNER_STROKE_W, colors.outline);
  drawFilledCircle(bodyOv, CHAR_W, CHAR_H, bodyCx + D * 0.12, bodyTopY + D * 0.30, D * 0.025, colors.secondary);
  drawFilledCircle(bodyOv, CHAR_W, CHAR_H, bodyCx + D * 0.12, bodyTopY + D * 0.43, D * 0.025, colors.secondary);
  ctx.applyClampedOverlay(body, bodyOv, bodySm);

  // Head + floppy pig ears + pig snout (no mouth!)
  const headR = D * 0.5;
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, headR);
    const dEarL = sdEllipse(x, y, headCx - D * 0.47, headCy + D * 0.06, D * 0.16, D * 0.25);
    const dEarR = sdEllipse(x, y, headCx + D * 0.45, headCy + D * 0.02, D * 0.11, D * 0.19);
    return Math.min(dHead, dEarL, dEarR);
  });
  const { rgba: head, smoothed: headSm } = ctx.renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
    if (sdEllipse(x, y, faceCx + D * 0.02, eyeY + D * 0.16, D * 0.16, D * 0.105) < 0) return colors.snout;
    return colors.skin;
  });
  const headOv = createRgba(CHAR_W, CHAR_H);
  // Subtle snout outline + 2 nostrils
  const snoutCx = faceCx + D * 0.02, snoutCy = eyeY + D * 0.16;
  drawFilledEllipse(headOv, CHAR_W, CHAR_H, snoutCx - D * 0.05, snoutCy, D * 0.024, D * 0.036, colors.outline);
  drawFilledEllipse(headOv, CHAR_W, CHAR_H, snoutCx + D * 0.05, snoutCy, D * 0.024, D * 0.036, colors.outline);
  ctx.applyClampedOverlay(head, headOv, headSm);

  // Small black monk cap on top of head
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, headR + D * 0.01);
    const dCut = y - (headCy - D * 0.30);
    return Math.max(dHead, dCut);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (Math.abs(y - (headCy - D * 0.32)) < D * 0.032) return colors.secondary;
    return colors.primary;
  }).rgba;

  const eyes = {};
  const brows = {};
  for (const e of cfg.expressions) {
    eyes[e] = ctx.renderDefaultEyes(e, { yShift: -D * 0.03 });
    brows[e] = ctx.renderDefaultBrows(e, { yShift: -D * 0.03 });
  }

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, eyes, brows,
    mouths: ctx.renderDefaultMouths({ mode: "snout", yOffsetD: 0.295, scale: 0.78 }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 3. BO DE TO SU
// =========================================================
function buildBoDeToSu() {
  const cfg = makeConfig({
    slug: "bo-de-to-su",
    name: "Bồ Đề Tổ Sư",
    role: "Sư phụ dạy 72 phép và Cân Đẩu Vân",
    episodeRef: "Hồi 1–2",
    isHumanoid: true,
    palette: {
      skin: "#fde4dc",
      primary: "#6c7a89",
      secondary: "#ece7da",
      accent: "#d4b483",
      hemDark: "#3f4a56",
      wood: "#7a5843"
    },
    traits: [
      "Tóc búi đạo sĩ bạc trắng cài trâm gỗ",
      "Râu bạc dài mềm dạng sóng vỏ sò",
      "Đạo bào lam xám cổ vắt chéo màu vàng cát",
      "Phất trần đuôi trắng ngà"
    ],
    prop: { name: "Phất trần", angleDeg: 12, thicknessD: 0.09, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors, P } = ctx;

  // Prop: Phat tran (horsetail whisk)
  const rad = (cfg.prop.angleDeg * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const nx = -uy, ny = ux;
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.25;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    let d = sdSegment(x, y, bx, by, tx, ty) - D * 0.044;
    // Soft scalloped white whisk plume
    const p1 = sdEllipse(x, y, tx + ux * D * 0.16, ty + uy * D * 0.16, D * 0.14, D * 0.19);
    const p2 = sdCircle(x, y, tx + ux * D * 0.28 + nx * D * 0.06, ty + uy * D * 0.28 + ny * D * 0.06, D * 0.11);
    const p3 = sdCircle(x, y, tx + ux * D * 0.22 - nx * D * 0.09, ty + uy * D * 0.22 - ny * D * 0.09, D * 0.10);
    return Math.min(d, p1, p2, p3);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    return fromTop > 0 ? colors.secondary : colors.wood;
  }, GAUSS_SIGMA * 0.9).rgba;

  // Body: Taoist robe
  const bodyMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(bodyMask, CHAR_W, CHAR_H, ctx.sdBulletBody);
  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = D * P.beltThicknessD * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;
  const robeShade = shadeColor(colors.primary, 0.86);
  const { rgba: body, smoothed: bodySm } = ctx.renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    // Crossed Taoist collar band
    const collarY = bodyTopY + D * 0.26 + (x - (bodyCx + D * 0.08)) * 0.65;
    if (y < beltY - beltHalf && Math.abs(y - collarY) < D * 0.045) return colors.accent;
    if (y < collarY - D * 0.045 && x > bodyCx - D * 0.05) return colors.secondary;
    return x < bodyCx - D * 0.16 ? robeShade : colors.primary;
  });
  const bodyOv = createRgba(CHAR_W, CHAR_H);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY - beltHalf, bodyCx + D * 0.5, beltY - beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, beltY + beltHalf, bodyCx + D * 0.5, beltY + beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(bodyOv, CHAR_W, CHAR_H, bodyCx - D * 0.5, hemTopY, bodyCx + D * 0.5, hemTopY, INNER_STROKE_W, colors.outline);
  ctx.applyClampedOverlay(body, bodyOv, bodySm);

  // Head
  const headR = D * 0.5;
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, headR));
  const head = ctx.renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin).rgba;

  // Hair + Taoist topknot + soft scalloped white beard
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, headR);
    // Hairline high on forehead (-0.31D) + back-left side hair
    const dTopHair = Math.max(dHead, y - (headCy - D * 0.31));
    const dSideHair = Math.max(dHead, x - (headCx - D * 0.27));
    // Topknot bun
    const dBun = sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.58, D * 0.15);
    // Wooden hairpin
    const dPin = sdSegment(x, y, headCx - D * 0.25, headCy - D * 0.58, headCx + D * 0.19, headCy - D * 0.58) - D * 0.025;
    // Soft scalloped beard along lower chin
    const b1 = sdCircle(x, y, faceCx - D * 0.12, headCy + D * 0.42, D * 0.12);
    const b2 = sdCircle(x, y, faceCx + D * 0.02, headCy + D * 0.47, D * 0.145);
    const b3 = sdCircle(x, y, faceCx + D * 0.16, headCy + D * 0.42, D * 0.11);
    return Math.min(dTopHair, dSideHair, dBun, dPin, b1, b2, b3);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (sdSegment(x, y, headCx - D * 0.25, headCy - D * 0.58, headCx + D * 0.19, headCy - D * 0.58) < D * 0.028 &&
        sdCircle(x, y, headCx - D * 0.03, headCy - D * 0.58, D * 0.13) > 0) {
      return colors.wood;
    }
    return colors.secondary;
  }).rgba;

  const eyes = {};
  const brows = {};
  for (const e of cfg.expressions) {
    eyes[e] = ctx.renderDefaultEyes(e);
    brows[e] = ctx.renderDefaultBrows(e, { browCol: colors.outline });
  }

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, eyes, brows,
    mouths: ctx.renderDefaultMouths({ mode: "bearded" }),
    hand: ctx.renderHand(colors.skin)
  });
}

console.log("Rendering Group 1: Thinh Kinh & Dao Su...");
console.log("ton-ngo-khong:", buildTonNgoKhong());
console.log("tru-bat-gioi:", buildTruBatGioi());
console.log("bo-de-to-su:", buildBoDeToSu());
