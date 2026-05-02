import { useState, useEffect, useRef, useCallback } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// Use canonical CDN-hosted MediaPipe model (avoid local WASM path issues)
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-assets/face_landmarker.task';

let faceLandmarkerPromise = null;

const createFaceLandmarker = async () => {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = (async () => {
      // Use the correct FilesetResolver API for vision tasks and point at the
      // local wasm directory so the package initializes from local assets.
      if (!FilesetResolver || typeof FilesetResolver.forVisionTasks !== 'function') {
        throw new Error('FilesetResolver.forVisionTasks is not available in this build of @mediapipe/tasks-vision');
      }

  // Use CDN-hosted wasm files for FilesetResolver to avoid local path issues in dev
  const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm');

      const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL
        },
        runningMode: 'VIDEO',
        numFaces: 1
      });

      return faceLandmarker;
    })();
  }

  return faceLandmarkerPromise;
};

function useFaceDetection() {

  // Refs and state used by the hook
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const processingRef = useRef(false); // guard to prevent overlapping detectForVideo calls
  const detectionRAFRef = useRef(null);
  const lastFaceRef = useRef(0);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);

  // Load model singleton into a ref and attach to window for debug/inspection.
  useEffect(() => {
    (async () => {
      try {
        const landmarker = await createFaceLandmarker();
        faceLandmarkerRef.current = landmarker;
        try { faceLandmarkerRef.current.__isMediaPipe = true; } catch (e) {}
        try { window.FaceLandmarker = landmarker; } catch (e) {}
        console.log('✅ FaceLandmarker loaded and attached to window (MediaPipe)');
      } catch (error) {
        // The error here can sometimes be an Event from a <script> load failure.
        console.error('FaceLandmarker failed:', error);
        if (error && error.target && error.target.src) {
          console.error('Script load failed for:', error.target.src);
          console.error('Ensure the dev server is running and the wasm assets are reachable.');
        }
        // Strict MediaPipe-only policy: do NOT attempt any fallbacks.
        faceLandmarkerRef.current = null;
        try { setFaceDetected(false); } catch (e) {}
      }
    })();

    return () => {
      // model persists as a singleton; nothing to teardown here
    };
  }, []);


  // RequestAnimationFrame-driven loop to schedule detection without overlap
  // NOTE: do not include `detectFace` in the dependency array to avoid
  // a temporal-dead-zone ReferenceError during initialization. The
  // callback references `detectFace` at runtime after it's defined.
  const startDetectionLoop = useCallback(() => {
    if (detectionRAFRef.current) return;

    const loop = async () => {
      await detectFace();
      detectionRAFRef.current = requestAnimationFrame(loop);
    };

    detectionRAFRef.current = requestAnimationFrame(loop);
    console.log('🔄 Detection RAF loop started');
  }, []);

  const stopDetectionLoop = useCallback(() => {
    if (detectionRAFRef.current) {
      cancelAnimationFrame(detectionRAFRef.current);
      detectionRAFRef.current = null;
      console.log('⏹️ Detection RAF loop stopped');
    }
    processingRef.current = false;
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: 320, 
          height: 240, 
          facingMode: 'user',
          frameRate: 15
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      streamRef.current = stream;
  try { window.__faceStream = stream; } catch (e) {}
      setIsCameraOn(true);
      
      // Wait for video ready then start detection (only if video element is present)
      if (videoRef.current) {
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play().catch(() => {});
          }
        };
      } else {
        console.log('📹 Camera started but video element not mounted yet — will attach when available');
      }

      // Give the video a moment to initialize then start the detection loop.
      // startDetectionLoop is safe to call repeatedly (it no-ops if already running).
      setTimeout(() => {
        try { startDetectionLoop(); } catch (e) {}
      }, 700);

      console.log('📹 Camera started');
    } catch (error) {
      console.error('Camera start failed:', error);
      try { window.__faceCamError = error; } catch (e) {}
    }
  }, [startDetectionLoop]);

  const detectFace = useCallback(async () => {
    // Guard: require video element and MediaPipe landmarker
    if (!videoRef.current || !faceLandmarkerRef.current) {
      try { setFaceDetected(false); } catch (e) {}
      return;
    }

    // Only run when video has enough data
    if (videoRef.current.readyState < 2) {
      try { setFaceDetected(false); } catch (e) {}
      return;
    }

    // Prevent overlapping processing
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      const now = performance.now(); // strictly increasing timestamp per frame
      const detectFn = faceLandmarkerRef.current.detectForVideo;
      if (typeof detectFn !== 'function') {
        console.error('MediaPipe landmarker missing detectForVideo API');
        try { setFaceDetected(false); } catch (e) {}
        processingRef.current = false;
        return;
      }

      // Pass the high-resolution timestamp to detectForVideo
      const results = await detectFn.call(faceLandmarkerRef.current, videoRef.current, now);

      const landmarksCount = results?.faceLandmarks ? results.faceLandmarks.length : 0;
      if (landmarksCount > 0) {
        lastFaceRef.current = Date.now();
        try { setFaceDetected(true); } catch (e) {}
      } else {
        const isFacePresent = Date.now() - lastFaceRef.current < 1500; // 1.5s smoothing
        try { setFaceDetected(isFacePresent); } catch (e) {}
      }
    } catch (error) {
      // Catch detection errors, avoid crashing loop
      console.error('MediaPipe detection error:', error);
      try { setFaceDetected(false); } catch (e) {}
    } finally {
      processingRef.current = false;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      try { videoRef.current.pause(); } catch (e) {}
      videoRef.current.srcObject = null;
    }

    setIsCameraOn(false);
    try { setFaceDetected(false); } catch (e) {}
    stopDetectionLoop();
    console.log('📴 Camera stopped');
  }, [stopDetectionLoop]);

  const toggleCamera = useCallback(() => {
    if (isCameraOn) {
      stopCamera();
    } else {
      startCamera();
    }
  }, [isCameraOn, startCamera, stopCamera]);

  // Auto-start detection loop when camera ready and landmarker available
  useEffect(() => {
    if (isCameraOn && faceLandmarkerRef.current && videoRef.current?.readyState >= 2) {
      startDetectionLoop();
    }

    return () => {
      // no-op
    };
  }, [isCameraOn, startDetectionLoop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopDetectionLoop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [stopDetectionLoop]);

  return {
    faceDetected,
    isCameraOn,
    videoRef, // Expose for parent components (StudyMonitor)
    startCamera,
    stopCamera,
    toggleCamera
  };
}

export default useFaceDetection;

