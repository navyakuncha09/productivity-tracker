import axios from 'axios';

const API_BASE = '/api/auth';

const api = axios.create({
  baseURL: API_BASE,
});

// Request interceptor to add auth token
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

// Response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Optional: redirect to login in app
    }
    return Promise.reject(error);
  }
);

const setCredentials = (token, user) => {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
};

const getToken = () => localStorage.getItem('token');

const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

const register = async (userData) => {
  const response = await api.post('/register', userData);
  if (response.data.success) {
    setCredentials(response.data.token, response.data.user);
  }
  return response.data;
};

const login = async (credentials) => {
  const response = await api.post('/login', credentials);
  if (response.data.success) {
    setCredentials(response.data.token, response.data.user);
  }
  return response.data;
};

const getProfile = async () => {
  const response = await api.get('/profile');
  // return the user object for convenience
  return response.data?.user || response.data;
};

const updateProfile = async (payload) => {
  const response = await api.put('/profile', payload);
  // server returns { success: true, user: { ... } }
  if (response.data?.success && response.data.user) {
    // update stored user copy
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

const isAuthenticated = () => !!getToken();

export default {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  getCurrentUser,
  isAuthenticated,
  getToken,
  setCredentials
};
