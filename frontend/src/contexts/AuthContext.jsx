import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth.js';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initial load
  useEffect(() => {
    const initAuth = async () => {
      const token = authService.getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      // Try to get fresh profile from server so UI reflects the logged in user immediately
      try {
        const profile = await authService.getProfile();
        const u = profile?.user || profile;
        if (u) {
          setUser(u);
          localStorage.setItem('user', JSON.stringify(u));
          setIsAuthenticated(true);
        }
      } catch (e) {
        if (e?.response?.status === 401) {
          // Token invalid - logout
          console.warn('Token invalid during initAuth:', e?.message);
          authService.logout();
          setIsAuthenticated(false);
        } else {
          // Network/DB error 500 - use cached user
          console.warn('Profile fetch failed (DB?), using cached user:', e?.response?.status, e?.message);
          const cached = authService.getCurrentUser();
          if (cached && authService.getToken()) {
            setUser(cached);
            setIsAuthenticated(true);
          } else {
            setIsAuthenticated(false);
          }
        }
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Listen for storage changes (other tabs)
  useEffect(() => {
    const handleStorageChange = () => {
      const currentUser = authService.getCurrentUser();
      const token = authService.getToken();
      setUser(currentUser);
      setIsAuthenticated(!!token);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);


  // Wrap auth methods so the context state is updated after actions
  const login = async (credentials) => {
    const res = await authService.login(credentials);
    if (res?.success) {
      const u = res.user || (res.data && res.data.user) || authService.getCurrentUser();
      setUser(u);
      setIsAuthenticated(true);
    }
    return res;
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res?.success) {
      const u = res.user || (res.data && res.data.user) || authService.getCurrentUser();
      setUser(u);
      setIsAuthenticated(true);
    }
    return res;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setIsAuthenticated(false);
  };

  const updateProfile = async (payload) => {
    const res = await authService.updateProfile(payload);
    if (res?.success && res.user) {
      setUser(res.user);
      localStorage.setItem('user', JSON.stringify(res.user));
    }
    return res;
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
    updateProfile,
  };

  if (loading) {
    return (
      <div className="loading">Loading...</div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

