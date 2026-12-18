#!/usr/bin/env node
/**
 * Tạo khung và kiểm tra bộ nhân vật chibi trong thư mục nhân vật của dự án
 * (mặc định `nhan-vat/<slug>/`, đổi được trong video-project.json).
 *
 *   node character-pack.mjs init <slug> [--name ...] [--role ...] [--root <thư mục dự án>]
 *   node character-pack.mjs validate <slug|--all> [--root <thư mục dự án>]
 */
import fs from "node:fs";
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadProject, takeRootArg } from "./project.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, "..");
const ARGV = process.argv.slice(2);
const PROJECT = loadProject(takeRootArg(ARGV));
const WORKSPACE_ROOT = PROJECT.root;
const CHAR_ROOT = PROJECT.charactersDir;
const TEMPLATE_PATH = path.join(SKILL_ROOT, "resources", "character-config.template.json");

const BASE_HEAD_DIAMETER_PX = 193;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_SUFFIX_REGEX = /(?:^|[-_])(v\d+|final|new|copy|bak|old)(?:\.[^.]+)?$/i;

const LAYER_ORDER = [
  { zIndex: 1, id: "bong-do", file: "bong-do.png", pivotRule: "center" },
  { zIndex: 2, id: "phia-sau", file: "phia-sau.png", pivotRule: "body-bottom-center" },
  { zIndex: 3, id: "dao-cu", file: "dao-cu.png", pivotRule: "hand-center" },
  { zIndex: 4, id: "than", file: "than.png", pivotRule: "body-bottom-center" },
  { zIndex: 5, id: "dau", file: "dau.png", pivotRule: "neck-joint" },
  { zIndex: 6, id: "toc-sung", file: "toc-sung.png", pivotRule: "neck-joint" },
  { zIndex: 7, id: "mat", file: "mat-binh-thuong.png", pivotRule: "neck-joint" },
  { zIndex: 8, id: "may", file: "may.png", pivotRule: "neck-joint" },
  { zIndex: 9, id: "ban-tay", file: "ban-tay.png", pivotRule: "hand-center" },
  { zIndex: 10, id: "hieu-ung", file: "hieu-ung.png", pivotRule: "head-center" }
];

