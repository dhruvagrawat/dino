// Generates the game's chiptune sound effects and music loop as WAV files.
// Everything is synthesised here, so there are no third-party audio assets.
// Run: node scripts/gen-sfx.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 22050;
const OUT = new URL('../assets/sfx/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32000, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const square = (p) => (p % 1 < 0.5 ? 1 : -1);
const triangle = (p) => 4 * Math.abs((p % 1) - 0.5) - 1;
let noiseSeed = 1;
const noise = () => ((noiseSeed = (noiseSeed * 16807) % 2147483647) / 1073741823.5) - 1;

/** A tone whose frequency slides from f0 to f1 over `dur` seconds. */
function tone({ f0, f1 = f0, dur, wave = square, vol = 0.35, attack = 0.005, decay = 1 }) {
  const n = Math.floor(dur * RATE);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f = f0 * Math.pow(f1 / f0, t);
    phase += f / RATE;
    const env = Math.min(1, i / (attack * RATE)) * Math.pow(1 - t, decay);
    out[i] = wave(phase) * env * vol;
  }
  return out;
}

function noiseBurst(dur, vol = 0.4, decay = 2) {
  const n = Math.floor(dur * RATE);
  const out = new Float32Array(n);
  let held = 0;
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) held = noise(); // crunchy, lower-rate noise
    out[i] = held * vol * Math.pow(1 - i / n, decay);
  }
  return out;
}

function concat(...parts) {
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function mix(...parts) {
  const out = new Float32Array(Math.max(...parts.map((p) => p.length)));
  for (const p of parts) p.forEach((s, i) => (out[i] += s));
  return out;
}

const silence = (dur) => new Float32Array(Math.floor(dur * RATE));

const sounds = {
  jump: tone({ f0: 320, f1: 720, dur: 0.12, vol: 0.25 }),
  double: tone({ f0: 520, f1: 1200, dur: 0.14, vol: 0.22, wave: triangle }),
  cell: concat(tone({ f0: 1320, dur: 0.05, vol: 0.18 }), tone({ f0: 1980, dur: 0.09, vol: 0.18 })),
  power: concat(...[523, 659, 784, 1047].map((f) => tone({ f0: f, dur: 0.06, vol: 0.22, decay: 0.5 }))),
  near: tone({ f0: 880, f1: 1320, dur: 0.08, vol: 0.18, wave: triangle }),
  shield: mix(noiseBurst(0.18, 0.35), tone({ f0: 660, f1: 220, dur: 0.18, vol: 0.2, wave: triangle })),
  crash: mix(noiseBurst(0.45, 0.5, 1.5), tone({ f0: 440, f1: 70, dur: 0.45, vol: 0.3 })),
  beep: tone({ f0: 660, dur: 0.1, vol: 0.22, decay: 0.3 }),
  go: tone({ f0: 1320, dur: 0.22, vol: 0.22, decay: 0.6 }),
  click: tone({ f0: 1100, dur: 0.03, vol: 0.15 }),
  revive: concat(...[392, 523, 659, 784, 1047].map((f) => tone({ f0: f, dur: 0.07, vol: 0.2, wave: triangle, decay: 0.4 }))),
  reward: concat(...[659, 784, 988, 1319].map((f) => tone({ f0: f, dur: 0.08, vol: 0.2, decay: 0.4 })), silence(0.05)),
  erupt: mix(noiseBurst(0.35, 0.3, 1), tone({ f0: 90, f1: 60, dur: 0.35, vol: 0.25 })),
};

for (const [name, samples] of Object.entries(sounds)) {
  writeFileSync(join(OUT, `${name}.wav`), wav(samples));
  console.log('wrote', `${name}.wav`);
}

// ---------------------------------------------------------------- music: 4-bar loop in A minor at 128 bpm
{
  const bpm = 128;
  const step = 60 / bpm / 4; // 16th note
  const total = Math.round(step * 64 * RATE);
  const out = new Float32Array(total);
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // chord roots per bar: Am, F, C, G
  const roots = [45, 41, 48, 43];
  const chords = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
  const write = (startStep, lenSteps, freq, wave, vol) => {
    const s0 = Math.round(startStep * step * RATE);
    const n = Math.round(lenSteps * step * RATE);
    let phase = 0;
    for (let i = 0; i < n && s0 + i < total; i++) {
      phase += freq / RATE;
      const env = Math.min(1, i / 60) * Math.pow(1 - i / n, 0.6);
      out[s0 + i] += wave(phase) * env * vol;
    }
  };
  for (let bar = 0; bar < 4; bar++) {
    const root = roots[bar];
    for (let s = 0; s < 16; s++) {
      const at = bar * 16 + s;
      // bass: driving eighth notes with an octave bounce
      if (s % 2 === 0) write(at, 2, midi(root - 12 + (s % 4 === 2 ? 12 : 0)), square, 0.11);
      // arpeggio: up through the chord, two octaves
      const ch = chords[bar];
      write(at, 1, midi(root + 24 + ch[s % 3] + (s >= 8 ? 12 : 0)), triangle, 0.08);
      // hats & kick
      if (s % 4 === 0) {
        const k0 = Math.round(at * step * RATE);
        for (let i = 0; i < 1800 && k0 + i < total; i++) {
          const f = 150 * Math.pow(0.35, i / 1800);
          out[k0 + i] += Math.sin((2 * Math.PI * f * i) / RATE) * 0.22 * (1 - i / 1800);
        }
      }
      if (s % 2 === 1) {
        const h0 = Math.round(at * step * RATE);
        for (let i = 0; i < 500 && h0 + i < total; i++) out[h0 + i] += noise() * 0.035 * (1 - i / 500);
      }
    }
  }
  writeFileSync(join(OUT, 'music.wav'), wav(out));
  console.log('wrote music.wav');
}
