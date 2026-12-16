/**
 * Traditional Chinese storybook costume ornamentation & illustration detail pass.
 * Draws fine sepia-ink details matching hand-illustrated watercolor backgrounds:
 * - Armor fish-scale plates, chest mirror (hộ tâm kính), riveted war-belt, battle apron
 * - Imperial cloud scrolls (tường vân), embroidered robe placket, jade pendant & silk tassel
 * - Buddhist lotus-petal hem border, kasaya patchwork stitching, draped sash
 * - Daoist double-piped collar, Taiji/Bagua buckle, cloud-key hem, hanging ribbon
 * - Celestial-silk bow, twin flowing sash tails, floral petal lace, pleated folds
 */
import {
  createRgba,
  drawCapsuleStroke,
  drawFilledCircle,
  drawFilledEllipse,
  drawQuadBezierStroke,
  drawTaperedQuadBezier,
  mixRgba,
  warmShade,
  warmTint
} from "./chibi-engine.mjs";

export const COSTUME_STYLE_MAP = {
  // Warriors / Armored deities & demon generals
  "ton-ngo-khong": "armor",
  "nhi-lang-than": "armor",
  "na-tra": "armor",
  "ly-thien-vuong": "armor",
  "vuong-linh-quan": "armor",
  "cu-linh-than": "armor",
  "hoa-duc-tinh-quan": "armor",
  "thuy-duc-tinh-quan": "armor",
  "trau-xanh": "armor",
  "su-tu-xanh": "armor",
  "voi-trang": "armor",
  "dai-bang": "armor",
  "kim-mao-hong": "armor",
  "gau-den": "armor",

  // Imperial / Court robes
  "ngoc-hoang": "imperial",
  "dong-hai-long-vuong": "imperial",
  "diem-vuong": "imperial",

  // Buddhist / Bodhisattva / Monks
  "duong-tang": "buddhist",
  "quan-am-bo-tat": "buddhist",
  "phat-to-nhu-lai": "buddhist",
  "phat-di-lac": "buddhist",
  "van-thu-bo-tat": "buddhist",
  "pho-hien-bo-tat": "buddhist",
  "la-han": "buddhist",
  "sa-tang": "buddhist",
  "hoang-mi-dai-vuong": "buddhist",

  // Daoist / Immortals / Sages
  "thai-thuong-lao-quan": "daoist",
  "bo-de-to-su": "daoist",
  "thai-at-thien-ton": "daoist",
  "ho-luc-dai-tien": "daoist",
  "loc-luc-dai-tien": "daoist",
  "duong-luc-dai-tien": "daoist",

  // Celestial silk / Ladies
  "hang-nga": "silk",
  "bach-cot-tinh": "silk",
  "tho-ngoc": "silk",
  "chuot-dia-dung": "silk",

  // Folk / Unique
  "tru-bat-gioi": "folk",
  "ten-cuop": "folk",
  "hong-hai-nhi": "armor-light",
  "su-tu-chin-dau": "imperial"
};

function drawMeanderHemBorder(ov, W, H, D, bodyCx, hemTopY, strokeW, lineCol, trimCol) {
  // Subtle traditional Chinese key/meander border just above the hem line
  const bandH = D * 0.055;
  const topY = hemTopY - bandH;
  drawCapsuleStroke(ov, W, H, bodyCx - D * 0.50, topY, bodyCx + D * 0.50, topY, strokeW * 0.78, lineCol);
  const step = D * 0.095;
  for (let i = -4; i <= 4; i += 1) {
    const x0 = bodyCx + i * step;
    const xm = x0 + step * 0.5;
    const x1 = x0 + step;
    const ym = topY + bandH * 0.52;
    drawCapsuleStroke(ov, W, H, x0 + step * 0.12, topY + bandH * 0.25, xm, topY + bandH * 0.25, strokeW * 0.62, trimCol);
    drawCapsuleStroke(ov, W, H, xm, topY + bandH * 0.25, xm, ym + bandH * 0.28, strokeW * 0.62, trimCol);
    drawCapsuleStroke(ov, W, H, xm, ym + bandH * 0.28, x1 - step * 0.12, ym + bandH * 0.28, strokeW * 0.62, trimCol);
  }
}

