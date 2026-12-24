import './style.css';
import { createAuroraNoelScene } from './scene/createScene.js';
import { createMusicBox } from './audio/musicBox.js';
import { createHandTracker } from './gestures/handTracker.js';

const DEFAULT_PHOTOS = [
  './photos/photo1.jpg',
  './photos/photo2.jpg',
  './photos/photo3.jpg',
  './photos/photo4.jpg',
  './photos/photo5.jpg',
  './photos/photo_2026-12-23_15-20-12.jpg',
  './photos/photo_2026-12-23_15-20-14.jpg',
  './photos/photo_2026-12-23_15-20-16.jpg',
  './photos/photo_2026-12-23_15-20-17.jpg',
  './photos/photo_2026-12-23_15-20-18.jpg',
  './photos/photo_2026-12-23_15-20-20.jpg',
  './photos/photo_2026-12-23_15-20-21.jpg',
  './photos/photo_2026-12-23_15-20-23.jpg',
  './photos/photo_2026-12-23_15-20-24.jpg',
  './photos/photo_2026-12-23_15-20-25.jpg',
  './photos/photo_2026-12-23_15-20-27.jpg',
  './photos/photo_2026-12-23_15-20-28.jpg',
  './photos/photo_2026-12-23_15-20-29.jpg',
  './photos/photo_2026-12-24_15-40-08.jpg',
  './photos/photo_2026-12-24_15-40-10.jpg',
];

// DOM references
const container = document.getElementById('scene-container');
const cdDays = document.getElementById('cd-days');
const cdHours = document.getElementById('cd-hours');
const cdMins = document.getElementById('cd-mins');
const cdSecs = document.getElementById('cd-secs');

const btnMusic = document.getElementById('btn-music');
const btnPhotos = document.getElementById('btn-photos');
const btnGesture = document.getElementById('btn-gesture');
const btnScatter = document.getElementById('btn-scatter');
const labelScatter = document.getElementById('label-scatter');
const btnFocus = document.getElementById('btn-focus');
const btnReset = document.getElementById('btn-reset');

const photoDrawer = document.getElementById('photo-drawer');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const photoThumbs = document.getElementById('photo-thumbs');
const inputPhotos = document.getElementById('input-photos');

const gesturePip = document.getElementById('gesture-pip');
const gestureVideo = document.getElementById('gesture-video');
const gestureCanvas = document.getElementById('gesture-canvas');
const pipLabel = document.getElementById('pip-label');

const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg, duration = 2600) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.add('hidden'), duration);
}

// 1. Live Christmas Countdown
function updateCountdown() {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, 11, 25, 0, 0, 0); // Dec 25
  if (now.getTime() >= target.getTime()) {
    // On Christmas Day itself, celebrate with 00:00:00; after Dec 25 count to next year
    if (now.getMonth() === 11 && now.getDate() === 25) {
      cdDays.textContent = '00';
      cdHours.textContent = '00';
      cdMins.textContent = '00';
      cdSecs.textContent = '00';
      return;
    }
    target = new Date(year + 1, 11, 25, 0, 0, 0);
  }
  const diff = Math.max(0, target.getTime() - now.getTime());
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  cdDays.textContent = String(d).padStart(2, '0');
  cdHours.textContent = String(h).padStart(2, '0');
  cdMins.textContent = String(m).padStart(2, '0');
  cdSecs.textContent = String(s).padStart(2, '0');
}
updateCountdown();
setInterval(updateCountdown, 1000);

// 3. Three.js Aurora Noel Scene
const sceneCtrl = createAuroraNoelScene(container, DEFAULT_PHOTOS, {
  onModeChange(mode, photoIndex) {
    statusDot.className = 'status-dot';
    if (mode === 'assembled') {
      statusText.textContent = '聚合圣诞树';
      labelScatter.textContent = '散开';
      btnScatter.classList.remove('active');
      btnFocus.classList.remove('active-gold');
    } else if (mode === 'scattered') {
      statusDot.classList.add('scattered');
      statusText.textContent = '星云散开';
      labelScatter.textContent = '聚合';
      btnScatter.classList.add('active');
      btnFocus.classList.remove('active-gold');
    } else if (mode === 'focus') {
      statusDot.classList.add('focus');
      statusText.textContent = `照片特写 ${photoIndex + 1}/${sceneCtrl.getGallery().getCount()}`;
      labelScatter.textContent = '聚合';
      btnScatter.classList.add('active');
      btnFocus.classList.add('active-gold');
    }
  },
});

// 4. Music Box Audio (auto-starts 3 seconds after opening the website!)
const musicBox = createMusicBox();
let userToggledMusic = false;
let pendingUnlockCleanup = null;

function clearUnlockListeners() {
  if (pendingUnlockCleanup) {
    pendingUnlockCleanup();
    pendingUnlockCleanup = null;
  }
}

function attachUnlockListeners() {
  clearUnlockListeners();
  const unlockHandler = async () => {
    const ok = await musicBox.unlock();
    if (ok) {
      btnMusic.classList.add('active-gold');
      showToast('♪ 圣诞音乐盒已开启');
      clearUnlockListeners();
    }
  };
  const events = ['pointerdown', 'keydown', 'touchstart'];
  events.forEach((evt) => window.addEventListener(evt, unlockHandler, { passive: true }));
  pendingUnlockCleanup = () => {
    events.forEach((evt) => window.removeEventListener(evt, unlockHandler));
  };
}

