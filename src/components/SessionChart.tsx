import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useFocusStore } from '../store/focusStore';
import type { FocusState } from '../types';

const STATE_VALUE: Record<FocusState, number> = {
  idle: 0,
  ready: 1,
  focused: 2,
  out: 0.5,
  distracted: -1,
  alert: -2,
};

const STATE_LABEL: Record<number, string> = {
  2: 'Focado',
  1: 'Pronto',
  0: 'Fora',
  '-1': 'Distraído',
  '-2': 'Alerta',
};

interface DataPoint {
  time: string;
  value: number;
  state: string;
}

export function SessionChart() {
  const { currentState, sessionActive } = useFocusStore();
  const [data, setData] = useState<DataPoint[]>([]);

  useEffect(() => {
    if (!sessionActive) { setData([]); return; }

    const interval = setInterval(() => {
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      const value = STATE_VALUE[currentState] ?? 0;

      setData((prev) => {
        const next = [...prev, { time: timeLabel, value, state: currentState }];
        return next.slice(-60); // last 60 samples (~5 min at 5s interval)
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [sessionActive, currentState]);

  const dotColor = (value: number) => {
    if (value >= 2) return '#22c55e';
    if (value >= 1) return '#3b82f6';
    if (value >= 0) return '#6b7280';
    if (value >= -1) return '#eab308';
    return '#ef4444';
  };

  return (
    <div className="bg-gray-900 rounded-2xl p-5 border border-white/10">
      <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">
        Timeline de Foco
      </h3>
      {data.length === 0 ? (
        <div className="h-32 flex items-center justify-center text-gray-600 text-sm">
          Inicie uma sessão para ver o gráfico
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={data}>
            <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#6b7280' }} interval="preserveStartEnd" />
            <YAxis domain={[-2.5, 2.5]} tick={false} width={0} />
            <Tooltip
              contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
              labelStyle={{ color: '#9ca3af', fontSize: 11 }}
              formatter={(v) => [STATE_LABEL[v as number] ?? String(v), 'Estado']}
            />
            <ReferenceLine y={0} stroke="#374151" strokeDasharray="3 3" />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={(props: any) => (
                <circle
                  key={props.key}
                  cx={props.cx}
                  cy={props.cy}
                  r={3}
                  fill={dotColor(props.value)}
                />
              )}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
