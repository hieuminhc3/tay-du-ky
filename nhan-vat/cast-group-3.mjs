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

function defaultBody(ctx, fillFn, extraOverlayFn) {
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, OUTLINE_W, INNER_STROKE_W, colors, P } = ctx;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, ctx.sdBulletBody);
  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = D * P.beltThicknessD * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;
  const { rgba: body, smoothed: bodySm } = ctx.renderOutlinedMask(mask, OUTLINE_W, (x, y) => fillFn(x, y, beltY, beltHalf, hemTopY));
  const ov = createRgba(CHAR_W, CHAR_H);
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.55, beltY - beltHalf, bodyCx + D * 0.55, beltY - beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.55, beltY + beltHalf, bodyCx + D * 0.55, beltY + beltHalf, INNER_STROKE_W, colors.outline);
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.55, hemTopY, bodyCx + D * 0.55, hemTopY, INNER_STROKE_W, colors.outline);
  if (extraOverlayFn) extraOverlayFn(ov, beltY, beltHalf, hemTopY);
  ctx.applyClampedOverlay(body, ov, bodySm);
  return body;
}

function makeExpressions(ctx, eyeOpts = {}, browOpts = {}, mouthOpts = {}) {
  const eyes = {}, brows = {};
  for (const e of ctx.cfg.expressions) {
    eyes[e] = ctx.renderDefaultEyes(e, eyeOpts);
    brows[e] = ctx.renderDefaultBrows(e, browOpts);
  }
  const mouths = ctx.renderDefaultMouths(mouthOpts);
  return { eyes, brows, mouths };
}

// =========================================================
// 1. GAU DEN (HAC PHONG SON)
// =========================================================
function buildGauDen() {
  const cfg = makeConfig({
    slug: "gau-den",
    name: "Gấu Đen",
    role: "Yêu quái núi Hắc Phong trộm áo cà sa",
    episodeRef: "Hồi 16–17",
    isHumanoid: false,
    palette: {
      skin: "#d2c1ae",
      primary: "#2f2d33",
      secondary: "#c83e31",
      accent: "#e8b948",
      steel: "#8d99ae",
      hemDark: "#17161a"
    },
    traits: [
      "Tai gấu tròn trên đỉnh đầu",
      "Mảng lông mặt sáng nâu kem trên nền lông gấu đen",
      "Áo cà sa đỏ viền vàng trộm của Đường Tăng khoác chéo",
      "Trường thương hắc anh"
    ],
    prop: { name: "Trường thương đen", angleDeg: 12, thicknessD: 0.1, touchesGround: true },
    proportions: { bodyTopWidthD: 0.70, bodyBottomWidthD: 0.92 }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Prop: Black spear
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.40;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const dShaft = sdSegment(x, y, bx, by, tx, ty) - D * 0.048;
    const dBlade = sdEllipse(x, y, tx + ux * D * 0.19, ty + uy * D * 0.19, D * 0.08, D * 0.20);
    return Math.min(dShaft, dBlade);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    return fromTop > 0 ? colors.steel : colors.hemDark;
  }, GAUSS_SIGMA * 0.85).rgba;

  // Body: dark bear armor + stolen red/gold kasaya sash across chest
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    const diagY = bodyTopY + D * 0.20 + (x - (bodyCx - D * 0.22)) * 0.72;
    if (y < beltY - beltHalf && Math.abs(y - diagY) < D * 0.09) return colors.secondary;
    if (y < beltY - beltHalf && Math.abs(Math.abs(y - diagY) - D * 0.09) < D * 0.025) return colors.accent;
    return colors.primary;
  });

  // Head: black bear head with round ears + light cream face patch + small round bear nose (no mouth!)
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dEarL = sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.38, D * 0.15);
    const dEarR = sdCircle(x, y, headCx + D * 0.30, headCy - D * 0.40, D * 0.14);
    return Math.min(dHead, dEarL, dEarR);
  });
  const { rgba: head, smoothed } = ctx.renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
    // Light tan face patch so black eyes & brows read clearly
    if (sdEllipse(x, y, faceCx, eyeY + D * 0.03, D * 0.35, D * 0.34) < 0) return colors.skin;
    // Inner ear tan dots
    if (sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.38, D * 0.075) < 0) return colors.skin;
    if (sdCircle(x, y, headCx + D * 0.30, headCy - D * 0.40, D * 0.07) < 0) return colors.skin;
    return colors.primary;
  });
  const headOv = createRgba(CHAR_W, CHAR_H);
  drawFilledEllipse(headOv, CHAR_W, CHAR_H, faceCx + D * 0.01, eyeY + D * 0.15, D * 0.068, D * 0.048, colors.outline);
  ctx.applyClampedOverlay(head, headOv, smoothed);

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, ...makeExpressions(ctx, { yShift: -D * 0.02 }, { yShift: -D * 0.02 }, { mode: "snout", yOffsetD: 0.255, scale: 0.80 }),
    hand: ctx.renderHand(colors.primary)
  });
}

