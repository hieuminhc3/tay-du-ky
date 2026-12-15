#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createChibiContext, createMask, createRgba, paintSdfToMask,
  sdCircle, sdEllipse, sdSegment, sdRoundedBox, shadeColor,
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

function defaultHead(ctx, extraHeadOvFn) {
  const { D, CHAR_W, CHAR_H, headCx, headCy, OUTLINE_W, colors } = ctx;
  const mask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy, D * 0.5));
  const { rgba: head, smoothed } = ctx.renderOutlinedMask(mask, OUTLINE_W, () => colors.skin);
  if (extraHeadOvFn) {
    const ov = createRgba(CHAR_W, CHAR_H);
    extraHeadOvFn(ov);
    ctx.applyClampedOverlay(head, ov, smoothed);
  }
  return head;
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
// 1. NGOC HOANG
// =========================================================
function buildNgocHoang() {
  const cfg = makeConfig({
    slug: "ngoc-hoang",
    name: "Ngọc Hoàng",
    role: "Chủ thiên đình",
    episodeRef: "Hồi 4–7",
    isHumanoid: true,
    palette: {
      primary: "#e9b93b",
      secondary: "#c83e31",
      accent: "#f2f0e6",
      hair: "#2c2825",
      hemDark: "#7c5616"
    },
    traits: [
      "Mũ miện đế vương phẳng đỉnh có rèm hạt ngọc",
      "Râu đen dài mềm ôm cằm dưới",
      "Long bào vàng đai đỏ có khuy ngọc",
      "Hốt ngọc trắng cầm tay"
    ],
    prop: { name: "Hốt ngọc", angleDeg: 12, thicknessD: 0.12, touchesGround: false }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, headCx, headCy, faceCx, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors } = ctx;

  // Prop: Jade tablet (Hot ngoc) held upright-tilted 12 deg
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) =>
    sdSegment(x, y, handCx - ux * D * 0.25, handCy - uy * D * 0.25, handCx + ux * D * 0.55, handCy + uy * D * 0.55) - D * 0.085
  );
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, () => colors.accent, GAUSS_SIGMA * 0.8).rgba;

  const shade = shadeColor(colors.primary, 0.88);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    const collarY = bodyTopY + D * 0.25 + Math.abs(x - (bodyCx + D * 0.12)) * 0.65;
    if (y < collarY && y < beltY - beltHalf) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  }, (ov, beltY) => {
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.052, colors.outline);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.036, colors.accent);
  });

  const head = defaultHead(ctx);

  // Emperor crown (Mu mien) + black side hair + soft beard
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dCap = Math.max(dHead, y - (headCy - D * 0.33));
    const dSideHair = Math.max(dHead, x - (headCx - D * 0.30));
    // Flat imperial mortarboard top
    const dBoard = sdRoundedBox(x, y, headCx, headCy - D * 0.58, D * 0.48, D * 0.055, D * 0.025);
    const dCrownBase = sdRoundedBox(x, y, headCx, headCy - D * 0.45, D * 0.25, D * 0.11, D * 0.04);
    // Soft black beard at chin
    const b1 = sdCircle(x, y, faceCx - D * 0.11, headCy + D * 0.44, D * 0.11);
    const b2 = sdCircle(x, y, faceCx + D * 0.03, headCy + D * 0.49, D * 0.14);
    const b3 = sdCircle(x, y, faceCx + D * 0.16, headCy + D * 0.44, D * 0.10);
    return Math.min(dCap, dSideHair, dBoard, dCrownBase, b1, b2, b3);
  });
  const { rgba: hairHat } = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (y < headCy - D * 0.52) return colors.hair;
    if (y < headCy - D * 0.33 && Math.abs(x - headCx) < D * 0.26) return colors.primary;
    return colors.hair;
  });
  // Hanging jade bead tassels on left & right of board (away from eyes!)
  for (const bx of [headCx - D * 0.42, headCx + D * 0.42]) {
    drawCapsuleStroke(hairHat, CHAR_W, CHAR_H, bx, headCy - D * 0.52, bx, headCy - D * 0.26, INNER_STROKE_W, colors.outline);
    for (const by of [headCy - D * 0.42, headCy - D * 0.33, headCy - D * 0.25]) {
      drawFilledCircle(hairHat, CHAR_W, CHAR_H, bx, by, D * 0.03, colors.outline);
      drawFilledCircle(hairHat, CHAR_W, CHAR_H, bx, by, D * 0.019, colors.accent);
    }
  }

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, ...makeExpressions(ctx, {}, {}, { mode: "bearded" }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 2. THAI THUONG LAO QUAN
// =========================================================
function buildThaiThuongLaoQuan() {
  const cfg = makeConfig({
    slug: "thai-thuong-lao-quan",
    name: "Thái Thượng Lão Quân",
    role: "Lão tổ luyện đan, chủ nhân Kim Cương Trác và Trâu Xanh",
    episodeRef: "Hồi 5–7, 50–52",
    isHumanoid: true,
    palette: {
      primary: "#3b4b63",
      secondary: "#f2efe9",
      accent: "#d9a74a",
      ring: "#e8eef2",
      hemDark: "#1f2938"
    },
    traits: [
      "Tóc búi bạc cài mão vàng đạo gia",
      "Râu bạc dài mềm phủ cằm dưới",
      "Đạo bào xanh mực cổ trắng có phù hiệu Bát Quái",
      "Cầm vòng Kim Cương Trác trắng bạc"
    ],
    prop: { name: "Kim Cương Trác", angleDeg: 12, thicknessD: 0.1, touchesGround: false }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, headCx, headCy, faceCx, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors } = ctx;

  // Prop: Kim Cuong Trac (iconic white-silver magic ring!)
  const ringCx = handCx + D * 0.16;
  const ringCy = handCy - D * 0.18;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => Math.abs(sdCircle(x, y, ringCx, ringCy, D * 0.24)) - D * 0.052);
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.88, () => colors.ring, GAUSS_SIGMA * 0.8).rgba;

  const shade = shadeColor(colors.primary, 0.84);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    const collarY = bodyTopY + D * 0.26 + (x - (bodyCx + D * 0.05)) * 0.6;
    if (y < collarY && x > bodyCx - D * 0.12) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  }, (ov, beltY) => {
    // Small Taiji emblem on belt clasp
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.058, colors.outline);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.042, colors.secondary);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.14, beltY, D * 0.02, colors.outline);
  });

  const head = defaultHead(ctx);

  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dHair = Math.max(dHead, y - (headCy - D * 0.31));
    const dSide = Math.max(dHead, x - (headCx - D * 0.28));
    const dBun = sdCircle(x, y, headCx - D * 0.02, headCy - D * 0.58, D * 0.155);
    const dCrown = sdRoundedBox(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.14, D * 0.06, D * 0.025);
    // Long flowing white beard
    const b1 = sdCircle(x, y, faceCx - D * 0.12, headCy + D * 0.42, D * 0.12);
    const b2 = sdCircle(x, y, faceCx + D * 0.02, headCy + D * 0.47, D * 0.15);
    const b3 = sdCircle(x, y, faceCx + D * 0.16, headCy + D * 0.42, D * 0.11);
    return Math.min(dHair, dSide, dBun, dCrown, b1, b2, b3);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (sdRoundedBox(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.14, D * 0.058, D * 0.02) < 0) return colors.accent;
    return colors.secondary;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, ...makeExpressions(ctx, {}, {}, { mode: "bearded" }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 3. NHI LANG THAN
// =========================================================
function buildNhiLangThan() {
  const cfg = makeConfig({
    slug: "nhi-lang-than",
    name: "Nhị Lang Thần",
    role: "Cháu ngoại Ngọc Hoàng, cao thủ bắt Tôn Ngộ Không",
    episodeRef: "Hồi 6",
    isHumanoid: true,
    palette: {
      primary: "#4b6584",
      secondary: "#e2b44b",
      accent: "#b83b3b",
      steel: "#cbd5e1",
      hemDark: "#273549"
    },
    traits: [
      "Con mắt thứ ba dọc giữa trán giữ nguyên ở mọi biểu cảm",
      "Mũ chiến giáp vàng có hai cánh đối xứng",
      "Áo choàng đỏ phía sau và giáp bạc xanh thép",
      "Tam Tiêm Lưỡng Nhận Đao"
    ],
    prop: { name: "Tam Tiêm Lưỡng Nhận Đao", angleDeg: 12, thicknessD: 0.095, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: red war cape
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
    sdEllipse(x, y, bodyCx - D * 0.25, bodyTopY + D * 0.62, D * 0.36, D * 0.54)
  );
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.92, () => colors.accent).rgba;

  // Prop: Tam Tiem Luong Nhan Dao (3-pointed double-edged halberd)
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const nx = -uy, ny = ux;
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.38;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    let d = sdSegment(x, y, bx, by, tx, ty) - D * 0.046;
    const midBlade = sdSegment(x, y, tx, ty, tx + ux * D * 0.34, ty + uy * D * 0.34) - D * 0.042;
    const leftProng = sdSegment(x, y, tx + ux * D * 0.04 - nx * D * 0.12, ty + uy * D * 0.04 - ny * D * 0.12, tx + ux * D * 0.22 - nx * D * 0.15, ty + uy * D * 0.22 - ny * D * 0.15) - D * 0.032;
    const rightProng = sdSegment(x, y, tx + ux * D * 0.04 + nx * D * 0.12, ty + uy * D * 0.04 + ny * D * 0.12, tx + ux * D * 0.22 + nx * D * 0.15, ty + uy * D * 0.22 + ny * D * 0.15) - D * 0.032;
    const cross = sdSegment(x, y, tx - nx * D * 0.14, ty - ny * D * 0.14, tx + nx * D * 0.14, ty + ny * D * 0.14) - D * 0.04;
    return Math.min(d, midBlade, leftProng, rightProng, cross);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    if (fromTop > D * 0.04) return colors.steel;
    if (fromTop > -D * 0.06) return colors.secondary;
    return colors.hemDark;
  }, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.84);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    // Gold breastplate mirror
    if (sdCircle(x, y, bodyCx + D * 0.11, bodyTopY + D * 0.30, D * 0.14) < 0) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  }, (ov, beltY) => {
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.11, beltY, D * 0.05, colors.outline);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.11, beltY, D * 0.034, colors.secondary);
  });

  // Head WITH permanent 3rd vertical eye on forehead (above brows at -0.26D)
  const head = defaultHead(ctx, (ov) => {
    const ey3x = faceCx, ey3y = eyeY - D * 0.255;
    drawFilledEllipse(ov, CHAR_W, CHAR_H, ey3x, ey3y, D * 0.034, D * 0.068, colors.outline);
    drawFilledEllipse(ov, CHAR_W, CHAR_H, ey3x, ey3y, D * 0.017, D * 0.044, colors.secondary);
    drawFilledCircle(ov, CHAR_W, CHAR_H, ey3x, ey3y, D * 0.014, colors.outline);
  });

  // Battle helmet + black hair hugging head (high brim so 3rd eye at -0.255D is completely visible!)
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dCap = Math.max(dHead, y - (headCy - D * 0.35));
    const dSide = Math.max(dHead, x - (headCx - D * 0.30));
    const dHelm = sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.18, D * 0.14);
    const dWingL = sdEllipse(x, y, headCx - D * 0.24, headCy - D * 0.56, D * 0.12, D * 0.06);
    const dWingR = sdEllipse(x, y, headCx + D * 0.20, headCy - D * 0.56, D * 0.12, D * 0.06);
    return Math.min(dCap, dSide, dHelm, dWingL, dWingR);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (y < headCy - D * 0.39) return colors.secondary;
    return colors.hemDark;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx, { yShift: D * 0.03 }, { yShift: D * 0.03 }, { mode: "standard", yOffsetD: 0.175 }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 4. NA TRA
