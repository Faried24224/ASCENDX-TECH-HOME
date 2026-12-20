import * as THREE from 'three';

export type BrandLogoKey =
  | 'apple'
  | 'samsung'
  | 'google'
  | 'xiaomi'
  | 'dell'
  | 'hp'
  | 'thinkpad'
  | 'microsoft'
  | 'razer'
  | 'sony'
  | 'jbl'
  | 'marshall'
  | 'beats'
  | 'rog'
  | 'canon'
  | 'fujifilm'
  | 'dji'
  | 'shure'
  | 'bose'
  | 'sennheiser'
  | 'gopro'
  | 'nintendo'
  | 'garmin'
  | 'meta'
  | 'logitech'
  | 'alienware'
  | 'steelseries';

/* -------------------------------------------------------------------------- */
/* Procedural Micro-Surface PBR Maps (Zero external 404 dependencies)         */
/* -------------------------------------------------------------------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeBrushedMetalMaps(maxAniso: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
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
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);

  const rand = mulberry32(4219);
  for (let y = 0; y < size; y++) {
    const shade = Math.floor(112 + rand() * 34);
    bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bCtx.fillRect(0, y, size, 1);

    const rShade = Math.floor(54 + rand() * 38);
    rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    rCtx.fillRect(0, y, size, 1);
  }
  // Fine elongated brushed streaks
  for (let i = 0; i < 650; i++) {
    const y = Math.floor(rand() * size);
    const x = Math.floor(rand() * size);
    const len = 40 + Math.floor(rand() * 140);
    const v = 100 + Math.floor(rand() * 58);
    bCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bCtx.fillRect(x, y, len, 1);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = Math.min(8, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = Math.min(8, maxAniso);
  return { bumpMap, roughnessMap };
}

export function makeKnurledBumpMap(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, size, size);
  const step = 8;
  for (let x = 0; x < size; x += step) {
    const grad = ctx.createLinearGradient(x, 0, x + step, 0);
    grad.addColorStop(0, '#181818');
    grad.addColorStop(0.5, '#f0f0f0');
    grad.addColorStop(1, '#181818');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, step, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeLeatherMaps(maxAniso: number): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  const rand = mulberry32(7331);
  for (let i = 0; i < 1900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2.0 + rand() * 3.4;
    const g = bCtx.createRadialGradient(x, y, 0.2, x, y, r);
    g.addColorStop(0, 'rgba(235,235,235,0.62)');
    g.addColorStop(0.65, 'rgba(130,130,130,0.45)');
    g.addColorStop(1, 'rgba(30,30,30,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();

    const rv = Math.floor(178 + rand() * 50);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    rCtx.fill();
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = Math.min(8, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = Math.min(8, maxAniso);
  return { bumpMap, roughnessMap };
}

export function makeCarbonWeaveTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 128;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      cCtx.fillStyle = alt ? '#1b1f27' : '#101319';
      cCtx.fillRect(x, y, step, step);
      cCtx.fillStyle = alt ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.015)';
      cCtx.fillRect(x + 1, y + 1, step - 2, step / 2 - 1);

      rCtx.fillStyle = alt ? '#666666' : '#8c8c8c';
      rCtx.fillRect(x, y, step, step);
    }
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 7);
  map.anisotropy = Math.min(8, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(10, 7);
  roughnessMap.anisotropy = Math.min(8, maxAniso);
  return { map, roughnessMap };
}

export function makeMicroGrainRoughness(
  base: number,
  spread: number,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = mulberry32(9187);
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
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeSpeakerMeshTexture(maxAniso: number, goldTint = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = goldTint ? '#1b1610' : '#12151c';
  ctx.fillRect(0, 0, size, size);

  if (goldTint) {
    // Classic Marshall salt-and-pepper brass-threaded fret cloth weave
    for (let y = 0; y < size; y += 6) {
      for (let x = 0; x < size; x += 6) {
        const checker = ((x + y) / 6) % 2 === 0;
        ctx.fillStyle = checker ? 'rgba(222,190,122,0.48)' : 'rgba(58,48,32,0.72)';
        ctx.fillRect(x, y, 4, 4);
      }
    }
  } else {
    // Tight woven JBL acoustic fabric pattern
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x, y, 3, 5);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(x + 4, y + 3, 3, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeMeshCanopyTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1e222b';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 10) {
    for (let x = 0; x < size; x += 10) {
      const off = (y / 10) % 2 === 0 ? 0 : 5;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.roundRect(x + off, y, 4, 4, 1);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x + off + 4, y + 4, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeLensCoatingTexture(tintHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#030407';
  ctx.fillRect(0, 0, size, size);

  // Outer stepped dark matte anti-reflective barrel rings
  for (let r = 0.49; r >= 0.34; r -= 0.03) {
    ctx.strokeStyle = `rgba(255,255,255,${r === 0.43 ? 0.14 : 0.05})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size * r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Deep multi-layer optical coating gradient
  const grad = ctx.createRadialGradient(cx * 0.82, cy * 0.78, 16, cx, cy, size * 0.42);
  grad.addColorStop(0, '#010204');
  grad.addColorStop(0.26, '#080c18');
  grad.addColorStop(0.42, `${tintHex}96`);
  grad.addColorStop(0.56, '#0b1426');
  grad.addColorStop(0.76, '#1b0f32');
  grad.addColorStop(1, '#030407');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Curved 9-blade iris aperture geometry
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(20,26,38,0.88)';
  ctx.fillStyle = 'rgba(8,10,16,0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  const blades = 9;
  const irisR = size * 0.21;
  for (let i = 0; i < blades; i++) {
    const a1 = (i / blades) * Math.PI * 2;
    const a2 = ((i + 1) / blades) * Math.PI * 2;
    const x1 = Math.cos(a1) * irisR;
    const y1 = Math.sin(a1) * irisR;
    const x2 = Math.cos(a2) * irisR;
    const y2 = Math.sin(a2) * irisR;
    const cpR = irisR * 1.1;
    const mid = (a1 + a2) / 2;
    if (i === 0) ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(Math.cos(mid) * cpR, Math.sin(mid) * cpR, x2, y2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner sensor / dark exit pupil
  const core = ctx.createRadialGradient(-8, -8, 4, 0, 0, size * 0.14);
  core.addColorStop(0, '#000000');
  core.addColorStop(0.65, '#070b14');
  core.addColorStop(1, 'rgba(30,70,120,0.45)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Authentic dual specular softbox AR reflections (cool top-left + magenta bottom-right)
  ctx.fillStyle = 'rgba(195,240,255,0.52)';
  ctx.beginPath();
  ctx.ellipse(cx - 48, cy - 58, 34, 15, -0.68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(210,120,255,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 56, cy + 52, 24, 11, -0.68, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(120,255,210,0.22)';
  ctx.beginPath();
  ctx.ellipse(cx - 18, cy + 66, 18, 7, 0.25, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeKeyboardTexture(
  mode: 'standard' | 'rgb' | 'thinkpad' | 'razer' | 'xps',
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 448;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = mode === 'xps' ? '#171a20' : '#0c0f15';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rows = 5;
  const cols = 14;
  const gap = mode === 'xps' ? 3 : 10;
  const padX = 28;
  const padY = 26;
  const kw = (canvas.width - padX * 2 - gap * (cols - 1)) / cols;
  const kh = (canvas.height - padY * 2 - gap * (rows - 1)) / rows;

  const legends = [
    ['esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
    ['⇥', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['⇪', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", '⏎', ''],
    ['⇧', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '⇧', '▲', ''],
    ['fn', 'ctrl', 'opt', 'cmd', '', '', '', '', '', '', 'cmd', '◄', '▼', '►'],
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kx = padX + c * (kw + gap);
      const ky = padY + r * (kh + gap);
      if (r === rows - 1 && c >= 4 && c <= 9) {
        if (c === 4) {
          const sw = kw * 6 + gap * 5;
          if (mode === 'rgb') {
            ctx.fillStyle = 'rgba(0,235,255,0.58)';
            ctx.fillRect(kx - 2, ky - 2, sw + 4, kh + 4);
          } else if (mode === 'razer') {
            ctx.fillStyle = 'rgba(34,197,94,0.55)';
            ctx.fillRect(kx - 2, ky - 2, sw + 4, kh + 4);
          }
          ctx.fillStyle = '#1d212b';
          ctx.beginPath();
          ctx.roundRect(kx, ky, sw, kh, 6);
          ctx.fill();
        }
        continue;
      }

      if (mode === 'rgb') {
        const hue = (c / cols) * 145 + 185;
        ctx.fillStyle = `hsla(${hue}, 90%, 62%, 0.56)`;
        ctx.fillRect(kx - 2, ky - 2, kw + 4, kh + 4);
      } else if (mode === 'razer') {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.48)';
        ctx.fillRect(kx - 2, ky - 2, kw + 4, kh + 4);
      }

      let keyColor = '#1c202a';
      if (mode === 'rgb' && c === 0 && r === 0) keyColor = '#c92a2a';
      else if (mode === 'rgb' && c === 13 && r === 2) keyColor = '#0891b2';
      else if (mode === 'xps') keyColor = '#252933';
      ctx.fillStyle = keyColor;
      ctx.beginPath();
      ctx.roundRect(kx, ky, kw, kh, mode === 'xps' ? 3 : 6);
      ctx.fill();

      // Subtle sculpted keycap legend
      const label = legends[r]?.[c] ?? '';
      if (label && mode !== 'xps') {
        ctx.fillStyle =
          mode === 'razer' ? 'rgba(134,239,172,0.85)' : 'rgba(235,242,255,0.58)';
        ctx.font = `600 ${label.length > 2 ? 12 : 16}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, kx + kw / 2, ky + kh / 2 + 1);
      }
    }
  }

  // Iconic red Lenovo ThinkPad TrackPoint pointing stick
  if (mode === 'thinkpad') {
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(padX + 6.5 * (kw + gap), padY + 2.5 * (kh + gap), 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  if (mode === 'xps') {
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(padX, 8, canvas.width - padX * 2, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function makeBrandLogoTexture(
  brand: BrandLogoKey,
  maxAniso: number,
  color = 'rgba(242, 246, 255, 0.92)'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const isSquare =
    brand === 'apple' ||
    brand === 'google' ||
    brand === 'microsoft' ||
    brand === 'hp' ||
    brand === 'razer' ||
    brand === 'rog' ||
    brand === 'beats' ||
    brand === 'meta' ||
    brand === 'alienware';
  canvas.width = 1024;
  canvas.height = isSquare ? 1024 : 320;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.clearRect(0, 0, 512, isSquare ? 512 : 160);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (brand === 'apple') {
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
    ctx.save();
    ctx.translate(256, 256);
    ctx.lineWidth = 52;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, 0, 128, -0.58, Math.PI * 1.98, false);
    ctx.stroke();
    ctx.fillRect(-4, -26, 158, 52);
    ctx.restore();
  } else if (brand === 'microsoft') {
    const s = 112;
    const g = 20;
    const x0 = 256 - s - g / 2;
    const y0 = 256 - s - g / 2;
    ctx.fillRect(x0, y0, s, s);
    ctx.fillRect(x0 + s + g, y0, s, s);
    ctx.fillRect(x0, y0 + s + g, s, s);
    ctx.fillRect(x0 + s + g, y0 + s + g, s, s);
  } else if (brand === 'hp') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.transform(1, 0, -0.34, 1, 0, 0);
    ctx.fillRect(-102, -138, 30, 276);
    ctx.fillRect(-46, -42, 30, 180);
    ctx.fillRect(14, -42, 30, 276);
    ctx.fillRect(72, -42, 30, 180);
    ctx.restore();
  } else if (brand === 'razer') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((rot) => {
      ctx.save();
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.arc(0, -48, 86, 0.25, 2.1);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  } else if (brand === 'rog') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.fillStyle = '#E5E7EB';
    ctx.beginPath();
    ctx.moveTo(-160, 75);
    ctx.lineTo(135, -105);
    ctx.lineTo(165, -75);
    ctx.lineTo(-130, 105);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (brand === 'beats') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.arc(0, 22, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-112, -165);
    ctx.lineTo(-112, 22);
    ctx.stroke();
    ctx.restore();
  } else if (brand === 'meta') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.ellipse(-66, 0, 72, 92, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(66, 0, 72, 92, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (brand === 'alienware') {
    ctx.save();
    ctx.translate(256, 256);
    ctx.beginPath();
    ctx.moveTo(0, -140);
    ctx.quadraticCurveTo(120, -110, 96, 20);
    ctx.quadraticCurveTo(60, 125, 0, 145);
    ctx.quadraticCurveTo(-60, 125, -96, 20);
    ctx.quadraticCurveTo(-120, -110, 0, -140);
    ctx.fill();
    ctx.fillStyle = '#0a0e18';
    ctx.beginPath();
    ctx.ellipse(-38, 12, 26, 16, 0.48, 0, Math.PI * 2);
    ctx.ellipse(38, 12, 26, 16, -0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (brand === 'samsung') {
    ctx.font = '800 84px "Plus Jakarta Sans", "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = 'SAMSUNG'.split('');
    const spacing = 56;
    const startX = 256 - ((letters.length - 1) * spacing) / 2;
    letters.forEach((ch, idx) => ctx.fillText(ch, startX + idx * spacing, 82));
  } else if (brand === 'xiaomi') {
    ctx.font = '700 106px "Outfit", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('xiaomi', 256, 84);
  } else if (brand === 'dell') {
    ctx.font = '800 112px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DELL', 256, 84);
  } else if (brand === 'thinkpad') {
    ctx.font = '700 86px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ThinkPad', 240, 86);
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(386, 54, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (brand === 'sony') {
    ctx.font = '700 94px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S O N Y', 256, 84);
  } else if (brand === 'jbl') {
    ctx.fillStyle = '#FF5500';
    ctx.beginPath();
    ctx.roundRect(116, 18, 280, 124, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 92px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JBL', 256, 84);
  } else if (brand === 'marshall') {
    ctx.font = 'italic 700 92px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#E2BC6C';
    ctx.fillText('Marshall', 256, 86);
  } else if (brand === 'canon') {
    ctx.font = '800 100px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Canon', 256, 86);
  } else if (brand === 'fujifilm') {
    ctx.font = '700 72px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FUJIFILM', 256, 84);
  } else if (brand === 'dji') {
    ctx.font = '900 108px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DJI', 256, 86);
  } else if (brand === 'shure') {
    ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHURE', 256, 84);
  } else if (brand === 'bose') {
    ctx.font = 'italic 900 98px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOSE', 256, 84);
  } else if (brand === 'sennheiser') {
    ctx.font = '700 58px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SENNHEISER', 256, 84);
  } else if (brand === 'gopro') {
    ctx.font = '900 84px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GoPro', 256, 84);
  } else if (brand === 'nintendo') {
    ctx.font = '800 66px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWITCH', 256, 84);
  } else if (brand === 'garmin') {
    ctx.font = '800 72px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARMIN', 256, 84);
  } else if (brand === 'logitech') {
    ctx.font = '800 82px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('logi', 256, 84);
  } else if (brand === 'steelseries') {
    ctx.font = '700 60px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('steelseries', 256, 84);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}
