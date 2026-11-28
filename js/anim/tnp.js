/* Pieces shared by The Nice Plates slides.
   - The app's own Ode to Joy (assets/score/OdeToJoy.musicxml), drawn by OpenSheetMusicDisplay, the
     renderer the app uses: once in ink on paper (the photo) and once in white (the live score).
   - A small piano from the app's Salamander samples, and the one sound bus the deck plays through.
   - The browser window full of paywalls, and the receipt.
   ACCENT means one thing in this talk: what the app reads or hears. */
import { W, H, INK, CHAR, MUTED, SOFT, STONE, PAPER, ACCENT, rgba, ft, label, zone, clamp, lerp, ease, icon } from './util.js';
import XML from '../../assets/score/OdeToJoy.musicxml';
import C4 from '../../assets/piano/C4.mp3';
import FS4 from '../../assets/piano/Fs4.mp3';
import C5 from '../../assets/piano/C5.mp3';

/* ---------------------------------------------------------------- the score */
export const SCORE_W = 1000, BPM = 100, RS = 4;   // RS: picture pixels per score unit
const SHARP_KEY = { 0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6 };   // pitch class -> letter (C=0 .. B=6), D major spelling
function notesByBar(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const div = +doc.querySelector('divisions').textContent;
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return [...doc.querySelectorAll('measure')].map(m => [...m.querySelectorAll('note')].filter(n => !n.querySelector('chord')).map(n => {
    const p = n.querySelector('pitch'), q = +n.querySelector('duration').textContent / div;
    if (!p) return { midi: null, q };
    const alter = p.querySelector('alter') ? +p.querySelector('alter').textContent : 0;
    return { midi: 12 * (+p.querySelector('octave').textContent + 1) + STEP[p.querySelector('step').textContent] + alter, q };
  }));
}
/* height of a notehead on a treble staff whose top line (F5) sits at `top`; a staff space is 10px */
export function noteY(top, midi) {
  const idx = (Math.floor(midi / 12) - 1) * 7 + SHARP_KEY[midi % 12];
  return top + (38 - idx) * 5;
}

