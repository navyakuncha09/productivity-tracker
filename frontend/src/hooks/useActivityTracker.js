import { useState, useEffect, useCallback, useRef } from 'react';

const IDLE_THRESHOLD = 30 * 1000;

const useActivityTracker = (isTracking) => {
  const lastActiveRef = useRef(Date.now());
  const prevTimeRef = useRef(Date.now());

  const [workTime, setWorkTime] = useState(0);
  const [idleTime, setIdleTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [currentState, setCurrentState] = useState('IDLE');
  const [inactiveTime, setInactiveTime] = useState(0);

  // ✅ Activity update
  const updateActivity = useCallback(() => {
    lastActiveRef.current = Date.now();
    console.log("Activity detected");
  }, []);

  // ✅ Status update
  const updateStatus = useCallback((faceDetected) => {
    const now = Date.now();
    const timeSinceActivity = now - lastActiveRef.current;
    const delta = Math.max(1, (now - prevTimeRef.current) / 1000);
    prevTimeRef.current = now;

    setTotalTime(t => t + delta);
    setInactiveTime(Math.floor(timeSinceActivity / 1000));

    const isActive = timeSinceActivity < IDLE_THRESHOLD;

    let newState = 'IDLE';

    if (faceDetected && isActive) {
      newState = 'WORKING';
      setWorkTime(w => w + delta);
    } else if (faceDetected && !isActive) {
      newState = 'DISTRACTED';
      setIdleTime(i => i + delta);
    } else {
      newState = 'IDLE';
      setIdleTime(i => i + delta);
    }

    console.log("STATE:", newState);

    setCurrentState(newState);
    return newState;
  }, []);

  // ✅ Add listeners ONLY when tracking
  useEffect(() => {
    if (!isTracking) return;

    const handleActivity = () => {
      lastActiveRef.current = Date.now();
      console.log("Activity detected");
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('scroll', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, [isTracking]);

  return {
    workTime,
    idleTime,
    totalTime,
    currentState,
    inactiveTime,
    updateStatus,
    updateActivity
  };
};

export default useActivityTracker;