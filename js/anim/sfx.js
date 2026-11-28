/* The deck's small sounds. Every one is made here from oscillators and noise, so there are no files,
   and they all go out through the same bus as the piano (tnp.js): M mutes them, and frame-by-frame
   checks are silent. Each is short and quiet on purpose; the speaker is talking. */
import { audio } from './tnp.js';

let noiseBuf = null;
function noise(ac) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); let a = 7; for (let i = 0; i < d.length; i++) { a = (a * 1664525 + 1013904223) >>> 0; d[i] = a / 2147483648 - 1; } }
  return noiseBuf;
}
/* a burst of filtered noise: t0 seconds from now, dur long, through a band at f Hz */
function burst(A, { at = 0, dur = 0.03, f = 2400, q = 1.2, g = 0.2, type = 'bandpass', f1 = null }) {
  const { ac, out } = A, t = ac.currentTime + at;
  const src = ac.createBufferSource(); src.buffer = noise(ac); src.loop = true;
  const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
  if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + Math.min(0.006, dur / 3)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt).connect(gn).connect(out); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}
/* a tone that starts at f0 and may slide to f1; decays over dur */
function ping(A, { at = 0, f0 = 440, f1 = null, dur = 0.2, g = 0.15, type = 'sine', attack = 0.004 }) {
  const { ac, out } = A, t = ac.currentTime + at;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g, t + attack); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
const run = fn => { const A = audio(); if (!A) return; try { fn(A); if (window.__audio) window.__audio.count++; } catch (e) { /* a sound is never worth an error */ } };

export const sfx = {
  /* one small click: a key, a mouse button, a block landing */
  tick(g = 1, bright = 1) { run(A => burst(A, { dur: 0.018, f: 3200 * bright, q: 0.9, g: 0.11 * g })); },
  /* a mouse click on a button */
  click() { run(A => { burst(A, { dur: 0.012, f: 2600, q: 0.8, g: 0.14 }); burst(A, { at: 0.055, dur: 0.012, f: 3600, q: 0.8, g: 0.09 }); }); },
  /* a receipt printer: a short run of ticks */
  print(n = 9, g = 1) { run(A => { for (let i = 0; i < n; i++) burst(A, { at: i * 0.026, dur: 0.02, f: 2100 + (i % 3) * 260, q: 2.2, g: 0.075 * g }); }); },
  /* a popup arriving; i steps the pitch so a cascade doesn't repeat one note */
  pop(i = 0) { run(A => { const f = 420 * Math.pow(2, ((i * 5) % 12) / 12); ping(A, { f0: f * 1.5, f1: f, dur: 0.11, g: 0.07 }); burst(A, { dur: 0.01, f: 3000, g: 0.04 }); }); },
  /* paper landing on a desk */
  thud(g = 1) { run(A => { ping(A, { f0: 110, f1: 52, dur: 0.22, g: 0.17 * g, attack: 0.003 }); burst(A, { dur: 0.09, f: 500, q: 0.5, g: 0.07 * g, type: 'lowpass' }); }); },
  /* a finger on paper: dull, no ring */
  knock(g = 1) { run(A => { ping(A, { f0: 190, f1: 120, dur: 0.07, g: 0.16 * g }); burst(A, { dur: 0.035, f: 900, q: 0.6, g: 0.1 * g, type: 'lowpass' }); }); },
  /* air: something large moving, or a scan line. up: the pitch of the air rises */
  sweep(dur = 1, g = 1, up = true) { run(A => burst(A, { dur, f: up ? 500 : 2600, f1: up ? 2600 : 500, q: 0.7, g: 0.055 * g })); },
  /* a soft struck note, like a marimba bar (midi number) */
  note(midi, g = 1, dur = 0.5) { run(A => { const f = hz(midi); ping(A, { f0: f, dur, g: 0.11 * g }); ping(A, { f0: f * 4, dur: dur * 0.25, g: 0.02 * g }); }); },
  /* several of them a moment apart */
  notes(list, gap = 0.09, g = 1) { run(A => list.forEach((m, i) => { const f = hz(m); ping(A, { at: i * gap, f0: f, dur: 0.6, g: 0.1 * g }); ping(A, { at: i * gap, f0: f * 4, dur: 0.14, g: 0.018 * g }); })); },
  /* something that didn't work: two low dull notes */
  no() { run(A => { ping(A, { f0: 196, dur: 0.16, g: 0.12, type: 'triangle' }); ping(A, { at: 0.13, f0: 147, dur: 0.24, g: 0.12, type: 'triangle' }); }); },
  /* a guitar string (Karplus-Strong), for the tab */
  pluck(midi, g = 1) {
    run(({ ac, out }) => {
      const f = hz(midi), sr = ac.sampleRate, N = Math.round(sr / f), len = Math.round(sr * 1.1), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
      const ring = new Float32Array(N); let a = 3 + midi; for (let i = 0; i < N; i++) { a = (a * 1664525 + 1013904223) >>> 0; ring[i] = a / 2147483648 - 1; }
      for (let i = 0, k = 0; i < len; i++) { const nx = (k + 1) % N; d[i] = ring[k]; ring[k] = (ring[k] + ring[nx]) * 0.4975; k = nx; }
      const src = ac.createBufferSource(); src.buffer = buf; const gn = ac.createGain(); gn.gain.value = 0.2 * g;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
      src.connect(lp).connect(gn).connect(out); src.start();
    });
  },
};
