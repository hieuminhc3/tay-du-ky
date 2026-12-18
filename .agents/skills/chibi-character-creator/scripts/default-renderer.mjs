/**
 * Bộ vẽ mặc định: vẽ một nhân vật chibi cơ bản chỉ từ config.json, không cần viết code.
 * Dùng cho nhân vật mới chưa có hàm vẽ riêng. Ra được sheet + đủ lớp để diễn hoạt ngay,
 * sau đó mới viết hàm vẽ riêng (trong thư mục dự án) để thêm đặc điểm nhận diện.
 *
 * Đọc từ config.json:
 *   palette.skin, primary (áo), secondary (đai), hemDark (gấu áo), accent (tay áo/viền),
 *   palette.hair (tóc, mặc định accent), palette.prop (đạo cụ, mặc định secondary)
 *   look.hair: "cap" (mặc định) | "bald" | "bun"     look.beard: true/false
 *   prop.name có giá trị → vẽ một cây gậy thẳng theo prop.angleDeg, prop.thicknessD
 *   costume.style: armor | imperial | buddhist | daoist | silk | folk | armor-light
 */
import { createMask, paintSdfToMask, sdCircle, sdSegment, smin, compositeRgba, hexToRgba } from "./chibi-engine.mjs";

export function createDefaultRenderer({ staffGeometry, drawBeltAndHemSeams, renderStandardHead, renderScallopBeard }) {
  return (ctx) => {
    const { D, P, CHAR_W, CHAR_H, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, colors, cfg,
      renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading,
      applyHairHatCelShading, applyPropCelShading } = ctx;
    const pal = cfg.palette || {};
    const pick = (key, fallback) => (pal[key] ? hexToRgba(pal[key]) : fallback);
    const primary = colors.primary || pick("primary", [201, 74, 56, 255]);
    const secondary = colors.secondary || pick("secondary", [242, 184, 75, 255]);
    const hemDark = colors.hemDark || pick("hemDark", [30, 32, 43, 255]);
    const accent = colors.accent || pick("accent", hemDark);
    const hairCol = colors.hair || pick("hair", accent);
    const propCol = colors.prop || pick("prop", secondary);
    const look = cfg.look || {};

    const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
    const beltHalf = (D * P.beltThicknessD) * 0.5;
    const hemTopY = bodyBottomY - D * P.hemHeightD;

    // Đạo cụ: gậy thẳng nghiêng, đầu dưới chạm đất
    let prop = null;
    if (cfg.prop && cfg.prop.name) {
      const st = staffGeometry(ctx, cfg.prop.angleDeg ?? 12, 0.48);
      const half = (D * (cfg.prop.thicknessD ?? 0.1)) * 0.5;
      const mask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(mask, CHAR_W, CHAR_H, (x, y) => sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - half);
      const res = renderOutlinedMask(mask, OUTLINE_W * 0.9, () => propCol);
      applyPropCelShading(res.rgba, res.smoothed);
      prop = res.rgba;
    }

    // Thân: áo + đai + gấu áo, thêm hoa văn theo costume.style
    const bodyMask = createMask(CHAR_W, CHAR_H);
    paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
    const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
      if (y >= hemTopY) return hemDark;
      if (Math.abs(y - beltY) <= beltHalf) return secondary;
      return primary;
    });
    applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
    drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, secondary, accent);

    // Đầu
    const headRes = renderStandardHead(ctx, colors.skin);

    // Tóc / mũ
    let hairHat = null;
    const hairStyle = look.hair || "cap";
    if (hairStyle !== "bald" || look.beard) {
      const hatMask = createMask(CHAR_W, CHAR_H);
      if (hairStyle !== "bald") {
        paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
          const cap = sdHairCap(x, y, { topBrimD: 0.24, leftSideD: 0.2, bottomCutD: 0.1, cornerSmoothD: 0.1, fringe: true, sideTaperD: 0 });
          if (hairStyle !== "bun") return cap;
          return smin(cap, sdCircle(x, y, headCx - D * 0.05, headCy - D * 0.56, D * 0.17), D * 0.04);
        });
      }
      const hatRes = renderHairBlock(hatMask, () => hairCol);
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.42 });
      if (look.beard) {
        const beardMask = createMask(CHAR_W, CHAR_H);
        renderScallopBeard(ctx, beardMask, 0.22, 0.4, 0.9);
        const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.82, () => hairCol);
        compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);
      }
      hairHat = hatRes.rgba;
    }

    return {
      prop,
      body: bodyRes.rgba,
      head: headRes.rgba,
      hairHat,
      noHand: !prop,
      mouthOpts: { mode: look.beard ? "bearded" : "standard" }
    };
  };
}
