export type HeartClass = 'AS' | 'MR' | 'MS' | 'MVP' | 'N';

export interface MfccLayer {
  name: string;
  activation: 'relu' | 'softmax';
  in: number;
  out: number;
  weights: number[];
  biases: number[];
}

export interface MfccTestSample {
  id: string;
  trueIdx: number;
  z: number[];
}

export interface MfccBundle {
  meta: {
    repo: string;
    commit: string;
    split: string;
    totalDataset: number;
    testCount: number;
    featureDim: number;
    trainableParams: number;
    testLoss: number;
  };
  classes: HeartClass[];
  scaler: {
    mean: number[];
    scale: number[];
  };
  classMeansZ: number[][];
  layers: MfccLayer[];
  samples: MfccTestSample[];
}

export interface PreparedModel {
  bundle: MfccBundle;
  layers: {
    inDim: number;
    outDim: number;
    activation: 'relu' | 'softmax';
    w: Float32Array;
    b: Float32Array;
  }[];
  samplesZ: Float32Array[];
  scratch1: Float32Array;
  scratch2: Float32Array;
  scratchOut: Float32Array;
}

export interface AblationMask {
  mfcc: boolean;
  delta: boolean;
  delta2: boolean;
  mean: boolean;
  std: boolean;
}

export const DEFAULT_ABLATION: AblationMask = {
  mfcc: true,
  delta: true,
  delta2: true,
  mean: true,
  std: true,
};

export const CLASS_INFO: Record<HeartClass, { name: string; acoustic: string }> = {
  AS: { name: 'Aortic Stenosis', acoustic: 'Systolic ejection murmur' },
  MR: { name: 'Mitral Regurgitation', acoustic: 'Pansystolic murmur' },
  MS: { name: 'Mitral Stenosis', acoustic: 'Low-frequency diastolic rumble' },
  MVP: { name: 'Mitral Valve Prolapse', acoustic: 'Mid-systolic click / murmur' },
  N: { name: 'Normal', acoustic: 'Clean S1 / S2 cardiac cycle' },
};

export const HEATMAP_ROWS: {
  key: string;
  label: string;
  stat: 'mean' | 'std';
  band: 'mfcc' | 'delta' | 'delta2';
  offset: number;
}[] = [
  { key: 'mean-mfcc', label: 'μ · MFCC', stat: 'mean', band: 'mfcc', offset: 0 },
  { key: 'mean-delta', label: 'μ · Δ', stat: 'mean', band: 'delta', offset: 13 },
  { key: 'mean-delta2', label: 'μ · ΔΔ', stat: 'mean', band: 'delta2', offset: 26 },
  { key: 'std-mfcc', label: 'σ · MFCC', stat: 'std', band: 'mfcc', offset: 39 },
  { key: 'std-delta', label: 'σ · Δ', stat: 'std', band: 'delta', offset: 52 },
  { key: 'std-delta2', label: 'σ · ΔΔ', stat: 'std', band: 'delta2', offset: 65 },
];

export function isFeatureActive(idx: number, mask: AblationMask): boolean {
  const isMean = idx < 39;
  if (isMean && !mask.mean) return false;
  if (!isMean && !mask.std) return false;
  const bandPos = idx % 39;
  if (bandPos < 13) return mask.mfcc;
  if (bandPos < 26) return mask.delta;
  return mask.delta2;
}

export function countActiveFeatures(mask: AblationMask): number {
  let count = 0;
  for (let i = 0; i < 78; i++) {
    if (isFeatureActive(i, mask)) count++;
  }
  return count;
}

export function getFeatureDescriptor(idx: number): {
  statLabel: string;
  bandLabel: string;
  coeff: number;
} {
  const statLabel = idx < 39 ? 'Mean (μ)' : 'Std Dev (σ)';
  const bandPos = idx % 39;
  const bandLabel = bandPos < 13 ? 'MFCC' : bandPos < 26 ? 'Δ Velocity' : 'ΔΔ Accel';
  const coeff = (bandPos % 13) + 1;
  return { statLabel, bandLabel, coeff };
}

