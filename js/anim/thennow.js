/* Then and now (slide 9). Robert's whiteboard from the Sep 21 meeting fills the stage. One press: it steps
   to the left, today's Home slides in beside it, and four hairlines join what was drawn to what was
   built: the sidebar, the piece tiles, time practiced, the streak. Under each picture, the commit that
   put it there, as GitHub shows it. Points are fractions of each picture. */
import { W, H, makeCanvas, ease, lerp, Loop, Tweens, PAPER, INK, MUTED, kicker, label, zone, rgba, sm, photo, ready } from './util.js';
import { DATA, pic, ok, put } from './real.js';
import { sfx } from './sfx.js';

const L = { x: 140, y: 236, w: 736, h: 552 };                    // the whiteboard, 4:3
const C = { x: 496, y: 206, w: 928, h: 696 };                    // where the whiteboard sits before today's Home arrives
const R = { x: 1004, y: 282, w: 776, h: 485 };                    // the Home page, 16:10
const PAIRS = [                                                    // [whiteboard fx, fy] -> [home fx, fy]
  [[0.173, 0.339], [0.067, 0.200]],                                 // the sidebar
  [[0.513, 0.407], [0.465, 0.295]],                                 // the piece tiles
  [[0.334, 0.712], [0.357, 0.125]],                                 // time practiced
  [[0.632, 0.712], [0.775, 0.125]],                                 // the streak
];
const ROWS = [['b04ec16', L], ['f7fd8bb', R]];                      // Robert, Sep 21; Madhav, Nov 13, going back to Ava's layout

export default function thennow(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const wb = photo('whiteboard.jpg'), home = pic('app/home.png');
  ROWS.forEach(([s]) => pic(`gh/c-${s}.png`));
  const S = { in: 0, now: 0, ln: PAIRS.map(() => 0), row: ROWS.map(() => 0) };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  function picture(im, r, a, dx) {
    if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a;
    if (ready(im)) ctx.drawImage(im, r.x + dx, r.y, r.w, r.h);
    ctx.strokeStyle = rgba(INK, 0.22); ctx.lineWidth = 1; ctx.strokeRect(r.x + dx + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    zone(ctx, r.x + dx, r.y, r.w, r.h, 'picture');
    ctx.restore();
  }
  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'The first sketch', S.in);
    const e = ease.cubicInOut(sm(0, 0.8, S.now)), wr = { x: lerp(C.x, L.x, e), y: lerp(C.y, L.y, e), w: lerp(C.w, L.w, e), h: lerp(C.h, L.h, e) };
    label(ctx, 'Whiteboard, Sep 21', wr.x, wr.y - 30, { alpha: S.in });
    picture(wb, wr, S.in, 0);
    label(ctx, 'Home today', R.x, R.y - 30, { alpha: sm(0.6, 1, S.now) });
    picture(home, R, sm(0.45, 1, S.now), (1 - ease.expoOut(sm(0.45, 1, S.now))) * 60);
    let under = { [L.x]: L.y + L.h + 14, [R.x]: R.y + R.h + 14 };
    ROWS.forEach(([s, box], i) => {                                    // who put it there
      const c = DATA.crows[s], im = pic(`gh/c-${s}.png`), h = box.w * c.h / c.w, y = under[box.x]; under[box.x] += h + 8;
      const a = S.row[i]; if (a <= 0.003 || !ok(im)) return;
      ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, box.x, y + (1 - ease.expoOut(a)) * 12, box.w, h);
      ctx.strokeStyle = rgba(INK, 0.28); ctx.lineWidth = 1; ctx.strokeRect(box.x + 0.5, y + 0.5, box.w - 1, h - 1); ctx.restore();
      zone(ctx, box.x, y, box.w, h, 'commit');
    });
    PAIRS.forEach(([a, b], i) => {
      const p = S.ln[i]; if (p <= 0.003) return;
      const x1 = L.x + a[0] * L.w, y1 = L.y + a[1] * L.h, x2 = R.x + b[0] * R.w, y2 = R.y + b[1] * R.h;
      const e2 = ease.cubicInOut(p), mx = (x1 + x2) / 2;
      ctx.save(); ctx.strokeStyle = rgba(INK, 0.75); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      const N = 40; for (let k = 1; k <= N * e2; k++) { const t = k / N; const x = (1 - t) ** 3 * x1 + 3 * (1 - t) ** 2 * t * mx + 3 * (1 - t) * t * t * mx + t ** 3 * x2; const y = (1 - t) ** 3 * y1 + 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3 * y2; ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x1, y1, 5, 0, 7); ctx.fill();
      if (e2 > 0.98) { ctx.beginPath(); ctx.arc(x2, y2, 5, 0, 7); ctx.fill(); }
      ctx.restore();
    });
  }
  const loop = new Loop(draw);
  function set(n) { tw.clear(); timers = []; S.in = 1; S.now = n >= 1 ? 1 : 0; S.ln = PAIRS.map(() => (n >= 1 ? 1 : 0)); S.row = ROWS.map(() => (n >= 1 ? 1 : 0)); }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; tw.to(S, { in: 1 }, 1.0, ease.linear); } loop.start(); },
    step(n, dir) {
      if (dir < 0) return set(n);
      if (n === 1) {
        tw.to(S, { now: 1 }, 1.7, ease.linear); later(500, () => sfx.sweep(0.9, 0.6));
        PAIRS.forEach((_, i) => later(1700 + i * 220, () => { tw.to(S.ln, { [i]: 1 }, 0.9, ease.linear); later(820, () => sfx.tick(0.8, 1.1)); }));
        ROWS.forEach((_, i) => later(2900 + i * 320, () => tw.to(S.row, { [i]: 1 }, 0.7, ease.linear)));
      }
    },
    leave() { timers = []; loop.stop(); },
    replay() { this.enter(0); },
  };
}
