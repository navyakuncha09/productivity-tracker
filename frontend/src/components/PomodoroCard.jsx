import React, { useEffect } from 'react';
import usePomodoro from '../hooks/usePomodoro.js';
import { useNotifications } from '../contexts/NotificationContext.jsx';

// PomodoroCard: simple UI that displays the AI Pomodoro timer and controls
const PomodoroCard = ({ currentState = 'WORKING' }) => {
  const { phase, timeLeft, formatted, isRunning, startPomodoro, stopPomodoro, resetPomodoro } = usePomodoro({ currentState });
  const { addNotification } = useNotifications();

  // Optionally show alerts on phase change using console (UI messages handled here)
  useEffect(() => {
    // when phase changes, notify user
    if (phase === 'BREAK') {
      addNotification({ type: 'info', message: '☕ Break time! Take a short rest.' });
    } else if (phase === 'WORK') {
      addNotification({ type: 'success', message: '💪 Back to work — focus for this interval!' });
    }
  }, [phase]);

  const progress = (() => {
    const total = phase === 'WORK' ? 25 * 60 : 5 * 60;
    return Math.round(((total - timeLeft) / total) * 100) || 0;
  })();

  return (
    <div className="p-4 bg-white rounded-lg shadow-sm w-full max-w-md">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm text-gray-500">AI Pomodoro</div>
          <div className="font-bold">Mode: Adaptive</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-500">Phase</div>
          <div className="font-bold text-lg">{phase}</div>
        </div>
      </div>

      <div className="text-center mb-3">
        <div className="text-4xl font-mono">{formatted}</div>
        <div className="text-xs text-gray-500 mt-1">{isRunning ? 'Running' : 'Paused'}</div>
      </div>

      <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div className="h-3 bg-emerald-400" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
      </div>

      <div className="flex items-center gap-2">
        {!isRunning ? (
          <button onClick={startPomodoro} className="px-3 py-1 bg-blue-600 text-white rounded">Start</button>
        ) : (
          <button onClick={stopPomodoro} className="px-3 py-1 bg-yellow-400 text-black rounded">Pause</button>
        )}

        <button onClick={() => { stopPomodoro(); resetPomodoro(); }} className="px-3 py-1 border rounded">Reset</button>

        <div className="ml-auto text-xs text-gray-500">Adapted by AI</div>
      </div>
    </div>
  );
};

export default PomodoroCard;
