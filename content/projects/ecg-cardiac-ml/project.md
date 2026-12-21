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
summary: "Listening to a stethoscope takes years of clinical training. This project turns raw heart-sound recordings into an automated screening tool that cleans background noise and classifies five cardiac conditions with 92.50% accuracy."
methodologyNote: "Evaluated on a stratified 80/20 holdout split (200 recordings, 40 per class) using the saved TensorFlow/Keras classifier (18,693 parameters). Earlier non-stratified report runs scored 94.75%–95.5%. Academic prototype only — not clinically validated."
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
storySteps:
  - step: "HOW IT WORKS // 3-STAGE PIPELINE"
    title: "1. Clean & Isolate Heartbeats"
    summary: "Toggle through the three stages of the pipeline to see how raw stethoscope audio turns into a five-class heart sound prediction."
    slide1: "1. Clean Audio|05-normalized-signal.jpg|1. Clean & Isolate Heartbeats|Raw stethoscope clips vary wildly in volume and background room noise. MATLAB first normalizes each recording, filters out non-cardiac frequencies, and detects the primary S1/S2 heartbeat peaks.|Peak-normalizes amplitude across all 1,000 recordings so quiet and loud clips match.|Adaptive bandpass filter strips low rumble and high-frequency hiss.|Wavelet energy envelope pinpoints each heartbeat cycle cleanly."
    slide2: "2. Acoustic Texture|03-mel-mfcc.jpg|2. Extract Acoustic Texture (MFCC)|Rather than feeding raw waveforms into a network, each cleaned clip is converted into 13 Mel-Frequency Cepstral Coefficients — a compact map of how the heart sound's pitch and timbre behave over time.|25 ms sliding windows capture short acoustic clicks and murmurs.|13 spectral coefficients summarize human-audible frequency bands.|Mean and spread collapse variable clip lengths into fixed inputs."
    slide3: "3. Track Murmur Motion|04-delta-dynamics.png|3. Capture Murmur Changes & Classify|First and second derivatives measure how fast heart tones rise and fade, giving the 3-layer neural network 78 total features to distinguish Normal beats from AS, MR, MS, and MVP.|Velocity (Δ) and acceleration (ΔΔ) track murmur transitions.|Compact 18,693-parameter network runs inference in milliseconds.|Reaches 100% precision on Normal beats with zero missed abnormal cases."
bullets:
  - "Removes stethoscope background noise and locates primary S1/S2 heartbeats using adaptive bandpass filtering and multi-band wavelet energy envelopes in MATLAB."
  - "Converts each cleaned heartbeat clip into a compact 78-number acoustic fingerprint (MFCC frequency bands plus how those frequencies shift over time)."
  - "Classifies 5 cardiac conditions with 92.50% accuracy (185 / 200) using a lightweight neural network — achieving 100% precision on healthy heartbeats with zero missed abnormal cases."
  - "Diagnosed the main confusion pair (Aortic Stenosis vs. Mitral Valve Prolapse): averaging features over time hides *when* inside the heartbeat a murmur peaks, pointing directly toward time-ordered CNN/GRU models next."
decisions:
  - decision: "Compact 78-feature MFCC summary (mean & spread)"
    alternative: "Feeding raw audio waveforms directly into a deep network"
    outcome: "Turned variable-length stethoscope clips into fixed 78-feature inputs and reached 92.50% accuracy on CPU, though time-averaging blurs systolic vs. diastolic murmur timing."
  - decision: "Balanced 80/20 stratified test split (40 clips per class)"
    alternative: "Earlier non-stratified split (94.75%–95.5% in academic report)"
    outcome: "Prevented class-balance skew and gave an honest per-condition breakdown across all 5 classes."
  - decision: "Adaptive bandpass + wavelet heartbeat isolation"
    alternative: "Fixed volume thresholding on unfiltered stethoscope audio"
    outcome: "Separated true S1/S2 heartbeats from low-frequency rumble and background hiss across varying recording levels."
  - decision: "Lightweight 18,693-parameter neural network"
    alternative: "Heavy 2D spectrogram CNN requiring GPU compute"
    outcome: "Trains in seconds on CPU, exports as a 252 KB model, and runs real inference live in the browser below."
---

## Per-Class Verified Metrics (200 Holdout Recordings)
| Class | Condition | Precision | Recall | F1-Score | Support |
| --- | --- | --- | --- | --- | --- |
| **AS** | Aortic Stenosis (systolic ejection murmur) | 87.5% | 87.5% | 87.5% | 40 |
| **MR** | Mitral Regurgitation (pansystolic murmur) | 94.9% | 92.5% | 93.7% | 40 |
| **MS** | Mitral Stenosis (diastolic rumble) | 90.5% | 95.0% | 92.7% | 40 |
| **MVP** | Mitral Valve Prolapse (mid-systolic click) | 90.0% | 90.0% | 90.0% | 40 |
| **N** | Normal (S1/S2 cardiac cycle) | 100.0% | 97.5% | 98.7% | 40 |
| **Macro Avg** | **Overall Accuracy: 92.50% (185 / 200)** | **92.6%** | **92.5%** | **92.5%** | **200** |

## Limitations & Roadmap
- **Academic prototype — not clinically validated:** Tested on a single 1,000-clip benchmark dataset without external hospital validation; not for clinical diagnosis.
- **Next engineering step:** Replace time-averaged features with 2D spectrogram CNN / CNN-GRU sequence models and cross-test on the **CirCor DigiScope (PhysioNet)** dataset so murmur timing inside each beat is preserved.

## Team & Attribution
B.E. Final-Year Project (*Dept. of Electronics & Communication Engineering, AITM Bhatkal*) supervised by **Prof. Shrishail Bhat**: **Zuraif Ahmed**, **Ahmed Nujaih**, **Hussain**, and **Syed Mohammed Afzan**.
