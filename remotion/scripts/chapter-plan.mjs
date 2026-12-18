import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {buildSync} from 'esbuild';

export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function hashFile(file) {
  const hash = createHash('sha256');
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(256 * 1024);
    let count;
    while ((count = fs.readSync(fd, buf)) > 0) hash.update(buf.subarray(0, count));
    return hash.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

// Resolve the same TS storyboard overrides, timing and sound cues as the browser.
function loadTimeline() {
  const outfile = path.resolve('.remotion', `timeline-${process.pid}.cjs`);
  buildSync({
    stdin: {
      contents: `
        export {buildVideoSchedule} from './src/data/chapters';
        export {getSceneDirection} from './src/data/storyboard';
        export {buildMusicRuns} from './src/components/MusicBed';
        export {openingAudio} from './src/components/Opening';
        export {collectSfx} from './src/components/Choreography';
      `,
      resolveDir: process.cwd(),
    },
    outfile, platform: 'node', bundle: true, packages: 'external', format: 'cjs',
  });
  try {
    return createRequire(import.meta.url)(outfile);
  } finally {
    fs.unlinkSync(outfile);
  }
}

function references(value, cast, backgrounds) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.slug === 'string') cast.add(value.slug);
  if (typeof value.background === 'string') backgrounds.add(value.background);
  for (const child of Object.values(value)) references(child, cast, backgrounds);
}

const travelers = ['ton-ngo-khong', 'duong-tang', 'tru-bat-gioi', 'sa-tang'];
const cardCast = {
  stone: ['ton-ngo-khong'], crack: ['ton-ngo-khong', 'nhi-lang-than'],
  solo: ['ton-ngo-khong', 'bach-cot-tinh'], insight: ['ton-ngo-khong'],
  compare: ['ngoc-hoang'], outro: travelers,
};

// These modules are hashed by their resolved data per chapter. Changes in
// shared rendering code, fonts, settings or dependencies affect every chapter.
const resolvedData = new Set([
  'data/storyboard.ts', 'data/storyboard-nang-cap.ts', 'data/chapter-direction.ts',
  'data/chapters.ts', 'data/audio-manifest.json', 'data/audio-envelopes.json',
  'data/characters-meta.json',
]);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export function chapterPlan(range) {
  const {buildVideoSchedule, getSceneDirection, buildMusicRuns, openingAudio, collectSfx} = loadTimeline();
  const {segments: raw, width, height, fps} = read('src/data/audio-manifest.json');
  const {segments, cards, totalFrames} = buildVideoSchedule(raw);
  const [start, end] = range ?? [0, totalFrames - 1];
  if (start < 0 || end < start || end >= totalFrames) throw new Error('Invalid frame range');
  const music = buildMusicRuns(segments, cards);
  const layers = read('.remotion/layers.generated.json');
  const meta = read('src/data/characters-meta.json');
  const envelopes = read('src/data/audio-envelopes.json');
  const hashes = new Map();
  const hash = file => {
    if (!hashes.has(file)) hashes.set(file, hashFile(file));
    return hashes.get(file);
  };
  const sources = fs.readdirSync('src', {recursive: true})
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => !resolvedData.has(file) && fs.statSync('src/' + file).isFile());
  const sharedFiles = [
    ...sources.map(file => 'src/' + file),
    ...fs.readdirSync('public/fonts').map(file => 'public/fonts/' + file),
    'package-lock.json', 'remotion.config.ts', 'tsconfig.json',
    'scripts/prepare-layers.mjs', 'scripts/render-smart.mjs', 'scripts/chapter-plan.mjs',
  ];
  const shared = digest([width, height, fps, process.platform, process.arch,
    sharedFiles.sort().map(file => [file, hash(file)])]);

  const entries = segments.map(entry => {
    const {index, sectionIndex, durationInFrames} = entry.segment;
    const direction = getSceneDirection(index);
    const sounds = sectionIndex === 1 ? openingAudio(index, direction, durationInFrames)
      : collectSfx(direction, durationInFrames, false);
    return {...entry, direction, sounds, envelope: envelopes[index]};
  });
  const sections = [...new Set(raw.map(s => s.sectionIndex))].map(section => {
    const card = cards.find(c => c.sectionIndex === section);
    const from = card?.from ?? entries.find(e => e.segment.sectionIndex === section).from;
    return {section, card, from};
  });
  const chapters = [];
  for (const [i, {section, card, from}] of sections.entries()) {
    const until = sections[i + 1]?.from ?? totalFrames;
    const first = Math.max(start, from);
    const last = Math.min(end, until - 1);
    if (last < first) continue;

    // Include the outgoing shot during the 8-frame dissolve, plus the next
    // direction which determines the exit. Music overlaps by 15 frames.
    const shots = entries.filter(e => e.from < until && e.from + e.segment.durationInFrames + 8 > from);
    const next = entries.find(e => e.segment.sectionIndex === sections[i + 1]?.section);
    const tracks = music.filter(r => r.from - 15 < until && r.from + r.dur + 15 > from);
    const cast = new Set();
    const backgrounds = new Set();
    const files = new Set(tracks.map(r => `am-thanh/nhac/${r.track}.mp3`));
    for (const shot of shots) {
      references(shot.direction, cast, backgrounds);
      files.add(shot.segment.audioFile);
      for (const {sound} of shot.sounds) files.add(`am-thanh/sfx/${sound}.wav`);
    }
    if (card) {
      const {stopX, motif, background} = card.config;
      if (stopX === undefined) backgrounds.add(background ?? 'nui-hoa-qua');
      for (const slug of stopX === undefined ? cardCast[motif ?? 'stone'] : travelers) cast.add(slug);
      for (const sound of ['swish', 'drum', 'sparkle']) files.add(`am-thanh/sfx/${sound}.wav`);
    }
    for (const bg of backgrounds) files.add(`boi-canh/${bg}.png`);
    const assets = [...files].sort().map(file => [file, hash('.remotion/public/' + file)]);
    const characters = [...cast].sort().map(slug => [slug, meta[slug],
      Object.entries(layers).filter(([key]) => key.startsWith(slug + '/'))]);
    const key = digest({shared, section, first, last, shots, card, tracks, assets, characters,
      next: next?.direction,
      greeting: section <= 2 ? [raw[3]?.durationInFrames, envelopes[4], envelopes[5]] : null});
    chapters.push({section, first, last, key});
  }
  return {chapters, totalFrames, width, height, fps, start, end};
}
