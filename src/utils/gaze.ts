import type { GazeCalibration, GazeResult } from '../types';

// ── Landmark indices ────────────────────────────────────────────────────────
const LEFT_EYE_EAR  = [159, 145, 33, 133, 160, 144, 158, 153];
const RIGHT_EYE_EAR = [386, 374, 362, 263, 387, 373, 385, 380];

// Upper/lower eyelid (inner)
const L_TOP = 159; const L_BOT = 145;
const R_TOP = 386; const R_BOT = 374;

// Iris landmarks (refineLandmarks: true → 478 total)
// 468 = L iris center, 470 = L iris top, 472 = L iris bottom
// 473 = R iris center, 475 = R iris top, 477 = R iris bottom
const L_IRIS_TOP = 470; const L_IRIS_BOT = 472;
const R_IRIS_TOP = 475; const R_IRIS_BOT = 477;

// Head geometry
const NOSE    = 1;
const CHIN    = 152;
const FORE    = 10;
const L_EAR   = 234;
const R_EAR   = 454;
const L_CORN  = 33;
const R_CORN  = 263;

type LM = { x: number; y: number; z: number };

function d2(a: LM, b: LM) { return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2); }

function ear(lm: LM[], idx: number[]) {
  const [p1,p2,p3,p4,p5,p6] = idx.map(i => lm[i]);
  return (d2(p2,p6) + d2(p3,p5)) / (2 * d2(p1,p4));
}

// ── Raw feature extraction ──────────────────────────────────────────────────
export interface RawFeatures {
  iris:    number;  // iris y ratio within eye opening (0=up, 0.5=center, 1=down)
  pitch:   number;  // head pitch
  zScore:  number;  // nose z-depth relative to chin
  ear:     number;
  hasIris: boolean;
}

export function extractFeatures(lm: LM[]): RawFeatures | null {
  if (!lm || lm.length < 468) return null;

  const hasIris = lm.length >= 478;

  // EAR
  const avgEAR = (ear(lm, LEFT_EYE_EAR) + ear(lm, RIGHT_EYE_EAR)) / 2;

  // Head pitch: nose y relative to eye midpoint, normalised by face height
  const nose  = lm[NOSE];
  const chin  = lm[CHIN];
  const fh    = lm[FORE];
  const lc    = lm[L_CORN];
  const rc    = lm[R_CORN];
  const le    = lm[L_EAR];
  const re    = lm[R_EAR];

  const faceH = Math.abs(chin.y - fh.y);
  if (faceH < 0.01) return null;

  const eyeMidY = (lc.y + rc.y) / 2;
  const pitch   = (nose.y - eyeMidY) / faceH;

  // Z-depth: nose protrusion relative to chin (normalised by face width)
  const faceW  = Math.abs(le.x - re.x) + 0.001;
  const zScore = (nose.z - chin.z) / faceW;

  // Iris vertical position within eyelid opening
  let iris = 0.5;
  if (hasIris) {
    // Use sclera exposure: upper sclera vs lower sclera
    // upper_sclera = space between upper lid and top of iris (iris moves down → more upper sclera)
    // lower_sclera = space between bottom of iris and lower lid
    const lLidTop  = lm[L_TOP].y;
    const lLidBot  = lm[L_BOT].y;
    const lIrisTop = lm[L_IRIS_TOP].y;
    const lIrisBot = lm[L_IRIS_BOT].y;
    const lUpper   = lIrisTop - lLidTop;
    const lLower   = lLidBot  - lIrisBot;
    const lRatio   = (lUpper + lLower) > 0.001 ? lUpper / (lUpper + lLower) : 0.5;

    const rLidTop  = lm[R_TOP].y;
    const rLidBot  = lm[R_BOT].y;
    const rIrisTop = lm[R_IRIS_TOP].y;
    const rIrisBot = lm[R_IRIS_BOT].y;
    const rUpper   = rIrisTop - rLidTop;
    const rLower   = rLidBot  - rIrisBot;
    const rRatio   = (rUpper + rLower) > 0.001 ? rUpper / (rUpper + rLower) : 0.5;

    iris = (lRatio + rRatio) / 2;
    // iris > 0.5 → more upper sclera visible → looking DOWN
  }

  return { iris, pitch, zScore, ear: avgEAR, hasIris };
}