export function prepareModel(bundle: MfccBundle): PreparedModel {
  const layers = bundle.layers.map((l) => ({
    inDim: l.in,
    outDim: l.out,
    activation: l.activation,
    w: Float32Array.from(l.weights),
    b: Float32Array.from(l.biases),
  }));
  const samplesZ = bundle.samples.map((s) => Float32Array.from(s.z));
  return {
    bundle,
    layers,
    samplesZ,
    scratch1: new Float32Array(128),
    scratch2: new Float32Array(64),
    scratchOut: new Float32Array(5),
  };
}

/**
 * Runs exact 78 -> 128 (ReLU) -> 64 (ReLU) -> 5 (Softmax) forward pass.
 * Masked features are replaced with z = 0.0 (exact training-set mean imputation).
 */
export function forwardPass(
  model: PreparedModel,
  inputZ: ArrayLike<number>,
  mask: AblationMask
): number[] {
  const l0 = model.layers[0];
  const l1 = model.layers[1];
  const l2 = model.layers[2];
  const h1 = model.scratch1;
  const h2 = model.scratch2;
  const out = model.scratchOut;

  // Mask vector directly (0 = training mean)
  const x = new Float32Array(78);
  for (let i = 0; i < 78; i++) {
    x[i] = isFeatureActive(i, mask) ? inputZ[i] : 0;
  }

  // Dense(128, relu)
  for (let o = 0; o < l0.outDim; o++) {
    let sum = l0.b[o];
    for (let i = 0; i < l0.inDim; i++) {
      sum += x[i] * l0.w[i * l0.outDim + o];
    }
    h1[o] = sum > 0 ? sum : 0;
  }

  // Dense(64, relu)
  for (let o = 0; o < l1.outDim; o++) {
    let sum = l1.b[o];
    for (let i = 0; i < l1.inDim; i++) {
      sum += h1[i] * l1.w[i * l1.outDim + o];
    }
    h2[o] = sum > 0 ? sum : 0;
  }

  // Dense(5, softmax)
  let maxLogit = -Infinity;
  for (let o = 0; o < l2.outDim; o++) {
    let sum = l2.b[o];
    for (let i = 0; i < l2.inDim; i++) {
      sum += h2[i] * l2.w[i * l2.outDim + o];
    }
    out[o] = sum;
    if (sum > maxLogit) maxLogit = sum;
  }

  let denom = 0;
  for (let o = 0; o < l2.outDim; o++) {
    const e = Math.exp(out[o] - maxLogit);
    out[o] = e;
    denom += e;
  }
  return [
    out[0] / denom,
    out[1] / denom,
    out[2] / denom,
    out[3] / denom,
    out[4] / denom,
  ];
}

export interface EvalResult {
  preds: number[];
  probs: number[][];
  confusion: number[][];
  correct: number;
  accuracy: number;
  loss: number;
}

export function evaluateDataset(model: PreparedModel, mask: AblationMask): EvalResult {
  const n = model.bundle.samples.length;
  const numClasses = model.bundle.classes.length;
  const confusion = Array.from({ length: numClasses }, () => Array(numClasses).fill(0));
  const preds: number[] = new Array(n);
  const probs: number[][] = new Array(n);

  let correct = 0;
  let lossSum = 0;

  for (let s = 0; s < n; s++) {
    const p = forwardPass(model, model.samplesZ[s], mask);
    probs[s] = p;
    let bestIdx = 0;
    for (let c = 1; c < numClasses; c++) {
      if (p[c] > p[bestIdx]) bestIdx = c;
    }
    const trueIdx = model.bundle.samples[s].trueIdx;
    preds[s] = bestIdx;
    confusion[trueIdx][bestIdx]++;
    if (bestIdx === trueIdx) correct++;
    lossSum += -Math.log(Math.max(p[trueIdx], 1e-12));
  }

  return {
    preds,
    probs,
    confusion,
    correct,
    accuracy: n > 0 ? correct / n : 0,
    loss: n > 0 ? lossSum / n : 0,
  };
}
