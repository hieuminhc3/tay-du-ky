export type CharacterSlug =
  | 'bach-cot-tinh'
  | 'bo-de-to-su'
  | 'dai-bang'
  | 'duong-tang'
  | 'gau-den'
  | 'hong-hai-nhi'
  | 'na-tra'
  | 'ngoc-hoang'
  | 'nhi-lang-than'
  | 'phat-to-nhu-lai'
  | 'quan-am-bo-tat'
  | 'thai-thuong-lao-quan'
  | 'ton-ngo-khong'
  | 'trau-xanh'
  | 'tru-bat-gioi'
  | 'vuong-linh-quan';

export type BackgroundSlug =
  | 'am-phu'
  | 'cung-dau-suat'
  | 'dong-hai-long-cung'
  | 'dong-ta-nguyet-tam-tinh'
  | 'dong-yeu-quai'
  | 'duong-thinh-kinh'
  | 'hoa-van-dong'
  | 'nam-hai-pho-da'
  | 'nui-hoa-qua'
  | 'nui-ngu-hanh'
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
  | 'defeat'
  | 'float'
  | 'cry'
  | 'bow';

export type EnterDirection = 'none' | 'left' | 'right' | 'bottom' | 'pop';

export type CameraMotion =
  | 'ken-burns-in'
  | 'ken-burns-out'
  | 'pan-left'
  | 'pan-right'
  | 'shake'
  | 'static';

export type MoodTint = 'neutral' | 'dramatic' | 'warm' | 'dark' | 'golden';

export interface ActorPlacement {
  slug: CharacterSlug;
  /** Horizontal center position in 1920x1080 stage coordinates */
  x: number;
  /** Ground Y position (feet) in 1920x1080 stage coordinates */
  y: number;
  scale?: number;
  flipX?: boolean;
  expression?: Expression;
  mouth?: MouthState;
  action?: CharacterAction;
  enterFrom?: EnterDirection;
  delayFrames?: number;
  zIndex?: number;
}

export type OverlaySpec =
  | { type: 'title-card'; subtitle?: string }
  | { type: 'quote-banner'; text: string; subtext?: string; accent?: 'gold' | 'red' }
  | { type: 'three-losses'; highlightCount?: 1 | 2 | 3 }
  | { type: 'kim-cuong-trac-callback' }
  | { type: 'backing-table' }
  | { type: 'three-reasons'; activeIndex?: 1 | 2 | 3 }
  | { type: 'novel-vs-film'; activeIndex?: 1 | 2 | 3 }
  | { type: 'outro-card'; mode: 'question' | 'teaser' | 'subscribe' };

export interface SceneDirection {
  background: BackgroundSlug;
  camera?: CameraMotion;
  mood?: MoodTint;
  actors: ActorPlacement[];
  overlay?: OverlaySpec;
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
