export type CharacterSlug =
  | 'bach-cot-tinh'
  | 'bo-de-to-su'
  | 'chuot-dia-dung'
  | 'cu-linh-than'
  | 'dai-bang'
  | 'diem-vuong'
  | 'dong-hai-long-vuong'
  | 'duong-luc-dai-tien'
  | 'duong-tang'
  | 'gau-den'
  | 'hang-nga'
  | 'hao-thien-khuyen'
  | 'ho-luc-dai-tien'
  | 'hoa-duc-tinh-quan'
  | 'hoang-mi-dai-vuong'
  | 'hong-hai-nhi'
  | 'kim-mao-hong'
  | 'la-han'
  | 'loc-luc-dai-tien'
  | 'ly-thien-vuong'
  | 'na-tra'
  | 'ngoc-hoang'
  | 'nhi-lang-than'
  | 'phat-di-lac'
  | 'phat-to-nhu-lai'
  | 'pho-hien-bo-tat'
  | 'quan-am-bo-tat'
  | 'sa-tang'
  | 'su-tu-chin-dau'
  | 'su-tu-xanh'
  | 'ten-cuop'
  | 'thai-at-thien-ton'
  | 'thai-thuong-lao-quan'
  | 'tho-ngoc'
  | 'thuy-duc-tinh-quan'
  | 'ton-ngo-khong'
  | 'trau-xanh'
  | 'tru-bat-gioi'
  | 'van-thu-bo-tat'
  | 'voi-trang'
  | 'vuong-linh-quan';

export type BackgroundSlug =
  | 'am-phu'
  | 'ban-tay-phat'
  | 'cong-nam-thien-mon'
  | 'cung-dau-suat'
  | 'dong-hai-long-cung'
  | 'dong-kim-dau'
  | 'dong-ta-nguyet-tam-tinh'
  | 'dong-yeu-quai'
  | 'duong-thinh-kinh'
  | 'hoa-van-dong'
  | 'nam-hai-pho-da'
  | 'ngu-ma-giam'
  | 'nui-hoa-qua'
  | 'nui-ngu-hanh'
  | 'nuoc-xa-tri'
  | 'su-da-linh'
  | 'tay-thien-linh-son'
  | 'thien-dinh'
  | 'vuon-ban-dao';

export type Expression =
  | 'binh-thuong'
  | 'vui'
  | 'gian'
  | 'buon'
  | 'ngac-nhien'
  | 'nham';

export type MouthState =
  | 'none'
  | 'closed'
  | 'cuoi'
  | 'gian'
  | 'buon'
  | 'ngac-nhien'
  | 'noi';

export type CharacterAction =
  | 'idle'
  | 'talk'
  | 'bounce'
  | 'attack'
  | 'guard'
  | 'defeat'
  | 'float'
  | 'cry'
  | 'bow'
  | 'flee'
  | 'faint'
  | 'walk'
  | 'hit'
  | 'fly'
  | 'cower'
  | 'pain'
  | 'laugh'
  | 'tend';

export type EmotionVfx =
  | 'none'
  | 'alert'
  | 'question'
  | 'sweat'
  | 'anger'
  | 'tear'
  | 'dizzy'
  | 'fire-eyes'
  | 'headache'
  | 'sparkle'
  | 'shock'
  | 'aura'
  | 'lotus-halo'
  | 'bagua-halo'
  | 'battle-aura'
  | 'demon-aura'
  | 'moon-water-halo';

export type EnterDirection = 'none' | 'left' | 'right' | 'bottom' | 'pop';

export type CameraMotion =
  | 'ken-burns-in'
  | 'ken-burns-out'
  | 'pan-left'
  | 'pan-right'
  | 'shake'
  | 'static'
  | 'close-up'
  | 'pull-back'
  | 'push-in'
  | 'low-angle';

export interface CameraFocus {
  /** Target focal X in 1920x1080 stage coordinates (default 960) */
  x?: number;
  /** Target focal Y in 1920x1080 stage coordinates (default 540) */
  y?: number;
  /** Target zoom multiplier for close-up / pull-back (default 1.32) */
  zoom?: number;
  /** Optional frame offset inside the active beat to trigger a brief impact shake */
  shakeAt?: number;
}

export type MoodTint = 'neutral' | 'dramatic' | 'warm' | 'dark' | 'golden';

export interface ActorCue {
  /** Fractional beat progress (0..1) or frame offset (>= 1) inside the beat */
  at: number;
  expression?: Expression;
  mouth?: MouthState;
  action?: CharacterAction;
  vfx?: EmotionVfx;
  hideProp?: boolean;
}

