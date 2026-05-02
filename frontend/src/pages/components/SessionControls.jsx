import { useState, useCallback } from 'react';

import StudyMonitor from '../../components/StudyMonitor.jsx';

const SessionControls = ({
  sessionActive,
  sessionStatus,
  sessionError,
  onStartSession,
  onEndSession,
  currentState,
  isTracking,
  focusScore,
  workTime,
  idleTime,
  isDrowsy,
  drowsyTime,
  earValue,
  alerts,
  videoRef,
  toggleAiMonitor,
  aiEnabled,
  msSinceActivity,
  msSinceLastFace,
  videoReadyState,
  detectionConsec,
  faceDetected
}) => {
  return (
    <div className="max-w-md mx-auto mb-20">
      <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-8 text-center border border-white/50 shadow-xl">
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Smart Work Session</h3>
        <div className="space-y-2 mb-6">
          <div className={`inline-flex items-center px-6 py-3 rounded-full font-semibold ${
            sessionActive && isTracking ? 
              currentState === 'WORKING' ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-200' :
              currentState === 'DISTRACTED' ? 'bg-orange-100 text-orange-700 border-2 border-orange-200' :
              currentState === 'DROWSY' ? 'bg-red-100 text-red-700 border-2 border-red-200 animate-pulse' :
              'bg-yellow-100 text-yellow-700 border-2 border-yellow-200'
            : 'bg-gray-100 text-gray-700 border-2 border-gray-200'
          }`}>
            {sessionActive && isTracking ? `${currentState} 🟢` : 'Stopped 🔴'}
          </div>
          {sessionActive && isTracking && (
            <div className="text-sm text-gray-500 flex flex-wrap justify-center gap-2 mt-2">
              <span>Work: {Math.floor(workTime / 60)}m</span>
              <span>|</span>
              <span>Idle: {Math.floor(idleTime / 60)}m</span>
              <span>|</span>
              <span>Focus: {focusScore}%</span>
              {isDrowsy && (
                <>
                  <span>|</span>
                  <span className="text-red-600 font-semibold">Drowsy: {drowsyTime.toFixed(0)}s</span>
                </>
              )}
            </div>
          )}
          <p className="text-sm font-medium text-gray-700 mt-2">AI Monitor: ON 🧠</p>
        </div>
        
        <StudyMonitor
          isActive={sessionActive && isTracking}
          facePresent={faceDetected || false}
          currentState={currentState}
          focusScore={focusScore}
          isDrowsy={isDrowsy}
          drowsyTime={drowsyTime}
          earValue={earValue}
          alerts={alerts}
          onToggleCam={toggleAiMonitor}
          videoRef={videoRef}
          aiEnabled={aiEnabled}
          msSinceActivity={msSinceActivity}
          msSinceLastFace={msSinceLastFace}
          videoReadyState={videoReadyState}
          detectionConsec={detectionConsec}
        />

        <div className="space-x-4 mt-6">
          <button 
            onClick={onStartSession}
            disabled={sessionStatus === 'active'}
            className="px-8 py-3 bg-gradient-to-r from-emerald-400 to-emerald-600 hover:from-emerald-500 hover:to-emerald-700 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sessionStatus === 'active' ? 'Session Active' : 'Start Session'}
          </button>
          <button 
            onClick={onEndSession}
            disabled={sessionStatus !== 'active'}
            className="px-8 py-3 bg-gradient-to-r from-red-400 to-red-600 hover:from-red-500 hover:to-red-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            End Session
          </button>
        </div>
        {sessionError && (
          <p className="text-red-600 text-sm mt-3">{sessionError}</p>
        )}
      </div>
    </div>
  );
};

export default SessionControls;
