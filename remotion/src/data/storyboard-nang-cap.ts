import type { ActorPlacement, SceneBeat, SceneDirection, StagePropSpec } from '../types';
import manifestRaw from './audio-manifest.json';

/**
 * Bản nâng cấp cho các cảnh quan trọng (Phần 1 giữ chân người xem + các khoảnh khắc phép thuật).
 * Mỗi mục là một hàm nhận cảnh gốc trong storyboard.ts và trả về cảnh mới, nên cảnh gốc vẫn giữ nguyên
 * để so sánh hoặc quay lại. Beat được đặt theo chữ trong lời đọc (atWord), không theo phần trăm đoán.
 */

const GROUND_Y = 950;
const STAGE_SCALE_MULTIPLIER = 0.78;

const actor = (
  slug: ActorPlacement['slug'],
  x: number,
  opts: Partial<Omit<ActorPlacement, 'slug' | 'x'>> = {}
): ActorPlacement => ({
  slug,
  x,
  y: opts.y ?? GROUND_Y,
  toX: opts.toX,
  toY: opts.toY,
  scale: Number(((opts.scale ?? 1.05) * STAGE_SCALE_MULTIPLIER).toFixed(2)),
  flipX: opts.flipX ?? false,
  expression: opts.expression ?? 'binh-thuong',
  mouth: opts.mouth ?? 'none',
  action: opts.action ?? 'idle',
  enterFrom: opts.enterFrom ?? 'none',
  delayFrames: opts.delayFrames ?? 0,
  actionDelayFrames: opts.actionDelayFrames ?? 0,
  hideHeadband: opts.hideHeadband ?? false,
  hideProp: opts.hideProp ?? false,
  vfx: opts.vfx ?? 'none',
  zIndex: opts.zIndex ?? 10,
  cues: opts.cues,
  gesture: opts.gesture,
  instanceId: opts.instanceId,
});

const segments = (manifestRaw as { segments: Array<{ index: number; text: string; audioFrames: number; durationInFrames: number }> }).segments;

/** Vị trí (0..1) của cụm từ trong lời đọc của đoạn, lùi sớm một chút để hình đến cùng lúc với lời. */
export function atWord(segmentIndex: number, phrase: string, lead = 0.015): number {
  const seg = segments.find((s) => s.index === segmentIndex);
  if (!seg) return 0;
  const idx = seg.text.indexOf(phrase);
  if (idx < 0) return 0;
  const speechShare = seg.audioFrames / Math.max(1, seg.durationInFrames);
  return Math.max(0, Math.min(0.95, (idx / seg.text.length) * speechShare - lead));
}

/** Số frame giữa hai cụm từ (để canh lúc nổ lò, lúc úp tay...) */
function framesBetween(segmentIndex: number, from: string, to: string): number {
  const seg = segments.find((s) => s.index === segmentIndex);
  if (!seg) return 60;
  return Math.max(10, Math.floor((atWord(segmentIndex, to) - atWord(segmentIndex, from)) * seg.durationInFrames));
}

const label = (text: string, opts: Partial<Extract<StagePropSpec, { type: 'pop-label' }>> = {}): StagePropSpec => ({
  type: 'pop-label',
  text,
  x: opts.x ?? 960,
  y: opts.y ?? 165,
  atFrame: opts.atFrame ?? 3,
  accent: opts.accent ?? 'gold',
  size: opts.size ?? 76,
});

type Patch = (base: SceneDirection) => SceneDirection;
const withBeats = (base: SceneDirection, beats: SceneBeat[]): SceneDirection => ({ ...base, beats });