// =========================================================
function buildNaTra() {
  const cfg = makeConfig({
    slug: "na-tra",
    name: "Na Tra",
    role: "Thiên tướng, Tam Thái Tử",
    episodeRef: "Hồi 4, 50–52",
    isHumanoid: true,
    palette: {
      primary: "#d64541",
      secondary: "#f4c542",
      accent: "#f7f3eb",
      hair: "#222021",
      hemDark: "#822220"
    },
    traits: [
      "Hai búi tóc tròn buộc dải đỏ hai bên đỉnh đầu",
      "Dải lụa Hỗn Thiên Lăng đỏ bay phía sau",
      "Yếm giáp sen đỏ viền vàng trên áo trắng",
      "Hỏa Tiêm Thương"
    ],
    prop: { name: "Hỏa Tiêm Thương", angleDeg: 12, thicknessD: 0.09, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: Hon Thien Lang flowing red ribbon halo
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
    const dLoop = Math.abs(sdEllipse(x, y, bodyCx - D * 0.05, bodyTopY + D * 0.15, D * 0.56, D * 0.36)) - D * 0.055;
    return Math.max(dLoop, y - (bodyTopY + D * 0.45));
  });
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.88, () => colors.primary).rgba;

  // Prop: Hoa Tiem Thuong (Fire-tipped spear)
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
    const dTip = sdEllipse(x, y, tx + ux * D * 0.18, ty + uy * D * 0.18, D * 0.085, D * 0.19);
    const dTassel = sdCircle(x, y, tx - ux * D * 0.04, ty - uy * D * 0.04, D * 0.085);
    return Math.min(dShaft, dTip, dTassel);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromTop = (x - tx) * ux + (y - ty) * uy;
    if (fromTop > D * 0.03) return colors.secondary;
    if (fromTop > -D * 0.12) return colors.primary;
    return colors.hemDark;
  }, GAUSS_SIGMA * 0.85).rgba;

  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    // Red lotus bib on white inner tunic
    if (y < beltY - beltHalf && Math.abs(x - (bodyCx + D * 0.08)) < D * 0.23 && y > bodyTopY + D * 0.12) {
      return colors.primary;
    }
    if (y > beltY + beltHalf) return colors.primary;
    return colors.accent;
  });

  const head = defaultHead(ctx);

  // Twin hair buns with red ties
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dHair = Math.max(dHead, y - (headCy - D * 0.30));
    const dSide = Math.max(dHead, x - (headCx - D * 0.32));
    const dBunL = sdCircle(x, y, headCx - D * 0.34, headCy - D * 0.45, D * 0.17);
    const dBunR = sdCircle(x, y, headCx + D * 0.28, headCy - D * 0.48, D * 0.16);
    return Math.min(dHair, dSide, dBunL, dBunR);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    // Red hair ties at base of buns
    if (Math.abs(sdCircle(x, y, headCx - D * 0.31, headCy - D * 0.42, D * 0.12)) < D * 0.03 && y > headCy - D * 0.46) return colors.primary;
    if (Math.abs(sdCircle(x, y, headCx + D * 0.25, headCy - D * 0.45, D * 0.11)) < D * 0.03 && y > headCy - D * 0.49) return colors.primary;
    return colors.hair;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 5. VUONG LINH QUAN
