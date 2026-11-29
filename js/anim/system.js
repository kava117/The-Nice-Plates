/* How it fits together (slide 6): the whole system on one page, and two trips through it.
     arrival  the five parts and the wires between them; homr is asleep (0 replicas, like the real box)
     press 1  an upload: the photo goes browser -> Flask -> homr, the notes come back, Postgres keeps
              them, the browser draws the score; then the dashed path, Claude, for a page homr can't read
     press 2  practice: the listening stays in the browser; a rep goes to Postgres; a question goes to
              Claude through Flask and the answer comes back
   The pictures are real: the app's screens, the Azure portal's own header for the box, lines 6 to 10 of
   render.yaml. The paths on the wires are the app's real routes. Yellow is what the app reads or hears. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, STONE, ACCENT, DISPLAY, kicker, ft, zone, rgba, sm, icon, photo, ready } from './util.js';
import { rrect } from './tnp.js';
import { DATA, pic, ok, loaded, windowBar, put } from './real.js';
import { sfx } from './sfx.js';

const A = DATA.app;
const B = { x: 140, y: 330, w: 600, h: 375 };                   // the browser window's picture
const F = { x: 890, y: 477, w: 340, h: 80 };                    // Flask: lines 7 to 9 of render.yaml
const RX = 1400, RW = 380;                                       // the three services Flask talks to
const HM = { x: RX, y: 250, w: RW, h: 88 };                     // homr: the Azure portal's header for the box
const CL = { x: RX, y: 520, w: RW, h: 60 };
const PG = { x: RX, y: 760, w: RW, h: 128 };
const TABLES = [['Users', 'Pieces'], ['Sections', 'Section_Reps'], ['Sessions', 'Recordings']];
const mid = n => ({ l: { x: n.x, y: n.y + n.h / 2 }, r: { x: n.x + n.w, y: n.y + n.h / 2 } });
const WIRE = {                                                    // cubic curves, drawn left to right
  bf: [mid(B).r, { x: 800, y: mid(B).r.y }, { x: 830, y: mid(F).l.y }, mid(F).l],
  fh: [mid(F).r, { x: 1330, y: mid(F).r.y }, { x: 1300, y: mid(HM).l.y }, mid(HM).l],
  fc: [mid(F).r, { x: 1300, y: mid(F).r.y }, { x: 1330, y: mid(CL).l.y }, mid(CL).l],
  fp: [mid(F).r, { x: 1330, y: mid(F).r.y }, { x: 1300, y: mid(PG).l.y }, mid(PG).l],
};
const at = (w, t) => { const [a, b, c, d] = WIRE[w], u = 1 - t; return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y }; };
const TUNE = [66, 66, 67, 69, 69, 67, 66, 64, 62, 62, 64, 66, 66, 64, 64];   // Ode to Joy: every hop plays the next note
const FILES = ['app/library.png', 'app/p0.png', 'app/p1.png', 'app/coach.png', 'azure/name.png', 'gh/yaml-service.png', ...A.patches.p3.map(p => 'app/' + p.f)];

export default function system(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const sheet = photo('sheet-ode-to-joy.jpg', 'assets/img/');
  let have = false, shots = null, cur = 0, entered = false, hop = 0;
  const S = {
    in: 0, node: [0, 0, 0, 0, 0], wire: 0,
    scr: 0,                                                          // which screen the browser shows: 0 library, 1 the score, 2 the passage, 3 the coach
    awake: 0, scan: 0, read: 0, saved: 0, reps: 0, fall: 0, mic: 0,
    hot: { bf: 0, fh: 0, fc: 0, fp: 0 }, lit: { f: 0, h: 0, c: 0, p: 0, b: 0 },
    pk: { a: 0, w: 'bf', t: 0, kind: 'photo' }, cap: { a: 0, s: '', w: 'bf' },
  };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  loaded(FILES).then(() => {
    // the practice page as it looked after Auto-mark, and with the coach open, put together once from the captured pieces
    const mk = coach => { const c = document.createElement('canvas'); c.width = A.vw; c.height = A.vh; const g = c.getContext('2d');
      put(g, pic('app/p1.png'), 0, 0, A.vw, A.vh); A.patches.p3.forEach(p => put(g, pic('app/' + p.f), p.r[0], p.r[1], p.r[2], p.r[3]));
      if (coach) put(g, pic('app/coach.png'), A.coach[0], A.coach[1], A.coach[2], A.coach[3]); return c; };
    shots = [pic('app/library.png'), pic('app/p0.png'), mk(false), mk(true)];
    have = true; if (entered) begin(cur);
  });

  /* ---- the parts ---- */
  function name(n, title, sub, a, x = n.x, y = n.y + n.h + 46) {
    ctx.save(); ctx.globalAlpha *= a; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `500 40px ${DISPLAY}`; ctx.letterSpacing = '-0.01em'; ctx.fillStyle = INK; ft(ctx, title, x, y); ctx.letterSpacing = '0px';
    ctx.font = '400 24px Geist'; ctx.fillStyle = MUTED; ft(ctx, sub, x, y + 36);
    ctx.restore();
  }
  function frame(n, lit, a) {
    ctx.save(); ctx.globalAlpha *= a; rrect(ctx, n.x + 0.5, n.y + 0.5, n.w - 1, n.h - 1, 8);
    ctx.strokeStyle = rgba(INK, 0.28 + 0.62 * lit); ctx.lineWidth = 1 + lit; ctx.stroke(); ctx.restore();
  }
  function browser() {
    const a = S.node[0]; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 14);
    const i = Math.min(shots.length - 1, Math.floor(S.scr)), f = S.scr - i;
    const good = im => im && (im.getContext || ok(im));
    if (good(shots[i])) ctx.drawImage(shots[i], B.x, B.y, B.w, B.h);
    if (f > 0.003 && good(shots[i + 1])) { ctx.save(); ctx.globalAlpha *= f; ctx.drawImage(shots[i + 1], B.x, B.y, B.w, B.h); ctx.restore(); }
    windowBar(ctx, B.x, B.y, B.w, B.h, { bar: 28, r: 8 });
    zone(ctx, B.x, B.y - 28, B.w, B.h + 28, 'browser');
    if (S.mic > 0.003) {                                             // sound arriving at the laptop, and staying there
      ctx.save(); ctx.globalAlpha *= S.mic; ctx.strokeStyle = ACCENT; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const ph = (T * 0.9 + k / 3) % 1; ctx.globalAlpha = S.mic * a * (1 - ph) * 0.95; ctx.beginPath(); ctx.arc(B.x - 96 + ph * 70, B.y + B.h / 2, 26 + ph * 64, -0.62, 0.62); ctx.stroke(); }
      ctx.restore(); icon(ctx, 'microphone', B.x - 96, B.y + B.h / 2, 46, ACCENT, S.mic);
    }
    ctx.restore();
    name(B, 'Your browser', 'draws the score, plays it, listens', a);
  }
  function flask() {
    const a = S.node[1]; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a; put(ctx, pic('gh/yaml-service.png'), F.x, F.y, F.w, F.h); ctx.restore();
    zone(ctx, F.x, F.y, F.w, F.h, 'flask'); frame(F, S.lit.f, a);
    name(F, 'Flask', 'Render, free tier, 512 MB', a);
  }
  function homr() {
    const a = S.node[2]; if (a <= 0.003) return;
    const up = S.awake;
    ctx.save(); ctx.globalAlpha *= a * lerp(0.42, 1, up); put(ctx, pic('azure/name.png'), HM.x, HM.y, HM.w, HM.h); ctx.restore();
    zone(ctx, HM.x, HM.y, HM.w, HM.h, 'homr'); frame(HM, S.lit.h, a);
    if (S.read > 0.003 && ready(sheet)) {                              // the page it was handed, and the line that reads it
      const w = 122, h = HM.h, x = HM.x + HM.w - w;
      ctx.save(); ctx.globalAlpha *= S.read * a; ctx.drawImage(sheet, x, HM.y, w, h);
      if (S.scan > 0 && S.scan < 1) { const sx = x + w * S.scan; ctx.fillStyle = 'rgba(10,10,11,0.6)'; ctx.fillRect(sx - 4, HM.y, 8, h); ctx.fillStyle = ACCENT; ctx.fillRect(sx - 1.5, HM.y, 3, h); ctx.fillStyle = rgba(ACCENT, 0.2); ctx.fillRect(x, HM.y, w * S.scan, h); }
      ctx.restore();
    }
    name(HM, 'homr', 'reads the photo. Azure, 4 GB', a);
    ctx.save(); ctx.globalAlpha *= a; ctx.font = '400 20px "JetBrains Mono"'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';   // the box's real replica count: 0 asleep, 1 awake
    ctx.fillStyle = up > 0.5 ? INK : MUTED; ft(ctx, up > 0.5 ? 'awake, 1 replica' : 'asleep, 0 replicas', HM.x + HM.w, HM.y - 14);
    ctx.restore();
  }
  function claude() {
    const a = S.node[3]; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = STONE; rrect(ctx, CL.x, CL.y, CL.w, CL.h, 8); ctx.fill();
    ctx.font = '400 22px "JetBrains Mono"'; ctx.fillStyle = CHAR; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'claude-haiku-5-5', CL.x + 22, CL.y + CL.h / 2 + 1, { on: 'claude' });
    ctx.restore(); zone(ctx, CL.x, CL.y, CL.w, CL.h, 'claude'); frame(CL, S.lit.c, a);
    name(CL, 'Claude', 'the backup reader, and the coach', a);
  }
  function postgres() {
    const a = S.node[4]; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = STONE; rrect(ctx, PG.x, PG.y, PG.w, PG.h, 8); ctx.fill();
    ctx.font = '400 22px "JetBrains Mono"'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    TABLES.forEach((row, r) => row.forEach((t, c) => {
      const hit = (t === 'Pieces' ? S.saved : t === 'Section_Reps' ? S.reps : 0), x = PG.x + 24 + c * 168, y = PG.y + 30 + r * 34;
      ctx.fillStyle = hit > 0.003 ? INK : CHAR; ft(ctx, t, x, y, { on: 'postgres' });
      if (hit > 0.003) { ctx.fillStyle = rgba(INK, hit); ctx.fillRect(x, y + 14, ctx.measureText(t).width * hit, 2); }
    }));
    ctx.restore(); zone(ctx, PG.x, PG.y, PG.w, PG.h, 'postgres'); frame(PG, S.lit.p, a);
    name(PG, 'Postgres', 'Neon. Every piece and every rep', a);
  }

  /* ---- the wires, and what travels on them ---- */
  function wires() {
    if (S.wire <= 0.003) return;
    Object.keys(WIRE).forEach(w => {
      const [a, b, c, d] = WIRE[w], hot = S.hot[w];
      ctx.save(); ctx.beginPath(); ctx.moveTo(a.x, a.y);
      const n = 40, upto = Math.round(n * S.wire);
      for (let i = 1; i <= upto; i++) { const p = at(w, i / n); ctx.lineTo(p.x, p.y); }
      if (w === 'fc') ctx.setLineDash([9, 9]);                        // the path taken only when homr can't read a page
      ctx.strokeStyle = rgba(INK, 0.3 + 0.65 * hot); ctx.lineWidth = 2 + 1.6 * hot; ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
      if (S.wire > 0.98) for (let i = 0; i < 3; i++) {                // a slow drift along every wire, so the page is never still
        const ph = (T * 0.11 + i / 3 + (w.charCodeAt(1) % 7) / 7) % 1, p = at(w, ph);
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fillStyle = rgba(INK, 0.5 * Math.sin(Math.PI * ph)); ctx.fill();
      }
      ctx.restore();
    });
  }
  function packet() {
    const p = S.pk; if (p.a <= 0.003) return;
    const q = at(p.w, p.t);
    ctx.save(); ctx.globalAlpha *= p.a; ctx.translate(q.x, q.y);
    if (p.kind === 'photo' && ready(sheet)) { ctx.drawImage(sheet, -46, -33, 92, 66); ctx.strokeStyle = ACCENT; ctx.lineWidth = 3; ctx.strokeRect(-46, -33, 92, 66); }
    else {
      const s = p.kind; ctx.font = '500 22px "JetBrains Mono"'; const w = ctx.measureText(s).width + 32;
      rrect(ctx, -w / 2, -21, w, 42, 21); ctx.fillStyle = INK; ctx.fill();
      ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 1);
    }
    ctx.restore();
  }
  function caption() {                                              // the request Flask is answering, in the app's own route names
    const c = S.cap; if (c.a <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= c.a; ctx.font = '400 24px "JetBrains Mono"'; ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ft(ctx, c.s, F.x + F.w / 2, F.y - 40 + (1 - c.a) * 8);
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'How it fits together', S.in);
    if (!have) return;
    wires(); browser(); flask(); homr(); claude(); postgres(); caption(); packet();
  }
  const loop = new Loop(draw);

  /* one hop: something travels a wire; rev means right to left. The wire lights, and the next note of the tune sounds. */
  function send(w, rev, kind, dur = 0.8, say = null) {
    S.pk = { a: 0, w, t: rev ? 1 : 0, kind }; tw.to(S.pk, { a: 1 }, 0.15, ease.linear); tw.to(S.pk, { t: rev ? 0 : 1 }, dur, ease.cubicInOut);
    S.hot[w] = 1; later(dur * 1000 + 500, () => tw.to(S.hot, { [w]: 0 }, 0.9, ease.linear));
    later(dur * 1000 - 60, () => tw.to(S.pk, { a: 0 }, 0.15, ease.linear));
    if (say) { S.cap = { a: 0, s: say, w }; tw.to(S.cap, { a: 1 }, 0.25, ease.linear); later(dur * 1000 + 900, () => { if (S.cap.s === say) tw.to(S.cap, { a: 0 }, 0.4, ease.linear); }); }
    sfx.note(TUNE[hop++ % TUNE.length], 0.75, 0.45);
  }
  const glow = (k, ms = 900) => { S.lit[k] = 1; later(ms, () => tw.to(S.lit, { [k]: 0 }, 0.8, ease.linear)); };

  function set(n) {
    tw.clear(); timers = []; hop = 0;
    Object.assign(S, { in: 1, wire: 1, scr: n >= 2 ? 3 : n >= 1 ? 1 : 0, awake: 0, scan: 0, read: 0, saved: n >= 1 ? 1 : 0, reps: n >= 2 ? 1 : 0, fall: 0, mic: 0 });
    S.node = [1, 1, 1, 1, 1]; S.hot = { bf: 0, fh: 0, fc: 0, fp: 0 }; S.lit = { f: 0, h: 0, c: 0, p: 0, b: 0 }; S.pk.a = 0; S.cap.a = 0;
  }
  function arrive() {
    Object.assign(S, { in: 0, wire: 0 }); S.node = [0, 0, 0, 0, 0];
    tw.to(S, { in: 1 }, 0.6, ease.linear);
    [0, 1, 2, 3, 4].forEach(i => later(150 + i * 170, () => tw.to(S.node, { [i]: 1 }, 0.7)));
    later(900, () => tw.to(S, { wire: 1 }, 1.1, ease.cubicInOut));
  }
  function forward(n) {
    if (n === 1) {                                                  // an upload, start to finish
      hop = 0;
      send('bf', false, 'photo', 0.9, 'POST /api/pieces');
      later(950, () => { glow('f'); send('fh', false, 'photo', 0.9, 'POST /read'); });
      later(1900, () => { tw.to(S, { awake: 1 }, 0.5, ease.linear); tw.to(S, { read: 1 }, 0.3, ease.linear); glow('h', 2300); });
      later(2400, () => { S.scan = 0.001; tw.to(S, { scan: 1 }, 1.2, ease.linear); sfx.sweep(1.2, 0.8); });
      later(3750, () => { tw.to(S, { read: 0 }, 0.4, ease.linear); send('fh', true, 'MusicXML', 0.8); });
      later(4600, () => { glow('f'); send('fp', false, 'MusicXML', 0.8); });
      later(5450, () => { glow('p'); tw.to(S, { saved: 1 }, 0.5, ease.linear); send('bf', true, 'MusicXML', 0.8, 'GET /api/pieces/8/musicxml'); });
      later(6300, () => { tw.to(S, { scr: 1 }, 0.6, ease.linear); tw.to(S, { awake: 0 }, 1.6, ease.linear); });
      later(7300, () => { S.cap = { a: 0, s: 'when homr can’t read a page', w: 'fc' }; tw.to(S.cap, { a: 1 }, 0.3, ease.linear); S.hot.fc = 1; glow('c', 1300); sfx.note(TUNE[hop++ % TUNE.length], 0.5, 0.45);
        later(1700, () => { tw.to(S.hot, { fc: 0 }, 0.9, ease.linear); tw.to(S.cap, { a: 0 }, 0.5, ease.linear); }); });
    }
    if (n === 2) {                                                  // practice
      hop = 7;
      tw.to(S, { scr: 2 }, 0.6, ease.linear); tw.to(S, { mic: 1 }, 0.4, ease.linear);
      later(2000, () => { tw.to(S, { mic: 0 }, 0.6, ease.linear); send('bf', false, 'a rep', 0.8, 'POST /api/sections/1/reps'); });
      later(2850, () => { glow('f'); send('fp', false, 'a rep', 0.8); });
      later(3700, () => { glow('p'); tw.to(S, { reps: 1 }, 0.5, ease.linear); });
      later(4300, () => send('bf', false, '?', 0.7, 'POST /api/coach'));
      later(5050, () => { glow('f'); send('fp', true, 'your record', 0.7); });
      later(5800, () => send('fc', false, 'your record', 0.7));
      later(6550, () => { glow('c', 1100); });
      later(7300, () => send('fc', true, 'one next step', 0.7));
      later(8050, () => { glow('f'); send('bf', true, 'one next step', 0.8); });
      later(8900, () => tw.to(S, { scr: 3 }, 0.6, ease.linear));
    }
  }
  function begin(step) { set(step); if (step === 0) arrive(); }
  return {
    enter(step) { resize(); cur = step; entered = true; if (have) begin(step); loop.start(); },
    step(n, dir) { cur = n; if (!have) return; if (dir < 0) return set(n); forward(n); },
    leave() { timers = []; entered = false; loop.stop(); },
    replay() { if (have) { set(Math.max(0, cur - 1)); if (cur === 0) arrive(); else forward(cur); } },
  };
}
