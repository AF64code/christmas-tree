import * as THREE from 'three';

/**
 * Generates a soft radial glow sprite for particles and fairy lights.
 */
export function createGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.45)', size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, inner);
  grad.addColorStop(0.22, mid);
  grad.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a 4-point star sparkle sprite for bright glints.
 */
export function createSparkleTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const rad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.65);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.25, 'rgba(255,244,200,0.65)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    const g = ctx.createLinearGradient(0, 0, c, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.4, 'rgba(255,245,215,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.032);
    ctx.quadraticCurveTo(c * 0.25, -size * 0.012, c, 0);
    ctx.quadraticCurveTo(c * 0.25, size * 0.012, 0, size * 0.032);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a delicate crystalline snowflake sprite.
 */
export function createSnowflakeTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.55);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.4, 'rgba(220,240,255,0.45)');
  grad.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.025;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -c * 0.72);
    ctx.stroke();

    ctx.lineWidth = size * 0.016;
    ctx.beginPath();
    ctx.moveTo(0, -c * 0.36);
    ctx.lineTo(-c * 0.14, -c * 0.48);
    ctx.moveTo(0, -c * 0.36);
    ctx.lineTo(c * 0.14, -c * 0.48);
    ctx.moveTo(0, -c * 0.54);
    ctx.lineTo(-c * 0.11, -c * 0.64);
    ctx.moveTo(0, -c * 0.54);
    ctx.lineTo(c * 0.11, -c * 0.64);
    ctx.stroke();
    ctx.lineWidth = size * 0.025;
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an icy concentric glowing floor texture beneath the tree.
 */
export function createFloorGlowTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const base = ctx.createRadialGradient(c, c, 0, c, c, c);
  base.addColorStop(0.0, 'rgba(130, 215, 255, 0.52)');
  base.addColorStop(0.22, 'rgba(65, 165, 240, 0.28)');
  base.addColorStop(0.45, 'rgba(25, 85, 165, 0.14)');
  base.addColorStop(0.75, 'rgba(10, 30, 75, 0.05)');
  base.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Concentric delicate rings
  [0.24, 0.37, 0.51, 0.65].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(c, c, c * r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(140,225,255,0.22)' : 'rgba(255,220,150,0.12)';
    ctx.lineWidth = idx === 0 ? 3 : 1.5;
    ctx.stroke();
  });

  // Subtle snow sparkles on the floor
  for (let i = 0; i < 160; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * c * 0.8;
    const x = c + Math.cos(angle) * dist;
    const y = c + Math.sin(angle) * dist;
    const rad = Math.random() * 2.2 + 0.5;
    ctx.fillStyle = Math.random() > 0.3 ? 'rgba(210,245,255,0.45)' : 'rgba(255,235,180,0.5)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a metallic / frosted photo frame sheen texture.
 */
export function createFallbackPhotoTexture(index = 0) {
  const palettes = [
    ['#1e3a5f', '#0b1829', '❄️', 'Winter Wish'],
    ['#5c2630', '#1d0a12', '🎄', 'Merry Noel'],
    ['#1f4d3f', '#0b1d1a', '🎁', 'Sweet Gift'],
    ['#2d2b55', '#0f1024', '⭐', 'Silent Night'],
    ['#4f3a1e', '#1a1207', '🦌', 'Warm Glow'],
  ];
  const [c1, c2, emoji, label] = palettes[index % palettes.length];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.45 + 0.1})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, Math.random() * 3 + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '140px serif';
  ctx.fillText(emoji, 256, 225);
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillText(label, 256, 365);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