// =========================================================
// 2. HONG HAI NHI
// =========================================================
function buildHongHaiNhi() {
  const cfg = makeConfig({
    slug: "hong-hai-nhi",
    name: "Hồng Hài Nhi",
    role: "Con trai Ngưu Ma Vương, phun Tam Muội Chân Hỏa",
    episodeRef: "Hồi 40–42",
    isHumanoid: true,
    palette: {
      primary: "#d93829",
      secondary: "#f59e2d",
      accent: "#f4d03f",
      hair: "#222021",
      hemDark: "#7d1b12"
    },
    traits: [
      "Hai chỏm tóc trẻ con buộc dải đỏ",
      "Yếm giáp đỏ rực viền vàng",
      "Vòng lửa Tam Muội Chân Hỏa phía sau",
      "Hỏa Tiêm Thương mũi rực lửa"
    ],
    prop: { name: "Hỏa Tiêm Thương", angleDeg: 12, thicknessD: 0.09, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: Tam Muoi Chan Hoa soft scalloped flame halo
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
    const f1 = sdCircle(x, y, bodyCx - D * 0.44, bodyTopY + D * 0.10, D * 0.18);
    const f2 = sdCircle(x, y, bodyCx - D * 0.52, bodyTopY + D * 0.34, D * 0.16);
    const f3 = sdCircle(x, y, bodyCx + D * 0.42, bodyTopY + D * 0.16, D * 0.15);
    return Math.min(f1, f2, f3);
  });
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.85, (x, y) => {
    const inner = sdCircle(x, y, bodyCx - D * 0.44, bodyTopY + D * 0.12, D * 0.10);
    return inner < 0 ? colors.accent : colors.secondary;
  }).rgba;

  // Prop: Fire spear
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.38;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const dShaft = sdSegment(x, y, bx, by, tx, ty) - D * 0.044;
    const dFlameTip = sdEllipse(x, y, tx + ux * D * 0.20, ty + uy * D * 0.20, D * 0.11, D * 0.21);
    return Math.min(dShaft, dFlameTip);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    if (fromTop > D * 0.12) return colors.accent;
    if (fromTop > -D * 0.04) return colors.secondary;
    return colors.primary;
  }, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.85);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    // Red belly apron with gold collar rim
    if (y < bodyTopY + D * 0.14) return colors.accent;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const head = ctx.renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin).rgba;

  // Kid twin topknots with red ribbons + flame-tuft bangs well above brows
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dHair = Math.max(dHead, y - (headCy - D * 0.31));
    const dSide = Math.max(dHead, x - (headCx - D * 0.30));
    const dTuftL = sdEllipse(x, y, headCx - D * 0.30, headCy - D * 0.50, D * 0.13, D * 0.18);
    const dTuftR = sdEllipse(x, y, headCx + D * 0.26, headCy - D * 0.52, D * 0.12, D * 0.17);
    return Math.min(dHair, dSide, dTuftL, dTuftR);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (y > headCy - D * 0.45 && y < headCy - D * 0.37 && (Math.abs(x - (headCx - D * 0.29)) < D * 0.13 || Math.abs(x - (headCx + D * 0.25)) < D * 0.12)) {
      return colors.primary;
    }
    return colors.hair;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 3. TRAU XANH (DONG KIM DAU)
