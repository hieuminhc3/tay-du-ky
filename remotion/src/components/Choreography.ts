import type { ActorPlacement, CameraFocus, SceneDirection, StagePropSpec } from '../types';

/**
 * Tự động dàn dựng cảnh đánh và âm thanh cho mỗi beat, để storyboard chỉ cần ghi
 * "ai đánh ai" còn khoảng cách, nhịp đòn, tia lửa, tiếng động do engine lo.
 */

const ATTACK_PERIOD = 92;
const STRIKE_CONTACT = 16; // frame chạm đòn trong chu kỳ attack (xem ChibiRig)
const MAX_FIGHT_GAP = 470; // khoảng cách tối đa giữa hai người đang đánh nhau (px)

const OPPONENT_ACTIONS = new Set(['attack', 'guard', 'hit', 'defeat', 'faint', 'idle', 'cower']);
const IMPACT_PROPS = new Set(['weapon-clash', 'kim-cuong-trac', 'buddha-palm', 'bat-quai-lo', 'lightning-ring', 'shockwave']);

const facing = (a: ActorPlacement) => (a.flipX ? -1 : 1);

export interface ChoreographedBeat {
  actors: ActorPlacement[];
  props?: StagePropSpec[];
}

export function choreographBeat(
  actorsIn: ActorPlacement[] | undefined,
  propsIn: StagePropSpec[] | undefined,
  cameraFocus?: CameraFocus
): ChoreographedBeat {
  const actors = (actorsIn ?? []).map((a) => ({ ...a }));
  let props = propsIn?.map((p) => ({ ...p })) as StagePropSpec[] | undefined;

  const attackerIdx = actors.findIndex((a) => a.action === 'attack');
  if (attackerIdx >= 0) {
    const a = actors[attackerIdx];
    const dir = facing(a);
    let best = -1;
    let bestGap = Infinity;
    actors.forEach((o, i) => {
      if (i === attackerIdx || !OPPONENT_ACTIONS.has(o.action ?? 'idle')) return;
      if (facing(o) === dir) return;
      if (Math.abs((o.y ?? 950) - (a.y ?? 950)) > 200) return;
      const gap = (o.x - a.x) * dir;
      if (gap > 0 && gap < bestGap) {
        best = i;
        bestGap = gap;
      }
    });

    if (best >= 0) {
      const o = actors[best];
      if (bestGap > MAX_FIGHT_GAP) {
        const shift = (bestGap - MAX_FIGHT_GAP) / 2;
        a.x += dir * shift;
        if (a.toX !== undefined) a.toX += dir * shift;
        o.x -= dir * shift;
        if (o.toX !== undefined) o.toX -= dir * shift;
      }
      const bothAttack = o.action === 'attack';
      if (bothAttack) {
        // Đánh xen kẽ thay vì vung cùng lúc như soi gương
        o.actionDelayFrames = (a.actionDelayFrames ?? 0) + ATTACK_PERIOD / 2;
      }
      const contact = (a.delayFrames ?? 0) + (a.actionDelayFrames ?? 0) + STRIKE_CONTACT;
      // A defeated or fainted opponent stays down. Strike once, then hold the guard pose.
      const terminal = o.action === 'defeat' || o.action === 'faint';
      if (terminal) {
        a.singleStrike = true;
        o.toX = undefined;
      }
      actors.forEach((target, i) => {
        if (target.action === 'hit' || target.action === 'defeat') {
          target.actionDelayFrames = Math.max(0, contact - (target.delayFrames ?? 0) + Math.max(0, i - best) * 7);
        }
      });
      const contactX = o.x - dir * 125 * (o.scale ?? 0.84);
      const contactY = o.y - 96 * (o.scale ?? 0.84);
      const hasClash = Boolean(props?.some((p) => p.type === 'weapon-clash'));
      if (hasClash) {
        props = props?.map((p) =>
          p.type === 'weapon-clash'
            ? {
                ...p,
                atFrame: contact,
                every: terminal ? Number.MAX_SAFE_INTEGER : bothAttack ? ATTACK_PERIOD / 2 : ATTACK_PERIOD,
                x: contactX,
                y: contactY,
              }
            : p
        );
      } else {
        // Auto-add an expanding storybook shockwave on un-clashed attacks so every blow feels weighty
        props = [
          ...(props ?? []),
          {
            type: 'shockwave',
            x: contactX,
            y: contactY,
            atFrame: contact,
            every: terminal ? Number.MAX_SAFE_INTEGER : ATTACK_PERIOD,
            color: 'gold',
          },
        ];
      }
    } else {
      // Solo attack flourish (e.g., #17 đập bàn bỏ về): strike once cleanly instead of manic looping
      a.singleStrike = true;
    }
  }

  const hasImpact =
    attackerIdx >= 0 ||
    cameraFocus?.shakeAt !== undefined ||
    (props ?? []).some((p) => IMPACT_PROPS.has(p.type));
  if (hasImpact) {
    for (const a of actors) {
      if (a.action === 'defeat' || a.action === 'faint') a.knockback = true;
    }
  }

  return { actors, props };
}

