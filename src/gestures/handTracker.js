import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// MediaPipe hand skeleton connection pairs
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Classifies hand landmarks into: 'fist' | 'open' | 'pinch' | 'neutral'.
 */
function classifyGesture(landmarks) {
  const wrist = landmarks[0];
  const palmSize = Math.max(dist2D(wrist, landmarks[9]), 0.05);

  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let extendedCount = 0;

  for (let i = 0; i < 4; i++) {
    const tipDist = dist2D(wrist, landmarks[tips[i]]);
    const pipDist = dist2D(wrist, landmarks[pips[i]]);
    if (tipDist > pipDist * 1.15) {
      extendedCount++;
    }
  }

  // Thumb check
  const thumbExtended = dist2D(landmarks[4], landmarks[17]) > dist2D(landmarks[3], landmarks[17]) * 1.12;
  if (thumbExtended) extendedCount++;

  // Pinch distance between thumb tip (#4) and index tip (#8) normalized by palm size
  const pinchRatio = dist2D(landmarks[4], landmarks[8]) / palmSize;

  if (pinchRatio < 0.36) {
    return 'pinch';
  }
  if (extendedCount >= 4) {
    return 'open';
  }
  if (extendedCount <= 1) {
    return 'fist';
  }
  return 'neutral';
}

export function createHandTracker(videoEl, canvasEl, callbacks = {}) {
  let handLandmarker = null;
  let stream = null;
  let active = false;
  let loading = false;
  let rafId = 0;
  let lastVideoTime = -1;

  // Stability hysteresis + pinch cooldown so every pinch opens exactly one fresh photo
  let lastStableGesture = 'none';
  let candidateGesture = 'none';
  let candidateFrames = 0;
  let pinchLocked = false;
  let lastPinchTime = 0;
  let noHandFrames = 0;
  const PINCH_COOLDOWN_MS = 480;

  const ctx = canvasEl ? canvasEl.getContext('2d') : null;

  async function ensureModel() {
    if (handLandmarker) return handLandmarker;
    if (callbacks.onStatus) callbacks.onStatus('正在加载手势模型...');
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
    );
    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
    });
    return handLandmarker;
  }

  function drawOverlay(landmarks) {
    if (!ctx || !canvasEl) return;
    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);
    if (!landmarks) return;

    ctx.save();
    // Mirror horizontally to match mirrored webcam preview
    ctx.translate(w, 0);
    ctx.scale(-1, 1);

    ctx.strokeStyle = 'rgba(84, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const [a, b] of HAND_CONNECTIONS) {
      const pa = landmarks[a];
      const pb = landmarks[b];
      ctx.beginPath();
      ctx.moveTo(pa.x * w, pa.y * h);
      ctx.lineTo(pb.x * w, pb.y * h);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.fillStyle = isTip ? '#ffe07d' : '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, isTip ? 3.6 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function loop() {
    if (!active) return;
    rafId = requestAnimationFrame(loop);

    if (!handLandmarker || videoEl.readyState < 2) return;
    const now = performance.now();
    if (videoEl.currentTime === lastVideoTime) return;
    lastVideoTime = videoEl.currentTime;

    let result = null;
    try {
      result = handLandmarker.detectForVideo(videoEl, now);
    } catch {
      return;
    }

    if (result && result.landmarks && result.landmarks.length > 0) {
      noHandFrames = 0;
      const lm = result.landmarks[0];
      drawOverlay(lm);

      // Palm center drives smooth scene orbit
      const palmX = (1 - lm[9].x) * 2 - 1; // mirrored [-1, 1]
      const palmY = lm[9].y * 2 - 1;
      if (callbacks.onHandMove) callbacks.onHandMove(palmX, palmY);

      const raw = classifyGesture(lm);
      // Add release hysteresis so slight finger jitter never double-fires a pinch
      const pinchRatio = dist2D(lm[4], lm[8]) / Math.max(dist2D(lm[0], lm[9]), 0.05);
      if (pinchLocked && pinchRatio > 0.44) {
        pinchLocked = false;
      }

      if (raw === candidateGesture) {
        candidateFrames++;
      } else {
        candidateGesture = raw;
        candidateFrames = 1;
      }

      if (candidateFrames >= 4 && raw !== lastStableGesture) {
        lastStableGesture = raw;
        if (raw === 'pinch') {
          const ts = performance.now();
          if (!pinchLocked && ts - lastPinchTime > PINCH_COOLDOWN_MS) {
            pinchLocked = true;
            lastPinchTime = ts;
            if (callbacks.onGesture) callbacks.onGesture('pinch');
          }
        } else if (raw === 'open' || raw === 'fist') {
          if (callbacks.onGesture) callbacks.onGesture(raw);
        }
      }
    } else {
      drawOverlay(null);
      noHandFrames++;
      if (noHandFrames > 18) {
        lastStableGesture = 'none';
        pinchLocked = false;
        if (callbacks.onHandLost) callbacks.onHandLost();
      }
    }
  }

  return {
    isActive: () => active,
    isLoading: () => loading,
    async start() {
      if (active || loading) return active;
      loading = true;
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('当前浏览器不支持摄像头访问');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false,
        });
        videoEl.srcObject = stream;
        await videoEl.play();
        await ensureModel();
        active = true;
        loading = false;
        if (callbacks.onStatus) callbacks.onStatus('手势识别已开启');
        loop();
        return true;
      } catch (err) {
        loading = false;
        this.stop();
        const msg = err && err.name === 'NotAllowedError'
          ? '摄像头权限被拒绝，已保持鼠标模式'
          : '手势启动失败，已保持鼠标模式';
        if (callbacks.onError) callbacks.onError(msg);
        return false;
      }
    },
    stop() {
      active = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
      if (videoEl) {
        videoEl.srcObject = null;
      }
      drawOverlay(null);
      lastStableGesture = 'none';
      pinchLocked = false;
      if (callbacks.onHandLost) callbacks.onHandLost();
    },
  };
}
