import { useEffect, useRef, useCallback } from 'react';
import { useNotifications } from '../contexts/NotificationContext.jsx';

// Default cooldowns (ms)
const DEFAULT_COOLDOWN = 45 * 1000; // 45 seconds between motivational messages

// Message pools
const MESSAGES = {
  working: [
    '🔥 Great focus! Keep going!',
    'Nice flow — you are on a roll! 💪',
    'Keep the momentum — awesome work! ✨'
  ],
  distracted: [
    'Hey, come back! You were doing well 👀',
    "A quick refocus can do wonders — let's try for 5 more minutes!",
    'Small step: close distractions and refocus 🔒'
  ],
  idle: [
    "Let's get back to work 💪",
    'A little progress today goes a long way — start now! 🚀',
    'Quick warm-up: set a 10-minute goal and begin ✍️'
  ],
  streak: [
    "🔥 %s-day streak! You're unstoppable!",
    "🏆 %s-day streak — keep building that habit!",
    "Amazing — %s days in a row! Keep it up!"
  ],
  drowsy: [
    'You look tired 😴 Take a short break',
    "Stretch and breathe — a 5-minute break helps a lot!",
    'Quick walk or water — you deserve a refresh 🌿'
  ],
  pomodoro: [
    '✅ Session complete! Time for a break',
    'Nice work — Pomodoro finished. Rest or reflect 🧠',
    'Great focus — take a short break and recharge ☕'
  ]
};

function pick(messages) {
  const i = Math.floor(Math.random() * messages.length);
  return messages[i];
}

// Hook
// Inputs: currentState, focusScore, idleTime (sec), streak (days), isDrowsy (bool), pomodoroState (optional)
export default function useMotivationEngine({
  currentState,
  focusScore = 0,
  idleTime = 0,
  streak = 0,
  isDrowsy = false,
  pomodoroState = null,
  enabled = true,
  frequency = 'medium' // low/medium/high -> adjusts cooldown
} = {}) {
  const { addNotification } = useNotifications();
  const lastSentRef = useRef(0);
  const lastKeyRef = useRef('');
  const notifiedStreaksRef = useRef({});

  const cooldown = (() => {
    if (frequency === 'low') return 60 * 1000;
    if (frequency === 'high') return 20 * 1000;
    return DEFAULT_COOLDOWN;
  })();

  const canSend = useCallback(() => {
    const now = Date.now();
    return enabled && (now - lastSentRef.current) >= cooldown;
  }, [cooldown, enabled]);

  const sendMotivation = useCallback((message, meta = {}) => {
    if (!canSend()) return false;
    const payload = { type: 'motivation', message };
    try {
      addNotification(payload);
    } catch (e) {
      // fallback: console
      console.info('Motivation:', message);
    }
    lastSentRef.current = Date.now();
    lastKeyRef.current = meta.key || message;
    return true;
  }, [addNotification, canSend]);

  // Effect: triggers based on state changes
  useEffect(() => {
    if (!enabled) return;

    // Don't spam same message key
    const now = Date.now();

    // WORKING continuous: encourage after 10-15 minutes
    if (currentState === 'WORKING' && focusScore >= 0) {
      // use idleTime as inverse; better to wait for workTime but easy approach: require focusScore high and not recently sent
      // We'll trigger when focusScore high and time since lastSent > cooldown and a minimum work duration simulated by focusScore/time heuristics.
      if (focusScore >= 80 && canSend()) {
        const msg = pick(MESSAGES.working);
        sendMotivation(msg, { key: 'working_high' });
        return;
      }
      if (focusScore >= 60 && canSend()) {
        const msg = pick(MESSAGES.working);
        sendMotivation(msg, { key: 'working_medium' });
        return;
      }
    }

    // DISTRACTED for too long (20-30s)
    if (currentState === 'DISTRACTED') {
      if (idleTime >= 20 && idleTime <= 120 && canSend()) {
        const msg = pick(MESSAGES.distracted);
        sendMotivation(msg, { key: 'distracted' });
        return;
      }
    }

    // IDLE reminders after 60-120s
    if (currentState === 'IDLE') {
      if (idleTime >= 60 && idleTime <= 5 * 60 && canSend()) {
        const msg = pick(MESSAGES.idle);
        sendMotivation(msg, { key: 'idle' });
        return;
      }
    }

    // Drowsy
    if (isDrowsy && canSend()) {
      const base = pick(MESSAGES.drowsy);
      sendMotivation(base, { key: 'drowsy' });
      return;
    }

    // Pomodoro completion: listen to pomodoroState?.event === 'COMPLETE' or window event
    if (pomodoroState && pomodoroState.event === 'COMPLETE' && canSend()) {
      const msg = pick(MESSAGES.pomodoro);
      sendMotivation(msg, { key: 'pomodoro_complete' });
      return;
    }

    // Streaks: when streak increased, show reward (only once per streak value)
    if (streak && !notifiedStreaksRef.current[streak] && canSend()) {
      const template = pick(MESSAGES.streak);
      const message = template.replace('%s', String(streak));
      sendMotivation(message, { key: `streak_${streak}` });
      notifiedStreaksRef.current[streak] = true;
      try { localStorage.setItem('notifiedStreaks', JSON.stringify(notifiedStreaksRef.current)); } catch (e) {}
      return;
    }

    // Also listen for window-level pomodoro-complete events (legacy support)
    // handled below in event listener
  }, [currentState, focusScore, idleTime, streak, isDrowsy, pomodoroState, canSend, sendMotivation, enabled]);

  // Listen for global events (pomodoro-complete)
  useEffect(() => {
    const onPomComplete = (e) => {
      if (!enabled) return;
      if (!canSend()) return;
      const msg = pick(MESSAGES.pomodoro);
      sendMotivation(msg, { key: 'pomodoro_complete_ev' });
    };
    window.addEventListener('pomodoro-complete', onPomComplete);
    return () => window.removeEventListener('pomodoro-complete', onPomComplete);
  }, [enabled, canSend, sendMotivation]);

  // load notified streaks
  useEffect(() => {
    try {
      const raw = localStorage.getItem('notifiedStreaks');
      if (raw) notifiedStreaksRef.current = JSON.parse(raw) || {};
    } catch (e) {}
  }, []);

  // Expose trigger function
  const triggerMotivation = useCallback((message) => {
    return sendMotivation(message, { key: `manual_${message}` });
  }, [sendMotivation]);

  return { triggerMotivation };
}
