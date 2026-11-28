/* Ten weeks (slide 10). Everything here is the team's real GitHub history, Sep 16 to Nov 23.
     arrival  the repository's front page, and its commit list at the first week (Sep 16 to 21);
              under them the ten weeks as one axis, with the plan from the team contract (a meeting every
              Monday and Thursday) as an even row of ticks
     press 1  time runs. The commit list scrolls up to today as each commit lands, every commit drops a
              block on its day, and the count runs to 372
     press 2  the list becomes merged pull requests (one from each of us, and the two busiest days), and
              every merged pull request marks its day on the axis
   The pictures are GitHub's own pages (logged out, dark theme); real.json holds every row's time. */
import { W, H, makeCanvas, ease, clamp, lerp, Loop, Tweens, PAPER, INK, CHAR, MUTED, SOFT, STONE, kicker, label, ft, zone, rgba, sm } from './util.js';
import { rrect } from './tnp.js';
import { DATA, pic, ok, loaded, put } from './real.js';
import { sfx } from './sfx.js';

const CM = DATA.commits, N = CM.rows.length;
const DAY0 = Date.UTC(2026, 8, 16), DAYS = 68, SPAN = (DAYS + 1) * 864e5;      // Sep 16 to Nov 23
const X0 = 140, X1 = 1780, BASE = 968, PLAN_Y = 716;
const dx = d => X0 + ((d + 0.5) / (DAYS + 1)) * (X1 - X0);
const day = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - DAY0) / 864e5);
const local = ms => ms - (ms < Date.UTC(2026, 10, 1, 6) ? 4 : 5) * 36e5;        // New York time, the days GitHub's own page files each commit under
const OLD = CM.rows.slice().reverse().map(r => ({ ...r, at: clamp((local(Date.parse(r.when)) - DAY0) / SPAN, 0, 0.9999) }));   // oldest first; at: 0..1 across the ten weeks
const BL = 6, GAP = 1, PER = 3;                                                // one commit: one block, three to a row
const seen = {};
const BLOCKS = OLD.map(r => { const d = Math.floor(r.at * (DAYS + 1)), j = (seen[d] = (seen[d] || 0) + 1) - 1;
  return { x: dx(d) - (PER * (BL + GAP) - GAP) / 2 + (j % PER) * (BL + GAP), y: BASE - 3 - (Math.floor(j / PER) + 1) * (BL + GAP) + GAP, at: r.at }; });
const MEET = [];                                                                // Mondays and Thursdays
for (let d = 0; d <= DAYS; d++) { const wd = new Date(DAY0 + d * 864e5).getUTCDay(); if (wd === 1 || wd === 4) MEET.push(d); }
const MONTHS = [['Oct', day(10, 1)], ['Nov', day(11, 1)]];
const PRS = Object.entries(DATA.prs).filter(([, p]) => p.at).map(([n, p]) => ({ n: +n, ...p, d: Math.floor((local(Date.parse(p.at)) - DAY0) / 864e5) })).sort((a, b) => a.d - b.d);
const MERGED = 35;                                                              // merged pull requests (GitHub API, state closed with a merge time)
const SHOW = [6, 7, 4, 12, 21, 28].filter(n => DATA.prs[n]);                   // Ava, Zachary, Robert, Zachary, Madhav, Ava
const WIN = { x: 140, y: 190, w: 800, h: 434 }, REPO = { x: 1000, y: 190, w: 780, h: 434 };
const KS = WIN.w / CM.w, VIEW = WIN.h / KS;                                    // strip scale; how much of the strip the window shows
const FILES = [...CM.tiles.map(t => 'gh/' + t.f), 'gh/repo.png', ...SHOW.map(n => `gh/pr-${n}.png`)];
const GH = '#0d1117';
const WEEK1 = 6 / (DAYS + 1);                                                  // the slide opens on the first week: Sep 16 to 21

