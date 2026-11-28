/* Shared helpers for canvas animations. The logical stage is always 1920x1080; every module draws
   in those units and the canvas scales to the screen.

   Two themes, picked by <html data-theme="night|paper"> in index.html (and matched in css/theme.css):
   night: near-black canvas, off-white ink, photographs in colour.
   paper: parchment canvas, ink, photographs in black and white.
   Each has ONE accent, and the accent means ONE thing in the whole talk (write that meaning here):
   ACCENT_MEANS = 'what the machine reads'. Nothing else on any slide gets the accent. */
export const W = 1920, H = 1080;
const THEMES = {
  night: { PAPER: '#0a0a0b', INK: '#f4f4f1', CHAR: '#cfcfca', MUTED: '#8f8f8a', SOFT: '#6b6b67', STONE: '#19191b', ACCENT: '#ffd60a' },
  paper: { PAPER: '#ffffeb', INK: '#1a1a1a', CHAR: '#47423d', MUTED: '#736f6c', SOFT: '#94918e', STONE: '#e4e4d0', ACCENT: '#ee8712' },
};
export const THEME = (typeof document !== 'undefined' && document.documentElement.dataset.theme) || 'night';
const T_ = THEMES[THEME] || THEMES.night;
export const PAPER = T_.PAPER, INK = T_.INK, CHAR = T_.CHAR, MUTED = T_.MUTED, SOFT = T_.SOFT, STONE = T_.STONE, ACCENT = T_.ACCENT;
export const RED = ACCENT; // old name used by cross()
export const DISPLAY = THEME === 'paper' ? 'Fraunces' : '"Bricolage Grotesque"';   // one display face per deck
export function makeCanvas(host, ctxScale) {
  const canvas = document.createElement('canvas');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let k = 1;
  function resize() {
    const s = (ctxScale ? ctxScale() : 1) || 1;
    k = Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * s));
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.__k = k;
  }
  resize();
  window.addEventListener('resize', resize);
  return { canvas, ctx, resize, get k() { return k; } };
}

export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const ease = {
  expoOut: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  expoInOut: t => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  cubicInOut: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  smooth: t => t * t * (3 - 2 * t),
  linear: t => t,
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Layout audit. When window.__AUDIT is set, every piece of type and every registered graphic
   zone records its box for the current frame, and tools/audit.py reads them back after each press
   to find collisions, overflow past the gutters, and type under the 18px floor. Costs nothing when off. */
let FRAME = 0;
export function nextFrame() { FRAME++; }
export function box(ctx, kind, x, y, w, h, meta) {
  if (!window.__AUDIT) return;
  const a = ctx.globalAlpha; if (a < 0.05) return;
  const B = (window.__boxes = window.__boxes || []);
  B.push({ f: FRAME, kind, x, y, w, h, a, ...meta });
  if (B.length > 4000) B.splice(0, 2000);
}
/* Record a box for a string drawn with the current ctx font/align/baseline at (x, y). */
export function textBox(ctx, str, x, y, meta) {
  if (!window.__AUDIT) return;
  const m = ctx.measureText(String(str)); const w = m.width;
  const px = parseFloat((ctx.font.match(/(\d+(?:\.\d+)?)px/) || [0, 24])[1]);
  const asc = m.actualBoundingBoxAscent || px * 0.72, desc = m.actualBoundingBoxDescent || px * 0.2;
  let x0 = x; if (ctx.textAlign === 'center') x0 = x - w / 2; else if (ctx.textAlign === 'right' || ctx.textAlign === 'end') x0 = x - w;
  let y0; const bl = ctx.textBaseline;
  if (bl === 'middle') y0 = y - (asc + desc) / 2; else if (bl === 'top' || bl === 'hanging') y0 = y; else if (bl === 'bottom' || bl === 'ideographic') y0 = y - asc - desc; else y0 = y - asc;
  // the canvas transform (rotated axis labels, scaled groups) is applied to the corners
  const t = ctx.getTransform(); const k = ctx.__k || 1;
  const P = (px_, py_) => { const p = t.transformPoint(new DOMPoint(px_, py_)); return { x: p.x / k, y: p.y / k }; };
  const c = [P(x0, y0), P(x0 + w, y0), P(x0, y0 + asc + desc), P(x0 + w, y0 + asc + desc)];
  const bx = Math.min(...c.map(p => p.x)), by = Math.min(...c.map(p => p.y)), bw = Math.max(...c.map(p => p.x)) - bx, bh = Math.max(...c.map(p => p.y)) - by;
  box(ctx, 'text', bx, by, bw, bh, { s: String(str).slice(0, 48), px, ...meta });
}
/* A graphic that type must not run into (a picture, a map, a chart area). */
export function zone(ctx, x, y, w, h, name) { box(ctx, 'zone', x, y, w, h, { s: name }); }

/* Uppercase micro-label, the house kicker. */
export function label(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.font = `500 ${o.size || 20}px Geist`; ctx.letterSpacing = o.spacing || '0.14em';
  ctx.fillStyle = o.color || MUTED; ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;      // fades with whatever it is drawn inside
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'middle';
  ctx.fillText(String(str).toUpperCase(), x, y);
  textBox(ctx, String(str).toUpperCase(), x, y, o.on ? { on: o.on } : undefined);   // o.on: the zone this label is meant to sit on
  ctx.restore();
}

/* Real photographs: loaded lazily from assets/photos (or assets/papers), drawn in colour with a
   hairline frame. drawPhoto returns false while the file is missing. slot() draws the photograph if
   it is there. If it is not, nothing is drawn, unless X has been pressed: then a labelled empty
   frame shows the speaker what goes where. In paper theme, photographs are drawn in black and white. */
const _photos = {};
export function photo(file, dir = 'assets/photos/') {
  if (!_photos[dir + file]) { const im = new Image(); im.decoding = 'async'; im.src = dir + file; _photos[dir + file] = im; }
  return _photos[dir + file];
}
export const ready = im => !!(im && im.complete && im.naturalWidth);
export function drawPhoto(ctx, im, x, y, w, h, o = {}) {
  if (!ready(im)) return false;
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const sw = w / s, sh = h / s;
  const sx = (im.naturalWidth - sw) * (o.fx == null ? 0.5 : o.fx), sy = (im.naturalHeight - sh) * (o.fy == null ? 0.5 : o.fy);
  ctx.save();
  ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
  zone(ctx, x, y, w, h, 'photo ' + (im.src || '').split('/').pop());
  if (THEME === 'paper' && o.colour !== true) ctx.filter = 'grayscale(1) contrast(1.04)';
  ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h); ctx.filter = 'none';
  if (o.frame !== false) { ctx.strokeStyle = rgba(INK, 0.22); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  ctx.restore();
  return true;
}
export function slot(ctx, file, x, y, w, h, what, o = {}) {
  const im = photo(file);
  if (drawPhoto(ctx, im, x, y, w, h, o)) return true;
  if (!window.__SHOW_SLOTS || !im.complete) return false;      // an empty frame is only drawn when asked for (X), and never for a picture still on its way
  const a = o.alpha == null ? 1 : o.alpha;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = rgba(INK, 0.04); ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1.5; ctx.setLineDash([10, 8]); ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5); ctx.setLineDash([]);
  ctx.font = '500 20px "JetBrains Mono"'; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(file, x + w / 2, y + h / 2 - 16);
  ctx.font = '400 18px Geist'; ctx.fillStyle = MUTED;
  wrap(ctx, what, '400 18px Geist', w - 48).forEach((ln, i) => ctx.fillText(ln, x + w / 2, y + h / 2 + 16 + i * 24));
  ctx.restore();
  return false;
}

