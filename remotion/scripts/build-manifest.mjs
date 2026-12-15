import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REMOTION_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(REMOTION_ROOT, '..');

const FPS = 30;
const DEFAULT_GAP_FRAMES = 10; // ~0.33s natural pause between paragraphs
const CHAPTER_GAP_FRAMES = 24; // ~0.8s pause before a new chapter
const DRAMATIC_PAUSE_FRAMES = 30; // ~1.0s for [Dừng 1 nhịp]

function probeDurationSec(filePath) {
  const out = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' }
  ).trim();
  const sec = Number.parseFloat(out);
  if (!Number.isFinite(sec)) {
    throw new Error(`Invalid duration from ffprobe for ${filePath}: ${out}`);
  }
  return sec;
}

function parseScript(mdPath) {
  const raw = fs.readFileSync(mdPath, 'utf8');
  const mainPart = raw.split('## Phụ lục')[0];
  const lines = mainPart.split(/\r?\n/);

  const entries = [];
  let currentSectionIndex = 0;
  let currentSectionTitle = '';
  let pendingChapterStart = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;
    if (line.startsWith('# ')) continue;
    if (line.startsWith('*') && !line.startsWith('**')) continue;

    if (line.startsWith('## ')) {
      currentSectionIndex += 1;
      // Strip leading "## 1. " and trailing "(~30 giây)"
      currentSectionTitle = line
        .replace(/^##\s*\d+\.\s*/, '')
        .replace(/\s*\(~[^)]+\)\s*$/, '')
        .trim();
      pendingChapterStart = true;
      continue;
    }

    if (line.startsWith('[') && line.endsWith(']')) {
      const tag = line.slice(1, -1).trim();
      if (entries.length > 0) {
        const prev = entries[entries.length - 1];
        if (tag.toLowerCase().includes('dừng')) {
          prev.pauseAfterFrames = DRAMATIC_PAUSE_FRAMES;
        } else {
          prev.citation = tag;
        }
      }
      continue;
    }

    entries.push({
      index: entries.length + 1,
      sectionIndex: currentSectionIndex,
      sectionTitle: currentSectionTitle,
      isSectionStart: pendingChapterStart,
      text: line.replace(/\*\*/g, ''),
      rawText: line,
      citation: null,
      pauseAfterFrames: DEFAULT_GAP_FRAMES,
    });
    pendingChapterStart = false;
  }

  return entries;
}

function buildAudioManifest() {
  const scriptPath = path.join(WORKSPACE_ROOT, 'kich-ban', 'ngo-khong-yeu-di.md');
  const audioDir = path.join(WORKSPACE_ROOT, 'giong-doc');
  const entries = parseScript(scriptPath);

  if (entries.length !== 88) {
    throw new Error(`Expected 88 spoken paragraphs, got ${entries.length}`);
  }

  let cursorFrame = 0;
  const segments = entries.map((entry, idx) => {
    const audioFile = `giong-doc/${entry.index}.mp3`;
    const absAudio = path.join(audioDir, `${entry.index}.mp3`);
    if (!fs.existsSync(absAudio)) {
      throw new Error(`Missing audio file: ${absAudio}`);
    }
    const durationSec = probeDurationSec(absAudio);
    const audioFrames = Math.ceil(durationSec * FPS);

    // Add extra gap before a new chapter (except chapter 1)
    const nextEntry = entries[idx + 1];
    let gapFrames = entry.pauseAfterFrames;
    if (nextEntry && nextEntry.isSectionStart && gapFrames < CHAPTER_GAP_FRAMES) {
      gapFrames = CHAPTER_GAP_FRAMES;
    }
    if (idx === entries.length - 1) {
      gapFrames = 45; // 1.5s tail at end of video
    }

    const durationInFrames = audioFrames + gapFrames;
    const from = cursorFrame;
    cursorFrame += durationInFrames;

    return {
      ...entry,
      audioFile,
      durationSec: Number(durationSec.toFixed(3)),
      audioFrames,
      gapFrames,
      from,
      durationInFrames,
    };
  });

  return {
    fps: FPS,
    width: 1920,
    height: 1080,
    totalSegments: segments.length,
    totalFrames: cursorFrame,
    totalDurationSec: Number((cursorFrame / FPS).toFixed(2)),
    segments,
  };
}

function buildCharactersMeta() {
  const charRoot = path.join(WORKSPACE_ROOT, 'nhan-vat');
  const slugs = fs
    .readdirSync(charRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const result = {};
  for (const slug of slugs) {
    const metaPath = path.join(charRoot, slug, 'meta.json');
    const configPath = path.join(charRoot, slug, 'config.json');
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const config = fs.existsSync(configPath)
      ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
      : null;
    result[slug] = {
      ...meta,
      displayName: config?.name ?? slug,
      palette: config?.palette ?? null,
    };
  }
  return result;
}

const outDir = path.join(REMOTION_ROOT, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });

const manifest = buildAudioManifest();
fs.writeFileSync(
  path.join(outDir, 'audio-manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);

const charsMeta = buildCharactersMeta();
fs.writeFileSync(
  path.join(outDir, 'characters-meta.json'),
  JSON.stringify(charsMeta, null, 2),
  'utf8'
);

console.log(
  `Generated audio-manifest.json (${manifest.totalSegments} segments, ${manifest.totalFrames} frames = ${(manifest.totalDurationSec / 60).toFixed(2)} min)`
);
console.log(
  `Generated characters-meta.json (${Object.keys(charsMeta).length} characters)`
);
