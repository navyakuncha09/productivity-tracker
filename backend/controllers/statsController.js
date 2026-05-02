const Session = require('../models/Session');
const User = require('../models/User');

const getStats = async (req, res) => {
  console.log('STATS ENTRY - user:', req.user?.id, 'endpoint: /stats');
  try {

    res.json({
      success: true,
      stats: {
        totalTasks: 42,
        completedTasks: 28,
        pendingTasks: 14,
        productivityScore: 67
      },
      user: req.user ? { id: req.user.id, name: req.user.name } : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching stats' });
  }
};

const startSession = async (req, res) => {
  console.log('START ENTRY - user:', req.user?.id);
  try {

    // If the client provides session metrics in the body, create a completed session record
  const { workTime: bodyWorkTime, idleTime: bodyIdleTime, totalTime: bodyTotalTime, focusScore: bodyFocusScore, studyMode: bodyStudyMode, readingTime: bodyReadingTime } = req.body || {};
    // normalize possible seconds->ms conversions
    const normalizeTime = (v) => {
      if (typeof v !== 'number') return undefined;
      return v && v < 10000 ? Math.floor(v * 1000) : v;
    };
    const workTimeN = normalizeTime(bodyWorkTime);
    const idleTimeN = normalizeTime(bodyIdleTime);
    const totalTimeN = normalizeTime(bodyTotalTime);

    if (typeof totalTimeN === 'number' && (typeof workTimeN === 'number' || typeof idleTimeN === 'number')) {
      const now = new Date();
      const duration = totalTimeN;
      const computedWorkTime = typeof workTimeN === 'number' ? workTimeN : Math.max(0, duration - (idleTimeN || 0));

      const session = await Session.create({
        user: req.user.id,
        startTime: new Date(now.getTime() - duration),
        endTime: now,
        duration,
        idleTime: idleTimeN || 0,
        workTime: computedWorkTime,
        readingTime: typeof bodyReadingTime === 'number' ? bodyReadingTime : 0,
        studyMode: bodyStudyMode || 'ONLINE',
        focusScore: typeof bodyFocusScore === 'number' ? bodyFocusScore : (duration > 0 ? Math.round((computedWorkTime / duration) * 100) : 0)
      });
      console.log(`SAVED completed session for user ${req.user.id}: duration=${duration}ms, work=${computedWorkTime}ms, idle=${idleTimeN}`);
      return res.status(201).json({ success: true, data: session });
    }

    // otherwise create a new active session (start)
    let existingSession = await Session.findOne({ 
      user: req.user.id, 
      endTime: null 
    });

    if (existingSession) {
      console.log(`Auto-ending existing session ${existingSession._id} for user ${req.user.id}`);
      if (!existingSession.startTime) {
        await existingSession.deleteOne();
      } else {
        const endTime = new Date();
        const duration = endTime.getTime() - new Date(existingSession.startTime).getTime();
        existingSession.endTime = endTime;
        existingSession.duration = duration;
        existingSession.idleTime = Math.floor(duration * 0.1); // default 10%
        existingSession.workTime = duration - existingSession.idleTime;
        existingSession.focusScore = duration > 0 ? Math.round((existingSession.workTime / duration) * 100) : 0;
        await existingSession.save();
      }
    }

    const session = await Session.create({
      user: req.user.id,
      startTime: new Date(),
      studyMode: req.body?.studyMode || 'ONLINE'
    });
    await session.save(); // Ensure persisted
    console.log(`START SESSION user ${req.user.id}: startTime=${session.startTime.toISOString()} (${session.startTime.getTime()} ms)`);

    // Update user's daily streak on session start (simple, date-only logic)
    try {
      const u = await User.findById(req.user.id);
      if (u) {
        const today = new Date();
        const todayStr = today.toDateString();
        const yesterday = new Date(today.getTime() - 24 * 3600 * 1000);
        const yesterdayStr = yesterday.toDateString();
        const lastStr = u.lastActiveDate ? new Date(u.lastActiveDate).toDateString() : null;

        let newStreak = typeof u.streakCount === 'number' ? u.streakCount : 0;

        if (lastStr === todayStr) {
          // already counted today -> no-op
        } else if (lastStr === yesterdayStr) {
          // consecutive day -> increment
          newStreak = (newStreak || 0) + 1;
        } else {
          // missed days or first time -> reset to 1
          newStreak = 1;
        }

        u.streakCount = newStreak;
        u.lastActiveDate = new Date(todayStr);
        await u.save();
        console.log(`(Start) Updated streak for user ${req.user.id}: ${u.streakCount}`);
      }
    } catch (e) {
      console.error('Failed updating user streak on startSession:', e.message);
    }

    res.status(201).json({ success: true, data: session });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error starting session' });
  }
};

const endSession = async (req, res) => {
  try {
    console.log('END SESSION request from user:', req.user?.id, 'body:', req.body);
    const session = await Session.findOne({ 
      user: req.user.id, 
      endTime: null 
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'No active session found'
      });
    }

    if (!session.startTime) {
      console.error(`END SESSION ERROR user ${req.user.id}: No startTime! Deleting invalid session`);
      await session.deleteOne();
      return res.status(400).json({ success: false, message: 'Invalid session - no startTime' });
    }

    const startTimestamp = new Date(session.startTime).getTime();
    console.log(`END SESSION user ${req.user.id}: raw startTime=${session.startTime}, timestamp=${startTimestamp} ms`);
    
    const endTime = new Date();
    const duration = endTime.getTime() - startTimestamp;

    // Accept idleTime/workTime in seconds or milliseconds. If values look small (< 10000) treat as seconds.
  let idleTime = typeof req.body.idleTime === 'number' ? req.body.idleTime : 0;
    if (idleTime && idleTime < 10000) {
      // likely seconds, convert to ms
      idleTime = Math.floor(idleTime * 1000);
    }
    if (!idleTime) {
      idleTime = Math.floor(duration * 0.1); // simulate 10% idle
      console.log(`SIMULATED idleTime for user ${req.user.id}: ${idleTime} ms (10% of ${duration})`);
    }
    console.log(`END SESSION user ${req.user.id}: duration=${duration} ms, idle=${idleTime} ms`);

  // Basic AI Logic
  const activeTime = duration - idleTime;
  const computedFocusScore = duration > 0 ? Math.round((activeTime / duration) * 100) : 0;
    const isDistracted = idleTime > (duration * 0.2);
    const needsBreak = duration > 3600000; // 60 minutes

  session.endTime = endTime;
  session.duration = duration;
  session.idleTime = idleTime;
  // accept readingTime if provided (seconds or ms)
  let readingTime = typeof req.body.readingTime === 'number' ? req.body.readingTime : null;
  if (readingTime !== null && readingTime < 10000) readingTime = Math.floor(readingTime * 1000);
  if (readingTime !== null) session.readingTime = readingTime;
  // allow client-provided metrics to override or supplement; accept seconds or ms
  let workTime = typeof req.body.workTime === 'number' ? req.body.workTime : null;
  if (workTime !== null && workTime < 10000) workTime = Math.floor(workTime * 1000);
  if (typeof workTime === 'number') session.workTime = workTime;
  else session.workTime = Math.max(0, duration - idleTime);
  let focusScore = typeof req.body.focusScore === 'number' ? req.body.focusScore : null;
  if (focusScore === null) focusScore = duration > 0 ? Math.round((session.workTime / duration) * 100) : 0;
  session.focusScore = focusScore;
    await session.save();
    console.log(`Session saved: ${session._id} for user ${req.user.id}`);

    // Streak is updated on session START only (startSession). We intentionally do not modify
    // streak here on session end to keep streak logic simple and independent of focusScore.

    res.json({
      success: true,
      data: {
        sessionId: session._id,
        durationMs: duration,
        durationSec: Math.round(duration / 1000),
        idleTimeMs: idleTime,
        aiInsights: {
          focusScore: computedFocusScore,
          isDistracted,
          needsBreak,
          suggestion: needsBreak ? 'Take a break! You have worked >60min' : 'Great focus!'
        }
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error ending session' });
  }
};

const getSessionInsights = async (req, res) => {
  try {
    const pastSessions = await Session.find({
      user: req.user.id,
      endTime: { $ne: null }
    })
    .sort({ endTime: -1 })
    .limit(5);

    const avgDuration = pastSessions.reduce((sum, s) => sum + s.duration, 0) / pastSessions.length || 0;
    const productivityPrediction = Math.round(avgDuration / 60000);

    res.json({
      success: true,
      aiInsights: {
        averageSessionDurationMin: Math.round(avgDuration / 60000),
        sessionsCount: pastSessions.length,
        productivityPrediction: `Expected ${productivityPrediction}min based on past avg`,
        data: pastSessions.map(s => ({
          id: s._id,
          durationMin: Math.round(s.duration / 60000),
          focusScore: s.duration > 0 && s.idleTime ? Math.round((1 - s.idleTime / s.duration) * 100) : 100
        }))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching insights' });
  }
};

const getDashboardData = async (req, res) => {
  try {
    const sessions = await Session.find({
      user: req.user.id,
      endTime: { $ne: null }
    }).sort({ endTime: -1 }).limit(10);

    console.log(`DASHBOARD user ${req.user.id}: found ${sessions.length} completed sessions`);
    const totalWorkTime = sessions.reduce((sum, s) => {
      const work = (s.duration || 0) - (s.idleTime || 0);
      console.log(`Session ${s._id}: duration=${s.duration}, idle=${s.idleTime}, work=${work}`);
      return sum + work;
    }, 0);
    const totalIdleTime = sessions.reduce((sum, s) => sum + (s.idleTime || 0), 0);
    const avgFocusScore = sessions.length > 0 ? Math.round(
      sessions.reduce((sum, s) => sum + (s.duration > 0 && s.idleTime ? (1 - s.idleTime / s.duration) * 100 : 100), 0) / sessions.length
    ) : 0;

    const recentSessions = sessions.slice(0, 10).map(s => ({
      id: s._id,
      startTime: s.startTime,
      endTime: s.endTime,
      durationMin: Math.round(s.duration / 60000),
      focusScore: s.duration > 0 && s.idleTime ? Math.round((1 - s.idleTime / s.duration) * 100) : 100
    }));
    // compute today's totals (based on startTime date)
    const today = new Date();
    const isSameDay = (d1, d2) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
    const todaySessions = sessions.filter(s => s.startTime && isSameDay(new Date(s.startTime), today));
    const todayWorkMs = todaySessions.reduce((sum, s) => {
      const work = (s.duration || 0) - (s.idleTime || 0);
      return sum + Math.max(0, work);
    }, 0);
    const todayIdleMs = todaySessions.reduce((sum, s) => sum + (s.idleTime || 0), 0);
    const todayAvgFocus = todaySessions.length > 0 ? Math.round(
      todaySessions.reduce((sum, s) => sum + (s.duration > 0 && s.idleTime ? Math.round((1 - s.idleTime / s.duration) * 100) : 100), 0) / todaySessions.length
    ) : 0;

    res.json({
      success: true,
      dashboard: {
        totalWorkTimeMs: totalWorkTime,
        // return hours with one decimal place to avoid displaying 0 for short totals
        totalWorkTimeHours: parseFloat((totalWorkTime / 3600000).toFixed(1)),
        totalIdleTimeMs: totalIdleTime,
        totalIdleTimeHours: parseFloat((totalIdleTime / 3600000).toFixed(1)),
        averageFocusScore: avgFocusScore,
        recentSessions,
        // today's aggregates
        todayWorkTimeMs: todayWorkMs,
        todayWorkTimeMin: Math.round(todayWorkMs / 60000),
        todayIdleTimeMs: todayIdleMs,
        todayIdleTimeMin: Math.round(todayIdleMs / 60000),
        todayAverageFocus: todayAvgFocus
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching dashboard data' });
  }
};

const getSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user.id }).sort({ createdAt: -1 });
    const data = sessions.map(s => ({
      id: s._id,
      userId: s.user,
      workTime: s.workTime || ((s.duration || 0) - (s.idleTime || 0)),
      idleTime: s.idleTime || 0,
      readingTime: s.readingTime || 0,
      studyMode: s.studyMode || 'ONLINE',
      totalTime: s.duration || 0,
      focusScore: typeof s.focusScore === 'number' ? s.focusScore : (s.duration > 0 && s.idleTime ? Math.round((1 - s.idleTime / s.duration) * 100) : 100),
      createdAt: s.createdAt,
      startTime: s.startTime,
      endTime: s.endTime
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching sessions', error);
    res.status(500).json({ message: 'Server error fetching sessions' });
  }
};

const getStreak = async (req, res) => {
  try {
    const u = await User.findById(req.user.id).select('streakCount lastActiveDate');
    if (!u) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, streak: u.streakCount || 0, lastActiveDate: u.lastActiveDate });
  } catch (error) {
    console.error('Error fetching streak', error);
    res.status(500).json({ message: 'Server error fetching streak' });
  }
};

module.exports = { getStats, startSession, endSession, getSessionInsights, getDashboardData, getSessions, getStreak };


