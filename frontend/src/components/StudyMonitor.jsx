import { useRef, useEffect, useState, useCallback } from 'react';

const StudyMonitor = ({ 
  isActive, 
  facePresent, 
  currentState, 
  focusScore,
  isDrowsy,
  drowsyTime,
  earValue,
  onToggleCam, 
  alerts,
  videoRef: externalVideoRef,
  aiEnabled = false,
  msSinceActivity,
  msSinceLastFace,
  videoReadyState,
  detectionConsec
}) => {
  const videoRef = externalVideoRef || useRef(null);
  const canvasRef = useRef(null);
  const [camEnabled, setCamEnabled] = useState(false);

  // Create hidden canvas for face detection
  useEffect(() => {
    if (canvasRef.current && videoRef.current) {
      canvasRef.current.width = 640;
      canvasRef.current.height = 480;
    }
  }, [videoRef]);

  const toggleCamera = useCallback(() => {
    if (onToggleCam) {
      onToggleCam(!camEnabled);
    }
    setCamEnabled(prev => !prev);
  }, [onToggleCam, camEnabled]);

  // Sync local camEnabled with aiEnabled prop (so camera shows automatically when AI monitor is enabled)
  useEffect(() => {
    if (aiEnabled) {
      setCamEnabled(true);
      // attempt to play if video exists
      if (videoRef.current) videoRef.current.play().catch(() => {});
    } else {
      setCamEnabled(false);
    }
  }, [aiEnabled]);


  // Alert messages
  const alertMessages = {
    distracted: '👀 You are distracted',
    drowsy: '😴 You seem tired. Take a break!',
    focusback: '😊 Focus back!',
    takebreak: '☕ Take a break'
  };

  useEffect(() => {
    if (videoRef.current) videoRef.current.play().catch(console.error);
  }, []);

  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Status class helper
  const getStatusClass = (state) => {
    switch (state) {
      case 'WORKING':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'DISTRACTED':
        return 'bg-orange-100 text-orange-800 border-orange-200 animate-pulse';
      case 'DROWSY':
        return 'bg-red-100 text-red-800 border-red-200 animate-pulse shadow-md';
      case 'IDLE':
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/50 shadow-2xl max-w-sm w-full">
      {/* Webcam Container */}
      <div className="relative mb-4">
        <div 
          className={`w-full h-48 rounded-2xl overflow-hidden bg-gradient-to-br ${
            camEnabled ? 'from-blue-500 to-purple-600 shadow-lg' : 'from-gray-200 to-gray-300'
          } flex items-center justify-center`}
        >
          {camEnabled ? (
            <>
              <video
                ref={videoRef}
                autoPlay 
                muted
                playsInline
                className="w-full h-full object-cover rounded-2xl"
                style={{ transform: 'scaleX(-1)' }}
              />
              <canvas 
                ref={canvasRef}
                className="absolute opacity-0 w-0 h-0"
                aria-hidden="true"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`w-24 h-24 rounded-full border-4 shadow-lg flex items-center justify-center text-2xl font-bold ${
                  facePresent 
                    ? (isDrowsy ? 'border-red-400 bg-red-500/20 animate-pulse' : 'border-green-400 bg-green-500/20') 
                    : 'border-yellow-400 bg-yellow-500/20 animate-pulse'
                }`}>
                  {facePresent ? (isDrowsy ? '😴' : '👤') : '❓'}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full mx-auto mb-2 flex items-center justify-center text-3xl">
                📷
              </div>
              <p className="text-gray-600 font-medium">Camera Off</p>
            </div>
          )}
        </div>
        
        {/* Toggle Button */}
        <button
          onClick={toggleCamera}
          className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 text-white px-6 py-2 rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 w-full max-w-xs"
        >
          {camEnabled ? '🛑 Stop Camera' : '🎥 Enable AI Monitor'}
        </button>
      </div>

      {/* Status Card */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-gray-900 text-lg">Status:</span>
          <span 
            className={`px-4 py-2 rounded-full font-bold text-sm uppercase tracking-wide ${getStatusClass(currentState)}`}
          >
            {currentState}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="text-center p-3 bg-gray-50/50 rounded-xl">
            <div className="font-bold text-2xl text-primary-600">{focusScore?.toFixed(0) || 0}%</div>
            <div className="text-gray-600">Focus</div>
          </div>
          <div className="text-center p-3 bg-gray-50/50 rounded-xl">
            <div className="font-bold text-xl">{facePresent ? '✅' : '❌'}</div>
            <div className="text-gray-600 text-xs">Face</div>
          </div>
          {isDrowsy && (
            <>
              <div className="text-center p-3 bg-red-50/50 rounded-xl col-span-2">
                <div className="font-bold text-lg text-red-600">EAR: {earValue.toFixed(2)}</div>
                <div className="text-red-600 text-sm">Drowsy Time: {drowsyTime.toFixed(0)}s</div>
              </div>
            </>
          )}
        </div>

        {/* Debug info: show activity/face timing for troubleshooting */}
        <div className="mt-3 text-xs text-gray-600">
          <div>aiEnabled: {String(aiEnabled)}</div>
          <div>camEnabled: {String(camEnabled)}</div>
          <div>msSinceActivity: {typeof msSinceActivity === 'number' ? Math.round(msSinceActivity) + ' ms' : '—'}</div>
          <div>msSinceLastFace: {typeof msSinceLastFace === 'number' ? (msSinceLastFace === Infinity ? '∞' : Math.round(msSinceLastFace) + ' ms') : '—'}</div>
          <div>video readyState: {typeof videoReadyState === 'number' ? videoReadyState : (videoRef.current ? videoRef.current.readyState : 'no video')}</div>
          <div>detectionConsec: {typeof detectionConsec === 'number' ? detectionConsec : '—'}</div>
        </div>

        {/* Active Alert */}
        {alerts && alerts.length > 0 && (
          <div className="p-4 bg-gradient-to-r rounded-2xl font-bold text-white text-center animate-bounce shadow-lg mt-3">
            {alertMessages[alerts[0]] || alerts[0]}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudyMonitor;
