import fs from 'fs';
import { promises as fsp } from 'fs';
import path from 'path';
import https from 'https';

// Compute paths relative to current working directory (invoke this script from project root)
const frontendRoot = path.resolve(process.cwd(), 'frontend');
const srcWasmDir = path.join(frontendRoot, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const destDir = path.join(frontendRoot, 'public', 'mediapipe');
const destWasmDir = path.join(destDir, 'wasm');
const modelUrl = 'https://storage.googleapis.com/mediapipe-assets/face_landmarker.task';
const modelDest = path.join(destDir, 'face_landmarker.task');

async function copyDir(src, dest) {
  try {
    // Use fs.cp if available (Node 16+)
    if (fs.cp) {
      await fsp.mkdir(dest, { recursive: true });
      await fsp.cp(src, dest, { recursive: true });
      console.log('Copied', src, '->', dest);
      return;
    }

    // Fallback: manual recursive copy
    await fsp.mkdir(dest, { recursive: true });
    const entries = await fsp.readdir(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        await copyDir(srcPath, destPath);
      } else {
        await fsp.copyFile(srcPath, destPath);
      }
    }
    console.log('Copied (manual) ', src, '->', dest);
  } catch (err) {
    throw err;
  }
}

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode >= 400) {
        return reject(new Error(`Download failed: ${res.statusCode} ${res.statusMessage}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

(async () => {
  try {
    console.log('Setting up MediaPipe assets...');

    // Ensure dest directories exist
    await fsp.mkdir(destWasmDir, { recursive: true });

    // Copy wasm directory from node_modules
    if (fs.existsSync(srcWasmDir)) {
      console.log('Found local @mediapipe/tasks-vision wasm at', srcWasmDir);
      await copyDir(srcWasmDir, destWasmDir);
    } else {
      console.warn('Local @mediapipe/tasks-vision wasm not found at', srcWasmDir);
      console.warn('If you have @mediapipe/tasks-vision installed, ensure node_modules exists and re-run this script.');
    }

    // Download model if missing
    if (!fs.existsSync(modelDest)) {
      console.log('Downloading face_landmarker.task ->', modelDest);
      await downloadFile(modelUrl, modelDest);
      console.log('Downloaded model to', modelDest);
    } else {
      console.log('Model already present at', modelDest);
    }

    console.log('MediaPipe setup complete. Restart your dev server and try again.');
  } catch (err) {
    console.error('MediaPipe setup failed:', err);
    process.exitCode = 1;
  }
})();
