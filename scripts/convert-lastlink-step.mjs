import fs from 'node:fs/promises';
import path from 'node:path';
import occtimportjs from 'occt-import-js';

const STEP_URL =
  'https://raw.githubusercontent.com/zuraif/LASTLINK/main/exports/lastlink_board.step';
const OUT_GLB = path.join(process.cwd(), 'public', 'assets', 'lastlink', 'carrier.glb');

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

  // Header
  out.writeUInt32LE(0x46546c67, offset); // 'glTF'
  offset += 4;
  out.writeUInt32LE(2, offset); // version 2
  offset += 4;
  out.writeUInt32LE(totalLen, offset);
  offset += 4;

  // JSON chunk
  out.writeUInt32LE(jsonChunk.length, offset);
  offset += 4;
  out.writeUInt32LE(0x4e4f534a, offset); // 'JSON'
  offset += 4;
  jsonChunk.copy(out, offset);
  offset += jsonChunk.length;

  // BIN chunk
  out.writeUInt32LE(binChunk.length, offset);
  offset += 4;
  out.writeUInt32LE(0x004e4942, offset); // 'BIN\0'
  offset += 4;
  binChunk.copy(out, offset);

  return out;
}

async function main() {
  console.log('[step->glb] Downloading lastlink_board.step from zuraif/LASTLINK...');
  const res = await fetch(STEP_URL);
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

  console.log('[step->glb] Parsed STEP meshes:', result.meshes.length);

  // Compute global bounding box to center X/Y at origin cleanly
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const m of result.meshes) {
    const pos = m.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i] < minX) minX = pos[i];
      if (pos[i] > maxX) maxX = pos[i];
      if (pos[i + 1] < minY) minY = pos[i + 1];
      if (pos[i + 1] > maxY) maxY = pos[i + 1];
      if (pos[i + 2] < minZ) minZ = pos[i + 2];
      if (pos[i + 2] > maxZ) maxZ = pos[i + 2];
    }
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  console.log(
    `[step->glb] STEP bbox mm: X=[${minX.toFixed(2)}..${maxX.toFixed(2)}] Y=[${minY.toFixed(2)}..${maxY.toFixed(2)}] Z=[${minZ.toFixed(2)}..${maxZ.toFixed(2)}]`
  );

  // Build glTF 2.0 structures
  const bufferChunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const materials = [];
  const matCache = new Map();
  const nodes = [];
  const meshes = [];

  const getMaterialIdx = (color) => {
    const rgb = Array.isArray(color) && color.length >= 3 ? color : [0.22, 0.25, 0.28];
    const key = rgb.map((c) => c.toFixed(3)).join(',');
    if (matCache.has(key)) return matCache.get(key);
    const idx = materials.length;
    const isCopperOrGold = rgb[0] > 0.65 && rgb[1] > 0.45 && rgb[2] < 0.35;
    const isSilver = Math.abs(rgb[0] - rgb[1]) < 0.08 && Math.abs(rgb[1] - rgb[2]) < 0.08 && rgb[0] > 0.55;
    materials.push({
      pbrMetallicRoughness: {
        baseColorFactor: [rgb[0], rgb[1], rgb[2], 1],
        metallicFactor: isCopperOrGold || isSilver ? 0.85 : 0.12,
        roughnessFactor: isCopperOrGold || isSilver ? 0.28 : 0.48,
      },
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

    const rawIdx = m.index.array;
    const idxArr = new Uint32Array(rawIdx);
    const idxAcc = pushTypedArray(idxArr, 5125, 'SCALAR');

    const primitives = [];
    if (Array.isArray(m.brep_faces) && m.brep_faces.length > 0) {
      // Group brep faces by color to minimize draw calls while preserving exact KiCad face colors
      const byMat = new Map();
      for (const face of m.brep_faces) {
        const matIdx = getMaterialIdx(face.color || m.color);
        if (!byMat.has(matIdx)) byMat.set(matIdx, []);
        const start = face.first * 3;
        const end = (face.last + 1) * 3;
        const bucket = byMat.get(matIdx);
        for (let k = start; k < end; k++) bucket.push(idxArr[k]);
      }
      for (const [matIdx, tris] of byMat.entries()) {
        const subIdx = new Uint32Array(tris);
        const subAcc = pushTypedArray(subIdx, 5125, 'SCALAR');
        primitives.push({
          attributes: normAcc !== undefined ? { POSITION: posAcc, NORMAL: normAcc } : { POSITION: posAcc },
          indices: subAcc,
          material: matIdx,
        });
      }
    } else {
      primitives.push({
        attributes: normAcc !== undefined ? { POSITION: posAcc, NORMAL: normAcc } : { POSITION: posAcc },
        indices: idxAcc,
        material: getMaterialIdx(m.color),
      });
    }

    const meshIdx = meshes.length;
    meshes.push({ name: m.name || `part_${mIdx}`, primitives });
    nodes.push({ name: m.name || `part_${mIdx}`, mesh: meshIdx });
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
  console.log(`[step->glb] Wrote ${OUT_GLB} (${(glb.length / 1024).toFixed(1)} KB, ${meshes.length} STEP parts)`);
}

main();