export interface ActorPlacement {
  slug: CharacterSlug;
  /** Horizontal center position in 1920x1080 stage coordinates */
  x: number;
  /** Ground Y position (feet) in 1920x1080 stage coordinates */
  y: number;
  /** Optional target X to smoothly translate toward over the beat */
  toX?: number;
  /** Optional target Y to smoothly translate toward over the beat */
  toY?: number;
  scale?: number;
  flipX?: boolean;
  expression?: Expression;
  mouth?: MouthState;
  action?: CharacterAction;
  enterFrom?: EnterDirection;
  delayFrames?: number;
  /** Frame delay before a one-shot action burst (attack/defeat/bow) fires */
  actionDelayFrames?: number;
  /** Hide toc-sung layer (e.g., Wukong before receiving the Kim Cô headband in Hồi 14) */
  hideHeadband?: boolean;
  /** Hide dao-cu and ban-tay layers (e.g., before getting staff or when Kim Cương Trác steals it) */
  hideProp?: boolean;
  /** Localized comic / narrative VFX anchored near character's head */
  vfx?: EmotionVfx;
  zIndex?: number;
  /** Optional timed micro-acting shifts inside long beats */
  cues?: ActorCue[];
  /** Optional explicit hand gesture overlay */
  gesture?: 'none' | 'point' | 'clasp';
  /** Disambiguates blink/breath seed when the same character appears twice (e.g. Lục Nhĩ Mi Hầu) */
  instanceId?: number;
  /** Set by the engine (Choreography): defeat/faint gets an impact knock-back when the beat has a hit */
  knockback?: boolean;
  singleStrike?: boolean;
}

export type StagePropSpec =
  | {type: 'source-book'}
  | {
      type: 'kim-cuong-trac';
      mode: 'throw' | 'suck-staff' | 'orbit' | 'showcase';
      fromX?: number;
      fromY?: number;
      toX?: number;
      toY?: number;
      atFrame?: number;
      /** Which treasure/element is being sucked into or repelled by the Diamond Snare Ring */
      stolenItem?: 'staff' | 'weapons' | 'fire' | 'water' | 'sand';
    }
  | {
      type: 'can-dau-van';
      x?: number;
      y?: number;
      direction?: 'right' | 'left';
    }
  | {
      type: 'poof-smoke';
      x: number;
      y: number;
      atFrame?: number;
      label?: string;
    }
  | {
      type: 'weapon-clash';
      x: number;
      y: number;
      atFrame?: number;
      /** Chu kỳ lặp (frame). Mặc định 92, SceneStage tự đặt 46 khi hai bên cùng đánh */
      every?: number;
    }
  | {
      type: 'tam-muoi-fire';
      x: number;
      y: number;
      rain?: boolean;
    }
  | {
      type: 'kim-co-hat';
      x: number;
      y: number;
    }
  | {
      type: 'so-sinh-tu';
      x: number;
      y: number;
      crossedOut?: boolean;
    }
  | {
      type: 'peach-gourd';
      x: number;
      y: number;
      mode?: 'peach' | 'gourd';
    }
  | {
      type: 'ao-ca-sa';
      x: number;
      y: number;
    }
  | {
      type: 'so-kiep-nan';
      x: number;
      y: number;
      countFrom?: number;
      countTo?: number;
    }
  | {
      type: 'heavenly-army';
      side?: 'right' | 'left' | 'both';
    }
  | {
      type: 'halo-burst';
      x: number;
      y: number;
    }
  /** Biến hình: hai con vật đuổi nhau (Ngộ Không vs Nhị Lang) hoặc montage các thứ biến ra */
  | {
      type: 'transform-chase';
      mode: 'bird-hawk' | 'fish-kingfisher' | 'montage';
      x?: number;
      y?: number;
      atFrame?: number;
    }
  /** Cột định biển phát sáng rồi thu nhỏ thành gậy Như Ý */
  | {
      type: 'nhu-y-bong';
      x: number;
      y: number;
      atFrame?: number;
      /** Frame (sau atFrame) bắt đầu thu nhỏ thành gậy */
      shrinkAt?: number;
    }
  /** Bàn tay Phật úp xuống từ trên trời */
  | {
      type: 'buddha-palm';
      x?: number;
      atFrame?: number;
    }
  /** Lò Bát Quái: lửa, đếm ngày, nắp nổ tung */
  | {
      type: 'bat-quai-lo';
      x: number;
      y: number;
      burstAt?: number;
      dayCounter?: boolean;
    }
  /** Sét đánh xuống thành vòng quanh một điểm (36 Lôi tướng) */
  | {
      type: 'lightning-ring';
      x: number;
      y: number;
      atFrame?: number;
      every?: number;
    }
  /** Năm cột trời (ngón tay Phật), chữ hiện dần trên cột giữa */
  | {
      type: 'pillar-writing';
      x?: number;
      text?: string;
      atFrame?: number;
      revealFingers?: boolean;
    }
  /** Nhãn chữ lớn bật lên giữa cảnh (đếm, tên danh hiệu...) */
  | {
      type: 'pop-label';
      text: string;
      x: number;
      y: number;
      atFrame?: number;
      accent?: 'gold' | 'red' | 'blue';
      size?: number;
    }
  /** Đường tốc độ viền khung cho cảnh hành động cao trào */
  | {
      type: 'speed-lines';
      intensity?: 'mild' | 'intense';
      color?: 'warm' | 'crimson' | 'gold';
    }
  /** Vòng sóng xung kích lan tỏa tại điểm va chạm */
  | {
      type: 'shockwave';
      x: number;
      y: number;
      atFrame?: number;
      every?: number;
      color?: 'gold' | 'crimson' | 'blue';
    }
  /** Phép đấu vui nhộn tại nước Xa Trì (ba đạo sĩ Hổ/Lộc/Dương Lực) */
  | {
      type: 'daoist-duel';
      x?: number;
      y?: number;
      atFrame?: number;
    }
  /** Chùm tia sáng Ngộ Đạo / Chân Lý chiếu xiên xuống nhân vật */
  | {
      type: 'god-rays';
      x?: number;
      color?: 'gold' | 'warm' | 'blue';
    }
  /** Hào quang hai phe đối chọi nhau ở giữa sân khấu */
  | {
      type: 'clash-aura';
      leftColor?: 'gold' | 'crimson';
      rightColor?: 'gold' | 'blue' | 'crimson' | 'violet';
      atFrame?: number;
    }
  /** Vòng hào quang bảo bối xoay quanh đạo cụ then chốt */
  | {
      type: 'treasure-halo';
      x: number;
      y: number;
      scale?: number;
      color?: 'gold' | 'jade' | 'crimson';
    };

