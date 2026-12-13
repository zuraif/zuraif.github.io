import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  PCB_CORNER_R,
  PCB_HEIGHT,
  PCB_PADS,
  PCB_SEGMENTS,
  PCB_THICKNESS,
  PCB_VIAS,
  PCB_WIDTH,
} from '../data/lastlinkPcbData';

export type ModuleKey = 'j3' | 'gps_patch' | 'u1' | 'u2' | 'j4' | 'u3' | 'enclosure';
type CameraPreset = 'desk' | 'front' | 'back' | 'side';
type MaskFinish = 'black' | 'green';

interface ModuleMeta {
  key: ModuleKey;
  ref: string;
  name: string;
  calloutTitle: string;
  calloutSub: string;
  side: 'F.Cu' | 'B.Cu' | 'CAD';
  coords: string;
  bus: string;
  dir: 1 | -1;
  seatedZ: number;
  anchorLocal: [number, number, number]; // local PCB coords (mm) for floating callout
}

const MODULES: ModuleMeta[] = [
  {
    key: 'j3',
    ref: 'J3',
    name: '0.96" I2C OLED Display',
    calloutTitle: '0.96" I2C OLED',
    calloutSub: '128×64 · SSD1306',
    side: 'F.Cu',
    coords: '(32.5, 96.5) mm',
    bus: 'I2C (SDA/SCL) · 1×04 Header',
    dir: 1,
    seatedZ: PCB_THICKNESS / 2 + 8.5,
    anchorLocal: [0, 37.5, 13],
  },
  {
    key: 'gps_patch',
    ref: 'ANT_GPS1',
    name: '25×25 mm Ceramic GPS Patch',
    calloutTitle: 'GPS Patch 25×25',
    calloutSub: 'Ceramic GNSS · IPEX',
    side: 'F.Cu',
    coords: '(32.5, 68.5) mm',
    bus: 'IPEX Coax via NOTCH_GPS',
    dir: 1,
    seatedZ: PCB_THICKNESS / 2 + 0.2,
    anchorLocal: [0, 9.5, 6],
  },
  {
    key: 'u1',
    ref: 'U1',
    name: 'ESP32-DevKitC (38-Pin)',
    calloutTitle: 'ESP32-WROOM-32',
    calloutSub: '38-Pin · Dual 1×19',
    side: 'B.Cu',
    coords: '(43.0, 27.25) mm',
    bus: '22.86 mm Pitch · Dual 1×19',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
    anchorLocal: [10.5, -31.75, -14],
  },
  {
    key: 'u2',
    ref: 'U2',
    name: 'Ra-02 SX1278 433 MHz LoRa',
    calloutTitle: 'Ra-02 SX1278',
    calloutSub: '433 MHz LoRa RF',
    side: 'B.Cu',
    coords: '(15.5, 42.0) mm',
    bus: 'SPI + DIO0 Wake · IPEX RF',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
    anchorLocal: [-17, -17, -14],
  },
  {
    key: 'j4',
    ref: 'J4',
    name: 'NEO-6M GNSS Module',
    calloutTitle: 'u-blox NEO-6M',
    calloutSub: 'UART2 GNSS Receiver',
    side: 'B.Cu',
    coords: '(51.5, 91.0) mm',
    bus: 'UART2 (RX2/TX2) · 1×04',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
    anchorLocal: [19, 32, -13],
  },
  {
    key: 'u3',
    ref: 'U3',
    name: 'TP4056 USB-C LiPo Charger',
    calloutTitle: 'TP4056 USB-C',
    calloutSub: '1A LiPo Charger',
    side: 'B.Cu',
    coords: '(18.0, 14.75) mm',
    bus: 'USB-C Flush · 1A Charge',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
    anchorLocal: [-14.5, -44.25, -13],
  },
  {
    key: 'enclosure',
    ref: 'ENC',
    name: 'Onshape Shell + 3 mm Acrylic Lid',
    calloutTitle: 'Onshape Shell',
    calloutSub: 'Matte PLA + 3 mm Lid',
    side: 'CAD',
    coords: '69.8 × 122.8 mm',
    bus: '4 × M2.5 Brass Inserts',
    dir: 1,
    seatedZ: 0,
    anchorLocal: [28, 45, 14],
  },
];

function blX(x: number) {
  return x - PCB_WIDTH / 2;
}
function blY(y: number) {
  return y - PCB_HEIGHT / 2;
}

function createBoardShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * Procedural warm cork / kraft desk texture inspired by Espressif hardware studio shoots.
 */
function createWorkbenchTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b48660';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random organic cork/kraft grain
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(218, 178, 140, ${(0.05 + rand() * 0.1).toFixed(2)})`
      : `rgba(118, 78, 46, ${(0.06 + rand() * 0.11).toFixed(2)})`;
    ctx.fillRect(x, y, r, r * (0.6 + rand()));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Clean gridded metric cutting-mat prop texture (sits beside the board for scale).
 */
function createCuttingMatTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7e8eb';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(110, 118, 130, 0.35)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Metric border ruler ticks & markings
  ctx.fillStyle = 'rgba(75, 82, 92, 0.72)';
  ctx.font = 'bold 16px monospace';
  for (let i = 1; i <= 14; i++) {
    const y = i * step * 2;
    ctx.fillRect(0, y, 16, 2);
    ctx.fillText(String(i * 10), 22, y + 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCopperSilkOverlay(side: 'F' | 'B', finish: MaskFinish): THREE.CanvasTexture {
  const scale = 14;
  const cw = Math.round(PCB_WIDTH * scale);
  const ch = Math.round(PCB_HEIGHT * scale);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, cw, ch, PCB_CORNER_R * scale);
  ctx.clip();

  // Matte black (ESP-Mosaico style) or classic KiCad green mask
  ctx.fillStyle =
    finish === 'black' ? 'rgba(22, 24, 29, 0.90)' : 'rgba(14, 59, 40, 0.78)';
  ctx.fillRect(0, 0, cw, ch);

  const toPx = (x: number, y: number): [number, number] => {
    const px = side === 'F' ? x * scale : (PCB_WIDTH - x) * scale;
    const py = (PCB_HEIGHT - y) * scale;
    return [px, py];
  };

  ctx.lineCap = 'round';
  ctx.strokeStyle =
    finish === 'black' ? 'rgba(58, 66, 78, 0.85)' : 'rgba(38, 134, 88, 0.85)';
  for (const seg of PCB_SEGMENTS) {
    if (seg.layer !== side) continue;
    const [x1, y1] = toPx(seg.x1, seg.y1);
    const [x2, y2] = toPx(seg.x2, seg.y2);
    ctx.lineWidth = Math.max(2, seg.w * scale * 1.15);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (const pad of PCB_PADS) {
    if (pad.type === 'npth') continue;
    const [px, py] = toPx(pad.x, pad.y);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(
      px - (pad.w * scale) / 2,
      py - (pad.h * scale) / 2,
      pad.w * scale,
      pad.h * scale
    );
    if (pad.type === 'tht') {
      ctx.clearRect(
        px - Math.min(pad.w, pad.h) * scale * 0.25,
        py - Math.min(pad.w, pad.h) * scale * 0.25,
        Math.min(pad.w, pad.h) * scale * 0.5,
        Math.min(pad.w, pad.h) * scale * 0.5
      );
    }
  }

  for (const v of PCB_VIAS) {
    const [vx, vy] = toPx(v.x, v.y);
    ctx.fillStyle = '#cfa73a';
    ctx.beginPath();
    ctx.arc(vx, vy, 0.45 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.font = `bold ${Math.round(2.4 * scale)}px monospace`;
  ctx.textAlign = 'center';

  if (side === 'F') {
    const [tx, ty] = toPx(32.5, 51);
    ctx.fillText('LASTLINK SHIELD v5.0', tx, ty);
    ctx.font = `${Math.round(1.6 * scale)}px monospace`;
    ctx.fillText('65 x 118 mm · 433 MHz LoRa', tx, ty + 2.6 * scale);
    const [ox, oy] = toPx(32.5, 96.5);
    ctx.strokeRect(ox - 13.5 * scale, oy - 13.5 * scale, 27 * scale, 27 * scale);
    const [gx, gy] = toPx(32.5, 68.5);
    ctx.strokeRect(gx - 12.5 * scale, gy - 12.5 * scale, 25 * scale, 25 * scale);
    ctx.fillText('ANT_GPS1 25x25', gx, gy);
    ctx.fillText('SOS', ...toPx(55.5, 55.5));
    ctx.fillText('SEL', ...toPx(9.5, 85.5));
    ctx.fillText('NXT', ...toPx(9.5, 69.5));
  } else {
    const [tx, ty] = toPx(32.5, 114);
    ctx.fillText('B.Cu · MODULE CARRIER', tx, ty);
    ctx.font = `${Math.round(1.7 * scale)}px monospace`;
    ctx.fillText('U1 ESP32-38P', ...toPx(43, 52.5));
    ctx.fillText('U2 Ra-02 433MHz', ...toPx(15.5, 55.5));
    ctx.fillText('J4 GPS6MV2', ...toPx(51.5, 70));
    ctx.fillText('U3 TP4056', ...toPx(18, 30.5));
  }

  ctx.globalCompositeOperation = 'destination-out';
  const [nx1, ny2] = toPx(62, 78);
  ctx.fillRect(side === 'F' ? nx1 : 0, ny2, 3.5 * scale, 8 * scale);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createOledScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#060a10';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LASTLINK v5.0', 16, 36);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '14px monospace';
  ctx.fillText('433.0 MHz · MESH OK', 16, 64);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('GPS: 12.9716N 77.59E', 16, 88);
  ctx.fillStyle = '#34d399';
  ctx.fillText('RSSI -64 dBm | 2 HOPS', 16, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function LastLinkPcb3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);

  const [stepLoaded, setStepLoaded] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [finish, setFinish] = useState<MaskFinish>('black');
  const [explode, setExplode] = useState<number>(15);
  const [boardSide, setBoardSide] = useState<'front' | 'back'>('front');
  const [showCallout, setShowCallout] = useState(true);
  const [selected, setSelected] = useState<ModuleKey>('u2');
  const [activeModules, setActiveModules] = useState<Record<ModuleKey, boolean>>({
    j3: true,
    gps_patch: true,
    u1: true,
    u2: true,
    j4: true,
    u3: true,
    enclosure: true,
  });

  const explodeRef = useRef(explode);
  explodeRef.current = explode;
  const activeRef = useRef(activeModules);
  activeRef.current = activeModules;
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const boardSideRef = useRef(boardSide);
  boardSideRef.current = boardSide;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const showCalloutRef = useRef(showCallout);
  showCalloutRef.current = showCallout;

  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const rebuildMaterialsRef = useRef<((f: MaskFinish) => void) | null>(null);

  const toggleModule = (key: ModuleKey) => {
    setActiveModules((prev) => {
      const next = !prev[key];
      const meta = MODULES.find((m) => m.key === key);
      // Automatically flip the board cleanly on the desk to the side you are mounting!
      if (next && meta && meta.side !== 'CAD') {
        setBoardSide(meta.side === 'F.Cu' ? 'front' : 'back');
      }
      return { ...prev, [key]: next };
    });
    setSelected(key);
  };

  const setPreset = (preset: CameraPreset) => {
    if (preset === 'desk') {
      setBoardSide('front');
      cameraGoalRef.current = {
        pos: new THREE.Vector3(34, 146, 98),
        target: new THREE.Vector3(0, 12, 0),
      };
    } else if (preset === 'front') {
      setBoardSide('front');
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 165, 16),
        target: new THREE.Vector3(0, 12, 0),
      };
    } else if (preset === 'back') {
      setBoardSide('back');
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 160, 42),
        target: new THREE.Vector3(0, 14, 0),
      };
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(140, 38, 18),
        target: new THREE.Vector3(0, 14, 0),
      };
    }
  };

  useEffect(() => {
    rebuildMaterialsRef.current?.(finish);
  }, [finish]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xb48660);

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(34, w / h, 1, 1000);
    // Natural studio overhead-3/4 product photography angle (Espressif desk shot)
    camera.position.set(34, 146, 98);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 12, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 70;
    controls.maxDistance = 280;
    // Keep camera above the workbench surface
    controls.maxPolarAngle = Math.PI * 0.485;

    // Soft Diffused Studio Daylight (no harsh neon glow)
    scene.add(new THREE.HemisphereLight(0xfffdf8, 0x9c7656, 1.35));

    const sunKey = new THREE.DirectionalLight(0xfffaf2, 1.75);
    sunKey.position.set(-75, 165, 85);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.width = 2048;
    sunKey.shadow.mapSize.height = 2048;
    sunKey.shadow.camera.near = 20;
    sunKey.shadow.camera.far = 420;
    const d = 140;
    sunKey.shadow.camera.left = -d;
    sunKey.shadow.camera.right = d;
    sunKey.shadow.camera.top = d;
    sunKey.shadow.camera.bottom = -d;
    sunKey.shadow.bias = -0.0004;
    sunKey.shadow.radius = 3.5;
    scene.add(sunKey);

    const softFill = new THREE.DirectionalLight(0xeef6ff, 0.55);
    softFill.position.set(110, 90, -80);
    scene.add(softFill);

    // === 1. WORKBENCH STUDIO PROPS (Warm Cork Desk + Cutting Mat + Aluminum Corner) ===
    const workbenchTex = createWorkbenchTexture();
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(760, 760),
      new THREE.MeshStandardMaterial({
        map: workbenchTex,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = 0;
    desk.receiveShadow = true;
    scene.add(desk);

    // Gridded metric cutting mat on right side (just like the reference photo!)
    const matTex = createCuttingMatTexture();
    const cuttingMat = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.8, 240),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.78, metalness: 0.02 })
    );
    cuttingMat.position.set(88, 0.4, -10);
    cuttingMat.rotation.y = 0.22;
    cuttingMat.receiveShadow = true;
    scene.add(cuttingMat);

    // Subtle brushed-aluminum laptop corner in top-left background
    const laptopMat = new THREE.MeshStandardMaterial({
      color: 0xd9dde2,
      roughness: 0.34,
      metalness: 0.65,
    });
    const laptopCorner = new THREE.Mesh(new THREE.BoxGeometry(140, 6, 110), laptopMat);
    laptopCorner.position.set(-105, 3, -105);
    laptopCorner.rotation.y = 0.26;
    laptopCorner.castShadow = true;
    laptopCorner.receiveShadow = true;
    scene.add(laptopCorner);

    // === 2. HARDWARE ASSEMBLY RIG (rests flat on desk & flips smoothly Front <-> Back) ===
    const assemblyRig = new THREE.Group();
    assemblyRig.position.set(0, 14, 0);
    // Start lying flat on the desk with Front (F.Cu) facing up (+Y world)
    assemblyRig.rotation.x = -Math.PI / 2;
    scene.add(assemblyRig);

    const pcbGroup = new THREE.Group();
    assemblyRig.add(pcbGroup);

    let frontTex = createCopperSilkOverlay('F', finishRef.current);
    let backTex = createCopperSilkOverlay('B', finishRef.current);

    const planeGeo = new THREE.PlaneGeometry(PCB_WIDTH - 0.6, PCB_HEIGHT - 0.6);
    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      transparent: true,
      roughness: 0.56,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const frontPlane = new THREE.Mesh(planeGeo, frontFaceMat);
    frontPlane.position.z = PCB_THICKNESS / 2 + 0.05;
    frontPlane.castShadow = true;
    frontPlane.receiveShadow = true;
    pcbGroup.add(frontPlane);

    const backFaceMat = new THREE.MeshStandardMaterial({
      map: backTex,
      transparent: true,
      roughness: 0.56,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const backPlane = new THREE.Mesh(planeGeo, backFaceMat);
    backPlane.rotation.y = Math.PI;
    backPlane.position.z = -(PCB_THICKNESS / 2 + 0.05);
    backPlane.castShadow = true;
    backPlane.receiveShadow = true;
    pcbGroup.add(backPlane);

    rebuildMaterialsRef.current = (nextFinish: MaskFinish) => {
      frontTex.dispose();
      backTex.dispose();
      frontTex = createCopperSilkOverlay('F', nextFinish);
      backTex = createCopperSilkOverlay('B', nextFinish);
      frontFaceMat.map = frontTex;
      backFaceMat.map = backTex;
      frontFaceMat.needsUpdate = true;
      backFaceMat.needsUpdate = true;
    };

    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL;
    loader.load(
      `${base}assets/lastlink/carrier.glb`,
      (gltf) => {
        if (cancelled) return;
        const stepModel = gltf.scene;
        stepModel.position.set(0, 0, -PCB_THICKNESS / 2);
        stepModel.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        pcbGroup.add(stepModel);
        setStepLoaded(true);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        console.error('Failed to load carrier.glb:', err);
        setStepError('Could not load carrier.glb STEP asset.');
      }
    );

    // === 3. TOGGLEABLE DAUGHTERBOARDS + MATTE-WHITE / ORANGE ENCLOSURE ===
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.24 });
    const darkMatteMat = new THREE.MeshStandardMaterial({ color: 0x1b1e23, metalness: 0.06, roughness: 0.65 });
    const blueModuleMat = new THREE.MeshStandardMaterial({ color: 0x153e75, metalness: 0.08, roughness: 0.5 });
    const tealModuleMat = new THREE.MeshStandardMaterial({ color: 0x11505e, metalness: 0.08, roughness: 0.5 });
    const whitePlaMat = new THREE.MeshStandardMaterial({ color: 0xf2eee6, metalness: 0.02, roughness: 0.72 });
    const orangeAccentMat = new THREE.MeshStandardMaterial({ color: 0xe85d24, metalness: 0.04, roughness: 0.45 });

    const addBox = (
      parent: THREE.Group,
      wMm: number,
      hMm: number,
      dMm: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(wMm, hMm, dMm), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const daughterGroups = new Map<ModuleKey, THREE.Group>();
    const clickableMeshes: THREE.Object3D[] = [];

    const registerModuleGroup = (key: ModuleKey, g: THREE.Group) => {
      g.traverse((obj) => {
        obj.userData.moduleKey = key;
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          clickableMeshes.push(obj);
        }
      });
      daughterGroups.set(key, g);
      assemblyRig.add(g);
    };

    // J3: 0.96" I2C OLED (F.Cu) — glossy glass display like ESP-Mosaico
    const j3Group = new THREE.Group();
    const oledTex = createOledScreenTexture();
    addBox(j3Group, 27, 27, 1.4, blX(32.5), blY(96.5), 0.7, darkMatteMat);
    const oledGlass = new THREE.Mesh(
      new THREE.BoxGeometry(24.5, 16, 1.5),
      new THREE.MeshStandardMaterial({ map: oledTex, roughness: 0.14, metalness: 0.08 })
    );
    oledGlass.position.set(blX(32.5), blY(94.5), 2.15);
    j3Group.add(oledGlass);
    for (let p = 0; p < 4; p++) {
      addBox(j3Group, 0.7, 0.7, 5.2, blX(28.69 + p * 2.54), blY(108.5), -2.6, goldMat);
    }
    registerModuleGroup('j3', j3Group);

    // ANT_GPS1: 25x25 mm Ceramic GPS Patch (F.Cu)
    const patchGroup = new THREE.Group();
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xebe2d2, roughness: 0.42, metalness: 0.04 });
    addBox(patchGroup, 25, 25, 4, blX(32.5), blY(68.5), 2, ceramicMat);
    addBox(patchGroup, 19, 19, 0.4, blX(32.5), blY(68.5), 4.1, metalMat);
    const feedPin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.6, 16), goldMat);
    feedPin.rotation.x = Math.PI / 2;
    feedPin.position.set(blX(32.5), blY(68.5), 4.35);
    patchGroup.add(feedPin);
    registerModuleGroup('gps_patch', patchGroup);

    // U1: ESP32-DevKitC 38-Pin (B.Cu)
    const u1Group = new THREE.Group();
    addBox(u1Group, 25.4, 51.5, 1.6, blX(43.0), blY(27.25), -0.8, darkMatteMat);
    addBox(u1Group, 16, 19, 3.2, blX(43.0), blY(38.0), -3.2, metalMat);
    addBox(u1Group, 16, 6.5, 1.6, blX(43.0), blY(50.5), -0.8, darkMatteMat);
    addBox(u1Group, 8, 6.5, 3, blX(43.0), blY(3.0), -2.8, metalMat);
    addBox(u1Group, 1.2, 46, 5.5, blX(31.57), blY(26.36), 2.75, goldMat);
    addBox(u1Group, 1.2, 46, 5.5, blX(54.43), blY(26.36), 2.75, goldMat);
    registerModuleGroup('u1', u1Group);

    // U2: Ra-02 SX1278 433 MHz LoRa (B.Cu)
    const u2Group = new THREE.Group();
    addBox(u2Group, 25.5, 24, 1.4, blX(15.5), blY(42.0), -0.7, tealModuleMat);
    addBox(u2Group, 16, 16, 2.8, blX(15.5), blY(41.0), -2.8, metalMat);
    const ipex = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2, 16), goldMat);
    ipex.rotation.x = Math.PI / 2;
    ipex.position.set(blX(15.5), blY(51.5), -2.2);
    u2Group.add(ipex);
    addBox(u2Group, 1.2, 18, 5, blX(4.07), blY(42.0), 2.5, goldMat);
    addBox(u2Group, 1.2, 18, 5, blX(26.93), blY(42.0), 2.5, goldMat);
    registerModuleGroup('u2', u2Group);

    // J4: NEO-6M GPS Module (B.Cu)
    const j4Group = new THREE.Group();
    addBox(j4Group, 26, 36, 1.4, blX(51.5), blY(91.0), -0.7, blueModuleMat);
    addBox(j4Group, 12, 16, 2.4, blX(51.5), blY(90.0), -2.6, metalMat);
    const battCoin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 1.8, 16), metalMat);
    battCoin.rotation.x = Math.PI / 2;
    battCoin.position.set(blX(45.5), blY(80.0), -2.2);
    j4Group.add(battCoin);
    const gpsIpex = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2, 16), goldMat);
    gpsIpex.rotation.x = Math.PI / 2;
    gpsIpex.position.set(blX(61.0), blY(76.0), -2.2);
    j4Group.add(gpsIpex);
    addBox(j4Group, 9, 1.2, 5, blX(51.5), blY(106.5), 2.5, goldMat);
    registerModuleGroup('j4', j4Group);

    // U3: TP4056 USB-C Charger (B.Cu)
    const u3Group = new THREE.Group();
    addBox(u3Group, 17.5, 27.5, 1.4, blX(18.0), blY(14.75), -0.7, blueModuleMat);
    addBox(u3Group, 9, 7, 3.2, blX(18.0), blY(3.5), -2.8, metalMat);
    addBox(u3Group, 4, 5, 1.2, blX(18.0), blY(16.0), -2.0, darkMatteMat);
    registerModuleGroup('u3', u3Group);

    // ENC: Espressif-style Matte-White 3D-Printed Enclosure + Burnt-Orange Accent Collar + 3mm Clear Acrylic Window
    const encGroup = new THREE.Group();
    const shellShape = createBoardShape(70.5, 123.5, 6.8);
    const innerHole = createBoardShape(65.6, 118.6, 5.2);
    shellShape.holes.push(innerHole);

    const wallGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: 20,
      bevelEnabled: true,
      bevelThickness: 0.6,
      bevelSize: 0.6,
      bevelSegments: 3,
      curveSegments: 16,
    });
    wallGeo.translate(0, 0, -12);
    encGroup.add(new THREE.Mesh(wallGeo, whitePlaMat));

    // Matte-white lower tray base (behind LiPo/PCB stack)
    const trayShape = createBoardShape(70.5, 123.5, 6.8);
    const trayGeo = new THREE.ExtrudeGeometry(trayShape, {
      depth: 1.8,
      bevelEnabled: false,
      curveSegments: 16,
    });
    trayGeo.translate(0, 0, -13.8);
    encGroup.add(new THREE.Mesh(trayGeo, whitePlaMat));

    // Matte-white upper visor bar (framing the top edge like ESP-Mosaico's top block)
    addBox(encGroup, 70.0, 26.0, 4.5, 0, blY(107.0), 10.2, whitePlaMat);

    // Burnt-orange tactical ring accent around top status LED / SOS bezel
    const accentRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.3, 14, 28), orangeAccentMat);
    accentRing.position.set(blX(32.5), blY(114.0), 12.8);
    encGroup.add(accentRing);

    // Orange tactical collar on SOS button
    const sosCollar = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.9, 12, 24), orangeAccentMat);
    sosCollar.position.set(blX(55.5), blY(62.0), 6.2);
    encGroup.add(sosCollar);

    // Clear 3mm Laser-Cut Acrylic Window over OLED & GPS Patch
    const lidGeo = new THREE.BoxGeometry(66.0, 82.0, 2.2);
    const lidMesh = new THREE.Mesh(
      lidGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.12,
        depthWrite: false,
      })
    );
    lidMesh.position.set(0, blY(52.0), 9.6);
    encGroup.add(lidMesh);

    // 4 × M2.5 Brass Corner Screws
    [
      [5, 113],
      [60, 113],
      [5, 5],
      [60, 5],
    ].forEach(([hx, hy]) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.6, 12), goldMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(blX(hx), blY(hy), 11.2);
      encGroup.add(screw);
    });
    registerModuleGroup('enclosure', encGroup);

    // Optional custom .glb daughterboard overrides
    for (const meta of MODULES) {
      fetch(`${base}assets/lastlink/modules/${meta.key}.glb`, { method: 'HEAD' })
        .then((res) => {
          if (!res.ok || cancelled) return;
          loader.load(`${base}assets/lastlink/modules/${meta.key}.glb`, (gltf) => {
            if (cancelled) return;
            const g = daughterGroups.get(meta.key);
            if (!g) return;
            g.clear();
            g.add(gltf.scene);
            g.traverse((obj) => {
              obj.userData.moduleKey = meta.key;
              if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                clickableMeshes.push(obj);
              }
            });
          });
        })
        .catch(() => {});
    }

    const animState: Record<ModuleKey, number> = {
      j3: 1,
      gps_patch: 1,
      u1: 1,
      u2: 1,
      j4: 1,
      u3: 1,
      enclosure: 1,
    };

    // Raycast click to pick module + update speech bubble
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPt = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const visibleHit = hits.find((h) => h.object.parent?.visible);
      if (visibleHit?.object.userData.moduleKey) {
        setSelected(visibleHit.object.userData.moduleKey as ModuleKey);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 500;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const tmpVec = new THREE.Vector3();
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (cameraGoalRef.current) {
        camera.position.lerp(cameraGoalRef.current.pos, 1 - Math.exp(-dt * 8));
        controls.target.lerp(cameraGoalRef.current.target, 1 - Math.exp(-dt * 8));
        if (camera.position.distanceTo(cameraGoalRef.current.pos) < 0.4) {
          cameraGoalRef.current = null;
        }
      }

      // Smoothly flip physical board assembly on the desk between Front (F.Cu) and Back (B.Cu)
      const targetRotX = boardSideRef.current === 'front' ? -Math.PI / 2 : Math.PI / 2;
      assemblyRig.rotation.x += (targetRotX - assemblyRig.rotation.x) * (1 - Math.exp(-dt * 9));

      // Keep assembly cleanly resting above cork surface even when exploded
      const expOffset = (explodeRef.current / 100) * 24;
      const targetElevation = 15 + expOffset * 0.7;
      assemblyRig.position.y += (targetElevation - assemblyRig.position.y) * (1 - Math.exp(-dt * 9));

      for (const meta of MODULES) {
        const g = daughterGroups.get(meta.key);
        if (!g) continue;
        const target = activeRef.current[meta.key] ? 1 : 0;
        animState[meta.key] += (target - animState[meta.key]) * (1 - Math.exp(-dt * 10));

        const t = animState[meta.key];
        g.visible = t > 0.02;
        if (!g.visible) continue;

        const lift = (1 - t) * 26 * meta.dir;
        const explodeShift = meta.key === 'enclosure' ? 0 : meta.dir * expOffset;
        g.position.z = meta.seatedZ + lift + explodeShift;
      }

      controls.update();
      renderer.render(scene, camera);

      // Project floating Espressif-style hardware callout bubble
      const bubble = calloutRef.current;
      if (bubble) {
        const meta = MODULES.find((m) => m.key === selectedRef.current);
        const active = meta ? activeRef.current[meta.key] : false;
        if (!showCalloutRef.current || !meta || !active) {
          bubble.style.opacity = '0';
        } else {
          const explodeShift = meta.key === 'enclosure' ? 0 : meta.dir * expOffset;
          tmpVec.set(
            meta.anchorLocal[0],
            meta.anchorLocal[1],
            meta.anchorLocal[2] + explodeShift
          );
          assemblyRig.localToWorld(tmpVec);
          tmpVec.project(camera);

          const rect = renderer.domElement.getBoundingClientRect();
          const sx = (tmpVec.x * 0.5 + 0.5) * rect.width;
          const sy = (-tmpVec.y * 0.5 + 0.5) * rect.height;

          if (tmpVec.z < 1 && sx > 36 && sx < rect.width - 36 && sy > 36 && sy < rect.height - 20) {
            bubble.style.opacity = '1';
            bubble.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -115%)`;
          } else {
            bubble.style.opacity = '0';
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      workbenchTex.dispose();
      matTex.dispose();
      frontTex.dispose();
      backTex.dispose();
      oledTex.dispose();
      renderer.dispose();
    };
  }, []);

  const activeMeta = MODULES.find((m) => m.key === selected) ?? MODULES[3];

  return (
    <div className="bg-[rgb(var(--paper))]">
      {/* Top Studio Controls */}
      <div className="px-3.5 py-2.5 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.04em] mr-1">
            VIEW:
          </span>
          {(
            [
              { id: 'desk', label: 'Desk Hero', active: boardSide === 'front' },
              { id: 'front', label: 'Front F.Cu', active: false },
              { id: 'back', label: 'Flip Back B.Cu', active: boardSide === 'back' },
              { id: 'side', label: 'Side Stack', active: false },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-2 py-1 border font-mono text-[11px] cursor-pointer transition-colors ${
                p.active && (p.id === 'back' || p.id === 'desk')
                  ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'border-g200 hover:border-ink bg-[rgb(var(--paper))]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <label className="flex items-center gap-2 font-mono text-[11px] text-[rgb(var(--g700))]">
            <span>EXPLODE</span>
            <input
              type="range"
              min={0}
              max={100}
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              className="w-24 accent-[rgb(var(--ink))] cursor-pointer"
            />
            <span className="w-8 text-right">{explode}%</span>
          </label>

          <button
            type="button"
            onClick={() => setShowCallout((v) => !v)}
            className={`px-2 py-1 border font-mono text-[10px] cursor-pointer ${
              showCallout
                ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g500))]'
            }`}
          >
            {showCallout ? 'Callout: ON' : 'Callout: OFF'}
          </button>

          <div className="inline-flex border border-g200">
            {(
              [
                { id: 'black', label: 'Matte Black' },
                { id: 'green', label: 'Green Mask' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFinish(m.id)}
                className={`px-2 py-1 font-mono text-[10px] cursor-pointer ${
                  finish === m.id
                    ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                    : 'bg-[rgb(var(--paper))] text-[rgb(var(--g500))] hover:text-[rgb(var(--ink))]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Workbench 3D Stage + Right Daughterboard Toggle Rack */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px]">
        <div className="relative h-[460px] sm:h-[540px] bg-[#b48660] border-b lg:border-b-0 lg:border-r border-g200 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Floating ESP-Mosaico Style Pointer Callout Bubble */}
          <div
            ref={calloutRef}
            style={{
              opacity: 0,
              filter: 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.24))',
            }}
            className="pointer-events-none absolute top-0 left-0 z-10 bg-white text-[#111111] px-3 py-1.5 rounded-[10px] border border-black/10 transition-opacity duration-200 whitespace-nowrap"
          >
            <div className="text-[12px] font-bold leading-tight tracking-[-0.01em]">
              {activeMeta.calloutTitle}
            </div>
            <div className="text-[10px] font-medium text-[#52525b] leading-tight">
              {activeMeta.calloutSub}
            </div>
            <div
              className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-r border-b border-black/10"
              aria-hidden="true"
            />
          </div>

          {!stepLoaded && !stepError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#b48660]/85 font-mono text-[12px] text-white">
              Loading KiCad Shield v5.0 STEP geometry...
            </div>
          )}
          {stepError && (
            <div className="pointer-events-none absolute top-14 left-3 px-2.5 py-1 bg-white text-[#b91c1c] text-[11px] font-mono">
              {stepError}
            </div>
          )}

          {/* Subtle Studio Readout Tag */}
          <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 bg-white/90 text-[#111111] font-mono text-[11px] max-w-[90%]">
            <span className="font-semibold">
              {activeMeta.ref} · {activeMeta.name}
            </span>
            <span className="hidden sm:inline text-[#52525b]">
              {' '}
              — {activeMeta.side} {activeMeta.coords}
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-2.5 right-3 px-2 py-0.5 bg-black/55 text-white font-mono text-[10px]">
            Drag to orbit · Scroll to zoom · Click any module
          </div>
        </div>

        {/* Right Side Daughterboard Toggle Rack */}
        <div className="p-4 flex flex-col justify-between bg-[rgb(var(--paper))]">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-g200">
              <div>
                <div className="micro-label text-[rgb(var(--g500))]">SHIELD v5.0 STEP</div>
                <h3 className="text-[14px] font-semibold">Daughterboard Stack</h3>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setActiveModules({
                      j3: false,
                      gps_patch: false,
                      u1: false,
                      u2: false,
                      j4: false,
                      u3: false,
                      enclosure: false,
                    })
                  }
                  className="px-2 py-1 border border-g200 hover:border-ink font-mono text-[10px] cursor-pointer"
                >
                  Bare PCB
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveModules({
                      j3: true,
                      gps_patch: true,
                      u1: true,
                      u2: true,
                      j4: true,
                      u3: true,
                      enclosure: true,
                    })
                  }
                  className="px-2 py-1 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-mono text-[10px] cursor-pointer"
                >
                  Full Product
                </button>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {MODULES.map((mod) => {
                const on = activeModules[mod.key];
                const isSel = selected === mod.key;
                return (
                  <div
                    key={mod.key}
                    onClick={() => {
                      setSelected(mod.key);
                      if (mod.side !== 'CAD') {
                        setBoardSide(mod.side === 'F.Cu' ? 'front' : 'back');
                      }
                    }}
                    className={`p-2 border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isSel
                        ? 'border-ink bg-[rgb(var(--g50))]'
                        : 'border-g200 hover:border-[rgb(var(--g400))]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] px-1 py-0.5 border border-g200 text-[rgb(var(--g700))] shrink-0">
                          {mod.side}
                        </span>
                        <span className="text-[12px] font-semibold truncate">{mod.name}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[rgb(var(--g500))] truncate">
                        {mod.ref} · {mod.bus}
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={`Toggle ${mod.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleModule(mod.key);
                      }}
                      className={`px-2 py-1 font-mono text-[10px] font-semibold border shrink-0 cursor-pointer transition-colors ${
                        on
                          ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                          : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g500))] hover:border-ink'
                      }`}
                    >
                      {on ? 'MOUNTED' : 'OFF'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-g200 font-mono text-[10px] text-[rgb(var(--g500))] flex items-center justify-between">
            <span>34 STEP PARTS · 275 TRACES</span>
            <span>65×118 mm R5</span>
          </div>
        </div>
      </div>
    </div>
  );
}
