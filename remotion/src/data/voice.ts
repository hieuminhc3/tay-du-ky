import envelopesRaw from './audio-envelopes.json';

const envelopes = envelopesRaw as Record<string, string>;

/**
 * Return normalized voice energy (0..1) for a narration segment at a given 30fps segment frame.
 * Returns null if segmentIndex is omitted or has no envelope data.
 */
export function getVoiceEnergy(segmentIndex: number | undefined, segmentFrame: number | undefined): number | null {
  if (segmentIndex === undefined || segmentFrame === undefined) return null;
  const env = envelopes[String(segmentIndex)];
  if (!env) return null;
  const idx = Math.floor(segmentFrame);
  if (idx < 0 || idx >= env.length) return 0;
  const code = env.charCodeAt(idx) - 48; // '0' -> 0 .. '9' -> 9
  if (code <= 0) return 0;
  return Math.min(1, code / 9);
}

/**
 * Smoothed speaking activity (0..1) over a small +/- 2 frame window so mouth & nod gestures
 * stay fluid across consonant gaps without chattering on single silent frames.
 */
export function getSpeechActivity(segmentIndex: number | undefined, segmentFrame: number | undefined): number | null {
  if (segmentIndex === undefined || segmentFrame === undefined) return null;
  const env = envelopes[String(segmentIndex)];
  if (!env) return null;
  const base = Math.floor(segmentFrame);
  let maxE = 0;
  let sumE = 0;
  for (let d = -2; d <= 2; d++) {
    const i = base + d;
    const v = i >= 0 && i < env.length ? Math.max(0, Math.min(9, env.charCodeAt(i) - 48)) / 9 : 0;
    if (v > maxE) maxE = v;
    sumE += v;
  }
  return Math.min(1, maxE * 0.6 + (sumE / 5) * 0.4);
}