function parseArgs(argv) {
  const [command, slug, ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = rest[i + 1];
    if (!next || next.startsWith("--")) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return { command, slug, flags };
}

function validateSlug(slug) {
  if (!slug || !SLUG_REGEX.test(slug)) {
    return "Slug phải là kebab-case không dấu (vd: co-be-ban-hoa).";
  }
  if (VERSION_SUFFIX_REGEX.test(slug)) {
    return `Slug "${slug}" chứa hậu tố phiên bản; không được gắn v1/v2/final.`;
  }
  return null;
}

function buildDefaultMeta(slug, D, proportions) {
  const canvasWidth = Math.round(D * 2.2);
  const canvasHeight = Math.round(D * 2.4);
  const groundY = Math.round(D * 2.25);
  const bodyCenterX = Math.round(canvasWidth * 0.45);
  const bodyBottomY = groundY;
  const bodyTopY = bodyBottomY - D * proportions.bodyHeightD;
  const headCenterX = bodyCenterX + D * proportions.headOffsetXD;
  const headCenterY = bodyTopY + D * proportions.headOverlapTopD - D * 0.5;
  const neckJointY = bodyTopY + D * (proportions.headOverlapTopD * 0.5);
  const handCenterX = headCenterX + D * proportions.handOffsetFromHeadXD;
  const handCenterY = bodyTopY + D * (proportions.bodyHeightD * 0.5);

  const pivots = {
    "center": { x: Math.round(bodyCenterX), y: Math.round(groundY) },
    "body-bottom-center": { x: Math.round(bodyCenterX), y: Math.round(bodyBottomY) },
    "neck-joint": { x: Math.round(headCenterX), y: Math.round(neckJointY) },
    "head-center": { x: Math.round(headCenterX), y: Math.round(headCenterY) },
    "hand-center": { x: Math.round(handCenterX), y: Math.round(handCenterY) }
  };

  return {
    slug,
    draft: true,
    headDiameterPx: D,
    canvas: { width: canvasWidth, height: canvasHeight, groundY },
    pivots,
    layers: LAYER_ORDER.map((layer) => ({
      ...layer,
      pivot: pivots[layer.pivotRule]
    }))
  };
}

function initCharacter(slug, flags) {
  const slugError = validateSlug(slug);
  if (slugError) {
    console.error(`Error: ${slugError}`);
    process.exit(1);
  }

  const charDir = path.join(CHAR_ROOT, slug);
  const layersDir = path.join(charDir, "layers");
  fs.mkdirSync(layersDir, { recursive: true });

  const template = JSON.parse(fs.readFileSync(TEMPLATE_PATH, "utf8"));
  const scaleFactor = flags.scale ? Number(flags.scale) : PROJECT.config.characters.exportScale;
  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) {
    console.error("Error: --scale phải là số dương.");
    process.exit(1);
  }

  const D = Math.round(BASE_HEAD_DIAMETER_PX * scaleFactor);
  template.slug = slug;
  template.name = typeof flags.name === "string" ? flags.name : slug;
  template.role = typeof flags.role === "string" ? flags.role : template.role;
  if (flags.humanoid !== undefined) {
    template.isHumanoid = String(flags.humanoid) !== "false";
  }
  template.scaleFactor = scaleFactor;
  template.headDiameterPx = D;
  template.palette.outline = PROJECT.config.characters.outline;
  if (typeof flags.prop === "string") {
    template.prop.name = flags.prop;
  }

  const configPath = path.join(charDir, "config.json");
  const metaPath = path.join(charDir, "meta.json");
  const force = Boolean(flags.force);

  if (!fs.existsSync(configPath) || force) {
    fs.writeFileSync(configPath, `${JSON.stringify(template, null, 2)}\n`, "utf8");
    console.log(`Wrote ${path.relative(WORKSPACE_ROOT, configPath)}`);
  } else {
    console.log(`Skipped existing ${path.relative(WORKSPACE_ROOT, configPath)} (use --force to overwrite)`);
  }

  if (!fs.existsSync(metaPath) || force) {
    const meta = buildDefaultMeta(slug, D, template.proportions);
    fs.writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`, "utf8");
    console.log(`Wrote ${path.relative(WORKSPACE_ROOT, metaPath)}`);
  } else {
    console.log(`Skipped existing ${path.relative(WORKSPACE_ROOT, metaPath)} (use --force to overwrite)`);
  }
}

function validateCharacter(slug, baseline) {
  const errors = [];
  const warnings = [];

  const slugError = validateSlug(slug);
  if (slugError) errors.push(slugError);

  const charDir = path.join(CHAR_ROOT, slug);
  if (!fs.existsSync(charDir)) {
    console.error(`Error: Không tìm thấy thư mục ${path.relative(WORKSPACE_ROOT, charDir)}`);
    process.exit(1);
  }

  // Check filenames for version suffixes
  for (const entry of fs.readdirSync(charDir, { withFileTypes: true })) {
    const baseName = entry.isDirectory() ? entry.name : path.parse(entry.name).name;
    if (VERSION_SUFFIX_REGEX.test(baseName)) {
      errors.push(`Tên "${entry.name}" chứa hậu tố phiên bản; cần bỏ hậu tố và ghi đè trực tiếp.`);
    }
  }

  const configPath = path.join(charDir, "config.json");
  if (!fs.existsSync(configPath)) {
    errors.push("Thiếu config.json.");
  } else {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
      if (cfg.slug !== slug) errors.push(`config.json slug "${cfg.slug}" không khớp "${slug}".`);
      const expectedD = Math.round(BASE_HEAD_DIAMETER_PX * (cfg.scaleFactor ?? 1));
      if (cfg.headDiameterPx !== expectedD) {
        errors.push(`headDiameterPx=${cfg.headDiameterPx} không khớp 193 * scaleFactor (${expectedD}).`);
      }
      const projectOutline = String(PROJECT.config.characters.outline).toLowerCase();
      const allowedOutlines = new Set([projectOutline, "#060503", "#2b1d14", "#433327", "#4d3b2e", "#3a2418"]);
      if (!allowedOutlines.has(cfg.palette?.outline?.toLowerCase())) {
        errors.push(`Màu viền palette.outline phải là ${PROJECT.config.characters.outline} (màu viền của dự án) hoặc một màu mực cũ #4D3B2E, #433327, #2B1D14, #060503 (hiện tại: ${cfg.palette?.outline}).`);
      }
      const reservedKeys = new Set(["outline", "skin", "background", "backgroundGrid"]);
      const mainColors = Object.entries(cfg.palette || {})
        .filter(([k, v]) => !reservedKeys.has(k) && typeof v === "string")
        .map(([, v]) => v.toLowerCase());
      const uniqueMainColors = new Set(mainColors);
      if (uniqueMainColors.size < 3 || uniqueMainColors.size > 6) {
        warnings.push(`Số màu chủ đạo (ngoài viền/da/nền) nên từ 3–6 màu (hiện có ${uniqueMainColors.size}).`);
      }
      if (!Array.isArray(cfg.traits) || cfg.traits.length < 2 || cfg.traits.length > 4) {
        warnings.push(`Nên khai báo 2–4 đặc điểm nhận diện trong traits (hiện có ${cfg.traits?.length ?? 0}).`);
      }
      const p = cfg.proportions || {};
      const expectedProps = {
        headDiameterD: 1.0,
        bodyHeightD: 1.17,
        headOverlapTopD: 0.06,
        headOffsetXD: 0.15,
        faceOffsetXD: 0.125
      };
      for (const [k, v] of Object.entries(expectedProps)) {
        if (p[k] !== v) {
          errors.push(`proportions.${k} phải bằng ${v} (hiện tại: ${p[k]}).`);
        }
      }
    } catch (err) {
      errors.push(`config.json không hợp lệ: ${err.message}`);
    }
  }

  const sheetPath = path.join(charDir, "sheet.png");
  if (!fs.existsSync(sheetPath)) {
    errors.push("Thiếu sheet.png (bảng tư thế cầm đạo cụ, đứng không tay và 6 biểu cảm).");
  }

  const metaPath = path.join(charDir, "meta.json");
  const layersDir = path.join(charDir, "layers");
  if (fs.existsSync(layersDir)) {
    const layerFiles = fs.readdirSync(layersDir).filter((f) => f.endsWith(".png"));
    for (const lf of layerFiles) {
      if (VERSION_SUFFIX_REGEX.test(path.parse(lf).name)) {
        errors.push(`File lớp "layers/${lf}" chứa hậu tố phiên bản.`);
      }
    }
    if (layerFiles.length > 0 && !fs.existsSync(metaPath)) {
      errors.push("Đã tách lớp trong layers/ nhưng thiếu meta.json.");
    }
  }

  if (fs.existsSync(metaPath)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      // Compare against the production rig independently of the exporter's calculations.
      if (baseline?.[slug]) {
        const { displayName, palette, ...rig } = baseline[slug];
        if (!isDeepStrictEqual(meta, rig)) errors.push("Rig khác với bản đang dùng trong video (characters.manifest).");
      }
      if (!meta.pivots || !Array.isArray(meta.layers)) {
        errors.push("meta.json thiếu pivots hoặc layers.");
      } else {
        const expected = new Set(meta.layers.flatMap(layer => [layer.file, ...(layer.variants || [])]));
        if (meta.layers.some(layer => layer.id === "may")) expected.add("may.png");
        const actual = fs.existsSync(layersDir) ? fs.readdirSync(layersDir).filter(f => f.endsWith(".png")) : [];
        if (!isDeepStrictEqual(expected, new Set(actual))) errors.push("Danh sách PNG không khớp với các lớp và biến thể.");
        for (const name of actual) {
          const png = fs.readFileSync(path.join(layersDir, name));
          if (png.length < 26 || png.toString("ascii", 1, 4) !== "PNG" || png[25] !== 6 ||
              png.readUInt32BE(16) !== meta.canvas.width || png.readUInt32BE(20) !== meta.canvas.height) {
            errors.push("PNG sai định dạng RGBA hoặc sai kích thước canvas: " + name);
          }
        }
      }
    } catch (err) {
      errors.push(`meta.json không hợp lệ: ${err.message}`);
    }
  } else {
    errors.push("Thiếu meta.json.");
  }

  for (const w of warnings) console.warn(`Warning: ${slug} — ${w}`);
  if (errors.length > 0) {
    for (const e of errors) console.error(`Error: ${e}`);
    process.exit(1);
  }
  console.log(`OK: Nhân vật "${slug}" đạt chuẩn chibi-character-creator.`);
}

