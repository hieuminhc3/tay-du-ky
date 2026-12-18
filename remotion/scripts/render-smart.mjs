import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {parseArgs} from 'node:util';
import {bundle} from '@remotion/bundler';
import {renderMedia, RenderInternals, selectComposition} from '@remotion/renderer';
import {chapterPlan, digest, hashFile} from './chapter-plan.mjs';

const {values} = parseArgs({options: {
  plan: {type: 'boolean'},
  frames: {type: 'string'},
  'is-production': {type: 'string', default: 'true'},
}});
if (values.frames !== undefined && !/^\d+-\d+$/.test(values.frames)) {
  throw new Error('Expected --frames=START-END (inclusive)');
}
const range = values.frames?.split('-').map(Number);
const {chapters, totalFrames, width, height, fps, start, end} = chapterPlan(range);
const cache = path.resolve('.remotion/chapters', range ? 'preview' : 'full');
const output = path.resolve('out', 'ngo-khong-yeu-di' + (range ? `-${start}-${end}` : '') + '.mp4');
const sampleRate = 48000;
const frames = end - start + 1;
const movieKey = digest(chapters.map(c => c.key));

function metadata(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT' || err instanceof SyntaxError) return null;
    throw err;
  }
}

function valid(file, hash) {
  return Boolean(hash) && fs.existsSync(file) && hashFile(file) === hash;
}

function publish(file, data) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(data));
  fs.renameSync(file + '.tmp', file);
}

// Use the FFmpeg build shipped with the installed Remotion renderer.
function run(type, args) {
  const executable = RenderInternals.getExecutablePath({
    type, logLevel: 'error', binariesDirectory: null, indent: false,
  });
  return execFileSync(executable, ['-v', 'error', ...args], {encoding: 'utf8', windowsHide: true});
}

function probe(file) {
  return JSON.parse(run('ffprobe', ['-show_streams', '-of', 'json', file])).streams;
}

function checkVideo(file, length) {
  const streams = probe(file);
  const video = streams.find(stream => stream.codec_type === 'video');
  if (video?.codec_name !== 'h264' || video.width !== width || video.height !== height ||
      Number(video.nb_frames) !== length || video.avg_frame_rate !== `${fps}/1`) {
    throw new Error(`Unexpected video format, timing or frame count in ${file}`);
  }
  return streams;
}

const jobs = chapters.map(chapter => {
  const base = path.join(cache, `part-${chapter.section}`);
  const [video, audio, manifest] = ['.mp4', '.wav', '.json'].map(ext => base + ext);
  const saved = metadata(manifest);
  const hit = saved?.key === chapter.key && valid(video, saved.video) && valid(audio, saved.audio);
  console.log(`Phần ${chapter.section} [${chapter.first}–${chapter.last}]  ${hit ? 'Dùng cache' : 'Cần render'}`);
  return {...chapter, video, audio, manifest, hit};
});

async function renderMissing() {
  const serveUrl = await bundle({entryPoint: path.resolve('src/render.ts'), publicDir: '.remotion/public'});
  try {
    const composition = await selectComposition({serveUrl, id: 'NgoKhongYeuDi', inputProps: {}});
    if (composition.durationInFrames !== totalFrames || composition.fps !== fps ||
        composition.width !== width || composition.height !== height) {
      throw new Error('Chapter schedule does not match the full composition');
    }
    for (const job of jobs) {
      if (job.hit) continue;
      const length = job.last - job.first + 1;
      const video = path.join(cache, 'pending.mp4');
      const audio = path.join(cache, 'pending.wav');
      let previous = -1;
      await renderMedia({
        serveUrl, composition, inputProps: {}, codec: 'h264', imageFormat: 'jpeg',
        frameRange: [job.first, job.last], concurrency: 4, overwrite: true,
        // Let .wav select PCM. Forcing audioCodec would also change the
        // intermediate video container to MKV, rounding 30 fps timestamps to ms.
        outputLocation: video, separateAudioTo: audio, sampleRate,
        isProduction: values['is-production'] !== 'false',
        onProgress: ({progress}) => {
          const step = Math.floor(progress * 20);
          if (step > previous) console.log(`Phần ${job.section}: ${step * 5}%`);
          previous = step;
        },
      });
      checkVideo(video, length);
      const [pcm] = probe(audio);
      if (pcm?.codec_name !== 'pcm_s16le' || Number(pcm.sample_rate) !== sampleRate ||
          Number(pcm.duration_ts) !== Math.round(length * sampleRate / fps)) {
        throw new Error(`Audio length mismatch in chapter ${job.section}: ${pcm?.duration_ts} samples`);
      }
      // A failed or interrupted render never publishes a valid cache entry.
      fs.renameSync(video, job.video);
      fs.renameSync(audio, job.audio);
      publish(job.manifest, {key: job.key, video: hashFile(job.video), audio: hashFile(job.audio)});
    }
  } finally {
    // bundle() allocated this temporary directory, outside the persistent cache.
    fs.rmSync(serveUrl, {recursive: true, force: true});
  }
}

function concatList(field) {
  const list = path.join(cache, field + '.ffconcat');
  const lines = jobs.map(job => [
    'file ' + path.basename(job[field]),
    'duration ' + ((job.last - job.first + 1) / fps).toFixed(9),
  ].join('\n'));
  fs.writeFileSync(list, lines.join('\n') + '\n');
  return ['-f', 'concat', '-i', list];
}

async function main() {
  if (values.plan) return;
  fs.mkdirSync(cache, {recursive: true});
  fs.mkdirSync(path.dirname(output), {recursive: true});
  const saved = metadata(path.join(cache, 'movie.json'));
  if (jobs.every(job => job.hit) && saved?.key === movieKey && valid(output, saved.hash)) {
    console.log('Video hiện tại đã khớp với toàn bộ chương.', output);
    return;
  }
  if (jobs.some(job => !job.hit)) await renderMissing();
  const pending = path.join(cache, 'movie.mp4');
  run('ffmpeg', [
    '-y', ...concatList('video'), ...concatList('audio'),
    '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k',
    '-movflags', '+faststart', pending,
  ]);
  const streams = checkVideo(pending, frames);
  const audio = streams.find(stream => stream.codec_type === 'audio');
  if (audio?.codec_name !== 'aac' || Math.abs(Number(audio.duration) - frames / fps) > 1 / fps) {
    throw new Error('Final audio duration does not match video');
  }
  fs.renameSync(pending, output);
  publish(path.join(cache, 'movie.json'), {key: movieKey, hash: hashFile(output)});
  console.log(`Đã ghép ${frames} khung hình.`, output);
}

await main();