export function rgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function text(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.font = o.font || '24px Geist';
  ctx.fillStyle = o.color || CHAR;
  ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'middle';
  if (o.spacing) ctx.letterSpacing = o.spacing;
  ctx.fillText(str, x, y);
  textBox(ctx, str, x, y);
  ctx.restore();
}
/* fillText that also records its box. Use for type set with raw ctx.font. */
export function ft(ctx, str, x, y, meta) { ctx.fillText(str, x, y); textBox(ctx, str, x, y, meta); }

/* A render loop with its own clock; stops cleanly.
   For checking the deck frame by frame: with window.__MANUAL set, loops do not run by themselves;
   window.__advance(seconds, step) ticks every running loop, and only the last tick needs to paint
   (window.__SKIP is true on the others). */
export class Loop {
  constructor(fn) { this.fn = fn; this.running = false; this.t = 0; this._last = null; this._raf = 0; }
  start() {
    if (this.running) return; this.running = true; this._last = null;
    if (window.__MANUAL) { (window.__loops = window.__loops || new Set()).add(this); return; }
    const tick = now => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(tick);          // asked for first, so one bad frame cannot stop the slide
      // the first frame takes no time, and time never runs backwards (a frame's timestamp can be older than the moment the loop was started)
      const dt = this._last == null ? 0 : Math.max(0, Math.min(navigator.webdriver ? 2 : 0.1, (now - this._last) / 1000)); this._last = now; this.t += dt;
      nextFrame();
      try { this.fn(dt, this.t); } catch (e) { if (!this._told) { this._told = true; console.error(e); } }
    };
    this._raf = requestAnimationFrame(tick);
  }
  manual(dt) { this.t += dt; nextFrame(); this.fn(dt, this.t); }
  stop() { this.running = false; cancelAnimationFrame(this._raf); if (window.__loops) window.__loops.delete(this); }
}
if (typeof window !== 'undefined') window.__advance = (seconds, step = 1 / 30) => {
  const n = Math.max(1, Math.round(seconds / step));
  for (let i = 0; i < n; i++) { window.__SKIP = i < n - 1; (window.__loops || []).forEach(l => l.manual(step)); }
  window.__SKIP = false; return n;
};

