import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  FiHome, FiCheckSquare, FiClock, FiBarChart2, FiLogOut 
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext.jsx';  // adjusted path since relative from components

const Sidebar = ({ isOpen, onClose, onToggle }) => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const navigate = useNavigate();

  const menuItems = [
    { icon: FiHome, label: 'Dashboard', path: '/dashboard' },
    { icon: FiCheckSquare, label: 'Tasks', path: '/tasks' },
    { icon: FiClock, label: 'Sessions', path: '/sessions' },
    { icon: FiBarChart2, label: 'Analytics', path: '/analytics' },
  ];

  return (
    <>
      {/* Mobile overlay */}
      <div className={`fixed inset-0 z-40 lg:hidden bg-black/50 ${isOpen ? 'block' : 'hidden'}`} onClick={onClose} />
      <aside className={`
        fixed lg:static lg:translate-x-0 z-50 h-screen w-64 bg-white/90 backdrop-blur-xl border-r border-gray-200 shadow-xl lg:shadow-2xl transition-all duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        flex flex-col
      `}>
        {/* Logo */}
        <div className="p-8 border-b border-gray-100">
          <h1 className="text-2xl font-black bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
            Productivity Tracker
          </h1>
        </div>

  {/* Menu */}
  {/* add extra bottom padding so the logout button doesn't overlap menu items */}
  <nav className="p-4 pb-28 space-y-2 mt-4">
          {menuItems.map(({ icon: Icon, label, path }) => (
            <Link
              key={path}
              to={path}
              className={`
                flex items-center gap-4 p-4 rounded-2xl text-gray-700 hover:bg-blue-50 hover:text-blue-600 hover:shadow-lg transition-all duration-200 group
                ${location.pathname === path ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-blue-500/25' : ''}
              `}
              onClick={onClose}
            >
              <Icon className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="font-semibold">{label}</span>
            </Link>
          ))}
        </nav>

        {/* Logout placed at the bottom via normal flow (flex) to avoid overlap */}
        <div className="p-6">
          <button
            onClick={() => { logout(); navigate('/login'); onClose && onClose(); }}
            className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]"
          >
            <FiLogOut className="w-6 h-6" />
            <span className="font-semibold">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

