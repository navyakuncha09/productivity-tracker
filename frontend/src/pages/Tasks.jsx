import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar.jsx';
import Card from '../components/Card.jsx';
import '../App.css';
import usePomodoro from '../hooks/usePomodoro.js';
import { useNotifications } from '../contexts/NotificationContext.jsx';
import { useTasks } from '../contexts/TaskContext.jsx';

const Tasks = () => {
  const { tasks, addTask: contextAddTask, toggleTask: contextToggleTask, deleteTask: contextDeleteTask, editTask: contextEditTask } = useTasks();
  const [newTask, setNewTask] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Tasks are sourced from TaskContext (global). No local persistence logic here.

  const addTask = (e) => {
    e.preventDefault();
    if (newTask.trim()) {
      contextAddTask({ title: newTask.trim(), priority: newPriority || 'medium', dueDate: newDueDate || null });
      setNewTask('');
      setNewPriority('medium');
      setNewDueDate('');
    }
  };

  const toggleTask = (id) => {
    contextToggleTask(id);
  };

  const deleteTask = (id) => {
    contextDeleteTask(id);
  };

  const startEdit = (id, title) => {
    setEditingId(id);
    setEditingTitle(title);
  };

  const saveEdit = (e) => {
    e.preventDefault();
    contextEditTask({ id: editingId, title: editingTitle.trim() });
    setEditingId(null);
    setEditingTitle('');
  };

  const pomodoro = usePomodoro();

  // expose controller globally so other parts of the app can hook into it if needed
  try { window.__pomodoroController = pomodoro; } catch (e) {}

  // Notifications
  const { addNotification } = useNotifications();

  // Keep track of which tasks we've already notified for which threshold
  const notifiedRef = React.useRef({});
  useEffect(() => {
    // load notified map from localStorage
    try {
      const raw = localStorage.getItem('taskDueNotified');
      if (raw) notifiedRef.current = JSON.parse(raw) || {};
    } catch (e) {}
  }, []);

  // Persist notified map whenever tasks change (clean completed ones)
  useEffect(() => {
    try {
      // remove entries for tasks that no longer exist or are completed
      const cleaned = {};
      tasks.forEach(t => {
        if (!t || t.completed) return;
        if (notifiedRef.current[t.id]) cleaned[t.id] = notifiedRef.current[t.id];
      });
      notifiedRef.current = cleaned;
      localStorage.setItem('taskDueNotified', JSON.stringify(notifiedRef.current));
    } catch (e) {}
  }, [tasks]);

  // Check due dates periodically and notify when thresholds are crossed
  useEffect(() => {
    if (!addNotification) return;

    const THRESHOLDS = [
      { key: '24h', ms: 24 * 60 * 60 * 1000, message: (t,mins) => `Due in ${Math.ceil(mins/60)} hours: ${t.title}` },
      { key: '1h', ms: 60 * 60 * 1000, message: (t,mins) => `Due in ${Math.ceil(mins/60)} hour(s): ${t.title}` },
      { key: 'overdue', ms: 0, message: (t) => `Overdue: ${t.title}` }
    ];

    const check = () => {
      const now = Date.now();
      tasks.forEach(task => {
        if (!task || task.completed || !task.dueDate) return;

        const due = new Date(task.dueDate).getTime();
        if (isNaN(due)) return;
        const msUntil = due - now;

        for (const th of THRESHOLDS) {
          const already = (notifiedRef.current[task.id] || {})[th.key];
          if (th.key === 'overdue') {
            if (msUntil < 0 && !already) {
              addNotification({ type: 'warning', message: th.message(task) });
              notifiedRef.current[task.id] = { ...(notifiedRef.current[task.id] || {}), [th.key]: true };
            }
          } else {
            if (msUntil <= th.ms && msUntil > 0 && !already) {
              const mins = Math.max(1, Math.ceil(msUntil / (60 * 1000)));
              addNotification({ type: 'info', message: th.message(task, mins) });
              notifiedRef.current[task.id] = { ...(notifiedRef.current[task.id] || {}), [th.key]: true };
            }
          }
        }
      });

      try { localStorage.setItem('taskDueNotified', JSON.stringify(notifiedRef.current)); } catch (e) {}
    };

    // initial check
    check();
    const id = setInterval(check, 60 * 1000); // every minute
    return () => clearInterval(id);
  }, [tasks, addNotification]);

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.completed).length,
    pending: tasks.filter(t => !t.completed).length
  };

  const priorityColors = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-orange-100 text-orange-800',
    low: 'bg-green-100 text-green-800'
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-purple-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-6 py-20">
          Loading tasks...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50 to-purple-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-black bg-linear-to-r from-gray-900 via-primary-600 to-secondary-600 bg-clip-text text-transparent mb-4">
            Tasks
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Manage your tasks and stay organized. Mark complete, edit, or delete.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card title="Total Tasks" value={stats.total.toString()} icon="📝" color="blue" />
          <Card title="Completed" value={stats.completed.toString()} icon="✅" color="emerald" />
          <Card title="Pending" value={stats.pending.toString()} icon="⏳" color="orange" />
        </div>

        {/* Add Task Form */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50 mb-12">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Add New Task</h3>
          {/* Quick suggestion templates useful for students */}
          <div className="mb-4 flex gap-2 flex-wrap">
            {[
              'Read chapter: Summarize key points (25m)',
              'Practice problem set (60m)',
              'Create 20 flashcards (15m)',
              'Review lecture notes (30m)',
              'Group study session (90m)'
            ].map((sug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setNewTask(sug)}
                className="px-3 py-1 bg-gray-100 text-sm rounded-full hover:bg-gray-200"
              >
                {sug}
              </button>
            ))}
          </div>

          <form onSubmit={addTask} className="flex gap-4 flex-col sm:flex-row">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Enter task title..."
              className="flex-1 px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary-200 focus:border-primary-400 placeholder-gray-400"
              maxLength={100}
            />
            <div className="flex gap-2 items-center">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-xl bg-white text-sm"
                aria-label="Priority"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-xl bg-white text-sm"
                aria-label="Due date"
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary px-8 py-4 whitespace-nowrap shadow-xl hover:shadow-2xl text-lg font-semibold"
            >
              Add Task
            </button>
          </form>
        </div>

        {/* Tasks List */}
        <div className="space-y-4">
          {tasks.map(task => (
            <div key={task.id} className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 shadow-xl hover:shadow-2xl transition-all border border-white/50 group">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => toggleTask(task.id)}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all ${
                    task.completed 
                      ? 'bg-emerald-500 text-white shadow-emerald-400 hover:scale-105' 
                      : 'bg-gray-100 text-gray-500 border-2 border-gray-200 hover:border-emerald-400 hover:bg-emerald-50 hover:scale-105'
                  }`}
                >
                  {task.completed ? '✅' : '○'}
                </button>
                {editingId === task.id ? (
                  <form onSubmit={saveEdit} className="flex-1 flex gap-3">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500"
                      autoFocus
                    />
                    <button type="submit" className="btn-primary px-6 py-3 text-sm">Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className="px-6 py-3 text-gray-500 hover:text-gray-700 text-sm">Cancel</button>
                  </form>
                ) : (
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className={`font-bold px-3 py-1 rounded-full text-xs ${task.completed ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                        {task.title}
                      </h4>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${priorityColors[task.priority || 'medium']}`}>
                        {task.priority?.toUpperCase() || 'MED'}
                      </span>
                    </div>
                    {task.dueDate && (
                      <div className="text-xs text-gray-500 mt-2">Due: {new Date(task.dueDate).toLocaleDateString()}</div>
                    )}
                  </div>
                )}
                {!task.completed && (
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => startEdit(task.id, task.title)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl hover:scale-110 transition-all"
                      title="Edit"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => {
                        try { pomodoro.startPomodoro(); } catch (e) {}
                        try { window.dispatchEvent(new CustomEvent('pomodoro-start', { detail: { taskId: task.id } })); } catch (e) {}
                      }}
                      className="p-2 text-purple-600 hover:bg-purple-50 rounded-xl hover:scale-110 transition-all"
                      title="Start Pomodoro"
                    >
                      ⏱️
                    </button>
                    <button
                      onClick={() => deleteTask(task.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-xl hover:scale-110 transition-all"
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {tasks.length === 0 && (
            <div className="text-center py-20">
              <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-3xl flex items-center justify-center">
                📝
              </div>
              <h3 className="text-2xl font-bold text-gray-700 mb-2">No tasks yet</h3>
              <p className="text-gray-500 mb-8">Get started by adding your first task above.</p>
              <button className="btn-primary px-8 py-4 text-lg">Add First Task</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Tasks;

