// Sinh dự án HyperFrames (index.html + compositions/*.html) từ kịch bản, giọng đọc và storyboard.
//   cd hyperframes && node scripts/build.mjs
// Chạy lại sau mỗi lần đổi storyboard hoặc chạy `npm run sync:manifest` bên remotion/.
// File HTML sinh ra là HTML + GSAP thuần: mở và chỉnh được trong HyperFrames, nhưng lần sinh sau sẽ ghi đè.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {FPS, HF_ROOT, REMOTION, WORKSPACE, compressTrack, setAt, discreteTrack, escapeHtml, loadProjectData, r3, readJson, sec} from './lib.mjs';

const lib = await loadProjectData();
const {interpolate, Easing, spring} = lib;
const manifest = readJson(path.join(REMOTION, 'src/data/audio-manifest.json'));
const envelopes = readJson(path.join(REMOTION, 'src/data/audio-envelopes.json'));
const cast = readJson(path.join(REMOTION, 'src/data/characters-meta.json'));
const {segments: schedule, cards, totalFrames} = lib.buildVideoSchedule(manifest.segments);

const COMP_DIR = path.join(HF_ROOT, 'compositions');
fs.rmSync(COMP_DIR, {recursive: true, force: true});
fs.mkdirSync(COMP_DIR, {recursive: true});
const notes = new Set();
const unported = new Set();

// ---------------------------------------------------------------------------
// Tài sản: liên kết thư mục gốc vào assets/, chép phông chữ
// ---------------------------------------------------------------------------
const ASSETS = path.join(HF_ROOT, 'assets');
fs.mkdirSync(path.join(ASSETS, 'fonts'), {recursive: true});
for (const dir of ['boi-canh', 'giong-doc', 'am-thanh', 'nhan-vat']) {
  const dest = path.join(ASSETS, dir);
  if (!fs.existsSync(dest)) fs.symlinkSync(path.join(WORKSPACE, dir), dest, 'junction');
}
const FONT_FILES = fs.readdirSync(path.join(REMOTION, 'public/fonts'));
for (const f of FONT_FILES) fs.copyFileSync(path.join(REMOTION, 'public/fonts', f), path.join(ASSETS, 'fonts', f));
const fontFaces = FONT_FILES.map((f) => {
  const [, family, weight, subset] = f.match(/^(\w+?)-(\d+)-(.+)\.woff2$/);
  const name = family === 'BeVietnamPro' ? 'Be Vietnam Pro' : family;
  const range = {
    latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
    'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
    vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
  }[subset];
  return `@font-face{font-family:'${name}';font-weight:${weight};font-display:block;src:url('assets/fonts/${f}') format('woff2');unicode-range:${range};}`;
}).join('\n');

// ---------------------------------------------------------------------------
// Bảng màu không khí (giữ nguyên SceneStage.tsx)
// ---------------------------------------------------------------------------
const MOOD_OVERLAY = {
  neutral: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 48%, rgba(12,8,5,0.42) 100%)',
  dramatic: 'radial-gradient(circle at 50% 45%, rgba(60,10,5,0.10) 32%, rgba(18,5,3,0.65) 100%)',
  warm: 'radial-gradient(circle at 50% 40%, rgba(255,195,90,0.10) 34%, rgba(24,14,5,0.46) 100%)',
  dark: 'radial-gradient(circle at 50% 45%, rgba(10,14,28,0.20) 28%, rgba(5,8,18,0.72) 100%)',
  golden: 'radial-gradient(circle at 50% 35%, rgba(255,215,110,0.20) 28%, rgba(30,18,4,0.48) 100%)',
};
const pushCurve = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)};

function steppedMove(frame, dur, from, to) {
  const steps = Math.max(1, Math.round(dur / 150));
  const block = dur / steps;
  const k = Math.min(steps - 1, Math.floor(frame / block));
  const local = frame - k * block;
  const moveLen = Math.min(27, block * 0.6);
  const moveStart = Math.max(0, block * 0.55 - moveLen / 2);
  const e = interpolate(local, [moveStart, moveStart + moveLen], [0, 1], pushCurve);
  return from + ((to - from) * (k + e)) / steps;
}

// ---------------------------------------------------------------------------
// Beat: giống resolveActiveBeat trong SceneStage.tsx
// ---------------------------------------------------------------------------
function resolveBeats(direction, dur) {
  const beats = direction.beats?.length ? direction.beats : [{at: 0}];
  const starts = beats.map((b) => Math.floor(Math.max(0, Math.min(0.95, b.at)) * dur));
  return beats.map((beat, i) => {
    const pick = (k, fb) => (beat[k] === undefined ? direction[k] : beat[k]) ?? fb;
    return {
      index: i,
      start: starts[i],
      length: Math.max(1, (i + 1 < beats.length ? starts[i + 1] : dur) - starts[i]),
      background: beat.background ?? direction.background,
      camera: beat.camera ?? direction.camera ?? 'ken-burns-in',
      cameraFocus: beat.cameraFocus ?? direction.cameraFocus,
      mood: beat.mood ?? direction.mood ?? 'neutral',
      actors: beat.actors ?? direction.actors,
      props: beat.props ?? direction.props,
      overlay: pick('overlay', null),
      splitScreen: pick('splitScreen', null),
    };
  });
}

