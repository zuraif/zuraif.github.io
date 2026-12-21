import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import type { ProjectImage } from '../utils/contentLoader';
import {
  CLASS_INFO,
  countActiveFeatures,
  DEFAULT_ABLATION,
  evaluateDataset,
  getFeatureDescriptor,
  HEATMAP_ROWS,
  prepareModel,
  type AblationMask,
  type MfccBundle,
  type PreparedModel,
} from '../utils/mfccInference';

interface MfccInferenceLabProps {
  images?: ProjectImage[];
  onZoomImage?: (img: ProjectImage) => void;
}

type QuickScope = 'ERRORS' | 'ALL';
type StepIndex = 0 | 1 | 2 | 3 | 4;

interface CellFilter {
  trueIdx: number;
  predIdx: number;
}

const STEPS: {
  num: string;
  short: string;
  title: string;
  tag: string;
  what: string;
  why: string;
  source: string;
}[] = [
  {
    num: '01',
    short: 'Raw & Denoise',
    title: 'Filter Noise & Normalize Audio',
    tag: 'MATLAB DSP',
    what: 'Loads the stethoscope .wav recording, converts stereo to mono, scans its frequency spectrum (Welch PSD) to pick an adaptive bandpass filter, and scales the loudest peak to 1.0.',
    why: 'Real heart recordings have unequal volume, low-frequency rumble (body movement), and high-frequency hiss. Without normalizing and filtering, the classifier learns mic gain instead of heart sounds.',
    source: 'src/matlab/normalizeAudio.m · denoise_and_normalize.m · 300-order FIR bandpass',
  },
  {
    num: '02',
    short: 'S1/S2 Segment',
    title: 'Detect S1 ("Lub") & S2 ("Dub") Peaks',
    tag: 'WAVELET SWT',
    what: 'Splits the signal into 50–150 Hz and 150–400 Hz bands, applies a level-4 db6 Stationary Wavelet Transform, computes the Shannon energy envelope, smooths it, and marks peaks above a moving threshold.',
    why: 'Murmurs happen between S1 and S2. Highlighting those primary beats verifies the recording actually contains clean cardiac cycles before extracting features.',
    source: 'src/matlab/segment_heart_sounds.m · db6 SWT (lvl 4) · 1.5× moving median',
  },
  {
    num: '03',
    short: 'MFCC & Δ',
    title: 'Extract Spectral & Time-Derivative Tracks',
    tag: 'REAL REPO PLOTS',
    what: 'Slices audio into overlapping 25 ms Hann windows (stepping every 10 ms). For each slice, extracts 13 Mel-Frequency Cepstral Coefficients (MFCCs), plus velocity (Δ) and acceleration (ΔΔ) derivatives.',
    why: 'Raw waveforms are noisy and huge. MFCCs compress sound into the perceptual pitch/timbre envelope, while Δ and ΔΔ capture how a murmur starts, peaks, and fades across frames.',
    source: 'src/matlab/extractMfccFeat.m · deltas.m · 25 ms window / 10 ms hop',
  },
  {
    num: '04',
    short: '78-D Vector',
    title: 'Summarize Into a Fixed 78-Number Fingerprint',
    tag: 'REAL TEST DATA',
    what: 'Because recordings vary in length, the pipeline averages and measures spread across all frames: 39 means (μ) + 39 standard deviations (σ) = 78 features per clip, standardized with StandardScaler.',
    why: 'A compact fixed vector lets a tiny neural net train fast on 1,000 clips — but averaging discards exact beat timing, which is why acoustically similar murmurs like AS and MVP occasionally overlap.',
    source: 'src/matlab/extractFeatures.m · features/*.csv · sklearn StandardScaler',
  },
  {
    num: '05',
    short: 'DNN Classify',
    title: 'Run the Neural Network & Read Probabilities',
    tag: 'LIVE KERAS WEIGHTS',
    what: 'Feeds the exact 78-number vector from Step 4 into a 3-layer TensorFlow/Keras neural network (18,693 parameters) and outputs a probability for each of the 5 cardiac conditions via Softmax.',
    why: 'Running the real exported weights directly in the browser lets you inspect both correct predictions and genuine mix-ups — and test how muting feature groups changes accuracy across all 200 clips.',
    source: 'src/python/train_model.py · predict.py · models/heart_model.keras (92.50%, n=200)',
  },
];

function zToColor(z: number, active: boolean): string {
  if (!active) return 'rgb(var(--g100))';
  const clamped = Math.max(-3.0, Math.min(3.0, z));
  const pct = Math.round((Math.abs(clamped) / 3.0) * 62);
  if (pct < 5) return 'rgb(var(--g50))';
  const hue = clamped >= 0 ? 'var(--pol-down)' : 'var(--water-2)';
  return `color-mix(in oklab, ${hue} ${pct}%, rgb(var(--paper)))`;
}

