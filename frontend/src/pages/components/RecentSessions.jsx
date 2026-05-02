import statsService from '../../services/stats.js';

const RecentSessions = ({ dashboardData, onRefreshData, sessions = null, onSelectSession, selectedSession }) => {
  const handleDelete = async (sessionId) => {
    if (confirm('Delete this session?')) {
      try {
        await statsService.deleteSession(sessionId);
        onRefreshData();
      } catch (err) {
        console.error('Delete failed', err);
      }
    }
  };

  return (
    <div className="bg-white/60 backdrop-blur-xl rounded-3xl p-10 border border-white/50">
      <h3 className="text-2xl font-bold text-gray-900 mb-8">Recent Sessions</h3>
      {((sessions && sessions.length > 0) || (dashboardData?.recentSessions?.length > 0)) ? (
        (sessions || dashboardData.recentSessions).map(session => {
          // normalize fields
          const id = session.id || session._id;
          const durationMin = session.durationMin || Math.round((session.totalTime || session.duration || 0) / 60000);
          const startTime = session.startTime || session.createdAt;
          const isSelected = selectedSession && selectedSession.id === id;
          return (
            <div
              key={id}
              onClick={() => onSelectSession && onSelectSession({
                id,
                workTime: session.workTime,
                idleTime: session.idleTime,
                totalTime: session.totalTime || session.duration,
                focusScore: session.focusScore,
                createdAt: session.createdAt || session.startTime,
                startTime: session.startTime
              })}
              className={`flex items-center justify-between p-4 mb-4 rounded-2xl last:mb-0 transition-colors group ${isSelected ? 'bg-primary-50 border border-primary-200' : 'bg-gray-50 hover:bg-gray-100'}`}
              style={{ cursor: onSelectSession ? 'pointer' : 'default' }}
            >
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-2xl flex items-center justify-center text-white font-bold text-sm mr-4">
                  {Math.round(durationMin)}m
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    Session {new Date(startTime).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(startTime).toLocaleTimeString()} - Focus: {session.focusScore}%
                  </p>
                </div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); handleDelete(id); }}
                className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                title="Delete session"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m7-3a9 2 0 11-18 0 9 2 0 0118 0z" />
                </svg>
              </button>
            </div>
          );
        })
      ) : (
        <p className="text-gray-500 text-center py-12">No sessions yet. Start your first one!</p>
      )}
    </div>
  );
};

export default RecentSessions;

