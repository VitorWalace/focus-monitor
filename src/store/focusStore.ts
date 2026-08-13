import { create } from 'zustand';
import type { FocusStore, FocusState, TimelineEntry, SessionData } from '../types';
import { saveSession, loadSessions } from '../utils/storage';

const MOTIVATIONAL = [
  'Ei! Volte ao foco! 💪',
  'Você pode! Sem distrações! 🎯',
  'O celular pode esperar. Seu futuro não! 🚀',
  'Foco é a chave do sucesso! 🔑',
  'Você estava indo tão bem! Continue! ⚡',
  'Cada segundo conta. Foca! 🔥',
  'Desliga o celular e vai estudar! 📚',
];

export const useFocusStore = create<FocusStore>((set, get) => ({
  sessionActive: false,
  sessionStartTime: null,
  currentState: 'idle',
  focusTime: 0,
  distractedTime: 0,
  distractionCount: 0,
  timeline: [],
  lastStateChange: 0,
  distractionStart: null,
  alertTriggered: false,
  showAlert: false,
  alertMessage: '',
  sessions: loadSessions(),

  distractionThreshold: 10000,
  alertVolume: 0.5,

  startSession: () => {
    const now = Date.now();
    set({
      sessionActive: true,
      sessionStartTime: now,
      currentState: 'ready',
      focusTime: 0,
      distractedTime: 0,
      distractionCount: 0,
      timeline: [],
      lastStateChange: now,
      distractionStart: null,
      alertTriggered: false,
      showAlert: false,
    });
  },

  stopSession: () => {
    const state = get();
    if (!state.sessionStartTime) return;

    const now = Date.now();
    const session: SessionData = {
      id: String(now),
      startTime: state.sessionStartTime,
      endTime: now,
      focusTime: state.focusTime,
      distractedTime: state.distractedTime,
      distractionCount: state.distractionCount,
      timeline: state.timeline,
    };

    saveSession(session);
    set((s) => ({
      sessionActive: false,
      currentState: 'idle',
      sessions: [session, ...s.sessions],
    }));
  },

  updateState: (newState: FocusState) => {
    const state = get();
    if (!state.sessionActive) return;

    const now = Date.now();
    const prev = state.currentState;
    if (prev === newState) {
      // accumulate time
      const elapsed = now - state.lastStateChange;
      if (prev === 'focused') {
        set({ focusTime: state.focusTime + elapsed, lastStateChange: now });
      } else if (prev === 'distracted' || prev === 'alert') {
        // check alert threshold
        const { distractionStart, alertTriggered, distractionThreshold } = state;
        const ds = distractionStart ?? now;
        const distDuration = now - ds;

        if (distDuration >= distractionThreshold && !alertTriggered) {
          const msg = MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)];
          set({
            currentState: 'alert',
            alertTriggered: true,
            showAlert: true,
            alertMessage: msg,
            distractedTime: state.distractedTime + elapsed,
            lastStateChange: now,
          });
          return;
        }
        set({ distractedTime: state.distractedTime + elapsed, lastStateChange: now });
      }
      return;
    }

    // state changed
    const elapsed = now - state.lastStateChange;
    let focusTime = state.focusTime;
    let distractedTime = state.distractedTime;
    let distractionCount = state.distractionCount;
    let distractionStart = state.distractionStart;
    let alertTriggered = state.alertTriggered;

    if (prev === 'focused') focusTime += elapsed;
    if (prev === 'distracted' || prev === 'alert') distractedTime += elapsed;

    if ((newState === 'distracted') && prev !== 'distracted' && prev !== 'alert') {
      distractionStart = now;
      alertTriggered = false;
      distractionCount += 1;
    }

    if (newState === 'focused') {
      distractionStart = null;
      alertTriggered = false;
    }

    const entry: TimelineEntry = { timestamp: now, state: prev, duration: elapsed };

    set({
      currentState: newState,
      lastStateChange: now,
      focusTime,
      distractedTime,
      distractionCount,
      distractionStart,
      alertTriggered,
      timeline: [...state.timeline, entry],
    });
  },

  dismissAlert: () => set({ showAlert: false }),

  setDistractionThreshold: (ms) => set({ distractionThreshold: ms }),
  setAlertVolume: (v) => set({ alertVolume: v }),
}));
