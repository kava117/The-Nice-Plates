/* Three things that broke. One at a time, each on the whole stage: first it breaks, then the fix.
   1 memory (presses 1, 2): homr's 1.7 GB hops onto the free server's 512 MB and does not fit; it moves
     into its own 4 GB box on Azure and goes to sleep. Squares are drawn by area, so the sizes are honest.
   2 the database (presses 3, 4): a redeploy sweeps the server and takes every row with it; the rows move
     to Postgres on Neon, and the next redeploy takes nothing.
   3 the team (presses 5, 6): two long branches come back to main at the same place and collide; small
     pull requests, each checked, land one after another.
   No accent here: nothing on this slide is the app reading or hearing. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, kicker, label, ft, zone, rgba, sm, icon, tick, cross } from './util.js';
import { rrect } from './tnp.js';

const NAMES = ['Memory', 'The database', 'One codebase'];
const bounce = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };

/* memory, to scale: a square's area is its megabytes */
const G = 800, side = mb => 8.6 * Math.sqrt(mb);
const RB = { x: 330, s: side(512) }, HS = side(1741), AB = { x: 1070, s: side(4096) };
const M0 = { bx: 870, by: G - 5, rot: 0 };                          // the homr block: centre x, bottom y, lean. It waits beside the box
const M1 = { bx: RB.x + RB.s / 2 + 56, by: G - RB.s, rot: 0.075 };
const M2 = { bx: AB.x + AB.s / 2, by: G - 5, rot: 0 };

/* the database */
const SV = { x: 250, y: 300, w: 580, h: 440 }, NE = { x: 1090, y: 300, w: 580, h: 440 };
const ROWS = [['madhav', 'Ode to Joy', '14 reps'], ['ava', 'Minuet in G', '9 reps'], ['robert', 'Ode to Joy', '6 reps'], ['zachary', 'Für Elise', '11 reps']];

/* the team */
const MY = 680, MX0 = 230, MX1 = 1690, HIT = 1290;
const PRS = Array.from({ length: 8 }, (_, i) => 400 + i * 150);