// =========================================================
function buildVuongLinhQuan() {
  const cfg = makeConfig({
    slug: "vuong-linh-quan",
    name: "Vương Linh Quan",
    role: "Hộ pháp chặn cửa điện Linh Tiêu",
    episodeRef: "Hồi 7",
    isHumanoid: true,
    palette: {
      skin: "#e57a67",
      primary: "#d99f2b",
      secondary: "#a82b24",
      accent: "#596275",
      hair: "#1d1b1a",
      hemDark: "#6e4810"
    },
    traits: [
      "Khuôn mặt đỏ uy nghiêm và râu đen xòe",
      "Mũ giáp vàng có mào tròn đỏ",
      "Giáp chiến vàng thắt đai đỏ sẫm",
      "Roi thép Kim Tiên có đốt tròn"
    ],
    prop: { name: "Roi thép Kim Tiên", angleDeg: 12, thicknessD: 0.1, touchesGround: true }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, groundY, bodyCx, bodyTopY, headCx, headCy, faceCx, handCx, handCy, OUTLINE_W, INNER_STROKE_W, GAUSS_SIGMA, colors } = ctx;

  // Prop: Kim Tien (segmented iron whip/mace)
  const rad = (12 * Math.PI) / 180;
  const ux = Math.sin(rad), uy = -Math.cos(rad);
  const tBot = (groundY - handCy) / (-uy);
  const bx = handCx - ux * tBot, by = groundY - D * 0.04;
  const staffTopY = headCy - D * 0.44;
  const tTop = (handCy - staffTopY) / (-uy);
  const tx = handCx + ux * tTop, ty = handCy + uy * tTop;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    let d = sdSegment(x, y, bx, by, tx, ty) - D * 0.048;
    // Bamboo-like metal segments along upper rod
    for (let f = 0.25; f <= 0.95; f += 0.17) {
      const px = bx + (tx - bx) * f, py = by + (ty - by) * f;
      d = Math.min(d, sdCircle(x, y, px, py, D * 0.072));
    }
    return d;
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.9, (x, y) => {
    const fromBot = (x - bx) * ux + (y - by) * uy;
    return fromBot < D * 0.35 ? colors.primary : colors.accent;
  }, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.84);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    if (y < bodyTopY + D * 0.16) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  }, (ov, beltY, beltHalf) => {
    // Simple armor chest lines
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.24, bodyTopY + D * 0.32, bodyCx + D * 0.30, bodyTopY + D * 0.32, INNER_STROKE_W, colors.outline);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.05, colors.outline);
    drawFilledCircle(ov, CHAR_W, CHAR_H, bodyCx + D * 0.12, beltY, D * 0.034, colors.primary);
  });

  const head = defaultHead(ctx);

  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dHelm = Math.max(dHead, y - (headCy - D * 0.31));
    const dSide = Math.max(dHead, x - (headCx - D * 0.28));
    const dCrest = sdCircle(x, y, headCx, headCy - D * 0.56, D * 0.13);
    // Wide scalloped black beard
    const b1 = sdCircle(x, y, faceCx - D * 0.16, headCy + D * 0.42, D * 0.12);
    const b2 = sdCircle(x, y, faceCx, headCy + D * 0.47, D * 0.14);
    const b3 = sdCircle(x, y, faceCx + D * 0.16, headCy + D * 0.42, D * 0.12);
    return Math.min(dHelm, dSide, dCrest, b1, b2, b3);
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (y > headCy + D * 0.15) return colors.hair;
    if (sdCircle(x, y, headCx, headCy - D * 0.56, D * 0.12) < 0) return colors.secondary;
    return colors.primary;
  }).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    prop, body, head, hairHat, ...makeExpressions(ctx, {}, {}, { mode: "bearded" }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 6. PHAT TO NHU LAI
// =========================================================
function buildPhatToNhuLai() {
  const cfg = makeConfig({
    slug: "phat-to-nhu-lai",
    name: "Phật Tổ Như Lai",
    role: "Trấn áp Tôn Ngộ Không dưới núi Ngũ Hành",
    episodeRef: "Hồi 7, 74–77, 100",
    isHumanoid: true,
    palette: {
      primary: "#e8b339",
      secondary: "#c97a2b",
      accent: "#2c2d34",
      halo: "#f5dc84",
      hemDark: "#8c5a14"
    },
    traits: [
      "Tóc xoắn ốc dạng sóng vỏ sò và nhục kế trên đỉnh đầu",
      "Chấm bạch hào giữa trán",
      "Vòng hào quang vàng dịu phía sau",
      "Áo cà sa vàng cam vắt chéo"
    ],
    prop: { name: "Đài sen vàng", angleDeg: 12, thicknessD: 0.1, touchesGround: false }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: golden Buddha halo behind head
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy - D * 0.04, D * 0.68));
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.75, () => colors.halo).rgba;

  // Prop: Lotus blossom held in hand
  const lCx = handCx + D * 0.06, lCy = handCy - D * 0.22;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const p1 = sdEllipse(x, y, lCx, lCy, D * 0.11, D * 0.17);
    const p2 = sdEllipse(x, y, lCx - D * 0.13, lCy + D * 0.04, D * 0.11, D * 0.12);
    const p3 = sdEllipse(x, y, lCx + D * 0.13, lCy + D * 0.04, D * 0.11, D * 0.12);
    return Math.min(p1, p2, p3);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.85, () => colors.halo, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.88);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
    const diagY = bodyTopY + D * 0.22 + (x - (bodyCx - D * 0.15)) * 0.65;
    if (y < diagY && x > bodyCx - D * 0.12) return colors.skin; // bare right shoulder motif
    if (y < beltY - beltHalf && Math.abs(y - diagY) < D * 0.05) return colors.secondary;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  // Head + golden/red urna dot (bach hao) + long ear on left
  const headMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dEarL = sdEllipse(x, y, headCx - D * 0.48, headCy + D * 0.10, D * 0.09, D * 0.19);
    return Math.min(dHead, dEarL);
  });
  const { rgba: head, smoothed } = ctx.renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
  const headOv = createRgba(CHAR_W, CHAR_H);
  drawFilledCircle(headOv, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.17, D * 0.032, colors.secondary);
  ctx.applyClampedOverlay(head, headOv, smoothed);

  // Scalloped spiral hair + ushnisha (nhuc ke) on top
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    let d = Math.max(dHead, y - (headCy - D * 0.32));
    d = Math.min(d, Math.max(dHead, x - (headCx - D * 0.30)));
    // Soft scallop bumps along crown & ushnisha
    d = Math.min(d, sdCircle(x, y, headCx - D * 0.02, headCy - D * 0.55, D * 0.17));
    for (const [dx, dy] of [[-0.26, -0.40], [-0.12, -0.45], [0.06, -0.46], [0.22, -0.42]]) {
      d = Math.min(d, sdCircle(x, y, headCx + D * dx, headCy + D * dy, D * 0.10));
    }
    return d;
  });
  const hairHat = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, () => colors.accent).rgba;

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx, { yShift: D * 0.02 }, { yShift: D * 0.02 }, { mode: "standard", yOffsetD: 0.165 }),
    hand: ctx.renderHand(colors.skin)
  });
}