const jobs = {};
export function score(variant) { return jobs[variant] || (jobs[variant] = render(variant).catch(e => { console.error('score', e); return null; })); }
async function render(variant) {
  const live = variant === 'live';
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-${SCORE_W + 600}px;top:0;width:${SCORE_W}px;pointer-events:none`;
  document.body.appendChild(box);
  const O = window.opensheetmusicdisplay;
  const color = live ? '#f4f4f1' : '#1c1915';
  const osmd = new O.OpenSheetMusicDisplay(box, {
    backend: 'svg', autoResize: false, pageFormat: 'Endless',
    drawTitle: !live, drawSubtitle: false, drawComposer: !live, drawLyricist: false, drawPartNames: false, drawCredits: false,
    drawMeasureNumbers: true, drawMetronomeMarks: true,
    defaultColorMusic: color, defaultColorLabel: color, defaultColorTitle: color,
  });
  const R = osmd.EngravingRules;
  R.RenderXMeasuresPerLineAkaSystem = 4; R.StretchLastSystemLine = true; R.LastSystemMaxScalingFactor = 3;
  R.MinSkyBottomDistBetweenSystems = 1.5; R.MinimumDistanceBetweenSystems = 5.4; R.RenderMeasureNumbersOnlyAtSystemStart = true;
  try { R.StaffLineColor = color; } catch (e) { /* older builds */ }
  await osmd.load(XML);
  osmd.zoom = 1;
  osmd.render();
  const svg = box.querySelector('svg');
  const U = 10, notes = notesByBar(XML);
  const bars = osmd.GraphicSheet.MeasureList.map((row, i) => {
    const gm = row[0], ps = gm.PositionAndShape, top = gm.ParentStaffLine.PositionAndShape.AbsolutePosition.y * U;
    return {
      i, top,
      left: (ps.AbsolutePosition.x + ps.BorderLeft) * U, right: (ps.AbsolutePosition.x + ps.BorderRight) * U,
      notes: gm.staffEntries.map((se, k) => { const n = notes[i][k] || {}; return { x: se.PositionAndShape.AbsolutePosition.x * U - 0.5, ...n, y: n.midi ? noteY(top, n.midi) : top + 20 }; }),
    };
  });
  bars.forEach((b, i) => { b.first = i === 0 || bars[i - 1].top !== b.top; });
  const w = +svg.getAttribute('width'), h = Math.ceil(+svg.getAttribute('height')) + 20;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w * RS); svg.setAttribute('height', h * RS);
  let s = new XMLSerializer().serializeToString(svg);
  s = s.replace(/#000000|#000\b|"black"/g, m => (m === '"black"' ? `"${color}"` : color));
  box.remove();
  const svgImg = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
  if (!svgImg) return null;
  const img = document.createElement('canvas'); img.width = w * RS; img.height = h * RS;   // drawn once; a canvas blits fast on every frame after
  img.getContext('2d').drawImage(svgImg, 0, 0, img.width, img.height);
  centre(img, w, h, bars);
  // the four systems: each one's staff top, its bars, and the band of the picture that belongs to it
  const tops = [...new Set(bars.map(b => b.top))];
  const sys = tops.map((top, k) => ({
    k, top, bars: bars.filter(b => b.top === top),
    y0: k ? (tops[k - 1] + 40 + top) / 2 : 0, y1: k < tops.length - 1 ? (top + 40 + tops[k + 1]) / 2 : h,
  }));
  bars.forEach(b => { b.sys = tops.indexOf(b.top); });
  return { img, w, h, bars, sys, x0: bars[0].left, x1: bars[3].right, variant };
}

/* Put every note's x on the middle of its notehead, measured from the picture: the renderer's own x
   is the middle of the whole note, flag and all, which sits to the right of the head. */
function centre(img, w, h, bars) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] > 100;
  bars.forEach(b => b.notes.forEach(n => {
    if (n.midi == null) return;
    const found = [];
    [-2, 2].forEach(off => {                                          // two rows through the head, clear of staff and ledger lines
      const y = Math.round((n.y + off) * 2); let best = null, run = null, lo = 1e9, hi = -1;
      const close = () => { if (!run) return; const len = (run.b - run.a) / 2; if (len >= 7 && len <= 18 && (!best || len > best.len)) best = { c: (run.a + run.b) / 4, len }; run = null; };
      for (let x = Math.round((n.x - 22) * 2); x <= Math.round((n.x + 12) * 2); x++) {
        if (on(x, y)) { if (!run) run = { a: x, b: x }; run.b = x; if (x >= (n.x - 12) * 2 && x <= (n.x + 9) * 2) { lo = Math.min(lo, x); hi = Math.max(hi, x); } } else close();
      }
      close();
      if (best) found.push(best.c); else if (hi > lo) found.push((lo + hi) / 4);     // an open head: its two walls
    });
    if (found.length) n.x = found.reduce((a, v) => a + v, 0) / found.length;
  }));
}

/* the printed page as a texture: paper, grain, the print, a fold down the middle */
export const PAD = 56;
let paperJob = null;
export function paperTex() {
  return paperJob || (paperJob = score('photo').then(p => {
    if (!p) return null;
    const w = p.w + PAD * 2, h = Math.min(p.h, p.sys[3].top + 40 + 58) + PAD * 2;   // the sheet ends a little under the last line
    const c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3;
    const g = c.getContext('2d'); g.scale(3, 3);
    g.fillStyle = '#e9e3d4'; g.fillRect(0, 0, w, h);
    let a = 11; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(70,55,35,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
    g.drawImage(p.img, PAD, PAD, p.w, p.h);
    const fold = g.createLinearGradient(w * 0.5, 0, w * 0.56, 0);
    fold.addColorStop(0, 'rgba(60,45,25,0)'); fold.addColorStop(0.5, 'rgba(60,45,25,0.12)'); fold.addColorStop(1, 'rgba(60,45,25,0)');
    g.fillStyle = fold; g.fillRect(w * 0.48, 0, w * 0.1, h);
    return { c, w, h };
  }));
}
/* The photographed page: a sheet bent row by row (far rows smaller, a slight bow), where it sits, and
   how a point on the sheet lands on the stage. P = { tilt, rot, curl, scale, cx, cy, a }. */
export const SHOT = { cx: 960, cy: 534, w: 1400 };
export const PAGE0 = { tilt: 1, rot: -0.028, curl: 1, scale: 1, cx: SHOT.cx, cy: SHOT.cy, a: 1 };
export function bend(paper, P) {
  const N = 90, k = (SHOT.w * P.scale) / paper.w, rows = []; let total = 0;
  for (let r = 0; r < N; r++) {
    const v0 = r / N, v1 = (r + 1) / N, vm = (v0 + v1) / 2, s = 1 / (1 + P.tilt * 0.4 * (1 - vm));
    const h = (paper.h / N) * k * s; rows.push({ v0, v1, h, w: paper.w * k * s, bow: P.curl * 16 * Math.sin(Math.PI * vm) }); total += h;
  }
  let y = -total / 2; rows.forEach(rw => { rw.y = y; y += rw.h; });
  return { rows, k, total };
}
export function pageAt(paper, B, P, px, py) {
  const v = clamp(py / paper.h, 0, 0.9999), r = Math.floor(v * B.rows.length), rw = B.rows[r];
  const y = rw.y + (v * B.rows.length - r) * rw.h, x = -rw.w / 2 + rw.bow + (px / paper.w) * rw.w;
  const c = Math.cos(P.rot), s = Math.sin(P.rot);
  return { x: P.cx + x * c - y * s, y: P.cy + x * s + y * c };
}
export function drawPage(ctx, paper, B, P) {
  if (P.a <= 0.003) return;
  ctx.save(); ctx.globalAlpha *= P.a; ctx.translate(P.cx, P.cy); ctx.rotate(P.rot);
  const last = B.rows[B.rows.length - 1], top = B.rows[0].y, bot = last.y + last.h, half = last.w / 2;
  const edge = () => {                                           // the sheet's outline: both sides run through the row ends, so no stair steps
    ctx.beginPath();
    B.rows.forEach((rw, i) => (i ? ctx.lineTo(-rw.w / 2 + rw.bow, rw.y) : ctx.moveTo(-rw.w / 2 + rw.bow, rw.y)));
    ctx.lineTo(-last.w / 2 + last.bow, bot); ctx.lineTo(last.w / 2 + last.bow, bot);
    for (let i = B.rows.length - 1; i >= 0; i--) { const rw = B.rows[i]; ctx.lineTo(rw.w / 2 + rw.bow, rw.y); }
    ctx.closePath();
  };
  ctx.save(); edge(); ctx.clip();
  B.rows.forEach(rw => ctx.drawImage(paper.c, 0, rw.v0 * paper.c.height, paper.c.width, (rw.v1 - rw.v0) * paper.c.height, -rw.w / 2 + rw.bow - 4, rw.y, rw.w + 8, rw.h + 0.7));
  ctx.restore();
  edge();                                                        // light from the top left, falling off across the sheet
  const gl = ctx.createLinearGradient(-half, top, half, bot);
  gl.addColorStop(0, `rgba(255,246,225,${0.05 * P.tilt})`); gl.addColorStop(0.55, 'rgba(0,0,0,0)'); gl.addColorStop(1, `rgba(0,0,0,${0.42 * P.tilt})`);
  ctx.fillStyle = gl; ctx.fill();
  ctx.restore();
  const a = pageAt(paper, B, P, 0, 0), b = pageAt(paper, B, P, paper.w, paper.h), c = pageAt(paper, B, P, 0, paper.h), d = pageAt(paper, B, P, paper.w, 0);
  const x0 = Math.min(a.x, c.x), x1 = Math.max(b.x, d.x), y0 = Math.min(a.y, d.y), y1 = Math.max(b.y, c.y);
  zone(ctx, x0, y0, x1 - x0, y1 - y0, 'page');
}
/* every mark on one system, found from the picture itself the way a reader would: columns with more
   ink than five staff lines are a mark; each run of them gets a tight box. Units are score units. */
export function glyphs(sc, k, up = 34) {
  const S = sc.sys[k], y0 = Math.floor(S.top - up), hh = up + 78, x0 = Math.floor(sc.x0 - 4), ww = Math.ceil(sc.x1 - sc.x0 + 8);
  const c = document.createElement('canvas'); c.width = ww * 2; c.height = hh * 2; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(sc.img, x0 * RS, y0 * RS, ww * RS, hh * RS, 0, 0, ww * 2, hh * 2);
  const d = g.getImageData(0, 0, ww * 2, hh * 2).data, on = (x, y) => d[(y * ww * 2 + x) * 4 + 3] > 90;
  const rowFill = []; for (let y = 0; y < hh * 2; y++) { let n = 0; for (let x = 0; x < ww * 2; x += 3) if (on(x, y)) n++; rowFill.push(n / (ww * 2 / 3)); }
  const line = y => rowFill[y] > 0.6;                                // a staff line row
  const cols = []; for (let x = 0; x < ww * 2; x++) { let n = 0, a = 1e9, b = -1; for (let y = 0; y < hh * 2; y++) if (!line(y) && on(x, y)) { n++; if (y < a) a = y; if (y > b) b = y; } cols.push({ n, a, b }); }
  const out = []; let run = null;
  cols.forEach((cl, x) => {
    if (cl.n > 1) { if (!run) run = { x0: x, x1: x, a: cl.a, b: cl.b }; run.x1 = x; run.a = Math.min(run.a, cl.a); run.b = Math.max(run.b, cl.b); }
    else if (run && x - run.x1 > 3) { out.push(run); run = null; }
  });
  if (run) out.push(run);
  return out.filter(r => r.x1 - r.x0 > 2 && r.b - r.a > 6).map(r => ({ x: x0 + r.x0 / 2 - 2, y: y0 + r.a / 2 - 2, w: (r.x1 - r.x0) / 2 + 4, h: (r.b - r.a) / 2 + 4 }));
}
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const pitchName = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);

/* ---------------------------------------------------------------- sound */
/* One AudioContext and one bus for everything the deck plays: the piano here, the small sounds in
   sfx.js. M mutes the bus. Nothing sounds in frame-by-frame checks. */
let ac = null, bus = null, banks = null, loading = null, muted = false, tap = null;
export const sound = { toggle() { muted = !muted; if (bus) bus.gain.value = muted ? 0 : 1; return muted; }, get muted() { return muted; } };
export function audio() {
  if (window.__MANUAL) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      bus = ac.createGain(); bus.gain.value = muted ? 0 : 1; bus.connect(ac.destination);
      tap = ac.createAnalyser(); tap.fftSize = 1024; bus.connect(tap);   // for checks: window.__audio.level() is the loudness right now
      window.__audio = { level() { const d = new Float32Array(tap.fftSize); tap.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length); }, state: () => ac.state, count: 0 };
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return { ac, out: bus };
  } catch (e) { return null; }
}
function piano() {
  const A = audio(); if (!A) return Promise.reject(new Error('no audio'));
  if (!loading) loading = Promise.all([[60, C4], [66, FS4], [72, C5]].map(async ([m, u8]) => [m, await A.ac.decodeAudioData(u8.slice().buffer)])).then(b => { banks = b; });
  return loading.then(() => A);
}
/* play [{midi, q}] at bpm from now; returns stop(). o.gain: loudness (1 is the full piano), o.ring: seconds a note rings on after its length. */
export function play(list, bpm, o = {}) {
  let stopped = false, srcs = [], out = null;
  if (window.__MANUAL || muted) return () => {};
  piano().then(({ ac: ctx, out: dest }) => {
    if (stopped) return;
    const spq = 60 / bpm; out = ctx.createGain(); out.gain.value = 0.8 * (o.gain == null ? 1 : o.gain); out.connect(dest);
    let t = ctx.currentTime + 0.05;
    list.forEach(n => {
      (n.midi == null ? [] : [].concat(n.midi)).forEach(midi => {
        const [m, buf] = banks.reduce((a, b) => (Math.abs(b[0] - midi) < Math.abs(a[0] - midi) ? b : a));
        const s = ctx.createBufferSource(), g = ctx.createGain(), len = n.q * spq;
        s.buffer = buf; s.playbackRate.value = Math.pow(2, (midi - m) / 12);
        g.gain.setValueAtTime(n.g == null ? 1 : n.g, t); g.gain.setValueAtTime(n.g == null ? 1 : n.g, t + len * 0.9); g.gain.exponentialRampToValueAtTime(0.001, t + len * 0.9 + (o.ring || 0.4));
        s.connect(g).connect(out); s.start(t); s.stop(t + len + (o.ring || 0.4) + 0.1); srcs.push(s);
      });
      t += n.q * spq;
    });
    if (window.__audio) window.__audio.count++;
  }).catch(() => {});
  return () => { stopped = true; srcs.forEach(s => { try { s.stop(); } catch (e) { /* done */ } }); if (out) out.disconnect(); };
}

/* ---------------------------------------------------------------- shapes */
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---------------------------------------------------------------- the paywalled browser */
export const WIN = { x: 140, y: 250, w: 880, bar: 40 };
WIN.h = WIN.w * 9 / 16;            // the screen keeps the video's 16:9
WIN.s = WIN.w / W;                 // the video's scale once it sits in the window
export const POPS = [
  { x: 178, y: 318, r: -1.4, t: 'Unlock this song', b: 'Buy' },
  { x: 548, y: 368, r: 1.1, t: 'Start your free trial', b: 'Start' },
  { x: 246, y: 452, r: 0.7, t: 'Go Premium', b: 'Upgrade' },
  { x: 640, y: 506, r: -0.9, t: 'Book a lesson', b: 'Book' },
  { x: 166, y: 584, r: 1.6, t: 'Sign up to keep reading', b: 'Sign up' },
  { x: 620, y: 640, r: -0.5, t: 'Pro members only', b: 'Join' },
  { x: 716, y: 300, r: 2.2, t: 'Ad, skip in 5', b: null },
  { x: 306, y: 694, r: -1.8, t: 'Get the app to continue', b: 'Get' },
];
export const POP_H = 72;

export function browser(ctx, a = 1) {
  if (a <= 0.003) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.strokeStyle = rgba(INK, 0.34); ctx.lineWidth = 1.5;
  rrect(ctx, WIN.x - 0.75, WIN.y - 0.75, WIN.w + 1.5, WIN.bar + WIN.h + 1.5, 10); ctx.stroke();
  ctx.fillStyle = STONE; ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.bar);
  ctx.strokeStyle = rgba(INK, 0.2); ctx.beginPath(); ctx.moveTo(WIN.x, WIN.y + WIN.bar); ctx.lineTo(WIN.x + WIN.w, WIN.y + WIN.bar); ctx.stroke();
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(WIN.x + 22 + i * 18, WIN.y + WIN.bar / 2, 5, 0, 7); ctx.strokeStyle = rgba(INK, 0.4); ctx.stroke(); }
  rrect(ctx, WIN.x + 96, WIN.y + 10, WIN.w - 120, WIN.bar - 20, 10); ctx.fillStyle = rgba(INK, 0.06); ctx.fill();
  zone(ctx, WIN.x, WIN.y, WIN.w, WIN.bar + WIN.h, 'browser');
  ctx.restore();
}

/* one popup: a light card with a lock and a dark button. p.a fades it, p.k scales it, (p.dx, p.dy) moves it */
export function popup(ctx, P, p) {
  if (p.a <= 0.003) return;
  ctx.save(); ctx.globalAlpha *= p.a;
  ctx.translate(P.x + p.dx, P.y + p.dy); ctx.rotate((P.r * Math.PI) / 180 * (1 - p.fly)); ctx.scale(p.k, p.k);
  ctx.font = '600 23px Geist'; const tw = ctx.measureText(P.t).width;
  ctx.font = '600 19px Geist'; const bw = P.b ? ctx.measureText(P.b).width + 34 : 0;
  const POP_W = 62 + tw + (P.b ? 28 + bw + 16 : 26);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  rrect(ctx, 0, 0, POP_W, POP_H, 12); ctx.fillStyle = INK; ctx.fill();
  ctx.shadowColor = 'transparent';
  icon(ctx, 'lock', 34, POP_H / 2, 30, PAPER);
  ctx.font = '600 23px Geist'; ctx.fillStyle = PAPER; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ft(ctx, P.t, 62, POP_H / 2 + 1, { on: 'browser' });
  if (P.b) {
    ctx.font = '600 19px Geist';
    rrect(ctx, POP_W - bw - 16, POP_H / 2 - 19, bw, 38, 19); ctx.fillStyle = PAPER; ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ft(ctx, P.b, POP_W - 16 - bw / 2, POP_H / 2 + 1, { on: 'browser' });
  }
  ctx.restore();
}

/* the video (or its placeholder) sitting at scale s, top-left at (x, y) */
export function frame(ctx, video, x, y, s, a = 1, name = 'The Struggle') {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = '#000'; ctx.fillRect(x, y, W * s, H * s);
  if (video && video.readyState >= 2) { try { ctx.drawImage(video, x, y, W * s, H * s); } catch (e) { /* not ready */ } }
  else if (s > 0.8) {
    label(ctx, `Video: ${name}`, x + (W * s) / 2, y + (H * s) / 2 - 18, { align: 'center', color: MUTED, size: 22 });
    ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = SOFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ft(ctx, 'assets/video/struggle.mp4', x + (W * s) / 2, y + (H * s) / 2 + 22);
  }
  ctx.restore();
}

/* ---------------------------------------------------------------- the receipt */
export const BILL = [
  { label: 'Musicnotes, 1 song', amt: 8.99 },
  { label: 'Musicnotes Pro trial', amt: 0, star: true },
  { label: 'Fender Play, 1 year', amt: 149.99 },
  { label: 'Guitar teacher, 1 hour', amt: 50 },
];
export const money = v => '$' + v.toFixed(2);
/* a white paper receipt on the dark stage. o.lines: [{label, amt}], o.shown[i] 0..1 print progress,
   o.total (number shown), o.big 0..1 the total landing, o.note string, o.noteA, o.strike 0..1, o.head */
export function receipt(ctx, x, y, w, o) {
  const LH = 70, top = y + 96, lines = o.lines;
  const h = 96 + lines.length * LH + 150;
  ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a;
  ctx.fillStyle = o.paper || INK;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h);
  for (let px = x + w; px > x; px -= 20) { ctx.lineTo(px - 10, y + h + 12); ctx.lineTo(px - 20, y + h); }
  ctx.closePath(); ctx.fill();
  zone(ctx, x, y, w, h + 12, 'receipt');
  label(ctx, o.head || 'Receipt', x + w / 2, y + 50, { align: 'center', color: '#55554f', on: 'receipt' });
  ctx.font = '400 27px "JetBrains Mono"'; ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    const p = o.shown[i] || 0; if (p <= 0.003) return;
    const ly = top + i * LH + LH / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(x, ly - LH / 2, 40 + (w - 40) * ease.expoOut(p), LH); ctx.clip();
    ctx.fillStyle = PAPER; ctx.textAlign = 'left'; ft(ctx, ln.label, x + 36, ly, { on: 'receipt' });
    ctx.textAlign = 'right'; ft(ctx, money(ln.amt) + (ln.star ? '*' : ''), x + w - 36, ly, { on: 'receipt' });
    ctx.restore();
    ctx.strokeStyle = 'rgba(10,10,11,0.14)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(x + 36, ly + LH / 2); ctx.lineTo(x + w - 36, ly + LH / 2); ctx.stroke(); ctx.setLineDash([]);
  });
  const ty = top + lines.length * LH + 58;
  ctx.save(); if (o.totalA != null) ctx.globalAlpha *= o.totalA;
  ctx.fillStyle = PAPER; ctx.fillRect(x + 36, ty - 50, w - 72, 2);
  ctx.font = `500 ${lerp(34, 46, o.big || 0)}px "JetBrains Mono"`; ctx.textAlign = 'left'; ft(ctx, 'Total', x + 36, ty, { on: 'receipt' });
  ctx.textAlign = 'right'; ft(ctx, money(o.total || 0), x + w - 36, ty, { on: 'receipt' });
  if (o.strike > 0.003) {
    const tw = ctx.measureText(money(o.total || 0)).width;
    ctx.strokeStyle = PAPER; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + w - 36 - tw - 8, ty); ctx.lineTo(x + w - 36 - tw - 8 + (tw + 16) * o.strike, ty); ctx.stroke();
  }
  ctx.restore();
  if (o.note && (o.noteA || 0) > 0.003) {
    ctx.save(); ctx.globalAlpha *= o.noteA; ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = '#55554f'; ctx.textAlign = 'left';
    ft(ctx, o.note, x + 36, ty + 52, { on: 'receipt' }); ctx.restore();
  }
  ctx.restore();
  return { h: h + 12, lineY: i => top + i * LH + LH / 2 };
}
