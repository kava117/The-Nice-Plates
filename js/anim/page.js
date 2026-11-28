/* One page of Ode to Joy, three lives. The page is the app's own score, printed and photographed at an
   angle on a dark desk (drawn here by bending OpenSheetMusicDisplay's page row by row).

   mode=dead  (slide 3): the page lands on the desk. Four presses try four things a learner needs; each
              fails on paper and leaves a cross in the strip under the page. Press 5: nine of ten
              guitars go dark (Fender: 9 in 10 quit in a year).
   mode=alive (slide 5): the same photo. Press 1: the camera pushes in until the paper fills the screen,
              and a yellow line turns the ink to light exactly where the notes were. Press 2: it plays
              (piano, cursor, each note lighting as it sounds). Press 3: bars 5 to 8 become a passage;
              the rest of the page steps back, the cursor loops, reps fill in. Press 4: Auto-mark hears
              a wrong note in bar 6. Press 5: the coach's one next step.
   mode=close (last line): the final four bars play themselves out under "Now it listens."
   Yellow means one thing: what the app reads or hears. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, ACCENT, DISPLAY, kicker, label, ft, zone, rgba, sm, icon, tick, cross } from './util.js';
import { score, paperTex, PAD, RS, play, BPM, rrect, sound } from './tnp.js';

const NEEDS = [
  { ic: 'speaker-high', lb: 'Hear it' },
  { ic: 'repeat', lb: 'Loop the hard bars' },
  { ic: 'ear', lb: 'Am I right?' },
  { ic: 'signpost', lb: 'What next?' },
];
const STRIP_Y = 984;                                 // the four needs, in a strip under the page
const SHOT = { cx: 960, cy: 534, w: 1400 };                      // where the photo sits
const COACH = ['Play bars 5-8 at 90% until you get three clean in a row.', 'Three clean at 80% earned the next 10%.'];
const BAND_UP = 24, BAND_DN = 64;                                // the passage band, around a 40-unit staff
const LOOPS = 5, WRONG = 6;                                      // five tries; the slip is the third note of bar 6

export default function page(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const mode = opts.mode || 'dead', alive = mode === 'alive', dead = mode === 'dead', close = mode === 'close';
  let photo = null, live = null, paper = null, K = 1.82, LX = 49, LY = 40, rowY = 620;
  const P0 = { tilt: 1, rot: -0.028, curl: 1, scale: 1, cx: SHOT.cx, cy: SHOT.cy, a: 1 };
  const S = {
    in: 0, chrome: 1, P: { ...P0 }, live: 0, file: 0, conv: 0,
    row: [0, 0, 0, 0], ok: [0, 0, 0, 0], no: [0, 0, 0, 0],
    play: 0, drag: 0, arcs: 0, ask: 0,                              // the four failures (dead)
    dim: 0, stat: 0, guitar: Array(10).fill(0), out: Array(10).fill(0),
    sy: [0, 0, 0, 0], sa: [1, 1, 1, 1],                             // each system's offset and strength
    curA: 0, curX: 0, band: 0, reps: 0, offer: 0, auto: 0, trail: 0, slip: 0, coach: 0, typed: 0, words: 0,
  };
  const tw = new Tweens();
  let T = 0, timers = [], stopSound = () => {}, hear = null, cur = 0;   // hear: { t0, from, to } while the piano plays; cur: the step we are on
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });

  Promise.all([score('photo'), score('live'), paperTex()]).then(([p, l, tex]) => {
    photo = p; live = l; paper = tex; if (!l) return;
    const top = l.sys[0].top - 32, bot = l.sys[3].top + 70;
    K = Math.min(1640 / (l.x1 - l.x0), 742 / (bot - top));
    LX = W / 2 - ((l.x0 + l.x1) / 2) * K; LY = 176 - top * K;
    rowY = LY + (l.sys[1].top + BAND_DN) * K + 100;
    if (close) { S.live = 1; S.sa = [0, 0, 0, 1]; S.sy[3] = 800 - (LY + l.sys[3].top * K); }
    if (alive && cur > 0) set(cur);                                // reloaded in the middle of the slide: lay it out now that the score is here
  });

  /* ---- the printed page ---- */
  function bend(P) {                                              // rows of the bent page: far rows are smaller, the sheet bows a little
    const N = 90, k = (SHOT.w * P.scale) / paper.w, rows = []; let total = 0;
    for (let r = 0; r < N; r++) {
      const v0 = r / N, v1 = (r + 1) / N, vm = (v0 + v1) / 2, s = 1 / (1 + P.tilt * 0.4 * (1 - vm));
      const h = (paper.h / N) * k * s; rows.push({ v0, v1, h, w: paper.w * k * s, bow: P.curl * 16 * Math.sin(Math.PI * vm) }); total += h;
    }
    let y = -total / 2; rows.forEach(rw => { rw.y = y; y += rw.h; });
    return { rows, k };
  }
  function at(B, P, px, py) {                                    // a point on the page to the stage
    const v = clamp(py / paper.h, 0, 0.9999), r = Math.floor(v * B.rows.length), rw = B.rows[r];
    const y = rw.y + (v * B.rows.length - r) * rw.h, x = -rw.w / 2 + rw.bow + (px / paper.w) * rw.w;
    const c = Math.cos(P.rot), s = Math.sin(P.rot);
    return { x: P.cx + x * c - y * s, y: P.cy + x * s + y * c };
  }
  function drawPaper(B, P) {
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
    edge();                                                       // light from the top left, falling off across the sheet
    const gl = ctx.createLinearGradient(-half, top, half, bot);
    gl.addColorStop(0, `rgba(255,246,225,${0.05 * P.tilt})`); gl.addColorStop(0.55, 'rgba(0,0,0,0)'); gl.addColorStop(1, `rgba(0,0,0,${0.42 * P.tilt})`);
    ctx.fillStyle = gl; ctx.fill();
    ctx.restore();
    const a = at(B, P, 0, 0), b = at(B, P, paper.w, paper.h), c = at(B, P, 0, paper.h), d = at(B, P, paper.w, 0);
    const x0 = Math.min(a.x, c.x), x1 = Math.max(b.x, d.x), y0 = Math.min(a.y, d.y), y1 = Math.max(b.y, c.y);
    zone(ctx, x0, y0, x1 - x0, y1 - y0, 'page');
  }
  /* flat, the page lines its notes up with the live score, so the ink turns to light in place */
  function flatTarget() {
    const left = LX - PAD * K, top = LY + (live.bars[0].top - PAD - photo.bars[0].top) * K;
    return { tilt: 0, rot: 0, curl: 0, scale: (K * paper.w) / SHOT.w, cx: left + (paper.w * K) / 2, cy: top + (paper.h * K) / 2, a: 1 };
  }
  const Lp = (x, y, k) => ({ x: LX + x * K, y: LY + y * K + S.sy[k] });   // live score to stage, in system k
  const notesOf = (from, to) => live.bars.slice(from, to).flatMap(b => b.notes.map(n => ({ ...n, top: b.top, k: b.sys })));
  const wipeY = () => lerp(-14, H + 14, S.conv);

  /* ---- the strip: what a learner needs ---- */
  function strip() {
    const A = S.chrome * (1 - S.dim); if (A <= 0.003) return;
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
      const mx = x0 + ws[i] - 16;
      cross(ctx, mx, y, 22, S.no[i] * (1 - S.ok[i]), MUTED, 2.8);
      tick(ctx, mx, y, 30, S.ok[i], INK, 3.2);
      ctx.restore();
    });
    ctx.restore();
  }

  /* ---- slide 3: what paper can't do ---- */
  function failures(B, P) {
    if (S.play > 0.003) {                                        // a play button pressed on a picture
      const c = at(B, P, paper.w / 2, paper.h * 0.47), k = 1 - 0.12 * Math.sin(Math.PI * sm(0.25, 0.45, S.play));
      ctx.save(); ctx.globalAlpha *= sm(0, 0.15, S.play) * (1 - sm(0.75, 1, S.play)); ctx.translate(c.x, c.y); ctx.scale(k, k);
      ctx.beginPath(); ctx.arc(0, 0, 84, 0, 7); ctx.fillStyle = 'rgba(10,10,11,0.84)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-23, -38); ctx.lineTo(41, 0); ctx.lineTo(-23, 38); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
      ctx.restore();
    }
    if (S.drag > 0.003) {                                        // a drag across bars 5 to 8 that selects nothing
      const b4 = photo.bars[4], b7 = photo.bars[7], x0 = PAD + b4.notes[0].x - 14, x1 = PAD + b7.right, y0 = PAD + b4.top - BAND_UP, y1 = PAD + b4.top + BAND_DN;
      const w = Math.sin(Math.PI * clamp(S.drag, 0, 1)) * (x1 - x0), q = [at(B, P, x0, y0), at(B, P, x0 + w, y0), at(B, P, x0 + w, y1), at(B, P, x0, y1)];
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
      const c = at(B, P, paper.w / 2, paper.h * 0.47);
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

  /* ---- slide 5: the same page, alive ---- */
  function liveScore(clipY) {
    if (S.live <= 0.003 || !live) return;
    ctx.save();
    if (clipY != null) { ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip(); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, clipY); }
    live.sys.forEach((sy, k) => {
      const a = S.live * S.sa[k]; if (a <= 0.003) return;
      ctx.save(); ctx.globalAlpha *= a;
      ctx.drawImage(live.img, 0, sy.y0 * RS, live.w * RS, (sy.y1 - sy.y0) * RS, LX, LY + sy.y0 * K + S.sy[k], live.w * K, (sy.y1 - sy.y0) * K);
      if (clipY == null) zone(ctx, LX + live.x0 * K, LY + (sy.top - 6) * K + S.sy[k], (live.x1 - live.x0) * K, 52 * K, 'score');
      ctx.restore();
    });
    ctx.restore();
  }
  function cursor() {                                             // the piano's place in the score; each note lights as it sounds
    if (S.curA <= 0.003 || !hear) return;
    const ns = notesOf(hear.from, hear.to), spq = 60 / BPM, t = T - hear.t0; let acc = 0, i = 0;
    for (; i < ns.length; i++) { if (t < acc + ns[i].q * spq) break; acc += ns[i].q * spq; }
    const n = ns[Math.min(i, ns.length - 1)], p = Lp(n.x, n.top, n.k);
    S.curX += (p.x - S.curX) * (1 - Math.exp(-28 * (S.dt || 0.016)));
    ctx.save(); ctx.globalAlpha *= S.curA;
    ctx.fillStyle = ACCENT; rrect(ctx, S.curX - 3.5, p.y - 26 * K, 7, 92 * K, 3.5); ctx.fill();
    let on = 0;
    ns.forEach((m, j) => {
      const f = j <= i ? clamp(1 - (t - on) / 0.75, 0, 1) : 0; on += m.q * spq;
      if (f <= 0 || j > i) return;
      const q = Lp(m.x, m.y, m.k);
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(-0.36);
      ctx.beginPath(); ctx.ellipse(0, 0, 6.6 * K, 4.9 * K, 0, 0, 7); ctx.fillStyle = rgba(ACCENT, f); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(q.x, q.y, (11 + 9 * (1 - f)) * K, 0, 7); ctx.strokeStyle = rgba(ACCENT, f * 0.9); ctx.lineWidth = 2.2; ctx.stroke();
    });
    ctx.restore();
    if (i >= ns.length && t > acc + 0.5) { hear = null; tw.to(S, { curA: 0 }, 0.6, ease.linear); }
  }
  function bandBox() { const b4 = live.bars[4], b7 = live.bars[7]; return { a: Lp(b4.notes[0].x - 13, b4.top - BAND_UP, 1), z: Lp(b7.right, b4.top + BAND_DN, 1) }; }
  function band() {
    if (S.band <= 0.003) return;
    const { a, z } = bandBox(), w = (z.x - a.x) * ease.expoOut(clamp(S.band, 0, 1)), h = z.y - a.y;
    ctx.save();
    ctx.fillStyle = rgba(INK, 0.06); ctx.fillRect(a.x, a.y, w, h);
    ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.5; ctx.strokeRect(a.x + 0.5, a.y + 0.5, w, h);
    ctx.fillStyle = INK; rrect(ctx, a.x - 5, a.y - 10, 10, h + 20, 5); ctx.fill(); rrect(ctx, a.x + w - 5, a.y - 10, 10, h + 20, 5); ctx.fill();
    if (S.reps > 0 && S.reps < LOOPS) {                            // the loop: one pass per try
      const f = S.reps - Math.floor(S.reps);
      ctx.fillStyle = ACCENT; rrect(ctx, a.x + 8 + (w - 16) * f - 3.5, a.y + 6, 7, h - 12, 3.5); ctx.fill();
    }
    ctx.restore();
  }
  function practice() {                                           // under the passage: the tries, the tempo, what Auto-mark heard
    if (S.band <= 0.5) return;
    const y = rowY + S.sy[1], x0 = 140, R = 18, GAP = 58;
    ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const tempoA = sm(0, 0.4, S.reps);
    if (tempoA > 0) { ctx.save(); ctx.globalAlpha *= tempoA; ctx.font = '500 30px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, '80%', x0, y + 1); ctx.restore(); }
    for (let i = 0; i < LOOPS; i++) {                              // two not yet, then three clean
      const p = sm(i + 0.86, i + 1, S.reps); if (p <= 0) continue;
      ctx.beginPath(); ctx.arc(x0 + 118 + i * GAP, y, R * (0.6 + 0.4 * p), 0, 7);
      if (i < 2) { ctx.strokeStyle = rgba(INK, 0.75 * p); ctx.lineWidth = 2.2; ctx.stroke(); } else { ctx.fillStyle = rgba(INK, p); ctx.fill(); }
    }
    const ox = x0 + 118 + LOOPS * GAP;
    if (S.offer > 0.003) {                                         // three clean in a row: the app offers the next 10%
      const a = S.offer * (1 - S.auto); ctx.font = '500 28px Geist'; const t = 'Try 90%', w2 = ctx.measureText(t).width + 48;
      if (a > 0.003) { ctx.save(); ctx.globalAlpha *= a; rrect(ctx, ox, y - 26, w2, 52, 26); ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = INK; ctx.textAlign = 'center'; ft(ctx, t, ox + w2 / 2, y + 1); ctx.restore(); }
    }
    if (S.auto > 0.003) {                                          // at 90%, the app listens and marks the try itself
      ctx.save(); ctx.globalAlpha *= S.auto; ctx.font = '500 30px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, '90%', ox + 8, y + 1);
      const dx = ox + 8 + 118, p = S.slip;
      icon(ctx, 'microphone', dx + 4, y, 46, ACCENT, 1 - p);
      if (p > 0) {
        ctx.beginPath(); ctx.arc(dx, y, R, 0, 7); ctx.strokeStyle = rgba(ACCENT, p); ctx.lineWidth = 2.6; ctx.stroke();
        ctx.globalAlpha *= p; ctx.font = '500 30px "JetBrains Mono"'; ctx.fillStyle = ACCENT; ft(ctx, 'wrong note, bar 6', dx + 40, y + 1);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function trail() {                                              // what the app heard, note by note, over what is written
    if (S.trail <= 0.003 && S.slip <= 0.003) return;
    const ns = notesOf(4, 8), pts = ns.map((n, i) => Lp(n.x, i === WRONG ? n.y - 10 : n.y, 1));
    const upto = S.trail * (pts.length - 1);
    ctx.save();
    if (S.slip > 0.003) {
      const b = live.bars[5], a = Lp(b.left, b.top - BAND_UP, 1), z = Lp(b.right, b.top + BAND_DN, 1);
      ctx.fillStyle = rgba(ACCENT, 0.17 * S.slip); ctx.fillRect(a.x, a.y, z.x - a.x, z.y - a.y);
    }
    ctx.strokeStyle = rgba(ACCENT, 0.6); ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
    pts.forEach((p, i) => { if (i > upto + 1) return; const f = clamp(upto - (i - 1), 0, 1); if (!i) ctx.moveTo(p.x, p.y); else { const q = pts[i - 1]; ctx.lineTo(lerp(q.x, p.x, f), lerp(q.y, p.y, f)); } });
    ctx.stroke();
    pts.forEach((p, i) => { if (i > upto) return; ctx.beginPath(); ctx.arc(p.x, p.y, (i === WRONG ? 5.4 : 4) * K, 0, 7); ctx.fillStyle = ACCENT; ctx.fill(); });
    if (S.slip > 0.003) { const p = pts[WRONG]; ctx.beginPath(); ctx.arc(p.x, p.y, (15 + 12 * (1 - S.slip)) * K, 0, 7); ctx.strokeStyle = rgba(ACCENT, S.slip); ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
  }
  function coach() {
    if (S.coach <= 0.003) return;
    const x = 140, y = rowY + S.sy[1] + 66, w = 1240, h = 140;
    ctx.save(); ctx.globalAlpha *= S.coach;
    rrect(ctx, x, y, w, h, 18); ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1.4; ctx.stroke();
    zone(ctx, x, y, w, h, 'coach');
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x + 46, y + 62, 11, 8, -0.35, 0, 7); ctx.fill(); ctx.fillRect(x + 54.5, y + 24, 3.4, 39);
    const n = Math.round(S.typed), a = COACH[0].slice(0, n), b = COACH[1].slice(0, Math.max(0, n - COACH[0].length));
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '500 37px Geist'; ctx.fillStyle = INK; ft(ctx, a, x + 96, y + 50, { on: 'coach' });
    ctx.font = '400 28px Geist'; ctx.fillStyle = CHAR; if (b) ft(ctx, b, x + 96, y + 98, { on: 'coach' });
    ctx.restore();
  }
  function lastLine() {                                           // the closing slide's type
    ctx.save(); ctx.globalAlpha *= S.words;
    label(ctx, 'Thank you', 140, 322);
    ctx.font = `500 148px ${DISPLAY}`; ctx.letterSpacing = '-0.035em'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft(ctx, 'Now it listens.', 140, 478 + (1 - S.words) * 12); ctx.letterSpacing = '0px';
    ctx.font = '400 40px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, 'the-nice-plates-gmgx.onrender.com', 140, 574);
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt; S.dt = dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    if (close) { if (live) { liveScore(); cursor(); } lastLine(); return; }
    const converting = S.conv > 0 && S.conv < 1;
    if (paper) {
      const P = S.P, B = bend(P);
      ctx.save(); ctx.globalAlpha *= S.in * (1 - S.dim);
      if (converting) { const yw = wipeY(); ctx.save(); ctx.beginPath(); ctx.rect(0, yw, W, H - yw); ctx.clip(); drawPaper(B, P); ctx.restore(); }
      else if (S.conv <= 0) drawPaper(B, P);
      if (dead) failures(B, P);
      ctx.restore();
    }
    liveScore(converting ? wipeY() : null);
    if (converting) {                                              // the line that turns ink into light
      const yw = wipeY();
      ctx.save(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, yw); ctx.lineTo(W, yw); ctx.stroke();
      const gl = ctx.createLinearGradient(0, yw - 90, 0, yw); gl.addColorStop(0, rgba(ACCENT, 0)); gl.addColorStop(1, rgba(ACCENT, 0.14)); ctx.fillStyle = gl; ctx.fillRect(0, yw - 90, W, 90);
      ctx.restore();
    }
    if (live && alive) { band(); trail(); cursor(); practice(); coach(); }
    const A = S.in * S.chrome * (1 - S.dim);
    kicker(ctx, alive ? 'The same page' : 'The free route', A);
    ctx.save(); ctx.globalAlpha *= A; ctx.font = '400 20px "JetBrains Mono"'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    if (S.file < 1) { ctx.save(); ctx.globalAlpha *= 1 - S.file; ctx.fillStyle = SOFT; ft(ctx, 'IMG_4127.JPG', 1780, 112); ctx.restore(); }
    if (S.file > 0) { ctx.save(); ctx.globalAlpha *= S.file; ctx.fillStyle = ACCENT; ft(ctx, 'OdeToJoy.musicxml', 1780, 112); ctx.restore(); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= S.in; strip(); ctx.restore();
    stat();
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = []; stopSound(); hear = null;
    Object.assign(S, { in: 1, chrome: 1, play: 0, drag: 0, arcs: 0, ask: 0, curA: 0, words: 1 });
    if (close) return;
    if (dead) {
      S.P = { ...P0 }; S.live = 0; S.file = 0; S.conv = 0;
      for (let i = 0; i < 4; i++) { S.row[i] = i < n ? 1 : 0; S.no[i] = i < n ? 1 : 0; S.ok[i] = 0; }
      S.dim = n >= 5 ? 1 : 0; S.stat = S.dim; S.guitar.fill(S.dim); S.out = S.out.map((_, i) => (n >= 5 && i !== 7 ? 1 : 0));
      return;
    }
    const flat = n >= 1 && paper && live;
    S.P = flat ? { ...flatTarget(), a: 0 } : { ...P0 }; S.live = flat ? 1 : 0; S.file = n >= 1 ? 1 : 0; S.conv = flat ? 1 : 0;
    for (let i = 0; i < 4; i++) { S.row[i] = 1; S.no[i] = 1; S.ok[i] = n >= i + 2 ? 1 : 0; }
    const focus = n >= 3;
    S.sa = focus ? [0.28, 1, 0, 0] : [1, 1, 1, 1]; S.sy = focus ? [20, 56, 120, 120] : [0, 0, 0, 0];
    S.band = focus ? 1 : 0; S.reps = focus ? LOOPS : 0; S.offer = focus ? 1 : 0;
    S.auto = n >= 4 ? 1 : 0; S.trail = S.auto; S.slip = S.auto;
    S.coach = n >= 5 ? 1 : 0; S.typed = n >= 5 ? COACH[0].length + COACH[1].length : 0;
    S.dim = 0; S.stat = 0;
  }
  function listen(from, to) { hear = { t0: T, from, to }; S.curX = Lp(live.bars[from].notes[0].x, 0, live.bars[from].sys).x; tw.to(S, { curA: 1 }, 0.2, ease.linear); stopSound(); stopSound = play(notesOf(from, to), BPM); }
  function forward(n) {
    if (dead) {
      if (n >= 1 && n <= 4) {
        const i = n - 1;
        tw.to(S.row, { [i]: 1 }, 0.6);
        if (i === 0) tw.to(S, { play: 1 }, 1.7, ease.linear);
        if (i === 1) tw.to(S, { drag: 1 }, 1.7, ease.linear);
        if (i === 2) tw.to(S, { arcs: 1 }, 1.9, ease.linear);
        if (i === 3) { tw.to(S, { ask: 1 }, 0.4, ease.linear); later(2200, () => tw.to(S, { ask: 0 }, 0.6, ease.linear)); }
        later(1300, () => tw.to(S.no, { [i]: 1 }, 0.5, ease.linear));
      }
      if (n === 5) {
        tw.to(S, { dim: 1 }, 0.8, ease.linear); later(300, () => tw.to(S, { stat: 1 }, 1.0));
        for (let i = 0; i < 10; i++) later(500 + i * 70, () => tw.to(S.guitar, { [i]: 1 }, 0.7));
        let k = 0; for (let i = 0; i < 10; i++) if (i !== 7) later(1700 + (k++) * 130, () => tw.to(S.out, { [i]: 1 }, 0.5, ease.linear));
      }
      return;
    }
    if (!alive || !paper || !live) return;
    if (n === 1) {                                                  // push in until the paper fills the screen, then read it
      tw.to(S, { chrome: 0 }, 0.35, ease.linear);
      tw.to(S.P, flatTarget(), 1.5, ease.cubicInOut);
      later(1560, () => { S.live = 1; S.conv = 0.0001; tw.to(S, { conv: 1 }, 1.9, ease.cubicInOut); });
      later(3480, () => { S.P.a = 0; S.conv = 1; S.file = 1; tw.to(S, { chrome: 1 }, 0.7, ease.linear); });
    }
    if (n === 2) { listen(0, 4); later(1200, () => tw.to(S.ok, { 0: 1 }, 0.7, ease.linear)); }
    if (n === 3) {                                                  // the rest of the page steps back; bars 5 to 8 loop
      stopSound(); hear = null; S.curA = 0;
      tw.to(S.sa, { 0: 0.28, 2: 0, 3: 0 }, 0.7, ease.linear); tw.to(S.sy, { 0: 20, 1: 56, 2: 120, 3: 120 }, 1.0);
      later(250, () => tw.to(S, { band: 1 }, 1.0, ease.linear));
      later(1300, () => tw.to(S, { reps: LOOPS }, 3.4, ease.linear));
      later(4800, () => tw.to(S, { offer: 1 }, 0.6, ease.linear));
      later(2300, () => tw.to(S.ok, { 1: 1 }, 0.7, ease.linear));
    }
    if (n === 4) {
      tw.to(S, { auto: 1 }, 0.5, ease.linear);
      later(500, () => tw.to(S, { trail: 1 }, 2.4, ease.linear));
      later(500 + 2400 * (WRONG / 14), () => tw.to(S, { slip: 1 }, 0.8));
      later(2700, () => tw.to(S.ok, { 2: 1 }, 0.7, ease.linear));
    }
    if (n === 5) {
      tw.to(S, { coach: 1 }, 0.5, ease.linear);
      later(300, () => tw.to(S, { typed: COACH[0].length + COACH[1].length }, 3.2, ease.linear));
      later(2600, () => tw.to(S.ok, { 3: 1 }, 0.7, ease.linear));
    }
  }

  return {
    enter(step) {
      resize(); cur = step; set(step);
      if (close) { S.words = 0; tw.to(S, { words: 1 }, 1.0); later(900, () => { if (live) listen(12, 16); }); }
      else if (step === 0) {
        S.in = 0; tw.to(S, { in: 1 }, dead ? 0.5 : 0.9, ease.linear);
        if (dead) { S.P.cy = -560; tw.to(S.P, { cy: SHOT.cy }, 1.4); }                              // the page lands on the desk
        if (alive) { S.row.fill(0); NEEDS.forEach((_, i) => later(200 + i * 90, () => tw.to(S.row, { [i]: 1 }, 0.6))); }
      }
      loop.start();
    },
    step(n, dir) { cur = n; if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; stopSound(); hear = null; loop.stop(); },
    replay() { if (close && live) listen(12, 16); else if (alive && live && S.ok[0] > 0.5 && S.band < 0.5) listen(0, 4); else this.enter(0); },
    mute() { stopSound(); sound.toggle(); },
  };
}