export default function struggles(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const S = {
    in: 0, sc: [1, 0, 0], done: [0, 0, 0],
    m: { ...M0, a: 1, no: 0, az: 0, sleep: 0 },
    d: { rows: 1, wipe: -1, spin: 0, no: 0, neon: 0, nrow: [0, 0, 0, 0], link: 0, wipe2: -1 },
    t: { a: 0, b: 0, hit: 0, fade: 0, pr: PRS.map(() => 0), ok: PRS.map(() => 0), n: 0 },
  };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });

  function tracker() {                                             // which of the three we are on
    let x = 1780;
    ctx.save(); ctx.globalAlpha *= S.in;
    for (let i = 2; i >= 0; i--) {
      const on = S.sc[i], str = NAMES[i].toUpperCase();
      ctx.font = '500 20px Geist'; ctx.letterSpacing = '0.14em'; const w = ctx.measureText(str).width; ctx.letterSpacing = '0px';
      label(ctx, NAMES[i], x - w, 112, { color: on > 0.5 ? INK : SOFT });
      tick(ctx, x - w - 22, 111, 18, S.done[i], MUTED, 2);
      x -= w + 78;
    }
    ctx.restore();
  }
  const under = (x, y, a, b, al) => {                               // a name and a number under a box
    ctx.save(); ctx.globalAlpha *= al; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '500 34px Geist'; ctx.fillStyle = INK; ft(ctx, a, x, y);
    ctx.font = '400 24px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, b, x, y + 40);
    ctx.restore();
  };

  function memory(A) {
    const m = S.m;
    ctx.save(); ctx.globalAlpha *= A;
    ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(140, G + 0.5); ctx.lineTo(1780, G + 0.5); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(RB.x, G - RB.s, RB.s, RB.s);          // the free server
    zone(ctx, RB.x, G - RB.s, RB.s, RB.s, 'render');
    under(RB.x, G + 52, 'Render, free tier', '512 MB', 1);
    cross(ctx, RB.x + 300, G + 52, 26, m.no * (1 - m.az), MUTED, 3);
    if (m.az > 0.003) {                                            // the box it moved to
      const p = ease.cubicInOut(m.az), per = AB.s * 4, len = per * p;
      ctx.save(); ctx.setLineDash([len, per]); ctx.strokeRect(AB.x, G - AB.s, AB.s, AB.s); ctx.restore();
      under(AB.x, G + 52, 'Azure', '4 GB', sm(0.5, 1, m.az));
      ctx.save(); ctx.globalAlpha *= m.sleep; ctx.font = '400 24px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ft(ctx, 'asleep until someone uploads', AB.x + AB.s, G + 52); ctx.restore();
    }
    if (m.a > 0.003) {                                             // homr
      ctx.save(); ctx.globalAlpha *= m.a; ctx.translate(m.bx, m.by); ctx.rotate(m.rot);
      const f = 1 - 0.8 * m.sleep;
      ctx.fillStyle = rgba(INK, 0.94 * f); ctx.fillRect(-HS / 2, -HS, HS, HS);
      if (m.sleep > 0.003) { ctx.strokeStyle = rgba(INK, 0.9 * m.sleep); ctx.lineWidth = 2; ctx.strokeRect(-HS / 2 + 1, -HS + 1, HS - 2, HS - 2); }
      zone(ctx, -HS / 2, -HS, HS, HS, 'homr');
      const ink = m.sleep > 0.5 ? INK : PAPER;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink;
      ctx.font = '600 68px "Bricolage Grotesque"'; ctx.letterSpacing = '-0.02em'; ft(ctx, 'homr', 0, -HS / 2 - 14, { on: 'homr' }); ctx.letterSpacing = '0px';
      ctx.font = '500 30px "JetBrains Mono"'; ft(ctx, '1.7 GB', 0, -HS / 2 + 46, { on: 'homr' });
      ctx.restore();
    }
    ctx.font = '300 20px Geist'; ctx.fillStyle = SOFT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'Squares are drawn to scale by area.', 140, 990);
    ctx.restore();
  }

  function table(B, vis, sweepX) {                                 // four rows inside a box; rows left of sweepX are gone
    ROWS.forEach((r, i) => {
      const a = vis(i); if (a <= 0.003) return;
      const y = B.y + 78 + i * 88;
      ctx.save(); ctx.globalAlpha *= a;
      if (sweepX != null) { ctx.beginPath(); ctx.rect(sweepX, B.y, B.x + B.w - sweepX, B.h); ctx.clip(); }
      ctx.fillStyle = rgba(INK, 0.07); ctx.fillRect(B.x + 30, y - 32, B.w - 60, 64);
      ctx.textBaseline = 'middle'; ctx.font = '500 25px "JetBrains Mono"';
      ctx.fillStyle = INK; ctx.textAlign = 'left'; ft(ctx, r[0], B.x + 52, y + 1, { on: 'box' });
      ctx.fillStyle = CHAR; ft(ctx, r[1], B.x + 196, y + 1, { on: 'box' });
      ctx.fillStyle = MUTED; ctx.textAlign = 'right'; ft(ctx, r[2], B.x + B.w - 52, y + 1, { on: 'box' });
      ctx.restore();
    });
  }
  function database(A) {
    const d = S.d;
    ctx.save(); ctx.globalAlpha *= A;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; rrect(ctx, SV.x, SV.y, SV.w, SV.h, 14); ctx.stroke();
    zone(ctx, SV.x, SV.y, SV.w, SV.h, 'box');
    under(SV.x, SV.y + SV.h + 52, 'Render', 'the server\'s own disk', 1);
    cross(ctx, SV.x + SV.w - 20, SV.y + SV.h + 52, 26, d.no * (1 - d.neon), MUTED, 3);
    const sweeping = d.wipe >= 0 && d.wipe <= 1, sx = SV.x + SV.w * clamp(d.wipe, 0, 1);
    table(SV, () => d.rows, sweeping ? sx : null);
    [[d.wipe, 1], [d.wipe2, 1]].forEach(([p]) => {                    // the redeploy: a line across the server
      if (p < 0 || p > 1) return; const x = SV.x + SV.w * p;
      ctx.fillStyle = INK; ctx.fillRect(x - 2, SV.y - 16, 4, SV.h + 32);
    });
    ctx.save(); ctx.translate(SV.x + 34, SV.y - 56); ctx.rotate(d.spin * Math.PI * 2); icon(ctx, 'arrows-clockwise', 0, 0, 56, INK, sm(0, 0.06, d.spin + (d.no > 0 ? 1 : 0))); ctx.restore();
    ctx.save(); ctx.globalAlpha *= sm(0, 0.06, d.spin + (d.no > 0 ? 1 : 0)); ctx.font = '400 26px "JetBrains Mono"'; ctx.fillStyle = CHAR; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'redeploy', SV.x + 76, SV.y - 55); ctx.restore();
    if (d.neon > 0.003) {
      ctx.save(); ctx.globalAlpha *= d.neon; ctx.translate((1 - ease.expoOut(d.neon)) * 50, 0);
      rrect(ctx, NE.x, NE.y, NE.w, NE.h, 14); ctx.stroke();
      zone(ctx, NE.x, NE.y, NE.w, NE.h, 'box');
      under(NE.x, NE.y + NE.h + 52, 'Neon', 'Postgres, off the server', 1);
      icon(ctx, 'database', NE.x + 34, NE.y - 56, 56, INK);
      table(NE, i => d.nrow[i], null);
      ctx.restore();
      ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(SV.x + SV.w + 14, SV.y + SV.h / 2); ctx.lineTo(lerp(SV.x + SV.w + 14, NE.x - 14, ease.cubicInOut(d.link)), SV.y + SV.h / 2); ctx.stroke();
    }
    ctx.restore();
  }

  const arc = (x0, x1, h, p, round) => {                            // a branch off main and back, drawn up to p
    ctx.beginPath(); const N = 48, up = 0.18;
    for (let k = 0; k <= N * p; k++) { const u = k / N, x = lerp(x0, x1, u); const e = round ? Math.sin(Math.PI * u) : u < up ? sm(0, up, u) : u > 1 - up ? 1 - sm(1 - up, 1, u) : 1; const y = MY - h * e; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  };
  function team(A) {
    const t = S.t;
    ctx.save(); ctx.globalAlpha *= A; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(MX0, MY); ctx.lineTo(MX1, MY); ctx.stroke();
    ctx.font = '400 26px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'main', MX0, MY + 44);
    ctx.save(); ctx.globalAlpha *= 1 - t.fade; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    if (t.a > 0.003) arc(390, HIT, 300, t.a);
    if (t.b > 0.003) arc(560, HIT, 160, t.b);
    [[390, 300, t.a, 5], [560, 160, t.b, 4]].forEach(([x0, h, p, n]) => { for (let k = 0; k < n; k++) { const u = 0.24 + k * (0.52 / (n - 1)); if (u > p) continue; ctx.beginPath(); ctx.arc(lerp(x0, HIT, u), MY - h, 7, 0, 7); ctx.fillStyle = INK; ctx.fill(); } });
    if (t.hit > 0.003) {
      const k = 1 + 0.5 * (1 - ease.expoOut(t.hit));
      ctx.save(); ctx.translate(HIT, MY); ctx.scale(k, k); ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.restore();
      cross(ctx, HIT, MY, 46 * k, t.hit, INK, 5);
      ctx.save(); ctx.globalAlpha *= t.hit; ctx.font = '400 26px "JetBrains Mono"'; ctx.fillStyle = CHAR; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'both changed the same page', HIT + 70, MY - 52); ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    PRS.forEach((x, i) => {                                         // small pull requests, one after another
      const p = t.pr[i]; if (p <= 0.003) return;
      arc(x, x + 104, 78, p, true);
      tick(ctx, x + 52, MY - 122, 30, t.ok[i], INK, 3.2);
    });
    if (t.n > 0.003) {
      ctx.save(); ctx.globalAlpha *= t.n; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.font = '500 34px "JetBrains Mono"'; ctx.fillStyle = INK; ft(ctx, '31 pull requests', MX1, MY + 44); ctx.restore();
    }
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'What broke', S.in);
    tracker();
    ctx.save(); ctx.globalAlpha *= S.in;
    if (S.sc[0] > 0.003) memory(S.sc[0]);
    if (S.sc[1] > 0.003) database(S.sc[1]);
    if (S.sc[2] > 0.003) team(S.sc[2]);
    ctx.restore();
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = [];
    const sc = n <= 2 ? 0 : n <= 4 ? 1 : 2;
    S.in = 1; S.sc = [0, 1, 2].map(i => +(i === sc)); S.done = [+(n >= 2), +(n >= 4), +(n >= 6)];
    Object.assign(S.m, n >= 2 ? { ...M2, a: 1, no: 1, az: 1, sleep: 1 } : n === 1 ? { ...M1, a: 1, no: 1, az: 0, sleep: 0 } : { ...M0, a: 1, no: 0, az: 0, sleep: 0 });
    Object.assign(S.d, { rows: n >= 3 ? 0 : 1, wipe: -1, wipe2: -1, spin: 0, no: +(n >= 3), neon: +(n >= 4), nrow: ROWS.map(() => +(n >= 4)), link: +(n >= 4) });
    Object.assign(S.t, { a: +(n >= 5), b: +(n >= 5), hit: +(n >= 5), fade: +(n >= 6), pr: PRS.map(() => +(n >= 6)), ok: PRS.map(() => +(n >= 6)), n: +(n >= 6) });
  }
  function swap(to, then) { tw.to(S.sc, { [to - 1]: 0 }, 0.4, ease.linear); later(380, () => tw.to(S.sc, { [to]: 1 }, 0.6, ease.linear)); later(1150, then); }
  function forward(n) {
    const m = S.m, d = S.d, t = S.t;
    if (n === 1) {                                                  // it hops onto the small box and does not go in
      tw.to(m, { bx: M1.bx }, 1.0, ease.cubicInOut);
      tw.to(m, { by: M1.by - 110 }, 0.5, ease.cubicInOut, () => tw.to(m, { by: M1.by }, 0.95, bounce));
      later(560, () => tw.to(m, { rot: M1.rot }, 0.9));
      later(1500, () => tw.to(m, { no: 1 }, 0.5, ease.linear));
    }
    if (n === 2) {
      tw.to(m, { az: 1 }, 1.0, ease.linear);
      later(700, () => { tw.to(m, { bx: M2.bx, rot: 0 }, 1.3, ease.cubicInOut); tw.to(m, { by: M1.by - 150 }, 0.6, ease.cubicInOut, () => tw.to(m, { by: M2.by }, 0.75, bounce)); });
      later(2500, () => tw.to(m, { sleep: 1 }, 1.0, ease.linear));
      later(2700, () => tw.to(S.done, { 0: 1 }, 0.6, ease.linear));
    }
    if (n === 3) swap(1, () => {                                    // a redeploy takes every row
      tw.to(d, { spin: 1 }, 1.5, ease.cubicInOut);
      later(250, () => { d.wipe = 0; tw.to(d, { wipe: 1.02 }, 1.2, ease.cubicInOut, () => { d.wipe = -1; d.rows = 0; }); });
      later(1500, () => tw.to(d, { no: 1 }, 0.5, ease.linear));
    });
    if (n === 4) {
      tw.to(d, { neon: 1 }, 0.9, ease.linear); later(400, () => tw.to(d, { link: 1 }, 0.8, ease.linear));
      ROWS.forEach((_, i) => later(700 + i * 130, () => tw.to(d.nrow, { [i]: 1 }, 0.5, ease.linear)));
      later(1900, () => { d.spin = 0; tw.to(d, { spin: 1 }, 1.5, ease.cubicInOut); });
      later(2150, () => { d.wipe2 = 0; tw.to(d, { wipe2: 1.02 }, 1.2, ease.cubicInOut, () => { d.wipe2 = -1; }); });
      later(3400, () => tw.to(S.done, { 1: 1 }, 0.6, ease.linear));
    }
    if (n === 5) swap(2, () => {                                    // two long branches meet at the same place
      tw.to(t, { a: 1 }, 1.7, ease.cubicInOut); later(250, () => tw.to(t, { b: 1 }, 1.45, ease.cubicInOut));
      later(1700, () => tw.to(t, { hit: 1 }, 0.7));
    });
    if (n === 6) {
      tw.to(t, { fade: 1 }, 0.6, ease.linear);
      PRS.forEach((_, i) => { later(450 + i * 210, () => tw.to(t.pr, { [i]: 1 }, 0.45, ease.cubicInOut)); later(450 + i * 210 + 380, () => tw.to(t.ok, { [i]: 1 }, 0.4, ease.linear)); });
      later(2500, () => tw.to(t, { n: 1 }, 0.7, ease.linear));
      later(2700, () => tw.to(S.done, { 2: 1 }, 0.6, ease.linear));
    }
  }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); } loop.start(); },
    step(n, dir) { if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; loop.stop(); },
    replay() { this.enter(0); },
  };
}
