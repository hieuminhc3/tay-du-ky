/**
 * Tìm thư mục dự án và đọc cấu hình dự án (video-project.json).
 *
 * Skill không giả định mình nằm ở đâu. Thứ tự tìm gốc dự án:
 *   1. Tham số --root <thư mục>
 *   2. Biến môi trường VIDEO_PROJECT_ROOT
 *   3. Thư mục gần nhất (đi ngược từ thư mục đang chạy lệnh) có video-project.json
 *   4. Thư mục chứa .agents/ mà skill này nằm trong (khi bê cả .agents sang dự án khác)
 *   5. Thư mục đang chạy lệnh
 *
 * File này chép y hệt sang mọi skill dùng nó, để mỗi skill tự đứng được một mình.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CONFIG_FILE = "video-project.json";

export const DEFAULTS = {
  dirs: { characters: "nhan-vat", backgrounds: "boi-canh" },
  characters: {
    exportScale: 2,
    outline: "#3A2418",
    renderers: [],
    manifest: null
  },
  stage: {
    width: 1920,
    height: 1080,
    groundY: 950,
    xMin: 300,
    xMax: 1560,
    actorScale: 0.819,
    backgroundScale: 1.03
  },
  // Nối với code dựng video (tùy chọn, công cụ nào cũng được): các file văn bản
  // mà slug ảnh nền phải xuất hiện trong đó (trong dấu nháy).
  integration: {
    backgroundList: null,     // file khai danh sách nền (kiểu, enum, JSON...)
    backgroundEffects: null,  // file gắn hiệu ứng theo từng nền
    defaultBackground: null   // nền dùng hiệu ứng mặc định, không cần khai riêng
  }
};

function merge(base, extra) {
  if (!extra || typeof extra !== "object" || Array.isArray(extra)) return extra ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    out[k] = base && typeof base[k] === "object" && !Array.isArray(base[k]) && base[k] !== null ? merge(base[k], v) : v;
  }
  return out;
}

function findUp(start, test) {
  let dir = path.resolve(start);
  for (;;) {
    if (test(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Lấy và bỏ --root khỏi argv. */
export function takeRootArg(argv) {
  const i = argv.indexOf("--root");
  if (i < 0) return null;
  const value = argv[i + 1];
  if (!value) throw new Error("--root cần đường dẫn thư mục dự án");
  argv.splice(i, 2);
  return path.resolve(value);
}

export function findProjectRoot(explicit, scriptUrl = import.meta.url) {
  if (explicit) return path.resolve(explicit);
  if (process.env.VIDEO_PROJECT_ROOT) return path.resolve(process.env.VIDEO_PROJECT_ROOT);
  const withConfig = findUp(process.cwd(), (d) => fs.existsSync(path.join(d, CONFIG_FILE)));
  if (withConfig) return withConfig;
  const agentsDir = findUp(path.dirname(fileURLToPath(scriptUrl)), (d) => path.basename(d) === ".agents");
  if (agentsDir) return path.dirname(agentsDir);
  return process.cwd();
}

export function loadProject(explicitRoot) {
  const root = findProjectRoot(explicitRoot);
  const file = path.join(root, CONFIG_FILE);
  const user = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  // Tên khóa cũ (bản đầu của skill) vẫn đọc được.
  if (user.remotion && !user.integration) {
    const { backgroundTypes, environmentEffects, defaultBackground } = user.remotion;
    user.integration = { backgroundList: backgroundTypes, backgroundEffects: environmentEffects, defaultBackground };
  }
  const config = merge(DEFAULTS, user);
  const at = (p) => (p ? path.resolve(root, p) : null);
  return {
    root,
    configFile: fs.existsSync(file) ? file : null,
    config,
    at,
    charactersDir: at(config.dirs.characters),
    backgroundsDir: at(config.dirs.backgrounds)
  };
}