function drawLotusPetalBorder(ov, W, H, D, bodyCx, hemTopY, strokeW, lineCol, accentCol) {
  // Delicate scalloped lotus petals rising slightly from the hem line
  const count = 7;
  const span = D * 0.84;
  const step = span / count;
  const startX = bodyCx - span * 0.5;
  drawCapsuleStroke(ov, W, H, bodyCx - D * 0.50, hemTopY - D * 0.048, bodyCx + D * 0.50, hemTopY - D * 0.048, strokeW * 0.65, accentCol);
  for (let i = 0; i < count; i += 1) {
    const x0 = startX + i * step;
    const xm = x0 + step * 0.5;
    const x1 = x0 + step;
    drawQuadBezierStroke(ov, W, H, x0, hemTopY, xm, hemTopY - D * 0.078, x1, hemTopY, strokeW * 0.72, lineCol, 16);
    drawFilledCircle(ov, W, H, xm, hemTopY - D * 0.022, D * 0.011, accentCol);
  }
}

function drawCloudScrollBorder(ov, W, H, D, bodyCx, hemTopY, strokeW, lineCol, accentCol) {
  // Traditional Chinese cloud swirls (tường vân) across lower hem
  const yBase = hemTopY - D * 0.028;
  drawCapsuleStroke(ov, W, H, bodyCx - D * 0.50, hemTopY - D * 0.062, bodyCx + D * 0.50, hemTopY - D * 0.062, strokeW * 0.65, accentCol);
  for (const dx of [-0.30, -0.10, 0.10, 0.30]) {
    const cx = bodyCx + D * dx;
    drawQuadBezierStroke(ov, W, H, cx - D * 0.075, yBase + D * 0.012, cx - D * 0.02, yBase - D * 0.045, cx + D * 0.04, yBase - D * 0.012, strokeW * 0.72, lineCol, 14);
    drawQuadBezierStroke(ov, W, H, cx + D * 0.02, yBase - D * 0.015, cx + D * 0.06, yBase - D * 0.038, cx + D * 0.085, yBase + D * 0.008, strokeW * 0.65, accentCol, 12);
  }
}

function drawArmorScales(ov, W, H, D, bodyCx, bodyTopY, beltY, beltHalf, strokeW, inkCol, hiCol) {
  // Subtle layered fish-scale lamellar pattern across chest armor
  const rows = 4;
  const startY = bodyTopY + D * 0.19;
  const endY = beltY - beltHalf - D * 0.04;
  const rowStep = (endY - startY) / Math.max(1, rows);
  const scaleW = D * 0.115;

  for (let r = 0; r < rows; r += 1) {
    const ry = startY + r * rowStep;
    const xOff = (r % 2) * (scaleW * 0.5);
    for (let c = -3; c <= 3; c += 1) {
      const cx = bodyCx + c * scaleW + xOff;
      drawQuadBezierStroke(
        ov, W, H,
        cx - scaleW * 0.48, ry,
        cx, ry + rowStep * 0.92,
        cx + scaleW * 0.48, ry,
        strokeW * 0.68, inkCol, 12
      );
      drawQuadBezierStroke(
        ov, W, H,
        cx - scaleW * 0.30, ry + rowStep * 0.12,
        cx, ry + rowStep * 0.68,
        cx + scaleW * 0.30, ry + rowStep * 0.12,
        strokeW * 0.45, hiCol, 10
      );
    }
  }
}

