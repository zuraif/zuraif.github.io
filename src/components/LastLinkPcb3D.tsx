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
type CameraPreset = 'iso' | 'front' | 'back' | 'side';
type MaskFinish = 'green' | 'black';

interface ModuleMeta {
  key: ModuleKey;
  ref: string;
  name: string;
  side: 'F.Cu' | 'B.Cu' | 'CAD';
  coords: string;
  bus: string;
  dir: 1 | -1;
  seatedZ: number;
}

const MODULES: ModuleMeta[] = [
  {
    key: 'j3',
    ref: 'J3',
    name: '0.96" I2C OLED Display',
    side: 'F.Cu',
    coords: '(32.5, 96.5) mm',
    bus: 'I2C (SDA/SCL) · 1×04 Header',
    dir: 1,
    seatedZ: PCB_THICKNESS / 2 + 8.5,
  },
  {
    key: 'gps_patch',
    ref: 'ANT_GPS1',
    name: '25×25 mm Ceramic GPS Patch',
    side: 'F.Cu',
    coords: '(32.5, 68.5) mm',
    bus: 'IPEX Coax via NOTCH_GPS',
    dir: 1,
    seatedZ: PCB_THICKNESS / 2 + 0.2,
  },
  {
    key: 'u1',
    ref: 'U1',
    name: 'ESP32-DevKitC (38-Pin)',
    side: 'B.Cu',
    coords: '(43.0, 27.25) mm',
    bus: '22.86 mm Pitch · Dual 1×19',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
  },
  {
    key: 'u2',
    ref: 'U2',
    name: 'Ra-02 SX1278 433 MHz LoRa',
    side: 'B.Cu',
    coords: '(15.5, 42.0) mm',
    bus: 'SPI + DIO0 Wake · IPEX RF',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
  },
  {
    key: 'j4',
    ref: 'J4',
    name: 'NEO-6M GNSS Module',
    side: 'B.Cu',
    coords: '(51.5, 91.0) mm',
    bus: 'UART2 (RX2/TX2) · 1×04',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
  },
  {
    key: 'u3',
    ref: 'U3',
    name: 'TP4056 USB-C LiPo Charger',
    side: 'B.Cu',
    coords: '(18.0, 14.75) mm',
    bus: 'USB-C Flush · 1A Charge',
    dir: -1,
    seatedZ: -(PCB_THICKNESS / 2 + 8.6),
  },
  {
    key: 'enclosure',
    ref: 'ENC',
    name: 'Onshape Shell + 3 mm Acrylic Lid',
    side: 'CAD',
    coords: '69.8 × 122.8 mm',
    bus: '4 × M2.5 Brass Inserts',
    dir: 1,
    seatedZ: 0,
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

  // Transparent background so the real STEP PCB surface shows underneath,
  // or subtle tint to control solder mask finish + real KiCad copper traces
  ctx.fillStyle =
    finish === 'green' ? 'rgba(14, 59, 40, 0.72)' : 'rgba(20, 23, 28, 0.85)';
  ctx.fillRect(0, 0, cw, ch);

  const toPx = (x: number, y: number): [number, number] => {
    const px = side === 'F' ? x * scale : (PCB_WIDTH - x) * scale;
    const py = (PCB_HEIGHT - y) * scale;
    return [px, py];
  };

  ctx.lineCap = 'round';
  ctx.strokeStyle = finish === 'green' ? 'rgba(38, 134, 88, 0.85)' : 'rgba(65, 74, 86, 0.85)';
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

  ctx.fillStyle = 'rgba(245, 247, 245, 0.88)';
  ctx.strokeStyle = 'rgba(245, 247, 245, 0.55)';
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

  // Cut out NOTCH_GPS & R5 corners cleanly on texture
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
  ctx.fillStyle = '#04080d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LASTLINK v5.0', 16, 34);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '14px monospace';
  ctx.fillText('433.0 MHz · MESH OK', 16, 62);
  ctx.fillText('GPS: 12.9716N 77.5946E', 16, 86);
  ctx.fillStyle = '#34d399';
  ctx.fillText('RSSI -64 dBm | HOPS: 2', 16, 110);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function LastLinkPcb3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [stepLoaded, setStepLoaded] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [finish, setFinish] = useState<MaskFinish>('green');
  const [explode, setExplode] = useState<number>(20);
  const [selected, setSelected] = useState<ModuleKey>('u1');
  const [activeModules, setActiveModules] = useState<Record<ModuleKey, boolean>>({
    j3: true,
    gps_patch: true,
    u1: true,
    u2: true,
    j4: true,
    u3: true,
    enclosure: false,
  });

  const explodeRef = useRef(explode);
  explodeRef.current = explode;
  const activeRef = useRef(activeModules);
  activeRef.current = activeModules;
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const rebuildMaterialsRef = useRef<((f: MaskFinish) => void) | null>(null);

  const toggleModule = (key: ModuleKey) => {
    setActiveModules((prev) => ({ ...prev, [key]: !prev[key] }));
    setSelected(key);
  };

  const setPreset = (preset: CameraPreset) => {
    if (preset === 'iso') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(84, -54, 118),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (preset === 'front') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 0, 148),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (preset === 'back') {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(0, 0, -148),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else {
      cameraGoalRef.current = {
        pos: new THREE.Vector3(148, -8, 12),
        target: new THREE.Vector3(0, 0, 0),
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

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.5, 800);
    camera.position.set(84, -54, 118);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 60;
    controls.maxDistance = 260;

    // Studio 3-point hardware lighting
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(90, 110, 140);
    scene.add(keyLight);
    const backLight = new THREE.DirectionalLight(0xdbeafe, 1.25);
    backLight.position.set(-80, -70, -130);
    scene.add(backLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(-100, 60, 40);
    scene.add(rimLight);

    // === 1. REAL KiCad STEP CARRIER PCB (public/assets/lastlink/carrier.glb) ===
    const pcbGroup = new THREE.Group();
    scene.add(pcbGroup);

    let frontTex = createCopperSilkOverlay('F', finishRef.current);
    let backTex = createCopperSilkOverlay('B', finishRef.current);

    const planeGeo = new THREE.PlaneGeometry(PCB_WIDTH - 0.6, PCB_HEIGHT - 0.6);
    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      transparent: true,
      roughness: 0.42,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const frontPlane = new THREE.Mesh(planeGeo, frontFaceMat);
    frontPlane.position.z = PCB_THICKNESS / 2 + 0.05;
    pcbGroup.add(frontPlane);

    const backFaceMat = new THREE.MeshStandardMaterial({
      map: backTex,
      transparent: true,
      roughness: 0.42,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const backPlane = new THREE.Mesh(planeGeo, backFaceMat);
    backPlane.rotation.y = Math.PI;
    backPlane.position.z = -(PCB_THICKNESS / 2 + 0.05);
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
        // Center Z of the 1.60mm PCB slab at Z = 0
        stepModel.position.set(0, 0, -PCB_THICKNESS / 2);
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

    // === 2. TOGGLEABLE DAUGHTERBOARDS SEATED ONTO THE REAL PinSocket HEADERS ===
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.22 });
    const darkPlasticMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, metalness: 0.08, roughness: 0.65 });
    const blueModuleMat = new THREE.MeshStandardMaterial({ color: 0x123b6d, metalness: 0.12, roughness: 0.45 });
    const tealModuleMat = new THREE.MeshStandardMaterial({ color: 0x0f4c5c, metalness: 0.12, roughness: 0.45 });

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
      parent.add(m);
      return m;
    };

    const daughterGroups = new Map<ModuleKey, THREE.Group>();
    const clickableMeshes: THREE.Object3D[] = [];

    const registerModuleGroup = (key: ModuleKey, g: THREE.Group) => {
      g.traverse((obj) => {
        obj.userData.moduleKey = key;
        if ((obj as THREE.Mesh).isMesh) clickableMeshes.push(obj);
      });
      daughterGroups.set(key, g);
      scene.add(g);
    };

    // J3: 0.96" I2C OLED (F.Cu)
    const j3Group = new THREE.Group();
    const oledTex = createOledScreenTexture();
    addBox(j3Group, 27, 27, 1.4, blX(32.5), blY(96.5), 0.7, blueModuleMat);
    const oledGlass = new THREE.Mesh(
      new THREE.BoxGeometry(24, 15, 1.5),
      new THREE.MeshStandardMaterial({ map: oledTex, roughness: 0.2, metalness: 0.05 })
    );
    oledGlass.position.set(blX(32.5), blY(94.5), 2.15);
    j3Group.add(oledGlass);
    for (let p = 0; p < 4; p++) {
      addBox(j3Group, 0.7, 0.7, 5.2, blX(28.69 + p * 2.54), blY(108.5), -2.6, goldMat);
    }
    registerModuleGroup('j3', j3Group);

    // ANT_GPS1: 25x25 mm Ceramic GPS Patch (F.Cu)
    const patchGroup = new THREE.Group();
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.35, metalness: 0.05 });
    addBox(patchGroup, 25, 25, 4, blX(32.5), blY(68.5), 2, ceramicMat);
    addBox(patchGroup, 19, 19, 0.4, blX(32.5), blY(68.5), 4.1, metalMat);
    const feedPin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.6, 16), goldMat);
    feedPin.rotation.x = Math.PI / 2;
    feedPin.position.set(blX(32.5), blY(68.5), 4.35);
    patchGroup.add(feedPin);
    registerModuleGroup('gps_patch', patchGroup);

    // U1: ESP32-DevKitC 38-Pin (B.Cu)
    const u1Group = new THREE.Group();
    addBox(u1Group, 25.4, 51.5, 1.6, blX(43.0), blY(27.25), -0.8, darkPlasticMat);
    addBox(u1Group, 16, 19, 3.2, blX(43.0), blY(38.0), -3.2, metalMat);
    addBox(u1Group, 16, 6.5, 1.6, blX(43.0), blY(50.5), -0.8, darkPlasticMat);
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
    addBox(u3Group, 4, 5, 1.2, blX(18.0), blY(16.0), -2.0, darkPlasticMat);
    registerModuleGroup('u3', u3Group);

    // ENC: Translucent Onshape Shell + 3mm Acrylic Lid
    const encGroup = new THREE.Group();
    const shellShape = createBoardShape(69.8, 122.8, 6.5);
    const innerHole = createBoardShape(65.8, 118.8, 5.2);
    shellShape.holes.push(innerHole);
    const wallGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: 24,
      bevelEnabled: false,
      curveSegments: 14,
    });
    wallGeo.translate(0, 0, -15);
    encGroup.add(
      new THREE.Mesh(
        wallGeo,
        new THREE.MeshStandardMaterial({
          color: 0x64748b,
          transparent: true,
          opacity: 0.28,
          roughness: 0.5,
          depthWrite: false,
        })
      )
    );

    const lidShape = createBoardShape(69.4, 122.4, 6.2);
    const lidGeo = new THREE.ExtrudeGeometry(lidShape, {
      depth: 3,
      bevelEnabled: false,
      curveSegments: 14,
    });
    lidGeo.translate(0, 0, 9);
    encGroup.add(
      new THREE.Mesh(
        lidGeo,
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.22,
          roughness: 0.12,
          metalness: 0.1,
          depthWrite: false,
        })
      )
    );

    [
      [5, 113],
      [60, 113],
      [5, 5],
      [60, 5],
    ].forEach(([hx, hy]) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.8, 12), goldMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(blX(hx), blY(hy), 12.4);
      encGroup.add(screw);
    });
    registerModuleGroup('enclosure', encGroup);

    // Allow optional custom .glb override if user adds e.g. public/assets/lastlink/modules/u1.glb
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
              if ((obj as THREE.Mesh).isMesh) clickableMeshes.push(obj);
            });
          });
        })
        .catch(() => {
          // No custom override file present — keep default header-seated module
        });
    }

    const animState: Record<ModuleKey, number> = {
      j3: 1,
      gps_patch: 1,
      u1: 1,
      u2: 1,
      j4: 1,
      u3: 1,
      enclosure: 0,
    };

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
      const nh = container.clientHeight || 480;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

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

      const expOffset = (explodeRef.current / 100) * 24;

      for (const meta of MODULES) {
        const g = daughterGroups.get(meta.key);
        if (!g) continue;
        const target = activeRef.current[meta.key] ? 1 : 0;
        animState[meta.key] += (target - animState[meta.key]) * (1 - Math.exp(-dt * 10));

        const t = animState[meta.key];
        g.visible = t > 0.02;
        if (!g.visible) continue;

        const lift = (1 - t) * 28 * meta.dir;
        const explodeShift = meta.key === 'enclosure' ? 0 : meta.dir * expOffset;
        g.position.z = meta.seatedZ + lift + explodeShift;
      }

      controls.update();
      renderer.render(scene, camera);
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
      frontTex.dispose();
      backTex.dispose();
      oledTex.dispose();
      renderer.dispose();
    };
  }, []);

  const activeMeta = MODULES.find((m) => m.key === selected) ?? MODULES[2];

  return (
    <div className="bg-[rgb(var(--paper))]">
      {/* Top Camera & Finish Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] font-semibold tracking-[0.04em] mr-1">
            VIEW:
          </span>
          {(
            [
              { id: 'iso', label: 'Isometric' },
              { id: 'front', label: 'Front F.Cu' },
              { id: 'back', label: 'Back B.Cu' },
              { id: 'side', label: 'Side Stack' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className="px-2 py-1 border border-g200 hover:border-ink bg-[rgb(var(--paper))] font-mono text-[11px] cursor-pointer transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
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

          <div className="inline-flex border border-g200">
            {(
              [
                { id: 'green', label: 'Green Mask' },
                { id: 'black', label: 'Matte Black' },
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

      {/* Main 3D Stage + Right Daughterboard Toggle Rack */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px]">
        <div className="relative h-[440px] sm:h-[520px] bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.06)_0%,transparent_70%)] bg-[rgb(var(--g50))] border-b lg:border-b-0 lg:border-r border-g200">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {!stepLoaded && !stepError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[rgb(var(--g50))]/80 font-mono text-[12px] text-[rgb(var(--g700))]">
              Loading KiCad Shield v5.0 STEP geometry...
            </div>
          )}
          {stepError && (
            <div className="pointer-events-none absolute top-14 left-3 px-2.5 py-1 border border-[var(--pol-down)] text-[11px] font-mono text-[var(--pol-down)]">
              {stepError}
            </div>
          )}

          <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 border border-g200 bg-[rgb(var(--paper))]/90 font-mono text-[11px] max-w-[90%]">
            <span className="font-semibold text-[rgb(var(--ink))]">
              {activeMeta.ref} · {activeMeta.name}
            </span>
            <span className="hidden sm:inline text-[rgb(var(--g500))]">
              {' '}
              — {activeMeta.side} {activeMeta.coords} · {activeMeta.bus}
            </span>
          </div>

          <div className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[10px] text-[rgb(var(--g500))]">
            Real STEP CAD · Drag to orbit · Scroll to zoom · Click board
          </div>
        </div>

        {/* Side Toggle Rack */}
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
                      enclosure: false,
                    })
                  }
                  className="px-2 py-1 border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-mono text-[10px] cursor-pointer"
                >
                  All Modules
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
                    onClick={() => setSelected(mod.key)}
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
