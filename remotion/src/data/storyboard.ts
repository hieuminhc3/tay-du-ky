import type { ActorPlacement, SceneDirection } from '../types';
import { NANG_CAP } from './storyboard-nang-cap';

const GROUND_Y = 950;
const GROUND_LOW = 975;
const STAGE_SCALE_MULTIPLIER = 0.78;

// Helper for quick actor placement in 1920x1080 full stage (or 960x1080 split panel)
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
});

/**
 * Hand-crafted storyboard mapping all 88 narration segments (1..88).
 *
 * Upgraded directing principles:
 * - Restrained, storytelling-first character choreography (guard/one-shot attack/calm float/natural talk)
 * - Sub-beats on all long segments (>= 9s) so visuals evolve every 3–6 seconds with the narration
 * - All 41 characters used (21 core + 20 supporting cast covering every named character in the script)
 * - All 19 backgrounds used to eliminate long static streaks
 * - Pre-journey Wukong (Hồi 1–7, #09–41) uses `hideHeadband: true` (no Kim Cô circlet yet!)
 * - Split-screen comparisons, close-up focus shots, and animated narrative props (Kim Cương Trác, Cân Đẩu Vân...)
 */
export const STORYBOARD: Record<number, SceneDirection> = {
  // =========================================================================
  // PHẦN 1: Cold open (#01–04)
  // =========================================================================
  1: {
    background: 'cong-nam-thien-mon',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'cong-nam-thien-mon',
        camera: 'ken-burns-in',
        cameraFocus: { x: 860, y: 740, shakeAt: 14 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 560, {
            toX: 640,
            scale: 1.15,
            expression: 'gian',
            action: 'attack',
            actionDelayFrames: 6,
            hideHeadband: true,
            enterFrom: 'left',
          }),
          actor('vuong-linh-quan', 1320, {
            scale: 1.04,
            flipX: true,
            expression: 'gian',
            action: 'guard',
            enterFrom: 'right',
          }),
        ],
        props: [
          { type: 'heavenly-army', side: 'right' },
          { type: 'weapon-clash', x: 960, y: 690, atFrame: 14 },
        ],
      },
      {
        at: 0.56,
        background: 'thien-dinh',
        camera: 'close-up',
        cameraFocus: { x: 1120, y: 660, zoom: 1.24 },
        mood: 'golden',
        actors: [
          actor('ngoc-hoang', 1120, {
            scale: 1.12,
            flipX: true,
            expression: 'gian',
            action: 'talk',
          }),
          actor('phat-to-nhu-lai', 560, {
            y: 910,
            scale: 1.1,
            expression: 'binh-thuong',
            action: 'float',
            enterFrom: 'left',
            delayFrames: 8,
          }),
        ],
      },
    ],
  },

  2: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'neutral',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'duong-thinh-kinh',
        camera: 'pan-right',
        mood: 'neutral',
        actors: [
          actor('ton-ngo-khong', 420, {
            toX: 720,
            scale: 1.05,
            expression: 'buon',
            action: 'walk',
            vfx: 'sweat',
          }),
        ],
        props: [{ type: 'can-dau-van', y: 310, direction: 'right' }],
      },
      {
        at: 0.36,
        background: 'nam-hai-pho-da',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 480, { scale: 1.02, expression: 'buon', action: 'bow' }),
          actor('quan-am-bo-tat', 1040, {
            scale: 1.06,
            flipX: true,
            expression: 'binh-thuong',
            action: 'float',
            enterFrom: 'right',
          }),
          actor('thai-thuong-lao-quan', 1460, {
            scale: 1.04,
            flipX: true,
            expression: 'binh-thuong',
            action: 'idle',
            enterFrom: 'right',
            delayFrames: 8,
          }),
        ],
      },
      {
        at: 0.68,
        background: 'tay-thien-linh-son',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 480, { scale: 1.02, expression: 'buon', action: 'bow' }),
          actor('phat-di-lac', 1040, {
            scale: 1.06,
            flipX: true,
            expression: 'vui',
            mouth: 'cuoi',
            action: 'idle',
            enterFrom: 'right',
          }),
          actor('van-thu-bo-tat', 1460, {
            scale: 1.04,
            flipX: true,
            expression: 'binh-thuong',
            action: 'float',
            enterFrom: 'right',
            delayFrames: 8,
          }),
        ],
      },
    ],
  },

  3: {
    background: 'tay-thien-linh-son',
    camera: 'close-up',
    cameraFocus: { x: 660, y: 740, zoom: 1.32 },
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.06, expression: 'buon', mouth: 'buon', action: 'cry' }),
      actor('phat-to-nhu-lai', 1300, { scale: 1.24, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },

  4: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.16,
        expression: 'vui',
        mouth: 'cuoi',
        action: 'bounce',
        enterFrom: 'pop',
      }),
    ],
  },

  // =========================================================================
  // PHẦN 2: Nguồn và câu hỏi trung tâm (#05–09)
  // =========================================================================
  5: {
    background: 'duong-thinh-kinh',
    camera: 'pan-left',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'duong-thinh-kinh',
        camera: 'pan-left',
        mood: 'warm',
        actors: [
          actor('duong-tang', 440, { toX: 520, scale: 1.02, expression: 'binh-thuong', action: 'walk', enterFrom: 'left' }),
          actor('ton-ngo-khong', 800, { toX: 880, scale: 1.05, expression: 'vui', action: 'walk', enterFrom: 'left', delayFrames: 6 }),
          actor('tru-bat-gioi', 1140, { toX: 1220, scale: 1.02, expression: 'vui', action: 'walk', enterFrom: 'left', delayFrames: 12 }),
          actor('sa-tang', 1480, { toX: 1540, scale: 1.02, expression: 'binh-thuong', action: 'walk', enterFrom: 'left', delayFrames: 18 }),
        ],
      },
      {
        at: 0.58,
        background: 'duong-thinh-kinh',
        camera: 'close-up',
        cameraFocus: { x: 960, y: 740, zoom: 1.24 },
        mood: 'warm',
        actors: [
          actor('duong-tang', 560, { scale: 1.02, expression: 'binh-thuong', action: 'idle' }),
          actor('ton-ngo-khong', 960, { scale: 1.08, expression: 'vui', action: 'talk' }),
          actor('sa-tang', 1360, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'idle' }),
        ],
      },
    ],
  },

  6: {
    background: 'thien-dinh',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 720, zoom: 1.26 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'ngac-nhien', action: 'idle', vfx: 'question' }),
    ],
  },

  7: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dramatic',
    actors: [],
    overlay: { type: 'title-card', subtitle: 'Một câu hỏi xuyên suốt 100 hồi Tây Du Ký' },
  },

  8: {
    background: 'dong-yeu-quai',
    camera: 'static',
    mood: 'neutral',
    actors: [],
    beats: [
      {
        at: 0,
        splitScreen: {
          vsText: 'VS',
          left: {
            tag: 'LÚC TRẺ',
            accent: 'gold',
            background: 'cong-nam-thien-mon',
            mood: 'golden',
            actors: [
              actor('ton-ngo-khong', 480, { scale: 1.06, expression: 'vui', mouth: 'cuoi', action: 'guard', hideHeadband: true }),
            ],
          },
          right: {
            tag: 'LÚC ĐI LÀM',
            accent: 'red',
            background: 'dong-yeu-quai',
            mood: 'dark',
            actors: [
              actor('ton-ngo-khong', 300, { scale: 0.96, expression: 'ngac-nhien', action: 'idle', vfx: 'sweat' }),
              actor('gau-den', 690, { scale: 1.04, flipX: true, expression: 'gian', mouth: 'cuoi', action: 'guard' }),
            ],
          },
        },
      },
      {
        at: 0.58,
        splitScreen: null,
        background: 'dong-yeu-quai',
        camera: 'close-up',
        cameraFocus: { x: 640, y: 760, zoom: 1.28 },
        mood: 'neutral',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.06, expression: 'buon', action: 'defeat', vfx: 'sweat' }),
          actor('gau-den', 1320, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
        ],
      },
    ],
  },

  9: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.18,
        expression: 'vui',
        mouth: 'cuoi',
        action: 'guard',
        hideHeadband: true,
      }),
    ],
  },

  // =========================================================================
  // PHẦN 3: Ngộ Không thời đỉnh cao (#10–25) — PRE-JOURNEY: hideHeadband: true!
  // =========================================================================
  10: {
    background: 'nui-hoa-qua',
    camera: 'pull-back',
    cameraFocus: { x: 960, y: 740, zoom: 1.28 },
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.12,
        expression: 'vui',
        action: 'bounce',
        hideHeadband: true,
        hideProp: true,
        enterFrom: 'pop',
      }),
    ],
  },

  11: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-ta-nguyet-tam-tinh',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('bo-de-to-su', 620, { scale: 1.12, expression: 'binh-thuong', action: 'talk', enterFrom: 'left' }),
          actor('ton-ngo-khong', 1280, {
            scale: 1.04,
            flipX: true,
            expression: 'vui',
            action: 'bow',
            hideHeadband: true,
            hideProp: true,
            enterFrom: 'right',
            delayFrames: 8,
          }),
        ],
      },
      {
        at: 0.38,
        background: 'dong-ta-nguyet-tam-tinh',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('bo-de-to-su', 560, { scale: 1.08, expression: 'vui', action: 'idle' }),
          actor('ton-ngo-khong', 1020, {
            toX: 1460,
            y: 780,
            toY: 660,
            scale: 1.0,
            expression: 'vui',
            mouth: 'cuoi',
            action: 'float',
            hideHeadband: true,
            hideProp: true,
          }),
        ],
        props: [
          { type: 'poof-smoke', x: 1020, y: 650, atFrame: 4 },
          { type: 'can-dau-van', y: 310, direction: 'right' },
        ],
      },
      {
        at: 0.72,
        background: 'dong-ta-nguyet-tam-tinh',
        camera: 'close-up',
        cameraFocus: { x: 640, y: 740, zoom: 1.24 },
        mood: 'neutral',
        actors: [
          actor('bo-de-to-su', 640, { scale: 1.12, expression: 'gian', action: 'talk' }),
          actor('ton-ngo-khong', 1280, {
            toX: 1460,
            scale: 1.02,
            flipX: true,
            expression: 'buon',
            action: 'walk',
            hideHeadband: true,
            hideProp: true,
          }),
        ],
      },
    ],
  },

  12: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'close-up',
    cameraFocus: { x: 740, y: 720, zoom: 1.32 },
    mood: 'neutral',
    actors: [
      actor('bo-de-to-su', 740, { scale: 1.12, expression: 'nham', action: 'idle', vfx: 'sweat' }),
      actor('ton-ngo-khong', 1320, { scale: 1.02, flipX: true, expression: 'ngac-nhien', action: 'idle', hideHeadband: true, hideProp: true }),
    ],
  },

  13: {
    background: 'dong-hai-long-cung',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-hai-long-cung',
        camera: 'pan-right',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 600, {
            scale: 1.08,
            expression: 'vui',
            action: 'talk',
            hideHeadband: true,
            hideProp: true,
            enterFrom: 'left',
          }),
          actor('dong-hai-long-vuong', 1320, {
            scale: 1.12,
            flipX: true,
            expression: 'ngac-nhien',
            action: 'idle',
            vfx: 'sweat',
            enterFrom: 'right',
          }),
        ],
      },
      {
        at: 0.45,
        background: 'dong-hai-long-cung',
        camera: 'ken-burns-in',
        cameraFocus: { x: 840, y: 720, shakeAt: 10 },
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 720, {
            scale: 1.16,
            expression: 'vui',
            mouth: 'cuoi',
            action: 'attack',
            actionDelayFrames: 4,
            hideHeadband: true,
            enterFrom: 'pop',
          }),
          actor('dong-hai-long-vuong', 1360, {
            scale: 1.1,
            flipX: true,
            expression: 'ngac-nhien',
            mouth: 'ngac-nhien',
            action: 'defeat',
            vfx: 'alert',
          }),
        ],
      },
    ],
  },

  14: {
    background: 'am-phu',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 580, {
        scale: 1.12,
        expression: 'gian',
        mouth: 'cuoi',
        action: 'guard',
        hideHeadband: true,
        enterFrom: 'left',
      }),
      actor('diem-vuong', 1340, {
        scale: 1.1,
        flipX: true,
        expression: 'ngac-nhien',
        mouth: 'ngac-nhien',
        action: 'defeat',
        vfx: 'sweat',
        enterFrom: 'right',
      }),
    ],
    props: [{ type: 'so-sinh-tu', x: 960, y: 520, crossedOut: true }],
  },

  15: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'golden',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'thien-dinh',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('dong-hai-long-vuong', 460, { scale: 1.0, expression: 'buon', action: 'bow', enterFrom: 'left' }),
          actor('diem-vuong', 820, { scale: 1.0, expression: 'buon', action: 'talk', enterFrom: 'left', delayFrames: 8 }),
          actor('ngoc-hoang', 1400, { scale: 1.16, flipX: true, expression: 'binh-thuong', action: 'idle' }),
        ],
      },
      {
        at: 0.52,
        background: 'thien-dinh',
        camera: 'ken-burns-in',
        mood: 'golden',
        actors: [
          actor('ngoc-hoang', 640, { scale: 1.14, expression: 'binh-thuong', action: 'talk' }),
          actor('ton-ngo-khong', 1280, {
            scale: 1.05,
            flipX: true,
            expression: 'vui',
            action: 'idle',
            hideHeadband: true,
            enterFrom: 'right',
          }),
        ],
      },
    ],
  },

  16: {
    background: 'ngu-ma-giam',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.24 },
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.12,
        expression: 'ngac-nhien',
        mouth: 'ngac-nhien',
        action: 'idle',
        hideHeadband: true,
        vfx: 'question',
      }),
    ],
  },

  17: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    cameraFocus: { x: 960, y: 720, shakeAt: 8 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.2,
        expression: 'gian',
        mouth: 'gian',
        action: 'attack',
        actionDelayFrames: 4,
        hideHeadband: true,
        vfx: 'anger',
        enterFrom: 'pop',
      }),
    ],
  },

  18: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'nui-hoa-qua',
        camera: 'pan-right',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 480, { scale: 1.08, expression: 'gian', action: 'guard', hideHeadband: true }),
          actor('ly-thien-vuong', 1040, { scale: 1.04, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right' }),
          actor('cu-linh-than', 1440, { scale: 1.1, flipX: true, expression: 'gian', action: 'attack', actionDelayFrames: 8, enterFrom: 'right', delayFrames: 6 }),
        ],
        props: [{ type: 'heavenly-army', side: 'right' }],
      },
      {
        at: 0.36,
        background: 'nui-hoa-qua',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 8 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 620, { scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'attack', actionDelayFrames: 4, hideHeadband: true }),
          actor('cu-linh-than', 1240, { toX: 1460, scale: 1.1, flipX: true, expression: 'ngac-nhien', action: 'defeat', vfx: 'alert' }),
        ],
        props: [{ type: 'weapon-clash', x: 940, y: 700, atFrame: 8 }],
      },
      {
        at: 0.68,
        background: 'nui-hoa-qua',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 10 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'attack', actionDelayFrames: 4, hideHeadband: true }),
          actor('na-tra', 1240, { toX: 1440, scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'defeat', vfx: 'alert', enterFrom: 'right' }),
        ],
        props: [{ type: 'weapon-clash', x: 960, y: 700, atFrame: 10 }],
      },
    ],
  },

  19: {
    background: 'vuon-ban-dao',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('ngoc-hoang', 620, { scale: 1.1, expression: 'binh-thuong', action: 'talk' }),
      actor('ton-ngo-khong', 1300, {
        scale: 1.08,
        flipX: true,
        expression: 'vui',
        action: 'bounce',
        hideHeadband: true,
      }),
    ],
  },

  20: {
    background: 'vuon-ban-dao',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 720, zoom: 1.28 },
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.14,
        expression: 'vui',
        mouth: 'cuoi',
        action: 'idle',
        hideHeadband: true,
      }),
    ],
    props: [{ type: 'peach-gourd', x: 1220, y: 600, mode: 'peach' }],
  },

  21: {
    background: 'vuon-ban-dao',
    camera: 'pan-right',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'vuon-ban-dao',
        camera: 'pan-right',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 760, {
            toX: 1120,
            scale: 1.12,
            expression: 'vui',
            mouth: 'cuoi',
            action: 'walk',
            hideHeadband: true,
          }),
        ],
        props: [
          { type: 'peach-gourd', x: 520, y: 560, mode: 'peach' },
          { type: 'peach-gourd', x: 1380, y: 580, mode: 'peach' },
        ],
      },
      {
        at: 0.48,
        background: 'cung-dau-suat',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 740, {
            scale: 1.12,
            expression: 'vui',
            mouth: 'cuoi',
            action: 'bounce',
            hideHeadband: true,
            enterFrom: 'left',
          }),
        ],
        props: [
          { type: 'peach-gourd', x: 1160, y: 560, mode: 'gourd' },
          { type: 'peach-gourd', x: 1330, y: 640, mode: 'gourd' },
        ],
      },
    ],
  },

  22: {
    background: 'nui-hoa-qua',
    camera: 'pan-left',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 1320, {
        toX: 780,
        scale: 1.1,
        flipX: true,
        expression: 'ngac-nhien',
        action: 'flee',
        hideHeadband: true,
        vfx: 'sweat',
      }),
    ],
  },

  23: {
    background: 'cong-nam-thien-mon',
    camera: 'ken-burns-in',
    cameraFocus: { x: 960, y: 700, shakeAt: 12 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 460, { scale: 1.12, expression: 'gian', action: 'attack', actionDelayFrames: 6, hideHeadband: true }),
      actor('ly-thien-vuong', 1020, { scale: 1.02, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right' }),
      actor('na-tra', 1300, { scale: 1.0, flipX: true, expression: 'gian', action: 'attack', actionDelayFrames: 14, enterFrom: 'right', delayFrames: 8 }),
      actor('cu-linh-than', 1560, { scale: 1.06, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right', delayFrames: 16 }),
    ],
    props: [
      { type: 'heavenly-army', side: 'right' },
      { type: 'weapon-clash', x: 760, y: 700, atFrame: 14 },
    ],
  },

  24: {
    background: 'nui-hoa-qua',
    camera: 'pull-back',
    cameraFocus: { x: 960, y: 740, zoom: 1.28 },
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, {
        scale: 1.2,
        expression: 'vui',
        mouth: 'cuoi',
        action: 'guard',
        hideHeadband: true,
      }),
    ],
    props: [{ type: 'halo-burst', x: 960, y: 660 }],
  },

  25: {
    background: 'nui-hoa-qua',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 720, zoom: 1.24 },
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'binh-thuong', action: 'idle', hideHeadband: true }),
    ],
  },

  // =========================================================================
  // PHẦN 4: Huyền thoại có một vết nứt (#26–40) — PRE-JOURNEY: hideHeadband: true!
  // =========================================================================
  26: {
    background: 'thien-dinh',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 720, zoom: 1.22 },
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.1, expression: 'ngac-nhien', action: 'idle', hideHeadband: true }),
    ],
  },

  27: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'golden',
    actors: [
      actor('quan-am-bo-tat', 600, { scale: 1.08, expression: 'binh-thuong', action: 'talk', enterFrom: 'left' }),
      actor('nhi-lang-than', 1300, { scale: 1.14, flipX: true, expression: 'binh-thuong', action: 'guard', enterFrom: 'right', delayFrames: 10 }),
    ],
  },

  28: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'nui-hoa-qua',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 14 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 600, { scale: 1.12, expression: 'gian', action: 'attack', actionDelayFrames: 6, hideHeadband: true }),
          actor('nhi-lang-than', 1320, { scale: 1.12, flipX: true, expression: 'gian', action: 'attack', actionDelayFrames: 10 }),
        ],
        props: [{ type: 'weapon-clash', x: 960, y: 700, atFrame: 14 }],
      },
      {
        at: 0.42,
        background: 'nui-hoa-qua',
        camera: 'pan-right',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 620, { scale: 1.08, expression: 'vui', action: 'guard', hideHeadband: true }),
          actor('nhi-lang-than', 1300, { scale: 1.08, flipX: true, expression: 'gian', action: 'guard' }),
        ],
        props: [
          { type: 'poof-smoke', x: 620, y: 660, atFrame: 4 },
          { type: 'poof-smoke', x: 1300, y: 660, atFrame: 22 },
        ],
      },
      {
        at: 0.72,
        background: 'nui-hoa-qua',
        camera: 'pan-left',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 620, { scale: 1.08, expression: 'ngac-nhien', action: 'guard', hideHeadband: true }),
          actor('nhi-lang-than', 1300, { scale: 1.08, flipX: true, expression: 'vui', action: 'guard' }),
        ],
        props: [
          { type: 'poof-smoke', x: 620, y: 660, atFrame: 4 },
          { type: 'poof-smoke', x: 1300, y: 660, atFrame: 20 },
        ],
      },
    ],
  },

  29: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'nui-hoa-qua',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 640, shakeAt: 32 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 560, { scale: 1.08, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 30, hideHeadband: true, vfx: 'alert' }),
          actor('nhi-lang-than', 1080, { scale: 1.06, flipX: true, expression: 'gian', action: 'guard' }),
          actor('thai-thuong-lao-quan', 1520, { y: 640, scale: 0.94, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
        props: [
          { type: 'kim-cuong-trac', mode: 'throw', fromX: 1460, fromY: 420, toX: 560, toY: 630, atFrame: 6 },
        ],
      },
      {
        at: 0.56,
        background: 'nui-hoa-qua',
        camera: 'close-up',
        cameraFocus: { x: 680, y: 780, zoom: 1.24, shakeAt: 14 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 540, { scale: 1.06, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'faint', hideHeadband: true, vfx: 'dizzy' }),
          actor('hao-thien-khuyen', 980, { toX: 720, y: 970, scale: 0.86, flipX: true, expression: 'gian', action: 'attack', actionDelayFrames: 8, enterFrom: 'right' }),
          actor('nhi-lang-than', 1360, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'guard' }),
        ],
      },
    ],
  },

  30: {
    background: 'cung-dau-suat',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 620, zoom: 1.18 },
    mood: 'golden',
    actors: [
      actor('thai-thuong-lao-quan', 960, { y: GROUND_LOW, scale: 1.08, expression: 'binh-thuong', action: 'talk' }),
    ],
    props: [{ type: 'kim-cuong-trac', mode: 'showcase', toX: 1280, toY: 560 }],
  },

  31: {
    background: 'cung-dau-suat',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'cung-dau-suat',
        camera: 'ken-burns-in',
        mood: 'dramatic',
        actors: [
          actor('thai-thuong-lao-quan', 1320, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'talk' }),
        ],
        props: [
          { type: 'tam-muoi-fire', x: 960, y: 810 },
        ],
      },
      {
        at: 0.52,
        background: 'cung-dau-suat',
        camera: 'pull-back',
        cameraFocus: { x: 780, y: 700, zoom: 1.24, shakeAt: 6 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 660, {
            scale: 1.14,
            expression: 'gian',
            mouth: 'gian',
            action: 'attack',
            actionDelayFrames: 4,
            hideHeadband: true,
            vfx: 'fire-eyes',
            enterFrom: 'pop',
          }),
          actor('thai-thuong-lao-quan', 1340, {
            scale: 1.06,
            flipX: true,
            expression: 'ngac-nhien',
            action: 'defeat',
            vfx: 'alert',
          }),
        ],
        props: [{ type: 'poof-smoke', x: 920, y: 660, atFrame: 0 }],
      },
    ],
  },

  32: {
    background: 'cung-dau-suat',
    camera: 'close-up',
    cameraFocus: { x: 700, y: 740, zoom: 1.24 },
    mood: 'warm',
    actors: [
      actor('thai-thuong-lao-quan', 660, { scale: 1.08, expression: 'buon', action: 'idle', vfx: 'sweat' }),
      actor('ton-ngo-khong', 1280, {
        scale: 1.12,
        flipX: true,
        expression: 'vui',
        mouth: 'cuoi',
        action: 'idle',
        hideHeadband: true,
        vfx: 'fire-eyes',
      }),
    ],
  },

  33: {
    background: 'cong-nam-thien-mon',
    camera: 'ken-burns-in',
    cameraFocus: { x: 960, y: 720, shakeAt: 14 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 580, { scale: 1.12, expression: 'gian', action: 'attack', actionDelayFrames: 6, hideHeadband: true }),
      actor('vuong-linh-quan', 1300, { scale: 1.14, flipX: true, expression: 'gian', mouth: 'gian', action: 'attack', actionDelayFrames: 10, enterFrom: 'right' }),
    ],
    props: [
      { type: 'heavenly-army', side: 'right' },
      { type: 'weapon-clash', x: 940, y: 700, atFrame: 14 },
    ],
  },

  34: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'golden',
    actors: [
      actor('ngoc-hoang', 640, { scale: 1.12, expression: 'binh-thuong', action: 'talk' }),
      actor('phat-to-nhu-lai', 1320, { scale: 1.2, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
    ],
  },

  35: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'tay-thien-linh-son',
        camera: 'ken-burns-out',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 580, { scale: 1.0, expression: 'vui', mouth: 'cuoi', action: 'talk', hideHeadband: true }),
          actor('phat-to-nhu-lai', 1320, { scale: 1.28, flipX: true, expression: 'binh-thuong', action: 'float' }),
        ],
      },
      {
        at: 0.34,
        background: 'ban-tay-phat',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 520, { toX: 1020, scale: 0.94, expression: 'vui', mouth: 'cuoi', action: 'bounce', hideHeadband: true }),
        ],
        props: [{ type: 'can-dau-van', y: 310, direction: 'right' }],
      },
      {
        at: 0.72,
        background: 'ban-tay-phat',
        camera: 'pull-back',
        cameraFocus: { x: 960, y: 660, zoom: 1.28 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 960, { scale: 0.88, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'idle', hideHeadband: true, vfx: 'alert' }),
        ],
        overlay: null,
      },
    ],
  },

  36: {
    background: 'nui-ngu-hanh',
    camera: 'ken-burns-in',
    cameraFocus: { x: 960, y: 780, shakeAt: 4 },
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.0, expression: 'buon', mouth: 'buon', action: 'defeat', hideHeadband: true }),
    ],
  },

  37: {
    background: 'cong-nam-thien-mon',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.22 },
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.04, expression: 'ngac-nhien', action: 'idle', hideHeadband: true, vfx: 'question' }),
    ],
  },

  38: {
    background: 'cong-nam-thien-mon',
    camera: 'static',
    mood: 'dark',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'three-losses', highlightCount: 1 },
      },
      {
        at: 0.34,
        actors: [],
        overlay: { type: 'three-losses', highlightCount: 2 },
      },
      {
        at: 0.68,
        actors: [],
        overlay: { type: 'three-losses', highlightCount: 3 },
      },
    ],
  },

  39: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('nhi-lang-than', 360, { y: GROUND_LOW, scale: 0.96, expression: 'binh-thuong', action: 'guard' }),
      actor('thai-thuong-lao-quan', 660, { y: GROUND_LOW - 20, scale: 0.92, expression: 'binh-thuong', action: 'float' }),
      actor('vuong-linh-quan', 1040, { y: GROUND_LOW, scale: 0.98, expression: 'gian', action: 'guard' }),
      actor('phat-to-nhu-lai', 1480, { y: GROUND_LOW, scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },

  40: {
    background: 'nui-ngu-hanh',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.08, expression: 'binh-thuong', action: 'idle', hideHeadband: true }),
    ],
  },

  // =========================================================================
  // PHẦN 5: Trên đường thỉnh kinh: những lần phải đi cầu cứu (#41–62)
  // =========================================================================
  41: {
    background: 'nui-ngu-hanh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('duong-tang', 640, { scale: 1.08, expression: 'vui', action: 'talk', enterFrom: 'left' }),
      actor('ton-ngo-khong', 1280, {
        scale: 1.06,
        flipX: true,
        expression: 'vui',
        action: 'bow',
        hideHeadband: true,
        enterFrom: 'right',
      }),
    ],
  },

  42: {
    background: 'duong-thinh-kinh',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'duong-thinh-kinh',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 740, shakeAt: 8 },
        mood: 'dramatic',
        actors: [
          actor('duong-tang', 360, { scale: 1.0, expression: 'ngac-nhien', action: 'idle', vfx: 'alert' }),
          actor('ton-ngo-khong', 760, { scale: 1.06, expression: 'gian', action: 'attack', actionDelayFrames: 4, hideHeadband: true }),
          actor('ten-cuop', 1240, { scale: 1.0, flipX: true, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 8 }),
          actor('ten-cuop', 1520, { scale: 0.98, flipX: true, expression: 'buon', action: 'defeat', actionDelayFrames: 12 }),
        ],
        props: [{ type: 'weapon-clash', x: 1020, y: 710, atFrame: 8 }],
      },
      {
        at: 0.25,
        background: 'duong-thinh-kinh',
        camera: 'pan-left',
        mood: 'dramatic',
        actors: [
          actor('duong-tang', 600, { scale: 1.06, expression: 'gian', action: 'talk', vfx: 'anger' }),
          actor('ton-ngo-khong', 1240, {
            toX: 1460,
            scale: 1.06,
            expression: 'gian',
            action: 'walk',
            hideHeadband: true,
          }),
        ],
      },
      {
        at: 0.52,
        background: 'duong-thinh-kinh',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('duong-tang', 640, { scale: 1.06, expression: 'binh-thuong', action: 'idle' }),
          actor('quan-am-bo-tat', 1300, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
        props: [{ type: 'kim-co-hat', x: 960, y: 580 }],
      },
      {
        at: 0.76,
        background: 'duong-thinh-kinh',
        camera: 'close-up',
        cameraFocus: { x: 1120, y: 740, zoom: 1.28, shakeAt: 8 },
        mood: 'dramatic',
        actors: [
          actor('duong-tang', 580, { scale: 1.04, expression: 'gian', action: 'talk' }),
          actor('ton-ngo-khong', 1140, {
            scale: 1.08,
            flipX: true,
            expression: 'buon',
            mouth: 'gian',
            action: 'defeat',
            vfx: 'headache',
          }),
        ],
      },
    ],
  },

  43: {
    background: 'duong-thinh-kinh',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.24 },
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.08, expression: 'buon', action: 'defeat', vfx: 'headache' }),
    ],
  },

  44: {
    background: 'duong-thinh-kinh',
    camera: 'pan-left',
    mood: 'neutral',
    actors: [
      actor('duong-tang', 440, { toX: 500, scale: 1.0, expression: 'binh-thuong', action: 'walk' }),
      actor('ton-ngo-khong', 800, { toX: 860, scale: 1.04, expression: 'binh-thuong', action: 'walk' }),
      actor('tru-bat-gioi', 1140, { toX: 1200, scale: 1.0, expression: 'binh-thuong', action: 'walk' }),
      actor('sa-tang', 1480, { toX: 1540, scale: 1.0, expression: 'binh-thuong', action: 'walk' }),
    ],
  },

  45: {
    background: 'dong-yeu-quai',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-yeu-quai',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 16 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 600, { scale: 1.08, expression: 'gian', action: 'attack', actionDelayFrames: 8 }),
          actor('gau-den', 1300, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard', enterFrom: 'right' }),
        ],
        props: [{ type: 'ao-ca-sa', x: 1460, y: 560 }],
      },
      {
        at: 0.54,
        background: 'nam-hai-pho-da',
        camera: 'pan-right',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 480, { scale: 1.02, expression: 'binh-thuong', action: 'idle' }),
          actor('gau-den', 960, { scale: 1.04, flipX: true, expression: 'buon', action: 'bow' }),
          actor('quan-am-bo-tat', 1460, { scale: 1.1, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
      },
    ],
  },

  46: {
    background: 'hoa-van-dong',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'hoa-van-dong',
        camera: 'ken-burns-in',
        cameraFocus: { x: 880, y: 720, shakeAt: 10 },
        mood: 'dramatic',
        actors: [
          actor('hong-hai-nhi', 560, { scale: 1.1, expression: 'gian', mouth: 'cuoi', action: 'attack', actionDelayFrames: 4, enterFrom: 'left' }),
          actor('ton-ngo-khong', 1320, { scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'guard', vfx: 'alert' }),
        ],
        props: [{ type: 'tam-muoi-fire', x: 960, y: 800 }],
      },
      {
        at: 0.38,
        background: 'hoa-van-dong',
        camera: 'pan-right',
        mood: 'dramatic',
        actors: [
          actor('dong-hai-long-vuong', 540, { y: 740, scale: 0.96, expression: 'ngac-nhien', action: 'float', enterFrom: 'left' }),
          actor('hong-hai-nhi', 1340, { scale: 1.1, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard' }),
        ],
        props: [{ type: 'tam-muoi-fire', x: 960, y: 780, rain: true }],
      },
      {
        at: 0.68,
        background: 'hoa-van-dong',
        camera: 'close-up',
        cameraFocus: { x: 1080, y: 780, zoom: 1.24 },
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 900, { scale: 1.04, expression: 'nham', action: 'faint', vfx: 'dizzy' }),
          actor('tru-bat-gioi', 1300, { scale: 1.06, flipX: true, expression: 'buon', action: 'bow', vfx: 'sweat', enterFrom: 'right' }),
        ],
      },
    ],
  },

  47: {
    background: 'hoa-van-dong',
    camera: 'close-up',
    cameraFocus: { x: 680, y: 780, zoom: 1.28 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.06, expression: 'nham', action: 'faint', vfx: 'dizzy' }),
      actor('hong-hai-nhi', 1300, { scale: 1.08, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
    ],
  },

  48: {
    background: 'nam-hai-pho-da',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [
      actor('quan-am-bo-tat', 640, { scale: 1.14, expression: 'binh-thuong', action: 'float' }),
      actor('hong-hai-nhi', 1260, { scale: 1.02, flipX: true, expression: 'buon', action: 'bow' }),
    ],
  },

  49: {
    background: 'dong-kim-dau',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('trau-xanh', 960, { y: GROUND_LOW, scale: 1.14, expression: 'gian', mouth: 'cuoi', action: 'guard', enterFrom: 'pop' }),
    ],
  },

  50: {
    background: 'dong-kim-dau',
    camera: 'ken-burns-in',
    cameraFocus: { x: 960, y: 680, shakeAt: 16 },
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 580, { scale: 1.08, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat', actionDelayFrames: 18, hideProp: true, vfx: 'alert' }),
      actor('trau-xanh', 1340, { scale: 1.14, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard', hideProp: true }),
    ],
    props: [
      { type: 'kim-cuong-trac', mode: 'suck-staff', fromX: 640, fromY: 740, toX: 1020, toY: 470, atFrame: 4 },
    ],
  },

  51: {
    background: 'dong-kim-dau',
    camera: 'pan-right',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-kim-dau',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 680, shakeAt: 10 },
        mood: 'dramatic',
        actors: [
          actor('na-tra', 540, { scale: 1.04, expression: 'ngac-nhien', action: 'defeat', hideProp: true, vfx: 'alert', enterFrom: 'left' }),
          actor('trau-xanh', 1360, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard', hideProp: true }),
        ],
        props: [
          { type: 'kim-cuong-trac', mode: 'suck-staff', fromX: 600, fromY: 720, toX: 980, toY: 460, atFrame: 0 },
        ],
      },
      {
        at: 0.32,
        background: 'dong-kim-dau',
        camera: 'pan-right',
        cameraFocus: { x: 960, y: 680, shakeAt: 10 },
        mood: 'dramatic',
        actors: [
          actor('hoa-duc-tinh-quan', 460, { scale: 1.02, expression: 'ngac-nhien', action: 'defeat', hideProp: true, vfx: 'alert', enterFrom: 'left' }),
          actor('thuy-duc-tinh-quan', 820, { scale: 1.02, expression: 'ngac-nhien', action: 'defeat', vfx: 'sweat', enterFrom: 'left', delayFrames: 8 }),
          actor('trau-xanh', 1400, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard', hideProp: true }),
        ],
        props: [
          { type: 'kim-cuong-trac', mode: 'suck-staff', fromX: 520, fromY: 720, toX: 1060, toY: 460, atFrame: 4 },
        ],
      },
      {
        at: 0.68,
        background: 'tay-thien-linh-son',
        camera: 'ken-burns-in',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 460, { scale: 1.02, expression: 'buon', action: 'idle', hideProp: true, vfx: 'sweat' }),
          actor('la-han', 960, { scale: 1.04, flipX: true, expression: 'ngac-nhien', action: 'defeat', vfx: 'sweat', enterFrom: 'right' }),
          actor('phat-to-nhu-lai', 1420, { scale: 1.18, flipX: true, expression: 'binh-thuong', action: 'float' }),
        ],
      },
    ],
  },

  52: {
    background: 'tay-thien-linh-son',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.24 },
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 560, { scale: 1.06, expression: 'ngac-nhien', action: 'idle', hideProp: true }),
      actor('la-han', 1020, { scale: 1.06, flipX: true, expression: 'binh-thuong', action: 'talk' }),
      actor('phat-to-nhu-lai', 1460, { scale: 1.14, flipX: true, expression: 'nham', action: 'float', zIndex: 8 }),
    ],
  },

  53: {
    background: 'cung-dau-suat',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('thai-thuong-lao-quan', 640, { scale: 1.12, expression: 'ngac-nhien', action: 'talk', vfx: 'sweat' }),
      actor('trau-xanh', 1240, { toX: 1460, scale: 1.08, expression: 'vui', mouth: 'cuoi', action: 'walk' }),
    ],
  },

  54: {
    background: 'cung-dau-suat',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 660, zoom: 1.22 },
    mood: 'golden',
    actors: [
      actor('thai-thuong-lao-quan', 960, { scale: 1.12, expression: 'binh-thuong', action: 'idle' }),
    ],
    props: [{ type: 'kim-cuong-trac', mode: 'showcase', toX: 1260, toY: 560 }],
  },

  55: {
    background: 'dong-kim-dau',
    camera: 'static',
    mood: 'dramatic',
    actors: [],
    splitScreen: {
      vsText: '=',
      left: {
        tag: 'HỒI 6 · 500 NĂM TRƯỚC',
        accent: 'gold',
        background: 'nui-hoa-qua',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 340, { scale: 0.96, expression: 'ngac-nhien', action: 'defeat', hideHeadband: true, vfx: 'dizzy' }),
          actor('thai-thuong-lao-quan', 690, { y: 780, scale: 0.88, flipX: true, expression: 'binh-thuong', action: 'float' }),
        ],
      },
      right: {
        tag: 'HỒI 50–52 · ĐỘNG KIM ĐÂU',
        accent: 'red',
        background: 'dong-kim-dau',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 340, { scale: 0.96, expression: 'ngac-nhien', action: 'defeat', hideProp: true, vfx: 'alert' }),
          actor('trau-xanh', 680, { scale: 1.0, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'guard' }),
        ],
      },
    },
  },

  56: {
    background: 'dong-kim-dau',
    camera: 'pan-left',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 540, { scale: 1.06, expression: 'buon', mouth: 'buon', action: 'defeat', hideProp: true, vfx: 'sweat' }),
      actor('trau-xanh', 1080, { scale: 1.06, flipX: true, expression: 'vui', action: 'idle' }),
      actor('thai-thuong-lao-quan', 1480, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
    props: [{ type: 'kim-cuong-trac', mode: 'showcase', toX: 1280, toY: 480 }],
  },

  57: {
    background: 'su-da-linh',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'su-da-linh',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 12 },
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 420, { scale: 1.02, expression: 'gian', action: 'guard' }),
          actor('su-tu-xanh', 920, { scale: 1.02, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right' }),
          actor('voi-trang', 1240, { scale: 1.02, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right', delayFrames: 6 }),
          actor('dai-bang', 1560, { scale: 1.08, flipX: true, expression: 'gian', mouth: 'cuoi', action: 'attack', actionDelayFrames: 10, enterFrom: 'right', delayFrames: 12 }),
        ],
      },
      {
        at: 0.54,
        background: 'su-da-linh',
        camera: 'close-up',
        cameraFocus: { x: 760, y: 760, zoom: 1.28 },
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 740, { scale: 1.08, expression: 'buon', mouth: 'buon', action: 'cry' }),
          actor('dai-bang', 1380, { scale: 1.14, flipX: true, expression: 'vui', action: 'float' }),
        ],
        props: [{ type: 'can-dau-van', y: 310, direction: 'right' }],
      },
    ],
  },

  58: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'tay-thien-linh-son',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('van-thu-bo-tat', 380, { scale: 0.98, expression: 'binh-thuong', action: 'float', enterFrom: 'left' }),
          actor('su-tu-xanh', 680, { scale: 0.94, expression: 'buon', action: 'bow', enterFrom: 'left', delayFrames: 6 }),
          actor('pho-hien-bo-tat', 1180, { scale: 0.98, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right', delayFrames: 8 }),
          actor('voi-trang', 1500, { scale: 0.94, flipX: true, expression: 'buon', action: 'bow', enterFrom: 'right', delayFrames: 12 }),
        ],
      },
      {
        at: 0.48,
        background: 'tay-thien-linh-son',
        camera: 'pan-right',
        mood: 'golden',
        actors: [
          actor('ton-ngo-khong', 480, { scale: 1.02, expression: 'ngac-nhien', action: 'idle', vfx: 'question' }),
          actor('phat-to-nhu-lai', 1000, { scale: 1.2, flipX: true, expression: 'binh-thuong', action: 'float' }),
          actor('dai-bang', 1480, { scale: 1.08, flipX: true, expression: 'vui', action: 'float', enterFrom: 'right' }),
        ],
      },
    ],
  },

  59: {
    background: 'tay-thien-linh-son',
    camera: 'close-up',
    cameraFocus: { x: 660, y: 740, zoom: 1.28 },
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 640, { scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
      actor('phat-to-nhu-lai', 1320, { scale: 1.18, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },

  60: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.14, expression: 'vui', mouth: 'cuoi', action: 'talk' }),
    ],
  },

  61: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-yeu-quai',
        actors: [
          actor('hoang-mi-dai-vuong', 560, { scale: 1.06, expression: 'vui', mouth: 'cuoi', action: 'guard', enterFrom: 'left' }),
          actor('phat-di-lac', 1360, { scale: 1.08, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle', enterFrom: 'right' }),
        ],
      },
      {
        at: 0.22,
        background: 'nam-hai-pho-da',
        actors: [
          actor('kim-mao-hong', 560, { scale: 1.06, expression: 'gian', action: 'guard', enterFrom: 'left' }),
          actor('quan-am-bo-tat', 1360, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
      },
      {
        at: 0.44,
        background: 'thien-dinh',
        actors: [
          actor('su-tu-chin-dau', 560, { scale: 1.06, expression: 'gian', action: 'guard', enterFrom: 'left' }),
          actor('thai-at-thien-ton', 1360, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
      },
      {
        at: 0.64,
        background: 'thien-dinh',
        actors: [
          actor('tho-ngoc', 560, { scale: 1.06, expression: 'vui', action: 'bounce', enterFrom: 'left' }),
          actor('hang-nga', 1360, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
        ],
      },
      {
        at: 0.82,
        background: 'dong-yeu-quai',
        actors: [
          actor('chuot-dia-dung', 560, { scale: 1.06, expression: 'vui', action: 'guard', enterFrom: 'left' }),
          actor('ly-thien-vuong', 1360, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'idle', enterFrom: 'right' }),
        ],
      },
    ],
  },

  62: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'neutral',
    actors: [],
    overlay: { type: 'backing-table' },
  },

  // =========================================================================
  // PHẦN 6: Vậy những trận Ngộ Không thắng một mình là ai? (#63–66)
  // =========================================================================
  63: {
    background: 'dong-yeu-quai',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'dong-yeu-quai',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 720, shakeAt: 12 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 600, { scale: 1.12, expression: 'gian', mouth: 'gian', action: 'attack', actionDelayFrames: 6 }),
          actor('bach-cot-tinh', 1320, { scale: 1.08, flipX: true, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat', actionDelayFrames: 12, enterFrom: 'right' }),
        ],
        props: [{ type: 'weapon-clash', x: 960, y: 700, atFrame: 12 }],
      },
      {
        at: 0.42,
        background: 'nuoc-xa-tri',
        camera: 'pan-right',
        cameraFocus: { x: 960, y: 740, shakeAt: 14 },
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 420, { scale: 1.06, expression: 'vui', mouth: 'cuoi', action: 'attack', actionDelayFrames: 6 }),
          actor('ho-luc-dai-tien', 920, { scale: 0.98, flipX: true, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 12, enterFrom: 'right' }),
          actor('loc-luc-dai-tien', 1240, { scale: 0.96, flipX: true, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 16, enterFrom: 'right', delayFrames: 6 }),
          actor('duong-luc-dai-tien', 1540, { scale: 0.96, flipX: true, expression: 'buon', action: 'defeat', actionDelayFrames: 20, enterFrom: 'right', delayFrames: 12 }),
        ],
        props: [
          { type: 'poof-smoke', x: 1080, y: 660, atFrame: 12 },
        ],
      },
    ],
  },

  64: {
    background: 'dong-yeu-quai',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 760, zoom: 1.24 },
    mood: 'neutral',
    actors: [
      actor('bach-cot-tinh', 960, { y: GROUND_LOW, scale: 1.08, expression: 'buon', action: 'defeat' }),
    ],
  },

  65: {
    background: 'duong-thinh-kinh',
    camera: 'static',
    mood: 'warm',
    actors: [],
    splitScreen: {
      vsText: '≠',
      left: {
        tag: 'KHÔNG CHỐNG LƯNG',
        accent: 'red',
        background: 'dong-yeu-quai',
        mood: 'dark',
        actors: [
          actor('bach-cot-tinh', 480, { y: GROUND_LOW, scale: 1.02, expression: 'buon', action: 'defeat' }),
        ],
      },
      right: {
        tag: 'CÓ CHỐNG LƯNG',
        accent: 'gold',
        background: 'cung-dau-suat',
        mood: 'golden',
        actors: [
          actor('trau-xanh', 340, { y: GROUND_LOW, scale: 0.96, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
          actor('thai-thuong-lao-quan', 670, { y: GROUND_LOW, scale: 0.98, flipX: true, expression: 'vui', action: 'float' }),
        ],
      },
    },
  },

  66: {
    background: 'thien-dinh',
    camera: 'ken-burns-out',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 660, { y: GROUND_LOW, scale: 1.06, expression: 'ngac-nhien', action: 'talk', vfx: 'sweat' }),
      actor('ngoc-hoang', 1280, { y: GROUND_LOW, scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
  },

  // =========================================================================
  // PHẦN 7: Trả lời câu hỏi (#67–78)
  // =========================================================================
  67: {
    background: 'duong-thinh-kinh',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.24 },
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.14, expression: 'binh-thuong', action: 'idle' }),
    ],
  },

  68: {
    background: 'duong-thinh-kinh',
    camera: 'static',
    mood: 'golden',
    actors: [],
    overlay: { type: 'three-reasons' },
  },

  69: {
    background: 'cong-nam-thien-mon',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'three-reasons', activeIndex: 1 },
      },
      {
        at: 0.14,
        background: 'cong-nam-thien-mon',
        camera: 'ken-burns-in',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 960, { scale: 1.08, expression: 'gian', action: 'guard', hideHeadband: true }),
        ],
        props: [{ type: 'heavenly-army', side: 'both' }],
        overlay: null,
      },
      {
        at: 0.54,
        background: 'thien-dinh',
        camera: 'pan-right',
        mood: 'dramatic',
        actors: [
          actor('nhi-lang-than', 480, { scale: 1.04, expression: 'binh-thuong', action: 'guard' }),
          actor('thai-thuong-lao-quan', 960, { scale: 1.04, expression: 'binh-thuong', action: 'float' }),
          actor('phat-to-nhu-lai', 1440, { scale: 1.12, flipX: true, expression: 'binh-thuong', action: 'float' }),
        ],
        overlay: null,
      },
    ],
  },

  70: {
    background: 'dong-kim-dau',
    camera: 'pan-right',
    mood: 'dark',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'three-reasons', activeIndex: 2 },
      },
      {
        at: 0.12,
        background: 'dong-kim-dau',
        camera: 'pan-right',
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 420, { scale: 1.02, expression: 'ngac-nhien', action: 'idle' }),
          actor('trau-xanh', 920, { scale: 1.04, flipX: true, expression: 'vui', action: 'guard' }),
          actor('kim-mao-hong', 1240, { scale: 1.02, flipX: true, expression: 'gian', action: 'guard' }),
          actor('tho-ngoc', 1540, { scale: 1.0, flipX: true, expression: 'vui', action: 'bounce' }),
        ],
        overlay: null,
      },
      {
        at: 0.54,
        background: 'dong-kim-dau',
        camera: 'ken-burns-in',
        mood: 'dramatic',
        actors: [
          actor('ton-ngo-khong', 520, { scale: 1.04, expression: 'buon', action: 'defeat', hideProp: true }),
          actor('thai-thuong-lao-quan', 1080, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'float' }),
          actor('phat-di-lac', 1440, { scale: 1.04, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
        ],
        props: [{ type: 'kim-cuong-trac', mode: 'showcase', toX: 840, toY: 560 }],
        overlay: null,
      },
    ],
  },

  71: {
    background: 'nam-hai-pho-da',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 560, { scale: 1.05, expression: 'binh-thuong', action: 'talk' }),
      actor('quan-am-bo-tat', 1060, { scale: 1.06, flipX: true, expression: 'vui', action: 'float' }),
      actor('thai-thuong-lao-quan', 1460, { scale: 1.04, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
  },

  72: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'three-reasons', activeIndex: 3 },
      },
      {
        at: 0.12,
        overlay: null,
        splitScreen: {
          left: {
            label: '',
            accent: 'gold',
            background: 'nui-hoa-qua',
            mood: 'warm',
            actors: [
              actor('ton-ngo-khong', 480, { scale: 1.06, expression: 'vui', action: 'guard', hideHeadband: true }),
            ],
          },
          right: {
            label: '',
            accent: 'red',
            background: 'duong-thinh-kinh',
            mood: 'dramatic',
            actors: [
              actor('duong-tang', 320, { scale: 1.02, expression: 'buon', action: 'idle' }),
              actor('ton-ngo-khong', 640, { scale: 1.04, flipX: true, expression: 'gian', action: 'guard', vfx: 'headache' }),
            ],
          },
        },
      },
      {
        at: 0.58,
        overlay: null,
        splitScreen: null,
        background: 'duong-thinh-kinh',
        camera: 'ken-burns-in',
        mood: 'warm',
        actors: [
          actor('duong-tang', 620, { scale: 1.06, expression: 'buon', action: 'idle' }),
          actor('ton-ngo-khong', 1240, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'guard', vfx: 'headache' }),
        ],
      },
    ],
  },

  73: {
    background: 'tay-thien-linh-son',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 720, zoom: 1.3 },
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'nham', action: 'idle' }),
    ],
  },

  74: {
    background: 'nui-ngu-hanh',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'nui-hoa-qua',
        camera: 'pan-right',
        mood: 'warm',
        actors: [
          actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.08, expression: 'vui', action: 'bounce', hideHeadband: true }),
        ],
      },
      {
        at: 0.62,
        background: 'nui-ngu-hanh',
        camera: 'ken-burns-in',
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.02, expression: 'buon', action: 'defeat', hideHeadband: true }),
        ],
      },
    ],
  },

  75: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 640, { scale: 1.08, expression: 'binh-thuong', action: 'bow' }),
      actor('quan-am-bo-tat', 1280, { scale: 1.1, flipX: true, expression: 'vui', action: 'float' }),
    ],
  },

  76: {
    background: 'tay-thien-linh-son',
    camera: 'pan-left',
    mood: 'golden',
    actors: [
      actor('quan-am-bo-tat', 460, { scale: 1.06, expression: 'binh-thuong', action: 'talk' }),
      actor('duong-tang', 940, { scale: 1.0, flipX: true, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 1240, { scale: 1.02, flipX: true, expression: 'ngac-nhien', action: 'idle' }),
      actor('sa-tang', 1520, { scale: 1.0, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
    props: [{ type: 'so-kiep-nan', x: 960, y: 310, countFrom: 80, countTo: 81 }],
  },

  77: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('phat-to-nhu-lai', 960, { y: GROUND_LOW, scale: 1.18, expression: 'binh-thuong', action: 'float' }),
    ],
  },

  78: {
    background: 'tay-thien-linh-son',
    camera: 'pull-back',
    cameraFocus: { x: 960, y: 720, zoom: 1.24 },
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 660, { y: GROUND_LOW, scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'bow' }),
      actor('phat-to-nhu-lai', 1280, { y: GROUND_LOW, scale: 1.22, flipX: true, expression: 'vui', action: 'float' }),
    ],
    props: [{ type: 'halo-burst', x: 660, y: 660 }],
  },

  // =========================================================================
  // PHẦN 8: Khác biệt giữa nguyên tác và phim 1986 (#79–82)
  // =========================================================================
  79: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'neutral',
    actors: [],
    overlay: { type: 'novel-vs-film' },
  },

  80: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'warm',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'novel-vs-film', activeIndex: 1 },
      },
      {
        at: 0.16,
        overlay: null,
        splitScreen: {
          left: {
            label: '',
            accent: 'red',
            background: 'thien-dinh',
            mood: 'dramatic',
            actors: [
              actor('ngoc-hoang', 480, { scale: 1.06, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat', vfx: 'sweat' }),
            ],
          },
          right: {
            label: '',
            accent: 'gold',
            background: 'thien-dinh',
            mood: 'golden',
            actors: [
              actor('ngoc-hoang', 480, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'talk' }),
            ],
          },
        },
      },
    ],
  },

  81: {
    background: 'duong-thinh-kinh',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'novel-vs-film', activeIndex: 2 },
      },
      {
        at: 0.14,
        overlay: null,
        background: 'duong-thinh-kinh',
        camera: 'ken-burns-in',
        cameraFocus: { x: 860, y: 740, shakeAt: 10 },
        mood: 'dramatic',
        actors: [
          actor('duong-tang', 360, { scale: 1.0, expression: 'gian', action: 'talk', vfx: 'anger' }),
          actor('ton-ngo-khong', 780, { scale: 1.06, expression: 'gian', mouth: 'gian', action: 'attack', actionDelayFrames: 4 }),
          actor('ten-cuop', 1240, { scale: 1.0, flipX: true, expression: 'ngac-nhien', action: 'defeat', actionDelayFrames: 8 }),
          actor('ten-cuop', 1520, { scale: 0.98, flipX: true, expression: 'buon', action: 'defeat', actionDelayFrames: 12 }),
        ],
      },
      {
        at: 0.6,
        overlay: null,
        background: 'duong-thinh-kinh',
        camera: 'pan-right',
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.06, expression: 'gian', action: 'guard' }),
          actor('ton-ngo-khong', 1280, { scale: 1.06, flipX: true, expression: 'gian', action: 'guard', enterFrom: 'right' }),
        ],
      },
    ],
  },

  82: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-out',
    mood: 'neutral',
    actors: [],
    beats: [
      {
        at: 0,
        actors: [],
        overlay: { type: 'novel-vs-film', activeIndex: 3 },
      },
      {
        at: 0.18,
        overlay: null,
        background: 'tay-thien-linh-son',
        camera: 'ken-burns-out',
        mood: 'neutral',
        actors: [
          actor('ton-ngo-khong', 640, { scale: 1.06, expression: 'buon', action: 'cry' }),
          actor('phat-to-nhu-lai', 1280, { scale: 1.18, flipX: true, expression: 'binh-thuong', action: 'float' }),
        ],
      },
    ],
  },

  // =========================================================================
  // PHẦN 9: Kết (#83–88)
  // =========================================================================
  83: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'close-up',
    cameraFocus: { x: 960, y: 740, zoom: 1.24 },
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'vui', action: 'talk' }),
    ],
  },

  84: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('bo-de-to-su', 560, { scale: 1.08, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 1360, { scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'idle', vfx: 'question' }),
    ],
  },

  85: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'static',
    mood: 'warm',
    actors: [],
    overlay: { type: 'outro-card', mode: 'question' },
  },

  86: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [],
    beats: [
      {
        at: 0,
        background: 'thien-dinh',
        camera: 'pan-right',
        mood: 'dark',
        actors: [
          actor('quan-am-bo-tat', 480, { scale: 1.04, expression: 'ngac-nhien', action: 'float', vfx: 'question' }),
          actor('ngoc-hoang', 960, { scale: 1.06, expression: 'ngac-nhien', action: 'idle', vfx: 'question' }),
          actor('diem-vuong', 1440, { scale: 1.06, flipX: true, expression: 'ngac-nhien', action: 'idle', vfx: 'sweat' }),
        ],
      },
      {
        at: 0.44,
        background: 'tay-thien-linh-son',
        camera: 'ken-burns-in',
        cameraFocus: { x: 960, y: 740, shakeAt: 10 },
        mood: 'dark',
        actors: [
          actor('ton-ngo-khong', 540, { scale: 1.08, expression: 'gian', action: 'guard' }),
          actor('phat-to-nhu-lai', 960, { y: GROUND_Y - 30, scale: 1.14, expression: 'binh-thuong', action: 'float', zIndex: 8 }),
          actor('ton-ngo-khong', 1380, { scale: 1.08, flipX: true, expression: 'gian', action: 'guard' }),
        ],
        props: [{ type: 'weapon-clash', x: 960, y: 740, atFrame: 10 }],
      },
    ],
  },

  87: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [
      actor('duong-tang', 440, { scale: 1.02, expression: 'vui', action: 'idle' }),
      actor('ton-ngo-khong', 800, { scale: 1.06, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
      actor('tru-bat-gioi', 1140, { scale: 1.04, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'idle' }),
      actor('sa-tang', 1480, { scale: 1.04, flipX: true, expression: 'vui', action: 'idle' }),
    ],
  },

  88: {
    background: 'nui-hoa-qua',
    camera: 'static',
    mood: 'golden',
    actors: [],
    overlay: { type: 'outro-card', mode: 'subscribe' },
  },
};

const upgradedCache = new Map<number, SceneDirection>();

export function getSceneDirection(segmentIndex: number): SceneDirection {
  // Cảnh đã nâng cấp (storyboard-nang-cap.ts) được ưu tiên; cảnh gốc bên trên giữ nguyên để so sánh
  const patch = NANG_CAP[segmentIndex];
  if (patch && STORYBOARD[segmentIndex]) {
    if (!upgradedCache.has(segmentIndex)) upgradedCache.set(segmentIndex, patch(STORYBOARD[segmentIndex]));
    return upgradedCache.get(segmentIndex)!;
  }
  return (
    STORYBOARD[segmentIndex] ?? {
      background: 'duong-thinh-kinh',
      camera: 'ken-burns-in',
      mood: 'neutral',
      actors: [actor('ton-ngo-khong', 960, { expression: 'binh-thuong', action: 'idle' })],
    }
  );
}