function drawChestMirror(ov, W, H, D, cx, cy, r, rimCol, innerCol, inkCol, strokeW) {
  // Traditional Chinese warrior chest mirror (Hộ Tâm Kính)
  drawFilledCircle(ov, W, H, cx, cy, r + strokeW * 0.6, inkCol);
  drawFilledCircle(ov, W, H, cx, cy, r, rimCol);
  drawFilledCircle(ov, W, H, cx, cy, r * 0.72, inkCol);
  drawFilledCircle(ov, W, H, cx, cy, r * 0.62, innerCol);
  drawFilledCircle(ov, W, H, cx + r * 0.22, cy - r * 0.22, r * 0.20, [255, 252, 238, 175]);
}

function drawHangingSashAndTassel(ov, W, H, D, x, topY, botY, sashCol, trimCol, inkCol, strokeW, widthD = 0.068) {
  // Embroidered hanging waist sash panel + jade bead + silk tassel
  const halfW = D * widthD;
  const h = Math.max(D * 0.10, botY - topY);
  // Soft panel fill
  for (let y = Math.floor(topY); y <= Math.ceil(botY); y += 1) {
    const t = (y - topY) / h;
    const hw = halfW * (0.85 + 0.22 * t);
    drawCapsuleStroke(ov, W, H, x - hw, y, x + hw, y, 2.2, sashCol);
  }
  // Crisp sepia borders & gold center embroidery line
  drawCapsuleStroke(ov, W, H, x - halfW * 0.85, topY, x - halfW * 1.07, botY, strokeW * 0.82, inkCol);
  drawCapsuleStroke(ov, W, H, x + halfW * 0.85, topY, x + halfW * 1.07, botY, strokeW * 0.82, inkCol);
  drawCapsuleStroke(ov, W, H, x - halfW * 1.07, botY, x + halfW * 1.07, botY, strokeW * 0.82, inkCol);
  drawCapsuleStroke(ov, W, H, x, topY + D * 0.03, x, botY - D * 0.035, strokeW * 0.68, trimCol);
  // Small jade bead & tassel fringe below sash
  drawFilledCircle(ov, W, H, x, botY + D * 0.015, D * 0.022, inkCol);
  drawFilledCircle(ov, W, H, x, botY + D * 0.015, D * 0.015, trimCol);
}

/**
 * Rich storybook ornamentation pass applied on top of every character's body layer.
 */
