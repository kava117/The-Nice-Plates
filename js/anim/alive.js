/* The same page, alive (slide 5). The photo docks into the real practice page of the app, a yellow line
   reads it, and from then on everything on screen is the app itself: screens captured from the running
   site (assets/real/app; how each was made is in facts.md). The camera moves over them and a pointer
   does what a person would do.
     arrival  the page docks into the window and is read
     press 1  Listen: the piano plays bars 1 to 4 and the app's cursor follows
     press 2  + Passage, a drag across bars 5 to 8, three goes marked Yes: the app offers 90 bpm
     press 3  Auto-mark: the piano plays the passage with one wrong note; the app names the bar
     press 4  the coach
   Yellow means one thing: what the app reads or hears (the reading line, and the notes it heard). */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, MUTED, SOFT, ACCENT, kicker, ft, zone, rgba, sm, icon } from './util.js';
import { paperTex, play, sound, PAGE0, SHOT, bend, drawPage, rrect } from './tnp.js';
import { DATA, pic, ok, loaded, windowBar, pointer, put } from './real.js';
import { sfx } from './sfx.js';

const A = DATA.app, VW = A.vw, VH = A.vh;
const BASE = 1.1, BAR = 36;                                    // stage pixels per page pixel in the wide shot; the window's bar
const C = { x: W / 2, y: 132 + (VH * BASE) / 2 };              // where the middle of the page sits
const SHOTS = {                                                // the camera: zoom, and the page point at the middle of the stage
  wide: { z: 1, cx: VW / 2, cy: VH / 2 },
  listen: { z: 1.2, cx: 664, cy: 398 },
  passage: { z: 1.42, cx: 666, cy: 464 },
  coach: { z: 1.38, cx: 648, cy: 420 },
};
const BPM = 100, SPQ = 60 / BPM;
const NAME = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const mid = r => ({ x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 });
const barsOf = (g, a, b) => g.notes.filter(n => n[0] >= a && n[0] <= b).map(n => ({ bar: n[0], midi: n[1], q: n[2] * 4, x: n[3], y: n[4], top: g.staff[n[0] - 1][0] }));
const N14 = barsOf(A.p0, 1, 4), N58 = barsOf(A.p1, 5, 8);
const SLIP = N58.findIndex(n => n.bar === 6) + 2;              // the third note of bar 6: the piano plays G sharp where F sharp is written
const HEARD = N58.map((n, i) => ({ ...n, midi: n.midi + (i === SLIP ? 2 : 0) }));
const FILES = ['app/p0.png', 'app/p1.png', 'app/coach.png', ...Object.values(A.patches).flat().map(p => 'app/' + p.f)];
const P2 = ['p2-1', 'p2-2', 'p2-3'];
const COACH_BG = '#faf3e1', ANS = [166, 380];                  // the coach's answer sits between these page heights

