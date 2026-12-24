import * as THREE from 'three';

/**
 * Builds the deep night sky dome, flowing Aurora Borealis ribbons (GLSL shader),
 * twinkling starfield, and distant snowy mountain / evergreen silhouette ring.
 */
export function createAuroraSky(glowTex) {
  const group = new THREE.Group();

  // 1. Deep night sky dome gradient (rich midnight navy matching reference)
  const skyGeo = new THREE.SphereGeometry(140, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#01040b') },
      uMidColor: { value: new THREE.Color('#03091a') },
      uHorizonColor: { value: new THREE.Color('#071834') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.08, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Flowing Aurora Borealis ribbons curving across the backdrop
  const auroraUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 1.0 },
  };

  const auroraVertex = `
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 pos = position;
      float wave = sin(uv.x * 8.5 + uTime * 0.38) * 1.9
                 + cos(uv.x * 4.2 - uTime * 0.22) * 1.4;
      pos.z += wave;
      pos.y += sin(uv.x * 6.0 + uTime * 0.26) * 0.85 * uv.y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const auroraFragment = `
    uniform float uTime;
    uniform float uIntensity;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform float uPhase;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      // Soft edges at left/right & top/bottom
      float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
      float bottomFade = smoothstep(0.0, 0.25, vUv.y);
      float topFade = pow(1.0 - vUv.y, 1.55);

      // Curtain vertical streaks
      float s1 = sin(vUv.x * 26.0 + uTime * 0.45 + uPhase) * 0.5 + 0.5;
      float s2 = sin(vUv.x * 52.0 - uTime * 0.32 + uPhase * 2.0) * 0.5 + 0.5;
      float n = noise(vec2(vUv.x * 9.0 + uTime * 0.08 + uPhase, vUv.y * 2.4 - uTime * 0.12));
      float ribbon = (0.45 + 0.55 * n) * (0.55 + 0.45 * mix(s1, s2, 0.4));

      // Bright luminous lower wave crest with dramatic sweeping northern-lights curves
      float waveY = 0.34 + 0.26 * sin(vUv.x * 7.8 + uTime * 0.38 + uPhase) + 0.09 * cos(vUv.x * 14.0 - uTime * 0.26);
      float crest = exp(-pow((vUv.y - waveY) * 6.8, 2.0));
      float halo = exp(-pow((vUv.y - waveY) * 2.1, 2.0));

      float alpha = edgeX * (bottomFade * topFade * ribbon * 0.28 + crest * 0.44 + halo * 0.11) * uIntensity;
      vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.85, vUv.y + 0.22 * sin(vUv.x * 5.2 + uTime * 0.28)));
      col += vec3(0.18, 0.62, 0.85) * crest * 0.42;

      gl_FragColor = vec4(col * 0.78, clamp(alpha, 0.0, 0.68));
    }
  `;

  const ribbonConfigs = [
    {
      radius: 46,
      height: 15,
      y: 8.5,
      rotY: -0.25,
      arcStart: Math.PI * 0.62,
      arcLen: Math.PI * 0.82,
      cA: '#0ac8f0',
      cB: '#1645d4',
      phase: 0.0,
    },
    {
      radius: 52,
      height: 16,
      y: 10.2,
      rotY: 0.35,
      arcStart: Math.PI * 0.58,
      arcLen: Math.PI * 0.9,
      cA: '#00c9b7',
      cB: '#1c53e0',
      phase: 2.3,
    },
    {
      radius: 42,
      height: 11,
      y: 6.8,
      rotY: 0.0,
      arcStart: Math.PI * 0.7,
      arcLen: Math.PI * 0.7,
      cA: '#2cbcff',
      cB: '#5335d4',
      phase: 4.1,
    },
  ];

  ribbonConfigs.forEach((cfg) => {
    const geo = new THREE.CylinderGeometry(
      cfg.radius,
      cfg.radius * 0.96,
      cfg.height,
      110,
      16,
      true,
      cfg.arcStart,
      cfg.arcLen
    );
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: auroraUniforms.uTime,
        uIntensity: auroraUniforms.uIntensity,
        uColorA: { value: new THREE.Color(cfg.cA) },
        uColorB: { value: new THREE.Color(cfg.cB) },
        uPhase: { value: cfg.phase },
      },
      vertexShader: auroraVertex,
      fragmentShader: auroraFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.y;
    mesh.rotation.y = cfg.rotY;
    group.add(mesh);
  });

  // 3. Distant starry sky particles
  const starCount = 1500;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPhases = new Float32Array(starCount);
  const starSizes = new Float32Array(starCount);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#ccecff'),
    new THREE.Color('#ffe8bf'),
    new THREE.Color('#a4d8ff'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.05 + Math.random() * 0.95);
    const r = 68 + Math.random() * 48;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) - 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const col = palette[Math.floor(Math.random() * palette.length)];
    starColors[i * 3] = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
    starPhases[i] = Math.random() * Math.PI * 2;
    starSizes[i] = 0.6 + Math.random() * 2.2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

  const starUniforms = {
    uTime: { value: 0 },
    uMap: { value: glowTex },
  };
  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      void main() {
        vColor = color;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 1.9 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (160.0 / -mv.z) * (0.75 + 0.5 * vTwinkle);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vColor, tex.a * vTwinkle * 0.92);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  group.add(new THREE.Points(starGeo, starMat));

  // 4. Distant faceted blue snow-capped mountain ring + stylized pine trees
  const mountainMat = new THREE.MeshStandardMaterial({
    color: '#1b3f7a',
    flatShading: true,
    roughness: 0.78,
    metalness: 0.08,
    emissive: '#081833',
    emissiveIntensity: 0.45,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: '#dceeff',
    flatShading: true,
    roughness: 0.55,
    metalness: 0.05,
    emissive: '#356099',
    emissiveIntensity: 0.28,
  });
  const ridgeCount = 22;
  const ridgeRadius = 38;
  for (let i = 0; i < ridgeCount; i++) {
    const angle = (i / ridgeCount) * Math.PI * 2;
    const h = 5.4 + Math.abs(Math.sin(i * 1.7 + 0.5)) * 7.8;
    const w = 6.2 + (i % 3) * 2.4;
    const peak = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(w, h, 4), mountainMat);
    const capH = h * 0.34;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.34, capH, 4), snowCapMat);
    cap.position.y = h * 0.5 - capH * 0.5 + 0.03;
    peak.add(cone, cap);
    peak.position.set(
      Math.cos(angle) * ridgeRadius,
      h * 0.35 - 6.6,
      Math.sin(angle) * ridgeRadius
    );
    peak.rotation.y = angle + Math.random() * 0.7;
    group.add(peak);
  }

  // Evergreen pine silhouette ring closer to the horizon
  const pineMat = new THREE.MeshBasicMaterial({ color: '#030914' });
  const pineCount = 46;
  for (let i = 0; i < pineCount; i++) {
    const angle = (i / pineCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const r = 24 + (Math.random() - 0.5) * 6;
    const scale = 0.75 + Math.random() * 0.95;
    const pine = new THREE.Group();
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 6), pineMat);
    t1.position.y = 1.25;
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.0, 6), pineMat);
    t2.position.y = 2.4;
    pine.add(t1, t2);
    pine.scale.setScalar(scale);
    pine.position.set(Math.cos(angle) * r, -5.85, Math.sin(angle) * r);
    group.add(pine);
  }

  // Snow horizon ground plane fading seamlessly into distance
  const snowGroundGeo = new THREE.CircleGeometry(55, 64);
  snowGroundGeo.rotateX(-Math.PI / 2);
  const snowGroundMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uCenter: { value: new THREE.Color('#0c1f3a') },
      uEdge: { value: new THREE.Color('#020612') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uCenter;
      uniform vec3 uEdge;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        vec3 col = mix(uCenter, uEdge, smoothstep(0.05, 0.78, d));
        float a = 1.0 - smoothstep(0.72, 1.0, d);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const snowGround = new THREE.Mesh(snowGroundGeo, snowGroundMat);
  snowGround.position.y = -5.62;
  group.add(snowGround);

  return {
    group,
    update(time, scatterAmount) {
      auroraUniforms.uTime.value = time;
      // Slightly soften aurora while galaxy explosion fills the screen
      auroraUniforms.uIntensity.value = 1.0 - scatterAmount * 0.28;
      starUniforms.uTime.value = time;
    },
  };
}
