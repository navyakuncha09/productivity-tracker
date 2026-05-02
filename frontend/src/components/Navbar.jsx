import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiUser, FiLogOut, FiBell, FiChevronDown, FiX } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useNotifications } from '../contexts/NotificationContext.jsx';

const Navbar = ({ onToggleSidebar }) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { unreadCount, notifications, markAllRead, setOpenCenter } = useNotifications();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/tasks') return 'Tasks';
    if (path === '/sessions') return 'Sessions';
    if (path === '/analytics') return 'Analytics';
    return 'Productivity Tracker';
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left: Mobile hamburger + Title */}
          <div className="flex items-center space-x-4">
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-700 hover:text-blue-600"
            >
              <FiMenu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {getPageTitle()}
            </h1>
          </div>

          {/* Right: Notifications + Profile dropdown */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <button className="p-2 rounded-xl hover:bg-gray-100 transition-colors relative" onClick={() => setNotificationOpen(!notificationOpen)}>
                <FiBell className="w-6 h-6 text-gray-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs text-white flex items-center justify-center font-bold shadow-lg">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {notificationOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2 max-h-96 overflow-y-auto z-50" style={{animation: 'fadeInDown 0.2s ease-out'}}>
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="font-bold text-lg text-gray-900">Notifications</h3>
                      <button onClick={markAllRead} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                        Mark all read
                      </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-gray-500 text-center">No notifications</p>
                  ) : (
                    notifications.map(notif => (
                      <div key={notif.id} className={`px-4 py-4 border-b border-gray-50 hover:bg-gray-50 ${notif.type === 'drowsy' ? 'bg-red-50 border-red-100' : 'bg-blue-50 border-blue-100'}`}>
                        <div className="flex items-start space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-white shadow-lg ${notif.type === 'drowsy' ? 'bg-red-500' : 'bg-blue-500'}`}>
                            {notif.type === 'drowsy' ? '😴' : '👀'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm leading-tight">{notif.message}</p>
                            <p className="text-xs text-gray-500 mt-1">{new Date(notif.timestamp).toLocaleTimeString()}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div className="px-4 py-3 border-t border-gray-100">
                    <button onClick={() => { setOpenCenter(true); setNotificationOpen(false); }} className="w-full text-left text-sm text-gray-700 hover:text-blue-600">Open Notification Center</button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-100 transition-colors group"
              >
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-white font-semibold text-sm shadow-lg group-hover:scale-105 transition-transform">
                  {user?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="hidden md:block">
                  <p className="font-semibold text-gray-900 text-sm">{user?.name || 'User'}</p>
                  <p className="text-xs text-gray-500">Admin</p>
                </div>
                <FiChevronDown className="w-4 h-4 text-gray-500 group-hover:rotate-180 transition-transform" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-200 py-2 z-50" style={{animation: 'fadeInDown 0.2s ease-out'}}>
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="font-semibold text-gray-900">{user?.name || 'User'}</p>
                    <p className="text-sm text-gray-500">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => { navigate('/profile'); setProfileOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 rounded-xl transition-colors"
                  >
                    <FiUser className="w-5 h-5" />
                    Profile
                  </button>
                  <button
                    onClick={() => { logout(); navigate('/login'); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-red-50 rounded-xl text-red-600 hover:text-red-700 transition-colors"
                  >
                    <FiLogOut className="w-5 h-5" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

