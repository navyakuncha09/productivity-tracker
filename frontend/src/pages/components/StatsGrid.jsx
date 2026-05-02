import Card from '../../components/Card.jsx';

const StatsGrid = ({ dashboardData, liveMetrics = {}, streak = 0, streakBump = false }) => {
  if (!dashboardData && !liveMetrics) return null;

  // Prefer live metrics when available (liveMetrics.workTime is ms). Otherwise prefer today's aggregates from dashboardData, then fallback to historical totals.
  const workMinutes = liveMetrics.workTime
    ? Math.round(liveMetrics.workTime / 60000)
    : (typeof dashboardData?.todayWorkTimeMin === 'number' ? dashboardData.todayWorkTimeMin : Math.round((dashboardData?.totalWorkTimeHours || 0) * 60));
  const idleMinutes = liveMetrics.idleTime
    ? Math.round(liveMetrics.idleTime / 60000)
    : (typeof dashboardData?.todayIdleTimeMin === 'number' ? dashboardData.todayIdleTimeMin : Math.round((dashboardData?.totalIdleTimeHours || 0) * 60));
  const focus = typeof liveMetrics.focusScore === 'number'
    ? Math.round(liveMetrics.focusScore)
    : (typeof dashboardData?.todayAverageFocus === 'number' && dashboardData.todayAverageFocus > 0 ? dashboardData.todayAverageFocus : (dashboardData?.averageFocusScore || 0));
  const isLive = !!liveMetrics.isTracking;

  // Determine streak value: prefer explicit prop, then dashboard payload
  const streakValue = typeof streak === 'number' ? streak : (dashboardData?.streakCount || 0);
  // Color selection for streak card
  const streakColor = streakValue <= 0 ? 'gray' : (streakValue <= 3 ? 'yellow' : 'orange');

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
      <Card 
        title="Work Time" 
        value={`${workMinutes} min`}
        icon="⏰" 
        color="indigo"
        trend={null}
      />
      <Card 
        title="Idle Time" 
        value={`${idleMinutes} min`}
        icon="⏸️" 
        color="orange"
        trend={null}
      />
      <Card 
        title="Focus Score" 
        value={<div className="flex items-center gap-2"><span>{`${focus}%`}</span>{isLive && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-800">Live</span>}</div>}
        icon="🧠" 
        color="purple"
        trend={null}
      />

      <Card
        title="Streak"
        value={<div className={`flex items-center gap-2 ${streakBump ? 'transform scale-105 transition-all duration-300' : ''}`}><span>{streakValue}</span></div>}
        icon="🔥"
        color={streakColor}
        trend={null}
      />
      {/* Tasks summary removed from Dashboard as quick tasks are no longer shown here */}
    </div>
  );
};

export default StatsGrid;

