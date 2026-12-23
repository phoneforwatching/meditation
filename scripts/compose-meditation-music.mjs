#!/usr/bin/env node
/**
 * Polyphonic Meditation Music Composer (Node.js V8 Float32Array DSP + FFmpeg).
 *
 * Synthesizes 5 genuine, melodic, soothing, seamless-loop meditation music
 * tracks with warm harmonic pads, plucked harp/celesta/Rhodes melodies,
 * Tibetan singing bowl accents, lush stereo algorithmic reverb, and
 * equal-power crossfaded loops.
 *
 * Outputs (in static/music/):
 *   - meditation-peace.mp3   (ท่วงทำนองแห่งความสงบ — Warm Harp & Rhodes in Cmaj9)
 *   - meditation-lotus.mp3   (ดอกบัวกลางวารี — Serene Asian Pentatonic Guzheng & Pad)
 *   - meditation-dawn.mp3    (แสงอรุณยามเช้า — Golden Morning Celesta & Warm Strings)
 *   - meditation-bowls.mp3   (ขันทิเบตและดนตรีบำบัด — 432Hz Healing Bowls & Choir Pad)
 *   - meditation-night.mp3   (นิทราอันสงบ — Deep Evening Piano & Warm Sub-Pad)
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MUSIC_DIR = path.resolve(__dirname, "../static/music");
fs.mkdirSync(MUSIC_DIR, { recursive: true });

const SR = 44100;
const TWO_PI = Math.PI * 2;

// MIDI note -> frequency (optional 432Hz tuning ratio)
function midiToFreq(midi, a4 = 440) {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

// Deterministic PRNG for repeatable musical phrasing
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Add a warm lush detuned ambient pad chord
function addWarmPad(L, R, startSec, durSec, midiNotes, gain = 0.08, a4 = 440, swellAttack = 2.6, swellRelease = 3.2) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  const total = L.length;
  const att = Math.max(1, Math.floor(swellAttack * SR));
  const rel = Math.max(1, Math.floor(swellRelease * SR));

  for (let nIdx = 0; nIdx < midiNotes.length; nIdx++) {
    const baseFreq = midiToFreq(midiNotes[nIdx], a4);
    const freqL = baseFreq * (1 - 0.0014);
    const freqR = baseFreq * (1 + 0.0014);
    const w1L = TWO_PI * freqL / SR;
    const w2L = TWO_PI * (freqL * 2) / SR;
    const w3L = TWO_PI * (freqL * 3) / SR;
    const w1R = TWO_PI * freqR / SR;
    const w2R = TWO_PI * (freqR * 2) / SR;
    const w3R = TWO_PI * (freqR * 3) / SR;
    const lfoW = TWO_PI * (0.11 + nIdx * 0.023) / SR;
    const noteGain = gain / Math.sqrt(midiNotes.length);

    for (let i = 0; i < len; i++) {
      const idx = start + i;
      if (idx >= total) break;
      let env = 1;
      if (i < att) env = 0.5 - 0.5 * Math.cos((Math.PI * i) / att);
      else if (i > len - rel) env = 0.5 - 0.5 * Math.cos((Math.PI * (len - i)) / rel);
      const breathe = 0.88 + 0.12 * Math.sin(lfoW * i);
      const amp = noteGain * env * breathe;
      L[idx] += amp * (Math.sin(w1L * i) + 0.24 * Math.sin(w2L * i) + 0.06 * Math.sin(w3L * i));
      R[idx] += amp * (Math.sin(w1R * i) + 0.24 * Math.sin(w2R * i) + 0.06 * Math.sin(w3R * i));
    }
  }
}

// Add a tender plucked harp / Rhodes / celesta melodic note
function addMelodicNote(L, R, startSec, midi, {
  gain = 0.14,
  decay = 2.8,
  pan = 0, // -1 left .. +1 right
  a4 = 440,
  timbre = "harp", // "harp" | "rhodes" | "celesta" | "guzheng"
} = {}) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(Math.min(decay * 2.8, 9.5) * SR);
  const total = L.length;
  const freq = midiToFreq(midi, a4);
  const w1 = TWO_PI * freq / SR;
  const w2 = TWO_PI * (freq * 2) / SR;
  const w3 = TWO_PI * (freq * 3) / SR;
  const w4 = TWO_PI * (freq * 4) / SR;

  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  const attSamples = timbre === "rhodes" ? Math.floor(0.018 * SR) : Math.floor(0.008 * SR);
  const invDecay1 = 1 / (decay * SR);
  const invDecay2 = 1 / (decay * 0.48 * SR);
  const invDecay3 = 1 / (decay * 0.24 * SR);

  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= total) break;
    const att = i < attSamples ? i / attSamples : 1;
    const e1 = Math.exp(-i * invDecay1);
    const e2 = Math.exp(-i * invDecay2);
    const e3 = Math.exp(-i * invDecay3);

    let sig = 0;
    if (timbre === "rhodes") {
      // Warm Fender Rhodes tine + soft bell-like 2nd harmonic + subtle tremolo
      const vib = 1 + 0.002 * Math.sin((TWO_PI * 3.8 * i) / SR);
      sig = (0.78 * Math.sin(w1 * i * vib) * e1 + 0.18 * Math.sin(w2 * i) * e2 + 0.05 * Math.sin(w4 * i) * e3);
    } else if (timbre === "celesta") {
      sig = (0.72 * Math.sin(w1 * i) * e1 + 0.22 * Math.sin(w2 * i) * e2 + 0.10 * Math.sin(w3 * i) * e3);
    } else if (timbre === "guzheng") {
      // Gentle East Asian plucked string with soft warm harmonic bloom
      const bend = 1 + 0.004 * Math.exp(-i / (0.14 * SR));
      sig = (0.68 * Math.sin(w1 * i * bend) * e1 + 0.26 * Math.sin(w2 * i * bend) * e2 + 0.12 * Math.sin(w3 * i) * e3);
    } else {
      // Soft concert harp
      sig = (0.76 * Math.sin(w1 * i) * e1 + 0.20 * Math.sin(w2 * i) * e2 + 0.07 * Math.sin(w3 * i) * e3);
    }

    const v = sig * att * gain;
    L[idx] += v * panL;
    R[idx] += v * panR;
  }
}

// Add a warm bronze Tibetan singing bowl strike
function addSingingBowl(L, R, startSec, midi, gain = 0.13, decay = 5.5, a4 = 432, pan = 0) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(Math.min(decay * 2.5, 13) * SR);
  const total = L.length;
  const f = midiToFreq(midi, a4);
  const wL = TWO_PI * f / SR;
  const wR = TWO_PI * (f + 1.1) / SR; // Authentic Tibetan bowl shimmer beat
  const wO1 = TWO_PI * (f * 2.756) / SR;
  const wO2 = TWO_PI * (f * 2.0) / SR;
  const att = Math.floor(0.03 * SR);
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= total) break;
    const a = i < att ? i / att : 1;
    const e1 = Math.exp(-i / (decay * SR));
    const e2 = Math.exp(-i / (decay * 0.55 * SR));
    const e3 = Math.exp(-i / (decay * 0.30 * SR));
    const sL = (0.65 * Math.sin(wL * i) * e1 + 0.20 * Math.sin(wO2 * i) * e2 + 0.14 * Math.sin(wO1 * i) * e3) * a * gain;
    const sR = (0.65 * Math.sin(wR * i) * e1 + 0.20 * Math.sin(wO2 * i) * e2 + 0.14 * Math.sin(wO1 * i) * e3) * a * gain;
    L[idx] += sL * panL + sR * 0.35 * panR;
    R[idx] += sR * panR + sL * 0.35 * panL;
  }
}

// Lush stereo hall reverb (multi-tap diffused feedback comb + allpass approximation)
function applyWarmReverb(L, R, wet = 0.38) {
  const len = L.length;
  const outL = new Float32Array(len);
  const outR = new Float32Array(len);
  const tapsL = [
    [Math.floor(0.037 * SR), 0.34],
    [Math.floor(0.067 * SR), 0.28],
    [Math.floor(0.113 * SR), 0.24],
    [Math.floor(0.179 * SR), 0.20],
    [Math.floor(0.263 * SR), 0.16],
    [Math.floor(0.389 * SR), 0.12],
    [Math.floor(0.541 * SR), 0.09],
  ];
  const tapsR = [
    [Math.floor(0.043 * SR), 0.34],
    [Math.floor(0.079 * SR), 0.28],
    [Math.floor(0.127 * SR), 0.24],
    [Math.floor(0.193 * SR), 0.20],
    [Math.floor(0.281 * SR), 0.16],
    [Math.floor(0.409 * SR), 0.12],
    [Math.floor(0.569 * SR), 0.09],
  ];

  let lpL = 0;
  let lpR = 0;
  const alpha = 0.24; // warm high-frequency damping in reverb tail

  for (let i = 0; i < len; i++) {
    let revL = 0;
    let revR = 0;
    for (let k = 0; k < tapsL.length; k++) {
      const dL = i - tapsL[k][0];
      const dR = i - tapsR[k][0];
      if (dL >= 0) revL += L[dL] * tapsL[k][1] + R[dL] * tapsL[k][1] * 0.3;
      if (dR >= 0) revR += R[dR] * tapsR[k][1] + L[dR] * tapsR[k][1] * 0.3;
    }
    lpL += alpha * (revL - lpL);
    lpR += alpha * (revR - lpR);
    outL[i] = L[i] * (1 - wet * 0.3) + lpL * wet;
    outR[i] = R[i] * (1 - wet * 0.3) + lpR * wet;
  }
  return [outL, outR];
}

// Equal-power seamless crossfade loop: input is (loopSec + fadeSec), output is loopSec
function makeSeamlessLoop(L, R, loopSec, fadeSec) {
  const loopSamples = Math.floor(loopSec * SR);
  const fadeSamples = Math.floor(fadeSec * SR);
  const outL = new Float32Array(loopSamples);
  const outR = new Float32Array(loopSamples);

  for (let i = 0; i < loopSamples; i++) {
    outL[i] = L[i + fadeSamples];
    outR[i] = R[i + fadeSamples];
  }
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const gTail = Math.cos(t * Math.PI * 0.5);
    const gHead = Math.sin(t * Math.PI * 0.5);
    const tailIdx = loopSamples - fadeSamples + i;
    outL[tailIdx] = outL[tailIdx] * gTail + L[i] * gHead;
    outR[tailIdx] = outR[tailIdx] * gTail + R[i] * gHead;
  }
  return [outL, outR];
}

// Write WAV -> encode MP3 with gentle warm mastering via FFmpeg
function exportMp3(L, R, outName) {
  // Soft-clip & normalize peak to ~0.82
  let peak = 0.0001;
  for (let i = 0; i < L.length; i++) {
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const scale = 0.78 / peak;
  const n = L.length;
  const wavBuf = Buffer.alloc(44 + n * 4);
  wavBuf.write("RIFF", 0);
  wavBuf.writeUInt32LE(36 + n * 4, 4);
  wavBuf.write("WAVE", 8);
  wavBuf.write("fmt ", 12);
  wavBuf.writeUInt32LE(16, 16);
  wavBuf.writeUInt16LE(1, 20); // PCM
  wavBuf.writeUInt16LE(2, 22); // stereo
  wavBuf.writeUInt32LE(SR, 24);
  wavBuf.writeUInt32LE(SR * 4, 28);
  wavBuf.writeUInt16LE(4, 32);
  wavBuf.writeUInt16LE(16, 34);
  wavBuf.write("data", 36);
  wavBuf.writeUInt32LE(n * 4, 40);

  let offset = 44;
  for (let i = 0; i < n; i++) {
    const sL = Math.tanh(L[i] * scale);
    const sR = Math.tanh(R[i] * scale);
    wavBuf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), offset);
    wavBuf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), offset + 2);
    offset += 4;
  }

  const tmpWav = `/tmp/${outName}.wav`;
  const outPath = path.join(MUSIC_DIR, outName);
  fs.writeFileSync(tmpWav, wavBuf);
  execFileSync("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-i", tmpWav,
    "-af", "lowpass=f=6500,highpass=f=45,loudnorm=I=-21:TP=-2:LRA=9",
    "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", "-ac", "2",
    outPath,
  ]);
  fs.unlinkSync(tmpWav);
  const kb = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`OK static/music/${outName} (${kb} KB)`);
}

function makeTrack(loopSec, fadeSec, composerFn) {
  const totalSec = loopSec + fadeSec;
  const L = new Float32Array(Math.floor(totalSec * SR));
  const R = new Float32Array(Math.floor(totalSec * SR));
  composerFn(L, R, totalSec);
  const [rL, rR] = applyWarmReverb(L, R, 0.42);
  return makeSeamlessLoop(rL, rR, loopSec, fadeSec);
}

// 1. ท่วงทำนองแห่งความสงบ (Warm Harp & Rhodes in Cmaj9 - Am9 - Fmaj9 - G6)
{
  const rand = mulberry32(1001);
  const [L, R] = makeTrack(96, 8, (L, R, totalSec) => {
    const chords = [
      { pad: [48, 55, 60, 64, 67, 71], mel: [64, 67, 71, 74, 76, 79] }, // Cmaj9
      { pad: [45, 52, 57, 60, 64, 67], mel: [60, 64, 67, 71, 72, 76] }, // Am9
      { pad: [41, 48, 53, 57, 60, 64], mel: [60, 64, 65, 69, 72, 76] }, // Fmaj7
      { pad: [43, 50, 55, 59, 62, 64], mel: [62, 64, 67, 71, 74, 76] }, // G6
    ];
    const barDur = 8; // 8 seconds per chord (peaceful ~60bpm)
    const bars = Math.ceil(totalSec / barDur);
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = b * barDur;
      addWarmPad(L, R, t0, barDur + 1.5, ch.pad, 0.14, 432, 2.4, 3.0);
      // Gentle arpeggiated harp + Rhodes phrasing
      const offsets = [0.2, 1.8, 3.1, 4.6, 6.2];
      for (let j = 0; j < offsets.length; j++) {
        if (j === 2 && rand() < 0.25) continue; // breathing space
        const note = ch.mel[(b + j * 2 + Math.floor(rand() * 2)) % ch.mel.length];
        addMelodicNote(L, R, t0 + offsets[j], note, {
          gain: 0.11 + rand() * 0.04,
          decay: 3.4,
          pan: (j % 2 === 0 ? -0.35 : 0.35),
          a4: 432,
          timbre: j % 2 === 0 ? "harp" : "rhodes",
        });
      }
    }
  });
  exportMp3(L, R, "meditation-peace.mp3");
}

// 2. ดอกบัวกลางวารี (Serene Asian/Thai Pentatonic Guzheng & Singing Bowl)
{
  const rand = mulberry32(2022);
  const [L, R] = makeTrack(96, 8, (L, R, totalSec) => {
    // D major pentatonic: D E F# A B
    const chords = [
      { pad: [50, 57, 62, 66, 69], scale: [62, 64, 66, 69, 71, 74, 76, 78] }, // D5/add9
      { pad: [47, 54, 59, 62, 66], scale: [62, 66, 69, 71, 74, 78] },         // Bm7
      { pad: [43, 50, 55, 59, 62], scale: [62, 64, 67, 71, 74, 76] },         // Gmaj7
      { pad: [45, 52, 57, 62, 64], scale: [62, 64, 69, 71, 74, 76] },         // Asus4
    ];
    const barDur = 8;
    const bars = Math.ceil(totalSec / barDur);
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = b * barDur;
      addWarmPad(L, R, t0, barDur + 1.8, ch.pad, 0.13, 432, 2.8, 3.2);
      if (b % 2 === 0) {
        addSingingBowl(L, R, t0 + 0.1, ch.pad[0] + 12, 0.09, 6.0, 432, -0.2);
      }
      const phrase = [0.6, 2.1, 3.3, 4.9, 6.4];
      for (let j = 0; j < phrase.length; j++) {
        if (rand() < 0.2) continue;
        const note = ch.scale[(b * 2 + j + Math.floor(rand() * 2)) % ch.scale.length];
        addMelodicNote(L, R, t0 + phrase[j], note, {
          gain: 0.12 + rand() * 0.03,
          decay: 3.6,
          pan: -0.4 + j * 0.2,
          a4: 432,
          timbre: "guzheng",
        });
      }
    }
  });
  exportMp3(L, R, "meditation-lotus.mp3");
}

// 3. แสงอรุณยามเช้า (Golden Morning Celesta & Warm Strings in Fmaj7)
{
  const rand = mulberry32(3033);
  const [L, R] = makeTrack(96, 8, (L, R, totalSec) => {
    const chords = [
      { pad: [41, 48, 53, 57, 60, 64], mel: [65, 69, 72, 76, 77, 81] }, // Fmaj7
      { pad: [38, 45, 50, 53, 57, 60], mel: [64, 65, 69, 72, 76, 77] }, // Dm9
      { pad: [46, 53, 58, 62, 65], mel: [65, 69, 70, 74, 77, 81] },     // Bbmaj7
      { pad: [48, 55, 60, 64, 67], mel: [64, 67, 72, 76, 79, 81] },     // C6
    ];
    const barDur = 8;
    const bars = Math.ceil(totalSec / barDur);
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = b * barDur;
      addWarmPad(L, R, t0, barDur + 1.5, ch.pad, 0.15, 440, 2.5, 3.0);
      const steps = [0.4, 1.9, 3.5, 5.1, 6.7];
      for (let j = 0; j < steps.length; j++) {
        const note = ch.mel[(b + j) % ch.mel.length];
        addMelodicNote(L, R, t0 + steps[j], note, {
          gain: 0.095 + rand() * 0.03,
          decay: 3.2,
          pan: (j % 2 === 0 ? 0.3 : -0.3),
          a4: 440,
          timbre: j === 0 || j === 3 ? "celesta" : "harp",
        });
      }
    }
  });
  exportMp3(L, R, "meditation-dawn.mp3");
}

// 4. ขันทิเบตและดนตรีบำบัด (432Hz Healing Singing Bowls & Warm Harmonic Choir Pad)
{
  const [L, R] = makeTrack(96, 8, (L, R, totalSec) => {
    const chords = [
      { pad: [45, 52, 57, 64], bowl: 57, hiBowl: 69 }, // A5 (432Hz root)
      { pad: [41, 48, 53, 60], bowl: 53, hiBowl: 65 }, // F5
      { pad: [48, 55, 60, 64], bowl: 60, hiBowl: 72 }, // C
      { pad: [43, 50, 55, 62], bowl: 55, hiBowl: 67 }, // G5
    ];
    const barDur = 12;
    const bars = Math.ceil(totalSec / barDur);
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = b * barDur;
      addWarmPad(L, R, t0, barDur + 2.5, ch.pad, 0.14, 432, 3.8, 4.0);
      addSingingBowl(L, R, t0 + 0.3, ch.bowl, 0.16, 7.5, 432, -0.25);
      addSingingBowl(L, R, t0 + 6.0, ch.hiBowl, 0.10, 6.2, 432, 0.3);
      addMelodicNote(L, R, t0 + 3.2, ch.hiBowl - 5, { gain: 0.07, decay: 4.5, pan: 0.15, a4: 432, timbre: "rhodes" });
      addMelodicNote(L, R, t0 + 9.0, ch.hiBowl - 12, { gain: 0.08, decay: 4.5, pan: -0.15, a4: 432, timbre: "rhodes" });
    }
  });
  exportMp3(L, R, "meditation-bowls.mp3");
}

// 5. นิทราอันสงบ (Deep Evening Meditation Rhodes & Lullaby Pad in A minor / C)
{
  const rand = mulberry32(5055);
  const [L, R] = makeTrack(96, 8, (L, R, totalSec) => {
    const chords = [
      { pad: [45, 52, 57, 60, 64], mel: [60, 64, 67, 69, 72] }, // Am7
      { pad: [41, 48, 53, 57, 60], mel: [57, 60, 64, 65, 69] }, // Fmaj7
      { pad: [48, 55, 60, 64], mel: [60, 64, 67, 71, 72] },     // Cmaj7
      { pad: [40, 47, 52, 55, 59], mel: [59, 62, 64, 67, 71] }, // Em7
    ];
    const barDur = 12; // extra slow & peaceful for evening
    const bars = Math.ceil(totalSec / barDur);
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = b * barDur;
      addWarmPad(L, R, t0, barDur + 2.5, ch.pad, 0.16, 432, 3.6, 4.0);
      const times = [0.8, 3.8, 6.8, 9.6];
      for (let j = 0; j < times.length; j++) {
        if (j === 2 && rand() < 0.3) continue;
        const note = ch.mel[(b + j) % ch.mel.length];
        addMelodicNote(L, R, t0 + times[j], note, {
          gain: 0.11,
          decay: 4.6,
          pan: j % 2 === 0 ? -0.25 : 0.25,
          a4: 432,
          timbre: "rhodes",
        });
      }
    }
  });
  exportMp3(L, R, "meditation-night.mp3");
}
