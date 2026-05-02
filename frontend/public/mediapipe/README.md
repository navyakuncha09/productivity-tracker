Hosting MediaPipe assets locally

This folder is intentionally empty here. To run MediaPipe FaceLandmarker locally (no CDN), place the required files under this folder as follows:

1) WASM files
   - Copy the `wasm` folder from the `@mediapipe/tasks-vision` package into `public/mediapipe/wasm/`.
   - Example (when `@mediapipe/tasks-vision` is installed):

     # from project root
     cp -r node_modules/@mediapipe/tasks-vision/wasm frontend/public/mediapipe/wasm

   - Ensure files such as `vision_wasm_internal.js` and `.wasm` files are present in that directory.

2) Model file
   - Place the MediaPipe FaceLandmarker model file at:
     `frontend/public/mediapipe/face_landmarker.task`

   - You can download the canonical model used by MediaPipe from their storage (example):
     https://storage.googleapis.com/mediapipe-assets/face_landmarker.task

   - Example (download):

     # from project root
     mkdir -p frontend/public/mediapipe
     curl -L -o frontend/public/mediapipe/face_landmarker.task \
       "https://storage.googleapis.com/mediapipe-assets/face_landmarker.task"

Notes
- The hook expects the wasm files to be served at `/mediapipe/wasm` and the model at `/mediapipe/face_landmarker.task`.
- After placing these files, restart the dev server so Vite serves them from the public directory.
- No CDN usage is required; this keeps requests local and avoids CORS issues.
