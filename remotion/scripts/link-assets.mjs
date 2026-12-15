import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REMOTION_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(REMOTION_ROOT, '..');
const PUBLIC_DIR = path.join(REMOTION_ROOT, 'public');

const ASSET_DIRS = ['boi-canh', 'giong-doc', 'nhan-vat', 'am-thanh'];

fs.mkdirSync(PUBLIC_DIR, { recursive: true });

for (const dir of ASSET_DIRS) {
  const sourcePath = path.join(WORKSPACE_ROOT, dir);
  const destPath = path.join(PUBLIC_DIR, dir);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Missing source asset directory: ${sourcePath}`);
  }

  let needsLink = true;
  try {
    const stat = fs.lstatSync(destPath);
    if (stat.isSymbolicLink()) {
      try {
        if (fs.realpathSync(destPath) === fs.realpathSync(sourcePath)) {
          needsLink = false;
        } else {
          fs.unlinkSync(destPath);
        }
      } catch {
        // Broken symlink
        fs.unlinkSync(destPath);
      }
    } else {
      // Real directory already present; do not overwrite
      needsLink = false;
    }
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      throw err;
    }
  }

  if (needsLink) {
    const isWin = process.platform === 'win32';
    const target = isWin ? sourcePath : path.relative(PUBLIC_DIR, sourcePath);
    fs.symlinkSync(target, destPath, isWin ? 'junction' : 'dir');
    console.log(`Linked public/${dir} -> ${target}`);
  }
}