// ── Calibration sample collection ──────────────────────────────────────────
export interface CalibrationSample { iris: number; pitch: number; zScore: number; }

function avg(arr: number[]) { return arr.reduce((a,b) => a+b, 0) / arr.length; }

export function extractCalibrationSample(lm: LM[]): CalibrationSample | null {
  const f = extractFeatures(lm);
  if (!f) return null;
  return { iris: f.iris, pitch: f.pitch, zScore: f.zScore };
}

export function buildCalibrationPhase(samples: CalibrationSample[]): { iris: number; pitch: number; zScore: number } {
  return {
    iris:   avg(samples.map(s => s.iris)),
    pitch:  avg(samples.map(s => s.pitch)),
    zScore: avg(samples.map(s => s.zScore)),
  };
}

// ── Main analysis ──────────────────────────────────────────────────────────
export function analyzeGaze(lm: LM[], cal?: GazeCalibration): GazeResult {
  const NO_FACE: GazeResult = { state: 'out', confidence: 0, headPitch: 0, irisScore: 0.5, normScore: 0, debug: 'no face' };
  if (!lm || lm.length < 468) return NO_FACE;

  const f = extractFeatures(lm);
  if (!f) return NO_FACE;
  if (f.ear < 0.10) return { ...NO_FACE, state: 'out', confidence: 0.3, debug: `blink EAR=${f.ear.toFixed(2)}` };

  const confidence = Math.min(1, f.ear * 4.5);

  // ── Without calibration: fixed fallback thresholds ──────────────────────
  if (!cal) {
    // Iris > 0.55 = more upper sclera = looking down
    const irisDown = f.hasIris && f.iris > 0.55;
    const state = irisDown ? 'distracted' : 'focused';
    return {
      state, confidence,
      headPitch: f.pitch, irisScore: f.iris, normScore: irisDown ? 0.7 : 0.3,
      debug: `no-cal iris=${f.iris.toFixed(2)} pitch=${f.pitch.toFixed(2)} ${f.hasIris ? 'iris✓' : 'no-iris'}`,
    };
  }

  // ── With dual-point calibration ─────────────────────────────────────────
  // For each metric, compute normalized distance toward "distracted" end.
  // direction = sign(distracted - focused); threshold = midpoint.
  function normMetric(current: number, focusedVal: number, distractedVal: number): number {
    const range = distractedVal - focusedVal;
    if (Math.abs(range) < 0.001) return 0; // no useful signal from this metric
    // 0 = at focused baseline, 1 = at distracted baseline, can go negative or >1
    return (current - focusedVal) / range;
  }

  const nIris  = normMetric(f.iris,   cal.focused.iris,   cal.distracted.iris);
  const nPitch = normMetric(f.pitch,  cal.focused.pitch,  cal.distracted.pitch);
  const nZ     = normMetric(f.zScore, cal.focused.zScore, cal.distracted.zScore);

  // Weighted combination (iris = most direct signal)
  const normScore = f.hasIris
    ? nIris  * 0.55 + nPitch * 0.30 + nZ * 0.15
    : nPitch * 0.60 + nZ     * 0.40;

  // Threshold at 0.45 (slightly toward distracted side for sensitivity)
  const state = normScore > 0.45 ? 'distracted' : 'focused';

  const debug = f.hasIris
    ? `iris=${f.iris.toFixed(2)}(n=${nIris.toFixed(2)}) p=${f.pitch.toFixed(2)}(n=${nPitch.toFixed(2)}) sc=${normScore.toFixed(2)}`
    : `p=${f.pitch.toFixed(2)}(n=${nPitch.toFixed(2)}) z=${f.zScore.toFixed(2)}(n=${nZ.toFixed(2)}) sc=${normScore.toFixed(2)} NO-IRIS`;

  return { state, confidence, headPitch: f.pitch, irisScore: f.iris, normScore, debug };
}

// ── Smoothing ───────────────────────────────────────────────────────────────
export function smoothStates(
  history: Array<'focused' | 'distracted' | 'out'>,
  windowSize = 6,
): 'focused' | 'distracted' | 'out' {
  const w = history.slice(-windowSize);
  const c = { focused: 0, distracted: 0, out: 0 };
  w.forEach(s => c[s]++);
  if (c.out >= windowSize * 0.75) return 'out';
  if (c.distracted > c.focused)   return 'distracted';
  return 'focused';
}