// ---------------------------------------------------------------------------
// Camera: chuyển nguyên logic SceneStage.tsx, lấy mẫu từng khung rồi nén thành tween
// ---------------------------------------------------------------------------
function cameraSamples(seg, beat, active, impacts, opening) {
  const out = {x: [], y: [], scale: [], bgx: [], flash: []};
  const {camera, cameraFocus, length: len} = beat;
  const clash = active.props?.some((p) => p.type === 'weapon-clash');
  const mounted = active.props?.some((p) => p.type === 'can-dau-van');
  const crying = active.actors.find((a) => a.action === 'cry');
  for (let f = 0; f < len; f++) {
    let s = 1.02, tx = 0, ty = 0, fx = cameraFocus?.x ?? 960, fy = cameraFocus?.y ?? 620;
    const stepped = (a, b) => steppedMove(f, len, a, b);
    if (camera === 'ken-burns-in') s = stepped(1.02, 1.14);
    else if (camera === 'ken-burns-out') s = stepped(1.16, 1.02);
    else if (camera === 'pan-left') { s = 1.14; tx = stepped(110, -110); }
    else if (camera === 'pan-right') { s = 1.14; tx = stepped(-110, 110); }
    else if (camera === 'close-up') s = interpolate(f, [0, Math.min(24, len)], [1.04, cameraFocus?.zoom ?? 1.24], pushCurve);
    else if (camera === 'pull-back') s = interpolate(f, [0, Math.min(36, len)], [cameraFocus?.zoom ?? 1.3, 1.02], pushCurve);
    else if (camera === 'push-in') s = interpolate(f, [0, Math.min(24, len)], [1.0, cameraFocus?.zoom ?? 1.4], pushCurve);
    else if (camera === 'low-angle') { s = stepped(1.22, 1.3); ty = stepped(90, 60); fy = cameraFocus?.y ?? 980; }
    else if (camera === 'shake') s = 1.05;
    else s = stepped(1.02, 1.06);

    const isWide = ['ken-burns-in', 'ken-burns-out', 'pan-left', 'pan-right', 'static'].includes(camera);
    if (isWide && len > 180 && active.actors.length > 0) {
      const cutAt = Math.floor(len * 0.52);
      if (f >= cutAt) {
        const main = active.actors.find((a) => a.action === 'talk' || a.action === 'attack')
          ?? active.actors.find((a) => a.slug === 'ton-ngo-khong') ?? active.actors[0];
        const t = interpolate(f, [cutAt, cutAt + 27], [0, 1], pushCurve);
        fx = interpolate(t, [0, 1], [fx, main.toX ?? main.x]);
        fy = interpolate(t, [0, 1], [fy, main.y - 230]);
        tx = interpolate(t, [0, 1], [tx, 0]);
        s = interpolate(t, [0, 1], [s, 1.26]);
      }
    }
    const shot = opening && lib.openingCamera(opening, f);
    if (shot) {
      s = shot.zoom; tx = shot.x; ty = shot.y;
      fx = shot.origin ? 0 : 960; fy = shot.origin ? 0 : 790;
    }
    if (!opening) {
      const walking = active.actors.find((a) => a.action === 'walk' && a.toX !== undefined);
      const group = active.actors.length >= 3;
      const crowded = group || clash || active.props?.some((p) => p.type === 'heavenly-army');
      if (mounted || camera === 'static') { s = 1.02; tx = ty = 0; }
      else if (walking) {
        const shift = Math.max(-80, Math.min(80, ((walking.toX ?? walking.x) - walking.x) * 0.3));
        s = 1.12; tx = interpolate(f, [0, len], [shift, -shift], pushCurve); fx = 960;
      } else if (crowded) {
        s = Math.min(s, group ? 1.08 : 1.16); tx = Math.max(-36, Math.min(36, tx)); ty = 0; fx = 960; fy = 770;
      } else if (camera === 'close-up' && active.actors.length > 0) {
        const target = active.actors.reduce((a, b) => (Math.abs(a.x - fx) < Math.abs(b.x - fx) ? a : b));
        fy = target.y - 230;
        tx = (960 - fx) * (s - 1) * 0.8;
        ty = (540 - fy) * (s - 1) * 0.45;
      }
      if (seg.index === 51 && beat.index === 2 && f >= 52) { fx = fy = 0; s = 2.2; tx = -365; ty = -956; }
      if (crying) {
        const z = interpolate(f, [16, Math.min(72, len)], [1.06, 1.38], pushCurve);
        fx = active.actors.length > 1 ? crying.x + 140 : crying.x;
        fy = crying.y - 230;
        s = z; tx = (960 - fx) * (z - 1) * 0.55; ty = (540 - fy) * (z - 1) * 0.35;
      }
      if (seg.index === 35 && beat.index === 3) { fy = 350; s = Math.min(s, 1.15); ty = 0; }
      if (seg.index === 14) { s = interpolate(f, [24, 49, 105, 130], [1.07, 1.66, 1.66, 1.08], pushCurve); fx = 960; fy = 520; }
      tx = Math.max(-(1920 - fx) * (s - 1), Math.min(fx * (s - 1), tx));
      ty = Math.max(-(1080 - fy) * (s - 1), Math.min(fy * (s - 1), ty));
    }
    let flash = 0;
    for (const ev of impacts) {
      const sf = f - ev.frame;
      if (sf >= 0 && sf <= 14) {
        const decay = interpolate(sf, [0, 14], [1, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
        s += 0.035 * decay * (sf < 2 ? sf / 2 : 1);
        tx += Math.sin(sf * 2.1) * 9 * decay;
        ty += Math.cos(sf * 2.5) * 6 * decay;
      }
      if (ev.strong && sf >= 0 && sf < 2) flash = sf + 1;
    }
    // translate(tx,ty) scale(s) quanh (fx,fy)  ==  x,y,scale quanh gốc (0,0)
    out.x.push(tx + fx * (1 - s));
    out.y.push(ty + fy * (1 - s));
    out.scale.push(s);
    out.bgx.push(1.03 * -0.15 * tx);
    out.flash.push(flash);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Nhân vật: dựng lớp từ meta.json, chuyển động cơ bản (vào cảnh, di chuyển, thở, chớp mắt, khẩu hình)
// ---------------------------------------------------------------------------
function hashSlug(slug, instanceId = 0) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 997;
  return (h + instanceId * 137) % 997;
}
const defaultMouth = (e) => ({vui: 'cuoi', gian: 'gian', buon: 'buon', 'ngac-nhien': 'ngac-nhien'}[e] ?? 'none');
const SIMPLE_ACTIONS = new Set(['idle', 'talk', 'walk', 'float', 'tend', 'bow', 'guard', 'laugh']);

function voiceEnergy(segIndex, segFrame) {
  const env = envelopes[String(segIndex)];
  if (!env) return null;
  const i = Math.floor(segFrame);
  if (i < 0 || i >= env.length) return 0;
  const c = env.charCodeAt(i) - 48;
  return c <= 0 ? 0 : Math.min(1, c / 9);
}

function buildActor(actor, idx, ctx) {
  const meta = cast[actor.slug];
  if (!meta) return {html: '', js: []};
  const id = `${ctx.prefix}-a${idx}`;
  const layers = new Map(meta.layers.map((l) => [l.id, l]));
  const {width, height, groundY} = meta.canvas;
  const body = meta.pivots['body-bottom-center'] ?? {x: width / 2, y: groundY};
  const neck = meta.pivots['neck-joint'] ?? {x: width / 2, y: height * 0.5};
  const hand = meta.pivots['hand-center'] ?? {x: width * 0.65, y: height * 0.7};
  const res = 193 / (meta.headDiameterPx || 193);
  const seed = hashSlug(actor.slug, actor.instanceId ?? idx);
  const len = ctx.length;
  const delay = actor.delayFrames ?? 0;
  const cues = (actor.cues ?? []).map((c) => ({...c, trigger: c.at < 1 ? Math.floor(Math.max(0, c.at) * len) : Math.floor(c.at)}))
    .sort((a, b) => a.trigger - b.trigger);
  if (!SIMPLE_ACTIONS.has(actor.action) || cues.some((c) => c.action && !SIMPLE_ACTIONS.has(c.action))) {
    for (const a of [actor.action, ...cues.map((c) => c.action)]) if (a && !SIMPLE_ACTIONS.has(a)) unported.add(a);
  }

  const img = (file, extra = '', cls = '') =>
    `<img class="${cls}" src="assets/nhan-vat/${actor.slug}/layers/${file}" style="position:absolute;left:0;top:0;width:${width}px;height:${height}px;${extra}" alt="">`;
  const variantImgs = (layerId, prefix) => (layers.get(layerId)?.variants ?? [])
    .map((file) => img(file, 'opacity:0', `${id}-${prefix} ${id}-${prefix}-${file.replace(/^[a-z]+-|\.png$/g, '')}`)).join('');

  const showProp = !actor.hideProp;
  const html = `
      <div id="${id}" style="position:absolute;left:${r3(actor.x - body.x)}px;top:${r3(actor.y - groundY)}px;width:${width}px;height:${height}px;z-index:${actor.zIndex ?? 10};transform-origin:${body.x}px ${groundY}px">
        ${layers.has('bong-do') ? img('bong-do.png', `opacity:.88`) : ''}
        <div id="${id}-body" style="position:absolute;inset:0;transform-origin:${body.x}px ${body.y}px">
          ${layers.has('phia-sau') ? img('phia-sau.png') : ''}
          ${showProp && layers.has('dao-cu') ? `<img id="${id}-prop" src="assets/nhan-vat/${actor.slug}/layers/dao-cu.png" style="position:absolute;left:0;top:0;width:${width}px;height:${height}px;transform-origin:${hand.x}px ${hand.y}px" alt="">` : ''}
          ${layers.has('than') ? img('than.png') : ''}
          <div id="${id}-head" style="position:absolute;inset:0;transform-origin:${neck.x}px ${neck.y}px">
            ${layers.has('dau') ? img('dau.png') : ''}
            ${!actor.hideHeadband && layers.has('toc-sung') ? img('toc-sung.png') : ''}
            ${variantImgs('mat', 'eye')}${variantImgs('may', 'brow')}${variantImgs('mieng', 'mouth')}
          </div>
          ${showProp && layers.has('ban-tay') ? `<img id="${id}-hand" src="assets/nhan-vat/${actor.slug}/layers/ban-tay.png" style="position:absolute;left:0;top:0;width:${width}px;height:${height}px;transform-origin:${hand.x}px ${hand.y}px" alt="">` : ''}
        </div>
      </div>`;

  // --- trạng thái theo khung
  const enterSpring = (f) => (actor.enterFrom ?? 'none') === 'none' ? 1
    : spring({frame: Math.max(0, f - delay), fps: FPS, config: {damping: 16, stiffness: 110, mass: 0.95}});
  const moveDur = Math.max(20, len - delay);
  const outer = {x: [], y: [], scaleX: [], scaleY: [], opacity: []};
  const eye = [], brow = [], mouth = [];
  for (let f = 0; f < len; f++) {
    const lf = Math.max(0, f - delay);
    let expr = actor.expression ?? 'binh-thuong', mo = actor.mouth ?? 'none', act = actor.action ?? 'idle';
    for (const c of cues) if (lf >= c.trigger) {
      if (c.expression !== undefined) expr = c.expression;
      if (c.mouth !== undefined) mo = c.mouth;
      if (c.action !== undefined) act = c.action;
    }
    const p = enterSpring(f);
    let etx = 0, ety = 0, esc = 1, eop = 1;
    const ef = actor.enterFrom ?? 'none';
    if (ef === 'left' || ef === 'right') { etx = interpolate(p, [0, 1], [ef === 'left' ? -320 : 320, 0]); eop = interpolate(p, [0, 0.35], [0, 1], {extrapolateRight: 'clamp'}); }
    else if (ef === 'bottom') { ety = interpolate(p, [0, 1], [200, 0]); eop = interpolate(p, [0, 0.35], [0, 1], {extrapolateRight: 'clamp'}); }
    else if (ef === 'pop') { esc = interpolate(p, [0, 1], [0.45, 1]); eop = interpolate(p, [0, 0.25], [0, 1], {extrapolateRight: 'clamp'}); }
    const mp = act === 'walk' || act === 'flee' ? Math.min(1, lf / moveDur)
      : interpolate(lf, [0, moveDur], [0, 1], pushCurve);
    const cx = actor.toX !== undefined ? interpolate(mp, [0, 1], [actor.x, actor.toX]) : actor.x;
    const cy = actor.toY !== undefined ? interpolate(mp, [0, 1], [actor.y, actor.toY]) : actor.y;
    const eff = (actor.scale ?? 1) * esc * res;
    outer.x.push(cx - actor.x + etx);
    outer.y.push(cy - actor.y + ety);
    outer.scaleX.push(actor.flipX ? -eff : eff);
    outer.scaleY.push(eff);
    outer.opacity.push(eop);

    const blinkCycle = 92 + (seed % 28);
    const blinking = !['nham', 'vui'].includes(expr) && !['cry', 'faint', 'pain'].includes(act) && (lf + seed) % blinkCycle >= blinkCycle - 4;
    eye.push(act === 'faint' || blinking ? 'nham' : expr);
    brow.push(expr);
    let m;
    if (act === 'talk' && (mo === 'none' || mo === 'noi')) {
      const ve = voiceEnergy(ctx.segIndex, ctx.segFrame + f);
      if (ve !== null) {
        const talking = ve > 0.2;
        const open = ve > 0.44 ? Math.floor(lf / 3) % 3 !== 2 : talking;
        m = talking && open ? 'noi' : defaultMouth(expr);
      } else m = (lf % 75) < 44 && Math.floor(lf / 3) % 2 === 0 ? 'noi' : 'none';
    } else if (mo === 'closed') m = 'none';
    else if (mo === 'none') m = act === 'cry' ? 'buon' : act === 'laugh' ? 'cuoi' : act === 'pain' ? 'gian' : defaultMouth(expr);
    else m = mo;
    mouth.push(m);
  }

  const off = ctx.beatStart;
  const js = [
    ...compressTrack(`"#${id}"`, outer, {x: 0.5, y: 0.5, scaleX: 0.002, scaleY: 0.002, opacity: 0.01}, off),
    // Thở, lắc người, đung đưa tay: công thức gốc của ChibiRig (chu kỳ 66 / 108 / 72 khung), chạy theo thời gian cảnh.
    `idle(tl, "#${id}-body", ${seed % 37}, ${sec(off)}, ${sec(len)});`,
    ...(showProp && (layers.has('dao-cu') || layers.has('ban-tay')) ? [`sway(tl, "${[layers.has('dao-cu') && '#' + id + '-prop', layers.has('ban-tay') && '#' + id + '-hand'].filter(Boolean).join(', ')}", ${seed % 37}, ${sec(off)}, ${sec(len)});`] : []),
  ];
  for (const [kind, list] of [['eye', eye], ['brow', brow], ['mouth', mouth]]) {
    let prev;
    list.forEach((v, f) => {
      if (v === prev) return;
      if (prev && prev !== 'none') js.push(setAt(`".${id}-${kind}-${prev}"`, {opacity: 0}, sec(off + f)));
      if (v !== 'none') js.push(setAt(`".${id}-${kind}-${v}"`, {opacity: 1}, sec(off + f)));
      prev = v;
    });
  }
  return {html, js};
}

// ---------------------------------------------------------------------------
// Một cảnh = một đoạn lời đọc
// ---------------------------------------------------------------------------
const SCENE_HELPERS = `
    // Công thức chuyển động nghỉ của ChibiRig: t = khung + lệch pha theo nhân vật.
    function idle(tl, sel, phase, at, dur) {
      const f0 = at * 30 + 0, f1 = (at + dur) * 30;
      const wave = (period, f) => Math.sin(((f - f0 + phase) / period) * Math.PI * 2);
      tl.fromTo(sel, {scaleY: f0, rotation: f0}, {scaleY: f1, rotation: f1, duration: dur, ease: "none", immediateRender: false,
        modifiers: {
          scaleY: (f) => 1 + (wave(66, +f) + 1) * 0.5 * 0.022,
          rotation: (f) => wave(108, +f) * 0.65,
        }}, at);
    }
    function sway(tl, sel, phase, at, dur) {
      const f0 = at * 30, f1 = (at + dur) * 30;
      tl.fromTo(sel, {rotation: f0}, {rotation: f1, duration: dur, ease: "none", immediateRender: false,
        modifiers: {rotation: (f) => Math.sin(((+f - f0 + phase) / 72) * Math.PI * 2) * 2}}, at);
    }`;

function sceneFile(id, body, js, durFrames) {
  return `<template>
  <style>
    ${fontFaces}
    #root { position: absolute; inset: 0; overflow: hidden; background: #120C08; }
    #root img { pointer-events: none; user-select: none; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080" data-layout-allow-overflow data-layout-allow-overlap>
${body}
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    ${SCENE_HELPERS}
    ${js.join('\n    ')}
    tl.set({}, {}, ${sec(durFrames)});
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}

function edgeBackground(dir, edge) {
  const b = dir.beats?.length ? dir.beats[edge === 'first' ? 0 : dir.beats.length - 1] : null;
  return b?.background ?? dir.background;
}
function edgeOverlay(dir, edge) {
  const b = dir.beats?.length ? dir.beats[edge === 'first' ? 0 : dir.beats.length - 1] : null;
  return Boolean(b && b.overlay !== undefined ? b.overlay : dir.overlay);
}

const GREETING = 4;
const scenes = [];
schedule.forEach((entry, i) => {
  const seg = entry.segment;
  const dir = lib.getSceneDirection(seg.index);
  const prev = schedule[i - 1], next = schedule[i + 1];
  const prevDir = prev && lib.getSceneDirection(prev.segment.index);
  const nextDir = next && lib.getSceneDirection(next.segment.index);
  const fadeIn = entry.precededByChapterCard || !prevDir
    || edgeBackground(prevDir, 'last') !== edgeBackground(dir, 'first')
    || edgeOverlay(prevDir, 'last') !== edgeOverlay(dir, 'first')
    || Boolean(prevDir.splitScreen) !== Boolean(dir.splitScreen);
  const fadeOut = Boolean(nextDir) && (next.precededByChapterCard
    || edgeBackground(nextDir, 'first') !== edgeBackground(dir, 'last')
    || edgeOverlay(nextDir, 'first') !== edgeOverlay(dir, 'last')
    || Boolean(nextDir.splitScreen) !== Boolean(dir.splitScreen));
  const overlapOut = seg.index !== GREETING && fadeOut && next.segment.index !== GREETING ? 8 : 0;
  const dur = Math.max(1, seg.durationInFrames);
  const id = `doan-${seg.index}`;
  const beats = resolveBeats(dir, dur);
  const body = [];
  const js = [];
  if (seg.index === GREETING) notes.add('Đoạn 4 (người kể chào kênh, NarratorIntro) chưa chuyển: tạm dựng từ storyboard.');
  if (seg.sectionIndex === 1) notes.add('Phần 1 (cold open, Opening.tsx): đã chuyển camera và tiếng; tư thế riêng của nhân vật chưa chuyển.');

  beats.forEach((beat) => {
    const bid = `${id}-b${beat.index}`;
    const last = beat.index === beats.length - 1;
    const clipLen = beat.length + (last ? overlapOut : 0);
    const opening = seg.sectionIndex === 1 ? {segment: seg.index, beat: beat.index, length: beat.length} : undefined;
    const active = {...beat, ...lib.choreographBeat(beat.actors, beat.props, beat.cameraFocus)};
    const impacts = opening ? lib.openingHits(seg.index, beat.index) : lib.impactEvents({...active, camera: beat.camera, cameraFocus: beat.cameraFocus}, beat.length);
    const clip = (inner) => body.push(`    <div id="${bid}" class="clip" data-start="${sec(beat.start)}" data-duration="${sec(clipLen)}" style="position:absolute;inset:0;overflow:hidden">${inner}\n    </div>`);

    if (beat.overlay || active.props?.some((p) => p.type === 'source-book')) {
      notes.add(`Overlay chữ (${beat.overlay?.type ?? 'source-book'}) chưa chuyển: tạm hiện nền mờ.`);
      clip(`
      <img src="assets/boi-canh/${beat.background}.png" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(6px) brightness(.55)" alt="">`);
      return;
    }
    if (beat.splitScreen) {
      const panels = ['left', 'right'].map((side) => {
        const panel = beat.splitScreen[side];
        const pid = `${bid}-${side}`;
        const ch = lib.choreographBeat(panel.actors, panel.props);
        const actors = ch.actors.map((a, k) => buildActor(a, k, {prefix: pid, length: beat.length, beatStart: beat.start, segIndex: seg.index, segFrame: beat.start}));
        js.push(`tl.fromTo("#${pid}-cam", {scale: 1.03}, {scale: 1.09, duration: ${sec(beat.length)}, ease: "none", immediateRender: false}, ${sec(beat.start)});`);
        for (const a of actors) js.push(...a.js);
        const tag = panel.tag || panel.label;
        const accent = panel.accent === 'red' ? '#B84434' : panel.accent === 'blue' ? '#2F6FA6' : '#B8842E';
        if (tag) js.push(`tl.fromTo("#${pid}-tag", {scale: 0.4}, {keyframes: [{scale: 1.12, duration: ${sec(6)}}, {scale: 1, duration: ${sec(4)}}], immediateRender: false}, ${sec(beat.start)});`);
        if (panel.props?.length) notes.add('Đạo cụ trong khung chia đôi chưa chuyển.');
        return `
        <div style="position:relative;width:960px;height:1080px;overflow:hidden;${side === 'left' ? 'border-right' : 'border-left'}:2px solid #D9B66A">
          <div id="${pid}-cam" style="position:absolute;inset:0;transform-origin:50% 65%">
            <img src="assets/boi-canh/${panel.background}.png" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" alt="">
            <div style="position:absolute;inset:0;z-index:7;background:${MOOD_OVERLAY[panel.mood ?? 'neutral']}"></div>
            ${actors.map((a) => a.html).join('')}
          </div>
          ${tag ? `<div style="position:absolute;top:46px;left:0;right:0;display:flex;justify-content:center;z-index:30"><div id="${pid}-tag" style="padding:12px 30px;border-radius:14px;background:${accent};border:5px solid #2A1B10;color:#FFF6E0;font-family:'Be Vietnam Pro',sans-serif;font-weight:900;font-size:46px;letter-spacing:1px;box-shadow:0 8px 0 rgba(0,0,0,.25)">${escapeHtml(tag)}</div></div>` : ''}
        </div>`;
      });
      clip(`
      <div style="position:absolute;inset:0;display:flex;flex-direction:row">${panels.join('')}
      </div>`);
      return;
    }

    if (active.props?.length) notes.add('Đạo cụ, hào quang, hiệu ứng phép (Effects/Magic/HaloEffects/ChapterVisuals) chưa chuyển.');
    notes.add('Hiệu ứng môi trường (EnvironmentEffects) và tia sáng va chạm chưa chuyển.');
    const cam = cameraSamples(seg, beat, active, impacts, opening);
    js.push(...compressTrack(`"#${bid}-cam"`, {x: cam.x, y: cam.y, scale: cam.scale}, {x: 0.6, y: 0.6, scale: 0.0015}, beat.start, {transformOrigin: '0px 0px'}));
    js.push(...compressTrack(`"#${bid}-bg"`, {x: cam.bgx}, {x: 0.4}, beat.start, {scale: 1.03}));
    // Khung loé trắng-đen khi va chạm mạnh (2 khung)
    const FLASH = ['none', 'grayscale(1) contrast(14) brightness(1.1) invert(1)', 'grayscale(1) contrast(14) brightness(1.15)'];
    js.push(...discreteTrack(cam.flash, beat.start, (v, prev, at) => prev === undefined && v === 0 ? []
      : [`tl.set("#${bid}-stage", {filter: ${JSON.stringify(FLASH[v])}}, ${at});`]));
    const actors = active.actors.map((a, k) => buildActor(a, k, {prefix: bid, length: beat.length, beatStart: beat.start, segIndex: seg.index, segFrame: beat.start}));
    for (const a of actors) js.push(...a.js);
    clip(`
      <div id="${bid}-stage" style="position:absolute;inset:0;overflow:hidden">
        <div id="${bid}-cam" style="position:absolute;inset:0">
          <img id="${bid}-bg" src="assets/boi-canh/${beat.background}.png" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" alt="">
          <div style="position:absolute;inset:0;z-index:7;background:${MOOD_OVERLAY[beat.mood]}"></div>
          <div style="position:absolute;inset:0;z-index:12">${actors.map((a) => a.html).join('')}
          </div>
        </div>
      </div>`);
  });

  if (fadeIn && seg.index !== 1 && !(prev && prev.segment.index === GREETING)) {
    js.unshift(`tl.fromTo("#${id}-fade", {opacity: 0}, {opacity: 1, duration: ${sec(8)}, ease: "none", immediateRender: false}, 0);`);
  }
  const wrapped = `    <div id="${id}-fade" style="position:absolute;inset:0">\n${body.join('\n')}\n    </div>`;
  fs.writeFileSync(path.join(COMP_DIR, `${id}.html`), sceneFile(id, wrapped, js, dur + overlapOut));
  scenes.push({id, start: entry.from, dur: dur + overlapOut, z: 10 + i});
});

