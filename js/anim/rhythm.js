/* The plan against what happened. Sep 16 to Nov 23 on one axis.
   Arrival: the plan from the team contract, a meeting every Monday and Thursday, draws as an even row of ticks.
   Press 1: one sweep across the ten weeks. Every commit on main is one block; each day's blocks stack
            as the playhead passes, and the count runs up to 372 (git history).
   Press 2: what landed when (merged pull requests), and the pull request count. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, kicker, label, ft, zone, rgba, sm } from './util.js';

const DAY0 = Date.UTC(2026, 8, 16), DAYS = 68;                    // Sep 16 to Nov 23
const X0 = 140, X1 = 1780, BASE = 800, PLAN_Y = 214;
const dx = d => X0 + ((d + 0.5) / (DAYS + 1)) * (X1 - X0);
const day = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - DAY0) / 864e5);
const COMMITS = '09-16 1;09-17 2;09-21 5;09-23 3;09-24 1;09-28 3;09-30 1;10-01 7;10-02 10;10-04 1;10-05 7;10-08 7;10-13 3;10-14 2;10-15 22;10-17 1;10-18 8;10-19 1;10-21 10;10-24 31;10-26 48;10-28 10;10-29 2;11-01 2;11-02 39;11-03 4;11-04 6;11-05 10;11-06 8;11-09 14;11-10 1;11-11 82;11-13 13;11-16 6;11-23 1'
  .split(';').map(s => { const [md, n] = s.split(' '); const [m, d] = md.split('-').map(Number); return { d: day(m, d), n: +n }; });
const TOTAL = COMMITS.reduce((s, c) => s + c.n, 0);
const BL = 10, GAP = 2;                                            // one commit: a 10px block, two to a row
const BLOCKS = COMMITS.flatMap(c => Array.from({ length: c.n }, (_, j) => ({ x: dx(c.d) - BL - GAP / 2 + (j % 2) * (BL + GAP), y: BASE - 3 - (Math.floor(j / 2) + 1) * (BL + GAP) + GAP, at: (c.d + (j / c.n) * 0.9) / (DAYS + 1) })));
const MEET = [];                                                    // Mondays and Thursdays
for (let d = 0; d <= DAYS; d++) { const wd = new Date(DAY0 + d * 864e5).getUTCDay(); if (wd === 1 || wd === 4) MEET.push(d); }
const MILES = [
  { d: day(10, 5), t: 'pages and a database', row: 0 },
  { d: day(10, 15), t: 'scores draw, sign in works', row: 1 },
  { d: day(10, 28), t: 'it hears you play', row: 0 },
  { d: day(11, 11), t: 'UI and accessibility fixes', row: 1 },
];
const MONTHS = [['Oct', day(10, 1)], ['Nov', day(11, 1)]];

export default function rhythm(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const S = { in: 0, plan: 0, sweep: 0, miles: 0, prs: 0 };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'Ten weeks', S.in);
    ctx.save(); ctx.globalAlpha *= S.in;
    ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, BASE + 0.5); ctx.lineTo(X1, BASE + 0.5); ctx.stroke();
    label(ctx, 'Sep 16', X0, BASE + 34); label(ctx, 'Nov 23', X1, BASE + 34, { align: 'right' });
    MONTHS.forEach(([m, d]) => { ctx.strokeStyle = rgba(INK, 0.4); ctx.beginPath(); ctx.moveTo(dx(d) - 12, BASE); ctx.lineTo(dx(d) - 12, BASE + 12); ctx.stroke(); label(ctx, m, dx(d) - 12, BASE + 34, { align: 'center' }); });
    ctx.restore();
    if (S.plan > 0.003) {                                          // the plan: an even beat
      label(ctx, 'The plan: meet every Monday and Thursday', X0, PLAN_Y - 38, { alpha: sm(0, 0.3, S.plan) });
      MEET.forEach((d, i) => { const p = sm((i / MEET.length) * 0.75, (i / MEET.length) * 0.75 + 0.25, S.plan); if (p <= 0) return; ctx.strokeStyle = rgba(INK, 0.8 * p); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx(d), PLAN_Y); ctx.lineTo(dx(d), PLAN_Y + 34 * p); ctx.stroke(); });
    }
    if (S.sweep > 0) {                                             // what happened: every commit, as the weeks go by
      let n = 0; ctx.fillStyle = INK;
      for (const b of BLOCKS) {
        if (b.at > S.sweep) continue; n++;
        const p = clamp((S.sweep - b.at) / 0.03, 0, 1), e = ease.expoOut(p);
        ctx.globalAlpha = 0.25 + 0.75 * p; ctx.fillRect(b.x, b.y - (1 - e) * 22, BL, BL);
      }
      ctx.globalAlpha = 1;
      zone(ctx, X0, BASE - 500, X1 - X0, 500, 'commits');
      if (S.sweep < 1) { const x = lerp(X0, X1, S.sweep); ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 0.5, PLAN_Y + 44); ctx.lineTo(x + 0.5, BASE); ctx.stroke(); }
      ctx.save(); ctx.font = '500 34px "JetBrains Mono"'; ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const tail = S.prs > 0.5 ? ', 31 pull requests' : '';
      ft(ctx, `${S.sweep >= 1 ? TOTAL : n} commits${tail}`, X1, PLAN_Y - 38); ctx.restore();
    }
    MILES.forEach((m, i) => {                                       // what landed when
      const p = sm(i * 0.15, i * 0.15 + 0.4, S.miles); if (p <= 0) return;
      const x = dx(m.d), y = BASE + 92 + m.row * 54;
      ctx.save(); ctx.globalAlpha *= p; ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 0.5, BASE + 6); ctx.lineTo(x + 0.5, y - 18); ctx.stroke();
      const flip = m.row === 1;                                      // the lower row reads leftwards, so no two labels meet
      ctx.font = '400 28px Geist'; ctx.fillStyle = CHAR; ctx.textAlign = flip ? 'right' : 'left'; ctx.textBaseline = 'middle'; ft(ctx, m.t, x + (flip ? -12 : 12), y);
      ctx.restore();
    });
  }
  const loop = new Loop(draw);
  function set(n) { tw.clear(); timers = []; Object.assign(S, { in: 1, plan: 1, sweep: +(n >= 1), miles: +(n >= 2), prs: +(n >= 2) }); }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; S.plan = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); later(500, () => tw.to(S, { plan: 1 }, 2.2, ease.linear)); } loop.start(); },
    step(n, dir) {
      if (dir < 0) return set(n);
      if (n === 1) { S.plan = 1; tw.to(S, { sweep: 1 }, 6.5, ease.linear); }
      if (n === 2) { tw.to(S, { miles: 1 }, 1.6, ease.linear); later(900, () => tw.to(S, { prs: 1 }, 0.3, ease.linear)); }
    },
    leave() { timers = []; loop.stop(); },
    replay() { this.enter(0); },
  };
}
