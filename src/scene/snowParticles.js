import * as THREE from 'three';

/**
 * Gently falling multi-layered crystalline snowflakes & sparkling dust.
 */
export function createSnowParticles(snowflakeTex, glowTex) {
  const group = new THREE.Group();

  // Layer 1: Fine drifting snow dust
  const dustCount = 1100;
  const dustPos = new Float32Array(dustCount * 3);
  const dustVel = new Float32Array(dustCount * 3);
  const dustPhase = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 44;
    dustPos[i * 3 + 1] = Math.random() * 28 - 6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    dustVel[i * 3] = (Math.random() - 0.5) * 0.35;
    dustVel[i * 3 + 1] = -(0.55 + Math.random() * 1.15);
    dustVel[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    dustPhase[i] = Math.random() * Math.PI * 2;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.26,
    map: glowTex,
    color: '#e8f4ff',
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  group.add(dust);

  // Layer 2: Crisp crystalline larger snowflakes
  const flakeCount = 240;
  const flakePos = new Float32Array(flakeCount * 3);
  const flakeVel = new Float32Array(flakeCount * 2);
  const flakePhase = new Float32Array(flakeCount);

  for (let i = 0; i < flakeCount; i++) {
    flakePos[i * 3] = (Math.random() - 0.5) * 34;
    flakePos[i * 3 + 1] = Math.random() * 24 - 5;
    flakePos[i * 3 + 2] = (Math.random() - 0.5) * 28;
    flakeVel[i * 2] = 0.7 + Math.random() * 0.9; // fall speed
    flakeVel[i * 2 + 1] = 0.25 + Math.random() * 0.5; // sway amp
    flakePhase[i] = Math.random() * Math.PI * 2;
  }

  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3));
  const flakeMat = new THREE.PointsMaterial({
    size: 0.52,
    map: snowflakeTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flakes = new THREE.Points(flakeGeo, flakeMat);
  group.add(flakes);

  return {
    group,
    update(dt, time, scatterAmount) {
      const dAttr = dustGeo.attributes.position;
      const speedMul = 1.0 + scatterAmount * 0.55;
      for (let i = 0; i < dustCount; i++) {
        let x = dAttr.getX(i) + (dustVel[i * 3] + Math.sin(time * 0.6 + dustPhase[i]) * 0.22) * dt;
        let y = dAttr.getY(i) + dustVel[i * 3 + 1] * dt * speedMul;
        let z = dAttr.getZ(i) + dustVel[i * 3 + 2] * dt;
        if (y < -6) {
          y = 22;
          x = (Math.random() - 0.5) * 44;
          z = (Math.random() - 0.5) * 38;
        }
        dAttr.setXYZ(i, x, y, z);
      }
      dAttr.needsUpdate = true;

      const fAttr = flakeGeo.attributes.position;
      for (let i = 0; i < flakeCount; i++) {
        let x = fAttr.getX(i) + Math.sin(time * 0.8 + flakePhase[i]) * flakeVel[i * 2 + 1] * dt;
        let y = fAttr.getY(i) - flakeVel[i * 2] * dt * speedMul;
        let z = fAttr.getZ(i) + Math.cos(time * 0.65 + flakePhase[i]) * 0.16 * dt;
        if (y < -6) {
          y = 19;
          x = (Math.random() - 0.5) * 34;
          z = (Math.random() - 0.5) * 28;
        }
        fAttr.setXYZ(i, x, y, z);
      }
      fAttr.needsUpdate = true;
    },
  };
}