// ---------------------------------------------------------------------------
// Thẻ chương (bản đơn giản: nền + chữ; hoạ tiết cuộn tranh, triện đỏ chưa chuyển)
// ---------------------------------------------------------------------------
notes.add('Thẻ chương mới là bản đơn giản (nền, tiêu đề, triện); hoạ tiết vẽ tay của ChapterTemplates chưa chuyển.');
for (const card of cards) {
  const c = card.config;
  const id = `the-chuong-${card.sectionIndex}`;
  const bg = c.background ?? 'duong-thinh-kinh';
  const body = `
    <img id="${id}-bg" src="assets/boi-canh/${bg}.png" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" alt="">
    <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%, rgba(247,232,197,.78) 0%, rgba(247,232,197,.55) 45%, rgba(30,20,13,.55) 100%)"></div>
    <div id="${id}-text" style="position:absolute;left:0;right:0;top:330px;text-align:center;color:#2A1B10">
      <div id="${id}-kicker" style="font-family:'Be Vietnam Pro',sans-serif;font-weight:800;font-size:40px;letter-spacing:8px;color:#9E3B2A">${escapeHtml(c.kicker)}</div>
      <div id="${id}-title" style="font-family:'Fraunces',serif;font-weight:900;font-size:112px;line-height:1.1;margin-top:18px">${escapeHtml(c.title)}</div>
      <div id="${id}-sub" style="font-family:'Be Vietnam Pro',sans-serif;font-weight:600;font-size:40px;margin-top:22px;color:#4D3B2E">${escapeHtml(c.subtitle ?? '')}</div>
    </div>
    <div id="${id}-seal" style="position:absolute;right:210px;top:150px;width:150px;height:150px;border-radius:18px;background:#B84434;color:#FFF0D6;font-size:56px;font-weight:700;display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;box-shadow:0 6px 0 rgba(0,0,0,.25)">${escapeHtml(c.seal ?? '')}</div>`;
  const js = [
    `tl.fromTo("#${id}-bg", {scale: 1.08}, {scale: 1.02, duration: 3, ease: "power2.out", immediateRender: false}, 0);`,
    `tl.fromTo("#${id}-kicker", {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.4, ease: "power2.out", immediateRender: false}, 0.15);`,
    `tl.fromTo("#${id}-title", {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.5, ease: "power2.out", immediateRender: false}, 0.3);`,
    `tl.fromTo("#${id}-sub", {opacity: 0}, {opacity: 1, duration: 0.4, ease: "power1.out", immediateRender: false}, 0.6);`,
    `tl.fromTo("#${id}-seal", {opacity: 0, scale: 1.6, rotation: -12}, {opacity: 1, scale: 1, rotation: 0, duration: 0.25, ease: "power2.in", immediateRender: false}, 0.43);`,
    `tl.to("#${id}-text, #${id}-seal", {opacity: 0, duration: 0.3, ease: "power1.in"}, 2.7);`,
  ];
  fs.writeFileSync(path.join(COMP_DIR, `${id}.html`), sceneFile(id, body, js, card.durationInFrames));
  scenes.push({id, start: card.from, dur: card.durationInFrames, z: 500});
}

