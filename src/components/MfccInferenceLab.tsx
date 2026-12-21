import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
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
  type MfccBundle,
  type PreparedModel,
} from '../utils/mfccInference';

type QuickScope = 'ERRORS' | 'ALL';
type InspectorTab = 'matrix' | 'features';

interface CellFilter {
  trueIdx: number;
  predIdx: number;
}

function zToColor(z: number, active: boolean): string {
  if (!active) return 'rgb(var(--g100))';
  const clamped = Math.max(-3.0, Math.min(3.0, z));
  const pct = Math.round((Math.abs(clamped) / 3.0) * 62);
  if (pct < 5) return 'rgb(var(--g50))';
  const hue = clamped >= 0 ? 'var(--pol-down)' : 'var(--water-2)';
  return `color-mix(in oklab, ${hue} ${pct}%, rgb(var(--paper)))`;
}

/**
 * Uncluttered, progressive-disclosure 78-D Keras DNN Inference Lab.
 * Primary view: pick a clip -> see 5 Softmax bars + live 200-clip accuracy.
 * Secondary view: one focused tab at a time (Confusion Matrix OR 78-D Feature Map).
 */
export function MfccInferenceLab() {
  const [model, setModel] = useState<PreparedModel | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mask, setMask] = useState<AblationMask>(DEFAULT_ABLATION);
  const [scope, setScope] = useState<QuickScope>('ERRORS');
  const [cellFilter, setCellFilter] = useState<CellFilter | null>(null);
  const [samplePos, setSamplePos] = useState<number>(0);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('matrix');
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

        // Start on a real AS -> MVP misclassification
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

  const stepSample = (delta: number) => {
    if (filteredIndices.length === 0) return;
    const base = cursorInFilter >= 0 ? cursorInFilter : 0;
    const next = (base + delta + filteredIndices.length) % filteredIndices.length;
    setSamplePos(filteredIndices[next]);
  };

  if (error) {
    return (
      <section className="mt-10 pt-8 border-t border-g200">
        <div className="p-4 rounded-xl border border-g200 bg-[rgb(var(--g50))] font-mono text-[12px] text-[rgb(var(--g700))]">
          Interactive demo unavailable ({error}).
        </div>
      </section>
    );
  }

  if (!model || !baselineEval || !liveEval) {
    return (
      <section
        aria-label="Loading interactive classifier"
        className="mt-10 pt-8 border-t border-g200"
      >
        <div className="h-[300px] rounded-xl border border-g200 bg-[rgb(var(--surface))] flex items-center justify-center font-mono text-[12px] text-[rgb(var(--g500))]">
          Loading trained Keras model (18,693 parameters)...
        </div>
      </section>
    );
  }

  const classes = model.bundle.classes;
  const sample = model.bundle.samples[effectiveSamplePos];
  const sampleProbs = liveEval.probs[effectiveSamplePos];
  const baseProbs = baselineEval.probs[effectiveSamplePos];
  const predIdx = liveEval.preds[effectiveSamplePos];
  const isCorrect = predIdx === sample.trueIdx;

  const accDeltaPp = (liveEval.accuracy - baselineEval.accuracy) * 100;
  const errCount = liveEval.preds.filter((p, i) => p !== model.bundle.samples[i].trueIdx).length;
  const diagMax = Math.max(1, ...liveEval.confusion.flat());

  // Group dropdown options by actual class for easy browsing
  const groupedOptions = classes
    .map((cls, ci) => ({
      cls,
      items: filteredIndices.filter((idx) => model.bundle.samples[idx].trueIdx === ci),
    }))
    .filter((g) => g.items.length > 0);

  // Feature readout for Tab B
  const fd = getFeatureDescriptor(inspectedFeature);
  const featZ = sample.z[inspectedFeature];
  const featActive = isFeatureActive(inspectedFeature, mask);
  const trueMeanZ = model.bundle.classMeansZ[sample.trueIdx][inspectedFeature];

  return (
    <section
      aria-label="Interactive Heart Sound Classifier"
      className="mt-10 pt-8 border-t border-g200 space-y-5"
    >
      {/* Calm, Clear Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span
            className="micro-label font-semibold tracking-[0.08em]"
            style={{ color: 'var(--water-2)' }}
          >
            01 // TRY THE MODEL LIVE
          </span>
          <h2 className="mt-1 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
            Interactive Heart Sound Classifier
          </h2>
          <p className="mt-1 text-[13.5px] leading-[1.55] text-[rgb(var(--g700))] max-w-[660px]">
            Pick any real test clip below to run the trained neural network live in your browser.
            Toggle feature groups off to see what the model actually relies on.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[rgb(var(--g500))] shrink-0">
          200 test clips · exact Keras weights
        </span>
      </div>

      {/* Main Card: Clean 2-Step Layout (Pick & Toggle -> Live Predictions) */}
      <div className="rounded-xl border border-g200 bg-[rgb(var(--surface))] shadow-[var(--shadow-sm)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] divide-y lg:divide-y-0 lg:divide-x divide-[rgb(var(--g200))]">
          {/* STEP 1: Pick a clip & toggle inputs */}
          <div className="p-5 sm:p-6 space-y-6">
            {/* Clip Picker */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="micro-label text-[rgb(var(--g500))]">
                  1. PICK A TEST CLIP
                </span>
                <div className="inline-flex rounded-md border border-g200 overflow-hidden font-mono text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setCellFilter(null);
                      setScope('ERRORS');
                    }}
                    className={`px-2.5 py-1 cursor-pointer transition-colors ${
                      !cellFilter && scope === 'ERRORS'
                        ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                        : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                    }`}
                  >
                    Errors ({errCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCellFilter(null);
                      setScope('ALL');
                    }}
                    className={`px-2.5 py-1 border-l border-g200 cursor-pointer transition-colors ${
                      !cellFilter && scope === 'ALL'
                        ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                        : 'bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))]'
                    }`}
                  >
                    All (200)
                  </button>
                </div>
              </div>

              {cellFilter && (
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-[rgb(var(--g50))] border border-g200 font-mono text-[11px]">
                  <span>
                    Filtered: <strong>{classes[cellFilter.trueIdx]}</strong> predicted as{' '}
                    <strong>{classes[cellFilter.predIdx]}</strong> ({filteredIndices.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setCellFilter(null)}
                    className="underline underline-offset-2 text-[rgb(var(--g700))] hover:text-[rgb(var(--ink))] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepSample(-1)}
                  disabled={filteredIndices.length === 0}
                  aria-label="Previous clip"
                  className="p-2 rounded-lg border border-g200 bg-[rgb(var(--paper))] enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  aria-label="Select test clip"
                  value={effectiveSamplePos}
                  onChange={(e) => setSamplePos(Number(e.target.value))}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--ink))] text-[13px] cursor-pointer"
                >
                  {groupedOptions.map((grp) => (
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
                  aria-label="Next clip"
                  className="p-2 rounded-lg border border-g200 bg-[rgb(var(--paper))] enabled:hover:border-ink disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[12px] text-[rgb(var(--g500))]">
                Clip <strong>{sample.id}</strong> · Actually{' '}
                <strong className="text-[rgb(var(--ink))]">
                  {CLASS_INFO[classes[sample.trueIdx]].name} ({classes[sample.trueIdx]})
                </strong>
                . Showing {filteredIndices.length > 0 ? cursorInFilter + 1 : 0} of{' '}
                {filteredIndices.length}.
              </p>
            </div>

            {/* Clean Feature Toggle Controls */}
            <div className="pt-5 border-t border-g200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="micro-label text-[rgb(var(--g500))]">
                  2. TURN INPUTS ON / OFF
                </span>
                {isAblated && (
                  <button
                    type="button"
                    onClick={() => setMask(DEFAULT_ABLATION)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[rgb(var(--ink))] underline underline-offset-2 cursor-pointer hover:opacity-75"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset all
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'mfcc', label: 'MFCC' },
                    { key: 'delta', label: 'Δ Change' },
                    { key: 'delta2', label: 'ΔΔ Accel' },
                  ] as const
                ).map((item) => {
                  const on = mask[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleMask(item.key)}
                      className={`px-3 py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors ${
                        on
                          ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                          : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g400))] line-through hover:border-ink hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
                <span className="hidden sm:block w-px h-6 bg-[rgb(var(--g200))] self-center mx-0.5" />
                {(
                  [
                    { key: 'mean', label: 'Mean' },
                    { key: 'std', label: 'Std Dev' },
                  ] as const
                ).map((item) => {
                  const on = mask[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleMask(item.key)}
                      className={`px-3 py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors ${
                        on
                          ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                          : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g400))] line-through hover:border-ink hover:text-[rgb(var(--ink))]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-[12px] text-[rgb(var(--g500))]">
                {isAblated
                  ? `${78 - activeDim} of 78 inputs muted (replaced with average values).`
                  : 'All 78 extracted audio features active.'}
              </p>
            </div>
          </div>

          {/* STEP 2: Big, Breathing Model Prediction Output */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-5 bg-[rgb(var(--g50))]/40">
            <div className="space-y-4">
              {/* Verdict */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="micro-label text-[rgb(var(--g500))]">
                    3. MODEL PREDICTION
                  </span>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[rgb(var(--ink))]">
                      {CLASS_INFO[classes[predIdx]].name}
                    </span>
                    <span className="font-mono text-[13px] text-[rgb(var(--g500))]">
                      ({(sampleProbs[predIdx] * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold tracking-[0.04em]"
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

              {/* 5 Clean Softmax Probability Bars */}
              <div className="space-y-3 pt-1">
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
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-[rgb(var(--ink))] w-9 shrink-0">
                            {cls}
                          </span>
                          <span className="text-[rgb(var(--g700))] truncate">
                            {CLASS_INFO[cls].name}
                          </span>
                          {isTrue && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[rgb(var(--paper))] border border-g200 text-[rgb(var(--g700))] shrink-0">
                              Actual
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[12.5px] font-semibold text-[rgb(var(--ink))] shrink-0">
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-[rgb(var(--g100))] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.max(pct, 0.8)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                        {isAblated && (
                          <div
                            className="absolute top-0 bottom-0 w-[2px] bg-[rgb(var(--ink))]"
                            style={{ left: `calc(${Math.min(basePct, 99)}% - 1px)` }}
                            title={`Full model: ${basePct.toFixed(1)}%`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Single Calm Accuracy Strip */}
            <div className="pt-4 border-t border-g200 flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span className="text-[rgb(var(--g700))]">
                Accuracy across all <strong>200 test clips</strong>:
              </span>
              <div className="flex items-center gap-2 font-mono">
                <strong className="text-[15px] text-[rgb(var(--ink))]">
                  {(liveEval.accuracy * 100).toFixed(1)}%
                </strong>
                <span className="text-[12px] text-[rgb(var(--g500))]">
                  ({liveEval.correct}/200)
                </span>
                {isAblated && Math.abs(accDeltaPp) >= 0.05 && (
                  <span
                    className="px-1.5 py-0.5 rounded text-[11px] font-semibold"
                    style={{
                      color: accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)',
                      backgroundColor: `color-mix(in oklab, ${
                        accDeltaPp < 0 ? 'var(--pol-down)' : 'var(--hud-ok)'
                      } 13%, rgb(var(--paper)))`,
                    }}
                  >
                    {accDeltaPp > 0 ? '+' : ''}
                    {accDeltaPp.toFixed(1)} pp
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Focused Single-View Explorer Below (One Tab at a Time) */}
      <div className="rounded-xl border border-g200 bg-[rgb(var(--surface))] overflow-hidden">
        <div
          className="px-4 py-2.5 border-b border-g200 bg-[rgb(var(--g50))] flex flex-wrap items-center justify-between gap-2"
          role="tablist"
          aria-label="Model inspection views"
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'matrix'}
              onClick={() => setInspectorTab('matrix')}
              className={`px-3 py-1.5 rounded-md font-mono text-[11px] cursor-pointer transition-colors ${
                inspectorTab === 'matrix'
                  ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                  : 'text-[rgb(var(--g700))] hover:bg-[rgb(var(--g100))]'
              }`}
            >
              Confusion Matrix (200 clips)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'features'}
              onClick={() => setInspectorTab('features')}
              className={`px-3 py-1.5 rounded-md font-mono text-[11px] cursor-pointer transition-colors ${
                inspectorTab === 'features'
                  ? 'bg-[rgb(var(--ink))] text-[rgb(var(--paper))] font-medium'
                  : 'text-[rgb(var(--g700))] hover:bg-[rgb(var(--g100))]'
              }`}
            >
              Feature Fingerprint (78 values)
            </button>
          </div>
          <span className="hidden sm:inline text-[12px] text-[rgb(var(--g500))]">
            {inspectorTab === 'matrix'
              ? 'Click any box to load those clips above'
              : `Inspecting clip ${sample.id} (${classes[sample.trueIdx]})`}
          </span>
        </div>

        {/* TAB 1: Spacious 5×5 Confusion Matrix */}
        {inspectorTab === 'matrix' && (
          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-6 items-center">
            <div className="max-w-[440px] w-full mx-auto md:mx-0">
              <div className="text-center font-mono text-[10.5px] uppercase tracking-[0.08em] text-[rgb(var(--g500))] mb-2 pl-10">
                Predicted by Model →
              </div>
              <div className="grid grid-cols-[44px_repeat(5,minmax(0,1fr))] gap-1.5 font-mono text-[12px]">
                <span />
                {classes.map((c) => (
                  <span key={`col-${c}`} className="text-center text-[11px] text-[rgb(var(--g500))]">
                    {c}
                  </span>
                ))}
                {classes.map((tCls, ti) => (
                  <div key={`row-${tCls}`} className="contents">
                    <span className="flex items-center justify-end pr-1.5 text-[11px] text-[rgb(var(--g500))]">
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
                          ? 'rgb(var(--paper))'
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
                          className={`h-11 rounded-md border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'border-ink ring-1 ring-[rgb(var(--ink))] font-bold'
                              : val > 0
                                ? 'border-g200 hover:border-ink cursor-pointer font-medium'
                                : 'border-g200/50 text-[rgb(var(--g400))] cursor-default'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="mt-2 font-mono text-[10.5px] text-[rgb(var(--g500))] text-center pl-10">
                Rows show actual condition (40 clips each)
              </div>
            </div>

            <div className="space-y-3 text-[13.5px] leading-[1.6] text-[rgb(var(--g700))]">
              <h3 className="text-[15px] font-semibold text-[rgb(var(--ink))]">
                How to read this matrix
              </h3>
              <p>
                <span
                  className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle"
                  style={{ backgroundColor: 'color-mix(in oklab, var(--water-2) 38%, rgb(var(--paper)))' }}
                />
                <strong>Blue diagonal</strong> boxes are correct guesses.
                <br />
                <span
                  className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle"
                  style={{ backgroundColor: 'color-mix(in oklab, var(--pol-down) 32%, rgb(var(--paper)))' }}
                />
                <strong>Red off-diagonal</strong> boxes are mix-ups between similar murmurs.
              </p>
              <p className="text-[13px] text-[rgb(var(--g500))]">
                Try clicking <strong>3</strong> in row <strong>AS</strong>, column{' '}
                <strong>MVP</strong> to inspect the main failure mode (systolic murmur overlap),
                or toggle <strong>MFCC</strong> off above to watch accuracy drop from 92.5% to 44.5%.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Clean 78-D MFCC Feature Fingerprint */}
        {inspectorTab === 'features' && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] text-[rgb(var(--g700))]">
                {showResidual
                  ? `Showing how ${sample.id} differs from the average ${classes[sample.trueIdx]} clip.`
                  : `Standardized feature values (z-score) extracted from ${sample.id}.`}
              </p>
              <button
                type="button"
                aria-pressed={showResidual}
                onClick={() => setShowResidual((v) => !v)}
                className={`px-3 py-1 rounded-md border font-mono text-[11px] cursor-pointer transition-colors ${
                  showResidual
                    ? 'border-ink bg-[rgb(var(--ink))] text-[rgb(var(--paper))]'
                    : 'border-g200 bg-[rgb(var(--paper))] text-[rgb(var(--g700))] hover:border-ink'
                }`}
              >
                {showResidual ? `Showing vs ${classes[sample.trueIdx]} avg` : `Compare vs ${classes[sample.trueIdx]} avg`}
              </button>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[460px] space-y-1.5">
                <div className="grid grid-cols-[80px_repeat(13,minmax(0,1fr))] gap-1 font-mono text-[10px] text-[rgb(var(--g500))] text-center">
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
                      className="grid grid-cols-[80px_repeat(13,minmax(0,1fr))] gap-1 items-center"
                    >
                      <span
                        className={`font-mono text-[11px] pr-2 text-right ${
                          rowActive
                            ? 'text-[rgb(var(--g700))]'
                            : 'text-[rgb(var(--g400))] line-through'
                        }`}
                      >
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
                            aria-label={`${row.label} c${c + 1}: ${z.toFixed(2)}`}
                            style={{ backgroundColor: zToColor(val, rowActive) }}
                            className={`h-7 rounded-sm border transition-transform cursor-pointer ${
                              isSelected ? 'border-ink scale-[1.08] z-10 relative' : 'border-g200/60'
                            } ${rowActive ? '' : 'opacity-40'}`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-g200 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[rgb(var(--g700))]">
              <span>
                <strong className="text-[rgb(var(--ink))]">
                  {fd.statLabel} · {fd.bandLabel} c{fd.coeff}
                </strong>
                {' — '}
                {featActive ? `z = ${featZ >= 0 ? '+' : ''}${featZ.toFixed(2)}` : 'muted (0.00)'}
                {showResidual && featActive
                  ? ` (diff vs ${classes[sample.trueIdx]} avg: ${(featZ - trueMeanZ >= 0 ? '+' : '')}${(featZ - trueMeanZ).toFixed(2)}σ)`
                  : ''}
              </span>
              <span className="text-[rgb(var(--g500))]">
                Blue = below avg · Red = above avg
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Quiet, Honest Footnote */}
      <p className="text-[12px] text-[rgb(var(--g500))]">
        Note: Raw <span className="font-mono">.wav</span> audio is excluded from git, so this demo
        runs on the 200 real extracted 78-D feature vectors from the stratified test split.
        Academic prototype — not for medical diagnosis.
      </p>
    </section>
  );
}
