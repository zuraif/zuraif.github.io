/**
 * @fileoverview Converts KiCad's exported `lastlink_board.step` from `zuraif/LASTLINK` into
 * a centered, PBR-colored glTF binary (`public/assets/lastlink/carrier.glb`) via OpenCASCADE (`occt-import-js`).
 * Output coordinates center X/Y around (0, 0) while preserving Z with board bottom at Z = 0.
 * Run with: `npm run sync:step`
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import occtimportjs from 'occt-import-js';

const STEP_URL =
  'https://raw.githubusercontent.com/zuraif/LASTLINK/main/exports/lastlink_board.step';
const OUT_GLB = path.join(process.cwd(), 'public', 'assets', 'lastlink', 'carrier.glb');
const DOWNLOAD_TIMEOUT_MS = 30000;

function packGlb(gltfJson, binBuffer) {
  const jsonText = JSON.stringify(gltfJson);
  const jsonPad = (4 - (Buffer.byteLength(jsonText) % 4)) % 4;
  const jsonChunk = Buffer.from(jsonText + ' '.repeat(jsonPad), 'utf8');

  const binPad = (4 - (binBuffer.length % 4)) % 4;
  const binChunk =
    binPad > 0 ? Buffer.concat([binBuffer, Buffer.alloc(binPad, 0)]) : binBuffer;

  const totalLen = 12 + 8 + jsonChunk.length + 8 + binChunk.length;
  const out = Buffer.alloc(totalLen);
  let offset = 0;

  out.writeUInt32LE(0x46546c67, offset);
  offset += 4;
  out.writeUInt32LE(2, offset);
  offset += 4;
  out.writeUInt32LE(totalLen, offset);
  offset += 4;

  out.writeUInt32LE(jsonChunk.length, offset);
  offset += 4;
  out.writeUInt32LE(0x4e4f534a, offset);
  offset += 4;
  jsonChunk.copy(out, offset);
  offset += jsonChunk.length;

  out.writeUInt32LE(binChunk.length, offset);
  offset += 4;
  out.writeUInt32LE(0x004e4942, offset);
  offset += 4;
  binChunk.copy(out, offset);

  return out;
}

/**
 * Derive realistic KiCad PBR finish from the STEP component name when STEP lacks AP214 face colors.
 */
function pbrForComponent(partName) {
  const n = (partName || '').toLowerCase();
  if (n.includes('lastlink') || n.includes('pcb')) {
    return { color: [0.085, 0.095, 0.115], metallic: 0.12, roughness: 0.52, alpha: 1 };
  }
  if (n.includes('led_d5')) {
    return { color: [0.06, 0.72, 0.48], metallic: 0.05, roughness: 0.18, alpha: 0.9 };
  }
  if (n.includes('pinsocket') || n.includes('pinheader')) {
    return { color: [0.11, 0.12, 0.14], metallic: 0.06, roughness: 0.68, alpha: 1 };
  }
  if (n.includes('sw_push')) {
    return { color: [0.22, 0.24, 0.27], metallic: 0.45, roughness: 0.38, alpha: 1 };
  }
  if (n.includes('sw_slide')) {
    return { color: [0.74, 0.77, 0.81], metallic: 0.82, roughness: 0.28, alpha: 1 };
  }
  if (n.includes('buzzer')) {
    return { color: [0.10, 0.11, 0.13], metallic: 0.08, roughness: 0.54, alpha: 1 };
  }
  if (n.includes('r_axial')) {
    return { color: [0.15, 0.38, 0.75], metallic: 0.1, roughness: 0.42, alpha: 1 };
  }
  if (n.includes('d_do-41') || n.includes('to-92')) {
    return { color: [0.11, 0.12, 0.13], metallic: 0.08, roughness: 0.48, alpha: 1 };
  }
  if (n.includes('c_disc')) {
    return { color: [0.80, 0.46, 0.10], metallic: 0.04, roughness: 0.42, alpha: 1 };
  }
  if (n.includes('cp_radial')) {
    return { color: [0.12, 0.19, 0.34], metallic: 0.18, roughness: 0.36, alpha: 1 };
  }
  if (n.includes('jst')) {
    return { color: [0.92, 0.90, 0.85], metallic: 0.02, roughness: 0.62, alpha: 1 };
  }
  return { color: [0.22, 0.24, 0.27], metallic: 0.15, roughness: 0.48, alpha: 1 };
}