const autoMusicTimer = window.setTimeout(async () => {
  if (userToggledMusic) return;
  const res = await musicBox.start();
  if (res.playing) {
    btnMusic.classList.add('active-gold');
    showToast('♪ 圣诞音乐盒已自动开启');
  } else {
    // Browser autoplay policy blocked audio before first gesture — unlock smoothly on first interaction
    attachUnlockListeners();
    showToast('♪ 音乐已就绪，点击任意位置自动播放', 3600);
  }
}, 3000);

btnMusic.addEventListener('click', async () => {
  userToggledMusic = true;
  clearTimeout(autoMusicTimer);
  clearUnlockListeners();
  const isPlaying = await musicBox.toggle();
  btnMusic.classList.toggle('active-gold', isPlaying);
  showToast(isPlaying ? '♪ 正在播放圣诞音乐盒' : '已暂停音乐');
});

// 5. Photo Drawer & Upload
function renderThumbs() {
  const urls = sceneCtrl.getGallery().getPhotoUrls();
  photoThumbs.innerHTML = '';
  urls.forEach((url, idx) => {
    const btn = document.createElement('button');
    btn.className = 'thumb';
    btn.title = `聚焦查看照片 ${idx + 1}`;
    const img = document.createElement('img');
    img.src = url;
    img.alt = `圣诞照片 ${idx + 1}`;
    btn.appendChild(img);
    btn.addEventListener('click', () => {
      sceneCtrl.setMode('focus', idx);
    });
    photoThumbs.appendChild(btn);
  });
}
renderThumbs();

btnPhotos.addEventListener('click', () => {
  const willOpen = photoDrawer.classList.contains('hidden');
  photoDrawer.classList.toggle('hidden', !willOpen);
  btnPhotos.classList.toggle('active', willOpen);
  if (willOpen) renderThumbs();
});

btnCloseDrawer.addEventListener('click', () => {
  photoDrawer.classList.add('hidden');
  btnPhotos.classList.remove('active');
});

inputPhotos.addEventListener('change', (e) => {
  if (!e.target.files || e.target.files.length === 0) return;
  const added = sceneCtrl.getGallery().addFiles(e.target.files);
  if (added.length > 0) {
    renderThumbs();
    showToast(`已添加 ${added.length} 张照片到星云相册`);
    sceneCtrl.setMode('focus', sceneCtrl.getGallery().getCount() - 1);
  }
  e.target.value = '';
});

// 6. Scene Mode Buttons
btnScatter.addEventListener('click', () => {
  sceneCtrl.toggleScatter();
});

btnFocus.addEventListener('click', () => {
  sceneCtrl.focusPhotoNext();
});

btnReset.addEventListener('click', () => {
  sceneCtrl.resetView();
  showToast('已重置视角与圣诞树');
});

// Keyboard shortcuts for quick testing & accessibility
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    sceneCtrl.toggleScatter();
  } else if (e.code === 'ArrowRight') {
    sceneCtrl.focusPhotoNext();
  } else if (e.code === 'ArrowLeft') {
    const count = sceneCtrl.getGallery().getCount();
    const cur = sceneCtrl.getGallery().getFocusedIndex();
    sceneCtrl.setMode('focus', (cur - 1 + count) % Math.max(count, 1));
  } else if (e.code === 'Escape') {
    photoDrawer.classList.add('hidden');
    btnPhotos.classList.remove('active');
    if (sceneCtrl.getMode() === 'focus') sceneCtrl.setMode('scattered');
  }
});

// 7. MediaPipe Hand Gesture Tracker
const handTracker = createHandTracker(gestureVideo, gestureCanvas, {
  onStatus(msg) {
    pipLabel.textContent = msg;
  },
  onError(msg) {
    btnGesture.classList.remove('active');
    gesturePip.classList.add('hidden');
    showToast(msg, 3400);
  },
  onHandMove(normX, normY) {
    sceneCtrl.setHandOffset(normX, normY);
  },
  onHandLost() {
    pipLabel.textContent = '请将手掌置于镜头前';
    sceneCtrl.clearHandOffset();
  },
  onGesture(gesture) {
    if (gesture === 'open') {
      pipLabel.textContent = '✋ 张开手掌 · 星云散开';
      sceneCtrl.setMode('scattered');
    } else if (gesture === 'fist') {
      pipLabel.textContent = '✊ 握拳 · 圣诞树聚合';
      sceneCtrl.setMode('assembled');
    } else if (gesture === 'pinch') {
      pipLabel.textContent = '🤏 捏合 · 聚焦照片';
      sceneCtrl.focusPhotoNext();
    }
  },
});

btnGesture.addEventListener('click', async () => {
  if (handTracker.isActive()) {
    handTracker.stop();
    btnGesture.classList.remove('active');
    gesturePip.classList.add('hidden');
    showToast('已关闭手势识别，切换至鼠标模式');
  } else {
    gesturePip.classList.remove('hidden');
    pipLabel.textContent = '正在请求摄像头...';
    const ok = await handTracker.start();
    if (ok) {
      btnGesture.classList.add('active');
      showToast('手势已开启：握拳聚合 / 张开散开 / 捏合看照片', 3200);
    } else {
      gesturePip.classList.add('hidden');
    }
  }
});

// Cleanup
window.addEventListener('beforeunload', () => {
  clearTimeout(autoMusicTimer);
  clearUnlockListeners();
  handTracker.stop();
  musicBox.dispose();
  sceneCtrl.dispose();
});
