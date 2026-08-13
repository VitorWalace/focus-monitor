import type { SessionData } from '../types';

const KEY = 'focus_monitor_sessions';

export function saveSession(session: SessionData) {
  const existing = loadSessions();
  const updated = [session, ...existing].slice(0, 50);
  localStorage.setItem(KEY, JSON.stringify(updated));
}

export function loadSessions(): SessionData[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function exportSession(session: SessionData) {
  const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `session_${new Date(session.startTime).toISOString().slice(0, 19)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
