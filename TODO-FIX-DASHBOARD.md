# MERN React AI Productivity Tracker Dashboard Fixes
[✅] 1. Update useProductivityMonitor.js: IDLE=60s, drowsy 120 frames (advanced smoothing/throttle via simpler approach)\n[✅] 2. Update Dashboard.jsx: Add direct StudyMonitor render below SessionControls when isTracking\n[✅] 3. Clean SessionControls.jsx: Remove unused imports (useProductivityMonitor, statsService)\n[ ] 4. Test: cd frontend && npm run dev, verify renders, session start/stop, states change on face/activity, no errors
[ ] 4. Test: cd frontend && npm run dev, verify renders, session start/stop, states change on face/activity, no errors
[ ] 5. Optional: Delete unused hooks (useActivityTracker.js, useFaceDetection.js)

Current: Step 1 pending
