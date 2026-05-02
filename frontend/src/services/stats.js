import axios from 'axios';
import authService from './auth.js';

const API_BASE = 'http://localhost:5000/api/stats';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const getDashboardData = async () => {
  const response = await api.get('/dashboard');
  return response.data;
};

const getSessions = async () => {
  const response = await api.get('/sessions');
  return response.data;
};

const getStreak = async () => {
  const response = await api.get('/streak');
  return response.data;
};

const getInsights = async () => {
  const response = await api.get('/insights');
  return response.data;
};

const startSession = async (studyMode = 'ONLINE') => {
  // send optional studyMode so backend can store session type
  const response = await api.post('/sessions', { studyMode });
  return response.data;
};

const endSession = async (workTime, idleTime, focusScore, drowsyTime = 0, readingTime = 0) => {
  // include optional readingTime for OFFLINE sessions (seconds or ms accepted)
  const response = await api.put('/sessions/end', { workTime, idleTime, focusScore, drowsyTime, readingTime });
  return response.data;
};

const deleteSession = async (sessionId) => {
  console.log('Frontend: Deleting session ID:', sessionId);
  try {
    const response = await api.delete(`/sessions/${sessionId}`);
    console.log('Frontend: Delete response:', response.data);
    return response.data;
  } catch (error) {
    console.error('Frontend delete error:', error.response?.status, error.response?.data);
    throw error;
  }
};

export default {
  getDashboardData,
  getInsights,
  getSessions,
  getStreak,
  startSession,
  endSession,
  deleteSession
};

