/* Live demo (slide 6). Two words, the address and a QR code, and beside them the site itself: its real
   pages, one after another, while the presenter gets the browser ready.
   D plays the backup recording full screen (assets/video/demo-backup.mp4) if the Wi-Fi or the site
   fails, and D again goes back. */
import { W, H, makeCanvas, ease, Loop, Tweens, PAPER, INK, MUTED, SOFT, DISPLAY, kicker, label, ft, zone, rgba } from './util.js';
import { pic, ok, windowBar, put } from './real.js';

const PAGES = ['app/welcome.png', 'app/home.png', 'app/library.png', 'app/p0.png', 'app/progress.png', 'app/review.png'];
const WIN = { x: 900, y: 290, w: 880, h: 550 }, HOLD = 3.4, FADE = 0.7;

export default function demo(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const qr = new Image(); qr.src = 'assets/qr-site.svg';
  const ims = PAGES.map(pic);
  const video = document.createElement('video'); video.preload = 'auto'; video.playsInline = true;
  let hasVideo = false; video.addEventListener('loadeddata', () => { hasVideo = true; }); video.src = opts.src || 'assets/video/demo-backup.mp4';
  const S = { in: 0, back: 0 };
  const tw = new Tweens();
  let T = 0;
  function draw(dt) {
    tw.update(dt); T += dt;
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'On the live site', S.in);
    ctx.save(); ctx.globalAlpha *= S.in * (1 - S.back);
    ctx.font = `500 148px ${DISPLAY}`; ctx.letterSpacing = '-0.035em'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft(ctx, 'Live demo', 140, 470); ctx.letterSpacing = '0px';
    ctx.font = '400 30px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, 'the-nice-plates-gmgx.onrender.com', 144, 548);
    if (qr.complete && qr.naturalWidth) { ctx.drawImage(qr, 140, 640, 240, 240); zone(ctx, 140, 640, 240, 240, 'qr'); }
    // the site's own pages, turning over
    const t = Math.max(0, T - 0.6), i = Math.floor(t / HOLD) % ims.length, f = Math.max(0, (t % HOLD) - (HOLD - FADE)) / FADE, x = WIN.x + (1 - ease.expoOut(S.in)) * 50;
    if (ok(ims[i])) ctx.drawImage(ims[i], x, WIN.y, WIN.w, WIN.h);
    const nx = ims[(i + 1) % ims.length];
    if (f > 0 && ok(nx)) { ctx.save(); ctx.globalAlpha *= f; ctx.drawImage(nx, x, WIN.y, WIN.w, WIN.h); ctx.restore(); }
    windowBar(ctx, x, WIN.y, WIN.w, WIN.h, { bar: 34 });
    zone(ctx, WIN.x, WIN.y - 34, WIN.w, WIN.h + 34, 'site');
    ctx.restore();
    if (S.back > 0.003) {
      ctx.save(); ctx.globalAlpha *= S.back; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      if (hasVideo) { try { ctx.drawImage(video, 0, 0, W, H); } catch (e) { /* not ready */ } }
      else { label(ctx, 'Backup recording', W / 2, H / 2 - 18, { align: 'center', size: 22 }); ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = SOFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ft(ctx, 'assets/video/demo-backup.mp4', W / 2, H / 2 + 22); }
      ctx.restore();
    }
  }
  const loop = new Loop(draw);
  return {
    enter() { resize(); tw.clear(); S.in = 0; S.back = 0; T = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); loop.start(); },
    step() {},
    leave() { video.pause(); loop.stop(); },
    backup() {
      const on = S.back < 0.5; tw.to(S, { back: on ? 1 : 0 }, 0.4, ease.linear);
      if (on && hasVideo && !window.__MANUAL) { video.currentTime = 0; video.play().catch(() => {}); } else video.pause();
    },
    replay() { if (S.back > 0.5 && hasVideo) { video.currentTime = 0; video.play().catch(() => {}); } },
  };
}
