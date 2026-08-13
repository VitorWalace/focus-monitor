import { useEffect, useRef } from 'react';
import { useFocusStore } from '../store/focusStore';
import { useAudio } from '../hooks/useAudio';

export function AlertNotification() {
  const { showAlert, alertMessage, dismissAlert, alertVolume } = useFocusStore();
  const { playAlert } = useAudio();
  const played = useRef(false);

  useEffect(() => {
    if (showAlert && !played.current) {
      played.current = true;
      playAlert(alertVolume);
    }
    if (!showAlert) {
      played.current = false;
    }
  }, [showAlert, playAlert, alertVolume]);

  if (!showAlert) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="shake bg-gray-900 border-2 border-red-500 rounded-2xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl"
        style={{ boxShadow: '0 0 40px #ef444466' }}>
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-2xl font-bold text-red-400 mb-2">STOP PROCRASTINATING</h2>
        <p className="text-gray-300 mb-6 text-lg">{alertMessage}</p>
        <button
          onClick={dismissAlert}
          className="w-full py-3 px-6 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-colors text-lg"
        >
          ✅ Voltei ao Foco!
        </button>
      </div>
    </div>
  );
}
