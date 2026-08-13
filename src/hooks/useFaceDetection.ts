import { useRef, useCallback, useEffect } from 'react';
import {
  analyzeGaze, smoothStates,
  extractCalibrationSample,
  type CalibrationSample,
} from '../utils/gaze';
import type { GazeCalibration, GazeResult } from '../types';

type GazeState = 'focused' | 'distracted' | 'out';

export type CalibrationPhase = 'none' | 'focused' | 'distracted';

export interface FaceDetectionOptions {
  videoRef:         React.RefObject<HTMLVideoElement | null>;
  canvasRef:        React.RefObject<HTMLCanvasElement | null>;
  active:           boolean;
  calibrationPhase: CalibrationPhase;
  calibration:      GazeCalibration | null;
  onGaze:           (state: GazeState, result: GazeResult) => void;
  onPhaseSamples:   (phase: 'focused' | 'distracted', samples: CalibrationSample[]) => void;
}

declare global { interface Window { FaceMesh: any; Camera: any; } }

const STATE_COLOR: Record<string, string> = {
  focused: '#22c55e', distracted: '#eab308', out: '#6b7280',
};

export function useFaceDetection({
  videoRef, canvasRef, active,
  calibrationPhase, calibration,
  onGaze, onPhaseSamples,
}: FaceDetectionOptions) {
  const faceMeshRef  = useRef<any>(null);
  const cameraRef    = useRef<any>(null);
  const historyRef   = useRef<GazeState[]>([]);
  const calSamples   = useRef<CalibrationSample[]>([]);
  const destroyedRef = useRef(false);

  // Keep latest props in refs → onResults never goes stale
  const phaseRef       = useRef(calibrationPhase);
  const calibrationRef = useRef(calibration);
  const onGazeRef      = useRef(onGaze);
  const onSamplesRef   = useRef(onPhaseSamples);
  phaseRef.current       = calibrationPhase;
  calibrationRef.current = calibration;
  onGazeRef.current      = onGaze;
  onSamplesRef.current   = onPhaseSamples;

  // When phase changes TO 'none', flush collected samples
  const prevPhase = useRef<CalibrationPhase>('none');
  useEffect(() => {
    const prev = prevPhase.current;
    prevPhase.current = calibrationPhase;

    if ((prev === 'focused' || prev === 'distracted') && calibrationPhase !== prev) {
      const samples = calSamples.current;
      calSamples.current = [];
      if (samples.length >= 5) onSamplesRef.current(prev, samples);
    }
  }, [calibrationPhase]);

  const drawOverlay = useCallback((
    ctx: CanvasRenderingContext2D,
    lms: Array<{ x: number; y: number; z: number }>,
    w: number, h: number,
    state: GazeState, debug: string, phase: CalibrationPhase,
  ) => {
    ctx.clearRect(0, 0, w, h);
    const color = phase === 'focused'    ? '#3b82f6'
                : phase === 'distracted' ? '#f97316'
                : (STATE_COLOR[state] ?? '#6b7280');

    [33,133,159,145,160,144,158,153,362,263,386,374,387,373,385,380].forEach(i => {
      const lm = lms[i]; if (!lm) return;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(lm.x*w, lm.y*h, 2.5, 0, Math.PI*2); ctx.fill();
    });

    if (lms.length >= 478) {
      ctx.fillStyle = '#60a5fa';
      [468, 470, 472, 473, 475, 477].forEach(i => {
        const lm = lms[i]; if (!lm) return;
        ctx.beginPath(); ctx.arc(lm.x*w, lm.y*h, 3.5, 0, Math.PI*2); ctx.fill();
      });
    }

    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(2, h-20, w-4, 18);
    ctx.fillStyle = color;
    ctx.font = '9px monospace';
    ctx.fillText(debug, 6, h-7);
  }, []);

  const initFaceMesh = useCallback(() => {
    if (!window.FaceMesh || !window.Camera || !videoRef.current || !canvasRef.current) return;

    destroyedRef.current = false;

    const fm = new window.FaceMesh({
      locateFile: (f: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}`,
    });
    fm.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    fm.onResults((results: any) => {
      if (destroyedRef.current) return;
      const canvas = canvasRef.current; if (!canvas) return;
      const ctx = canvas.getContext('2d'); if (!ctx) return;
      const w = canvas.width, h = canvas.height;
      const phase = phaseRef.current;

      if (!results.multiFaceLandmarks?.length) {
        ctx.clearRect(0, 0, w, h);
        historyRef.current.push('out');
        historyRef.current = historyRef.current.slice(-8);
        const r: GazeResult = { state:'out', confidence:0, headPitch:0, irisScore:0.5, normScore:0, debug:'no face' };
        onGazeRef.current(smoothStates(historyRef.current), r);
        return;
      }

      const lms = results.multiFaceLandmarks[0];

      // Calibration phases: collect samples
      if (phase === 'focused' || phase === 'distracted') {
        const sample = extractCalibrationSample(lms);
        if (sample) calSamples.current.push(sample);
        const label = phase === 'focused'
          ? 'Olhe para o MONITOR...'
          : 'Olhe para o CELULAR/CHÃO...';
        drawOverlay(ctx, lms, w, h, 'focused', label, phase);
        return;
      }

      // Normal detection
      const result = analyzeGaze(lms, calibrationRef.current ?? undefined);
      if (result.confidence > 0.35) historyRef.current.push(result.state);
      historyRef.current = historyRef.current.slice(-8);
      const smoothed = smoothStates(historyRef.current);
      drawOverlay(ctx, lms, w, h, smoothed, result.debug, 'none');
      onGazeRef.current(smoothed, result);
    });

    faceMeshRef.current = fm;

    const cam = new window.Camera(videoRef.current, {
      onFrame: async () => {
        if (destroyedRef.current) return;
        try { await faceMeshRef.current?.send({ image: videoRef.current }); } catch { /* ignore */ }
      },
      width: 320, height: 240,
    });
    cam.start();
    cameraRef.current = cam;
  }, [videoRef, canvasRef, drawOverlay]);

  const destroy = useCallback(() => {
    destroyedRef.current = true;
    try { cameraRef.current?.stop(); } catch { /* */ }
    try { faceMeshRef.current?.close(); } catch { /* */ }
    cameraRef.current = null;
    faceMeshRef.current = null;
    historyRef.current = [];
    calSamples.current = [];
  }, []);

  useEffect(() => {
    if (!active) { destroy(); return; }

    let checkId = setInterval(() => {
      if (window.FaceMesh && window.Camera) { clearInterval(checkId); initFaceMesh(); }
    }, 300);

    return () => { clearInterval(checkId); destroy(); };
  }, [active, initFaceMesh, destroy]);
}
