import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useFocusStore } from '../store/focusStore';
import { exportSession } from '../utils/storage';
import type { SessionData } from '../types';

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function focusScore(session: SessionData) {
  const total = session.focusTime + session.distractedTime;
  if (total === 0) return 0;
  return Math.round((session.focusTime / total) * 100);
}

export function SessionReport() {
  const { sessions } = useFocusStore();

  if (sessions.length === 0) {
    return (
      <div className="bg-gray-900 rounded-2xl p-6 border border-white/10">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
          Histórico de Sessões
        </h3>
        <div className="text-center text-gray-600 py-8 text-sm">
          Nenhuma sessão registrada ainda. Inicie e finalize uma sessão para ver o relatório.
        </div>
      </div>
    );
  }

  const latest = sessions[0];
  const score = focusScore(latest);

  const pieData = [
    { name: 'Foco', value: latest.focusTime, color: '#22c55e' },
    { name: 'Distração', value: latest.distractedTime, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  return (
    <div className="bg-gray-900 rounded-2xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">
          Última Sessão
        </h3>
        <button
          onClick={() => exportSession(latest)}
          className="text-xs px-3 py-1.5 bg-blue-800/50 hover:bg-blue-700/50 text-blue-300 rounded-lg transition-colors"
        >
          💾 Exportar JSON
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-5">
        <div className="bg-black/30 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-white">{score}%</div>
          <div className="text-xs text-gray-400 mt-1">Score de Foco</div>
        </div>
        <div className="bg-black/30 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-white">{latest.distractionCount}x</div>
          <div className="text-xs text-gray-400 mt-1">Distrações</div>
        </div>
        <div className="bg-black/30 rounded-xl p-4 text-center">
          <div className="text-lg font-bold text-green-400">{fmt(latest.focusTime)}</div>
          <div className="text-xs text-gray-400 mt-1">Tempo Focado</div>
        </div>
        <div className="bg-black/30 rounded-xl p-4 text-center">
          <div className="text-lg font-bold text-red-400">{fmt(latest.distractedTime)}</div>
          <div className="text-xs text-gray-400 mt-1">Tempo Distraído</div>
        </div>
      </div>

      {pieData.length > 0 && (
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={60} label={({ name, percent }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
              {pieData.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              formatter={(v) => [fmt(v as number), '']}
            />
          </PieChart>
        </ResponsiveContainer>
      )}

      {sessions.length > 1 && (
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="text-xs text-gray-500 mb-2">Sessões anteriores</div>
          <div className="space-y-2">
            {sessions.slice(1, 4).map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs">
                <span className="text-gray-500">{new Date(s.startTime).toLocaleDateString('pt-BR')} {new Date(s.startTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="text-gray-400">{fmt(s.focusTime + s.distractedTime)} total</span>
                <span className="font-medium" style={{ color: focusScore(s) >= 70 ? '#22c55e' : '#ef4444' }}>
                  {focusScore(s)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