// =========================================================
// 7. QUAN AM BO TAT
// =========================================================
function buildQuanAmBoTat() {
  const cfg = makeConfig({
    slug: "quan-am-bo-tat",
    name: "Quan Âm Bồ Tát",
    role: "Tiến cử Nhị Lang, trao vòng Kim Cô, thu phục yêu quái",
    episodeRef: "Hồi 6, 14, 16–17, 40–42, 99",
    isHumanoid: true,
    palette: {
      primary: "#f2f0ea",
      secondary: "#84b59f",
      accent: "#e6c25a",
      hemDark: "#c2cbc7"
    },
    traits: [
      "Khăn choàng trắng phủ đầu ôm mềm hai bên",
      "Hoa sen vàng nhỏ trên trán",
      "Áo trắng thanh nhã thắt đai vàng",
      "Bình Ngọc Tịnh và cành dương liễu xanh ngọc"
    ],
    prop: { name: "Bình Ngọc Tịnh và cành dương liễu", angleDeg: 12, thicknessD: 0.1, touchesGround: false }
  });
  const dir = writeConfig(cfg.slug, cfg);
  const ctx = createChibiContext(cfg);
  const { D, CHAR_W, CHAR_H, bodyCx, bodyTopY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, GAUSS_SIGMA, colors } = ctx;

  // Back layer: flowing white veil drape
  const backMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
    sdEllipse(x, y, bodyCx - D * 0.14, bodyTopY + D * 0.35, D * 0.42, D * 0.56)
  );
  const back = ctx.renderOutlinedMask(backMask, OUTLINE_W * 0.9, () => colors.primary).rgba;

  // Prop: Jade vase + willow twig
  const vCx = handCx + D * 0.06, vCy = handCy - D * 0.12;
  const propMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
    const dVaseBody = sdEllipse(x, y, vCx, vCy, D * 0.14, D * 0.18);
    const dVaseNeck = sdSegment(x, y, vCx, vCy - D * 0.14, vCx + D * 0.02, vCy - D * 0.30) - D * 0.055;
    const dTwig = sdSegment(x, y, vCx + D * 0.02, vCy - D * 0.28, vCx + D * 0.14, vCy - D * 0.50) - D * 0.028;
    const dLeaf1 = sdEllipse(x, y, vCx + D * 0.16, vCy - D * 0.48, D * 0.07, D * 0.04);
    const dLeaf2 = sdEllipse(x, y, vCx + D * 0.04, vCy - D * 0.44, D * 0.06, D * 0.038);
    return Math.min(dVaseBody, dVaseNeck, dTwig, dLeaf1, dLeaf2);
  });
  const prop = ctx.renderOutlinedMask(propMask, OUTLINE_W * 0.85, (x, y) => {
    if (y < vCy - D * 0.32) return colors.secondary;
    return colors.primary;
  }, GAUSS_SIGMA * 0.85).rgba;

  const shade = shadeColor(colors.primary, 0.92);
  const body = defaultBody(ctx, (x, y, beltY, beltHalf, hemTopY) => {
    if (y >= hemTopY) return colors.hemDark;
    if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
    return x < bodyCx - D * 0.16 ? shade : colors.primary;
  });

  const head = defaultHead(ctx);

  // White draped veil hood + small golden lotus emblem on top-front
  const hatMask = createMask(CHAR_W, CHAR_H);
  paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
    const dHead = sdCircle(x, y, headCx, headCy, D * 0.5);
    const dTop = Math.max(dHead, y - (headCy - D * 0.31));
    const dSide = Math.max(dHead, x - (headCx - D * 0.25));
    const dCrown = sdEllipse(x, y, headCx - D * 0.02, headCy - D * 0.54, D * 0.17, D * 0.15);
    return Math.min(dTop, dSide, dCrown);
  });
  const { rgba: hairHat } = ctx.renderOutlinedMask(hatMask, OUTLINE_W * 0.9, (x, y) => {
    if (sdCircle(x, y, faceCx - D * 0.04, headCy - D * 0.41, D * 0.07) < 0) return colors.accent;
    return colors.primary;
  });

  return ctx.exportCharacterPack(dir, {
    shadow: ctx.renderShadow(),
    back, prop, body, head, hairHat, ...makeExpressions(ctx),
    hand: ctx.renderHand(colors.skin)
  });
}

const builders = {
  "ngoc-hoang": buildNgocHoang,
  "thai-thuong-lao-quan": buildThaiThuongLaoQuan,
  "nhi-lang-than": buildNhiLangThan,
  "na-tra": buildNaTra,
  "vuong-linh-quan": buildVuongLinhQuan,
  "phat-to-nhu-lai": buildPhatToNhuLai,
  "quan-am-bo-tat": buildQuanAmBoTat
};
const only = process.argv[2];
console.log("Rendering Group 2: Thien Dinh & Phat Mon...");
for (const [slug, fn] of Object.entries(builders)) {
  if (only && only !== slug) continue;
  console.log(`${slug}:`, fn());
}
