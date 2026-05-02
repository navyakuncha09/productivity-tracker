import { useState, useEffect, useCallback, useRef } from 'react';
import useActivityTracker from './useActivityTracker.js';
import useFaceDetection from './useFaceDetection.js';
import useMotivationEngine from './useMotivationEngine.js';

const IDLE_THRESHOLD = 30 * 1000;
const ALERT_TIMEOUT = 5000;
const EAR_THRESHOLD = 0.25;
const DROWSY_FRAMES_THRESHOLD = 120;
const FACE_SMOOTHING_MS = 2500; // consider face present if seen within last 2.5s

const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

const calculateEAR = (landmarks, eyeIndices) => {
  const verticalDist1 = Math.hypot(
    landmarks[eyeIndices[1]].x - landmarks[eyeIndices[5]].x,
    landmarks[eyeIndices[1]].y - landmarks[eyeIndices[5]].y
  );
  const verticalDist2 = Math.hypot(
    landmarks[eyeIndices[2]].x - landmarks[eyeIndices[4]].x,
    landmarks[eyeIndices[2]].y - landmarks[eyeIndices[4]].y
  );
  const horizontalDist = Math.hypot(
    landmarks[eyeIndices[0]].x - landmarks[eyeIndices[3]].x,
    landmarks[eyeIndices[0]].y - landmarks[eyeIndices[3]].y
  );
  return (verticalDist1 + verticalDist2) / (2 * horizontalDist);
};

