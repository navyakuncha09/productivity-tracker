import React, { useEffect, useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import statsService from '../services/stats.js';
import Card from '../components/Card.jsx';

const formatDateKey = (d) => {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const humanMinutes = (ms) => Math.round(ms / 60000);

const Analytics = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await statsService.getSessions();
        // API returns { success: true, data: [...] }
        const data = res && res.data ? res.data : (res.data || res);
        if (mounted) setSessions(data || []);
      } catch (e) {
        console.error('Failed to load sessions', e);
        setError('Failed to load sessions');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const grouped = useMemo(() => {
    // group by date key
    const map = {};
    sessions.forEach((s) => {
      const key = s.startTime ? formatDateKey(s.startTime) : formatDateKey(s.createdAt);
      if (!map[key]) map[key] = { date: key, workMs: 0, idleMs: 0, focusSum: 0, count: 0, sessions: [] };
      const work = s.workTime || ((s.totalTime || s.duration) - (s.idleTime || 0)) || 0;
      const idle = s.idleTime || 0;
      const focus = typeof s.focusScore === 'number' ? s.focusScore : (work > 0 && (s.totalTime || s.duration) ? Math.round((work / (s.totalTime || s.duration)) * 100) : 100);
      map[key].workMs += work;
      map[key].idleMs += idle;
      map[key].focusSum += focus;
      map[key].count += 1;
      map[key].sessions.push(s);
    });
    // convert to sorted array by date ascending
    const arr = Object.values(map).sort((a, b) => new Date(a.date) - new Date(b.date)).map(d => ({
      ...d,
      workMin: humanMinutes(d.workMs),
      idleMin: humanMinutes(d.idleMs),
      avgFocus: d.count ? Math.round(d.focusSum / d.count) : 0
    }));
    return arr;
  }, [sessions]);

  const totals = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const monthAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
    let weekMs = 0, monthMs = 0, totalIdleMs = 0, totalFocusSum = 0, focusCount = 0, totalSessions = 0, totalDurationMs = 0;
    grouped.forEach(d => {
      const dt = new Date(d.date);
      const dayWorkMs = d.workMs;
      const dayIdleMs = d.idleMs;
      if (dt >= weekAgo) weekMs += dayWorkMs;
      if (dt >= monthAgo) monthMs += dayWorkMs;
      totalIdleMs += dayIdleMs;
      totalFocusSum += (d.avgFocus || 0) * (d.count || 0);
      focusCount += (d.count || 0);
      totalSessions += (d.count || 0);
      d.sessions.forEach(s => { totalDurationMs += s.totalTime || s.duration || 0; });
    });
    const avgFocus = focusCount ? Math.round(totalFocusSum / focusCount) : 0;
    return {
      weekWorkMin: humanMinutes(weekMs),
      monthWorkMin: humanMinutes(monthMs),
      totalIdleMin: humanMinutes(totalIdleMs),
      avgFocus,
      totalSessions,
      avgSessionMin: totalSessions ? Math.round(totalDurationMs / totalSessions / 60000) : 0
    };
  }, [grouped]);

  // Weekly bar chart data (Mon-Sun for last 7 days)
  const weeklyChart = useMemo(() => {
    const days = [];
    const now = new Date();
    // produce labels for last 7 days ending today, but map to Mon-Sun order for chart x-axis
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = formatDateKey(d);
      const g = grouped.find(x => x.date === key);
      days.push({ name: d.toLocaleDateString(undefined, { weekday: 'short' }), work: g ? g.workMin : 0, date: key });
    }
    return days;
  }, [grouped]);

  // Work vs idle pie
  const pieData = useMemo(() => {
    const totalWork = grouped.reduce((s, d) => s + (d.workMs || 0), 0);
    const totalIdle = grouped.reduce((s, d) => s + (d.idleMs || 0), 0);
    const work = Math.round(totalWork || 0);
    const idle = Math.round(totalIdle || 0);
    return [{ name: 'Work', value: work }, { name: 'Idle', value: idle }];
  }, [grouped]);

  // Focus trend line chart: dates vs avgFocus
  const focusTrend = useMemo(() => grouped.map(d => ({ date: d.date, avgFocus: d.avgFocus })), [grouped]);

  // Best/Worst day
  const bestDay = useMemo(() => grouped.length ? grouped.reduce((a, b) => (b.avgFocus > a.avgFocus ? b : a)) : null, [grouped]);
  const worstDay = useMemo(() => grouped.length ? grouped.reduce((a, b) => (b.avgFocus < a.avgFocus ? b : a)) : null, [grouped]);

  // Simple AI insights
  const insights = useMemo(() => {
    const list = [];
    if (!grouped.length) return ['No session data available yet'];
    // trend: compare last 7 days avg focus vs previous 7 days
    const last7 = grouped.slice(-7);
    const last7Avg = last7.length ? Math.round(last7.reduce((s, d) => s + d.avgFocus, 0) / last7.length) : 0;
    const prev7 = grouped.slice(-14, -7);
    const prev7Avg = prev7.length ? Math.round(prev7.reduce((s, d) => s + d.avgFocus, 0) / prev7.length) : 0;
    if (last7Avg > prev7Avg) list.push('Your focus is improving over the past week. Keep it up!');
    else if (last7Avg < prev7Avg) list.push('Your focus has dipped compared to the previous week. Consider short, distraction-free sessions.');
    // idle time
    const totalWorkMs = grouped.reduce((s, d) => s + (d.workMs || 0), 0);
    const totalIdleMs = grouped.reduce((s, d) => s + (d.idleMs || 0), 0);
    if (totalIdleMs > totalWorkMs * 0.25) list.push('High idle time detected — try reducing interruptions or using shorter focused intervals.');
    // avg session duration
    if (totals.avgSessionMin > 60) list.push('Consider shorter sessions — sessions longer than an hour often reduce focus.');
    if (!list.length) list.push('No strong patterns detected — your data looks balanced.');
    return list;
  }, [grouped, totals]);

  if (loading) return <div className="p-8">Loading analytics...</div>;
  if (error) return <div className="p-8 text-red-600">{error}</div>;

  if (!sessions || sessions.length === 0) {
    return (
      <div className="p-8">
        <h2 className="text-2xl font-bold mb-4">Analytics</h2>
        <div className="p-6 bg-white rounded-2xl shadow">No data available</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics</h2>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card title="Total Study (week)" value={`${totals.weekWorkMin} min`} color="indigo" />
        <Card title="Total Study (month)" value={`${totals.monthWorkMin} min`} color="purple" />
        <Card title="Average Focus" value={`${totals.avgFocus}%`} color="emerald" />
        <Card title="Total Idle" value={`${totals.totalIdleMin} min`} color="orange" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="col-span-2 p-6 bg-white rounded-2xl shadow">
          <h3 className="font-semibold mb-2">Weekly Study Time</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyChart} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="work" fill="#6366F1" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="p-6 bg-white rounded-2xl shadow">
          <h3 className="font-semibold mb-2">Work vs Idle</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#FB923C'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-3 p-6 bg-white rounded-2xl shadow">
          <h3 className="font-semibold mb-2">Focus Trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={focusTrend} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="avgFocus" stroke="#7C3AED" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Insights and Best/Worst */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-2xl shadow">
          <h4 className="font-semibold mb-3">AI Insights</h4>
          <ul className="space-y-2 text-sm text-gray-700">
            {insights.map((it, i) => <li key={i}>• {it}</li>)}
          </ul>
        </div>

        <div className="p-6 bg-white rounded-2xl shadow">
          <h4 className="font-semibold mb-3">Best Day</h4>
          {bestDay ? (
            <div>
              <div className="text-lg font-bold">{bestDay.date}</div>
              <div className="text-sm text-gray-600">Avg Focus: {bestDay.avgFocus}%</div>
              <div className="text-sm text-gray-600">Study: {bestDay.workMin} min</div>
            </div>
          ) : <div>No data</div>}
        </div>

        <div className="p-6 bg-white rounded-2xl shadow">
          <h4 className="font-semibold mb-3">Worst Day</h4>
          {worstDay ? (
            <div>
              <div className="text-lg font-bold">{worstDay.date}</div>
              <div className="text-sm text-gray-600">Avg Focus: {worstDay.avgFocus}%</div>
              <div className="text-sm text-gray-600">Study: {worstDay.workMin} min</div>
            </div>
          ) : <div>No data</div>}
        </div>
      </div>

      {/* Optional extras */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white rounded-2xl shadow">
          <h4 className="font-semibold mb-3">Peak Study Time</h4>
          <PeakTime sessions={sessions} />
        </div>

        <div className="p-6 bg-white rounded-2xl shadow">
          <h4 className="font-semibold mb-3">Session Summary</h4>
          <div className="text-sm text-gray-700">Sessions: {totals.totalSessions}</div>
          <div className="text-sm text-gray-700">Avg session length: {totals.avgSessionMin} min</div>
        </div>
      </div>
    </div>
  );
};

const PeakTime = ({ sessions = [] }) => {
  // Determine hour bucket with most total work
  const buckets = Array.from({ length: 24 }, () => 0);
  sessions.forEach(s => {
    const start = s.startTime ? new Date(s.startTime) : new Date(s.createdAt);
    const hour = start.getHours();
    const work = s.workTime || (s.totalTime || s.duration || 0) - (s.idleTime || 0) || 0;
    buckets[hour] += work;
  });
  const peakHour = buckets.reduce((bestIdx, val, idx, arr) => val > arr[bestIdx] ? idx : bestIdx, 0);
  if (!sessions.length) return <div className="text-sm text-gray-600">No data</div>;
  const label = peakHour < 12 ? `${peakHour}:00 - ${peakHour + 1}:00 (morning)` : `${peakHour}:00 - ${peakHour + 1}:00 (evening)`;
  return (
    <div className="text-sm text-gray-700">
      Peak study hour: <span className="font-bold">{label}</span>
    </div>
  );
};

export default Analytics;


