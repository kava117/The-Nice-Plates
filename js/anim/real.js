/* Real pictures: screens of the app, pages of the team's GitHub repository, the Azure portal.
   real.json (written by the capture scripts) says where things are inside them. Everything under
   assets/real/ was captured from the running app or the live pages; nothing there is drawn. */
import DATA from './real.json';
import { INK, STONE, rgba, zone, ready } from './util.js';
import { rrect } from './tnp.js';
export { DATA };

const cache = {};
export function pic(path) {
  if (!cache[path]) {
    const im = new Image(); im.decoding = 'async'; let tries = 0;
    im.onerror = () => { if (tries++ < 3) setTimeout(() => { im.src = 'assets/real/' + path + (tries ? '?' + tries : ''); }, 250 * tries); };   // a dropped request is asked for again
    im.src = 'assets/real/' + path; cache[path] = im;
  }
  return cache[path];
}
export const ok = im => ready(im);
/* resolves when every picture has arrived (or has failed three times) */
export const loaded = paths => Promise.all(paths.map(p => new Promise(res => { const im = pic(p); let n = 0; const t = setInterval(() => { if (ok(im) || n++ > 80) { clearInterval(t); res(); } }, 100); })));
/* drawImage that draws nothing while a picture is missing, instead of throwing */
export function put(ctx, im, ...a) { if (ok(im)) { ctx.drawImage(im, ...a); return true; } return false; }

/* A window on the dark stage: hairline frame, a thin bar with three dots, the picture inside.
   (x, y, w) are the picture's box; the bar sits above it. o.bar: bar height, o.r: corner radius. */
export function windowBar(ctx, x, y, w, h, o = {}) {
  const bar = o.bar == null ? 34 : o.bar, r = o.r == null ? 10 : o.r;
  ctx.save();
  ctx.fillStyle = STONE; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - bar + r); ctx.arcTo(x, y - bar, x + r, y - bar, r); ctx.lineTo(x + w - r, y - bar); ctx.arcTo(x + w, y - bar, x + w, y - bar + r, r); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + bar * 0.55 + i * bar * 0.48, y - bar / 2, bar * 0.13, 0, 7); ctx.strokeStyle = rgba(INK, 0.42); ctx.lineWidth = Math.max(1, bar * 0.035); ctx.stroke(); }
  ctx.strokeStyle = rgba(INK, 0.34); ctx.lineWidth = o.lw || 1.5;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y - bar + r); ctx.arcTo(x, y - bar, x + r, y - bar, r); ctx.lineTo(x + w - r, y - bar); ctx.arcTo(x + w, y - bar, x + w, y - bar + r, r); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
/* a picture in a window; draws nothing until the picture has arrived. Returns true once drawn. */
export function shot(ctx, im, x, y, w, h, o = {}) {
  if (!ok(im)) return false;
  ctx.save(); ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
  if (o.crop) ctx.drawImage(im, o.crop[0], o.crop[1], o.crop[2], o.crop[3], x, y, w, h); else ctx.drawImage(im, x, y, w, h);
  if (o.bar !== 0) windowBar(ctx, x, y, w, h, o);
  else { ctx.strokeStyle = rgba(INK, o.line == null ? 0.3 : o.line); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  zone(ctx, x, y - (o.bar === 0 ? 0 : (o.bar == null ? 34 : o.bar)), w, h + (o.bar === 0 ? 0 : (o.bar == null ? 34 : o.bar)), o.name || 'picture');
  ctx.restore();
  return true;
}
/* a mouse pointer; k scales it, down 0..1 is a press */
const ARROW = new Path2D('M0 0 L0 20.5 L5.4 15.6 L9.3 24.4 L12.6 23 L8.8 14.3 L16 14.3 Z');
export function pointer(ctx, x, y, a = 1, down = 0, k = 1.7) {
  if (a <= 0.003) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  if (down > 0.003) { ctx.beginPath(); ctx.arc(0, 0, 10 + 26 * down, 0, 7); ctx.strokeStyle = `rgba(10,10,11,${0.5 * (1 - down)})`; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.scale(k * (1 - 0.1 * Math.sin(Math.PI * Math.min(1, down * 2))), k * (1 - 0.1 * Math.sin(Math.PI * Math.min(1, down * 2))));
  ctx.lineJoin = 'round'; ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke(ARROW); ctx.fillStyle = '#0a0a0b'; ctx.fill(ARROW);
  ctx.restore();
}
