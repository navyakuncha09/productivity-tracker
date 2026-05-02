import { useState, useEffect, useRef, useCallback } from 'react';

// Simple AI Pomodoro hook
// - phase: 'WORK' | 'BREAK'
// - timeLeft: seconds
// - isRunning: boolean
// Accepts external currentState signal to adapt behavior

const WORK_SEC = 25 * 60; // 25 minutes
const BREAK_SEC = 5 * 60; // 5 minutes

const formatMMSS = (s) => {
  const mm = Math.floor(s / 60).toString().padStart(2, '0');
  const ss = Math.floor(s % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
};

const usePomodoro = ({ currentState = 'WORKING' } = {}) => {
  const [phase, setPhase] = useState('WORK');
  const [timeLeft, setTimeLeft] = useState(WORK_SEC);
  const [isRunning, setIsRunning] = useState(false);

  const intervalRef = useRef(null);

  // Clears interval safely
  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Start timer
  const startPomodoro = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
  }, [isRunning]);

  const stopPomodoro = useCallback(() => {
    setIsRunning(false);
    clearTimer();
  }, [clearTimer]);

  const resetPomodoro = useCallback(() => {
    clearTimer();
    setIsRunning(false);
    setPhase('WORK');
    setTimeLeft(WORK_SEC);
  }, [clearTimer]);

  // Main ticking effect
  useEffect(() => {
    // ensure timer cleared first
    clearTimer();

    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        // Behavior modifications based on external currentState
        // If IDLE -> pause (do not decrease)
        if (currentState === 'IDLE') {
          return prev;
        }

        // If DROWSY -> immediate switch to BREAK
        if (currentState === 'DROWSY' && phase === 'WORK') {
          // trigger phase switch by setting 0 (handled by effect below)
          return 0;
        }

        // If DISTRACTED -> reduce faster (2 seconds per tick)
        if (currentState === 'DISTRACTED') {
          return Math.max(0, prev - 2);
        }

        // Normal running
        return Math.max(0, prev - 1);
      });
    }, 1000);

    return () => clearTimer();
  }, [isRunning, currentState, phase, clearTimer]);

  // React to reaching zero to flip phase
  useEffect(() => {
    if (timeLeft > 0) return;

    // flip phase
    if (phase === 'WORK') {
      setPhase('BREAK');
      setTimeLeft(BREAK_SEC);
      // small notification via console (UI component can show alerts)
      console.info('Pomodoro: Break Time!');
      try { window.dispatchEvent(new CustomEvent('pomodoro-complete', { detail: { phase: 'WORK', timestamp: Date.now() } })); } catch (e) {}
    } else {
      setPhase('WORK');
      setTimeLeft(WORK_SEC);
      console.info('Pomodoro: Back to Work!');
    }
  }, [timeLeft, phase]);

  // cleanup on unmount
  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return {
    phase,
    timeLeft,
    formatted: formatMMSS(timeLeft),
    isRunning,
    startPomodoro,
    stopPomodoro,
    resetPomodoro
  };
};

export default usePomodoro;
