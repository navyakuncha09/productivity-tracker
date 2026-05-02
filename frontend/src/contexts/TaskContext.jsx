import React, { createContext, useContext, useReducer, useEffect } from 'react';

const TaskContext = createContext();

const taskReducer = (state, action) => {
  switch (action.type) {
    case 'SET_TASKS':
      return action.payload;
    case 'ADD_TASK':
      return [action.payload, ...state];
    case 'TOGGLE_TASK':
      return state.map(task => 
        task.id === action.payload 
          ? { ...task, completed: !task.completed }
          : task
      );
    case 'EDIT_TASK':
      return state.map(task => 
        task.id === action.payload.id 
          ? { ...task, ...action.payload }
          : task
      );
    case 'DELETE_TASK':
      return state.filter(task => task.id !== action.payload);
    default:
      return state;
  }
};

export const TaskProvider = ({ children }) => {
  const [tasks, dispatch] = useReducer(taskReducer, []);

  // Initialize tasks from localStorage if available, otherwise fallback to mock
  useEffect(() => {
    try {
      const raw = localStorage.getItem('tasks');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          dispatch({ type: 'SET_TASKS', payload: parsed });
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to load tasks from localStorage', e);
    }

    const mockTasks = [
      { id: Date.now(), title: 'Welcome task', completed: false, priority: 'medium' }
    ];
    dispatch({ type: 'SET_TASKS', payload: mockTasks });
  }, []);

  // Persist tasks to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('tasks', JSON.stringify(tasks));
    } catch (e) {
      console.warn('Failed to save tasks to localStorage', e);
    }
  }, [tasks]);

  const value = {
    tasks,
    // addTask accepts either a string (title) or an object { title, priority, dueDate }
    addTask: (payload) => {
      if (typeof payload === 'string') {
        dispatch({ type: 'ADD_TASK', payload: { id: Date.now(), title: payload, completed: false, priority: 'medium' } });
      } else if (typeof payload === 'object' && payload !== null) {
        const task = {
          id: payload.id || Date.now(),
          title: payload.title || 'Untitled Task',
          completed: !!payload.completed,
          priority: payload.priority || 'medium',
          dueDate: payload.dueDate || null
        };
        dispatch({ type: 'ADD_TASK', payload: task });
      }
    },
    toggleTask: (id) => dispatch({ type: 'TOGGLE_TASK', payload: id }),
    editTask: (payload) => {
      // payload: { id, title?, priority?, dueDate? }
      if (!payload || !payload.id) return;
      dispatch({ type: 'EDIT_TASK', payload });
    },
    deleteTask: (id) => dispatch({ type: 'DELETE_TASK', payload: id }),
    dispatch
  };

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used within TaskProvider');
  }
  return context;
};

