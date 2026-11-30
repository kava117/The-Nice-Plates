/* Deck engine: reveal.js for slides, one canvas module per animated slide.

   A slide declares <div class="anim" data-anim="name"></div> and N invisible
   <span class="step fragment"></span> counters. Each press of the right arrow reveals one counter,
   and the engine tells the slide's module which step it is on. Any data-* on the host reaches the
   module as opts (data-mode="all" -> opts.mode === 'all').

   The module contract (every animated slide):
     factory(host, opts, env) returns {
       enter(step)    the slide arrived, already at `step` (0 on a normal arrival; >0 when you jump back in)
       step(n, dir)   a press moved it to step n; dir +1 forward (animate), -1 back (set instantly)
       leave()        the slide was left: stop the loop
       replay?()      R: run the arrival again        nudge?(dir)  + / -: adjust a live value
       mute?()        M was pressed (the engine has already switched the sound off or on): stop whatever is sounding
       backup?()      D: the demo slide's fallback, on or off
     }
   Register every module in `registry` below. */

import paywall from './anim/paywall.js';
import page from './anim/page.js';
import demo from './anim/demo.js';
import system from './anim/system.js';
import free from './anim/free.js';
import thennow from './anim/thennow.js';
import rhythm from './anim/rhythm.js';
import struggles from './anim/struggles.js';
import next from './anim/next.js';
import { score, sound, play } from './anim/tnp.js';

const registry = { paywall, page, demo, system, free, thennow, rhythm, struggles, next };

const instances = new WeakMap();
let active = null, activeSlide = null, lastStep = 0, chord = () => {};
const isReceiver = /receiver/i.test(window.location.search); // the speaker view's preview copy of the deck

function stepIndexOf(slide) {
  const steps = [...slide.querySelectorAll('.step')];
  let n = 0;
  steps.forEach((s, i) => { if (s.classList.contains('visible')) n = i + 1; });
  return n;
}

function mount(slide) {
  const host = slide.querySelector('[data-anim]');
  if (!host) return null;
  let inst = instances.get(host);
  if (!inst) {
    const name = host.dataset.anim;
    const factory = registry[name];
    if (!factory) { console.warn('no anim', name); return null; }
    const opts = {};
    for (const [k, v] of Object.entries(host.dataset)) if (k !== 'anim') opts[k] = v;
    inst = factory(host, opts, { scale: () => Reveal.getScale() });
    instances.set(host, inst);
  }
  return inst;
}

function activate(slide) {
  if (window.__AUDIT) window.__boxes = [];   // the audit reads only this slide's boxes
  const inst = mount(slide);
  if (active && active !== inst) { try { active.leave(); } catch (e) { console.error(e); } }
  active = inst; activeSlide = slide; lastStep = stepIndexOf(slide);
  if (inst) { try { inst.enter(lastStep); } catch (e) { console.error(e); } }
  chord(); chord = () => {};
  if (slide.dataset.slide === 'title') chord = play([{ midi: [50, 57, 62, 66, 69], q: 6 }], 60, { gain: 0.28, ring: 2.2 });   // the question lands on a quiet D major chord
}

// While the deck is open, visit the live site every 4 minutes: Render's free server sleeps after
// 15 idle minutes and then takes about 50 s to wake, so this has it awake before the live demo.
// Skipped in the test browser (audit, backup) so checks never touch the live site.
const LIVE = 'https://the-nice-plates-gmgx.onrender.com/healthz';
const warm = () => { if (!navigator.webdriver) fetch(LIVE, { mode: 'no-cors', cache: 'no-store' }).catch(() => {}); };

