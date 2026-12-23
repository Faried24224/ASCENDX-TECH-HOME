import * as THREE from 'three';
import { GadgetProduct } from '../data/mockups';
import {
  BrandLogoKey,
  makeBrandLogoTexture,
  makeBrushedMetalMaps,
  makeCarbonWeaveTexture,
  makeKeyboardTexture,
  makeKnurledBumpMap,
  makeLeatherMaps,
  makeLensCoatingTexture,
  makeMeshCanopyTexture,
  makeMicroGrainRoughness,
  makeSpeakerMeshTexture,
} from './product3dTextures';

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

/**
 * Watertight curved shell geometry for the PlayStation 5 Pro sculpted dual-fin plates.
 * Produces crisp separate normals on outer, inner, and all 4 perimeter thickness walls.
 */
function makePs5CurvedPlate(
  side: -1 | 1,
  isUpper: boolean,
  thickness = 0.044,
  segsU = 34,
  segsV = 26
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  // Shared PS5 Pro curve functions matching the central piano-black core
  const seamY = (u: number) => 0.14 - 0.16 * u + 0.028 * Math.sin(u * Math.PI);
  const rearZ = (yN: number) => -0.665 + 0.04 * Math.pow(yN, 1.8) - 0.015 * Math.sin(yN * Math.PI);
  const frontZ = (yN: number) => 0.59 + 0.145 * Math.pow(yN, 1.5) + 0.024 * Math.sin(yN * Math.PI);
  const topY = (u: number) => 1.09 + 0.18 * Math.pow(u, 1.38) + 0.036 * Math.sin(u * Math.PI);
  const botY = (u: number) => -1.03 - 0.012 * Math.sin(u * Math.PI);

  const sampleInner = (u: number, v: number): [number, number, number] => {
    const gap = 0.088; // exact middle gap exposing the 3 angled cooling fins
    const y0 = isUpper ? seamY(u) + gap : botY(u);
    const y1 = isUpper ? topY(u) : seamY(u) - gap;
    let y = y0 + (y1 - y0) * v;
    const yN = THREE.MathUtils.clamp((y + 1.04) / 2.31, 0, 1);

    const z0 = rearZ(yN);
    const z1 = frontZ(yN);
    let z = z0 + (z1 - z0) * u;

    // Organic Sony-style corner rounding on the outer top/bottom corners (keeps middle waist crisp!)
    const cornerU = Math.max(0, Math.abs(u - 0.5) - 0.36) / 0.14;
    const outerV = isUpper ? Math.max(0, v - 0.84) / 0.16 : Math.max(0, 0.16 - v) / 0.16;
    const round = cornerU * cornerU * outerV * outerV;
    if (round > 0) {
      y += (isUpper ? -0.065 : 0.055) * round;
      z += (u > 0.5 ? -0.06 : 0.055) * round;
    }

    // Signature PS5 Pro curvature: sleek convex belly wrapping outward near the popped top collar
    const archZ = Math.sin(u * Math.PI) * 0.078;
    const collarFlare = Math.pow(yN, 2.15) * (0.054 + 0.105 * Math.pow(u, 1.32));
    const frontLipFlare = Math.pow(u, 2.2) * (0.022 + 0.062 * yN);
    const baseTuck = (1 - yN) * -0.022;
    const xMag = 0.256 + archZ + collarFlare + frontLipFlare + baseTuck;
    return [side * xMag, y, z];
  };

  const sampleOuter = (u: number, v: number): [number, number, number] => {
    const [ix, iy, iz] = sampleInner(u, v);
    // Subtle beveled taper right at the front/back edges for crisp softbox rim catch
    const edgeSoft = Math.min(1, Math.sin(u * Math.PI) * 2.2 + 0.65);
    const localT = thickness * (0.86 + 0.14 * edgeSoft);
    return [ix + side * localT, iy, iz];
  };

  const addGridFace = (sampler: (u: number, v: number) => [number, number, number], flip: boolean) => {
    const base = positions.length / 3;
    for (let j = 0; j <= segsV; j++) {
      const v = j / segsV;
      for (let i = 0; i <= segsU; i++) {
        const u = i / segsU;
        const [x, y, z] = sampler(u, v);
        positions.push(x, y, z);
      }
    }
    const stride = segsU + 1;
    for (let j = 0; j < segsV; j++) {
      for (let i = 0; i < segsU; i++) {
        const a = base + j * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (!flip) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, d, b, a, c, d);
        }
      }
    }
  };

  const addEdgeStrip = (steps: number, pointAt: (t: number) => [[number, number, number], [number, number, number]], flip: boolean) => {
    const base = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const [pIn, pOut] = pointAt(i / steps);
      positions.push(pIn[0], pIn[1], pIn[2], pOut[0], pOut[1], pOut[2]);
    }
    for (let i = 0; i < steps; i++) {
      const a = base + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (!flip) {
        indices.push(a, c, d, a, d, b);
      } else {
        indices.push(a, d, c, a, b, d);
      }
    }
  };

  // Winding verified via cross product: (+Z) x (+Y) = -X, so flip=true gives +X outward on right plate
  addGridFace(sampleOuter, side > 0);
  addGridFace(sampleInner, side < 0);
  // Perimeter walls (top, bottom, front, rear) with crisp separate normals
  addEdgeStrip(segsU, (t) => [sampleInner(t, 1), sampleOuter(t, 1)], side < 0);
  addEdgeStrip(segsU, (t) => [sampleInner(t, 0), sampleOuter(t, 0)], side > 0);
  addEdgeStrip(segsV, (t) => [sampleInner(1, t), sampleOuter(1, t)], side > 0);
  addEdgeStrip(segsV, (t) => [sampleInner(0, t), sampleOuter(0, t)], side < 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved glossy piano-black blade fin matching the PS5 Pro waist seam curvature.
 */
function makePs5LouverBlade(side: -1 | 1, offsetY: number, segsU = 26): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const halfH = 0.015;
  const seamY = (u: number) => 0.14 - 0.16 * u + 0.025 * Math.sin(u * Math.PI);
  const rearZ = (yN: number) => -0.665 + 0.04 * Math.pow(yN, 1.8) - 0.015 * Math.sin(yN * Math.PI);
  const frontZ = (yN: number) => 0.59 + 0.14 * Math.pow(yN, 1.55) + 0.02 * Math.sin(yN * Math.PI);

  const sample = (u: number, yShift: number, outOffset: number): [number, number, number] => {
    const y = seamY(u) + offsetY + yShift;
    const yN = THREE.MathUtils.clamp((y + 1.04) / 2.30, 0, 1);
    const z = rearZ(yN) + (frontZ(yN) - rearZ(yN)) * u;
    const archZ = Math.sin(u * Math.PI) * 0.072;
    const collarFlare = Math.pow(yN, 2.2) * (0.052 + 0.10 * Math.pow(u, 1.35));
    const frontLipFlare = Math.pow(u, 2.2) * (0.02 + 0.06 * yN);
    const baseTuck = (1 - yN) * -0.02;
    const xMag = 0.236 + archZ + collarFlare + frontLipFlare + baseTuck + outOffset;
    return [side * xMag, y, z];
  };

  const addRibbon = (
    pA: (u: number) => [number, number, number],
    pB: (u: number) => [number, number, number],
    flip: boolean
  ) => {
    const base = positions.length / 3;
    for (let i = 0; i <= segsU; i++) {
      const u = i / segsU;
      const a = pA(u);
      const b = pB(u);
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    for (let i = 0; i < segsU; i++) {
      const a = base + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (!flip) indices.push(a, c, d, a, d, b);
      else indices.push(a, d, c, a, b, d);
    }
  };

  addRibbon((u) => sample(u, -halfH, 0.058), (u) => sample(u, halfH, 0.058), side > 0);
  addRibbon((u) => sample(u, halfH, 0), (u) => sample(u, halfH, 0.058), side < 0);
  addRibbon((u) => sample(u, -halfH, 0), (u) => sample(u, -halfH, 0.058), side > 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved central chassis core for the PlayStation 5 Pro (swept-forward front spine + arched crown).
 */
function makePs5CurvedCore(halfWidth = 0.255, bevel = 0.052): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Shape drawn in (z, y), then rotated so shape.x maps to world +Z front
  shape.moveTo(-0.56, -1.03);
  shape.lineTo(0.51, -1.03);
  shape.quadraticCurveTo(0.58, -0.35, 0.61, 0.35);
  shape.quadraticCurveTo(0.635, 0.88, 0.62, 1.07);
  // Arched sculpted top crown matching Sony's rounded top piano strip
  shape.quadraticCurveTo(0.52, 1.195, 0.06, 1.135);
  shape.quadraticCurveTo(-0.42, 1.075, -0.54, 1.02);
  shape.quadraticCurveTo(-0.565, 0.45, -0.56, -1.03);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, halfWidth * 2 - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 7,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 28,
  });
  geo.center();
  // Rotate so extruded depth runs along X and shape X runs along +Z (front of console)
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/* -------------------------------------------------------------------------- */
/* Official-Hardware-Accurate 3D Builder for All 70 Gadgets                   */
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

  const brushed = makeBrushedMetalMaps(maxAniso);
  trackTex(brushed.bumpMap);
  trackTex(brushed.roughnessMap);

  const frostedRough = trackTex(makeMicroGrainRoughness(0.56, 0.14, maxAniso));
  const leatherMaps = makeLeatherMaps(maxAniso);
  trackTex(leatherMaps.bumpMap);
  trackTex(leatherMaps.roughnessMap);
  const knurledBump = trackTex(makeKnurledBumpMap(maxAniso));
  const carbonMaps = makeCarbonWeaveTexture(maxAniso);
  trackTex(carbonMaps.map);
  trackTex(carbonMaps.roughnessMap);
  const lensTexBlue = trackTex(makeLensCoatingTexture('#00B8FF', maxAniso));
  const lensTexPurple = trackTex(makeLensCoatingTexture('#7C5CFF', maxAniso));

  // Primary swatch-controlled body finish
  const bodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColorHex),
      metalness: 0.9,
      roughness: 0.26,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.0028,
      anisotropy: 0.72,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
    })
  );
  primaryMaterials.push(bodyMat);

  const frostedBackMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColorHex),
      metalness: 0.24,
      roughness: 0.56,
      roughnessMap: frostedRough,
      clearcoat: 0.55,
      clearcoatRoughness: 0.32,
    })
  );
  primaryMaterials.push(frostedBackMat);

  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181e,
      metalness: 0.05,
      roughness: 0.88,
      roughnessMap: leatherMaps.roughnessMap,
      bumpMap: leatherMaps.bumpMap,
      bumpScale: 0.011,
    })
  );

  const knurledChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4dae4,
      metalness: 0.96,
      roughness: 0.2,
      bumpMap: knurledBump,
      bumpScale: 0.014,
    })
  );

  const knurledDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191c24,
      metalness: 0.78,
      roughness: 0.34,
      bumpMap: knurledBump,
      bumpScale: 0.014,
    })
  );

  const knurledBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5a955,
      metalness: 0.92,
      roughness: 0.22,
      bumpMap: knurledBump,
      bumpScale: 0.012,
    })
  );

  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: carbonMaps.map,
      roughnessMap: carbonMaps.roughnessMap,
      metalness: 0.38,
      roughness: 0.52,
    })
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8dde8,
      metalness: 0.96,
      roughness: 0.14,
    })
  );
  secondaryMaterials.push(chromeMat);

  const brushedSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2c8d2,
      metalness: 0.9,
      roughness: 0.24,
      roughnessMap: brushed.roughnessMap,
      bumpMap: brushed.bumpMap,
      bumpScale: 0.002,
    })
  );

  const darkMetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d222e,
      metalness: 0.72,
      roughness: 0.31,
      clearcoat: 0.24,
      clearcoatRoughness: 0.35,
    })
  );

  const matteWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f5f8,
      metalness: 0.03,
      roughness: 0.38,
      sheen: 0.25,
      sheenRoughness: 0.7,
      clearcoat: 0.22,
      clearcoatRoughness: 0.44,
    })
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222630,
      metalness: 0.06,
      roughness: 0.84,
    })
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x00d8ff,
      emissive: 0x00bfff,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );

  const orangeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff4500,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.2,
    })
  );

  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.2,
    })
  );

  const greenGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.72,
      roughness: 0.26,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a957,
      metalness: 0.9,
      roughness: 0.24,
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

  const addBrandDecal = (
    brand: BrandLogoKey,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    options?: {
      rotX?: number;
      rotY?: number;
      rotZ?: number;
      color?: string;
      opacity?: number;
      parent?: THREE.Object3D;
    }
  ) => {
    const tex = trackTex(makeBrandLogoTexture(brand, maxAniso, options?.color));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        opacity: options?.opacity ?? 0.9,
        metalness: 0.78,
        roughness: 0.2,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        depthWrite: false,
      })
    );
    const decal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    decal.rotation.set(options?.rotX ?? 0, options?.rotY ?? 0, options?.rotZ ?? 0);
    decal.position.set(x, y, z);
    (options?.parent ?? group).add(decal);
    return decal;
  };

  const addRearBrandLogo = (
    brand: 'apple' | 'samsung' | 'google' | 'xiaomi',
    y: number,
    z: number,
    w: number,
    h: number,
    parent: THREE.Object3D = group
  ) => addBrandDecal(brand, 0, y, z, w, h, { rotY: Math.PI, parent });

  const addCameraLens = (
    x: number,
    y: number,
    z: number,
    radius: number,
    protrusion = 0.068,
    purpleOptic = false,
    darkRing = false
  ) => {
    // Machined beveled outer barrel (ribbed black metal for S25 Ultra style)
    const ring = addMesh(
      new THREE.CylinderGeometry(radius, radius * 1.07, protrusion, 44),
      darkRing ? knurledDarkMat : chromeMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z - protrusion / 2);

    // Subtle stepped inner anodized baffle ring
    const innerRim = addMesh(
      new THREE.CylinderGeometry(radius * 0.89, radius * 0.89, protrusion + 0.009, 40),
      darkMetalMat
    );
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.set(x, y, z - protrusion / 2 - 0.004);

    // Recessed chamfered retaining lip
    const trim = addMesh(new THREE.TorusGeometry(radius * 0.8, radius * 0.045, 12, 40), darkRing ? chromeMat : darkMetalMat);
    trim.position.set(x, y, z - protrusion - 0.006);

    // Curved multi-coated sapphire glass dome element with dark iris baffle underneath
    const glass = addMesh(
      new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.012, 40),
      purpleOptic ? opticMatPurple : opticMatBlue
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(x, y, z - protrusion - 0.006);

    const iris = addMesh(
      new THREE.TorusGeometry(radius * 0.56, radius * 0.035, 10, 32),
      darkMetalMat
    );
    iris.position.set(x, y, z - protrusion - 0.009);

    const dome = addMesh(
      new THREE.SphereGeometry(radius * 0.68, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.32),
      offGlassMat
    );
    dome.rotation.x = -Math.PI / 2;
    dome.scale.set(1, 0.24, 1);
    dome.position.set(x, y, z - protrusion - 0.001);
  };

  const addUsbCPort = (
    x: number,
    y: number,
    z: number,
    rotX = 0,
    rotY = 0,
    rotZ = 0,
    scale = 1,
    parent: THREE.Object3D = group
  ) => {
    const port = new THREE.Group();
    const rim = addMesh(makeRoundedSlab(0.11 * scale, 0.038 * scale, 0.018 * scale, 0.016 * scale, 0.003 * scale), brushedSilverMat, port);
    const cavity = addMesh(makeRoundedSlab(0.088 * scale, 0.024 * scale, 0.021 * scale, 0.01 * scale, 0.002 * scale), rubberMat, port);
    cavity.position.z = 0.002 * scale;
    const tongue = addMesh(new THREE.BoxGeometry(0.056 * scale, 0.007 * scale, 0.016 * scale), chromeMat, port);
    tongue.position.z = 0.003 * scale;
    void rim;
    port.position.set(x, y, z);
    port.rotation.set(rotX, rotY, rotZ);
    parent.add(port);
    return port;
  };

  // Turned-off obsidian OLED display panel (explicit user requirement for all smartphones)
  const addOffPhoneScreen = (
    w: number,
    h: number,
    zFront: number,
    cutout: 'pill' | 'punch'
  ) => {
    const offScreenGroup = new THREE.Group();
    const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), offGlassMat);
    panel.position.z = zFront;
    offScreenGroup.add(panel);

    const cutoutMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x020203, metalness: 0.1, roughness: 0.15 })
    );
    if (cutout === 'pill') {
      const pill = new THREE.Mesh(
        trackGeo(makeRoundedSlab(0.28, 0.072, 0.004, 0.036, 0.001)),
        cutoutMat
      );
      pill.position.set(0, h / 2 - 0.085, zFront + 0.002);
      offScreenGroup.add(pill);
    } else {
      const hole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 18)),
        cutoutMat
      );
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, h / 2 - 0.075, zFront + 0.002);
      offScreenGroup.add(hole);
    }

    const slit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.009, 0.004)), darkMetalMat);
    slit.position.set(0, h / 2 - 0.012, zFront + 0.002);
    offScreenGroup.add(slit);

    group.add(offScreenGroup);
    registerExplode(offScreenGroup, 0, 0, 0.56);
  };

  const addPhoneBottomDetails = (yBottom: number, halfW = 0.58) => {
    addUsbCPort(0, yBottom - 0.002, 0, Math.PI / 2, 0, 0, 1.15);
    // Twin machined pentalobe bottom screws
    [-0.145, 0.145].forEach((px) => {
      const screw = addMesh(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 10), chromeMat);
      screw.position.set(px, yBottom - 0.002, 0);
    });
    // Machined bottom speaker & microphone grille perforations
    [-0.36, -0.30, -0.24, 0.24, 0.30, 0.36, 0.42].forEach((sx) => {
      const dot = addMesh(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 12), rubberMat);
      dot.position.set(sx, yBottom - 0.002, 0);
    });
    // Flush metallic antenna break bands aligned to true chassis edge
    [-halfW, halfW].forEach((ax) => {
      [0.72, -0.72].forEach((ay) => {
        const ant = addMesh(new THREE.BoxGeometry(0.016, 0.022, 0.138), rubberMat);
        ant.position.set(ax, ay, 0);
      });
    });
  };

  // Turned-off obsidian display glass with optional thin bezel and notch/camera dot
  const addOffDisplay = (
    w: number,
    h: number,
    zFront: number,
    options?: {
      parent?: THREE.Object3D;
      y?: number;
      bezelPad?: number;
      cutout?: 'notch' | 'dot' | 'none';
    }
  ) => {
    const parent = options?.parent ?? group;
    const y = options?.y ?? 0;
    const bezelPad = options?.bezelPad ?? 0.08;
    const cutout = options?.cutout ?? 'none';

    const displayGroup = new THREE.Group();
    displayGroup.position.set(0, y, zFront);

    if (bezelPad > 0) {
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(w + bezelPad, h + bezelPad)),
        darkMetalMat
      );
      bezel.position.z = -0.002;
      displayGroup.add(bezel);
    }

    const panel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), offGlassMat);
    displayGroup.add(panel);

    if (cutout === 'notch') {
      const notchMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x020203, metalness: 0.12, roughness: 0.18 })
      );
      const notch = new THREE.Mesh(
        trackGeo(makeRoundedSlab(0.28, 0.068, 0.004, 0.014, 0.001)),
        notchMat
      );
      notch.position.set(0, h / 2 - 0.032, 0.002);
      displayGroup.add(notch);
    } else if (cutout === 'dot') {
      const camMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x0a0f18, metalness: 0.25, roughness: 0.12 })
      );
      const dot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 16)),
        camMat
      );
      dot.rotation.x = Math.PI / 2;
      dot.position.set(0, h / 2 - 0.035, 0.002);
      displayGroup.add(dot);
    }

    parent.add(displayGroup);
    return displayGroup;
  };

  /* ------------------------------------------------------------------------ */
  /* 1. SMARTPHONES (18 official hardware silhouettes, off screen + logo)     */
  /* ------------------------------------------------------------------------ */
  if (
    id === 'apple-iphone-16-pro-max' ||
    id === 'apple-iphone-16-pro' ||
    id === 'apple-iphone-15-pro-max'
  ) {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.55, -3.15);
    const is15Pm = id === 'apple-iphone-15-pro-max';
    const scaleH = id === 'apple-iphone-16-pro' ? 2.24 : is15Pm ? 2.38 : 2.44;
    const scaleW = id === 'apple-iphone-16-pro' ? 1.10 : is15Pm ? 1.16 : 1.19;
    addMesh(makeRoundedSlab(scaleW, scaleH, is15Pm ? 0.148 : 0.142, is15Pm ? 0.22 : 0.19, is15Pm ? 0.034 : 0.026), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(
      makeRoundedSlab(scaleW - 0.09, scaleH - 0.09, 0.022, 0.17, 0.008),
      frostedBackMat,
      backGroup
    );
    back.position.z = -0.068;
    addRearBrandLogo('apple', 0.02, -0.081, 0.34, 0.34, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.1, scaleH - 0.12, 0.074, 'pill');

    const topY = scaleH / 2 - 0.4;
    const plateau = addMesh(makeRoundedSlab(0.58, 0.62, 0.055, 0.11, 0.016), frostedBackMat);
    plateau.position.set(-0.24, topY, -0.095);
    registerExplode(plateau, 0, 0, -0.82);

    addCameraLens(-0.37, topY + 0.15, -0.105, 0.118, 0.068, false);
    addCameraLens(-0.37, topY - 0.15, -0.105, 0.118, 0.068, true);
    addCameraLens(-0.11, topY, -0.105, 0.112, 0.062, false);

    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 20), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.11, topY + 0.19, -0.125);
    const lidar = addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 20), darkMetalMat);
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(-0.11, topY - 0.19, -0.125);

    const sideX = scaleW / 2;
    addMesh(new THREE.BoxGeometry(0.026, 0.25, 0.044), bodyMat).position.set(sideX, 0.35, 0);
    if (id !== 'apple-iphone-15-pro-max') {
      addMesh(new THREE.BoxGeometry(0.022, 0.22, 0.056), darkMetalMat).position.set(sideX, -0.45, 0);
    }
    addMesh(new THREE.BoxGeometry(0.026, 0.09, 0.042), bodyMat).position.set(-sideX, 0.56, 0);
    addMesh(new THREE.BoxGeometry(0.026, 0.15, 0.042), bodyMat).position.set(-sideX, 0.34, 0);
    addMesh(new THREE.BoxGeometry(0.026, 0.15, 0.042), bodyMat).position.set(-sideX, 0.13, 0);
    addPhoneBottomDetails(-scaleH / 2, scaleW / 2);
  } else if (id === 'apple-iphone-16' || id === 'apple-iphone-16-plus') {
    defaultCameraPos = new THREE.Vector3(-1.85, 0.5, -3.1);
    const scaleW = id === 'apple-iphone-16-plus' ? 1.18 : 1.12;
    const scaleH = id === 'apple-iphone-16-plus' ? 2.4 : 2.28;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.135, 0.19, 0.026), bodyMat);

    const backGroup = new THREE.Group();
    const back = addMesh(
      makeRoundedSlab(scaleW - 0.09, scaleH - 0.09, 0.022, 0.16, 0.008),
      frostedBackMat,
      backGroup
    );
    back.position.z = -0.064;
    addRearBrandLogo('apple', 0.02, -0.077, 0.32, 0.32, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.1, scaleH - 0.12, 0.07, 'pill');

    const topY = scaleH / 2 - 0.42;
    const pill = addMesh(makeRoundedSlab(0.28, 0.62, 0.048, 0.13, 0.015), bodyMat);
    pill.position.set(-0.29, topY, -0.085);
    registerExplode(pill, 0, 0, -0.8);
    addCameraLens(-0.29, topY + 0.15, -0.095, 0.106, 0.062, false);
    addCameraLens(-0.29, topY - 0.15, -0.095, 0.106, 0.062, true);
    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 20), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.04, topY, -0.078);
    addMesh(new THREE.BoxGeometry(0.022, 0.2, 0.052), darkMetalMat).position.set(scaleW / 2, -0.42, 0);
    addPhoneBottomDetails(-scaleH / 2, scaleW / 2);
  } else if (id === 'samsung-galaxy-z-fold-6' || id === 'google-pixel-9-pro-fold') {
    const isPixel = id.includes('pixel');
    defaultCameraPos = new THREE.Vector3(-2.15, 0.55, -3.45);
    // Distinct official aspect ratios: Galaxy Z Fold 6 (tall narrow book) vs Pixel 9 Pro Fold (wide passport)
    const panelW = isPixel ? 1.18 : 0.92;
    const panelH = isPixel ? 2.02 : 2.28;

    const leftGroup = new THREE.Group();
    addMesh(
      makeRoundedSlab(panelW, panelH, 0.095, isPixel ? 0.14 : 0.055, 0.018),
      bodyMat,
      leftGroup
    ).position.set(-0.54, 0, 0);
    addMesh(
      makeRoundedSlab(panelW - 0.08, panelH - 0.08, 0.018, isPixel ? 0.11 : 0.04, 0.006),
      frostedBackMat,
      leftGroup
    ).position.set(-0.54, 0, -0.046);
    addRearBrandLogo(
      isPixel ? 'google' : 'samsung',
      isPixel ? -0.1 : -0.72,
      -0.058,
      isPixel ? 0.3 : 0.54,
      isPixel ? 0.3 : 0.16,
      leftGroup
    );
    group.add(leftGroup);

    const rightGroup = new THREE.Group();
    rightGroup.position.set(0.54, 0, 0.08);
    rightGroup.rotation.y = -0.22;
    addMesh(
      makeRoundedSlab(panelW, panelH, 0.095, isPixel ? 0.14 : 0.055, 0.018),
      bodyMat,
      rightGroup
    );
    const coverGlass = addMesh(new THREE.PlaneGeometry(panelW - 0.08, panelH - 0.08), offGlassMat, rightGroup);
    coverGlass.position.set(0, 0, -0.05);
    coverGlass.rotation.y = Math.PI;
    group.add(rightGroup);

    addMesh(makeRoundedSlab(0.11, panelH + 0.02, 0.125, 0.04, 0.015), chromeMat).position.set(0, 0, -0.01);
    addMesh(new THREE.PlaneGeometry(panelW - 0.08, panelH - 0.1), offGlassMat).position.set(-0.54, 0, 0.051);
    addMesh(new THREE.PlaneGeometry(panelW - 0.08, panelH - 0.1), offGlassMat, rightGroup).position.set(0, 0, 0.051);

    if (isPixel) {
      addMesh(makeRoundedSlab(0.52, 0.44, 0.065, 0.09, 0.014), chromeMat).position.set(-0.74, 0.72, -0.072);
      addMesh(makeRoundedSlab(0.44, 0.36, 0.02, 0.07, 0.006), darkMetalMat).position.set(-0.74, 0.72, -0.106);
      addCameraLens(-0.84, 0.8, -0.1, 0.068, 0.022, false);
      addCameraLens(-0.64, 0.8, -0.1, 0.068, 0.022, true);
      addCameraLens(-0.74, 0.63, -0.1, 0.068, 0.022, false);
    } else {
      addMesh(makeRoundedSlab(0.24, 0.76, 0.032, 0.11, 0.009), darkMetalMat).position.set(-0.86, 0.62, -0.06);
      [0.86, 0.62, 0.38].forEach((ly, i) => addCameraLens(-0.86, ly, -0.062, 0.082, 0.044, i === 1));
    }
  } else if (id === 'samsung-galaxy-z-flip-6') {
    defaultCameraPos = new THREE.Vector3(-1.9, 0.55, -3.05);
    addMesh(makeRoundedSlab(1.14, 1.06, 0.132, 0.13, 0.022), bodyMat).position.set(0, 0.56, 0);
    addMesh(makeRoundedSlab(1.0, 0.88, 0.022, 0.1, 0.006), offGlassMat).position.set(0, 0.57, -0.068);
    addCameraLens(-0.34, 0.82, -0.072, 0.105, 0.048, false);
    addCameraLens(-0.08, 0.82, -0.072, 0.105, 0.048, true);
    const flash = addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 16), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0.14, 0.82, -0.08);

    addMesh(makeRoundedSlab(1.16, 0.1, 0.148, 0.04, 0.014), chromeMat).position.set(0, 0, -0.01);

    const lowerGroup = new THREE.Group();
    addMesh(makeRoundedSlab(1.14, 1.06, 0.132, 0.13, 0.022), bodyMat, lowerGroup).position.set(0, -0.56, 0);
    addMesh(makeRoundedSlab(1.06, 0.98, 0.02, 0.1, 0.006), frostedBackMat, lowerGroup).position.set(0, -0.56, -0.064);
    addRearBrandLogo('samsung', -0.68, -0.076, 0.58, 0.18, lowerGroup);
    group.add(lowerGroup);
    registerExplode(lowerGroup, 0, -0.18, -0.25);

    addOffPhoneScreen(1.04, 2.08, 0.069, 'punch');
    addPhoneBottomDetails(-1.09, 0.57);
  } else if (id === 'samsung-galaxy-s25-ultra') {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.5, -3.15);
    addMesh(makeRoundedSlab(1.18, 2.42, 0.142, 0.085, 0.022), bodyMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(1.12, 2.36, 0.018, 0.07, 0.006), frostedBackMat, backGroup).position.z = -0.068;
    addRearBrandLogo('samsung', -0.78, -0.079, 0.64, 0.2, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.1, 2.34, 0.073, 'punch');

    // Floating S25 Ultra ribbed black metal camera rings (authentic concentric ridges)
    addCameraLens(-0.35, 0.94, -0.076, 0.118, 0.068, false, true);
    addCameraLens(-0.35, 0.65, -0.076, 0.118, 0.068, true, true);
    addCameraLens(-0.35, 0.36, -0.076, 0.118, 0.068, false, true);
    addCameraLens(-0.08, 0.65, -0.076, 0.076, 0.052, false, true);
    addCameraLens(-0.08, 0.94, -0.076, 0.056, 0.036, true, true);
    const flash = addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.08, 0.8, -0.082);

    // S Pen slot cap on bottom-left
    addMesh(makeRoundedSlab(0.11, 0.025, 0.068, 0.015, 0.006), chromeMat).position.set(-0.42, -1.21, 0);
    addPhoneBottomDetails(-1.21, 0.59);
  } else if (id === 'samsung-galaxy-s25' || id === 'samsung-galaxy-s25-plus' || id === 'samsung-galaxy-a55-5g') {
    defaultCameraPos = new THREE.Vector3(-1.85, 0.5, -3.0);
    const isA55 = id === 'samsung-galaxy-a55-5g';
    const isPlus = id === 'samsung-galaxy-s25-plus';
    const scaleW = isPlus ? 1.16 : isA55 ? 1.17 : 1.09;
    const scaleH = isPlus ? 2.38 : isA55 ? 2.40 : 2.22;
    addMesh(makeRoundedSlab(scaleW, scaleH, isA55 ? 0.142 : 0.126, isA55 ? 0.19 : 0.155, 0.022), isA55 ? brushedSilverMat : bodyMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(scaleW - 0.07, scaleH - 0.07, 0.018, isA55 ? 0.165 : 0.135, 0.006), frostedBackMat, backGroup).position.z = isA55 ? -0.066 : -0.06;
    addRearBrandLogo('samsung', -scaleH * 0.32, isA55 ? -0.077 : -0.071, 0.6, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - (isA55 ? 0.13 : 0.08), scaleH - (isA55 ? 0.17 : 0.1), isA55 ? 0.072 : 0.066, 'punch');

    // Signature Samsung Galaxy A55 5G "Key Island" raised button bump on right frame
    if (isA55) {
      addMesh(makeRoundedSlab(0.052, 0.72, 0.132, 0.022, 0.008), brushedSilverMat).position.set(scaleW / 2 + 0.012, 0.28, 0);
      addMesh(new THREE.BoxGeometry(0.022, 0.28, 0.044), chromeMat).position.set(scaleW / 2 + 0.038, 0.42, 0);
      addMesh(new THREE.BoxGeometry(0.022, 0.14, 0.044), chromeMat).position.set(scaleW / 2 + 0.038, 0.1, 0);
    }

    const topY = scaleH / 2 - 0.27;
    [topY, topY - (isA55 ? 0.30 : 0.28), topY - (isA55 ? 0.60 : 0.56)].forEach((ly, idx) =>
      addCameraLens(-0.31, ly, isA55 ? -0.074 : -0.068, isA55 ? 0.106 : 0.10, 0.056, idx === 1)
    );
    const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.1, topY - 0.14, isA55 ? -0.078 : -0.072);
    addPhoneBottomDetails(-scaleH / 2, scaleW / 2);
  } else if (id === 'google-pixel-9-pro' || id === 'google-pixel-9-pro-xl' || id === 'google-pixel-9') {
    defaultCameraPos = new THREE.Vector3(-1.9, 0.52, -3.1);
    const isXL = id === 'google-pixel-9-pro-xl';
    const isBase = id === 'google-pixel-9';
    const scaleW = isXL ? 1.20 : isBase ? 1.13 : 1.14;
    const scaleH = isXL ? 2.46 : isBase ? 2.26 : 2.30;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.145, 0.21, 0.026), isBase ? bodyMat : chromeMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(scaleW - 0.08, scaleH - 0.08, 0.02, 0.18, 0.007), frostedBackMat, backGroup).position.z = -0.069;
    addRearBrandLogo('google', -0.08, -0.081, 0.34, 0.34, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.1, scaleH - 0.1, 0.075, 'punch');

    const visorY = scaleH / 2 - 0.42;
    const visorGroup = new THREE.Group();
    const visorW = isBase ? 0.84 : 0.96;
    addMesh(makeRoundedSlab(visorW, 0.34, 0.085, 0.16, 0.022), chromeMat, visorGroup).position.set(0, visorY, -0.098);
    addMesh(makeRoundedSlab(visorW - 0.12, 0.23, 0.022, 0.11, 0.008), darkMetalMat, visorGroup).position.set(0, visorY, -0.14);
    group.add(visorGroup);
    registerExplode(visorGroup, 0, 0, -0.78);

    if (isBase) {
      addCameraLens(-0.18, visorY, -0.132, 0.094, 0.026, false);
      addCameraLens(0.08, visorY, -0.132, 0.094, 0.026, true);
      const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 18), flashMat);
      flash.rotation.x = Math.PI / 2;
      flash.position.set(0.27, visorY, -0.148);
    } else {
      addCameraLens(-0.27, visorY, -0.132, 0.092, 0.026, false);
      addCameraLens(-0.04, visorY, -0.132, 0.092, 0.026, true);
      addMesh(new THREE.BoxGeometry(0.14, 0.11, 0.026), opticMatPurple).position.set(0.17, visorY, -0.148);
      const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 18), flashMat);
      flash.rotation.x = Math.PI / 2;
      flash.position.set(0.32, visorY + 0.045, -0.148);
      const tempSensor = addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 16), chromeMat);
      tempSensor.rotation.x = Math.PI / 2;
      tempSensor.position.set(0.32, visorY - 0.045, -0.148);
    }
    addPhoneBottomDetails(-scaleH / 2, scaleW / 2);
  } else if (id === 'xiaomi-15-ultra') {
    defaultCameraPos = new THREE.Vector3(-1.95, 0.52, -3.2);
    addMesh(makeRoundedSlab(1.18, 2.4, 0.158, 0.18, 0.026), brushedSilverMat);

    // Authentic official Xiaomi 15 Ultra Silver Chrome / Black vegan leather two-tone rear
    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(1.1, 2.32, 0.022, 0.155, 0.008), leatherMat, backGroup).position.z = -0.075;
    addMesh(makeRoundedSlab(0.28, 2.3, 0.024, 0.06, 0.006), brushedSilverMat, backGroup).position.set(0.41, 0, -0.076);
    addRearBrandLogo('xiaomi', -0.78, -0.09, 0.62, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(1.08, 2.28, 0.082, 'punch');

    // Iconic Leica Summilux circular camera island with knurled bezel & crisp red Leica ring
    const islandGroup = new THREE.Group();
    const islandOuter = addMesh(new THREE.CylinderGeometry(0.47, 0.5, 0.11, 56), knurledChromeMat, islandGroup);
    islandOuter.rotation.x = Math.PI / 2;
    islandOuter.position.set(0, 0.56, -0.12);
    addMesh(new THREE.TorusGeometry(0.44, 0.016, 16, 56), redAccentMat, islandGroup).position.set(0, 0.56, -0.174);
    const islandFace = addMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 56), darkMetalMat, islandGroup);
    islandFace.rotation.x = Math.PI / 2;
    islandFace.position.set(0, 0.56, -0.176);
    group.add(islandGroup);
    registerExplode(islandGroup, 0, 0, -0.78);

    addCameraLens(-0.16, 0.44, -0.168, 0.135, 0.036, false);
    addCameraLens(0.16, 0.44, -0.168, 0.112, 0.032, true);
    addCameraLens(-0.16, 0.72, -0.168, 0.095, 0.028, false);
    addMesh(new THREE.BoxGeometry(0.17, 0.13, 0.03), opticMatPurple).position.set(0.16, 0.72, -0.186);
    const flash = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0, 0.89, -0.182);
    addPhoneBottomDetails(-1.2, 0.59);
  } else if (id === 'xiaomi-15' || id === 'xiaomi-redmi-note-14-pro-plus' || product.category === 'Smartphones') {
    const isRedmi = id.includes('redmi');
    defaultCameraPos = new THREE.Vector3(-1.9, 0.52, -3.1);
    const scaleW = isRedmi ? 1.18 : 1.10;
    const scaleH = isRedmi ? 2.42 : 2.22;
    addMesh(makeRoundedSlab(scaleW, scaleH, isRedmi ? 0.148 : 0.138, isRedmi ? 0.21 : 0.16, isRedmi ? 0.036 : 0.022), bodyMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(scaleW - 0.08, scaleH - 0.08, 0.022, isRedmi ? 0.18 : 0.13, 0.008), frostedBackMat, backGroup).position.z = -0.07;
    addRearBrandLogo('xiaomi', -scaleH * 0.32, -0.082, 0.6, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.1, scaleH - 0.12, isRedmi ? 0.076 : 0.071, 'punch');

    const islandX = isRedmi ? 0 : -0.23;
    const islandY = scaleH / 2 - (isRedmi ? 0.48 : 0.42);
    const islandGroup = new THREE.Group();
    if (isRedmi) {
      // Iconic Redmi Note 14 Pro+ centered symmetrical squircle deco with outer fluted chrome ring
      addMesh(makeRoundedSlab(0.68, 0.68, 0.072, 0.24, 0.02), knurledChromeMat, islandGroup).position.set(islandX, islandY, -0.095);
      addMesh(makeRoundedSlab(0.58, 0.58, 0.024, 0.19, 0.008), darkMetalMat, islandGroup).position.set(islandX, islandY, -0.132);
    } else {
      // Compact Xiaomi 15 corner Leica square island
      addMesh(makeRoundedSlab(0.54, 0.54, 0.068, 0.13, 0.014), bodyMat, islandGroup).position.set(islandX, islandY, -0.092);
      addMesh(makeRoundedSlab(0.48, 0.48, 0.02, 0.11, 0.006), darkMetalMat, islandGroup).position.set(islandX, islandY, -0.126);
    }
    group.add(islandGroup);
    registerExplode(islandGroup, 0, 0, -0.78);

    addCameraLens(islandX - 0.13, islandY + 0.13, isRedmi ? -0.126 : -0.122, isRedmi ? 0.088 : 0.092, 0.032, false);
    addCameraLens(islandX + 0.13, islandY + 0.13, isRedmi ? -0.126 : -0.122, isRedmi ? 0.088 : 0.092, 0.032, true);
    addCameraLens(islandX - 0.13, islandY - 0.13, isRedmi ? -0.126 : -0.122, isRedmi ? 0.088 : 0.092, 0.032, false);
    const flash = addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(islandX + 0.13, islandY - 0.13, isRedmi ? -0.144 : -0.14);
    addPhoneBottomDetails(-scaleH / 2, scaleW / 2);

  /* ------------------------------------------------------------------------ */
  /* 2. MONITOR & LAPTOPS (12 official designs with brand lid logos)          */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('display')) {
    defaultCameraPos = new THREE.Vector3(2.35, 0.72, 3.75);
    const panelGroup = new THREE.Group();
    const panel = addMesh(makeRoundedSlab(2.84, 1.7, 0.088, 0.055, 0.016), brushedSilverMat, panelGroup);
    panel.position.y = 0.42;

    addOffDisplay(2.64, 1.48, 0.049, { parent: panelGroup, y: 0.42, bezelPad: 0.12, cutout: 'dot' });
    // Bottom edge recessed stereo speaker grille strips (Studio Display 6-speaker array)
    [-0.86, 0.86].forEach((gx) => {
      for (let i = 0; i < 8; i++) {
        const hole = addMesh(new THREE.BoxGeometry(0.036, 0.012, 0.022), darkMetalMat, panelGroup);
        hole.position.set(gx + (i - 3.5) * 0.068, -0.432, 0.005);
      }
    });

    // Subtle metallic Apple logo + recessed top exhaust vent band
    addBrandDecal('apple', 0, 0.46, -0.048, 0.36, 0.36, { rotY: Math.PI, color: '#2B303A', parent: panelGroup });
    for (let i = 0; i < 24; i++) {
      const slot = addMesh(new THREE.BoxGeometry(0.032, 0.055, 0.014), darkMetalMat, panelGroup);
      slot.position.set((i - 11.5) * 0.085, 1.19, -0.044);
    }

    // Rear Thunderbolt 3 + 3× USB-C metallic rimmed ports + flush circular power cord inlet
    addMesh(makeRoundedSlab(0.84, 0.082, 0.022, 0.02, 0.005), darkMetalMat, panelGroup).position.set(0, -0.22, -0.046);
    [-0.27, -0.09, 0.09, 0.27].forEach((px) => {
      addUsbCPort(px, -0.22, -0.056, 0, Math.PI, 0, 0.92, panelGroup);
    });
    const pwrInlet = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 24), darkMetalMat, panelGroup);
    pwrInlet.rotation.x = Math.PI / 2;
    pwrInlet.position.set(0, -0.34, -0.048);
    group.add(panelGroup);
    registerExplode(panelGroup, 0, 0.2, 0.14);

    // Sculpted rear brushed-aluminum hinge mount + tilt-adjustable L-shaped foot
    const standGroup = new THREE.Group();
    const mountPlate = addMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.055, 36), chromeMat, standGroup);
    mountPlate.rotation.x = Math.PI / 2;
    mountPlate.position.set(0, 0.06, -0.072);
    const neck = addMesh(makeRoundedSlab(0.36, 1.04, 0.058, 0.036, 0.012), brushedSilverMat, standGroup);
    neck.position.set(0, -0.46, -0.18);
    neck.rotation.x = 0.18;
    const passRing = addMesh(new THREE.TorusGeometry(0.09, 0.018, 16, 32), darkMetalMat, standGroup);
    passRing.position.set(0, -0.64, -0.21);
    const passHole = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.064, 24), offGlassMat, standGroup);
    passHole.rotation.x = Math.PI / 2;
    passHole.position.set(0, -0.64, -0.21);
    const baseFoot = addMesh(makeRoundedSlab(1.22, 0.046, 0.78, 0.065, 0.012), brushedSilverMat, standGroup);
    baseFoot.position.set(0, -0.96, -0.06);
    addMesh(makeRoundedSlab(1.12, 0.018, 0.68, 0.05, 0.005), rubberMat, standGroup).position.set(0, -0.99, -0.06);
    group.add(standGroup);
    registerExplode(standGroup, 0, -0.18, -0.25);
  } else if (product.category === 'Laptops') {
    const isMac = id.includes('macbook');
    const isAir = id.includes('macbook-air');
    const is16 = id.includes('16');
    const isThinkPad = id.includes('thinkpad');
    const isRazer = id.includes('razer');
    const isRog = id.includes('zephyrus');
    const isXps = id.includes('xps');
    const isHp = id.includes('spectre');
    const isSurface = id.includes('surface');
    const isGalaxyBook = id.includes('galaxy-book');

    defaultCameraPos = new THREE.Vector3(2.45, 1.38, 3.15);

    const chassisW = is16 ? 2.74 : 2.5;
    const chassisD = is16 ? 1.84 : 1.7;
    const chassisH = isAir ? 0.068 : 0.092;
    const chassisMat = isThinkPad ? carbonMat : isRazer ? darkMetalMat : bodyMat;

    const base = addMesh(makeRoundedSlab(chassisW, chassisD, chassisH, isHp ? 0.04 : 0.09, 0.016), chassisMat);
    base.rotation.x = Math.PI / 2;
    base.position.set(0, -0.52, 0.15);

    // Subtle rubber feet underneath chassis
    [-chassisW / 2 + 0.24, chassisW / 2 - 0.24].forEach((fx) => {
      [-chassisD / 2 + 0.22, chassisD / 2 - 0.22].forEach((fz) => {
        addMesh(new THREE.CylinderGeometry(0.065, 0.072, 0.022, 18), rubberMat).position.set(
          fx,
          -0.52 - chassisH / 2 - 0.008,
          fz + 0.15
        );
      });
    });

    // Front thumb-scoop notch on MacBooks / modern ultrabooks
    if (isMac || isSurface) {
      addMesh(makeRoundedSlab(0.42, 0.032, 0.04, 0.015, 0.006), darkMetalMat).position.set(
        0,
        -0.52 + chassisH / 4,
        0.15 + chassisD / 2
      );
    }

    const kbMode = isThinkPad
      ? 'thinkpad'
      : isRazer
        ? 'razer'
        : isXps
          ? 'xps'
          : isRog
            ? 'rgb'
            : 'standard';
    const kbTex = trackTex(makeKeyboardTexture(kbMode, maxAniso));
    const kbWell = addMesh(
      new THREE.PlaneGeometry(chassisW - (isXps ? 0.16 : isMac && !isAir ? 0.56 : 0.36), 0.9),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: kbTex,
          emissiveMap: isRazer || isRog ? kbTex : undefined,
          emissive: isRazer ? 0x22c55e : isRog ? 0x38bdf8 : 0x000000,
          emissiveIntensity: isRazer || isRog ? 0.28 : 0,
          roughness: 0.54,
        })
      )
    );
    kbWell.rotation.x = -Math.PI / 2;
    kbWell.position.set(0, -0.52 + chassisH / 2 + 0.004, -0.06);

    // flanking speaker grilles on MacBook Pro 14/16 & Razer Blade 16
    if ((isMac && !isAir) || isRazer) {
      const spkTex = trackTex(makeSpeakerMeshTexture(maxAniso));
      const spkMat = trackMat(new THREE.MeshStandardMaterial({ map: spkTex, roughness: 0.65 }));
      [-chassisW / 2 + 0.16, chassisW / 2 - 0.16].forEach((sx) => {
        const g = addMesh(new THREE.PlaneGeometry(0.18, 0.88), spkMat);
        g.rotation.x = -Math.PI / 2;
        g.position.set(sx, -0.52 + chassisH / 2 + 0.004, -0.06);
      });
    }

    // Trackpad (invisible seamless glass palmrest on Dell XPS 14)
    if (!isXps) {
      const pad = addMesh(makeRoundedSlab(0.84, 0.5, 0.01, 0.035, 0.003), isThinkPad ? rubberMat : darkMetalMat);
      pad.rotation.x = Math.PI / 2;
      pad.position.set(0, -0.52 + chassisH / 2 + 0.004, 0.64);
      // ThinkPad physical triple-button clickpad bar
      if (isThinkPad) {
        addMesh(new THREE.BoxGeometry(0.56, 0.014, 0.068), darkMetalMat).position.set(
          0,
          -0.52 + chassisH / 2 + 0.008,
          0.42
        );
      }
    }

    // Side ports (signature emerald-green USB-A interior on Razer Blade 16)
    [-chassisW / 2, chassisW / 2].forEach((sx) => {
      [-0.25, 0, 0.25].forEach((pz, pi) => {
        addMesh(
          new THREE.BoxGeometry(0.02, 0.024, 0.085),
          isRazer && pi === 1 ? greenGlowMat : darkMetalMat
        ).position.set(sx, -0.52, pz + 0.12);
      });
    });

    // Hinge barrel
    const hinge = addMesh(new THREE.CylinderGeometry(0.045, 0.045, chassisW - 0.56, 28), darkMetalMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, -0.47, -chassisD / 2 + 0.16);

    // Hinged display lid with official lid logo/signature lighting
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, -0.46, -chassisD / 2 + 0.16);
    lidPivot.rotation.x = -0.28;
    group.add(lidPivot);

    const lidH = is16 ? 1.72 : 1.6;
    const lid = addMesh(makeRoundedSlab(chassisW, lidH, 0.056, 0.08, 0.012), chassisMat, lidPivot);
    lid.position.set(0, lidH / 2, 0);

    addOffDisplay(chassisW - 0.14, lidH - 0.14, 0.032, {
      parent: lidPivot,
      y: lidH / 2,
      bezelPad: 0.08,
      cutout: isMac ? 'notch' : 'dot',
    });

    // Official exterior lid emblem / lighting
    if (isMac) {
      addBrandDecal('apple', 0, lidH / 2, -0.032, 0.34, 0.34, { rotY: Math.PI, parent: lidPivot });
    } else if (isGalaxyBook) {
      addBrandDecal('samsung', 0, lidH / 2, -0.032, 0.72, 0.22, { rotY: Math.PI, parent: lidPivot });
    } else if (id.includes('dell')) {
      addBrandDecal('dell', 0, lidH / 2, -0.032, 0.56, 0.18, { rotY: Math.PI, parent: lidPivot });
    } else if (isThinkPad) {
      addBrandDecal('thinkpad', -0.78, lidH - 0.26, -0.032, 0.56, 0.18, {
        rotY: Math.PI,
        parent: lidPivot,
      });
    } else if (isHp) {
      addBrandDecal('hp', 0, lidH / 2, -0.032, 0.32, 0.32, {
        rotY: Math.PI,
        color: '#E5E7EB',
        parent: lidPivot,
      });
    } else if (isSurface) {
      addBrandDecal('microsoft', 0, lidH / 2, -0.032, 0.32, 0.32, {
        rotY: Math.PI,
        color: '#E5E7EB',
        parent: lidPivot,
      });
    } else if (isRazer) {
      addBrandDecal('razer', 0, lidH / 2, -0.032, 0.42, 0.42, {
        rotY: Math.PI,
        parent: lidPivot,
      });
    } else if (isRog) {
      // Iconic ASUS ROG Zephyrus G16 diagonal white Slash Lighting LED across aluminum lid
      const slash = addMesh(
        new THREE.BoxGeometry(2.15, 0.055, 0.012),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xdbeafe,
            emissiveIntensity: 0.9,
            roughness: 0.18,
          })
        ),
        lidPivot
      );
      slash.rotation.z = -0.58;
      slash.position.set(0, lidH / 2, -0.032);
    }

  /* ------------------------------------------------------------------------ */
  /* 3. GAMING HARDWARE (12 exact console/handheld/peripheral silhouettes)    */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('handheld') || id.includes('steam-deck') || id.includes('ally') || id.includes('portal')) {
    const isPortal = id.includes('portal');
    const isSwitch = id.includes('switch');
    const isDeck = id.includes('steam-deck');
    const isAlly = id.includes('ally');
    defaultCameraPos = new THREE.Vector3(1.85, 0.75, 3.6);
    const screenW = isPortal ? 1.74 : isSwitch ? 1.92 : 1.76;
    const screenH = isPortal ? 0.96 : isSwitch ? 1.08 : 1.08;
    addMesh(makeRoundedSlab(screenW, screenH, isSwitch ? 0.12 : 0.155, isPortal ? 0.065 : 0.085, 0.018), darkMetalMat);

    addOffDisplay(screenW - 0.18, screenH - 0.16, isSwitch ? 0.064 : 0.082, { bezelPad: 0.07 });

    if (isSwitch) {
      // Iconic full-width Nintendo Switch OLED kickstand across lower rear half
      const kick = addMesh(makeRoundedSlab(screenW - 0.08, 0.50, 0.018, 0.035, 0.005), brushedSilverMat);
      kick.position.set(0, -0.28, -0.068);
      registerExplode(kick, 0, -0.06, -0.26);
    } else if (isDeck || isAlly) {
      // Rear exhaust vent bar + dual back macro grip paddles
      const ventBar = addMesh(makeRoundedSlab(0.86, 0.16, 0.025, 0.04, 0.006), rubberMat);
      ventBar.position.set(0, 0.28, -0.084);
      [-0.56, 0.56].forEach((px) => {
        addMesh(makeRoundedSlab(0.22, 0.36, 0.025, 0.04, 0.008), rubberMat).position.set(px, -0.14, -0.12);
      });
      if (isDeck) {
        // Extra pair of lower Steam Deck back paddles (4 total)
        [-0.56, 0.56].forEach((px) => {
          addMesh(makeRoundedSlab(0.18, 0.22, 0.022, 0.035, 0.006), rubberMat).position.set(px, -0.42, -0.12);
        });
      }
      if (isAlly) {
        // Diagonal ROG slash vent accents across rear
        [-0.12, 0, 0.12].forEach((ox) => {
          const sl = addMesh(new THREE.BoxGeometry(0.032, 0.38, 0.02), brushedSilverMat);
          sl.rotation.z = -0.48;
          sl.position.set(ox, -0.06, -0.086);
        });
      }
    }

    const leftMat = isSwitch
      ? trackMat(new THREE.MeshPhysicalMaterial({ color: 0x00bce0, metalness: 0.12, roughness: 0.42 }))
      : isPortal
        ? matteWhiteMat
        : darkMetalMat;
    const rightMat = isSwitch
      ? trackMat(new THREE.MeshPhysicalMaterial({ color: 0xff3b5c, metalness: 0.12, roughness: 0.42 }))
      : isPortal
        ? matteWhiteMat
        : darkMetalMat;
    if (isSwitch) primaryMaterials.push(leftMat as THREE.MeshPhysicalMaterial);

    const gripX = isPortal ? 1.18 : 1.16;
    if (isPortal) {
      // Authentic PlayStation Portal split DualSense controller horns!
      [-gripX, gripX].forEach((gx, idx) => {
        const pod = addMesh(makeRoundedSlab(0.60, 0.72, 0.26, 0.26, 0.05), matteWhiteMat);
        pod.position.set(gx, 0.06, 0.03);
        const horn = addMesh(new THREE.CapsuleGeometry(0.20, 0.58, 10, 20), matteWhiteMat);
        horn.position.set(gx + (idx === 0 ? -0.12 : 0.12), -0.46, 0.05);
        horn.rotation.z = idx === 0 ? -0.22 : 0.22;
        horn.rotation.x = 0.18;
      });
      [-0.86, 0.86].forEach((lx) => {
        addMesh(new THREE.BoxGeometry(0.022, 0.68, 0.028), cyanGlowMat).position.set(lx, 0.04, 0.085);
      });
    } else if (isSwitch) {
      // Slim flat detachable Nintendo Joy-Con rails
      addMesh(makeRoundedSlab(0.46, 1.06, 0.125, 0.21, 0.028), leftMat).position.set(-gripX + 0.02, 0, 0);
      addMesh(makeRoundedSlab(0.46, 1.06, 0.125, 0.21, 0.028), rightMat).position.set(gripX - 0.02, 0, 0);
    } else {
      // Sculpted thick ergonomic handles for Steam Deck OLED / ROG Ally X
      [-gripX, gripX].forEach((gx, idx) => {
        addMesh(makeRoundedSlab(0.62, 1.08, 0.26, 0.24, 0.055), darkMetalMat).position.set(gx, -0.02, -0.03);
        const palm = addMesh(new THREE.CapsuleGeometry(0.22, 0.42, 10, 18), rubberMat);
        palm.position.set(gx + (idx === 0 ? -0.06 : 0.06), -0.22, -0.08);
        palm.rotation.z = idx === 0 ? 0.16 : -0.16;
      });
    }

    if (isDeck) {
      // Iconic Steam Deck OLED orange power button on top edge
      addMesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), orangeAccentMat).position.set(0.68, 0.56, 0);
    }

    [-gripX, gripX].forEach((gx, i) => {
      const stickY = isDeck ? 0.26 : i === 0 ? 0.22 : -0.08;
      const baseRing = addMesh(new THREE.CylinderGeometry(0.11, 0.125, 0.08, 24), rubberMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(gx, stickY, isPortal ? 0.18 : 0.13);
      if (isAlly) {
        addMesh(new THREE.TorusGeometry(0.13, 0.014, 12, 24), cyanGlowMat).position.set(gx, stickY, 0.155);
      }
      if (isDeck) {
        // Signature twin Steam Deck square capacitive trackpads
        addMesh(makeRoundedSlab(0.24, 0.24, 0.025, 0.03, 0.005), darkMetalMat).position.set(gx, -0.22, 0.125);
      }
    });
    const dpadOffsets: [number, number][] = [
      [-gripX, -0.06],
      [-gripX, -0.26],
      [-gripX - 0.1, -0.16],
      [-gripX + 0.1, -0.16],
    ];
    const abxyOffsets: [number, number][] = [
      [gripX, 0.34],
      [gripX, 0.14],
      [gripX - 0.1, 0.24],
      [gripX + 0.1, 0.24],
    ];
    [...dpadOffsets, ...abxyOffsets].forEach(([bx, by]) => {
      const b = addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 16), darkMetalMat);
      b.rotation.x = Math.PI / 2;
      b.position.set(bx, by, isPortal ? 0.165 : 0.115);
    });
  } else if (id.includes('key-75') || id.includes('apex-pro') || id.includes('keyboard')) {
    const isApex = id.includes('apex-pro');
    defaultCameraPos = new THREE.Vector3(2.05, 1.65, 2.75);
    const frameW = isApex ? 2.94 : 2.58;
    const frameD = isApex ? 1.04 : 1.12;
    addMesh(makeRoundedSlab(frameW, frameD, isApex ? 0.17 : 0.24, isApex ? 0.04 : 0.075, isApex ? 0.012 : 0.022), isApex ? brushedSilverMat : darkMetalMat).rotation.x = Math.PI / 2 + 0.12;

    const kbTex = trackTex(makeKeyboardTexture('rgb', maxAniso));
    const kbPlate = addMesh(
      new THREE.PlaneGeometry(frameW - 0.26, frameD - 0.2),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: kbTex,
          emissiveMap: kbTex,
          emissive: isApex ? 0x00e5ff : 0xff2e93,
          emissiveIntensity: 0.28,
          roughness: 0.45,
        })
      )
    );
    kbPlate.rotation.x = -Math.PI / 2 + 0.12;
    kbPlate.position.set(-0.04, 0.12, 0);

    // Turned-off mini OLED display + distinct hardware knob vs horizontal scroll roller
    const oled = addMesh(new THREE.PlaneGeometry(0.32, 0.17), offGlassMat);
    oled.rotation.x = -Math.PI / 2 + 0.12;
    oled.position.set(frameW / 2 - 0.34, 0.165, -0.34);
    if (isApex) {
      // SteelSeries cylindrical horizontal volume scroll roller
      const roller = addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 24), knurledChromeMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(frameW / 2 - 0.14, 0.16, -0.34);
      // Full-width magnetic soft-touch wrist rest
      const rest = addMesh(makeRoundedSlab(frameW, 0.56, 0.09, 0.06, 0.018), rubberMat);
      rest.rotation.x = Math.PI / 2 + 0.06;
      rest.position.set(0, -0.1, 0.84);
    } else {
      // ROG Azoth 75% vertical 3-way metal joystick toggle switch + stepped gunmetal top bezel
      addMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.11, 28), knurledChromeMat).position.set(frameW / 2 - 0.12, 0.17, -0.32);
      addMesh(new THREE.BoxGeometry(0.05, 0.09, 0.18), brushedSilverMat).position.set(frameW / 2 + 0.01, 0.10, -0.18);
    }
    addBrandDecal(isApex ? 'steelseries' : 'rog', -frameW / 2 + 0.42, 0.08, 0.54, 0.42, 0.11, {
      rotX: -Math.PI / 2 + 0.12,
      color: '#B8C4DA',
    });
  } else if (id.includes('mouse') || id.includes('viper')) {
    const isRazer = id.includes('viper');
    defaultCameraPos = new THREE.Vector3(2.0, 1.25, 2.55);
    const shell = addMesh(
      new THREE.SphereGeometry(0.75, 44, 30, 0, Math.PI * 2, 0, Math.PI / 2),
      bodyMat
    );
    // Distinct silhouettes: Razer Viper V3 Pro (sleeker, lower, sharper) vs Logitech GPX (higher rounded egg hump)
    shell.scale.set(isRazer ? 0.78 : 0.84, isRazer ? 0.56 : 0.74, isRazer ? 1.62 : 1.48);
    shell.position.y = -0.18;

    addMesh(new THREE.BoxGeometry(0.018, 0.06, 0.65), darkMetalMat).position.set(0, isRazer ? 0.20 : 0.27, -0.68);
    const basePlate = addMesh(makeRoundedSlab(isRazer ? 1.16 : 1.22, isRazer ? 2.34 : 2.16, 0.075, isRazer ? 0.46 : 0.58, 0.015), darkMetalMat);
    basePlate.rotation.x = Math.PI / 2;
    basePlate.position.y = -0.18;

    [0.65, -0.68].forEach((sz) => {
      const skate = addMesh(makeRoundedSlab(isRazer ? 0.66 : 0.78, 0.28, 0.018, 0.12, 0.004), matteWhiteMat);
      skate.rotation.x = Math.PI / 2;
      skate.position.set(0, -0.222, sz);
    });

    const wheel = addMesh(new THREE.CylinderGeometry(0.105, 0.105, 0.072, 32), knurledDarkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, isRazer ? 0.21 : 0.26, -0.52);

    // Subtle palm brand logo on dorsal hump
    addBrandDecal(isRazer ? 'razer' : 'logitech', 0, isRazer ? 0.20 : 0.27, 0.48, isRazer ? 0.28 : 0.36, isRazer ? 0.28 : 0.12, {
      rotX: -1.18,
      color: isRazer ? '#22C55E' : '#AEB8CC',
    });

    if (isRazer) {
      // Sharp flared front click paddles & green DPI micro-LED
      [-0.31, 0.31].forEach((fx) => {
        const paddle = addMesh(makeRoundedSlab(0.42, 0.54, 0.04, 0.06, 0.01), bodyMat);
        paddle.rotation.x = Math.PI / 2 + 0.16;
        paddle.position.set(fx, 0.16, -0.78);
      });
      addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), greenGlowMat).position.set(0, 0.24, -0.22);
    }

    [-0.08, -0.34].forEach((sz) => {
      addMesh(new THREE.BoxGeometry(0.06, 0.065, 0.22), darkMetalMat).position.set(-0.56, 0.02, sz);
    });
  } else if (id.includes('controller')) {
    // Sony PlayStation DualSense Wireless Controller — sculpted two-tone ergonomics, full controls & triggers
    defaultCameraPos = new THREE.Vector3(1.85, 1.32, 2.95);
    const padTilt = -0.22;
    const ctrlRoot = new THREE.Group();
    ctrlRoot.rotation.x = padTilt;
    group.add(ctrlRoot);

    const dsWhiteMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4f5f8,
        metalness: 0.02,
        roughness: 0.40,
        roughnessMap: frostedRough,
        clearcoat: 0.22,
        clearcoatRoughness: 0.44,
      })
    );
    const dsBlackMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x161a24,
        metalness: 0.22,
        roughness: 0.09,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      })
    );
    const dsBtnMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdce1eb,
        metalness: 0.08,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      })
    );

    // Sculpted upper matte-white face wing body & dark rear chassis
    const frontShell = addMesh(makeRoundedSlab(1.68, 0.90, 0.24, 0.26, 0.06), dsWhiteMat, ctrlRoot);
    frontShell.position.set(0, 0.05, 0.06);
    const rearShell = addMesh(makeRoundedSlab(1.64, 0.86, 0.24, 0.24, 0.055), rubberMat, ctrlRoot);
    rearShell.position.set(0, 0.04, -0.10);
    registerExplode(rearShell, 0, -0.04, -0.32);

    // Iconic two-tone sweeping black inner collar framing thumbsticks
    const innerCollar = addMesh(makeRoundedSlab(0.98, 0.62, 0.14, 0.22, 0.035), dsBlackMat, ctrlRoot);
    innerCollar.position.set(0, -0.16, 0.13);
    const bridgeLeft = addMesh(makeRoundedSlab(0.32, 0.34, 0.10, 0.10, 0.025), dsBlackMat, ctrlRoot);
    bridgeLeft.position.set(-0.46, 0.10, 0.14);
    bridgeLeft.rotation.z = -0.38;
    const bridgeRight = addMesh(makeRoundedSlab(0.32, 0.34, 0.10, 0.10, 0.025), dsBlackMat, ctrlRoot);
    bridgeRight.position.set(0.46, 0.10, 0.14);
    bridgeRight.rotation.z = 0.38;

    // Ergonomic tapered palm horns with rubberized underside grip sleeves
    [-1, 1].forEach((side) => {
      const horn = addMesh(new THREE.CapsuleGeometry(0.235, 0.68, 12, 24), dsWhiteMat, ctrlRoot);
      horn.position.set(side * 0.85, -0.36, 0.06);
      horn.rotation.z = side * -0.34;
      horn.rotation.x = 0.24;

      const gripBack = addMesh(new THREE.CapsuleGeometry(0.195, 0.56, 10, 20), rubberMat, ctrlRoot);
      gripBack.position.set(side * 0.84, -0.38, -0.08);
      gripBack.rotation.z = side * -0.34;
      gripBack.rotation.x = 0.24;
    });

    // Floating capacitive touchpad + twin glowing ice-blue lightbar channels
    const touchGroup = new THREE.Group();
    const touchpad = addMesh(makeRoundedSlab(0.74, 0.44, 0.065, 0.055, 0.014), dsWhiteMat, touchGroup);
    touchpad.position.set(0, 0.27, 0.165);
    [-0.385, 0.385].forEach((lx) => {
      const led = addMesh(new THREE.BoxGeometry(0.022, 0.38, 0.028), cyanGlowMat, touchGroup);
      led.position.set(lx, 0.26, 0.182);
      led.rotation.z = lx > 0 ? -0.10 : 0.10;
    });
    ctrlRoot.add(touchGroup);
    registerExplode(touchGroup, 0, 0.14, 0.30);

    // Center mic speaker grille pinholes, PS button & mic mute pill
    for (let r = 0; r < 3; r++) {
      for (let c = -2; c <= 2; c++) {
        const dot = addMesh(new THREE.CylinderGeometry(0.010, 0.010, 0.015, 10), rubberMat, ctrlRoot);
        dot.rotation.x = Math.PI / 2;
        dot.position.set(c * 0.042, -0.02 - r * 0.036, 0.205);
      }
    }
    const psBtn = addMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.028, 24), dsBlackMat, ctrlRoot);
    psBtn.rotation.x = Math.PI / 2;
    psBtn.position.set(0, -0.19, 0.202);
    addMesh(makeRoundedSlab(0.085, 0.026, 0.024, 0.010, 0.003), orangeAccentMat, ctrlRoot).position.set(0, -0.30, 0.20);

    // Create & Options pill buttons
    [-0.47, 0.47].forEach((bx) => {
      const pill = addMesh(makeRoundedSlab(0.046, 0.105, 0.036, 0.02, 0.006), dsBtnMat, ctrlRoot);
      pill.position.set(bx, 0.33, 0.178);
      pill.rotation.z = bx > 0 ? -0.18 : 0.18;
    });

    // Authentic recessed D-pad (4 sculpted angled directional caps)
    const dpadX = -0.60;
    const dpadY = 0.08;
    [
      [0, 0.12, 0],
      [0, -0.12, Math.PI],
      [-0.12, 0, Math.PI / 2],
      [0.12, 0, -Math.PI / 2],
    ].forEach(([dx, dy, rz]) => {
      const cap = addMesh(makeRoundedSlab(0.095, 0.125, 0.055, 0.024, 0.01), dsBtnMat, ctrlRoot);
      cap.position.set(dpadX + dx, dpadY + dy, 0.182);
      cap.rotation.z = rz;
    });

    // 4 glossy PlayStation face buttons (Triangle, Circle, Cross, Square)
    const faceX = 0.60;
    const faceY = 0.08;
    const faceColors = [0x2ec4b6, 0xf472b6, 0x60a5fa, 0xf472b6]; // subtle PS pastel ring tints
    [
      [0, 0.145],
      [0.145, 0],
      [0, -0.145],
      [-0.145, 0],
    ].forEach(([fx, fy], fi) => {
      const btn = addMesh(new THREE.CylinderGeometry(0.068, 0.072, 0.058, 24), dsBtnMat, ctrlRoot);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(faceX + fx, faceY + fy, 0.184);
      const ring = addMesh(
        new THREE.TorusGeometry(0.042, 0.006, 8, 22),
        trackMat(new THREE.MeshStandardMaterial({ color: faceColors[fi], roughness: 0.35, metalness: 0.15 })),
        ctrlRoot
      );
      ring.position.set(faceX + fx, faceY + fy, 0.214);
    });

    // Twin sculpted concave rubberized thumbsticks with flared base domes
    const stickGroup = new THREE.Group();
    [-0.31, 0.31].forEach((sx) => {
      const baseDome = addMesh(new THREE.SphereGeometry(0.155, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), rubberMat, stickGroup);
      baseDome.rotation.x = Math.PI / 2;
      baseDome.position.set(sx, -0.22, 0.185);
      const shaft = addMesh(new THREE.CylinderGeometry(0.068, 0.078, 0.14, 20), dsBlackMat, stickGroup);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(sx, -0.22, 0.26);
      const cap = addMesh(new THREE.CylinderGeometry(0.132, 0.12, 0.042, 28), rubberMat, stickGroup);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx, -0.22, 0.325);
      const rim = addMesh(new THREE.TorusGeometry(0.118, 0.015, 10, 28), darkMetalMat, stickGroup);
      rim.position.set(sx, -0.22, 0.344);
    });
    ctrlRoot.add(stickGroup);
    registerExplode(stickGroup, 0, 0.08, 0.38);

    // Top shoulder L1/R1 bumpers + contoured L2/R2 adaptive triggers + center USB-C port
    [-0.58, 0.58].forEach((tx, ti) => {
      const b = addMesh(makeRoundedSlab(0.36, 0.10, 0.20, 0.045, 0.016), dsBlackMat, ctrlRoot);
      b.position.set(tx, 0.46, 0.02);
      b.rotation.z = ti === 0 ? 0.12 : -0.12;
      const trig = addMesh(makeRoundedSlab(0.30, 0.22, 0.18, 0.06, 0.022), darkMetalMat, ctrlRoot);
      trig.position.set(tx, 0.42, -0.16);
      trig.rotation.x = -0.35;
      trig.rotation.z = ti === 0 ? 0.12 : -0.12;
    });
    addUsbCPort(0, 0.48, -0.02, -Math.PI / 2, 0, 0, 1.15, ctrlRoot);
    // Bottom 3.5mm headset jack + dock charging pads
    const jack = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16), chromeMat, ctrlRoot);
    jack.position.set(0, -0.40, 0.02);
    [-0.14, 0.14].forEach((cx) => {
      addMesh(new THREE.BoxGeometry(0.045, 0.015, 0.03), brushedSilverMat, ctrlRoot).position.set(cx, -0.40, 0.02);
    });
  } else if (id.includes('ps5')) {
    defaultCameraPos = new THREE.Vector3(2.35, 0.88, 3.35);

    // Custom sculptural materials matched to Sony's real PlayStation 5 Pro hardware
    const ps5WhiteMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4f5f8,
        metalness: 0.02,
        roughness: 0.42,
        roughnessMap: frostedRough,
        sheen: 0.3,
        sheenRoughness: 0.68,
        sheenColor: new THREE.Color(0xffffff),
        clearcoat: 0.18,
        clearcoatRoughness: 0.48,
      })
    );
    const ps5PianoMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x161a24,
        metalness: 0.25,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      })
    );
    const ps5VentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10131a,
        metalness: 0.35,
        roughness: 0.72,
      })
    );
    const ps5LedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdceeff,
        emissive: 0x5ca8ff,
        emissiveIntensity: 1.35,
        roughness: 0.18,
      })
    );
    const ps5UsbBlueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e6bd6,
        roughness: 0.45,
        metalness: 0.1,
      })
    );

    // 1. Sculpted glossy piano-black curved center core (flush bottom on stand, exact overhang clearance)
    const core = addMesh(makePs5CurvedCore(0.228, 0.044), ps5PianoMat);
    core.position.set(0, 0.065, 0.0);

    // Matte inner recessed chassis ribs along left/right seams
    [-0.226, 0.226].forEach((rx) => {
      const rib = addMesh(new THREE.BoxGeometry(0.038, 2.02, 1.08), ps5VentMat);
      rib.position.set(rx, -0.01, -0.01);
    });

    // 2. Real horizontal cooling intake louvers hidden inside the left/right collar vents
    [-0.252, 0.252].forEach((vx, sIdx) => {
      const ventGroup = new THREE.Group();
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const y = -0.35 + t * 1.44;
        const blade = addMesh(new THREE.BoxGeometry(0.046, 0.015, 0.12), ps5VentMat);
        blade.position.set(vx, y, 0.51 + Math.pow(t, 1.35) * 0.105);
        blade.rotation.x = 0.28;
        blade.rotation.y = sIdx === 0 ? -0.18 : 0.18;
        ventGroup.add(blade);
      }
      group.add(ventGroup);
    });

    // 3. Subtle cool-white/ice-blue hairline standby LED strips tucked inside upper collar
    [-0.232, 0.232].forEach((lx) => {
      const strip = addMesh(new THREE.BoxGeometry(0.012, 1.02, 0.018), ps5LedMat);
      strip.position.set(lx, 0.52, 0.60);
      strip.rotation.x = -0.072;
    });

    // 4. Four sculpted curved matte-white outer plates (detachable on exploded Layers slider!)
    ([-1, 1] as const).forEach((side) => {
      const upperPlate = addMesh(makePs5CurvedPlate(side, true, 0.042), ps5WhiteMat);
      registerExplode(upperPlate, side * 0.58, 0.12, 0);

      const lowerPlate = addMesh(makePs5CurvedPlate(side, false, 0.042), ps5WhiteMat);
      registerExplode(lowerPlate, side * 0.58, -0.12, 0);

      // Authentic PS5 Pro triple angled black cooling louver blades wrapping across the waist gap
      const louverGroup = new THREE.Group();
      [-0.044, 0.0, 0.044].forEach((oy) => {
        const blade = addMesh(makePs5LouverBlade(side, oy), ps5VentMat);
        louverGroup.add(blade);
      });
      group.add(louverGroup);
      registerExplode(louverGroup, side * 0.30, 0, 0);
    });

    // 5. Authentic Front I/O Strip (flush on curved piano-black front spine)
    const addFrontUsbC = (y: number, z: number) => {
      const rim = addMesh(makeRoundedSlab(0.036, 0.072, 0.022, 0.016, 0.004), brushedSilverMat);
      rim.position.set(0, y, z);
      const slot = addMesh(makeRoundedSlab(0.020, 0.056, 0.024, 0.009, 0.002), rubberMat);
      slot.position.set(0, y, z + 0.002);
      const tongue = addMesh(new THREE.BoxGeometry(0.006, 0.036, 0.014), chromeMat);
      tongue.position.set(0, y, z + 0.004);
    };
    addFrontUsbC(-0.14, 0.625); // USB-C 10Gbps SuperSpeed
    addFrontUsbC(-0.30, 0.618); // USB-C Hi-Speed

    // Tactile narrow vertical Power button + micro seam line
    const pwrBtn = addMesh(makeRoundedSlab(0.015, 0.095, 0.018, 0.005, 0.002), chromeMat);
    pwrBtn.position.set(0, -0.68, 0.588);
    const frontSeam = addMesh(new THREE.BoxGeometry(0.005, 0.34, 0.008), ps5VentMat);
    frontSeam.position.set(0, -0.82, 0.578);

    // 6. Authentic Rear I/O Panel (flush along rear beveled piano-black spine z ≈ -0.625)
    const rearBay = addMesh(makeRoundedSlab(0.32, 0.94, 0.028, 0.025, 0.005), ps5VentMat);
    rearBay.position.set(0, -0.46, -0.626);

    // Rear upper exhaust horizontal fins
    for (let i = 0; i < 10; i++) {
      const fin = addMesh(new THREE.BoxGeometry(0.36, 0.013, 0.034), ps5PianoMat);
      fin.position.set(0, 0.14 + i * 0.068, -0.625);
    }

    // Dual USB-A SuperSpeed ports with signature blue tabs
    [-0.08, 0.08].forEach((ux) => {
      addMesh(new THREE.BoxGeometry(0.088, 0.036, 0.022), brushedSilverMat).position.set(ux, -0.22, -0.635);
      addMesh(new THREE.BoxGeometry(0.072, 0.024, 0.024), rubberMat).position.set(ux, -0.22, -0.638);
      addMesh(new THREE.BoxGeometry(0.064, 0.009, 0.014), ps5UsbBlueMat).position.set(ux, -0.214, -0.641);
    });

    // RJ45 Gigabit Ethernet jack
    addMesh(new THREE.BoxGeometry(0.082, 0.072, 0.022), brushedSilverMat).position.set(0, -0.38, -0.635);
    addMesh(new THREE.BoxGeometry(0.066, 0.056, 0.024), rubberMat).position.set(0, -0.38, -0.638);

    // HDMI 2.1 port
    addMesh(new THREE.BoxGeometry(0.095, 0.032, 0.022), brushedSilverMat).position.set(0, -0.52, -0.635);
    addMesh(new THREE.BoxGeometry(0.078, 0.020, 0.024), rubberMat).position.set(0, -0.52, -0.638);

    // Figure-8 AC power connector socket
    const acPlate = addMesh(makeRoundedSlab(0.11, 0.062, 0.022, 0.024, 0.004), rubberMat);
    acPlate.position.set(0, -0.78, -0.635);
    [-0.024, 0.024].forEach((px) => {
      const pin = addMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.024, 12), chromeMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(px, -0.78, -0.639);
    });

    // 7. Authentic Sony optional brushed-aluminum circular ring vertical stand (slim authentic diameter)
    const standGroup = new THREE.Group();
    const outerRing = addMesh(new THREE.CylinderGeometry(0.62, 0.645, 0.034, 72), brushedSilverMat);
    outerRing.position.y = -1.072;
    const innerDisc = addMesh(new THREE.CylinderGeometry(0.54, 0.54, 0.038, 64), ps5VentMat);
    innerDisc.position.y = -1.069;
    const bezelTrim = addMesh(new THREE.TorusGeometry(0.62, 0.012, 12, 72), chromeMat);
    bezelTrim.rotation.x = Math.PI / 2;
    bezelTrim.position.y = -1.055;
    standGroup.add(outerRing, innerDisc, bezelTrim);
    group.add(standGroup);
    registerExplode(standGroup, 0, -0.34, 0);
  } else if (id.includes('xbox')) {
    // Microsoft Xbox Series X — matte monolith with concave emerald cooling bowl, internal fan & full rear I/O
    defaultCameraPos = new THREE.Vector3(2.25, 1.32, 3.25);
    const xbMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b2029,
        metalness: 0.16,
        roughness: 0.62,
        roughnessMap: frostedRough,
        clearcoat: 0.12,
        clearcoatRoughness: 0.58,
      })
    );
    const xbEmeraldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x107c41,
        emissive: 0x064e27,
        emissiveIntensity: 0.45,
        roughness: 0.62,
        metalness: 0.08,
      })
    );
    const xbUsbBlue = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e6bd6, roughness: 0.45, metalness: 0.1 })
    );

    // Monolithic body shell + subtle circular rubberized bottom pedestal lift
    addMesh(makeRoundedSlab(1.18, 2.34, 1.18, 0.055, 0.022), xbMat);
    const baseFoot = addMesh(new THREE.CylinderGeometry(0.55, 0.57, 0.048, 56), rubberMat);
    baseFoot.position.set(0, -1.185, 0);

    // Concave top exhaust rim + subtle emerald green inner cooling wall + radial holes + internal fan!
    const topGroup = new THREE.Group();
    const outerLip = addMesh(new THREE.TorusGeometry(0.50, 0.036, 16, 56), xbMat, topGroup);
    outerLip.rotation.x = Math.PI / 2;
    outerLip.position.set(0, 1.175, 0);

    const emeraldBowl = addMesh(new THREE.CylinderGeometry(0.47, 0.42, 0.055, 48, 1, true), xbEmeraldMat, topGroup);
    emeraldBowl.position.set(0, 1.16, 0);
    const bowlFloor = addMesh(new THREE.CircleGeometry(0.42, 48), trackMat(new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.9 })), topGroup);
    bowlFloor.rotation.x = -Math.PI / 2;
    bowlFloor.position.set(0, 1.136, 0);

    // Radial cooling vent rings carved across the perforated top grille
    [0.14, 0.25, 0.36, 0.45].forEach((rr, ri) => {
      const count = 10 + ri * 8;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const hole = addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 10), rubberMat, topGroup);
        hole.position.set(Math.cos(ang) * rr, 1.18, Math.sin(ang) * rr);
      }
    });
    group.add(topGroup);
    registerExplode(topGroup, 0, 0.36, 0);

    // Internal spinning Xbox axial cooling fan (visible when Layers slider lifts the top cowl!)
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 1.04, 0);
    const hub = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24), darkMetalMat, fanGroup);
    void hub;
    for (let bi = 0; bi < 7; bi++) {
      const a = (bi / 7) * Math.PI * 2;
      const blade = addMesh(new THREE.BoxGeometry(0.30, 0.016, 0.095), darkMetalMat, fanGroup);
      blade.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      blade.rotation.y = -a + 0.25;
      blade.rotation.x = 0.42;
    }
    group.add(fanGroup);
    registerExplode(fanGroup, 0, 0.18, 0);
    spinParts.push(fanGroup);

    // Front face: optical disc slot, eject button, glowing Xbox Nexus power button, USB-A & pair button
    addMesh(new THREE.BoxGeometry(0.024, 0.72, 0.032), rubberMat).position.set(-0.46, -0.56, 0.592);
    addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 14), chromeMat).position.set(-0.41, -0.22, 0.592);
    const pwr = addMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.022, 28), matteWhiteMat);
    pwr.rotation.x = Math.PI / 2;
    pwr.position.set(-0.42, 0.96, 0.592);
    const pwrGlow = addMesh(new THREE.TorusGeometry(0.042, 0.008, 10, 24), trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdcfce7, emissiveIntensity: 0.95 })));
    pwrGlow.position.set(-0.42, 0.96, 0.606);

    // Front USB-A 3.1 + Pair button
    addMesh(new THREE.BoxGeometry(0.088, 0.036, 0.022), brushedSilverMat).position.set(0.42, -0.94, 0.592);
    addMesh(new THREE.BoxGeometry(0.072, 0.022, 0.024), rubberMat).position.set(0.42, -0.94, 0.596);
    addMesh(new THREE.BoxGeometry(0.064, 0.008, 0.016), xbUsbBlue).position.set(0.42, -0.934, 0.599);
    const pairBtn = addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 14), chromeMat);
    pairBtn.rotation.x = Math.PI / 2;
    pairBtn.position.set(0.30, -0.94, 0.594);

    // Full Rear Recessed I/O Bay + lower rear intake vents
    addMesh(makeRoundedSlab(0.92, 0.52, 0.026, 0.03, 0.006), rubberMat).position.set(0, -0.78, -0.592);
    // Lower cooling slot matrix
    for (let r = 0; r < 6; r++) {
      for (let c = -3; c <= 3; c++) {
        addMesh(new THREE.BoxGeometry(0.085, 0.024, 0.016), xbMat).position.set(c * 0.115, -0.60 - r * 0.045, -0.602);
      }
    }
    // Dual blue USB-A, Storage Expansion card slot, HDMI 2.1, Ethernet, AC Power
    [-0.32, -0.18].forEach((ux) => {
      addMesh(new THREE.BoxGeometry(0.095, 0.038, 0.022), brushedSilverMat).position.set(ux, -0.92, -0.598);
      addMesh(new THREE.BoxGeometry(0.078, 0.024, 0.024), rubberMat).position.set(ux, -0.92, -0.601);
      addMesh(new THREE.BoxGeometry(0.07, 0.008, 0.016), xbUsbBlue).position.set(ux, -0.914, -0.604);
    });
    // Storage Expansion Card slot
    addMesh(new THREE.BoxGeometry(0.16, 0.032, 0.024), brushedSilverMat).position.set(0.04, -0.92, -0.598);
    // HDMI 2.1 & RJ45 Ethernet
    addMesh(new THREE.BoxGeometry(0.10, 0.034, 0.022), brushedSilverMat).position.set(0.24, -0.92, -0.598);
    addMesh(new THREE.BoxGeometry(0.082, 0.072, 0.022), brushedSilverMat).position.set(0.38, -0.92, -0.598);
    // AC power figure-8 jack
    addMesh(makeRoundedSlab(0.12, 0.068, 0.022, 0.026, 0.004), rubberMat).position.set(-0.34, -1.04, -0.598);
  } else if (product.category === 'Gaming') {
    // Alienware Aurora R16 — Legend 3 matte tower with stadium intake loop, honeycomb vents & detailed internal rig
    defaultCameraPos = new THREE.Vector3(2.65, 0.96, 3.35);
    const awShellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x202633,
        metalness: 0.25,
        roughness: 0.50,
        roughnessMap: frostedRough,
        clearcoat: 0.16,
        clearcoatRoughness: 0.45,
      })
    );

    // Main outer Legend 3 chassis + front matte intake shroud + 4 rubberized skid feet
    addMesh(makeRoundedSlab(1.12, 2.22, 2.14, 0.16, 0.04), awShellMat);
    [-0.36, 0.36].forEach((fx) => {
      [-0.76, 0.76].forEach((fz) => {
        addMesh(makeRoundedSlab(0.18, 0.06, 0.32, 0.025, 0.008), rubberMat).position.set(fx, -1.13, fz);
      });
    });

    // Signature front glowing Stadium Loop surrounding recessed horizontal intake louver vents
    const stadium = addMesh(new THREE.TorusGeometry(0.46, 0.032, 16, 48), cyanGlowMat);
    stadium.scale.set(0.72, 1.45, 1);
    stadium.position.set(0, 0.08, 1.072);
    for (let i = 0; i < 14; i++) {
      addMesh(new THREE.BoxGeometry(0.56, 0.022, 0.028), darkMetalMat).position.set(0, -0.44 + i * 0.08, 1.062);
    }
    addBrandDecal('alienware', 0, 0.86, 1.08, 0.24, 0.24, { color: '#DCE8FC' });

    // Front I/O strip tucked along lower right bezel
    addUsbCPort(0.32, -0.78, 1.075, 0, 0, Math.PI / 2, 0.72);
    [-0.64, -0.50].forEach((uy) => {
      addMesh(new THREE.BoxGeometry(0.032, 0.082, 0.02), brushedSilverMat).position.set(0.32, uy, 1.074);
    });

    // Top radiator exhaust vent slats
    for (let i = 0; i < 12; i++) {
      addMesh(new THREE.BoxGeometry(0.68, 0.018, 0.055), darkMetalMat).position.set(0, 1.115, -0.66 + i * 0.12);
    }

    // Rear motherboard I/O plate & PCIe expansion slots
    addMesh(makeRoundedSlab(0.42, 0.76, 0.024, 0.02, 0.005), brushedSilverMat).position.set(-0.18, 0.34, -1.074);
    for (let i = 0; i < 4; i++) {
      addMesh(new THREE.BoxGeometry(0.52, 0.038, 0.022), darkMetalMat).position.set(0.06, -0.22 - i * 0.08, -1.074);
    }
    addMesh(makeRoundedSlab(0.28, 0.16, 0.024, 0.02, 0.004), rubberMat).position.set(0, -0.84, -1.074);

    // Rich internal PC build visible through the smoked tempered glass side window!
    addMesh(new THREE.BoxGeometry(0.04, 1.56, 1.52), darkMetalMat).position.set(0.18, 0.08, 0); // motherboard tray
    addMesh(new THREE.BoxGeometry(0.44, 0.42, 1.72), rubberMat).position.set(0.32, -0.78, 0); // PSU shroud

    // Dual-fan flagship RTX GPU with metallic silver backplate & lightbar
    addMesh(new THREE.BoxGeometry(0.30, 0.16, 1.28), darkMetalMat).position.set(0.34, -0.20, 0.06);
    addMesh(new THREE.BoxGeometry(0.32, 0.03, 1.26), brushedSilverMat).position.set(0.34, -0.105, 0.06);
    addMesh(new THREE.BoxGeometry(0.02, 0.022, 0.86), cyanGlowMat).position.set(0.495, -0.16, 0.06);

    // Glowing Alienware AIO CPU cooler block + twin curved coolant hoses
    const aioBlock = addMesh(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 28), darkMetalMat);
    aioBlock.rotation.z = Math.PI / 2;
    aioBlock.position.set(0.26, 0.28, -0.10);
    const aioRing = addMesh(new THREE.TorusGeometry(0.125, 0.018, 12, 32), cyanGlowMat);
    aioRing.rotation.y = Math.PI / 2;
    aioRing.position.set(0.326, 0.28, -0.10);
    [0.04, -0.04].forEach((tz) => {
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.26, 0.34, -0.10 + tz),
        new THREE.Vector3(0.38, 0.64, -0.06 + tz * 2),
        new THREE.Vector3(0.32, 0.96, 0.24 + tz),
      ]);
      addMesh(new THREE.TubeGeometry(tubeCurve, 18, 0.026, 10, false), rubberMat);
    });

    // 4 illuminated DDR5 RAM DIMMs
    for (let i = 0; i < 4; i++) {
      addMesh(new THREE.BoxGeometry(0.12, 0.36, 0.028), darkMetalMat).position.set(0.25, 0.28, 0.22 + i * 0.052);
      addMesh(new THREE.BoxGeometry(0.02, 0.34, 0.020), cyanGlowMat).position.set(0.315, 0.28, 0.22 + i * 0.052);
    }

    // Detachable smoked tempered glass side panel (slides out on Layers slider!)
    const glassPanel = addMesh(
      new THREE.PlaneGeometry(1.56, 1.66),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x101828,
          roughness: 0.05,
          metalness: 0.14,
          transparent: true,
          opacity: 0.38,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
        })
      )
    );
    glassPanel.rotation.y = Math.PI / 2;
    glassPanel.position.set(0.566, 0.08, 0);
    const frameTrim = addMesh(new THREE.TorusGeometry(0.76, 0.014, 8, 4), brushedSilverMat);
    frameTrim.rotation.y = Math.PI / 2;
    frameTrim.rotation.z = Math.PI / 4;
    frameTrim.scale.set(1.36, 1.48, 1);
    frameTrim.position.set(0.568, 0.08, 0);
    registerExplode(glassPanel, 0.48, 0, 0);
    registerExplode(frameTrim, 0.48, 0, 0);

  /* ------------------------------------------------------------------------ */
  /* 4. AUDIO (12 official earbuds, headphones, speakers, studio mic)         */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('buds')) {
    const isGalaxyBuds = id.includes('galaxy-buds');
    const isSonyBuds = id.includes('wf1000xm5');
    defaultCameraPos = new THREE.Vector3(2.05, 1.05, 2.75);
    const shellMat = isSonyBuds ? darkMetalMat : matteWhiteMat;
    const wellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.72, metalness: 0.1 }));

    if (isGalaxyBuds) {
      // Samsung Galaxy Buds 3 Pro — smoked translucent flip lid, sculpted cradle wells & sharp Blade Light stems
      addMesh(makeRoundedSlab(1.50, 0.84, 0.64, 0.24, 0.06), matteWhiteMat).position.y = -0.22;
      addMesh(makeRoundedSlab(1.32, 0.06, 0.46, 0.16, 0.015), darkMetalMat).position.set(0, 0.19, 0);
      [-0.32, 0.32].forEach((cx) => {
        const well = addMesh(new THREE.CylinderGeometry(0.18, 0.15, 0.07, 24), wellMat);
        well.position.set(cx, 0.205, 0);
        const pin = addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), brassMat);
        pin.position.set(cx, 0.225, 0.08);
      });
      // Rear metallic hinge barrel & front USB-C port
      const hinge = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.64, 20), chromeMat);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(0, 0.20, -0.32);
      addUsbCPort(0, -0.64, 0, Math.PI / 2, 0, 0, 0.95);
      // Recessed charging status LED dot
      const led = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 16), cyanGlowMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(0, 0.0, 0.322);

      const clearLid = addMesh(
        makeRoundedSlab(1.50, 0.46, 0.64, 0.22, 0.055),
        trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x1a1e2a,
            roughness: 0.06,
            metalness: 0.14,
            transparent: true,
            opacity: 0.48,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
          })
        )
      );
      clearLid.position.set(0, 0.40, -0.36);
      clearLid.rotation.x = -0.68;

      const budGroup = new THREE.Group();
      [-0.32, 0.32].forEach((bx) => {
        const dir = bx > 0 ? 1 : -1;
        // Triangular metallic blade stem + glowing vertical Blade Light
        const stem = addMesh(new THREE.CylinderGeometry(0.055, 0.036, 0.56, 3), brushedSilverMat, budGroup);
        stem.position.set(bx, 0.24, 0.04);
        stem.rotation.y = dir * 0.45;
        addMesh(new THREE.BoxGeometry(0.018, 0.40, 0.02), cyanGlowMat, budGroup).position.set(bx, 0.24, 0.095);
        // Sculpted acoustic pod + angled silicone ear tip
        const head = addMesh(new THREE.SphereGeometry(0.165, 24, 20), brushedSilverMat, budGroup);
        head.scale.set(1.12, 0.9, 0.92);
        head.position.set(bx, 0.52, 0.02);
        const nozzle = addMesh(new THREE.CylinderGeometry(0.075, 0.095, 0.14, 20), rubberMat, budGroup);
        nozzle.rotation.z = dir * -0.9;
        nozzle.position.set(bx + dir * 0.15, 0.50, 0.09);
      });
      group.add(budGroup);
      registerExplode(budGroup, 0, 0.32, 0);
    } else if (isSonyBuds) {
      // Sony WF-1000XM5 — compact matte pill case, hollowed cradles & stemless copper-mic acoustic domes
      addMesh(makeRoundedSlab(1.50, 0.86, 0.58, 0.36, 0.09), shellMat).position.y = -0.2;
      addMesh(makeRoundedSlab(1.30, 0.055, 0.42, 0.22, 0.015), wellMat).position.set(0, 0.20, 0);
      [-0.32, 0.32].forEach((cx) => {
        const well = addMesh(new THREE.CylinderGeometry(0.20, 0.17, 0.06, 24), rubberMat);
        well.position.set(cx, 0.21, 0);
        [-0.035, 0.035].forEach((px) => {
          addMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), brassMat).position.set(cx + px, 0.23, 0.08);
        });
      });
      const hinge = addMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 20), chromeMat);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(0, 0.20, -0.29);
      addUsbCPort(0, -0.63, 0, Math.PI / 2, 0, 0, 0.92);
      const led = addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16), greenGlowMat);
      led.scale.set(1.8, 1, 0.45);
      led.rotation.x = Math.PI / 2;
      led.position.set(0, 0.06, 0.29);
      addBrandDecal('sony', 0, -0.18, 0.295, 0.42, 0.11, { color: '#C8D0DC' });

      const lid = addMesh(makeRoundedSlab(1.50, 0.36, 0.58, 0.24, 0.07), shellMat);
      lid.position.set(0, 0.36, -0.34);
      lid.rotation.x = -0.66;

      const budGroup = new THREE.Group();
      [-0.32, 0.32].forEach((bx) => {
        const dir = bx > 0 ? 1 : -1;
        const body = addMesh(
          new THREE.SphereGeometry(0.215, 28, 22),
          trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1a1e28, metalness: 0.25, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.08 })),
          budGroup
        );
        body.scale.set(1.06, 0.96, 0.88);
        body.position.set(bx, 0.36, 0.04);
        // Signature brushed copper/gold feedforward mic mesh grille + foam tip
        const micRing = addMesh(new THREE.TorusGeometry(0.052, 0.01, 10, 22), brassMat, budGroup);
        micRing.position.set(bx, 0.38, 0.22);
        const micGrid = addMesh(new THREE.CylinderGeometry(0.044, 0.044, 0.02, 18), darkMetalMat, budGroup);
        micGrid.rotation.x = Math.PI / 2;
        micGrid.position.set(bx, 0.38, 0.215);
        const tip = addMesh(new THREE.CylinderGeometry(0.085, 0.11, 0.14, 22), rubberMat, budGroup);
        tip.rotation.z = dir * -0.9;
        tip.position.set(bx + dir * 0.17, 0.34, -0.02);
      });
      group.add(budGroup);
      registerExplode(budGroup, 0, 0.32, 0);
    } else {
      // Apple AirPods Pro 2 (USB-C) — glossy pebble case, inner cradle deck, metallic hinge, speaker grille & lanyard loop
      addMesh(makeRoundedSlab(1.50, 0.96, 0.58, 0.34, 0.085), matteWhiteMat).position.y = -0.2;
      addMesh(makeRoundedSlab(1.30, 0.06, 0.42, 0.22, 0.016), wellMat).position.set(0, 0.26, 0);
      [-0.32, 0.32].forEach((cx) => {
        const well = addMesh(new THREE.CylinderGeometry(0.16, 0.13, 0.07, 22), rubberMat);
        well.position.set(cx, 0.275, 0);
        const contact = addMesh(new THREE.TorusGeometry(0.045, 0.008, 8, 18), brassMat);
        contact.rotation.x = Math.PI / 2;
        contact.position.set(cx, 0.245, 0);
      });

      const lid = addMesh(makeRoundedSlab(1.50, 0.42, 0.58, 0.24, 0.075), matteWhiteMat);
      lid.position.set(0, 0.43, -0.35);
      lid.rotation.x = -0.68;
      // Machined stainless rear hinge bar + side lanyard anchor loop + rear pairing button
      addMesh(makeRoundedSlab(0.68, 0.12, 0.055, 0.025, 0.008), chromeMat).position.set(0, 0.22, -0.295);
      const pairBtn = addMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.016, 24), brushedSilverMat);
      pairBtn.rotation.x = Math.PI / 2;
      pairBtn.position.set(0, -0.26, -0.29);
      addMesh(new THREE.TorusGeometry(0.078, 0.018, 12, 24), chromeMat).position.set(0.76, -0.02, 0);

      // Front charging status LED + bottom USB-C port + speaker holes
      const led = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 16), greenGlowMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(0, -0.02, 0.292);
      addUsbCPort(0, -0.68, 0, Math.PI / 2, 0, 0, 0.95);
      [-0.24, -0.18, -0.12, 0.12, 0.18, 0.24].forEach((sx) => {
        addMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 12), rubberMat).position.set(sx, -0.68, 0);
      });

      const budGroup = new THREE.Group();
      [-0.32, 0.32].forEach((bx) => {
        const dir = bx > 0 ? 1 : -1;
        const head = addMesh(new THREE.SphereGeometry(0.18, 28, 22), matteWhiteMat, budGroup);
        head.scale.set(1.14, 0.94, 0.90);
        head.position.set(bx, 0.44, 0.04);
        // Black acoustic vent mesh grilles
        const vent = addMesh(new THREE.BoxGeometry(0.068, 0.12, 0.022), darkMetalMat, budGroup);
        vent.position.set(bx - dir * 0.04, 0.46, 0.198);
        // Tapered stem + silver bottom charging contact collar
        addMesh(new THREE.CylinderGeometry(0.052, 0.044, 0.42, 22), matteWhiteMat, budGroup).position.set(bx, 0.18, 0.06);
        addMesh(new THREE.CylinderGeometry(0.044, 0.042, 0.055, 22), chromeMat, budGroup).position.set(bx, -0.03, 0.06);
        // Contoured silicone ear tip flange
        const tip = addMesh(new THREE.SphereGeometry(0.115, 22, 16), rubberMat, budGroup);
        tip.scale.set(0.88, 0.88, 1.25);
        tip.position.set(bx + dir * 0.13, 0.44, 0.18);
      });
      group.add(budGroup);
      registerExplode(budGroup, 0, 0.32, 0);
    }
  } else if (
    id.includes('headphones') ||
    id.includes('airpods-max') ||
    id.includes('-hp') ||
    id.includes('momentum') ||
    id.includes('studio-pro') ||
    id.includes('quietcomfort') ||
    id.includes('wh1000xm5')
  ) {
    const isMax = id.includes('airpods-max');
    const isBeats = id.includes('studio-pro');
    const isBose = id.includes('quietcomfort');
    const isMomentum = id.includes('momentum');
    const isXm5 = id.includes('xm5');
    defaultCameraPos = new THREE.Vector3(2.3, 0.72, 3.35);

    const canopyTex = trackTex(makeMeshCanopyTexture(maxAniso));
    const bandMat = isMax
      ? trackMat(new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.76, metalness: 0.05 }))
      : isMomentum
        ? trackMat(new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.84 }))
        : rubberMat;

    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.96, isMax ? 0.24 : 0.18, 0),
      new THREE.Vector3(-0.88, 1.0, 0),
      new THREE.Vector3(0, isMax ? 1.38 : 1.30, 0),
      new THREE.Vector3(0.88, 1.0, 0),
      new THREE.Vector3(0.96, isMax ? 0.24 : 0.18, 0),
    ]);
    // Distinct headband cross-sections: wide mesh arch (AirPods Max), slender tube (XM5), thick fabric (Momentum 4)
    const bandRadius = isMax ? 0.165 : isMomentum ? 0.145 : isXm5 ? 0.095 : 0.115;
    addMesh(new THREE.TubeGeometry(bandCurve, 48, bandRadius, 22, false), bandMat);

    [-1, 1].forEach((side) => {
      if (isMax) {
        // Polished stainless-steel dual telescoping arm + anodized rounded-rectangle earcups
        const stem = addMesh(new THREE.CylinderGeometry(0.056, 0.056, 0.62, 22), chromeMat);
        stem.position.set(side * 0.96, -0.02, 0);
        const cup = addMesh(makeRoundedSlab(0.24, 0.96, 0.78, 0.28, 0.065), bodyMat);
        cup.position.set(side * 0.94, -0.48, 0);
        const pad = addMesh(makeRoundedSlab(0.18, 0.86, 0.68, 0.24, 0.05), rubberMat);
        pad.position.set(side * 0.76, -0.48, 0);
        if (side === 1) {
          addMesh(new THREE.CylinderGeometry(0.072, 0.072, 0.09, 28), knurledChromeMat).position.set(0.96, -0.02, 0.20);
          addMesh(new THREE.BoxGeometry(0.04, 0.024, 0.13), chromeMat).position.set(0.96, -0.04, -0.14);
        }
      } else if (isBose) {
        // Angled brushed-metal yoke fork + compact sculpted elliptical earcup with bronze/silver accent ring
        const yokeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.96, 0.18, 0),
          new THREE.Vector3(side * 1.03, -0.16, 0),
          new THREE.Vector3(side * 0.98, -0.44, 0),
        ]);
        addMesh(new THREE.TubeGeometry(yokeCurve, 18, 0.042, 14, false), brushedSilverMat);
        const cup = addMesh(new THREE.CylinderGeometry(0.36, 0.42, 0.24, 40), bodyMat);
        cup.rotation.z = Math.PI / 2;
        cup.scale.set(1, 1, 1.24);
        cup.position.set(side * 0.92, -0.48, 0);
        const trim = addMesh(new THREE.TorusGeometry(0.34, 0.016, 12, 36), brushedSilverMat);
        trim.rotation.y = Math.PI / 2;
        trim.scale.set(1.22, 1, 1);
        trim.position.set(side * 1.04, -0.48, 0);
        const pad = addMesh(new THREE.TorusGeometry(0.34, 0.125, 20, 40), rubberMat);
        pad.rotation.y = Math.PI / 2;
        pad.scale.set(1.22, 1, 1);
        pad.position.set(side * 0.76, -0.48, 0);
        addBrandDecal('bose', side * 1.055, -0.48, 0, 0.30, 0.095, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#E5E7EB',
        });
      } else if (isMomentum) {
        // Sennheiser Momentum 4 flat clean outer earcup + exposed metallic track slider
        addMesh(new THREE.BoxGeometry(0.052, 0.62, 0.075), brushedSilverMat).position.set(side * 0.96, -0.02, 0);
        const cup = addMesh(new THREE.CylinderGeometry(0.41, 0.44, 0.22, 42), bodyMat);
        cup.rotation.z = Math.PI / 2;
        cup.scale.set(1, 1, 1.22);
        cup.position.set(side * 0.94, -0.46, 0);
        const pad = addMesh(new THREE.TorusGeometry(0.36, 0.14, 20, 40), rubberMat);
        pad.rotation.y = Math.PI / 2;
        pad.scale.set(1.2, 1, 1);
        pad.position.set(side * 0.76, -0.46, 0);
        addBrandDecal('sennheiser', side * 1.06, -0.46, 0, 0.42, 0.11, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#D4DAE4',
        });
      } else {
        // Sony WH-1000XM5 (stepless slim cylinder hinge + smooth tapered cup) vs Beats Studio Pro (bold circular medallion)
        const stem = addMesh(
          new THREE.CylinderGeometry(isXm5 ? 0.036 : 0.054, isXm5 ? 0.042 : 0.058, 0.56, 20),
          isXm5 ? bodyMat : brushedSilverMat
        );
        stem.position.set(side * 0.97, -0.02, 0);
        const cup = addMesh(
          new THREE.CylinderGeometry(isBeats ? 0.36 : 0.38, isBeats ? 0.39 : 0.45, 0.22, 40),
          bodyMat
        );
        cup.rotation.z = Math.PI / 2;
        cup.scale.set(1, 1, isBeats ? 1.04 : 1.24);
        cup.position.set(side * 0.94, -0.46, 0);
        const pad = addMesh(new THREE.TorusGeometry(isBeats ? 0.33 : 0.36, 0.135, 20, 40), rubberMat);
        pad.rotation.y = Math.PI / 2;
        pad.scale.set(isBeats ? 1.02 : 1.22, 1, 1);
        pad.position.set(side * 0.77, -0.46, 0);
        if (isBeats) {
          const disc = addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 32), brushedSilverMat);
          disc.rotation.z = Math.PI / 2;
          disc.position.set(side * 1.06, -0.46, 0);
          addBrandDecal('beats', side * 1.08, -0.46, 0, 0.30, 0.30, {
            rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
            color: '#1A1C22',
          });
        } else {
          addBrandDecal('sony', side * 1.01, 0.0, 0.04, 0.28, 0.085, {
            rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
            color: '#C8D0DC',
          });
        }
      }
      // Dual ANC feedforward mic grille + bottom USB-C charging port, 3.5mm jack & power button
      const ancMic = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 20), chromeMat);
      ancMic.rotation.z = Math.PI / 2;
      ancMic.position.set(side * 1.045, -0.26, 0.12);
      if (side === 1) {
        addUsbCPort(0.93, -0.84, 0.04, Math.PI / 2, 0, Math.PI / 2, 0.72);
      } else {
        const aux = addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.026, 16), chromeMat);
        aux.position.set(-0.93, -0.84, 0.04);
      }
      // Subtle recessed inner acoustic driver scrim mesh plate
      const innerPlate = addMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 32), darkMetalMat);
      innerPlate.rotation.z = Math.PI / 2;
      innerPlate.scale.set(1, 1, 1.18);
      innerPlate.position.set(side * 0.72, -0.46, 0);
    });
  } else if (id.includes('marshall')) {
    // Marshall Stanmore III — grained leatherette cabinet, brass piping frame, woven fret grille & knurled brass knobs
    defaultCameraPos = new THREE.Vector3(2.2, 0.92, 3.35);
    addMesh(makeRoundedSlab(2.40, 1.40, 1.04, 0.075, 0.026), leatherMat);

    // Front recessed woven gold-salt-and-pepper fret cloth grille + raised brass piping border
    const grilleGroup = new THREE.Group();
    const meshTex = trackTex(makeSpeakerMeshTexture(maxAniso, true));
    addMesh(
      makeRoundedSlab(2.20, 1.12, 0.055, 0.042, 0.01),
      trackMat(new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.74 })),
      grilleGroup
    ).position.set(0, 0.06, 0.515);
    // Brass piping perimeter strips
    addMesh(new THREE.BoxGeometry(2.26, 0.032, 0.042), brassMat, grilleGroup).position.set(0, 0.635, 0.525);
    addMesh(new THREE.BoxGeometry(2.26, 0.032, 0.042), brassMat, grilleGroup).position.set(0, -0.505, 0.525);
    addMesh(new THREE.BoxGeometry(0.032, 1.17, 0.042), brassMat, grilleGroup).position.set(-1.115, 0.065, 0.525);
    addMesh(new THREE.BoxGeometry(0.032, 1.17, 0.042), brassMat, grilleGroup).position.set(1.115, 0.065, 0.525);
    addMesh(makeRoundedSlab(2.22, 0.09, 0.035, 0.018, 0.006), brassMat, grilleGroup).position.set(0, -0.57, 0.52);
    addBrandDecal('marshall', 0, 0.08, 0.558, 0.96, 0.29, { opacity: 1, parent: grilleGroup });
    group.add(grilleGroup);
    registerExplode(grilleGroup, 0, 0, 0.36);

    // Top brushed-brass control plate + 3 knurled rotary knobs with indicator dots + AUX + power toggle
    addMesh(makeRoundedSlab(1.56, 0.028, 0.30, 0.02, 0.004), brassMat).position.set(0, 0.70, 0.24);
    [-0.36, 0, 0.36].forEach((kx) => {
      addMesh(new THREE.CylinderGeometry(0.084, 0.09, 0.115, 32), knurledBrassMat).position.set(kx, 0.76, 0.24);
      addMesh(new THREE.BoxGeometry(0.012, 0.012, 0.045), darkMetalMat).position.set(kx, 0.822, 0.27);
    });
    // Recessed 3.5mm gold AUX jack + source LEDs + iconic brass power toggle switch
    const auxJack = addMesh(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 18), darkMetalMat);
    auxJack.position.set(-0.66, 0.715, 0.24);
    const toggle = addMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.11, 16), brassMat);
    toggle.position.set(0.64, 0.75, 0.24);
    toggle.rotation.x = 0.25;
    addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 14), redAccentMat).position.set(0.52, 0.716, 0.24);

    // Rear recessed bass-reflex port slot + AC power inlet + rubberized feet
    addMesh(makeRoundedSlab(1.12, 0.24, 0.04, 0.08, 0.01), darkMetalMat).position.set(0, 0.22, -0.52);
    addMesh(makeRoundedSlab(0.96, 0.14, 0.048, 0.05, 0.006), trackMat(new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.92 }))).position.set(0, 0.22, -0.522);
    addMesh(makeRoundedSlab(0.24, 0.14, 0.025, 0.03, 0.005), rubberMat).position.set(0, -0.44, -0.522);
    [-0.95, 0.95].forEach((fx) => {
      [-0.34, 0.34].forEach((fz) => {
        addMesh(new THREE.CylinderGeometry(0.092, 0.098, 0.068, 20), rubberMat).position.set(fx, -0.72, fz);
      });
    });
  } else if (id.includes('speaker')) {
    const isBoombox = id.includes('boombox');
    defaultCameraPos = new THREE.Vector3(2.3, 0.85, 3.45);
    const meshTex = trackTex(makeSpeakerMeshTexture(maxAniso));
    const weaveMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(initialColorHex),
        map: meshTex,
        roughness: 0.76,
        sheen: 0.68,
        sheenRoughness: 0.68,
      })
    );
    primaryMaterials.push(weaveMat);

    const cylRadius = isBoombox ? 0.64 : 0.56;
    const cylLen = isBoombox ? 2.54 : 2.26;
    // Slight barrel curvature via LatheGeometry (authentic JBL Charge 5 / Boombox 3 silhouette!)
    const lathePts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const y = (t - 0.5) * cylLen;
      const bulge = Math.sin(t * Math.PI);
      const r = cylRadius * (0.86 + 0.14 * Math.pow(bulge, 0.45));
      lathePts.push(new THREE.Vector2(r, y));
    }
    const barrelGeo = new THREE.LatheGeometry(lathePts, 48);
    barrelGeo.rotateZ(Math.PI / 2);
    addMesh(barrelGeo, weaveMat);

    // Authentic orange/white raised JBL front badge + battery LED bar below
    addBrandDecal('jbl', 0, 0.04, cylRadius + 0.008, isBoombox ? 0.90 : 0.74, isBoombox ? 0.30 : 0.25, {
      opacity: 1,
    });
    const ledBar = addMesh(makeRoundedSlab(0.32, 0.022, 0.02, 0.01, 0.003), matteWhiteMat);
    ledBar.position.set(0, -cylRadius * 0.56, cylRadius * 0.85);

    // Top tactile button strip (Power, Bluetooth, Play, +/-, PartyBoost)
    [-0.44, -0.26, -0.08, 0.10, 0.28, 0.46].forEach((bx, bi) => {
      const btn = addMesh(new THREE.CylinderGeometry(bi === 0 ? 0.048 : 0.036, bi === 0 ? 0.052 : 0.04, 0.024, 18), bi === 0 ? matteWhiteMat : darkMetalMat);
      btn.position.set(bx, cylRadius - 0.01, 0.10);
    });

    // Rear rubberized port flap + USB-C port underneath
    addMesh(makeRoundedSlab(0.46, 0.14, 0.04, 0.05, 0.01), rubberMat).position.set(0, -0.24, -cylRadius * 0.92);
    addUsbCPort(0, -0.24, -cylRadius * 0.95, 0, Math.PI, 0, 0.75);

    // Dual passive bass radiators with protective bumper ribs & orange excursion rims
    [-1, 1].forEach((dir) => {
      const ex = dir * (cylLen / 2 + 0.01);
      const radGroup = new THREE.Group();
      const collar = addMesh(new THREE.TorusGeometry(cylRadius * 0.86, 0.048, 16, 40), rubberMat, radGroup);
      collar.rotation.y = Math.PI / 2;
      collar.position.x = ex - dir * 0.02;
      const dish = addMesh(new THREE.CylinderGeometry(cylRadius * 0.72, cylRadius * 0.78, 0.075, 36), darkMetalMat, radGroup);
      dish.rotation.z = Math.PI / 2;
      dish.position.x = ex;
      const ring = addMesh(new THREE.TorusGeometry(cylRadius * 0.66, 0.026, 16, 40), orangeAccentMat, radGroup);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = ex + dir * 0.044;
      // Rubber bumper guard fins (3 protective ribs around each passive radiator)
      for (let bi = 0; bi < 3; bi++) {
        const ang = (bi / 3) * Math.PI * 2 + Math.PI / 6;
        const rib = addMesh(makeRoundedSlab(0.11, 0.068, 0.055, 0.02, 0.008), rubberMat, radGroup);
        rib.position.set(ex + dir * 0.02, Math.sin(ang) * (cylRadius * 0.84), Math.cos(ang) * (cylRadius * 0.84));
        rib.rotation.x = -ang;
      }
      group.add(radGroup);
      registerExplode(radGroup, dir * 0.34, 0, 0);
    });

    if (isBoombox) {
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.82, 0.50, 0),
        new THREE.Vector3(-0.64, 1.04, 0),
        new THREE.Vector3(0, 1.14, 0),
        new THREE.Vector3(0.64, 1.04, 0),
        new THREE.Vector3(0.82, 0.50, 0),
      ]);
      addMesh(new THREE.TubeGeometry(handleCurve, 32, 0.076, 18, false), brushedSilverMat);
      addMesh(makeRoundedSlab(1.02, 0.065, 0.12, 0.03, 0.01), orangeAccentMat).position.set(0, 1.06, 0);
    }
    // Signature diagonal ribbed JBL Charge rubber base foot
    addMesh(makeRoundedSlab(1.24, 0.09, 0.48, 0.045, 0.018), rubberMat).position.set(0, -cylRadius + 0.02, 0);
  } else if (id.includes('mic')) {
    // Shure SM7B — gunmetal studio barrel, porous foam dome windscreen, rear XLR/switches & yoke thumbscrews
    defaultCameraPos = new THREE.Vector3(2.25, 0.85, 3.15);
    const barrel = addMesh(new THREE.CylinderGeometry(0.32, 0.32, 1.48, 40), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.06;

    // Textured dark acoustic foam windscreen + rounded dome endcap + chrome retention collar
    const foamGroup = new THREE.Group();
    const foam = addMesh(new THREE.CylinderGeometry(0.33, 0.33, 0.56, 40), leatherMat, foamGroup);
    foam.rotation.x = Math.PI / 2;
    foam.position.z = 0.72;
    const foamDome = addMesh(new THREE.SphereGeometry(0.33, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), leatherMat, foamGroup);
    foamDome.rotation.x = Math.PI / 2;
    foamDome.position.z = 1.0;
    addMesh(new THREE.TorusGeometry(0.328, 0.026, 16, 40), chromeMat, foamGroup).position.z = 0.44;
    group.add(foamGroup);
    registerExplode(foamGroup, 0, 0, 0.42);

    // Rear EQ dip switch plate (Bass Rolloff / Mid Boost) + recessed 3-pin XLR jack
    addMesh(makeRoundedSlab(0.42, 0.38, 0.026, 0.05, 0.008), brushedSilverMat).position.set(0, 0, -0.802);
    [-0.08, 0.08].forEach((sx) => {
      addMesh(new THREE.BoxGeometry(0.055, 0.12, 0.028), rubberMat).position.set(sx, 0.04, -0.808);
    });
    const xlrRing = addMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.04, 24), darkMetalMat);
    xlrRing.rotation.x = Math.PI / 2;
    xlrRing.position.set(0, -0.26, -0.78);
    [
      [-0.03, -0.24],
      [0.03, -0.24],
      [0, -0.29],
    ].forEach(([px, py]) => {
      const pin = addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 12), chromeMat);
      pin.rotation.x = Math.PI / 2;
      pin.position.set(px, py, -0.80);
    });

    // Crisp white SHURE side wordmarks + brass-trimmed yoke thumbscrew knobs on both sides
    [1, -1].forEach((side) => {
      addBrandDecal('shure', side * 0.325, 0.02, -0.20, 0.52, 0.15, {
        rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
        color: '#E5E7EB',
      });
      const knob = addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 28), knurledChromeMat);
      knob.rotation.z = Math.PI / 2;
      knob.position.set(side * 0.49, 0, 0);
    });
    const yoke = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 0, 0),
      new THREE.Vector3(-0.46, -0.62, 0),
      new THREE.Vector3(0, -0.82, 0),
      new THREE.Vector3(0.46, -0.62, 0),
      new THREE.Vector3(0.44, 0, 0),
    ]);
    addMesh(new THREE.TubeGeometry(yoke, 32, 0.048, 16, false), chromeMat);
    // Threaded brass swivel collar + boom arm mount stem
    addMesh(new THREE.CylinderGeometry(0.098, 0.105, 0.12, 24), brassMat).position.y = -0.86;
    addMesh(new THREE.CylinderGeometry(0.092, 0.115, 0.38, 24), darkMetalMat).position.y = -1.08;

  /* ------------------------------------------------------------------------ */
  /* 5. WEARABLES, TABLETS & VR (9 exact official hardware builds)            */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('apple-watch')) {
    const isUltra = id.includes('ultra');
    defaultCameraPos = new THREE.Vector3(1.95, 0.82, 3.05);
    const bodyW = isUltra ? 1.24 : 1.18;
    const bodyH = isUltra ? 1.46 : 1.38;
    const bodyD = isUltra ? 0.36 : 0.19;
    addMesh(makeRoundedSlab(bodyW, bodyH, bodyD, isUltra ? 0.28 : 0.34, isUltra ? 0.05 : 0.058), bodyMat);
    if (isUltra) {
      addMesh(makeRoundedSlab(1.14, 1.36, 0.06, 0.24, 0.018), chromeMat).position.z = 0.18;
    }

    const screenGroup = new THREE.Group();
    const disp = addOffDisplay(isUltra ? 0.96 : 1.02, isUltra ? 1.16 : 1.20, isUltra ? 0.214 : 0.10, {
      bezelPad: isUltra ? 0.06 : 0.04,
      parent: screenGroup,
    });
    void disp;
    group.add(screenGroup);
    registerExplode(screenGroup, 0, 0, 0.28);

    // Side speaker slots, mic pinhole & tactile Side Button
    for (let i = 0; i < (isUltra ? 3 : 2); i++) {
      addMesh(new THREE.BoxGeometry(0.022, 0.22, 0.042), darkMetalMat).position.set(
        -bodyW / 2 - 0.004,
        isUltra ? 0.34 - i * 0.12 : 0.08 - i * 0.16,
        0
      );
    }
    if (isUltra) {
      addMesh(makeRoundedSlab(0.18, 0.82, 0.24, 0.07, 0.025), bodyMat).position.set(0.63, 0.02, 0);
      addMesh(makeRoundedSlab(0.065, 0.30, 0.115, 0.02, 0.005), orangeAccentMat).position.set(-0.635, -0.02, 0);
    }
    const crown = addMesh(new THREE.CylinderGeometry(isUltra ? 0.115 : 0.082, isUltra ? 0.115 : 0.082, 0.14, 32), knurledChromeMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(isUltra ? 0.72 : 0.62, 0.24, 0);
    const crownCap = addMesh(new THREE.TorusGeometry(isUltra ? 0.07 : 0.05, 0.01, 10, 24), isUltra ? orangeAccentMat : redAccentMat);
    crownCap.rotation.y = Math.PI / 2;
    crownCap.position.set(isUltra ? 0.79 : 0.692, 0.24, 0);
    addMesh(makeRoundedSlab(0.04, 0.28, 0.085, 0.018, 0.006), bodyMat).position.set(isUltra ? 0.71 : 0.59, -0.22, 0);

    // Sculpted rear ceramic/sapphire optical heart-rate sensor bump + LED ring cluster
    const sensorGroup = new THREE.Group();
    const sensorBase = addMesh(new THREE.CylinderGeometry(0.42, 0.46, 0.055, 36), offGlassMat, sensorGroup);
    sensorBase.rotation.x = Math.PI / 2;
    sensorBase.position.z = -bodyD / 2 - 0.024;
    const sensorRing = addMesh(new THREE.TorusGeometry(0.32, 0.018, 12, 36), brushedSilverMat, sensorGroup);
    sensorRing.position.z = -bodyD / 2 - 0.05;
    for (let li = 0; li < 4; li++) {
      const a = (li / 4) * Math.PI * 2 + Math.PI / 4;
      const led = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 14), li % 2 === 0 ? greenGlowMat : darkMetalMat, sensorGroup);
      led.rotation.x = Math.PI / 2;
      led.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, -bodyD / 2 - 0.052);
    }
    group.add(sensorGroup);
    registerExplode(sensorGroup, 0, 0, -0.26);

    // Strap lugs + ridged sport/Alpine band + metal pin buckle
    [1, -1].forEach((dir) => {
      addMesh(makeRoundedSlab(0.86, 0.09, 0.12, 0.03, 0.01), chromeMat).position.set(0, dir * (bodyH / 2 + 0.01), -0.02);
      const strap = addMesh(makeRoundedSlab(0.86, 0.96, isUltra ? 0.13 : 0.095, 0.12, 0.022), rubberMat);
      strap.position.set(0, dir * 1.05, -0.11);
      strap.rotation.x = dir * 0.28;
      // Strap adjustment pinholes / loops
      for (let hi = 0; hi < 4; hi++) {
        const hole = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12), darkMetalMat);
        hole.rotation.x = Math.PI / 2 + dir * 0.28;
        hole.position.set(0, dir * (0.94 + hi * 0.16), -0.09 - hi * 0.045);
      }
      if (dir === 1) {
        addMesh(makeRoundedSlab(0.92, 0.16, 0.14, 0.03, 0.01), brushedSilverMat).position.set(0, 1.48, -0.23);
      }
    });
  } else if (id.includes('watch') || id.includes('fenix')) {
    const isGarmin = id.includes('fenix');
    const isPixelWatch = id.includes('pixel-watch');
    const isUltra = id.includes('ultra');
    defaultCameraPos = new THREE.Vector3(1.95, 0.82, 3.1);
    const bodyD = isGarmin ? 0.38 : isUltra ? 0.32 : isPixelWatch ? 0.26 : 0.24;

    if (isPixelWatch) {
      // Google Pixel Watch 3 — domed pebble crystal glass with NO flat bezel ring
      const body = addMesh(new THREE.CylinderGeometry(0.62, 0.66, bodyD, 48), bodyMat);
      body.rotation.x = Math.PI / 2;
      const dome = addMesh(new THREE.SphereGeometry(0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), offGlassMat);
      dome.rotation.x = Math.PI / 2;
      dome.scale.set(1, 0.36, 1);
      dome.position.z = 0.04;
      registerExplode(dome, 0, 0, 0.26);
    } else if (isGarmin || !isUltra) {
      const casing = addMesh(new THREE.CylinderGeometry(isGarmin ? 0.72 : 0.66, isGarmin ? 0.72 : 0.66, bodyD, 48), bodyMat);
      casing.rotation.x = Math.PI / 2;
      const bezel = addMesh(new THREE.TorusGeometry(isGarmin ? 0.60 : 0.54, isGarmin ? 0.08 : 0.042, 16, 48), brushedSilverMat);
      bezel.position.z = isGarmin ? 0.20 : 0.135;
      const face = addMesh(new THREE.CircleGeometry(isGarmin ? 0.54 : 0.51, 48), offGlassMat);
      face.position.z = isGarmin ? 0.215 : 0.145;
      registerExplode(bezel, 0, 0, 0.22);
      registerExplode(face, 0, 0, 0.32);
    } else {
      // Samsung Galaxy Watch Ultra — cushion-square titanium chassis + circular dial + raised compass bezel
      addMesh(makeRoundedSlab(1.36, 1.36, bodyD, 0.42, 0.06), bodyMat);
      const bezel = addMesh(new THREE.TorusGeometry(0.56, 0.062, 16, 48), brushedSilverMat);
      bezel.position.z = 0.175;
      const face = addMesh(new THREE.CircleGeometry(0.52, 48), offGlassMat);
      face.position.z = 0.185;
      registerExplode(bezel, 0, 0, 0.22);
      registerExplode(face, 0, 0, 0.32);
    }

    // Rear ceramic optical sensor dome + charging contact pins
    const rearBump = addMesh(new THREE.CylinderGeometry(0.38, 0.44, 0.05, 32), offGlassMat);
    rearBump.rotation.x = Math.PI / 2;
    rearBump.position.z = -bodyD / 2 - 0.022;
    const hrRing = addMesh(new THREE.TorusGeometry(0.26, 0.015, 10, 28), greenGlowMat);
    hrRing.position.z = -bodyD / 2 - 0.048;
    registerExplode(rearBump, 0, 0, -0.24);
    registerExplode(hrRing, 0, 0, -0.24);

    if (isGarmin) {
      // Garmin fēnix 8 visible 6 hex bezel screws + 5-button rugged guard layout
      for (let si = 0; si < 6; si++) {
        const ang = (si / 6) * Math.PI * 2 + Math.PI / 6;
        const screw = addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6), chromeMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(Math.cos(ang) * 0.61, Math.sin(ang) * 0.61, 0.245);
      }
      addBrandDecal('garmin', 0, -0.82, -0.02, 0.44, 0.13, { rotX: -0.28, color: '#8A96AD' });
      [-0.76, 0.76].forEach((sx, si) => {
        const ys = si === 0 ? [-0.28, 0, 0.28] : [-0.22, 0.24];
        ys.forEach((by, bi) => {
          const btn = addMesh(
            new THREE.CylinderGeometry(0.055, 0.06, 0.1, 16),
            si === 1 && bi === 1 ? orangeAccentMat : knurledChromeMat
          );
          btn.rotation.z = Math.PI / 2;
          btn.position.set(sx, by, 0);
        });
      });
    } else if (isUltra) {
      const qBtn = addMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.13, 22), orangeAccentMat);
      qBtn.rotation.z = Math.PI / 2;
      qBtn.position.set(0.72, 0, 0);
      [-0.24, 0.24].forEach((by) => {
        addMesh(makeRoundedSlab(0.06, 0.20, 0.09, 0.02, 0.006), bodyMat).position.set(0.70, by, 0);
      });
    } else {
      const crown = addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 24), knurledChromeMat);
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0.68, 0.05, 0);
      addMesh(makeRoundedSlab(0.04, 0.18, 0.08, 0.015, 0.005), bodyMat).position.set(0.66, -0.22, 0);
    }

    // Machined lugs + ridged straps + metal buckle pin
    [1, -1].forEach((dir) => {
      [-0.36, 0.36].forEach((lx) => {
        addMesh(makeRoundedSlab(0.14, 0.24, 0.16, 0.03, 0.01), bodyMat).position.set(lx, dir * 0.68, -0.02);
      });
      const strap = addMesh(makeRoundedSlab(isPixelWatch ? 0.70 : 0.84, 0.94, 0.115, 0.12, 0.024), rubberMat);
      strap.position.set(0, dir * 1.04, -0.105);
      strap.rotation.x = dir * 0.28;
      if (dir === 1) {
        addMesh(makeRoundedSlab(isPixelWatch ? 0.78 : 0.90, 0.14, 0.14, 0.03, 0.01), brushedSilverMat).position.set(0, 1.46, -0.22);
      }
    });
  } else if (id.includes('vision') || id.includes('quest')) {
    const isVision = id.includes('vision');
    defaultCameraPos = new THREE.Vector3(2.35, 0.85, 3.35);

    if (isVision) {
      // Apple Vision Pro — sculpted curved laminated 3D glass visor, aluminum frame, Light Seal & Solo Knit Band!
      const visorGroup = new THREE.Group();
      const visorGlass = addMesh(makeRoundedSlab(2.04, 0.94, 0.34, 0.44, 0.095), offGlassMat, visorGroup);
      visorGlass.position.z = 0.26;
      const aluFrame = addMesh(makeRoundedSlab(2.08, 0.96, 0.26, 0.44, 0.06), brushedSilverMat, visorGroup);
      aluFrame.position.z = 0.08;
      // Top sculpted Digital Crown & spatial capture button
      const crown = addMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.075, 28), knurledChromeMat, visorGroup);
      crown.position.set(0.68, 0.50, 0.08);
      const capBtn = addMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.065, 24), brushedSilverMat, visorGroup);
      capBtn.position.set(-0.68, 0.49, 0.08);
      group.add(visorGroup);
      registerExplode(visorGroup, 0, 0, 0.32);

      // Knitted fabric Light Seal cushion & magnetic lens interior wells
      const sealMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.90, metalness: 0.02 }));
      const seal = addMesh(makeRoundedSlab(1.94, 0.84, 0.36, 0.38, 0.075), sealMat);
      seal.position.z = -0.14;
      [-0.44, 0.44].forEach((ox) => {
        const lens = addMesh(new THREE.CylinderGeometry(0.24, 0.22, 0.04, 32), opticMatBlue);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(ox, 0, -0.26);
      });

      // Curved brushed-white Audio Straps + integrated dual-driver speaker pods + ribbed Solo Knit Band
      [-1, 1].forEach((side) => {
        const arm = addMesh(makeRoundedSlab(0.14, 0.22, 0.84, 0.055, 0.015), matteWhiteMat);
        arm.position.set(side * 1.02, 0.02, -0.34);
        arm.rotation.y = side * 0.14;
        const pod = addMesh(makeRoundedSlab(0.10, 0.12, 0.32, 0.04, 0.01), brushedSilverMat);
        pod.position.set(side * 1.08, -0.02, -0.44);
      });
      const knitCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.96, 0.02, -0.74),
        new THREE.Vector3(-0.84, 0.02, -1.28),
        new THREE.Vector3(0, 0.04, -1.48),
        new THREE.Vector3(0.84, 0.02, -1.28),
        new THREE.Vector3(0.96, 0.02, -0.74),
      ]);
      const knitMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa2b2, map: trackTex(makeMeshCanopyTexture(maxAniso)), roughness: 0.85 }));
      addMesh(new THREE.TubeGeometry(knitCurve, 36, 0.16, 18, false), knitMat);
      const fitDial = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.075, 24), knurledChromeMat);
      fitDial.rotation.z = Math.PI / 2;
      fitDial.position.set(0.98, 0.02, -0.82);
    } else {
      // Meta Quest 3 — compact matte white curved faceplate, 3 glossy pill sensor cameras & Y-forked soft strap
      const faceplate = addMesh(makeRoundedSlab(1.94, 0.88, 0.46, 0.36, 0.085), matteWhiteMat);
      faceplate.position.z = 0.16;
      registerExplode(faceplate, 0, 0, 0.28);

      // Signature 3 glossy black vertical pill passthrough camera housings
      [-0.58, 0, 0.58].forEach((px, pi) => {
        addMesh(makeRoundedSlab(0.24, 0.46, 0.065, 0.11, 0.018), offGlassMat).position.set(px, -0.02, 0.40);
        const topLens = addMesh(new THREE.CylinderGeometry(0.058, 0.058, 0.024, 22), opticMatBlue);
        topLens.rotation.x = Math.PI / 2;
        topLens.position.set(px, 0.10, 0.435);
        const botLens = addMesh(new THREE.CylinderGeometry(pi === 1 ? 0.048 : 0.042, pi === 1 ? 0.048 : 0.042, 0.024, 20), opticMatPurple);
        botLens.rotation.x = Math.PI / 2;
        botLens.position.set(px, -0.10, 0.435);
      });
      addBrandDecal('meta', 0, 0.30, 0.398, 0.18, 0.18, { color: '#3B4254' });

      // Contoured dark facial interface cushion + twin pancake lenses inside
      addMesh(makeRoundedSlab(1.88, 0.82, 0.34, 0.32, 0.07), rubberMat).position.z = -0.16;
      [-0.42, 0.42].forEach((ox) => {
        const pancake = addMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 32), opticMatBlue);
        pancake.rotation.x = Math.PI / 2;
        pancake.position.set(ox, 0, -0.28);
      });
      // Underside IPD adjustment wheel & side USB-C charging arm port
      const ipd = addMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 20), knurledDarkMat);
      ipd.position.set(-0.42, -0.45, 0.02);

      // Soft gray Y-forked fabric headstrap + overhead crown strap + rigid side arms
      [-1, 1].forEach((side) => {
        const arm = addMesh(makeRoundedSlab(0.11, 0.16, 0.72, 0.04, 0.012), matteWhiteMat);
        arm.position.set(side * 0.99, 0.0, -0.28);
        if (side === -1) addUsbCPort(-1.05, 0.0, -0.34, 0, -Math.PI / 2, 0, 0.75);
      });
      const strapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbac1ce, roughness: 0.88 }));
      const backStrap = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.96, 0.0, -0.62),
        new THREE.Vector3(-0.88, 0.0, -1.24),
        new THREE.Vector3(0, 0.0, -1.46),
        new THREE.Vector3(0.88, 0.0, -1.24),
        new THREE.Vector3(0.96, 0.0, -0.62),
      ]);
      addMesh(new THREE.TubeGeometry(backStrap, 32, 0.095, 14, false), strapMat);
      const topStrap = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.44, 0.06),
        new THREE.Vector3(0, 0.62, -0.70),
        new THREE.Vector3(0, 0.02, -1.44),
      ]);
      addMesh(new THREE.TubeGeometry(topStrap, 24, 0.075, 12, false), strapMat);
    }
  } else if (id.includes('slate') || id.includes('tab-') || id.includes('ipad')) {
    defaultCameraPos = new THREE.Vector3(2.0, 0.85, 3.55);
    const isUltraTab = id.includes('s10-ultra');
    const tabW = isUltraTab ? 2.58 : 1.92;
    const tabH = isUltraTab ? 1.72 : 2.56;
    const tabD = isUltraTab ? 0.058 : 0.064;
    addMesh(makeRoundedSlab(tabW, tabH, tabD, 0.14, 0.014), bodyMat);

    const screenGroup = new THREE.Group();
    addOffDisplay(tabW - 0.14, tabH - 0.14, tabD / 2 + 0.004, {
      bezelPad: 0.08,
      cutout: isUltraTab ? 'notch' : 'dot',
      parent: screenGroup,
    });
    group.add(screenGroup);
    registerExplode(screenGroup, 0, 0, 0.30);

    // Quad speaker pinhole strips along top & bottom edges + USB-C port
    [-1, 1].forEach((ey) => {
      [-tabW * 0.34, tabW * 0.34].forEach((gx) => {
        for (let i = 0; i < 6; i++) {
          const dot = addMesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 10), rubberMat);
          dot.position.set(gx + (i - 2.5) * 0.042, ey * (tabH / 2 + 0.002), 0);
        }
      });
    });
    addUsbCPort(0, -tabH / 2 - 0.002, 0, Math.PI / 2, 0, 0, 1.0);
    // Side power & volume rockers
    addMesh(new THREE.BoxGeometry(0.022, 0.18, 0.032), bodyMat).position.set(tabW / 2 + 0.006, tabH * 0.32, 0);
    addMesh(new THREE.BoxGeometry(0.022, 0.16, 0.032), bodyMat).position.set(tabW / 2 + 0.006, tabH * 0.20, 0);

    // Subtle antenna break lines & official rear brand logo + Smart Connector 3-pin dots
    addBrandDecal(isUltraTab ? 'samsung' : 'apple', 0, 0, -tabD / 2 - 0.004, isUltraTab ? 0.68 : 0.38, isUltraTab ? 0.2 : 0.38, {
      rotY: Math.PI,
    });
    if (!isUltraTab) {
      [-0.14, 0, 0.14].forEach((cx) => {
        const pin = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 14), brushedSilverMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(cx, -tabH / 2 + 0.22, -tabD / 2 - 0.003);
      });
      // iPad Pro M4 square camera plateau + dual lenses + LiDAR + flash
      addMesh(makeRoundedSlab(0.36, 0.36, 0.034, 0.08, 0.009), darkMetalMat).position.set(-tabW / 2 + 0.30, tabH / 2 - 0.30, -tabD / 2 - 0.014);
      addCameraLens(-tabW / 2 + 0.22, tabH / 2 - 0.22, -tabD / 2 - 0.022, 0.068, 0.024, false);
      addCameraLens(-tabW / 2 + 0.22, tabH / 2 - 0.38, -tabD / 2 - 0.022, 0.056, 0.02, true);
      const flash = addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 16), flashMat);
      flash.rotation.x = Math.PI / 2;
      flash.position.set(-tabW / 2 + 0.38, tabH / 2 - 0.22, -tabD / 2 - 0.028);
      const lidar = addMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 16), rubberMat);
      lidar.rotation.x = Math.PI / 2;
      lidar.position.set(-tabW / 2 + 0.38, tabH / 2 - 0.38, -tabD / 2 - 0.028);
    } else {
      // Galaxy Tab S10 Ultra vertical dual camera rings + magnetic S Pen strip
      addCameraLens(-tabW / 2 + 0.26, tabH / 2 - 0.22, -tabD / 2 - 0.006, 0.064, 0.028, false, true);
      addCameraLens(-tabW / 2 + 0.26, tabH / 2 - 0.42, -tabD / 2 - 0.006, 0.064, 0.028, true, true);
      addMesh(makeRoundedSlab(0.14, 1.05, 0.01, 0.06, 0.003), offGlassMat).position.set(-tabW / 2 + 0.26, tabH / 2 - 0.72, -tabD / 2 - 0.005);
    }

    // Magnetic Apple Pencil Pro / S Pen with tapered cone nib & metallic collar
    const penGroup = new THREE.Group();
    addMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.72, 22), isUltraTab ? darkMetalMat : matteWhiteMat, penGroup);
    const nibCollar = addMesh(new THREE.CylinderGeometry(0.04, 0.022, 0.14, 22), chromeMat, penGroup);
    nibCollar.position.y = 0.93;
    const nibTip = addMesh(new THREE.ConeGeometry(0.02, 0.09, 18), rubberMat, penGroup);
    nibTip.position.y = 1.045;
    if (isUltraTab) {
      penGroup.rotation.z = Math.PI / 2;
      penGroup.position.set(0, tabH / 2 + 0.075, 0.01);
    } else {
      penGroup.position.set(tabW / 2 + 0.068, 0, 0.01);
    }
    group.add(penGroup);
    registerExplode(penGroup, isUltraTab ? 0 : 0.26, isUltraTab ? 0.24 : 0, 0);

  /* ------------------------------------------------------------------------ */
  /* 6. CREATOR GEAR (7 exact official camera/drone/gimbal designs)           */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('drone')) {
    // DJI Mini 4 Pro — aerodynamic fuselage, 4 brushless motors, folding arm knuckles, omnidirectional fisheye sensors & 3-axis gimbal
    defaultCameraPos = new THREE.Vector3(2.48, 1.48, 3.12);
    const djiShellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd4d8e0,
        metalness: 0.08,
        roughness: 0.44,
        roughnessMap: frostedRough,
        clearcoat: 0.16,
        clearcoatRoughness: 0.46,
      })
    );

    // Tapered aerodynamic main fuselage + detachable upper canopy shell
    const hull = addMesh(makeRoundedSlab(0.68, 0.34, 1.50, 0.18, 0.075), djiShellMat);
    hull.position.set(0, 0, 0);
    const topCanopy = addMesh(makeRoundedSlab(0.56, 0.12, 1.18, 0.14, 0.035), djiShellMat);
    topCanopy.position.set(0, 0.15, -0.06);
    addBrandDecal('dji', 0, 0.214, -0.02, 0.34, 0.12, { rotX: -Math.PI / 2, color: '#2B303A' });
    registerExplode(topCanopy, 0, 0.28, 0);

    // Rear Intelligent Flight Battery door seam + glowing green LED beacon tail + cooling vent slits
    addMesh(makeRoundedSlab(0.46, 0.24, 0.14, 0.08, 0.02), darkMetalMat).position.set(0, -0.02, -0.72);
    addMesh(new THREE.BoxGeometry(0.18, 0.026, 0.022), greenGlowMat).position.set(0, 0.08, -0.79);
    [-0.34, 0.34].forEach((sx) => {
      for (let i = 0; i < 4; i++) {
        addMesh(new THREE.BoxGeometry(0.022, 0.028, 0.08), darkMetalMat).position.set(sx, -0.02, 0.18 - i * 0.12);
      }
    });

    // Omnidirectional front & rear wide-angle fisheye obstacle-avoidance sensor domes
    [-0.21, 0.21].forEach((ox) => {
      const fHousing = addMesh(new THREE.CylinderGeometry(0.095, 0.105, 0.06, 22), darkMetalMat);
      fHousing.rotation.x = Math.PI / 2;
      fHousing.position.set(ox, 0.08, 0.69);
      addMesh(new THREE.SphereGeometry(0.075, 20, 16), offGlassMat).position.set(ox, 0.08, 0.72);
      const rEye = addMesh(new THREE.SphereGeometry(0.055, 18, 14), opticMatBlue);
      rEye.position.set(ox, 0.09, -0.68);
      // Bottom downward VPS optical flow sensors
      addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16), opticMatBlue).position.set(ox * 0.6, -0.175, -0.14);
    });

    // 3-Axis Motorized Gimbal Yoke + Flagship 4K HDR Camera Cube
    const gimbalGroup = new THREE.Group();
    const gArm = addMesh(makeRoundedSlab(0.08, 0.22, 0.18, 0.025, 0.008), brushedSilverMat, gimbalGroup);
    gArm.position.set(-0.14, -0.10, 0.66);
    const camBox = addMesh(makeRoundedSlab(0.28, 0.26, 0.28, 0.065, 0.018), darkMetalMat, gimbalGroup);
    camBox.position.set(0, -0.18, 0.72);
    const hoodRing = addMesh(new THREE.TorusGeometry(0.105, 0.016, 12, 28), brushedSilverMat, gimbalGroup);
    hoodRing.position.set(0, -0.18, 0.865);
    const lens = addMesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 28), opticMatPurple, gimbalGroup);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.18, 0.855);
    group.add(gimbalGroup);
    registerExplode(gimbalGroup, 0, -0.18, 0.28);

    // 4 Angled Folding Arms with Hinge Knuckles, Brushless Motor Bells, Front Skids & Airfoil Blades
    (
      [
        [-1.16, 0.76, true],
        [1.16, 0.76, true],
        [-1.12, -0.76, false],
        [1.12, -0.76, false],
      ] as [number, number, boolean][]
    ).forEach(([ax, az, isFront]) => {
      const side = ax > 0 ? 1 : -1;
      // Folding hinge knuckle
      addMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 18), brushedSilverMat).position.set(side * 0.30, 0.02, isFront ? 0.32 : -0.32);
      const armCurve = new THREE.LineCurve3(
        new THREE.Vector3(side * 0.30, 0.02, isFront ? 0.32 : -0.32),
        new THREE.Vector3(ax, isFront ? 0.08 : 0.02, az)
      );
      addMesh(new THREE.TubeGeometry(armCurve, 6, 0.056, 14, false), djiShellMat);

      // Front landing leg skids with navigation LEDs
      if (isFront) {
        addMesh(makeRoundedSlab(0.06, 0.28, 0.075, 0.025, 0.008), djiShellMat).position.set(ax, -0.06, az);
        addMesh(new THREE.BoxGeometry(0.048, 0.028, 0.06), greenGlowMat).position.set(ax, -0.18, az + 0.02);
      } else {
        addMesh(new THREE.BoxGeometry(0.048, 0.028, 0.05), redAccentMat).position.set(ax, 0.02, az - 0.08);
      }

      // Cylindrical brushless motor bell + copper stator hint
      const my = isFront ? 0.12 : 0.06;
      addMesh(new THREE.CylinderGeometry(0.115, 0.125, 0.13, 24), darkMetalMat).position.set(ax, my, az);
      addMesh(new THREE.CylinderGeometry(0.10, 0.10, 0.03, 22), brassMat).position.set(ax, my + 0.02, az);
      addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 16), chromeMat).position.set(ax, my + 0.075, az);

      // Spinning aerodynamic low-noise twin airfoil blades with orange warning tips
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(ax, my + 0.095, az);
      const bladeA = new THREE.Mesh(trackGeo(makeRoundedSlab(0.92, 0.014, 0.088, 0.038, 0.003)), darkMetalMat);
      const bladeB = new THREE.Mesh(trackGeo(makeRoundedSlab(0.088, 0.014, 0.92, 0.038, 0.003)), darkMetalMat);
      const tipA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.016, 0.082)), orangeAccentMat);
      tipA.position.x = 0.41;
      const tipB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.016, 0.082)), orangeAccentMat);
      tipB.position.x = -0.41;
      rotorGroup.add(bladeA, bladeB, tipA, tipB);
      group.add(rotorGroup);
      spinParts.push(rotorGroup);
    });
  } else if (id.includes('gopro') || id.includes('action')) {
    // GoPro HERO13 Black — rugged slate body, heatsink fins, removable protective lens guard & folding steel fingers
    defaultCameraPos = new THREE.Vector3(2.15, 0.82, 3.05);
    addMesh(makeRoundedSlab(1.56, 1.12, 0.68, 0.14, 0.045), darkMetalMat);

    // Turned-off front status LCD + full-width rear touchscreen LCD
    const frontLcd = addOffDisplay(0.56, 0.56, 0.346, { bezelPad: 0.045 });
    frontLcd.position.set(-0.34, 0.04, 0.346);
    const rearLcd = addOffDisplay(1.38, 0.90, -0.346, { bezelPad: 0.065 });
    rearLcd.rotation.y = Math.PI;
    addBrandDecal('gopro', -0.34, -0.42, 0.348, 0.42, 0.12, { color: '#D4DAE4' });

    // Signature HERO13 vertical brushed-aluminum heatsink cooling fins under front LCD
    [-0.58, -0.46, -0.34, -0.22, -0.10].forEach((fx) => {
      addMesh(new THREE.BoxGeometry(0.032, 0.16, 0.042), brushedSilverMat).position.set(fx, -0.36, 0.348);
    });

    // Removable protective hydrophobic glass lens guard bezel (detaches on Layers slider!)
    const lensGroup = new THREE.Group();
    addMesh(makeRoundedSlab(0.68, 0.68, 0.18, 0.14, 0.025), rubberMat, lensGroup).position.set(0.34, 0.06, 0.38);
    const bezel = addMesh(new THREE.TorusGeometry(0.255, 0.026, 14, 36), chromeMat, lensGroup);
    bezel.position.set(0.34, 0.06, 0.465);
    const lens = addMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 36), opticMatBlue, lensGroup);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.34, 0.06, 0.46);
    const iris = addMesh(new THREE.TorusGeometry(0.14, 0.02, 10, 28), darkMetalMat, lensGroup);
    iris.position.set(0.34, 0.06, 0.49);
    group.add(lensGroup);
    registerExplode(lensGroup, 0, 0, 0.32);

    // Top shutter button with red collar ring + side Mode button + hinged battery/USB-C door latch
    const shutter = addMesh(new THREE.CylinderGeometry(0.115, 0.12, 0.075, 24), rubberMat);
    shutter.position.set(0.42, 0.58, 0);
    const sRing = addMesh(new THREE.TorusGeometry(0.122, 0.014, 10, 24), redAccentMat);
    sRing.rotation.x = Math.PI / 2;
    sRing.position.set(0.42, 0.575, 0);
    const modeBtn = addMesh(makeRoundedSlab(0.04, 0.22, 0.18, 0.04, 0.01), rubberMat);
    modeBtn.position.set(0.79, 0.06, 0);
    addMesh(makeRoundedSlab(0.032, 0.86, 0.52, 0.05, 0.008), brushedSilverMat).position.set(-0.785, 0, 0);

    // Dual folding brushed-steel bottom mounting fingers + cross pivot pin
    [-0.18, 0.18].forEach((mx) => {
      addMesh(makeRoundedSlab(0.075, 0.24, 0.28, 0.08, 0.012), brushedSilverMat).position.set(mx, -0.64, 0);
    });
    const pin = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 16), chromeMat);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0, -0.68, 0);
  } else if (id.includes('pocket') || id.includes('osmo')) {
    // DJI Osmo Pocket 3 — ergonomic handle, rotating 2" OLED screen, 5-way joystick & 3-axis silver gimbal
    defaultCameraPos = new THREE.Vector3(2.2, 0.78, 3.2);
    // Ergonomic sculpted body grip handle + bottom USB-C + 1/4" thread mount
    addMesh(makeRoundedSlab(0.62, 1.54, 0.48, 0.12, 0.035), darkMetalMat).position.set(0, -0.46, 0);
    addUsbCPort(0, -1.23, 0, Math.PI / 2, 0, 0, 0.92);
    addMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 18), brushedSilverMat).position.set(0, -1.232, 0.14);

    // Signature horizontal rotating 2-inch OLED screen (turned off) mounted on rear swivel pivot
    const screenGroup = new THREE.Group();
    const sPivot = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 22), brushedSilverMat, screenGroup);
    sPivot.rotation.x = Math.PI / 2;
    sPivot.position.set(0, -0.02, 0.22);
    const disp = addOffDisplay(0.92, 0.50, 0.265, { y: -0.02, bezelPad: 0.05, parent: screenGroup });
    void disp;
    group.add(screenGroup);
    registerExplode(screenGroup, 0, 0, 0.30);

    // Front 5-way tactile joystick + red REC button + chrome mode button + status LED
    const joyBase = addMesh(new THREE.CylinderGeometry(0.082, 0.092, 0.045, 22), rubberMat);
    joyBase.rotation.x = Math.PI / 2;
    joyBase.position.set(0, -0.52, 0.245);
    const recBtn = addMesh(new THREE.CylinderGeometry(0.062, 0.065, 0.045, 20), redAccentMat);
    recBtn.rotation.x = Math.PI / 2;
    recBtn.position.set(0.14, -0.74, 0.245);
    const fnBtn = addMesh(new THREE.CylinderGeometry(0.055, 0.058, 0.042, 20), chromeMat);
    fnBtn.rotation.x = Math.PI / 2;
    fnBtn.position.set(-0.14, -0.74, 0.245);

    // Side DJI microSD slot & subtle wordmark
    addBrandDecal('dji', 0.315, -0.68, 0, 0.32, 0.11, { rotY: Math.PI / 2, color: '#9DA8BC' });
    addMesh(new THREE.BoxGeometry(0.02, 0.18, 0.04), rubberMat).position.set(-0.315, -0.64, 0);

    // Authentic 3-axis motorized brushed-silver gimbal arm assembly (yaw + pitch + roll knuckles!)
    const yawBell = addMesh(new THREE.CylinderGeometry(0.14, 0.155, 0.14, 26), brushedSilverMat);
    yawBell.position.set(0, 0.36, -0.02);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, -0.02),
      new THREE.Vector3(-0.26, 0.56, -0.10),
      new THREE.Vector3(-0.28, 0.84, -0.06),
      new THREE.Vector3(-0.18, 0.90, 0.02),
    ]);
    addMesh(new THREE.TubeGeometry(armCurve, 22, 0.052, 14, false), brushedSilverMat);
    const pitchBell = addMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.085, 22), darkMetalMat);
    pitchBell.rotation.z = Math.PI / 2;
    pitchBell.position.set(-0.28, 0.88, 0.02);

    // Flagship 1-inch CMOS Camera Head with stepped metallic bezel & coated optic dome
    const headGroup = new THREE.Group();
    addMesh(makeRoundedSlab(0.56, 0.46, 0.46, 0.13, 0.028), darkMetalMat, headGroup).position.set(0, 0.88, 0.04);
    const cRing = addMesh(new THREE.TorusGeometry(0.175, 0.016, 12, 32), brushedSilverMat, headGroup);
    cRing.position.set(0, 0.88, 0.275);
    const lens = addMesh(new THREE.CylinderGeometry(0.165, 0.17, 0.06, 32), opticMatPurple, headGroup);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.88, 0.265);
    group.add(headGroup);
    registerExplode(headGroup, 0, 0.24, 0.14);
  } else {
    // Official Mirrorless & Rangefinder Cameras: Distinct silhouettes for Canon R6 II, Sony Alpha 7 IV, Fujifilm X100VI, Sony ZV-E10 II
    const isFuji = id.includes('fujifilm');
    const isCanon = id.includes('canon');
    const isZv = id.includes('zv-e10');
    defaultCameraPos = new THREE.Vector3(2.25, 0.8, 3.25);

    const bodyW = isFuji ? 1.86 : isZv ? 1.72 : isCanon ? 1.96 : 1.92;
    const bodyH = isFuji ? 1.06 : isZv ? 0.98 : 1.22;
    const bodyD = isFuji ? 0.50 : isZv ? 0.54 : isCanon ? 0.68 : 0.64;
    const bodyRadius = isFuji ? 0.065 : isZv ? 0.085 : isCanon ? 0.11 : 0.055;
    const halfD = bodyD / 2;
    const lensX = isFuji ? -0.14 : -0.08;
    const lensY = isFuji ? -0.06 : -0.04;

    // Main camera chassis
    addMesh(makeRoundedSlab(bodyW, bodyH, bodyD, bodyRadius, 0.03), isFuji ? leatherMat : darkMetalMat);

    if (isFuji) {
      // Classic flat-top two-tone Fujifilm X100VI rangefinder: brushed silver top & bottom plates
      const topPlate = addMesh(makeRoundedSlab(bodyW + 0.02, 0.29, bodyD + 0.015, 0.065, 0.018), brushedSilverMat);
      topPlate.position.set(0, bodyH / 2 - 0.12, 0);
      registerExplode(topPlate, 0, 0.22, 0);
      addMesh(makeRoundedSlab(bodyW + 0.015, 0.10, bodyD + 0.01, 0.055, 0.014), brushedSilverMat).position.set(
        0,
        -bodyH / 2 + 0.04,
        0
      );

      // Front OVF optical viewfinder window + brushed silver bezel frame + AF illuminator
      addMesh(makeRoundedSlab(0.28, 0.17, 0.035, 0.025, 0.008), chromeMat).position.set(0.58, bodyH / 2 - 0.12, halfD + 0.01);
      addMesh(makeRoundedSlab(0.20, 0.11, 0.04, 0.016, 0.005), opticMatPurple).position.set(0.58, bodyH / 2 - 0.12, halfD + 0.015);
      addMesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), opticMatPurple).position.set(0.32, bodyH / 2 - 0.12, halfD + 0.012);
      // Iconic front hybrid viewfinder lever
      const ovfLever = addMesh(makeRoundedSlab(0.05, 0.18, 0.045, 0.018, 0.006), chromeMat);
      ovfLever.position.set(0.45, 0.10, halfD + 0.028);
      ovfLever.rotation.z = -0.18;

      // Subtle leatherette thumb ridge on front-left & rangefinder rear corner eyepiece
      addMesh(makeRoundedSlab(0.16, 0.56, 0.09, 0.04, 0.015), rubberMat).position.set(0.76, -0.06, halfD + 0.035);
      const rearOvf = addMesh(makeRoundedSlab(0.26, 0.17, 0.09, 0.035, 0.012), rubberMat);
      rearOvf.position.set(0.62, bodyH / 2 - 0.13, -halfD - 0.03);
      addMesh(makeRoundedSlab(0.16, 0.10, 0.04, 0.015, 0.004), opticMatPurple).position.set(0.62, bodyH / 2 - 0.13, -halfD - 0.072);

      // Vintage triple brushed-silver dials (no EVF hump)
      addMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 32), knurledChromeMat).position.set(0.56, bodyH / 2 + 0.06, -0.02);
      addMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.10, 32), knurledChromeMat).position.set(0.20, bodyH / 2 + 0.05, -0.04);
      addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 28), knurledChromeMat).position.set(-0.66, bodyH / 2 + 0.045, -0.03);
      addMesh(new THREE.BoxGeometry(0.24, 0.035, 0.20), chromeMat).position.set(-0.18, bodyH / 2 + 0.04, -0.02);
      addBrandDecal('fujifilm', -0.02, bodyH / 2 - 0.12, halfD + 0.012, 0.60, 0.15, { color: '#1A1E24' });
    } else if (isCanon) {
      // Canon EOS R6 Mark II: rounded taller pentaprism EVF hump, chunky ergonomic grip & red accents
      const grip = addMesh(makeRoundedSlab(0.48, bodyH - 0.04, 0.42, 0.18, 0.035), rubberMat);
      grip.position.set(0.80, -0.02, halfD + 0.08);
      // Angled front shutter deck + red-collared shutter button
      const shutterDeck = addMesh(makeRoundedSlab(0.32, 0.18, 0.24, 0.06, 0.02), darkMetalMat);
      shutterDeck.position.set(0.76, bodyH / 2 - 0.06, halfD + 0.10);
      shutterDeck.rotation.x = 0.26;
      addMesh(new THREE.CylinderGeometry(0.068, 0.072, 0.06, 24), knurledChromeMat).position.set(0.78, bodyH / 2 + 0.04, halfD + 0.16);
      addMesh(new THREE.TorusGeometry(0.075, 0.012, 12, 24), redAccentMat).position.set(0.78, bodyH / 2 + 0.02, halfD + 0.16);

      // Taller curved Canon pentaprism EVF housing + rubberized eyecup + hot shoe
      const evf = addMesh(makeRoundedSlab(0.78, 0.44, 0.62, 0.14, 0.03), darkMetalMat);
      evf.position.set(-0.08, bodyH / 2 + 0.14, -0.01);
      registerExplode(evf, 0, 0.24, 0);
      addMesh(makeRoundedSlab(0.38, 0.26, 0.14, 0.06, 0.018), rubberMat).position.set(-0.08, bodyH / 2 + 0.14, -0.35);
      addMesh(new THREE.BoxGeometry(0.30, 0.045, 0.26), chromeMat).position.set(-0.08, bodyH / 2 + 0.37, -0.02);

      // Classic top dials (right mode dial + rear-left power/lock dial)
      addMesh(new THREE.CylinderGeometry(0.185, 0.185, 0.14, 32), knurledDarkMat).position.set(0.58, bodyH / 2 + 0.06, -0.06);
      addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 32), knurledDarkMat).position.set(-0.68, bodyH / 2 + 0.05, -0.04);
      addMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 18), redAccentMat).position.set(0.46, bodyH / 2 + 0.04, 0.14);
      addBrandDecal('canon', -0.08, bodyH / 2 + 0.14, 0.306, 0.54, 0.16);
    } else if (isZv) {
      // Sony ZV-E10 II: compact flat-top vlogging body + textured fuzzy directional windscreen + big red REC
      addMesh(makeRoundedSlab(0.34, bodyH - 0.06, 0.24, 0.11, 0.025), rubberMat).position.set(0.70, -0.02, halfD + 0.03);
      // Front red tally recording LED bar
      addMesh(new THREE.BoxGeometry(0.12, 0.032, 0.025), redAccentMat).position.set(0.68, bodyH / 2 - 0.15, halfD + 0.16);

      // Multi-puff furry directional mic windscreen capsule on top hot shoe
      const micGroup = new THREE.Group();
      const micBase = addMesh(makeRoundedSlab(0.56, 0.12, 0.28, 0.05, 0.015), darkMetalMat);
      micGroup.add(micBase);
      for (let i = -3; i <= 3; i++) {
        const puff = addMesh(new THREE.SphereGeometry(0.095 + (i % 2 === 0 ? 0.012 : 0), 14, 12), rubberMat);
        puff.position.set(i * 0.072, 0.085, (i % 2 === 0 ? 0.018 : -0.018));
        puff.scale.set(1.0, 0.85, 1.35);
        micGroup.add(puff);
      }
      micGroup.position.set(-0.08, bodyH / 2 + 0.075, 0.02);
      group.add(micGroup);
      registerExplode(micGroup, 0, 0.28, 0);

      // Large prominent red REC button + compact silver zoom rocker + shutter button
      addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.075, 22), redAccentMat).position.set(0.42, bodyH / 2 + 0.035, 0.08);
      addMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 22), brushedSilverMat).position.set(0.64, bodyH / 2 + 0.025, 0.08);
      addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.075, 20), chromeMat).position.set(0.64, bodyH / 2 + 0.05, 0.08);
      addBrandDecal('sony', -0.48, bodyH / 2 - 0.12, halfD + 0.006, 0.42, 0.11);
    } else {
      // Sony Alpha 7 IV: sharp angular boxy chassis, deep vertical grip, orange E-mount & twin knurled dials
      addMesh(makeRoundedSlab(0.44, bodyH - 0.06, 0.38, 0.13, 0.03), rubberMat).position.set(0.76, -0.02, halfD + 0.06);
      // Angled front dial + orange/copper highlight trim collar
      const frontDial = addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 26), knurledDarkMat);
      frontDial.rotation.x = Math.PI / 2 - 0.18;
      frontDial.position.set(0.76, 0.26, halfD + 0.24);
      addMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 22), chromeMat).position.set(0.76, bodyH / 2 + 0.01, halfD + 0.12);
      addMesh(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 18), redAccentMat).position.set(0.48, bodyH / 2 + 0.035, 0.12);

      // Sharp chamfered angular EVF housing + soft eyecup + multi-interface hot shoe
      const evf = addMesh(makeRoundedSlab(0.68, 0.34, 0.56, 0.035, 0.02), darkMetalMat);
      evf.position.set(-0.08, bodyH / 2 + 0.09, -0.02);
      registerExplode(evf, 0, 0.24, 0);
      addMesh(makeRoundedSlab(0.36, 0.24, 0.12, 0.035, 0.015), rubberMat).position.set(-0.08, bodyH / 2 + 0.09, -0.32);
      addMesh(new THREE.BoxGeometry(0.28, 0.04, 0.24), chromeMat).position.set(-0.08, bodyH / 2 + 0.275, -0.02);

      // Mode dial, exposure comp dial & left shoulder dial
      addMesh(new THREE.CylinderGeometry(0.175, 0.175, 0.13, 32), knurledDarkMat).position.set(0.54, bodyH / 2 + 0.065, -0.05);
      addMesh(new THREE.CylinderGeometry(0.125, 0.125, 0.11, 28), knurledChromeMat).position.set(0.80, bodyH / 2 + 0.055, -0.08);
      addMesh(new THREE.CylinderGeometry(0.135, 0.135, 0.105, 30), knurledDarkMat).position.set(-0.68, bodyH / 2 + 0.05, -0.04);
      addBrandDecal('sony', -0.08, bodyH / 2 + 0.09, 0.265, 0.52, 0.14);
    }

    // Turned-off rear LCD + camera-specific articulating hinge & control layout for 360° inspection
    const lcdW = isZv ? 0.96 : isFuji ? 1.02 : 1.08;
    const lcdH = isZv ? 0.60 : isFuji ? 0.66 : 0.72;
    const camRearLcd = addOffDisplay(lcdW, lcdH, -halfD - 0.008, { bezelPad: 0.055 });
    camRearLcd.position.set(isFuji ? -0.26 : -0.24, -0.05, -halfD - 0.008);
    camRearLcd.rotation.y = Math.PI;
    if (isCanon || isZv) {
      // Side vari-angle flip-out LCD hinge barrel
      addMesh(new THREE.CylinderGeometry(0.032, 0.032, lcdH * 0.62, 16), darkMetalMat).position.set(
        -0.24 - lcdW / 2 - 0.025,
        -0.05,
        -halfD - 0.012
      );
    }

    // Rear control wheel, joystick & buttons
    const wheelBack = addMesh(
      new THREE.CylinderGeometry(isCanon ? 0.185 : isZv ? 0.13 : 0.155, isCanon ? 0.185 : isZv ? 0.13 : 0.155, 0.03, 28),
      isCanon ? knurledDarkMat : isFuji ? knurledChromeMat : knurledDarkMat
    );
    wheelBack.rotation.x = Math.PI / 2;
    wheelBack.position.set(isZv ? 0.52 : 0.58, isFuji ? -0.14 : -0.12, -halfD - 0.012);
    if (isCanon || (!isFuji && !isZv)) {
      // Dedicated AF-ON / multi-controller joystick knob
      const stick = addMesh(new THREE.CylinderGeometry(0.038, 0.044, 0.04, 16), rubberMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(0.46, 0.16, -halfD - 0.02);
    }
    [-0.35, 0.35].forEach((by, bi) => {
      const btn = addMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 18), bi === 0 && !isFuji ? redAccentMat : chromeMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(isZv ? 0.52 : 0.58, 0.28 + by * 0.22, -halfD - 0.012);
    });

    // Brand-signature lens barrel + knurled zoom/focus grip rings + mount ring color
    const barrelLen = isFuji ? 0.25 : isZv ? 0.36 : isCanon ? 0.90 : 0.84;
    const barrelRFront = isFuji ? 0.40 : isZv ? 0.38 : isCanon ? 0.49 : 0.46;
    const barrelRBack = isFuji ? 0.43 : isZv ? 0.40 : isCanon ? 0.50 : 0.48;
    const barrel = addMesh(
      new THREE.CylinderGeometry(barrelRFront, barrelRBack, barrelLen, 48),
      isFuji ? brushedSilverMat : darkMetalMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(lensX, lensY, halfD + barrelLen / 2);
    registerExplode(barrel, 0, 0, 0.42);

    const mountRingMat = isCanon ? redAccentMat : isFuji ? brushedSilverMat : isZv ? brushedSilverMat : orangeAccentMat;
    const mountRing = addMesh(new THREE.TorusGeometry(barrelRBack + 0.004, isFuji ? 0.02 : 0.024, 16, 48), mountRingMat);
    mountRing.position.set(lensX, lensY, halfD + 0.018);

    if (isFuji) {
      // Stepped brushed-silver pancake aperture ring & fine front bezel
      const stepRing = addMesh(new THREE.TorusGeometry(0.415, 0.024, 14, 48), knurledChromeMat);
      stepRing.position.set(lensX, lensY, halfD + barrelLen * 0.55);
      registerExplode(stepRing, 0, 0, 0.42);
    } else if (isZv) {
      // Compact power-zoom collar + silver trim ring
      const pzRing = addMesh(new THREE.TorusGeometry(0.39, 0.022, 14, 44), knurledDarkMat);
      pzRing.position.set(lensX, lensY, halfD + barrelLen * 0.58);
      registerExplode(pzRing, 0, 0, 0.42);
      const trim = addMesh(new THREE.TorusGeometry(0.382, 0.012, 12, 44), chromeMat);
      trim.position.set(lensX, lensY, halfD + barrelLen * 0.88);
      registerExplode(trim, 0, 0, 0.42);
    } else {
      // Full-frame zoom & focus knurled rings
      const zoomRing = addMesh(new THREE.TorusGeometry(barrelRBack - 0.002, 0.036, 16, 48), knurledDarkMat);
      zoomRing.position.set(lensX, lensY, halfD + barrelLen * 0.54);
      registerExplode(zoomRing, 0, 0, 0.42);
      const focusRing = addMesh(new THREE.TorusGeometry(barrelRFront + 0.002, 0.024, 14, 48), knurledDarkMat);
      focusRing.position.set(lensX, lensY, halfD + barrelLen * 0.83);
      registerExplode(focusRing, 0, 0, 0.42);

      if (isCanon) {
        // Signature Canon L-series red ring near front + subtle lens hood lip
        const lRing = addMesh(new THREE.TorusGeometry(barrelRFront + 0.004, 0.014, 12, 48), redAccentMat);
        lRing.position.set(lensX, lensY, halfD + barrelLen * 0.91);
        registerExplode(lRing, 0, 0, 0.42);
        const hood = addMesh(new THREE.CylinderGeometry(barrelRFront + 0.04, barrelRFront + 0.012, 0.14, 48, 1, true), darkMetalMat);
        hood.rotation.x = Math.PI / 2;
        hood.position.set(lensX, lensY, halfD + barrelLen + 0.06);
        registerExplode(hood, 0, 0, 0.58);
      } else {
        // Sony G Master orange accent ring/dot badge near front shoulder
        const gmBadge = addMesh(new THREE.BoxGeometry(0.08, 0.06, 0.022), orangeAccentMat);
        gmBadge.position.set(lensX + barrelRFront - 0.02, lensY + 0.14, halfD + barrelLen * 0.28);
        registerExplode(gmBadge, 0, 0, 0.42);
      }
    }

    const optic = addMesh(new THREE.CylinderGeometry(isFuji ? 0.30 : isZv ? 0.29 : 0.37, isFuji ? 0.30 : isZv ? 0.29 : 0.37, 0.04, 44), opticMatPurple);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(lensX, lensY, halfD + barrelLen + 0.01);
    registerExplode(optic, 0, 0, 0.52);
  }

  // Center model cleanly in viewport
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
