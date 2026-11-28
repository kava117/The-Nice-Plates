/* What happens to a photo. The first line of Ode to Joy, three times, top to bottom:
     the photo (ink on paper)  ->  what was read (every note as data)  ->  the live score.
   The stack is named down the left, each name beside the thing it does.
   Press 1: the photo uploads to Flask (Render). Press 2: homr (Azure) reads it: a yellow head sweeps the
   strip, a box lands on every mark it finds, and each note prints below as data. Press 3: Claude, the
   second reader, for pages homr can't read. Press 4: Postgres (Neon) keeps the data. Press 5: the
   browser draws it, plays it, and listens.
   The boxes are found from the picture itself (tnp.glyphs), not placed by hand.
   Yellow means one thing: what the app reads or hears. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, ACCENT, kicker, ft, zone, rgba, sm } from './util.js';
import { score, paperTex, glyphs, pitchName, PAD, RS, BPM, rrect } from './tnp.js';

const MARG = 22, SS = 1300 / (900 + MARG * 2);                   // strips run 480..1780; a staff is 900 units
const ux = u => 480 + (u - 50 + MARG) * SS;
const UP = 46, UH = 124, SH = UH * SS;                          // each strip: 46 units over the staff's top line, 124 tall
const YA = 190, YB = 560, YC = 740;                              // photo strip, data row, live strip
const STACK = [
  { y: YA + 62, name: 'Flask', where: 'Render, free tier' },
  { y: 410, name: 'homr', where: 'Azure, asleep until needed' },
  { y: 488, name: 'Claude', where: 'when homr can\'t read a page' },
  { y: YB + 22, name: 'Postgres', where: 'Neon' },
  { y: YC + 62, name: 'Your browser', where: 'draws, plays, listens' },
];
const fmt = q => (q === 0.5 ? '1/2' : q === 1.5 ? '1 1/2' : String(q));

export default function stack(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  let photo = null, live = null, paper = null, boxes = [], notes = [];
  const S = { in: 0, strip: 0, up: 0, name: [0, 0, 0, 0, 0], scan: -1, read: 0, again: -1, kept: 0, drawn: 0, play: -1, heard: 0 };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });

  Promise.all([score('photo'), score('live'), paperTex()]).then(([p, l, tex]) => {
    photo = p; live = l; paper = tex; if (!p || !l) return;
    const y0 = p.sys[0].top - UP;
    boxes = glyphs(p, 0, 10).map(g => ({ x: ux(g.x), y: YA + (g.y - y0) * SS, w: g.w * SS, h: g.h * SS }));
    notes = l.bars.slice(0, 4).flatMap(b => b.notes.map(n => ({ x: ux(n.x), y: (n.y - l.sys[0].top + UP) * SS, name: pitchName(n.midi), q: n.q, bar: b.i })));
  });

  const X0 = 480, X1 = 1780, headX = p => lerp(X0 - 12, X1 + 12, p);
  function names() {
    STACK.forEach((s, i) => {
      const a = S.name[i]; if (a <= 0.003) return;
      ctx.save(); ctx.globalAlpha *= a; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '500 34px Geist'; ctx.fillStyle = INK; ft(ctx, s.name, 140, s.y + (1 - a) * 8);
      ctx.font = '400 21px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, s.where, 140, s.y + 37 + (1 - a) * 8);
      ctx.restore();
    });
  }
  function photoStrip() {
    if (S.strip <= 0.003 || !paper) return;
    const e = ease.expoOut(S.strip), dx = (1 - e) * -260;
    ctx.save(); ctx.globalAlpha *= sm(0, 0.4, S.strip);
    ctx.translate(X0 + 650 + dx, YA + SH / 2); ctx.rotate((1 - S.up) * -0.014); ctx.translate(-650, -SH / 2);
    ctx.drawImage(paper.c, (PAD + 50 - MARG) * 3, (PAD + photo.sys[0].top - UP) * 3, (900 + MARG * 2) * 3, UH * 3, 0, 0, 1300, SH);
    ctx.restore();
    zone(ctx, X0, YA, 1300, SH, 'photo');
    if (S.up > 0 && S.up < 1) {                                    // the upload, as a line filling under the strip
      ctx.fillStyle = rgba(INK, 0.9 * (1 - sm(0.85, 1, S.up))); ctx.fillRect(X0, YA + SH + 14, 1300 * ease.cubicInOut(sm(0, 0.8, S.up)), 3);
    }
    ctx.save(); ctx.globalAlpha *= S.strip * S.in; ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = SOFT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ft(ctx, 'IMG_4127.JPG', X1, YA - 24); ctx.restore();
  }
  function reading() {                                            // boxes on the photo, data under it
    if (S.read <= 0.003) return;
    const hx = headX(S.read);
    ctx.fillStyle = 'rgba(10,10,11,0.62)'; ctx.fillRect(X0, YA, clamp(hx - X0, 0, 1300), SH);
    ctx.save(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 2.4;
    boxes.forEach(b => {
      if (b.x + b.w / 2 > hx) return;
      const p = clamp((hx - (b.x + b.w / 2)) / 70, 0, 1), k = 1 + 0.5 * (1 - ease.expoOut(p));
      ctx.globalAlpha = p;
      ctx.strokeRect(b.x + b.w / 2 - (b.w * k) / 2, b.y + b.h / 2 - (b.h * k) / 2, b.w * k, b.h * k);
    });
    ctx.restore();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    notes.forEach(n => {
      if (n.x > hx) return;
      const p = ease.expoOut(clamp((hx - n.x) / 90, 0, 1));
      ctx.globalAlpha = p;
      ctx.fillStyle = S.kept >= 1 ? INK : S.kept <= 0 ? ACCENT : INK;
      if (S.kept > 0 && S.kept < 1) ctx.fillStyle = `rgb(${lerp(255, 244, S.kept)},${lerp(214, 244, S.kept)},${lerp(10, 241, S.kept)})`;
      ctx.font = '500 26px "JetBrains Mono"'; ft(ctx, n.name, n.x, YB + 24 - (1 - p) * 26, { on: 'data' });
      ctx.fillStyle = S.kept > 0.5 ? MUTED : rgba(ACCENT, 0.7); ctx.font = '400 20px "JetBrains Mono"'; ft(ctx, fmt(n.q), n.x, YB + 58 - (1 - p) * 26, { on: 'data' });
    });
    ctx.restore();
  }
  function head(p, dashed) {                                      // the reader's head: over the photo, writing below
    if (p < 0 || p > 1) return;
    const x = headX(p), y0 = YA - 16, y1 = YB + 86;
    ctx.save(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 3.5; if (dashed) ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.setLineDash([]);
    if (!dashed) { const gl = ctx.createLinearGradient(x - 80, 0, x, 0); gl.addColorStop(0, rgba(ACCENT, 0)); gl.addColorStop(1, rgba(ACCENT, 0.13)); ctx.fillStyle = gl; ctx.fillRect(x - 80, YA, 80, SH); }
    ctx.restore();
  }
  function table() {                                              // Postgres: the data gets its rows and columns
    if (S.kept <= 0.003 || !live) return;
    const e = ease.cubicInOut(S.kept), y0 = YB - 10, y1 = YB + 84;
    ctx.save(); ctx.strokeStyle = rgba(INK, 0.34); ctx.lineWidth = 1;
    [y0, YB + 42, y1].forEach(y => { ctx.beginPath(); ctx.moveTo(X0, y + 0.5); ctx.lineTo(X0 + 1300 * e, y + 0.5); ctx.stroke(); });
    [X0, ...live.bars.slice(0, 4).map(b => ux(b.right) + (b.i === 3 ? MARG * SS : -14))].forEach(x => { if (x - X0 > 1300 * e + 1) return; ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, y0); ctx.lineTo(Math.round(x) + 0.5, y1); ctx.stroke(); });
    zone(ctx, X0, y0, 1300, y1 - y0, 'data');
    ctx.globalAlpha *= sm(0.5, 1, S.kept); ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ft(ctx, 'pitch', X0 + 22, YB + 24, { on: 'data' }); ft(ctx, 'beats', X0 + 22, YB + 58, { on: 'data' });
    ctx.restore();
  }
  function liveStrip() {
    if (S.drawn <= 0.003 || !live) return;
    const w = 1300 * ease.cubicInOut(S.drawn);
    ctx.save(); ctx.beginPath(); ctx.rect(X0, YC - 4, w, SH + 8); ctx.clip();
    ctx.drawImage(live.img, (50 - MARG) * RS, (live.sys[0].top - UP) * RS, (900 + MARG * 2) * RS, UH * RS, X0, YC, 1300, SH);
    ctx.restore();
    zone(ctx, X0, YC + 20, 1300, SH - 40, 'live');
    if (S.drawn < 1) { ctx.fillStyle = INK; ctx.fillRect(X0 + w - 1.5, YC - 8, 3, SH + 16); }
    if (S.play >= 0) {                                             // it plays: a cursor, and each note lights as it sounds
      const first = notes.filter(n => n.bar < 2), t = S.play * first.length, i = Math.min(first.length - 1, Math.floor(t));
      if (S.play < 1) { ctx.fillStyle = ACCENT; rrect(ctx, first[i].x - 3.5, YC + (UP - 24) * SS, 7, 88 * SS, 3.5); ctx.fill(); }
      first.forEach((n, j) => { const f = clamp(1 - (t - j) / 1.6, 0, 1); if (j > t || f <= 0) return; ctx.beginPath(); ctx.arc(n.x, YC + n.y, (9 + 8 * (1 - f)) * SS, 0, 7); ctx.strokeStyle = rgba(ACCENT, f); ctx.lineWidth = 2.2; ctx.stroke(); });
    }
    if (S.heard > 0.003) {                                         // it listens: what it heard, on the notes
      const rest = notes.filter(n => n.bar >= 2), upto = S.heard * rest.length;
      ctx.fillStyle = ACCENT; rest.forEach((n, j) => { const p = clamp(upto - j, 0, 1); if (p <= 0) return; ctx.beginPath(); ctx.arc(n.x, YC + n.y, 4.4 * SS * ease.expoOut(p), 0, 7); ctx.fill(); });
    }
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'What happens to a photo', S.in);
    if (!photo || !live) return;
    photoStrip(); table(); reading(); liveStrip();
    head(S.scan, false); head(S.again, true);
    names();
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = [];
    Object.assign(S, { in: 1, strip: 1, up: n >= 1 ? 1 : 0, scan: -1, again: -1, read: n >= 2 ? 1 : 0, kept: n >= 4 ? 1 : 0, drawn: n >= 5 ? 1 : 0, play: n >= 5 ? 1 : -1, heard: n >= 5 ? 1 : 0 });
    S.name = STACK.map((_, i) => (n > i ? 1 : 0));
  }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; S.strip = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); later(250, () => tw.to(S, { strip: 1 }, 1.3, ease.linear)); } loop.start(); },
    step(n, dir) {
      if (dir < 0) return set(n);
      if (n === 1) { tw.to(S, { up: 1 }, 1.3, ease.linear); later(700, () => tw.to(S.name, { 0: 1 }, 0.7)); }
      if (n === 2) { tw.to(S.name, { 1: 1 }, 0.7); later(350, () => { S.scan = 0; tw.to(S, { scan: 1.02, read: 1 }, 3.0, ease.cubicInOut, () => { S.scan = -1; }); }); }
      if (n === 3) { tw.to(S.name, { 2: 1 }, 0.7); later(350, () => { S.again = 0; tw.to(S, { again: 1.02 }, 1.5, ease.cubicInOut, () => { S.again = -1; }); }); }
      if (n === 4) { tw.to(S.name, { 3: 1 }, 0.7); later(200, () => tw.to(S, { kept: 1 }, 1.3, ease.linear)); }
      if (n === 5) {
        tw.to(S.name, { 4: 1 }, 0.7);
        later(250, () => tw.to(S, { drawn: 1 }, 1.3, ease.linear));
        later(1700, () => { S.play = 0; tw.to(S, { play: 1 }, 8 * 60 / BPM * 0.5, ease.linear); });
        later(1700 + 2500, () => tw.to(S, { heard: 1 }, 1.6, ease.linear));
      }
    },
    leave() { timers = []; loop.stop(); },
    replay() { this.enter(0); },
  };
}
