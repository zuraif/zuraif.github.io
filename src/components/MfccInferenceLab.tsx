import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Sparkles } from 'lucide-react';
import {
  CLASS_INFO,
  countActiveFeatures,
  DEFAULT_ABLATION,
  evaluateDataset,
  getFeatureDescriptor,
  HEATMAP_ROWS,
  isFeatureActive,
  prepareModel,
  type AblationMask,
  type HeartClass,
  type MfccBundle,
  type PreparedModel,
} from '../utils/mfccInference';

type SampleFilter = 'ALL' | 'ERRORS' | HeartClass;

interface CellFilter {
  trueIdx: number;
  predIdx: number;
}

function zToColor(z: number, active: boolean): string {
  if (!active) return 'rgb(var(--g100))';
  const clamped = Math.max(-3.0, Math.min(3.0, z));
  const pct = Math.round((Math.abs(clamped) / 3.0) * 78);
  if (pct < 4) return 'rgb(var(--g50))';
  const hue = clamped >= 0 ? 'var(--pol-down)' : 'var(--water-2)';
  return `color-mix(in oklab, ${hue} ${pct}%, rgb(var(--paper)))`;
}

/**
 * Real in-browser TensorFlow/Keras DNN Inference Lab running the exact exported
 * 78 -> 128 -> 64 -> 5 weights (18,693 params) across all 200 stratified test clips.
 */
