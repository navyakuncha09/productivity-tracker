import { Navigate } from 'react-router-dom';
import authService from '../services/auth.js';
import { useState, useEffect } from 'react';

const ProtectedRoute = ({ children }) => {
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = authService.getCurrentUser();
    setIsAuth(!!user);
    setLoading(false);
  }, []);

  if (loading) return <div>Loading...</div>;

  return isAuth ? children : <Navigate to="/login" />;
};

export default ProtectedRoute;
