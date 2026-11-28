/* What broke, and what we did (slide 11). Three scenes, each built on something real from the project.
     arrival  Memory. render.yaml on GitHub, line 18: "homr needs ~1 GB of RAM; the free plan has 512 MB".
              Three squares to scale by area: the free server, homr, the Azure box. Then line 20, and the
              Azure portal's own pages for the box: 4 GB, and a month of it asleep.
     press 1  The database. app.py on GitHub, lines 43 to 46: Render's disk is wiped on deploy.
              A deploy takes the rows; on Neon it takes nothing. The commit that moved it.
     press 2  Merges. The real merge commits of Oct 14 and 15, in a pile; then Nov 11's pull requests, in order.
   Each scene plays its problem, waits, and plays the fix on its own. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, STONE, DISPLAY, kicker, label, ft, zone, rgba, sm, icon } from './util.js';
import { rrect } from './tnp.js';
import { DATA, pic, ok, loaded, put } from './real.js';
import { sfx } from './sfx.js';

const NAMES = ['Memory', 'The database', 'Merges'];
const X0 = 140, WW = 1640;
const Y = DATA.yaml, KY = WW / Y.w;                                  // render.yaml, as wide as the stage allows
const LINE = i => Y.lines[i][1];                                     // a line's top in the picture
const CODE = { y0: LINE(16) - 6, y1: LINE(21) - 1 };                // lines 16 to 20
const AP = DATA.apppy, KA = WW / AP.w;
const G = 962, side = mb => 6.0 * Math.sqrt(mb);                     // the squares stand on this line; area is memory
const SQ = { free: side(512), homr: side(1741), az: side(4096) };
const AZX = 520;
const MERGES = ['6301cf5', '2a8908a', 'fd6a157', 'a75baa1', 'e565f7a', 'dfc413b', 'baab816', '3af8830', 'f7618ef'].filter(s => DATA.crows[s]);
const PILE = [[0, 0, -1.6], [34, 60, 1.2], [-12, 124, -0.6], [46, 184, 2.1], [8, 246, -2.3], [58, 308, 0.9], [-6, 370, -1.1], [38, 430, 1.8], [14, 492, -0.4]];
const NOV11 = Object.entries(DATA.prs).filter(([, p]) => p.at >= '2026-11-11T05:00' && p.at < '2026-11-12T05:00').map(([n]) => +n).sort((a, b) => a - b);   // merged on Nov 11, New York time
const ROWS = ['Users', 'Pieces', 'Sessions'];
const FILES = ['gh/render-yaml.png', 'gh/render-yaml-head.png', 'gh/app-py.png', 'gh/c-c4a7081.png', 'azure/name.png', 'azure/containers.png', 'azure/replicas-chart.png',
  ...MERGES.map(s => `gh/c-${s}.png`), ...NOV11.map(n => `gh/pr-${n}.png`)];

export default function struggles(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  let have = false, cur = 0, entered = false;
  const S = {
    in: 0, sc: 0, a: [0, 0, 0],                                       // which scene, and each scene's strength
    m: { win: 0, hl: 0, at: 18, sq: 0, blk: 0, bx: 0, by: 0, rot: 0, az: 0, into: 0, pg: 0, chart: 0, sleep: 0 },
    d: { win: 0, box: 0, rows: [1, 1, 1], sweep: -1, neon: 0, nrow: [0, 0, 0], link: 0, sweep2: -1, row: 0 },
    g: { l: MERGES.map(() => 0), r: NOV11.map(() => 0), lab: 0, lab2: 0 },
  };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  loaded(FILES).then(() => { have = true; if (entered) begin(cur); });

  function tracker() {
    ctx.save(); ctx.globalAlpha *= S.in; ctx.font = '500 20px Geist'; ctx.letterSpacing = '0.14em'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    let x = 1780;
    for (let i = NAMES.length - 1; i >= 0; i--) {
      const s = NAMES[i].toUpperCase(), on = S.a[i];
      ctx.fillStyle = on > 0.5 ? INK : SOFT; ft(ctx, s, x, 112);
      x -= ctx.measureText(s).width + 44;
    }
    ctx.restore();
  }
  /* a file on GitHub: a bar with its address, then the picture of its lines */
  function file(a, url, y) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = STONE; rrect(ctx, X0, y, WW, 44, 8); ctx.fill(); ctx.fillRect(X0, y + 22, WW, 22);
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(X0 + 24 + i * 19, y + 22, 5, 0, 7); ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, url, X0 + 96, y + 23, { on: 'file' });
    ctx.restore();
  }
  function frameBox(y, h, a) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; rrect(ctx, X0 + 0.5, y + 0.5, WW - 1, h - 1, 8); ctx.stroke(); ctx.restore(); zone(ctx, X0, y, WW, h, 'file'); }

  /* ---- 1: memory ---- */
  function memory(A) {
    const m = S.m; if (A <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= A;
    const y = 150 + (1 - m.win) * 16, hh = Y.head[1] * KY, ch = (CODE.y1 - CODE.y0) * KY;
    if (m.win > 0.003) {
      file(m.win, 'github.com/kava117/The-Nice-Plates/blob/main/render.yaml', y);
      ctx.save(); ctx.globalAlpha *= m.win;
      put(ctx, pic('gh/render-yaml-head.png'), X0, y + 44, WW, hh);
      put(ctx, pic('gh/render-yaml.png'), 0, CODE.y0 * 2, Y.w * 2, (CODE.y1 - CODE.y0) * 2, X0, y + 44 + hh, WW, ch);
      if (m.hl > 0.003) {                                             // every line but one steps back
        const ly = y + 44 + hh + (LINE(m.at) - CODE.y0) * KY, lh = 20 * KY, top = y + 44 + hh;
        ctx.fillStyle = `rgba(10,10,11,${0.62 * m.hl})`; ctx.fillRect(X0, top, WW, ly - top); ctx.fillRect(X0, ly + lh, WW, top + ch - ly - lh);
        ctx.fillStyle = rgba(INK, m.hl); ctx.fillRect(X0, ly, 5, lh);
      }
      ctx.restore();
      frameBox(y, 44 + hh + ch, m.win);
    }
    // the squares: area is memory
    const sq = (x, s, a, name, sub) => {
      if (a <= 0.003) return;
      ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 1.6; ctx.strokeRect(x + 0.5, G - s * ease.expoOut(a) + 0.5, s, s * ease.expoOut(a));
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '500 24px "JetBrains Mono"'; ctx.fillStyle = INK; ft(ctx, name, x, G + 30);
      ctx.font = '400 22px Geist'; ctx.fillStyle = MUTED; ft(ctx, sub, x + ctx.measureText(name).width * 1.12 + 16, G + 31);
      ctx.restore();
    };
    sq(X0, SQ.free, m.sq, '512 MB', 'Render, free');
    sq(AZX, SQ.az, m.az, '4 GB', 'Azure');
    if (m.blk > 0.003) {                                              // homr
      const s = SQ.homr, x0 = X0 + SQ.free + 70, bx = lerp(lerp(x0, X0 + 16, m.bx), AZX + 14, m.into), by = lerp(lerp(G - s, G - SQ.free - s + 4, m.by), G - s - 14, m.into);
      ctx.save(); ctx.globalAlpha *= m.blk * lerp(1, 0.5, m.sleep); ctx.translate(bx + s / 2, by + s); ctx.rotate(m.rot * (1 - m.into)); ctx.translate(-s / 2, -s);
      ctx.fillStyle = INK; ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = PAPER; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = `500 44px ${DISPLAY}`; ft(ctx, 'homr', 22, 58, { on: 'homr' });
      ctx.font = '500 24px "JetBrains Mono"'; ft(ctx, 'up to 1.7 GB', 22, 98, { on: 'homr' });
      if (m.sleep > 0.003) { ctx.globalAlpha *= m.sleep; ctx.font = '400 22px Geist'; ft(ctx, 'asleep until an upload', 22, s - 26, { on: 'homr' }); }
      ctx.restore();
      zone(ctx, bx, by, s, s, 'homr');
    }
    // the Azure portal's own pages for the box
    const px = 1040, pw = 740;
    if (m.pg > 0.003) {                                               // its name as the portal shows it, and the size it was given
      const nh = 58, chh = pw * 236 / 1568;
      ctx.save(); ctx.globalAlpha *= m.pg; ctx.translate((1 - ease.expoOut(m.pg)) * 60, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(px, 500, pw, nh + chh);
      put(ctx, pic('azure/name.png'), 0, 0, 1000, 122, px + 6, 502, 440, 440 * 122 / 1000);
      put(ctx, pic('azure/containers.png'), px, 500 + nh, pw, chh);
      ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, 500.5, pw - 1, nh + chh - 1);
      zone(ctx, px, 500, pw, nh + chh, 'azure');
      ctx.restore();
    }
    if (m.chart > 0.003) {                                            // a month of replica counts: 0, three times 1
      const y0 = 690, hgt = pw * 651 / 1568, w = pw * m.chart;
      ctx.save(); ctx.beginPath(); ctx.rect(px, y0, w, hgt); ctx.clip(); put(ctx, pic('azure/replicas-chart.png'), px, y0, pw, hgt); ctx.restore();
      ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, y0 + 0.5, w - 1, hgt - 1);
      zone(ctx, px, y0, pw, hgt, 'chart');
    }
    if (m.sq > 0.5) { ctx.save(); ctx.globalAlpha *= sm(0.5, 1, m.sq) * (1 - m.pg); ctx.font = '300 20px Geist'; ctx.fillStyle = SOFT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ft(ctx, 'Squares are to scale by area.', 1780, G + 31); ctx.restore(); }
    ctx.restore();
  }

  /* ---- 2: the database ---- */
  function database(A) {
    const d = S.d; if (A <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= A;
    const y = 150 + (1 - d.win) * 16, ch = AP.h * KA;
    if (d.win > 0.003) {
      file(d.win, 'github.com/kava117/The-Nice-Plates/blob/main/app.py', y);
      ctx.save(); ctx.globalAlpha *= d.win; put(ctx, pic('gh/app-py.png'), X0, y + 44, WW, ch); ctx.restore();
      frameBox(y, 44 + ch, d.win);
    }
    const BX = { x: X0, y: 470, w: 620, h: 372 }, NX = { x: 1160, y: 470, w: 620, h: 372 };
    const box = (b, a, title, sub, zn) => {
      if (a <= 0.003) return;
      ctx.save(); ctx.globalAlpha *= a; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 12); ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = `500 38px ${DISPLAY}`; ctx.fillStyle = INK; ft(ctx, title, b.x + 30, b.y + 62, { on: zn });
      ctx.font = '400 22px Geist'; ctx.fillStyle = MUTED; ft(ctx, sub, b.x + 30, b.y + 96, { on: zn });
      ctx.restore();
    };
    const rows = (b, vals, cut) => vals.forEach((v, i) => {
      const ry = b.y + 136 + i * 74, x = b.x + 30, w = b.w - 60;
      ctx.save(); ctx.setLineDash([6, 7]); ctx.strokeStyle = rgba(INK, 0.22); ctx.lineWidth = 1; rrect(ctx, x + 0.5, ry + 0.5, w - 1, 56, 8); ctx.stroke(); ctx.setLineDash([]);
      if (v > 0.003) {
        ctx.globalAlpha *= v; if (cut != null) { ctx.beginPath(); ctx.rect(cut, b.y, b.x + b.w - cut, b.h); ctx.clip(); }
        rrect(ctx, x, ry, w, 57, 8); ctx.fillStyle = INK; ctx.fill();
        ctx.font = '500 24px "JetBrains Mono"'; ctx.fillStyle = PAPER; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, ROWS[i], x + 22, ry + 29, { on: b.w && b.x < 600 ? 'disk' : 'neon' });
      }
      ctx.restore();
    });
    const sweep = (b, p) => {                                         // a deploy passes over the server
      if (p < 0 || p > 1) return;
      const x = b.x + b.w * p;
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, b.y - 26); ctx.lineTo(x, b.y + b.h + 26); ctx.stroke();
      ctx.font = '500 22px "JetBrains Mono"'; ctx.fillStyle = INK; ctx.textAlign = p > 0.8 ? 'right' : 'left'; ctx.textBaseline = 'middle'; ft(ctx, 'deploy', x + (p > 0.8 ? -14 : 14), b.y - 16);
      ctx.restore();
    };
    box(BX, d.box, 'Render’s disk', 'SQLite, a file on the server', 'disk');
    if (d.box > 0.003) { ctx.save(); ctx.globalAlpha *= d.box; rows(BX, d.rows, d.sweep >= 0 && d.sweep <= 1 ? BX.x + BX.w * d.sweep : null); ctx.restore(); zone(ctx, BX.x, BX.y, BX.w, BX.h, 'disk'); }
    sweep(BX, d.sweep); sweep(BX, d.sweep2);
    box(NX, d.neon, 'Postgres on Neon', 'off the server', 'neon');
    if (d.neon > 0.003) { ctx.save(); ctx.globalAlpha *= d.neon; rows(NX, d.nrow, null); ctx.restore(); zone(ctx, NX.x, NX.y, NX.w, NX.h, 'neon'); }
    if (d.link > 0.003) { const ly = BX.y + BX.h / 2; ctx.save(); ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(BX.x + BX.w, ly); ctx.lineTo(lerp(BX.x + BX.w, NX.x, d.link), ly); ctx.stroke(); ctx.restore(); }
    if (d.row > 0.003) {                                              // the commit that moved it
      const c = DATA.crows.c4a7081, w = 1000, h = w * c.h / c.w, x = (W - w) / 2, y2 = 884 + (1 - d.row) * 14;
      ctx.save(); ctx.globalAlpha *= d.row; put(ctx, pic('gh/c-c4a7081.png'), x, y2, w, h); ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y2 + 0.5, w - 1, h - 1); ctx.restore();
      zone(ctx, x, 884, w, h, 'commit');
    }
    ctx.restore();
  }

  /* ---- 3: merges ---- */
  function merges(A) {
    const g = S.g; if (A <= 0.003) return;
    ctx.save(); ctx.globalAlpha *= A;
    label(ctx, 'Merge commits, Oct 14 and 15', X0, 214, { alpha: g.lab });
    const LW = 760;
    MERGES.forEach((s, i) => {
      const a = g.l[i]; if (a <= 0.003) return;
      const c = DATA.crows[s], h = LW * c.h / c.w, [dx, dy, r] = PILE[i], drop = (1 - ease.expoOut(a)) * -90;
      ctx.save(); ctx.globalAlpha *= Math.min(1, a * 2); ctx.translate(X0 + 14 + dx + LW / 2, 276 + dy + drop + h / 2); ctx.rotate((r * Math.PI) / 180);
      put(ctx, pic(`gh/c-${s}.png`), -LW / 2, -h / 2, LW, h); ctx.strokeStyle = rgba(INK, 0.38); ctx.lineWidth = 1; ctx.strokeRect(-LW / 2 + 0.5, -h / 2 + 0.5, LW - 1, h - 1);
      ctx.restore();
    });
    if (g.l[0] > 0.003) zone(ctx, X0, 262, LW + 80, 580, 'pile');
    label(ctx, `Nov 11: ${NOV11.length} pull requests merged`, 980, 214, { alpha: g.lab2 });
    const RW2 = 800;
    NOV11.slice(0, 11).forEach((n, i) => {
      const a = g.r[i]; if (a <= 0.003) return;
      const p = DATA.prs[n], h = RW2 * p.h / p.w * 0.94, y = 262 + i * (h + 5);
      ctx.save(); ctx.globalAlpha *= a; ctx.translate((1 - ease.expoOut(a)) * 46, 0);
      put(ctx, pic(`gh/pr-${n}.png`), 0, 0, 1600, p.h * 2, 980, y, RW2, h);
      ctx.restore();
    });
    if (g.r[0] > 0.003) zone(ctx, 980, 262, RW2, NOV11.length * 68, 'prs');
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'What broke', S.in); tracker();
    if (!have) return;
    memory(S.a[0]); database(S.a[1]); merges(S.a[2]);
  }
  const loop = new Loop(draw);

  /* each scene at rest, with its fix in place */
  const done = {
    0: () => Object.assign(S.m, { win: 1, hl: 1, at: 20, sq: 1, blk: 1, bx: 1, by: 1, rot: 0, az: 1, into: 1, pg: 1, chart: 1, sleep: 1 }),
    1: () => { Object.assign(S.d, { win: 1, box: 1, sweep: -1, sweep2: -1, neon: 1, link: 1, row: 1 }); S.d.rows = [0, 0, 0]; S.d.nrow = [1, 1, 1]; },
    2: () => { S.g.l = MERGES.map(() => 1); S.g.r = NOV11.map(() => 1); S.g.lab = 1; S.g.lab2 = 1; },
  };
  function set(n) { tw.clear(); timers = []; S.in = 1; S.a = [0, 0, 0]; S.a[n] = 1; done[n](); }
  const play = {
    0: () => {
      const m = S.m; Object.assign(m, { win: 0, hl: 0, at: 18, sq: 0, blk: 0, bx: 0, by: 0, rot: 0, az: 0, into: 0, pg: 0, chart: 0, sleep: 0 });
      later(250, () => tw.to(m, { win: 1 }, 0.7));
      later(1500, () => tw.to(m, { hl: 1 }, 0.6, ease.linear));
      later(2600, () => tw.to(m, { sq: 1 }, 0.8, ease.linear));
      later(3300, () => tw.to(m, { blk: 1 }, 0.5, ease.linear));
      later(4300, () => { tw.to(m, { bx: 1 }, 0.7, ease.cubicInOut); tw.to(m, { by: 1 }, 0.7, ease.cubicInOut); });
      later(4980, () => { sfx.thud(0.8); tw.to(m, { rot: 0.11 }, 0.5); });            // it lands on top and tips: it doesn't fit
      later(9000, () => { m.hl = 0.35; m.at = 20; tw.to(m, { hl: 1 }, 0.5, ease.linear); });
      later(9500, () => tw.to(m, { az: 1 }, 0.8, ease.linear));
      later(10200, () => { tw.to(m, { into: 1 }, 1.0, ease.cubicInOut); tw.to(m, { rot: 0 }, 0.6); later(950, () => sfx.notes([62, 69], 0.1, 0.8)); });
      later(11300, () => tw.to(m, { pg: 1 }, 0.8, ease.linear));
      later(12100, () => { tw.to(m, { chart: 1 }, 1.6, ease.cubicInOut); sfx.sweep(1.5, 0.5); });
      later(13500, () => tw.to(m, { sleep: 1 }, 0.9, ease.linear));
    },
    1: () => {
      const d = S.d; Object.assign(d, { win: 0, box: 0, sweep: -1, neon: 0, link: 0, sweep2: -1, row: 0 }); d.rows = [1, 1, 1]; d.nrow = [0, 0, 0];
      later(250, () => tw.to(d, { win: 1 }, 0.7));
      later(1300, () => tw.to(d, { box: 1 }, 0.7, ease.linear));
      later(3600, () => { d.sweep = 0; tw.to(d, { sweep: 1 }, 1.3, ease.cubicInOut, () => { d.sweep = -1; d.rows = [0, 0, 0]; }); sfx.sweep(1.3, 1, false); });
      later(9200, () => tw.to(d, { neon: 1 }, 0.7, ease.linear));
      later(9700, () => tw.to(d, { link: 1 }, 0.6, ease.cubicInOut));
      [0, 1, 2].forEach(i => later(10100 + i * 220, () => { tw.to(d.nrow, { [i]: 1 }, 0.4, ease.linear); sfx.note([62, 66, 69][i], 0.7, 0.4); }));
      later(11100, () => tw.to(d, { row: 1 }, 0.7));
      later(12200, () => { d.sweep2 = 0; tw.to(d, { sweep2: 1 }, 1.3, ease.cubicInOut, () => { d.sweep2 = -1; }); sfx.sweep(1.3, 0.6, false); });
    },
    2: () => {
      const g = S.g; g.l = MERGES.map(() => 0); g.r = NOV11.map(() => 0); g.lab = 0; g.lab2 = 0;
      later(200, () => tw.to(g, { lab: 1 }, 0.5, ease.linear));
      MERGES.forEach((_, i) => later(500 + i * 300, () => { tw.to(g.l, { [i]: 1 }, 0.55, ease.linear); later(330, () => sfx.knock(0.7)); }));
      later(8600, () => tw.to(g, { lab2: 1 }, 0.5, ease.linear));
      NOV11.forEach((_, i) => later(8900 + i * 190, () => { tw.to(g.r, { [i]: 1 }, 0.5, ease.linear); sfx.tick(0.8, 1.2); }));
    },
  };
  function go(n) {                                                  // the next scene: the last one fades, this one plays
    const from = S.a.findIndex(v => v > 0.5);
    if (from >= 0 && from !== n) tw.to(S.a, { [from]: 0 }, 0.4, ease.linear);
    S.a[n] = 0; later(from >= 0 && from !== n ? 380 : 0, () => { tw.to(S.a, { [n]: 1 }, 0.4, ease.linear); play[n](); });
  }
  function begin(step) { set(step); if (step === 0) { S.in = 0; tw.to(S, { in: 1 }, 0.6, ease.linear); play[0](); } }
  return {
    enter(step) { resize(); cur = step; entered = true; if (have) begin(step); loop.start(); },
    step(n, dir) { cur = n; if (!have) return; if (dir < 0) return set(n); go(n); },
    leave() { timers = []; entered = false; loop.stop(); },
    replay() { if (have) { tw.clear(); timers = []; S.a = [0, 0, 0]; S.a[cur] = 1; play[cur](); } },
  };
}
