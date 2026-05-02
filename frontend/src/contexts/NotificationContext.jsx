import { createContext, useContext, useState, useEffect, useRef } from 'react';

// Notification shape
const NotificationShape = {
  id: '',
  type: '',
  message: '',
  timestamp: 0
};

const NotificationContextDefault = {
  notifications: [],
  unreadCount: 0,
  markAllRead: () => {},
  addNotification: (n) => {},
  deleteNotification: (id) => {},
  markRead: (id) => {},
  quietHours: { start: '22:00', end: '07:00' },
  setQuietHours: (q) => {},
  openCenter: false,
  setOpenCenter: (v) => {}
};


const NotificationContext = createContext(NotificationContextDefault);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [openCenter, setOpenCenter] = useState(false);

  // dedupe map to reduce repeated toasts: { key: { count, last } }
  const dedupeRef = useRef({});

  useEffect(() => {
    // Load from localStorage
    const saved = localStorage.getItem('studyNotifications');
    if (saved) {
      const parsed = JSON.parse(saved);
      setNotifications(parsed.notifications || []);
      setUnreadCount(parsed.unreadCount || 0);
    }
    // load quiet hours
    const q = localStorage.getItem('quietHours');
    if (q) {
      try {
        const parsed = JSON.parse(q);
        if (parsed && parsed.start && parsed.end) saveQuietHours(parsed);
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    // Save to localStorage
    localStorage.setItem('studyNotifications', JSON.stringify({ notifications, unreadCount }));
  }, [notifications, unreadCount]);

  // quiet hours state
  const [quietHoursState, setQuietHoursState] = useState({ start: '22:00', end: '07:00' });
  const saveQuietHours = (q) => {
    setQuietHoursState(q);
    localStorage.setItem('quietHours', JSON.stringify(q));
  };

  const addNotification = (payload) => {
    // payload can be { type, message }
    const id = Date.now().toString() + Math.random().toString(36).slice(2,6);
    const notification = { id, type: payload.type || 'info', message: payload.message || '', timestamp: Date.now(), read: false };

    // dedupe logic: reduce toast frequency for repeated messages
    try {
      const key = `${notification.type}::${notification.message}`;
      const now = Date.now();
      const entry = dedupeRef.current[key] || { count: 0, last: 0 };
      // reset count if last > 10 minutes
      if (now - entry.last > 10 * 60 * 1000) entry.count = 0;
      entry.count += 1;
      entry.last = now;
      dedupeRef.current[key] = entry;
      // if repeated more than 2 times within window, mark suppressedToast
      if (entry.count > 2) notification.suppressedToast = true;
    } catch (e) {}

    setNotifications(prev => [notification, ...prev.slice(0, 49)]); // keep 50
    setUnreadCount(prev => prev + 1);
    return notification;
  };

  const deleteNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const markRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markAllRead,
      addNotification,
      deleteNotification,
      markRead,
      quietHours: quietHoursState,
      setQuietHours: saveQuietHours,
      openCenter,
      setOpenCenter
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

