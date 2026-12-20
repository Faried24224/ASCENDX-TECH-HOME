import * as THREE from 'three';
import { GadgetProduct } from '../data/mockups';

export interface ExplodeLayer {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

export interface ProductModelHandle {
  group: THREE.Group;
  primaryMaterials: THREE.MeshPhysicalMaterial[];
  secondaryMaterials: THREE.MeshStandardMaterial[];
  defaultCameraPos: THREE.Vector3;
  spinParts: THREE.Object3D[];
  explodeLayers: ExplodeLayer[];
  dispose: () => void;
}

/* -------------------------------------------------------------------------- */
/* Procedural Micro-Surface Textures (Zero external 404 assets)               */
/* -------------------------------------------------------------------------- */

function makeBrushedMetalMaps(maxAniso: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random streaks for authentic brushed titanium / aluminum grain
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < size; y++) {
    const shade = Math.floor(110 + rand() * 36);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, size, 1);

    const rShade = Math.floor(62 + rand() * 44);
    rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rCtx.fillRect(0, y, size, 1);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = Math.min(8, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = Math.min(8, maxAniso);
  return { bumpMap, roughnessMap };
}

function makeMicroGrainRoughness(base: number, spread: number, maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.floor((base + (rand() - 0.5) * spread) * 255)));
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeSpeakerMeshTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#141720';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeLensCoatingTexture(tintHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#040508';
  ctx.fillRect(0, 0, size, size);

  // Outer multi-coated optical glass ring
  const grad = ctx.createRadialGradient(cx * 0.85, cy * 0.8, 12, cx, cy, size * 0.48);
  grad.addColorStop(0, '#020305');
  grad.addColorStop(0.28, '#0b1020');
  grad.addColorStop(0.42, `${tintHex}88`);
  grad.addColorStop(0.56, '#0d1528');
  grad.addColorStop(0.75, '#190f2f');
  grad.addColorStop(1, '#040508');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Sharp inner aperture pupil
  ctx.fillStyle = '#020204';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.19, 0, Math.PI * 2);
  ctx.fill();

  // Realistic curved lens specular glints
  ctx.fillStyle = 'rgba(180,235,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(cx - 24, cy - 28, 16, 8, -0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(200,120,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 28, cy + 26, 12, 6, -0.65, 0, Math.PI * 2);
  ctx.fill();

  // Subtle concentric baffle rings
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  [0.32, 0.42].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeScreenTexture(
  kind:
    | 'iphone'
    | 'galaxy'
    | 'pixel'
    | 'xiaomi'
    | 'macbook'
    | 'laptop'
    | 'monitor'
    | 'handheld'
    | 'watch-apple'
    | 'watch-galaxy'
    | 'tablet',
  accentHex: string,
  title: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const isWide = kind === 'macbook' || kind === 'laptop' || kind === 'monitor' || kind === 'handheld';
  canvas.width = isWide ? 768 : 512;
  canvas.height = isWide ? 480 : 1024;
  if (kind === 'watch-apple' || kind === 'watch-galaxy') {
    canvas.width = 512;
    canvas.height = 512;
  }
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;

  // High-contrast studio OLED wallpaper
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#04060E');
  bg.addColorStop(0.45, '#101532');
  bg.addColorStop(1, '#050712');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Flowing sculpted OLED ribbons
  const orb1 = ctx.createRadialGradient(w * 0.28, h * 0.36, 10, w * 0.28, h * 0.36, w * 0.65);
  orb1.addColorStop(0, `${accentHex}cc`);
  orb1.addColorStop(0.38, '#5D3FD355');
  orb1.addColorStop(1, 'transparent');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, w, h);

  const orb2 = ctx.createRadialGradient(w * 0.78, h * 0.7, 10, w * 0.78, h * 0.7, w * 0.6);
  orb2.addColorStop(0, '#FF2E93aa');
  orb2.addColorStop(0.42, '#00F0FF33');
  orb2.addColorStop(1, 'transparent');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, w, h);

  if (kind === 'iphone' || kind === 'galaxy' || kind === 'pixel' || kind === 'xiaomi') {
    // Status bar icons
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('9:41', 42, 62);
    ctx.textAlign = 'right';
    ctx.fillText('5G · 100%', w - 42, 62);

    // Authentic camera cutout
    ctx.fillStyle = '#030406';
    if (kind === 'iphone') {
      ctx.beginPath();
      ctx.roundRect(w / 2 - 74, 34, 148, 38, 19);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(w / 2, 46, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp lock-screen clock
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 132px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('09:41', w / 2, 260);

    ctx.fillStyle = 'rgba(240,246,255,0.8)';
    ctx.font = '500 28px sans-serif';
    const sub =
      kind === 'iphone'
        ? 'Super Retina XDR · 120Hz'
        : kind === 'galaxy'
        ? 'Dynamic AMOLED 2X · QHD+'
        : kind === 'pixel'
        ? 'Super Actua · 3,000 nits'
        : 'Leica WQHD+ · 3,200 nits';
    ctx.fillText(sub, w / 2, 314);

    // Bottom lock-screen glass notification card
    ctx.fillStyle = 'rgba(8,12,28,0.68)';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, h - 250, w - 80, 128, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title.slice(0, 22), 78, h - 196);
    ctx.fillStyle = 'rgba(220,232,255,0.75)';
    ctx.font = '400 22px sans-serif';
    ctx.fillText('AscendX+ Official Release', 78, h - 156);

    // Home indicator bar
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 90, h - 38, 180, 8, 4);
    ctx.fill();
  } else if (kind === 'watch-apple' || kind === 'watch-galaxy') {
    if (kind === 'watch-galaxy') {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const r1 = i % 5 === 0 ? 198 : 210;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1);
        ctx.lineTo(w / 2 + Math.cos(a) * 224, h / 2 + Math.sin(a) * 224);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 168, -Math.PI * 0.72, Math.PI * 0.56);
    ctx.stroke();

    ctx.strokeStyle = '#FF2E93';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 140, -Math.PI * 0.55, Math.PI * 0.92);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 94px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('10:09', w / 2, h / 2 + 22);
    ctx.fillStyle = 'rgba(235,244,255,0.78)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText(kind === 'watch-apple' ? '3,000 NITS · TITANIUM' : '10 ATM · GPS L1+L5', w / 2, h / 2 + 72);
  } else if (kind === 'handheld') {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NINTENDO SWITCH OLED', 44, 58);

    const tileColors = [
      ['#00F0FF', '#12225A'],
      ['#FF2E93', '#2B1038'],
      ['#8B5CF6', '#151238'],
    ];
    tileColors.forEach(([c1, c2], i) => {
      const g = ctx.createLinearGradient(0, 100, 0, 340);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(44 + i * 232, 104, 212, 248, 22);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(44, 392, w - 88, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '500 20px sans-serif';
    ctx.fillText('7.0" OLED · Handheld · Docked · Tabletop', 44, 434);
  } else {
    // MacBook / Laptop / Monitor / Tablet desktop interface
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, w, 34);

    if (kind === 'macbook') {
      // Authentic top center display notch
      ctx.fillStyle = '#030407';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 58, 0, 116, 30, [0, 0, 10, 10]);
      ctx.fill();
    }

    // Left glass studio window
    ctx.fillStyle = 'rgba(12,18,38,0.62)';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(44, 68, w * 0.56, h - 160, 18);
    ctx.fill();
    ctx.stroke();

    // Color wheel / timeline bars inside window
    ctx.fillStyle = accentHex;
    ctx.fillRect(72, 118, w * 0.36, 12);
    ctx.fillStyle = '#FF2E93';
    ctx.fillRect(72, 148, w * 0.28, 12);
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(72, 178, w * 0.42, 12);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 34px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title.slice(0, 20), 72, 265);
    ctx.fillStyle = 'rgba(220,234,255,0.72)';
    ctx.font = '500 20px sans-serif';
    ctx.fillText('Calibrated P3 Color · ProMotion 120Hz', 72, 302);

    // Right dock widget
    ctx.fillStyle = 'rgba(10,14,32,0.7)';
    ctx.beginPath();
    ctx.roundRect(w * 0.64, 68, w * 0.3, h - 160, 18);
    ctx.fill();
    ctx.stroke();

    // Bottom Dock bar
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(w * 0.28, h - 58, w * 0.44, 38, 19);
    ctx.fill();
    [accentHex, '#8B5CF6', '#FF2E93', '#FFFFFF', '#00E5A0'].forEach((dc, idx) => {
      ctx.fillStyle = dc;
      ctx.beginPath();
      ctx.roundRect(w * 0.31 + idx * (w * 0.082), h - 49, 20, 20, 6);
      ctx.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeKeyboardTexture(rgbUnder: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 336;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0D101B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rows = 5;
  const cols = 14;
  const gap = 8;
  const padX = 22;
  const padY = 22;
  const kw = (canvas.width - padX * 2 - gap * (cols - 1)) / cols;
  const kh = (canvas.height - padY * 2 - gap * (rows - 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === rows - 1 && c >= 4 && c <= 9) {
        if (c === 4) {
          if (rgbUnder) {
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(padX + c * (kw + gap) - 2, padY + r * (kh + gap) - 2, kw * 6 + gap * 5 + 4, kh + 4);
          }
          ctx.fillStyle = '#1D2132';
          ctx.beginPath();
          ctx.roundRect(padX + c * (kw + gap), padY + r * (kh + gap), kw * 6 + gap * 5, kh, 6);
          ctx.fill();
        }
        continue;
      }
      if (rgbUnder) {
        const hue = (c / cols) * 140 + 180;
        ctx.fillStyle = `hsla(${hue}, 95%, 62%, 0.65)`;
        ctx.fillRect(padX + c * (kw + gap) - 2, padY + r * (kh + gap) - 2, kw + 4, kh + 4);
      }
      ctx.fillStyle = c === 13 && r === 2 ? '#00F0FF' : c === 0 && r === 0 ? '#FF2E93' : '#1E2232';
      ctx.beginPath();
      ctx.roundRect(padX + c * (kw + gap), padY + r * (kh + gap), kw, kh, 6);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function makeBrandLogoTexture(
  brand: 'apple' | 'samsung' | 'google' | 'xiaomi',
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = brand === 'apple' || brand === 'google' ? 512 : 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(242, 246, 255, 0.9)';

  if (brand === 'apple') {
    // Crisp iconic bitten-apple emblem centered at 512x512
    ctx.save();
    ctx.translate(148, 128);
    ctx.scale(0.45, 0.45);
    const bodyPath = new Path2D(
      'M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9z'
    );
    const leafPath = new Path2D(
      'M262.1 101.6c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z'
    );
    ctx.translate(45, 30);
    ctx.fill(bodyPath);
    ctx.fill(leafPath);
    ctx.restore();
  } else if (brand === 'google') {
    // Clean iconic geometric "G" emblem
    ctx.save();
    ctx.translate(256, 256);
    ctx.strokeStyle = 'rgba(242, 246, 255, 0.9)';
    ctx.lineWidth = 52;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, 128, -0.58, Math.PI * 1.98, false);
    ctx.stroke();
    ctx.fillRect(-4, -26, 158, 52);
    ctx.restore();
  } else if (brand === 'samsung') {
    // Bold crisp wide-tracked SAMSUNG wordmark
    ctx.font = '800 84px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = 'SAMSUNG'.split('');
    const spacing = 56;
    const startX = 256 - ((letters.length - 1) * spacing) / 2;
    letters.forEach((ch, idx) => {
      ctx.fillText(ch, startX + idx * spacing, 82);
    });
  } else {
    // Clean rounded geometric xiaomi wordmark
    ctx.font = '700 106px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('xiaomi', 256, 84);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Geometry Helpers                                                           */
/* -------------------------------------------------------------------------- */

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function makeRoundedSlab(
  w: number,
  h: number,
  depth: number,
  radius: number,
  bevelSize = 0.018
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(w - bevelSize * 2, h - bevelSize * 2, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, depth - bevelSize * 2),
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* Master Brand-Accurate Hardware Builder                                     */
/* -------------------------------------------------------------------------- */

export function buildProductModel(
  product: GadgetProduct,
  initialColorHex: string,
  maxAniso: number
): ProductModelHandle {
  const group = new THREE.Group();
  const primaryMaterials: THREE.MeshPhysicalMaterial[] = [];
  const secondaryMaterials: THREE.MeshStandardMaterial[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const spinParts: THREE.Object3D[] = [];
  const explodeLayers: ExplodeLayer[] = [];

  const registerExplode = (obj: THREE.Object3D, dx: number, dy: number, dz: number) => {
    explodeLayers.push({
      obj,
      basePos: obj.position.clone(),
      offset: new THREE.Vector3(dx, dy, dz),
    });
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Micro-surface procedural PBR maps
  const brushed = makeBrushedMetalMaps(maxAniso);
  trackTex(brushed.bumpMap);
  trackTex(brushed.roughnessMap);

  const frostedRough = trackTex(makeMicroGrainRoughness(0.56, 0.14, maxAniso));
  const lensTexBlue = trackTex(makeLensCoatingTexture('#00F0FF', maxAniso));
  const lensTexPurple = trackTex(makeLensCoatingTexture('#9D5CFF', maxAniso));

  // Primary swatch-controlled body finish (brushed titanium / anodized aluminum)
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColorHex),
      metalness: 0.88,
      roughness: 0.28,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.0025,
      anisotropy: 0.65,
      clearcoat: 0.25,
      clearcoatRoughness: 0.28,
    })
  );
  primaryMaterials.push(bodyMat);

  // Matte frosted glass rear panel matching selected swatch
  const frostedBackMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColorHex),
      metalness: 0.22,
      roughness: 0.58,
      roughnessMap: frostedRough,
      clearcoat: 0.5,
      clearcoatRoughness: 0.34,
    })
  );
  primaryMaterials.push(frostedBackMat);

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6e4,
      metalness: 0.96,
      roughness: 0.16,
    })
  );
  secondaryMaterials.push(chromeMat);

  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161923,
      metalness: 0.68,
      roughness: 0.36,
    })
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1d24,
      metalness: 0.04,
      roughness: 0.88,
    })
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  const magentaGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2e93,
      emissive: 0xff2e93,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );

  const opticMatBlue = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: lensTexBlue,
      metalness: 0.18,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.85,
      iridescenceIOR: 1.42,
    })
  );

  const opticMatPurple = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: lensTexPurple,
      metalness: 0.18,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.95,
      iridescenceIOR: 1.48,
    })
  );

  const flashMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6eed8,
      emissive: 0xe6d9b8,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.1,
    })
  );

  const id = product.id;
  let defaultCameraPos = new THREE.Vector3(2.35, 1.0, 3.3);

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D = group
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Helper: authentic multi-element camera lens barrel on smartphones
  const addCameraLens = (
    x: number,
    y: number,
    z: number,
    radius: number,
    protrusion = 0.068,
    purpleOptic = false
  ) => {
    const ring = addMesh(
      new THREE.CylinderGeometry(radius, radius * 1.06, protrusion, 36),
      chromeMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z - protrusion / 2);

    const innerRim = addMesh(
      new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, protrusion + 0.008, 32),
      darkMetalMat
    );
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.set(x, y, z - protrusion / 2 - 0.004);

    const glass = addMesh(
      new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.014, 32),
      purpleOptic ? opticMatPurple : opticMatBlue
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(x, y, z - protrusion - 0.006);
  };

  // Helper: authentic turned-off glossy obsidian OLED screen (zero glow, crisp cutout)
  const addOffPhoneScreen = (
    w: number,
    h: number,
    zFront: number,
    cutout: 'pill' | 'punch'
  ) => {
    const offScreenGroup = new THREE.Group();
    const offGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x050609,
        metalness: 0.16,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        reflectivity: 1.0,
      })
    );
    const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), offGlassMat);
    panel.position.z = zFront;
    offScreenGroup.add(panel);

    // Subtle dark inner bezel ring
    const cutoutMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x020203,
        metalness: 0.1,
        roughness: 0.15,
      })
    );
    if (cutout === 'pill') {
      const pill = new THREE.Mesh(
        trackGeo(makeRoundedSlab(0.28, 0.072, 0.004, 0.036, 0.001)),
        cutoutMat
      );
      pill.position.set(0, h / 2 - 0.085, zFront + 0.002);
      offScreenGroup.add(pill);
    } else {
      const hole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 18)), cutoutMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, h / 2 - 0.075, zFront + 0.002);
      offScreenGroup.add(hole);
    }

    // Tiny micro earpiece slit
    const slit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.009, 0.004)), darkMetalMat);
    slit.position.set(0, h / 2 - 0.012, zFront + 0.002);
    offScreenGroup.add(slit);

    group.add(offScreenGroup);
    registerExplode(offScreenGroup, 0, 0, 0.56);
    return offScreenGroup;
  };

  // Helper: metallic brand logo etched onto the rear glass of each smartphone
  const addRearBrandLogo = (
    brand: 'apple' | 'samsung' | 'google' | 'xiaomi',
    y: number,
    z: number,
    w: number,
    h: number,
    parent: THREE.Object3D = group
  ) => {
    const tex = trackTex(makeBrandLogoTexture(brand, maxAniso));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        opacity: 0.88,
        metalness: 0.82,
        roughness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        depthWrite: false,
      })
    );
    const decal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    decal.rotation.y = Math.PI;
    decal.position.set(0, y, z);
    parent.add(decal);
    return decal;
  };

  // Helper: bottom USB-C + speaker grilles for phones
  const addPhoneBottomDetails = (yBottom: number) => {
    const usbc = addMesh(new THREE.BoxGeometry(0.16, 0.016, 0.046), darkMetalMat);
    usbc.position.set(0, yBottom, 0);
    [-0.36, -0.3, -0.24, 0.24, 0.3, 0.36].forEach((sx) => {
      const dot = addMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), darkMetalMat);
      dot.position.set(sx, yBottom, 0);
    });
    // Subtle antenna line breaks
    [-0.58, 0.58].forEach((ax) => {
      [0.72, -0.72].forEach((ay) => {
        const ant = addMesh(new THREE.BoxGeometry(0.014, 0.025, 0.146), rubberMat);
        ant.position.set(ax, ay, 0);
      });
    });
  };

  /* ------------------------------------------------------------------------ */
  /* SMARTPHONES — Brand-Accurate Silhouettes                                 */
  /* ------------------------------------------------------------------------ */
  if (id === 'apple-iphone-16-pro-max') {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.55, -3.15);
    addMesh(makeRoundedSlab(1.18, 2.42, 0.142, 0.2, 0.028), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.09, 2.33, 0.022, 0.17, 0.008), frostedBackMat, backGroup);
    back.position.z = -0.068;
    addRearBrandLogo('apple', 0.02, -0.081, 0.34, 0.34, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.08, 2.3, 0.074, 'pill');

    // Raised clear-glass squircle camera plateau
    const plateau = addMesh(makeRoundedSlab(0.58, 0.62, 0.055, 0.11, 0.016), frostedBackMat);
    plateau.position.set(-0.24, 0.81, -0.095);
    registerExplode(plateau, 0, 0, -0.82);

    addCameraLens(-0.37, 0.96, -0.105, 0.118, 0.068, false);
    addCameraLens(-0.37, 0.66, -0.105, 0.118, 0.068, true);
    addCameraLens(-0.11, 0.81, -0.105, 0.112, 0.062, false);

    // True Tone flash + LiDAR scanner
    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 20), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.11, 1.0, -0.125);
    const lidar = addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 20), darkMetalMat);
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(-0.11, 0.62, -0.125);

    // Side Action Button, Volume, Power, and sapphire Camera Control
    const power = addMesh(new THREE.BoxGeometry(0.026, 0.25, 0.044), bodyMat);
    power.position.set(0.59, 0.35, 0);
    const camCtrl = addMesh(new THREE.BoxGeometry(0.022, 0.22, 0.056), darkMetalMat);
    camCtrl.position.set(0.59, -0.45, 0);
    const action = addMesh(new THREE.BoxGeometry(0.026, 0.09, 0.042), bodyMat);
    action.position.set(-0.59, 0.56, 0);
    [-0.59].forEach((vx) => {
      addMesh(new THREE.BoxGeometry(0.026, 0.15, 0.042), bodyMat).position.set(vx, 0.34, 0);
      addMesh(new THREE.BoxGeometry(0.026, 0.15, 0.042), bodyMat).position.set(vx, 0.13, 0);
    });
    addPhoneBottomDetails(-1.21);
  } else if (id === 'apple-iphone-16') {
    defaultCameraPos = new THREE.Vector3(-1.85, 0.5, -3.1);
    addMesh(makeRoundedSlab(1.12, 2.28, 0.135, 0.19, 0.026), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.03, 2.19, 0.022, 0.16, 0.008), frostedBackMat, backGroup);
    back.position.z = -0.064;
    addRearBrandLogo('apple', 0.02, -0.077, 0.32, 0.32, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.02, 2.16, 0.07, 'pill');

    // Authentic iPhone 16 vertical pill dual-camera island
    const pill = addMesh(makeRoundedSlab(0.28, 0.62, 0.048, 0.13, 0.015), bodyMat);
    pill.position.set(-0.29, 0.72, -0.085);
    registerExplode(pill, 0, 0, -0.8);
    addCameraLens(-0.29, 0.87, -0.095, 0.106, 0.062, false);
    addCameraLens(-0.29, 0.57, -0.095, 0.106, 0.062, true);
    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 20), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.04, 0.72, -0.078);
    addPhoneBottomDetails(-1.14);
  } else if (id === 'samsung-galaxy-s25-ultra') {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.5, -3.15);
    // Sharp iconic flat S25 Ultra titanium slab
    addMesh(makeRoundedSlab(1.18, 2.42, 0.142, 0.085, 0.022), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.12, 2.36, 0.018, 0.07, 0.006), frostedBackMat, backGroup);
    back.position.z = -0.068;
    addRearBrandLogo('samsung', -0.78, -0.079, 0.64, 0.2, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.1, 2.34, 0.073, 'punch');

    // Floating signature Samsung metal camera rings (no raised island)
    addCameraLens(-0.35, 0.94, -0.076, 0.118, 0.068, false);
    addCameraLens(-0.35, 0.65, -0.076, 0.118, 0.068, true);
    addCameraLens(-0.35, 0.36, -0.076, 0.118, 0.068, false);
    // Right column telephoto + laser AF + flash
    addCameraLens(-0.08, 0.65, -0.076, 0.076, 0.052, false);
    addCameraLens(-0.08, 0.94, -0.076, 0.056, 0.036, true);
    const flash = addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.08, 0.8, -0.082);

    // Built-in S Pen slot cap on bottom-left edge
    const sPenCap = addMesh(makeRoundedSlab(0.11, 0.025, 0.068, 0.015, 0.006), chromeMat);
    sPenCap.position.set(-0.42, -1.21, 0);
    addPhoneBottomDetails(-1.21);
  } else if (id === 'samsung-galaxy-s25') {
    defaultCameraPos = new THREE.Vector3(-1.85, 0.5, -3.0);
    addMesh(makeRoundedSlab(1.1, 2.26, 0.128, 0.16, 0.022), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.03, 2.19, 0.018, 0.135, 0.006), frostedBackMat, backGroup);
    back.position.z = -0.06;
    addRearBrandLogo('samsung', -0.72, -0.071, 0.6, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.02, 2.16, 0.066, 'punch');

    [0.86, 0.58, 0.3].forEach((ly, idx) =>
      addCameraLens(-0.31, ly, -0.068, 0.102, 0.056, idx === 1)
    );
    const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.1, 0.72, -0.072);
    addPhoneBottomDetails(-1.13);
  } else if (id === 'google-pixel-9-pro') {
    defaultCameraPos = new THREE.Vector3(-1.9, 0.52, -3.1);
    addMesh(makeRoundedSlab(1.14, 2.32, 0.145, 0.21, 0.026), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.06, 2.24, 0.02, 0.18, 0.007), frostedBackMat, backGroup);
    back.position.z = -0.069;
    addRearBrandLogo('google', -0.08, -0.081, 0.34, 0.34, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.04, 2.22, 0.075, 'punch');

    // Iconic Google Pixel 9 Pro horizontal pill aluminum camera visor bar
    const visorGroup = new THREE.Group();
    const visor = addMesh(makeRoundedSlab(0.96, 0.34, 0.085, 0.16, 0.022), chromeMat, visorGroup);
    visor.position.set(0, 0.74, -0.098);
    const visorGlass = addMesh(makeRoundedSlab(0.84, 0.23, 0.022, 0.11, 0.008), darkMetalMat, visorGroup);
    visorGlass.position.set(0, 0.74, -0.14);
    group.add(visorGroup);
    registerExplode(visorGroup, 0, 0, -0.78);

    addCameraLens(-0.27, 0.74, -0.132, 0.092, 0.026, false);
    addCameraLens(-0.04, 0.74, -0.132, 0.092, 0.026, true);
    // Rectangular periscope telephoto lens
    const peri = addMesh(new THREE.BoxGeometry(0.14, 0.11, 0.026), opticMatPurple);
    peri.position.set(0.17, 0.74, -0.148);
    // Flash & IR temperature sensor
    const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0.32, 0.785, -0.148);
    const tempSensor = addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 16), chromeMat);
    tempSensor.rotation.x = Math.PI / 2;
    tempSensor.position.set(0.32, 0.695, -0.148);
    addPhoneBottomDetails(-1.16);
  } else if (id === 'xiaomi-15-ultra') {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.52, -3.2);
    addMesh(makeRoundedSlab(1.18, 2.4, 0.158, 0.18, 0.026), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(makeRoundedSlab(1.1, 2.32, 0.022, 0.155, 0.008), frostedBackMat, backGroup);
    back.position.z = -0.075;
    addRearBrandLogo('xiaomi', -0.78, -0.088, 0.62, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.08, 2.28, 0.082, 'punch');

    // Iconic giant centered Leica Summilux circular camera island
    const islandGroup = new THREE.Group();
    const islandOuter = addMesh(new THREE.CylinderGeometry(0.47, 0.5, 0.11, 48), chromeMat, islandGroup);
    islandOuter.rotation.x = Math.PI / 2;
    islandOuter.position.set(0, 0.56, -0.12);
    const islandRing = addMesh(new THREE.TorusGeometry(0.44, 0.018, 16, 48), magentaGlowMat, islandGroup);
    islandRing.position.set(0, 0.56, -0.174);
    const islandFace = addMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 48), darkMetalMat, islandGroup);
    islandFace.rotation.x = Math.PI / 2;
    islandFace.position.set(0, 0.56, -0.176);
    group.add(islandGroup);
    registerExplode(islandGroup, 0, 0, -0.78);

    // 1-inch LYT-900 main lens + 200MP periscope + telephoto + ultra-wide
    addCameraLens(-0.16, 0.44, -0.168, 0.135, 0.036, false);
    addCameraLens(0.16, 0.44, -0.168, 0.112, 0.032, true);
    addCameraLens(-0.16, 0.72, -0.168, 0.095, 0.028, false);
    const peri = addMesh(new THREE.BoxGeometry(0.17, 0.13, 0.03), opticMatPurple);
    peri.position.set(0.16, 0.72, -0.186);
    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0, 0.89, -0.182);
    addPhoneBottomDetails(-1.2);
  } else if (id.includes('display')) {
    /* ---------------------------------------------------------------------- */
    /* APPLE STUDIO DISPLAY 27"                                               */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.3, 0.75, 3.7);
    const panel = addMesh(makeRoundedSlab(2.82, 1.68, 0.082, 0.055, 0.014), bodyMat);
    panel.position.y = 0.42;

    // Glossy black glass bezel + live 5K screen
    const bezel = addMesh(new THREE.PlaneGeometry(2.74, 1.6), darkMetalMat);
    bezel.position.set(0, 0.42, 0.044);
    const scrTex = trackTex(makeScreenTexture('monitor', '#8B5CF6', product.name, maxAniso));
    const scr = addMesh(
      new THREE.PlaneGeometry(2.6, 1.46),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.5,
          roughness: 0.08,
        })
      )
    );
    scr.position.set(0, 0.42, 0.047);

    // Rear Thunderbolt port bar + circular vent seam
    const ports = addMesh(new THREE.BoxGeometry(0.68, 0.045, 0.018), darkMetalMat);
    ports.position.set(0, -0.2, -0.046);
    const neck = addMesh(makeRoundedSlab(0.34, 0.94, 0.056, 0.03, 0.01), chromeMat);
    neck.position.set(0, -0.58, -0.18);
    neck.rotation.x = 0.16;
    const foot = addMesh(makeRoundedSlab(1.18, 0.045, 0.74, 0.06, 0.01), chromeMat);
    foot.position.set(0, -1.02, -0.1);
  } else if (product.category === 'Laptops') {
    /* ---------------------------------------------------------------------- */
    /* MACBOOK PRO 14" (M4 PRO) / GALAXY BOOK5 PRO 360                        */
    /* ---------------------------------------------------------------------- */
    const isMac = id.includes('macbook');
    defaultCameraPos = new THREE.Vector3(2.45, 1.38, 3.15);

    const base = addMesh(makeRoundedSlab(2.52, 1.72, 0.095, 0.09, 0.018), bodyMat);
    base.rotation.x = Math.PI / 2;
    base.position.set(0, -0.52, 0.15);

    // Recessed dark keyboard well + crisp keys
    const kbTex = trackTex(makeKeyboardTexture(false, maxAniso));
    const kbWell = addMesh(new THREE.PlaneGeometry(2.12, 0.9), trackMat(new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.6 })));
    kbWell.rotation.x = -Math.PI / 2;
    kbWell.position.set(0, -0.468, -0.06);

    // Force Touch trackpad recess
    const pad = addMesh(makeRoundedSlab(0.84, 0.52, 0.012, 0.04, 0.004), darkMetalMat);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(0, -0.468, 0.65);

    // Side speaker grilles & Thunderbolt / HDMI ports
    [-1.26, 1.26].forEach((sx) => {
      [-0.25, 0, 0.25].forEach((pz) => {
        const port = addMesh(new THREE.BoxGeometry(0.02, 0.026, 0.085), darkMetalMat);
        port.position.set(sx, -0.52, pz);
      });
    });

    // Machined hinge barrel
    const hinge = addMesh(new THREE.CylinderGeometry(0.048, 0.048, 1.92, 24), darkMetalMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, -0.47, -0.68);

    // Hinged display lid
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, -0.46, -0.68);
    lidPivot.rotation.x = -0.28;
    group.add(lidPivot);

    const lid = addMesh(makeRoundedSlab(2.52, 1.62, 0.058, 0.09, 0.012), bodyMat, lidPivot);
    lid.position.set(0, 0.81, 0);

    const scrTex = trackTex(
      makeScreenTexture(isMac ? 'macbook' : 'laptop', '#00F0FF', product.name, maxAniso)
    );
    const scr = addMesh(
      new THREE.PlaneGeometry(2.38, 1.48),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.48,
          roughness: 0.08,
        })
      ),
      lidPivot
    );
    scr.position.set(0, 0.81, 0.033);
  } else if (id.includes('handheld')) {
    /* ---------------------------------------------------------------------- */
    /* NINTENDO SWITCH OLED                                                   */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(1.85, 0.75, 3.6);
    addMesh(makeRoundedSlab(1.88, 1.12, 0.145, 0.075, 0.018), darkMetalMat);

    // Glossy OLED display bezel
    const scrTex = trackTex(makeScreenTexture('handheld', '#00F0FF', product.name, maxAniso));
    const scr = addMesh(
      new THREE.PlaneGeometry(1.68, 0.94),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.5,
          roughness: 0.07,
        })
      )
    );
    scr.position.z = 0.076;

    // Wide aluminum kickstand on rear
    const stand = addMesh(makeRoundedSlab(1.76, 0.48, 0.018, 0.04, 0.005), bodyMat);
    stand.position.set(0, -0.3, -0.078);

    // Dual Joy-Con controllers
    const leftMat = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0x00c8e8, metalness: 0.14, roughness: 0.42 })
    );
    const rightMat = trackMat(
      new THREE.MeshPhysicalMaterial({ color: 0xff3b5c, metalness: 0.14, roughness: 0.42 })
    );
    primaryMaterials.push(leftMat);
    const leftJC = addMesh(makeRoundedSlab(0.52, 1.12, 0.19, 0.22, 0.032), leftMat);
    leftJC.position.set(-1.17, 0, -0.01);
    const rightJC = addMesh(makeRoundedSlab(0.52, 1.12, 0.19, 0.22, 0.032), rightMat);
    rightJC.position.set(1.17, 0, -0.01);

    // Thumbsticks + ABXY + D-pad + Shoulder triggers
    [-1.17, 1.17].forEach((gx, i) => {
      const baseRing = addMesh(new THREE.CylinderGeometry(0.115, 0.13, 0.08, 24), rubberMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(gx, i === 0 ? 0.24 : -0.1, 0.11);
    });
    const dpadOffsets: [number, number][] = [
      [-1.17, -0.06],
      [-1.17, -0.26],
      [-1.27, -0.16],
      [-1.07, -0.16],
    ];
    const abxyOffsets: [number, number][] = [
      [1.17, 0.34],
      [1.17, 0.14],
      [1.07, 0.24],
      [1.27, 0.24],
    ];
    [...dpadOffsets, ...abxyOffsets].forEach(([bx, by]) => {
      const b = addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 16), darkMetalMat);
      b.rotation.x = Math.PI / 2;
      b.position.set(bx, by, 0.1);
    });
  } else if (id.includes('key-75')) {
    /* ---------------------------------------------------------------------- */
    /* ASUS ROG AZOTH 75%                                                     */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.05, 1.65, 2.75);
    const frame = addMesh(makeRoundedSlab(2.68, 1.08, 0.22, 0.055, 0.018), bodyMat);
    frame.rotation.x = Math.PI / 2 + 0.12;

    const kbTex = trackTex(makeKeyboardTexture(true, maxAniso));
    const kbPlate = addMesh(
      new THREE.PlaneGeometry(2.42, 0.88),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: kbTex,
          emissiveMap: kbTex,
          emissive: 0x00f0ff,
          emissiveIntensity: 0.34,
          roughness: 0.45,
        })
      )
    );
    kbPlate.rotation.x = -Math.PI / 2 + 0.12;
    kbPlate.position.set(-0.04, 0.12, 0);

    // Signature ROG OLED miniature display + 3-way metal knob
    const oled = addMesh(new THREE.PlaneGeometry(0.32, 0.18), cyanGlowMat);
    oled.rotation.x = -Math.PI / 2 + 0.12;
    oled.position.set(1.04, 0.16, -0.34);

    const knob = addMesh(new THREE.CylinderGeometry(0.088, 0.095, 0.11, 24), chromeMat);
    knob.position.set(1.24, 0.16, -0.34);
  } else if (id.includes('mouse')) {
    /* ---------------------------------------------------------------------- */
    /* LOGITECH G PRO X SUPERLIGHT 2                                          */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.0, 1.25, 2.55);
    const shell = addMesh(
      new THREE.SphereGeometry(0.75, 40, 28, 0, Math.PI * 2, 0, Math.PI / 2),
      bodyMat
    );
    shell.scale.set(0.84, 0.7, 1.5);
    shell.position.y = -0.18;

    const seam = addMesh(new THREE.BoxGeometry(0.018, 0.06, 0.65), darkMetalMat);
    seam.position.set(0, 0.25, -0.68);

    const basePlate = addMesh(makeRoundedSlab(1.24, 2.22, 0.075, 0.56, 0.015), darkMetalMat);
    basePlate.rotation.x = Math.PI / 2;
    basePlate.position.y = -0.18;

    // PTFE skates underneath visible when rotating
    [0.65, -0.68].forEach((sz) => {
      const skate = addMesh(makeRoundedSlab(0.72, 0.28, 0.018, 0.12, 0.004), chromeMat);
      skate.rotation.x = Math.PI / 2;
      skate.position.set(0, -0.222, sz);
    });

    const wheel = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.072, 28), rubberMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.25, -0.52);

    [-0.08, -0.34].forEach((sz) => {
      addMesh(new THREE.BoxGeometry(0.06, 0.065, 0.22), chromeMat).position.set(-0.56, 0.02, sz);
    });
  } else if (id.includes('controller')) {
    /* ---------------------------------------------------------------------- */
    /* SONY DUALSENSE WIRELESS CONTROLLER                                     */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(1.8, 1.25, 2.85);
    const body = addMesh(makeRoundedSlab(1.58, 0.88, 0.36, 0.24, 0.065), bodyMat);
    body.rotation.x = -0.2;

    // Black ergonomic center inner plate
    const inner = addMesh(makeRoundedSlab(0.92, 0.6, 0.14, 0.18, 0.03), darkMetalMat);
    inner.position.set(0, -0.16, 0.14);
    inner.rotation.x = -0.2;

    // Iconic DualSense touchpad flanked by glowing neon cyan lightbars
    const touchpad = addMesh(makeRoundedSlab(0.74, 0.42, 0.055, 0.06, 0.015), chromeMat);
    touchpad.position.set(0, 0.24, 0.145);
    touchpad.rotation.x = -0.2;
    [-0.39, 0.39].forEach((lx) => {
      const led = addMesh(new THREE.BoxGeometry(0.022, 0.4, 0.025), cyanGlowMat);
      led.position.set(lx, 0.24, 0.16);
      led.rotation.z = lx > 0 ? -0.12 : 0.12;
    });

    [-0.86, 0.86].forEach((gx, idx) => {
      const horn = addMesh(new THREE.CapsuleGeometry(0.24, 0.65, 10, 20), bodyMat);
      horn.position.set(gx, -0.35, 0.16);
      horn.rotation.z = idx === 0 ? 0.34 : -0.34;
      horn.rotation.x = 0.2;
    });

    [-0.36, 0.36].forEach((sx) => {
      const stick = addMesh(new THREE.CylinderGeometry(0.125, 0.14, 0.14, 24), rubberMat);
      stick.rotation.x = Math.PI / 2 - 0.2;
      stick.position.set(sx, -0.12, 0.25);
    });
  } else if (id.includes('ps5')) {
    /* ---------------------------------------------------------------------- */
    /* SONY PLAYSTATION 5 PRO                                                 */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.4, 0.95, 3.25);
    const core = addMesh(makeRoundedSlab(0.72, 2.2, 1.56, 0.14, 0.03), darkMetalMat);
    core.position.y = 0.06;

    // Signature split chalk-white curved panels
    [-0.4, 0.4].forEach((px) => {
      addMesh(makeRoundedSlab(0.11, 2.32, 1.68, 0.2, 0.025), bodyMat).position.set(px, 0.08, 0);
      // Authentic PS5 Pro triple angled black cooling fins
      [-0.14, 0.0, 0.14].forEach((fy) => {
        const stripe = addMesh(new THREE.BoxGeometry(0.13, 0.055, 1.72), darkMetalMat);
        stripe.position.set(px, fy, 0);
      });
    });

    // Recessed cyan status LED strips running down inner core
    [-0.355, 0.355].forEach((lx) => {
      const led = addMesh(new THREE.BoxGeometry(0.02, 1.48, 0.035), cyanGlowMat);
      led.position.set(lx, 0.26, 0.77);
    });

    const stand = addMesh(new THREE.CylinderGeometry(0.72, 0.76, 0.07, 36), chromeMat);
    stand.position.y = -1.06;
  } else if (product.category === 'Gaming') {
    /* ---------------------------------------------------------------------- */
    /* ALIENWARE AURORA R16 DESKTOP TOWER                                     */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.55, 0.95, 3.3);
    addMesh(makeRoundedSlab(1.12, 2.26, 2.15, 0.16, 0.035), bodyMat);

    // Signature Alienware Stadium Loop cyan intake ring
    const stadium = addMesh(
      new THREE.TorusGeometry(0.46, 0.032, 16, 48),
      cyanGlowMat
    );
    stadium.scale.set(0.72, 1.45, 1);
    stadium.position.set(0, 0.08, 1.07);

    // Smoked glass side panel with internal glowing cooler pump ring
    const glassSide = addMesh(
      new THREE.PlaneGeometry(1.52, 1.62),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x0b1020,
          roughness: 0.08,
          metalness: 0.2,
          clearcoat: 1.0,
        })
      )
    );
    glassSide.rotation.y = Math.PI / 2;
    glassSide.position.set(0.564, 0.08, 0);

    const aioRing = addMesh(new THREE.TorusGeometry(0.16, 0.02, 12, 32), magentaGlowMat);
    aioRing.rotation.y = Math.PI / 2;
    aioRing.position.set(0.568, 0.28, -0.1);
  } else if (id.includes('headphones') || id.includes('xm5')) {
    /* ---------------------------------------------------------------------- */
    /* SONY WH-1000XM5                                                        */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.3, 0.72, 3.35);
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.96, 0.18, 0),
      new THREE.Vector3(-0.88, 0.98, 0),
      new THREE.Vector3(0, 1.32, 0),
      new THREE.Vector3(0.88, 0.98, 0),
      new THREE.Vector3(0.96, 0.18, 0),
    ]);
    addMesh(new THREE.TubeGeometry(bandCurve, 44, 0.115, 20, false), rubberMat);

    [-1, 1].forEach((side) => {
      // Seamless cylindrical stepless sliders
      const stem = addMesh(new THREE.CylinderGeometry(0.055, 0.06, 0.56, 20), bodyMat);
      stem.position.set(side * 0.98, -0.02, 0);

      // Ovoid sculpted earcup housing
      const cup = addMesh(new THREE.CylinderGeometry(0.4, 0.45, 0.22, 40), bodyMat);
      cup.rotation.z = Math.PI / 2;
      cup.scale.set(1, 1, 1.18);
      cup.position.set(side * 0.94, -0.46, 0);

      // Plush leatherette cushion
      const pad = addMesh(new THREE.TorusGeometry(0.36, 0.135, 20, 40), rubberMat);
      pad.rotation.y = Math.PI / 2;
      pad.scale.set(1.16, 1, 1);
      pad.position.set(side * 0.77, -0.46, 0);

      // Subtle ANC mic grille ring
      const ancMic = addMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 18), chromeMat);
      ancMic.rotation.z = Math.PI / 2;
      ancMic.position.set(side * 1.055, -0.26, 0.12);
    });
  } else if (id.includes('buds')) {
    /* ---------------------------------------------------------------------- */
    /* APPLE AIRPODS PRO 2 (USB-C)                                            */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.05, 1.05, 2.75);
    const glossyWhite = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(initialColorHex),
        roughness: 0.09,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );
    primaryMaterials.push(glossyWhite);

    addMesh(makeRoundedSlab(1.48, 0.96, 0.58, 0.34, 0.08), glossyWhite).position.y = -0.2;
    const lid = addMesh(makeRoundedSlab(1.48, 0.42, 0.56, 0.24, 0.07), glossyWhite);
    lid.position.set(0, 0.38, -0.36);
    lid.rotation.x = -0.68;

    // Rear metal hinge + tiny green status LED + USB-C port
    addMesh(new THREE.BoxGeometry(0.64, 0.11, 0.04), chromeMat).position.set(0, 0.16, -0.3);
    const led = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 16), cyanGlowMat);
    led.rotation.x = Math.PI / 2;
    led.position.set(0, -0.04, 0.292);
    addMesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), darkMetalMat).position.set(0, -0.68, 0);

    // Sculpted AirPods with angled stems & soft silicone ear tips
    [-0.32, 0.32].forEach((bx) => {
      const head = addMesh(new THREE.SphereGeometry(0.18, 24, 20), glossyWhite);
      head.scale.set(1.12, 0.94, 0.92);
      head.position.set(bx, 0.34, 0.04);
      const stem = addMesh(new THREE.CylinderGeometry(0.05, 0.042, 0.44, 20), glossyWhite);
      stem.position.set(bx, 0.07, 0.06);
      const tip = addMesh(new THREE.SphereGeometry(0.11, 20, 16), rubberMat);
      tip.scale.set(0.85, 0.85, 1.25);
      tip.position.set(bx + (bx > 0 ? 0.12 : -0.12), 0.34, 0.18);
    });
  } else if (id.includes('speaker')) {
    /* ---------------------------------------------------------------------- */
    /* JBL CHARGE 5                                                           */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.15, 0.82, 3.25);
    const meshTex = trackTex(makeSpeakerMeshTexture(maxAniso));
    const weaveMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(initialColorHex),
        map: meshTex,
        roughness: 0.78,
        sheen: 0.65,
        sheenRoughness: 0.7,
      })
    );
    primaryMaterials.push(weaveMat);

    const cyl = addMesh(new THREE.CylinderGeometry(0.56, 0.56, 2.24, 40), weaveMat);
    cyl.rotation.z = Math.PI / 2;

    [-1.13, 1.13].forEach((ex) => {
      const rad = addMesh(new THREE.CylinderGeometry(0.46, 0.52, 0.09, 32), darkMetalMat);
      rad.rotation.z = Math.PI / 2;
      rad.position.x = ex;
      const ring = addMesh(new THREE.TorusGeometry(0.42, 0.028, 16, 36), cyanGlowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = ex > 0 ? ex + 0.048 : ex - 0.048;
    });

    // Bottom rubber stabilizer foot
    addMesh(makeRoundedSlab(1.1, 0.08, 0.42, 0.04, 0.015), rubberMat).position.set(0, -0.54, 0);
  } else if (id.includes('mic')) {
    /* ---------------------------------------------------------------------- */
    /* SHURE SM7dB                                                            */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.25, 0.85, 3.1);
    const barrel = addMesh(new THREE.CylinderGeometry(0.32, 0.32, 1.56, 36), bodyMat);
    barrel.rotation.x = Math.PI / 2;
    const foam = addMesh(new THREE.CylinderGeometry(0.325, 0.325, 0.56, 36), rubberMat);
    foam.rotation.x = Math.PI / 2;
    foam.position.z = 0.72;
    const ring = addMesh(new THREE.TorusGeometry(0.325, 0.024, 14, 36), chromeMat);
    ring.position.z = 0.44;
    const yoke = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 0, 0),
      new THREE.Vector3(-0.46, -0.62, 0),
      new THREE.Vector3(0, -0.8, 0),
      new THREE.Vector3(0.46, -0.62, 0),
      new THREE.Vector3(0.44, 0, 0),
    ]);
    addMesh(new THREE.TubeGeometry(yoke, 28, 0.046, 14, false), chromeMat);
    addMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.46, 20), darkMetalMat).position.y = -1.0;
  } else if (id.includes('apple-watch')) {
    /* ---------------------------------------------------------------------- */
    /* APPLE WATCH ULTRA 2                                                    */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(1.9, 0.8, 3.0);
    addMesh(makeRoundedSlab(1.22, 1.44, 0.35, 0.3, 0.055), bodyMat);

    // Raised titanium guard bezel around flat sapphire crystal
    const bezel = addMesh(makeRoundedSlab(1.12, 1.34, 0.06, 0.24, 0.018), chromeMat);
    bezel.position.z = 0.175;

    const scrTex = trackTex(makeScreenTexture('watch-apple', '#00F0FF', product.name, maxAniso));
    const face = addMesh(
      new THREE.PlaneGeometry(0.96, 1.16),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.52,
          roughness: 0.06,
        })
      )
    );
    face.position.z = 0.208;

    // Digital Crown guard + ribbed crown + orange/magenta Action button
    const guard = addMesh(makeRoundedSlab(0.18, 0.82, 0.24, 0.07, 0.025), bodyMat);
    guard.position.set(0.62, 0.02, 0);
    const crown = addMesh(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 28), chromeMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.71, 0.22, 0);
    const actionBtn = addMesh(new THREE.BoxGeometry(0.06, 0.28, 0.11), magentaGlowMat);
    actionBtn.position.set(-0.62, 0, 0);

    // Dual-piece Alpine/Ocean strap loops
    [1, -1].forEach((dir) => {
      const strap = addMesh(makeRoundedSlab(0.86, 0.94, 0.125, 0.12, 0.024), rubberMat);
      strap.position.set(0, dir * 1.04, -0.1);
      strap.rotation.x = dir * 0.28;
    });
  } else if (id.includes('watch')) {
    /* ---------------------------------------------------------------------- */
    /* SAMSUNG GALAXY WATCH ULTRA (Cushion Square + Circular Dial)            */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(1.9, 0.8, 3.05);
    addMesh(makeRoundedSlab(1.32, 1.32, 0.3, 0.42, 0.055), bodyMat);

    // Signature circular dial bezel ring atop cushion chassis
    const ring = addMesh(new THREE.TorusGeometry(0.56, 0.055, 16, 48), chromeMat);
    ring.position.z = 0.16;

    const scrTex = trackTex(makeScreenTexture('watch-galaxy', '#00F0FF', product.name, maxAniso));
    const face = addMesh(
      new THREE.CircleGeometry(0.52, 48),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.52,
          roughness: 0.06,
        })
      )
    );
    face.position.z = 0.175;

    // Signature Quick Button between two flat side buttons
    const qBtn = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 20), magentaGlowMat);
    qBtn.rotation.z = Math.PI / 2;
    qBtn.position.set(0.7, 0, 0);

    [1, -1].forEach((dir) => {
      const strap = addMesh(makeRoundedSlab(0.84, 0.94, 0.12, 0.12, 0.024), rubberMat);
      strap.position.set(0, dir * 1.02, -0.1);
      strap.rotation.x = dir * 0.28;
    });
  } else if (id.includes('vision')) {
    /* ---------------------------------------------------------------------- */
    /* META QUEST 3                                                           */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.2, 0.8, 3.2);
    const body = addMesh(makeRoundedSlab(1.94, 0.86, 0.54, 0.38, 0.085), bodyMat);
    body.position.z = 0.1;

    // Authentic triple vertical sensor pill pods across front face
    [-0.58, 0, 0.58].forEach((px) => {
      const pod = addMesh(makeRoundedSlab(0.24, 0.44, 0.055, 0.11, 0.016), darkMetalMat);
      pod.position.set(px, 0, 0.38);
      const lens = addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), opticMatBlue);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(px, 0.09, 0.415);
    });

    const strap = addMesh(new THREE.TorusGeometry(0.92, 0.12, 18, 44, Math.PI * 1.1), rubberMat);
    strap.rotation.x = Math.PI / 2;
    strap.rotation.z = Math.PI * 0.95;
    strap.position.set(0, 0, -0.18);
  } else if (id.includes('slate')) {
    /* ---------------------------------------------------------------------- */
    /* APPLE iPAD PRO 11" (M4)                                                */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(1.95, 0.85, 3.5);
    addMesh(makeRoundedSlab(1.9, 2.54, 0.072, 0.14, 0.014), bodyMat);

    const scrTex = trackTex(makeScreenTexture('tablet', '#00F0FF', product.name, maxAniso));
    addMesh(
      new THREE.PlaneGeometry(1.74, 2.38),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.48,
          roughness: 0.08,
        })
      )
    ).position.z = 0.04;

    // Rear camera bump + Apple Pencil Pro snapped to right side
    const camBump = addMesh(makeRoundedSlab(0.32, 0.32, 0.036, 0.07, 0.01), darkMetalMat);
    camBump.position.set(-0.68, 0.98, -0.045);
    addCameraLens(-0.73, 1.03, -0.055, 0.068, 0.025, false);

    const pencil = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 1.94, 20), chromeMat);
    pencil.position.set(1.01, 0, 0.01);
  } else if (id.includes('drone')) {
    /* ---------------------------------------------------------------------- */
    /* DJI MINI 4 PRO                                                         */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.45, 1.45, 3.05);
    addMesh(makeRoundedSlab(0.7, 0.36, 1.52, 0.18, 0.065), bodyMat);

    // Front binocular obstacle vision sensors
    [-0.18, 0.18].forEach((ox) => {
      const eye = addMesh(new THREE.SphereGeometry(0.085, 20, 16), opticMatBlue);
      eye.position.set(ox, 0.06, 0.72);
    });

    // 3-axis gimbal nose + camera optic
    const gimbal = addMesh(new THREE.SphereGeometry(0.18, 24, 18), darkMetalMat);
    gimbal.position.set(0, -0.14, 0.7);
    const lens = addMesh(new THREE.CylinderGeometry(0.092, 0.092, 0.11, 24), opticMatPurple);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.14, 0.85);

    const armCoords: [number, number][] = [
      [-1.12, 0.74],
      [1.12, 0.74],
      [-1.12, -0.74],
      [1.12, -0.74],
    ];
    armCoords.forEach(([ax, az]) => {
      const armCurve = new THREE.LineCurve3(
        new THREE.Vector3(ax > 0 ? 0.28 : -0.28, 0.02, az > 0 ? 0.32 : -0.32),
        new THREE.Vector3(ax, 0.06, az)
      );
      addMesh(new THREE.TubeGeometry(armCurve, 4, 0.056, 12, false), bodyMat);
      addMesh(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 20), chromeMat).position.set(ax, 0.1, az);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(ax, 0.18, az);
      const blade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.015, 0.078)), darkMetalMat);
      const blade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.078, 0.015, 0.84)), darkMetalMat);
      const tip1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.016, 0.08)), magentaGlowMat);
      tip1.position.x = 0.38;
      rotorGroup.add(blade1, blade2, tip1);
      group.add(rotorGroup);
      spinParts.push(rotorGroup);
    });
  } else {
    /* ---------------------------------------------------------------------- */
    /* SONY ALPHA 7 IV MIRRORLESS CAMERA                                      */
    /* ---------------------------------------------------------------------- */
    defaultCameraPos = new THREE.Vector3(2.25, 0.8, 3.25);
    addMesh(makeRoundedSlab(1.9, 1.18, 0.64, 0.085, 0.03), bodyMat);
    addMesh(makeRoundedSlab(0.44, 1.14, 0.34, 0.15, 0.03), rubberMat).position.set(0.78, -0.02, 0.35);

    // Pentaprism EVF + hot shoe
    addMesh(makeRoundedSlab(0.7, 0.34, 0.56, 0.06, 0.025), bodyMat).position.set(-0.08, 0.69, -0.02);
    addMesh(new THREE.BoxGeometry(0.28, 0.04, 0.24), chromeMat).position.set(-0.08, 0.87, -0.02);

    // Mode & exposure dials
    addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.13, 28), chromeMat).position.set(0.62, 0.64, -0.04);
    addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 28), darkMetalMat).position.set(-0.68, 0.62, -0.04);

    // Signature Sony Alpha orange/amber E-mount ring + stepped telephoto optic
    const barrel = addMesh(new THREE.CylinderGeometry(0.47, 0.49, 0.84, 40), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.08, -0.04, 0.7);
    const eRing = addMesh(new THREE.TorusGeometry(0.475, 0.024, 16, 40), magentaGlowMat);
    eRing.position.set(-0.08, -0.04, 0.32);
    const zoomRing = addMesh(new THREE.TorusGeometry(0.475, 0.026, 16, 40), rubberMat);
    zoomRing.position.set(-0.08, -0.04, 0.78);
    const optic = addMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 36), opticMatPurple);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(-0.08, -0.04, 1.11);
  }

  // Center object cleanly in viewport
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  box.getCenter(center);
  group.position.sub(center);

  return {
    group,
    primaryMaterials,
    secondaryMaterials,
    defaultCameraPos,
    spinParts,
    explodeLayers,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
