#!/usr/bin/env node
/**
 * Bộ vẽ nhân vật chibi: xuất sheet.png, layers/ và meta.json cho từng nhân vật.
 *
 *   node render-cast.mjs <slug> [<slug> ...] [--root <thư mục dự án>]
 *   node render-cast.mjs --all [--root <thư mục dự án>]
 *
 * Mỗi nhân vật được vẽ bằng nguồn đầu tiên tìm thấy:
 *   1. <thư mục nhân vật>/<slug>/render.mjs  (script vẽ độc lập, chạy riêng)
 *   2. Hàm vẽ trong các mô-đun dự án khai ở "characters.renderers" của video-project.json
 *      (mỗi mô-đun export createRenderers(helpers) trả { "<slug>": (ctx) => layers };
 *       có thể export thêm costumeStyles { slug: style } và costumeSkip { slug: [...] })
 *   3. Bộ vẽ mặc định (default-renderer.mjs): vẽ từ config.json, không cần code
 *
 * Hàm vẽ trả { body, head, hairHat?, prop?, back?, eyeOpts?, browOpts?, mouthOpts?, handCol?, noHand? }.
 *
 * CHIBI_JOBS=4 chạy song song khi dùng --all.
 */
import fs from "node:fs";
import { execFileSync, fork } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createChibiContext } from "./chibi-engine.mjs";
import * as helpers from "./chibi-helpers.mjs";
import { createDefaultRenderer } from "./default-renderer.mjs";
import { loadProject, takeRootArg } from "./project.mjs";

const args = process.argv.slice(2);
const project = loadProject(takeRootArg(args));
const CHAR_ROOT = project.charactersDir;
const { exportScale: EXPORT_SCALE_FACTOR, outline: OUTLINE_HEX } = project.config.characters;

async function loadRenderers() {
  const renderers = {};
  const costumeStyles = {};
  const costumeSkip = {};
  for (const rel of project.config.characters.renderers || []) {
    const file = project.at(rel);
    if (!fs.existsSync(file)) throw new Error(`Không tìm thấy mô-đun vẽ ${rel} (khai trong video-project.json)`);
    const mod = await import(pathToFileURL(file).href);
    if (typeof mod.createRenderers === "function") Object.assign(renderers, mod.createRenderers(helpers));
    Object.assign(costumeStyles, mod.costumeStyles || {});
    Object.assign(costumeSkip, mod.costumeSkip || {});
  }
  return { renderers, costumeStyles, costumeSkip };
}

const { renderers: RENDERERS, costumeStyles, costumeSkip } = await loadRenderers();
const defaultRenderer = createDefaultRenderer(helpers);

export function renderCharacter(slug) {
  const charDir = path.join(CHAR_ROOT, slug);
  const standalone = path.join(charDir, "render.mjs");
  // Nhân vật có rig riêng (ví dụ thú bốn chân) tự xuất pack của mình.
  if (fs.existsSync(standalone)) {
    execFileSync(process.execPath, [standalone], { stdio: "inherit", env: { ...process.env, VIDEO_PROJECT_ROOT: project.root } });
    return;
  }
  const cfgPath = path.join(charDir, "config.json");
  if (!fs.existsSync(cfgPath)) {
    throw new Error(`Chưa có ${path.relative(project.root, cfgPath)}. Chạy character-pack.mjs init ${slug} trước.`);
  }
  const fn = RENDERERS[slug] || defaultRenderer;
  if (!RENDERERS[slug]) console.log(`${slug}: chưa có hàm vẽ riêng, dùng bộ vẽ mặc định từ config.json`);
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

  // Ghi lại tỉ lệ xuất và màu viền của dự án vào config
  cfg.scaleFactor = EXPORT_SCALE_FACTOR;
  cfg.headDiameterPx = Math.round(193 * EXPORT_SCALE_FACTOR);
  cfg.palette.outline = OUTLINE_HEX;
  fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");

  // Kiểu trang phục: config.json > bảng của mô-đun dự án (chỉ trong bộ nhớ, không ghi ra file)
  cfg.costumeStyle = cfg.costume?.style ?? costumeStyles[slug];
  cfg.costumeSkip = cfg.costume?.skip ?? costumeSkip[slug] ?? [];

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
  // Không cầm gì thì không có bàn tay (quy chuẩn: tay chỉ hiện khi thao tác).
  const hand = custom.noHand ? null : ctx.renderHand(custom.handCol || ctx.colors.skin);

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

function allSlugs() {
  if (!fs.existsSync(CHAR_ROOT)) return [];
  return fs.readdirSync(CHAR_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && (fs.existsSync(path.join(CHAR_ROOT, d.name, "config.json")) || fs.existsSync(path.join(CHAR_ROOT, d.name, "render.mjs"))))
    .map((d) => d.name)
    .sort();
}

if (path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = args.includes("--all");
  const targets = all ? allSlugs() : args;
  if (!targets.length) {
    console.log("Cách dùng: node render-cast.mjs <slug> [<slug> ...] | --all [--root <thư mục dự án>]");
    console.log(`Dự án: ${project.root}`);
    process.exit(all ? 0 : 1);
  }
  // Mỗi tiến trình ghi một nhóm nhân vật riêng. Mặc định 1 tiến trình cho nhẹ máy.
  const jobs = all ? Math.min(4, Number(process.env.CHIBI_JOBS)) : 1;
  if (Number.isInteger(jobs) && jobs > 1) {
    await Promise.all(Array.from({ length: jobs }, (_, index) => new Promise((resolve, reject) => {
      const batch = targets.filter((_, i) => i % jobs === index);
      const child = fork(fileURLToPath(import.meta.url), [...batch, "--root", project.root]);
      child.once("error", reject);
      child.once("exit", (code) => (code === 0 ? resolve() : reject(new Error("Render failed for batch " + index))));
    })));
  } else {
    for (const slug of targets) renderCharacter(slug);
  }
}
