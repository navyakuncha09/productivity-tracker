import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import Card from '../components/Card.jsx';
import statsService from '../services/stats.js';

const Profile = () => {
  const { user, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [sessionsCount, setSessionsCount] = useState(0);
  const [totalStudyMin, setTotalStudyMin] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (user) setForm({ name: user.name || '', email: user.email || '', currentPassword: '', newPassword: '' });
  }, [user]);

  useEffect(() => {
    let mounted = true;
    const loadStats = async () => {
      try {
        const resp = await statsService.getSessions();
        const data = resp?.data || resp;
        if (!mounted) return;
        const list = data || [];
        setSessionsCount(list.length);
        const totalMs = list.reduce((s, it) => s + (it.workTime || it.totalTime || it.duration || 0), 0);
        setTotalStudyMin(Math.round(totalMs / 60000));
        try {
          const st = await statsService.getStreak();
          setStreak(st?.streak || 0);
        } catch (e) {
          // ignore
        }
      } catch (e) {
        console.error('Failed to load sessions for profile', e);
      }
    };
    loadStats();
    return () => { mounted = false; };
  }, []);

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const payload = { name: form.name, email: form.email };
      if (form.newPassword) payload.newPassword = form.newPassword, payload.currentPassword = form.currentPassword;
      const res = await updateProfile(payload);
      if (res?.success) {
        setMessage({ type: 'success', text: 'Profile updated' });
        setForm(prev => ({ ...prev, currentPassword: '', newPassword: '' }));
      } else {
        setMessage({ type: 'error', text: res?.message || 'Update failed' });
      }
    } catch (e) {
      console.error('Profile save error', e);
      setMessage({ type: 'error', text: e?.response?.data?.message || e.message || 'Save failed' });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-6 mb-8">
        <div className="w-24 h-24 rounded-2xl bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">{(user?.name || 'U')[0]?.toUpperCase()}</div>
        <div>
          <h1 className="text-3xl font-bold">{user?.name || 'User'}</h1>
          <p className="text-sm text-gray-500">Member since {user?._createdAt ? new Date(user._createdAt).toLocaleDateString() : '—'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card title="Sessions" value={`${sessionsCount}`} color="indigo" />
        <Card title="Total Study" value={`${totalStudyMin} min`} color="purple" />
        <Card title="Streak" value={`${streak} days`} color="orange" />
        <Card title="Avg Session" value={`${(sessionsCount>0)?Math.round(totalStudyMin/sessionsCount):0} min`} color="emerald" />
      </div>

      <div className="bg-white p-6 rounded-2xl shadow mb-6">
        <h2 className="text-xl font-semibold mb-4">Edit Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input name="name" value={form.name} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input name="email" value={form.email} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2" />
          </div>
        </div>

        <div className="mt-4 border-t pt-4">
          <h3 className="text-sm font-medium text-gray-800 mb-2">Change Password</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700">Current Password</label>
              <input name="currentPassword" type="password" value={form.currentPassword} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2" />
            </div>
            <div>
              <label className="block text-sm text-gray-700">New Password</label>
              <input name="newPassword" type="password" value={form.newPassword} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-200 shadow-sm p-2" />
            </div>
          </div>
        </div>

        {message && (
          <div className={`mt-4 p-3 rounded ${message.type==='success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{message.text}</div>
        )}

        <div className="mt-4 flex items-center gap-3">
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-2xl hover:bg-blue-700">{saving ? 'Saving...' : 'Save changes'}</button>
          <button onClick={handleLogout} className="px-4 py-2 bg-red-100 text-red-700 rounded-2xl">Logout</button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
