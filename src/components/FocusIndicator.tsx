import { useFocusStore } from '../store/focusStore';

const STATE_INFO = {
  idle:       { emoji: '⚫', label: 'INATIVO',    color: '#6b7280', bg: 'bg-gray-800' },
  ready:      { emoji: '🔵', label: 'PRONTO',     color: '#3b82f6', bg: 'bg-blue-900/40' },
  focused:    { emoji: '🟢', label: 'FOCADO',     color: '#22c55e', bg: 'bg-green-900/40' },
  distracted: { emoji: '🟡', label: 'DISTRAÍDO',  color: '#eab308', bg: 'bg-yellow-900/40' },
  alert:      { emoji: '🔴', label: 'ALERTA!',    color: '#ef4444', bg: 'bg-red-900/40' },
  out:        { emoji: '⚫', label: 'FORA',        color: '#6b7280', bg: 'bg-gray-800' },
};

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export function FocusIndicator() {
  const { currentState, focusTime, distractedTime, distractionCount, sessionActive } = useFocusStore();
  const info = STATE_INFO[currentState] ?? STATE_INFO.idle;

  return (
    <div className={`rounded-2xl p-6 ${info.bg} border border-white/10`}>
      <div className="flex items-center gap-4 mb-4">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-4xl pulse-glow"
          style={{ border: `3px solid ${info.color}`, color: info.color }}
        >
          {info.emoji}
        </div>
        <div>
          <div className="text-sm text-gray-400 uppercase tracking-wider">Status</div>
          <div className="text-3xl font-bold" style={{ color: info.color }}>
            {info.label}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Foco" value={sessionActive ? fmt(focusTime) : '—'} color="#22c55e" />
        <Stat label="Distração" value={sessionActive ? fmt(distractedTime) : '—'} color="#ef4444" />
        <Stat label="Interrupções" value={sessionActive ? String(distractionCount) : '—'} color="#eab308" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-black/30 rounded-xl p-3 text-center">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className="text-lg font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
