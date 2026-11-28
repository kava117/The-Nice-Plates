/* Live demo. Two words, the address and a QR code; nothing else on the slide.
   D plays the backup recording full screen (assets/video/demo-backup.mp4) if the Wi-Fi or the site
   fails, and D again goes back to the address. */
import { W, H, makeCanvas, ease, Loop, Tweens, PAPER, INK, MUTED, SOFT, DISPLAY, kicker, label, ft, zone, rgba } from './util.js';

export default function demo(host, opts, env) {
  const { ctx, resize } = makeCanvas(host, env.scale);
  const qr = new Image(); qr.src = 'assets/qr-site.svg';
  const video = document.createElement('video'); video.preload = 'auto'; video.playsInline = true;
  let hasVideo = false; video.addEventListener('loadeddata', () => { hasVideo = true; }); video.src = opts.src || 'assets/video/demo-backup.mp4';
  const S = { in: 0, back: 0 };
  const tw = new Tweens();
  function draw(dt) {
    tw.update(dt);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    kicker(ctx, 'The real thing', S.in);
    ctx.save(); ctx.globalAlpha *= S.in * (1 - S.back);
    ctx.font = `500 148px ${DISPLAY}`; ctx.letterSpacing = '-0.035em'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ft(ctx, 'Live demo', 140, 500); ctx.letterSpacing = '0px';
    ctx.font = '400 38px "JetBrains Mono"'; ctx.fillStyle = MUTED; ft(ctx, 'the-nice-plates-gmgx.onrender.com', 144, 600);
    if (qr.complete && qr.naturalWidth) { ctx.drawImage(qr, 1500, 680, 280, 280); zone(ctx, 1500, 680, 280, 280, 'qr'); }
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
    enter() { resize(); tw.clear(); S.in = 0; S.back = 0; tw.to(S, { in: 1 }, 0.9, ease.linear); loop.start(); },
    step() {},
    leave() { video.pause(); loop.stop(); },
    backup() {
      const on = S.back < 0.5; tw.to(S, { back: on ? 1 : 0 }, 0.4, ease.linear);
      if (on && hasVideo && !window.__MANUAL) { video.currentTime = 0; video.play().catch(() => {}); } else video.pause();
    },
    replay() { if (S.back > 0.5 && hasVideo) { video.currentTime = 0; video.play().catch(() => {}); } },
  };
}
