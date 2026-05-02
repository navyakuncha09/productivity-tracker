import React from 'react';

// Simple mode toggle component: ONLINE / OFFLINE
// Props:
// - mode: 'ONLINE' | 'OFFLINE'
// - onChange: function(newMode)

const ModeToggle = ({ mode = 'ONLINE', onChange = () => {} }) => {
  return (
    <div className="inline-flex items-center bg-gray-100 rounded-md p-1">
      <button
        onClick={() => onChange('ONLINE')}
        className={`px-3 py-1 rounded-md text-sm font-medium ${mode === 'ONLINE' ? 'bg-white shadow text-blue-600' : 'text-gray-600'}`}
      >
        ONLINE
      </button>
      <button
        onClick={() => onChange('OFFLINE')}
        className={`ml-1 px-3 py-1 rounded-md text-sm font-medium ${mode === 'OFFLINE' ? 'bg-white shadow text-blue-600' : 'text-gray-600'}`}
      >
        OFFLINE
      </button>
    </div>
  );
};

export default ModeToggle;
