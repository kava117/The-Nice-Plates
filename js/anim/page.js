/* One page of Ode to Joy on a dark desk. The page is the app's own score, printed and photographed at
   an angle (drawn by bending OpenSheetMusicDisplay's page row by row; the bending lives in tnp.js).

   mode=dead  (slide 3): the page lands on the desk. Press 1: you tap play and you try to select the
              hard bars; paper does neither. Press 2: you play and nothing hears it; you ask what to do
              next and nothing answers. Each leaves a cross in the strip under the page.
              Press 3: nine of ten guitars go dark (Fender: 9 in 10 quit in a year).
   mode=close (last line): the final four bars play themselves out under "Now it listens."
   The same page turns up inside the app in demo.js. Yellow means one thing: what the app reads or hears. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, ACCENT, DISPLAY, kicker, label, ft, zone, rgba, sm, icon, cross } from './util.js';
import { score, paperTex, PAD, RS, play, BPM, rrect, sound, SHOT, PAGE0, bend, pageAt, drawPage } from './tnp.js';
import { sfx } from './sfx.js';

const NEEDS = [
  { ic: 'speaker-high', lb: 'Hear it' },
  { ic: 'repeat', lb: 'Loop the hard bars' },
  { ic: 'ear', lb: 'Am I right?' },
  { ic: 'signpost', lb: 'What next?' },
];
const STRIP_Y = 984;                                 // the four needs, in a strip under the page
const BAND_UP = 24, BAND_DN = 64;                    // a band around a 40-unit staff
const GAP2 = 3300;                                   // ms between the two things each press tries

export default function page(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const close = opts.mode === 'close';
  let photo = null, live = null, paper = null, K = 1.82, LX = 49, LY = 40;
  const S = {
    in: 0, P: { ...PAGE0 }, row: [0, 0, 0, 0], no: [0, 0, 0, 0],
    play: 0, drag: 0, arcs: 0, ask: 0,                              // the four things paper can't do
    dim: 0, stat: 0, guitar: Array(10).fill(0), out: Array(10).fill(0),
    curA: 0, curX: 0, words: 0, sy: 0,
  };
  const tw = new Tweens();
  let T = 0, timers = [], stopSound = () => {}, hear = null;        // hear: { t0, from, to } while the piano plays
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });

  Promise.all([score('photo'), score('live'), paperTex()]).then(([p, l, tex]) => {
    photo = p; live = l; paper = tex; if (!l) return;
    const top = l.sys[0].top - 32, bot = l.sys[3].top + 70;
    K = Math.min(1640 / (l.x1 - l.x0), 742 / (bot - top));
    LX = W / 2 - ((l.x0 + l.x1) / 2) * K; LY = 176 - top * K;
    S.sy = 800 - (LY + l.sys[3].top * K);                          // the last line of the piece sits low on the closing slide
  });
  const at = (B, px, py) => pageAt(paper, B, S.P, px, py);

  /* ---- the strip: what a learner needs ---- */
  function strip() {
    const A = 1 - S.dim; if (A <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= A;
    const any = Math.max(...S.row);
    ctx.strokeStyle = rgba(INK, 0.16 * any); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(140, STRIP_Y - 46); ctx.lineTo(1780, STRIP_Y - 46); ctx.stroke();
    ctx.font = '500 31px Geist';
    const ws = NEEDS.map(n => 56 + ctx.measureText(n.lb).width + 54), gap = (1640 - ws.reduce((a, b) => a + b, 0)) / 3;
    let x = 140;
    NEEDS.forEach((n, i) => {
      const a = S.row[i], x0 = x; x += ws[i] + gap; if (a <= 0.003) return;
      const y = STRIP_Y + (1 - a) * 10;
      ctx.save(); ctx.globalAlpha *= a;
      icon(ctx, n.ic, x0 + 20, y, 42, INK);
      ctx.font = '500 31px Geist'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, n.lb, x0 + 56, y + 1);
      cross(ctx, x0 + ws[i] - 16, y, 22, S.no[i], MUTED, 2.8);
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---- what paper can't do ---- */
  function failures(B) {
    if (S.play > 0.003) {                                        // a play button pressed on a picture
      const c = at(B, paper.w / 2, paper.h * 0.47), k = 1 - 0.12 * Math.sin(Math.PI * sm(0.25, 0.45, S.play));
      ctx.save(); ctx.globalAlpha *= sm(0, 0.15, S.play) * (1 - sm(0.75, 1, S.play)); ctx.translate(c.x, c.y); ctx.scale(k, k);
      ctx.beginPath(); ctx.arc(0, 0, 84, 0, 7); ctx.fillStyle = 'rgba(10,10,11,0.84)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-23, -38); ctx.lineTo(41, 0); ctx.lineTo(-23, 38); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
      ctx.restore();
    }
    if (S.drag > 0.003) {                                        // a drag across bars 5 to 8 that selects nothing
      const b4 = photo.bars[4], b7 = photo.bars[7], x0 = PAD + b4.notes[0].x - 14, x1 = PAD + b7.right, y0 = PAD + b4.top - BAND_UP, y1 = PAD + b4.top + BAND_DN;
      const w = Math.sin(Math.PI * clamp(S.drag, 0, 1)) * (x1 - x0), q = [at(B, x0, y0), at(B, x0 + w, y0), at(B, x0 + w, y1), at(B, x0, y1)];
      ctx.save(); ctx.globalAlpha *= sm(0, 0.08, S.drag) * (1 - sm(0.86, 1, S.drag)); ctx.strokeStyle = '#0a0a0b'; ctx.lineWidth = 2.6; ctx.setLineDash([12, 9]); ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(q[2].x + 22, q[2].y + 30, 34, 0, 7); ctx.fillStyle = 'rgba(10,10,11,0.84)'; ctx.fill();
      icon(ctx, 'hand-pointing', q[2].x + 22, q[2].y + 30, 46, INK); ctx.restore();
    }
    if (S.arcs > 0.003) {                                        // sound that passes straight over the page
      const x = lerp(1840, -120, S.arcs), cy = SHOT.cy;
      ctx.save(); ctx.globalAlpha *= sm(0, 0.1, S.arcs) * (1 - sm(0.8, 1, S.arcs)); ctx.globalCompositeOperation = 'difference'; ctx.strokeStyle = '#f4f4f1'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { ctx.globalAlpha *= 0.86; ctx.beginPath(); ctx.arc(x + 430, cy, 150 + i * 58, Math.PI * 0.8, Math.PI * 1.2); ctx.stroke(); }   // ripples from one source, the widest in front
      ctx.restore();
    }
    if (S.ask > 0.003) {                                         // a question with no one to answer it
      const c = at(B, paper.w / 2, paper.h * 0.47);
      ctx.save(); ctx.globalAlpha *= S.ask; ctx.beginPath(); ctx.arc(c.x, c.y, 84, 0, 7); ctx.fillStyle = 'rgba(10,10,11,0.84)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.font = `500 104px ${DISPLAY}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ft(ctx, '?', c.x, c.y + 5, { on: 'page' });
      ctx.restore();
    }
  }
  function stat() {
    if (S.stat <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= S.stat;
    ctx.font = `500 168px ${DISPLAY}`; ctx.letterSpacing = '-0.035em'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft(ctx, '9 in 10', 140, 400 + (1 - S.stat) * 14); ctx.letterSpacing = '0px';
    ctx.font = '400 40px Geist'; ctx.fillStyle = CHAR; ft(ctx, 'new guitarists quit within a year', 146, 476);
    ctx.font = '300 20px Geist'; ctx.fillStyle = SOFT; ft(ctx, 'Fender CEO Andy Mooney, interviews 2015 to 2022', 140, 990);
    ctx.restore();
    for (let i = 0; i < 10; i++) {
      const a = S.guitar[i]; if (a <= 0.003) continue;
      icon(ctx, 'guitar-light', 226 + i * 163, 740 + (1 - a) * 16, 124, INK, a * (1 - 0.84 * S.out[i]));
    }
  }

  /* ---- the closing slide: the last line of the piece, in light ---- */
  const Lp = (x, y) => ({ x: LX + x * K, y: LY + y * K + S.sy });
  const notesOf = (from, to) => live.bars.slice(from, to).flatMap(b => b.notes.map(n => ({ ...n, top: b.top })));
  function lastSystem() {
    if (!live) return;
    const sy = live.sys[3];
    ctx.save(); ctx.globalAlpha *= S.words;
    ctx.drawImage(live.img, 0, sy.y0 * RS, live.w * RS, (sy.y1 - sy.y0) * RS, LX, LY + sy.y0 * K + S.sy, live.w * K, (sy.y1 - sy.y0) * K);
    zone(ctx, LX + live.x0 * K, LY + (sy.top - 6) * K + S.sy, (live.x1 - live.x0) * K, 52 * K, 'score');
    ctx.restore();
  }
  function cursor() {                                             // the piano's place in the score; each note lights as it sounds
    if (S.curA <= 0.003 || !hear) return;
    const ns = notesOf(hear.from, hear.to), spq = 60 / BPM, t = T - hear.t0; let acc = 0, i = 0;
    for (; i < ns.length; i++) { if (t < acc + ns[i].q * spq) break; acc += ns[i].q * spq; }
    const n = ns[Math.min(i, ns.length - 1)], p = Lp(n.x, n.top);
    S.curX += (p.x - S.curX) * (1 - Math.exp(-28 * (S.dt || 0.016)));
    ctx.save(); ctx.globalAlpha *= S.curA;
    ctx.fillStyle = ACCENT; rrect(ctx, S.curX - 3.5, p.y - 26 * K, 7, 92 * K, 3.5); ctx.fill();
    let on = 0;
    ns.forEach((m, j) => {
      const f = j <= i ? clamp(1 - (t - on) / 0.75, 0, 1) : 0; on += m.q * spq;
      if (f <= 0 || j > i) return;
      const q = Lp(m.x, m.y);
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(-0.36);
      ctx.beginPath(); ctx.ellipse(0, 0, 6.6 * K, 4.9 * K, 0, 0, 7); ctx.fillStyle = rgba(ACCENT, f); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(q.x, q.y, (11 + 9 * (1 - f)) * K, 0, 7); ctx.strokeStyle = rgba(ACCENT, f * 0.9); ctx.lineWidth = 2.2; ctx.stroke();
    });
    ctx.restore();
    if (i >= ns.length && t > acc + 0.5) { hear = null; tw.to(S, { curA: 0 }, 0.6, ease.linear); }
  }
  function lastLine() {
    ctx.save(); ctx.globalAlpha *= S.words;
    label(ctx, 'Thank you', 140, 322);
    ctx.font = `500 148px ${DISPLAY}`; ctx.letterSpacing = '-0.035em'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft(ctx, 'Now it listens.', 140, 478 + (1 - S.words) * 12); ctx.letterSpacing = '0px';
    ctx.font = '400 40px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, 'the-nice-plates-gmgx.onrender.com', 140, 574);
    ctx.restore();
  }
  function listen(from, to) {
    hear = { t0: T, from, to }; S.curX = Lp(live.bars[from].notes[0].x, 0).x; tw.to(S, { curA: 1 }, 0.2, ease.linear);
    stopSound(); stopSound = play(notesOf(from, to), BPM);
  }

  function draw(dt) {
    tw.update(dt); T += dt; S.dt = dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    if (close) { lastSystem(); if (live) cursor(); lastLine(); return; }
    if (paper) {
      const B = bend(paper, S.P);
      ctx.save(); ctx.globalAlpha *= S.in * (1 - S.dim);
      drawPage(ctx, paper, B, S.P);
      failures(B);
      ctx.restore();
    }
    const A = S.in * (1 - S.dim);
    kicker(ctx, 'The free route', A);
    ctx.save(); ctx.globalAlpha *= A; ctx.font = '400 20px "JetBrains Mono"'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = SOFT; ft(ctx, 'IMG_4127.JPG', 1780, 112); ctx.restore();
    ctx.save(); ctx.globalAlpha *= S.in; strip(); ctx.restore();
    stat();
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = []; stopSound(); hear = null;
    Object.assign(S, { in: 1, play: 0, drag: 0, arcs: 0, ask: 0, curA: 0, words: 1 });
    if (close) return;
    S.P = { ...PAGE0 };
    const done = [n >= 1, n >= 1, n >= 2, n >= 2];
    for (let i = 0; i < 4; i++) { S.row[i] = done[i] ? 1 : 0; S.no[i] = done[i] ? 1 : 0; }
    S.dim = n >= 3 ? 1 : 0; S.stat = S.dim; S.guitar.fill(S.dim); S.out = S.out.map((_, i) => (n >= 3 && i !== 7 ? 1 : 0));
  }
  const tried = i => { tw.to(S.row, { [i]: 1 }, 0.6); later(1300, () => tw.to(S.no, { [i]: 1 }, 0.5, ease.linear)); };
  function forward(n) {
    if (close) return;
    if (n === 1) {
      tried(0); tw.to(S, { play: 1 }, 1.7, ease.linear); later(520, () => sfx.knock());
      later(GAP2, () => { tried(1); tw.to(S, { drag: 1 }, 1.7, ease.linear); sfx.sweep(0.8, 0.55); later(1150, () => sfx.knock(0.6)); });
    }
    if (n === 2) {
      tried(2); tw.to(S, { arcs: 1 }, 1.9, ease.linear);
      if (live) { stopSound(); stopSound = play(notesOf(0, 1), BPM * 1.5, { gain: 0.5 }); }   // four notes, played to no one
      later(GAP2 - 300, () => { tried(3); tw.to(S, { ask: 1 }, 0.4, ease.linear); later(2200, () => tw.to(S, { ask: 0 }, 0.6, ease.linear)); });
    }
    if (n === 3) {
      tw.to(S, { dim: 1 }, 0.8, ease.linear); later(300, () => tw.to(S, { stat: 1 }, 1.0));
      for (let i = 0; i < 10; i++) later(500 + i * 70, () => tw.to(S.guitar, { [i]: 1 }, 0.7));
      let k = 0; for (let i = 0; i < 10; i++) if (i !== 7) later(1700 + (k++) * 130, () => { tw.to(S.out, { [i]: 1 }, 0.5, ease.linear); sfx.tick(0.5, 0.45); });
    }
  }

  return {
    enter(step) {
      resize(); set(step);
      if (close) { S.words = 0; tw.to(S, { words: 1 }, 1.0); later(900, () => { if (live) listen(12, 16); }); }
      else if (step === 0) {
        S.in = 0; tw.to(S, { in: 1 }, 0.5, ease.linear);
        S.P.cy = -560; tw.to(S.P, { cy: SHOT.cy }, 1.4); later(430, () => sfx.thud());         // the page lands on the desk
      }
      loop.start();
    },
    step(n, dir) { if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; stopSound(); hear = null; loop.stop(); },
    replay() { if (close && live) listen(12, 16); else this.enter(0); },
    mute() { stopSound(); },
  };
}
