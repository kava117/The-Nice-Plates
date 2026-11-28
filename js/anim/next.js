/* What comes next. Four ideas, one per press, each on the whole stage, each starting from the same
   first line of Ode to Joy.
   Arrival: the line as it is today.
   1 tabs: six strings draw under the staff and every note drops to its string as a fret number
     (standard tuning; the frets are worked out from the notes, not typed in).
   2 phone: the line shrinks into a phone showing the app as it looks on one today.
   3 a piano part that follows you: you slow down through bars 2 and 3 and catch up in bar 4, and the
     piano's chords stretch and close up to stay with you.
   4 classes: a teacher assigns bars 5 to 8 and sees each student's tries come in.
   Yellow means one thing: what the app hears. It is only on "you" in scene 3. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, ACCENT, kicker, label, ft, zone, rgba, sm, icon, photo, ready } from './util.js';
import { score, RS, rrect } from './tnp.js';

const NAMES = ['Guitar tab', 'Phone', 'A piano part that follows', 'Classes'];
const K = 1640 / 900, LX = 140 - 50 * K, UP = 46, UH = 124;      // the first line across the whole stage
const OPEN = [64, 59, 55, 50, 45, 40];                           // a guitar's open strings, top line first
const fretOf = m => { for (let s = 0; s < 6; s++) if (m >= OPEN[s]) return { s, f: m - OPEN[s] }; return { s: 5, f: 0 }; };
const TAB_Y = 650, TAB_GAP = 31;
const PH = { x: 760, y: 150, w: 400, h: 800, r: 54 };            // the phone
const LAG = [0, 0, 0, 0, 12, 30, 52, 78, 100, 116, 126, 128, 104, 70, 24];   // how late each of the 15 notes lands, in px
const CHORDS = ['D', 'D', 'A', 'A', 'D', 'D', 'A', 'D'];         // two a bar: I I | V V | I I | V I
const TONES = { D: [1, 3, 4], A: [0, 2, 4] }, ROLL_Y = 600, ROLL_GAP = 32;   // rows: C#3 D3 E3 F#3 A3, top row highest
const CLASS = [['Maya', [0, 1, 1, 1, 1]], ['Leo', [0, 0, 1, 1, 1, 1]], ['Sam', [0, 1, 0, 1]], ['Priya', [1, 1, 1]], ['Noah', [0, 0]]];

export default function next(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const shot = photo('app-phone-practice.png');
  let live = null, notes = [], bars = [];
  const S = { in: 0, sc: [1, 0, 0, 0], tab: 0, drop: 0, shrink: 0, phone: 0, you: 0, follow: 0, card: 0, rows: CLASS.map(() => 0), dots: 0 };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  score('live').then(l => {
    live = l; if (!l) return;
    bars = l.bars.slice(0, 4);
    notes = bars.flatMap(b => b.notes.map(n => ({ x: LX + n.x * K, dy: (n.y - b.top) * K, midi: n.midi, q: n.q, bar: b.i, ...fretOf(n.midi) })));
  });

  function tracker() {
    let x = 1780;
    ctx.save(); ctx.globalAlpha *= S.in;
    for (let i = 3; i >= 0; i--) {
      const str = NAMES[i].toUpperCase();
      ctx.font = '500 20px Geist'; ctx.letterSpacing = '0.14em'; const w = ctx.measureText(str).width; ctx.letterSpacing = '0px';
      label(ctx, NAMES[i], x - w, 112, { color: S.sc[i] > 0.5 ? INK : SOFT });
      x -= w + 56;
    }
    ctx.restore();
  }
  /* one system of the live score, its staff's top line at y, at scale k from left edge x */
  function line(sysK, x, y, k) {
    const sy = live.sys[sysK];
    ctx.drawImage(live.img, 0, (sy.top - UP) * RS, live.w * RS, UH * RS, x, y - UP * k, live.w * k, UH * k);
    zone(ctx, x + 50 * k, y - 8 * k, 900 * k, 56 * k, 'staff');
  }

  function tabs(A) {
    const Y0 = 380;
    ctx.save(); ctx.globalAlpha *= A;
    if (S.shrink > 0.003) {                                        // the whole picture goes into the phone
      const e = ease.cubicInOut(S.shrink), k = lerp(1, 0.2, e);
      ctx.translate(lerp(0, PH.x + PH.w / 2 - 960 * 0.2, e), lerp(0, PH.y + PH.h / 2 - 580 * 0.2, e)); ctx.scale(k, k); ctx.globalAlpha *= 1 - sm(0.55, 1, S.shrink);
    }
    line(0, LX, Y0, K);
    if (S.tab > 0.003) {
      const w = 1640 * ease.cubicInOut(S.tab);
      ctx.strokeStyle = rgba(INK, 0.85); ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) { const y = TAB_Y + i * TAB_GAP; ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(140 + w, y); ctx.stroke(); }
      [140, ...bars.map(b => LX + b.right * K)].forEach(x => { if (x - 140 > w + 1) return; ctx.beginPath(); ctx.moveTo(x, TAB_Y); ctx.lineTo(x, TAB_Y + 5 * TAB_GAP); ctx.stroke(); });
      zone(ctx, 140, TAB_Y - 8, 1640, 5 * TAB_GAP + 16, 'tab');
      ctx.save(); ctx.globalAlpha *= sm(0.1, 0.5, S.tab); ctx.font = '600 44px "Bricolage Grotesque"'; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['T', 'A', 'B'].forEach((c, i) => ft(ctx, c, 186, TAB_Y + 22 + i * 56, { on: 'tab' }));
      ctx.restore();
    }
    notes.forEach((n, i) => {                                       // each note falls to its string and becomes a fret
      const p = clamp(S.drop * (notes.length + 5) - i, 0, 1); if (p <= 0) return;
      const e = ease.cubicInOut(sm(0, 0.7, p)), y0 = Y0 + n.dy, y1 = TAB_Y + n.s * TAB_GAP, y = lerp(y0, y1, e), land = sm(0.62, 0.9, p);
      if (land < 1) { ctx.save(); ctx.globalAlpha *= 1 - land; ctx.translate(n.x, y); ctx.rotate(-0.36); ctx.beginPath(); ctx.ellipse(0, 0, 6.6 * K, 4.9 * K, 0, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.restore(); }
      if (land > 0) {
        ctx.save(); ctx.globalAlpha *= land; ctx.font = '500 36px "JetBrains Mono"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tw2 = ctx.measureText(String(n.f)).width; ctx.fillStyle = PAPER; ctx.fillRect(n.x - tw2 / 2 - 7, y1 - 15, tw2 + 14, 30);
        ctx.fillStyle = INK; ft(ctx, String(n.f), n.x, y1 + 2, { on: 'tab' }); ctx.restore();
      }
    });
    ctx.restore();
  }

  function phone(A) {
    ctx.save(); ctx.globalAlpha *= A * S.phone; ctx.translate(0, (1 - ease.expoOut(S.phone)) * 40);
    rrect(ctx, PH.x, PH.y, PH.w, PH.h, PH.r); ctx.fillStyle = '#000'; ctx.fill();
    if (ready(shot)) {
      const pad = 12; ctx.save(); rrect(ctx, PH.x + pad, PH.y + pad, PH.w - pad * 2, PH.h - pad * 2, PH.r - pad); ctx.clip();
      const sw = PH.w - pad * 2, sh = PH.h - pad * 2, s = sw / shot.naturalWidth;
      ctx.drawImage(shot, 0, 0, shot.naturalWidth, sh / s, PH.x + pad, PH.y + pad, sw, sh); ctx.restore();
    }
    rrect(ctx, PH.x, PH.y, PH.w, PH.h, PH.r); ctx.strokeStyle = rgba(INK, 0.75); ctx.lineWidth = 2.5; ctx.stroke();
    zone(ctx, PH.x, PH.y, PH.w, PH.h, 'phone');
    ctx.restore();
  }

  function follow(A) {
    const Y0 = 300, YL = 486, lagOf = i => LAG[i];
    ctx.save(); ctx.globalAlpha *= A;
    line(0, LX, Y0, K);
    label(ctx, 'You', 140, YL, { color: ACCENT });
    label(ctx, 'Piano', 140, ROLL_Y + 2 * ROLL_GAP);
    const head = S.you * (notes.length + 1);                         // when the app heard each note: on time, then later and later
    const starts = new Set(); bars.forEach(b => { const ns = notes.filter(n => n.bar === b.i); starts.add(notes.indexOf(ns[0])); starts.add(notes.indexOf(ns[2])); });
    notes.forEach((n, i) => {
      const p = clamp(head - i, 0, 1); if (p <= 0) return;
      const x = n.x + lagOf(i), e = ease.expoOut(p);
      ctx.strokeStyle = rgba(ACCENT, 0.5 * p); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(n.x, Y0 + 96); ctx.lineTo(lerp(n.x, x, e), lerp(Y0 + 96, YL - 16, e)); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, YL, 9 * e, 0, 7); ctx.fillStyle = ACCENT; ctx.fill();
      if (starts.has(i)) { ctx.save(); ctx.strokeStyle = rgba(ACCENT, 0.4 * p); ctx.lineWidth = 1.2; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(x, YL + 18); ctx.lineTo(x, ROLL_Y + 4 * ROLL_GAP + 22); ctx.stroke(); ctx.restore(); }
    });
    ctx.strokeStyle = rgba(INK, 0.14); ctx.lineWidth = 1;
    for (let r = 0; r < 5; r++) { const y = ROLL_Y + r * ROLL_GAP; ctx.beginPath(); ctx.moveTo(300, y + 0.5); ctx.lineTo(1780, y + 0.5); ctx.stroke(); }
    zone(ctx, 300, ROLL_Y - 14, 1480, 4 * ROLL_GAP + 28, 'roll');
    const beatX = [], beatLag = [];                                   // the start of each half bar, as written and as played
    bars.forEach(b => { const ns = notes.filter(n => n.bar === b.i); [ns[0], ns[2]].forEach(n => { beatX.push(n.x); beatLag.push(lagOf(notes.indexOf(n))); }); });
    beatX.push(LX + bars[3].right * K - 4); beatLag.push(0);
    CHORDS.forEach((c, j) => {                                        // the piano's chords slide over to where you are
      const p = clamp(S.in * 9 - j, 0, 1); if (p <= 0) return;
      const x0 = beatX[j] + beatLag[j] * S.follow, x1 = beatX[j + 1] + beatLag[j + 1] * S.follow - 12;
      TONES[c].forEach(r => { const y = ROLL_Y + (4 - r) * ROLL_GAP; ctx.fillStyle = rgba(INK, 0.92 * p); rrect(ctx, x0, y - 10, x1 - x0, 20, 4); ctx.fill(); });
    });
    ctx.restore();
  }

  function klass(A) {
    const CX = 140, CW = 800, kk = CW / 900, CY = 500;
    ctx.save(); ctx.globalAlpha *= A;
    ctx.save(); ctx.globalAlpha *= S.card; ctx.translate((1 - ease.expoOut(S.card)) * -40, 0);
    icon(ctx, 'chalkboard-teacher', CX + 30, CY - 108, 64, INK);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '500 34px Geist'; ctx.fillStyle = INK; ft(ctx, 'Assigned', CX + 78, CY - 110);
    ctx.font = '400 26px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, 'bars 5-8', CX + 240, CY - 109);
    ctx.fillStyle = rgba(INK, 0.06); ctx.fillRect(CX, CY - 46, CW, 150); ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.5; ctx.strokeRect(CX + 0.5, CY - 45.5, CW, 150);
    line(1, CX - 50 * kk, CY, kk);
    ctx.restore();
    CLASS.forEach(([name, tries], i) => {
      const a = S.rows[i]; if (a <= 0.003) return;
      const y = 316 + i * 108, x = 1110;
      ctx.save(); ctx.globalAlpha *= a;
      ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.2;                    // the assignment going out to each student
      const p = ease.cubicInOut(a), x0 = CX + CW + 14, y0 = CY + 26, N = 30; ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let k = 1; k <= N * p; k++) { const u = k / N, mx = (x0 + x - 30) / 2; ctx.lineTo((1 - u) ** 3 * x0 + 3 * (1 - u) ** 2 * u * mx + 3 * (1 - u) * u * u * mx + u ** 3 * (x - 30), (1 - u) ** 3 * y0 + 3 * (1 - u) ** 2 * u * y0 + 3 * (1 - u) * u * u * y + u ** 3 * y); }
      ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '500 34px Geist'; ctx.fillStyle = INK; ft(ctx, name, x, y + 1);
      tries.forEach((t, j) => {
        const q = clamp(S.dots * 8 - j - i * 0.6, 0, 1); if (q <= 0) return;
        ctx.beginPath(); ctx.arc(x + 230 + j * 56, y, 17 * ease.expoOut(q), 0, 7);
        if (t) { ctx.fillStyle = INK; ctx.fill(); } else { ctx.strokeStyle = rgba(INK, 0.75); ctx.lineWidth = 2.2; ctx.stroke(); }
      });
      ctx.restore();
    });
    ctx.save(); ctx.globalAlpha *= sm(0.6, 1, S.card); ctx.font = '400 22px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'sent through Canvas', CX, CY + 146); ctx.restore();
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'Next', S.in);
    tracker();
    if (!live) return;
    ctx.save(); ctx.globalAlpha *= S.in;
    if (S.sc[0] > 0.003) tabs(S.sc[0]);
    if (S.sc[1] > 0.003) phone(S.sc[1]);
    if (S.sc[2] > 0.003) follow(S.sc[2]);
    if (S.sc[3] > 0.003) klass(S.sc[3]);
    ctx.restore();
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = [];
    const sc = Math.max(0, n - 1);
    Object.assign(S, { in: 1, sc: [0, 1, 2, 3].map(i => +(i === sc)), tab: +(n >= 1), drop: +(n >= 1), shrink: 0, phone: +(n >= 2), you: +(n >= 3), follow: +(n >= 3), card: +(n >= 4), rows: CLASS.map(() => +(n >= 4)), dots: +(n >= 4) });
  }
  function swap(to) { tw.to(S.sc, { [to - 1]: 0 }, 0.4, ease.linear); later(360, () => tw.to(S.sc, { [to]: 1 }, 0.6, ease.linear)); }
  function forward(n) {
    if (n === 1) { tw.to(S, { tab: 1 }, 1.0, ease.linear); later(800, () => tw.to(S, { drop: 1 }, 2.2, ease.linear)); }
    if (n === 2) {
      tw.to(S, { shrink: 1 }, 1.1, ease.linear);
      later(500, () => { S.sc[1] = 1; tw.to(S, { phone: 1 }, 1.0, ease.linear); });
      later(1150, () => { S.sc[0] = 0; S.shrink = 0; });
    }
    if (n === 3) { swap(2); later(1100, () => tw.to(S, { you: 1 }, 3.0, ease.linear)); later(3300, () => tw.to(S, { follow: 1 }, 1.4, ease.cubicInOut)); }
    if (n === 4) {
      swap(3); later(500, () => tw.to(S, { card: 1 }, 0.9, ease.linear));
      CLASS.forEach((_, i) => later(1200 + i * 160, () => tw.to(S.rows, { [i]: 1 }, 0.8, ease.linear)));
      later(2300, () => tw.to(S, { dots: 1 }, 2.6, ease.linear));
    }
  }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; tw.to(S, { in: 1 }, 1.0, ease.linear); } loop.start(); },
    step(n, dir) { if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; loop.stop(); },
    replay() { this.enter(0); },
  };
}
