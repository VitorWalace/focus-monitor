import { useRef, useState, useEffect, useCallback } from 'react';
import { useFaceDetection, type CalibrationPhase } from '../hooks/useFaceDetection';
import { useFocusStore } from '../store/focusStore';
import { buildCalibrationPhase, type CalibrationSample } from '../utils/gaze';
import type { GazeCalibration, GazeResult, FocusState } from '../types';

const CAL_SECS = 4;

const STATE_COLOR: Record<string, string> = {
  focused: '#22c55e', distracted: '#eab308', alert: '#ef4444',
  out: '#6b7280', ready: '#3b82f6', idle: '#374151',
};

type Step = 'idle' | 'cal-focused' | 'cal-distracted' | 'detecting';

interface Props { active: boolean }

export function CameraFeed({ active }: Props) {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { updateState, currentState } = useFocusStore();

  const [step, setStep]               = useState<Step>('idle');
  const [countdown, setCountdown]     = useState(CAL_SECS);
  const [calibration, setCalibration] = useState<GazeCalibration | null>(null);
  const [lastResult, setLastResult]   = useState<GazeResult | null>(null);
  const calFocusedRef = useRef<{ iris: number; pitch: number; zScore: number } | null>(null);

  // Start / stop with session
  useEffect(() => {
    if (!active) {
      setStep('idle');
      setCalibration(null);
      calFocusedRef.current = null;
      return;
    }
    setStep('cal-focused');
  }, [active]);

  // Countdown drives phase transitions
  useEffect(() => {
    if (step !== 'cal-focused' && step !== 'cal-distracted') return;

    setCountdown(CAL_SECS);
    let remaining = CAL_SECS;

    const id = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(id);
        // Transition to next step — useFaceDetection will flush samples on phase change
        setStep(prev => prev === 'cal-focused' ? 'cal-distracted' : 'detecting');
      }
    }, 1000);

    return () => clearInterval(id);
  }, [step]);

  // Receive collected samples from the detection hook
  const handlePhaseSamples = useCallback((
    phase: 'focused' | 'distracted',
    samples: CalibrationSample[],
  ) => {
    const avg = buildCalibrationPhase(samples);
    if (phase === 'focused') {
      calFocusedRef.current = avg;
    } else {
      const focused = calFocusedRef.current;
      if (focused) {
        setCalibration({ focused, distracted: avg });
      }
    }
  }, []);

  const calibrationPhase: CalibrationPhase =
    step === 'cal-focused'    ? 'focused'    :
    step === 'cal-distracted' ? 'distracted' : 'none';

  const handleGaze = useCallback((gazeState: 'focused' | 'distracted' | 'out', result: GazeResult) => {
    if (step !== 'detecting') return;
    setLastResult(result);
    const map: Record<string, FocusState> = {
      focused: 'focused', distracted: 'distracted', out: 'out',
    };
    updateState(map[gazeState] ?? 'out');
  }, [step, updateState]);

  useFaceDetection({
    videoRef, canvasRef, active,
    calibrationPhase,
    calibration,
    onGaze: handleGaze,
    onPhaseSamples: handlePhaseSamples,
  });

  const borderColor = STATE_COLOR[currentState] ?? '#374151';

  return (
    <div className="space-y-2">
      {/* Camera box */}
      <div className="relative rounded-xl overflow-hidden"
        style={{ border: `2px solid ${borderColor}`, boxShadow: `0 0 12px ${borderColor}44` }}>

        <video ref={videoRef} autoPlay playsInline muted
          className="w-full object-cover"
          style={{ transform: 'scaleX(-1)', display: active ? 'block' : 'none', maxHeight: 200 }} />

        {!active && (
          <div className="w-full h-44 flex items-center justify-center bg-gray-900 text-gray-500">
            <div className="text-center">
              <div className="text-4xl mb-2">📷</div>
              <div className="text-sm">Câmera inativa</div>
            </div>
          </div>
        )}

        <canvas ref={canvasRef} width={320} height={240}
          className="absolute inset-0 w-full h-full"
          style={{ transform: 'scaleX(-1)', pointerEvents: 'none' }} />

        {step === 'cal-focused' && (
          <CalOverlay color="#3b82f6" icon="🖥️"
            title="CALIBRAÇÃO 1 / 2"
            instruction="Olhe diretamente para o MONITOR"
            countdown={countdown} />
        )}

        {step === 'cal-distracted' && (
          <CalOverlay color="#f97316" icon="📱"
            title="CALIBRAÇÃO 2 / 2"
            instruction="Olhe para o CELULAR ou para o CHÃO"
            countdown={countdown} />
        )}

        {step === 'detecting' && (
          <div className="absolute bottom-2 left-2 text-xs px-2 py-0.5 rounded-full bg-black/60"
            style={{ color: borderColor }}>● AO VIVO</div>
        )}
        {calibration && step === 'detecting' && (
          <div className="absolute top-2 right-2 text-xs px-1.5 py-0.5 rounded bg-black/60 text-green-400">✓ cal</div>
        )}
      </div>

      {/* Metric panel */}
      {step === 'detecting' && lastResult && (
        <div className="bg-gray-900/80 rounded-xl p-3 border border-white/10 space-y-2">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Score de distração</span>
              <span className="font-bold" style={{ color: scoreColor(lastResult.normScore) }}>
                {Math.round(lastResult.normScore * 100)}%
              </span>
            </div>
            <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(1, lastResult.normScore)) * 100}%`,
                  background: 'linear-gradient(to right, #22c55e, #eab308, #ef4444)',
                }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-gray-500 mb-0.5">Iris</div>
              <div className="font-mono font-bold text-gray-200">{lastResult.irisScore.toFixed(3)}</div>
            </div>
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-gray-500 mb-0.5">Head Pitch</div>
              <div className="font-mono font-bold text-gray-200">{lastResult.headPitch.toFixed(3)}</div>
            </div>
          </div>

          {lastResult.debug.includes('NO-IRIS') && (
            <div className="text-xs text-yellow-500 bg-yellow-900/20 rounded p-2">
              ⚠ Iris tracking indisponível. Detecção por head pitch apenas.
            </div>
          )}
        </div>
      )}

      {step === 'detecting' && active && (
        <button
          onClick={() => setStep('cal-focused')}
          className="w-full text-xs py-1.5 px-3 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors">
          🔄 Recalibrar
        </button>
      )}
    </div>
  );
}

function scoreColor(score: number): string {
  if (score > 0.6) return '#ef4444';
  if (score > 0.35) return '#eab308';
  return '#22c55e';
}

function CalOverlay({ color, icon, title, instruction, countdown }: {
  color: string; icon: string; title: string; instruction: string; countdown: number;
}) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-center p-3">
      <div className="text-3xl mb-1">{icon}</div>
      <div className="text-xs font-bold mb-1" style={{ color }}>{title}</div>
      <div className="text-white text-xs mb-3 leading-tight">{instruction}</div>
      <div className="text-4xl font-mono font-bold" style={{ color }}>{countdown}</div>
    </div>
  );
}