export function applyStorybookCostumeDetails(ctx, bodyRgba, smoothed, beltCol, claspCol, opts = {}) {
  const {
    cfg, D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY,
    INNER_STROKE_W, colors, colInnerInk, applyClampedOverlay
  } = ctx;

  const slug = cfg.slug;
  const style = opts.style || COSTUME_STYLE_MAP[slug] || "buddhist";
  const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
  const beltHalf = (D * P.beltThicknessD) * 0.5;
  const hemTopY = bodyBottomY - D * P.hemHeightD;

  const ov = createRgba(CHAR_W, CHAR_H);
  const softInk = [colInnerInk[0], colInnerInk[1], colInnerInk[2], 182];
  const faintInk = [colInnerInk[0], colInnerInk[1], colInnerInk[2], 110];
  const warmHi = [255, 250, 236, 95];
  const goldTrim = colors.gold || colors.secondary || colors.accent || [228, 192, 108, 255];
  const accentTrim = claspCol || colors.accent || goldTrim;
  const sashCenter = bodyCx + D * (opts.claspOffsetXD ?? 0.095);

  // 1) Upper-torso archetype details (armor scales, chest mirror, kasaya seams, collar piping)
  if (style === "armor") {
    if (slug !== "ton-ngo-khong" && slug !== "gau-den") {
      drawArmorScales(ov, CHAR_W, CHAR_H, D, bodyCx, bodyTopY, beltY, beltHalf, INNER_STROKE_W, faintInk, [255, 248, 230, 42]);
    }
    // Decorative shoulder collar rim (giáp vai / khăn cổ)
    drawQuadBezierStroke(
      ov, CHAR_W, CHAR_H,
      bodyCx - D * 0.42, bodyTopY + D * 0.14,
      bodyCx + D * 0.06, bodyTopY + D * 0.22,
      bodyCx + D * 0.44, bodyTopY + D * 0.13,
      INNER_STROKE_W * 0.92, softInk, 22
    );
    // Chest mirror plate (Hộ tâm kính) on warriors (skip if character has diagonal sash like Gau Den)
    if (slug !== "gau-den") {
      const mCol = warmTint(goldTrim, 0.22);
      drawChestMirror(
        ov, CHAR_W, CHAR_H, D,
        bodyCx + D * 0.09, bodyTopY + D * 0.34,
        D * 0.085, goldTrim, mCol, softInk, INNER_STROKE_W
      );
    }
  } else if (style === "armor-light") {
    // Hồng Hài Nhi: subtle embroidered collar piping & curved flame/lotus trim
    drawQuadBezierStroke(
      ov, CHAR_W, CHAR_H,
      bodyCx - D * 0.36, bodyTopY + D * 0.16,
      bodyCx + D * 0.08, bodyTopY + D * 0.28,
      bodyCx + D * 0.40, bodyTopY + D * 0.15,
      INNER_STROKE_W * 0.9, softInk, 20
    );
  } else if (style === "imperial") {
    // Imperial circular chest badge / cloud medallion
    const mx = bodyCx + D * 0.09;
    const my = bodyTopY + D * 0.30;
    drawFilledCircle(ov, CHAR_W, CHAR_H, mx, my, D * 0.092, [goldTrim[0], goldTrim[1], goldTrim[2], 70]);
    drawQuadBezierStroke(ov, CHAR_W, CHAR_H, mx - D * 0.07, my, mx, my - D * 0.085, mx + D * 0.07, my, INNER_STROKE_W * 0.72, softInk, 16);
    drawQuadBezierStroke(ov, CHAR_W, CHAR_H, mx - D * 0.07, my, mx, my + D * 0.085, mx + D * 0.07, my, INNER_STROKE_W * 0.72, softInk, 16);
    drawQuadBezierStroke(ov, CHAR_W, CHAR_H, mx - D * 0.045, my + D * 0.01, mx, my - D * 0.035, mx + D * 0.045, my + D * 0.01, INNER_STROKE_W * 0.65, goldTrim, 14);
  } else if (style === "buddhist") {
    // Subtle Kasaya patchwork robe seams (ô ca-sa) & soft inner lapel trim
    if (slug !== "phat-di-lac") {
      const yMid = (bodyTopY + D * 0.18 + beltY - beltHalf) * 0.52;
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.38, yMid, bodyCx + D * 0.38, yMid, INNER_STROKE_W * 0.55, faintInk);
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.14, bodyTopY + D * 0.14, bodyCx - D * 0.16, beltY - beltHalf, INNER_STROKE_W * 0.55, faintInk);
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.18, bodyTopY + D * 0.22, bodyCx + D * 0.16, beltY - beltHalf, INNER_STROKE_W * 0.55, faintInk);
    }
  } else if (style === "daoist") {
    // Double-piped Daoist crossed Y-collar seam
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.24, bodyTopY + D * 0.08, bodyCx + D * 0.28, beltY - beltHalf, INNER_STROKE_W * 0.78, [goldTrim[0], goldTrim[1], goldTrim[2], 175]);
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.15, bodyTopY + D * 0.06, bodyCx + D * 0.34, beltY - beltHalf, INNER_STROKE_W * 0.72, softInk);
  } else if (style === "silk") {
    // Delicate sweetheart / layered silk bodice trim
    drawQuadBezierStroke(
      ov, CHAR_W, CHAR_H,
      bodyCx - D * 0.38, bodyTopY + D * 0.21,
      bodyCx + D * 0.08, bodyTopY + D * 0.27,
      bodyCx + D * 0.40, bodyTopY + D * 0.20,
      INNER_STROKE_W * 0.85, softInk, 22
    );
  }

  // 2) Detailed Belt: double gold piping, top sheen, rivets/ornaments, and engraved buckle
  const beltTop = beltY - beltHalf;
  const beltBot = beltY + beltHalf;
  const beltLineCol = [colInnerInk[0], colInnerInk[1], colInnerInk[2], 215];
  // Inner gold piping lines inside belt
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.48, beltTop + D * 0.020, bodyCx + D * 0.48, beltTop + D * 0.020, INNER_STROKE_W * 0.65, warmHi);
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.48, beltBot - D * 0.020, bodyCx + D * 0.48, beltBot - D * 0.020, INNER_STROKE_W * 0.55, faintInk);
  // Crisp outer belt borders
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.52, beltTop, bodyCx + D * 0.52, beltTop, INNER_STROKE_W * 0.95, beltLineCol);
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.52, beltBot, bodyCx + D * 0.52, beltBot, INNER_STROKE_W * 0.95, beltLineCol);

  // Decorative belt studs / jade plaques along the belt
  if (style === "armor" || style === "imperial") {
    for (const dx of [-0.28, -0.11, 0.28]) {
      const sx = bodyCx + D * dx;
      drawFilledCircle(ov, CHAR_W, CHAR_H, sx, beltY, D * 0.020, softInk);
      drawFilledCircle(ov, CHAR_W, CHAR_H, sx, beltY, D * 0.013, warmTint(goldTrim, 0.28));
    }
  }

  // 3) Lower Skirt: Soft calligraphic drapery folds + Hanging Sash / Apron + Traditional Hem Embroidery
  const skirtTop = beltBot + D * 0.02;
  const skirtBot = hemTopY - D * 0.04;

  // Calligraphic vertical cloth folds (left shadow fold, right soft highlight fold)
  const foldShadow = [52, 34, 24, 58];
  const foldHi = [255, 248, 232, 48];
  drawTaperedQuadBezier(
    ov, CHAR_W, CHAR_H,
    bodyCx - D * 0.22, skirtTop + D * 0.03,
    bodyCx - D * 0.26, (skirtTop + skirtBot) * 0.5,
    bodyCx - D * 0.30, skirtBot,
    INNER_STROKE_W * 0.55, INNER_STROKE_W * 1.05, INNER_STROKE_W * 0.45,
    foldShadow, 18
  );
  drawTaperedQuadBezier(
    ov, CHAR_W, CHAR_H,
    bodyCx - D * 0.06, skirtTop + D * 0.04,
    bodyCx - D * 0.08, (skirtTop + skirtBot) * 0.5,
    bodyCx - D * 0.11, skirtBot,
    INNER_STROKE_W * 0.45, INNER_STROKE_W * 0.85, INNER_STROKE_W * 0.35,
    foldShadow, 18
  );
  drawTaperedQuadBezier(
    ov, CHAR_W, CHAR_H,
    bodyCx + D * 0.26, skirtTop + D * 0.04,
    bodyCx + D * 0.30, (skirtTop + skirtBot) * 0.5,
    bodyCx + D * 0.34, skirtBot,
    INNER_STROKE_W * 0.45, INNER_STROKE_W * 0.82, INNER_STROKE_W * 0.35,
    foldHi, 18
  );

  // Hanging central sash / apron / ribbon tails
  if (style === "silk") {
    // Twin graceful flowing silk sash ribbons from the belt bow
    drawTaperedQuadBezier(
      ov, CHAR_W, CHAR_H,
      sashCenter - D * 0.02, beltBot,
      sashCenter - D * 0.07, (beltBot + hemTopY) * 0.52,
      sashCenter - D * 0.11, hemTopY - D * 0.05,
      D * 0.036, D * 0.032, D * 0.020,
      beltCol || goldTrim, 18
    );
    drawTaperedQuadBezier(
      ov, CHAR_W, CHAR_H,
      sashCenter + D * 0.02, beltBot,
      sashCenter + D * 0.07, (beltBot + hemTopY) * 0.54,
      sashCenter + D * 0.10, hemTopY - D * 0.04,
      D * 0.036, D * 0.032, D * 0.020,
      beltCol || goldTrim, 18
    );
    // Fine ink outlines for twin ribbons
    drawTaperedQuadBezier(ov, CHAR_W, CHAR_H, sashCenter - D * 0.02, beltBot, sashCenter - D * 0.07, (beltBot + hemTopY) * 0.52, sashCenter - D * 0.11, hemTopY - D * 0.05, INNER_STROKE_W * 0.65, INNER_STROKE_W * 0.55, INNER_STROKE_W * 0.45, softInk, 16);
    drawTaperedQuadBezier(ov, CHAR_W, CHAR_H, sashCenter + D * 0.02, beltBot, sashCenter + D * 0.07, (beltBot + hemTopY) * 0.54, sashCenter + D * 0.10, hemTopY - D * 0.04, INNER_STROKE_W * 0.65, INNER_STROKE_W * 0.55, INNER_STROKE_W * 0.45, softInk, 16);
  } else if (slug !== "ton-ngo-khong") {
    // Traditional embroidered hanging waist sash panel (skip on Wukong so tiger-skin skirt stays iconic)
    const sashFill = mixRgba(beltCol || goldTrim, colors.primary || goldTrim, 0.25);
    drawHangingSashAndTassel(
      ov, CHAR_W, CHAR_H, D,
      sashCenter, beltBot + D * 0.005, hemTopY - D * 0.075,
      sashFill, warmTint(goldTrim, 0.22), softInk, INNER_STROKE_W,
      style === "armor" ? 0.072 : 0.056
    );
  }

  // Traditional Hem Line + Ornamental Hem Border
  drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.52, hemTopY, bodyCx + D * 0.52, hemTopY, INNER_STROKE_W * 0.95, beltLineCol);
  const trimStrokeCol = [goldTrim[0], goldTrim[1], goldTrim[2], 185];
  if (style === "armor" || style === "armor-light") {
    drawMeanderHemBorder(ov, CHAR_W, CHAR_H, D, bodyCx, hemTopY + D * 0.10, INNER_STROKE_W, softInk, trimStrokeCol);
  } else if (style === "buddhist" || style === "silk") {
    drawLotusPetalBorder(ov, CHAR_W, CHAR_H, D, bodyCx, hemTopY, INNER_STROKE_W, softInk, trimStrokeCol);
  } else if (style === "imperial" || style === "daoist") {
    drawCloudScrollBorder(ov, CHAR_W, CHAR_H, D, bodyCx, hemTopY, INNER_STROKE_W, softInk, trimStrokeCol);
  } else {
    // Folk: crisp double-stitched hem line
    drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.50, hemTopY - D * 0.036, bodyCx + D * 0.50, hemTopY - D * 0.036, INNER_STROKE_W * 0.72, faintInk);
  }

  // 4) Center Belt Buckle / Medallion (drawn last so it sits cleanly over the belt & sash top)
  const buckleCol = claspCol || accentTrim;
  if (buckleCol) {
    const cx = sashCenter;
    const cr = D * (opts.claspRadiusD ?? 0.054);
    drawFilledCircle(ov, CHAR_W, CHAR_H, cx, beltY, cr + INNER_STROKE_W * 0.55, beltLineCol);
    drawFilledCircle(ov, CHAR_W, CHAR_H, cx, beltY, cr, goldTrim);
    drawFilledCircle(ov, CHAR_W, CHAR_H, cx, beltY, cr * 0.68, beltLineCol);
    drawFilledCircle(ov, CHAR_W, CHAR_H, cx, beltY, cr * 0.58, buckleCol);
    drawFilledCircle(ov, CHAR_W, CHAR_H, cx + cr * 0.18, beltY - cr * 0.20, cr * 0.20, [255, 252, 238, 190]);
  }

  applyClampedOverlay(bodyRgba, ov, smoothed);
}