export default function alive(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  let paper = null, have = false, cur = 0, entered = false;
  const S = {
    in: 0, P: { ...PAGE0 }, win: 0, dock: 0, conv: 0,
    cam: { ...SHOTS.wide },
    p1: 0, k: [0, 0, 0], rd: 0, vd: 0,                              // which captured state shows
    ptr: { x: 1180, y: 900, a: 0, down: 0 }, press: 0, pr: [0, 0, 0, 0],
    curA: 0, curX: 0, curY: 0, sel: 0, loop: -1,
    pill: 0, heard: 0, ring: 0,
    coach: 0, think: 0, ans: 0, lo: null,
  };
  const tw = new Tweens();
  let T = 0, timers = [], stopSound = () => {}, hear = null;        // hear: { t0, list, gen } while the piano plays
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  Promise.all([paperTex(), loaded(FILES)]).then(([tex]) => { paper = tex; have = true; if (entered) begin(cur); });

  /* ---- the camera ---- */
  const k = () => BASE * S.cam.z;
  const toStage = (x, y) => ({ x: C.x + (x - S.cam.cx) * k(), y: C.y + (y - S.cam.cy) * k() });
  const shotTo = (name, dur = 1.1) => tw.to(S.cam, SHOTS[name], dur, ease.cubicInOut);

  /* ---- the photo, docking onto the sheet in the window ---- */
  const CARD = A.p0.score;                                           // the sheet's box on the page
  function docked() {
    const w = CARD[2] * BASE, x = C.x - (VW / 2) * BASE + CARD[0] * BASE, y = 132 + CARD[1] * BASE, h = paper.h * (w / paper.w);
    return { tilt: 0, rot: 0, curl: 0, scale: w / SHOT.w, cx: x + w / 2, cy: y + h / 2, a: 1, x, y, w, h };
  }

  /* ---- the app ---- */
  function patch(name, a) {
    if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a;
    A.patches[name].forEach(p => { const im = pic('app/' + p.f); if (ok(im)) ctx.drawImage(im, p.r[0], p.r[1], p.r[2], p.r[3]); });
    ctx.restore();
  }
  function app() {
    if (S.win <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= S.win;
    ctx.translate(C.x, C.y + (1 - S.win) * 26); ctx.scale(k(), k()); ctx.translate(-S.cam.cx, -S.cam.cy);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
    put(ctx, pic('app/p0.png'), 0, 0, VW, VH);
    if (S.p1 > 0.003) { ctx.save(); ctx.globalAlpha *= S.p1; put(ctx, pic('app/p1.png'), 0, 0, VW, VH); ctx.restore(); }
    P2.forEach((n, i) => patch(n, S.k[i]));
    patch('p3-ready', S.rd); patch('p3', S.vd);
    selection(); cursor(); heardDots();
    if (S.press > 0.003) { const r = S.pr; ctx.fillStyle = `rgba(20,40,26,${0.2 * S.press})`; rrect(ctx, r[0], r[1], r[2], r[3], 8); ctx.fill(); }
    coach();
    ctx.restore();
    windowBar(ctx, 0, 0, VW, VH, { bar: BAR / BASE, r: 9, lw: 1.5 / k() });
    ctx.restore();
    const a = toStage(0, 0); zone(ctx, a.x, a.y, VW * k(), VH * k(), 'app');
  }
  function cursor() {                                               // the app's own cursor: a soft green bar on the note that is sounding
    if (S.curA <= 0.003) return;
    const g = ctx.createLinearGradient(S.curX - 19.5, 0, S.curX + 19.5, 0);
    g.addColorStop(0, 'rgba(51,224,47,0.12)'); g.addColorStop(0.5, 'rgba(51,224,47,0.62)'); g.addColorStop(1, 'rgba(51,224,47,0.12)');
    ctx.save(); ctx.globalAlpha *= S.curA; ctx.fillStyle = g; ctx.fillRect(S.curX - 19.5, S.curY, 39, 52); ctx.restore();
  }
  function selection() {                                            // the drag across bars 5 to 8, before the app answers
    if (S.sel <= 0.003 || S.p1 > 0.98) return;
    const b5 = A.p1.bars[4], b8 = A.p1.bars[7], top = A.p1.staff[4][0], x0 = b5[0], x1 = lerp(b5[0] + 46, b8[0] + b8[2], ease.cubicInOut(clamp(S.sel, 0, 1)));
    ctx.save(); ctx.globalAlpha *= 1 - S.p1;
    rrect(ctx, x0, top - 21, x1 - x0, 92.5, 6); ctx.fillStyle = 'rgba(47,93,62,0.14)'; ctx.fill(); ctx.strokeStyle = 'rgba(47,93,62,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  function heardDots() {                                            // each note the app heard, where it heard it
    if (S.pill <= 0.003 || S.heard <= 0) return;
    ctx.save(); ctx.globalAlpha *= S.pill;
    HEARD.forEach((n, i) => {
      if (i >= S.heard) return;
      const y = n.y - (i === SLIP ? 6.5 : 0);                         // G sharp sits one step above the written F sharp
      ctx.beginPath(); ctx.arc(n.x, y, 5, 0, 7); ctx.fillStyle = ACCENT; ctx.fill(); ctx.strokeStyle = '#0a0a0b'; ctx.lineWidth = 1.5; ctx.stroke();
      if (i === SLIP && S.ring > 0.003) { ctx.beginPath(); ctx.arc(n.x, y, 9 + 9 * (1 - S.ring), 0, 7); ctx.strokeStyle = `rgba(10,10,11,${S.ring})`; ctx.lineWidth = 2; ctx.stroke(); }
    });
    ctx.restore();
  }
  function coach() {
    if (S.coach <= 0.003) return;
    const r = A.coach, x = r[0] + (1 - ease.expoOut(S.coach)) * (r[2] + 20);
    ctx.save(); ctx.beginPath(); ctx.rect(r[0] - 20, r[1], r[2] + 20, r[3]); ctx.clip();
    ctx.fillStyle = 'rgba(20,20,16,0.10)'; ctx.fillRect(x - 14, r[1], 14, r[3]);
    put(ctx, pic('app/coach.png'), x, r[1], r[2], r[3]);
    if (S.ans < 0.999) {                                              // the answer arrives a line at a time
      const y = lerp(ANS[0], ANS[1], S.ans);
      ctx.fillStyle = COACH_BG; ctx.fillRect(x + 6, y, r[2] - 6, ANS[1] - y);
      if (S.think > 0.003 && S.ans <= 0.003) for (let i = 0; i < 3; i++) {
        const f = 0.35 + 0.65 * Math.max(0, Math.sin(T * 5.2 - i * 0.9));
        ctx.beginPath(); ctx.arc(x + 30 + i * 16, ANS[0] + 20, 4.2, 0, 7); ctx.fillStyle = `rgba(47,93,62,${f * S.think})`; ctx.fill();
      }
    }
    ctx.restore();
  }
  /* what the app is hearing: the notes, named as they come */
  function pill() {
    if (S.pill <= 0.003) return;
    const w = 1010, h = 70, x = (W - w) / 2, y = 30 + (1 - S.pill) * -18;
    ctx.save(); ctx.globalAlpha *= S.pill;
    rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(10,10,11,0.94)'; ctx.fill(); ctx.strokeStyle = rgba(INK, 0.28); ctx.lineWidth = 1.2; ctx.stroke();
    icon(ctx, 'microphone', x + 44, y + h / 2, 38, ACCENT);
    ctx.font = '500 29px "JetBrains Mono"'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    let px = x + 108;
    HEARD.forEach((n, i) => {
      if (i && n.bar !== HEARD[i - 1].bar) { ctx.fillStyle = rgba(INK, 0.22); ctx.fillRect(px - 2, y + 22, 1.5, h - 44); px += 20; }
      if (i < S.heard) {
        ctx.fillStyle = ACCENT; ctx.fillText(NAME[n.midi % 12], px + 21, y + h / 2 + 1);   // an overlay on the app, like the pointer: not part of the page's layout
        if (i === SLIP && S.ring > 0.003) { ctx.fillStyle = rgba(ACCENT, S.ring); ctx.fillRect(px + 3, y + h - 15, 36, 3); }
      }
      px += 54;
    });
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    if (hear) {                                                      // follow the piano
      const t = T - hear.t0; let acc = 0, i = 0;
      for (; i < hear.list.length; i++) { if (t < acc + hear.list[i].q * SPQ) break; acc += hear.list[i].q * SPQ; }
      if (hear.cursor) { const n = hear.list[Math.min(i, hear.list.length - 1)]; S.curX += (n.x - S.curX) * (1 - Math.exp(-26 * dt)); S.curY = n.top; }
      if (hear.heard) S.heard = Math.min(hear.list.length, t < 0 ? 0 : i + 1);
      if (i >= hear.list.length && t > acc + 0.35) { const done = hear.done; hear = null; done && done(); }
    }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    if (!have) return;
    app();
    if (paper && S.P.a > 0.003 && S.conv < 1) {                      // the photo, until the line has read all of it
      const B = bend(paper, S.P), d = docked(), yw = lerp(d.y, 1012, S.conv);
      ctx.save(); ctx.globalAlpha *= S.in;
      if (S.dock > 0.6) { const f = sm(0.6, 1, S.dock); ctx.beginPath(); ctx.rect(0, S.conv > 0 ? yw : 0, W, lerp(H + 200, 1012, f) - (S.conv > 0 ? yw : 0)); ctx.clip(); }
      drawPage(ctx, paper, B, S.P);
      ctx.restore();
      if (S.conv > 0) {                                              // the line that reads it
        ctx.save(); ctx.fillStyle = 'rgba(10,10,11,0.72)'; ctx.fillRect(d.x, yw - 5, d.w, 10); ctx.fillStyle = ACCENT; ctx.fillRect(d.x, yw - 2, d.w, 4);
        const gl = ctx.createLinearGradient(0, yw - 70, 0, yw); gl.addColorStop(0, rgba(ACCENT, 0)); gl.addColorStop(1, rgba(ACCENT, 0.22)); ctx.fillStyle = gl; ctx.fillRect(d.x, yw - 70, d.w, 66);
        ctx.restore();
      }
    }
    kicker(ctx, 'The same page', S.in * (1 - S.win));
    pill();
    if (S.ptr.a > 0.003) { const p = toStage(S.ptr.x, S.ptr.y); pointer(ctx, p.x, p.y, S.ptr.a * S.win, S.ptr.down); }
  }
  const loop = new Loop(draw);

  /* ---- the pointer ---- */
  const move = (to, dur = 0.75) => { tw.to(S.ptr, { a: 1 }, 0.25, ease.linear); tw.to(S.ptr, { x: to.x, y: to.y }, dur, ease.cubicInOut); };
  function click(rect) {
    sfx.click(); S.ptr.down = 0; tw.to(S.ptr, { down: 1 }, 0.4, ease.linear, () => { S.ptr.down = 0; });
    if (rect) { S.pr = rect; S.press = 1; tw.to(S, { press: 0 }, 0.4, ease.linear); }
  }
  function listen(list, o = {}) {
    stopSound(); hear = { t0: T + 0.05, list, ...o };
    if (o.cursor) { S.curX = list[0].x; S.curY = list[0].top; tw.to(S, { curA: 1 }, 0.2, ease.linear); }
    stopSound = play(list, BPM);
  }

  function set(n) {                                                 // lay the slide out at rest on step n
    tw.clear(); timers = []; stopSound(); hear = null;
    const d = paper ? docked() : null;
    Object.assign(S, { lo: null, in: 1, win: 1, dock: 1, conv: 1, p1: n >= 2 ? 1 : 0, rd: 0, vd: n >= 3 ? 1 : 0, press: 0, curA: 0, sel: 0, loop: -1, pill: 0, heard: 0, ring: 0, coach: n >= 4 ? 1 : 0, think: 0, ans: n >= 4 ? 1 : 0 });
    S.k = [0, 0, n >= 2 ? 1 : 0]; S.P = { ...(d || PAGE0), a: 0 }; S.ptr = { x: 1180, y: 900, a: 0, down: 0 };
    S.cam = { ...SHOTS[n >= 4 ? 'coach' : n >= 2 ? 'passage' : n >= 1 ? 'listen' : 'wide'] };
  }
  function arrive() {                                               // the photo docks into the app and is read
    if (!paper) return;
    Object.assign(S, { in: 0, win: 0, dock: 0, conv: 0, P: { ...PAGE0 } });
    tw.to(S, { in: 1 }, 0.7, ease.linear);
    later(1100, () => {
      const d = docked(); tw.to(S.P, { tilt: 0, rot: 0, curl: 0, scale: d.scale, cx: d.cx, cy: d.cy }, 1.3, ease.cubicInOut); tw.to(S, { dock: 1 }, 1.3, ease.cubicInOut);
      later(250, () => tw.to(S, { win: 1 }, 0.9, ease.cubicInOut));
      sfx.sweep(1.1, 0.5);
    });
    later(2650, () => { S.conv = 0.0001; tw.to(S, { conv: 1 }, 1.7, ease.cubicInOut); sfx.sweep(1.7, 0.9); });
    later(4400, () => { S.P.a = 0; sfx.note(81, 0.5, 0.7); });
  }
  function forward(n) {
    if (n === 1) {                                                  // Listen
      shotTo('listen'); const r = A.p0.els.play;
      later(350, () => move(mid(r), 0.8));
      later(1250, () => click(r));
      later(1500, () => listen(N14, { cursor: true, done: () => tw.to(S, { curA: 0 }, 0.6, ease.linear) }));
      later(2600, () => tw.to(S.ptr, { a: 0 }, 0.5, ease.linear));
    }
    if (n === 2) {                                                  // a passage, and three goes at it
      stopSound(); hear = null; S.curA = 0;
      shotTo('passage');
      const add = A.p0.els['new-passage'], b5 = A.p1.bars[4], b8 = A.p1.bars[7], y = A.p1.staff[4][0] + 26;
      later(250, () => move(mid(add), 0.7));
      later(1000, () => click(add));
      later(1250, () => move({ x: b5[0] + 40, y }, 0.6));
      later(1900, () => { S.ptr.down = 0.001; S.sel = 0.001; tw.to(S, { sel: 1 }, 1.0, ease.linear); tw.to(S.ptr, { x: b8[0] + b8[2] - 24 }, 1.0, ease.cubicInOut); sfx.tick(0.8); });
      later(3000, () => { sfx.tick(0.8); tw.to(S, { p1: 1 }, 0.3, ease.linear); });
      const yes1 = A.p1.els['rep-yes'], yes = A.p2.els['rep-yes'];
      later(3300, () => move(mid(yes1), 0.6));
      [0, 1, 2].forEach(i => {
        const t0 = 3500 + i * 1750;
        later(t0, () => { S.loop = i; S.curX = N58[0].x; S.curY = N58[0].top; S.curA = 1; const o = { v: 0 }; tw.to(o, { v: 1 }, 1.2, ease.linear); hear = null; S.lo = o; });
        later(t0 + 1250, () => { S.curA = 0; S.lo = null; click(i ? yes : yes1); tw.to(S.k, { [i]: 1 }, 0.16, ease.linear); sfx.note([74, 76, 81][i], 0.7, 0.5); if (!i) tw.to(S.ptr, { y: mid(yes).y }, 0.3, ease.cubicInOut); });
      });
      later(3500 + 3 * 1750 + 400, () => tw.to(S.ptr, { a: 0 }, 0.5, ease.linear));
    }
    if (n === 3) {                                                  // Auto-mark hears a go with one wrong note
      const r = A.p2.els.listen;
      S.ptr.x = 560; S.ptr.y = 330; move(mid(r), 0.7);
      later(800, () => { click(r); tw.to(S, { rd: 1 }, 0.2, ease.linear); });
      later(1300, () => { tw.to(S, { pill: 1 }, 0.5); tw.to(S.ptr, { a: 0 }, 0.4, ease.linear); });
      later(1900, () => listen(HEARD, { heard: true, done: () => {
        later(700, () => { tw.to(S, { vd: 1 }, 0.3, ease.linear); tw.to(S, { ring: 1 }, 0.6); sfx.no(); });
        later(3000, () => tw.to(S, { pill: 0 }, 0.6, ease.linear));
      } }));
      later(1900 + (HEARD.slice(0, SLIP).reduce((a, m) => a + m.q, 0)) * SPQ * 1000 + 120, () => { S.ring = 0.0001; tw.to(S, { ring: 0.55 }, 0.4); });
    }
    if (n === 4) {                                                  // the coach
      stopSound(); hear = null; tw.to(S, { pill: 0 }, 0.3, ease.linear);
      shotTo('coach'); const r = A.p3.els['coach-toggle'];
      S.ptr.x = 700; S.ptr.y = 300; later(200, () => move(mid(r), 0.7));
      later(1000, () => { click(r); tw.to(S, { coach: 1 }, 0.7, ease.linear); sfx.sweep(0.35, 0.5); });
      later(1700, () => { tw.to(S, { think: 1 }, 0.3, ease.linear); tw.to(S.ptr, { a: 0 }, 0.5, ease.linear); });
      later(3000, () => tw.to(S, { ans: 1 }, 1.5, ease.cubicInOut));
    }
  }
  /* the loop over bars 5 to 8 runs on its own little clock (S.lo.v), not the piano's */
  const drawLoop = () => { if (S.lo) { const tot = N58.reduce((a, m) => a + m.q, 0), at = S.lo.v * tot; let acc = 0, i = 0; for (; i < N58.length - 1; i++) { if (at < acc + N58[i].q) break; acc += N58[i].q; } S.curX += (N58[i].x - S.curX) * 0.5; S.curY = N58[i].top; } };
  const drawAll = dt => { drawLoop(); draw(dt); };
  loop.fn = drawAll;

  function begin(step) { set(step); if (step === 0) arrive(); }
  return {
    enter(step) { resize(); cur = step; entered = true; play([], BPM); if (have) begin(step); loop.start(); },
    step(n, dir) { cur = n; if (!have) return; if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; stopSound(); hear = null; entered = false; loop.stop(); },
    replay() { if (!have) return; if (cur === 1) { set(1); listen(N14, { cursor: true, done: () => tw.to(S, { curA: 0 }, 0.6, ease.linear) }); } else if (cur === 3) { set(2); forward(3); } else { set(cur); if (cur === 0) arrive(); } },
    mute() { stopSound(); hear = null; },
  };
}
