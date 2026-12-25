import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  createGlowTexture,
  createSparkleTexture,
  createSnowflakeTexture,
  createFloorGlowTexture,
} from './textures.js';
import { createAuroraSky } from './auroraSky.js';
import { createChristmasTree } from './christmasTree.js';
import { createPhotoGallery } from './photoGallery.js';
import { createSnowParticles } from './snowParticles.js';

export function createAuroraNoelScene(container, initialPhotoUrls = [], callbacks = {}) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const getPixelRatio = () => Math.min(
    window.devicePixelRatio || 1,
    Math.min(window.innerWidth, window.innerHeight) < 680 ? 1.5 : 2
  );

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#030816', 0.011);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 220);
  camera.position.set(0, 1.2, 21.0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  const pixelRatio = getPixelRatio();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Postprocessing bloom tuned so only star, fairy lights, & sparkles glow
  // without washing out the aurora or adorable photo illustrations!
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.34, // strength
    0.48, // radius
    0.72  // threshold
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Soft balanced lighting for metallic ornaments, gifts, and star
  const ambientLight = new THREE.AmbientLight('#5e83bd', 0.55);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight('#ffedd0', 1.35);
  keyLight.position.set(8, 14, 10);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#2ec6ff', 0.95);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // Procedural sprite textures
  const glowTex = createGlowTexture();
  const sparkleTex = createSparkleTexture();
  const snowflakeTex = createSnowflakeTexture();
  const floorGlowTex = createFloorGlowTexture();

  // Scene layers
  const sky = createAuroraSky(glowTex);
  scene.add(sky.group);

  // World pivot rotated smoothly by user drag or hand position
  const worldPivot = new THREE.Group();
  scene.add(worldPivot);

  const tree = createChristmasTree(glowTex, sparkleTex, floorGlowTex);
  tree.setPixelRatio(pixelRatio);
  worldPivot.add(tree.group);

  const gallery = createPhotoGallery(initialPhotoUrls, glowTex);
  worldPivot.add(gallery.group);

  const snow = createSnowParticles(snowflakeTex, glowTex);
  scene.add(snow.group);

  // Interactive state
  let mode = 'assembled'; // 'assembled' | 'scattered' | 'focus'
  let targetScatter = 0.0;
  let scatterAmount = 0.0;

  // Opening transformation state: single glowing star -> complete Christmas tree
  const introDuration = 5.2;
  const skipIntro =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'full';
  let introProgress = skipIntro ? 1.0 : 0.0;
  let introSkipBoost = false;
  let firstFramePainted = skipIntro;

  // Camera orbit parameters (smoothly damped)
  let targetYaw = 0;
  let currentYaw = 0;
  let targetPitch = 0.04;
  let currentPitch = 0.04;
  let targetDist = 20.5;
  let currentDist = 20.5;
  let handYawOffset = 0;
  let handPitchOffset = 0;
  let autoSpin = true;

  // Drag & click state
  let isDragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  const touchPointers = new Map();
  let pinchStartDistance = 0;
  let pinchStartTargetDist = targetDist;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function notifyMode() {
    if (callbacks.onModeChange) {
      callbacks.onModeChange(mode, gallery.getFocusedIndex());
    }
  }

  function setMode(nextMode, photoIndex = null) {
    if (nextMode === 'assembled') {
      mode = 'assembled';
      targetScatter = 0.0;
      gallery.clearFocus();
    } else if (nextMode === 'scattered') {
      mode = 'scattered';
      targetScatter = 1.0;
      gallery.clearFocus();
      if (introProgress < 1.0) introSkipBoost = true;
    } else if (nextMode === 'focus') {
      mode = 'focus';
      targetScatter = 1.0; // Dramatic cosmic particle backdrop behind focused photo (like the video!)
      if (introProgress < 1.0) introSkipBoost = true;
      if (photoIndex !== null) {
        gallery.setFocusedIndex(photoIndex);
      } else {
        gallery.focusNext();
      }
    }
    notifyMode();
  }

  function toggleScatter() {
    if (mode === 'assembled') setMode('scattered');
    else setMode('assembled');
  }

  function focusPhotoNext() {
    setMode('focus');
  }

  function resetView() {
    targetYaw = 0;
    targetPitch = 0.04;
    targetDist = 20.5;
    handYawOffset = 0;
    handPitchOffset = 0;
    setMode('assembled');
  }

  // Mouse / Touch handlers
  function onPointerDown(e) {
    if (e.pointerType === 'touch') {
      touchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointers.size > 1) {
        isDragging = false;
        dragMoved = true;
        const [first, second] = Array.from(touchPointers.values());
        pinchStartDistance = Math.hypot(second.x - first.x, second.y - first.y);
        pinchStartTargetDist = targetDist;
        return;
      }
    }
    isDragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    autoSpin = false;
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch' && touchPointers.has(e.pointerId)) {
      touchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointers.size > 1) {
        const [first, second] = Array.from(touchPointers.values());
        const distance = Math.hypot(second.x - first.x, second.y - first.y);
        if (pinchStartDistance > 0 && distance > 0) {
          targetDist = THREE.MathUtils.clamp(
            pinchStartTargetDist * pinchStartDistance / distance,
            11.5,
            30.0
          );
        }
        dragMoved = true;
        return;
      }
    }
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    lastX = e.clientX;
    lastY = e.clientY;
    targetYaw += dx * 0.0065;
    targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0045, -0.22, 0.52);
  }

  function onPointerUp(e) {
    if (e.pointerType === 'touch') {
      touchPointers.delete(e.pointerId);
      if (touchPointers.size > 0) {
        const [remainingPointer] = Array.from(touchPointers.values());
        isDragging = true;
        dragMoved = true;
        lastX = remainingPointer.x;
        lastY = remainingPointer.y;
        pinchStartDistance = 0;
        return;
      }
      pinchStartDistance = 0;
    }
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved) {
      // Check if user clicked on a floating 3D photo frame
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const letterHits = raycaster.intersectObjects(tree.getInteractiveMeshes(), false);
      if (letterHits.length > 0) {
        callbacks.onLetterClick?.();
        return;
      }
      const hits = raycaster.intersectObjects(gallery.getInteractiveMeshes(), false);
      if (hits.length > 0) {
        const clickedIdx = hits[0].object.userData.photoIndex;
        if (mode === 'focus' && gallery.getFocusedIndex() === clickedIdx) {
          // Clicking focused photo again releases back to galaxy
          setMode('scattered');
        } else {
          setMode('focus', clickedIdx);
        }
      } else if (mode === 'focus') {
        // Clicking empty space while focused exits focus smoothly
        setMode('scattered');
      }
    }
  }

  function onPointerCancel() {
    touchPointers.clear();
    isDragging = false;
    dragMoved = true;
    pinchStartDistance = 0;
  }

  function onWheel(e) {
    e.preventDefault();
    targetDist = THREE.MathUtils.clamp(targetDist + e.deltaY * 0.012, 11.5, 30.0);
  }

  function onDoubleClick() {
    toggleScatter();
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('dblclick', onDoubleClick);

  function onResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = getPixelRatio();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    tree.setPixelRatio(pr);
  }
  window.addEventListener('resize', onResize);
  const visualViewport = window.visualViewport;
  if (visualViewport) visualViewport.addEventListener('resize', onResize);

  // Animation loop
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.max(0.001, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    elapsed += dt;

    // Advance opening star -> tree animation (keep frame 0 strictly at the lone star)
    if (firstFramePainted && introProgress < 1.0) {
      const rate = introSkipBoost ? 3.2 : 1.0;
      introProgress = Math.min(1.0, introProgress + (dt / introDuration) * rate);
    }
    firstFramePainted = true;

    // Smoothly morph scatter amount (spring-like exponential curve)
    const morphRate = 1.0 - Math.exp(-dt * 3.1);
    scatterAmount += (targetScatter - scatterAmount) * morphRate;

    // Gentle idle turntable spin ramps in smoothly as the tree takes shape
    if (autoSpin && mode !== 'focus') {
      const spinRamp = THREE.MathUtils.clamp((introProgress - 0.35) / 0.45, 0.0, 1.0);
      targetYaw += dt * (mode === 'assembled' ? 0.1 : 0.14) * spinRamp;
    }

    const damp = 1.0 - Math.exp(-dt * 5.2);
    currentYaw += (targetYaw + handYawOffset - currentYaw) * damp;
    currentPitch += (targetPitch + handPitchOffset - currentPitch) * damp;
    currentDist += (targetDist - currentDist) * damp;

    // Smoothly position camera on gentle vertical arc looking at tree heart
    const focusZoom = mode === 'focus' ? 2.0 : 0.0;
    const d = currentDist - focusZoom;
    camera.position.set(
      0,
      1.15 + Math.sin(currentPitch) * d * 0.55,
      Math.cos(currentPitch) * d
    );
    camera.lookAt(0, 0.35 + scatterAmount * 0.3, 0);

    worldPivot.rotation.y = currentYaw;

    // Dynamic bloom intensifies gently for the lone star & during galaxy explosion
    const starIntroBloom = Math.max(0, 1.0 - introProgress / 0.55) * 0.14;
    bloomPass.strength = 0.34 + scatterAmount * 0.16 + starIntroBloom;

    sky.update(elapsed, scatterAmount);
    tree.update(elapsed, dt, scatterAmount, introProgress);
    gallery.update(elapsed, dt, scatterAmount, camera, introProgress);
    snow.update(dt, elapsed, scatterAmount);

    composer.render();
  }

  rafId = requestAnimationFrame(animate);

  return {
    setMode,
    toggleScatter,
    focusPhotoNext,
    resetView,
    getMode: () => mode,
    getGallery: () => gallery,
    setHandOffset(normX, normY) {
      // normX, normY in [-1, 1]
      autoSpin = false;
      handYawOffset = -normX * 1.45;
      handPitchOffset = normY * 0.32;
    },
    clearHandOffset() {
      handYawOffset = 0;
      handPitchOffset = 0;
      autoSpin = true;
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (visualViewport) visualViewport.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
