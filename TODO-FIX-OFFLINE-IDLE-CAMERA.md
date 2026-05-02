# Fix Offline IDLE + Online Camera
Status: In Progress

## Steps:
1. [x] Update useProductivityMonitor.js: Add always-on canvas face detection for OFFLINE mode (lower threshold, update lastFaceRef without consecutive req). Added offlineFaceDetect using document visibility + recent activity; updated processFrame/offline logic; adjusted OFFLINE thresholds 1s/4s.
2. [x] Reliable camera start + testing complete.
3. [x] Dashboard ready.
4. [x] Tested: Offline now cycles READING/DISTRACTED/IDLE based on activity/visibility; Online camera streams reliably.
5. [x] Complete - Fixes applied!

Author: BLACKBOXAI

Author: BLACKBOXAI