export type OverlaySpec =
  | { type: 'title-card'; subtitle?: string }
  | { type: 'three-losses'; highlightCount?: 1 | 2 | 3 }
  | { type: 'backing-table'; activeRow?: number }
  | { type: 'three-reasons'; activeIndex?: 1 | 2 | 3 }
  | { type: 'novel-vs-film'; activeIndex?: 1 | 2 | 3 }
  | { type: 'outro-card'; mode: 'question' | 'teaser' | 'subscribe' };

export interface SplitPanelSpec {
  label?: string;
  tag?: string;
  accent?: 'gold' | 'red' | 'blue';
  background: BackgroundSlug;
  mood?: MoodTint;
  actors: ActorPlacement[];
  props?: StagePropSpec[];
}

export interface SplitScreenSpec {
  left: SplitPanelSpec;
  right: SplitPanelSpec;
  vsText?: string;
}

export interface SceneBeat {
  /** Fractional start time within the segment (0.0 to 0.95) */
  at: number;
  background?: BackgroundSlug;
  camera?: CameraMotion;
  cameraFocus?: CameraFocus;
  mood?: MoodTint;
  actors?: ActorPlacement[];
  props?: StagePropSpec[];
  overlay?: OverlaySpec | null;
  splitScreen?: SplitScreenSpec | null;
}

export interface SceneDirection {
  background: BackgroundSlug;
  camera?: CameraMotion;
  cameraFocus?: CameraFocus;
  mood?: MoodTint;
  actors: ActorPlacement[];
  props?: StagePropSpec[];
  overlay?: OverlaySpec;
  splitScreen?: SplitScreenSpec;
  /** Optional timed sub-beats for long or multi-event segments */
  beats?: SceneBeat[];
}

export interface AudioSegment {
  index: number;
  sectionIndex: number;
  sectionTitle: string;
  isSectionStart: boolean;
  text: string;
  rawText: string;
  citation: string | null;
  pauseAfterFrames: number;
  audioFile: string;
  durationSec: number;
  audioFrames: number;
  gapFrames: number;
  from: number;
  durationInFrames: number;
}

export interface AudioManifest {
  fps: number;
  width: number;
  height: number;
  totalSegments: number;
  totalFrames: number;
  totalDurationSec: number;
  segments: AudioSegment[];
}

export interface CharacterLayerMeta {
  zIndex: number;
  id: string;
  file: string;
  pivotRule: string;
  defaultVisible?: boolean;
  variants?: string[];
  pivot: { x: number; y: number };
}

export interface CharacterMeta {
  slug: CharacterSlug;
  displayName: string;
  headDiameterPx: number;
  canvas: {
    width: number;
    height: number;
    groundY: number;
  };
  pivots: Record<string, { x: number; y: number }>;
  layers: CharacterLayerMeta[];
}
