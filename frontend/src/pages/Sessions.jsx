import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import Card from '../components/Card.jsx';
import statsService from '../services/stats.js';
import SessionControls from './components/SessionControls.jsx';
import ModeToggle from '../components/ModeToggle';
import useProductivityMonitor from '../hooks/useProductivityMonitor.js';
import { useNotifications } from '../contexts/NotificationContext.jsx';
import PomodoroCard from '../components/PomodoroCard.jsx';
import '../App.css';

const Sessions = () => {

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [insights, setInsights] = useState({});
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessionStatus, setSessionStatus] = useState('idle');
  const [sessionActive, setSessionActive] = useState(false);

  // Productivity monitor (control moved to Sessions page)
  const {
    workTime, idleTime, totalTime: liveTotalTime, focusScore, faceDetected,
    currentState, alerts, isTracking,
  isDrowsy, drowsyTime, earValue,
  aiEnabled,
  msSinceActivityState,
  msSinceLastFaceState,
  videoReadyState,
  detectionConsecState,
  videoRef,
    startTracking, stopTracking, resetTracker, toggleAiMonitor,
    readingTime,
    studyMode,
    setStudyMode
  } = useProductivityMonitor();

  const { addNotification } = useNotifications();
  const prevStateRef = React.useRef(currentState);

  // Watch for monitor state transitions and emit smart notifications
  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev !== currentState) {
      if (currentState === 'DISTRACTED') {
        addNotification({ type: 'warning', message: '👀 You seem distracted — try refocusing.' });
      }
      if (currentState === 'IDLE') {
        addNotification({ type: 'info', message: '⏸️ It looks like you are idle — session paused or consider a short break.' });
      }
    }
    prevStateRef.current = currentState;
  }, [currentState, addNotification]);

  // Drowsiness alert
  useEffect(() => {
    if (isDrowsy) {
      addNotification({ type: 'drowsy', message: '😴 Drowsiness detected — please take a break and rest.' });
    }
  }, [isDrowsy, addNotification]);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await statsService.getSessions();
      // res -> { success: true, data: [...] }
      const list = res && res.data ? res.data : [];
      setSessions(list);
      // compute some lightweight insights
      const avgFocus = list.length ? Math.round(list.reduce((s, it) => s + (it.focusScore || 0), 0) / list.length) : 0;
      setInsights({ averageSessionDurationMin: Math.round((list.reduce((s, it) => s + ((it.totalTime||0),0), 0) / 60000) || 0), productivityPrediction: '', averageFocusScore: avgFocus });
    } catch (err) {
      setError('Failed to load sessions');
      // Mock data fallback
      setSessions([
        { id: 1, totalTime: 45 * 60000, workTime: 42 * 60000, idleTime: 3 * 60000, focusScore: 92, createdAt: new Date() },
        { id: 2, totalTime: 120 * 60000, workTime: 102 * 60000, idleTime: 18 * 60000, focusScore: 78, createdAt: new Date(Date.now() - 86400000) },
        { id: 3, totalTime: 35 * 60000, workTime: 34 * 60000, idleTime: 1 * 60000, focusScore: 95, createdAt: new Date(Date.now() - 2*86400000) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleStartSession = async () => {
    try {
      setSessionStatus('active');
      setSessionActive(true);
      // fetch previous streak (best-effort) so we can notify on changes
      let prevStreak = null;
      try {
        const s = await statsService.getStreak();
        prevStreak = s?.streak ?? null;
      } catch (e) {
        // ignore
      }

      // notify backend to create an active session
      await statsService.startSession(studyMode);
      // start local monitoring
      resetTracker();
      // Offline: no camera needed
      // Online implied: toggleAiMonitor handled by controls
      if (studyMode === 'ONLINE') {
        toggleAiMonitor(true);
      }
      startTracking();
      // reload sessions list (may include active session)
      await loadSessions();

      // check streak after starting session and show notification
      try {
        const s2 = await statsService.getStreak();
        const curr = s2?.streak ?? null;
        if (curr !== null) {
          if (prevStreak !== null && curr > prevStreak) {
            addNotification({ type: 'success', message: `🔥 Streak increased to ${curr} day${curr === 1 ? '' : 's'}!` });
          } else {
            addNotification({ type: 'info', message: `🔥 Current streak: ${curr} day${curr === 1 ? '' : 's'}` });
          }
        }
      } catch (e) {
        // ignore errors fetching streak
      }
    } catch (err) {
      console.error('Failed to start session', err);
      setSessionStatus('idle');
      setSessionActive(false);
    }
  };

  const handleEndSession = async () => {
    try {
      setSessionStatus('idle');
      setSessionActive(false);
      // send final metrics to server (workTime/idleTime are ms)
  const res = await statsService.endSession(workTime, idleTime, focusScore, drowsyTime, readingTime || 0);
      console.log('End session response:', res);
      stopTracking();
      // refresh sessions list
      await loadSessions();
    } catch (err) {
      console.error('Failed to end session', err);
    }
  };

  const avgFocus = sessions.length > 0 ? Math.round(sessions.reduce((sum, s) => sum + (s.focusScore || 0), 0) / sessions.length) : 0;
  const totalTimeMin = sessions.reduce((sum, s) => sum + ((s.totalTime || s.durationMin*60000 || 0) / 60000), 0);

  const totalStudyMsToday = sessions.reduce((sum, s) => {
    const d = new Date(s.createdAt || s.startTime || s.date);
    const today = new Date();
    if (d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()) {
      return sum + (s.workTime || Math.max(0, (s.totalTime || 0) - (s.idleTime || 0)));
    }
    return sum;
  }, 0);

  const totalStudyHoursToday = Math.round((totalStudyMsToday / 3600000) * 10) / 10;

  const FocusChart = () => (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-8 border border-white/50">
      <h4 className="font-bold text-gray-900 mb-6 text-xl">Focus Score Trend</h4>
      <div className="space-y-4">
        {sessions.slice(0, 5).reverse().map((session, i) => (
          <div key={session.id} className="flex items-center justify-between">
            <span className="text-sm text-gray-500">{new Date(session.date).toLocaleDateString()}</span>
            <div className="flex items-center gap-2">
              <div className="w-20 h-3 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-3 bg-gradient-to-r from-emerald-400 to-blue-500 rounded-full transition-all"
                  style={{ width: `${session.focusScore}%` }}
                />
              </div>
              <span className="font-bold text-lg">{session.focusScore}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-6 py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-gray-900 via-primary-600 to-secondary-600 bg-clip-text text-transparent mb-4">
            Sessions
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Track your work sessions, monitor focus scores, and see productivity insights over time.
          </p>
        </div>

        {/* Session Controls (moved to Sessions page) */}
        <div className="max-w-3xl mx-auto mb-12">
          <div className="flex items-center justify-center gap-4 mb-4">
            <ModeToggle mode={studyMode} onChange={(m) => setStudyMode(m)} />
            <div className="text-sm text-gray-600">Mode: <span className="font-medium">{studyMode}</span></div>
          </div>
          <SessionControls
            sessionActive={sessionActive}
            sessionStatus={sessionStatus}
            sessionError={null}
            onStartSession={handleStartSession}
            onEndSession={handleEndSession}
            currentState={currentState}
            isTracking={isTracking}
            focusScore={focusScore}
            workTime={workTime}
            idleTime={idleTime}
            isDrowsy={isDrowsy}
            drowsyTime={drowsyTime}
            earValue={earValue}
            alerts={alerts}
            videoRef={videoRef}
            toggleAiMonitor={toggleAiMonitor}
            aiEnabled={aiEnabled}
            msSinceActivity={msSinceActivityState}
            msSinceLastFace={msSinceLastFaceState}
            videoReadyState={videoReadyState}
            detectionConsec={detectionConsecState}
            faceDetected={faceDetected}
          />
        </div>

        {/* Pomodoro Card (show during active sessions) */}
        {sessionActive && (
          <div className="max-w-3xl mx-auto mb-8">
            <PomodoroCard currentState={currentState} />
          </div>
        )}

        {/* Stats Row */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <Card 
            title="Total Time Tracked" 
            value={`${Math.round(totalTimeMin)} min`}
            icon="⏱️" 
            color="indigo" 
          />
          <Card 
            title="Average Focus" 
            value={`${avgFocus}%`}
            icon="🧠" 
            color="purple" 
          />
          <Card 
            title="Sessions Logged" 
            value={sessions.length.toString()}
            icon="📊" 
            color="blue" 
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-12 mb-12">
          {/* Focus Trend Chart */}
          <FocusChart />

          {/* AI Insights */}
          <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-10 border border-white/50 shadow-2xl">
            <h3 className="text-2xl font-bold text-gray-900 mb-8">AI Insights</h3>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Average Session Length</label>
                <div className="text-3xl font-bold text-primary-600">{insights.averageSessionDurationMin || 'N/A'} min</div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Productivity Prediction</label>
                <div className="text-lg font-semibold text-gray-900">{insights.productivityPrediction || 'Start sessions to see'}</div>
              </div>
              {insights.suggestion && (
                <div className="p-4 bg-gradient-to-r from-emerald-50 to-blue-50 rounded-2xl border-l-4 border-emerald-400">
                  <p className="font-semibold text-emerald-800">{insights.suggestion}</p>
                </div>
              )}
              {insights.isDistracted && (
                <div className="p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-2xl border-l-4 border-orange-400">
                  <p className="font-semibold text-orange-800">⚠️ More distractions detected - try focus mode</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sessions List */}
        <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-8 border border-white/50 shadow-xl">
          <h3 className="text-2xl font-bold text-gray-900 mb-8">Recent Sessions</h3>
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              {sessions.length === 0 && (
                <div className="text-center py-20">
                  <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-3xl flex items-center justify-center text-3xl opacity-40">
                    📊
                  </div>
                  <h3 className="text-2xl font-bold text-gray-700 mb-2">No sessions yet</h3>
                  <p className="text-gray-500 mb-8 max-w-md mx-auto">
                    Start your first work session from the dashboard to see your productivity data here.
                  </p>
                </div>
              )}

              {sessions.map(session => {
                const id = session.id || session._id;
                const totalMin = Math.round((session.totalTime || session.duration || 0) / 60000);
                const handleDelete = async (e) => {
                  e.stopPropagation();
                  if (!window.confirm(`Delete session from ${new Date(session.createdAt || session.startTime).toLocaleDateString()}?`)) return;
                  try {
                    setLoading(true);
                    await statsService.deleteSession(id);
                    setSessions(prev => prev.filter(s => (s.id || s._id) !== id));
                    if (selectedSession && (selectedSession.id === id)) setSelectedSession(null);
                    alert('Session deleted!');
                  } catch (err) {
                    alert('Delete failed: ' + (err.response?.data?.message || err.message));
                  } finally {
                    setLoading(false);
                  }
                };

                const isSelected = selectedSession && selectedSession.id === id;

                return (
                  <div key={id} onClick={() => setSelectedSession({
                    id,
                    workTime: session.workTime || Math.max(0, (session.totalTime || session.duration || 0) - (session.idleTime || 0)),
                    idleTime: session.idleTime || 0,
                    readingTime: session.readingTime || 0,
                    totalTime: session.totalTime || session.duration || 0,
                    focusScore: session.focusScore || 0,
                    studyMode: session.studyMode || 'ONLINE',
                    createdAt: session.createdAt || session.startTime
                  })}
                    className={`p-4 rounded-2xl border ${isSelected ? 'border-primary-400 bg-primary-50' : 'border-gray-100 bg-white'} hover:shadow-md cursor-pointer transition`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-500">{new Date(session.createdAt || session.startTime).toLocaleDateString()}</div>
                        <div className="text-lg font-semibold text-gray-900">Focus: {session.focusScore}%</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary-600">{totalMin}m</div>
                        <div className="text-sm text-gray-500">Work</div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="w-3/4 h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-3 bg-emerald-400 rounded-full" style={{ width: `${Math.min(100, session.focusScore || 0)}%` }} />
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-xs text-gray-500">{(session.studyMode || 'ONLINE')}</div>
                        <button onClick={handleDelete} className="ml-3 text-sm text-red-500">Delete</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Details panel */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <h4 className="font-bold text-lg mb-4">Session Details</h4>
              {selectedSession ? (
                <div className="space-y-3">
                  <div className="flex justify-between"><span className="text-gray-600">Date</span><span>{new Date(selectedSession.createdAt).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Work Time</span><span>{Math.round(selectedSession.workTime/60000)} min</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Idle Time</span><span>{Math.round(selectedSession.idleTime/60000)} min</span></div>
                  {selectedSession.studyMode === 'OFFLINE' && (
                    <div className="flex justify-between"><span className="text-gray-600">Reading Time</span><span>{Math.round((selectedSession.readingTime||0)/1000)} s</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-gray-600">Total Time</span><span>{Math.round(selectedSession.totalTime/60000)} min</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Focus Score</span><span className="font-bold">{selectedSession.focusScore}%</span></div>
                  <div className="pt-3">
                    <div className="text-sm text-gray-600 mb-2">Status</div>
                    <div className={`inline-block px-3 py-1 rounded-full ${selectedSession.focusScore > 80 ? 'bg-emerald-100 text-emerald-800' : selectedSession.focusScore >=50 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}> 
                      {selectedSession.focusScore > 80 ? 'Excellent' : selectedSession.focusScore >=50 ? 'Average' : 'Needs Improvement'}
                    </div>
                  </div>
                  <div className="pt-4">
                    <div className="text-sm text-gray-600 mb-2">Work vs Idle</div>
                    <div className="w-full h-6 bg-gray-100 rounded-lg overflow-hidden">
                      <div className="h-6 bg-emerald-400 inline-block" style={{ width: `${(selectedSession.workTime/(selectedSession.totalTime || 1))*100}%` }} />
                      <div className="h-6 bg-orange-400 inline-block" style={{ width: `${(selectedSession.idleTime/(selectedSession.totalTime || 1))*100}%` }} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">Select a session to view details</div>
              )}
              <div className="mt-6 text-sm text-gray-500">Total study hours today: <span className="font-semibold text-gray-900">{totalStudyHoursToday}h</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


export default Sessions;

