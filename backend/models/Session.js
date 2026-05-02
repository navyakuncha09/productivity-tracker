const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    default: null
  },

  duration: {
    type: Number, // milliseconds
    default: 0
  },
  idleTime: {
    type: Number, // milliseconds
    default: 0
  },
  workTime: {
    type: Number, // milliseconds
    default: 0
  },
  readingTime: {
    type: Number, // milliseconds
    default: 0
  },
  studyMode: {
    type: String,
    enum: ['ONLINE', 'OFFLINE'],
    default: 'ONLINE'
  },
  focusScore: {
    type: Number,
    default: 0
  },

  // Added fields for per-session counts/times (used by Dashboard daily totals)
  distractionCount: {
    type: Number,
    default: 0
  },
  drowsyCount: {
    type: Number,
    default: 0
  },
  drowsyTime: {
    type: Number, // milliseconds
    default: 0
  }

}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);

