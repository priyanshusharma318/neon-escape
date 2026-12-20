import * as THREE from 'three';

const textureCache = new Map();

export function getGlowTexture() {
  if (textureCache.has('glow')) return textureCache.get('glow');
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('glow', tex);
  return tex;
}

export function getContactShadowTexture() {
  if (textureCache.has('shadow')) return textureCache.get('shadow');
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 128, 12, 64, 128, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.88)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.52)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.save();
  ctx.scale(0.62, 1.0);
  ctx.beginPath();
  ctx.arc(64 / 0.62, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set('shadow', tex);
  return tex;
}

export function getUnderglowTexture() {
  if (textureCache.has('underglow')) return textureCache.get('underglow');
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 128, 14, 64, 128, 120);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.8, 'rgba(255,255,255,0.12)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('underglow', tex);
  return tex;
}

export function getRoadTextures() {
  if (textureCache.has('roadMap')) {
    return {
      map: textureCache.get('roadMap'),
      roughnessMap: textureCache.get('roadRough'),
    };
  }

  const w = 512;
  const h = 512;

  // Color / Albedo map
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0d101b';
  ctx.fillRect(0, 0, w, h);

  // Subtle tire track wear bands (4 lanes)
  for (let lane = 0; lane < 4; lane++) {
    const cx = ((lane + 0.5) / 4) * w;
    const grad = ctx.createLinearGradient(cx - 48, 0, cx + 48, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.28, 'rgba(28,36,60,0.45)');
    grad.addColorStop(0.5, 'rgba(10,12,22,0.15)');
    grad.addColorStop(0.72, 'rgba(28,36,60,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 52, 0, 104, h);
  }

  // Fine asphalt grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 14 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 12},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer glowing edge lines
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(10, 0, 7, h);
  ctx.fillRect(w - 17, 0, 7, h);

  ctx.fillStyle = 'rgba(0,229,255,0.28)';
  ctx.fillRect(17, 0, 14, h);
  ctx.fillRect(w - 31, 0, 14, h);

  // Center double magenta/purple divider
  ctx.fillStyle = 'rgba(157, 78, 221, 0.85)';
  ctx.fillRect(w / 2 - 6, 0, 4, h);
  ctx.fillRect(w / 2 + 2, 0, 4, h);

  // Dashed lane lines at 1/4 and 3/4
  ctx.fillStyle = 'rgba(210, 240, 255, 0.8)';
  const dashPositions = [w * 0.25 - 3, w * 0.75 - 3];
  for (const dx of dashPositions) {
    for (let y = 16; y < h; y += 128) {
      ctx.fillRect(dx, y, 6, 62);
    }
  }

  // Cross-road subtle expansion seams
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 0, w, 3);
  ctx.fillRect(0, h / 2, w, 2);

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  // Roughness map (dark = wet shiny puddle, light = rougher dry asphalt)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d');
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, 256, 256);

  // Wet puddles
  for (let i = 0; i < 22; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const rad = 18 + Math.random() * 44;
    const g = rCtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, 'rgba(20,20,20,0.85)');
    g.addColorStop(0.6, 'rgba(40,40,40,0.45)');
    g.addColorStop(1, 'rgba(150,150,150,0)');
    rCtx.fillStyle = g;
    rCtx.beginPath();
    rCtx.arc(px, py, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Wet tire tracks
  for (let lane = 0; lane < 4; lane++) {
    const cx = ((lane + 0.5) / 4) * 256;
    rCtx.fillStyle = 'rgba(35,35,35,0.5)';
    rCtx.fillRect(cx - 18, 0, 10, 256);
    rCtx.fillRect(cx + 8, 0, 10, 256);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 2);

  textureCache.set('roadMap', map);
  textureCache.set('roadRough', roughnessMap);
  return { map, roughnessMap };
}

export function getBuildingTexture(variantIndex = 0) {
  const key = `building_${variantIndex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const palettes = [
    { bg: '#090c18', lit: ['#00e5ff', '#9d4edd', '#ff2e93', '#a8dfff'] },
    { bg: '#0b0a14', lit: ['#ffaa2b', '#ff6b2b', '#ffd580', '#00e5ff'] },
    { bg: '#070b16', lit: ['#5ce1e6', '#ffffff', '#7b8cff', '#00e5ff'] },
    { bg: '#11070d', lit: ['#ff304f', '#ff2e93', '#ff99aa', '#ffe0e6'] },
  ];
  const pal = palettes[variantIndex % palettes.length];

  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  // Structural vertical ribs
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = 0; x < w; x += 16) {
    ctx.fillRect(x, 0, 2, h);
  }

  const cols = 8;
  const rows = 24;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 1; r < rows - 1; r++) {
    const floorLitChance = 0.24 + Math.random() * 0.42;
    const bandMode = Math.random() < 0.14;
    for (let c = 0; c < cols; c++) {
      if (bandMode || Math.random() < floorLitChance) {
        const col = pal.lit[Math.floor(Math.random() * pal.lit.length)];
        const alpha = bandMode ? 0.8 : 0.35 + Math.random() * 0.55;
        ctx.fillStyle = col;
        ctx.globalAlpha = alpha;
        ctx.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 5);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Horizontal neon accent trim strip
  ctx.fillStyle = pal.lit[0];
  ctx.fillRect(0, Math.floor(h * 0.28), w, 3);
  ctx.fillStyle = pal.lit[1];
  ctx.fillRect(0, Math.floor(h * 0.68), w, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function getBillboardTexture(index = 0) {
  const key = `billboard_${index}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const designs = [
    { top: 'NEO TOKYO', main: '2099', sub: 'SECTOR 07', bg1: '#0a0720', bg2: '#2d0b4e', accent: '#00e5ff' },
    { top: 'SENTINEL AI', main: 'LOCKDOWN', sub: 'CURFEW ACTIVE', bg1: '#1d050c', bg2: '#4f081a', accent: '#ff304f' },
    { top: 'KINETIX LABS', main: 'OVERDRIVE', sub: 'NITRO CELL v9', bg1: '#041926', bg2: '#004e75', accent: '#00e5ff' },
    { top: 'CYBER CORP', main: 'サイバー', sub: 'NEURAL LINK', bg1: '#1c0524', bg2: '#5a1060', accent: '#ff2e93' },
    { top: 'HYPERION', main: 'SPEED', sub: 'NO LIMIT ZONE', bg1: '#1f1004', bg2: '#5e2c06', accent: '#ffaa2b' },
    { top: 'ZERO TRUST', main: 'ESCAPE', sub: 'OUTRUN THE GRID', bg1: '#061a18', bg2: '#0b443e', accent: '#26f0a5' },
  ];

  const d = designs[index % designs.length];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, d.bg1);
  grad.addColorStop(1, d.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Border frame
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.textAlign = 'center';
  ctx.fillStyle = d.accent;
  ctx.font = 'bold 28px "Orbitron", sans-serif';
  ctx.fillText(d.top, 256, 72);

  ctx.fillStyle = '#f5f7ff';
  ctx.shadowColor = d.accent;
  ctx.shadowBlur = 22;
  ctx.font = '900 76px "Orbitron", sans-serif';
  ctx.fillText(d.main, 256, 158);
  ctx.shadowBlur = 0;

  ctx.fillStyle = d.accent;
  ctx.font = 'bold 24px "Rajdhani", sans-serif';
  ctx.fillText(d.sub, 256, 208);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getHazardStripeTexture() {
  if (textureCache.has('hazard')) return textureCache.get('hazard');
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#18050a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#ff304f';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 24, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set('hazard', tex);
  return tex;
}
