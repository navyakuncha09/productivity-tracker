const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const mongoose = require('mongoose'); 

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const connectDB = async (retries = 5) => {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('MongoDB connected successfully');
      return;
    } catch (error) {
      console.error(`MongoDB connection attempt ${i + 1} failed:`, error.message);
      if (i === retries - 1) {
        throw new Error('Max retries reached. MongoDB connection failed - check Atlas IP whitelist and MONGO_URI in .env');
      }
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
};


// Middleware
app.use(helmet());
// Allow CORS from dev frontends (echo origin). Using origin: true in dev
// so requests from localhost/127.0.0.1 variants are accepted and the
// Access-Control-Allow-Origin header will reflect the request origin.
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json({ limit: '10kb' })); 

console.log('🔄 Loading stats routes...');
try {
  app.use('/api/stats', require('./routes/stats'));
  console.log('✅ Stats routes loaded');
} catch (err) {
  console.error('❌ Stats routes failed:', err.message);
}

console.log('🔄 Loading auth routes...');
try {
  app.use('/api/auth', require('./routes/auth'));
  console.log('✅ Auth routes loaded');
} catch (err) {
  console.error('❌ Auth routes failed:', err.message);
}

// Duplicate CORS/JSON removed - fixed


// Debug endpoints
app.get('/api/debug/db', async (req, res) => {
  try {
    const Session = require('./models/Session');
    const User = require('./models/User');
    const sessions = await Session.countDocuments();
    const users = await User.countDocuments();
    res.json({ sessions, users, message: 'DB counts' });
  } catch (e) {
    res.json({ error: e.message });
  }
});



// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Productivity Tracker Backend API' });
});

const startServer = async () => {
  await connectDB();
  console.log('✅ MongoDB connected and ready');
  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
  });
};

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

startServer().catch(console.error);

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});
