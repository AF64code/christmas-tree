import * as THREE from 'three';
import { createFallbackPhotoTexture } from './textures.js';

/**
 * Floating 3D silver-glass beveled photo frames orbiting the Christmas tree.
 * Supports:
 * - Orbiting gracefully around the tree in ASSELED mode
 * - Spreading into a cinematic 3D spiral in SCATTERED mode
 * - Flying smoothly front-and-center in crisp luminous Focus mode (pinch OR click!)
 * - Dynamic photo uploads replacing / appending frames
 */
export function createPhotoGallery(initialUrls = [], glowTex) {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const frames = [];
  let focusedIndex = -1;
  let lastFocusedIndex = -1;
  let shuffleBag = [];

  // Shared luminous silver-white frame material matching reference photo
  const frameOuterMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    metalness: 0.72,
    roughness: 0.16,
    emissive: '#cfe8ff',
    emissiveIntensity: 0.62,
  });

  const backingMat = new THREE.MeshStandardMaterial({
    color: '#18243b',
    metalness: 0.55,
    roughness: 0.4,
  });

  function buildFrameMesh(texture, index) {
    const frame = new THREE.Group();
    const imgSize = 1.68;
    const border = 0.18;
    const total = imgSize + border * 2;

    // Beveled metallic outer rim (layered clean frame)
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(total, total, 0.1),
      frameOuterMat.clone()
    );
    frame.add(rim);

    // Inner bright luminous trim
    const trim = new THREE.Mesh(
      new THREE.PlaneGeometry(imgSize + 0.08, imgSize + 0.08),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.9,
      })
    );
    trim.position.z = 0.056;
    frame.add(trim);

    // Back plate
    const back = new THREE.Mesh(new THREE.PlaneGeometry(total - 0.04, total - 0.04), backingMat);
    back.position.z = -0.052;
    back.rotation.y = Math.PI;
    frame.add(back);

    // Photo plane (front)
    const photoMat = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false, // Keep cute illustration colors crisp and bright under ACES bloom!
      side: THREE.DoubleSide,
    });
    const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(imgSize, imgSize), photoMat);
    photoMesh.position.z = 0.062;
    photoMesh.userData = { photoIndex: index };
    frame.add(photoMesh);

    // Soft glowing aura behind frame
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#9ad8ff',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    aura.scale.set(3.4, 3.4, 1);
    aura.position.z = -0.08;
    frame.add(aura);

    frame.userData = { photoIndex: index, photoMesh, rim, aura };
    return frame;
  }

  function layoutFrames(snapToInitial = false) {
    const n = Math.max(frames.length, 1);
    frames.forEach((entry, i) => {
      const verticalProgress = n > 1 ? i / (n - 1) : 0.5;
      const hNorm = 1 - verticalProgress;
      const a = verticalProgress * Math.PI * 3 + 0.35;
      entry.treeAngle = a;
      entry.treeRadius =
        Math.pow(Math.max(0, 1 - hNorm * 0.96), 0.92) * 4.55 + 0.55;
      entry.treeY = THREE.MathUtils.lerp(4.95, -4.35, verticalProgress);

      entry.scatterAngle = a + 0.5;
      entry.scatterRadius = 8.4 + (i % 3) * 2.1;
      entry.scatterY = Math.sin(i * 1.9) * 3.4 + 0.9;

      if (snapToInitial && !entry.initialized) {
        entry.initialized = true;
        entry.currentPos.set(
          Math.cos(a) * entry.treeRadius,
          entry.treeY,
          Math.sin(a) * entry.treeRadius
        );
        entry.mesh.position.copy(entry.currentPos);
        entry.currentScale = 0.27;
        entry.mesh.scale.setScalar(0.27);
      }
    });
  }

  function addPhotoUrl(url, indexOverride = null) {
    const idx = indexOverride !== null ? indexOverride : frames.length;
    const fallbackTex = createFallbackPhotoTexture(idx);
    const meshGroup = buildFrameMesh(fallbackTex, idx);
    group.add(meshGroup);

    const entry = {
      mesh: meshGroup,
      photoMat: meshGroup.userData.photoMesh.material,
      rim: meshGroup.userData.rim,
      aura: meshGroup.userData.aura,
      url,
      treeAngle: 0,
      treeRadius: 5.0,
      treeY: 0,
      scatterAngle: 0,
      scatterRadius: 9.0,
      scatterY: 1,
      currentPos: new THREE.Vector3(),
      currentScale: 0.27,
      focusMix: 0,
      spinProgress: 1, // 0 -> 1 spin-zoom entrance animation when focused
      initialized: false,
    };

    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        // Center-crop texture to square aspect ratio so uploaded photos never distort
        const img = tex.image;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect > 1) {
            tex.repeat.set(1 / aspect, 1);
            tex.offset.set((1 - 1 / aspect) / 2, 0);
          } else if (aspect < 1) {
            tex.repeat.set(1, aspect);
            tex.offset.set(0, (1 - aspect) / 2);
          }
        }
        entry.photoMat.map = tex;
        entry.photoMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep stylish procedural festive card fallback if image fails
      }
    );

    frames.push(entry);
    shuffleBag = [];
    layoutFrames(true);
    return entry;
  }

  initialUrls.forEach((url, i) => addPhotoUrl(url, i));

  // Temp vectors to avoid per-frame allocations
  const tmpTarget = new THREE.Vector3();
  const tmpForward = new THREE.Vector3();
  const tmpFocusWorld = new THREE.Vector3();
  const tmpFocusLocal = new THREE.Vector3();
  const tmpLookMat = new THREE.Matrix4();
  const tmpQuat = new THREE.Quaternion();
  const tmpParentQuat = new THREE.Quaternion();
  const tmpSpinQuat = new THREE.Quaternion();
  const tmpSpinEuler = new THREE.Euler();

  function refillShuffleBag(excludeIdx) {
    const n = frames.length;
    const pool = [];
    for (let i = 0; i < n; i++) pool.push(i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (pool.length > 1 && pool[0] === excludeIdx) {
      const swapIdx = 1 + Math.floor(Math.random() * (pool.length - 1));
      [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
    }
    shuffleBag = pool;
  }

  function pickNextDifferentIndex() {
    const n = frames.length;
    if (n === 0) return -1;
    if (n === 1) return 0;

    const current = focusedIndex >= 0 ? focusedIndex : lastFocusedIndex;
    if (shuffleBag.length === 0) {
      refillShuffleBag(current);
    }
    let next = shuffleBag.shift();
    if (next === current) {
      if (shuffleBag.length === 0) refillShuffleBag(current);
      next = shuffleBag.shift();
    }
    return next;
  }

  function triggerFocus(idx) {
    if (frames.length === 0 || idx < 0) {
      focusedIndex = -1;
      return -1;
    }
    const safeIdx = idx % frames.length;
    focusedIndex = safeIdx;
    lastFocusedIndex = safeIdx;
    frames[safeIdx].spinProgress = 0;
    return safeIdx;
  }

  return {
    group,
    getCount() {
      return frames.length;
    },
    getFocusedIndex() {
      return focusedIndex;
    },
    setFocusedIndex(idx) {
      return triggerFocus(idx);
    },
    focusNext() {
      // Every pinch/next strictly picks a DIFFERENT photo from a shuffled deck!
      return triggerFocus(pickNextDifferentIndex());
    },
    clearFocus() {
      focusedIndex = -1;
    },
    addFiles(fileList) {
      const added = [];
      for (const file of fileList) {
        if (!file.type.startsWith('image/')) continue;
        const url = URL.createObjectURL(file);
        addPhotoUrl(url);
        added.push(url);
      }
      return added;
    },
    getInteractiveMeshes() {
      return frames.map((f) => f.mesh.userData.photoMesh);
    },
    getPhotoUrls() {
      return frames.map((f) => f.url);
    },
    replaceWithFiles(fileList) {
      // Remove existing frames cleanly
      frames.forEach((f) => {
        group.remove(f.mesh);
      });
      frames.length = 0;
      focusedIndex = -1;
      this.addFiles(fileList);
    },
    update(time, dt, scatterAmount, camera, introProgress = 1.0) {
      const n = frames.length;
      if (n === 0) return;

      // Compute exact focus target position right in front of the camera
      camera.getWorldDirection(tmpForward);
      tmpFocusWorld.copy(camera.position).addScaledVector(tmpForward, 6.2);
      // Slight gentle downward offset for balanced composition
      tmpFocusWorld.y += 0.1;
      tmpFocusLocal.copy(tmpFocusWorld);
      group.worldToLocal(tmpFocusLocal);

      const orbitSpeed = 0.16 + scatterAmount * 0.08;

      for (let i = 0; i < n; i++) {
        const f = frames[i];
        const stagger = n > 1 ? (i / n) * 0.12 : 0;
        const introStart = 0.71 + stagger * 0.08;
        const rawIntro = THREE.MathUtils.clamp(
          (introProgress - introStart) / (1.0 - introStart),
          0.0,
          1.0
        );
        const frameIntro = 1 - Math.pow(1 - rawIntro, 3);
        if (frameIntro <= 0.002) {
          f.mesh.visible = false;
          continue;
        }
        f.mesh.visible = true;

        const isFocused = i === focusedIndex;
        const lerpRate = THREE.MathUtils.clamp(
          1.0 - Math.exp(-Math.max(dt, 0.001) * (isFocused ? 6.5 : 4.2)),
          0.0,
          1.0
        );
        f.focusMix += ((isFocused ? 1 : 0) - f.focusMix) * lerpRate;

        // Orbiting position in tree vs scatter
        const aTree = f.treeAngle + time * orbitSpeed;
        const xTree = Math.cos(aTree) * f.treeRadius;
        const zTree = Math.sin(aTree) * f.treeRadius;
        const yTree = f.treeY + Math.sin(time * 1.15 + i * 1.7) * 0.25;

        const aScat = f.scatterAngle + time * (orbitSpeed * 1.15);
        const xScat = Math.cos(aScat) * f.scatterRadius;
        const zScat = Math.sin(aScat) * f.scatterRadius;
        const yScat = f.scatterY + Math.cos(time * 0.95 + i * 2.1) * 0.55;

        tmpTarget.set(
          THREE.MathUtils.lerp(xTree, xScat, scatterAmount),
          THREE.MathUtils.lerp(yTree, yScat, scatterAmount),
          THREE.MathUtils.lerp(zTree, zScat, scatterAmount)
        );

        // Blend toward hero center in front of camera when focused
        tmpTarget.lerp(tmpFocusLocal, f.focusMix);
        f.currentPos.lerp(tmpTarget, lerpRate);
        if (frameIntro < 0.999) {
          f.mesh.position.set(
            f.currentPos.x * frameIntro,
            THREE.MathUtils.lerp(1.2, f.currentPos.y, frameIntro),
            f.currentPos.z * frameIntro
          );
        } else {
          f.mesh.position.copy(f.currentPos);
        }

        // Advance smooth 3D spin-and-zoom entrance animation (0 -> 1 over ~0.92s)
        if (isFocused && f.spinProgress < 1) {
          f.spinProgress = Math.min(1, f.spinProgress + Math.max(dt, 0.001) / 0.92);
        }
        const spinEase = 1 - Math.pow(1 - f.spinProgress, 3);

        // Scale: crisp compact frame in orbit, dramatic zoom-in bounce when focused!
        const baseScale = THREE.MathUtils.lerp(0.27, 1.02, scatterAmount);
        const zoomOvershoot = isFocused ? Math.sin(f.spinProgress * Math.PI) * 0.16 : 0;
        const targetScale = THREE.MathUtils.lerp(baseScale, 2.18, f.focusMix) + zoomOvershoot;
        f.currentScale += (targetScale - f.currentScale) * lerpRate;
        f.mesh.scale.setScalar(f.currentScale * frameIntro);

        // Orientation: smoothly face the camera, plus a dazzling 360° spin while zooming in!
        tmpLookMat.lookAt(camera.position, f.mesh.getWorldPosition(tmpForward), camera.up);
        tmpQuat.setFromRotationMatrix(tmpLookMat);
        // Convert world quat to local frame group space
        group.getWorldQuaternion(tmpParentQuat).invert();
        tmpQuat.premultiply(tmpParentQuat);

        if (isFocused && f.spinProgress < 1) {
          const spinY = (1 - spinEase) * Math.PI * 2;
          const tiltZ = Math.sin(f.spinProgress * Math.PI) * 0.14;
          const tiltX = Math.sin(f.spinProgress * Math.PI) * -0.1;
          tmpSpinEuler.set(tiltX, spinY, tiltZ);
          tmpSpinQuat.setFromEuler(tmpSpinEuler);
          tmpQuat.multiply(tmpSpinQuat);
          f.mesh.quaternion.copy(tmpQuat);
        } else {
          f.mesh.quaternion.slerp(tmpQuat, lerpRate);
        }

        // Luminous glow intensifies strongly on focused photo frame
        f.rim.material.emissiveIntensity = THREE.MathUtils.lerp(0.55, 1.15, f.focusMix);
        f.aura.material.opacity = THREE.MathUtils.lerp(
          0.38 + scatterAmount * 0.14,
          0.78,
          f.focusMix
        ) * frameIntro;
      }
    },
  };
}
