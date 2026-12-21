---
order: 3
title: "PCG Heart Sound Classification (MFCC + DNN)"
shortTitle: "PCG Heart Sound ML"
dateLabel: "FEB 2025 – JAN 2026"
category: "B.E. Final-Year Project · DSP + ML"
role: "Signal Processing & ML Engineer"
organization: "Anjuman Institute of Technology and Management (AITM), Bhatkal"
status: "VERIFIED · 92.50% (n=200)"
pinned: true
filterDomain: "CONTROL & ML"
repoUrl: "https://github.com/zuraif/ECG_MFCC_Classification"
lastSyncedCommit: "5c188e7"
headlineMetric: "92.50% Stratified Accuracy across 5 Cardiac Conditions (1,000 Clips)"
summary: "Multi-class phonocardiogram (PCG) classification pipeline pairing MATLAB DSP preprocessing and 78-D MFCC + Δ + ΔΔ feature extraction with a TensorFlow/Keras DNN to classify AS, MR, MS, MVP, and Normal heart sounds."
methodologyNote: "Evaluated using the saved Keras model (`models/heart_model.keras`, 18,693 trainable parameters), `StandardScaler`, and `LabelEncoder` on the stratified 80/20 test split (`random_state=42`, `n = 200`, 40 clips per class). Earlier academic report runs reported `94.75%–95.5%` on a non-stratified split. Academic prototype only — not clinically validated."
tags: ["MATLAB", "TENSORFLOW / KERAS", "MFCC + Δ + ΔΔ", "PCG AUDIO", "92.50% STRATIFIED"]
kpis:
  - value: "92.50%"
    label: "STRATIFIED TEST ACC (185/200)"
  - value: "5 Classes"
    label: "AS · MR · MS · MVP · NORMAL"
  - value: "78-D"
    label: "MFCC + Δ + ΔΔ (MEAN & STD)"
  - value: "18,693"
    label: "TRAINABLE DNN PARAMETERS"
stages:
  - id: "confusion"
    label: "01 / CONFUSION MATRIX"
    type: "image"
    src: "01-confusion-matrix.png"
    caption: "Verified stratified 5×5 confusion matrix (n = 200, 40 clips/class, Test Acc 92.50%, Loss 0.2311)"
    hint: "STRATIFIED 80/20 TEST SPLIT"
  - id: "metrics"
    label: "02 / PER-CLASS F1"
    type: "image"
    src: "02-per-class-performance.png"
    caption: "Precision, Recall & F1-Score per cardiac condition (N: 98.7% F1, MR: 93.7%, MS: 92.7%, MVP: 90.0%, AS: 87.5%)"
    hint: "MACRO AVG F1: 92.5%"
  - id: "mel"
    label: "03 / MFCC SPECTRUM"
    type: "image"
    src: "03-mel-mfcc.jpg"
    caption: "Frame-level 13-coefficient MFCC matrix extracted with 25 ms Hann window and 10 ms hop in MATLAB"
    hint: "MATLAB AUDIO TOOLBOX"
  - id: "delta"
    label: "04 / Δ & ΔΔ DYNAMICS"
    type: "image"
    src: "04-delta-dynamics.png"
    caption: "First-order velocity (Δ) and second-order acceleration (ΔΔ) MFCC derivatives capturing murmur transitions"
    hint: "R2023b-COMPATIBLE DELTAS"
  - id: "norm"
    label: "05 / NORMALIZATION"
    type: "image"
    src: "05-normalized-signal.jpg"
    caption: "Illustrative before/after peak normalization across 5 heart sound classes (simulated raw amplitudes shown in repo plot)"
    hint: "PREPROCESSING OVERVIEW"
bullets:
  - "Built a dual-stage MATLAB DSP pipeline (`normalizeAudio.m`, `denoise_and_normalize.m`, `segment_heart_sounds.m`) using adaptive `pwelch` FIR bandpass filtering and multi-band `db6` SWT Shannon-energy envelopes (`50–150 Hz` + `150–400 Hz`) for S1/S2 peak localization."
  - "Extracted a compact 78-dimensional feature vector per PCG clip via `extractMfccFeat.m` (`25 ms` Hann window, `10 ms` hop): 13 MFCCs + 13 Δ + 13 ΔΔ summarized by frame-level mean and standard deviation across 1,000 recordings (200/class)."
  - "Trained a compact Keras DNN (`78 → 128 → Dropout(0.2) → 64 → 5`, 18,693 params) reaching **92.50%** stratified test accuracy (`185/200`, cross-entropy loss `0.2311`) with **100.0% precision / 97.5% recall** on Normal (`N`) and zero pathological clips misclassified as Normal."
  - "Identified the primary error mode: **AS vs. MVP** acoustic overlap (`AS` F1 `87.5%`, 3/5 errors predicted as `MVP`) caused by statistical time-averaging discarding where inside systole/diastole each murmur peaks."
