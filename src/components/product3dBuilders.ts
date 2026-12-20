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
    new THREE.MeshStandardMaterial({
      color: 0x151821,
      metalness: 0.68,
      roughness: 0.36,
    })
  );

  const matteWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f3f7,
      metalness: 0.04,
      roughness: 0.38,
      clearcoat: 0.2,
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

    // Curved multi-coated sapphire glass element with 9-blade iris underneath
    const glass = addMesh(
      new THREE.CylinderGeometry(radius * 0.74, radius * 0.74, 0.012, 40),
      purpleOptic ? opticMatPurple : opticMatBlue
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(x, y, z - protrusion - 0.007);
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

  const addPhoneBottomDetails = (yBottom: number) => {
    const usbc = addMesh(new THREE.BoxGeometry(0.16, 0.016, 0.046), darkMetalMat);
    usbc.position.set(0, yBottom, 0);
    [-0.36, -0.3, -0.24, 0.24, 0.3, 0.36].forEach((sx) => {
      const dot = addMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), darkMetalMat);
      dot.position.set(sx, yBottom, 0);
    });
    [-0.58, 0.58].forEach((ax) => {
      [0.72, -0.72].forEach((ay) => {
        const ant = addMesh(new THREE.BoxGeometry(0.014, 0.025, 0.146), rubberMat);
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
    const scaleH = id === 'apple-iphone-16-pro' ? 2.28 : 2.42;
    const scaleW = id === 'apple-iphone-16-pro' ? 1.12 : 1.18;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.142, 0.2, 0.028), bodyMat);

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
    addPhoneBottomDetails(-scaleH / 2);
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
    addPhoneBottomDetails(-scaleH / 2);
  } else if (id === 'samsung-galaxy-z-fold-6' || id === 'google-pixel-9-pro-fold') {
    const isPixel = id.includes('pixel');
    defaultCameraPos = new THREE.Vector3(-2.15, 0.55, -3.45);
    const panelW = 1.04;
    const panelH = 2.18;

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
    addPhoneBottomDetails(-1.09);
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
    addPhoneBottomDetails(-1.21);
  } else if (id === 'samsung-galaxy-s25' || id === 'samsung-galaxy-s25-plus' || id === 'samsung-galaxy-a55-5g') {
    defaultCameraPos = new THREE.Vector3(-1.85, 0.5, -3.0);
    const isLarge = id === 'samsung-galaxy-s25-plus' || id === 'samsung-galaxy-a55-5g';
    const scaleW = isLarge ? 1.15 : 1.1;
    const scaleH = isLarge ? 2.38 : 2.26;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.128, 0.16, 0.022), bodyMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(scaleW - 0.07, scaleH - 0.07, 0.018, 0.135, 0.006), frostedBackMat, backGroup).position.z = -0.06;
    addRearBrandLogo('samsung', -scaleH * 0.32, -0.071, 0.6, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.08, scaleH - 0.1, 0.066, 'punch');

    const topY = scaleH / 2 - 0.27;
    [topY, topY - 0.28, topY - 0.56].forEach((ly, idx) =>
      addCameraLens(-0.31, ly, -0.068, 0.102, 0.056, idx === 1)
    );
    const flash = addMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 16), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(-0.1, topY - 0.14, -0.072);
    addPhoneBottomDetails(-scaleH / 2);
  } else if (id === 'google-pixel-9-pro' || id === 'google-pixel-9-pro-xl' || id === 'google-pixel-9') {
    defaultCameraPos = new THREE.Vector3(-1.9, 0.52, -3.1);
    const isXL = id === 'google-pixel-9-pro-xl';
    const isBase = id === 'google-pixel-9';
    const scaleW = isXL ? 1.18 : 1.14;
    const scaleH = isXL ? 2.42 : 2.32;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.145, 0.21, 0.026), bodyMat);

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
    addPhoneBottomDetails(-scaleH / 2);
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
    addPhoneBottomDetails(-1.2);
  } else if (id === 'xiaomi-15' || id === 'xiaomi-redmi-note-14-pro-plus' || product.category === 'Smartphones') {
    const isRedmi = id.includes('redmi');
    defaultCameraPos = new THREE.Vector3(-1.9, 0.52, -3.1);
    const scaleW = isRedmi ? 1.16 : 1.12;
    const scaleH = isRedmi ? 2.38 : 2.28;
    addMesh(makeRoundedSlab(scaleW, scaleH, 0.145, 0.18, 0.026), bodyMat);

    const backGroup = new THREE.Group();
    addMesh(makeRoundedSlab(scaleW - 0.08, scaleH - 0.08, 0.022, 0.15, 0.008), frostedBackMat, backGroup).position.z = -0.07;
    addRearBrandLogo('xiaomi', -scaleH * 0.32, -0.082, 0.6, 0.19, backGroup);
    group.add(backGroup);
    registerExplode(backGroup, 0, 0, -0.45);

    addOffPhoneScreen(scaleW - 0.1, scaleH - 0.12, 0.074, 'punch');

    const islandX = isRedmi ? 0 : -0.22;
    const islandY = scaleH / 2 - 0.44;
    const islandGroup = new THREE.Group();
    addMesh(makeRoundedSlab(0.58, 0.58, 0.068, 0.15, 0.016), chromeMat, islandGroup).position.set(islandX, islandY, -0.095);
    addMesh(makeRoundedSlab(0.52, 0.52, 0.02, 0.13, 0.006), darkMetalMat, islandGroup).position.set(islandX, islandY, -0.128);
    group.add(islandGroup);
    registerExplode(islandGroup, 0, 0, -0.78);

    addCameraLens(islandX - 0.13, islandY + 0.13, -0.122, 0.092, 0.032, false);
    addCameraLens(islandX + 0.13, islandY + 0.13, -0.122, 0.092, 0.032, true);
    addCameraLens(islandX - 0.13, islandY - 0.13, -0.122, 0.092, 0.032, false);
    const flash = addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 18), flashMat);
    flash.rotation.x = Math.PI / 2;
    flash.position.set(islandX + 0.13, islandY - 0.13, -0.14);
    addPhoneBottomDetails(-scaleH / 2);

  /* ------------------------------------------------------------------------ */
  /* 2. MONITOR & LAPTOPS (12 official designs with brand lid logos)          */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('display')) {
    defaultCameraPos = new THREE.Vector3(2.3, 0.75, 3.7);
    const panel = addMesh(makeRoundedSlab(2.82, 1.68, 0.082, 0.055, 0.014), brushedSilverMat);
    panel.position.y = 0.42;

    addOffDisplay(2.6, 1.46, 0.047, { y: 0.42, bezelPad: 0.14, cutout: 'dot' });

    // Subtle metallic Apple logo + rear Thunderbolt/USB-C port strip
    addBrandDecal('apple', 0, 0.42, -0.044, 0.36, 0.36, { rotY: Math.PI, color: '#2B303A' });
    addMesh(new THREE.BoxGeometry(0.72, 0.048, 0.018), darkMetalMat).position.set(0, -0.2, -0.046);
    [-0.24, -0.08, 0.08, 0.24].forEach((px) => {
      addMesh(new THREE.BoxGeometry(0.068, 0.024, 0.02), rubberMat).position.set(px, -0.2, -0.052);
    });
    const neck = addMesh(makeRoundedSlab(0.36, 0.94, 0.056, 0.03, 0.01), brushedSilverMat);
    neck.position.set(0, -0.58, -0.18);
    neck.rotation.x = 0.16;
    // Circular cable pass-through collar detail
    addMesh(new THREE.TorusGeometry(0.085, 0.016, 14, 28), darkMetalMat).position.set(0, -0.68, -0.205);
    addMesh(makeRoundedSlab(1.18, 0.045, 0.74, 0.06, 0.01), brushedSilverMat).position.set(0, -1.02, -0.1);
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
    const screenW = isPortal ? 1.72 : 1.88;
    const screenH = isPortal ? 0.98 : 1.12;
    addMesh(makeRoundedSlab(screenW, screenH, 0.145, 0.075, 0.018), isPortal ? matteWhiteMat : darkMetalMat);

    addOffDisplay(screenW - 0.2, screenH - 0.18, 0.076, { bezelPad: 0.08 });

    if (!isPortal) {
      addMesh(makeRoundedSlab(screenW - 0.12, 0.48, 0.018, 0.04, 0.005), isSwitch ? matteWhiteMat : darkMetalMat).position.set(0, -0.3, -0.078);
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

    const gripX = isPortal ? 1.18 : 1.17;
    addMesh(makeRoundedSlab(0.56, isPortal ? 1.05 : 1.12, isPortal ? 0.26 : 0.22, 0.22, 0.036), leftMat).position.set(-gripX, isPortal ? -0.1 : 0, isPortal ? 0.04 : -0.01);
    addMesh(makeRoundedSlab(0.56, isPortal ? 1.05 : 1.12, isPortal ? 0.26 : 0.22, 0.22, 0.036), rightMat).position.set(gripX, isPortal ? -0.1 : 0, isPortal ? 0.04 : -0.01);

    if (isPortal) {
      [-0.88, 0.88].forEach((lx) => {
        addMesh(new THREE.BoxGeometry(0.025, 0.72, 0.03), cyanGlowMat).position.set(lx, 0, 0.08);
      });
    }
    if (isDeck) {
      // Iconic Steam Deck OLED orange power button on top edge
      addMesh(new THREE.BoxGeometry(0.11, 0.04, 0.06), orangeAccentMat).position.set(0.68, 0.57, 0);
    }

    [-gripX, gripX].forEach((gx, i) => {
      const stickY = isDeck ? 0.26 : i === 0 ? 0.22 : -0.08;
      const baseRing = addMesh(new THREE.CylinderGeometry(0.115, 0.13, 0.08, 24), rubberMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.set(gx, stickY, isPortal ? 0.17 : 0.12);
      if (isAlly) {
        addMesh(new THREE.TorusGeometry(0.132, 0.014, 12, 24), cyanGlowMat).position.set(gx, stickY, 0.15);
      }
      if (isDeck) {
        addMesh(makeRoundedSlab(0.24, 0.24, 0.025, 0.03, 0.005), darkMetalMat).position.set(gx, -0.22, 0.115);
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
      b.position.set(bx, by, isPortal ? 0.16 : 0.11);
    });
  } else if (id.includes('key-75') || id.includes('apex-pro') || id.includes('keyboard')) {
    const isApex = id.includes('apex-pro');
    defaultCameraPos = new THREE.Vector3(2.05, 1.65, 2.75);
    const frameW = isApex ? 2.86 : 2.68;
    addMesh(makeRoundedSlab(frameW, 1.08, 0.22, 0.055, 0.018), darkMetalMat).rotation.x = Math.PI / 2 + 0.12;

    const kbTex = trackTex(makeKeyboardTexture('rgb', maxAniso));
    const kbPlate = addMesh(
      new THREE.PlaneGeometry(frameW - 0.26, 0.88),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: kbTex,
          emissiveMap: kbTex,
          emissive: 0x00e5ff,
          emissiveIntensity: 0.32,
          roughness: 0.45,
        })
      )
    );
    kbPlate.rotation.x = -Math.PI / 2 + 0.12;
    kbPlate.position.set(-0.04, 0.12, 0);

    // Turned-off mini OLED display + knurled metallic rotary volume wheel
    const oled = addMesh(new THREE.PlaneGeometry(0.32, 0.18), offGlassMat);
    oled.rotation.x = -Math.PI / 2 + 0.12;
    oled.position.set(frameW / 2 - 0.32, 0.16, -0.34);
    addMesh(new THREE.CylinderGeometry(0.088, 0.095, 0.11, 28), knurledChromeMat).position.set(frameW / 2 - 0.12, 0.16, -0.34);
    addBrandDecal(isApex ? 'steelseries' : 'rog', -frameW / 2 + 0.42, 0.08, 0.54, 0.42, 0.11, {
      rotX: -Math.PI / 2 + 0.12,
      color: '#B8C4DA',
    });

    if (isApex) {
      // SteelSeries magnetic soft-touch wrist rest
      const rest = addMesh(makeRoundedSlab(frameW, 0.56, 0.09, 0.06, 0.018), rubberMat);
      rest.rotation.x = Math.PI / 2 + 0.06;
      rest.position.set(0, -0.1, 0.84);
    }
  } else if (id.includes('mouse') || id.includes('viper')) {
    const isRazer = id.includes('viper');
    defaultCameraPos = new THREE.Vector3(2.0, 1.25, 2.55);
    const shell = addMesh(
      new THREE.SphereGeometry(0.75, 40, 28, 0, Math.PI * 2, 0, Math.PI / 2),
      bodyMat
    );
    shell.scale.set(isRazer ? 0.8 : 0.84, isRazer ? 0.64 : 0.7, 1.52);
    shell.position.y = -0.18;

    addMesh(new THREE.BoxGeometry(0.018, 0.06, 0.65), darkMetalMat).position.set(0, 0.25, -0.68);
    const basePlate = addMesh(makeRoundedSlab(1.2, 2.22, 0.075, 0.56, 0.015), darkMetalMat);
    basePlate.rotation.x = Math.PI / 2;
    basePlate.position.y = -0.18;

    [0.65, -0.68].forEach((sz) => {
      const skate = addMesh(makeRoundedSlab(0.72, 0.28, 0.018, 0.12, 0.004), matteWhiteMat);
      skate.rotation.x = Math.PI / 2;
      skate.position.set(0, -0.222, sz);
    });

    const wheel = addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.072, 32), knurledDarkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.25, -0.52);

    // Subtle palm brand logo on dorsal hump
    addBrandDecal(isRazer ? 'razer' : 'logitech', 0, 0.25, 0.48, isRazer ? 0.28 : 0.36, isRazer ? 0.28 : 0.12, {
      rotX: -1.18,
      color: isRazer ? '#22C55E' : '#AEB8CC',
    });

    if (isRazer) {
      addMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), greenGlowMat).position.set(0, 0.28, -0.22);
    }

    [-0.08, -0.34].forEach((sz) => {
      addMesh(new THREE.BoxGeometry(0.06, 0.065, 0.22), darkMetalMat).position.set(-0.56, 0.02, sz);
    });
  } else if (id.includes('controller')) {
    defaultCameraPos = new THREE.Vector3(1.8, 1.25, 2.85);
    addMesh(makeRoundedSlab(1.58, 0.88, 0.36, 0.24, 0.065), matteWhiteMat).rotation.x = -0.2;
    const inner = addMesh(makeRoundedSlab(0.92, 0.6, 0.14, 0.18, 0.03), darkMetalMat);
    inner.position.set(0, -0.16, 0.14);
    inner.rotation.x = -0.2;

    const touchpad = addMesh(makeRoundedSlab(0.74, 0.42, 0.055, 0.06, 0.015), matteWhiteMat);
    touchpad.position.set(0, 0.24, 0.145);
    touchpad.rotation.x = -0.2;
    [-0.39, 0.39].forEach((lx) => {
      const led = addMesh(new THREE.BoxGeometry(0.022, 0.4, 0.025), cyanGlowMat);
      led.position.set(lx, 0.24, 0.16);
      led.rotation.z = lx > 0 ? -0.12 : 0.12;
    });

    [-0.86, 0.86].forEach((gx, idx) => {
      const horn = addMesh(new THREE.CapsuleGeometry(0.24, 0.65, 10, 20), matteWhiteMat);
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
    defaultCameraPos = new THREE.Vector3(2.4, 0.95, 3.25);
    addMesh(makeRoundedSlab(0.72, 2.2, 1.56, 0.14, 0.03), darkMetalMat).position.y = 0.06;

    [-0.4, 0.4].forEach((px, sideIdx) => {
      const plate = addMesh(makeRoundedSlab(0.11, 2.34, 1.7, 0.22, 0.028), matteWhiteMat);
      plate.position.set(px, 0.08, 0);
      plate.rotation.z = sideIdx === 0 ? -0.025 : 0.025;
      // Authentic PS5 Pro triple angled black cooling louver fins
      [-0.14, 0.0, 0.14].forEach((fy) => {
        addMesh(new THREE.BoxGeometry(0.135, 0.052, 1.74), darkMetalMat).position.set(px, fy, 0);
      });
    });
    // Front gloss piano strip dual USB-C ports & subtle power light
    [-0.355, 0.355].forEach((lx) => {
      addMesh(new THREE.BoxGeometry(0.02, 1.48, 0.035), cyanGlowMat).position.set(lx, 0.26, 0.77);
    });
    [-0.24, -0.44].forEach((uy) => {
      addMesh(new THREE.BoxGeometry(0.08, 0.028, 0.02), rubberMat).position.set(0, uy, 0.785);
    });
    addMesh(new THREE.CylinderGeometry(0.72, 0.76, 0.07, 44), chromeMat).position.y = -1.06;
  } else if (id.includes('xbox')) {
    defaultCameraPos = new THREE.Vector3(2.25, 1.2, 3.2);
    addMesh(makeRoundedSlab(1.18, 2.38, 1.18, 0.055, 0.022), darkMetalMat);
    // Authentic recessed concave circular top vent with subtle painted emerald interior core
    addMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 48), rubberMat).position.set(0, 1.19, 0);
    const emeraldInner = addMesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.028, 44),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0d5c2d, roughness: 0.72, metalness: 0.1 }))
    );
    emeraldInner.position.set(0, 1.202, 0);
    addMesh(new THREE.BoxGeometry(0.024, 0.68, 0.03), rubberMat).position.set(-0.46, -0.58, 0.595);
    addMesh(new THREE.BoxGeometry(0.07, 0.028, 0.02), rubberMat).position.set(0.42, -0.95, 0.595);
    const pwr = addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 24), matteWhiteMat);
    pwr.rotation.x = Math.PI / 2;
    pwr.position.set(-0.42, 0.96, 0.595);
  } else if (product.category === 'Gaming') {
    // Alienware Aurora R16
    defaultCameraPos = new THREE.Vector3(2.55, 0.95, 3.3);
    addMesh(makeRoundedSlab(1.12, 2.26, 2.15, 0.16, 0.035), darkMetalMat);
    const stadium = addMesh(new THREE.TorusGeometry(0.46, 0.032, 16, 48), cyanGlowMat);
    stadium.scale.set(0.72, 1.45, 1);
    stadium.position.set(0, 0.08, 1.07);

    const glassSide = addMesh(
      new THREE.PlaneGeometry(1.52, 1.62),
      trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0b1020, roughness: 0.08, metalness: 0.2, clearcoat: 1.0 }))
    );
    glassSide.rotation.y = Math.PI / 2;
    glassSide.position.set(0.564, 0.08, 0);

    // Internal dual-fan GPU shroud + AIO cooler pump + Alienware front crest
    addMesh(new THREE.BoxGeometry(0.26, 0.14, 1.28), darkMetalMat).position.set(0.38, -0.18, 0);
    addMesh(new THREE.BoxGeometry(0.28, 0.04, 1.24), chromeMat).position.set(0.38, -0.1, 0);
    const aioRing = addMesh(new THREE.TorusGeometry(0.16, 0.02, 12, 32), cyanGlowMat);
    aioRing.rotation.y = Math.PI / 2;
    aioRing.position.set(0.568, 0.28, -0.1);
    addBrandDecal('alienware', 0, 0.82, 1.078, 0.26, 0.26, { color: '#D8E4F8' });

  /* ------------------------------------------------------------------------ */
  /* 4. AUDIO (12 official earbuds, headphones, speakers, studio mic)         */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('buds')) {
    const isGalaxyBuds = id.includes('galaxy-buds');
    const isSonyBuds = id.includes('wf1000xm5');
    defaultCameraPos = new THREE.Vector3(2.05, 1.05, 2.75);
    const shellMat = isSonyBuds ? darkMetalMat : matteWhiteMat;
    if (isGalaxyBuds) {
      // Transparent smoked-glass lid flip case + angled Blade Light buds
      addMesh(makeRoundedSlab(1.48, 0.86, 0.62, 0.24, 0.06), matteWhiteMat).position.y = -0.22;
      const clearLid = addMesh(
        makeRoundedSlab(1.48, 0.48, 0.62, 0.2, 0.05),
        trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x1a1e2a,
            roughness: 0.08,
            metalness: 0.1,
            transparent: true,
            opacity: 0.52,
            clearcoat: 1.0,
          })
        )
      );
      clearLid.position.set(0, 0.36, -0.34);
      clearLid.rotation.x = -0.68;
      [-0.32, 0.32].forEach((bx) => {
        const stem = addMesh(new THREE.BoxGeometry(0.08, 0.52, 0.09), brushedSilverMat);
        stem.position.set(bx, 0.14, 0.04);
        addMesh(new THREE.BoxGeometry(0.02, 0.38, 0.02), cyanGlowMat).position.set(bx, 0.16, 0.092);
        const head = addMesh(new THREE.SphereGeometry(0.16, 20, 16), brushedSilverMat);
        head.position.set(bx, 0.4, 0.04);
      });
    } else if (isSonyBuds) {
      // Compact matte pill case + stemless rounded domes with copper/gold mic accent
      addMesh(makeRoundedSlab(1.48, 0.88, 0.56, 0.38, 0.09), shellMat).position.y = -0.2;
      const lid = addMesh(makeRoundedSlab(1.48, 0.36, 0.56, 0.24, 0.07), shellMat);
      lid.position.set(0, 0.34, -0.34);
      lid.rotation.x = -0.66;
      [-0.32, 0.32].forEach((bx) => {
        addMesh(new THREE.SphereGeometry(0.22, 24, 20), shellMat).position.set(bx, 0.24, 0.04);
        const mic = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16), brassMat);
        mic.rotation.x = Math.PI / 2;
        mic.position.set(bx, 0.24, 0.245);
      });
    } else {
      // AirPods Pro 2 (USB-C) exact glossy case + metallic hinge + lanyard loop
      addMesh(makeRoundedSlab(1.48, 0.96, 0.58, 0.34, 0.08), matteWhiteMat).position.y = -0.2;
      const lid = addMesh(makeRoundedSlab(1.48, 0.42, 0.56, 0.24, 0.07), matteWhiteMat);
      lid.position.set(0, 0.38, -0.36);
      lid.rotation.x = -0.68;
      addMesh(new THREE.BoxGeometry(0.64, 0.11, 0.04), chromeMat).position.set(0, 0.16, -0.3);
      addMesh(new THREE.TorusGeometry(0.08, 0.018, 12, 20), chromeMat).position.set(0.76, -0.02, 0);
      const led = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 16), greenGlowMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(0, -0.04, 0.292);
      addMesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), darkMetalMat).position.set(0, -0.68, 0);
      [-0.32, 0.32].forEach((bx) => {
        const head = addMesh(new THREE.SphereGeometry(0.18, 24, 20), matteWhiteMat);
        head.scale.set(1.12, 0.94, 0.92);
        head.position.set(bx, 0.34, 0.04);
        addMesh(new THREE.CylinderGeometry(0.05, 0.042, 0.44, 20), matteWhiteMat).position.set(bx, 0.07, 0.06);
        const tip = addMesh(new THREE.SphereGeometry(0.11, 20, 16), rubberMat);
        tip.scale.set(0.85, 0.85, 1.25);
        tip.position.set(bx + (bx > 0 ? 0.12 : -0.12), 0.34, 0.18);
      });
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
    const isMomentum = id.includes('momentum');
    defaultCameraPos = new THREE.Vector3(2.3, 0.72, 3.35);

    const canopyTex = trackTex(makeMeshCanopyTexture(maxAniso));
    const bandMat = isMax
      ? trackMat(new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.76, metalness: 0.05 }))
      : isMomentum
        ? trackMat(new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.82 }))
        : rubberMat;

    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.96, 0.18, 0),
      new THREE.Vector3(-0.88, 0.98, 0),
      new THREE.Vector3(0, 1.32, 0),
      new THREE.Vector3(0.88, 0.98, 0),
      new THREE.Vector3(0.96, 0.18, 0),
    ]);
    addMesh(new THREE.TubeGeometry(bandCurve, 44, isMax ? 0.145 : 0.115, 20, false), bandMat);

    [-1, 1].forEach((side) => {
      const stem = addMesh(
        new THREE.CylinderGeometry(0.052, 0.058, 0.58, 20),
        isMax ? chromeMat : bodyMat
      );
      stem.position.set(side * 0.98, -0.02, 0);

      const cup = addMesh(
        new THREE.CylinderGeometry(isMax ? 0.42 : 0.4, isMax ? 0.44 : 0.45, 0.23, 40),
        bodyMat
      );
      cup.rotation.z = Math.PI / 2;
      cup.scale.set(1, 1, isBeats ? 1.06 : 1.2);
      cup.position.set(side * 0.94, -0.46, 0);

      const pad = addMesh(new THREE.TorusGeometry(0.36, 0.135, 20, 40), rubberMat);
      pad.rotation.y = Math.PI / 2;
      pad.scale.set(isBeats ? 1.04 : 1.18, 1, 1);
      pad.position.set(side * 0.77, -0.46, 0);

      if (isBeats) {
        addBrandDecal('beats', side * 1.07, -0.46, 0, 0.36, 0.36, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#FFFFFF',
        });
      } else if (id.includes('xm5')) {
        addBrandDecal('sony', side * 1.02, -0.02, 0.04, 0.3, 0.09, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#C8D0DC',
        });
      } else if (id.includes('quietcomfort')) {
        addBrandDecal('bose', side * 1.07, -0.46, 0, 0.32, 0.1, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#E5E7EB',
        });
      } else if (isMomentum) {
        addBrandDecal('sennheiser', side * 1.07, -0.46, 0, 0.44, 0.12, {
          rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
          color: '#D4DAE4',
        });
      }
      if (isMax && side === 1) {
        // Iconic AirPods Max knurled Digital Crown & Noise Control button on right aluminum earcup
        addMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.08, 28), knurledChromeMat).position.set(0.96, -0.02, 0.18);
        addMesh(new THREE.BoxGeometry(0.04, 0.022, 0.12), chromeMat).position.set(0.96, -0.04, -0.14);
      }
      const ancMic = addMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 20), chromeMat);
      ancMic.rotation.z = Math.PI / 2;
      ancMic.position.set(side * 1.055, -0.26, 0.12);
    });
  } else if (id.includes('marshall')) {
    defaultCameraPos = new THREE.Vector3(2.15, 0.9, 3.25);
    addMesh(makeRoundedSlab(2.38, 1.38, 1.02, 0.07, 0.024), leatherMat);
    const meshTex = trackTex(makeSpeakerMeshTexture(maxAniso, true));
    addMesh(
      makeRoundedSlab(2.2, 1.12, 0.05, 0.04, 0.008),
      trackMat(new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.72 }))
    ).position.set(0, 0.06, 0.51);
    addMesh(new THREE.BoxGeometry(2.22, 0.085, 0.03), brassMat).position.set(0, -0.56, 0.515);
    addBrandDecal('marshall', 0, 0.06, 0.555, 0.92, 0.28, { opacity: 1 });
    addMesh(new THREE.BoxGeometry(1.48, 0.025, 0.28), brassMat).position.set(0, 0.695, 0.24);
    [-0.36, 0, 0.36].forEach((kx) => {
      addMesh(new THREE.CylinderGeometry(0.08, 0.085, 0.11, 28), knurledBrassMat).position.set(kx, 0.75, 0.24);
    });
    // Authentic brass flip power toggle switch
    const toggle = addMesh(new THREE.CylinderGeometry(0.02, 0.024, 0.1, 14), brassMat);
    toggle.position.set(-0.62, 0.74, 0.24);
    toggle.rotation.x = 0.25;
    addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), redAccentMat).position.set(0.62, 0.72, 0.24);
    [-0.95, 0.95].forEach((fx) => {
      [-0.34, 0.34].forEach((fz) => {
        addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), darkMetalMat).position.set(fx, -0.71, fz);
      });
    });
  } else if (id.includes('speaker')) {
    const isBoombox = id.includes('boombox');
    defaultCameraPos = new THREE.Vector3(2.25, 0.85, 3.4);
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

    const cylRadius = isBoombox ? 0.64 : 0.56;
    const cylLen = isBoombox ? 2.52 : 2.24;
    const cyl = addMesh(new THREE.CylinderGeometry(cylRadius, cylRadius, cylLen, 40), weaveMat);
    cyl.rotation.z = Math.PI / 2;

    // Authentic orange/white raised JBL front badge
    addBrandDecal('jbl', 0, 0, cylRadius + 0.006, isBoombox ? 0.88 : 0.72, isBoombox ? 0.3 : 0.24, {
      opacity: 1,
    });

    [-cylLen / 2 - 0.01, cylLen / 2 + 0.01].forEach((ex) => {
      const rad = addMesh(
        new THREE.CylinderGeometry(cylRadius - 0.1, cylRadius - 0.04, 0.09, 32),
        darkMetalMat
      );
      rad.rotation.z = Math.PI / 2;
      rad.position.x = ex;
      const ring = addMesh(new THREE.TorusGeometry(cylRadius - 0.14, 0.026, 16, 36), orangeAccentMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = ex > 0 ? ex + 0.048 : ex - 0.048;
    });

    if (isBoombox) {
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.78, 0.54, 0),
        new THREE.Vector3(-0.62, 1.02, 0),
        new THREE.Vector3(0, 1.12, 0),
        new THREE.Vector3(0.62, 1.02, 0),
        new THREE.Vector3(0.78, 0.54, 0),
      ]);
      addMesh(new THREE.TubeGeometry(handleCurve, 28, 0.075, 16, false), brushedSilverMat);
      // Orange silicone grip underside
      addMesh(new THREE.BoxGeometry(0.95, 0.06, 0.11), orangeAccentMat).position.set(0, 1.05, 0);
    }
    addMesh(makeRoundedSlab(1.2, 0.08, 0.44, 0.04, 0.015), rubberMat).position.set(0, -cylRadius + 0.02, 0);
  } else if (id.includes('mic')) {
    defaultCameraPos = new THREE.Vector3(2.25, 0.85, 3.1);
    const barrel = addMesh(new THREE.CylinderGeometry(0.32, 0.32, 1.56, 36), darkMetalMat);
    barrel.rotation.x = Math.PI / 2;
    const foam = addMesh(new THREE.CylinderGeometry(0.325, 0.325, 0.56, 36), leatherMat);
    foam.rotation.x = Math.PI / 2;
    foam.position.z = 0.72;
    addMesh(new THREE.TorusGeometry(0.325, 0.024, 14, 36), chromeMat).position.z = 0.44;
    // Crisp white SHURE side wordmarks on left/right barrel
    [1, -1].forEach((side) => {
      addBrandDecal('shure', side * 0.324, 0.02, -0.18, 0.52, 0.15, {
        rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
        color: '#E5E7EB',
      });
    });
    const yoke = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 0, 0),
      new THREE.Vector3(-0.46, -0.62, 0),
      new THREE.Vector3(0, -0.8, 0),
      new THREE.Vector3(0.46, -0.62, 0),
      new THREE.Vector3(0.44, 0, 0),
    ]);
    addMesh(new THREE.TubeGeometry(yoke, 28, 0.046, 14, false), chromeMat);
    addMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.46, 20), darkMetalMat).position.y = -1.0;

  /* ------------------------------------------------------------------------ */
  /* 5. WEARABLES, TABLETS & VR (9 exact official hardware builds)            */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('apple-watch')) {
    const isUltra = id.includes('ultra');
    defaultCameraPos = new THREE.Vector3(1.9, 0.8, 3.0);
    addMesh(makeRoundedSlab(1.22, 1.44, isUltra ? 0.35 : 0.24, 0.3, 0.055), bodyMat);
    if (isUltra) {
      addMesh(makeRoundedSlab(1.12, 1.34, 0.06, 0.24, 0.018), chromeMat).position.z = 0.175;
    }
    addOffDisplay(0.96, 1.16, isUltra ? 0.208 : 0.125, { bezelPad: 0.06 });

    if (isUltra) {
      addMesh(makeRoundedSlab(0.18, 0.82, 0.24, 0.07, 0.025), bodyMat).position.set(0.62, 0.02, 0);
      addMesh(new THREE.BoxGeometry(0.06, 0.28, 0.11), orangeAccentMat).position.set(-0.62, 0, 0);
    }
    const crown = addMesh(new THREE.CylinderGeometry(isUltra ? 0.115 : 0.088, isUltra ? 0.115 : 0.088, 0.14, 32), knurledChromeMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(isUltra ? 0.71 : 0.64, 0.22, 0);

    [1, -1].forEach((dir) => {
      const strap = addMesh(makeRoundedSlab(0.86, 0.94, 0.125, 0.12, 0.024), rubberMat);
      strap.position.set(0, dir * 1.04, -0.1);
      strap.rotation.x = dir * 0.28;
    });
  } else if (id.includes('watch') || id.includes('fenix')) {
    const isGarmin = id.includes('fenix');
    const isRound = id.includes('pixel-watch') || id.includes('watch-7');
    const isUltra = id.includes('ultra');
    defaultCameraPos = new THREE.Vector3(1.9, 0.8, 3.05);
    if (isRound || isGarmin) {
      const casing = addMesh(new THREE.CylinderGeometry(0.68, 0.68, isGarmin ? 0.36 : 0.28, 48), bodyMat);
      casing.rotation.x = Math.PI / 2;
    } else {
      addMesh(makeRoundedSlab(1.32, 1.32, 0.3, 0.42, 0.055), bodyMat);
    }

    addMesh(new THREE.TorusGeometry(0.56, isGarmin ? 0.072 : 0.055, 16, 48), brushedSilverMat).position.z = isGarmin ? 0.19 : 0.16;
    const face = addMesh(new THREE.CircleGeometry(0.52, 48), offGlassMat);
    face.position.z = isGarmin ? 0.205 : 0.175;

    if (isGarmin) {
      // Garmin fēnix 8 visible 6 bezel screws + 5-button rugged guard layout
      for (let si = 0; si < 6; si++) {
        const ang = (si / 6) * Math.PI * 2 + Math.PI / 6;
        const screw = addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6), chromeMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(Math.cos(ang) * 0.57, Math.sin(ang) * 0.57, 0.225);
      }
      addBrandDecal('garmin', 0, -0.82, -0.02, 0.44, 0.13, { rotX: -0.28, color: '#8A96AD' });
      [-0.72, 0.72].forEach((sx, si) => {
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
      const qBtn = addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 20), orangeAccentMat);
      qBtn.rotation.z = Math.PI / 2;
      qBtn.position.set(0.7, 0, 0);
    } else {
      const crown = addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 24), chromeMat);
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0.7, 0.05, 0);
    }

    [1, -1].forEach((dir) => {
      const strap = addMesh(makeRoundedSlab(0.84, 0.94, 0.12, 0.12, 0.024), rubberMat);
      strap.position.set(0, dir * 1.02, -0.1);
      strap.rotation.x = dir * 0.28;
    });
  } else if (id.includes('vision') || id.includes('quest')) {
    defaultCameraPos = new THREE.Vector3(2.2, 0.8, 3.2);
    addMesh(makeRoundedSlab(1.94, 0.86, 0.54, 0.38, 0.085), matteWhiteMat).position.z = 0.1;
    [-0.58, 0, 0.58].forEach((px) => {
      addMesh(makeRoundedSlab(0.24, 0.44, 0.055, 0.11, 0.016), darkMetalMat).position.set(px, 0, 0.38);
      const lens = addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 20), opticMatBlue);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(px, 0.09, 0.415);
    });
    addBrandDecal('meta', 0, 0.3, 0.376, 0.18, 0.18, { color: '#3B4254' });
    const strap = addMesh(new THREE.TorusGeometry(0.92, 0.12, 18, 44, Math.PI * 1.1), rubberMat);
    strap.rotation.x = Math.PI / 2;
    strap.rotation.z = Math.PI * 0.95;
    strap.position.set(0, 0, -0.18);
  } else if (id.includes('slate') || id.includes('tab-') || id.includes('ipad')) {
    defaultCameraPos = new THREE.Vector3(1.95, 0.85, 3.5);
    const isUltraTab = id.includes('s10-ultra');
    const tabW = isUltraTab ? 2.58 : 1.9;
    const tabH = isUltraTab ? 1.72 : 2.54;
    addMesh(makeRoundedSlab(tabW, tabH, 0.064, 0.14, 0.012), bodyMat);

    addOffDisplay(tabW - 0.16, tabH - 0.16, 0.036, { bezelPad: 0.09, cutout: 'dot' });

    // Official rear brand logo + camera array + Smart Connector 3-pin dots + magnetic stylus
    addBrandDecal(isUltraTab ? 'samsung' : 'apple', 0, 0, -0.036, isUltraTab ? 0.68 : 0.36, isUltraTab ? 0.2 : 0.36, {
      rotY: Math.PI,
    });
    if (!isUltraTab) {
      [-0.14, 0, 0.14].forEach((cx) => {
        const pin = addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 14), brushedSilverMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(cx, -tabH / 2 + 0.22, -0.035);
      });
    }
    addMesh(makeRoundedSlab(0.32, 0.32, 0.032, 0.07, 0.008), darkMetalMat).position.set(-tabW / 2 + 0.28, tabH / 2 - 0.28, -0.04);
    addCameraLens(-tabW / 2 + 0.23, tabH / 2 - 0.23, -0.05, 0.064, 0.022, false);

    const pencil = addMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.85, 20), matteWhiteMat);
    if (isUltraTab) {
      pencil.rotation.z = Math.PI / 2;
      pencil.position.set(0, tabH / 2 + 0.075, 0.01);
    } else {
      pencil.position.set(tabW / 2 + 0.055, 0, 0.01);
    }

  /* ------------------------------------------------------------------------ */
  /* 6. CREATOR GEAR (7 exact official camera/drone/gimbal designs)           */
  /* ------------------------------------------------------------------------ */
  } else if (id.includes('drone')) {
    defaultCameraPos = new THREE.Vector3(2.45, 1.45, 3.05);
    addMesh(makeRoundedSlab(0.7, 0.36, 1.52, 0.18, 0.065), brushedSilverMat);
    addBrandDecal('dji', 0, 0.185, 0, 0.34, 0.12, { rotX: -Math.PI / 2, color: '#2B303A' });
    [-0.18, 0.18].forEach((ox) => {
      addMesh(new THREE.SphereGeometry(0.085, 20, 16), opticMatBlue).position.set(ox, 0.06, 0.72);
    });
    addMesh(new THREE.SphereGeometry(0.18, 24, 18), darkMetalMat).position.set(0, -0.14, 0.7);
    const lens = addMesh(new THREE.CylinderGeometry(0.092, 0.092, 0.11, 24), opticMatPurple);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.14, 0.85);

    (
      [
        [-1.12, 0.74],
        [1.12, 0.74],
        [-1.12, -0.74],
        [1.12, -0.74],
      ] as [number, number][]
    ).forEach(([ax, az]) => {
      const armCurve = new THREE.LineCurve3(
        new THREE.Vector3(ax > 0 ? 0.28 : -0.28, 0.02, az > 0 ? 0.32 : -0.32),
        new THREE.Vector3(ax, 0.06, az)
      );
      addMesh(new THREE.TubeGeometry(armCurve, 4, 0.056, 12, false), brushedSilverMat);
      addMesh(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 20), darkMetalMat).position.set(ax, 0.1, az);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(ax, 0.18, az);
      rotorGroup.add(
        new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.015, 0.078)), darkMetalMat),
        new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.078, 0.015, 0.84)), darkMetalMat)
      );
      const tip1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.016, 0.08)), orangeAccentMat);
      tip1.position.x = 0.38;
      rotorGroup.add(tip1);
      group.add(rotorGroup);
      spinParts.push(rotorGroup);
    });
  } else if (id.includes('gopro') || id.includes('action')) {
    defaultCameraPos = new THREE.Vector3(2.1, 0.8, 3.0);
    addMesh(makeRoundedSlab(1.56, 1.12, 0.68, 0.14, 0.045), darkMetalMat);
    const frontLcd = addOffDisplay(0.56, 0.56, 0.346, { bezelPad: 0.04 });
    frontLcd.position.set(-0.34, 0.02, 0.346);
    // Turned-off full-width rear touchscreen LCD + crisp GoPro wordmark
    const rearLcd = addOffDisplay(1.36, 0.88, -0.346, { bezelPad: 0.06 });
    rearLcd.rotation.y = Math.PI;
    addBrandDecal('gopro', -0.34, -0.44, 0.347, 0.42, 0.12, { color: '#D4DAE4' });
    // Vertical heat-sink cooling fins under front lens (HERO13 signature)
    [-0.22, -0.1, 0.02, 0.14, 0.26].forEach((fx) => {
      addMesh(new THREE.BoxGeometry(0.03, 0.18, 0.04), brushedSilverMat).position.set(fx - 0.36, -0.38, 0.348);
    });
    addMesh(makeRoundedSlab(0.68, 0.68, 0.18, 0.14, 0.025), rubberMat).position.set(0.34, 0.06, 0.38);
    const lens = addMesh(new THREE.CylinderGeometry(0.24, 0.25, 0.08, 32), opticMatBlue);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.34, 0.06, 0.48);
    addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24), redAccentMat).position.set(0.42, 0.59, 0);
    [-0.18, 0.18].forEach((mx) => {
      addMesh(new THREE.BoxGeometry(0.08, 0.2, 0.24), brushedSilverMat).position.set(mx, -0.64, 0);
    });
  } else if (id.includes('pocket') || id.includes('osmo')) {
    defaultCameraPos = new THREE.Vector3(2.15, 0.75, 3.15);
    addMesh(makeRoundedSlab(0.62, 1.62, 0.48, 0.12, 0.03), darkMetalMat).position.set(0, -0.46, 0);
    addOffDisplay(0.86, 0.46, 0.255, { y: -0.02, bezelPad: 0.05 });
    addMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 20), redAccentMat).position.set(0.1, -0.62, 0.25);
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 20), chromeMat).position.set(-0.1, -0.62, 0.25);
    addMesh(makeRoundedSlab(0.18, 0.56, 0.2, 0.06, 0.015), brushedSilverMat).position.set(-0.16, 0.62, -0.08);
    addMesh(makeRoundedSlab(0.56, 0.46, 0.44, 0.12, 0.025), darkMetalMat).position.set(0, 0.88, 0.04);
    const lens = addMesh(new THREE.CylinderGeometry(0.17, 0.18, 0.08, 32), opticMatPurple);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.88, 0.28);
  } else {
    // Official Mirrorless & Rangefinder Cameras: Sony Alpha 7 IV, Canon R6 II, Fujifilm X100VI, Sony ZV-E10 II
    const isFuji = id.includes('fujifilm');
    const isCanon = id.includes('canon');
    const isZv = id.includes('zv-e10');
    defaultCameraPos = new THREE.Vector3(2.25, 0.8, 3.25);

    // Body shell (two-tone silver top plate on Fujifilm X100VI)
    addMesh(makeRoundedSlab(1.9, 1.18, 0.64, 0.085, 0.03), isFuji ? leatherMat : darkMetalMat);
    if (isFuji) {
      addMesh(makeRoundedSlab(1.92, 0.32, 0.65, 0.075, 0.02), brushedSilverMat).position.set(0, 0.45, 0);
      addMesh(makeRoundedSlab(0.28, 0.16, 0.04, 0.03, 0.008), chromeMat).position.set(0.62, 0.46, 0.34);
      addBrandDecal('fujifilm', 0, 0.48, 0.335, 0.62, 0.16, { color: '#1A1E24' });
    } else if (isCanon) {
      addBrandDecal('canon', -0.08, 0.66, 0.295, 0.52, 0.15);
    } else {
      addBrandDecal('sony', -0.08, 0.66, 0.295, 0.52, 0.14);
    }

    if (!isFuji) {
      addMesh(makeRoundedSlab(0.44, 1.14, 0.34, 0.15, 0.03), rubberMat).position.set(0.78, -0.02, 0.35);
    }
    if (!isFuji && !isZv) {
      addMesh(makeRoundedSlab(0.7, 0.34, 0.56, 0.06, 0.025), darkMetalMat).position.set(-0.08, 0.69, -0.02);
      addMesh(new THREE.BoxGeometry(0.28, 0.04, 0.24), chromeMat).position.set(-0.08, 0.87, -0.02);
    }
    if (isZv) {
      // Top furry directional mic capsule + big red REC button
      addMesh(makeRoundedSlab(0.62, 0.14, 0.32, 0.06, 0.015), rubberMat).position.set(-0.08, 0.64, 0.02);
      addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 18), redAccentMat).position.set(0.46, 0.62, 0.08);
    }

    // Knurled top exposure/mode dials & multi-interface hot shoe
    addMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.13, 32), knurledChromeMat).position.set(0.62, 0.64, -0.04);
    addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 32), knurledDarkMat).position.set(-0.68, 0.62, -0.04);

    // Turned-off rear articulated LCD + control wheel & buttons for realistic 360° camera inspection
    const camRearLcd = addOffDisplay(1.06, 0.72, -0.326, { bezelPad: 0.06 });
    camRearLcd.position.set(-0.24, -0.04, -0.326);
    camRearLcd.rotation.y = Math.PI;
    const wheelBack = addMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 28), knurledDarkMat);
    wheelBack.rotation.x = Math.PI / 2;
    wheelBack.position.set(0.58, -0.12, -0.326);
    [-0.4, 0.4].forEach((by, bi) => {
      const btn = addMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 18), bi === 0 ? redAccentMat : chromeMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0.58, 0.28 + by * 0.22, -0.326);
    });

    // Brand-signature lens barrel + knurled zoom/focus grip rings + mount ring color
    const barrelLen = isFuji ? 0.28 : isZv ? 0.42 : 0.84;
    const barrel = addMesh(
      new THREE.CylinderGeometry(isFuji ? 0.42 : 0.47, isFuji ? 0.44 : 0.49, barrelLen, 48),
      isFuji ? brushedSilverMat : darkMetalMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.08, -0.04, 0.32 + barrelLen / 2);

    const mountRingMat = isCanon ? redAccentMat : isFuji ? brushedSilverMat : orangeAccentMat;
    addMesh(new THREE.TorusGeometry(isFuji ? 0.42 : 0.475, 0.022, 16, 48), mountRingMat).position.set(-0.08, -0.04, 0.33);
    if (!isFuji) {
      addMesh(new THREE.TorusGeometry(0.476, 0.032, 16, 48), knurledDarkMat).position.set(-0.08, -0.04, 0.32 + barrelLen * 0.56);
      addMesh(new THREE.TorusGeometry(0.468, 0.022, 14, 48), knurledDarkMat).position.set(-0.08, -0.04, 0.32 + barrelLen * 0.84);
    }
    const optic = addMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 44), opticMatPurple);
    optic.rotation.x = Math.PI / 2;
    optic.position.set(-0.08, -0.04, 0.32 + barrelLen + 0.01);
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
