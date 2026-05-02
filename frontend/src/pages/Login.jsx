import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FaFacebookF, FaTwitter, FaGoogle, FaUser, FaLock, FaEnvelope } from "react-icons/fa";
import authService from '../services/auth.js';

export default function Login() {
  const [credentials, setCredentials] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const validateLogin = () => {
    if (!credentials.email.trim()) return 'Email is required';
    if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(credentials.email)) return 'Invalid email format';
    if (credentials.password.length < 6) return 'Password must be at least 6 characters';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateLogin();
    if (validationError) {
      setError(validationError);
      return;
    }
    const trimmedCredentials = {
      email: credentials.email.trim(),
      password: credentials.password
    };
    setLoading(true);
    setError('');
    try {
      await authService.login(trimmedCredentials);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center relative overflow-hidden"
      style={{
        backgroundImage:
          "linear-gradient(135deg, rgba(99,102,241,0.65) 0%, rgba(236,72,153,0.55) 50%, rgba(249,115,22,0.45) 100%), url('https://images.unsplash.com/photo-1501785888041-af3ef285b470')",
        backgroundBlendMode: 'overlay'
      }}
    >
      {/* Bright Overlay */}
  <div className="absolute inset-0 bg-linear-to-br from-indigo-700/50 via-pink-500/30 to-orange-400/20" />

      <div className="relative z-10 w-full max-w-sm mx-4">
        <div className="relative w-full bg-white/20 backdrop-blur-lg rounded-xl shadow-2xl overflow-hidden max-w-md mx-auto border border-white/20">
          
          {/* Top Gradient Header */}
          <div className="bg-linear-to-r from-indigo-500 via-fuchsia-500 to-rose-500 text-white text-center py-8 px-6">
            <h2 className="text-2xl font-extrabold">Productivity Tracker</h2>
            <p className="text-sm opacity-90">with Focus Analysis</p>

            {/* Social Icons */}
            <div className="flex justify-center space-x-4 mt-6">
              <FaFacebookF className="text-xl cursor-pointer hover:scale-110 hover:text-blue-400 transition-all duration-300 p-2 rounded-full hover:bg-white/20" />
              <FaTwitter className="text-xl cursor-pointer hover:scale-110 hover:text-cyan-400 transition-all duration-300 p-2 rounded-full hover:bg-white/20" />
              <FaGoogle className="text-xl cursor-pointer hover:scale-110 hover:text-red-400 transition-all duration-300 p-2 rounded-full hover:bg-white/20" />
            </div>
          </div>

          {/* Form */}
          <div className="p-8 space-y-5">
            {error && (
              <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-100 text-sm backdrop-blur-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div className="relative group">
                <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xl group-focus-within:text-primary-400 transition-colors" />
                <input
                  type="text"
                  placeholder="First Name"
                  value={credentials.name}
                  onChange={(e) => setCredentials(prev => ({...prev, name: e.target.value}))}
                  className="w-full pl-12 pr-4 py-4 bg-white/10 border border-white/30 rounded-xl backdrop-blur-sm text-white placeholder-gray-300 focus:ring-2 focus:ring-primary-400 focus:border-transparent transition-all duration-300 group-focus-within:border-primary-400"
                />
              </div>

              {/* Email */}
              <div className="relative group">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xl group-focus-within:text-primary-400 transition-colors" />
                <input
                  type="email"
                  placeholder="Email"
                  value={credentials.email}
                  onChange={(e) => setCredentials(prev => ({...prev, email: e.target.value}))}
                  className="w-full pl-12 pr-4 py-4 bg-white/10 border border-white/30 rounded-xl backdrop-blur-sm text-white placeholder-gray-300 focus:ring-2 focus:ring-primary-400 focus:border-transparent transition-all duration-300 group-focus-within:border-primary-400"
                  required
                />
              </div>

              {/* Password */}
              <div className="relative group">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xl group-focus-within:text-primary-400 transition-colors" />
                <input
                  type="password"
                  placeholder="Password"
                  value={credentials.password}
                  onChange={(e) => setCredentials(prev => ({...prev, password: e.target.value}))}
                  className="w-full pl-12 pr-4 py-4 bg-white/10 border border-white/30 rounded-xl backdrop-blur-sm text-white placeholder-gray-300 focus:ring-2 focus:ring-primary-400 focus:border-transparent transition-all duration-300 group-focus-within:border-primary-400"
                  required
                />
              </div>

              {/* Submit Button */}
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-linear-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white font-bold py-4 px-8 rounded-xl shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 transform disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-lg"
              >
                {loading ? (
                  <span className="flex items-center justify-center space-x-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                    </svg>
                    <span>Signing In...</span>
                  </span>
                ) : (
                  'GET STARTED'
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="text-center">
              <p className="text-sm text-gray-300">
                Don't have an account?{' '}
                <Link to="/register" className="font-bold text-primary-400 hover:text-primary-300 transition-colors">
                  Sign Up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