/**
 * Đòn chạm kèm vị trí, để vẽ ngôi sao lóe và quyết định có nháy "impact frame" hay không.
 * Theo video tham khảo: impact frame 3 khung chỉ dành cho đòn mạnh (đòn đầu tiên của một
 * pha đánh, chưởng Như Lai, Kim cương trác, lò Bát quái nổ, hoặc shakeAt đặt tay);
 * các đòn lặp lại trong cùng pha chỉ có sao lóe + rung nhẹ.
 */
export interface ImpactEvent {
  frame: number;
  strong: boolean;
  x: number;
  y: number;
}

export function impactEvents(
  beat: { actors: ActorPlacement[]; props?: StagePropSpec[]; cameraFocus?: CameraFocus; camera?: string },
  beatDur: number
): ImpactEvent[] {
  const out: ImpactEvent[] = [];
  const fx = beat.cameraFocus?.x ?? 960;
  const fy = beat.cameraFocus?.y ?? 560;
  if (beat.cameraFocus?.shakeAt !== undefined) out.push({ frame: beat.cameraFocus.shakeAt, strong: true, x: fx, y: fy });
  if (beat.camera === 'shake') out.push({ frame: 0, strong: false, x: fx, y: fy });
  for (const p of beat.props ?? []) {
    const px = (p as { x?: number }).x ?? fx;
    const py = (p as { y?: number }).y ?? fy;
    if (p.type === 'weapon-clash') {
      const every = p.every ?? ATTACK_PERIOD;
      let first = true;
      for (let f = p.atFrame ?? 10; f < beatDur; f += every) {
        const reverse=every===ATTACK_PERIOD/2 && (f-(p.atFrame??10))%ATTACK_PERIOD!==0;
        const target=reverse ? beat.actors.find(a=>a.action==='attack') : undefined;
        out.push({frame:f, strong:first, x:target ? target.x + facing(target)*125*(target.scale??.84) : px, y:py});
        first = false;
      }
    } else if (p.type === 'kim-cuong-trac' && p.mode === 'throw') {
      out.push({ frame: (p.atFrame ?? 0) + 26, strong: true, x: px, y: py });
    } else if (p.type === 'buddha-palm') {
      out.push({ frame: p.atFrame ?? 0, strong: true, x: px, y: py });
    } else if (p.type === 'bat-quai-lo' && p.burstAt !== undefined) {
      out.push({ frame: p.burstAt, strong: true, x: px, y: py });
    } else if (p.type === 'shockwave') {
      const every = p.every ?? Number.MAX_SAFE_INTEGER;
      for (let f = p.atFrame ?? 10; f < beatDur; f += every) {
        out.push({ frame: f, strong: f === (p.atFrame ?? 10), x: px, y: py });
      }
    }
  }
  out.sort((a, b) => a.frame - b.frame);
  const dedup: ImpactEvent[] = [];
  for (const e of out) {
    const last = dedup[dedup.length - 1];
    if (last && e.frame - last.frame <= 5) {
      last.strong = last.strong || e.strong;
      continue;
    }
    dedup.push({ ...e });
  }
  return dedup;
}

export interface SfxEvent {
  frame: number;
  sound: string;
  volume: number;
  lengthFrames: number;
}

