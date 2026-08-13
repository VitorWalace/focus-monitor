import { useFocusStore } from '../store/focusStore';

export function Settings() {
  const { distractionThreshold, alertVolume, setDistractionThreshold, setAlertVolume, sessionActive } = useFocusStore();

  return (
    <div className="bg-gray-900 rounded-2xl p-5 border border-white/10">
      <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
        Configurações
      </h3>
      <div className="space-y-4">
        <div>
          <label className="text-xs text-gray-400 block mb-1">
            Tempo pra alertar: <span className="text-white font-medium">{distractionThreshold / 1000}s</span>
          </label>
          <input
            type="range" min={5000} max={30000} step={1000}
            value={distractionThreshold}
            disabled={sessionActive}
            onChange={(e) => setDistractionThreshold(Number(e.target.value))}
            className="w-full accent-blue-500 disabled:opacity-50"
          />
          <div className="flex justify-between text-xs text-gray-600 mt-1">
            <span>5s</span><span>30s</span>
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-400 block mb-1">
            Volume do alerta: <span className="text-white font-medium">{Math.round(alertVolume * 100)}%</span>
          </label>
          <input
            type="range" min={0} max={1} step={0.05}
            value={alertVolume}
            onChange={(e) => setAlertVolume(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
        </div>
        <div className="text-xs text-gray-500 bg-black/30 rounded-lg p-3">
          🔒 Câmera processada <strong className="text-gray-400">localmente no browser</strong>. Nenhum dado é enviado para servidores.
        </div>
      </div>
    </div>
  );
}
