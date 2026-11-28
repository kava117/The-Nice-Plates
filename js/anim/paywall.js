/* Cold open and the bill.
   part=open : the struggle video plays full screen. Press 1 freezes it and shrinks it into a browser
               window in the middle of the stage, and eight paywalls land on it, one after another.
   part=bill : starts from exactly that picture (the slide change is cut, not faded). The window steps
               aside and a receipt slides in. One press: the four paywalls fly out of the window one
               after another, each prints as a line, and the total counts up like a till.
   <div class="anim" data-anim="paywall" data-part="open" data-src="assets/video/struggle.mp4"> + 1 step
   <div class="anim" data-anim="paywall" data-part="bill"> + 1 step */
import { W, H, makeCanvas, ease, lerp, Loop, Tweens, PAPER, INK, MUTED, SOFT, kicker, ft, sm } from './util.js';
import { WIN, POPS, browser, popup, frame, receipt, BILL } from './tnp.js';
import { sfx } from './sfx.js';

const shared = { video: null };          // slide 1 owns the <video>; the bill slide paints its last frame
const RX = 1180, RY = 250, RW = 600;
const WHEN = [0, 2800, 6600, 9600];      // ms after the press when each line prints, paced for the speaker reading them out
const BIG = 1.5;                         // slide 1 ends on the window this much larger, in the middle of the stage; slide 2 moves it aside for the receipt

export default function paywall(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const bill = opts.part === 'bill';
  let video = null, here = false;
  if (!bill) {
    video = document.createElement('video');
    video.preload = 'auto'; video.playsInline = true;
    video.addEventListener('loadeddata', () => { shared.video = video; if (here && S.small === 0) play(); });
    video.src = opts.src || 'assets/video/struggle.mp4';
  }
  const fresh = () => ({ a: 0, k: 0.92, dx: 0, dy: 10, fly: 0 });
  const S = { in: 0, small: 0, g: 1, pop: POPS.map(fresh), shown: BILL.map(() => 0), total: 0, big: 0, noteA: 0, rc: 0 };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });

  function play() {
    if (!video || window.__MANUAL) return;
    const p = video.play();
    if (p) p.catch(() => { video.muted = true; video.play().catch(() => {}); });   // no key pressed yet: play silent
  }
  function lineTarget(i) { return { x: RX + 30, y: RY + 96 + i * 70 + 6 }; }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const e = ease.cubicInOut(S.small), g = ease.cubicInOut(S.g), k = lerp(1, BIG, g);
    const ox = lerp(0, (W - WIN.w * BIG) / 2 - WIN.x * BIG, g), oy = lerp(0, (H - (WIN.bar + WIN.h) * BIG) / 2 - WIN.y * BIG, g);   // the window's group: where it sits and how large
    frame(ctx, bill ? shared.video : video, lerp(0, ox + WIN.x * k, e), lerp(0, oy + (WIN.y + WIN.bar) * k, e), lerp(1, WIN.s * k, e), 1);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
    browser(ctx, sm(0.55, 1, S.small));
    POPS.forEach((P, i) => popup(ctx, P, S.pop[i]));
    ctx.restore();
    if (bill) {
      kicker(ctx, 'What one song costs', S.rc);
      ctx.save(); ctx.translate((1 - S.rc) * 150, 0);
      receipt(ctx, RX, RY, RW, { a: S.rc, lines: BILL, shown: S.shown, total: S.total, big: S.big, note: '*then $36.99 a year', noteA: S.noteA });
      ctx.restore();
      ctx.save(); ctx.globalAlpha = S.rc; ctx.font = '300 20px Geist'; ctx.fillStyle = SOFT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ft(ctx, 'Prices from musicnotes.com, fender.com and playguitar.com (US median lesson), November 2026', 140, 990);
      ctx.restore();
    }
  }
  const loop = new Loop(draw);

  function set(n) {
    tw.clear(); timers = [];
    if (!bill) {
      S.small = n >= 1 ? 1 : 0; S.g = 1;
      S.pop.forEach(p => Object.assign(p, n >= 1 ? { a: 1, k: 1, dx: 0, dy: 0, fly: 0 } : fresh()));
      return;
    }
    S.small = 1; S.rc = 1; S.g = 0; n = n >= 1 ? BILL.length : 0;
    S.pop.forEach((p, i) => Object.assign(p, i < n && i < BILL.length ? { a: 0, k: 0.5, dx: 0, dy: 0, fly: 1 } : { a: 1, k: 1, dx: 0, dy: 0, fly: 0 }));
    S.shown = BILL.map((_, i) => (i < n ? 1 : 0));
    S.total = BILL.slice(0, n).reduce((s, it) => s + it.amt, 0);
    S.noteA = n >= 2 ? 1 : 0; S.big = n >= BILL.length ? 1 : 0;
  }
  function printLine(i) {
    const P = POPS[i], t = lineTarget(i), p = S.pop[i];
    tw.to(p, { dx: t.x - P.x, dy: t.y - P.y, k: 0.5, fly: 1 }, 0.9, ease.cubicInOut);
    later(520, () => tw.to(p, { a: 0 }, 0.35, ease.linear));
    later(640, () => { tw.to(S.shown, { [i]: 1 }, 0.7, ease.linear); sfx.print(10); });
    later(700, () => tw.to(S, { total: BILL.slice(0, i + 1).reduce((s, it) => s + it.amt, 0) }, 0.9, ease.cubicInOut));
    if (i === 1) later(900, () => tw.to(S, { noteA: 1 }, 0.6, ease.linear));
    if (i === BILL.length - 1) later(1500, () => { tw.to(S, { big: 1 }, 0.9); sfx.thud(0.55); });
  }

  return {
    enter(step) {
      resize(); here = true; set(step);
      if (bill && step === 0) { S.rc = 0; S.g = 1; tw.to(S, { g: 0 }, 1.1, ease.linear); later(800, () => tw.to(S, { rc: 1 }, 1.0)); }
      if (!bill && step === 0 && video) { if (video.readyState >= 2) video.currentTime = 0; play(); }
      loop.start();
    },
    step(n, dir) {
      if (dir < 0) { set(n); if (!bill && n === 0) play(); return; }
      if (!bill && n === 1) {
        if (video) video.pause();
        tw.to(S, { small: 1 }, 1.4, ease.linear);
        POPS.forEach((P, i) => later(1250 + i * 110, () => { tw.to(S.pop[i], { a: 1, k: 1, dy: 0 }, 0.45); sfx.pop(i); }));
      }
      if (bill && n === 1) BILL.forEach((_, i) => later(WHEN[i], () => printLine(i)));
    },
    leave() { here = false; timers = []; loop.stop(); if (video) video.pause(); },
    replay() { if (!bill && video && S.small === 0) { video.currentTime = 0; play(); } else this.enter(0); },
  };
}