// Deterministic pseudo-noise helper so illustrative Step 1/2 waveforms stay crisp & reproducible
function hashNoise(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Generates illustrative PCG waveform data (2 cardiac cycles over 1.8 s)
 * for Step 1 (raw vs filtered/normalized) and Step 2 (Shannon energy envelope + peaks).
 */
function buildIllustrativePcg() {
  const N = 320;
  const duration = 1.8;
  const raw: number[] = [];
  const clean: number[] = [];
  const env: number[] = [];

  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * duration;
    // Two beats at 0.0..0.9s and 0.9..1.8s
    const phase = t % 0.9;
    const s1 = 0.96 * Math.exp(-Math.pow((phase - 0.18) / 0.036, 2));
    const s2 = 0.68 * Math.exp(-Math.pow((phase - 0.46) / 0.030, 2));
    const murmur = 0.18 * Math.exp(-Math.pow((phase - 0.31) / 0.068, 2));
    // Small baseline bump that triggers false peak when threshold multiplier is too low
    const artifact = 0.24 * Math.exp(-Math.pow((phase - 0.72) / 0.028, 2));

    const carrier = Math.sin(2 * Math.PI * 22 * t) * 0.65 + Math.sin(2 * Math.PI * 39 * t) * 0.35;
    const cleanVal = (s1 + s2 + murmur) * carrier + artifact * 0.12 * Math.sin(2 * Math.PI * 19 * t);
    const drift = 0.22 * Math.sin(2 * Math.PI * 1.1 * t);
    const hiss = 0.11 * hashNoise(i);
    const rawVal = cleanVal * 0.56 + drift + hiss;

    raw.push(rawVal);
    clean.push(cleanVal);

    // Shannon-energy-like envelope magnitude from S1, S2, murmur, and subtle artifact
    const eSq = Math.pow(s1 + s2 + artifact * 1.38 + murmur * 0.55 + Math.abs(hashNoise(i)) * 0.04, 2);
    const normE = Math.min(0.99, eSq);
    const shannon = normE > 1e-4 ? Math.abs(-normE * Math.log(Math.max(normE, 1e-4))) : 0;
    // Scale envelope nicely so peaks stand out: S1 ~ 0.37, S2 ~ 0.35, artifact ~ 0.19
    env.push(s1 * 0.95 + s2 * 0.68 + artifact * 1.05 + murmur * 0.32 + Math.abs(shannon) * 0.08);
  }

  const maxClean = Math.max(...clean.map(Math.abs), 1e-6);
  const cleanNorm = clean.map((v) => v / maxClean);
  const maxEnv = Math.max(...env, 1e-6);
  const envNorm = env.map((v) => v / maxEnv);

  // Moving baseline (local median approximation)
  const baseline = envNorm.map((_, i) => {
    const start = Math.max(0, i - 28);
    const end = Math.min(N - 1, i + 28);
    const win = envNorm.slice(start, end + 1).sort((a, b) => a - b);
    return Math.max(0.25, win[Math.floor(win.length / 2)] * 1.1 + 0.16);
  });

  return { N, duration, raw, cleanNorm, envNorm, baseline };
}

const PCG_DEMO = buildIllustrativePcg();

/**
 * Calm, step-by-step interactive walkthrough of the complete PCG Heart Sound
 * classification pipeline — from raw audio to live in-browser Keras DNN inference.
 */
