import * as THREE from 'three';

/**
 * Helper to create a crisp 5-pointed star ExtrudeGeometry.
 */
function createStarGeometry(outerR = 0.88, innerR = 0.36, depth = 0.18) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Builds a wrapped 3D gift box with crisp crossed ribbons and bow loops.
 */
function createGiftBox(w, h, d, boxColor, ribbonColor) {
  const group = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(w, h, d);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.36,
    metalness: 0.14,
    emissive: new THREE.Color(boxColor).multiplyScalar(0.14),
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.07, h * 0.24, d * 1.07),
    bodyMat
  );
  lid.position.y = h * 0.42;
  group.add(lid);

  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.2,
    metalness: 0.65,
    emissive: new THREE.Color(ribbonColor).multiplyScalar(0.22),
  });

  const rw = Math.min(w, d) * 0.18;
  const bandX = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, h * 1.08, rw), ribMat);
  bandX.position.y = h * 0.03;
  const bandZ = new THREE.Mesh(new THREE.BoxGeometry(rw, h * 1.08, d * 1.1), ribMat);
  bandZ.position.y = h * 0.03;
  group.add(bandX, bandZ);

  // Cute crossed ribbon bow loops on top
  const bowGeo = new THREE.TorusGeometry(rw * 1.18, rw * 0.26, 8, 16);
  const bow1 = new THREE.Mesh(bowGeo, ribMat);
  bow1.position.set(-rw * 0.88, h * 0.6, 0);
  bow1.rotation.set(0.25, 0.2, 0.52);
  const bow2 = new THREE.Mesh(bowGeo, ribMat);
  bow2.position.set(rw * 0.88, h * 0.6, 0);
  bow2.rotation.set(0.25, -0.2, -0.52);
  group.add(bow1, bow2);

  return group;
}

/**
 * Computes a random point in the cosmic galaxy / nebula scatter volume.
 */
function sampleGalaxyPoint(idx, radiusMin = 3.5, radiusMax = 19.5) {
  const arm = idx % 3;
  const t = Math.pow(Math.random(), 0.72);
  const r = radiusMin + t * (radiusMax - radiusMin);
  const spin = r * 0.34 + (arm * Math.PI * 2) / 3;
  const spread = (Math.random() - 0.5) * 1.85;
  const angle = spin + spread;
  const y = (Math.random() - 0.5) * (9.5 + t * 5.2);
  return new THREE.Vector3(Math.cos(angle) * r, y + 1.1, Math.sin(angle) * r);
}

/**
 * Creates a crisp circular pedestal floor texture matching the reference photo:
 * warm golden under-tree glow + sharp white-gold outer circle rim + snow sparkles.
 */
function createPedestalRingTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  // Warm golden-amber pool right beneath the drooping pine fronds
  const warm = ctx.createRadialGradient(c, c, 0, c, c, c * 0.78);
  warm.addColorStop(0.0, 'rgba(255, 226, 175, 0.72)');
  warm.addColorStop(0.28, 'rgba(255, 200, 130, 0.42)');
  warm.addColorStop(0.55, 'rgba(195, 130, 125, 0.18)');
  warm.addColorStop(0.76, 'rgba(130, 75, 95, 0.10)');
  warm.addColorStop(0.95, 'rgba(40, 20, 45, 0.04)');
  warm.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, size, size);

  // Subtle inner concentric light ring
  ctx.beginPath();
  ctx.arc(c, c, c * 0.52, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 232, 190, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Sharp luminous outer circle ring enclosing the gift boxes!
  ctx.beginPath();
  ctx.arc(c, c, c * 0.85, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 238, 220, 0.72)';
  ctx.lineWidth = 5;
  ctx.shadowColor = 'rgba(255, 210, 180, 0.9)';
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Subtle confetti / glitter dots around the ring base
  for (let i = 0; i < 200; i++) {
    const a = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * c * 0.84;
    ctx.fillStyle = Math.random() > 0.35
      ? 'rgba(255, 238, 190, 0.55)'
      : 'rgba(255, 170, 185, 0.48)';
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * dist, c + Math.sin(a) * dist, Math.random() * 2.6 + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates the lush, branched, spiral-garland Christmas tree matching the user's reference photo:
 * - Sculpted radial drooping emerald pine boughs (9,200 leaves and fairy lights + soft inner depth)
 * - Unmistakable gold and aurora-cyan spiral ribbons wrapping around the tree
 * - Chunky glossy gold, crimson, pearl-white, and cerulean baubles nestled along the outer boughs
 * - Crisp radiant white-gold 5-pointed star topper
 * - Dense circular ring of 26 wrapped gift boxes on a warm glowing circular pedestal ring
 */
export function createChristmasTree(glowTex, sparkleTex) {
  const group = new THREE.Group();
  const baseY = -5.45;
  const treeHeight = 11.4;
  const baseRadius = 4.55;

  const treeUniforms = {
    uTime: { value: 0 },
    uScatter: { value: 0 },
    uIntro: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uMap: { value: glowTex },
  };

  // Helper returning the natural slightly bell-shaped pine radius at height fraction hNorm [0..1]
  function pineRadiusAt(hNorm) {
    return Math.pow(Math.max(0.0, 1.0 - hNorm * 0.96), 0.92) * baseRadius;
  }

  // =========================================================================
  // 1. Dark Rich Trunk Core (gives lush dense emerald fullness behind the boughs)
  // =========================================================================
  const trunkMat = new THREE.MeshBasicMaterial({
    color: '#052b1c',
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const trunk = new THREE.Mesh(
    new THREE.ConeGeometry(baseRadius * 0.62, treeHeight * 0.86, 22),
    trunkMat
  );
  trunk.position.y = baseY + treeHeight * 0.49;
  group.add(trunk);

  // =========================================================================
  // 2. Lush Branched Drooping Pine Boughs (particle fronds curving outward & down)
  // =========================================================================
  const foliageCount = 9200;
  const posTree = new Float32Array(foliageCount * 3);
  const posScatter = new Float32Array(foliageCount * 3);
  const colors = new Float32Array(foliageCount * 3);
  const sizes = new Float32Array(foliageCount);
  const phases = new Float32Array(foliageCount);
  const introDelays = new Float32Array(foliageCount);

  const cDeepPine = new THREE.Color('#055939');
  const cEmerald = new THREE.Color('#0ca367');
  const cJade = new THREE.Color('#1bd68b');
  const cFrostedMint = new THREE.Color('#7affc9');
  const cGoldLight = new THREE.Color('#ffe088');
  const cWarmWhite = new THREE.Color('#fff9ea');
  const cRuby = new THREE.Color('#ff3e55');
  const cCyan = new THREE.Color('#42e3ff');
  const tmpColor = new THREE.Color();

  // Build radial drooping branch spines organized in tiered whorls
  const branches = [];
  const tierCount = 13;
  for (let tier = 0; tier < tierCount; tier++) {
    const hNorm = (tier / (tierCount - 1)) * 0.92; // 0 bottom skirt -> 0.92 near apex
    const tierY = baseY + 1.05 + hNorm * (treeHeight - 1.15);
    const maxR = pineRadiusAt(hNorm) * (1.0 + (tier === 0 ? 0.08 : 0.03 * Math.sin(tier * 2.1)));
    const countInTier = Math.max(6, Math.round(22 * (1 - hNorm * 0.72)));
    const angleOffset = tier * 0.67;

    for (let b = 0; b < countInTier; b++) {
      const angle = angleOffset + (b / countInTier) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const len = maxR * (0.86 + Math.random() * 0.24);
      // Lower boughs droop dramatically outward & curve back up slightly at tips!
      const droop = (1.15 - hNorm * 0.75) * (0.65 + Math.random() * 0.25);
      branches.push({ y: tierY, angle, len, droop, hNorm });
    }
  }

  for (let i = 0; i < foliageCount; i++) {
    const isFairyLight = i >= foliageCount - 1000;
    const br = branches[i % branches.length];
    const t = Math.pow(Math.random(), isFairyLight ? 0.45 : 0.78); // 0 inner trunk -> 1 branch tip
    const r = 0.12 + t * br.len;
    const arch = Math.sin(t * Math.PI * 0.85) * br.droop * -0.9 + Math.pow(t, 3) * (0.35 * (1 - br.hNorm));
    const spreadSide = (Math.random() - 0.5) * (0.52 * (1 - br.hNorm * 0.55) * (0.35 + t * 0.85));
    const spreadY = (Math.random() - 0.5) * (0.34 * (1 - br.hNorm * 0.5));

    const cosA = Math.cos(br.angle);
    const sinA = Math.sin(br.angle);
    const x = cosA * r - sinA * spreadSide;
    const z = sinA * r + cosA * spreadSide;
    const y = Math.max(baseY + 0.12, br.y + arch + spreadY);

    posTree[i * 3] = x;
    posTree[i * 3 + 1] = y;
    posTree[i * 3 + 2] = z;
    introDelays[i] = THREE.MathUtils.clamp(
      ((baseY + treeHeight - y) / treeHeight) * 0.93,
      0,
      0.93
    );

    const gp = sampleGalaxyPoint(i, 2.2, 20.5);
    posScatter[i * 3] = gp.x;
    posScatter[i * 3 + 1] = gp.y;
    posScatter[i * 3 + 2] = gp.z;

    if (isFairyLight) {
      const pick = Math.random();
      if (pick < 0.48) tmpColor.copy(cWarmWhite);
      else if (pick < 0.78) tmpColor.copy(cGoldLight);
      else if (pick < 0.9) tmpColor.copy(cRuby);
      else tmpColor.copy(cCyan);
      sizes[i] = 0.24 + Math.random() * 0.28;
    } else {
      // Rich emerald body with glittering jade/mint highlights near branch tips!
      const tipMix = t;
      const rnd = Math.random();
      if (tipMix > 0.78 && rnd < 0.42) {
        tmpColor.lerpColors(cJade, cFrostedMint, Math.random() * 0.65);
      } else if (rnd < 0.42) {
        tmpColor.copy(cDeepPine);
      } else if (rnd < 0.82) {
        tmpColor.lerpColors(cEmerald, cJade, tipMix * 0.6);
      } else {
        tmpColor.copy(cJade);
      }
      sizes[i] = 0.28 + Math.random() * 0.28;
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const treeGeo = new THREE.BufferGeometry();
  treeGeo.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
  treeGeo.setAttribute('aScatterPos', new THREE.BufferAttribute(posScatter, 3));
  treeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  treeGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  treeGeo.setAttribute('aIntroDelay', new THREE.BufferAttribute(introDelays, 1));

  const particleVert = `
    attribute vec3 aScatterPos;
    attribute float aSize;
    attribute float aPhase;
    attribute float aIntroDelay;
    uniform float uTime;
    uniform float uScatter;
    uniform float uIntro;
    uniform float uPixelRatio;
    varying vec3 vColor;
    varying float vTwinkle;
    varying float vIntro;
    void main() {
      vColor = color;
      float s = uScatter;
      float introStage = clamp((uIntro - 0.23) / 0.39, 0.0, 1.0);
      float reveal = smoothstep(aIntroDelay, aIntroDelay + 0.055, introStage);
      vIntro = smoothstep(0.02, 0.2, reveal);
      vec3 target = mix(position, aScatterPos, s);
      float spiralAngle = aPhase + uTime * (0.8 + (1.0 - reveal) * 1.8);
      float launchRadius = 0.45 + (1.0 - reveal) * 0.8;
      vec3 launchPos = vec3(cos(spiralAngle) * launchRadius, 6.57, sin(spiralAngle) * launchRadius);
      vec3 pos = mix(launchPos, target, reveal);
      float swirl = s * (0.45 + 0.18 * sin(aPhase + uTime * 0.4)) * 1.1;
      float cs = cos(swirl);
      float sn = sin(swirl);
      pos.xz = mat2(cs, -sn, sn, cs) * pos.xz;
      pos.y += sin(uTime * 1.4 + aPhase) * (0.025 + s * 0.32);
      pos.x += cos(uTime * 1.0 + aPhase * 1.3) * (0.015 + s * 0.2);

      vTwinkle = 0.72 + 0.28 * sin(uTime * 3.0 + aPhase * 2.1);
      vec4 mv = modelViewMatrix * vec4(pos, 1.0);
      float sizeBoost = 1.0 + s * 0.38;
      gl_PointSize = aSize * sizeBoost * uPixelRatio * (270.0 / max(-mv.z, 1.5)) * (0.82 + 0.34 * vTwinkle) * vIntro;
      gl_Position = projectionMatrix * mv;
    }
  `;

  // Normal alpha blending for foliage gives lush, crisp, jewel-rich emerald boughs
  // instead of washing out to flat white like pure additive stacking!
  const foliageMat = new THREE.ShaderMaterial({
    uniforms: treeUniforms,
    vertexShader: particleVert,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vIntro;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a < 0.08 || vIntro < 0.01) discard;
        vec3 col = vColor * (0.85 + 0.38 * vTwinkle);
        gl_FragColor = vec4(col, tex.a * 0.92 * vIntro);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexColors: true,
  });

  group.add(new THREE.Points(treeGeo, foliageMat));

  // Extra glowing warm-gold under-skirt droplets radiating near the base like the photo!
  const skirtLightCount = 460;
  const skTree = new Float32Array(skirtLightCount * 3);
  const skScatter = new Float32Array(skirtLightCount * 3);
  const skCol = new Float32Array(skirtLightCount * 3);
  const skSize = new Float32Array(skirtLightCount);
  const skPhase = new Float32Array(skirtLightCount);
  const skIntroDelay = new Float32Array(skirtLightCount);
  for (let i = 0; i < skirtLightCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.5 + Math.pow(Math.random(), 0.65) * 3.8;
    skTree[i * 3] = Math.cos(a) * r;
    skTree[i * 3 + 1] = baseY + 0.08 + Math.random() * 0.95;
    skTree[i * 3 + 2] = Math.sin(a) * r;
    skIntroDelay[i] = THREE.MathUtils.clamp(
      ((baseY + treeHeight - skTree[i * 3 + 1]) / treeHeight) * 0.93,
      0,
      0.93
    );

    const gp = sampleGalaxyPoint(i * 3, 4.0, 17.5);
    skScatter[i * 3] = gp.x;
    skScatter[i * 3 + 1] = gp.y;
    skScatter[i * 3 + 2] = gp.z;

    tmpColor.lerpColors(cGoldLight, cWarmWhite, Math.random());
    skCol[i * 3] = tmpColor.r;
    skCol[i * 3 + 1] = tmpColor.g;
    skCol[i * 3 + 2] = tmpColor.b;
    skSize[i] = 0.28 + Math.random() * 0.34;
    skPhase[i] = Math.random() * Math.PI * 2;
  }
  const skGeo = new THREE.BufferGeometry();
  skGeo.setAttribute('position', new THREE.BufferAttribute(skTree, 3));
  skGeo.setAttribute('aScatterPos', new THREE.BufferAttribute(skScatter, 3));
  skGeo.setAttribute('color', new THREE.BufferAttribute(skCol, 3));
  skGeo.setAttribute('aSize', new THREE.BufferAttribute(skSize, 1));
  skGeo.setAttribute('aPhase', new THREE.BufferAttribute(skPhase, 1));
  skGeo.setAttribute('aIntroDelay', new THREE.BufferAttribute(skIntroDelay, 1));

  const additiveMat = new THREE.ShaderMaterial({
    uniforms: treeUniforms,
    vertexShader: particleVert,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vIntro;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a < 0.03 || vIntro < 0.01) discard;
        vec3 col = vColor * (0.95 + 0.45 * vTwinkle);
        gl_FragColor = vec4(col, tex.a * (0.62 + 0.3 * vTwinkle) * vIntro);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  group.add(new THREE.Points(skGeo, additiveMat));

  // =========================================================================
  // 3. Signature Bright White-Gold Continuous Spiral Garland (tucked snugly on boughs!)
  // =========================================================================
  const garlandTurns = 7.5;
  const curvePts = [];
  const curveSamples = 220;
  for (let i = 0; i <= curveSamples; i++) {
    const t = i / curveSamples;
    const angle = t * garlandTurns * Math.PI * 2;
    const r = pineRadiusAt(t * 0.94) + 0.06 * (1 - t * 0.65);
    const y = baseY + 1.15 + t * (treeHeight - 1.05) + Math.sin(angle * 3.0) * 0.05;
    curvePts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(curvePts);
  const garlandDrawCurve = new THREE.CatmullRomCurve3([...curvePts].reverse());
  const garlandTubeGeo = new THREE.TubeGeometry(garlandDrawCurve, 260, 0.036, 8, false);
  garlandTubeGeo.setDrawRange(0, 0);
  const garlandTubeMat = new THREE.MeshBasicMaterial({
    color: '#fff6e4',
    transparent: true,
    opacity: 0.78,
  });
  const garlandTube = new THREE.Mesh(garlandTubeGeo, garlandTubeMat);
  group.add(garlandTube);

  // Outer soft luminous halo around the spiral garland
  const garlandGlowGeo = new THREE.TubeGeometry(garlandDrawCurve, 260, 0.088, 8, false);
  garlandGlowGeo.setDrawRange(0, 0);
  const garlandGlowMat = new THREE.MeshBasicMaterial({
    color: '#ffe0a8',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const garlandGlow = new THREE.Mesh(garlandGlowGeo, garlandGlowMat);
  group.add(garlandGlow);

  const cyanCurvePts = curvePts.map((pt) => {
    const angle = Math.atan2(pt.z, pt.x) + Math.PI;
    const radius = Math.hypot(pt.x, pt.z) + 0.18;
    return new THREE.Vector3(Math.cos(angle) * radius, pt.y, Math.sin(angle) * radius);
  });
  const cyanDrawCurve = new THREE.CatmullRomCurve3(cyanCurvePts.reverse());
  const cyanRibbonGeo = new THREE.TubeGeometry(cyanDrawCurve, 260, 0.027, 8, false);
  cyanRibbonGeo.setDrawRange(0, 0);
  const cyanRibbonMat = new THREE.MeshBasicMaterial({
    color: '#72fff0',
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cyanRibbon = new THREE.Mesh(cyanRibbonGeo, cyanRibbonMat);
  group.add(cyanRibbon);

  const cyanGlowGeo = new THREE.TubeGeometry(cyanDrawCurve, 260, 0.075, 8, false);
  cyanGlowGeo.setDrawRange(0, 0);
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: '#45f4e8',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cyanGlow = new THREE.Mesh(cyanGlowGeo, cyanGlowMat);
  group.add(cyanGlow);

  // Sparkling micro-light beads along the spiral garland (explode into cosmic orbital rings!)
  const ribCount = 2000;
  const rTree = new Float32Array(ribCount * 3);
  const rScatter = new Float32Array(ribCount * 3);
  const rCol = new Float32Array(ribCount * 3);
  const rSize = new Float32Array(ribCount);
  const rPhase = new Float32Array(ribCount);
  const rIntroDelay = new Float32Array(ribCount);

  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const pt = garlandCurve.getPoint(t);
    const spread = (Math.random() - 0.5) * 0.24;
    rTree[i * 3] = pt.x + (Math.random() - 0.5) * 0.22;
    rTree[i * 3 + 1] = pt.y + spread * 0.7;
    rTree[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.22;
    rIntroDelay[i] = THREE.MathUtils.clamp(
      ((baseY + treeHeight - rTree[i * 3 + 1]) / treeHeight) * 0.93,
      0,
      0.93
    );

    // Scatter into grand sweeping golden & cyan galaxy rings
    const isGold = i % 2 === 0;
    const ringR = (isGold ? 9.2 : 13.0) + (Math.random() - 0.5) * 3.4;
    const ringA = t * Math.PI * 6 + (Math.random() - 0.5) * 0.35;
    const tilt = isGold ? 0.3 : -0.35;
    rScatter[i * 3] = Math.cos(ringA) * ringR;
    rScatter[i * 3 + 1] = Math.sin(ringA) * ringR * tilt + 1.1 + (Math.random() - 0.5) * 1.2;
    rScatter[i * 3 + 2] = Math.sin(ringA) * ringR;

    if (Math.random() < 0.65) tmpColor.copy(cWarmWhite);
    else if (Math.random() < 0.85) tmpColor.copy(cGoldLight);
    else tmpColor.copy(cCyan);
    rCol[i * 3] = tmpColor.r;
    rCol[i * 3 + 1] = tmpColor.g;
    rCol[i * 3 + 2] = tmpColor.b;
    rSize[i] = 0.22 + Math.random() * 0.32;
    rPhase[i] = Math.random() * Math.PI * 2;
  }

  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(rTree, 3));
  ribGeo.setAttribute('aScatterPos', new THREE.BufferAttribute(rScatter, 3));
  ribGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 3));
  ribGeo.setAttribute('aSize', new THREE.BufferAttribute(rSize, 1));
  ribGeo.setAttribute('aPhase', new THREE.BufferAttribute(rPhase, 1));
  ribGeo.setAttribute('aIntroDelay', new THREE.BufferAttribute(rIntroDelay, 1));
  group.add(new THREE.Points(ribGeo, additiveMat));

  // =========================================================================
  // 4. Chunky Glossy Jewel-Like Ornaments (gold, crimson, pearl, cyan)
  // =========================================================================
  const ornamentPalette = [
    '#ffce45', // rich gold
    '#d91e36', // crimson red
    '#f5f8ff', // pearl white/silver
    '#ffce45', // extra gold balance matching reference photo
    '#20a8e8', // ice/cerulean blue
    '#d91e36', // extra crimson balance
  ];
  const ornamentGeo = new THREE.SphereGeometry(0.27, 22, 22);
  const ornaments = [];
  const ornamentCount = 88;
  for (let i = 0; i < ornamentCount; i++) {
    const colHex = ornamentPalette[i % ornamentPalette.length];
    const mat = new THREE.MeshStandardMaterial({
      color: colHex,
      metalness: 0.78,
      roughness: 0.14,
      emissive: new THREE.Color(colHex).multiplyScalar(0.28),
    });
    const mesh = new THREE.Mesh(ornamentGeo, mat);
    const hNorm = 0.08 + Math.pow(Math.random(), 0.8) * 0.84;
    const scale = (1.18 - hNorm * 0.56) * (0.82 + Math.random() * 0.34);
    mesh.scale.setScalar(scale);

    const y = baseY + 0.9 + hNorm * (treeHeight - 1.0);
    const r = pineRadiusAt(hNorm) * (0.94 + Math.random() * 0.08);
    const angle = i * 2.39996 + Math.random() * 0.18;
    const home = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    const scatter = sampleGalaxyPoint(i * 4, 4.5, 16.5);
    mesh.position.copy(home);
    group.add(mesh);
    ornaments.push({ mesh, home, scatter, baseScale: scale, phase: Math.random() * Math.PI * 2 });
  }

  const letterCanvas = document.createElement('canvas');
  letterCanvas.width = 512;
  letterCanvas.height = 360;
  const letterCtx = letterCanvas.getContext('2d');
  letterCtx.fillStyle = '#f4dfbd';
  letterCtx.fillRect(0, 0, letterCanvas.width, letterCanvas.height);
  letterCtx.strokeStyle = '#c58b54';
  letterCtx.lineWidth = 8;
  letterCtx.strokeRect(12, 12, letterCanvas.width - 24, letterCanvas.height - 24);
  letterCtx.fillStyle = '#fff4df';
  letterCtx.beginPath();
  letterCtx.moveTo(20, 24);
  letterCtx.lineTo(256, 202);
  letterCtx.lineTo(492, 24);
  letterCtx.closePath();
  letterCtx.fill();
  letterCtx.strokeStyle = '#d0a16d';
  letterCtx.lineWidth = 5;
  letterCtx.beginPath();
  letterCtx.moveTo(20, 336);
  letterCtx.lineTo(190, 194);
  letterCtx.moveTo(492, 336);
  letterCtx.lineTo(322, 194);
  letterCtx.stroke();
  letterCtx.fillStyle = '#a83242';
  letterCtx.beginPath();
  letterCtx.arc(256, 228, 31, 0, Math.PI * 2);
  letterCtx.fill();
  letterCtx.fillStyle = '#fff0cf';
  letterCtx.font = '30px serif';
  letterCtx.textAlign = 'center';
  letterCtx.textBaseline = 'middle';
  letterCtx.fillText('✦', 256, 229);
  const letterTexture = new THREE.CanvasTexture(letterCanvas);
  letterTexture.colorSpace = THREE.SRGBColorSpace;

  const letterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 0.76),
    new THREE.MeshStandardMaterial({
      map: letterTexture,
      emissive: '#7b3f25',
      emissiveIntensity: 0.18,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  letterMesh.position.set(1.5, 0.45, 2.65);
  letterMesh.rotation.y = 0.52;
  letterMesh.userData.isLetter = true;
  group.add(letterMesh);
  const letterHome = letterMesh.position.clone();
  const letterScatter = sampleGalaxyPoint(888, 4.5, 16.5);

  // Extra 4-point star sparkles nestled around the boughs & garland
  const spCount = 260;
  const spTree = new Float32Array(spCount * 3);
  const spScatter = new Float32Array(spCount * 3);
  const spCol = new Float32Array(spCount * 3);
  const spSize = new Float32Array(spCount);
  const spPhase = new Float32Array(spCount);
  const spIntroDelay = new Float32Array(spCount);
  for (let i = 0; i < spCount; i++) {
    const hNorm = Math.random();
    const y = baseY + 0.8 + hNorm * (treeHeight - 0.3);
    const r = pineRadiusAt(hNorm) * (0.98 + Math.random() * 0.16);
    const a = Math.random() * Math.PI * 2;
    spTree[i * 3] = Math.cos(a) * r;
    spTree[i * 3 + 1] = y;
    spTree[i * 3 + 2] = Math.sin(a) * r;
    spIntroDelay[i] = THREE.MathUtils.clamp(
      ((baseY + treeHeight - y) / treeHeight) * 0.93,
      0,
      0.93
    );

    const gp = sampleGalaxyPoint(i * 2, 3.0, 19.5);
    spScatter[i * 3] = gp.x;
    spScatter[i * 3 + 1] = gp.y;
    spScatter[i * 3 + 2] = gp.z;

    tmpColor.copy(Math.random() < 0.72 ? cWarmWhite : cGoldLight);
    spCol[i * 3] = tmpColor.r;
    spCol[i * 3 + 1] = tmpColor.g;
    spCol[i * 3 + 2] = tmpColor.b;
    spSize[i] = 0.4 + Math.random() * 0.6;
    spPhase[i] = Math.random() * Math.PI * 2;
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spTree, 3));
  spGeo.setAttribute('aScatterPos', new THREE.BufferAttribute(spScatter, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  spGeo.setAttribute('aSize', new THREE.BufferAttribute(spSize, 1));
  spGeo.setAttribute('aPhase', new THREE.BufferAttribute(spPhase, 1));
  spGeo.setAttribute('aIntroDelay', new THREE.BufferAttribute(spIntroDelay, 1));
  const spMat = new THREE.ShaderMaterial({
    uniforms: { ...treeUniforms, uMap: { value: sparkleTex } },
    vertexShader: particleVert,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vIntro;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a < 0.03 || vIntro < 0.01) discard;
        vec3 col = vColor * (1.05 + 0.42 * vTwinkle);
        gl_FragColor = vec4(col, tex.a * (0.68 + 0.32 * vTwinkle) * vIntro);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  group.add(new THREE.Points(spGeo, spMat));

  // =========================================================================
  // 5. Crisp Luminous White-Gold 5-Pointed Star Topper
  // =========================================================================
  const starGroup = new THREE.Group();
  const starHomeY = baseY + treeHeight + 0.62;
  starGroup.position.set(0, 0.35, 0);

  const starMesh = new THREE.Mesh(
    createStarGeometry(0.92, 0.38, 0.16),
    new THREE.MeshBasicMaterial({
      color: '#fff8e6',
    })
  );
  starGroup.add(starMesh);

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sparkleTex,
      color: '#ffefbd',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starHalo.scale.set(3.2, 3.2, 1);
  starGroup.add(starHalo);

  const starGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffb85c',
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starGlow.scale.set(3.8, 3.8, 1);
  starGroup.add(starGlow);

  const starLight = new THREE.PointLight('#ffe0a0', 5.8, 22, 1.5);
  starGroup.add(starLight);
  group.add(starGroup);

  // Warm golden glow under the tree skirt matching reference photo
  const underLight = new THREE.PointLight('#ffcf86', 4.8, 16, 1.6);
  underLight.position.set(0, baseY + 1.4, 0);
  group.add(underLight);

  // =========================================================================
  // 6. Dense Circular Ring of 26 Wrapped Gift Boxes (matching reference palette!)
  // =========================================================================
  const giftThemes = [
    ['#c91f37', '#f7f2e8'], // crimson w/ pearl white ribbon
    ['#0d6b59', '#f7d57c'], // emerald teal w/ gold ribbon
    ['#d92638', '#ffd86b'], // bright red w/ gold ribbon
    ['#f2f5fb', '#d92638'], // white w/ crimson ribbon
    ['#872140', '#f7d57c'], // burgundy w/ gold ribbon
    ['#127d68', '#f2f5fb'], // teal green w/ white ribbon
  ];
  const gifts = [];
  const giftCount = 26;
  for (let i = 0; i < giftCount; i++) {
    const ring = i < 16 ? 0 : 1;
    const countInRing = ring === 0 ? 16 : 10;
    const localIdx = ring === 0 ? i : i - 16;
    const angle = (localIdx / countInRing) * Math.PI * 2 + (Math.random() - 0.5) * 0.16 + ring * 0.25;
    const dist = ring === 0 ? 4.35 + Math.random() * 0.95 : 2.95 + Math.random() * 0.95;

    const w = 0.52 + Math.random() * 0.54;
    const h = 0.42 + Math.random() * 0.58;
    const d = 0.52 + Math.random() * 0.54;
    const [bCol, rCol] = giftThemes[i % giftThemes.length];
    const box = createGiftBox(w, h, d, bCol, rCol);

    const home = new THREE.Vector3(Math.cos(angle) * dist, baseY + h / 2 - 0.04, Math.sin(angle) * dist);
    const homeRot = new THREE.Euler(0, angle + (Math.random() - 0.5) * 0.65, 0);
    const scatter = sampleGalaxyPoint(i * 5, 6.2, 16.5);
    scatter.y = (Math.random() - 0.5) * 9.5 + 1.0;

    box.position.copy(home);
    box.rotation.copy(homeRot);
    group.add(box);
    gifts.push({ mesh: box, home, homeRot, scatter, phase: Math.random() * Math.PI * 2 });
  }

  // =========================================================================
  // 7. Warm Luminous Circular Pedestal Floor Ring under the Gift Circle
  // =========================================================================
  const pedestalTex = createPedestalRingTexture();
  const floorGeo = new THREE.PlaneGeometry(13.6, 13.6);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshBasicMaterial({
    map: pedestalTex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const floorHalo = new THREE.Mesh(floorGeo, floorMat);
  floorHalo.position.y = baseY - 0.06;
  group.add(floorHalo);

  const iceRingMat = new THREE.MeshBasicMaterial({
    color: '#65eaff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const iceRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.25, 0.035, 8, 180),
    iceRingMat
  );
  iceRing.rotation.x = -Math.PI / 2;
  iceRing.position.y = baseY + 0.015;
  iceRing.scale.setScalar(0.2);
  group.add(iceRing);

  return {
    group,
    getInteractiveMeshes() {
      return [letterMesh];
    },
    update(time, dt, scatterAmount, introProgress = 1.0) {
      treeUniforms.uTime.value = time;
      treeUniforms.uScatter.value = scatterAmount;
      treeUniforms.uIntro.value = introProgress;

      const treeFade = THREE.MathUtils.smoothstep(introProgress, 0.23, 0.63);
      const ribbonReveal = THREE.MathUtils.smoothstep(introProgress, 0.27, 0.81);
      const ribbonDrawCount = Math.floor(260 * ribbonReveal) * 8 * 6;
      garlandTubeGeo.setDrawRange(0, ribbonDrawCount);
      garlandGlowGeo.setDrawRange(0, ribbonDrawCount);
      cyanRibbonGeo.setDrawRange(0, ribbonDrawCount);
      cyanGlowGeo.setDrawRange(0, ribbonDrawCount);

      // Fade the solid tree core as particles form around it.
      const solidFade = Math.max(0, 1.0 - scatterAmount * 1.65) * treeFade;
      trunkMat.opacity = solidFade * 0.85;
      trunk.visible = trunkMat.opacity > 0.02;

      garlandTubeMat.opacity = solidFade * 0.78;
      garlandGlowMat.opacity = solidFade * 0.22;
      cyanRibbonMat.opacity = solidFade * 0.72;
      cyanGlowMat.opacity = solidFade * 0.22;
      garlandTube.visible = solidFade > 0.02;
      garlandGlow.visible = solidFade > 0.02;
      cyanRibbon.visible = solidFade > 0.02;
      cyanGlow.visible = solidFade > 0.02;

      // The opening star rises from center and settles into its topper position.
      const starRise = THREE.MathUtils.smoothstep(introProgress, 0.15, 0.25);
      const starY = THREE.MathUtils.lerp(0.35, starHomeY, starRise);
      starMesh.rotation.y = time * THREE.MathUtils.lerp(0.18, 0.65, starRise);
      starGroup.position.y = starY + scatterAmount * 2.2 + Math.sin(time * 2.1) * 0.1;
      const starScale =
        THREE.MathUtils.lerp(1.55, 1.0, starRise) +
        Math.sin(time * 3.0) * 0.06 +
        scatterAmount * 0.25;
      starMesh.scale.setScalar(starScale);
      starHalo.scale.set(3.2 * starScale, 3.2 * starScale, 1);
      starGlow.scale.set(3.8 * starScale, 3.8 * starScale, 1);
      starLight.intensity = THREE.MathUtils.lerp(5.8, 4.2, starRise);

      // Update ornaments
      for (let i = 0; i < ornaments.length; i++) {
        const o = ornaments[i];
        o.mesh.position.lerpVectors(o.home, o.scatter, scatterAmount);
        const reveal = THREE.MathUtils.clamp(
          (introProgress - (0.46 + (i / ornaments.length) * 0.38)) / 0.055,
          0,
          1
        );
        const elastic =
          reveal === 0 ? 0 : 1 + 2.2 * (reveal - 1) ** 3 + 1.2 * (reveal - 1) ** 2;
        o.mesh.scale.setScalar(o.baseScale * (0.01 + elastic * 0.99));
        o.mesh.visible = reveal > 0.02;
        if (scatterAmount > 0.02) {
          o.mesh.position.y += Math.sin(time * 1.3 + o.phase) * 0.32 * scatterAmount;
        }
      }

      const letterReveal = THREE.MathUtils.smoothstep(introProgress, 0.55, 0.72);
      letterMesh.visible = letterReveal > 0.02;
      letterMesh.position.lerpVectors(letterHome, letterScatter, scatterAmount);
      letterMesh.position.y += Math.sin(time * 1.2) * 0.06;
      letterMesh.scale.setScalar(letterReveal);

      // Update gift boxes
      for (let i = 0; i < gifts.length; i++) {
        const g = gifts[i];
        g.mesh.position.lerpVectors(g.home, g.scatter, scatterAmount);
        const reveal = THREE.MathUtils.clamp(
          (introProgress - (0.46 + (i / gifts.length) * 0.38)) / 0.06,
          0,
          1
        );
        const elastic =
          reveal === 0 ? 0 : 1 + 2.2 * (reveal - 1) ** 3 + 1.2 * (reveal - 1) ** 2;
        g.mesh.scale.setScalar(0.01 + elastic * 0.99);
        g.mesh.visible = reveal > 0.02;
        if (scatterAmount > 0.02) {
          g.mesh.position.y += Math.sin(time * 1.15 + g.phase) * 0.5 * scatterAmount;
          g.mesh.rotation.x = g.homeRot.x + scatterAmount * Math.sin(time * 0.65 + g.phase) * 1.5;
          g.mesh.rotation.y = g.homeRot.y + scatterAmount * (time * 0.5 + g.phase);
          g.mesh.rotation.z = g.homeRot.z + scatterAmount * Math.cos(time * 0.55 + g.phase) * 1.1;
        } else {
          g.mesh.rotation.copy(g.homeRot);
        }
      }

      floorMat.opacity = 0.95 * treeFade * (1.0 - scatterAmount * 0.85);
      const ringProgress = THREE.MathUtils.smoothstep(introProgress, 0.3, 0.8);
      iceRing.scale.setScalar(0.2 + ringProgress * 0.8);
      iceRingMat.opacity = ringProgress * 0.58 * (1.0 - scatterAmount * 0.7);
      underLight.intensity = (4.8 * treeFade * (1.0 - scatterAmount * 0.72)) + Math.sin(time * 2.0) * 0.25;
    },
    setPixelRatio(pr) {
      treeUniforms.uPixelRatio.value = Math.min(pr, 2);
    },
  };
}
