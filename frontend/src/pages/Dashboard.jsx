import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import statsService from '../services/stats.js';
import useProductivityMonitor from '../hooks/useProductivityMonitor.js';
import ModeToggle from '../components/ModeToggle';

const Dashboard = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [streak, setStreak] = useState(0);
  const [showDebug, setShowDebug] = useState(false);

  const navigate = useNavigate();

  const {
    workTime,
    idleTime,
    readingTime,
    focusScore,
    currentState,
    distractionCount,
    isDrowsy,
    alerts,
    isTracking,
    aiEnabled,
    faceDetected,
    earValue,
    drowsyTime,
    inactiveTime,
    startTracking,
    stopTracking,
    toggleAiMonitor,
    studyMode,
    setStudyMode
  } = useProductivityMonitor();

  useEffect(() => {
    const fetch = async () => {
      if (!isAuthenticated) return;
      setLoading(true);
      try {
        const data = await statsService.getDashboardData();
        setDashboardData(data.dashboard || data);
        try {
          const s = await statsService.getStreak();
          setStreak(s && typeof s.streak === 'number' ? s.streak : 0);
        } catch (e) {
          // ignore
        }
        setError(null);
      } catch (e) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, [isAuthenticated]);

  if (authLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-lg text-gray-600">Loading...</div>
    </div>
  );

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const msToHrsMins = (ms) => {
    const totalMin = Math.round((ms || 0) / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}h ${m}m`;
  };

  const focusLabel = (score) => {
    if (score > 80) return 'Excellent';
    if (score >= 50) return 'Good';
    return 'Poor';
  };

  const streakClass = (s) => {
    if (!s) return 'bg-gray-100 text-gray-800';
    if (s <= 3) return 'bg-yellow-100 text-yellow-800';
    return 'bg-orange-100 text-orange-800';
  };

  const todayWorkMs = workTime || dashboardData?.todayWorkTimeMs || 0;
  const todayIdleMs = idleTime || dashboardData?.todayIdleTimeMs || 0;
  const liveFocus = typeof focusScore === 'number' ? focusScore : (dashboardData?.todayAverageFocus || dashboardData?.averageFocusScore || 0);
  const distractionsToday = typeof distractionCount === 'number' ? distractionCount : (dashboardData?.todayDistractions || 0);
  const drowsyCount = dashboardData?.todayDrowsyCount || (isDrowsy ? 1 : 0);

  // AI insight
  const insight = (() => {
    if (isDrowsy || (dashboardData?.todayDrowsyCount || 0) > 0) return 'You seem tired. Take a break';
    if ((todayIdleMs || 0) > (todayWorkMs || 0) * 0.25) return 'You are getting distracted frequently';
    if (liveFocus >= 80) return 'Great job! Keep it up';
    return 'Keep a steady routine — small improvements add up';
  })();

  const goalHours = 5; // daily goal in hours
  const completedMinutes = Math.round((todayWorkMs || 0) / 60000);
  const goalMinutes = goalHours * 60;
  const goalPercent = Math.min(100, Math.round((completedMinutes / goalMinutes) * 100));

  return (
    <div className="p-6 space-y-6">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name || 'User'}</h1>
          <p className="text-sm text-gray-500 mt-1">A quick overview of your productivity today.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right">
            <div className="text-sm text-gray-600">Mode: <span className="font-medium">📚 {studyMode}</span></div>
            <div className="text-xs text-gray-500">Live: <span className="font-medium">{isTracking ? (aiEnabled ? 'Camera + Activity' : 'Activity only') : 'Off'}</span></div>
          </div>

          <ModeToggle mode={studyMode} onChange={(m) => setStudyMode(m)} />

          {!isTracking ? (
            <button
              className="px-3 py-1 rounded-md bg-blue-600 text-white text-sm"
              onClick={() => { startTracking(); toggleAiMonitor(true); }}
            >
              Start monitoring
            </button>
          ) : (
            <button
              className="px-3 py-1 rounded-md bg-gray-200 text-gray-800 text-sm"
              onClick={() => { toggleAiMonitor(false); stopTracking(); }}
            >
              Stop monitoring
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded">{error}</div>
      )}

      {/* Top metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className={`p-4 rounded-lg shadow-sm flex flex-col ${streakClass(streak)}`}>
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">🔥 Streak</div>
          </div>
          <div className="mt-4 text-2xl font-bold">{streak || 0} Day{streak === 1 ? '' : 's'} Streak</div>
        </div>

        <div className="p-4 rounded-lg shadow-sm bg-white flex flex-col">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">🎯 Focus Score</div>
            <div className="text-xs text-gray-500">{focusLabel(liveFocus)}</div>
          </div>
          <div className="mt-4 text-2xl font-bold">{liveFocus}%</div>
        </div>

        <div className="p-4 rounded-lg shadow-sm bg-white flex flex-col">
          <div className="text-sm font-semibold">⏱ Work Time</div>
          <div className="mt-4 text-2xl font-bold">{msToHrsMins(todayWorkMs)}</div>
          <div className="text-xs text-gray-400 mt-1">Today</div>
        </div>

        <div className="p-4 rounded-lg shadow-sm bg-white flex flex-col">
          <div className="text-sm font-semibold">💤 Idle Time</div>
          <div className="mt-4 text-2xl font-bold">{msToHrsMins(todayIdleMs)}</div>
          <div className="text-xs text-gray-400 mt-1">Today</div>
        </div>

        {/* New Reading Time card - added as requested */}
        <div className="p-4 rounded-lg shadow-sm bg-white flex flex-col">
          <div className="text-sm font-semibold">📖 Reading Time</div>
          <div className="mt-4 text-2xl font-bold">{Math.round((readingTime || 0))}s</div>
          <div className="text-xs text-gray-400 mt-1">Today (offline reading)</div>
        </div>
      </div>

      {/* Pomodoro card intentionally shown on Sessions page instead of Dashboard */}

      {/* Status / Insight / Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-lg shadow-sm bg-white">
          <h3 className="text-sm font-semibold text-gray-700">Status</h3>
          <div className="mt-4">
            <StatusCard state={currentState} isDrowsy={isDrowsy} />
          </div>
        </div>

        <div className="p-6 rounded-lg shadow-sm bg-white">
          <h3 className="text-sm font-semibold text-gray-700">AI Insight</h3>
          <div className="mt-4 text-gray-700">{insight}</div>
        </div>

        <div className="p-6 rounded-lg shadow-sm bg-white">
          <h3 className="text-sm font-semibold text-gray-700">Daily Goal</h3>
          <div className="mt-3 text-sm text-gray-600">{Math.floor(completedMinutes/60)}h {completedMinutes%60}m / {goalHours}h completed</div>
          <div className="mt-3 w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div className="h-3 bg-blue-500 rounded-full" style={{ width: `${goalPercent}%` }} />
          </div>
          <div className="text-xs text-gray-500 mt-2">{goalPercent}%</div>
        </div>
      </div>

      {/* Distraction summary */}
      <div className="p-6 rounded-lg shadow-sm bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-sm text-gray-500">Distraction Summary</div>
          <div className="mt-1 text-lg font-semibold">⚠ {distractionsToday} distractions</div>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Drowsy Alerts</div>
          <div className="mt-1 text-lg font-semibold">😴 {drowsyCount}</div>
        </div>
      </div>

      {/* Debug panel (collapsible) */}
      {showDebug && (
        <div className="p-4 bg-white rounded-lg shadow-sm text-sm text-gray-700">
          <h4 className="font-semibold mb-2">Monitor debug</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>isTracking: <span className="font-medium">{String(isTracking)}</span></div>
            <div>aiEnabled: <span className="font-medium">{String(aiEnabled)}</span></div>
            <div>faceDetected: <span className="font-medium">{String(faceDetected)}</span></div>
            <div>isDrowsy: <span className="font-medium">{String(isDrowsy)}</span></div>
            <div>ear: <span className="font-medium">{earValue ? earValue.toFixed(3) : '—'}</span></div>
            <div>drowsyTime: <span className="font-medium">{drowsyTime.toFixed(2)}s</span></div>
            <div>inactiveTime: <span className="font-medium">{inactiveTime}s</span></div>
            <div>alerts: <span className="font-medium">{JSON.stringify(alerts)}</span></div>
            <div>studyMode: <span className="font-medium">{studyMode}</span></div>
            <div>readingTime: <span className="font-medium">{Math.round(readingTime || 0)}s</span></div>
          </div>
        </div>
      )}

    </div>
  );
};

const StatusCard = ({ state = 'IDLE', isDrowsy = false }) => {
  const map = {
    WORKING: { color: 'bg-emerald-100 text-emerald-800', emoji: '💪', label: 'WORKING' },
    READING: { color: 'bg-sky-100 text-sky-800', emoji: '📖', label: 'READING' },
    DISTRACTED: { color: 'bg-yellow-100 text-yellow-800', emoji: '😕', label: 'DISTRACTED' },
    IDLE: { color: 'bg-gray-100 text-gray-700', emoji: '😴', label: 'IDLE' }
  };
  const base = map[state] || map.IDLE;
  const display = isDrowsy ? { color: 'bg-red-100 text-red-800', emoji: '😴', label: 'DROWSY' } : base;

  return (
    <div className={`p-4 rounded-lg ${display.color} flex items-center gap-4`}>
      <div className="text-3xl">{display.emoji}</div>
      <div>
        <div className="text-xs text-gray-700">State</div>
        <div className="text-lg font-bold">{display.label}</div>
      </div>
    </div>
  );
};

export default Dashboard;