export function MfccInferenceLab({ images = [], onZoomImage }: MfccInferenceLabProps) {
  const [step, setStep] = useState<StepIndex>(0);
  const [showFiltered, setShowFiltered] = useState<boolean>(false);
  const [threshMult, setThreshMult] = useState<number>(1.5);
  const [mfccPlotTab, setMfccPlotTab] = useState<'mel' | 'delta'>('mel');

  // Shared model + clip state across Steps 4 & 5
  const [model, setModel] = useState<PreparedModel | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mask, setMask] = useState<AblationMask>(DEFAULT_ABLATION);
  const [scope, setScope] = useState<QuickScope>('ERRORS');
  const [cellFilter, setCellFilter] = useState<CellFilter | null>(null);
  const [samplePos, setSamplePos] = useState<number>(0);
  const [showResidual, setShowResidual] = useState<boolean>(false);
  const [inspectedFeature, setInspectedFeature] = useState<number>(0);

  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}assets/mfcc/model-bundle.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<MfccBundle>;
      })
      .then((bundle) => {
        if (!alive) return;
        const prepared = prepareModel(bundle);
        setModel(prepared);

        const baseline = evaluateDataset(prepared, DEFAULT_ABLATION);
        const asIdx = bundle.classes.indexOf('AS');
        const mvpIdx = bundle.classes.indexOf('MVP');
        const firstAsMvp = bundle.samples.findIndex(
          (s, i) => s.trueIdx === asIdx && baseline.preds[i] === mvpIdx
        );
        const firstError = bundle.samples.findIndex((s, i) => s.trueIdx !== baseline.preds[i]);
        setSamplePos(firstAsMvp >= 0 ? firstAsMvp : firstError >= 0 ? firstError : 0);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load model');
      });

    return () => {
      alive = false;
    };
  }, []);

  const baselineEval = useMemo(
    () => (model ? evaluateDataset(model, DEFAULT_ABLATION) : null),
    [model]
  );
  const liveEval = useMemo(() => (model ? evaluateDataset(model, mask) : null), [model, mask]);
  const activeDim = useMemo(() => countActiveFeatures(mask), [mask]);
  const isAblated = activeDim < 78;

  const filteredIndices = useMemo(() => {
    if (!model || !liveEval) return [];
    const out: number[] = [];
    for (let i = 0; i < model.bundle.samples.length; i++) {
      const s = model.bundle.samples[i];
      const pred = liveEval.preds[i];
      if (cellFilter) {
        if (s.trueIdx === cellFilter.trueIdx && pred === cellFilter.predIdx) out.push(i);
        continue;
      }
      if (scope === 'ALL' || s.trueIdx !== pred) out.push(i);
    }
    return out;
  }, [model, liveEval, scope, cellFilter]);

  const effectiveSamplePos = useMemo(() => {
    if (filteredIndices.length === 0) return samplePos;
    return filteredIndices.includes(samplePos) ? samplePos : filteredIndices[0];
  }, [filteredIndices, samplePos]);

  const cursorInFilter = filteredIndices.indexOf(effectiveSamplePos);

  const stepSample = (delta: number) => {
    if (filteredIndices.length === 0) return;
    const base = cursorInFilter >= 0 ? cursorInFilter : 0;
    const next = (base + delta + filteredIndices.length) % filteredIndices.length;
    setSamplePos(filteredIndices[next]);
  };

  const toggleMask = (key: keyof AblationMask) => {
    setMask((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCellClick = (trueIdx: number, predIdx: number, count: number) => {
    if (count === 0) return;
    if (cellFilter && cellFilter.trueIdx === trueIdx && cellFilter.predIdx === predIdx) {
      setCellFilter(null);
      return;
    }
    setCellFilter({ trueIdx, predIdx });
    if (model && liveEval) {
      const firstMatch = model.bundle.samples.findIndex(
        (s, i) => s.trueIdx === trueIdx && liveEval.preds[i] === predIdx
      );
      if (firstMatch >= 0) setSamplePos(firstMatch);
    }
  };

  // Detected peaks for Step 2 dynamic threshold slider
  const detectedPeaks = useMemo(() => {
    const peaks: { idx: number; val: number; kind: 'S1' | 'S2' | 'NOISE' }[] = [];
    const { N, envNorm, baseline } = PCG_DEMO;
    const minDist = 20;
    for (let i = 3; i < N - 3; i++) {
      const v = envNorm[i];
      if (v <= baseline[i] * threshMult) continue;
      let isMax = true;
      for (let j = i - 3; j <= i + 3; j++) {
        if (envNorm[j] > v) {
          isMax = false;
          break;
        }
      }
      if (!isMax) continue;
      if (peaks.length > 0 && i - peaks[peaks.length - 1].idx < minDist) {
        if (v > peaks[peaks.length - 1].val) {
          peaks[peaks.length - 1] = { idx: i, val: v, kind: 'S1' };
        }
        continue;
      }
      const phase = ((i / (N - 1)) * PCG_DEMO.duration) % 0.9;
      const kind: 'S1' | 'S2' | 'NOISE' =
        Math.abs(phase - 0.18) < 0.08 ? 'S1' : Math.abs(phase - 0.46) < 0.08 ? 'S2' : 'NOISE';
      peaks.push({ idx: i, val: v, kind });
    }
    return peaks;
  }, [threshMult]);

  // Real bundled Step 3 repo images
  const melImg = images.find((img) => img.filename.includes('mel'));
  const deltaImg = images.find((img) => img.filename.includes('delta'));
  const activeStep3Img = mfccPlotTab === 'mel' ? melImg : deltaImg;

  const activeMeta = STEPS[step];

  // Shared clip picker rendered cleanly inside Steps 4 & 5
  const renderClipPicker = () => {
    if (!model || !liveEval) return null;
    const classes = model.bundle.classes;
    const sample = model.bundle.samples[effectiveSamplePos];
    const grouped = classes
      .map((cls, ci) => ({
        cls,
        items: filteredIndices.filter((idx) => model.bundle.samples[idx].trueIdx === ci),
      }))
      .filter((g) => g.items.length > 0);

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="micro-label text-[rgb(var(--g500))]">
            ACTIVE TEST CLIP
          </span>
          <div className="inline-flex rounded-md border border-g200 overflow-hidden font-mono text-[10.5px]">
            <button
              type="button"
              onClick={() => {
                setCellFilter(null);
                setScope('ERRORS');
              }}
              className={`px-2 py-0.5 cursor-pointer ${
                !cellFilter && scope === 'ERRORS'
                  ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))]'
              }`}
            >
              Errors ({liveEval.preds.filter((p, i) => p !== model.bundle.samples[i].trueIdx).length})
            </button>
            <button
              type="button"
              onClick={() => {
                setCellFilter(null);
                setScope('ALL');
              }}
              className={`px-2 py-0.5 border-l border-g200 cursor-pointer ${
                !cellFilter && scope === 'ALL'
                  ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))]'
              }`}
            >
              All (200)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => stepSample(-1)}
            disabled={filteredIndices.length === 0}
            aria-label="Previous test clip"
            className="p-1.5 rounded-lg border border-g200 bg-[rgb(var(--paper))] enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <select
            aria-label="Select test clip"
            value={effectiveSamplePos}
            onChange={(e) => setSamplePos(Number(e.target.value))}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--ink))] text-[12.5px] cursor-pointer"
          >
            {grouped.map((grp) => (
              <optgroup key={grp.cls} label={`${grp.cls} — ${CLASS_INFO[grp.cls].name}`}>
                {grp.items.map((idx) => {
                  const s = model.bundle.samples[idx];
                  const pCls = classes[liveEval.preds[idx]];
                  const ok = s.trueIdx === liveEval.preds[idx];
                  return (
                    <option key={s.id} value={idx}>
                      {ok ? '✓' : '✗'} {s.id} → {pCls}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            onClick={() => stepSample(1)}
            disabled={filteredIndices.length === 0}
            aria-label="Next test clip"
            className="p-1.5 rounded-lg border border-g200 bg-[rgb(var(--paper))] enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11.5px] text-[rgb(var(--g500))]">
          Actual: <strong className="text-[rgb(var(--ink))]">{CLASS_INFO[classes[sample.trueIdx]].name} ({classes[sample.trueIdx]})</strong>
          {cellFilter && (
            <button
              type="button"
              onClick={() => setCellFilter(null)}
              className="ml-2 underline underline-offset-2 text-[rgb(var(--ink))] cursor-pointer"
            >
              Clear matrix filter
            </button>
          )}
        </div>
      </div>
    );
  };

  // SVG path builders for Steps 1 & 2
  const svgW = 540;
  const svgH = 210;
  const padY = 18;
  const waveMid = svgH / 2;
  const waveAmp = svgH / 2 - padY;

  const waveData = showFiltered ? PCG_DEMO.cleanNorm : PCG_DEMO.raw;
  const wavePath = waveData
    .map((v, i) => {
      const x = (i / (PCG_DEMO.N - 1)) * svgW;
      const y = waveMid - v * waveAmp * 0.88;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const envPath = PCG_DEMO.envNorm
    .map((v, i) => {
      const x = (i / (PCG_DEMO.N - 1)) * svgW;
      const y = svgH - 22 - v * (svgH - 46);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const threshPath = PCG_DEMO.baseline
    .map((b, i) => {
      const x = (i / (PCG_DEMO.N - 1)) * svgW;
      const v = Math.min(1.02, b * threshMult);
      const y = svgH - 22 - v * (svgH - 46);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const classes = model?.bundle.classes ?? ['AS', 'MR', 'MS', 'MVP', 'N'];
  const sample = model?.bundle.samples[effectiveSamplePos];
  const sampleProbs = liveEval?.probs[effectiveSamplePos];
  const baseProbs = baselineEval?.probs[effectiveSamplePos];
  const predIdx = liveEval?.preds[effectiveSamplePos] ?? 0;
  const isCorrect = sample ? predIdx === sample.trueIdx : true;
  const accDeltaPp =
    liveEval && baselineEval ? (liveEval.accuracy - baselineEval.accuracy) * 100 : 0;
  const diagMax = liveEval ? Math.max(1, ...liveEval.confusion.flat()) : 1;

  const fd = getFeatureDescriptor(inspectedFeature);
  const featZ = sample ? sample.z[inspectedFeature] : 0;
  const trueMeanZ =
    model && sample ? model.bundle.classMeansZ[sample.trueIdx][inspectedFeature] : 0;

  return (
    <section
      aria-label="End-to-end PCG Heart Sound classification pipeline walkthrough"
      className="mt-10 pt-8 border-t border-g200 space-y-5"
    >
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span
            className="micro-label font-semibold tracking-[0.08em]"
            style={{ color: 'var(--water-2)' }}
          >
            01 // END-TO-END PIPELINE WALKTHROUGH
          </span>
          <h2 className="mt-1 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
            From Raw Heart Sound Audio to Classification
          </h2>
          <p className="mt-1 text-[13.5px] leading-[1.55] text-[rgb(var(--g700))] max-w-[680px]">
            Step through each stage of the pipeline to see how a noisy stethoscope recording
            becomes a 5-class cardiac prediction.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[rgb(var(--g500))] shrink-0">
          5 stages · MATLAB → Keras
        </span>
      </div>

      {/* Horizontal 5-Step Progress Stepper */}
      <nav
        aria-label="Pipeline stages"
        className="grid grid-cols-2 sm:grid-cols-5 gap-2"
      >
        {STEPS.map((st, idx) => {
          const active = idx === step;
          const passed = idx < step;
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => setStep(idx as StepIndex)}
              aria-current={active ? 'step' : undefined}
              className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                active
                  ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                  : passed
                    ? 'border-g200 bg-[rgb(var(--surface))] text-[rgb(var(--ink))] hover:border-ink'
                    : 'border-g200 bg-[rgb(var(--g50))] text-[rgb(var(--g700))] hover:border-ink hover:text-[rgb(var(--ink))]'
              }`}
            >
              <div
                className={`font-mono text-[10px] tracking-[0.06em] ${
                  active ? 'opacity-75' : 'text-[rgb(var(--g500))]'
                }`}
              >
                STEP {st.num}
              </div>
              <div className="mt-0.5 text-[12.5px] font-semibold truncate">{st.short}</div>
            </button>
          );
        })}
      </nav>

      {/* Single Focused Stage Card */}
      <div className="rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden">
        {/* Stage Header Bar */}
        <div className="px-5 py-3 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] font-semibold text-[rgb(var(--ink))]">
              STEP {activeMeta.num} / 05
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g700))]">
              {activeMeta.tag}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1) as StepIndex)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-g200 bg-[rgb(var(--paper))] enabled:hover:border-ink disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={step === 4}
              onClick={() => setStep((s) => Math.min(4, s + 1) as StepIndex)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))] enabled:hover:opacity-90 disabled:opacity-35 disabled:bg-[rgb(var(--paper))] disabled:text-[rgb(var(--ink))] disabled:border-g200 cursor-pointer disabled:cursor-default"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Spacious 2-Column Content: Explanation (Left) + Single Interactive Visual (Right) */}
        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-7 items-start">
          {/* LEFT: Plain-English Description */}
          <div className="space-y-5">
            <div>
              <h3 className="text-[20px] sm:text-[23px] font-semibold tracking-[-0.02em] leading-[1.2] text-[rgb(var(--ink))]">
                {activeMeta.title}
              </h3>
            </div>

            <div className="space-y-1.5">
              <div className="micro-label text-[rgb(var(--g500))]">WHAT IT DOES</div>
              <p className="text-[14px] leading-[1.65] text-[rgb(var(--ink))]">{activeMeta.what}</p>
            </div>

            <div className="space-y-1.5">
              <div className="micro-label text-[rgb(var(--g500))]">WHY IT MATTERS</div>
              <p className="text-[13.5px] leading-[1.65] text-[rgb(var(--g700))]">{activeMeta.why}</p>
            </div>

            {/* Extra clip selector for Step 4 & Step 5 so the user picks the clip right beside the explanation */}
            {(step === 3 || step === 4) && model && liveEval && (
              <div className="pt-4 border-t border-g200">{renderClipPicker()}</div>
            )}
          </div>

          {/* RIGHT: One Clean Interactive Visual Per Step */}
          <div className="min-w-0 space-y-3">
            {/* STEP 1: Raw vs Filtered & Normalized PCG Waveform */}
            {step === 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-g200 overflow-hidden font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowFiltered(false)}
                      className={`px-3 py-1.5 cursor-pointer transition-colors ${
                        !showFiltered
                          ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                          : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      Raw Recording
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFiltered(true)}
                      className={`px-3 py-1.5 border-l border-g200 cursor-pointer transition-colors ${
                        showFiltered
                          ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                          : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      Filtered &amp; Normalized
                    </button>
                  </div>
                  <span className="font-mono text-[10.5px] text-[rgb(var(--g500))]">
                    {showFiltered ? 'Peak = ±1.00 · Bandpass clean' : 'Includes rumble + hiss'}
                  </span>
                </div>

                <div className="rounded-lg border border-g200 stage-grid-bg bg-[rgb(var(--paper))] p-3">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-[210px]"
                    role="img"
                    aria-label={
                      showFiltered
                        ? 'Illustrative filtered and normalized PCG heart sound waveform'
                        : 'Illustrative raw PCG heart sound waveform with low-frequency drift and hiss'
                    }
                  >
                    {/* ±1.0 normalization guide lines */}
                    <line
                      x1="0"
                      y1={waveMid - waveAmp * 0.88}
                      x2={svgW}
                      y2={waveMid - waveAmp * 0.88}
                      stroke="rgb(var(--g200))"
                      strokeDasharray="4 4"
                    />
                    <line x1="0" y1={waveMid} x2={svgW} y2={waveMid} stroke="rgb(var(--g200))" />
                    <line
                      x1="0"
                      y1={waveMid + waveAmp * 0.88}
                      x2={svgW}
                      y2={waveMid + waveAmp * 0.88}
                      stroke="rgb(var(--g200))"
                      strokeDasharray="4 4"
                    />
                    <text x="6" y={waveMid - waveAmp * 0.88 - 5} fontSize="9.5" fill="rgb(var(--g500))" fontFamily="ui-monospace, monospace">
                      +1.0
                    </text>
                    <text x="6" y={waveMid + waveAmp * 0.88 + 11} fontSize="9.5" fill="rgb(var(--g500))" fontFamily="ui-monospace, monospace">
                      −1.0
                    </text>
                    <path
                      d={wavePath}
                      fill="none"
                      stroke={showFiltered ? 'var(--water-2)' : 'var(--pol-down)'}
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <p className="text-[12px] text-[rgb(var(--g500))]">
                  Illustrative waveform — raw <span className="font-mono">.wav</span> clips from
                  the Yaseen dataset are excluded from git. Toggle above to compare raw drift vs
                  bandpass-filtered, peak-normalized output.
                </p>
              </>
            )}

            {/* STEP 2: S1 / S2 Segmentation via Dynamic Threshold */}
            {step === 1 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label
                    htmlFor="thresh-slider"
                    className="flex items-center gap-3 text-[12.5px] font-medium text-[rgb(var(--ink))]"
                  >
                    <span>Threshold multiplier:</span>
                    <input
                      id="thresh-slider"
                      type="range"
                      min={1.0}
                      max={2.4}
                      step={0.1}
                      value={threshMult}
                      onChange={(e) => setThreshMult(Number(e.target.value))}
                      className="w-32 sm:w-40 accent-[rgb(var(--ink))] cursor-pointer"
                    />
                    <span className="font-mono text-[12px] px-1.5 py-0.5 rounded border border-g200 bg-[rgb(var(--paper))]">
                      {threshMult.toFixed(1)}×{Math.abs(threshMult - 1.5) < 0.01 ? ' (repo)' : ''}
                    </span>
                  </label>
                  <span className="font-mono text-[11px] text-[rgb(var(--g700))]">
                    Detected: <strong>{detectedPeaks.length}</strong> peaks
                  </span>
                </div>

                <div className="rounded-lg border border-g200 stage-grid-bg bg-[rgb(var(--paper))] p-3">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-[210px]"
                    role="img"
                    aria-label={`Shannon energy envelope with dynamic threshold at ${threshMult.toFixed(1)}x detecting ${detectedPeaks.length} peaks`}
                  >
                    <line
                      x1="0"
                      y1={svgH - 22}
                      x2={svgW}
                      y2={svgH - 22}
                      stroke="rgb(var(--g200))"
                    />
                    <path
                      d={envPath}
                      fill="none"
                      stroke="var(--water-2)"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <path
                      d={threshPath}
                      fill="none"
                      stroke="var(--hud-ok)"
                      strokeWidth="1.6"
                      strokeDasharray="5 4"
                    />
                    {detectedPeaks.map((p) => {
                      const cx = (p.idx / (PCG_DEMO.N - 1)) * svgW;
                      const cy = svgH - 22 - p.val * (svgH - 46);
                      const isNoise = p.kind === 'NOISE';
                      return (
                        <g key={p.idx}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r="5"
                            fill={isNoise ? 'var(--stain-ochre)' : 'var(--pol-down)'}
                            stroke="rgb(var(--paper))"
                            strokeWidth="1.5"
                          />
                          <text
                            x={cx}
                            y={cy - 9}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="600"
                            fill={isNoise ? 'var(--stain-ochre)' : 'rgb(var(--ink))'}
                            fontFamily="ui-monospace, monospace"
                          >
                            {p.kind}
                          </text>
                        </g>
                      );
                    })}
                    <text x="8" y={svgH - 7} fontSize="9.5" fill="rgb(var(--g500))" fontFamily="ui-monospace, monospace">
                      0.0 s
                    </text>
                    <text x={svgW - 36} y={svgH - 7} fontSize="9.5" fill="rgb(var(--g500))" fontFamily="ui-monospace, monospace">
                      1.8 s
                    </text>
                  </svg>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[rgb(var(--g500))]">
                  <span>
                    Blue = Shannon envelope · Green dashed = dynamic threshold.
                  </span>
                  <span>
                    {detectedPeaks.some((p) => p.kind === 'NOISE')
                      ? 'Too low — picking up noise ripples.'
                      : detectedPeaks.length < 4
                        ? 'Too high — missing quieter S2 beats.'
                        : 'Clean lock on S1 & S2 (4 beats).'}
                  </span>
                </div>
              </>
            )}

            {/* STEP 3: Real Repo MFCC & Delta Plots */}
            {step === 2 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-g200 overflow-hidden font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => setMfccPlotTab('mel')}
                      className={`px-3 py-1.5 cursor-pointer transition-colors ${
                        mfccPlotTab === 'mel'
                          ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                          : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      13 MFCCs
                    </button>
                    <button
                      type="button"
                      onClick={() => setMfccPlotTab('delta')}
                      className={`px-3 py-1.5 border-l border-g200 cursor-pointer transition-colors ${
                        mfccPlotTab === 'delta'
                          ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                          : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      Δ &amp; ΔΔ Derivatives
                    </button>
                  </div>
                  <span className="font-mono text-[10.5px] text-[rgb(var(--g500))]">
                    Actual MATLAB output plot
                  </span>
                </div>

                <div className="relative rounded-lg border border-g200 stage-grid-bg bg-[rgb(var(--paper))] h-[250px] flex items-center justify-center overflow-hidden">
                  {activeStep3Img ? (
                    <>
                      <img
                        src={activeStep3Img.src}
                        alt={activeStep3Img.caption}
                        className="w-full h-full object-contain p-2"
                      />
                      {onZoomImage && (
                        <button
                          type="button"
                          onClick={() => onZoomImage(activeStep3Img)}
                          className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded border border-ink bg-[rgb(var(--paper))]/90 font-mono text-[10.5px] cursor-pointer hover:bg-[rgb(var(--ink))] hover:text-[rgb(var(--paper))]"
                        >
                          <ZoomIn className="w-3 h-3" />
                          <span>Zoom</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="font-mono text-[12px] text-[rgb(var(--g500))]">
                      Plot unavailable
                    </span>
                  )}
                </div>

                <p className="text-[12px] text-[rgb(var(--g500))]">
                  {mfccPlotTab === 'mel'
                    ? 'Rows 1–13 are the cepstral coefficients across time frames (25 ms window, 10 ms hop).'
                    : 'Top: first derivative (Δ velocity). Bottom: second derivative (ΔΔ acceleration) capturing sharp murmur transitions.'}
                </p>
              </>
            )}

            {/* STEP 4: Real 78-D Standardized Fingerprint */}
            {step === 3 && (
              <>
                {loadError || !model || !sample ? (
                  <div className="h-[250px] rounded-lg border border-g200 bg-[rgb(var(--g50))] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
                    {loadError ? `Failed to load real test data (${loadError}).` : 'Loading real 78-D vectors...'}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="micro-label text-[rgb(var(--g500))]">
                        6 × 13 REAL FEATURE VECTOR ({sample.id})
                      </span>
                      <button
                        type="button"
                        aria-pressed={showResidual}
                        onClick={() => setShowResidual((v) => !v)}
                        className={`px-2.5 py-1 rounded-md border font-mono text-[10.5px] cursor-pointer ${
                          showResidual
                            ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                            : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:border-ink'
                        }`}
                      >
                        {showResidual
                          ? `Showing vs ${classes[sample.trueIdx]} avg`
                          : `Compare vs ${classes[sample.trueIdx]} avg`}
                      </button>
                    </div>

                    <div className="rounded-lg border border-g200 bg-[rgb(var(--paper))] p-3 overflow-x-auto">
                      <div className="min-w-[420px] space-y-1.5">
                        <div className="grid grid-cols-[74px_repeat(13,minmax(0,1fr))] gap-1 font-mono text-[9.5px] text-[rgb(var(--g500))] text-center">
                          <span />
                          {Array.from({ length: 13 }, (_, c) => (
                            <span key={c}>c{c + 1}</span>
                          ))}
                        </div>
                        {HEATMAP_ROWS.map((row) => (
                          <div
                            key={row.key}
                            className="grid grid-cols-[74px_repeat(13,minmax(0,1fr))] gap-1 items-center"
                          >
                            <span className="font-mono text-[10.5px] pr-1.5 text-right text-[rgb(var(--g700))]">
                              {row.label}
                            </span>
                            {Array.from({ length: 13 }, (_, c) => {
                              const idx = row.offset + c;
                              const z = sample.z[idx];
                              const val = showResidual
                                ? z - model.bundle.classMeansZ[sample.trueIdx][idx]
                                : z;
                              const isSelected = inspectedFeature === idx;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onMouseEnter={() => setInspectedFeature(idx)}
                                  onFocus={() => setInspectedFeature(idx)}
                                  onClick={() => setInspectedFeature(idx)}
                                  aria-label={`${row.label} c${c + 1}: z=${z.toFixed(2)}`}
                                  style={{ backgroundColor: zToColor(val, true) }}
                                  className={`h-7 rounded-sm border cursor-pointer ${
                                    isSelected ? 'border-ink ring-1 ring-[rgb(var(--ink))]' : 'border-g200/60'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[rgb(var(--g700))]">
                      <span>
                        <strong className="text-[rgb(var(--ink))]">
                          {fd.statLabel} · {fd.bandLabel} c{fd.coeff}
                        </strong>
                        {' = '}
                        {featZ >= 0 ? '+' : ''}
                        {featZ.toFixed(2)}σ
                        {showResidual &&
                          ` (Δ vs avg: ${featZ - trueMeanZ >= 0 ? '+' : ''}${(
                            featZ - trueMeanZ
                          ).toFixed(2)}σ)`}
                      </span>
                      <span className="text-[rgb(var(--g500))]">Blue = low · Red = high</span>
                    </div>
                  </>
                )}
              </>
            )}

            {/* STEP 5: Live Keras DNN Forward Pass */}
            {step === 4 && (
              <>
                {loadError || !model || !liveEval || !baselineEval || !sample || !sampleProbs || !baseProbs ? (
                  <div className="h-[260px] rounded-lg border border-g200 bg-[rgb(var(--g50))] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
                    {loadError ? `Failed to load model (${loadError}).` : 'Loading Keras weights...'}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Compact Architecture Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-g200 bg-[rgb(var(--g50))] font-mono text-[10.5px] text-[rgb(var(--g700))]">
                      <span>
                        <strong className="text-[rgb(var(--ink))]">{activeDim}</strong> → 128 → 64 →{' '}
                        <strong className="text-[rgb(var(--ink))]">5</strong> Softmax
                      </span>
                      <span className="text-[rgb(var(--g500))]">18,693 params · pure TS</span>
                    </div>

                    {/* Verdict + 5 Clean Softmax Bars */}
                    <div className="rounded-lg border border-g200 bg-[rgb(var(--paper))] p-4 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-g200">
                        <div>
                          <div className="micro-label text-[rgb(var(--g500))]">MODEL PREDICTION</div>
                          <div className="text-[18px] font-semibold text-[rgb(var(--ink))]">
                            {CLASS_INFO[classes[predIdx]].name}{' '}
                            <span className="font-mono text-[13px] font-normal text-[rgb(var(--g500))]">
                              ({(sampleProbs[predIdx] * 100).toFixed(1)}%)
                            </span>
                          </div>
                        </div>
                        <span
                          className="px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold"
                          style={{
                            color: isCorrect ? 'var(--hud-ok)' : 'var(--pol-down)',
                            backgroundColor: `color-mix(in oklab, ${
                              isCorrect ? 'var(--hud-ok)' : 'var(--pol-down)'
                            } 14%, rgb(var(--paper)))`,
                          }}
                        >
                          {isCorrect ? 'CORRECT' : 'WRONG GUESS'}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {classes.map((cls, ci) => {
                          const pct = sampleProbs[ci] * 100;
                          const basePct = baseProbs[ci] * 100;
                          const isPred = ci === predIdx;
                          const isTrue = ci === sample.trueIdx;
                          const barColor = isPred
                            ? isTrue
                              ? 'var(--water-2)'
                              : 'var(--pol-down)'
                            : isTrue
                              ? 'var(--hud-ok)'
                              : 'rgb(var(--g400))';
                          return (
                            <div key={cls} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono font-semibold text-[rgb(var(--ink))] w-8 shrink-0">
                                    {cls}
                                  </span>
                                  <span className="text-[rgb(var(--g700))] truncate">
                                    {CLASS_INFO[cls].name}
                                  </span>
                                  {isTrue && (
                                    <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-[rgb(var(--g50))] border border-g200 text-[rgb(var(--g700))] shrink-0">
                                      Actual
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono font-semibold text-[rgb(var(--ink))] shrink-0">
                                  {pct.toFixed(1)}%
                                </span>
                              </div>
                              <div className="relative h-2 rounded-full bg-[rgb(var(--g100))] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-200"
                                  style={{ width: `${Math.max(pct, 0.8)}%`, backgroundColor: barColor }}
                                />
                                {isAblated && (
                                  <div
                                    className="absolute top-0 bottom-0 w-[2px] bg-[rgb(var(--ink))]"
                                    style={{ left: `calc(${Math.min(basePct, 99)}% - 1px)` }}
                                    title={`Unablated: ${basePct.toFixed(1)}%`}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2.5 border-t border-g200 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[rgb(var(--g700))]">
                        <span>Accuracy across all 200 test clips:</span>
                        <span className="font-mono font-semibold text-[rgb(var(--ink))]">
                          {(liveEval.accuracy * 100).toFixed(1)}% ({liveEval.correct}/200)
                          {isAblated && Math.abs(accDeltaPp) >= 0.05 && (
                            <span
                              className="ml-2 px-1.5 py-0.5 rounded text-[10.5px]"
                              style={{
                                color: accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)',
                                backgroundColor: `color-mix(in oklab, ${
                                  accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)'
                                } 14%, rgb(var(--paper)))`,
                              }}
                            >
                              {accDeltaPp > 0 ? '+' : ''}
                              {accDeltaPp.toFixed(1)} pp
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Optional Collapsed Power-User Panel: Ablation + Clickable 5×5 Confusion Matrix */}
                    <details className="rounded-lg border border-g200 bg-[rgb(var(--paper))] overflow-hidden group">
                      <summary className="px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer list-none select-none hover:bg-[rgb(var(--g50))] text-[12px] font-medium text-[rgb(var(--ink))]">
                        <span>Experiment: mute feature groups &amp; inspect 5×5 confusion matrix</span>
                        <ChevronDown className="w-4 h-4 text-[rgb(var(--g500))] transition-transform group-open:rotate-180 shrink-0" />
                      </summary>
                      <div className="px-3.5 py-4 border-t border-g200 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="micro-label text-[rgb(var(--g500))]">
                              TOGGLE INPUT GROUPS
                            </span>
                            {isAblated && (
                              <button
                                type="button"
                                onClick={() => setMask(DEFAULT_ABLATION)}
                                className="inline-flex items-center gap-1 font-mono text-[10.5px] underline underline-offset-2 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reset
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                { key: 'mfcc', label: 'MFCC' },
                                { key: 'delta', label: 'Δ' },
                                { key: 'delta2', label: 'ΔΔ' },
                                { key: 'mean', label: 'Mean μ' },
                                { key: 'std', label: 'Std σ' },
                              ] as const
                            ).map((item) => {
                              const on = mask[item.key];
                              return (
                                <button
                                  key={item.key}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => toggleMask(item.key)}
                                  className={`px-2.5 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                                    on
                                      ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                                      : 'border-g200 text-[rgb(var(--g400))] line-through hover:border-ink'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="micro-label text-[rgb(var(--g500))]">
                              LIVE 5×5 CONFUSION MATRIX (CLICK ANY CELL)
                            </span>
                            <span className="font-mono text-[10px] text-[rgb(var(--g500))]">
                              Rows: True · Cols: Pred
                            </span>
                          </div>
                          <div className="grid grid-cols-[36px_repeat(5,minmax(0,1fr))] gap-1 font-mono text-[11px]">
                            <span />
                            {classes.map((c) => (
                              <span key={`c-${c}`} className="text-center text-[10px] text-[rgb(var(--g500))]">
                                {c}
                              </span>
                            ))}
                            {classes.map((tCls, ti) => (
                              <div key={`r-${tCls}`} className="contents">
                                <span className="flex items-center justify-end pr-1 text-[10px] text-[rgb(var(--g500))]">
                                  {tCls}
                                </span>
                                {classes.map((pCls, pi) => {
                                  const val = liveEval.confusion[ti][pi];
                                  const isDiag = ti === pi;
                                  const isSelected =
                                    cellFilter?.trueIdx === ti && cellFilter?.predIdx === pi;
                                  const pct = val > 0 ? Math.round((val / diagMax) * 34) + 10 : 0;
                                  const bg =
                                    val === 0
                                      ? 'rgb(var(--surface))'
                                      : isDiag
                                        ? `color-mix(in oklab, var(--water-2) ${pct}%, rgb(var(--paper)))`
                                        : `color-mix(in oklab, var(--pol-down) ${Math.min(42, 14 + val * 8)}%, rgb(var(--paper)))`;
                                  return (
                                    <button
                                      key={`${ti}-${pi}`}
                                      type="button"
                                      disabled={val === 0}
                                      onClick={() => handleCellClick(ti, pi, val)}
                                      aria-label={`Actual ${tCls}, Predicted ${pCls}: ${val} clips`}
                                      style={{ backgroundColor: bg }}
                                      className={`h-9 rounded border flex items-center justify-center ${
                                        isSelected
                                          ? 'border-ink ring-1 ring-[rgb(var(--ink))] font-bold'
                                          : val > 0
                                            ? 'border-g200 hover:border-ink cursor-pointer font-medium'
                                            : 'border-g200/50 text-[rgb(var(--g400))]'
                                      }`}
                                    >
                                      {val}
                                    </button>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </details>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Quiet Source Line Footer */}
        <div className="px-5 py-2.5 border-t border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[rgb(var(--g500))]">
          <span>{activeMeta.source}</span>
          <span>Academic prototype — not clinically validated</span>
        </div>
      </div>
    </section>
  );
}