/* Tiny tween manager (no GSAP dependency inside canvases). */
export class Tweens {
  constructor() { this.list = []; }
  to(obj, props, dur, easing = ease.expoOut, onDone) {
    const from = {}; for (const k in props) from[k] = obj[k];
    const tw = { obj, props, from, dur, easing, t: 0, onDone, done: false };
    this.list = this.list.filter(o => !(o.obj === obj && Object.keys(o.props).some(k => k in props)));
    this.list.push(tw); return tw;
  }
  update(dt) {
    for (const tw of this.list) {
      tw.t = Math.min(tw.dur, tw.t + dt);
      const p = tw.easing(tw.dur ? tw.t / tw.dur : 1);
      for (const k in tw.props) tw.obj[k] = tw.from[k] + (tw.props[k] - tw.from[k]) * p;
      if (tw.t >= tw.dur && !tw.done) { tw.done = true; tw.onDone && tw.onDone(); }
    }
    this.list = this.list.filter(tw => !tw.done);
  }
  clear() { this.list = []; }
}

/* Shortest path (BFS) on an undirected edge list. */
export function bfsPath(n, edges, a, b) {
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([i, j]) => { adj[i].push(j); adj[j].push(i); });
  const prev = new Array(n).fill(-1); const seen = new Array(n).fill(false);
  const q = [a]; seen[a] = true;
  while (q.length) {
    const u = q.shift(); if (u === b) break;
    for (const v of adj[u]) if (!seen[v]) { seen[v] = true; prev[v] = u; q.push(v); }
  }
  const path = []; let cur = b;
  while (cur !== -1) { path.unshift(cur); if (cur === a) break; cur = prev[cur]; }
  return path[0] === a ? path : [a, b];
}


/* Thin-line icons (Phosphor Thin, 256 grid), filled in ink. */
const _ip = {};
export function icon(ctx, name, x, y, size, color = INK, alpha = 1) {
  const set = window.PHOSPHOR_THIN || {};
  if (!set[name] || alpha <= 0.003) return;
  if (!_ip[name]) _ip[name] = set[name].map(d => new Path2D(d));
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 256, size / 256);
  ctx.fillStyle = color; _ip[name].forEach(p => ctx.fill(p)); ctx.restore();
}

/* The place-and-date line every scene opens with, top left, in the gutter. */
export function kicker(ctx, str, alpha = 1) { label(ctx, str, 140, 112, { color: MUTED, alpha, size: 20 }); }

/* A hairline and a stronger rule. */
export function hair(ctx, x1, y1, x2, y2, alpha = 1, width = 1) {
  ctx.save(); ctx.strokeStyle = rgba(INK, 0.3 * alpha); ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}

/* Wrap a string to a width; returns lines. */
export function wrap(ctx, str, font, maxW) {
  ctx.save(); ctx.font = font;
  const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(n).width > maxW) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur); ctx.restore(); return lines;
}
export function para(ctx, str, x, y, o = {}) {
  const font = o.font || '400 36px Geist', lh = o.lineHeight || 48, lines = wrap(ctx, str, font, o.maxW || 800);
  lines.forEach((ln, i) => text(ctx, ln, x, y + i * lh, { ...o, font }));
  return lines.length * lh;
}

/* Smoothstep between two times. */
export const sm = (a, b, x) => { const u = clamp((x - a) / ((b - a) || 1e-6), 0, 1); return u * u * (3 - 2 * u); };
export const prog = (t, a, d) => clamp((t - a) / d, 0, 1);

/* A tick, drawn as a stroke that grows. */
export function tick(ctx, x, y, s, p, color = INK, lw = 2.2) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const a = { x: x - s * 0.45, y: y + s * 0.02 }, b = { x: x - s * 0.12, y: y + s * 0.36 }, c = { x: x + s * 0.5, y: y - s * 0.36 };
  const L1 = dist(a, b), L2 = dist(b, c), L = (L1 + L2) * p;
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  if (L <= L1) { const f = L / L1; ctx.lineTo(lerp(a.x, b.x, f), lerp(a.y, b.y, f)); }
  else { ctx.lineTo(b.x, b.y); const f = (L - L1) / L2; ctx.lineTo(lerp(b.x, c.x, f), lerp(b.y, c.y, f)); }
  ctx.stroke(); ctx.restore();
}
export function cross(ctx, x, y, s, p, color = RED, lw = 2.4) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const p1 = clamp(p * 2, 0, 1), p2 = clamp(p * 2 - 1, 0, 1);
  ctx.beginPath(); ctx.moveTo(x - s / 2, y - s / 2); ctx.lineTo(lerp(x - s / 2, x + s / 2, p1), lerp(y - s / 2, y + s / 2, p1)); ctx.stroke();
  if (p2 > 0) { ctx.beginPath(); ctx.moveTo(x + s / 2, y - s / 2); ctx.lineTo(lerp(x + s / 2, x - s / 2, p2), lerp(y - s / 2, y + s / 2, p2)); ctx.stroke(); }
  ctx.restore();
}