export const NANG_CAP: Record<number, Patch> = {
  // =========================================================================
  // PHẦN 1 — COLD OPEN: 4 đoạn, ~27 giây. Mục tiêu: 8 giây đầu phải có đánh nhau thật,
  // tiếng trống, chữ to, và cú tương phản "đánh cả trời" -> "đi nhờ vả".
  // =========================================================================
  1: (base) =>
    withBeats(base, [
      {
        at: 0,
        background: 'cong-nam-thien-mon',
        camera: 'push-in',
        cameraFocus: { x: 900, y: 720, zoom: 1.16 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 680, { scale: 1.24, expression: 'gian', mouth: 'gian', action: 'attack', hideHeadband: true, vfx: 'aura' }),
          actor('cu-linh-than', 1150, { scale: 1.16, flipX: true, expression: 'ngac-nhien', action: 'hit', actionDelayFrames: 16, vfx: 'shock' }),
        ],
        props: [
          { type: 'speed-lines', intensity: 'mild', color: 'crimson' },
          label('ĐẠI NÁO THIÊN CUNG', { accent: 'red', size: 84, atFrame: 22 }),
        ],
      },
      {
        at: atWord(1, 'Mười vạn'),
        background: 'cong-nam-thien-mon',
        camera: 'static',
        mood: 'dramatic',
        actors: [
          actor('na-tra', 420, { scale: 1.0, expression: 'nham', vfx: 'dizzy' }),
          actor('ton-ngo-khong', 840, { scale: 1.14, expression: 'gian', mouth: 'cuoi', action: 'attack', hideHeadband: true, vfx: 'aura' }),
          actor('ly-thien-vuong', 1310, { scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'hit', actionDelayFrames: 16, vfx: 'sweat' }),
        ],
        props: [
          { type: 'speed-lines', intensity: 'mild', color: 'gold' },
          label('100.000 THIÊN BINH', { size: 80 }),
        ],
      },
      {
        at: atWord(1, 'Ngọc Hoàng'),
        background: 'thien-dinh',
        camera: 'push-in',
        cameraFocus: { x: 830, y: 790, zoom: 1.21 },
        mood: 'dramatic',
        actors: [
          actor('ngoc-hoang', 605, { scale: 1.26, expression: 'ngac-nhien', mouth: 'noi', action: 'talk', vfx: 'sweat' }),
          actor('vuong-linh-quan', 1240, { scale: 0.98, hideProp: true }),
        ],
      },
      {
        at: atWord(1, 'cầu cứu'),
        background: 'tay-thien-linh-son',
        camera: 'push-in', cameraFocus: { x: 1030, y: 610, zoom: 1.14 },
        mood: 'golden',
        actors: [actor('phat-to-nhu-lai', 1010, { y: 942, scale: 1.43, flipX: true, expression: 'binh-thuong', action: 'float' })],
        props: [],
      },
    ]),

  2: (base) =>
    withBeats(base, [
      {
        at: 0,
        background: 'duong-thinh-kinh',
        camera: 'pan-left',
        mood: 'neutral',
        actors: [
          actor('duong-tang', 430, { toX: 680, scale: 1.0, expression: 'binh-thuong', action: 'walk' }),
          actor('ton-ngo-khong', 830, { toX: 1090, scale: 1.05, expression: 'buon', action: 'walk', vfx: 'sweat' }),
        ],
        props: [label('500 NĂM SAU...', { size: 80, atFrame: 10 })],
      },
      {
        at: atWord(2, 'chạy đi nhờ'),
        background: 'thien-dinh',
        camera: 'static',
        mood: 'warm',
        actors: [actor('ton-ngo-khong', 280, { y: 650, scale: 0.95, expression: 'buon', mouth: 'buon', action: 'idle', vfx: 'sweat', zIndex: 5 })],
        props: [],
      },
      {
        at: atWord(2, 'Quan Âm'),
        background: 'nam-hai-pho-da',
        camera: 'static',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.13, expression: 'buon', hideProp: true }),
          actor('quan-am-bo-tat', 1270, { scale: 1.19, flipX: true, action: 'float' }),
        ],
        props: [],
      },
      {
        at: atWord(2, 'Lão Quân'),
        background: 'cung-dau-suat',
        camera: 'static',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.13, expression: 'buon', hideProp: true }),
          actor('thai-thuong-lao-quan', 1270, { scale: 1.19, flipX: true, expression: 'binh-thuong', action: 'idle' }),
        ],
        props: [],
      },
      {
        at: atWord(2, 'Di Lặc'),
        background: 'tay-thien-linh-son',
        camera: 'static',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.13, expression: 'buon', hideProp: true }),
          actor('phat-di-lac', 1270, { scale: 1.19, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
        ],
        props: [],
      },
      {
        at: atWord(2, 'Văn Thù'),
        background: 'nam-hai-pho-da',
        camera: 'static',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.13, expression: 'buon', mouth: 'buon', hideProp: true, vfx: 'sweat' }),
          actor('van-thu-bo-tat', 1270, { scale: 1.19, flipX: true, action: 'float' }),
        ],
        props: [],
      },
      {
        at: atWord(2, 'mới thắng nổi'),
        background: 'dong-yeu-quai',
        camera: 'push-in', cameraFocus: { x: 960, y: 770, zoom: 1.16 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 690, { scale: 1.14, expression: 'gian', action: 'attack' }),
          actor('gau-den', 1160, { scale: 1.24, flipX: true, expression: 'gian', action: 'guard' }),
        ],
        props: [],
      },
    ]),

  3: (base) => ({
    ...base, background: 'tay-thien-linh-son', camera: 'static', mood: 'dark',
    beats: undefined, props: [],
    actors: [
      actor('ton-ngo-khong', 685, { scale: 1.06, expression: 'buon', mouth: 'buon' }),
      actor('phat-to-nhu-lai', 1200, { scale: 1.52, flipX: true, action: 'float' }),
    ],
  }),

  // Đoạn #4 dùng riêng NarratorIntro, không đi qua sân khấu truyện.
  4: base => ({...base, actors: [], props: [], beats: undefined}),

  // =========================================================================
  // ĐỢT 2 — KHOẢNH KHẮC PHÉP THUẬT
  // =========================================================================
  11: (base) => {
    const b = base.beats ?? [];
    return withBeats(base, [
      b[0],
      {
        at: atWord(11, 'bảy mươi hai'),
        background: 'dong-ta-nguyet-tam-tinh',
        camera: 'ken-burns-in',
        mood: 'golden',
        actors: [actor('ton-ngo-khong', 640, { scale: 1.05, expression: 'vui', mouth: 'cuoi', action: 'bounce', hideHeadband: true, hideProp: true })],
        props: [{ type: 'transform-chase', mode: 'montage', x: 1220, y: 640, atFrame: 8 }, label('72 PHÉP BIẾN HÓA')],
      },
      { ...b[1], at: atWord(11, 'Học thêm'), props: [...(b[1]?.props ?? []), label('108.000 DẶM', { x: 1400, y: 200, atFrame: 12, size: 64 })] },
      { ...b[2], at: atWord(11, 'Học xong') },
    ]);
  },

  13: (base) => {
    const b = base.beats ?? [];
    return withBeats(base, [
      b[0],
      {
        at: atWord(13, 'Thử cái gì'),
        background: 'dong-hai-long-cung',
        camera: 'close-up',
        cameraFocus: { x: 760, y: 700, zoom: 1.35 },
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 760, { scale: 1.08, expression: 'gian', action: 'idle', hideHeadband: true, hideProp: true, vfx: 'anger' }),
          actor('dong-hai-long-vuong', 1300, { scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'bow', vfx: 'sweat' }),
        ],
        props: [label('NHẸ QUÁ!', { x: 760, y: 260, accent: 'red', size: 72 })],
      },
      {
        at: atWord(13, 'Cuối cùng'),
        background: 'dong-hai-long-cung',
        camera: 'low-angle',
        cameraFocus: { x: 1150, y: 980, shakeAt: 8 },
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 760, { scale: 1.08, expression: 'vui', mouth: 'cuoi', action: 'guard', hideHeadband: true, hideProp: true }),
          actor('dong-hai-long-vuong', 1560, { scale: 1.04, flipX: true, expression: 'ngac-nhien', action: 'defeat', vfx: 'alert' }),
        ],
        props: [
          { type: 'treasure-halo', x: 1150, y: 560, scale: 1.35, color: 'gold' },
          { type: 'nhu-y-bong', x: 1150, y: 960, atFrame: 6, shrinkAt: framesBetween(13, 'Cuối cùng', 'nặng một') - 20 },
        ],
      },
      {
        at: atWord(13, 'nặng một'),
        background: 'dong-hai-long-cung',
        camera: 'low-angle',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 900, { scale: 1.2, expression: 'vui', mouth: 'cuoi', action: 'attack', hideHeadband: true, vfx: 'aura' }),
          actor('dong-hai-long-vuong', 1420, { scale: 1.04, flipX: true, expression: 'ngac-nhien', action: 'cower', vfx: 'shock' }),
        ],
        props: [
          { type: 'halo-burst', x: 900, y: 700 },
          { type: 'speed-lines', intensity: 'mild', color: 'gold' },
          label('13.500 CÂN', { size: 90 }),
        ],
      },
      {
        at: atWord(13, 'Xong còn đòi'),
        background: 'dong-hai-long-cung',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 760, { scale: 1.1, expression: 'vui', mouth: 'cuoi', action: 'bounce', hideHeadband: true }),
          actor('dong-hai-long-vuong', 1300, { scale: 1.04, flipX: true, expression: 'buon', action: 'bow', vfx: 'sweat' }),
        ],
        props: [label('+ MŨ + GIÁP + GIÀY', { size: 70 })],
      },
    ]);
  },

  28: (base) => {
    const b = base.beats ?? [];
    return withBeats(base, [
      { ...b[0], props: [...(b[0]?.props ?? []), { type: 'speed-lines', intensity: 'intense', color: 'gold' }, label('300 HIỆP', { accent: 'red' })] },
      {
        at: atWord(28, 'Ngộ Không biến thành chim'),
        background: 'nui-hoa-qua',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [],
        props: [{ type: 'transform-chase', mode: 'bird-hawk', x: 960, y: 460 }],
      },
      {
        at: atWord(28, 'Ngộ Không biến thành cá'),
        background: 'dong-hai-long-cung',
        camera: 'ken-burns-out',
        mood: 'warm',
        actors: [],
        props: [{ type: 'transform-chase', mode: 'fish-kingfisher', x: 960, y: 520 }],
      },
      { ...b[2], at: atWord(28, 'Hai bên biến') },
    ]);
  },

  31: (base) => {
    const b = base.beats ?? [];
    const cook = framesBetween(31, 'Lão Quân bảo', 'Ngộ Không nhảy ra');
    return withBeats(base, [
      {
        at: 0,
        background: 'thien-dinh',
        camera: 'ken-burns-in',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 960, { scale: 1.1, expression: 'vui', mouth: 'cuoi', action: 'guard', hideHeadband: true, hideProp: true }),
        ],
        props: [{ type: 'lightning-ring', x: 960, y: 930, atFrame: 10, every: 13 }, label('CHÉM · ĐỐT · SÉT: KHÔNG SAO', { size: 58 })],
      },
      {
        at: atWord(31, 'Lão Quân bảo'),
        background: 'cung-dau-suat',
        camera: 'ken-burns-in',
        cameraFocus: { x: 900, y: 760 },
        mood: 'dramatic',
        actors: [actor('thai-thuong-lao-quan', 1480, { scale: 1.06, flipX: true, expression: 'binh-thuong', action: 'talk' })],
        props: [{ type: 'bat-quai-lo', x: 900, y: 880, dayCounter: true, burstAt: cook + 40 }],
      },
      {
        at: atWord(31, 'Ngộ Không nhảy ra'),
        background: 'cung-dau-suat',
        camera: 'pull-back',
        cameraFocus: { x: 900, y: 700 },
        mood: 'dramatic',
        actors: (b[1]?.actors ?? []).map((a) => (a.slug === 'ton-ngo-khong' ? { ...a, x: 900, enterFrom: 'bottom' as const } : a)),
        props: [
          { type: 'bat-quai-lo', x: 900, y: 880, burstAt: 0 },
          { type: 'speed-lines', intensity: 'intense', color: 'gold' },
          { type: 'shockwave', x: 900, y: 680, atFrame: 2, color: 'crimson' },
        ],
      },
    ]);
  },

  33: (base) => {
    const first: SceneBeat = { at: 0, background: base.background, camera: base.camera, cameraFocus: base.cameraFocus, mood: base.mood, actors: base.actors, props: base.props };
    return withBeats(base, [
      first,
      {
        at: atWord(33, 'ba mươi sáu'),
        background: 'cong-nam-thien-mon',
        camera: 'low-angle',
        mood: 'dark',
        actors: [actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'gian', action: 'guard', hideHeadband: true, vfx: 'alert' })],
        props: [
          { type: 'heavenly-army', side: 'both' },
          { type: 'lightning-ring', x: 960, y: 940, every: 11 },
          { type: 'speed-lines', intensity: 'mild', color: 'warm' },
          label('36 LÔI TƯỚNG', { accent: 'blue' }),
        ],
      },
    ]);
  },

  35: (base) => {
    const b = base.beats ?? [];
    return withBeats(base, [
      { ...b[0], props: [label('CƯỢC!', { x: 1250, y: 230, size: 70 })] },
      { ...b[1], at: atWord(35, 'lộn một vòng') },
      {
        at: atWord(35, 'viết lên đó'),
        background: 'ban-tay-phat',
        camera: 'close-up',
        cameraFocus: { x: 960, y: 330, zoom: 2.0 },
        mood: 'golden',
        actors: [],
        props: [{ type: 'pillar-writing', x: 960, atFrame: 4 }],
      },
      {
        at: atWord(35, 'rồi tè'),
        background: 'ban-tay-phat',
        camera: 'close-up',
        cameraFocus: { x: 1100, y: 800, zoom: 1.5 },
        mood: 'golden',
        actors: [actor('ton-ngo-khong', 1100, { scale: 1.0, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'bounce', hideHeadband: true })],
        props: [{ type: 'pillar-writing', x: 960, atFrame: -70 }, label('*tè một bãi cho chắc*', { x: 1100, y: 470, accent: 'blue', size: 52 })],
      },
      {
        at: atWord(35, 'Quay về'),
        background: 'ban-tay-phat',
        camera: 'pull-back',
        cameraFocus: { x: 960, y: 400, zoom: 1.9 },
        mood: 'dramatic',
        actors: [actor('ton-ngo-khong', 960, { scale: 0.8, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'idle', hideHeadband: true, vfx: 'alert' })],
        props: [{ type: 'pillar-writing', x: 960, atFrame: -60, revealFingers: true }],
      },
    ]);
  },

  36: (base) => ({
    ...base,
    beats: [
      {
        at: 0,
        background: 'ban-tay-phat',
        camera: 'ken-burns-in',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 900, {
            toX: 1160,
            scale: 0.9,
            expression: 'ngac-nhien',
            mouth: 'ngac-nhien',
            action: 'flee',
            hideHeadband: true,
            vfx: 'sweat',
            cues: [{ at: 30, expression: 'ngac-nhien', action: 'cower', vfx: 'shock' }],
          }),
        ],
        props: [
          { type: 'buddha-palm', x: 960, atFrame: 34 },
          { type: 'speed-lines', intensity: 'intense', color: 'gold' },
          { type: 'shockwave', x: 960, y: 900, atFrame: 34, color: 'gold' },
        ],
      },
      {
        at: atWord(36, 'Ngộ Không bị đè'),
        background: base.background,
        camera: base.camera,
        cameraFocus: base.cameraFocus,
        mood: base.mood,
        actors: base.actors,
        props: [label('500 NĂM', { size: 84, atFrame: 8 })],
      },
    ],
  }),

  42: (base) => {
    const b = base.beats ?? [];
    if (b.length < 4) return base;
    return withBeats(base, [
      { ...b[0], actors: b[0].actors?.map((a) => (a.slug === 'ten-cuop' ? { ...a, action: 'hit' as const, actionDelayFrames: 16 } : a)) },
      b[1],
      b[2],
      { ...b[3], camera: 'push-in', cameraFocus: { x: 1100, y: 700, zoom: 1.4, shakeAt: 10 }, props: [{ type: 'shockwave', x: 1140, y: 690, atFrame: 6, every: 28, color: 'crimson' }, label('ĐAU NHƯ BÚA BỔ!', { accent: 'red', size: 66 })] },
    ]);
  },

  51: (base) => {
    const b = base.beats ?? [];
    const suck = (fromX: number, stolenItem: 'weapons' | 'fire' | 'water' | 'sand') => ({
      type: 'kim-cuong-trac' as const,
      mode: 'suck-staff' as const,
      fromX,
      fromY: 720,
      toX: 1060,
      toY: 460,
      atFrame: 4,
      stolenItem,
    });
    const bull = actor('trau-xanh', 1400, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'laugh', hideProp: true });
    return withBeats(base, [
      {
        ...b[0],
        at: 0,
        props: [
          ...(b[0]?.props ?? []).map((p) => (p.type === 'kim-cuong-trac' ? { ...p, stolenItem: 'weapons' as const } : p)),
          label('BỊ HÚT: 1', { accent: 'red', atFrame: 12 }),
        ],
      },
      {
        at: atWord(51, 'Hỏa Đức'),
        background: 'dong-kim-dau',
        camera: 'pan-right',
        cameraFocus: { x: 960, y: 680, shakeAt: 12 },
        mood: 'dramatic',
        actors: [actor('hoa-duc-tinh-quan', 560, { scale: 1.04, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 10, hideProp: true, vfx: 'shock', enterFrom: 'left' }), bull],
        props: [suck(810, 'fire'), label('BỊ HÚT: 2', { accent: 'red', atFrame: 12 })],
      },
      {
        at: atWord(51, 'Thủy Đức'),
        background: 'dong-kim-dau',
        camera: 'pan-left',
        cameraFocus: { x: 960, y: 680, shakeAt: 12 },
        mood: 'dramatic',
        actors: [actor('thuy-duc-tinh-quan', 560, { scale: 1.04, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 10, vfx: 'sweat', enterFrom: 'left' }), bull],
        props: [suck(790, 'water'), label('BỊ ĐẨY NGƯỢC!', { accent: 'blue', atFrame: 12 })],
      },
      { ...b[2], at: atWord(51, 'Ngộ Không lên tận') },
      {
        at: atWord(51, 'Cũng bị hút'),
        background: 'dong-kim-dau',
        camera: 'push-in',
        cameraFocus: { x: 1200, y: 640, zoom: 1.35, shakeAt: 8 },
        mood: 'dramatic',
        actors: [actor('la-han', 620, { scale: 1.0, expression: 'ngac-nhien', action: 'defeat', vfx: 'shock' }), bull],
        props: [suck(760, 'sand'), label('BỊ HÚT: 4', { accent: 'red', atFrame: 6 })],
      },
    ]);
  },

  // =========================================================================
  // ĐỢT 3 — NHÃN MÀN HÌNH CHIA ĐÔI, CAO TRÀO, TEASER
  // =========================================================================
  72: (base) => {
    const b = base.beats ?? [];
    return withBeats(
      base,
      b.map((beat) =>
        beat.splitScreen
          ? {
              ...beat,
              splitScreen: {
                ...beat.splitScreen,
                left: { ...beat.splitScreen.left, tag: 'NGÀY XƯA: ĐÁNH TỰ DO' },
                right: { ...beat.splitScreen.right, tag: 'BÂY GIỜ: LÀM VỆ SĨ' },
              },
            }
          : beat
      )
    );
  },

  78: (base) => ({
    ...base,
    props: [...(base.props ?? []), label('ĐẤU CHIẾN THẮNG PHẬT', { size: 84, atFrame: 12 })],
  }),

  80: (base) => {
    const b = base.beats ?? [];
    return withBeats(
      base,
      b.map((beat) =>
        beat.splitScreen
          ? {
              ...beat,
              splitScreen: {
                ...beat.splitScreen,
                left: {
                  ...beat.splitScreen.left,
                  tag: 'PHIM 1986',
                  accent: 'red',
                  actors: beat.splitScreen.left.actors.map((a) => ({ ...a, expression: 'ngac-nhien' as const, mouth: 'ngac-nhien' as const, vfx: 'sweat' as const })),
                },
                right: { ...beat.splitScreen.right, tag: 'NGUYÊN TÁC', accent: 'gold' },
              },
            }
          : beat
      )
    );
  },

  86: (base) => {
    const b = base.beats ?? [];
    if (b.length < 2) return base;
    return withBeats(base, [
      b[0],
      {
        ...b[1],
        actors: [
          actor('ton-ngo-khong', 620, { scale: 1.08, expression: 'gian', action: 'attack', vfx: 'battle-aura', instanceId: 1 }),
          actor('phat-to-nhu-lai', 960, { y: 900, scale: 1.1, action: 'float', zIndex: 6, vfx: 'lotus-halo' }),
          actor('ton-ngo-khong', 1300, { scale: 1.08, flipX: true, expression: 'gian', action: 'attack', vfx: 'demon-aura', instanceId: 2 }),
        ],
        props: [
          { type: 'weapon-clash', x: 960, y: 720 },
          { type: 'clash-aura', leftColor: 'gold', rightColor: 'violet' },
          { type: 'speed-lines', intensity: 'intense', color: 'crimson' },
          label('AI THẬT? AI GIẢ?', { accent: 'red', size: 80, atFrame: 20 }),
        ],
      },
    ]);
  },
};