decisions:
  - decision: "78-D MFCC + Δ + ΔΔ statistical pooling (`mean` & `std`)"
    alternative: "Raw time-domain waveform samples fed directly into a dense network"
    outcome: "Compressed variable-length PCG clips into fixed 78-D spectral/dynamic vectors, reaching 92.50% stratified accuracy — at the cost of losing beat-level temporal ordering."
  - decision: "Stratified 80/20 evaluation split (`random_state=42`, 40 clips/class)"
    alternative: "Earlier non-stratified split (`94.75%–95.5%` in academic report)"
    outcome: "Eliminated class-count skew in the test set and exposed `AS` (`87.5%` F1) as the hardest class instead of masking per-class errors."
  - decision: "Adaptive `pwelch` bandpass + `db6` SWT Shannon energy segmentation"
    alternative: "Fixed amplitude thresholding on unfiltered stethoscope audio"
    outcome: "Isolated S1/S2 acoustic peaks cleanly against low-frequency rumble and high-frequency hiss across recording gains."
  - decision: "Compact 18,693-parameter MLP (`128 → 64 → 5`)"
    alternative: "Large end-to-end 2D spectrogram CNN requiring heavy compute"
    outcome: "Trained in seconds on CPU, deployed as a 252 KB Keras model, and runs real forward-pass inference natively in the browser below."
---

## Pipeline Architecture (MATLAB DSP → TensorFlow/Keras)
- **Dataset:** Yaseen et al. 5-class PCG heart sound benchmark (`1,000` `.wav` clips, `200` per class — raw audio excluded from git). Classes: **AS** (Aortic Stenosis), **MR** (Mitral Regurgitation), **MS** (Mitral Stenosis), **MVP** (Mitral Valve Prolapse), and **N** (Normal S1/S2).
- **Signal Conditioning:** Peak normalization (`normalizeAudio.m`), optional adaptive `pwelch` FIR bandpass denoising (`denoise_and_normalize.m`), and multi-band `db6` Stationary Wavelet Transform level-4 Shannon-energy peak detection (`segment_heart_sounds.m`, dynamic `1.5×` moving-median threshold).
- **Feature Vector:** `extractMfccFeat.m` uses a `25 ms` periodic Hann window with `10 ms` hop to compute 13 MFCCs plus first/second derivatives (`deltas.m`), concatenated and pooled into `[mean(1..39), std(1..39)]` → **78 features per clip**.
- **Classifier:** `Input(78) → Dense(128, ReLU) → Dropout(0.2) → Dense(64, ReLU) → Dense(5, Softmax)` trained with Adam (`lr=0.001`, `epochs=20`, `batch_size=32`, `validation_split=0.2`).

## Per-Class Verified Metrics (`n = 200`, Stratified)
| Class | Condition | Precision | Recall | F1-Score | Support |
| --- | --- | --- | --- | --- | --- |
| **AS** | Aortic Stenosis (systolic ejection murmur) | 87.5% | 87.5% | 87.5% | 40 |
| **MR** | Mitral Regurgitation (pansystolic murmur) | 94.9% | 92.5% | 93.7% | 40 |
| **MS** | Mitral Stenosis (diastolic rumble) | 90.5% | 95.0% | 92.7% | 40 |
| **MVP** | Mitral Valve Prolapse (mid-systolic click) | 90.0% | 90.0% | 90.0% | 40 |
| **N** | Normal (S1/S2 cardiac cycle) | 100.0% | 97.5% | 98.7% | 40 |
| **Macro Avg** | **Overall Accuracy: 92.50% (185 / 200)** | **92.6%** | **92.5%** | **92.5%** | **200** |

## Limitations & Roadmap
- **Academic prototype — not clinically validated:** Evaluated on a single 1,000-clip benchmark dataset with no external cross-dataset validation yet. Must not be used for medical diagnosis.
- **Temporal pooling bottleneck:** Mean/std pooling loses beat-level ordering, explaining `AS ↔ MVP` overlap. Next steps in the repo roadmap include Python (`librosa`) feature extraction, **CirCor DigiScope (PhysioNet)** cross-dataset testing, and **2D Mel-Spectrogram CNN / CNN-GRU** sequence models.

## Team & Attribution
B.E. Final-Year Project (*Dept. of Electronics & Communication Engineering, AITM Bhatkal*) supervised by **Prof. Shrishail Bhat**: **Zuraif Ahmed** (`2AB22EC046`), **Ahmed Nujaih** (`2AB22EC004`), **Hussain** (`2AB22EC015`), and **Syed Mohammed Afzan** (`2AB22EC041`).