export function MfccInferenceLab() {
  const [model, setModel] = useState<PreparedModel | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mask, setMask] = useState<AblationMask>(DEFAULT_ABLATION);
  const [filter, setFilter] = useState<SampleFilter>('ERRORS');
  const [cellFilter, setCellFilter] = useState<CellFilter | null>(null);
  const [samplePos, setSamplePos] = useState<number>(0); // global index into bundle.samples
  const [overlayClassIdx, setOverlayClassIdx] = useState<number | 'NONE' | 'TRUE'>('TRUE');
  const [diffMode, setDiffMode] = useState<boolean>(false);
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

        // Land on a real AS -> MVP misclassification to immediately illustrate the README's error analysis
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
        setError(err instanceof Error ? err.message : 'Failed to load model bundle');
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
    const classes = model.bundle.classes;
    const out: number[] = [];
    for (let i = 0; i < model.bundle.samples.length; i++) {
      const s = model.bundle.samples[i];
      const pred = liveEval.preds[i];
      if (cellFilter) {
        if (s.trueIdx === cellFilter.trueIdx && pred === cellFilter.predIdx) out.push(i);
        continue;
      }
      if (filter === 'ALL') out.push(i);
      else if (filter === 'ERRORS') {
        if (s.trueIdx !== pred) out.push(i);
      } else if (classes[s.trueIdx] === filter) {
        out.push(i);
      }
    }
    return out;
  }, [model, liveEval, filter, cellFilter]);

  // Keep samplePos valid when filter shrinks list
  const effectiveSamplePos = useMemo(() => {
    if (filteredIndices.length === 0) return samplePos;
    return filteredIndices.includes(samplePos) ? samplePos : filteredIndices[0];
  }, [filteredIndices, samplePos]);

  const cursorInFilter = filteredIndices.indexOf(effectiveSamplePos);

  const toggleMask = (key: keyof AblationMask) => {
    setMask((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetAblation = () => setMask(DEFAULT_ABLATION);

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

  const stepSample = (delta: number) => {
    if (filteredIndices.length === 0) return;
    const base = cursorInFilter >= 0 ? cursorInFilter : 0;
    const next = (base + delta + filteredIndices.length) % filteredIndices.length;
    setSamplePos(filteredIndices[next]);
  };

  if (error) {
    return (
      <section className="mt-8 pt-7 border-t border-g200">
        <div className="p-4 border border-g200 bg-[rgb(var(--g50))] font-mono text-[12px] text-[rgb(var(--g700))]">
          Inference Lab failed to load model bundle ({error}).
        </div>
      </section>
    );
  }

  if (!model || !baselineEval || !liveEval) {
    return (
      <section
        aria-label="Loading MFCC DNN Inference Lab"
        className="mt-8 pt-7 border-t border-g200 space-y-3"
      >
        <div className="h-5 w-48 bg-[rgb(var(--g100))]" />
        <div className="h-[340px] border border-g200 bg-[rgb(var(--g50))] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
          Loading exact 18,693-parameter Keras weights &amp; 200 stratified test vectors...
        </div>
      </section>
    );
  }

  const classes = model.bundle.classes;
  const sample = model.bundle.samples[effectiveSamplePos];
  const sampleProbs = liveEval.probs[effectiveSamplePos];
  const baseProbs = baselineEval.probs[effectiveSamplePos];
  const predIdx = liveEval.preds[effectiveSamplePos];
  const basePredIdx = baselineEval.preds[effectiveSamplePos];
  const isCorrect = predIdx === sample.trueIdx;
  const flipped = predIdx !== basePredIdx;

  const resolvedOverlayIdx =
    overlayClassIdx === 'NONE'
      ? null
      : overlayClassIdx === 'TRUE'
        ? sample.trueIdx
        : overlayClassIdx;
  const overlayVec =
    resolvedOverlayIdx !== null ? model.bundle.classMeansZ[resolvedOverlayIdx] : null;
  const overlayLabel = resolvedOverlayIdx !== null ? classes[resolvedOverlayIdx] : null;

  const accDeltaPp = (liveEval.accuracy - baselineEval.accuracy) * 100;
  const errCount = liveEval.preds.filter((p, i) => p !== model.bundle.samples[i].trueIdx).length;
  const diagMax = Math.max(1, ...liveEval.confusion.flat());

  // Feature readout details
  const fd = getFeatureDescriptor(inspectedFeature);
  const featZ = sample.z[inspectedFeature];
  const featActive = isFeatureActive(inspectedFeature, mask);
  const featRaw =
    featZ * model.bundle.scaler.scale[inspectedFeature] +
    model.bundle.scaler.mean[inspectedFeature];
  const featMeanZ = overlayVec ? overlayVec[inspectedFeature] : null;

  // SVG overlay comparison polyline bounds
  const svgW = 540;
  const svgH = 88;
  const mapX = (i: number) => (i / 77) * svgW;
  const mapY = (v: number) => svgH / 2 - (Math.max(-3, Math.min(3, v)) / 3) * (svgH * 0.42);
  const samplePath = sample.z
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${mapX(i).toFixed(1)} ${mapY(isFeatureActive(i, mask) ? v : 0).toFixed(1)}`)
    .join(' ');
  const overlayPath = overlayVec
    ? overlayVec
        .map((v, i) => `${i === 0 ? 'M' : 'L'} ${mapX(i).toFixed(1)} ${mapY(v).toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <section
      aria-label="Interactive 78-D Keras DNN Inference Lab"
      className="mt-10 pt-8 border-t border-g200 space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <span
            className="micro-label font-semibold tracking-[0.08em]"
            style={{ color: 'var(--water-2)' }}
          >
            01 // INTERACTIVE INFERENCE LAB
          </span>
          <h2 className="mt-1.5 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
            Live 78-D Keras DNN Forward Pass
          </h2>
          <p className="mt-1 text-[13px] leading-[1.55] text-[rgb(var(--g700))] max-w-[780px]">
            Runs the exact exported <span className="font-mono text-[12px]">heart_model.keras</span>{' '}
            weights (<span className="font-mono text-[12px]">{model.bundle.meta.commit}</span>) on all{' '}
            {model.bundle.meta.testCount} stratified test-split vectors directly in your browser.
            Raw <span className="font-mono text-[12px]">.wav</span> audio is excluded from git, so
            inference operates on the real extracted MFCC + Δ + ΔΔ feature vectors.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[rgb(var(--g500))] shrink-0">
          78 → 128 → 64 → 5 · {model.bundle.meta.trainableParams.toLocaleString()} params · Pure TS
        </span>
      </div>

      {/* Ablation Controls & Live 200-Sample Accuracy Bar */}
      <div className="border border-ink bg-[rgb(var(--surface))] overflow-hidden">
        <div className="px-4 py-3 border-b border-g200 bg-[rgb(var(--g50))] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Ablation Switches */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="micro-label text-[rgb(var(--g500))] mr-1">
              ABLATE FEATURES:
            </span>
            {(
              [
                { key: 'mfcc', label: 'MFCC (13)' },
                { key: 'delta', label: 'Δ (13)' },
                { key: 'delta2', label: 'ΔΔ (13)' },
              ] as const
            ).map((btn) => {
              const on = mask[btn.key];
              return (
                <button
                  key={btn.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleMask(btn.key)}
                  className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer transition-colors ${
                    on
                      ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                      : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g400))] line-through hover:border-ink hover:text-[rgb(var(--ink))]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}

            <span className="hidden sm:inline-block w-px h-4 bg-[rgb(var(--g200))] mx-0.5" aria-hidden="true" />

            {(
              [
                { key: 'mean', label: 'Mean μ' },
                { key: 'std', label: 'Std σ' },
              ] as const
            ).map((btn) => {
              const on = mask[btn.key];
              return (
                <button
                  key={btn.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleMask(btn.key)}
                  className={`px-2.5 py-1 border font-mono text-[11px] cursor-pointer transition-colors ${
                    on
                      ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                      : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g400))] line-through hover:border-ink hover:text-[rgb(var(--ink))]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}

            {isAblated && (
              <button
                type="button"
                onClick={resetAblation}
                className="inline-flex items-center gap-1 px-2 py-1 border border-g200 bg-[rgb(var(--paper))] hover:border-ink font-mono text-[11px] text-[rgb(var(--ink))] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Live Dataset Accuracy & Loss Readout */}
          <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] shrink-0">
            <div>
              <span className="text-[rgb(var(--g500))]">ACTIVE: </span>
              <strong className="text-[rgb(var(--ink))]">{activeDim}/78</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[rgb(var(--g500))]">TEST ACC: </span>
              <strong className="text-[13px] text-[rgb(var(--ink))]">
                {(liveEval.accuracy * 100).toFixed(1)}%
              </strong>
              <span className="text-[rgb(var(--g500))]">({liveEval.correct}/200)</span>
              {isAblated && Math.abs(accDeltaPp) >= 0.05 && (
                <span
                  className="px-1.5 py-0.5 font-semibold"
                  style={{
                    color: accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)',
                    backgroundColor: `color-mix(in oklab, ${
                      accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)'
                    } 12%, rgb(var(--paper)))`,
                  }}
                >
                  {accDeltaPp > 0 ? '+' : ''}
                  {accDeltaPp.toFixed(1)} pp
                </span>
              )}
            </div>
            <div>
              <span className="text-[rgb(var(--g500))]">LOSS: </span>
              <strong className="text-[rgb(var(--ink))]">{liveEval.loss.toFixed(3)}</strong>
            </div>
          </div>
        </div>

        {/* Main 2-Column Analytical Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.18fr_0.82fr] divide-y lg:divide-y-0 lg:divide-x divide-[rgb(var(--g200))]">
          {/* LEFT: Sample Picker + 78-D MFCC Heatmap + Class-Mean Overlay */}
          <div className="p-4 sm:p-5 space-y-4 min-w-0">
            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ERRORS', label: `MISCLASSIFIED (${errCount})` },
                  { id: 'ALL', label: `ALL (${model.bundle.samples.length})` },
                  ...classes.map((c) => ({ id: c, label: c })),
                ] as { id: SampleFilter; label: string }[]
              ).map((item) => {
                const active = !cellFilter && filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCellFilter(null);
                      setFilter(item.id);
                    }}
                    className={`px-2 py-1 border font-mono text-[10.5px] cursor-pointer transition-colors ${
                      active
                        ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                        : 'border-g200 text-[rgb(var(--g700))] hover:border-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {cellFilter && (
                <button
                  type="button"
                  onClick={() => setCellFilter(null)}
                  className="px-2 py-1 border border-ink font-mono text-[10.5px] cursor-pointer flex items-center gap-1"
                  style={{
                    backgroundColor:
                      cellFilter.trueIdx === cellFilter.predIdx
                        ? 'color-mix(in oklab, var(--water-2) 14%, rgb(var(--paper)))'
                        : 'color-mix(in oklab, var(--pol-down) 14%, rgb(var(--paper)))',
                  }}
                >
                  <span>
                    CELL: {classes[cellFilter.trueIdx]} → {classes[cellFilter.predIdx]} (
                    {filteredIndices.length})
                  </span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>

            {/* Sample Stepper & Dropdown */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => stepSample(-1)}
                disabled={filteredIndices.length === 0}
                aria-label="Previous test sample"
                className="p-1.5 border border-g200 enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <select
                aria-label="Select test sample"
                value={effectiveSamplePos}
                onChange={(e) => setSamplePos(Number(e.target.value))}
                className="flex-1 min-w-[200px] px-2.5 py-1.5 border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--ink))] font-mono text-[11.5px] cursor-pointer"
              >
                {filteredIndices.map((idx) => {
                  const s = model.bundle.samples[idx];
                  const tCls = classes[s.trueIdx];
                  const pCls = classes[liveEval.preds[idx]];
                  const mark = s.trueIdx === liveEval.preds[idx] ? '✓' : '✗';
                  return (
                    <option key={s.id} value={idx}>
                      {mark} {s.id} · True: {tCls} → Pred: {pCls} (
                      {(liveEval.probs[idx][liveEval.preds[idx]] * 100).toFixed(1)}%)
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                onClick={() => stepSample(1)}
                disabled={filteredIndices.length === 0}
                aria-label="Next test sample"
                className="p-1.5 border border-g200 enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="font-mono text-[10.5px] text-[rgb(var(--g500))] shrink-0">
                {filteredIndices.length > 0 ? `${cursorInFilter + 1}/${filteredIndices.length}` : '0/0'}
              </span>
            </div>

            {/* 78-D Standardized Feature Vector Heatmap (6 rows × 13 coeffs) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="micro-label text-[rgb(var(--g500))]">
                  {diffMode && overlayLabel
                    ? `78-D RESIDUAL (SAMPLE − ${overlayLabel} MEAN)`
                    : '78-D STANDARDIZED VECTOR (Z-SCORE VS TRAIN SET)'}
                </span>
                <div className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="flex items-center gap-1 text-[rgb(var(--g500))]">
                    <span
                      className="inline-block w-2.5 h-2.5 border border-g200"
                      style={{ backgroundColor: 'color-mix(in oklab, var(--water-2) 72%, rgb(var(--paper)))' }}
                    />
                    −3σ
                  </span>
                  <span className="flex items-center gap-1 text-[rgb(var(--g500))]">
                    <span className="inline-block w-2.5 h-2.5 border border-g200 bg-[rgb(var(--g50))]" />
                    0
                  </span>
                  <span className="flex items-center gap-1 text-[rgb(var(--g500))]">
                    <span
                      className="inline-block w-2.5 h-2.5 border border-g200"
                      style={{ backgroundColor: 'color-mix(in oklab, var(--pol-down) 72%, rgb(var(--paper)))' }}
                    />
                    +3σ
                  </span>
                </div>
              </div>

              <div className="border border-g200 bg-[rgb(var(--paper))] p-2.5 overflow-x-auto">
                <div className="min-w-[420px] space-y-1">
                  {/* Column header c1..c13 */}
                  <div className="grid grid-cols-[72px_repeat(13,minmax(0,1fr))] gap-1 font-mono text-[9.5px] text-[rgb(var(--g500))] text-center">
                    <span />
                    {Array.from({ length: 13 }, (_, c) => (
                      <span key={c}>c{c + 1}</span>
                    ))}
                  </div>

                  {HEATMAP_ROWS.map((row) => {
                    const rowActive = mask[row.stat] && mask[row.band];
                    return (
                      <div
                        key={row.key}
                        className="grid grid-cols-[72px_repeat(13,minmax(0,1fr))] gap-1 items-center"
                      >
                        <span
                          className={`font-mono text-[10px] pr-1 text-right truncate ${
                            rowActive ? 'text-[rgb(var(--g700))]' : 'text-[rgb(var(--g400))] line-through'
                          }`}
                        >
                          {row.label}
                        </span>
                        {Array.from({ length: 13 }, (_, c) => {
                          const idx = row.offset + c;
                          const rawZ = sample.z[idx];
                          const refZ = overlayVec ? overlayVec[idx] : 0;
                          const displayVal = diffMode && overlayVec ? rawZ - refZ : rawZ;
                          const isSelected = inspectedFeature === idx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onMouseEnter={() => setInspectedFeature(idx)}
                              onFocus={() => setInspectedFeature(idx)}
                              onClick={() => setInspectedFeature(idx)}
                              aria-label={`${row.label} c${c + 1}: z=${rawZ.toFixed(2)}${rowActive ? '' : ' (ablated)'}`}
                              style={{ backgroundColor: zToColor(displayVal, rowActive) }}
                              className={`h-6 w-full cursor-pointer border transition-transform ${
                                isSelected
                                  ? 'border-ink scale-[1.08] z-10 relative'
                                  : 'border-g200/70'
                              } ${rowActive ? '' : 'opacity-45'}`}
                            />
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inspected Feature Readout Strip */}
              <div className="px-3 py-2 border border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                <span className="text-[rgb(var(--ink))] font-medium">
                  f[{inspectedFeature}] · {fd.statLabel} · {fd.bandLabel} c{fd.coeff}
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[rgb(var(--g700))]">
                  <span>
                    z:{' '}
                    <strong className={featActive ? 'text-[rgb(var(--ink))]' : 'line-through text-[rgb(var(--g400))]'}>
                      {featZ >= 0 ? '+' : ''}
                      {featZ.toFixed(3)}
                    </strong>
                    {!featActive && ' → 0.000 (muted)'}
                  </span>
                  <span>
                    raw: <strong className="text-[rgb(var(--ink))]">{featRaw.toFixed(4)}</strong>
                  </span>
                  {featMeanZ !== null && (
                    <span>
                      vs {overlayLabel} μ:{' '}
                      <strong className="text-[rgb(var(--ink))]">
                        {featZ - featMeanZ >= 0 ? '+' : ''}
                        {(featZ - featMeanZ).toFixed(3)}σ
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Class-Mean Overlay Profile Strip */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="micro-label text-[rgb(var(--g500))] mr-1">CLASS MEAN OVERLAY:</span>
                  {(
                    [
                      { id: 'TRUE', label: `True (${classes[sample.trueIdx]})` },
                      ...classes.map((c, i) => ({ id: i, label: c })),
                      { id: 'NONE', label: 'Off' },
                    ] as { id: number | 'NONE' | 'TRUE'; label: string }[]
                  ).map((opt) => {
                    const active = overlayClassIdx === opt.id;
                    return (
                      <button
                        key={String(opt.id)}
                        type="button"
                        onClick={() => setOverlayClassIdx(opt.id)}
                        className={`px-1.5 py-0.5 border font-mono text-[10px] cursor-pointer ${
                          active
                            ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                            : 'border-g200 text-[rgb(var(--g700))] hover:border-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {overlayVec && (
                  <button
                    type="button"
                    aria-pressed={diffMode}
                    onClick={() => setDiffMode((d) => !d)}
                    className={`px-2 py-0.5 border font-mono text-[10px] cursor-pointer ${
                      diffMode
                        ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                        : 'border-g200 text-[rgb(var(--g700))] hover:border-ink'
                    }`}
                  >
                    {diffMode ? 'Showing Δ Residual' : 'Show Δ in Heatmap'}
                  </button>
                )}
              </div>

              <div className="border border-g200 stage-grid-bg p-2.5 bg-[rgb(var(--paper))]">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full h-[84px] overflow-visible"
                  role="img"
                  aria-label={`78-D standardized feature profile for ${sample.id}${overlayLabel ? ` compared against ${overlayLabel} class mean` : ''}`}
                >
                  <line x1="0" y1={svgH / 2} x2={svgW} y2={svgH / 2} stroke="rgb(var(--g200))" strokeWidth="1" />
                  <line
                    x1={mapX(39)}
                    y1="0"
                    x2={mapX(39)}
                    y2={svgH}
                    stroke="rgb(var(--g400))"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  {overlayPath && (
                    <path
                      d={overlayPath}
                      fill="none"
                      stroke="var(--water-2)"
                      strokeWidth="1.5"
                      strokeDasharray="4 2"
                      opacity="0.9"
                    />
                  )}
                  <path
                    d={samplePath}
                    fill="none"
                    stroke="rgb(var(--ink))"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={mapX(inspectedFeature)}
                    y1="0"
                    x2={mapX(inspectedFeature)}
                    y2={svgH}
                    stroke="var(--pol-down)"
                    strokeWidth="1"
                    opacity="0.6"
                  />
                  <text x="4" y="10" fontSize="8.5" fill="rgb(var(--g500))" fontFamily="ui-monospace, monospace">
                    MEAN (0..38)
                  </text>
                  <text
                    x={mapX(39) + 5}
                    y="10"
                    fontSize="8.5"
                    fill="rgb(var(--g500))"
                    fontFamily="ui-monospace, monospace"
                  >
                    STD (39..77)
                  </text>
                </svg>
                <div className="mt-1 flex flex-wrap items-center gap-4 font-mono text-[9.5px] text-[rgb(var(--g500))]">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block w-3 h-[2px] bg-[rgb(var(--ink))]" />
                    Sample {sample.id}
                  </span>
                  {overlayLabel && (
                    <span className="flex items-center gap-1.5">
                      <span
                        className="inline-block w-3 border-t-2 border-dashed"
                        style={{ borderColor: 'var(--water-2)' }}
                      />
                      {overlayLabel} Train Mean (n=160)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Verdict + Softmax Bars + Clickable 5×5 Confusion Matrix */}
          <div className="p-4 sm:p-5 space-y-5 min-w-0 bg-[rgb(var(--paper))]">
            {/* Verdict Header */}
            <div className="p-3 border border-g200 bg-[rgb(var(--surface))] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <strong className="text-[rgb(var(--ink))]">{sample.id}</strong>
                  <span
                    className="px-1.5 py-0.5 font-semibold"
                    style={{
                      color: isCorrect ? 'var(--hud-ok)' : 'var(--pol-down)',
                      backgroundColor: `color-mix(in oklab, ${
                        isCorrect ? 'var(--hud-ok)' : 'var(--pol-down)'
                      } 13%, rgb(var(--paper)))`,
                    }}
                  >
                    {isCorrect ? 'MATCH' : 'MISCLASSIFIED'}
                  </span>
                  {flipped && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 font-semibold"
                      style={{
                        color: 'var(--stain-ochre)',
                        backgroundColor: 'color-mix(in oklab, var(--stain-ochre) 14%, rgb(var(--paper)))',
                      }}
                    >
                      <Sparkles className="w-3 h-3" />
                      FLIPPED
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[12px] text-[rgb(var(--g700))]">
                  True: <strong className="text-[rgb(var(--ink))]">{classes[sample.trueIdx]}</strong>{' '}
                  ({CLASS_INFO[classes[sample.trueIdx]].name})
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-[10px] text-[rgb(var(--g500))]">PREDICTED</div>
                <div className="text-[16px] font-semibold text-[rgb(var(--ink))] leading-tight">
                  {classes[predIdx]}{' '}
                  <span className="text-[12px] font-normal text-[rgb(var(--g500))]">
                    {(sampleProbs[predIdx] * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* 5-Bar Live Softmax Output */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="micro-label text-[rgb(var(--g500))]">
                  SOFTMAX OUTPUT PROBABILITIES
                </span>
                {isAblated && (
                  <span className="font-mono text-[10px] text-[rgb(var(--g500))]">
                    tick = full 78-D
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {classes.map((cls, ci) => {
                  const p = sampleProbs[ci] * 100;
                  const pBase = baseProbs[ci] * 100;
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
                    <div key={cls} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-semibold text-[rgb(var(--ink))] w-8">
                            {cls}
                          </span>
                          <span className="text-[rgb(var(--g500))] text-[11px] truncate">
                            {CLASS_INFO[cls].acoustic}
                          </span>
                          {isTrue && (
                            <span className="font-mono text-[9px] px-1 border border-g200 text-[rgb(var(--g700))] shrink-0">
                              TRUE
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11.5px] font-medium text-[rgb(var(--ink))] shrink-0 pl-2">
                          {p.toFixed(1)}%
                        </span>
                      </div>
                      <div className="relative h-2.5 bg-[rgb(var(--g100))] border border-g200 overflow-hidden">
                        <div
                          className="h-full transition-all duration-200"
                          style={{
                            width: `${Math.max(p, 0.4)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                        {isAblated && (
                          <div
                            className="absolute top-0 bottom-0 w-[2px] bg-[rgb(var(--ink))]"
                            style={{ left: `calc(${Math.min(pBase, 99.2)}% - 1px)` }}
                            title={`Full 78-D baseline: ${pBase.toFixed(1)}%`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Clickable 5×5 Confusion Matrix */}
            <div className="space-y-2 pt-2 border-t border-g200">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                  <span
                    key={`col-${c}`}
                    className="text-center text-[10px] text-[rgb(var(--g500))] pb-0.5"
                  >
                    {c}
                  </span>
                ))}

                {classes.map((tCls, ti) => (
                  <div key={`row-${tCls}`} className="contents">
                    <span className="flex items-center justify-end pr-1 text-[10px] text-[rgb(var(--g500))]">
                      {tCls}
                    </span>
                    {classes.map((pCls, pi) => {
                      const val = liveEval.confusion[ti][pi];
                      const isDiag = ti === pi;
                      const isSelected =
                        cellFilter?.trueIdx === ti && cellFilter?.predIdx === pi;
                      const pct = val > 0 ? Math.round((val / diagMax) * 38) + 10 : 0;
                      const bg =
                        val === 0
                          ? 'rgb(var(--surface))'
                          : isDiag
                            ? `color-mix(in oklab, var(--water-2) ${pct}%, rgb(var(--paper)))`
                            : `color-mix(in oklab, var(--pol-down) ${Math.min(44, 14 + val * 8)}%, rgb(var(--paper)))`;
                      return (
                        <button
                          key={`${ti}-${pi}`}
                          type="button"
                          disabled={val === 0}
                          onClick={() => handleCellClick(ti, pi, val)}
                          aria-label={`True ${tCls}, Predicted ${pCls}: ${val} sample${val === 1 ? '' : 's'}`}
                          style={{ backgroundColor: bg }}
                          className={`h-9 border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'border-ink ring-1 ring-[rgb(var(--ink))] font-bold'
                              : val > 0
                                ? 'border-g200 hover:border-ink cursor-pointer font-medium'
                                : 'border-g200/60 text-[rgb(var(--g400))] cursor-default'
                          }`}
                        >
                          <span
                            className={
                              isDiag && pct > 45
                                ? 'text-[rgb(var(--ink))] font-semibold'
                                : 'text-[rgb(var(--ink))]'
                            }
                          >
                            {val}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="font-mono text-[10px] text-[rgb(var(--g500))]">
                {isAblated
                  ? `Live ablation active (${78 - activeDim}/78 features muted → training mean): ${liveEval.correct}/200 correct.`
                  : 'Baseline stratified split verified: 185/200 correct (92.50%, zero pathology → Normal errors).'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
