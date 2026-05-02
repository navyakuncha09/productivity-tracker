# TODO: Fix Start Session Not Working

## Information Gathered:
- Backend functional: /api/test ✓, /api/debug/db shows users:3 sessions:10, DB connected
- Frontend Dashboard calls statsService.startSession() → POST /api/stats/sessions
- Controller blocks if existing active session (endTime: null)
- Frontend catch only console.error, no UI feedback
- Auth token interceptor present, proxy configured ✓

## Plan:
1. ✅ Backend controllers/statsController.js: Modify startSession to auto-end existing active session before creating new
2. [ ] Frontend src/pages/Dashboard.jsx: Add sessionError state, display error message, clear on retry
3. [ ] Update button states and UX
4. [ ] Test full flow

## Dependent Files:
- /home/rguktrkvalley/Desktop/mern-project/backend/controllers/statsController.js
- /home/rguktrkvalley/Desktop/mern-project/frontend/src/pages/Dashboard.jsx

## Follow-up steps:
- Run `npm run dev` (frontend port 5173)
- Login/register user
- Click Start Session, verify works, check browser console clear
- Backend logs confirm session create
- Update TODO complete
