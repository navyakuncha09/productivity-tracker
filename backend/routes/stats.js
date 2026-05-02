const express = require('express');
const Session = require('../models/Session');
const { protect } = require('../middleware/auth');
const { getStats, getSessionInsights, getDashboardData, startSession, endSession, getSessions } = require('../controllers/statsController');
const { getStreak } = require('../controllers/statsController');


const router = express.Router();

router.get('/', protect, getStats);
router.get('/insights', protect, getSessionInsights);
router.get('/dashboard', protect, getDashboardData);
router.get('/streak', protect, getStreak);
router.get('/sessions', protect, getSessions);
router.post('/sessions', protect, startSession);
router.put('/sessions/end', protect, endSession);

router.delete('/sessions/:id', protect, async (req, res) => {
  console.log(`Backend DELETE /session/${req.params.id} by user ${req.user?.id || 'unauth'}`);
  try {
    const session = await Session.findById(req.params.id);
    if (!session) {
      console.log(`Session ${req.params.id} not found`);
      return res.status(404).json({ message: 'Session not found' });
    }
    if (session.user.toString() !== req.user.id) {
      console.log(`Unauthorized: ${session.user} vs ${req.user.id}`);
      return res.status(403).json({ message: 'Not authorized' });
    }
    await Session.findByIdAndDelete(req.params.id);
    console.log(`Session ${req.params.id} deleted successfully`);
    res.json({ success: true, message: 'Session deleted' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Test endpoint to create quick session for debugging
router.post('/test-session', protect, async (req, res) => {
  try {
    const { duration = 60000 } = req.body; // default 1 min
    const session = await Session.create({ user: req.user.id, startTime: new Date(Date.now() - duration) });
    const endTime = new Date();
    const realDuration = endTime.getTime() - session.startTime.getTime();
    session.endTime = endTime;
    session.duration = realDuration;
    session.idleTime = Math.floor(realDuration * 0.1);
    await session.save();
    console.log(`TEST SESSION created for ${req.user.id}: ${realDuration}ms`);
    res.json({ success: true, session });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;