const LEN: Record<string, number> = {
  whoosh: 17, swish: 9, 'cloud-fly': 39, suck: 27, clash: 33, hit: 11, boom: 48, poof: 18, pop: 6,
  sparkle: 48, ding: 54, gong: 135, drum: 27, thunder: 72, fire: 90, rain: 90, spin: 36, scribble: 36,
  zap: 21, 'sad-trombone': 42, boing: 18,
};

export function collectSfx(direction: SceneDirection, dur: number, cloudEntrance: boolean): SfxEvent[] {
  const events: SfxEvent[] = [];
  const add = (frame: number, sound: string, volume: number, limit = dur) => {
    const f = Math.round(frame);
    if (f < 0 || f >= Math.min(limit,dur)) return;
    events.push({ frame: f, sound, volume, lengthFrames: LEN[sound] ?? 60 });
  };

  const beats =
    direction.beats && direction.beats.length > 0
      ? direction.beats
      : [{ at: 0, ...direction }];

  if (cloudEntrance) add(0, 'whoosh', 0.32);

  beats.forEach((rawBeat, i) => {
    const start = Math.floor(Math.max(0, Math.min(0.95, rawBeat.at)) * dur);
    const end = i + 1 < beats.length ? Math.floor(Math.max(0, Math.min(0.95, beats[i + 1].at)) * dur) : dur;
    const len = end - start;
    const prev = i > 0 ? beats[i - 1] : null;
    const bg = rawBeat.background ?? direction.background;
    const prevBg = prev ? prev.background ?? direction.background : bg;
    const overlay = rawBeat.overlay === undefined ? direction.overlay : rawBeat.overlay;
    const prevOverlay = prev ? (prev.overlay === undefined ? direction.overlay : prev.overlay) : undefined;
    const split = rawBeat.splitScreen === undefined ? direction.splitScreen : rawBeat.splitScreen;
    const cameraFocus = rawBeat.cameraFocus ?? direction.cameraFocus;
    const { actors, props } = choreographBeat(rawBeat.actors ?? direction.actors, rawBeat.props ?? direction.props, cameraFocus);
    const at = (f: number, sound: string, vol: number) => add(start + f, sound, vol, end + 20);

    if (prev && props?.some(p=>p.type==='can-dau-van') && (bg !== prevBg || Boolean(split) !== Boolean(prev.splitScreen)) && !overlay) at(0, 'whoosh', 0.3);

    if (overlay && JSON.stringify(overlay) !== JSON.stringify(prevOverlay)) {
      if (overlay.type === 'title-card') at(2, 'gong', 0.45);
      else if (overlay.type === 'outro-card') at(2, 'ding', 0.35);
      else at(2, 'drum', 0.45);
    }
    if (split && (!prev || !prev.splitScreen)) at(2, 'drum', 0.4);
    if (cameraFocus?.shakeAt !== undefined) at(cameraFocus.shakeAt, 'boom', 0.26);

    let hasAttackSound = false;
    for (const p of props ?? []) {
      const af = (p as { atFrame?: number }).atFrame ?? 0;
      switch (p.type) {
        case 'weapon-clash': {
          const every = p.every ?? ATTACK_PERIOD;
          let n = 0;
          for (let f = p.atFrame ?? 10; f < len && n < 6; f += every, n++) {
            at(f, 'clash', n === 0 ? .33 : .22);
            at(f, 'hit', 0.26);
          }
          hasAttackSound = true;
          break;
        }
        case 'kim-cuong-trac':
          if (p.mode === 'throw') {
            at(af, 'spin', 0.45);
            at(af + 26, 'hit', 0.6);
            at(af + 26, 'clash', 0.3);
          } else if (p.mode === 'suck-staff') {
            at(af, 'spin', 0.4);
            at(af + 8, 'suck', 0.5);
          } else if (p.mode === 'showcase') at(af + 4, 'sparkle', 0.4);
          else at(af, 'spin', 0.35);
          break;
        case 'can-dau-van':
          at(0, 'cloud-fly', 0.45);
          break;
        case 'poof-smoke':
          at(af, 'poof', 0.5);
          break;
        case 'tam-muoi-fire':
          for (let f = 0; f < len; f += 85) at(f, 'fire', 0.32);
          if (p.rain) for (let f = 0; f < len; f += 85) at(f, 'rain', 0.28);
          break;
        case 'kim-co-hat':
        case 'so-kiep-nan':
          at(6, 'ding', 0.38);
          break;
        case 'so-sinh-tu':
          at(48, 'scribble', 0.32);
          break;
        case 'peach-gourd':
          at(4, 'pop', 0.35);
          break;
        case 'ao-ca-sa':
          at(4, 'sparkle', 0.3);
          break;
        case 'heavenly-army':
          at(0, 'drum', 0.45);
          at(14, 'drum', 0.35);
          break;
        case 'halo-burst':
          at(0, 'gong', 0.4);
          at(6, 'sparkle', 0.35);
          break;
        case 'transform-chase':
          if (p.mode === 'montage') [0, 26, 52].forEach((f) => at(af + f, 'poof', 0.5));
          else {
            at(af, 'poof', 0.5);
            at(af + 4, 'poof', 0.4);
            for (let f = af + 12; f < len && f < af + 200; f += 34) at(f, 'whoosh', 0.25);
          }
          break;
        case 'nhu-y-bong':
          at(af, 'boom', 0.35);
          at(af + 40, 'spin', 0.35);
          at(af + 66, 'sparkle', 0.45);
          break;
        case 'buddha-palm':
          at(af - 22, 'whoosh', 0.5);
          at(af, 'boom', 0.8);
          break;
        case 'bat-quai-lo':
          for (let f = 0; f < len; f += 85) at(f, 'fire', 0.3);
          if (p.burstAt !== undefined) {
            at(p.burstAt, 'boom', 0.75);
            at(p.burstAt, 'clash', 0.3);
          }
          break;
        case 'lightning-ring': {
          const every = p.every ?? 14;
          let n = 0;
          for (let f = af; f < len && n < 8; f += every, n++) at(f, n % 2 ? 'zap' : 'thunder', n % 2 ? 0.3 : 0.4);
          break;
        }
        case 'pillar-writing':
          at(af, 'scribble', 0.4);
          at(af + 32, 'scribble', 0.4);
          if (p.revealFingers) at(af + 72, 'gong', 0.4);
          break;
        case 'pop-label':
          at(af, 'pop', 0.45);
          break;
        case 'daoist-duel':
          at(af, 'poof', 0.42);
          at(af + 68, 'poof', 0.4);
          at(af + 148, 'boing', 0.34);
          break;
        case 'shockwave':
          at(af, 'hit', 0.32);
          break;
      }
    }

    for (const a of actors) {
      const d = (a.delayFrames ?? 0) + (a.actionDelayFrames ?? 0);
      if (a.enterFrom === 'pop') at(a.delayFrames ?? 0, 'pop', 0.3);
      if (a.enterFrom === 'left' || a.enterFrom === 'right') at(a.delayFrames ?? 0, 'swish', 0.18);
      switch (a.action) {
        case 'attack':
          for (let f = d + 9, n = 0; f < len && n < 4; f += a.singleStrike ? len : ATTACK_PERIOD, n++) at(f, 'swish', .31);
          if (!hasAttackSound) for (let f = d + STRIKE_CONTACT, n = 0; f < len && n < 4; f += ATTACK_PERIOD, n++) at(f, 'hit', 0.3);
          break;
        case 'hit':
          if (hasAttackSound) break;
          for (let f = d, n = 0; f < len && n < 4; f += ATTACK_PERIOD, n++) at(f, 'hit', 0.45);
          break;
        case 'defeat':
          if (a.knockback && !hasAttackSound) at(d, 'hit', 0.28);
          break;
        case 'faint':
          at(d + 4, 'boing', 0.35);
          break;
        case 'cry':
          at(d + 53, 'ding', 0.10);
          break;
        case 'pain':
          at(d + 4, 'zap', 0.32);
          break;
      }
      if (a.vfx === 'headache' && a.action !== 'pain') at(d + 4, 'zap', 0.32);
    }
  });

  return events.sort((x, y) => x.frame - y.frame);
}
