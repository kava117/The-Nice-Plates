/* The same receipt, again. It arrives as it was left on slide 2: four lines, $208.98.
   One press: a line at a time is struck out and printed again as what the app gives instead, and its
   price rolls down to $0.00. The total falls with them, lands on zero with a chord, and one line
   says what a page costs on our side. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, SOFT, kicker, label, ft, zone, sm } from './util.js';
import { BILL, money, play } from './tnp.js';
import { sfx } from './sfx.js';

const OURS = ['Your own sheet music', 'Free, no card needed', 'Listen and loop', 'Auto-mark and the coach'];
const RW = 760, RX = (W - RW) / 2, RY = 168, LH = 86, TOP = RY + 112;
const DARK = '#0a0a0b', GREY = '#55554f';

export default function free(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const S = { in: 0, ln: BILL.map(() => 0), big: 0, note: 0, head: 0 };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  const amt = i => BILL[i].amt * (1 - ease.cubicInOut(sm(0.3, 0.95, S.ln[i])));
  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'The same song', S.in);
    const h = 112 + BILL.length * LH + 214;
    ctx.save(); ctx.globalAlpha *= S.in; ctx.translate(0, (1 - ease.expoOut(S.in)) * 40);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(RX, RY); ctx.lineTo(RX + RW, RY); ctx.lineTo(RX + RW, RY + h);
    for (let px = RX + RW; px > RX; px -= 20) { ctx.lineTo(px - 10, RY + h + 12); ctx.lineTo(px - 20, RY + h); }
    ctx.closePath(); ctx.fill();
    zone(ctx, RX, RY, RW, h + 12, 'receipt');
    label(ctx, 'Receipt', RX + RW / 2, RY + 58, { align: 'center', color: GREY, on: 'receipt', alpha: 1 - S.head });
    label(ctx, 'The Nice Plates', RX + RW / 2, RY + 58, { align: 'center', color: GREY, on: 'receipt', alpha: S.head });
    ctx.textBaseline = 'middle';
    BILL.forEach((b, i) => {
      const p = S.ln[i], y = TOP + i * LH + LH / 2, xl = RX + 44, xr = RX + RW - 44;
      ctx.font = '400 32px "JetBrains Mono"';
      const oldA = 1 - sm(0.3, 0.5, p), newP = sm(0.45, 1, p);
      if (oldA > 0.003) {                                         // what it cost, struck out
        ctx.save(); ctx.globalAlpha *= oldA; ctx.fillStyle = DARK; ctx.textAlign = 'left'; ft(ctx, b.label, xl, y, { on: 'receipt' });
        const w = ctx.measureText(b.label).width, s = sm(0, 0.28, p);
        if (s > 0) { ctx.strokeStyle = DARK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xl - 6, y); ctx.lineTo(xl - 6 + (w + 12) * s, y); ctx.stroke(); }
        ctx.restore();
      }
      if (newP > 0.003) {                                         // what the app gives instead, printed over it
        ctx.save(); ctx.beginPath(); ctx.rect(RX, y - LH / 2, 44 + (RW - 240) * ease.expoOut(newP), LH); ctx.clip();
        ctx.fillStyle = DARK; ctx.textAlign = 'left'; ft(ctx, OURS[i], xl, y, { on: 'receipt' }); ctx.restore();
      }
      ctx.fillStyle = DARK; ctx.textAlign = 'right'; ft(ctx, money(amt(i)) + (b.star && p < 0.3 ? '*' : ''), xr, y, { on: 'receipt' });
      ctx.strokeStyle = 'rgba(10,10,11,0.14)'; ctx.lineWidth = 1; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(xl, y + LH / 2); ctx.lineTo(xr, y + LH / 2); ctx.stroke(); ctx.setLineDash([]);
    });
    const ty = TOP + BILL.length * LH + 78, total = BILL.reduce((s, _, i) => s + amt(i), 0);
    ctx.fillStyle = DARK; ctx.fillRect(RX + 44, ty - 62, RW - 88, 2.5);
    ctx.font = `500 ${lerp(48, 64, S.big)}px "JetBrains Mono"`; ctx.textAlign = 'left'; ft(ctx, 'Total', RX + 44, ty, { on: 'receipt' });
    ctx.textAlign = 'right'; ft(ctx, money(Math.max(0, total)), RX + RW - 44, ty, { on: 'receipt' });
    ctx.font = '400 22px "JetBrains Mono"'; ctx.fillStyle = GREY; ctx.textAlign = 'left';
    const starA = 1 - sm(0, 0.3, S.ln[1]);
    if (starA > 0.003) { ctx.save(); ctx.globalAlpha *= starA; ft(ctx, '*then $36.99 a year', RX + 44, ty + 70, { on: 'receipt' }); ctx.restore(); }
    if (S.note > 0.003) { ctx.save(); ctx.globalAlpha *= S.note; ft(ctx, 'Our side: under 1¢ when Claude reads a page', RX + 44, ty + 70, { on: 'receipt' }); ctx.restore(); }
    ctx.restore();
  }
  const loop = new Loop(draw);
  let stop = () => {};
  function set(n) { tw.clear(); timers = []; stop(); Object.assign(S, { in: 1, ln: BILL.map(() => +(n >= 1)), head: +(n >= 1), big: +(n >= 1), note: +(n >= 1) }); }
  return {
    enter(step) { resize(); set(step); if (step === 0) { S.in = 0; tw.to(S, { in: 1 }, 1.1, ease.linear); } loop.start(); },
    step(n, dir) {
      if (dir < 0) return set(n);
      if (n === 1) {
        tw.to(S, { head: 1 }, 0.6, ease.linear);
        BILL.forEach((_, i) => later(200 + i * 900, () => { tw.to(S.ln, { [i]: 1 }, 1.5, ease.linear); sfx.print(7, 0.9); }));
        later(200 + 3 * 900 + 1700, () => { tw.to(S, { big: 1 }, 1.0); stop(); stop = play([{ midi: [50, 57, 62, 66], q: 4 }], 60, { gain: 0.32, ring: 1.6 }); });   // zero, and a D major chord
        later(200 + 3 * 900 + 2500, () => tw.to(S, { note: 1 }, 0.6, ease.linear));
      }
    },
    leave() { timers = []; stop(); loop.stop(); },
    replay() { this.enter(0); },
    mute() { stop(); },
  };
}