async function main() {
  console.log('[step->glb] Downloading lastlink_board.step from zuraif/LASTLINK...');
  const res = await fetch(STEP_URL, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading STEP`);
  const stepBuf = new Uint8Array(await res.arrayBuffer());

  const occt = await occtimportjs();
  const result = occt.ReadStepFile(stepBuf, {
    linearUnit: 'millimeter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.0018,
    angularDeflection: 0.35,
  });

  if (!result.success) {
    throw new Error('occt-import-js failed to parse STEP file');
  }

  // Map mesh index -> hierarchy component name from result.root
  const meshPartNames = new Map();
  const walkRoot = (node, parentName = '') => {
    const label = node.name || parentName;
    if (Array.isArray(node.meshes)) {
      for (const mIdx of node.meshes) {
        meshPartNames.set(mIdx, label);
      }
    }
    for (const child of node.children || []) {
      walkRoot(child, label);
    }
  };
  walkRoot(result.root);

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const m of result.meshes) {
    const pos = m.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i] < minX) minX = pos[i];
      if (pos[i] > maxX) maxX = pos[i];
      if (pos[i + 1] < minY) minY = pos[i + 1];
      if (pos[i + 1] > maxY) maxY = pos[i + 1];
    }
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const bufferChunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const materials = [];
  const matCache = new Map();
  const nodes = [];
  const meshes = [];

  const getMaterialIdx = (pbr) => {
    const key = `${pbr.color.map((c) => c.toFixed(3)).join(',')}|${pbr.metallic}|${pbr.roughness}|${pbr.alpha}`;
    if (matCache.has(key)) return matCache.get(key);
    const idx = materials.length;
    materials.push({
      pbrMetallicRoughness: {
        baseColorFactor: [pbr.color[0], pbr.color[1], pbr.color[2], pbr.alpha],
        metallicFactor: pbr.metallic,
        roughnessFactor: pbr.roughness,
      },
      alphaMode: pbr.alpha < 1 ? 'BLEND' : 'OPAQUE',
      doubleSided: true,
    });
    matCache.set(key, idx);
    return idx;
  };

  const pushTypedArray = (arr, componentType, type, minMax) => {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = (4 - (buf.length % 4)) % 4;
    const padded = pad > 0 ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
    const bvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: buf.length });
    bufferChunks.push(padded);
    byteOffset += padded.length;

    const accIdx = accessors.length;
    const acc = {
      bufferView: bvIdx,
      componentType,
      count: type === 'VEC3' ? arr.length / 3 : arr.length,
      type,
    };
    if (minMax) {
      acc.min = minMax.min;
      acc.max = minMax.max;
    }
    accessors.push(acc);
    return accIdx;
  };

  for (let mIdx = 0; mIdx < result.meshes.length; mIdx++) {
    const m = result.meshes[mIdx];
    const partName = m.name || meshPartNames.get(mIdx) || `part_${mIdx}`;
    const rawPos = m.attributes.position.array;
    const pos = new Float32Array(rawPos.length);
    const pMin = [Infinity, Infinity, Infinity];
    const pMax = [-Infinity, -Infinity, -Infinity];

    for (let i = 0; i < rawPos.length; i += 3) {
      const x = rawPos[i] - cx;
      const y = rawPos[i + 1] - cy;
      const z = rawPos[i + 2];
      pos[i] = x;
      pos[i + 1] = y;
      pos[i + 2] = z;
      if (x < pMin[0]) pMin[0] = x;
      if (y < pMin[1]) pMin[1] = y;
      if (z < pMin[2]) pMin[2] = z;
      if (x > pMax[0]) pMax[0] = x;
      if (y > pMax[1]) pMax[1] = y;
      if (z > pMax[2]) pMax[2] = z;
    }

    const posAcc = pushTypedArray(pos, 5126, 'VEC3', { min: pMin, max: pMax });

    let normAcc;
    if (m.attributes.normal?.array) {
      const norm = new Float32Array(m.attributes.normal.array);
      normAcc = pushTypedArray(norm, 5126, 'VEC3');
    }

    if (!m.index?.array || !m.index.array.length) {
      console.warn(`[step->glb] Skipping mesh without triangle indices: ${partName}`);
      continue;
    }
    const idxArr = new Uint32Array(m.index.array);
    const idxAcc = pushTypedArray(idxArr, 5125, 'SCALAR');
    const pbr = pbrForComponent(partName);
    const matIdx = getMaterialIdx(pbr);

    const meshIdx = meshes.length;
    meshes.push({
      name: partName,
      primitives: [
        {
          attributes:
            normAcc !== undefined ? { POSITION: posAcc, NORMAL: normAcc } : { POSITION: posAcc },
          indices: idxAcc,
          material: matIdx,
        },
      ],
    });
    nodes.push({ name: partName, mesh: meshIdx });
  }

  const binBuffer = Buffer.concat(bufferChunks);
  const gltf = {
    asset: { version: '2.0', generator: 'lastlink-step-converter' },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    buffers: [{ byteLength: binBuffer.length }],
    bufferViews,
    accessors,
  };

  await fs.mkdir(path.dirname(OUT_GLB), { recursive: true });
  const glb = packGlb(gltf, binBuffer);
  await fs.writeFile(OUT_GLB, glb);
  console.log(`[step->glb] Wrote ${OUT_GLB} (${(glb.length / 1024).toFixed(1)} KB, ${meshes.length} colored parts)`);
}

main();
