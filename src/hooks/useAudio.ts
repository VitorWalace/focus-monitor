import { useRef, useCallback } from 'react';

export function useAudio() {
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return ctxRef.current;
  }, []);

  const playBeep = useCallback((frequency = 880, duration = 400, volume = 0.5) => {
    try {
      const ctx = getCtx();
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration / 1000);
    } catch (e) {
      console.warn('Audio error:', e);
    }
  }, [getCtx]);

  const playAlert = useCallback((volume = 0.5) => {
    playBeep(880, 200, volume);
    setTimeout(() => playBeep(660, 200, volume), 250);
    setTimeout(() => playBeep(880, 400, volume), 500);
  }, [playBeep]);

  return { playAlert, playBeep };
}
