import { useEffect, useState } from 'react';
import { useNotifications } from '../contexts/NotificationContext.jsx';

const isNowQuiet = (quietHours) => {
  if (!quietHours) return false;
  const pad = (n) => n.toString().padStart(2, '0');
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const [sH, sM] = quietHours.start.split(':').map(Number);
  const [eH, eM] = quietHours.end.split(':').map(Number);
  const startMin = sH * 60 + sM;
  const endMin = eH * 60 + eM;
  if (startMin <= endMin) {
    return curMin >= startMin && curMin < endMin;
  } else {
    // overnight
    return curMin >= startMin || curMin < endMin;
  }
};

const Toasts = () => {
  const { notifications, markRead, quietHours } = useNotifications();
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const quiet = isNowQuiet(quietHours);
    const newOnes = notifications.filter(n => !n.read && !n.suppressedToast && !toasts.find(t => t.id === n.id));
    if (quiet) return; // don't show toasts during quiet hours
    if (newOnes.length === 0) return;
    // show up to 3
    const show = newOnes.slice(0, 3);
    setToasts(prev => [...prev, ...show]);
    show.forEach(n => {
      // auto-dismiss after 4s
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== n.id));
        try { markRead(n.id); } catch (e) {}
      }, 4000);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifications]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-6 right-6 z-60 flex flex-col items-end space-y-3">
      {toasts.map(t => (
        <div key={t.id} className="max-w-sm w-full bg-white border border-gray-200 rounded-xl shadow-lg p-3 flex items-start space-x-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold">
            {t.type === 'drowsy' ? '😴' : '🔔'}
          </div>
          <div className="flex-1">
            <div className="font-semibold text-sm text-gray-900">{t.message}</div>
            <div className="text-xs text-gray-500 mt-1">{new Date(t.timestamp).toLocaleTimeString()}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Toasts;
