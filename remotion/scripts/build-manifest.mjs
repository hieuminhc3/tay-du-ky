import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REMOTION_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(REMOTION_ROOT, '..');

const FPS = 30;
// Nhịp nghỉ giữa các đoạn lời đọc (đơn vị: frame, 30 frame = 1 giây).
// Bên trong một câu, giọng đọc đã tự nghỉ ~0.15–0.3s ở dấu phẩy và ~0.4–0.5s ở dấu chấm,
// nên chỗ chuyển đoạn phải dài hơn thế thì người nghe mới cảm được là sang ý mới.
// Bản cũ (10 / 24 / 30) lưu ở .ban-sao/build-manifest.truoc-nhip.mjs.
const PAUSE = {
  paragraph: 15, // 0.5s: chuyển đoạn bình thường
  afterCitation: 18, // 0.6s: hết một tích truyện (đoạn có ghi chú [Hồi ...])
  aroundPunchline: 21, // 0.7s: trước và sau một câu ngắn "chốt" (≤ 12 chữ)
  afterQuestion: 27, // 0.9s: câu hỏi cho người xem, để họ kịp nghĩ trước khi có đáp án
  chapter: 36, // 1.2s: hết một phần, sang tiêu đề phần mới
  beat: 36, // 1.2s cho mỗi [Dừng 1 nhịp]; [Dừng 2 nhịp] = 2.4s
  tail: 45, // 1.5s cuối video
};
const PUNCHLINE_MAX_WORDS = 12;

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;
const isPunchline = (entry) => Boolean(entry) && wordCount(entry.text) <= PUNCHLINE_MAX_WORDS;

// Đọc thẻ nghỉ trong kịch bản: [Dừng 1 nhịp], [Dừng 2 nhịp], [Nghỉ 1.5s], [Dừng 0,8 giây]
function parsePauseTag(tag) {
  const t = tag.toLowerCase();
  if (!t.includes('dừng') && !t.includes('nghỉ')) return null;
  const sec = t.match(/(\d+(?:[.,]\d+)?)\s*(s|giây)\b/);
  if (sec) return Math.round(Number.parseFloat(sec[1].replace(',', '.')) * FPS);
  const beats = t.match(/(\d+)\s*nhịp/);
  return (beats ? Number.parseInt(beats[1], 10) : 1) * PAUSE.beat;
}

function computeGapFrames(entry, next) {
  if (!next) return PAUSE.tail;
  const candidates = [PAUSE.paragraph];
  if (entry.citation) candidates.push(PAUSE.afterCitation);
  if (isPunchline(entry) || isPunchline(next)) candidates.push(PAUSE.aroundPunchline);
  if (/\?["”»]?$/.test(entry.text.trim())) candidates.push(PAUSE.afterQuestion);
  if (next.isSectionStart) candidates.push(PAUSE.chapter);
  if (entry.explicitPauseFrames != null) candidates.push(entry.explicitPauseFrames);
  return Math.max(...candidates);
}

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

/**
 * Extract deterministic 30fps normalized RMS voice energy envelope ('0'..'9' per frame)
 * from an MP3 file using ffmpeg -> 3000Hz mono s16le (100 samples per video frame).
 */
function extractVoiceEnvelope(filePath, audioFrames) {
  const SAMPLE_RATE = 3000;
  const SAMPLES_PER_FRAME = Math.round(SAMPLE_RATE / FPS); // 100
  const raw = execFileSync(
    'ffmpeg',
    [
      '-v', 'error',
      '-i', filePath,
      '-ac', '1',
      '-ar', String(SAMPLE_RATE),
      '-f', 's16le',
      'pipe:1',
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );

  const totalSamples = Math.floor(raw.length / 2);
  const rmsValues = new Array(audioFrames).fill(0);
  for (let f = 0; f < audioFrames; f++) {
    const startSample = f * SAMPLES_PER_FRAME;
    const endSample = Math.min(totalSamples, startSample + SAMPLES_PER_FRAME);
    if (startSample >= endSample) continue;
    let sumSq = 0;
    for (let s = startSample; s < endSample; s++) {
      const v = raw.readInt16LE(s * 2) / 32768;
      sumSq += v * v;
    }
    rmsValues[f] = Math.sqrt(sumSq / (endSample - startSample));
  }

  // Normalize against the 92nd percentile non-silent peak so speech sits nicely in 3..9
  const sorted = [...rmsValues].sort((a, b) => a - b);
  const refPeak = Math.max(0.04, sorted[Math.floor(sorted.length * 0.92)] || 0.15);
  let digits = '';
  for (let f = 0; f < audioFrames; f++) {
    const norm = Math.min(1, rmsValues[f] / refPeak);
    // Gate very quiet room noise (< 8%) to 0
    const q = norm < 0.08 ? 0 : Math.min(9, Math.max(1, Math.round(norm * 9)));
    digits += String(q);
  }
  return digits;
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
        const pauseFrames = parsePauseTag(tag);
        if (pauseFrames != null) {
          prev.explicitPauseFrames = Math.max(prev.explicitPauseFrames ?? 0, pauseFrames);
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
      explicitPauseFrames: null,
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
  const envelopes = {};
  const segments = entries.map((entry, idx) => {
    const audioFile = `giong-doc/${entry.index}.mp3`;
    const absAudio = path.join(audioDir, `${entry.index}.mp3`);
    if (!fs.existsSync(absAudio)) {
      throw new Error(`Missing audio file: ${absAudio}`);
    }
    const durationSec = probeDurationSec(absAudio);
    const audioFrames = Math.ceil(durationSec * FPS);
    envelopes[String(entry.index)] = extractVoiceEnvelope(absAudio, audioFrames);

    const gapFrames = computeGapFrames(entry, entries[idx + 1]);

    const durationInFrames = audioFrames + gapFrames;
    const from = cursorFrame;
    cursorFrame += durationInFrames;

    const { explicitPauseFrames, ...rest } = entry;
    return {
      ...rest,
      pauseAfterFrames: gapFrames,
      audioFile,
      durationSec: Number(durationSec.toFixed(3)),
      audioFrames,
      gapFrames,
      from,
      durationInFrames,
    };
  });

  return {
    envelopes,
    manifest: {
      fps: FPS,
      width: 1920,
      height: 1080,
      totalSegments: segments.length,
      totalFrames: cursorFrame,
      totalDurationSec: Number((cursorFrame / FPS).toFixed(2)),
      segments,
    },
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

// Allow an isolated asset check without touching the bundled production data.
const outDir = process.env.REMOTION_MANIFEST_DIR
  ? path.resolve(REMOTION_ROOT, process.env.REMOTION_MANIFEST_DIR)
  : path.join(REMOTION_ROOT, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });

const { manifest, envelopes } = buildAudioManifest();
fs.writeFileSync(
  path.join(outDir, 'audio-manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);

fs.writeFileSync(
  path.join(outDir, 'audio-envelopes.json'),
  JSON.stringify(envelopes),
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
  `Generated audio-envelopes.json (${Object.keys(envelopes).length} voice envelopes)`
);
console.log(
  `Generated characters-meta.json (${Object.keys(charsMeta).length} characters)`
);