const { command, slug, flags } = parseArgs(ARGV);
if (command === "init") {
  initCharacter(slug, flags);
} else if (command === "validate") {
  // Bản gom meta.json của dự án (nếu có) để phát hiện rig lệch so với bản đang dùng trong video.
  const manifest = PROJECT.at(PROJECT.config.characters.manifest);
  const baseline = manifest && fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : null;
  if (slug === "--all") {
    if (!fs.existsSync(CHAR_ROOT)) {
      console.log(`Chưa có thư mục nhân vật ${path.relative(WORKSPACE_ROOT, CHAR_ROOT) || "."} trong dự án ${WORKSPACE_ROOT}.`);
      process.exit(0);
    }
    const entries = fs.readdirSync(CHAR_ROOT, { withFileTypes: true });
    const slugs = new Set(entries.filter(entry => entry.isDirectory()).map(entry => entry.name));
    for (const name of Object.keys(baseline ?? {})) slugs.add(name);
    for (const name of slugs) validateCharacter(name, baseline);
    console.log("Đã kiểm tra " + slugs.size + " bộ nhân vật.");
  } else {
    validateCharacter(slug, baseline);
  }
} else {
  console.log("Usage:");
  console.log("  node character-pack.mjs init <slug> [--name \"...\"] [--role \"...\"] [--humanoid true|false] [--scale 1] [--prop \"...\"] [--force]");
  console.log("  node character-pack.mjs validate <slug|--all>");
  process.exit(command ? 1 : 0);
}