export default function rhythm(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  let have = false, cur = 0, entered = false, scroll = CM.h - VIEW, lastN = 0, lastTick = 0;
  const S = { in: 0, plan: 0, sweep: 0, num: 0, prs: 0, list: 0, row: SHOW.map(() => 0) };
  const tw = new Tweens();
  let T = 0, timers = [];
  const later = (ms, fn) => timers.push({ at: T + ms / 1000, fn });
  loaded(FILES).then(() => { have = true; if (entered) begin(cur); });
  const count = s => { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (OLD[m].at <= s) lo = m + 1; else hi = m; } return s >= 1 ? N : lo; };

  function bar(r, url, a) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = STONE; rrect(ctx, r.x, r.y - 40, r.w, 48, 8); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(r.x + 22 + i * 18, r.y - 20, 4.6, 0, 7); ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1.3; ctx.stroke(); }
    ctx.font = '400 19px "JetBrains Mono"'; ctx.fillStyle = MUTED; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ft(ctx, url, r.x + 88, r.y - 19, { on: 'window' });
    ctx.restore();
  }
  function commits(n, dt) {                                            // the commit list, scrolled so the newest commit so far is at the top
    const row = n > 0 ? OLD[n - 1] : OLD[0], want = clamp((n > 0 ? row.y : row.y + row.h) - 12, 0, CM.h - VIEW);
    const v = (want - scroll) * (1 - Math.exp(-9 * dt)); scroll += v;
    ctx.save(); ctx.beginPath(); ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip();
    ctx.fillStyle = GH; ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    const fast = Math.abs(v) / Math.max(dt, 1e-3) > 1400, pass = fast ? [-0.5, 0, 0.5] : [0];
    pass.forEach(o => {
      ctx.globalAlpha = S.in * (1 - S.list) * (fast ? 0.42 : 1);
      CM.tiles.forEach(t => {
        if (t.y + t.h < scroll - 40 || t.y > scroll + VIEW + 40) return;
        const im = pic('gh/' + t.f); if (!ok(im)) return;
        ctx.drawImage(im, WIN.x, WIN.y + (t.y - scroll) * KS + o * v * 0.6, WIN.w, t.h * KS);
      });
    });
    ctx.globalAlpha = S.in * (1 - S.list);
    if (n < N) { const top = WIN.y + ((n > 0 ? row.y : row.y + row.h) - scroll) * KS; ctx.fillStyle = GH; ctx.fillRect(WIN.x, WIN.y, WIN.w, Math.max(0, top - WIN.y - 2)); }   // commits that haven't happened yet
    ctx.restore();
  }
  function pulls() {                                                   // merged pull requests, a row at a time
    if (S.list <= 0.003) return;
    ctx.save(); ctx.beginPath(); ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip(); ctx.globalAlpha *= S.list;
    ctx.fillStyle = GH; ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    SHOW.forEach((n, i) => {
      const a = S.row[i]; if (a <= 0.003) return;
      const p = DATA.prs[n], h = WIN.w * p.h / p.w, y = WIN.y + 14 + i * (h + 5);
      ctx.save(); ctx.globalAlpha *= a; put(ctx, pic(`gh/pr-${n}.png`), WIN.x + (1 - ease.expoOut(a)) * 40, y, WIN.w, h); ctx.restore();
    });
    ctx.restore();
  }

  function draw(dt) {
    tw.update(dt); T += dt;
    if (timers.length) { const due = timers.filter(q => q.at <= T); timers = timers.filter(q => q.at > T); due.forEach(q => q.fn()); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'Ten weeks', S.in);
    if (!have) return;
    const n = count(S.sweep);
    if (n > lastN && S.sweep > 0 && S.sweep < 1 && S.in > 0.9 && T - lastTick > 0.045) { sfx.tick(Math.min(2.4, 1.1 + (n - lastN) * 0.2), 0.8 + (n % 5) * 0.08); lastTick = T; }   // each commit lands with a tick; a busy day rattles
    lastN = n;

    // the two windows
    ctx.save(); ctx.globalAlpha *= S.in;
    bar(WIN, S.list > 0.5 ? 'github.com/kava117/The-Nice-Plates/pulls' : 'github.com/kava117/The-Nice-Plates/commits/main', 1);
    bar(REPO, 'github.com/kava117/The-Nice-Plates', 1);
    const rp = pic('gh/repo.png'), rs = rp.naturalWidth / REPO.w;
    ctx.fillStyle = GH; ctx.fillRect(REPO.x, REPO.y, REPO.w, REPO.h);
    if (ok(rp)) ctx.drawImage(rp, 0, 0, rp.naturalWidth, REPO.h * rs, REPO.x, REPO.y, REPO.w, REPO.h);
    ctx.restore();
    commits(n, dt); pulls();
    ctx.save(); ctx.globalAlpha *= S.in; ctx.strokeStyle = rgba(INK, 0.3); ctx.lineWidth = 1;
    [WIN, REPO].forEach(r => { rrect(ctx, r.x + 0.5, r.y - 39.5, r.w - 1, r.h + 39, 8); ctx.stroke(); zone(ctx, r.x, r.y - 40, r.w, r.h + 40, 'window'); });
    ctx.restore();

    // the ten weeks
    ctx.save(); ctx.globalAlpha *= S.in;
    ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, BASE + 0.5); ctx.lineTo(X1, BASE + 0.5); ctx.stroke();
    label(ctx, 'Sep 16', X0, BASE + 30); label(ctx, 'Nov 23', X1, BASE + 30, { align: 'right' });
    MONTHS.forEach(([m, d]) => { ctx.strokeStyle = rgba(INK, 0.4); ctx.beginPath(); ctx.moveTo(dx(d) - 12, BASE); ctx.lineTo(dx(d) - 12, BASE + 10); ctx.stroke(); label(ctx, m, dx(d) - 12, BASE + 30, { align: 'center' }); });
    ctx.restore();
    if (S.plan > 0.003) {                                              // the plan: an even beat
      label(ctx, 'The plan: meet every Monday and Thursday', X0, PLAN_Y - 22, { alpha: sm(0, 0.3, S.plan) });
      MEET.forEach((d, i) => { const p = sm((i / MEET.length) * 0.75, (i / MEET.length) * 0.75 + 0.25, S.plan); if (p <= 0) return; ctx.strokeStyle = rgba(INK, 0.8 * p); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx(d), PLAN_Y); ctx.lineTo(dx(d), PLAN_Y + 18 * p); ctx.stroke(); });
    }
    if (S.sweep > 0) {                                                 // what happened: every commit, on its day
      ctx.fillStyle = INK;
      for (let i = 0; i < n; i++) { const b = BLOCKS[i], p = clamp((S.sweep - b.at) / 0.02, 0, 1), e = ease.expoOut(p); ctx.globalAlpha = 0.3 + 0.7 * p; ctx.fillRect(b.x, b.y - (1 - e) * 26, BL, BL); }
      ctx.globalAlpha = 1;
      zone(ctx, X0, BASE - 210, X1 - X0, 210, 'commits');
      if (S.sweep < 1 && S.num > 0.5) { const x = lerp(X0, X1, S.sweep); ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 0.5, PLAN_Y + 26); ctx.lineTo(x + 0.5, BASE); ctx.stroke(); }
      if (S.num > 0.003) { ctx.save(); ctx.globalAlpha *= S.num; ctx.font = '500 34px "JetBrains Mono"'; ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ft(ctx, `${n} commits${S.prs > 0.5 ? `, ${MERGED} pull requests merged` : ''}`, X1, PLAN_Y - 22); ctx.restore(); }
    }
    if (S.prs > 0.003) PRS.forEach((p, i) => {                         // every merged pull request, on the day it went in
      const a = sm(i / PRS.length * 0.7, i / PRS.length * 0.7 + 0.3, S.prs); if (a <= 0) return;
      const x = dx(p.d), y = BASE + 0.5, s = 5 * a;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = PAPER; ctx.fillRect(-s, -s, 2 * s, 2 * s); ctx.strokeStyle = rgba(INK, a); ctx.lineWidth = 1.6; ctx.strokeRect(-s, -s, 2 * s, 2 * s); ctx.restore();
    });
  }
  const loop = new Loop(draw);
  function set(n) {
    tw.clear(); timers = []; Object.assign(S, { in: 1, plan: 1, sweep: n >= 1 ? 1 : WEEK1, num: +(n >= 1), prs: +(n >= 2), list: +(n >= 2) }); S.row = SHOW.map(() => +(n >= 2));
    scroll = n >= 1 ? 0 : CM.h - VIEW; lastN = count(S.sweep);
  }
  function begin(step) {
    set(step);
    if (step === 0) { S.in = 0; S.plan = 0; S.sweep = 0; lastN = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); later(500, () => tw.to(S, { sweep: WEEK1 }, 1.8, ease.linear)); later(900, () => tw.to(S, { plan: 1 }, 2.2, ease.linear)); }
  }
  return {
    enter(step) { resize(); cur = step; entered = true; if (have) begin(step); loop.start(); },
    step(n, dir) {
      cur = n; if (!have) return; if (dir < 0) return set(n);
      if (n === 1) { S.plan = 1; S.sweep = WEEK1; tw.to(S, { num: 1 }, 0.4, ease.linear); tw.to(S, { sweep: 1 }, 7.5, t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); }
      if (n === 2) {
        S.sweep = 1; tw.to(S, { list: 1 }, 0.5, ease.linear); tw.to(S, { prs: 1 }, 2.2, ease.linear);
        SHOW.forEach((_, i) => later(450 + i * 260, () => { tw.to(S.row, { [i]: 1 }, 0.5, ease.linear); sfx.tick(0.8, 1.2); }));
      }
    },
    leave() { timers = []; entered = false; loop.stop(); },
    replay() { if (have) begin(0); },
  };
}