// ---------------------------------------------------------------------------
// Âm thanh: giọng đọc, nhạc nền (vòng lặp + đường âm lượng), tiếng động
// ---------------------------------------------------------------------------
const audio = [];
const lanes = [];
const lane = (base, start, end) => {
  let k = 0;
  while ((lanes[base + k] ?? []).some(([a, b]) => start < b + 1 && end + 1 > a)) k++;
  (lanes[base + k] ??= []).push([start, end]);
  return base + k;
};
for (const entry of schedule) {
  const s = entry.segment;
  const len = Math.floor(s.durationSec * FPS);
  audio.push(`<audio id="giong-${s.index}" class="clip" src="assets/${s.audioFile}" data-start="${sec(entry.from)}" data-duration="${sec(len)}" data-track-index="${lane(20, entry.from, entry.from + len)}" data-volume="1" data-audio-group="voiceover"></audio>`);
}

const BASE_VOLUME = {'hung-trang': 0.13, 'phieu-luu': 0.11, 'cang-thang': 0.12, 'tram-lang': 0.1};
const MUSIC_LEN = {'hung-trang': 87.272721, 'phieu-luu': 85.714286, 'cang-thang': 91.428571, 'tram-lang': 93.333333};
const runs = lib.buildMusicRuns(schedule, cards);
const startsAtColdOpen = schedule[0].segment.index === 1;
runs.forEach((r, i) => {
  const from = Math.max(0, r.from - (i === 0 ? 0 : 15));
  const total = Math.min(r.dur + (i === 0 ? 0 : 15) + 15, totalFrames - from);
  const fadeIn = i === 0 ? 20 : 30;
  const knots = [0, fadeIn, Math.max(fadeIn + 1, r.dur - 30 + 15), r.dur + 30];
  const cold = r.from === 0 && startsAtColdOpen && r.track === 'hung-trang';
  const coldKnots = [553, 590, 642, 681, 692];
  const level = (f) => BASE_VOLUME[r.track]
    * (cold ? interpolate(f, coldKnots, [1, 0.4, 0.22, 0.05, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1)
    * interpolate(f, knots, [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const loop = Math.floor(MUSIC_LEN[r.track] * FPS);
  for (let k = 0, a = 0; a < total; k++, a += loop) {
    const b = Math.min(total, a + loop);
    const pts = [...new Set([a, b, ...knots, ...(cold ? coldKnots : [])].filter((f) => f >= a && f <= b))].sort((x, y) => x - y);
    const automation = {version: 1, lanes: [{target: 'volume', points: pts.map((f) => ({t: sec(f - a), v: +level(f).toFixed(4)}))}]};
    const start = from + a;
    audio.push(`<audio id="nhac-${i}-${k}" class="clip" src="assets/am-thanh/nhac/${r.track}.mp3" data-start="${sec(start)}" data-duration="${sec(b - a)}" data-track-index="${lane(30, start, from + b)}" data-volume="1" data-audio-group="music" data-automation='${JSON.stringify(automation)}'></audio>`);
  }
});

let sfxN = 0;
const sfxLen = {};
const addSfx = (start, len, sound, volume) => {
  sfxLen[sound] ??= Math.floor(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(WORKSPACE, 'am-thanh/sfx', sound + '.wav')], {encoding: 'utf8'}) * FPS);
  len = Math.min(len, sfxLen[sound]);
  // Hai tiếng giống hệt cùng khung (Remotion phát chồng) = một tiếng với âm lượng cộng dồn.
  const key = [start, len, sound].join('|');
  if (sfxQueue.has(key)) sfxQueue.get(key).volume += volume;
  else sfxQueue.set(key, {start, len, sound, volume});
};
const sfxQueue = new Map();
const flushSfx = () => {
  for (const {start, len, sound, volume} of [...sfxQueue.values()].sort((a, b) => a.start - b.start)) {
    audio.push(`<audio id="sfx-${++sfxN}" class="clip" src="assets/am-thanh/sfx/${sound}.wav" data-start="${sec(start)}" data-duration="${sec(len)}" data-track-index="${lane(40, start, start + len)}" data-volume="${r3(volume)}" data-audio-group="sfx"></audio>`);
  }
};
schedule.forEach((entry) => {
  const s = entry.segment;
  if (s.index === GREETING) return;
  const dir = lib.getSceneDirection(s.index);
  const dur = s.durationInFrames;
  const events = s.sectionIndex === 1 ? lib.openingAudio(s.index, dir, dur) : lib.collectSfx(dir, dur, false);
  for (const ev of events) addSfx(entry.from + ev.frame, Math.max(1, Math.min(ev.lengthFrames, dur - ev.frame)), ev.sound, ev.volume);
});
for (const card of cards) {
  const dur = card.durationInFrames;
  const sparkle = card.config.stopX === undefined ? Math.min(34, dur - 28) : Math.min(50, dur - 26);
  addSfx(card.from, Math.min(30, dur), 'swish', 0.2);
  addSfx(card.from + 13, Math.min(36, dur - 13), 'drum', 0.22);
  if (sparkle > 0 && dur - sparkle > 10) addSfx(card.from + sparkle, Math.min(40, dur - sparkle), 'sparkle', 0.18);
}
flushSfx();

// ---------------------------------------------------------------------------
// index.html
// ---------------------------------------------------------------------------
let sceneLane = 0;
const hosts = scenes.sort((a, b) => a.start - b.start).map((s) => {
  const track = s.id.startsWith('the-chuong') ? 3 : 1 + (sceneLane++ % 2);
  return `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${sec(s.start)}" data-duration="${sec(s.dur)}" data-track-index="${track}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:${s.z}"></div>`;
});

const index = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Tôn Ngộ Không yếu đi thật, hay có lý do khác?</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      ${fontFaces}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #1E140D; }
      #root { position: relative; width: 100%; height: 100%; background: #1E140D; }
    </style>
  </head>
  <body>
    <!-- File này do hyperframes/scripts/build.mjs sinh ra. Sửa storyboard rồi chạy lại thay vì sửa tay. -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${sec(totalFrames)}" data-fps="30" data-width="1920" data-height="1080">
${hosts.join('\n')}
      <hf-audio-group id="voiceover"></hf-audio-group>
      <hf-audio-group id="music"></hf-audio-group>
      <hf-audio-group id="sfx"></hf-audio-group>
      ${audio.join('\n      ')}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(HF_ROOT, 'index.html'), index);

if (unported.size) notes.add(`Hành động nhân vật chưa chuyển (tạm diễn như đứng yên): ${[...unported].sort().join(', ')}.`);
const notesFile = `# Ghi chú chuyển đổi Remotion → HyperFrames

Sinh tự động bởi \`scripts/build.mjs\`. Danh sách dưới đây là những phần **chưa chuyển** hoặc mới chuyển gần đúng, cập nhật mỗi lần sinh.

${[...notes].sort().map((n) => `- ${n}`).join('\n')}

## Đã chuyển

- Trục thời gian: ${schedule.length} cảnh và ${cards.length} thẻ chương, đúng từng khung với bản Remotion (${totalFrames} khung = ${sec(totalFrames)} giây).
- Hoà tan chéo 8 khung giữa các cảnh đổi nền / overlay / chia đôi.
- Toàn bộ âm thanh: ${schedule.length} đoạn giọng đọc, nhạc nền theo đoạn (lặp, fade, hạ nhạc cuối cold open) bằng đường âm lượng \`data-automation\`, ${sfxN} tiếng động đúng khung.
- Camera: đủ các kiểu (ken-burns, pan, close-up, pull-back, push-in, low-angle, cận cảnh khi khóc, dí sát khi va chạm), nén thành tween GSAP.
- Nhân vật: đủ lớp theo meta.json, đúng điểm xoay; vào cảnh (spring), di chuyển, thở, đung đưa tay, chớp mắt, biểu cảm theo cue, khẩu hình theo giọng đọc thật.
- Chia đôi màn hình: hai khung, nền, nhân vật, nhãn.
`;
fs.writeFileSync(path.join(HF_ROOT, 'TRANSLATION_NOTES.md'), notesFile);
console.log(`Đã sinh ${scenes.length} cảnh, ${audio.length} clip âm thanh, ${sec(totalFrames)} giây.`);
