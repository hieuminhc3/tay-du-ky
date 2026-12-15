/**
 * Mức 2 high-quality Chibi character renderers for the 20 supporting Tây Du Ký characters
 * (Groups A + B from full script audit of `kich-ban/ngo-khong-yeu-di.md`).
 */
import {
  createMask,
  createRgba,
  compositeRgba,
  drawCapsuleStroke,
  drawFilledCircle,
  drawFilledEllipse,
  drawQuadBezierStroke,
  drawSoftRadialGlow,
  mixRgba,
  paintSdfToMask,
  sdCircle,
  sdEllipse,
  sdRotatedEllipse,
  sdRoundedBox,
  sdSegment,
  smin,
  smoothstep,
  warmShade,
  warmTint
} from "./chibi-engine.mjs";

export function createSupportingRenderers({
  staffGeometry,
  drawBeltAndHemSeams,
  renderStandardHead,
  renderScallopBeard
}) {
  return {
    // 22. PHẬT DI LẶC (Chủ Hoàng Mi Đại Vương, giữ Túi Nhân Chủng)
    "phat-di-lac": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.48;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Túi Nhân Chủng (chubby cream sack tied with red cord)
      const sx = handCx + D * 0.05;
      const sy = handCy + D * 0.04;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const sack = sdEllipse(x, y, sx, sy + D * 0.12, D * 0.21, D * 0.23);
        const neck = sdRoundedBox(x, y, sx, sy - D * 0.11, D * 0.08, D * 0.055, D * 0.03);
        const frillL = sdRotatedEllipse(x, y, sx - D * 0.065, sy - D * 0.19, D * 0.07, D * 0.045, -0.35);
        const frillR = sdRotatedEllipse(x, y, sx + D * 0.065, sy - D * 0.19, D * 0.07, D * 0.045, 0.35);
        return smin(sack, smin(neck, Math.min(frillL, frillR), D * 0.025), D * 0.035);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        if (Math.abs(y - (sy - D * 0.11)) < D * 0.036) return colors.secondary;
        return colors.accent;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: sx, refY: sy });

      // Body: Open saffron robe exposing cheerful round belly + big wooden prayer beads
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        // Exposed round cheerful belly center
        if (y < beltY - beltHalf && sdEllipse(x, y, bodyCx + D * 0.07, bodyTopY + D * 0.31, D * 0.22, D * 0.26) < 0) {
          return colors.skin;
        }
        return colors.primary;
      });
      const ov = createRgba(CHAR_W, CHAR_H);
      // Belly navel & robe lapels
      drawQuadBezierStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.12, bodyTopY + D * 0.04, bodyCx - D * 0.17, bodyTopY + D * 0.30, bodyCx - D * 0.10, beltY - beltHalf, INNER_STROKE_W, colInnerInk);
      drawQuadBezierStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.24, bodyTopY + D * 0.04, bodyCx + D * 0.31, bodyTopY + D * 0.30, bodyCx + D * 0.24, beltY - beltHalf, INNER_STROKE_W, colInnerInk);
      drawQuadBezierStroke(ov, CHAR_W, CHAR_H, bodyCx + D * 0.03, beltY - beltHalf - D * 0.08, bodyCx + D * 0.07, beltY - beltHalf - D * 0.05, bodyCx + D * 0.11, beltY - beltHalf - D * 0.08, INNER_STROKE_W * 0.9, colInnerInk);
      // Big wooden mala beads around neck
      for (let i = 0; i < 7; i += 1) {
        const t = i / 6;
        const bx = bodyCx - D * 0.16 + t * D * 0.44;
        const by = bodyTopY + D * 0.10 + Math.sin(t * Math.PI) * D * 0.17;
        drawFilledCircle(ov, CHAR_W, CHAR_H, bx, by, D * 0.044, colInnerInk);
        drawFilledCircle(ov, CHAR_W, CHAR_H, bx, by, D * 0.032, colors.wood);
        drawFilledCircle(ov, CHAR_W, CHAR_H, bx + D * 0.009, by - D * 0.010, D * 0.010, [255, 240, 220, 170]);
      }
      applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.15 });
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.primary);

      // Head: Bald shiny head + iconic long auspicious earlobes
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdEllipse(x, y, headCx - D * 0.49, headCy + D * 0.10, D * 0.095, D * 0.22);
        const earR = sdEllipse(x, y, headCx + D * 0.49, headCy + D * 0.09, D * 0.085, D * 0.19);
        return smin(h, Math.min(earL, earR), D * 0.03);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { shadowStrength: 0.13, highlightStrength: 0.30 });
      // Bald scalp shine
      const hOv = createRgba(CHAR_W, CHAR_H);
      drawFilledEllipse(hOv, CHAR_W, CHAR_H, headCx - D * 0.10, headCy - D * 0.33, D * 0.11, D * 0.055, [255, 252, 242, 160]);
      applyClampedOverlay(headRes.rgba, hOv, headRes.smoothed);

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: null, mouthOpts: { mode: "standard" } };
    },

    // 23. VĂN THÙ BỒ TÁT (Chủ Sư Tử Xanh)
    "van-thu-bo-tat": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Flowing golden celestial silk ribbon
      const backMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
        smin(
          sdRotatedEllipse(x, y, bodyCx - D * 0.40, bodyTopY + D * 0.36, D * 0.16, D * 0.38, 0.28),
          sdRotatedEllipse(x, y, bodyCx + D * 0.36, bodyTopY + D * 0.28, D * 0.14, D * 0.30, -0.32),
          D * 0.06
        )
      );
      const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.88, () => colors.secondary);

      // Prop: Trí Tuệ Bảo Kiếm (golden wisdom sword)
      const st = staffGeometry(ctx, 12, 0.46);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const handle = sdSegment(x, y, handCx - st.ux * D * 0.22, handCy - st.uy * D * 0.22, handCx + st.ux * D * 0.10, handCy + st.uy * D * 0.10) - D * 0.04;
        const guard = sdSegment(x, y, handCx + st.ux * D * 0.12 - st.nx * D * 0.14, handCy + st.uy * D * 0.12 - st.ny * D * 0.14, handCx + st.ux * D * 0.12 + st.nx * D * 0.14, handCy + st.uy * D * 0.12 + st.ny * D * 0.14) - D * 0.034;
        const blade = sdSegment(x, y, handCx + st.ux * D * 0.14, handCy + st.uy * D * 0.14, st.tx, st.ty) - D * 0.056;
        const tip = sdCircle(x, y, st.tx + st.ux * D * 0.06, st.ty + st.uy * D * 0.06, D * 0.036);
        return smin(Math.min(handle, guard), smin(blade, tip, D * 0.03), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const along = (x - handCx) * st.ux + (y - handCy) * st.uy;
        if (along > D * 0.16) return warmTint(colors.secondary, 0.24);
        if (along < D * 0.08) return colors.hemDark;
        return colors.secondary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Jade-teal Bodhisattva robe + ivory shawl + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const diagY = bodyTopY + D * 0.18 + (x - (bodyCx - D * 0.22)) * 0.68;
        if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.055) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head + golden urna dot
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.14 });
      drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.21, D * 0.032, colors.secondary);

      // HairHat: Black Bodhisattva hair + Five-Buddha gold crown with teal jewel
      const VT_CAP = { topBrimD: 0.28, leftSideD: 0.24, bottomCutD: 0.42, cornerSmoothD: 0.12, archCurve: 0.11, fringeDepthD: 0.065 };
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, VT_CAP);
        const bun = sdEllipse(x, y, headCx - D * 0.01, headCy - D * 0.56, D * 0.16, D * 0.16);
        const c1 = sdEllipse(x, y, headCx + D * 0.02, headCy - D * 0.48, D * 0.13, D * 0.15);
        const cL = sdEllipse(x, y, headCx - D * 0.16, headCy - D * 0.44, D * 0.10, D * 0.12);
        const cR = sdEllipse(x, y, headCx + D * 0.19, headCy - D * 0.43, D * 0.10, D * 0.12);
        return smin(smin(cap, bun, D * 0.03), Math.min(c1, cL, cR), D * 0.025);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.47, D * 0.055) < 0) return colors.primary;
        if (y < headCy - D * 0.34 && x > headCx - D * 0.26 && x < headCx + D * 0.30) return colors.secondary;
        return colors.hair;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.52 });
      applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...VT_CAP, hairCol: colors.hair, strandLenD: 0.10, clipFn: (x, y) => y > headCy - D * 0.34 });

      return { back: backRes.rgba, prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
    },

    // 24. PHỔ HIỀN BỒ TÁT (Chủ Voi Trắng)
    "pho-hien-bo-tat": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Crimson-gold flowing silk ribbon
      const backMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
        smin(
          sdRotatedEllipse(x, y, bodyCx - D * 0.38, bodyTopY + D * 0.42, D * 0.18, D * 0.40, 0.24),
          sdRotatedEllipse(x, y, bodyCx + D * 0.34, bodyTopY + D * 0.30, D * 0.13, D * 0.28, -0.28),
          D * 0.06
        )
      );
      const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.88, () => colors.secondary);

      // Prop: Như Ý Ngọc (S-curved golden ruyi scepter)
      const rx = handCx + D * 0.03;
      const ry = handCy - D * 0.04;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const s1 = sdSegment(x, y, rx - D * 0.04, ry + D * 0.24, rx + D * 0.05, ry - D * 0.16) - D * 0.042;
        const head = sdEllipse(x, y, rx + D * 0.08, ry - D * 0.24, D * 0.13, D * 0.09);
        const curl = sdCircle(x, y, rx - D * 0.02, ry - D * 0.24, D * 0.065);
        return smin(s1, smin(head, curl, D * 0.03), D * 0.025);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        if (sdCircle(x, y, rx + D * 0.08, ry - D * 0.24, D * 0.045) < 0) return colors.secondary;
        return colors.accent;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: rx, refY: ry });

      // Body: Cream robe + crimson-gold draped kasaya sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const diagY = bodyTopY + D * 0.15 + (x - (bodyCx - D * 0.24)) * 0.72;
        if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.07) {
          return Math.abs(y - diagY) > D * 0.048 ? colors.accent : colors.secondary;
        }
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.15 });
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head + crimson urna dot
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.14 });
      drawFilledCircle(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.21, D * 0.032, colors.secondary);

      // HairHat: Black soft hair + golden lotus crown with crimson jewel
      const PH_CAP = { topBrimD: 0.275, leftSideD: 0.23, bottomCutD: 0.44, cornerSmoothD: 0.13, archCurve: 0.11, fringeDepthD: 0.065 };
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, PH_CAP);
        const bun = sdEllipse(x, y, headCx - D * 0.01, headCy - D * 0.56, D * 0.155, D * 0.145);
        const lotus = sdEllipse(x, y, headCx + D * 0.03, headCy - D * 0.45, D * 0.21, D * 0.12);
        const tip = sdEllipse(x, y, headCx + D * 0.03, headCy - D * 0.55, D * 0.09, D * 0.12);
        return smin(smin(cap, bun, D * 0.03), smin(lotus, tip, D * 0.03), D * 0.025);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.03, headCy - D * 0.45, D * 0.05) < 0) return colors.secondary;
        if (y < headCy - D * 0.34 && x > headCx - D * 0.21 && x < headCx + D * 0.26) return colors.accent;
        return colors.hair;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.25, glossY: headCy - D * 0.52 });
      applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...PH_CAP, hairCol: colors.hair, strandLenD: 0.10, clipFn: (x, y) => y > headCy - D * 0.34 });

      return { back: backRes.rgba, prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
    },

    // 25. SƯ TỬ XANH (Thanh Sư — Đại vương Sư Đà Lĩnh)
    "su-tu-xanh": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Đại Đao (broad curved war blade)
      const st = staffGeometry(ctx, 12, 0.36);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.045;
        const blade = sdRotatedEllipse(x, y, st.tx + st.ux * D * 0.16 + st.nx * D * 0.05, st.ty + st.uy * D * 0.16 + st.ny * D * 0.05, D * 0.11, D * 0.22, -0.22);
        return smin(shaft, blade, D * 0.025);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        return fromTop > -D * 0.02 ? colors.steel : colors.hemDark;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Deep teal armor + gold shoulders + crimson belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
        if (y < bodyTopY + D * 0.18) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

      // Head: Blue-green lion face + snout & dark lion nose
      const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [28, 76, 82, 255] });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.15, D * 0.14, D * 0.085, warmTint(colors.skin, 0.22));
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.12, D * 0.068, D * 0.044, colInnerInk);

      // HairHat: Scalloped blue-teal lion mane halo + round lion ears
      const maneMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(maneMask, CHAR_W, CHAR_H, (x, y) => {
        let d = Infinity;
        for (let i = 0; i < 10; i += 1) {
          const ang = -Math.PI * 0.95 + (i / 9) * Math.PI * 1.45;
          const mx = headCx + Math.cos(ang) * D * 0.48;
          const my = headCy + Math.sin(ang) * D * 0.48;
          const lobe = sdCircle(x, y, mx, my, D * 0.175);
          d = d === Infinity ? lobe : smin(d, lobe, D * 0.04);
        }
        // Cut out front face circle so face stays clean
        const faceCut = -sdCircle(x, y, headCx + D * 0.08, headCy + D * 0.03, D * 0.44);
        const earL = sdCircle(x, y, headCx - D * 0.34, headCy - D * 0.36, D * 0.125);
        const earR = sdCircle(x, y, headCx + D * 0.32, headCy - D * 0.36, D * 0.115);
        return Math.min(Math.max(d, faceCut), earL, earR);
      });
      const maneRes = renderOutlinedMask(maneMask, OUTLINE_W * 0.88, (x, y) => {
        if (sdCircle(x, y, headCx - D * 0.34, headCy - D * 0.36, D * 0.07) < 0 || sdCircle(x, y, headCx + D * 0.32, headCy - D * 0.36, D * 0.065) < 0) {
          return colors.skin;
        }
        return colors.primary;
      });
      applyHairHatCelShading(maneRes.rgba, maneRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.48 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: maneRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout" } };
    },

    // 26. VOI TRẮNG (Bạch Tượng — Nhị vương Sư Đà Lĩnh)
    "voi-trang": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Điểm Cương Trường Thương
      const st = staffGeometry(ctx, 12, 0.38);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.045;
        const tip = sdRotatedEllipse(x, y, st.tx + st.ux * D * 0.16, st.ty + st.uy * D * 0.16, D * 0.07, D * 0.18, -0.21);
        const tassel = sdCircle(x, y, st.tx - st.ux * D * 0.02, st.ty - st.uy * D * 0.02, D * 0.065);
        return smin(shaft, Math.min(tip, tassel), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        if (fromTop > D * 0.03) return colors.steel;
        if (fromTop > -D * 0.08) return colors.primary;
        return colors.secondary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Royal crimson armor + gold trim & belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.17) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.skin);

      // Head: Ivory elephant head + big fan ears (pink inner) + cute curved trunk + two small tusks
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdRotatedEllipse(x, y, headCx - D * 0.48, headCy + D * 0.04, D * 0.22, D * 0.32, 0.22);
        const earR = sdRotatedEllipse(x, y, headCx + D * 0.48, headCy + D * 0.03, D * 0.15, D * 0.25, -0.22);
        return smin(h, Math.min(earL, earR), D * 0.04);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
        if (sdRotatedEllipse(x, y, headCx - D * 0.49, headCy + D * 0.05, D * 0.13, D * 0.21, 0.22) < 0) return colors.earPink;
        return colors.skin;
      });
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { shadowStrength: 0.14 });

      // Trunk + small tusks drawn cleanly on face
      const trunkMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(trunkMask, CHAR_W, CHAR_H, (x, y) => {
        const t1 = sdSegment(x, y, faceCx, eyeY + D * 0.10, faceCx + D * 0.08, eyeY + D * 0.26) - D * 0.068;
        const t2 = sdSegment(x, y, faceCx + D * 0.08, eyeY + D * 0.26, faceCx + D * 0.19, eyeY + D * 0.21) - D * 0.052;
        const tuskL = sdSegment(x, y, faceCx - D * 0.12, eyeY + D * 0.18, faceCx - D * 0.19, eyeY + D * 0.25) - D * 0.032;
        const tuskR = sdSegment(x, y, faceCx + D * 0.14, eyeY + D * 0.17, faceCx + D * 0.22, eyeY + D * 0.23) - D * 0.028;
        return Math.min(smin(t1, t2, D * 0.035), tuskL, tuskR);
      });
      const trunkRes = renderOutlinedMask(trunkMask, OUTLINE_W * 0.72, (x, y) => {
        if (Math.abs(x - faceCx) > D * 0.11 && y > eyeY + D * 0.16 && x < faceCx + D * 0.12) return colors.white;
        return warmTint(colors.skin, 0.10);
      }, ctx.GAUSS_SIGMA * 0.6);
      compositeRgba(headRes.rgba, CHAR_W, CHAR_H, trunkRes.rgba, CHAR_W, CHAR_H);

      // HairHat: Small golden elephant crown headband on top of head
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const band = sdRoundedBox(x, y, headCx + D * 0.03, headCy - D * 0.38, D * 0.28, D * 0.055, D * 0.035);
        const crest = sdEllipse(x, y, headCx + D * 0.03, headCy - D * 0.49, D * 0.11, D * 0.10);
        return smin(band, crest, D * 0.025);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.85, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.03, headCy - D * 0.47, D * 0.042) < 0) return colors.primary;
        return colors.secondary;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.50 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout", yOffsetD: 0.30 } };
    },

    // 27. HỔ LỰC ĐẠI TIÊN (Đạo sĩ nước Xa Trì — Hổ vàng)
    "ho-luc-dai-tien": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Daoist whisk (Phất trần)
      const st = staffGeometry(ctx, 12, 0.36);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.034;
        const w1 = sdEllipse(x, y, st.tx + st.ux * D * 0.13, st.ty + st.uy * D * 0.13, D * 0.145, D * 0.135);
        const w2 = sdCircle(x, y, st.tx + st.ux * D * 0.22, st.ty + st.uy * D * 0.22, D * 0.09);
        return smin(shaft, smin(w1, w2, D * 0.04), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        return fromTop > -D * 0.02 ? colors.muzzle : colors.stripe;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Moss-green Daoist robe + cream crossed collar + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const collar = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.06)) * 0.65;
        if (y < collar && x > bodyCx - D * 0.14) return colors.muzzle;
        return colors.primary;
      });
      const ov = createRgba(CHAR_W, CHAR_H);
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.18, bodyTopY + D * 0.10, bodyCx + D * 0.34, beltY - beltHalf, INNER_STROKE_W * 0.9, colInnerInk);
      applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.stripe);

      // Head: Orange tiger head + round tiger ears + white muzzle + "Vương" forehead stripes
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdCircle(x, y, headCx - D * 0.35, headCy - D * 0.38, D * 0.14);
        const earR = sdCircle(x, y, headCx + D * 0.33, headCy - D * 0.38, D * 0.13);
        return smin(h, Math.min(earL, earR), D * 0.03);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
        if (sdCircle(x, y, headCx - D * 0.35, headCy - D * 0.38, D * 0.072) < 0 || sdCircle(x, y, headCx + D * 0.33, headCy - D * 0.38, D * 0.066) < 0) return colors.muzzle;
        if (sdEllipse(x, y, faceCx, eyeY + D * 0.15, D * 0.24, D * 0.17) < 0) return colors.muzzle;
        return colors.skin;
      });
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: false, shadowStrength: 0.15 });
      const hOv = createRgba(CHAR_W, CHAR_H);
      // Forehead "王" tiger stripes + cheek stripes
      const fy = headCy - D * 0.28;
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx - D * 0.10, fy - D * 0.06, faceCx + D * 0.10, fy - D * 0.06, D * 0.022, colors.stripe);
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx - D * 0.08, fy, faceCx + D * 0.08, fy, D * 0.022, colors.stripe);
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx - D * 0.10, fy + D * 0.06, faceCx + D * 0.10, fy + D * 0.06, D * 0.022, colors.stripe);
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx, fy - D * 0.07, faceCx, fy + D * 0.07, D * 0.022, colors.stripe);
      // Cheek stripes
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, headCx - D * 0.44, eyeY + D * 0.05, headCx - D * 0.28, eyeY + D * 0.07, D * 0.024, colors.stripe);
      drawCapsuleStroke(hOv, CHAR_W, CHAR_H, headCx - D * 0.42, eyeY + D * 0.13, headCx - D * 0.28, eyeY + D * 0.14, D * 0.022, colors.stripe);
      applyClampedOverlay(headRes.rgba, hOv, headRes.smoothed);
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.125, D * 0.062, D * 0.042, colInnerInk);

      // HairHat: Daoist topknot + wooden hairpin
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const bun = sdEllipse(x, y, headCx, headCy - D * 0.54, D * 0.13, D * 0.12);
        const pin = sdSegment(x, y, headCx - D * 0.22, headCy - D * 0.54, headCx + D * 0.22, headCy - D * 0.54) - D * 0.024;
        return Math.min(bun, pin);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.85, (x, y) => {
        if (Math.abs(x - headCx) > D * 0.12) return colors.secondary;
        return colors.stripe;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.56 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout" } };
    },

    // 28. LỘC LỰC ĐẠI TIÊN (Đạo sĩ nước Xa Trì — Hươu)
    "loc-luc-dai-tien": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Kiếm gỗ đào (peach-wood Daoist sword)
      const st = staffGeometry(ctx, 12, 0.42);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const handle = sdSegment(x, y, handCx - st.ux * D * 0.18, handCy - st.uy * D * 0.18, handCx + st.ux * D * 0.10, handCy + st.uy * D * 0.10) - D * 0.036;
        const guard = sdSegment(x, y, handCx + st.ux * D * 0.10 - st.nx * D * 0.12, handCy + st.uy * D * 0.10 - st.ny * D * 0.12, handCx + st.ux * D * 0.10 + st.nx * D * 0.12, handCy + st.uy * D * 0.10 + st.ny * D * 0.12) - D * 0.03;
        const blade = sdSegment(x, y, handCx + st.ux * D * 0.12, handCy + st.uy * D * 0.12, st.tx, st.ty) - D * 0.05;
        return smin(Math.min(handle, guard), blade, D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const along = (x - handCx) * st.ux + (y - handCy) * st.uy;
        return along > D * 0.12 ? colors.horn : colors.accent;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Indigo-purple Daoist robe + cream collar + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
        const collar = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.06)) * 0.65;
        if (y < collar && x > bodyCx - D * 0.14) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

      // Head: Warm fawn deer head + deer ears + cream muzzle + cute spots
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdRotatedEllipse(x, y, headCx - D * 0.44, headCy - D * 0.22, D * 0.16, D * 0.085, 0.35);
        const earR = sdRotatedEllipse(x, y, headCx + D * 0.43, headCy - D * 0.22, D * 0.14, D * 0.075, -0.35);
        return smin(h, Math.min(earL, earR), D * 0.03);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, (x, y) => {
        if (sdEllipse(x, y, faceCx, eyeY + D * 0.15, D * 0.22, D * 0.15) < 0) return colors.secondary;
        return colors.skin;
      });
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: false, shadowStrength: 0.14 });
      const hOv = createRgba(CHAR_W, CHAR_H);
      drawFilledCircle(hOv, CHAR_W, CHAR_H, headCx - D * 0.28, headCy - D * 0.16, D * 0.036, colors.secondary);
      drawFilledCircle(hOv, CHAR_W, CHAR_H, headCx - D * 0.20, headCy - D * 0.26, D * 0.028, colors.secondary);
      applyClampedOverlay(headRes.rgba, hOv, headRes.smoothed);
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.125, D * 0.056, D * 0.038, colInnerInk);

      // HairHat: Branching deer antlers + small golden Daoist crown
      const hatMask = createMask(CHAR_W, CHAR_H);
      const deerAntler = (x, y, s) => {
        const bx = headCx + s * D * 0.20, by = headCy - D * 0.40;
        const tx = headCx + s * D * 0.38, ty = headCy - D * 0.74;
        let d = sdSegment(x, y, bx, by, tx, ty) - D * 0.038;
        d = smin(d, sdSegment(x, y, bx + s * D * 0.08, by - D * 0.16, bx + s * D * 0.24, by - D * 0.24) - D * 0.03, D * 0.02);
        d = smin(d, sdSegment(x, y, bx + s * D * 0.14, by - D * 0.26, bx + s * D * 0.07, by - D * 0.40) - D * 0.028, D * 0.02);
        return d;
      };
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const crown = sdRoundedBox(x, y, headCx, headCy - D * 0.48, D * 0.13, D * 0.08, D * 0.04);
        return Math.min(deerAntler(x, y, -1), deerAntler(x, y, 1), crown);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.86, (x, y) => {
        if (Math.abs(x - headCx) < D * 0.14 && y > headCy - D * 0.56) return colors.accent;
        return colors.horn;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.20, glossY: headCy - D * 0.58 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout" } };
    },

    // 29. DƯƠNG LỰC ĐẠI TIÊN (Đạo sĩ nước Xa Trì — Dê)
    "duong-luc-dai-tien": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Daoist ritual banner (Cờ hiệu cầu đạo)
      const st = staffGeometry(ctx, 12, 0.44);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.032;
        const flag = sdRoundedBox(x, y, st.tx + st.nx * D * 0.13 - st.ux * D * 0.12, st.ty + st.ny * D * 0.13 - st.uy * D * 0.12, D * 0.13, D * 0.18, D * 0.03);
        return Math.min(shaft, flag);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const perp = (x - st.tx) * st.nx + (y - st.ty) * st.ny;
        if (perp > D * 0.03) return colors.secondary;
        return colors.hemDark;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Earth-brown Daoist robe + slate-teal collar + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const collar = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.06)) * 0.65;
        if (y < collar && x > bodyCx - D * 0.14) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head: Cream goat face + drooping goat ears + little goat nose
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdRotatedEllipse(x, y, headCx - D * 0.46, headCy + D * 0.02, D * 0.14, D * 0.075, -0.35);
        const earR = sdRotatedEllipse(x, y, headCx + D * 0.46, headCy + D * 0.01, D * 0.12, D * 0.068, 0.35);
        return smin(h, Math.min(earL, earR), D * 0.03);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { subtleCheeks: false, shadowStrength: 0.14 });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.13, D * 0.052, D * 0.036, colInnerInk);

      // HairHat: Curved back-swept goat horns + pointed white goatee beard
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const hL1 = sdSegment(x, y, headCx - D * 0.22, headCy - D * 0.38, headCx - D * 0.36, headCy - D * 0.64) - D * 0.056;
        const hL2 = sdSegment(x, y, headCx - D * 0.36, headCy - D * 0.64, headCx - D * 0.50, headCy - D * 0.56) - D * 0.040;
        const hR1 = sdSegment(x, y, headCx + D * 0.22, headCy - D * 0.38, headCx + D * 0.36, headCy - D * 0.64) - D * 0.056;
        const hR2 = sdSegment(x, y, headCx + D * 0.36, headCy - D * 0.64, headCx + D * 0.48, headCy - D * 0.56) - D * 0.040;
        const crown = sdEllipse(x, y, headCx, headCy - D * 0.48, D * 0.11, D * 0.08);
        return Math.min(smin(hL1, hL2, D * 0.03), smin(hR1, hR2, D * 0.03), crown);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.86, (x, y) => {
        if (Math.abs(x - headCx) < D * 0.12 && y > headCy - D * 0.56) return colors.accent;
        return colors.horn;
      });
      const beardMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(beardMask, CHAR_W, CHAR_H, (x, y) => {
        const b1 = sdEllipse(x, y, faceCx, eyeY + D * 0.33, D * 0.11, D * 0.15);
        const b2 = sdCircle(x, y, faceCx, eyeY + D * 0.46, D * 0.068);
        return smin(b1, b2, D * 0.04);
      });
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.84, () => colors.white);
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.20, glossY: headCy - D * 0.58 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "bearded" } };
    },

    // 30. TÊN CƯỚP (Sáu tên cướp Hồi 14 & toán cướp Hồi 56)
    "ten-cuop": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Curved bandit machete (Đao cướp)
      const st = staffGeometry(ctx, 14, 0.34);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const handle = sdSegment(x, y, handCx - st.ux * D * 0.18, handCy - st.uy * D * 0.18, handCx + st.ux * D * 0.08, handCy + st.uy * D * 0.08) - D * 0.04;
        const guard = sdCircle(x, y, handCx + st.ux * D * 0.08, handCy + st.uy * D * 0.08, D * 0.065);
        const blade = sdRotatedEllipse(x, y, handCx + st.ux * D * 0.34 + st.nx * D * 0.04, handCy + st.uy * D * 0.34 + st.ny * D * 0.04, D * 0.105, D * 0.28, -0.26);
        return smin(Math.min(handle, guard), blade, D * 0.025);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        const along = (x - handCx) * st.ux + (y - handCy) * st.uy;
        return along > D * 0.10 ? colors.steel : colors.accent;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Rugged brown-grey bandit tunic + tan cross-strap + red sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const strapY = bodyTopY + D * 0.14 + (x - (bodyCx - D * 0.26)) * 0.72;
        if (y < beltY - beltHalf && Math.abs(y - strapY) <= D * 0.055) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head + rough dark chin stubble beard
      const headRes = renderStandardHead(ctx, colors.skin);
      const beardMask = createMask(CHAR_W, CHAR_H);
      renderScallopBeard(ctx, beardMask, 0.22, 0.36, 0.82);
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.82, () => colors.hemDark);

      // HairHat: Crimson bandit bandana tied with side knot + loose ends
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, { topBrimD: 0.25, leftSideD: 0.18, bottomCutD: 0.12, cornerSmoothD: 0.10, fringe: false, sideTaperD: 0 });
        const knot = sdCircle(x, y, headCx - D * 0.45, headCy - D * 0.25, D * 0.085);
        const tail1 = sdRotatedEllipse(x, y, headCx - D * 0.56, headCy - D * 0.16, D * 0.12, D * 0.055, -0.45);
        const tail2 = sdRotatedEllipse(x, y, headCx - D * 0.54, headCy - D * 0.33, D * 0.11, D * 0.05, 0.35);
        return smin(cap, Math.min(knot, tail1, tail2), D * 0.025);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        const dy = y - (headCy - D * 0.25);
        if (Math.abs(dy) < D * 0.045) return colors.accent;
        return colors.secondary;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.20, glossY: headCy - D * 0.44 });
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, browOpts: { thickScale: 1.15 }, mouthOpts: { mode: "bearded" } };
    },

    // 31. CỰ LINH THẦN (Tiên phong thiên đình cầm rìu lớn)
    "cu-linh-than": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Giant Xuanhua Battle Axe (Tuyên Hoa Phủ)
      const st = staffGeometry(ctx, 12, 0.42);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.05;
        const axHead = sdEllipse(x, y, st.tx + st.nx * D * 0.14 - st.ux * D * 0.04, st.ty + st.ny * D * 0.14 - st.uy * D * 0.04, D * 0.19, D * 0.20);
        const axCut = -sdCircle(x, y, st.tx + st.nx * D * 0.02 - st.ux * D * 0.04, st.ty + st.ny * D * 0.02 - st.uy * D * 0.04, D * 0.09);
        const axBack = sdRoundedBox(x, y, st.tx - st.nx * D * 0.09, st.ty - st.ny * D * 0.09, D * 0.08, D * 0.08, D * 0.03);
        return smin(shaft, Math.min(Math.max(axHead, axCut), axBack), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        const perp = (x - st.tx) * st.nx + (y - st.ty) * st.ny;
        if (perp > D * 0.18) return colors.white;
        if (Math.abs(perp) > D * 0.05 && (x - st.tx) * st.ux + (y - st.ty) * st.uy > -D * 0.24) return colors.gold;
        return colors.hemDark;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Heavy steel-blue armor + crimson belt & gold breastplate
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.24) return colors.gold;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.gold);

      // Head + bushy black warrior beard
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.16 });
      const beardMask = createMask(CHAR_W, CHAR_H);
      renderScallopBeard(ctx, beardMask, 0.20, 0.46, 1.12);
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.88, () => colors.hair);

      // HairHat: Bronze-gold heavy helmet + crimson top plume
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, { topBrimD: 0.27, leftSideD: 0.24, bottomCutD: 0.24, cornerSmoothD: 0.10, fringe: false, sideTaperD: 0 });
        const crest = sdEllipse(x, y, headCx + D * 0.01, headCy - D * 0.54, D * 0.16, D * 0.13);
        const plume = sdEllipse(x, y, headCx + D * 0.01, headCy - D * 0.67, D * 0.09, D * 0.10);
        return smin(smin(cap, crest, D * 0.03), plume, D * 0.02);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (y < headCy - D * 0.60) return colors.secondary;
        if (y < headCy - D * 0.28) return colors.gold;
        return colors.primary;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.48 });
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, browOpts: { thickScale: 1.25 }, mouthOpts: { mode: "bearded" } };
    },

    // 32. HỎA ĐỨC TINH QUÂN (Thần lửa đánh Trâu Xanh)
    "hoa-duc-tinh-quan": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Fire Dragon Spear (Hỏa Long Thương)
      const st = staffGeometry(ctx, 12, 0.40);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.042;
        const f1 = sdEllipse(x, y, st.tx + st.ux * D * 0.16, st.ty + st.uy * D * 0.16, D * 0.11, D * 0.20);
        const f2 = sdCircle(x, y, st.tx + st.ux * D * 0.28, st.ty + st.uy * D * 0.28, D * 0.065);
        return smin(shaft, smin(f1, f2, D * 0.03), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        if (fromTop > D * 0.14) return colors.gold;
        if (fromTop > -D * 0.02) return colors.secondary;
        return colors.hemDark;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Blazing crimson armor + flame-orange shoulders + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.gold;
        if (y < bodyTopY + D * 0.20) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.gold, colors.primary);

      // Head + fiery mark on forehead + auburn beard
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.15 });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY - D * 0.21, D * 0.030, D * 0.048, colors.primary);
      const beardMask = createMask(CHAR_W, CHAR_H);
      renderScallopBeard(ctx, beardMask, 0.22, 0.42, 0.92);
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.85, () => colors.hair);

      // HairHat: Golden flame-crested helmet
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, { topBrimD: 0.27, leftSideD: 0.22, bottomCutD: 0.24, cornerSmoothD: 0.10, fringe: false, sideTaperD: 0 });
        const fC = sdEllipse(x, y, headCx + D * 0.02, headCy - D * 0.58, D * 0.13, D * 0.19);
        const fL = sdRotatedEllipse(x, y, headCx - D * 0.15, headCy - D * 0.50, D * 0.09, D * 0.15, 0.30);
        const fR = sdRotatedEllipse(x, y, headCx + D * 0.19, headCy - D * 0.49, D * 0.09, D * 0.14, -0.30);
        return smin(cap, Math.min(fC, fL, fR), D * 0.03);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (y < headCy - D * 0.52) return colors.gold;
        if (y < headCy - D * 0.38) return colors.secondary;
        return colors.primary;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.55 });
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, browOpts: { thickScale: 1.15 }, mouthOpts: { mode: "bearded" } };
    },

    // 33. THỦY ĐỨC TINH QUÂN (Thần nước đánh Trâu Xanh)
    "thuy-duc-tinh-quan": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Water-summoning Vase (Bình Thủy Đức) with aqua splash crest
      const vx = handCx + D * 0.03;
      const vy = handCy - D * 0.04;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const body = sdEllipse(x, y, vx, vy + D * 0.04, D * 0.14, D * 0.17);
        const neck = sdRoundedBox(x, y, vx, vy - D * 0.15, D * 0.06, D * 0.07, D * 0.03);
        const wave = sdEllipse(x, y, vx + D * 0.05, vy - D * 0.28, D * 0.12, D * 0.09);
        return smin(smin(body, neck, D * 0.03), wave, D * 0.03);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        if (y < vy - D * 0.20) return colors.secondary;
        return colors.primary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: vx, refY: vy });

      // Body: Deep ocean-blue armor + aqua wave hem + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        const waveY = hemTopY + D * 0.03 * Math.cos(((x - bodyCx) / D) * Math.PI * 6);
        if (y >= waveY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.accent;
        if (y < bodyTopY + D * 0.18) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.accent, colors.secondary);

      // Head + sleek dark beard
      const headRes = renderStandardHead(ctx, colors.skin);
      const beardMask = createMask(CHAR_W, CHAR_H);
      renderScallopBeard(ctx, beardMask, 0.22, 0.44, 0.90);
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.85, () => colors.hair);

      // HairHat: Official aqua-blue crown hat with aqua wave jewel
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, { topBrimD: 0.28, leftSideD: 0.22, bottomCutD: 0.26, cornerSmoothD: 0.10, fringe: false, sideTaperD: 0 });
        const crown = sdRoundedBox(x, y, headCx + D * 0.02, headCy - D * 0.48, D * 0.20, D * 0.13, D * 0.06);
        const wingL = sdRotatedEllipse(x, y, headCx - D * 0.34, headCy - D * 0.40, D * 0.12, D * 0.05, -0.35);
        const wingR = sdRotatedEllipse(x, y, headCx + D * 0.36, headCy - D * 0.40, D * 0.12, D * 0.05, 0.35);
        return smin(smin(cap, crown, D * 0.03), Math.min(wingL, wingR), D * 0.025);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.46, D * 0.055) < 0) return colors.secondary;
        if (y < headCy - D * 0.32) return colors.primary;
        return colors.hair;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.48 });
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "bearded" } };
    },

    // 34. LA HÁN (Đại diện 18 La Hán)
    "la-han": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Golden bowl holding glowing Kim Đan Sa beads (resting clearly above hand)
      const bx = handCx + D * 0.03;
      const by = handCy - D * 0.21;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const bowl = Math.max(sdEllipse(x, y, bx, by + D * 0.04, D * 0.17, D * 0.12), -(y - (by - D * 0.02)));
        const sand = sdEllipse(x, y, bx, by - D * 0.03, D * 0.13, D * 0.08);
        return smin(bowl, sand, D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        if (y < by - D * 0.01) return warmTint(colors.secondary, 0.30);
        return colors.secondary;
      });
      const glow = createRgba(CHAR_W, CHAR_H);
      drawSoftRadialGlow(glow, CHAR_W, CHAR_H, bx, by - D * 0.05, D * 0.24, D * 0.22, [255, 224, 118, 120], 1.7);
      compositeRgba(glow, CHAR_W, CHAR_H, propRes.rgba, CHAR_W, CHAR_H);
      applyPropCelShading(glow, propRes.smoothed, { refX: bx, refY: by });

      // Body: Ochre-orange Arhat robe + white collar + gold diagonal sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const collar = bodyTopY + D * 0.25 + (x - (bodyCx + D * 0.06)) * 0.58;
        if (y < collar && x > bodyCx - D * 0.14) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.primary);

      // Head: Bald gentle monk head + long earlobes + 6 incense dots
      const headMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(headMask, CHAR_W, CHAR_H, (x, y) => {
        const h = sdCircle(x, y, headCx, headCy, D * 0.5);
        const earL = sdEllipse(x, y, headCx - D * 0.49, headCy + D * 0.09, D * 0.088, D * 0.20);
        return smin(h, earL, D * 0.03);
      });
      const headRes = renderOutlinedMask(headMask, OUTLINE_W, () => colors.skin);
      applyHeadCelShading(headRes.rgba, headRes.smoothed, { shadowStrength: 0.14 });
      const hOv = createRgba(CHAR_W, CHAR_H);
      for (const dx of [-0.07, 0.0, 0.07]) {
        drawFilledCircle(hOv, CHAR_W, CHAR_H, headCx + D * (dx + 0.08), headCy - D * 0.34, D * 0.016, colors.hemDark);
        drawFilledCircle(hOv, CHAR_W, CHAR_H, headCx + D * (dx + 0.08), headCy - D * 0.29, D * 0.016, colors.hemDark);
      }
      applyClampedOverlay(headRes.rgba, hOv, headRes.smoothed);

      return { prop: glow, body: bodyRes.rgba, head: headRes.rgba, hairHat: null, browOpts: { browCol: colors.browWhite, thickScale: 1.25 }, mouthOpts: { mode: "standard" } };
    },

    // 35. HOÀNG MI ĐẠI VƯƠNG (Đồng tử của Phật Di Lặc)
    "hoang-mi-dai-vuong": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, handCx, handCy, OUTLINE_W, colors, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Golden Cymbals (Chũm chọe vàng / Kim Nạo — raised clearly above hand)
      const cx = handCx + D * 0.07;
      const cy = handCy - D * 0.21;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const d1 = sdRotatedEllipse(x, y, cx, cy, D * 0.22, D * 0.11, -0.35);
        const knob = sdCircle(x, y, cx - D * 0.03, cy - D * 0.04, D * 0.068);
        return smin(d1, knob, D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        if (sdCircle(x, y, cx - D * 0.03, cy - D * 0.04, D * 0.048) < 0) return colors.accent;
        return colors.gold;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: cx, refY: cy });

      // Body: Dark purple fake-Buddha robe + red-gold sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const diagY = bodyTopY + D * 0.16 + (x - (bodyCx - D * 0.24)) * 0.72;
        if (y < beltY - beltHalf && Math.abs(y - diagY) <= D * 0.065) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head: Bald demon-monk head
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.16 });

      // HairHat: Small golden diadem circlet on forehead
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const band = sdRoundedBox(x, y, headCx + D * 0.03, headCy - D * 0.35, D * 0.34, D * 0.048, D * 0.03);
        const gem = sdEllipse(x, y, headCx + D * 0.06, headCy - D * 0.42, D * 0.09, D * 0.09);
        return smin(band, gem, D * 0.02);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.85, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.06, headCy - D * 0.41, D * 0.042) < 0) return colors.accent;
        return colors.gold;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.28, glossY: headCy - D * 0.44 });

      // Iconic thick GOLDEN eyebrows!
      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, browOpts: { browCol: colors.secondary, thickScale: 1.55 }, mouthOpts: { mode: "standard" } };
    },

    // 36. KIM MAO HỐNG (Thú cưỡi của Quan Âm)
    "kim-mao-hong": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Lục Lạc Tử Kim (3 purple-gold magic bells raised above hand)
      const bx = handCx + D * 0.07;
      const by = handCy - D * 0.22;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const b1 = sdCircle(x, y, bx, by - D * 0.14, D * 0.09);
        const b2 = sdCircle(x, y, bx - D * 0.08, by + D * 0.04, D * 0.085);
        const b3 = sdCircle(x, y, bx + D * 0.09, by + D * 0.04, D * 0.085);
        const cord = sdSegment(x, y, bx, by - D * 0.22, bx, by + D * 0.02) - D * 0.025;
        return Math.min(b1, b2, b3, cord);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.85, (x, y) => {
        if (y < by - D * 0.05) return colors.accent;
        return colors.gold;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed, { refX: bx, refY: by });

      // Body: Burgundy-violet armor + gold belt & shoulders
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.gold;
        if (y < bodyTopY + D * 0.18) return colors.secondary;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.gold, colors.accent);

      // Head: Radiant golden mythical-beast head
      const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [148, 86, 22, 255] });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.13, D * 0.062, D * 0.042, colInnerInk);

      // HairHat: Flaming orange-gold mane + pointed beast ears
      const maneMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(maneMask, CHAR_W, CHAR_H, (x, y) => {
        let d = Infinity;
        for (let i = 0; i < 8; i += 1) {
          const ang = -Math.PI * 0.92 + (i / 7) * Math.PI * 1.35;
          const lobe = sdCircle(x, y, headCx + Math.cos(ang) * D * 0.49, headCy + Math.sin(ang) * D * 0.49, D * 0.165);
          d = d === Infinity ? lobe : smin(d, lobe, D * 0.04);
        }
        const earL = sdRotatedEllipse(x, y, headCx - D * 0.34, headCy - D * 0.44, D * 0.09, D * 0.17, -0.35);
        const earR = sdRotatedEllipse(x, y, headCx + D * 0.32, headCy - D * 0.44, D * 0.085, D * 0.16, 0.35);
        return Math.min(Math.max(d, -sdCircle(x, y, headCx + D * 0.08, headCy + D * 0.03, D * 0.44)), earL, earR);
      });
      const maneRes = renderOutlinedMask(maneMask, OUTLINE_W * 0.88, () => colors.secondary);
      applyHairHatCelShading(maneRes.rgba, maneRes.smoothed, { glossStrength: 0.25, glossY: headCy - D * 0.50 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: maneRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout" } };
    },

    // 37. SƯ TỬ CHÍN ĐẦU (Cửu Linh Nguyên Thánh)
    "su-tu-chin-dau": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Stylized 9-lobe radial halo mane representing its 9 lion heads!
      const backMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
        let d = Infinity;
        for (let i = 0; i < 9; i += 1) {
          const ang = -Math.PI * 0.5 + (i / 9) * Math.PI * 2;
          const mx = headCx + Math.cos(ang) * D * 0.56;
          const my = headCy + Math.sin(ang) * D * 0.56;
          const lobe = sdCircle(x, y, mx, my, D * 0.175);
          d = d === Infinity ? lobe : smin(d, lobe, D * 0.035);
        }
        return d;
      });
      const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.86, (x, y) => {
        const dist = Math.hypot(x - headCx, y - headCy) / (D * 0.72);
        return dist > 0.75 ? colors.secondary : colors.maneDark;
      });

      // Prop: Ancient bronze scepter (Quyền trượng đồng)
      const st = staffGeometry(ctx, 12, 0.36);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.044;
        const orb = sdCircle(x, y, st.tx + st.ux * D * 0.10, st.ty + st.uy * D * 0.10, D * 0.11);
        return smin(shaft, orb, D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.88, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        return fromTop > 0 ? colors.accent : colors.secondary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Ancient rust-maroon cloak + bronze belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.18) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head: Golden-brown lion face + cream muzzle + lion nose
      const headRes = renderStandardHead(ctx, colors.skin, { subtleCheeks: false, shadeCol: [120, 72, 28, 255] });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.15, D * 0.15, D * 0.09, colors.accent);
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.12, D * 0.068, D * 0.044, colInnerInk);

      // HairHat: Round lion ears + brow tuft
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const earL = sdCircle(x, y, headCx - D * 0.35, headCy - D * 0.38, D * 0.12);
        const earR = sdCircle(x, y, headCx + D * 0.33, headCy - D * 0.38, D * 0.11);
        const tuft = sdEllipse(x, y, headCx + D * 0.02, headCy - D * 0.45, D * 0.17, D * 0.09);
        return Math.min(earL, earR, tuft);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.85, () => colors.maneDark);
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.20, glossY: headCy - D * 0.48 });

      return { back: backRes.rgba, prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout" } };
    },

    // 38. THÁI ẤT CỨU KHỔ THIÊN TÔN (Chủ Sư Tử Chín Đầu)
    "thai-at-thien-ton": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Soft jade celestial halo
      const backRgba = createRgba(CHAR_W, CHAR_H);
      drawSoftRadialGlow(backRgba, CHAR_W, CHAR_H, headCx, headCy - D * 0.04, D * 0.82, D * 0.82, [188, 230, 220, 120], 1.7);
      const haloMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(haloMask, CHAR_W, CHAR_H, (x, y) => sdCircle(x, y, headCx, headCy - D * 0.04, D * 0.62));
      const haloRes = renderOutlinedMask(haloMask, OUTLINE_W * 0.72, () => colors.halo, ctx.GAUSS_SIGMA, mixRgba(colInnerInk, colors.primary, 0.45));
      compositeRgba(backRgba, CHAR_W, CHAR_H, haloRes.rgba, CHAR_W, CHAR_H);

      // Prop: Jade whisk (Phất trần ngọc)
      const st = staffGeometry(ctx, 12, 0.36);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const shaft = sdSegment(x, y, st.bx, st.by, st.tx, st.ty) - D * 0.034;
        const whisk = sdEllipse(x, y, st.tx + st.ux * D * 0.14, st.ty + st.uy * D * 0.14, D * 0.15, D * 0.14);
        return smin(shaft, whisk, D * 0.025);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const fromTop = (x - st.tx) * st.ux + (y - st.ty) * st.uy;
        return fromTop > -D * 0.02 ? colors.accent : colors.secondary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Jade-teal immortal Daoist robe + cream collar + gold belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        const collar = bodyTopY + D * 0.28 + (x - (bodyCx + D * 0.06)) * 0.65;
        if (y < collar && x > bodyCx - D * 0.14) return colors.accent;
        return colors.primary;
      });
      const ov = createRgba(CHAR_W, CHAR_H);
      drawCapsuleStroke(ov, CHAR_W, CHAR_H, bodyCx - D * 0.18, bodyTopY + D * 0.10, bodyCx + D * 0.34, beltY - beltHalf, INNER_STROKE_W * 0.9, colInnerInk);
      applyClampedOverlay(bodyRes.rgba, ov, bodyRes.smoothed);
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head + long silver beard
      const headRes = renderStandardHead(ctx, colors.skin);
      const beardMask = createMask(CHAR_W, CHAR_H);
      renderScallopBeard(ctx, beardMask, 0.21, 0.47, 1.0);
      const beardRes = renderOutlinedMask(beardMask, OUTLINE_W * 0.86, () => colors.accent);

      // HairHat: Silver hair + Golden Nine-Lotus Daoist crown
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, { topBrimD: 0.27, leftSideD: 0.22, bottomCutD: 0.40, cornerSmoothD: 0.12, fringeDepthD: 0.06 });
        const crown = sdEllipse(x, y, headCx + D * 0.01, headCy - D * 0.54, D * 0.18, D * 0.16);
        const topGem = sdCircle(x, y, headCx + D * 0.01, headCy - D * 0.68, D * 0.06);
        return smin(cap, smin(crown, topGem, D * 0.025), D * 0.03);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        if (y < headCy - D * 0.40 && Math.abs(x - headCx) < D * 0.22) return colors.secondary;
        return colors.accent;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.56 });
      compositeRgba(hatRes.rgba, CHAR_W, CHAR_H, beardRes.rgba, CHAR_W, CHAR_H);

      return { back: backRgba, prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "bearded" } };
    },

    // 39. THỎ NGỌC (Thỏ của Hằng Nga giả làm công chúa Thiên Trúc)
    "tho-ngoc": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Prop: Short jade-elixir pestle (Chày giã thuốc)
      const st = staffGeometry(ctx, 14, 0.22);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const rod = sdSegment(x, y, handCx - st.ux * D * 0.26, handCy - st.uy * D * 0.26, handCx + st.ux * D * 0.30, handCy + st.uy * D * 0.30) - D * 0.048;
        const endT = sdCircle(x, y, handCx + st.ux * D * 0.30, handCy + st.uy * D * 0.30, D * 0.068);
        const endB = sdCircle(x, y, handCx - st.ux * D * 0.26, handCy - st.uy * D * 0.26, D * 0.062);
        return smin(rod, Math.min(endT, endB), D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const along = (x - handCx) * st.ux + (y - handCy) * st.uy;
        return Math.abs(along) > D * 0.22 ? colors.secondary : colors.wood;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Peach-pink princess dress + ivory collar + gold bow belt
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.20) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.14 });
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head: Snow-white rabbit head + cute pink bunny nose
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.12 });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.11, D * 0.044, D * 0.032, colors.primary);

      // HairHat: Tall white rabbit ears with pink inner lining + tiny golden princess tiara
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const earL = sdRotatedEllipse(x, y, headCx - D * 0.19, headCy - D * 0.64, D * 0.115, D * 0.30, -0.18);
        const earR = sdRotatedEllipse(x, y, headCx + D * 0.19, headCy - D * 0.64, D * 0.115, D * 0.30, 0.18);
        const tiara = sdEllipse(x, y, headCx + D * 0.01, headCy - D * 0.45, D * 0.13, D * 0.09);
        return Math.min(earL, earR, tiara);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.86, (x, y) => {
        if (sdEllipse(x, y, headCx + D * 0.01, headCy - D * 0.45, D * 0.125, D * 0.085) < 0) return colors.secondary;
        if (sdRotatedEllipse(x, y, headCx - D * 0.19, headCy - D * 0.62, D * 0.058, D * 0.19, -0.18) < 0) return colors.primary;
        if (sdRotatedEllipse(x, y, headCx + D * 0.19, headCy - D * 0.62, D * 0.058, D * 0.19, 0.18) < 0) return colors.primary;
        return colors.skin;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.56 });

      return { prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout", yOffsetD: 0.22 } };
    },

    // 40. HẰNG NGA (Tiên nữ cung Trăng, chủ Thỏ Ngọc)
    "hang-nga": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, handCx, handCy, OUTLINE_W, colors, renderOutlinedMask, renderHairBlock, sdBulletBody, sdHairCap, applyHairDetails, applyBodyCelShading, applyHairHatCelShading, applyPropCelShading } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Moonlit flowing fairy ribbon
      const backMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) =>
        smin(
          sdRotatedEllipse(x, y, bodyCx - D * 0.40, bodyTopY + D * 0.36, D * 0.18, D * 0.42, 0.28),
          sdRotatedEllipse(x, y, bodyCx + D * 0.36, bodyTopY + D * 0.24, D * 0.14, D * 0.32, -0.35),
          D * 0.06
        )
      );
      const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.86, () => colors.accent);

      // Prop: Glowing golden crescent moon (raised cleanly above hand)
      const mx = handCx + D * 0.05;
      const my = handCy - D * 0.24;
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) =>
        Math.max(sdCircle(x, y, mx, my, D * 0.20), -sdCircle(x, y, mx + D * 0.09, my - D * 0.04, D * 0.16))
      );
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.84, () => colors.secondary);
      const glow = createRgba(CHAR_W, CHAR_H);
      drawSoftRadialGlow(glow, CHAR_W, CHAR_H, mx, my, D * 0.30, D * 0.30, [255, 232, 138, 125], 1.7);
      compositeRgba(glow, CHAR_W, CHAR_H, propRes.rgba, CHAR_W, CHAR_H);

      // Body: Moon-blue celestial fairy robe + ivory upper drape + gold sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.22) return colors.accent;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed, { shadowStrength: 0.14 });
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.accent);

      // Head
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.12 });

      // HairHat: Graceful dark fairy updo (two loops + high bun) + golden crescent hairpin
      const HN_CAP = { topBrimD: 0.27, leftSideD: 0.23, bottomCutD: 0.44, cornerSmoothD: 0.13, archCurve: 0.11, fringeDepthD: 0.07, sideTaperD: 0.08 };
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const cap = sdHairCap(x, y, HN_CAP);
        const bunL = sdEllipse(x, y, headCx - D * 0.22, headCy - D * 0.52, D * 0.14, D * 0.14);
        const bunR = sdEllipse(x, y, headCx + D * 0.22, headCy - D * 0.50, D * 0.13, D * 0.13);
        const moon = Math.max(sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.52, D * 0.10), -sdCircle(x, y, headCx + D * 0.06, headCy - D * 0.56, D * 0.08));
        return Math.min(smin(cap, Math.min(bunL, bunR), D * 0.03), moon);
      });
      const hatRes = renderHairBlock(hatMask, (x, y) => {
        const inMoon = sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.52, D * 0.10) < 0 && sdCircle(x, y, headCx + D * 0.06, headCy - D * 0.56, D * 0.08) > 0;
        if (inMoon) return colors.secondary;
        return colors.hair;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.26, glossY: headCy - D * 0.54 });
      applyHairDetails(hatRes.rgba, hatRes.smoothed, { ...HN_CAP, hairCol: colors.hair, strandLenD: 0.12 });

      return { back: backRes.rgba, prop: glow, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, mouthOpts: { mode: "standard" } };
    },

    // 41. CHUỘT ĐỊA DŨNG PHU NHÂN (Kim Tị Bạch Mao Thử)
    "chuot-dia-dung": (ctx) => {
      const { D, P, CHAR_W, CHAR_H, bodyCx, bodyTopY, bodyBottomY, headCx, headCy, faceCx, eyeY, handCx, handCy, OUTLINE_W, INNER_STROKE_W, colors, colInnerInk, renderOutlinedMask, sdBulletBody, applyBodyCelShading, applyHeadCelShading, applyHairHatCelShading, applyPropCelShading, applyClampedOverlay } = ctx;
      const beltY = bodyTopY + D * P.bodyHeightD * P.beltPositionRatio;
      const beltHalf = (D * P.beltThicknessD) * 0.5;
      const hemTopY = bodyBottomY - D * P.hemHeightD;

      // Back: Slim curved mouse tail
      const backMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(backMask, CHAR_W, CHAR_H, (x, y) => {
        const t1 = sdSegment(x, y, bodyCx - D * 0.28, bodyBottomY - D * 0.22, bodyCx - D * 0.62, bodyBottomY - D * 0.34) - D * 0.032;
        const t2 = sdSegment(x, y, bodyCx - D * 0.62, bodyBottomY - D * 0.34, bodyCx - D * 0.70, bodyBottomY - D * 0.56) - D * 0.024;
        return smin(t1, t2, D * 0.03);
      });
      const backRes = renderOutlinedMask(backMask, OUTLINE_W * 0.84, () => colors.earPink);

      // Prop: Silver short sword (Đoản kiếm bạc)
      const st = staffGeometry(ctx, 14, 0.32);
      const propMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(propMask, CHAR_W, CHAR_H, (x, y) => {
        const handle = sdSegment(x, y, handCx - st.ux * D * 0.16, handCy - st.uy * D * 0.16, handCx + st.ux * D * 0.08, handCy + st.uy * D * 0.08) - D * 0.034;
        const guard = sdSegment(x, y, handCx + st.ux * D * 0.08 - st.nx * D * 0.11, handCy + st.uy * D * 0.08 - st.ny * D * 0.11, handCx + st.ux * D * 0.08 + st.nx * D * 0.11, handCy + st.uy * D * 0.08 + st.ny * D * 0.11) - D * 0.028;
        const blade = sdSegment(x, y, handCx + st.ux * D * 0.10, handCy + st.uy * D * 0.10, handCx + st.ux * D * 0.56, handCy + st.uy * D * 0.56) - D * 0.044;
        return smin(Math.min(handle, guard), blade, D * 0.02);
      });
      const propRes = renderOutlinedMask(propMask, OUTLINE_W * 0.86, (x, y) => {
        const along = (x - handCx) * st.ux + (y - handCy) * st.uy;
        return along > D * 0.10 ? colors.steel : colors.secondary;
      });
      applyPropCelShading(propRes.rgba, propRes.smoothed);

      // Body: Rose-plum demoness dress + gold sash
      const bodyMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(bodyMask, CHAR_W, CHAR_H, sdBulletBody);
      const bodyRes = renderOutlinedMask(bodyMask, OUTLINE_W, (x, y) => {
        if (y >= hemTopY) return colors.hemDark;
        if (Math.abs(y - beltY) <= beltHalf) return colors.secondary;
        if (y < bodyTopY + D * 0.20) return colors.earPink;
        return colors.primary;
      });
      applyBodyCelShading(bodyRes.rgba, bodyRes.smoothed);
      drawBeltAndHemSeams(ctx, bodyRes.rgba, bodyRes.smoothed, colors.secondary, colors.earPink);

      // Head: White-grey mouse head + pink nose + delicate whiskers
      const headRes = renderStandardHead(ctx, colors.skin, { shadowStrength: 0.13 });
      drawFilledEllipse(headRes.rgba, CHAR_W, CHAR_H, faceCx, eyeY + D * 0.115, D * 0.046, D * 0.032, colors.earPink);
      const hOv = createRgba(CHAR_W, CHAR_H);
      for (const dir of [-1, 1]) {
        drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx + dir * D * 0.14, eyeY + D * 0.10, faceCx + dir * D * 0.29, eyeY + D * 0.08, INNER_STROKE_W * 0.7, colInnerInk);
        drawCapsuleStroke(hOv, CHAR_W, CHAR_H, faceCx + dir * D * 0.14, eyeY + D * 0.15, faceCx + dir * D * 0.28, eyeY + D * 0.17, INNER_STROKE_W * 0.7, colInnerInk);
      }
      applyClampedOverlay(headRes.rgba, hOv, headRes.smoothed);

      // HairHat: Big round mouse ears (pink inner) + golden floral hair ornament
      const hatMask = createMask(CHAR_W, CHAR_H);
      paintSdfToMask(hatMask, CHAR_W, CHAR_H, (x, y) => {
        const earL = sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.40, D * 0.19);
        const earR = sdCircle(x, y, headCx + D * 0.34, headCy - D * 0.40, D * 0.18);
        const ornament = sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.46, D * 0.10);
        return Math.min(earL, earR, ornament);
      });
      const hatRes = renderOutlinedMask(hatMask, OUTLINE_W * 0.86, (x, y) => {
        if (sdCircle(x, y, headCx + D * 0.02, headCy - D * 0.46, D * 0.095) < 0) return colors.secondary;
        if (sdCircle(x, y, headCx - D * 0.36, headCy - D * 0.40, D * 0.115) < 0 || sdCircle(x, y, headCx + D * 0.34, headCy - D * 0.40, D * 0.108) < 0) return colors.earPink;
        return colors.skin;
      });
      applyHairHatCelShading(hatRes.rgba, hatRes.smoothed, { glossStrength: 0.22, glossY: headCy - D * 0.48 });

      return { back: backRes.rgba, prop: propRes.rgba, body: bodyRes.rgba, head: headRes.rgba, hairHat: hatRes.rgba, handCol: colors.skin, mouthOpts: { mode: "snout", yOffsetD: 0.22 } };
    }
  };
}