window.addEventListener('load', () => {
  warm(); setInterval(warm, 4 * 60 * 1000);
  Reveal.initialize({
    width: 1920, height: 1080, margin: 0, minScale: 0.1, maxScale: 3,
    center: false, hash: true, controls: false, progress: false, slideNumber: false,
    transition: 'fade', transitionSpeed: 'slow', backgroundTransition: 'none',
    keyboard: true, overview: true, touch: true, hideInactiveCursor: true, hideCursorTime: 2000,
    plugins: [RevealNotes],
  }).then(() => {
    // every face a canvas draws with is fetched before the first frame, so no slide starts in a fallback face
    const faces = ['300 20px Geist', '400 20px Geist', '500 20px Geist', '600 20px Geist', '400 20px "Bricolage Grotesque"', '500 20px "Bricolage Grotesque"', '600 20px "Bricolage Grotesque"', '400 20px Fraunces', '500 20px Fraunces', '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"'];
    score('photo'); score('live');   // draw the app's Ode to Joy early, off screen
    Promise.all(faces.map(f => document.fonts.load(f))).catch(() => {}).then(() => document.fonts.ready).then(() => {
      activate(Reveal.getCurrentSlide());
      // the other slides are built a moment later, one at a time, so none of them is built on arrival
      const rest = [...document.querySelectorAll('.reveal .slides section')]; let i = 0;
      const next = () => { if (i >= rest.length) return; try { mount(rest[i++]); } catch (e) { console.error(e); } setTimeout(next, 150); };
      setTimeout(next, 2000);
    });
  });

  Reveal.on('slidechanged', e => activate(e.currentSlide));
  // fragment events can arrive for the slide being left (Reveal fires them before slidechanged on a
  // cross-slide jump), so only act on fragments inside the active slide
  // A jump over several steps at once (the speaker view syncing, a link into the middle of a slide) lays
  // the slide out at that step instead of playing one press of it.
  Reveal.on('fragmentshown', e => {
    if (!(active && activeSlide && activeSlide.contains(e.fragment))) return;
    const n = stepIndexOf(activeSlide); if (n === lastStep) return;
    if (n - lastStep > 1) active.enter(n); else active.step(n, +1);
    lastStep = n;
  });
  Reveal.on('fragmenthidden', e => {
    if (!(active && activeSlide && activeSlide.contains(e.fragment))) return;
    const n = stepIndexOf(activeSlide); if (n === lastStep) return;
    active.step(n, -1); lastStep = n;
  });

  // In the speaker view the keys land in the preview copy of the deck; forward them to the real one.
  function hotkey(action) {
    if (isReceiver) {
      try { const main = window.parent && window.parent.opener; if (main) main.postMessage(JSON.stringify({ ns: 'deck', action }), '*'); } catch (e) { /* ignore */ }
      return;
    }
    if (!active) return;
    if (action === 'up' && active.nudge) active.nudge(+1);
    else if (action === 'down' && active.nudge) active.nudge(-1);
    else if (action === 'replay' && active.replay) active.replay();
    else if (action === 'mute') { sound.toggle(); if (active.mute) active.mute(); }
    else if (action === 'backup' && active.backup) active.backup();
  }
  Reveal.addKeyBinding({ keyCode: 187, key: '=', description: 'Nudge up (also +)' }, () => hotkey('up'));
  Reveal.addKeyBinding({ keyCode: 107, key: '+', description: 'Nudge up' }, () => hotkey('up'));
  Reveal.addKeyBinding({ keyCode: 189, key: '-', description: 'Nudge down' }, () => hotkey('down'));
  Reveal.addKeyBinding({ keyCode: 109, key: '-', description: 'Nudge down' }, () => hotkey('down'));
  Reveal.addKeyBinding({ keyCode: 82, key: 'r', description: 'Replay' }, () => hotkey('replay'));
  Reveal.addKeyBinding({ keyCode: 77, key: 'm', description: 'Sound on or off' }, () => hotkey('mute'));
  Reveal.addKeyBinding({ keyCode: 68, key: 'd', description: 'Demo: play the fallback, for when the site is down' }, () => hotkey('backup'));
  Reveal.addKeyBinding({ keyCode: 88, key: 'x', description: 'Show or hide frames for photographs not added yet' }, () => { window.__SHOW_SLOTS = !window.__SHOW_SLOTS; });
  // Reveal drops shifted keys, so a real '+' (Shift and '=') needs its own listener
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !e.shiftKey) return;
    if (e.key === '+') hotkey('up'); else if (e.key === '_') hotkey('down');
  });
  window.addEventListener('message', e => {
    if (typeof e.data !== 'string') return;
    let d; try { d = JSON.parse(e.data); } catch (err) { return; }
    if (d && d.ns === 'deck' && d.action) hotkey(d.action);
  });
  window.__deck = { active: () => active, Reveal, score };
});
