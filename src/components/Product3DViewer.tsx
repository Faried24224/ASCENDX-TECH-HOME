import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw, SunMedium, Upload, X } from 'lucide-react';
import { GadgetProduct } from '../data/mockups';
import { buildProductModel, ProductModelHandle } from './product3dBuilders';

interface Product3DViewerProps {
  product: GadgetProduct;
  colorHex: string;
}

type LightingPreset = 'studio' | 'neon' | 'daylight';

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export const Product3DViewer: React.FC<Product3DViewerProps> = ({ product, colorHex }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modelRef = useRef<ProductModelHandle | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetCamRef = useRef<THREE.Vector3 | null>(null);
  const autoRotateRef = useRef<boolean>(!isSoftwareGl);
  const explodeTargetRef = useRef<number>(0);
  const explodeCurrRef = useRef<number>(0);
  const requestRenderRef = useRef<() => void>(() => {});
  const lightsRef = useRef<{
    scene?: THREE.Scene;
    key?: THREE.DirectionalLight;
    rimA?: THREE.DirectionalLight;
    rimB?: THREE.DirectionalLight;
    hemi?: THREE.HemisphereLight;
    pedestalMat?: THREE.MeshStandardMaterial;
    rimRingMat?: THREE.MeshStandardMaterial;
  }>({});

  const [autoRotate, setAutoRotate] = useState(!isSoftwareGl);
  const [explodePct, setExplodePct] = useState(0);
  const [hasExplode, setHasExplode] = useState(false);
  const [lighting, setLighting] = useState<LightingPreset>('studio');
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [customModel, setCustomModel] = useState<{ url: string; name: string } | null>(null);
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [modelMessage, setModelMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);

  // Clear uploaded .glb when switching products
  useEffect(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setCustomModel(null);
    setModelStatus('idle');
    setModelMessage(null);
  }, [product.id]);

  // Revoke any object URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  const resolvedModelUrl = customModel?.url ?? product.modelUrl ?? null;

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setModelStatus('error');
      setModelMessage('Choose a .glb or .gltf 3D model file.');
      return;
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    activeObjectUrlRef.current = url;
    setModelMessage(null);
    setCustomModel({ url, name: file.name });
  };

  const clearCustomModel = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
    setCustomModel(null);
    setModelStatus('idle');
    setModelMessage(null);
  };

  // Sync exploded view slider target
  useEffect(() => {
    explodeTargetRef.current = explodePct / 100;
    requestRenderRef.current();
  }, [explodePct]);

  // Sync live color swatch updates directly onto PBR materials without tearing down WebGL
  useEffect(() => {
    const handle = modelRef.current;
    if (!handle) return;
    handle.primaryMaterials.forEach((m) => {
      m.color.set(colorHex);
    });
    requestRenderRef.current();
  }, [colorHex]);

  // Sync studio lighting presets live
  useEffect(() => {
    const { scene, key, rimA, rimB, hemi, pedestalMat, rimRingMat } = lightsRef.current;
    if (!scene || !key || !rimA || !rimB || !hemi) return;
    if (lighting === 'studio') {
      scene.background = new THREE.Color('#0E1118');
      scene.fog = new THREE.Fog('#0E1118', 10, 22);
      hemi.color.set(0xeef4ff);
      hemi.groundColor.set(0x232732);
      hemi.intensity = 1.05;
      key.color.set(0xfffaf2);
      key.intensity = 2.65;
      rimA.color.set(0xd9ecff);
      rimA.intensity = 1.65;
      rimB.color.set(0xf5e8dc);
      rimB.intensity = 1.15;
      if (pedestalMat) {
        pedestalMat.color.set(0x131722);
        pedestalMat.roughness = 0.34;
      }
      if (rimRingMat) {
        rimRingMat.color.set(0x3a4358);
        rimRingMat.emissive.set(0x000000);
        rimRingMat.emissiveIntensity = 0;
      }
    } else if (lighting === 'neon') {
      scene.background = new THREE.Color('#060711');
      scene.fog = new THREE.Fog('#060711', 9, 20);
      hemi.color.set(0xc2e9ff);
      hemi.groundColor.set(0x28102f);
      hemi.intensity = 0.82;
      key.color.set(0xeef6ff);
      key.intensity = 2.1;
      rimA.color.set(0x00f0ff);
      rimA.intensity = 2.35;
      rimB.color.set(0xff2e93);
      rimB.intensity = 1.95;
      if (pedestalMat) {
        pedestalMat.color.set(0x090c18);
        pedestalMat.roughness = 0.24;
      }
      if (rimRingMat) {
        rimRingMat.color.set(0x00f0ff);
        rimRingMat.emissive.set(0x00f0ff);
        rimRingMat.emissiveIntensity = 0.65;
      }
    } else {
      scene.background = new THREE.Color('#DDE2EA');
      scene.fog = new THREE.Fog('#DDE2EA', 12, 24);
      hemi.color.set(0xffffff);
      hemi.groundColor.set(0xb5bcc8);
      hemi.intensity = 1.45;
      key.color.set(0xffffff);
      key.intensity = 2.45;
      rimA.color.set(0xf5f8ff);
      rimA.intensity = 1.15;
      rimB.color.set(0xfff4e8);
      rimB.intensity = 0.9;
      if (pedestalMat) {
        pedestalMat.color.set(0xcfd6e0);
        pedestalMat.roughness = 0.55;
      }
      if (rimRingMat) {
        rimRingMat.color.set(0x9aa4b4);
        rimRingMat.emissive.set(0x000000);
        rimRingMat.emissiveIntensity = 0;
      }
    }
    requestRenderRef.current();
  }, [lighting]);

  // Sync auto-rotate flag
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate && !isSoftwareGl;
    }
    requestRenderRef.current();
  }, [autoRotate]);

  // Mount WebGL scene once per selected product
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 440;
    const height = mount.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1118');
    scene.fog = new THREE.Fog('#0E1118', 10, 22);

    // Telephoto 29° product-photography lens avoids wide-angle distortion
    const camera = new THREE.PerspectiveCamera(29, width / height, 0.1, 45);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Photographic 3-point commercial studio rig with tight shadow frustum
    const hemi = new THREE.HemisphereLight(0xeef4ff, 0x232732, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.65);
    keyLight.position.set(4.6, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3.5;
    scene.add(keyLight);

    const rimA = new THREE.DirectionalLight(0xd9ecff, 1.65);
    rimA.position.set(-4.6, 2.8, -3.4);
    scene.add(rimA);

    const rimB = new THREE.DirectionalLight(0xf5e8dc, 1.15);
    rimB.position.set(3.8, 0.2, -4.2);
    scene.add(rimB);

    // Elongated studio softbox panels for photoreal metallic & glass bevel highlights (GPU only)
    const softboxes: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const sbLeft = new THREE.RectAreaLight(0xf2f7ff, 4.4, 2.4, 6.2);
      sbLeft.position.set(-3.8, 1.9, 2.6);
      sbLeft.lookAt(0, 0, 0);
      scene.add(sbLeft);
      softboxes.push(sbLeft);

      const sbRight = new THREE.RectAreaLight(0xfff8f0, 3.0, 2.2, 5.4);
      sbRight.position.set(4.0, 1.4, 2.2);
      sbRight.lookAt(0, 0, 0);
      scene.add(sbRight);
      softboxes.push(sbRight);

      const sbTop = new THREE.RectAreaLight(0xffffff, 3.6, 5.6, 2.2);
      sbTop.position.set(0.2, 4.6, 1.4);
      sbTop.lookAt(0, 0, 0);
      scene.add(sbTop);
      softboxes.push(sbTop);
    }

    // Build brand-accurate procedural 3D hardware model immediately (also acts as fallback)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const model = buildProductModel(product, colorHex, maxAniso);
    modelRef.current = model;
    setHasExplode(model.explodeLayers.length > 0 && !resolvedModelUrl);
    setExplodePct(0);
    explodeTargetRef.current = 0;
    explodeCurrRef.current = 0;
    scene.add(model.group);

    let activeGltfRoot: THREE.Object3D | null = null;
    const disposeGltf = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : mesh.material
          ? [mesh.material]
          : [];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.normalMap?.dispose();
          std.roughnessMap?.dispose();
          std.metalnessMap?.dispose();
          std.bumpMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        });
      });
    };

    // Grounded official-page cyclorama plinth + crisp radial contact shadow
    const box = new THREE.Box3().setFromObject(model.group);
    const floorY = box.min.y - 0.14;

    const pedestalGeo = new THREE.CylinderGeometry(2.35, 2.42, 0.055, 80);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x131722,
      metalness: 0.42,
      roughness: 0.34,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = floorY - 0.03;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const rimRingGeo = new THREE.TorusGeometry(2.36, 0.006, 12, 96);
    const rimRingMat = new THREE.MeshStandardMaterial({
      color: 0x3a4358,
      metalness: 0.72,
      roughness: 0.25,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = floorY - 0.002;
    scene.add(rimRing);

    lightsRef.current = { scene, key: keyLight, rimA, rimB, hemi, pedestalMat, rimRingMat };

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d')!;
    const sgrad = sctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    sgrad.addColorStop(0, 'rgba(0,0,0,0.74)');
    sgrad.addColorStop(0.5, 'rgba(0,0,0,0.28)');
    sgrad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(3.6, 3.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = floorY + 0.002;
    scene.add(shadowPlane);

    const placePedestalForObject = (target: THREE.Object3D) => {
      const targetBox = new THREE.Box3().setFromObject(target);
      const targetFloorY = targetBox.min.y - 0.14;
      pedestal.position.y = targetFloorY - 0.03;
      rimRing.position.y = targetFloorY - 0.002;
      shadowPlane.position.y = targetFloorY + 0.002;
    };

    // Load optional licensed .glb / .gltf asset when configured or uploaded
    if (resolvedModelUrl) {
      setModelStatus('loading');
      setModelMessage(null);
      const loader = new GLTFLoader();
      loader.load(
        resolvedModelUrl,
        (gltf) => {
          if (disposed) {
            disposeGltf(gltf.scene);
            return;
          }
          const root = gltf.scene;
          const rawBox = new THREE.Box3().setFromObject(root);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const rawCenter = rawBox.getCenter(new THREE.Vector3());
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
          const scale = 2.15 / maxDim;
          root.scale.setScalar(scale);
          root.position.set(
            -rawCenter.x * scale,
            -rawCenter.y * scale,
            -rawCenter.z * scale
          );
          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = !isSoftwareGl;
              mesh.receiveShadow = !isSoftwareGl;
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : mesh.material
                ? [mesh.material]
                : [];
              mats.forEach((m) => {
                const std = m as THREE.MeshStandardMaterial;
                if (std.map) std.map.anisotropy = maxAniso;
              });
            }
          });
          scene.remove(model.group);
          activeGltfRoot = root;
          scene.add(root);
          placePedestalForObject(root);
          setHasExplode(false);
          setModelStatus('loaded');
          requestRender();
        },
        undefined,
        () => {
          if (disposed) return;
          setModelStatus('error');
          setModelMessage('Could not load that 3D file. Showing built-in studio model.');
          setHasExplode(model.explodeLayers.length > 0);
          requestRender();
        }
      );
    }

    // Pull back slightly for telephoto 29° lens so hero fills viewport identically to official pages
    camera.position.copy(model.defaultCameraPos).multiplyScalar(1.22);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.25;
    controls.maxDistance = 7.4;
    controls.autoRotate = autoRotateRef.current && !isSoftwareGl;
    controls.autoRotateSpeed = 1.25;
    controls.target.set(0, 0, 0);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        let animating = false;
        if (targetCamRef.current) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            targetCamRef.current.x,
            6.5,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            targetCamRef.current.y,
            6.5,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            targetCamRef.current.z,
            6.5,
            dt
          );
          if (camera.position.distanceTo(targetCamRef.current) < 0.025) {
            camera.position.copy(targetCamRef.current);
            targetCamRef.current = null;
          } else {
            animating = true;
          }
        }

        if (model.explodeLayers.length > 0) {
          const prev = explodeCurrRef.current;
          const next = THREE.MathUtils.damp(prev, explodeTargetRef.current, 7.5, dt);
          if (Math.abs(next - explodeTargetRef.current) > 0.002) {
            explodeCurrRef.current = next;
            animating = true;
          } else {
            explodeCurrRef.current = explodeTargetRef.current;
          }
          model.explodeLayers.forEach((layer) => {
            layer.obj.position.set(
              layer.basePos.x + layer.offset.x * explodeCurrRef.current,
              layer.basePos.y + layer.offset.y * explodeCurrRef.current,
              layer.basePos.z + layer.offset.z * explodeCurrRef.current
            );
          });
        }

        if (model.spinParts.length > 0 && (autoRotateRef.current || animating)) {
          model.spinParts.forEach((p) => {
            p.rotation.y += dt * 8.5;
          });
          animating = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || animating || (autoRotateRef.current && !isSoftwareGl)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    controls.addEventListener('start', () => {
      targetCamRef.current = null;
    });
    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 440;
      const h = mount.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(mount);

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      model.dispose();
      if (activeGltfRoot) {
        scene.remove(activeGltfRoot);
        disposeGltf(activeGltfRoot);
        activeGltfRoot = null;
      }
      pedestalGeo.dispose();
      pedestalMat.dispose();
      rimRingGeo.dispose();
      rimRingMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      softboxes.forEach((sb) => sb.dispose());
      envTex.dispose();
      renderer.dispose();
      modelRef.current = null;
    };
    // Re-build scene cleanly when selected product or custom .glb changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id, resolvedModelUrl]);

  const jumpToView = (preset: 'front' | 'back' | 'side' | 'reset') => {
    const model = modelRef.current;
    if (!model) return;
    setAutoRotate(false);
    const dist = model.defaultCameraPos.length() * 1.22;
    if (preset === 'front') targetCamRef.current = new THREE.Vector3(0, 0.22, dist);
    if (preset === 'back') targetCamRef.current = new THREE.Vector3(0, 0.22, -dist);
    if (preset === 'side') targetCamRef.current = new THREE.Vector3(dist, 0.14, 0.18);
    if (preset === 'reset') targetCamRef.current = model.defaultCameraPos.clone().multiplyScalar(1.22);
    requestRenderRef.current();
  };

  if (contextLost) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0E1118] text-[#A6B2CF] p-6 text-center text-[13.5px]">
        3D graphics context is unavailable on this browser. Switch to Photo view above to
        inspect the product.
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#0E1118] select-none overflow-hidden">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={`Real-time photoreal 3D model of ${product.brand} ${product.name}`}
      />

      {/* Minimal top-left hint (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-col gap-1.5 max-w-[70%]">
        <div className="px-3 py-1.5 rounded-lg bg-[#0D1124]/92 border border-white/10 text-[11.5px] font-medium text-[#D2DCF4]">
          {modelStatus === 'loading'
            ? 'Loading .GLB 3D model…'
            : customModel && modelStatus === 'loaded'
            ? `Custom 3D: ${customModel.name}`
            : 'Drag to rotate 360° · Scroll to zoom'}
        </div>
        {modelMessage && (
          <div className="px-3 py-1 rounded-lg bg-[#2B1220]/95 border border-[#FF2E93]/40 text-[11px] text-[#FFB3D6]">
            {modelMessage}
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleGlbUpload}
        className="hidden"
        aria-label="Upload GLB or GLTF 3D model"
      />

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[95%]">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="mb-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t-lg rounded-b-sm bg-[#0D1124]/92 border border-white/12 text-[10.5px] font-semibold text-[#A6B2CF] hover:text-white cursor-pointer"
          aria-expanded={dockOpen}
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
              Hide controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
              Show controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-[#0C1022]/96 border border-white/14">
            {(
              [
                { id: 'front', label: 'Front' },
                { id: 'back', label: 'Back' },
                { id: 'side', label: 'Side' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => jumpToView(v.id)}
                className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#D2DCF4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                {v.label}
              </button>
            ))}

            <span className="w-px h-4 bg-white/12 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() =>
                setLighting((l) => (l === 'studio' ? 'neon' : l === 'neon' ? 'daylight' : 'studio'))
              }
              title="Switch studio lighting rig"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#E5ECFF] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap capitalize"
            >
              <SunMedium className="w-3 h-3 text-[#FF2E93]" aria-hidden="true" />
              <span>{lighting}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((a) => !a)}
              aria-label={autoRotate ? 'Pause auto rotation' : 'Start auto rotation'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#00F0FF] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              {autoRotate ? (
                <Pause className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{autoRotate ? 'Pause' : 'Spin'}</span>
            </button>

            <button
              type="button"
              onClick={() => jumpToView('reset')}
              aria-label="Reset 3D camera"
              className="p-1.5 rounded-lg text-[#D2DCF4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <span className="w-px h-4 bg-white/12 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Load your own licensed .glb or .gltf 3D model"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#D2DCF4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3 h-3 text-[#00F0FF]" aria-hidden="true" />
              <span className="hidden sm:inline">.GLB</span>
            </button>

            {customModel && (
              <button
                type="button"
                onClick={clearCustomModel}
                title="Remove custom 3D model and return to built-in model"
                aria-label="Remove custom 3D model"
                className="p-1.5 rounded-lg text-[#FF8DC2] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}

            {hasExplode && (
              <>
                <span className="w-px h-4 bg-white/12 mx-0.5 hidden sm:block" aria-hidden="true" />
                <label className="inline-flex items-center gap-2 px-2 py-1 text-[11px] font-medium text-[#C8D4F0] whitespace-nowrap">
                  <span>Layers</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={explodePct}
                    onChange={(e) => setExplodePct(Number(e.target.value))}
                    aria-label="Exploded view layers"
                    className="w-16 sm:w-20 accent-[#00F0FF] cursor-pointer"
                  />
                </label>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