const useProductivityMonitor = () => {
  const lastFaceRef = useRef(Date.now());
  const activityTracker = useActivityTracker(); // integrate
  const { faceDetected: faceDetectedFromHook, videoRef: faceVideoRef, toggleCamera: toggleFaceCam } = useFaceDetection();
  
// videoRef delegated to useFaceDetection
  
  const lastActiveRef = useRef(Date.now());
  const workTimeRef = useRef(0);
  const readingTimeRef = useRef(0);
  const totalTimeRef = useRef(0);
  const idleTimeRef = useRef(0);
  // Smoothing and derived face presence (primary from MediaPipe FaceLandmarker)
  const consecutiveNoFaceRef = useRef(0);
  const consecutiveHitsRef = useRef(0);
  const derivedFacePresentRef = useRef(false);

  const [workTime, setWorkTime] = useState(0);
  const [idleTime, setIdleTime] = useState(0);
  const [readingTime, setReadingTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [status, setStatus] = useState('IDLE');
  // Use activity tracker state as primary
  const [currentState, setCurrentState] = useState('IDLE');
  // studyMode: 'ONLINE' (default) or 'OFFLINE'
  const [studyMode, setStudyMode] = useState('ONLINE');
  const [focusScore, setFocusScore] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [distractionCount, setDistractionCount] = useState(0);
  const [isTracking, setIsTracking] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  // Use from useFaceDetection hook
  const faceDetected = faceDetectedFromHook;
  const [isDrowsy, setIsDrowsy] = useState(false);
  const [drowsyTime, setDrowsyTime] = useState(0);
  const [earValue, setEarValue] = useState(0);
  const [inactiveTime, setInactiveTime] = useState(0);
  const [msSinceActivityState, setMsSinceActivityState] = useState(0);
  const [msSinceLastFaceState, setMsSinceLastFaceState] = useState(Infinity);
  const [videoReadyState, setVideoReadyState] = useState(-1);
  const [detectionConsecState, setDetectionConsecState] = useState(0);

  // Pomodoro event state (listen to global events dispatched by Pomodoro UI or Tasks)
  const [pomodoroState, setPomodoroState] = useState(null);

  // Streak (optional): load from localStorage if present
  const [streak, setStreak] = useState(() => {
    try { return parseInt(localStorage.getItem('study_streak') || '0', 10) || 0; } catch (e) { return 0; }
  });

  // Hook: motivation engine - observes currentState, focusScore, idleTime, streak, drowsiness, and pomodoro events
  useMotivationEngine({ currentState, focusScore, idleTime, streak, isDrowsy, pomodoroState, enabled: true, frequency: 'medium' });

  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const rafRef = useRef(null);
  const prevTimeRef = useRef(Date.now());
  const closedFramesRef = useRef(0);
  const canvasRef = useRef(null);
  const detectionConsecutiveRef = useRef(0);

  // ✅ Activity detection (fixed)
  const updateActivity = useCallback(() => {
    lastActiveRef.current = Date.now();
    console.log('Activity detected');
  }, []);

  // ✅ Face + Drowsiness detection loop
const offlineFaceDetect = useCallback(() => {
    const isVisible = !document.hidden;
    // Offline reading: assume "face present" if tab visible (reading proxy, no activity needed)
    const offlineDetected = isVisible;
    console.log('Offline detect:', offlineDetected, 'visible:', isVisible);
    return offlineDetected;
  }, []);

  const processFrame = useCallback(async () => {
    // RequestAnimationFrame-driven detection loop.
    if (!faceVideoRef?.current || faceVideoRef.current.readyState < 2) {
      try { setVideoReadyState(faceVideoRef?.current ? faceVideoRef.current.readyState : -1); } catch (e) {}
      rafRef.current = requestAnimationFrame(processFrame);
      return;
    }

    let detectedThisFrame = false;

    // PRIMARY: MediaPipe FaceLandmarker results only control face presence.
    if (aiEnabled && window.FaceLandmarker && typeof window.FaceLandmarker.detectForVideo === 'function') {
      try {
        const results = await window.FaceLandmarker.detectForVideo(faceVideoRef.current, performance.now());
        if (results && results.faceLandmarks && results.faceLandmarks.length > 0) {
          detectedThisFrame = true;
          // compute EAR and drowsiness as before
          try {
            const landmarks = results.faceLandmarks[0];
            const leftEAR = calculateEAR(landmarks, LEFT_EYE);
            const rightEAR = calculateEAR(landmarks, RIGHT_EYE);
            const avgEAR = (leftEAR + rightEAR) / 2;
            setEarValue(avgEAR);

            console.log(`👁️ EAR avg: ${avgEAR.toFixed(3)}, left: ${leftEAR.toFixed(3)}, right: ${rightEAR.toFixed(3)}`);

            if (avgEAR < EAR_THRESHOLD) {
              closedFramesRef.current++;
              if (closedFramesRef.current >= DROWSY_FRAMES_THRESHOLD) {
                setIsDrowsy(true);
                setDrowsyTime(prev => prev + 0.033);
                console.log('😴 Drowsy state entered — closedFrames:', closedFramesRef.current);
              }
            } else {
              closedFramesRef.current = 0;
              setIsDrowsy(false);
              console.log('🙂 Eyes open — reset closedFrames');
            }
          } catch (e) {
            console.warn('Drowsiness processing error:', e);
          }
        }
      } catch (e) {
        console.warn('FaceLandmarker.detectForVideo error:', e);
      }
    }

    // SECONDARY (weak): native FaceDetector only if MediaPipe is not available.
    // We do NOT use this as the primary signal and it will not reset the MediaPipe smoothing state.
    if (!detectedThisFrame && !window.FaceLandmarker && faceVideoRef.current && window.FaceDetector) {
      try {
        const det = new window.FaceDetector();
        const faces = await det.detect(faceVideoRef.current);
        if (faces && faces.length > 0) {
          // weak positive; increment a lightweight counter for UI, but do not mark as strong positive
          detectionConsecutiveRef.current = Math.min(10, detectionConsecutiveRef.current + 1);
        }
      } catch (e) {
        // ignore
      }
    }

    // Smoothing: immediate true on hit, require 2 consecutive misses to declare absent
    if (detectedThisFrame) {
      consecutiveNoFaceRef.current = 0;
      consecutiveHitsRef.current = Math.min(10, consecutiveHitsRef.current + 1);
      derivedFacePresentRef.current = true;
      lastFaceRef.current = Date.now();
    } else {
      consecutiveHitsRef.current = 0;
      consecutiveNoFaceRef.current = Math.min(10, consecutiveNoFaceRef.current + 1);
      if (consecutiveNoFaceRef.current >= 2) {
        derivedFacePresentRef.current = false;
      }
    }

    // update UI debug counter
    detectionConsecutiveRef.current = consecutiveHitsRef.current;
    try { setDetectionConsecState(detectionConsecutiveRef.current); } catch (e) {}

    rafRef.current = requestAnimationFrame(processFrame);
  }, [aiEnabled]);

  // Always-on offline detection loop
  useEffect(() => {
    let offlineInterval = null;
    if (isTracking && studyMode === 'OFFLINE') {
      console.log('Offline interval started');
      offlineInterval = setInterval(() => {
        const detected = offlineFaceDetect();
        console.log('Offline interval tick, detected:', detected);
        if (detected) {
          // Offline detection should not overwrite camera-based lastFaceRef.
          // We keep offline detection informational only; face presence decisions
          // are driven by MediaPipe landmarker (per requirements).
          console.log('Offline face detected (informational)');
        }
      }, 200); // faster for responsive
    }
    return () => {
      if (offlineInterval) clearInterval(offlineInterval);
    };
  }, [isTracking, studyMode, offlineFaceDetect]);

  // start/stop processing loop when AI monitor is enabled (ensure video plays)
  useEffect(() => {
    if (!aiEnabled) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // Face state managed by useFaceDetection hook - no manual set needed
      detectionConsecutiveRef.current = 0;
      // keep lastFaceRef for offline mode
      return;
    }

  const startLoop = () => {
    try {
      if (faceVideoRef?.current && typeof faceVideoRef.current.play === 'function') {
        faceVideoRef.current.play().catch(() => {});
      }
    } catch (e) {}

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(processFrame);
    };

    startLoop();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [aiEnabled, processFrame]);

  // ✅ Status logic (fixed)
  const updateStatus = useCallback(() => {
    const now = Date.now();
    const msSinceActivity = now - lastActiveRef.current;
    const msSinceLastFace = derivedFacePresentRef.current ? 0 : (lastFaceRef.current ? now - lastFaceRef.current : Infinity);
    const delta = Math.max(1, (now - prevTimeRef.current) / 1000);
    prevTimeRef.current = now;

    // timing windows
    const USER_ACTIVE_MS = 30 * 1000; // user considered active if activity within 30s

    // Batch timer updates
    totalTimeRef.current += delta;

    // ONLINE mode: strictly follow the required logic:
    // - If face present and user active -> WORKING
    // - If face present and user inactive -> DISTRACTED
    // - If face absent -> IDLE
  const facePresent = !!faceDetected; // use faceDetected provided by useFaceDetection (MediaPipe primary)
    const isActive = msSinceActivity <= USER_ACTIVE_MS;

    if (studyMode === 'ONLINE') {
      if (facePresent) {
        if (isActive) {
          workTimeRef.current += delta;
        } else {
          idleTimeRef.current += delta; // count distracted time as idleTime bucket for totals
        }
      } else {
        idleTimeRef.current += delta;
      }
    } else {
      // OFFLINE: preserve previous reading heuristics
      if (msSinceLastFace <= 3000) {
        readingTimeRef.current += delta;
      } else {
        idleTimeRef.current += delta;
      }
    }

    setTotalTime(Math.floor(totalTimeRef.current));
    setWorkTime(Math.floor(workTimeRef.current));
    setIdleTime(Math.floor(idleTimeRef.current));
    setReadingTime(Math.floor(readingTimeRef.current));

    // Batch debug state
  setInactiveTime(Math.floor(msSinceActivity / 1000));
  setMsSinceActivityState(msSinceActivity);
  // msSinceLastFace is not reliable inside this hook's own lastFaceRef; prefer faceDetected boolean
  setMsSinceLastFaceState(facePresent ? 0 : (lastFaceRef.current ? now - lastFaceRef.current : Infinity));

    // Compute state strictly per requirements
    let newState = 'IDLE';
    if (studyMode === 'ONLINE') {
      if (facePresent && isActive) {
        newState = 'WORKING';
      } else if (facePresent && !isActive) {
        newState = 'DISTRACTED';
      } else {
        newState = 'IDLE';
      }
    } else {
      if (msSinceLastFace <= 3000) {
        newState = 'READING';
      } else if (msSinceLastFace > 3000 && msSinceLastFace <= 8000) {
        newState = 'DISTRACTED';
      } else {
        newState = 'IDLE';
      }
    }

    setCurrentState(newState);
    setStatus(newState);

    // Alerts on transition to DISTRACTED
    if (newState === 'DISTRACTED' && status !== 'DISTRACTED') {
      setAlerts(['distracted']);
      setTimeout(() => setAlerts([]), ALERT_TIMEOUT);
    }

    const score = totalTimeRef.current > 0 ? Math.round((workTimeRef.current / totalTimeRef.current) * 100) : 0;
    setFocusScore(score);

    // Debug logs requested
    try { console.log('Face:', facePresent); } catch (e) {}
    try { console.log('Active:', isActive); } catch (e) {}
    try { console.log('State:', newState); } catch (e) {}
  }, [studyMode, status, faceDetected]);


  // Activity listeners: always attach so lastActiveRef updates reliably.
  useEffect(() => {
    const handler = () => {
      updateActivity();
      try { console.log('Activity handler triggered, lastActiveAge(ms):', Date.now() - lastActiveRef.current); } catch (e) {}
    };

    window.addEventListener('mousemove', handler);
    window.addEventListener('keydown', handler);
    window.addEventListener('click', handler);
    window.addEventListener('scroll', handler, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handler);
      window.removeEventListener('keydown', handler);
      window.removeEventListener('click', handler);
      window.removeEventListener('scroll', handler, { passive: true });
    };
  }, [updateActivity]);

  // Always run updateStatus every second so state reflects latest activity/face data.
  useEffect(() => {
    intervalRef.current = setInterval(updateStatus, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [updateStatus]);

  // load distraction count for today from localStorage on mount
  useEffect(() => {
    try {
      const todayKey = `prod_distractions_${new Date().toISOString().slice(0,10)}`;
      const prev = parseInt(localStorage.getItem(todayKey) || '0', 10) || 0;
      setDistractionCount(prev);
    } catch (e) {
      // ignore
    }
  }, []);

  const startTracking = useCallback(() => {
    setIsTracking(true);
  }, []);

  const stopTracking = useCallback(() => {
    setIsTracking(false);

    if (intervalRef.current) clearInterval(intervalRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Face state managed by useFaceDetection - no setFaceDetected needed
    setIsDrowsy(false);
  }, []);

  // Listen for global pomodoro events (start/complete) so motivation engine gets notified
  useEffect(() => {
    const onStart = (e) => {
      try { setPomodoroState({ event: 'START', detail: e?.detail || null }); } catch (err) {}
    };
    const onComplete = (e) => {
      try { setPomodoroState({ event: 'COMPLETE', detail: e?.detail || null }); } catch (err) {}
    };
    window.addEventListener('pomodoro-start', onStart);
    window.addEventListener('pomodoro-complete', onComplete);
    return () => {
      window.removeEventListener('pomodoro-start', onStart);
      window.removeEventListener('pomodoro-complete', onComplete);
    };
  }, []);

  const toggleAiMonitor = useCallback(async (enabled) => {
    if (enabled) {
      await toggleFaceCam();
      setAiEnabled(true);
    } else {
      toggleFaceCam(); // toggle off
      setAiEnabled(false);
    }
  }, [toggleFaceCam]);

  const resetTracker = useCallback(() => {
    setWorkTime(0);
    setIdleTime(0);
    setTotalTime(0);
    setCurrentState('IDLE');
    setAlerts([]);
    setDrowsyTime(0);
    setEarValue(0);

    lastActiveRef.current = Date.now();
    closedFramesRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return {
    workTime,
    idleTime,
    readingTime,
    totalTime,
    focusScore,
    currentState,
    alerts,
    distractionCount,
    aiEnabled,
    isTracking,
    faceDetected,
    inactiveTime,
    isDrowsy,
    drowsyTime,
    earValue,
    faceVideoRef: faceVideoRef,
    videoRef: faceVideoRef,
    // debugging values
    msSinceActivityState,
    msSinceLastFaceState,
    videoReadyState,
    detectionConsecState,
    startTracking,
    stopTracking,
    resetTracker,
    toggleAiMonitor,
    // study mode controls
    studyMode,
    setStudyMode
  };
};

export default useProductivityMonitor;