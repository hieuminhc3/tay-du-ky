import type { ActorPlacement, SceneDirection } from '../types';

const GROUND_Y = 890;
const GROUND_LOW = 915;

// Helper for quick actor placement
const actor = (
  slug: ActorPlacement['slug'],
  x: number,
  opts: Partial<Omit<ActorPlacement, 'slug' | 'x'>> = {}
): ActorPlacement => ({
  slug,
  x,
  y: opts.y ?? GROUND_Y,
  scale: opts.scale ?? 1.05,
  flipX: opts.flipX ?? false,
  expression: opts.expression ?? 'binh-thuong',
  mouth: opts.mouth ?? 'none',
  action: opts.action ?? 'idle',
  enterFrom: opts.enterFrom ?? 'none',
  delayFrames: opts.delayFrames ?? 0,
  zIndex: opts.zIndex ?? 10,
});

/**
 * Hand-crafted storyboard mapping all 88 narration segments (1..88)
 * to backgrounds, rigged chibi character blocking, expressions, actions,
 * camera moves, and storytelling overlays.
 */
export const STORYBOARD: Record<number, SceneDirection> = {
  // === PHẦN 1: Cold open ===
  1: {
    background: 'thien-dinh',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 560, { scale: 1.15, expression: 'gian', mouth: 'gian', action: 'attack', enterFrom: 'left' }),
      actor('ngoc-hoang', 1360, { scale: 1.08, flipX: true, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'bounce', enterFrom: 'right', delayFrames: 12 }),
    ],
  },
  2: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 520, { scale: 1.05, expression: 'buon', action: 'talk', enterFrom: 'left' }),
      actor('quan-am-bo-tat', 1120, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right', delayFrames: 10 }),
      actor('thai-thuong-lao-quan', 1480, { scale: 1.0, flipX: true, expression: 'binh-thuong', action: 'idle', enterFrom: 'right', delayFrames: 20 }),
    ],
  },
  3: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.05, expression: 'buon', mouth: 'buon', action: 'cry' }),
      actor('phat-to-nhu-lai', 1280, { scale: 1.22, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },
  4: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.18, expression: 'vui', mouth: 'cuoi', action: 'bounce', enterFrom: 'pop' }),
    ],
    overlay: { type: 'quote-banner', text: 'Xin chào các bác, lại là tôi, Văn Vẻ đây!', subtext: 'Tây Du Ký · Nguyên tác 100 hồi' },
  },

  // === PHẦN 2: Nguồn và câu hỏi trung tâm ===
  5: {
    background: 'duong-thinh-kinh',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('duong-tang', 680, { scale: 1.05, expression: 'binh-thuong', action: 'idle', enterFrom: 'left' }),
      actor('ton-ngo-khong', 1020, { scale: 1.05, expression: 'vui', action: 'talk', enterFrom: 'bottom', delayFrames: 8 }),
      actor('tru-bat-gioi', 1320, { scale: 1.02, flipX: true, expression: 'vui', action: 'idle', enterFrom: 'right', delayFrames: 16 }),
    ],
  },
  6: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.15, expression: 'ngac-nhien', action: 'idle' }),
    ],
  },
  7: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 250, { y: 940, scale: 0.92, expression: 'gian', action: 'attack', zIndex: 8 }),
      actor('ton-ngo-khong', 1670, { y: 940, scale: 0.92, flipX: true, expression: 'buon', action: 'cry', zIndex: 8 }),
    ],
    overlay: { type: 'title-card', subtitle: 'Một câu hỏi xuyên suốt 100 hồi Tây Du Ký' },
  },
  8: {
    background: 'dong-yeu-quai',
    camera: 'pan-right',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 620, { scale: 1.06, expression: 'ngac-nhien', action: 'talk' }),
      actor('gau-den', 1300, { scale: 1.12, flipX: true, expression: 'gian', mouth: 'cuoi', action: 'bounce', enterFrom: 'right' }),
    ],
  },
  9: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.2, expression: 'vui', mouth: 'cuoi', action: 'attack' }),
    ],
  },

  // === PHẦN 3: Ngộ Không thời đỉnh cao ===
  10: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.15, expression: 'vui', action: 'bounce', enterFrom: 'pop' }),
    ],
  },
  11: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('bo-de-to-su', 640, { scale: 1.12, expression: 'binh-thuong', action: 'talk', enterFrom: 'left' }),
      actor('ton-ngo-khong', 1280, { scale: 1.05, flipX: true, expression: 'vui', action: 'bow', enterFrom: 'right', delayFrames: 10 }),
    ],
  },
  12: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'pan-left',
    mood: 'neutral',
    actors: [
      actor('bo-de-to-su', 720, { scale: 1.12, expression: 'nham', action: 'idle' }),
      actor('ton-ngo-khong', 1260, { scale: 1.02, flipX: true, expression: 'ngac-nhien', action: 'idle' }),
    ],
  },
  13: {
    background: 'dong-hai-long-cung',
    camera: 'shake',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.22, expression: 'vui', mouth: 'cuoi', action: 'attack', enterFrom: 'pop' }),
    ],
    overlay: { type: 'quote-banner', text: 'Như Ý Kim Cô Bổng · 13.500 cân', subtext: 'Đông Hải Long Cung' },
  },
  14: {
    background: 'am-phu',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.18, expression: 'gian', mouth: 'cuoi', action: 'attack', enterFrom: 'left' }),
    ],
    overlay: { type: 'quote-banner', text: 'Gạch tên khỏi Sổ Sinh Tử', subtext: 'Âm Phủ — Hồi 3', accent: 'red' },
  },
  15: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'golden',
    actors: [
      actor('ngoc-hoang', 640, { scale: 1.14, expression: 'binh-thuong', action: 'talk' }),
      actor('ton-ngo-khong', 1280, { scale: 1.05, flipX: true, expression: 'vui', action: 'idle', enterFrom: 'right' }),
    ],
  },
  16: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.15, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'idle' }),
    ],
    overlay: { type: 'quote-banner', text: 'Bật Mã Ôn = Trông chuồng ngựa', subtext: 'Không có trong sơ đồ tổ chức!' },
  },
  17: {
    background: 'nui-hoa-qua',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.22, expression: 'gian', mouth: 'gian', action: 'attack', enterFrom: 'pop' }),
    ],
    overlay: { type: 'quote-banner', text: 'TỀ THIÊN ĐẠI THÁNH', subtext: 'Đại Thánh ngang với trời', accent: 'gold' },
  },
  18: {
    background: 'nui-hoa-qua',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 620, { scale: 1.12, expression: 'gian', action: 'attack' }),
      actor('na-tra', 1300, { scale: 1.1, flipX: true, expression: 'gian', mouth: 'gian', action: 'attack', enterFrom: 'right' }),
    ],
  },
  19: {
    background: 'vuon-ban-dao',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('ngoc-hoang', 620, { scale: 1.1, expression: 'binh-thuong', action: 'talk' }),
      actor('ton-ngo-khong', 1300, { scale: 1.08, flipX: true, expression: 'vui', action: 'bounce' }),
    ],
  },
  20: {
    background: 'vuon-ban-dao',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.18, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
  },
  21: {
    background: 'cung-dau-suat',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'bounce', enterFrom: 'left' }),
      actor('thai-thuong-lao-quan', 1320, { scale: 1.08, flipX: true, expression: 'ngac-nhien', action: 'idle', enterFrom: 'right', delayFrames: 18 }),
    ],
  },
  22: {
    background: 'nui-hoa-qua',
    camera: 'pan-left',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'ngac-nhien', action: 'bounce', enterFrom: 'right' }),
    ],
  },
  23: {
    background: 'nui-hoa-qua',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 560, { scale: 1.14, expression: 'gian', mouth: 'gian', action: 'attack' }),
      actor('na-tra', 1180, { scale: 1.02, flipX: true, expression: 'gian', action: 'attack', enterFrom: 'right' }),
      actor('vuong-linh-quan', 1480, { scale: 1.04, flipX: true, expression: 'gian', action: 'attack', enterFrom: 'right', delayFrames: 10 }),
    ],
  },
  24: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.24, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
  },
  25: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.14, expression: 'binh-thuong', action: 'idle' }),
    ],
  },

  // === PHẦN 4: Huyền thoại có một vết nứt ===
  26: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'ngac-nhien', action: 'idle' }),
    ],
  },
  27: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'golden',
    actors: [
      actor('quan-am-bo-tat', 600, { scale: 1.08, expression: 'binh-thuong', action: 'talk', enterFrom: 'left' }),
      actor('nhi-lang-than', 1300, { scale: 1.14, flipX: true, expression: 'binh-thuong', action: 'idle', enterFrom: 'right', delayFrames: 10 }),
    ],
  },
  28: {
    background: 'nui-hoa-qua',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 600, { scale: 1.12, expression: 'gian', action: 'attack' }),
      actor('nhi-lang-than', 1320, { scale: 1.12, flipX: true, expression: 'gian', action: 'attack' }),
    ],
  },
  29: {
    background: 'nui-hoa-qua',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 540, { scale: 1.08, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat' }),
      actor('nhi-lang-than', 1020, { scale: 1.08, flipX: true, expression: 'gian', action: 'attack' }),
      actor('thai-thuong-lao-quan', 1460, { y: 740, scale: 1.04, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
    ],
  },
  30: {
    background: 'cung-dau-suat',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('thai-thuong-lao-quan', 960, { scale: 1.16, expression: 'binh-thuong', action: 'talk' }),
    ],
    overlay: { type: 'quote-banner', text: 'Ghi nhớ: KIM CƯƠNG TRÁC', subtext: 'Lát nữa chiếc vòng này sẽ quay lại!', accent: 'gold' },
  },
  31: {
    background: 'cung-dau-suat',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 640, { scale: 1.15, expression: 'gian', mouth: 'gian', action: 'attack', enterFrom: 'pop' }),
      actor('thai-thuong-lao-quan', 1320, { scale: 1.08, flipX: true, expression: 'ngac-nhien', action: 'defeat' }),
    ],
  },
  32: {
    background: 'cung-dau-suat',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('thai-thuong-lao-quan', 660, { scale: 1.08, expression: 'buon', action: 'idle' }),
      actor('ton-ngo-khong', 1280, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
  },
  33: {
    background: 'thien-dinh',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 600, { scale: 1.12, expression: 'gian', action: 'attack' }),
      actor('vuong-linh-quan', 1320, { scale: 1.14, flipX: true, expression: 'gian', mouth: 'gian', action: 'attack', enterFrom: 'right' }),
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
    actors: [
      actor('ton-ngo-khong', 600, { scale: 1.05, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
      actor('phat-to-nhu-lai', 1300, { scale: 1.26, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },
  36: {
    background: 'nui-ngu-hanh',
    camera: 'shake',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW, scale: 1.02, expression: 'buon', mouth: 'buon', action: 'defeat' }),
    ],
    overlay: { type: 'quote-banner', text: 'Bị đè dưới Núi Ngũ Hành · 500 năm', subtext: 'Hồi 7', accent: 'red' },
  },
  37: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dark',
    actors: [],
    overlay: { type: 'three-losses', highlightCount: 1 },
  },
  38: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dark',
    actors: [],
    overlay: { type: 'three-losses', highlightCount: 3 },
  },
  39: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('nhi-lang-than', 500, { scale: 0.98, expression: 'binh-thuong', action: 'idle' }),
      actor('vuong-linh-quan', 960, { scale: 0.98, expression: 'binh-thuong', action: 'idle' }),
      actor('phat-to-nhu-lai', 1420, { scale: 1.12, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },
  40: {
    background: 'nui-ngu-hanh',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.14, expression: 'binh-thuong', action: 'idle' }),
    ],
    overlay: { type: 'quote-banner', text: 'Ngộ Không không yếu — chỉ là chưa bao giờ vô địch.' },
  },

  // === PHẦN 5: Trên đường thỉnh kinh: những lần phải đi cầu cứu ===
  41: {
    background: 'nui-ngu-hanh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('duong-tang', 640, { scale: 1.08, expression: 'vui', action: 'talk', enterFrom: 'left' }),
      actor('ton-ngo-khong', 1280, { scale: 1.08, flipX: true, expression: 'vui', action: 'bow', enterFrom: 'right' }),
    ],
  },
  42: {
    background: 'duong-thinh-kinh',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('duong-tang', 560, { scale: 1.06, expression: 'gian', action: 'talk' }),
      actor('ton-ngo-khong', 1020, { scale: 1.06, flipX: true, expression: 'buon', mouth: 'gian', action: 'defeat' }),
      actor('quan-am-bo-tat', 1480, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right' }),
    ],
  },
  43: {
    background: 'duong-thinh-kinh',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.15, expression: 'buon', action: 'defeat' }),
    ],
    overlay: { type: 'quote-banner', text: 'Khuất phục bằng một cái mũ đi tặng', subtext: 'Vòng Kim Cô · Hồi 14' },
  },
  44: {
    background: 'duong-thinh-kinh',
    camera: 'pan-left',
    mood: 'neutral',
    actors: [
      actor('duong-tang', 600, { scale: 1.02, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 960, { scale: 1.05, expression: 'binh-thuong', action: 'talk' }),
      actor('tru-bat-gioi', 1320, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
  },
  45: {
    background: 'nam-hai-pho-da',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 480, { scale: 1.02, expression: 'gian', action: 'attack' }),
      actor('gau-den', 960, { scale: 1.08, flipX: true, expression: 'gian', action: 'bounce', enterFrom: 'pop' }),
      actor('quan-am-bo-tat', 1460, { scale: 1.08, flipX: true, expression: 'binh-thuong', action: 'float', enterFrom: 'right', delayFrames: 14 }),
    ],
  },
  46: {
    background: 'hoa-van-dong',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('hong-hai-nhi', 560, { scale: 1.1, expression: 'gian', mouth: 'cuoi', action: 'attack', enterFrom: 'left' }),
      actor('ton-ngo-khong', 1060, { scale: 1.04, flipX: true, expression: 'ngac-nhien', action: 'defeat' }),
      actor('tru-bat-gioi', 1460, { scale: 1.02, flipX: true, expression: 'buon', action: 'talk', enterFrom: 'right', delayFrames: 12 }),
    ],
  },
  47: {
    background: 'hoa-van-dong',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.06, expression: 'nham', action: 'defeat' }),
      actor('hong-hai-nhi', 1280, { scale: 1.08, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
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
    background: 'dong-yeu-quai',
    camera: 'ken-burns-in',
    mood: 'dark',
    actors: [
      actor('trau-xanh', 960, { scale: 1.18, expression: 'gian', mouth: 'cuoi', action: 'bounce', enterFrom: 'pop' }),
    ],
    overlay: { type: 'quote-banner', text: 'Trận hay nhất: Con Trâu Xanh ở động Kim Đâu' },
  },
  50: {
    background: 'dong-yeu-quai',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 600, { scale: 1.08, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat' }),
      actor('trau-xanh', 1320, { scale: 1.14, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'attack' }),
    ],
  },
  51: {
    background: 'thien-dinh',
    camera: 'pan-right',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 460, { scale: 1.0, expression: 'ngac-nhien', action: 'talk' }),
      actor('na-tra', 940, { scale: 1.0, expression: 'ngac-nhien', action: 'defeat', enterFrom: 'bottom' }),
      actor('trau-xanh', 1440, { scale: 1.12, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
  },
  52: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 640, { scale: 1.06, expression: 'ngac-nhien', action: 'idle' }),
      actor('phat-to-nhu-lai', 1300, { scale: 1.2, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
  },
  53: {
    background: 'cung-dau-suat',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('thai-thuong-lao-quan', 640, { scale: 1.12, expression: 'ngac-nhien', action: 'talk' }),
      actor('trau-xanh', 1300, { scale: 1.1, flipX: true, expression: 'vui', action: 'bounce' }),
    ],
  },
  54: {
    background: 'cung-dau-suat',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('thai-thuong-lao-quan', 960, { scale: 1.15, expression: 'binh-thuong', action: 'idle' }),
    ],
  },
  55: {
    background: 'dong-yeu-quai',
    camera: 'static',
    mood: 'dramatic',
    actors: [],
    overlay: { type: 'kim-cuong-trac-callback' },
  },
  56: {
    background: 'dong-yeu-quai',
    camera: 'static',
    mood: 'dramatic',
    actors: [],
    overlay: { type: 'kim-cuong-trac-callback' },
  },
  57: {
    background: 'dong-yeu-quai',
    camera: 'shake',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 620, { scale: 1.06, expression: 'buon', mouth: 'buon', action: 'cry' }),
      actor('dai-bang', 1320, { scale: 1.16, flipX: true, expression: 'gian', mouth: 'cuoi', action: 'attack', enterFrom: 'right' }),
    ],
  },
  58: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 520, { scale: 1.02, expression: 'ngac-nhien', action: 'idle' }),
      actor('phat-to-nhu-lai', 1020, { scale: 1.2, flipX: true, expression: 'binh-thuong', action: 'talk' }),
      actor('dai-bang', 1480, { scale: 1.08, flipX: true, expression: 'vui', action: 'float', enterFrom: 'right' }),
    ],
  },
  59: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 640, { scale: 1.12, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
      actor('phat-to-nhu-lai', 1300, { scale: 1.18, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
    overlay: { type: 'quote-banner', text: '"Vậy Như Lai là cháu ngoại của yêu tinh à?"' },
  },
  60: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.16, expression: 'vui', mouth: 'cuoi', action: 'talk' }),
    ],
  },
  61: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dark',
    actors: [],
    overlay: { type: 'backing-table' },
  },
  62: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'dark',
    actors: [],
    overlay: { type: 'backing-table' },
  },

  // === PHẦN 6: Vậy những trận Ngộ Không thắng một mình là ai? ===
  63: {
    background: 'dong-yeu-quai',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 620, { scale: 1.14, expression: 'gian', mouth: 'gian', action: 'attack' }),
      actor('bach-cot-tinh', 1320, { scale: 1.1, flipX: true, expression: 'ngac-nhien', mouth: 'ngac-nhien', action: 'defeat', enterFrom: 'right' }),
    ],
  },
  64: {
    background: 'dong-yeu-quai',
    camera: 'ken-burns-in',
    mood: 'neutral',
    actors: [
      actor('bach-cot-tinh', 960, { scale: 1.12, expression: 'buon', action: 'defeat' }),
    ],
    overlay: { type: 'quote-banner', text: 'Điểm chung: Yêu quái tự tu · Không có chủ trên trời' },
  },
  65: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('bach-cot-tinh', 520, { scale: 1.0, expression: 'buon', action: 'defeat' }),
      actor('trau-xanh', 1120, { scale: 1.02, flipX: true, expression: 'vui', action: 'bounce' }),
      actor('thai-thuong-lao-quan', 1480, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
    overlay: { type: 'quote-banner', text: 'Không chống lưng → bị đánh chết · Có chống lưng → chủ đón về', accent: 'gold' },
  },
  66: {
    background: 'thien-dinh',
    camera: 'ken-burns-out',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.08, expression: 'ngac-nhien', action: 'talk' }),
      actor('ngoc-hoang', 1280, { scale: 1.1, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
  },

  // === PHẦN 7: Trả lời câu hỏi ===
  67: {
    background: 'duong-thinh-kinh',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.16, expression: 'binh-thuong', action: 'idle' }),
    ],
  },
  68: {
    background: 'duong-thinh-kinh',
    camera: 'static',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW + 30, scale: 0.9, expression: 'vui', action: 'talk' }),
    ],
    overlay: { type: 'three-reasons' },
  },
  69: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'dramatic',
    actors: [
      actor('nhi-lang-than', 520, { y: GROUND_LOW + 20, scale: 0.9, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 960, { y: GROUND_LOW + 20, scale: 0.92, expression: 'gian', action: 'attack' }),
      actor('phat-to-nhu-lai', 1400, { y: GROUND_LOW + 20, scale: 1.0, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
    overlay: { type: 'three-reasons', activeIndex: 1 },
  },
  70: {
    background: 'dong-yeu-quai',
    camera: 'pan-right',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 560, { y: GROUND_LOW + 20, scale: 0.92, expression: 'ngac-nhien', action: 'idle' }),
      actor('trau-xanh', 1040, { y: GROUND_LOW + 20, scale: 0.94, flipX: true, expression: 'vui', action: 'bounce' }),
      actor('dai-bang', 1420, { y: GROUND_LOW + 20, scale: 0.94, flipX: true, expression: 'gian', action: 'float' }),
    ],
    overlay: { type: 'three-reasons', activeIndex: 2 },
  },
  71: {
    background: 'nam-hai-pho-da',
    camera: 'pan-left',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 580, { scale: 1.05, expression: 'binh-thuong', action: 'talk' }),
      actor('quan-am-bo-tat', 1060, { scale: 1.05, flipX: true, expression: 'binh-thuong', action: 'float' }),
      actor('thai-thuong-lao-quan', 1440, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'idle' }),
    ],
  },
  72: {
    background: 'duong-thinh-kinh',
    camera: 'pan-right',
    mood: 'warm',
    actors: [
      actor('duong-tang', 660, { y: GROUND_LOW + 20, scale: 0.94, expression: 'buon', action: 'idle' }),
      actor('ton-ngo-khong', 1240, { y: GROUND_LOW + 20, scale: 0.94, flipX: true, expression: 'gian', action: 'attack' }),
    ],
    overlay: { type: 'three-reasons', activeIndex: 3 },
  },
  73: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'nham', action: 'idle' }),
    ],
  },
  74: {
    background: 'nui-ngu-hanh',
    camera: 'ken-burns-out',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { scale: 1.12, expression: 'binh-thuong', action: 'bounce' }),
    ],
    overlay: { type: 'quote-banner', text: '"Tâm Viên" — Con khỉ của tâm', subtext: 'Không chịu ngồi yên, không nghe ai → 500 năm dưới núi' },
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
      actor('quan-am-bo-tat', 600, { scale: 1.08, expression: 'binh-thuong', action: 'talk' }),
      actor('duong-tang', 1040, { scale: 1.02, flipX: true, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 1380, { scale: 1.04, flipX: true, expression: 'ngac-nhien', action: 'idle' }),
    ],
  },
  77: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('phat-to-nhu-lai', 960, { scale: 1.2, expression: 'binh-thuong', action: 'float' }),
    ],
    overlay: { type: 'quote-banner', text: '9 × 9 = 81 kiếp nạn · Một bài thi đã tính trước' },
  },
  78: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 660, { scale: 1.16, expression: 'vui', mouth: 'cuoi', action: 'bow' }),
      actor('phat-to-nhu-lai', 1280, { scale: 1.24, flipX: true, expression: 'vui', action: 'float' }),
    ],
    overlay: { type: 'quote-banner', text: 'ĐẤU CHIẾN THẮNG PHẬT', subtext: '14 năm học cách đánh cùng người khác · Hồi 100', accent: 'gold' },
  },

  // === PHẦN 8: Khác biệt giữa nguyên tác và phim 1986 ===
  79: {
    background: 'thien-dinh',
    camera: 'static',
    mood: 'neutral',
    actors: [],
    overlay: { type: 'novel-vs-film' },
  },
  80: {
    background: 'thien-dinh',
    camera: 'ken-burns-in',
    mood: 'warm',
    actors: [
      actor('ngoc-hoang', 960, { y: GROUND_LOW + 20, scale: 0.98, expression: 'binh-thuong', action: 'talk' }),
    ],
    overlay: { type: 'novel-vs-film', activeIndex: 1 },
  },
  81: {
    background: 'duong-thinh-kinh',
    camera: 'shake',
    mood: 'dramatic',
    actors: [
      actor('ton-ngo-khong', 640, { y: GROUND_LOW + 20, scale: 0.96, expression: 'gian', mouth: 'gian', action: 'attack' }),
      actor('duong-tang', 1280, { y: GROUND_LOW + 20, scale: 0.94, flipX: true, expression: 'gian', action: 'talk' }),
    ],
    overlay: { type: 'novel-vs-film', activeIndex: 2 },
  },
  82: {
    background: 'tay-thien-linh-son',
    camera: 'ken-burns-out',
    mood: 'neutral',
    actors: [
      actor('ton-ngo-khong', 640, { y: GROUND_LOW + 20, scale: 0.94, expression: 'buon', action: 'cry' }),
      actor('phat-to-nhu-lai', 1280, { y: GROUND_LOW + 20, scale: 1.04, flipX: true, expression: 'binh-thuong', action: 'float' }),
    ],
    overlay: { type: 'novel-vs-film', activeIndex: 3 },
  },

  // === PHẦN 9: Kết ===
  83: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'ken-burns-in',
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
      actor('bo-de-to-su', 520, { y: GROUND_LOW + 20, scale: 0.95, expression: 'binh-thuong', action: 'idle' }),
      actor('ton-ngo-khong', 1400, { y: GROUND_LOW + 20, scale: 0.95, flipX: true, expression: 'ngac-nhien', action: 'idle' }),
    ],
    overlay: { type: 'outro-card', mode: 'question' },
  },
  85: {
    background: 'dong-ta-nguyet-tam-tinh',
    camera: 'static',
    mood: 'warm',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW + 20, scale: 0.98, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
    overlay: { type: 'outro-card', mode: 'question' },
  },
  86: {
    background: 'tay-thien-linh-son',
    camera: 'shake',
    mood: 'dark',
    actors: [
      actor('ton-ngo-khong', 560, { y: GROUND_LOW + 20, scale: 0.96, expression: 'gian', action: 'attack' }),
      actor('ton-ngo-khong', 1360, { y: GROUND_LOW + 20, scale: 0.96, flipX: true, expression: 'gian', action: 'attack' }),
    ],
    overlay: { type: 'outro-card', mode: 'teaser' },
  },
  87: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-out',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 520, { y: GROUND_LOW + 20, scale: 0.94, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
      actor('duong-tang', 960, { y: GROUND_LOW + 20, scale: 0.92, expression: 'vui', action: 'idle' }),
      actor('tru-bat-gioi', 1400, { y: GROUND_LOW + 20, scale: 0.94, flipX: true, expression: 'vui', mouth: 'cuoi', action: 'bounce' }),
    ],
    overlay: { type: 'outro-card', mode: 'subscribe' },
  },
  88: {
    background: 'nui-hoa-qua',
    camera: 'ken-burns-in',
    mood: 'golden',
    actors: [
      actor('ton-ngo-khong', 960, { y: GROUND_LOW + 20, scale: 1.05, expression: 'vui', mouth: 'cuoi', action: 'bow' }),
    ],
    overlay: { type: 'outro-card', mode: 'subscribe' },
  },
};

export function getSceneDirection(segmentIndex: number): SceneDirection {
  return (
    STORYBOARD[segmentIndex] ?? {
      background: 'duong-thinh-kinh',
      camera: 'ken-burns-in',
      mood: 'neutral',
      actors: [actor('ton-ngo-khong', 960, { expression: 'binh-thuong', action: 'idle' })],
    }
  );
}