// =========================================================
function buildTrauXanh() {
  const cfg = makeConfig({
    slug: "trau-xanh",
    name: "Trâu Xanh",
    role: "Thú cưỡi của Thái Thượng Lão Quân ở động Kim Đâu",
    episodeRef: "Hồi 50–52",
    isHumanoid: false,
    palette: {
      skin: "#7b9eb0",
      primary: "#3d5260",
      secondary: "#d9a74a",
      ring: "#eef2f5",
      horn: "#e8dec8",
      hemDark: "#22303a"
    },
    traits: [
      "Cặp sừng trâu cong dày hai bên đỉnh đầu",
      "Khoen mũi vàng tròn (không vẽ miệng)",
      "Da xanh xám đậm và giáp xanh thép",
      "Cầm vòng Kim Cương Trác trắng bạc của Lão Quân"
    ],
    prop: { name: "Kim Cương Trác", angleDeg: 12, thicknessD: 0.1, touchesGround: false },
    proportions: { bodyTopWidthD: 0.70, bodyBottomWidthD: 0.92 }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Prop: Kim Cuong Trac (EXACT same iconic white-silver magic ring as Lao Quan!)
  const ringCx = handCx + D * 0.16;
  const ringCy = handCy - D * 0.18;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => Math.abs(sdCircle(x, y, ringCx, ringCy, D * 0.24)) - D * 0.052);
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.88, () => colors.ring, GAUSS_SIGMA * 0.8).rgba;

  const shade = shadeColor(colors.primary, 0.84);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    if (y < bodyTopY + D * 0.18) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  // Head: blue-grey ox head with ox ears + snout patch + golden nose ring (no mouth!)
  const snoutCol = shadeColor(colors.skin, 1.18);
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dEarL = sdEllipse(x, y, headCx - D * 0.49, headCy - D * 0.16, D * 0.15, D * 0.09);
    const dEarR = sdEllipse(x, y, headCx + D * 0.47, headCy - D * 0.18, D * 0.12, D * 0.08);
    return Math.min(dHead, dEarL, dEarR);
  });
  const { rgba: head, smoothed } = ctx.renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
    if (sdEllipse(x, y, faceCx + D * 0.02, eyeY + D * 0.19, D * 0.23, D * 0.13) < 0) return snoutCol;
    return colors.skin;
  });
  const headOv = createRgba(CHAR_W, CHAR_H);
  // Nostrils + golden nose ring
  const nx = faceCx + D * 0.02, ny = eyeY + D * 0.18;
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx - D * 0.08, ny - D * 0.02, D * 0.026, colors.outline);
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx + D * 0.08, ny - D * 0.02, D * 0.026, colors.outline);
  // Golden nose ring drawn as clean thick circle ring
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx, ny + D * 0.06, D * 0.085, colors.outline);
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx, ny + D * 0.06, D * 0.064, colors.secondary);
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx, ny + D * 0.06, D * 0.038, colors.outline);
  drawFilledCircle(headOv, CHAR_W, CHAR_H, nx, ny + D * 0.06, D * 0.024, snoutCol);
  ctx.applyClampedOverlay(head, headOv, smoothed);

  // Curved ox horns + tuft on top of head
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const hL1 = sdSegment(x, y, headCx - D * 0.30, headCy - D * 0.36, headCx - D * 0.56, headCy - D * 0.52) - D * 0.075;
    const hL2 = sdSegment(x, y, headCx - D * 0.56, headCy - D * 0.52, headCx - D * 0.44, headCy - D * 0.72) - D * 0.055;
    const hR1 = sdSegment(x, y, headCx + D * 0.26, headCy - D * 0.38, headCx + D * 0.52, headCy - D * 0.54) - D * 0.075;
    const hR2 = sdSegment(x, y, headCx + D * 0.52, headCy - D * 0.54, headCx + D * 0.38, headCy - D * 0.72) - D * 0.055;
    const dTuft = sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.46, D * 0.22, D * 0.11);
    return Math.min(hL1, hL2, hR1, hR2, dTuft);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.46, D * 0.21, D * 0.105) < 0) return colors.hemDark;
    return colors.horn;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, ...makeExpressions(ctx, { yShift: -D * 0.03 }, { yShift: -D * 0.03 }, { mode: "snout", yOffsetD: 0.35, scale: 0.72 }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 4. BACH COT TINH
// =========================================================
function buildBachCotTinh() {
  const cfg = makeConfig({
    slug: "bach-cot-tinh",
    name: "Bạch Cốt Tinh",
    role: "Yêu quái tự tu không chống lưng bị Ngộ Không đánh chết",
    episodeRef: "Hồi 27",
    isHumanoid: true,
    palette: {
      skin: "#f2f1f5",
      primary: "#dce0e6",
      secondary: "#6c7288",
      hair: "#1f2029",
      hemDark: "#494e61"
    },
    traits: [
      "Tóc đen búi cao cài trâm xương trắng",
      "Làn da trắng lạnh và dải lụa xám tím phía sau",
      "Áo lụa trắng xám thắt đai tím lạnh",
      "Trượng xương trắng"
    ],
    prop: { name: "Trượng xương trắng", angleDeg: 12, thicknessD: 0.09, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: ghostly pale grey-purple flowing sash
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
    sdEllipse(x, y, bodyCx - D * 0.24, bodyTopY + D * 0.55, D * 0.34, D * 0.52)
  );
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.88, () => colors.secondary).rgba;

  // Prop: Bone staff (rounded bone knobs on top)
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const nx = -uy, ny = ux;
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.42;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const dShaft = sdSegment(x, y, bx, by, tx, ty) - D * 0.042;
    const dKnob1 = sdCircle(x, y, tx - nx * D * 0.06 + ux * D * 0.04, ty - ny * D * 0.06 + uy * D * 0.04, D * 0.072);
    const dKnob2 = sdCircle(x, y, tx + nx * D * 0.06 + ux * D * 0.04, ty + ny * D * 0.06 + uy * D * 0.04, D * 0.072);
    return Math.min(dShaft, dKnob1, dKnob2);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.88, () => colors.skin, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.90);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    const collarY = bodyTopY + D * 0.28 + Math.abs(x - (bodyCx + D * 0.12)) * 0.6;
    if (y < collarY && y < beltY - beltHalf) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const head = ctx.renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin).rgba;

  // High black chignon + white bone hairpin
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dTop = Math.max(dHead, y - (headCy - D * 0.30));
    const dSide = Math.max(dHead, x - (headCx - D * 0.26));
    const dBun = sdEllipse(x, y, headCx - D * 0.04, headCy - D * 0.58, D * 0.16, D * 0.19);
    const dPin = sdSegment(x, y, headCx - D * 0.30, headCy - D * 0.57, headCx + D * 0.22, headCy - D * 0.57) - D * 0.025;
    const dPinL = sdCircle(x, y, headCx - D * 0.31, headCy - D * 0.57, D * 0.05);
    const dPinR = sdCircle(x, y, headCx + D * 0.23, headCy - D * 0.57, D * 0.05);
    return Math.min(dTop, dSide, dBun, dPin, dPinL, dPinR);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    const onBun = sdEllipse(x, y, headCx - D * 0.04, headCy - D * 0.58, D * 0.145, D * 0.175) < 0;
    const onPin = sdSegment(x, y, headCx - D * 0.31, headCy - D * 0.57, headCx + D * 0.23, headCy - D * 0.57) < D * 0.055;
    if (!onBun && onPin) return colors.skin;
    return colors.hair;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 5. CHIM DAI BANG (SU DA LINH)
// =========================================================
function buildDaiBang() {
  const cfg = makeConfig({
    slug: "dai-bang",
    name: "Chim Đại Bằng",
    role: "Yêu vương Sư Đà Lĩnh (cậu của Phật Tổ)",
    episodeRef: "Hồi 74–77",
    isHumanoid: false,
    palette: {
      skin: "#f7df94",
      primary: "#d99b26",
      secondary: "#b83b2b",
      accent: "#fff3c4",
      beak: "#e67e22",
      hemDark: "#6e480f"
    },
    traits: [
      "Mào lông vàng và vương miện chim ưng trên đỉnh đầu",
      "Đôi cánh lông vàng xòe sau lưng",
      "Mỏ ưng cam nhỏ giữa mặt (không vẽ miệng hở)",
      "Trường kích vàng"
    ],
    prop: { name: "Trường kích vàng", angleDeg: 12, thicknessD: 0.095, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: golden eagle wings (soft scalloped feather silhouette!)
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
    const w1 = sdEllipse(x, y, bodyCx - D * 0.42, bodyTopY + D * 0.28, D * 0.34, D * 0.16);
    const w2 = sdEllipse(x, y, bodyCx - D * 0.48, bodyTopY + D * 0.46, D * 0.30, D * 0.15);
    const w3 = sdEllipse(x, y, bodyCx - D * 0.38, bodyTopY + D * 0.64, D * 0.24, D * 0.14);
    const wR = sdEllipse(x, y, bodyCx + D * 0.42, bodyTopY + D * 0.34, D * 0.22, D * 0.14);
    return Math.min(w1, w2, w3, wR);
  });
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.9, () => colors.primary).rgba;

  // Prop: Golden halberd (Truong kich)
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const nx = -uy, ny = ux;
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.40;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const dShaft = sdSegment(x, y, bx, by, tx, ty) - D * 0.046;
    const dSpear = sdSegment(x, y, tx, ty, tx + ux * D * 0.28, ty + uy * D * 0.28) - D * 0.04;
    const dCrescent = sdEllipse(x, y, tx + nx * D * 0.12 + ux * D * 0.06, ty + ny * D * 0.12 + uy * D * 0.06, D * 0.11, D * 0.14);
    return Math.min(dShaft, dSpear, dCrescent);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    return fromTop > -D * 0.06 ? colors.skin : colors.hemDark;
  }, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.85);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    if (y < bodyTopY + D * 0.22) return colors.accent; // pale golden neck ruff
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  // Head: golden roc head + closed beak motif between/below eyes (no open mouth!)
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const { rgba: head, smoothed } = ctx.renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
  const headOv = createRgba(CHAR_W, CHAR_H);
  drawFilledEllipse(headOv, CHAR_W, CHAR_H, faceCx + D * 0.01, eyeY + D * 0.16, D * 0.085, D * 0.055, colors.outline);
  drawFilledEllipse(headOv, CHAR_W, CHAR_H, faceCx + D * 0.01, eyeY + D * 0.155, D * 0.065, D * 0.038, colors.beak);
  ctx.applyClampedOverlay(head, headOv, smoothed);

  // Scalloped golden eagle crest + red crown band above forehead
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dTop = Math.max(dHead, y - (headCy - D * 0.32));
    const c1 = sdEllipse(x, y, headCx - D * 0.20, headCy - D * 0.50, D * 0.12, D * 0.16);
    const c2 = sdEllipse(x, y, headCx + D * 0.02, headCy - D * 0.57, D * 0.13, D * 0.19);
    const c3 = sdEllipse(x, y, headCx + D * 0.22, headCy - D * 0.49, D * 0.11, D * 0.15);
    return Math.min(dTop, c1, c2, c3);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (y > headCy - D * 0.39 && y < headCy - D * 0.30) return colors.secondary;
    return colors.primary;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx, { yShift: -D * 0.02 }, { yShift: -D * 0.02 }, { mode: "beak" }),
    hand: ctx.renderHand(colors.skin)
  });
}

console.log("Rendering Group 3: Yeu Quai...");
console.log("gau-den:", buildGauDen());
console.log("hong-hai-nhi:", buildHongHaiNhi());
console.log("trau-xanh:", buildTrauXanh());
console.log("bach-cot-tinh:", buildBachCotTinh());
console.log("dai-bang:", buildDaiBang());
