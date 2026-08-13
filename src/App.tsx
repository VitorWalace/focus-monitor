import { useState, useEffect } from 'react';
import { CameraFeed } from './components/CameraFeed';
import { FocusIndicator } from './components/FocusIndicator';
import { SessionChart } from './components/SessionChart';
import { AlertNotification } from './components/AlertNotification';
import { SessionReport } from './components/SessionReport';
import { Settings } from './components/Settings';
import { useFocusStore } from './store/focusStore';

export default function App() {
  const { sessionActive, startSession, stopSession } = useFocusStore();
  const [modelReady, setModelReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'dashboard' | 'report' | 'settings'>('dashboard');

  useEffect(() => {
    const check = setInterval(() => {
      if ((window as any).FaceMesh) {
        setModelReady(true);
        clearInterval(check);
      }
    }, 300);
    return () => clearInterval(check);
  }, []);

  const handleStart = async () => {
    setLoading(true);
    // small delay for model warmup
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    startSession();
  };

  const handleStop = () => {
    stopSession();
    setTab('report');
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-4 md:p-8">
      <AlertNotification />

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">🎯 Focus Monitor</h1>
          <p className="text-xs text-gray-500 mt-0.5">Monitoramento de foco por câmera</p>
        </div>
        <div className="flex gap-2">
          {!sessionActive ? (
            <button
              onClick={handleStart}
              disabled={!modelReady || loading}
              className="px-5 py-2.5 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold rounded-xl transition-colors text-sm"
            >
              {loading ? '⏳ Carregando...' : !modelReady ? '⏳ Modelo...' : '▶ Iniciar Sessão'}
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-xl transition-colors text-sm"
            >
              ⏹ Parar Sessão
            </button>
          )}
        </div>
      </div>

      {/* Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Camera + Status */}
        <div className="space-y-4">
          <CameraFeed active={sessionActive} />
          <FocusIndicator />
        </div>

        {/* Right: tabs */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs */}
          <div className="flex gap-1 bg-gray-900 p-1 rounded-xl w-fit">
            {(['dashboard', 'report', 'settings'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  tab === t ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {t === 'dashboard' ? '📊 Dashboard' : t === 'report' ? '📋 Relatório' : '⚙️ Config'}
              </button>
            ))}
          </div>

          {tab === 'dashboard' && (
            <div className="space-y-4">
              <SessionChart />
              {/* Live stats bar */}
              {sessionActive && <LiveTimer />}
            </div>
          )}

          {tab === 'report' && <SessionReport />}
          {tab === 'settings' && <Settings />}
        </div>
      </div>
    </div>
  );
}

function LiveTimer() {
  const { sessionStartTime, focusTime, distractedTime } = useFocusStore();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!sessionStartTime) return;
    const interval = setInterval(() => {
      setElapsed(Date.now() - sessionStartTime);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStartTime]);

  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  const total = focusTime + distractedTime;
  const pct = total > 0 ? Math.round((focusTime / total) * 100) : 100;

  return (
    <div className="bg-gray-900 rounded-2xl p-5 border border-white/10">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-400">Sessão em andamento</span>
        <span className="text-2xl font-mono font-bold text-white">{fmt(elapsed)}</span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-3">
        <div
          className="h-3 rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, background: `linear-gradient(to right, #22c55e, #16a34a)` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>🟢 {pct}% focado</span>
        <span>🔴 {100 - pct}% distraído</span>
      </div>
    </div>
  );
}
