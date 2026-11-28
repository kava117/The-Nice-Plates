(() => {
  var __toBinary = /* @__PURE__ */ (() => {
    var table = new Uint8Array(128);
    for (var i = 0; i < 64; i++) table[i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i * 4 - 205] = i;
    return (base64) => {
      var n = base64.length, bytes = new Uint8Array((n - (base64[n - 1] == "=") - (base64[n - 2] == "=")) * 3 / 4 | 0);
      for (var i2 = 0, j = 0; i2 < n; ) {
        var c0 = table[base64.charCodeAt(i2++)], c1 = table[base64.charCodeAt(i2++)];
        var c2 = table[base64.charCodeAt(i2++)], c3 = table[base64.charCodeAt(i2++)];
        bytes[j++] = c0 << 2 | c1 >> 4;
        bytes[j++] = c1 << 4 | c2 >> 2;
        bytes[j++] = c2 << 6 | c3;
      }
      return bytes;
    };
  })();

  // js/anim/util.js
  var W = 1920;
  var H = 1080;
  var THEMES = {
    night: { PAPER: "#0a0a0b", INK: "#f4f4f1", CHAR: "#cfcfca", MUTED: "#8f8f8a", SOFT: "#6b6b67", STONE: "#19191b", ACCENT: "#ffd60a" },
    paper: { PAPER: "#ffffeb", INK: "#1a1a1a", CHAR: "#47423d", MUTED: "#736f6c", SOFT: "#94918e", STONE: "#e4e4d0", ACCENT: "#ee8712" }
  };
  var THEME = typeof document !== "undefined" && document.documentElement.dataset.theme || "night";
  var T_ = THEMES[THEME] || THEMES.night;
  var PAPER = T_.PAPER;
  var INK = T_.INK;
  var CHAR = T_.CHAR;
  var MUTED = T_.MUTED;
  var SOFT = T_.SOFT;
  var STONE = T_.STONE;
  var ACCENT = T_.ACCENT;
  var RED = ACCENT;
  var DISPLAY = THEME === "paper" ? "Fraunces" : '"Bricolage Grotesque"';
  function makeCanvas(host, ctxScale) {
    const canvas = document.createElement("canvas");
    host.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    let k = 1;
    function resize() {
      const s = (ctxScale ? ctxScale() : 1) || 1;
      k = Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * s));
      canvas.width = Math.round(W * k);
      canvas.height = Math.round(H * k);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.__k = k;
    }
    resize();
    window.addEventListener("resize", resize);
    return { canvas, ctx, resize, get k() {
      return k;
    } };
  }
  var ease = {
    expoOut: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    expoInOut: (t) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
    cubicInOut: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    smooth: (t) => t * t * (3 - 2 * t),
    linear: (t) => t
  };
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var FRAME = 0;
  function nextFrame() {
    FRAME++;
  }
  function box(ctx, kind, x, y, w, h, meta) {
    if (!window.__AUDIT) return;
    const a = ctx.globalAlpha;
    if (a < 0.05) return;
    const B = window.__boxes = window.__boxes || [];
    B.push({ f: FRAME, kind, x, y, w, h, a, ...meta });
    if (B.length > 4e3) B.splice(0, 2e3);
  }
  function textBox(ctx, str, x, y, meta) {
    if (!window.__AUDIT) return;
    const m = ctx.measureText(String(str));
    const w = m.width;
    const px = parseFloat((ctx.font.match(/(\d+(?:\.\d+)?)px/) || [0, 24])[1]);
    const asc = m.actualBoundingBoxAscent || px * 0.72, desc = m.actualBoundingBoxDescent || px * 0.2;
    let x0 = x;
    if (ctx.textAlign === "center") x0 = x - w / 2;
    else if (ctx.textAlign === "right" || ctx.textAlign === "end") x0 = x - w;
    let y0;
    const bl = ctx.textBaseline;
    if (bl === "middle") y0 = y - (asc + desc) / 2;
    else if (bl === "top" || bl === "hanging") y0 = y;
    else if (bl === "bottom" || bl === "ideographic") y0 = y - asc - desc;
    else y0 = y - asc;
    const t = ctx.getTransform();
    const k = ctx.__k || 1;
    const P = (px_, py_) => {
      const p = t.transformPoint(new DOMPoint(px_, py_));
      return { x: p.x / k, y: p.y / k };
    };
    const c = [P(x0, y0), P(x0 + w, y0), P(x0, y0 + asc + desc), P(x0 + w, y0 + asc + desc)];
    const bx = Math.min(...c.map((p) => p.x)), by = Math.min(...c.map((p) => p.y)), bw = Math.max(...c.map((p) => p.x)) - bx, bh = Math.max(...c.map((p) => p.y)) - by;
    box(ctx, "text", bx, by, bw, bh, { s: String(str).slice(0, 48), px, ...meta });
  }
  function zone(ctx, x, y, w, h, name) {
    box(ctx, "zone", x, y, w, h, { s: name });
  }
  function label(ctx, str, x, y, o = {}) {
    ctx.save();
    ctx.font = `500 ${o.size || 20}px Geist`;
    ctx.letterSpacing = o.spacing || "0.14em";
    ctx.fillStyle = o.color || MUTED;
    ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.baseline || "middle";
    ctx.fillText(String(str).toUpperCase(), x, y);
    textBox(ctx, String(str).toUpperCase(), x, y, o.on ? { on: o.on } : void 0);
    ctx.restore();
  }
  var _photos = {};
  function photo(file, dir = "assets/photos/") {
    if (!_photos[dir + file]) {
      const im = new Image();
      im.decoding = "async";
      im.src = dir + file;
      _photos[dir + file] = im;
    }
    return _photos[dir + file];
  }
  var ready = (im) => !!(im && im.complete && im.naturalWidth);
  function rgba(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
  }
  function ft(ctx, str, x, y, meta) {
    ctx.fillText(str, x, y);
    textBox(ctx, str, x, y, meta);
  }
  var Loop = class {
    constructor(fn) {
      this.fn = fn;
      this.running = false;
      this.t = 0;
      this._last = null;
      this._raf = 0;
    }
    start() {
      if (this.running) return;
      this.running = true;
      this._last = null;
      if (window.__MANUAL) {
        (window.__loops = window.__loops || /* @__PURE__ */ new Set()).add(this);
        return;
      }
      const tick2 = (now) => {
        if (!this.running) return;
        this._raf = requestAnimationFrame(tick2);
        const dt = this._last == null ? 0 : Math.max(0, Math.min(navigator.webdriver ? 2 : 0.1, (now - this._last) / 1e3));
        this._last = now;
        this.t += dt;
        nextFrame();
        try {
          this.fn(dt, this.t);
        } catch (e) {
          if (!this._told) {
            this._told = true;
            console.error(e);
          }
        }
      };
      this._raf = requestAnimationFrame(tick2);
    }
    manual(dt) {
      this.t += dt;
      nextFrame();
      this.fn(dt, this.t);
    }
    stop() {
      this.running = false;
      cancelAnimationFrame(this._raf);
      if (window.__loops) window.__loops.delete(this);
    }
  };
  if (typeof window !== "undefined") window.__advance = (seconds, step = 1 / 30) => {
    const n = Math.max(1, Math.round(seconds / step));
    for (let i = 0; i < n; i++) {
      window.__SKIP = i < n - 1;
      (window.__loops || []).forEach((l) => l.manual(step));
    }
    window.__SKIP = false;
    return n;
  };
  var Tweens = class {
    constructor() {
      this.list = [];
    }
    to(obj, props, dur, easing = ease.expoOut, onDone) {
      const from = {};
      for (const k in props) from[k] = obj[k];
      const tw = { obj, props, from, dur, easing, t: 0, onDone, done: false };
      this.list = this.list.filter((o) => !(o.obj === obj && Object.keys(o.props).some((k) => k in props)));
      this.list.push(tw);
      return tw;
    }
    update(dt) {
      for (const tw of this.list) {
        tw.t = Math.min(tw.dur, tw.t + dt);
        const p = tw.easing(tw.dur ? tw.t / tw.dur : 1);
        for (const k in tw.props) tw.obj[k] = tw.from[k] + (tw.props[k] - tw.from[k]) * p;
        if (tw.t >= tw.dur && !tw.done) {
          tw.done = true;
          tw.onDone && tw.onDone();
        }
      }
      this.list = this.list.filter((tw) => !tw.done);
    }
    clear() {
      this.list = [];
    }
  };
  var _ip = {};
  function icon(ctx, name, x, y, size, color = INK, alpha = 1) {
    const set = window.PHOSPHOR_THIN || {};
    if (!set[name] || alpha <= 3e-3) return;
    if (!_ip[name]) _ip[name] = set[name].map((d) => new Path2D(d));
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x - size / 2, y - size / 2);
    ctx.scale(size / 256, size / 256);
    ctx.fillStyle = color;
    _ip[name].forEach((p) => ctx.fill(p));
    ctx.restore();
  }
  function kicker(ctx, str, alpha = 1) {
    label(ctx, str, 140, 112, { color: MUTED, alpha, size: 20 });
  }
  var sm = (a, b, x) => {
    const u = clamp((x - a) / (b - a || 1e-6), 0, 1);
    return u * u * (3 - 2 * u);
  };
  function tick(ctx, x, y, s, p, color = INK, lw = 2.2) {
    if (p <= 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const a = { x: x - s * 0.45, y: y + s * 0.02 }, b = { x: x - s * 0.12, y: y + s * 0.36 }, c = { x: x + s * 0.5, y: y - s * 0.36 };
    const L1 = dist(a, b), L2 = dist(b, c), L3 = (L1 + L2) * p;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (L3 <= L1) {
      const f = L3 / L1;
      ctx.lineTo(lerp(a.x, b.x, f), lerp(a.y, b.y, f));
    } else {
      ctx.lineTo(b.x, b.y);
      const f = (L3 - L1) / L2;
      ctx.lineTo(lerp(b.x, c.x, f), lerp(b.y, c.y, f));
    }
    ctx.stroke();
    ctx.restore();
  }
  function cross(ctx, x, y, s, p, color = RED, lw = 2.4) {
    if (p <= 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    const p1 = clamp(p * 2, 0, 1), p2 = clamp(p * 2 - 1, 0, 1);
    ctx.beginPath();
    ctx.moveTo(x - s / 2, y - s / 2);
    ctx.lineTo(lerp(x - s / 2, x + s / 2, p1), lerp(y - s / 2, y + s / 2, p1));
    ctx.stroke();
    if (p2 > 0) {
      ctx.beginPath();
      ctx.moveTo(x + s / 2, y - s / 2);
      ctx.lineTo(lerp(x + s / 2, x - s / 2, p2), lerp(y - s / 2, y + s / 2, p2));
      ctx.stroke();
    }
    ctx.restore();
  }

  // assets/score/OdeToJoy.musicxml
  var OdeToJoy_default = '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE score-partwise  PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0">\n  <work>\n    <work-title>Ode to Joy</work-title>\n  </work>\n  <identification>\n    <creator type="composer">L. van Beethoven</creator>\n    <rights>Public domain (CC0). Encoded for The Nice Plates.</rights>\n    <encoding>\n      <encoding-date>2026-11-11</encoding-date>\n      <software>music21 v.10.5.2</software>\n      <supports element="beam" type="yes" />\n      <supports element="stem" type="yes" />\n      <supports element="accidental" type="yes" />\n    </encoding>\n  </identification>\n  <defaults>\n    <scaling>\n      <millimeters>7</millimeters>\n      <tenths>40</tenths>\n    </scaling>\n  </defaults>\n  <part-list>\n    <score-part id="P5835692780e3f8aa7ce0215a03c321b4">\n      <part-name>Piano</part-name>\n      <part-abbreviation>Pno</part-abbreviation>\n      <score-instrument id="Iaf87d91853fe627d2c91ce5f37cf4ece">\n        <instrument-name>Piano</instrument-name>\n        <instrument-abbreviation>Pno</instrument-abbreviation>\n      </score-instrument>\n      <midi-instrument id="Iaf87d91853fe627d2c91ce5f37cf4ece">\n        <midi-channel>1</midi-channel>\n        <midi-program>1</midi-program>\n      </midi-instrument>\n    </score-part>\n  </part-list>\n  <!--=========================== Part 1 ===========================-->\n  <part id="P5835692780e3f8aa7ce0215a03c321b4">\n    <!--========================= Measure 1 ==========================-->\n    <measure implicit="no" number="1">\n      <attributes>\n        <divisions>10080</divisions>\n        <key>\n          <fifths>2</fifths>\n          <mode>major</mode>\n        </key>\n        <time>\n          <beats>4</beats>\n          <beat-type>4</beat-type>\n        </time>\n        <clef>\n          <sign>G</sign>\n          <line>2</line>\n        </clef>\n      </attributes>\n      <direction>\n        <direction-type>\n          <metronome parentheses="no">\n            <beat-unit>quarter</beat-unit>\n            <per-minute>100</per-minute>\n          </metronome>\n        </direction-type>\n        <sound tempo="100" />\n      </direction>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 2 ==========================-->\n    <measure implicit="no" number="2">\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 3 ==========================-->\n    <measure implicit="no" number="3">\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 4 ==========================-->\n    <measure implicit="no" number="4">\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>15120</duration>\n        <type>quarter</type>\n        <dot />\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>20160</duration>\n        <type>half</type>\n      </note>\n    </measure>\n    <!--========================= Measure 5 ==========================-->\n    <measure implicit="no" number="5">\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 6 ==========================-->\n    <measure implicit="no" number="6">\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 7 ==========================-->\n    <measure implicit="no" number="7">\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 8 ==========================-->\n    <measure implicit="no" number="8">\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>15120</duration>\n        <type>quarter</type>\n        <dot />\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>20160</duration>\n        <type>half</type>\n      </note>\n    </measure>\n    <!--========================= Measure 9 ==========================-->\n    <measure implicit="no" number="9">\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 10 =========================-->\n    <measure implicit="no" number="10">\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n        <stem>up</stem>\n        <beam number="1">begin</beam>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n        <stem>up</stem>\n        <beam number="1">end</beam>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 11 =========================-->\n    <measure implicit="no" number="11">\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n        <stem>up</stem>\n        <beam number="1">begin</beam>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n        <stem>up</stem>\n        <beam number="1">end</beam>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 12 =========================-->\n    <measure implicit="no" number="12">\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>3</octave>\n        </pitch>\n        <duration>20160</duration>\n        <type>half</type>\n      </note>\n    </measure>\n    <!--========================= Measure 13 =========================-->\n    <measure implicit="no" number="13">\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 14 =========================-->\n    <measure implicit="no" number="14">\n      <note>\n        <pitch>\n          <step>A</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>G</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 15 =========================-->\n    <measure implicit="no" number="15">\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n      <note>\n        <pitch>\n          <step>F</step>\n          <alter>1</alter>\n          <octave>4</octave>\n        </pitch>\n        <duration>10080</duration>\n        <type>quarter</type>\n      </note>\n    </measure>\n    <!--========================= Measure 16 =========================-->\n    <measure implicit="no" number="16">\n      <note>\n        <pitch>\n          <step>E</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>15120</duration>\n        <type>quarter</type>\n        <dot />\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>5040</duration>\n        <type>eighth</type>\n      </note>\n      <note>\n        <pitch>\n          <step>D</step>\n          <octave>4</octave>\n        </pitch>\n        <duration>20160</duration>\n        <type>half</type>\n      </note>\n      <barline location="right">\n        <bar-style>light-heavy</bar-style>\n      </barline>\n    </measure>\n  </part>\n</score-partwise>';

  // assets/piano/C4.mp3
  var C4_default = __toBinary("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");

  // assets/piano/Fs4.mp3
  var Fs4_default = __toBinary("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");

  // assets/piano/C5.mp3
  var C5_default = __toBinary("SUQzAwAAAAAASlRTU0UAAAAwAAAATEFNRSAzMmJpdHMgdmVyc2lvbiAzLjk5LjUgKGh0dHA6Ly9sYW1lLnNmLm5ldClUTEVOAAAABgAAADE1NTY3//uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAJVAAEM5AAHDRIWGh4hJSgsLzI1Nzo8P0FERkhLTU9SVFZZW11gYmRnaWtucHJ1d3l8foCDhYeKjI2QkpSXmZueoKKlp6msrrCztbe6vL/Bw8bIys3P0dTW2Nvd3+Lk5unr7fDy9Pf5+/4AAAAeTEFNRTMuOTlyBJwAAAAAAAAAADUgJAKCTQABrgABDOSgZH5hAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uwZAAAAAAAf4UAAAgAAA/woAABCvyVRbmqAAEzEuv/MtBBlIpEokEoTCoAAAAAAAg64IxA0YVIZMn/g4G3M2ywzYf/XXRminGSAYlMgQGyAgcMTxkBwGAXRAzJkNXeggzivhtoXvAKCfp2iDwxIOeFgxG39vOmJEV/1VKw4AygzgjAzC0DgAAAAAU9OX5NvV8CyvfA14HfbO3L/MICGSAtqeakmAjQB/6bsOwGccvkuSZsXC8fCaEb5uYGhosfwuaKP/8wLiiy0QaWPkd/oADcV1tuzByJkdmiOy2KPvGnxUEb558/y3DQeEuQ5MoFJEIUVrOWW0KBCm1usgCmrYuq6YTlIdCjY3k/Qso2v4NTTmxu3xuclo726UMQEwJIOS8AABTtvmCMwlLWjgxYZ5XajEFv03OWwmdweqhFrtAbi7cHV7ynPMt2bEpFRRqzO/ViKIMDS7dXsxA63ZbZ5v4jKrXcMv63C11AEFIXGlLv1A3kZlmpUMBInQlAufBXGH8WF6j7mUSRblFYndPvWMdr2cPBHbU4gAtm8R4wy/jJf+3supAAZEFBZ6yhEHwuVs4BPYW2lzPVOK0vpaMqhkfeGBOx1Y/iSqCqn9alhpabZwBMDcj1izIPyeggtqoLcQEfVVRANDoGRz+QABhPFJsbAphJhmG+lIvHxHRCG87OBJ7s7jB2+oIo9HMAB6JRPqGIbfH0RDfN3aP/phmAQCgo+16AAHseJncKlS1kNCjxowh3lPIfrumRB88O2F6hGX0qYcxvUH5D4zK+TRaN8Sb+s0YAUpGTj/p1x1g7UqQUKGYuaKs0HXwcO7TUGcSqlmn/+4BE1IESkCRW72HgCE8EKr/sYAEHcIFd7D2noPiQajWntOzEO3ogZ55SVRiBDmu6zghjT6Aot8u9DsIEJuFEYvHcj0OyalbkIJgsSVtU7DjGKllh3N8DKon11l8sLd+b6tEB3kF/GMQPkwPLekIdv1pCMEUbCltvAAAgiVT8Zhtugh0mYabOUCewQCxb0ojvkgOV5jebiFU+0CyV0ztjYFkVaD6yBiaPfG4UVew6HIgAAGAcHHwAAH2tTUWj0GmAvhCdWPE+9hNDSSGBB+xiO1TPXoiE9cN0+s7WoG4W+kOwW32Dg+45z0rETK4gHKKvxIoBVOTNTcNehdRuidxnvwSCyGwnHDBbvqBOkPUFch8WZR+PwkX9Q92VCAgGAYXVw6LD3yj0sc8OBKUjgUh8yyHtY/s5/H9MTs6OAe3dABzTM0CMt6BgTfEgFP4svVgwhggaVo8AAB7WaN9DEabqO3W6PpKluRFT1uZkuP/7YGTrgRHGIFd57GnYNcQa/2GNOwa8gVvnsadg3RBrPae07Pkf8y0yvoCQz/WB1TvrCTmvxnT+mLb1yC6mAGQyEiquAAAwVgstzqu0BJA06LyxF1Z+i9FzaI/uGbdghyMbAMP6hNz9QAp/oDw0+FYC9/hRGKxgyi4zJc4WVNUUWqQGMPX+PxSHOy85J1LjP5YZ2S9LxWK3rwY23A6Ot1ChDf5Um/EExsIKqWFHveIary2PXXoGYS6F3u+SxCnMYK2mksjfgjFlS2QYThf29IDQ81rMgMI09AewrP5mKT/J7BdAUwoHYF8AAA3YWGB00xQrS3kcfGrcaVONelERqB1IHWss8v/7YETuBRHuINZ7D4HYOWQan2ntOwYkg1msPadg0ZBqvZeo5P4k++oK5D4ngim8rb6Qg6KIAIyEltOAABLnxkMOU7+GDIPkKOGYEKxgWO57f1FfmT0Gynhwv2YD3PUsxA7mvw7iJfxZjiX885sYKgSEuieH4hxy6fF6hiBGoyXZuz1GXFOZGsXlFPqh0Gl0Td76gTg/R1htmvqFgbfKxOPohdD6KAEAyDD+cG8h2PP7TQyY/I/a202e0CiCWRP2yH9i0O3G1ZMlu1/iJkMhzu24rHB0G3r6xHr+PoUiPzlFcHYZG6ufAAAga1IeQasAOkbxp8XHBryajH1HFOAh7aqJ+EfX+//7YETwARG3INZ7D2nYOAQan2nqOwZQg1vsPUeg5hBq/ae1JLYCfPKMtMEyLdvFkafULzfKTLAAqjIyXr4AAEBRONPLcg0liqan4mibLEEqblRDp8D1RFXm+bG7/6XwLdTCtQbRp8YpD+TA4XZC1YIUKKZrnBhxFXd2oEcFiXM3zYhYKizdTf0V8yC5+UAU71NMB5N1r1BXIfHcL3yISv47XVAAyKAgfbw9r6xSJ1H3AkMShksOQkbDgWxNpF5GrBupmC7Ii50TZYHVa31gYZr7jkCO3jUMG/zNlYdggxoaiy8AAAF4qjxftRdQZYzUKit2NI9oHGsR/y27GLyzIOqXqAKyCv/7YETzARGZIFV5OGlIOQQan2XtOwbwg1Psvadg7RAp/Ze1PENYTM1+JuIl/Jwy39EaFcwIBkJL9YAABVk9Hmzwcy4xjCvM8GA+YeCROBf26D8C6WRMKuHEnbdjIG4foux8CACRZ+LApfcRXDbWYQwUVxPOEetlue4bwSL8ODgzpo03JCuKoO0xUvEM3rCtzfcIxHbxdNfpi2/L7K4Agg4Svz4p4XAMouvEIJwcOHlUSb+D7o9M2nQTiLTtmUQkB/1iLPKVnACmKD+IY0+RS9+ceFB1CQlVpwAAC4mueKngE/AqgiySIYUalwCiobXtOgvy52dcWv6hTMq1mAD4TifihSv8f//7YET0ARG/INb7DGpYN+Oar2ntPwaAg1nnsbBg4hBqPae03Ca/JF1cQMRcIT2YAABWGR07sStmABxBjhh7thIufAaRxJjiuKJ8oJGphFc91OEhN18xAKcoq8T4RD+YjY7DyWgQoyVNZuF+hb0VVXCyCJGomBpT0AsoENI3MhRGgR19hAPrAy2paw7o+5IiRbyaLRvkkqmBiEDC/3iO3JfDtpvSIInMbeJg8lAPOKD98ABML/fABN/nArjS24IEX26xNxav6iDyqmgwhggoe+8AABlz+xWWbegkhDzpwt3Z7a+7IZIs8BpZ9PzYC7R9IB0H1ki7HwDEF9vEEFt8wDhb0iKsEP/7YET2ARHCIFZ55mwIOqOaj2XtOwXgg13nsabg1JAqfaY07CALhK+2gAAPdGZp9azcQvyLOiMtOsqR0Stz50HZYv/Ihte6w21+oG8aesNJrqfqRzAiBghJFxDNVs8QuugIaDxGd+pJI4/T7St6VhsuXHUtYVR/YCBnlGWgBBih8XEviyHv+OB5gQQwgJX2YNhguAm5zDxiKCiOBASBLd0LbuRxTgOettX0hV/CqV9YN81+LEp6n5doUFMJKV03AAAFxcISsjIaTsLFBtaYxgbGEjCl+BoWBtYsSLdSYBan1r1hjR9Qdhs+ZC+/zZtyCBx39QAAA9kAUjO7DvmQqR3h4cDWzf/7YET7ARG+INV57Iq4OqOaf2mNRQZogVnnsakgyw6qfZW1LIBBscXanQB4nq25hJH7oAvFxStwZRfbyiK7LBg7BAwk/4XRjIHhuPSSzZq9VZwpjjL4OZNO2p0BfH3ZeFxf1AezS47F4AC4IpuiS4RnblY8vx2u6ApBBOvuogmazcqIsCCkQ9E0GgFLeB04ObG3FE+eepxM27LCemdeoK5D1B0G7v1VmYCFCQZf3gAAAI+BHroGEjKixpxiYpdQs1w+bnIr4mM1fYTb6wEqlN7oAS4Wjt0j3zqH5yIQHUpKF8nAAAT5gGLPvQLbIK2XqYNcCtToApuJNurEenzydUSk3UdAdf/7UET/ARHRIFV7C2soMOMqn2WNOwawg0/sPabgvgyqfaY07E76hXkPjdNfrKn5gsODoMg7/XAaKJkD/oYDJlQLrduAMurshTZp/DJNnbPiC/UBTPbOgUqfzMs+s9y60oKQUMLPeG9zX45cOM7ChSLbBH8IbOBZZ16tQW5k0K0gmr+oVM9mIDvKL+LEp/Ua9KqpYIYJJ0u+AAAJAk3bc2l2BCFMFLwcneBMoCs8frEBodEQb6wmbUtwqha3WO0ddTtCSYEQQMLt2AAA39mgdmn/+2BE7QERriDVeeNsCDFjOm1ljTsHCIFR7DGuYMAMqn2WNRSayDakbWmUwpMFlhcws/BMLVt7pB1X6gqCVHQBPjT2HeKL6HhQhwgpXX4NLhqNx6u3QlNAjO4u7j/XVU7JKVrgFHHXzaQPbeoByH6OgFSNPjEHXVyzyYMhSUJ/qFa4efZeNAo6VeWIg4eDs46BsoAeUvTUA8Rsz0RBPw32pZ0ApzX4fyDxDXiAhQdJXT4AAAhyTVbpXj8H0Kgf6LMyTaNaVRHp8j1zGzOzBNH+Clnqag+b6AiJu/WsmBgEEyb2AAANaoaFYeUMrBlI1GZCsU9ckBjvd0uFifZ9wu6Pw4Xr3BX/+1Bk9YERoiBUew9puDVkCq9lkUUF4HVT5OGjYMYOqr2GNRQDq3iFN+RaXCECkhf/Q5pVkYV0PkH2M1HqdJfAp2CjUj/5LDOnJwvbemBAT6zukC2EdvGood+rZhkcaf5BXMJwnp11gAEThBAcDSzYCio0j6cCbk2rYLg/dACZGikMwACkSifjtF9tKmdAdQgwD/QAACNV6etVfYcQs4dWg5P+DIoBuifxN2+r8PRpVohvlj+VPreDB1CCc/eAAAECfIam7jYSGVkoPKBGWVDt//tgROYBEYUZVXnsabgxYzqPYe07BjRlU+wtrKDEDOo9ljTk0kl6grkF646P6ABWQUhqDsh8kx03o1/7AZOqmjsFCVz8P/PxSVXUnc4Yp8McH6/wqqdPMwJqU/j87Q0ECgcFCbehSdt/HjqQGIsoXlwUEOuRbUuyXxWHdkmqWHOb1g3U76w2zX4hyj366nmQlipwL/0AAA4Nv5nMlhfisJOc56YsQRaPp3T5Jfqh+MN9QfGZDud1BBCDg5/QAAEkqadnp1vlYCkRiMC/LgqLImFn2HonNXZNILq/qEdntw3SO3WIU379SuYKgQgB/AC0cG6LZhCFihdw0lignzgdbyHgof5///tQRPQBEYkZVPntVCgwIzp/Ze03BhBlU+eFsCDCjOm1ljTk1AG77Ar5BfQ8mEKcLB+/BNmkguJVXiGNJnLtjTSafCY4J1XYE0WO1BhNvrAy2vqE2V8ukfXy1XhQmAhQO/QAABvJbMzdA9ZYLKTATiXbKjvcU9XeFyPfNPyS20wmpTdW7S8ECmDE5e5gAAOHdutIrt0EeyNC73/OR9cgN6Zx8kFvS+M2Nn/7zYCBPk3UA8l+JA73a3mQljpwH/4OlEwfMAFkxQZcEMU8XZCUuv/7UGTohRFUGVP7DGm4LcMqn2WNNQTEY0+mYaUgu4yqfYe03FI9MZEdj/f8m/UHxLX0/wQjvPfQIOYU0sn2mF3idgGyuQIPEBGax9UCWUvsGw/sD+eUc0wsSG3jMeyHOIhwlgcwi8AAAAxS8r7lMXIvhFEQpDNX8D2sFlqEM3qCcpfJm2iFrLHaTBTGFA/7QAAGOxWJtJrOiI8jzXmuvFUwZFOSOx36qIdlILu3pgUE+tPOA4kPmTsj3xDA6hCA+9gINAWIDabAJBVFXoX8Tnj/+1Bk54ERPBVV+eBsCDHjKo9h7TkEuFlP56mu4LkMqn2FtUwk7awk6Poham+O/fTCalN1fQ6BWJMvqwK2STeo+OdtbZRDkXvYsznX6QbYVmdS2GQfucCwSCkNYm81+me79dVYgFQIUG/cAAAGoj2+OyGOaI1ywwQ66Cr54/SoQT7hvt8S36g2Dbt/VNMDqbnC/7AAACx2vqpQPy2Azg8D/T5gN2Sjip+Mh2euJS/qDptqEGZkf1m6BDAzAu9gPrffVUwLghxwyHa14Jg5Rbf1//tgZOaBEVMV1HsPabgyoypvZepNBMRXV+Y9pWC3DGm1hjTcIXFhC/xW22ASHOT/W8MDIcJC/2gvTtbWWYnILMESbbeZ0mUJaWC+vQXKZqBEFqb1gp7UtYk57V0qWGBmKVB96AAAEW0x2BvMAEk8V79knoPUlELeX/OmdYSJvmPzoTE/paDB1Fxc/wAAAEYovEmy3GylWNxQcUDs5QLsbp86CvoVJpCu/cOUNlo7jhN4iAhwlQe+4A/1FD0zk4J8VgGzMHCtoa1TbSgGjPOACv876ASE3I92WiHBlVjhFL5dMU8QUrGBrfcSMOnS8a/Bz9QdK6MGX4ERamglVdaNRmJOmAAA//tQZP6BEUIWVHnjawgxoxp/YA2BBPBXUeelpuCzDKl03MAsRKqZcpnZQbTxNkMHlnixBUfk6C9fYTb8x30AkRAfZ3a4iAVDhHT8AAAAAiJd6yP4tgdqxATMvO28mceo34r9wn/UAK8/iuys4RISoP+IBftustRVg9YJIUBEY4D1CuxecDyP0g7o/GpvWH1v/VEoEwko6niy0U0FdAhDyHF4EV9hweS27EQfbsHIf1B225qqWYCGF1BvxQAABE1UaC2rBviylePw/DDlqT9xZv/7QET9ARFFFlR57Gm4KwKqr2HtCwTAWU/ngVAgrwrqPPC2BK/4IVMwSDvUJ+/AkHf78vEKDqymyfAAAAKauNG30m24DqmaMTf99KbJOaQJ0ABFn7ght6wKdG/LyvIQouYOE09jWQkcRPCKDAuEHdAqrcvSoGX9wG29ADNtAbi39+ViZBlNzhvwAXB69irZEI4bSPYxYlIjtdtYVqaC64rP8Lo9Hk33D89j/3AAACrhVxKbAJBm//tQRPMBMT4VVHngbAgrwrpvZZA5BQhZU+exRuCNiqp5hqmMbbqmHgoIwCbQBx/gof4DbU1B036fq35E8ODIzm6/AAAABZimgtwsoHcpWarFTSNaa718C6WVKKAk3wjLU4whlB1J2ef7AAAa8upBdkAo37BboU6ja36hzuLtnQskPi89fJB+Q7tcQoQ6wTJ+IAuWmrG2GGQJh9hj+O/LcGfZETPUBdn6AK/UASTz+LZb9NV2cIYARn+lAAAMhT286hQ8jjHYxUYSLZ9wES7eDf/7QET5ATFEFlLrDGnIJmK6nyXqHQTQVVHnsacghwqquPY03KvwCxanHztH5SYkIVXNk/AAAALgo5rIwOcvpFkkPwH1cJ3L18SB9uwm31BXIW47Xd3CHJzCP9ARKsnq3FCFDRrFFQ6J0Mdkj6APN5CBpPWGynfWMX8636XZQhmgmX8QJ9sriqmEgK5GyCmHxT5gnqEaZ+kH/6w7rvqGI/6FmICJOECf9QAAAeKoiSsBdyArageF//tQRPYDEVsWU/ngVAgpAqp/YU1nBLxZT8exRuCPCqp89bUM/YaF2iR9b+SjygTzfQHNuMPyv9cMYQ8MIJ+AAAAzeWY63JCqKoIZmWHow4QV6gZ+wSH+AUebxDFoZwZCZAn7wATCOvxupDdQwh7ordP6ABCb4FR/UA9r8nb4xL/ql5CHmDhd8AIc1UiJ4BA6DAKzsUNXHLq/1QViSOpxM2+R2q1ixP6FiICISCZ/9QAACgsWkOqrPmEQo9sHLfgdQVl8xSz+Nm+CA9dRVf7F+//7QET9ARE/IFPp4lMIJmKqjy3qDwTsVVHjPaOgogrp/PwonPL+4bXqz9gAAA490q+OUWciWmUwpFQyNSoBcs/gof1AGn10AkJtbvARBujz/6B4q+sBvKAaURPv1ZPgsrKx8gCrt0Aon/BU1NAoPxgX7tEOwO7ObL/ABcZu7IfIPV62RFqZk2Oq3CxPt4c5vUH5VtQnx7WqhnCFVSB/pAAAAGG9+fJhzFYXtXriFUf59P1B2V7C//tARPaBETIVU/nrUhgmgrqPPS1FBQBlT+eprOCTCuo89jUMbfWE9Tp8pnvnPdloeQd3Umb+gAAAOaPCnTgcY7UGhDAd8HSZnV1BUmfpBFX9QHzZ2oPncm7QDqUEEf+hoUeKvi+lGgTVlqsFZpXVYgbekIP9QdlW1iap/Jx76m/Ou0A7wAghiZ3laDYcAyQGAtQ7BI9UHfmhO/BoevEwvyNncGcnRo/2AAAOG09YRnim5gUdxcL/+1BE8oERRxlU+eBUCCSiun9hijUEkGVR6DFDIJoKqnz2NDSTcG2fYWCduaAo/qBtr6BMO+430H/CMzAzvBuv7AAAAzLe0qSDucpdst7F2dS2r8CeWN5wP/gFNTQCRmqXgIhWNq/1A8XlY1g5ikjkw4FaWgNlCXhzjz9MFWefxhH+Sx751u/Lw0BEK5Mv9AB4sl6Qy+FElCedhwu0V8UXgXln7ASP6gOn31EGW+UZhoAAWDaP6AAABaXUhBDn1h1TOtrBWTdukHLb1CfIesYp//tARPwBEUsZVHsMUbglArptPCpRBRBlUeetTGCRCun8x7Rc/Je4eygXe0AAAnUX4qoi+EUlGxIywnlk8f/gof4C2ncCbfKvxJzsICACMDRvQAXisfB4aegEhMztQHqpsAQf1DPfQJBN8rDuEQrCDf+BD81xKew0Ix1sMz0UvXyz/Aub4hHryV/mF+7U1oEdF2zAAAAABvcoNpg3EhzPUB9jvBNvgMevB8W1usBEIAg/1oAAAgX/+0BE9wExTBlTeY9pOCjiqn89qmcFGIFP56Wm4H8LKfjAKYSljJQO5KHWxl0fRof5eb0gJq/xgm+Tvzj6uXlnAGRzaP6AOMxkuytoig+pVNIJwfbqGBf5CarWM7tLvAOqgAL/YBOovl4fTMNjdspZyOLGPzQNfUF3fiu3yjd+iuGhXRtUwAAAGWV1QfGuczg0DowP4BIsTmOygtN8Fk/Q/Iu8BEqAA33oAAC79KyHqVbitgWUif/7UETygRFZIFP56hQ4JeK6fz1HgwUEZVHnsaFgmoyp/PYo1D+QfOA3+I35r/OLfqhkAARxZ9oARbZWM5lb+oK40M0HrDZTQ6hp+oavqInVLyEyzCDf+g9RwXWAXB1WTFg5rYAOngf2Akf4rt8XfjMt3a6GY2RGBW0DAAAFjtTa3ZgqE2RagHjW7UAxXxh9Qo3Ye/TDwMMCkD74AAAA2gb+I2UBuPjAhWlfIL+4Ts980f5fb5F1ZDNEsoQDgGhpLhAH6+FXlLqoAclO8ft8WHr/+0Bk+IERFRVUeeNoGCUDGm09R1kD+GNN54VAIIoMqjz0qNTqIF/1w0Axmwg23AJG9xthMIjDkFhxpPEE3wOv8fN8hf4VRvX3AZ0R2xAAAHCSR4cYBjbLUHxI6ri1Pt7flJvmD6+h3gZmAAGv4AAAETSU3BlLCjfn5Cudsf4v+oCzfIfxh+wp+4+3PnogEhDNogUq7jaA2OEv4A9R7c78Fr8OfkJZgiIcQW7wDmVE9rHhwP6Yqf/7MGT8gRDxFdLoajnIJWMqfwntFwPkVVHnqaGgh4yp/MAphEx4XXxAfcJv5T8nb4kDvQpgAIdgFk+tAAAA4Ef3NPeTEokMf1B2nr+Fb8jbVyMPINEqTNNwAAABk9tVoHQvU2krU4OnE8J2foh8/T/MfxcVJSKqKoyQnJLZtBKNZ9KoDA8i5tQTRJF+r8f+G9XTLwEu7CDzeAaRP//7QGT2ARENElHp4FAIIOMqnz0qMwPsV03sBaBgi4yqfMEpVJsArC18SFi+vFd1fkq/pAn7fb8w/GoodNX/j/dWZygAACAP7VpKv7pS+aDeWEm34G1n9/wDq5DXCuDObACt2AAAAtIM+4bnobqGBrZkLmPwovsAIf537/nCjk1MbDRHGkCYq7Yl48jNyivIvan/IEq7eX8XzXdo94/YI1XYBFXmQUUUC1FspbzB/WMf7h7PfMf1//swZPyBEQkR03sJUCghIxqPMO1FA9xVR6OlSmB9DKn88KjU/izG3oWbC6YbNyAAAHQ7l5Iofzp3oQPgaoE6vj7u18l3atsP9Vtt4AABI1dWMFVEf3eW7FMvg2O3QBF/kH5A/qCM3u1SEg7rCROEADrONEiFVdqhNkHZ6wcaKXj7y36/cd3BbJoA9X17siHFYT0xYpGdPGzP1AHN//swZPgBEPYV0unoaCghQyqPDeoZA5hHT6Ms6qCCjOo89ags8/85vhiN9T9aUYldMqUIAABTx/76jmG0dylBorqV7gkXbnAO/t+v5CO9Ms4KqgQKJQAAAEaKf7Nl4LLbNf0E1PoA4/mg9//KfnlniQd4lInfgCN7uiANDNRtxgS0wfUFSZPoh8/S/Q/MC37jXd3C4AC8MeXKgqUL//tAZPUBEO8V1HjvUTgiAyqPMO1jA8BHR6etpuCJDOo9hjQs7sZDD9W4GcfJL5n6QV7f/pt8fz1ggHhHEIk8AAAArDI4CMHTaCAjVoDqTbWLH6QbbfR/f8XDb9f2G07uFrAAAQgxeayjDjdnKwFHiFOAiXbsAo//5D+L36UAwZmU2hbABDN3cQXMQ90E1K+oHQbI9gWh/q/MX+NRp9RZahnaAF0yU3htKuLjVvQuSwd0AOM9wE3/+zBk/YEQ9xJT6esTGCLjOl89igkDiEdHpixI4H4M6bTHtFy+n4R/hR1yCs1TQwAAAA0dvp6wdOMV5Fr1Jj5Eniv4DX+K/0/KNDwEQ7qDjcAAAAcvEJAEyjd3PsODydACxb4db/8x/nDihAO6QbR9YAQj/Y0MPj1boBHox+MF28Ivwg4e1O0a4bikUSAExlfR8kAsGBbXg41DMdv/+zBk+oEQ6A5TaSFTCCJjKn0l6icDZDtV54GgIISMqXT1qMxQM/QAi//5E3xLHLcNXWL7AAAALxV0+pAucbvT8DpxLqBWjT5X+Jm3ya/JQzg0IBg1uAAAAoY+PZhRbRPlJSZReqAYf1Am/P/K/h6sGNyoGlqASo8vXByDB+6RrQfq7ahj9goPxq9eIB/lXaYZgd1VQezgArH1/hf/+zBE+IERCxnR6exQWCAjKm89igsD+GVV56GhIIaMqbTHtVTLPJkLzgEOrogr570g6/oft+NJatIHbSNbQAAADpZ9fFTvWd9upckp9haoA4/xFt8Lpvj4t8q/tGxbGcbAAABe7y9DsFRmeLCuzIlfhfT/ohWP9/zL9j/T/x89N/7AQxwXmCKK5ZVtgKmJ2ATLP40f1Ay99QZXv0b/+0BE8wERHxlT+aloyCDjGm0lilED/GVN5rGk4HyMqXT1CZwYf0IZ6gBSv1PhwGRowQW4U4o9AlN7gTt9vxBt8SC90omdIztIAAAla7+tCg27EvrCvNU21iSv8en5Vtygf+Mz9ERARMOwR9gAAAaObakSZ6x3lH9YhJj6v/7EsngXb4ifp+Vf2iSUi7UAQFOUxlqLKh1PAKiez6A5+T/UA/fQDRJ8Si2tGzcGsgBESTei8cQzLP/7MGT6ARD9GVHpbzuIIAMqnyGKGQO4R1HkrOxgfoyo9MEpTDBD1YYU1dAJ0e+JS/wO3zflHtcLiGFbEAAARFN7aAFgg3MY8CyPWEXNft+OR69Yx2+ke6eONtoPJgAAAB4edSsKCM7iXbAEIxvUA0/4FJvkv6/kBfSixshuMgFdr0stDsYx3Qs4GZQP8NS/zvxOanESX+Rlul2gIf/7MGT3gREBFVLp7GjIIIMqfzwKYQQEY0mmsUMgf4yp/PM01NgQJ4wB3m5CNAaUbu5+BZnD1Cw+kGz+O5v/yp6ggGcoQF3wAAAH5yv0EoFrHaSBtkP0Amb5v4iXroGSfF7QsA8KyhFlAAAASZmNkhFJRnhoiFkkbid1AnbzQRfi/9PyjfYfLQXfMDUqSG0uDptiC8aCj0esIFf0vv/7QGTzAREVGVJp4VMIIUM6TT2NCQP4V0+nrUFgfAypdNYoXKE224w574+n+i7i62j449zxiHYxj0vMXAFN28Ei/uEtvip//MNVsgtNgesAAABDry+agF8pO6ETk1agmht9f1iD78dr/RPu8AroEBFFAAABNfh9gaQ1rkvdgWWqAujT44H+b/yUK4MoqgJvQCmVT9UghYeWbUKNk8Ny30/BYeboBg75AX0w/lw+FAEpVn0OwdI5//swRPqBEREY0mnsaEgioyqfPAeBBARlSaeFRmCADKk0xpVk4wV94oon1hQr+PNvkq//51njC6RibUAAAAMDDukGpRe7GXAyUW6gCv9fwD2pxeW+Jnlo9YotCAAAAE0bo5WG2sQF/OSpv6AOP8l/Fb9frGxEF3gA8h3W+h4aPcqqEcr1B2V9D8YF69YgqfzjPEg8sFBHGA+rdmRq//tARPQBEQ4Z0mkraogggyptKYoZBCBnRagxQWB6DKo8x7VEID1ZW3sICqiEjLPl78r/k5eAZ0dQX/AAAAjzJ35IhG2ZdamBDFBM2oD7ff6AtNbQQD/OLREBMI8g/FAAAAqef5ePAXKCevKlsFTg+sJyf+XfyQf8ijuEOgQDf8AYMSYLDNoj0sOpv7huFv2+safzZvmZ5lcGgwcFooBY3lqTrDkbS3DKhdaC7voAOM+Rfk7f/lH/+zBE/AExCxlUewhQaCKDKn8x6icELGdNrCWhYG+MqVDFCaTVUo1UwmsAAAAWbfz5yguUbrYCipuoFePff6hNHtx9/OszODurSDaYAAAMLDYqg+avVOqaCJu3WECj87+Xf1fnI4HDIHGwAqSXbrQOEbpZvgFlCbawrU/r/Hu3zB/nXmaCZUJCOOAAhXSqYVifdZRfXBotQIH+Ofj/+zBE9wERAxlS6eloWB5CSo8wDWED/GVN561AoHkMqbTAtYT38gq2i0Ch2sAAABO26aYA8x906RTb6g6JfV+Rn+bOycswQxqwPZQAAAEJqTeh+SRuPhwF1h4w/iX+I/4/18lrTaNg7GAKTFvq8RFJQ/KEZNXOX7QE1vr+ATfEeR+42g40kACi22qVhQbRYlusPqfyx/mnKdmul3T/+zBE9IERBBlS6Uw4yBwiOl0h6icD0GVLrCGg4G+JKrzANYRnBoB/4AAABYT3YQlhq8pi6vgpL/M/FX8g6paQiGeAW+gAAAEA/4TFgqhN5y3AgGbeBd+nntbswKCLALpABOJKykwPinYEMPn6gmyH3/KunkIMPZQAMqo/F4gD0aFtePFsFTnwv4nndfTVhnJ3B4BtqAAABSXu4uD/+0BE9QERHxlT+wlQSCDCSo8wLWEDvGVT5aGhIH8MqXz2KUTpuFL5H10OsPq/t+Z/mPR7x6hhUIAAAA8PZ4xDsMTdsvZo9u/EH492fkXBTSAZwWWAA8q/ThsC9ZFRyQu2/gDl/N+T8JyUPAPDhITrQBKdnYBPE2uc9TQEm+Ef4V5fs1KjAVXh/AAAT7E1QWHva+AFiy/6E62vv09rPIRCA4RdQAAAS2rasCcUm5YWFdnBotjT8P/7MET8gREBGVJpbGjIHyMafwWNGQPQZUWosaMgbokq/MAdhKdHP6jaLReGqwAvbalAXFj7Y6RTa7+QBV6ft+EX5OHcIVGQHtAAGlSvw0gDo4odvmnP7/gfPa4WrVzCOMAAAB3P+ioNn9gpcBpHZ9Ae/P/O/IH6ZaAd0BwaWgAAAelFOyEVBY9X1v6NO/AfxHX2a1BRBgCASSAA9P/7MET7gRDpFVJp62hYHwJKb2GHBwOsVUmnrKcgZQdp9QY0JF/hEXlvpTAqjuiE3NdHO5Z2RhpCYcHCMKASeP/NiganDNecWsBwjfEvwblP12eQh0aAe6AAAAZ1bVgyJbRH2AuHP4c/zv0/K9X1HjFHbgAAAC6q+fcPg2H9ehZgqcxv4Av36+TwqtFw1wBEOvw8bQmyFeRa8zoApv/7IET+AZDgFdT5gVAYG+Farz1iCwNcSU/kqaagYYcqNPYILPjvXwzqqICacICsAAjH222OS/E9o9MVAupxz8CXKrcNZOGYwAAAEJz/UK4Om6yjdbAYKK6gPm/X9PyLqZ4CIQIBxqAAADDq5CJwaY3eK+A49hD+FPy3R5RcbhJGAHX/+zBE9wEQ6RVUealoSBqhyl01hxkDfFVN56xB4GgHarzAHYQa4+NcsDpxhFVgFmP/gExf5Pw/4Po94/towcAEq6/rkgVEQ/XlS1AJER/GfgP/brqtm0TB/AAAPBIp6AqIj/sW0VuneAcW5zKczrdoBmQHB4AAAAKmuS6OQoIymE3wpXwCb4HbQkimVQCAiIvok/K3fkpcgqXbrDb/+yBE/AEQxQtS4eBYCB0h2o8wB2EDUFVJpYCwIGIHKjzEiCxP79PZrqqCZQKCeAAP3J5REWCFCdrXF/1DF/jV8tX3AY3iRgAAABRJpKFRDr3NgWOn+AUdled16Yb0caBgAABEPte6cHcahbXg414sKPqDYS+OZvmP63ZwZyWAbUAA//swRPaBEOIVUmlMUMgbwdqPYYILA1gtS+itoyBsh2p89hQsZZzweJXDHvw6n8AMt8e/Huh2cIZAgIYoBJ5ofUIjDhtc5VA9D4BbfAj1frWFcGYgYDgAAAAGdDzmiTLO7FH6aF9fgWl/p+R68XsAeQAAACJ82gooqHKvYb5O2O4V92qyiVuCBhNdtovBUM3KF+vhsUW6APN8j/Hj//sgRPuBEN8V1PnoOEgbYcpdMAVhAxg7SYYs4WBjh2r8wB2E54WsAagC/6+pTsD6VD+7zdiQOTQwfs1qlqlAYeAAAOtxrar4PwRJ1DK6BknqGf5n5eyjeiDRgABlNZ9wyDYtthY1QSZKfT8B7a/108A8OEg3AABVFdt0Ipfsu/oEyP/7MGT2ARDuFdLpgVMIGuHKjzAHYQOUVUmsLEHgaQdptPYULL6ABCb7/kMK4M6AgPJABnat7KUw1mNlTQMlHF1/Bj5Ts13fjebiqAAAAAld/7lQVGj9zhrJMY5nYIi2V7NcBAPDgoTRgAAAOt/wI4reyj9YORzp+AU7f+mCBthgyAPGFvzxUPG1Hy1YsGYlqgKv9PyPqrgtIY0YAP/7IET6ARDUC9HiLDk4GiHafzDFNQMEK0FmvaTgYodrPPWoJNPej8kJXqiAi4KAwnz/nAGvzv5FhpBnUGBKAAAAAsXBlJAqLzrtLYAsWegPM25SHcGaAUHgYAAAKfVLaYlI0zYbb6FLLTb5oZct+qAcIdQYHkAAaEv+G89Y7yj/1KP/+zBE9gEQyQtTagFYCB7iOk09jTUDIElP5JjhYGoHajz0nCyLUB9vkHfrtwmQg0YAJySpgO6yuSnKGJ/zvnBP7fyC2wttwbgAAAAdNnforPRu5RPvgRI7dwnB/L87lE4LGALQCg1f3UgYxSGbZUywCDb6/YAB+c/RDOCsgOCSAAtHGbOkoWF1aL4Ch3oBOj2js1fcesIViAE1r/P/+yBk/AMQ2xHS+exRqBehym08C2UDJElEh7FBYF0HKPDwLZTHpmNjdtCzB6c+n4O7f+Sq9414ohgAAilnflSBVRA7ocUhIesQF9P64aAV0AwaBgAAAJmHbchglXFx31KnfFz/wlfR+uSB0hhEAbsOt+8J8Vj9yA1o076g6Kyv6NML//sgZPkBEMoR0WHpUZgZ4dpMMedRAzhHVeixQyBrB2m88B2EmCMhABif5gIsTlLvKKevP1z2+wEzfO//lXr3jZjDGAAADZL0IQXCL7LQ6B9QAZL8p+rSi5BDxgAABO/RqQ3UUIcOEC30vpB17f0+4WUYYVT22bL5Z1K6AdkPcPJ/5v/7MGT0ARDdC1Npj1KIGmHKnywHYQM4SUGHgUwgaAcosKeoXHTwDzIGFYYAkr7Xq3LievYb4LElNf0Q6dn5GvcLsKIYAAAHI2Xodg6R3KF+vALIvwPqJlP1yYSoIWEAAENlSmADiVEO7yygyvyD7gvtp/VJDIAgoABVCpJxbBVRKL+Yxf1BG3fqiZaQAQQAej7h4hkTQl9cKI4FA//7IGT7ARDWCtP561BYHIHafzwKYQM4OU/ngUwgXocpMDeoTP5P8SH///lG9wtgwjgAAAAlljp1MFjyzcIC/+B8RtHbq/PROgBtNNAoE2KGfK6pgzqfGr/DTtn5DXi+iiLndcQ0QUSw/cqWwFlHsEZbnspVRJABAgFiNbnBrhHM2KT/+zBk9YEQ4AtSaexoWBnhyhs9hzUDOC1N562hYGKHKXT2FCx9UEzX5T8Fr/+SoQbQgkABVhgd2IQRm5nKsF2fTAuSn8x5eTDaBDBAAAb9tDMFRmeLCvXQdf+P/gS/9dUErDCoAGjOelSBpW3hU6ln9AeTV3aoKJWGKQRKf/TMTwrnUDqdAI18SH9wP/9d1wuwosoAAABwG3gWZsf/+yBk/QEQwgtS4eNpmBwB2m88B2EC+C1Dh7GmoG4MqPTwKYSmr1wUEb1APbL89llZwZ1BgkSgAAAKb+QkILLb7t8K0XxabzQDH/V0xwtoMJBKoWcUfjBETQgW7AIN8CAvlO3XhhshBgIAC+3dSFEsP7sForb4Q/iW7/kV1wdQocYA//sgZPgDEMAOUuEgUwgYYcpMHY0ZAoA5SoeFpmBohyq88DWEAAAfM2906BwZZxNwrt6AAiT7/kHRUzExA2fV/wv2WXlZB9c5VgBH/UHRL5Y//VCuDIwKCkkU1vKmDYwNq48SP6w6p5Xn9XGEzGCKAIJN/CSInaVt2KmD0tUBctz37P/7IGT3gRDRC1JhgHsIGgHaLBnqFwK8K0OEPUSgbAynsIwcjNSXARihqQAAAEQ5QuSo27TCiLegAwvr7su7IQ0A7sCg8AAAAANI4s6fl0KJYM15UtYFFXoDH4guVaQkQoVwAyu2sWJuhTx3nvYUiyn5vwvRLMEQ4QEQUAC/b8T5QN3/+yBk9AMQxgtTaYd5uBfByfgZ5ycC1C9Ih7FGoGOHKHEGHNSxMg4JlHrCbmvyL1fqjQcYYToAAC6YIbrUHph7Q5V+oEr/X9fyDrh5B4cJB4KAAACOpWkKIvLXZKY0Fztw8H/mHX+roJEiQJK11/sYC0qoEw70BjnNXNa4aAd5CAii//swZPMBEMQO0FmpaagYodpMNYcZAswtR4S9ROBgh2is9JzUgBUlrrA1ha+sovrIDSjQAsW+P+U/VfaAMKIzAAAAFWL9pAdAwBYLHqAe2nn9fJwzBDqDA0AAAAAPoGfRWYjcdDga2cDTKgZ/LdLkMYFEqAG45WwEQ4OWV/cPB/K85lOl2gGdwcFogAzHvs9OYwEtNhEw+j2ioNg9//sgZP8BEM4LU2jPUTgcYcp/NYoLAvgtQWeZRoBehyl015xcnsr+tYGAUIFwAPzX2IjFtWUS31ArRp2aee1REhEQFA9FAAAAUO3YZGgTMbu59yhv6ITs9zur9ajAADAhANbxHIrb8XfUHfyvbqh3CJcJBRcd4pdgRSwq35gQtnI79//7IGT7AxDXElHphlGYGYHZ9GEtNAL4LU3HhaZgYwXo8PAphB+z6u39qi0GoGA0AACu0XvFEh2c7QJxx6g2Ev2ZTkGZwZnCAUAAAKHZ1lpXQI9QsoCzlQVyGtwBEigMD5hzMaA1q1A0/2BSyz9uroeIBXYIBgKAJoWRkM0q4uPGpU3/+zBE94EQzwtSaelQKB3h2m89ijUC5FVFhoBQIGyHaj0GNGT4vrCjRyn/kXEAIIBKAAAwq34Fh44AwTvUAqT/q7dbu4REBIABQAAAP9/NejGdrmyPFPXl9c+ABF//7DEI0GAWlGXwLjj9nAfjnoBpn/63dwhmCAAm0jN40wHRxQ7aBgd8FRb/+qpVgFVAYAAAADSGstkILHjhckz/+yBE/oEQzBXQ4gxROBxB2p8sDWECmCs/J4FGAHCHajzAKYT3rFVaeElHEDgAAAFarZSlGlXkSKDp/qATLa/1cnpBIxABYrK66uuBIkA/u2WuXWP6ADCZuhzCgDADJrgJMEiz0pH1gnCW+CCX/6+RsQkQgAKgdSmdlWWke69jCIjf//sgRPoBEMULUmkgUZgbQdpvMAphArwtRYSFpmBvBWm88DWEDYtFA0xQB6d53EfkhGu5RPuCqnqBvHP/1aYXUYARlQ/NkoXqbS1lBCReoBrpwSUQAhPe0gwshXTYXN4B419QNu//VWkEgIACZT1sBQJa1B1fQBw7/r5CHgHeAkAAAP/7IET2ATCzC9BaCWiYHMF6rzHtUQJMK0WGrUCgZ4WqOPA9hABotZrWCGGt2KP9UJ1PoAOMtoAw4HgDy5czSUBUe4cwbvRBIyj+zKe4b4YAWJD1voZgqGZYWA+zCST+oI2uBVCAQAPPhh5QwdBbNJq1DN+Np/9cFG3FACAAAF72Wkv/+yBE9QEQxgtQYatoWBeBao4wDWECqC1BZh2jIGoFqfy3tGQNlbYnQcDZA9Qkv//W7MDLIOARgAGdSerYbFL71vI/za9ADjPzmuTCSjAFADWi41IkRT3GN1NF7fUHQ9/264iQwQAFZLu8BRB4j3gYykb+sINf78pGw4AwAgAAD3Wl//sgRPQDMLUL0OFgUZgcYWqPPAthAnArQoetQWBbBeo49Kgk8MYHUx0IB5s/wDb/+TTodowFgBetrjUMwjckEzA4Z8ACHv3ZauiWCgEAHX59FayWsSiZlQDk+BV/+pVhBGCgMgAAXgm7Oajq1dAS4oegCvFDm/B9UvIPDBABQAAAAf/7IGT0AxCtC1NxgWmYGcFqTTXqEwLMLUKMPUFgYQWocNeoZF6npsApGt00BiQr8B3fVhAJGgCMF1UEgvrUPTfUDJ//5D3anZwh3BgDAB6n9syIsqXMAEAecC1fGf9akgAowBjAAAAVK09RKIfKp/1CMEun4bqd3CIcIAKAAAAATTv/+yBk9AMQoQtQoi9ROBbBWgQ9jTUCcC1Kh7FBYFkFaGxnqJS4NoRcSKA+nxncInfKBBIIQAgAXTRNLDlCg9WNSvYLme5/w9TQVNBIRwAFUEJKiIo9mis5ED8L7NNhCIEAA40NZMzV0xuW+A1/3aJiQmYCQfgAAAADWaFgYBSC7mXD//sgRPiBMJ4LT0ELUQgYQWqOYYoLAtQtR4whoKBUhWkRhigkN8AftytcADFAdAEyPyVjour+TfqDsh3/BdfuH/GFwANNcV65gHQwLa8UNaX++O7ZqYwAYIAgAMBh1CakPXkgf9YV6P53L64W0UDAAAEo4p1lodjFbimlf4X9cYIUDP/7IGT7gRCtC9FbA2gYGEFaPDWKGQMsLU3ovUMgXwVo8PW01AMAIpShEBuuKm+JD/syv+G/GAoAAodpuIYa1znu6CcF+UWRgCigaAAAJj41KB4d8jb4NzcP1fYfccaAAAAAYsKt6MZgrYQYLnKz4G7PaY0A4KAwAratUCsSaZD9QMr/+yBk+wEQsQtOwg9owBdhagw8xTMC4C1FhYFsIFcFqLDHnJT+cy8dGzGEwAPC788YBuoYE+Gv4l+3KmAAWIAgBFXLijTMf0CQd+/XEODxAODUAAAACUq/9Uw0PFgJ3K/w3ZqjYAIgGCLWr/1Sc1PwO353VDyFTAOEDhad+VEJKIAy//sgRPyFEMsVz+GgFBgYQVqfPYUFApRHR6wBQCBdhWm48wjUYJTp+D5/XaEAGIFAAL9DKhiT/Ob4Xr9mW440ggEAAAABJGx8sHwbH7aExmU/KYJpAUIgAnjo7ieim1dfoBozX267cP+ONjn9Y5B81e0rU6/YpssqYACYoSAB1hIHdf/7IET8gRC6FdHqIBQYGOFajyQHYQLAVT2GgFBgVwVrPJAVhM1/UB83V2aneAh2CAbAAAAAJ31gIYm3Yo/1fwvbldEAIKJAAiDC0BRPib8JH5/L/cfcQWAABMxGwFiEXJIF2hnV2arqHMUACgqa2hMjU0x474BNo7td2F+EFCZ0ZKr/+xBE/YEQjgtOwa85ABghWr8xAgkCoFdDhoBQYFuFaXD2CCzhQMosIMOQc/lygAYECMwcRhzSoIz/iT089qmIB4kGBgg78KypEFTps7dpu3aK1FiAAAjRxzY3ABRBOJ2IbRq/iD9cTP/7IET0gRCnC09ZIGiIFIFaXDDCMwJALUGEAOIATIVqNMAJhCjBBDpzu9GMDqU8QDzxG5TnddaCbEADoZitoZhF5RIg/EdoCG4ECKCfTSgrYlF/OGKbLc9qghTgACAAxXaiNCdJ1WswLVo/9lcLbDAgAGGX4x4gI0IsRPCbfEe3XXD/+xBE/AEQnxJRYUAUGBghWm08wjUCXC1Dh4VAIFAFaTDWCFxJBQB0Zx6QyhS6IHsDX+I2uFvGGBb3LpAucPJcBH+E/CWEJmhgBhUQUruI8BncpDtgEG3xD/66isQAAIaLiBXgeB95Af/7IET0gTCHC0/Z4FAQF2Fanz2CBQIMLUNngKZgVAVquPMIzBixmfy8sEkEACLFuUiocjZqoETfHNIHKIEDVOrRBcaXDQhxsr3KqYSYYAuCzX3bAcSMd0uQHm/F64a4cUz2a4hhroE0wh/HuWbQagIAyQO+wOYiG5pVYBTeV/9szeD/+xBE/IEwjgrQWeBQCBUguk08DAECdC1Bh7VAgEaFqZDACYRFJ2oGYFMM2xAbjyR/1/C1rgcogEAAAyJ3Ps2lGgd+FjBQWw36k4JIGCG06jG4VzqO3QPHM5qiZagAEAPPtUdCWX0L8P/7EET4ARCMC1BZQFAYFoFanyGCFwIkK0WEhOAgToLp9MMkDEx7X+vSBuhiAm/fNTCmOSzXgvLff8fVpYSAIEAC5tO/h+SEr0QPwvlP1aUa0MMVffsQUSw/vAtdSz6+cRJKgAAQx0IP//sgRPOBMJULT0EPKQAR4OpULGwBAiAtPIClRCBMA6p48awEwRLXlzZGNOn9MTWACV54W8GD+oWYKHtXetGHGGBAAAD8fT4zIRiMdbgDqyv6IEEmECHGvqKINcUVKtWBY9n8rWw3AwAjMmtagC7IC94GMnO6w35b7DWgCD8xW9E4Wv/7EGT+AzClCs5B5jmgE4D59D3mEwIMLUKErOCgSgPn0PC8DPoj1ge75aqiByggQAKlcfVeNv2DNBV/X+uNltBABT1/58boWaEC36K8t2xwBMEAWddyVE7Wc6gECWU/VVQWQQR4xtbi//sQZPqDMJkH0FmRMDgUgVoLLwUTAiArRIeM5mBEBymQdggUqYXQ1lEVhXbqggSQYEAFCqv6LsKCqwIeERb5d3y8dDUCDFGbBUYDWkPbA47sy8aLgDAMdX137miKtiA3fL58L+jqlED/+xBk94MwrAtPIiw5qBIg6dgN6yECDCtGhbzkIEGD6NCwjMQA+r11ghgRQPciJA0/n9GJhSBAQAAAIzLT2MhIBtNVvQRP/BflkWJIEGDbq7aX8rX2NVwEP6OemJiAA0u/eggmFxO1Qv/7EGT1AzCRCs+h6BGoEGFqZDAnMwJkHz6EvSQgRwcnoQSI1PEvmf64BgVHBAMT1SWXyri49vQkThq7VZKJIIBAAIy3pdYKhg/di0PGPkH/UGinAQQb3zCY4Vi9MbrUF3dfY2wmxAAr//sgZPMBMKoK0OHgEwgRAOoUFekTAjgfQWZBISBJByiQx5yEE4e9oZhG9SJCl/wGd9ZIDcBCFLe6UFa5Qp74SoOU59XUHIAADto9R0J5O51ACA/4p7LhEAAups2u3AdDGDRfAsPb9ETDbDAKJXa1SGLqg6Ub3Aec+EMlQNs/LKEMm//7EGT8gTCXB8/Z4ymYEeD6NDDPAwI0HzyEheBgPQPnoDgwFEvY3hQbK89rwSYgYALoednOgVrItQJxz5O1DEkBCGJn6DkGD90maGrdmuFgJBgBUEW0MCgIWjjFP/Lr0QJwQEBIGvZ6//sQZPuDMKIH0WHhQYgSYQnkQSBDAoQrQIeATCBCA6lQ9iBMO81XjyQkGfj/UoKLWKAExf5QFxw7kwg/wl7RZRRQRq6MGIPyjPQDjmcy6CTdDADJg7+6FuEQj5kxQgyUwuhA3QggpH//+xBk94EwkAfRWeBgCBGg+fQx5iECIB9AhLzkIEWDqBDwlMQPyYmuxBe8AGO5bupSBxiACjP7lQXGm9KJF7fgR+QshAARCmq+xPBrVmMyBU/8Ly1qFlEAFolPzyD7zL4SjPyTaQSUIP/7EGT2gTClCs/Z4TmYEIEKFCXlIQJcKz6HpEagR4OnYMwghMGjbOMyFRGOHIBGtXbVbQcYYAIpnvm4pGdMb3A0zCNcEvDCAgdO5APGl9Y/A+ljL9kSBZWs97asXQrlHVhOMfAzm7Ax//sgZPOBMLIK0GJJEhgRwPoELekhAjArPQwOAGBLA+k5gDwEb1UnYYYMj90LNB937fh1loFw4CClcqCpyNYdU/WMO1tFuFECv61slC9TaWqaJKPDco2wzAwDvWqW8AokpfOPs5HeJf8qIADbTdFwQqrpq+kDA75Xpa2ECIAWrDJBFv/7EGT8AzClCtDaTDhIEgD59C8MIQJoK0CILKFgRYPnkNewhMOPTGTfEEyJMQgALKGTkpFXEpLnu3XwDlcKBIIAGaMe0Red0wjLfFcDCJECAnJwGA2auL/y7Za2izDAC1sdNhMWn2Mf//sQZPgDcIYKzsHwOCgSYOnoPCsxAlQrPoewpqBBA+dgnBiAyAqX/AB9KJMOEABXJgD0La4OBn4QvriIKAYAARIFseortOrkx/ks0dEiFEArJusFREvdj4qb4g/HFRQcRAB1S6BEHaX/+xBk9wMwjQtQIa9RCBCg6hQ8DAECHC0+iQ2iIEoFqBDXnEyBMOwvl/1bQS0UQmzDLv2RDSpVUBT8i+UAhSArVEjK3SoOn/C4fRDODK4KCgvdvaRBU42sAx3xLpVgECBAoBisP6PpCP/7EGT2AzB7CtIh6ygoEQDqVEFnEwJgKz6HgOwgSIPoENekTMDd8tbThRLBRAkBW9WA8aXuxkKv8V8qggkAHL1ICl9aBOJPiBfX2atcLMMIDa2R1lGHH2lXED/gD5aAEEhABomGgN1w//sQZPUDMIgLUKGrKFgS4WnoPWI1AggtRoes4KBEA+jQ8KTMjLfEHVAMDNAOCAAAABYTaFQPIpO8HTnxTa+AExPE6Y8WHoQl/UF7a/aLeOIBYfmcJi0+xj+gzO1CHqWxgBhhgDMKmgH/+xBk9AcwhwrQIYArCBIA+jQhjyUB/Cs8h4TmIEcHJ6EWCNTGegTCb44+UsYsoYYVoqWnz0bsQO3wq/4Ll4AEgCSMbAzTBcW+IzadqJqMIQz/7VaGhVWS8AY3wNtCrYAQYAF76i1eof/7EGTzgzCBC1IhYGmIEkFqNDACYQI8LUCHgEwgRgWnoJeolHb4n/w+44wg1urSA6E9h+TOxL5aAgCBgCkYqDJ/wKop+Kj1sWMQQKoL9AeBg9xiQv8S60AQwIAzEUP1WJvxc1jCkDCA//sQZPKDMH8LUCHhUBgR4WnYDeInAeQrRogs4mA8hahQkCgEZN7raKYxvSjMl8H1QUCzgIA3WwbDvhC+rSgXCCCElfCora9AyOZzXYEECCAEIg80cRmZXA9vjywsAgABazWYB2MS96f/+xBk9IMwlAtRoesoWBEBakQdZxMCHC08hgWgYEeHKJBWHFy5ux/hOXaJAgYAwdi32Jga2twDQ/4XqbQgYANMtNC+AwPVUJobfN2VhARAAB6Hf98DYsgOJ8kdpgGBgBm/uqjLSulgBv/7EETzAzCDC07A4CsAEeFqRDwnMQHELTkAvUQgSIWpuLCUzBj41fYnMAAqz2gqNHphsY+NmsgbQgYsGbapKVMco8Lt8VdaTEFNRaqJgBhgETmPyxl/qE0n+I8cFlCAEOk9xUNn7oWa//sQRPODMH8LTyEgaAgSAWo0KYcXAhwtOQK9RABJBakQtIgsHbuiQGMAgH78eh/rwFHvgseSiWhgA87cIi8tvObgFeWqTEFNRaqqqoUGgGAComdFB0bmVxk3yduKKKMAAyylAYRX43L/+xBE8wMwcwtPISA4GBVhan4dglEByC09BYDmYEoFqVCwHYTfFZm2EYIAQOezlg9q9CdT8BeovMDfbWwFhg/QiRa/CNVMQU1FVWUAoGABJPgWKtdMNkp/J2KUQAAB95YQqYMrzio9D//7EETygzCGC1AhKFAoEkFqJDEiNQGwLTsEgOBgSIWpEMQI1PyZiAkBdUdr+gnTggTCb4zsgEogAtVndqhWd93ALHPi2UxBTUVVVVWAAChgBM4IfsCYd8i8cEjBAHhA3dYFRo7keBya//sQRPMDMGYK0KDmOQgRAWp0JAJhAdQtPoSBQCBChajQlBQcoAEQD3DZxiCjfrrD6n8kv/XhA5gwAIV2JGHN6VRAOey6TEFNRTMuOTkuAxjAAAu8YQNevHoW/H/3AbCAAqT74VENrcj/+xBE9oMwYQtQICA4GBEBahQsAmEBjC04owDgcDyDqVCwKMQNP0YgRAAvvQMCb0A0SfHj1wR4MABhy6Fg6rp1/gkDllpMQU1FMy45OS6FAAhgE2ldwOIfEct8XNYw5AgA2pO3C+dO6P/7EGT8AzB5Cs8g7DiYEmFpyBniJwIQKzyGPOJgRQWoEJC0DETtdCAQASCoLQJPTECX+IF42AWEALTZeKSIAltahPN1VUxBTUUzLjk5LjWMABiADSW5+LUgTCb4jQUWYAACJNUFzHvZ//sQZPwDMHYLT0HgUZwQgWn0JechAdAtPwQw5CBDhahQ8JzMvHSZsgAQIAmioTmIVP0AVobPl9o2IUAAPiRqg6Bh3jwwTEFNRaqq0RCAABURi4QgnrhdvkX/XEwCwgBxVbOVFZFTDR3/+xBE/AMwdwrQIelQKA/g+hQNjBMByC07BTDqID0D6NCFmFSoBECBgBC/kgUCWtwIQ78QTvq8oAoAgBi12ZCJuyLT/11MQU1FMy45OS41VcAAIKADVhC76AiT4v1oswAAjcRsyxIeGf/7EGT8AzB+C0+hIVAIDwFqRDAKAQHoLUCDsEogOIVn4LAVhHAANgAhAVDHQDQWNLA1ij48f9FkDUAAGZnX+scIKnwVUUxBTUUzLjk5LjVVVeEQwAAI2+RuDNKhV/kmbgDoAA9W/btB//sQZP0DMHkKz6BsaQgQwVnYMC0DAcwrOQeBRmBCBaiQ9YgsY83kMy2EgBBAAybR8i86gLBn47+uJhsDUdgFxZfG8MS9TEFNRTMuOTkuNVVVVVVQIAgAQA0NA6N/jJtX6oWEAAAOawv/+xBE/AMwZQtQoWA4GA+g+hQ9iAUCHC03B4WgQD4D6JCQJARgk9MYPUAAJop3uoRdagTI5f9fjAmAAKhTJdQPI6cBI8pMQU1FMy45OS41qqqqqqriDAAAQVsW/KBLXCVXo4oooAAs7f/7EET7AzBwCs9BYGgYDqD6VCwIMQGwLT0GgUAgQoPoUIY8jE5URT7P5F7akACEAPEi0BQz4UfLcSYAMMdsS0Idq4KG1UxBTUUzLjk5LjVVVVVVVVVoIKgACzZnAkCGngHETXCQCwAA//sQRPsDMHMLT6HhOBgOAPokICkDAcQtOQGBQiA+g+fQt6iE6fWgGAta0BEkaQQCAHDk1EYc0wvlJIAKAAA89NBA0DGVTEFNRTMuOTkuNVVVVVVVVVVV8AiAAJSK8C14xelpBGAAABn/+xBE+oMwbwrQoMBRmA5A+jQYCwECFC06h4WgYDSDqFCQoAxzAiBB6dB1+MABBgQrtiV+gHNlYSAEAAEgk3qE8NdPED1MQU1FMy45OS41VVVVVVVVVaiAIAAJvLdci0/7AkHYgIAABP/7EET8gzB9Cs9B4TgIDiD6BDAFMQIwKzqFJUJAOYOo0MAszJrUBwbfEttUECABZZPjxFfWoMq0QBAQBf6RqA8SfoZP60xBTUUzLjk5LjVVVVVVVVVVVVVV1AgAABqOv+BYXQIG1KQA//sQRPoDMGQK0aHgUBgOQPpEPMUHAgQrNweBQAA3g+hQwLDMAATt7LYNwQcsCx34BGTV74HQhZoEEAAFTdR3mrpho7SqTEFNRTMuOTkuNaqqqqqqqqqFAFgAAAIs+wIhavYBzOQGQAD/+xBE+YNwcAtPQWA4iA4A+hQwCzEB+Cs8hYDmYDAD6FCArAwRt1BlVBVdeAEAAZFDcJ4WdOgq/wrAAQjptgqM2rgQfqpMQU1FMy45OS41qqqqqqqqqqqoEBgACaq+9Yqr/BQ9IhAAAP/7EET4hTBwB9DYIFCIC6D5+BwKAQHAHzsEgOYANwPo0POkJAYWbhICLXgqprJABgADY+BEN66AKNJGAIAADtRfAYbg6kxBTUUzLjk5LjWqqqqqqtoIAAAO1lzrVieFctQfN1woYAAB//sQRPgDMG4Hz0HgYZgNwPo0PAsBAZQfQISE4CAwA+egZpRMcdeoOw2WAreQAFDAAjF78Rn0Sn9UkGICsvj3FbVwUPa6TEFNRTMuOTkuNaqqqqqqqoCQUAAX4yr/0IElEoCJI0AIEAD/+xBE94MwcwfPoSdgSA1A+eQwKgEBlB9AgSSkICwD6RBwCMwKsRyB5vAStWgOQBI6/G4M04Jz2VoZAAQAENTwxJ/leupMQU1FMy45OS41qqqqqqrkDEAANHsvOjW7ItfqkQgAAAsi4v/7EET2gzBYB9BBADGYDYD59BjsCQF4H0KBGOQgNgPnUMUkJMgnrjUv3am2AKEABg3l+wdboED+vEDEAW06BgNoFTM9rkxBTUUzLjk5LjWqquEMAAAAJ8tuLIJ68BZzRihAIADiS6g///sQZPcDMGsHz6HrOCgMQPnoPAoBAXAfOwS1QKA3g+fQ9SQkGkWN26mwAoEAWl2TAwXa7Ad2WiCAYAAFc8nxPhESLX6qTEFNRTMuOTkuNaqqqqyAKCAHQz1/wfFLhKr1wIQAABJ7pwP/+xBk9YcwYQfPQWApmA3A+dgsKzMBHB9DBIDmYDGD5yCnlIRhZ08EXp7tGMAA6vPhkEHzHAKHspUwAwgAAn31IhzCTaJMQU1FMy45OS41qqqqqqqqiBxAABxl2ECYdpg+GNOGCAAAHf/7EGT3AzBxB88hIEmIC0D6CCgHMwGIHzkEqYEgM4PnYNYUhBCtEX8zbVCwBAgAQiVfDRXMi9uVgEAYAADbBsBDfJE/rkxBTUUzLjk5LjWqqqqqqqqqiYaYAAD1ffkxk21cYfVEwAwg//sQZPaDMGcHz6HtYEgNoPnILUwJAYgfOoCdguAtA+iQgBjMAJInpxEuEHynCAQFcejL8bAvrhX4nwgAAarPweNMs7fVTEFNRTMuOTkuNVVVVVVVVVVVVVVsgCAgANRc8Cw9wtWhIwD/+xBk+AMwfQfOweBRiAxA+dg0CTMBmB9EhQEmYC+D52BmsCRgAB5dJ7DDhGiFdcoWIDeJoDw006Kb5bIBAAENQPI8zqVMQU1FMy45OS41VVVVVVVVQJAgQAcMbUKMUIBgm+RwAIsIAP/7EGT3gzByB86h4FGIDOD6BCAGMwGMHz0FnSEgLwPoEJAoBARQRg56ZYvlcUMAAgQ1BGvxFFspUACwABwBHdAmHaYg6kxBTUUzLjk5LjVVVVXNgCigBBXN/kDX9QJkfk2gQgAAAKoD//sQZPgDMGgHz8GAWZgNwQnIIAoRAbgfQoSBJmAxA6dgoCzMA2+MXy1CSLDAAYDWdjDkim1eSJ/5degEBgAAZ/xqaEfWTEFNRTMuOTkuNaqqqqqqqqqqhABYIAJggX4oNtaAYd8pBhD/+xBk+YMwdQfOwSpgSA0hCeg0AjMBwB9Ah50hIDcD51DQLMwAABc8JcKGrMmyltAFEABc1KVpB7xQ3w+EAJr4g42w7aZMQU1FMy45OS41qqqqqqqqgAhAAA3oRcO0qBp/yL2MWQMABv/7EGT5AzBxB9Ah4GGYDmD5yD1GCQG8HzsGBWBgMYPoELAUzFpV6GnO6eHLKQAAMIALNOBct8RC/x6ImECbvOmw5qob00xBTUUzLjk5LjVVVVVVVVVVVVWCgADyEPpv8dzfH/UFEAAA//sQZPeDMG8Hz0EhOBgLgPnoGA0DAbQfQIWBZmAzA+eQwDQMl2NahmNdMpyqCEQE7PUIQbrhdsAeJABAgCBWWYtP+a1KTEFNRTMuOTkuNaqqqqqqqqqqqsEEQAAIAtwUCXwr/FNGdkD/+xBk9wMwcQfQIYkQmAyA+gQsBTMBoCs7B6ygoCoCJ2CwMEQAA21o1D2rletkCECkehHoDCfGD/IYUEAHAeYXQ1lwzopMQU1FMy45OS41qqqqqqqqqqqqqkAAgAABQdLjUWXb4UyATP/7EGT1gzBmB9AhYDGYDWD55DQHMwGEHz0EqYEgJQJn4KAcBAABBoDBzZlghAGGAEaaxPxR+V/l9uiYABVmUALDmqh7XUxBTUUzLjk5LjVVVVVVVVVViBSAAAck5/UHyLplf4h8MQQA//sQRPeDMHMKzyFAUZgM4Pn0LAcDAXQfPQSBQCA0g+fQwBxEAS00FrarnbaAIKALyNW1pUzmC/AoIgGAAGd24KC7w5qVTEFNRTMuOTkuNVVVVVVVVVVVVYIEAAAB6GoJ657fK0UWUUD/+xBk+QMwegtRIeg4KAug+dgkCgMCLC08h4WgYCqD6BDQCMwOmmWJXC4cysACIBP2bQMBt8K/wB9TTIICg4CsmBel26lMQU1FMy45OS41VVVVVa2AGIAFMptioFjvkf4toQAACCPjtv/7EGT2g3B3Cs8g7DkIDID52CwNAwGwK0aEgEZgI4PnoNAIzHxs9q57XFA1AgAI7OU6gLix9x6VZWBIAABgjWsVU/25RUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVViDAAgAI8yl4rIv1///sQRPeDMG0LTkHgOBgOQPokJSMTAaQrPIeA4GArgmfg8KQMCiDAQAACdXFZtXloSAAAAOp6LUFW/L4hQgV1eYrNbF9qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqoEACCAVqqqDpP2aKkD/+xBE9gMwWgrNKSBoGA1g+gg8KgGBhC05A4BMIC6CaBDwrAwAEAHIwegKHvlYGUAai6tccQz5flogwAACPNslxlID9mtMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqAAABDCv/7EET2AzBpC05ASREIC+D6GCwHAQGQKzsHjUAgLAJnYCeAhH/XGggAAFrMeXAUCVq4UC0fAshcWfnMwAgA2ucYBR76qkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqgQAAAATeXaDn//sQRPWDMGQKzkGgOZgKAHoYHAoBAbAtPoWFoCAugmfgkKQM76yGQCAEGcoJA8aXFvXggCAL55HWNcq4WsBoHW4rti2qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqoAwAAAFcZj/+xBk9wMwdAtOwgwQmAqAiegsDwMBsCtGh4BGYC8CaBCwLARq/+yogMAAClsaag+NckIAQGdlOEIN+XookAl7ExafZnVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVcIEAAAGRP/7EET2AzBfCs5BIFAYDECaRDwGAQGwLTcHqECgLIJn4NCsDNfBQJa+6NgAAABtnrmIZ0XQAiAQGnoFdmW6BAVnsDhstUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVwgwAABDB//sQZPiDMHILUKILECgMYInkYCkDAfQfQIeFYCAtAigREDQEYY4c1ywAAAAXOAllQHmeQBAEEsmjFtfOZEApC2BkMLqVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVZEEAAAKSlD/+xBE9AMwaQrPoiw5CApgmegIDwMBZA88h4TgICgCKCDwsAw+S8zprgaYAAMvRsJGLPYuSAEBIppQuertqABRpjGBhW1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVUIEAAAZyIN4e//7EGT0hzBaBNAh4FAIC0B6BGAnAQFoEzyHgYAgMQIn0YC8DFVoRIAADvBzFpeAX5oBABUM7/xh8K8CCYPZ7cWA60qq1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVWBBAAAcfmcHjIR//sQRPCHMDcD0ClAKBgLoInoPCsBASAROweFYGAnAekgwCAG9FRASAADERNuRUOVq4MB8j8F4IIZtXjEgQXAykLjh5nFTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVggAA4gqguMfFba3/+xBE8oNwUARPQYFIHA0gmfQ8LAMBTCs5CABG4CICaFDwpAzi8AAAYQAoCUHL1LDIAwBiRy42TuG7GA0AAABYJg+esWpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqGBAAAFBJ9Yv/7EETxg3BQBFAiIGAYCwCaBD1ABUEwEzsHnACgI4JokMAsBZN/hXGAFAAAFdSYf5kQLQIgf8m0SCbAAAhEsYojWzVnUkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqgQgAABmN9P8GZGkD//sQRPEDcFwETsGBSBgKoJn4JAwBASQPQQQAojAdAmfgNgCEXBGQAABNe4MAlWrcdoAKh9Sv66m4ItECAFHb/OCojQr1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVZAAAJXkgZpipomGoAD/+xBE8QNwTwTPwGA4GAqAihQsawEBOBE/BIEiICCCZ6BgLAUBo+3vQHjQ9MI8ECle7r+k5rBdmhBNAABVkFui8OXqWGJMQU1FMy45OS41qqqqqqqqqqqqqqrACAAACYdvqCp/8FXUwP/7EETxg3BYBM5BAFCIC8CKJCwpAwEoEUEBAeIwIAIoYJGsRoQACTubsxeWzy5ADpodwhButAo//H2AAAGR2YGFpM/F1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVWDBAAALUJj//sQRPKDcE0EzsBAOBgLwIoUMCsDQTAfOwSARmApgyfQ8CgEwUGqKGmLgAABQxbG0O1qzqQAGbhAnxPGDgAFX5woIy5pTEFNRTMuOTkuNVVVVVVVVVVVVVVVVQ34xPAkMaZAvJQBgAD/+xBE8wdwWQfOQUARmAvgifRgLwMBJB85BQBGYCmCKJGArA0GHXUqCqIVcMQBgABe1rCMGegHNUwygAAYrFQBURL1eJVMQU1FMy45OS41VVVVVVVVVVVVVVWSAAFaZtHqD5L/AatUKP/7EETzhzBWB82pITgYDMC5+CwrA0EgDzqHheBgK4IokHCkDBaAAFJT6wjeFr1I0qgEs5hUn6hC+vegDgAAEfd+zuQ7KkxBTUUzLjk5LjWqqqqqqqqqqsMIAAAAQRX5AG0IH2URwAAR//sQRPIHMFkHTkGsKQgJ4HpULAkBANQfNqWA4GA0g6fQkKwMTm9ebGlWCuFeQAUC0b8XhW4MrTEQWwACS0PZaF61ZgouTEFNRTMuOTkuNaqqqqqqqqqqqoIMQAAEAk/FkekF265CAmD/+xBE9AcwZgfNweBBmAvgudgkCwFBNB85B4DGYCiD6CDwCM4ACS588AoQy4cUggAGWP/SI3CV6rsLcAABuB+4wMUtsLpMQU1FMy45OS41qqqqqqqqqqqqqmIAQAAGikFxj4m5eUZAAP/7EET0gzBIB80pYDgYDaD6BC2CEwE8HzangSZwNILn0RAsBQGcCsAZBC9RhnWghAARHNw9Xj1RIIsIAC86tEVkV6YV1UxBTUUzLjk5LjVVVVVVVVVVVVIEAAAIeirHaQ1A19SwCAAA//sQRPUDMGEHzkHnMEgLoIokPCsDATwfMqeE4GAyAenQgZQNFmwNJSzO4eYwwALrPZ5II/AC9ekEVAAFKi5WTB02SuEXTEFNRTMuOTkuNVVVVVVVQCAgIAZjVXFxLBMomUigcgQAGj3/+xBE8YMwXAfOQWARmAwg6fgIKwMA0B04pYDgYCaCaCB2AIR0JAHc6d9TdSCEACude0fj1gu7TRQJAwAFt0kLD3t9KtZMQU1FMy45OS41qqqANGBADqZF8E4SROroOv5XXCAAAGTa1f/7EET0gzBFB8yB4TgIC+D6NCwHMwGEHz6FgOIgM4JoEMCwDYQUd8SPrhKIYAAgTazohhqerHYf1LYYgbqMfIibVoDCakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqoAQBAgK+H0pwIb//sQRPUHMGUHzSsKMEgN4PnkPCsDARgfNqeA4GArg+nQkAjML6g5AAAH31B8i6YV1oQIgECJzR2Iej8CIAMLV8GIX5rVTEFNRTMuOTkuNVVVVVVVVUIIAAAJyKFBn4wXy0TDiAABglD/+xBE9oMwXwfOwOBJmA3g+iQwIjEBVB8yqADGYDWD55DwrAxQwVCcKXvpoJgQAAGRXUNxCAqZrpIIIAAZWNVEGAypcMpMQU1FMy45OS41qqqqaQgAAAe182vgO7EUNqaDAgICFuPc///7EET2AzBmB87BoFmYDICaBDFgBQFYHzsFgMZgMgOpUJQUFGSlgWwXZ0Q6ogB5VNVAEIHYelRD0g45ACXqB1MfXAUflkxBTUUzLjk5LlIEQAAULO6sPTCjpiB8qkaSwAA8VI3ZKUTa//sQRPWDMFwHzsBgOIgNoLnYLCsDASgfOwUAxmA2A+fRBhSEtAMO10CAMAAAgV6kq3V9AObVAoCgQBNbXpAgwh2uKG1VTEFNRTMuOTkuNVVVVVVVVVUSBEAAB0PGgf8Ltl5KJGGAJ2H/+xBE9oMwZwfOQaA5mAugegg0LwGBdB89BYDGYDeD6JD0lBSdJi0+wvDmsAMCAgB34VC+hU/ogJQYIAap9xhRXZFwu2pMQU1FMy45OS41VVVVVVVVVVVVVVWSAAA9k0BxD0Aw7LQIAv/7EET4AzBsB86hoHmYDqD6FDApAwFwHzkGgSZgNQPokMAsBIAAXEqgGAtVw2EKAwABXU3Nh0ihtejAFAAAesWgKJ8TKkxBTUUzLjk5LjWqqqqqqqqqDFAoQAXpteLy2QfnKUqIgADj//sQZPmDMH4HzyHwYEgNAPnoRAIzAeQfPIeFoGAwg+dgF6iECNBZisuqHtQiEIA125FeIH0woEQEAkUCn3U/z6csga+uTEFNRTMuOTkuNaqqqqqqqqqqqqoAUBggCksIQb6Ac2utgBj/+xBE8wMwVwfPIaARmAwA+fgdhSEBLB89BQDmYCqB6WCRnA4ACtaHMVncMwBgQAACkqRQM/BeW1dkgYWq3JlCtmVws1VMQU1FMy45OS41VVVVVVVVVdIIAAABiFrBhPiBfL1gNMAAJP/7EET3gzBhB87B4DgYDgDqBCQpAwGUHz6IgWZgM4JnkYCsDFv2LB7Vx9lMMACDHfh+ISgUa0WQB0AAoYD9NaGhVrgKPUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVCCAAABAIPyTI3Czst//sQZPkDMGwHz0HgEZgPIPnkYAkzAcgfOwfA4KAwg+egp5SEGQGwAEZJe3wVUSN4jYEEAKKVxC3xW2vg2AApXkQcmqHFTEFNRTMuOTkuNVVVVVVVVVVVVVVRCAAAB0xlXCpf4CPlJgL/+xBk+wMwdQfPQfAQLA9A+eQ3ByEBwB8+hWDkIDoD55D4iBQAAAKT1ztAuMUxCGGBAgAhmvsOwKo02UAMAAaetQGK25lMQU1FMy45OS41VVVVVVVVVVVVVVUCCEAAK2oGF/jJbKxoNf/7EET3AzBeB8/AoDiMDcCaJCQrAQFwHz6FASZgOAPnkLacFEAAXLbbOkFWq0A5IAwGAALTHBRvUK9VACAAujHxUDtcPExBTUUzLjk5LjWqqqqqqqqqqqqSCAAACi1HlCaAD5etACAA//sQRPUDMF0HzqogOBwLwJn0LAoBAXgfQIaARmAsA6kQwJwEAoYsjgWHoRchMCAgSy/tg+ZwHnNEIsACoSzAeGj0xUL1TEFNRTMuOTkuNVVVVVVVVVVVwwwAAB41fB9fsB3ZbInAAAD/+xBE9wMwZwfQoWBZmA0AmdgMTwMBMB89BoBGYD2D55DwoMzLdiQc9MeaIMCAACWcqYQjP2Cr9esAmAABR6P3Fq0qF2VMQU1FMy45OS41VVVVVVVVVVXCBAAAB1qRcUB/oFHymeAEAP/7EET1g3BgB9AhoDgYCuB6JDArAwGYH0CHgOBgLgPnoLechARhhULAs/huEEBAABFMV8KHfAhtKykABCUZ05dSvatApUxBTUUzLjk5LjVVVVVVVVVVVVVVVVXTCAAABzH0OKlHqB7Z//sQRPcDMGUHzsEhUAgMIPoUMAcRAXwfOwWBJmA4g+hQ9hQUWgAACo2pwYDLXNUYYAPOhh4d8iX1WsAUAAK1DxwBTfC1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVWhAAAAAhCzn43/+xBE9IMwZwfOQaBJmA0g+fQ8BjEBQB9BDADgcCYCaCBQJES6FcvGwGwAAMGN2A8YVDMEA1N5NeLG0QAgAr0WwS0xkypMQU1FMy45OS41qqqqqqqqqqqqqqqqqpIAAFKz8xI8KvqTQP/7EET1gzBqB87B5xAoDGDp2CwHMQFwH0CFAWZgK4HokJGsDAgAAJ9PnkXnYG2GGACx0DBn4iF9cRADAAOFu/Oha/CL1UxBTUUzLjk5LjVVVVVVVVVVggwAAAZRA4Z6BREmrkCAAAAE//sQRPUDMF0HzsHgOBgNoPoUMCcxAWwfQIeA4GApAmegkKgMTNfNzEbrhHgCACcmTcnFliN2mJAEgAAFLBFT7A4Rlw4qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqSCAAAMMS/DsNcFXr/+xBE9gMwYAfOwQARmAwA+hQsBTMBlB88hIGGYC8D5+CQKAb9gA4AATjYtBN+F2gwhAWO0HzfjB9XQMAAM9KACQYqhupMQU1FMy45OS41qqqqqqqqqqqqqqqqqqriAEAABJUUDRnhzf/7EET2gzBkB87BKkhIC0D6CCQHAQGsHz6HnSEgMYPpEMMcFH0ggAABWxa09T/NVMFIAgAZtkWzwH+IejoCABzVmKzvmkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqpAAAFm3gYX5//sQRPaDMGsHzkHhOAgLYHo0JCgBAZQfOoecQKAwg6dgh5SEltgOgAFc32hhUnrUQ4YQAJaM+GRJ8XEfYABO3ywV2XDNTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVXAAAEOjov/+xBE9IMwbAfOwaw5CAogmdUsCwGBUB8/BIDiIC2DqNDEFBRAcJsOEGAEAAItaoyVKHTDsBAGTt6/gXKIXwFdUYrbhtVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVgTAAAAAwG2EhCv/7EETyg3BhB85BICmYC8CaFA0gIQEAHzqmgEZwJQPnkNAoDNVMwgQAAADjPtFJH1wg+gAONDuQfnNMEAAfVvw2AZq4cUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVY0AEAAD//sQRPQDMFIHzqmgOZwLoPoELAIzAVAfPQYA4GAvA+fQwBTMDBrxl+HrIAAABTQWPa4IEAABAH6j5FXrhV4AXMnB5RmVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVZAAABz/+xBE9wcwZAfOQSBQGA0A+dgwAjEBYB86hoEmYDaCZ1D2ABRWfFRp8I4GMAAAAEcApVw2QyKnJh2HI0QAAADJKSkLD2pMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVcUIAAAGO/3aQ//7EET0AzBiB85BADGYC0D6VDwnAQFEHz0BAUIgKoJn4MCcDIoXaNABAAAAr04qBcczUECAA2Knxaf8N4RAACyJEHLFqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqoIAADZpN1hWdhB4//sQRPODMFsEzsEAOIgMwOnYPAIxAWQfNQgY4KAjAmggkKwMMEAAAEnrIDoC9rzJpQAAE6DepA0/DmoEAA6WdXAPOh2qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqgQQAABxQj5H/+xBE8gMwRATOqeA4HAxg6hQ8JwMBOB09B4VAICgCaCCANEQG64raCAAAvYThM0yF8EAAEZkHFCrKvQgAJy7IeRL0wj1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVRxNRHDtMf/7EGTxA3BRBM4p6gAoDID5xBcCIQEgHTamAKZgGoHn1CCsDlNqBgAABYRUqAwd8gegBAAufL+Gah2wYAAmBX50NO+GZUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVIwQAAB5z//sQZPMHMGEEzqEhaBgMQPnIHYUTAOwdOqEBojAsAmcgwDREYOm/wr8BYAAACu3YbTDtBALFDWQD/jj3AQAJhn0bZw2qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqpAEAAABjD3hUZ//+xBk8INwVAPPoMJIGAhAihgEDBEBgB85A7zkMBsCZxR2AIaFm0YAgABFHYhOFc0hBgACN+Kgf2I3a0BQAAACYizFZrpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqoCBAAAC//7EETwDzBPB82pTBEMCgCZ+BQNAwDMEzgHnACwKwIoEJCsDDBGBnDdYgAAAEspHwcI2sTCABRUjxrI0KQgU2DyFTMM1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVIwQAAA5lXDuH//sQRPKDMFwHzkGAOZgL4JnkMWAFATATOwSFYGAhAiggkCQMMIAAGgUeMt/DsIBAAytZ/JBrSB66pAB04nZRFdq8xfUqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqIwQAAAv/+xBk84MwVAfNKWApmAzA+bgkLQMBPBM5BKAAoCiD52CwCMzNSKz/mYAAAAiTPoDgnQnSJhgAe3fl0tiCSAKr6FVEw5VMQU1FMy45OS41VVVVVVVVVVVVVVVVVRcEAAAeVR54GBrh6P/7EGTyA3BeB83B4TgICYD5xSQKA4EwETkEhYBgJ4Pm4FeIhIUAAAAr8lyfFZr5gwAD0jBcOAonwNP1yIBXmyLYrIuZ1kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqSBAAACt7a//sQRPEDcDkHzIBAOAgL4PnoPCoBASgfOwQARmApA+gRJIhMBYWfHH1VhgAAAXdgHlXXVAhAAoKcXprQs2kQPegdN7UuTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqrBCAAABgMwysf/+xBE8QcwVQfOwEwRCApA+fgowiEBEB85BgTgICMCZ+A0gITbWI81xigAAAJrberC118QE4ZeQsKl/jr6qIAabQDCXDNMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVEQhAAAXHU+gfhP/7EGTzAzBeB81BgDiICmB6JGAlAwFcHzkFASZgJgIoENA8DB9cAAAEGavB4khm0qwAADVlEaIYPYc0SQAxfsEYGaY+ykxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqCFAoYAcZ+K4f//sQRPCDME0E0EFgOBwKoIoUPCwDASgdPQaApmAegedU8KwMSBr6oIAAFitO0aDaHbBAAB5saBU7hnXAgAAOEz4uOeG6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqBCAD/+xBk8oMwSgTPwGA4iAlg+eVBIiGBdB81BYEGYCuD5lTwtAwACq8/6LuhZtWgAAF5sngRBPhzCAAEIKDL8PQQBGioMtdMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVV0QAAABpzff/7EGTwgzBQBM9BYFiICuD5pSgCM4EcHT8GgOZgHoJnFKeAhLdUf4V9eCAAAAHLOHw25nXIggAWbYnhH+EfVhAANA4zUkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqwgAA//sQZPQDcFwEzsHiOBgKwIoEPC8DAZwfOweM4GAnAmbhFgCEACmekQ58OQCgAAACsIA7qkgHozbjHIMQ9AgGqh4sPeHqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgQD/+xBk8YNwYwfOQYA4iApAigRgLwMBTB85BYDmYBwCJtTwMAwAAAMeHdhuBAAAAAcwOn8M6sIIAEClfC/wrrQgA2EIdy1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVWSAAAACf/7EGTyhzBpB83CAEmYCoCKBDwvAwFUHzsMBOAgHoJnVLAcBBqviIDeHuIAAAAYzLHqNu1cAQAAAT0Kf4i8kAq01Yh/H0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVcIIAAAJRITg//sQZPMDMF0HzsGgKZgKQPmlKAIzAWgPOQeFIGAlA+bUwBxEoQhHwggAAAYOPhR+G4IEAFjhIGfHm1RBgAAAKCweEH1KTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqCAAD/+xBE8oMwYgfQoUBBmAoA+bU0AjMBPA87DADgYCWCZuCQrAyg4XI/H2wQAAAAGl+DgVacIAABWyFxVN+G2hABKWrGna5MQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqsUP/7EGTvg3BfB83BIDmYCeCZtTwnAwD8DzsEgSBgGQIoILAwDgAAAyuliEJ6oAAADKoW7jcMwIIAJ0a8KDOa14QAifg21UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVWg//sQZPGDcGMHzcMDECgKwJm4PA0DAVAfOweEQCAYAiggYCAMIAAAFOzCBNcYADAABREcty6EA30xSsMwggAAAQNlE0nrTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVEggAAAn/+xBE74NwTwTOQeBIGAjgigQkCQMBLB84poDmcB2CZpTArAzurzccQzYIAAAAD3kyOrBAABAmJngebl4IEAACOnwTZZVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTvA3BGA85BoBAYCkB5uCAKAwEwHzsHhKAgGYInICAkDFVVVVXFAAAABiCzB1+uRAAAAAtA+zXhgEDVkO6gPh7dmUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRPCDMFgEzkFgOIgKYInYPAkRASgfPQGAoiAdg6bUkBxEAgQAAAgg4bZZ1AQAAABzsslqgDAAAAoYYuZrkAFl0pm9TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE8gMwWAfPQOARmAoAmegwIgMBNB85BgDgYCcCJ9CQiARVVVXBAAAAKxZHZFhbRAAAAaZ+uIMAKF9vEYtqDJo6SepMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETvg3BEB84poDgYCgCJyDwmAwE4EzcHhaBgHgIn0PCkDFVVEgAAAAzjBUH104AAAMM0CFtfEBStj4leuBADHjWDr0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRO8DcFIEUKEhSBgI4JmlJCIDATgTOQScAKAYAiegwAgMVVVVVVVCAAAABLfQC8AAABVuw+rDAmKkDR7UIC8lRBw0TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7oMwRwRQIeA4GAkAKgQkAAEA0BM4pRgEICaAp1DwAASqqgYAAAAWicgOMEgAAAAQbG8DmgJADpOzj6G1yBTqnBpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETwgzBVB85BYBGYCKAp2DAAAQEwETkHhQBgIgInIMCMDIAAAJu0s0gfNbCnbgAAAAB1sQ4wdJ5lC1/LQIFdFN4KtUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROwHcE4ETsDBSBgIYCnoJAABAMwRPQWBIGASAGXAwAAEVVVDAAAACjnxCHSMAAAANKOMvgMAHuv27igo4ABolEg6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7gNwSwRNwUBgGAigKeRgAAEBIBE+h4FgYBgA52GAgAeqqqriAAAAGoQYO1AejAAAAAGw8BPAgEpCp4PDggMrhTVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETsh3BVBE3B4UgYBeAp1SQAAYEQETyGASIgFAEmgLGABFVVVVVVVcIAAAAAMnroxYQAADCF2GGlQUfFZ2QV/bhalUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZO0HcE8ETcEhUAgHwImlIAcRANwRPQeEwGAaAiag0KQMVVVVkAAAPzU6MLX0IAAAAI3S4UcQHvBvQj8CAH0v6EHVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk64dwQQROQMFIGAbgicU0AgMA3BE7B4GAYBgCJlUAJERVVVXQAAAqnHRA4agQAAABa6taD+AA82iPoKYFNnYitapMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTtB3BGBE7AYUAYCQCJyDQnAQEMETiMAMAgEoInVQAYRqqqqqqqqsMAAAAIQLiIICAAAJGSKzADGR8NnpAWMy2G1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZO4HcF0ESynhYBgIAIm4YAIDANARLgYFgGAaAiag8JwEVVVVVYAAALFggzmK5EAAAMXWHZDAHRGK4Okf9ngAMAdaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk7QdwRgROwSFIGAgAiegoCREBDBE8jAWAYBYCJqGQDAyqqqqqqqqqqqpCAAAACYsfQB2AAAAdu6TgBRNgp8AzkKZMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTsh3BUBE5DAlgYB6CJ2GACAwDoETUGASIgEQInFNAUDKpQAADV1NYLlEiAAAAC/C8E+uBAONGlaFtfbgANPvlwTUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOsPcEoETsGBSBgGQInFLCMDALgROgwFYGAUAiaUwBhEVVVVVVVVVYAAAGTx5jbtXCAAAACvQvIapAAQQP0C3EuSTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE7IdwRARNKgFgGAiAidgwIgEAvBE0p4UgYBmCJuDACERVpwAAAAwkeoKhPXgBAAABD268ICERbYgCX7IIAIXSepVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTsh3BEBE2qIUgYCGCJuDwjAwDkET0HgKIgFIImAJCYDFVVVVXRAAAAYReBTaoAAABHjMjq0AB2TjRSpAEACuqzWkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOsHcEcETsDBSBgGYImlHAYRALgRNKYBIiAXgiaU0IwMqqqqqoEAAAApG5aMW1wAAATalIBGmtjyrcdXbggAj+jVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7AdwRgRNKwFYHAaAibUsIgEBHBE5B4WAYBIAaGBwAARVVVVVwgAAAAeStC1/VAAACKsuS06BMVvpCP68AIr7dapMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTph3BIBE5B4UgYBkAp1TAAAYCYETyoAKBwDwCnVCAABKrBBAAAAESuAcNZXtgAAAteuEMAAAAqgLlVTVgADJ76qkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO2HcEEETingYIwJIInINCIBAQwRNwSFIGAZAiahgIgEqqpCBAAACM2uKiJhzAAAAAH9M+zXAgAADIhYbXAJnZrqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTBAD/+xBk6odwQwROKQFIHAjgKdg0AAEA0BE5BIECIAkAJwAAAAQACCtQfJeGdUCAAAABtwC11yBEmzfiKXwza5AGbqDpvVVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTthzBTBE7AQUiIByAqCCgAAQEIETkEgSIgFgCnFKAABBIAACRPvYdh20QAAAAYtu8B9QEAQoDBdw2lACcbgDDtakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqiMM//sQZOwHMEYET0BhQBgHQCm1MAABgMgROwgAwiAZgKegIAAEQAAOXTDxoTrEAAAz2AoxSAMiza84NhzUiIAABWWEQQ1VTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7AdwTQROwwBIHASgGfUsAAGBLBE3B4XgYBUAp2DQAAQSAAD9gNKB4d8fwgAAAAotkddAGAAiy4Xw3AAgAB9FmUVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVrFAAQBDoKf/7EGTsB3BNBE7B4GAYBwAptTwAAQDcETqkgSIwEoCnlKAABGCo/q7IMAAAACjouDpH1QQIAM9yXGgfw9hgJi5lyAO6lUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVEgAA//sQZO2DcFwETkFgSIgFABnFPAABgTwRPISF4GATgKdgwAAEXfV+IlwrwYAAAAjENPKiNrEggAOvd+IxyEfVAgJExpjWTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqkggAAAr/+xBk7QNwVATNwOwBCAhgKcg8AAEA8BE/BIDAcA+ApxRgAAROu4d8ebXhAAAAFSzvsGtWECAA6Fi+d9JuMO2qQHVYPmZMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqtEAAP/7EETvh3BZBM7BAFCICMCJyDAIAwEkHzilgEZwGYInFGCkDgAmzGDHgqfw3SEAAAAriCNAt9fmAMxTgo+ojADbm0IRekxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqQ//sQRO4HcE0HzalAEZgIgImlMCYDgOATOQWA4GAdAidgkCAEAADShAf5rVpgAAAAgmoPIBfVHGAwAhKgYjW4V0QJqAKaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqkgAAAAj/+xBE7wNwUgfPwUARmAaAibUICBEBJBM2ppgEICICJ5CQJETXkOFhjDOEAAAAGm5g8e1xiAFq/azw2qFBABco5pKw2qpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqkP/7EGTuAzBQB02p4TgYB+Ap6DAAAQD4Dz8EAKIgG4CnIHAABAAAMzLi874e1qAAALo0KNu1QC5+PxFPwrsYBltFypj66kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqBCAAA//sQRPGDcFwEUCHhSBgKYIm4MCwDATATPweE4HAfgidg8KQMAju2w8I5GCAAAANPshF9eGCABBZ8DBdw5hAAAUxPiA+qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE74NwSQfNqWARmApgicg8LwMBTB85BYBGYBgCJyCQJAysQAAAChgPgUmuQAAAAIbYVcKUgo6WGG4bUgCjc7FRprpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETwg3BZB85AwDiICYCJ2DwoAwGEHzcHgEZgFAInFHAkRqqqqqqqcDAAAAW5UONqEzeeG+ZkDrG2IeaswCDjjhed1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVWM//sQRO+HcF0DzcMBOAgKQInkRAgRANwRQQWAQiAbAidgsCREQAAAACC9yFpfrwgAAABS9gn1iQBu1scODuZgAtWBN8IqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqsD/+xBE7odwQwTOKMAwHAqAieg8KQMBCBFCgYUAIBqCJxTxIAQEAAAK5FQp/iTIQAAAAEFRBg1qEBqgsW+PtIgDjrgCnVVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETwhzBXBM3BhwAoCYCJ2DwJAwD8EUCHhMBgJAInIPCYDFWABAAAK6E43wryAAAWuFBtcEASQl/kU7CIQCBJ8jDmVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVdAEAAAO//sQRO6LcE8EzamgWIwIQInFICkRAPAfOKWARnAegicgkDxEZEANxD+PNAhAAABHVPzSEBCJs38FR+HaMAAgAAAsrZrVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE8AMwTQfOwEARmAnAidgYCREBKBM7BYTgYCCCJ6DAmAxVkAAAGOWIgNysACAAAPGKXBOwywIAHQLHtSGAABDcbUpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqoEEAP/7EETuA3BOBFAh4UAYCIB52DxlAQDYEzihhEBgHgInoJAwRgAES64pXw85gAAAAmvJgCk1SBRGw43wcCCAADOfBwbL1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROuHcEgEUKEAEIgFQJmQGCYDAMAPNqWA4iAegiegsCxEVVVVwQQAACtWR8LdhmQAADNSeG1js9yuMvhmGWy4FrqVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7odwVgRQISBYiAhgidg8AgMBBBM3BaQEIBeDplTwCA5VQgQAABhZ8SH+HogwAAAK/LhT6wIKMdCgf8rAFLjgnZlMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETuh3BTB83CACgYCaCJyCAJEQDUHzSlgOBgGwInIJAcRFWAAAABBoU3xiECAAAKKiqMPyugWucMNw5AgAAmDMGE1ExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRO2HcEsHzcHgEBgHAInVLAYDgQAdOQWARmAdgiagkKQMqqqgQAAAA84gtWuAAAAu58MNzWEAlsgq/M6QBE/UhxtdTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk8IcwXQfNweE4GAgAGegEAAEBJB83BIBGYCIAqBCQAARVVVVVVVWzAAAAJtBR9QGE0gq7DMkBkfCD8PQYD/oMv1JMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTthzBFBE2pgDgMCgB5uDwiAQDQET6BgYBgGQInoKAIDKqqquMAAAAgG1hC9YECAAAFqFKyokABgrmdACV2gbjaqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqgDAAAAcr//sQRO+HMFEEzkEhMBgKAInoJAgRAMgdOKQAQiAjAibgsBhEUKVqEggAAAOTot2HMUEAGkSySnG4eqDAAAALpqYsQvrqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7IPwUgPOQeEoCAcgidUwBgOA1B8yBIBGYBUCJwCQoA6qqlIAAQ24OFvw3hAAAAAMqHG1iBS8+Uf4LBAIbaHxC1VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUJQP/7EGTth3BQBM5BITAYCQCJ9DAlAQDkHTcBgOIgF4Hm1GAIRBgAA7raMPw5RgAAABEXnga9WCAABXEFdBB+VgQImRV9h0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVWCBAAA//sQRO2HMEEHTSjAKAgJwInINCkDAMgTNqMAQiAfAieg8CAOI+M+GG5njAAAAEm0Y64heuoMAAAA+LjPDjahIAYh+FIqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqoQAEAD/+xBE7QdwSARQIeAwGAggmaUkIgMA0A83B4DgYBwCJ6CwCEQEjJ1uw4pgAAABFPgafrpCAAAAH9VC4PrwQQAXKKHqPlZMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqiIEAP/7EETrA3BBBFBAIBCIBgB5gBwHEQDQEzqhhEBwGAInoPAkDAAZRMEH4ZgDAQAANJiPi81qYAAEarBx+qSAAAWzVCJ3VUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOyDMEkET8DAMIgIQInILAYDAKQPPqEAoHAbAieU8IgGgAAAUibLUE/D0QYAAAEAmNY0e1+QBBrB5gm1wA2arjaFTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk8QMwSARPoeAwGAlAedgoBhEBMBM5DARAYCoCJ9EAnARVhEAAACAKfDJuqQAAEPVpPECaJAYIhDqCr8OYYOJFK1JMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgP/7EETtB3BFA84p4SgICICJ2DACAwDMHTamBEAgGoIm4YCcBDAAAAWL58GPrwQAAACYJ6+XGEgQArKKuEHzOEAKiQXmukxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoo//sQRO8DcE8Ez6CpAQgJgInoPCYDASwdNQiA4CAZAichgIgEQAAADUongU2qAAABFQAUhb6iMIAFGyeKQw9JAFFg8KPqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgQD/+xBE8ANwTgTOweEQGAqAiehgRgMBSBE+iARAIBaCJ6CwFEQAAAKMAu42uQAAAisPiF68MEAHHKHgeR4ZQgQAMrQQJrpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTwAzBLAc8hYQAICSCJ2CgIEQE4ET6HhEAgIgInIPCMDKqQAAAAFnVwl6sIAAAAEHPeDrwICjjNnh7TAEFsXcPa6kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRO+DMEwEzsFgEIgJ4In0PCYDAPwROwUBIiAhgidhABhEqqqqqqqqqmAAAAAO2o/1iYAAAAeyQwcQAgAltivlBUzVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7gdwSwPNKgEQCApAieQ8KQMA8BE9B4xAIBWCJtTQDEZVVVVVVVXAAAAAIqAz1IYAAAAOKyIWIDPrggCJmrBcOa1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVWAAP/7EETth3BMBE+gwUAYCMCJtTwnAQEEDzSmBOAgFQInoDAYDAB44E7MrAgAAAA6blcFW1RgAA9J8I+pAQAgAAIMsHTfUkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqGA//sQRO6DcE4ET6HhEAgJAIm4PAMRARQTOweIAKAYgidgkBgMEAANlm0Xbw5JgAAAAjVPYDuukAAAAA1Dtd64AEdIw/XVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE7oNwTgRPoeFAGAjAiaUsJQEBFBM9BpgEIBuCJ2DAiARVhAAIAA02NuvmZAAAAACKrhTaqEgCJkve9uoSAN9dYWVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETvAzBMBE9B4RgcCACJxTAmA4EwEzkHhOBgHgInYHAcRFVVVcAEAAApVhV+HiBAAAAF7FZF1wAFJpZP4WQAS2j4WkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO2DcEYBT8MAAAwJAInIPCkDAMgHOKeEACAdAidg8KQMqkoAAAAE50KPqwgAAAAgkIfGjEAvoshYQfDmGAEucNaqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6oPwQQJPQeIACAgAifgcCBEA5Ak7B4gAIAqCJ4AALAzACAAAEqYPXw8iAAAAKVNWgsPa8IB0rd0Hw3IFZ0XHNVVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrD3A/AU7B4AAICCCJ6BwJEQBgBTwDAAAgHwInYPCkDlVVVXAwAABAFwYV9WgAADGzyg2qBAXsQnsPzUCAzBt2tUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZO8HMD0BTamAAAwKAIm4PCcDAOQFPogAACAngieQoDBEVVWBBAAAK2OJYVJ/K6AAAAqxAmvQAkYbWQ+UUAt10NGFTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVeIAAAD/+xBk7wNwUQHPIwEACAmgicgwKQMBGAU+h4AAIBaCJpQgJEQDYkqQhLVAkAQACvZCjnhtUgQz+MyEPCgAAh0QcmUXndJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTth3BKAc6jAQAICQCJ2CgFEQD4BUCMAAAgFgInYLCkDKqq4gAAAAHIJ0FrrkAAABrrAePIYBClxK9TGAtgbthzVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOyHcEgBzkHgAAgI4InkLAwDAMwdOKSEQLAVgeeg8JQEVYAQCAALMfl8g/DgToMxtnXgBAAQ1ndQT/BoQCqC1/WqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7YdwRgRPQUAYCAlgicg8KQMA8BM0p4wAsBeCJ6CQIAyQAAHAaeIG0QBgEAAk+D5CHdVQQA8qWl2G1SAC62gUHtVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTuA3BHB07BIRAoCmCJ2DwLEYDkDzamAEIgFwIm1HAsRJAAACDWmeLV80yIAAABVQXDutrUwCyvBVdcAIslkNGNCkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOyHcEkET6BgEIgHoInFJAYRAOwTNweEQGAVgidgYCQMqqqqqqoQAAFdErGT+UwgAAAAal0YtqBu0wPqAgBiircaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7QNwVwdNweE4CAcgidUUBxEA4BE2oQTAYBYCJ1SQJEYyBAAACClYKfWhAgAABu6Li0/rEwBllcDjMqGIACU2hDtMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETwBzBRBE7BIDCICkCJ5DwmAwDIHTKmgEZgKQImoPGsDFXKAAAAACXLcbUBgAAABaCgS2qAFNrFq+a4AgAB7TYV1kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO0HcE4ETsEgKIgHoIm1JAkRAMgRPQWEwGAcAidgICREqoSwAAACY+uoFvrEAABFRlwWCFi8ECT1fCjyBVKVEYtqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqogwAAD/+xBk7YNwVQTOIwEQGAWAibAYKQMBKB05B4RAYBcCJyBgMAwA1M1qggfUGIAAAAP7A+2BBAAW7gHiBMuRAgAS4eLS/XVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVCBP/7EGTuBzA/BE2owTgICgCJ5DwpAwEAET6MBGBgHAImlGAkRAAACblxStYQoAAACK8sC+kAAArtp9htWCCABPwS4GHalUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZO4HcEsEzSnhMBgJ4InUMC8DAMwRPQaA4iAbAiaUkKQOQgAAAABcrMXndUgAAFFbUKqJrgwAgotP64ECIi5qRC2tTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk649wRARNqeFIHAkAidg8CQMAkBE6AQDCMBYCJ+CwPA5VVRAAAPK1SEOwYAAAALtPJmaurTADyHoHDWpCAIj1iqtMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTuB3BJBE/BACiICeCJ6DwrAwDsETsEhQBgGgIoEKAkRFVVVZQAAAAMY6IKAwQAAAhg6R9fGBJIkaoLBDWHlxsC6kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO2HMEkET0EgEAgI4InILA8DAMgTNKYEwGAegifggBREqsYAAAAMk6lQSMWwQAAAALiSMWHtQKiDQPVQDNEBwuUVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7YdwUgRPIYFAGAlAiZU8KQMAvBE7B4RAIBqCJ1UQJEZVVQMIAAAOMLVrgAAAMERyYhCdohW3liFYEBYWOeCgS1pMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTwAzBXBE8h4DCICCCKFCgLEQEkETkHhOAgIQIoYLAsRoEAAAAeEp5DDWqEAAAACb6DxC+EAbmK4XOYQAe314KhOkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO8DMEcET0FhMBgIQIoEKAsRAQgROweEwGAjgidg8KAMqqqqqsMAAAADYnHyIOQAAAe1oXEB4MANCKVA+RRA9ww1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7gdwUQRNwUFYGAigiaUwDxEAyBE7AQFgYB8CJuDwJERVVVVVgQAAACHvC4KqYAAApn2geMAYA2LGk3FgDaibthxMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTtB3A7BE0pIEiMCiCJuEAvAwDwETsEASIgGAInIPC0BFVVVVVVVVWAAAaMSULeQAACAaXBwjYQBgYrmh4AA61kQExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOyH8EADzsEhKBgIoInYKAwDARAROQeBIiARAicA0CwMqqqqqqqqqoAAADwiIhcgAAAwtQeIigWtsiBAHeDkYRsqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk7Y9wUgROQeFIGAogichACxEAlBE8CAECIBmCJtSwsAyqqqqqqqqHAAAAELBWYPkUQAAAxYKIVsj5U3kBAM8VESpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETtB3BABFBBQDAYCWCJlTApAwCkETanhOAgIIIm4PCkDKqqqqqqgQAAAAfsZ8QtAAAB1We2Q7bABlFUDSeAV41jD0xBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO4HcFAETkHhSBgI4InUPCcBANAROQYFgGAcgicg8KQMqqqqqqqqwgAAAALpdh2QAAACRpxAwgTf2ELkAFf4PQwsTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk7AdwTQROwSFIGAegibVgJgOA8BE3BIGCIA+CJ9TQIAyqqqqqqqqqqoAAAPKMnYYSAAAA68Ix2wWA2DDahy7mK21MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTsB3BHBE5B4TgIB8CJxTQJAQC8ETsBAYIgGgInYLCkDFVVVVVVVVVVVVVVVVWBAAAADd6hxgaMvkHA3iFoAJr4DkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROqHcDYETakhKBwH4InFJCwDgMQROwYEwGAUgeeg8BwOqqqqqqqQAAAALBfFBGgQAAAArj4rboFID6gHoEAXC03qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6ofwNwRNKgAwHAeAicUIDBGApBE4pYDiIBcCJsDApAyqqqqqkAAASNg4GHa8EAAAAApO+iFkIBxy4POwAI04tVVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrD3BOBE5BIWAYBiCJ5SwHAwCUEToHheBgFwInFNAwRlVVVVVVVVAAAMCTDasAAAMXKYK5gCCeMLUoPGOEpg6R7UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROuHcEcETsHhOAwIQImlPCkDALgRMKSA4CAUgieUwKQOVVVVQgAAAAbLBVdeEAAAAIBRcQB2ACavYUfVsAJGrQQOTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6wdwPgRPQSEQCAegiegEJwMAnBE2pYDAIBsCJpSQMASqqqqAAABsm7hB9UAAAD6PaC5RAgBtc+IHkH8zMWtFpZVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETqD3A+BEyp4UAYB4CJpTAJA4CgETQBAEIgEYInAJCsDFVVVZAAAP0+KVhAAAACT6QR5A0rwgJnSm42qUAD96gq6kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqQ//sQROeHcEAETkFAEIgCwIngFAkDAJgROqEA4jARgidUwBgOAABERHcH3YQAAAAhR/Q4YhO2jACNJgafrkAs1k4FAyXVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk64dwRARNqYJgHAggidgkKwMAxBE2owlgIBICJpQgMAxVVVVVVVWAAAAaPqPgAAAjD2ip2GARarBw1qCh8LoHjypMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETsB3BEBE2pIUAcCQCJ2CQpAwC4ETcDBSBgE4InlIAYRKqqqqrCAAAAGx04ywU65AAAGMvow5IDquKVrkAGFnAPNkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROsHcDYETiggGIgHQInFMAsRAKQRMqMAwiAfgiaU8LAMqtAAAE0I86D86gMAAAA5RJTUwIAPFufB0jyAWKGs/G1lTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE7IdwRQROQEA4iAkgidg8KQMAxBE0pABCIBgCJ6BgnATCAAAAHkVS5AHdegAACxmM8XndcgKhSpURhMA8+lhkuapMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETsh3BBBE0pYRAYB8CJpSQMEQDEET0GBOAwHYImlPC8DqqqqgRACAAKycuDhrVAAABCbXFBpAMWdQplACStiMOWVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROyHcDMETakhMBgKgIm4YC8DANQROwSAQiAXgiegoJwEkgAAABa44YbXUAAAAA5IJcMqBAgATeNntUCAdKfM8LTdTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQz/+xBE7odwPwRNqSFIHArgibg8KwMA4BE7BAECIB2CZpSGAIRQGAACdFBXqgQAAABAMB7IdtDEAQAAy3UJXrpAGKJuMPVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETrB/AxBE2oYRgYB0CJxSwLEQDkETkHgSBgFoInAMCkDFVVVVVVEAAARUHxAAAAAffoIG0A0k5ggfVAgHMpg8RBxUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROwHcFIETcMBOAgHIInlLCkDgKwRNqeAwGAYAidgMCBEVVWQAAAAIt0DjAIAAAALrEzK2EIAHgtrDa8IBA408s6qTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk7YdwSARNqYNYGAfgicgEDwMA+BE8h4WAYBwCJtTwsA4SAAAAAw26ipc4AAAJZxEQtYqjApWhHkId1CQBy3wC4cpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTuB3BTBE5DAUgYCQCJxTwrAwC8ETiogeIwG4InIPA8RKqqgQQAAA3Yd4UfWIAABKvQHBtJAAA6jloQfWAlysXHKkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROyHcFEETyHhSBgHIInVJCYDgKgROKaEoGAagibUgCREqqqBAAAAFmNY0ekAAAEmQB3UgYAA8O45hjqgQB+pUWHqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7gNwRwROwMAQiAkAieQ8KAMA6BE/BYEgcB6CJuDwsAyQAABdK4HC93XhAgAAC07Z8XHNeAA0uKexl4gKzoSIIWVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVSEEAP/7EETug3BGBFChQDiICcCJuDwpAwEgEUKFgMIgGAInYGCkDAAJU5oN9UCAAAAD2bgtyAO2wACKRYXaj6YAILwFIWHtSkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROuHcCoETylAGBwIQInoMAcBANQROqWA4jAdgibg8KQMkgAAAAzWUFzmuBAAAABaUsQn9YgvIbyKwwkLSKzxAHdVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE7QdwQARNKYBAjAiAidgsDwOA6BE6iQBiIBqCJ2DwvAxVVVVVEwgAACsq+GG1YIAAAA/lLDheaios+HGwBNqsELpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTuB3BMBE3BIHiICICJhWAJAwD8ETsHhSBgGoIn4LAkRqoSAAAABdZ4WwgAAAJjxxDO1YWCAAzCOEp+qQhzwfEAvUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRO0DcE0ETkHhEAgHgInFJAoBAQgROQSAQiATgibAkCxEVVVVVVVVUAAANvjrDwAAAY84gSQHZxoU+vBAG8pLkKjRTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk7QdwRAROQMFIGAdgicUgCQOBDBE6gwWAYBkCJuEALERVVVVVVVVVEAAAVnCmEAAASpGHFA7ZUthtUCAHy++LzqpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTuB3BJBE0p4WAYCkCJ2GArAwDYETcMASAgGgImVQAkRKqqqqoQAACiwDGgAAAKOihaf1cAA6lKwYPrgQDICy1CL0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRO+DcEkET0FgEIgLAIm4PCkDAPQRNKeEYHAegibUwKwOVVVVVQTDs4UfVgAABi7j4GD+uCBACkwPhB9UCACNXgoiTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgQD/+xBk7gdwTAROQSBgiAmgibgsKQMAzBE0p4WAcByCJtTwpA4AAAlJeG1FxZoAAAAAULheo+sjBAAhorxbXQGADUdFxC5MQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETsD3BJBE/B4RAICcCJqDwsAwCMETwHhEAgFYInVJAcRKqqqqqqEAAArMuNqEgAAAApdwLOKoNXCWDaCAcMAuUK3UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRO2DcEEET0GgKIgJAImlFAwRgQwROwWBACAYgicU8KQMVVVVVVUTBAAACFahb6xAAAWkrg7ATWO3qPAgAx8fBw/rTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6wdwNwROKSAQiAZgidU8BwOAwBE6qACiMB4CJuDwsAxVVVVVVcIAAAAOX/wVRqEAAAjaxlvUhBCyBY9ABOl0H1pMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETqh3AwBE2qACgYBkCJxSwJA4DEETqnhGBwGwInIMCsDKqqIwQAAAlZ96MOaxMAAAADyQceJAU+C4XqcCTWC8KbVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROwHcDIETingEBgIYImlLAsRAOwROweEQCAbgibgkCREVVVVVVUAQBgABtF5qEAAAbRcAqb1AiABFeMvkA06PoG1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE7ANwLQRNAEEQiAjgiaU8CREBBBE7B4RAIBgCJ2CQnARVVVWQAACquNqw+uQAAAPMqg4/XBAgBXwT4R9UAoueFMpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTvA3BTBE1B4VgYCaCJyDwjAwD0ET0FASIgHIIoEPCYDKqqkAABFPWaIaxCAAAAFy39RBzVoALj9MhrEgAycMwXFkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROuHcDYETingEBgI4Im4JA8RAKQROqeEQCAbgieg8LwOqqqqqqqqEAAA/EVBxsAAAAAEIS4XogBBGsH1QAAhokPVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE64dwRgRPwUAoiAZgibU8CQOAqBE2p4RgYB6CJuDApAxVVVVVVdAAAAAXGOLsPIAAANYLi1aQBQsHjD9cCA3G8LVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrh3BMBE7BgFiIB2CJpRgpAwCoETkAgSIgFgIm1IAMRFVVVVVVwAAAgYRKBTQAAANx6cKPq0gCdxXBwbUIJKjCDkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZO0HcFAETsFgSIgH4InYFAkRAMwRPweFgHAZgibU8JQEqlgEAAAVoYcjWpAAAAAUwWo2ZgAKl6Z4NtcgXJasC311TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE64dwPgRQoUAwGAhgiaUsCREAvBE8hQEiIBYCJtTAoAxVVVUTAAAAC0bwVH8AAAAAmlNEgAaDHGog+qQAUm9qg2VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETsg3BCBE2p4RAYCGCJtSQpAwEAET0HhEAgEwInVGCUBlVVVVViAAAAK2YawT64AAAKzR6Ao9YAAvXz1SApIuNMa0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRO0HcEAETanhSBwJ4Im4MAkRAMQFOwYAACAcAibgYKQMVVVVVVVVVVVhAAAAYdNhtUAAAADPI4QCZty42ekAnSCVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6wdwOARNKMEQGAfgedgwJQEAyBE7AQRAIBQCJpQgGERVVVVVVVWRAAAAFPYF9cAAABtuQgBJWRUKPoABfTOyWpVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrh3BFBE5B4RAIBwCJxSQmA4DgETsEhSBgE4HnIJCUBFVVVVVVVVWSAAAABdu9MD6oAAAHW7WDYDAIkFHgAFVNWkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOuHcD0ETihDKAgIIImVNCIDAOwROweAwiATAibUsAhEqqqqqqqqggQAAASHxp2uAAAAjfTggAA+0e9HG1AY5sjqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7YNwRQFPQaAACAkgicggKQMA5BE2p4RAIBoCJtSQIESqqqqqqqqqqqqqqqqqqqqAAAMEyQbOjBtqgnbrBqDuDepMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTsh3BGBE5BYEiIBuAp6DwAAQD0ETcHgGIgGQIm4PAIRKqqqqqqqqqqqqqAAABF0nAgAAAD/u+o8gtHQzqA9RcIPUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROwHcEwETsHhEAgHoImVMCcBALgHQoeAACAYgicUYKQOVVVVVVVVqAAAABTsoapAAAPEq4VogE0zg4JtcAGUYZtaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6gdwQQROwGAYiAXAKcUkAAGA1BE5B4UgYA8B55QgCEaqqqqqqqqqqoEAAAAMk3W40AAACznvUxAMhKBtnUJhtuVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrB3BBBE7AYCiIBaAp1SwAAQC8ETSkhGAgGoCnIQAABFVVVVVVVVVVVZAAABlG6jO4AAAAAjVEQCQieUfXAGmlKkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOqHcEwETsEgMIgHAImVYCIBgJgRPQMA4GARgOfg8AAGqqqqqqqqqqqqqpAAAC6gTUIPqBqwx6uAAr5TcFgAKKZ1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6wPwRgROwMFIGAVgKcUcAAGBEBE5B4RAIBGApsDAAARVVVVVVVVVVdAAABomMzDDa4AAACdg965ArW9rjCC2epVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETmi/ApAU6oQAAMBOCJwCwCEQBgAUCgAAAwEQInALCIDFVVVVVVVVVV0gAAAAKVLhbaoAAAACXggLYp3cG+BNchUExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROkH8CsATigAAAgIAInIPCMDAJwFOqGAACARgicAwIgEqqqqqqqqqqqqhCAAAAIFQCJ2H1hcEKoB5FMCcKp48ghqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6wdwPgHQIeEACAZgebUkJQEA6BE5B4RAIBUCJpSQCAyqqqqqqqqqqqqqkAAAAARh5vBdQXbM0YAAtS/ZADEmrddMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTqB3BDBE3BYBiIBkApxTQAAQDYETkDASIgDQBmQLAABVVVVVVVVVVVkAAAABqyi3TYAAAAAWR6GEAZk7QfVABTq0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOmHcDsETikhSBwGwCnYPAABALgRNKSAQCAOAGbU8AAGVVVVVVVVVVVVVZAAAAADGccTYNwlZI4AIAIkw6dcAbuqTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6QdwRgRNqSEQGAQAKaAsAAEAtA87BgBCIBAA52DwgARVVVVVVVVVVeAAAAAVUE3KgAAA6lao+WABeZ8hqwC9TuJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTqB3BIBE4pIBCMBsAppSQAAQCkETamAGIgDYCmAJAABKqqqqqqqqqqEAAASYeh7QAAAAAog6pCmq1g21yAB1hNFUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOoHcEoETsEhKAgE4DnFCCABgNAROQeEQGARAOdU8QAGVVVVVVVVVVWAAAAHOng+qQAAAAAGUFacAMIhDSYOq6RVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6YfwVQROoeEQGAMgGYA8AAEAmBE0rABAcBYApYEAAARVVVVVVVXABAAAFSrXSOvUAAAAAkEas54A17AmhAADO5JMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTpB/BLBE5CARAIA4ApkEAAAQC0BTsHgAAgEYCmQNAABKqqqqqqqsQEAAAAieMZqwAAALYPyUgBSo0OUYIC0WN4OkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROoHcEMBTsHgAAoG4CnYJAABAMwROQSAQiANgGdUkAAGqqqqqqqqqqqqqqqqqqqQAAAAHiAqwrM90kA41k4AHM2STEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6QNwTgRNQeAQiALgKaAUAAEA4AU9B4AAIA2AZ5SwAAaqqqqqqqqqqqqqqqqAAAAfY26gAdIJyT0E1p11gABNz1VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETqB3BAAc/B4QAIB0AptTwAAcCwBTimgAAwD4Bn1JAAB1VVVVVVVVVVlAAAAAgyrEy0QAAAB7kMABc4qqkADa2ySkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROoHcDQBTilgAAgHQDnoICABALwRNqeEQCATAKdgkAAEqqqqqqqqqqqqqqqqqqqAAABoEKA6zwYGCHJa5AADu9A3TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6gfwPARNKYAQCAgAKcggAAEArAk4pIwAIA2ApwCAAASqqqqqqqqqqqqqqoAAAAAGK6FXgAAAAADdKgWc5cAb0CdMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETrB3BIAU7B4AAICMApyCQAAUCIETSlgEAgE4CnYJAABKqqqqqqqqqqqoAAAJEW0iAAALqOBRrwAJidVUgE29jDVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOsHcEYBT0GAAAgGYCm1HAABALgFOQeAACAWgecg8IgEVVVVVVVVVVVVVdAAAAAMIz+QAAAN1mhxtUATYuQOo4WqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE5wdwOgDQQeAADAPgKbAkAAFAdAU6pIAAMBEApxSAAASqqqqqqqqqqqqqgAAACx/WEAAAAAR3eCjgcgmuADPG1QdMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGToD3A0AU4pgAAMA8CJoBQCEQCkCTIHiAAgFQBoUJAABKqqqqqqqqqqqqoGa1NuoQAABC28KeARiMdKcIBaJrxSqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOoHcEkBz0HiAA4FYCnVGAABAKAHOweEACATgKdgsAAEqqqqqqqqqqqqwAAAABgH8JioAAAAytXGgCTxIYDmp42zTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk5w9wLgFOKGAACAMgebAoAhEAjAU2A4AAIBcCJuCACERVVVVVVVVVVVVVVVWAAABMK4SFSAAANExnR+PqwD7WGh1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGToh3A/Ac7B4QAMBoAp6BwAAQB4AzqlgAAgD4Im1LAIDFVVVVVVVVVVVYAAASWZQYAAAAmdOEHA7ELkzuqAHkyoUkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOmHcC8BTqlgAAwHYImlGAYRAJwHOQeAACAUAiaUsAxEqqqqqqqqqqqqBfP23zyAAAFOqKULTd0mwIM64ALzruNVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6QdwOwHOQSAACgfAiZUsAgEAZAU4pYAAMA+B5tRwFERVVVVVVVVVVVVVVVVVGdUUB4CAAAPTA+6AF9I3KC0YLdVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTpD3AtAc4pgQAMCMCJyDACEQBsBzIECAAgFQImlMCMDFVVVVVVVVVVVVVAAADrsFQQAAAGVqPASZoabwwK2IfGHkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOkHcCQBTIGAAAgGwIm1LCUBAKAJMqSMACAYAicg8JgMqqqqqqqqqqqqqtgAAAAKmFgzAAAAXu7wpATYh6xAMQGGTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6YdwRAHNweEACAaAiaUoAhEAZAc4owQAMBcCJ2CQpAyqqqqqqqqqqqqqqqqqQAAA4yRgAAAlahxoAMGJVCAzYZVMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGToB/A5Ac0p4QAMBiCJtQwJEQBgBTYHgAAoEgImgJAYRKqqqqqqqqqqqqqqgQAAACSuaqCiyHQy3gALRKcAD0W2HkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOmHcCkBzynhAAwIIInoLAIRALgFLgYAACASgeaVIBRGqqqqqqqqqqrAAAAAHQqD9CgAAGIQxhoBJGBWIBqLOBSVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6Y9wJQFLAeAACgaAicVABhGA5A0qDARAIBOCJpUADEZVVVVVVVVVVVVVhAAAAAsZvsAAABX1DDQEPOQ5SETpDjJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTnh3AlAcwB4gAKBmCJpTQJA4CYBzinhAAwDgImgCAURKqqqqqqqqqqwQAAAAPk90iB7oVBVtQB/QD3VhgAOt4ybkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOkHcDACTanjAAgGIIm1HAMRAJQFNqeAADgYgidg8KQMqqqqqqqqqqqqwAAAACnyiRgAAAG6caQAGi71SAoPAoZNTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6QdwPwHOwYEACgageaU8JQGAiAc4owgAIBECJxSwCAyqqqqqqqqqqqqAAACjq5AAAF6BTREACCLRU3YACNEMMdVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTnh3AqAU4pIAAKBkCJpTwCAwCMBzilhAAgEIInFLAgDlVVVVVVwQAAAAyFA1g2EgAAAA0lyEHgCdjA3gQGJGLhSkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOiHcDwBzsHhAAgFIIlwMCkDAIgHPQeEACATgibUkIgOqqqqqqqqqqrAAAAAJKuKkIAAAACNLhReGA1IzpAQIYEHTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6g9wQQFNweAACAbgicUECRGAfAc4BgQAIBYCJlSwoAyqqqqqoAAAAAdMcYzmGAAAAEkYOB5sAAL1VOhwA8nUFvVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTpB/A5AM7BIAAKBoCJpTwCA4CgBTangAAwEAImgKAIRFVVVVVVVVWQAAAACAMZJQIAAAAMLT1HCjlQeGADOPjD1UxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOoHcEEBTsGAAAgE4ImAMCcDALQHOweEACgYgidggKQMVVVVVVVVVcAAAAAO3DwN4EAAAAb8YXCoApGGmQBhEoKUTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6YdwPAFOweAACAXAiaUsAgMAnAdBBIAAMBeCJpRgoAyqqqqqqoAAACsVMhgAAAADb7brCDyABlvgvJYYCytnwURMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTph3AoAc8owAAMBeCJxRQFEQDcBzqGCAAoFYJmlIAMRKqqqqqqqqqqgBAAABNKy6QEAAAaDL5Cmenw7QIEOeg7D0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROuHcEgETkHhEAgIQInYIAIRAJARNqeAQHAWgecg8JQEVVVVVVVVwAAAAAJ9eAAAAALm5gnhAADwrT0nggB5l8KZTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6gdwOgHPQeAACAhgidgkIgEArAVBB4AAIBACJxSQCAxVVVVVVVVVVVVVVVXQAAAAB8PNkQutDGGUBK1ghBNyw4xMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETsB3BFAdDB4gAOCQCJyDAoAwDEBTkHgAAwEoImQJAURKqqqqqqqqqqEgAAAAhvBMoAAACM+FsAFLgMTWEApUPiV0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROqHcD8BTkDAAAgIIInIGCMDAGwPNgCEYCAXgidgkKQMVVVVVVVVgAABSXSwbQIAAAAAUa6DxgACIhN+yAEWTxA6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6odwQgRNQwAQGAhAebg8JQEAgAU8qAAAMBWCJpSAGESqqqqqqqqqqqqqqqqqgAAAeXuGxAAAI2RAwRbkYBJ92w1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrh3AzAU2qAAAMCUCJqGAiAQDABTkHgAAgGYInYYCcBFVVVVVVVZAAAAAMIwjRIAABMd3yBh0A/5myUCAUanogZUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROoHcEIBTyMAAAgFgIm1DAkDgKQROqeEQDAYAicg8IgEVVVVVVVVVVVVVcAAAQ+gdkpAAALdrCjitjvBtABZe/B1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6wdwMwDQQEAACAfgicg8AgMA1AU6h4AAIBeCJyDAlARVVVVVVVVVVVVVVRAAAKqQG6EAAAABtRcKcIumQCDNFQpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EEToB3BAAU5CIAAIBECJoCwDEQCADz6lBEAwEoImlGCIBKqqqqqqqqqqqqqwAAEOusgQxAAAIK3GIQCcNcCgALQNqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROoHcDsET8FAEIgGQHnFICUBALAFOweAACAXAicgwJgMqqqqqqqqqsAAAVzaObJQAAAF+GbBAGMcrQcgAZtyFuNVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6wdwNwRNKeEQCAhAidgkIwOAwANAh4AAKBYCJxSQnAZVVVVVVVVVkAAAABW2LsngAAAABzYBswAFFBVkYAMS8LdMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETnj3AyAU4p4AAMBiCJpSQHAwBcBToFgAAgEoImlGAMRFVVVVVVVcAAAAAeZIMiKByERSGuAijk8E+qAsAI6zK7jExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOsHcD8BTsEgAAgIAImlPAgRgJAFOKeAADAYgibgkBxEqqqqqoEAAAAopKFwTQIAAAAACl6DbAHjUM0QYExscMvVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6QdwNgFOKeAACAagibUIIgEAiBE0B4BAIBOCJlTAjAxVVVVVVVVVgQAAAAWSy0O0gAAB87D1HgAGq+uAfVqUIPFMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EEToj3AxBE4p4BAYCGCJ2CQlAQBIBT4FAAAgEoInFCAYRlVVVVVVVVVVVcAAAAABAWSOAAACFtsG8gAtN25UgBSo6kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROkHcDoETynhGAwFwIm1HAIRAKgPOwWAQiAQAibUkAgMqqqqqqqEgAAAAORLhbOkwQAAABXdrBPAgU8V9EAGcsFVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6odwOwJOKekADAWgicU0AgMAvA85B4BAIBkCJqEAiARVVVVVVVVVVVWAAAB7fQgAAAE3cG5sAScEKg24AAsuTSpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTqh3BBAk5BgwAIB4CJyDwCAwC0CTkGDAAgEwImVCAURKqqqqqqqqqqqqqqqqqEEAAABdtBj9hvPcDlARL8oXq4N0xBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROsHcD8BTkMAAAgF4IlwJAYRAMARNKwAQCAcgieQ8IwMqqqqqqqqqqqBAAAAI+GRYR+AAAAAMkwlIeACiRnIAyuSTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE7AdwRwROQwEQCAigicgkAhEAnAU6p4AAIBcCJ2BgIESqqqqqqqqqqqqUAAAAIY9LMzSAAAWUME0A4mdYNhAGw1VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETqh3BFBE5CABCIByCJxTAjA4CIA0EHgAAwFwJmFPCMDFVVVVVVVVVVVVXCAAAAACkfBvAAAApMlIADCDqfABOp60xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOmHcD0BTkBAAAgGwInFLAIRAKgHQQWEADAPAibUIAxEVVVVVVVVVVVV0AAAoqHHCPAAAAN8N4BS+IdIKQADp2RVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk64dwUAJOIeIACgggidgwIgEAoAU9B4AAIBAB5xRQCERVVVVVVVVVVVVVVVXAAAAxY2QkAAAABsJ1QB1OfMIJcMhMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETph3ArAU6poAAIBoCJtQwCEQDMET0FhEBgFICnoMAABKqqqqqqqqqqqqqqgAAGBeSwAAAOk6N7GAAKEDrAGQFqakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOeH8EUBTyHgAAoEIImANAYRAHQBOKAAACgOgiaAsAgEqqqqqqqqqiEAAAAJsFJMiAAAGLlAb4QFM5PhHkAAGGKaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6gdwRgRNweEQCAggKdgsAAEAlANBAQAAKA4ApxSAAASqqqqqqqqqgQAAAANFK8E2AAAAWCEjggI24nIc4ABht3JMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTph3BFAU5B4AAKBkCJxQwCEQCkETSkhEAgDIIm1CAMDKqqqqqqqqqqqqqqqqqAAAAHJQIAAAAYx0hgQcrgAW3yVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOkHcEMETsEhEAgFQCnVFAABgJwFOwWAACASAGhgkAAEVVVVVVVVVVVVVVXQAAAAEbOkfJ4AAAA+vAUoN0jKgTk1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6YdwOwRNqMEQiAWAKcUIAAEAtA80pgxAIBMApyBwAARVVVVVVVVVVVXAAABMuLeRwAAAUTFm8jAAG7g3KgBc8LVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGToB3AyAk4pYgAIBuAaCCQAAYCIBTijAAAoDgIm1CAMDFVVVVVVVVVVVVVVgAAACv8ggAADjw5JMAxwJPNAAHJPWkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROiH8CoBTijAAAwGoDnVJCABwKwHQoEEACAQAKcAgAAGqqqqqqqqqqgAAAALaxOXIAAAAAYLVsABB4IyegBWxR11TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6odwQQJOwWMACAbAiaUgAhEAvBE5B4RAIBMAp2BgAARVVVVVVVVVVVVVgAABJIYpTAAAAybpkxirtrBYIEkOdxVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTqh3BFBE3BgRAIBkApxRQAAQDEBTkHgAAgEwBoIJAABVVVVVVVVVVVVVVVxAAAACaSxTAAAA4E7kAIAeJ30BXHkExBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOeHcCcBTihAAAwHQCnYJAABAGQDQKCAADAQgKbUkAAEVVVVVVVVVVVVVVVVwAAAKmxSyUAAAJserBqXrkACbBCtTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6IfwRQFOQeAACATgGfUEAAGAhAU6oYAAMA+ApsCwAARVVVVVVVVVVVVVVSEAAAArqGJOAAABQYbIADWdiGRFpelMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETph3A4Ak4pIgAMBsA51SRAAcDAB0CGBAAgDwDnFJEABlVVVVVVVVVVVYAAAAAEnKpAAAAAf8UR/MAJFMVgAUh+pUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROiHcC0ATigAAAoGgCm1LAABAKAFNqOAACgSAOdg8AAGVVVVVVVVVVVVVVVVVVWAAAEQxuogAAApEtAIEEGwGOoqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6odwPwHQIeAACAcAGdgkAAEAsAU5BYAAIBQA52DwgASqqqqqqqqqqqqqqqqqoAAAAAIFUVwAAAUBuuQbt7hYwqpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTpD3A1AU4p4AAMBmAptTwAAYCMDzQHhEAgE4BnoPAABaqqqqqqqqqqqqqqqqqqqoAAA4bI4AAAQKES3ADCFUE1qkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOiH8DoBz0HgAAgF4BnVGAABwLgFPoYAACAMgKbAwAAGqqqqqqqqqqqqqqqqqtAAAAAh7EmqEdGAAtx9uowAAU/XTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6A9wOQJOKSMADAWgGcU8AAEAYANAA4AAMBQAZ2DwAARVVVVVVVVVVeAAAAAUKyE3uAAAAAFH10BgDbbq4OAdnyZMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EEToh/A+AU9B4AAIBWAptRgAAcDEBTkHgAAgCgDnALCABqqqqqqqqqqqqqqqquAAAIxDUfuAAABHkRCa1NyOAAWFKkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOmHcDYBz8GAAAwIQDnYPCABwIQHPKMEADARgGcg8AAEqqqqqqqqqqqqwgAAAAydMsEoAABnROQgA1RqQkHXt0lVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE5wdwMgFOqeAADAXgKbUwAAHAcBE6pQBAcAoApoBwAAVVVVVVVVVVVVVVkAAAAAfk8bkoEAAAAXF8fkIBS1wAxGhMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTnh3A9Ac+h4AAIBaAZxTwAAQCMBTqkgAAoBoCngLAABFVVVVVVVVWAAAA6pBsnoAAAACBR6xrQycjqhAAHyrwVqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROaHcCkBTihgAAgGQDnFPCABQIAHPwGEACAHgKdAsAAEqqqqqqqqqqqQAAAAFS2t8sAAAAAL+LVwAABRVSABph9FTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk54dwQAHOweEACAHgKbAIAAEAtAU5B4AAIBGAZ2CQAARVVVVVVVVVVVXBAAAAEqzvkIAAABzslwAMxiHd6BAM0DdMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTqB3BDAc7B4QAKBoAZ2CQAAQDMDzyMBEAgDoCm1CAABFVVVVVVVVVV4AAAAANkjcuAAAAwdcnAACDW69AAflAjIkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOgHcDgBTingAAoFACnFFAABAJQFOKeAACARgGegkAAEqqqqqqqqkAAAAAfiMQNTUAAAAArTNUBQBRaic6UQYWGaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6YdwQQPOQeEQCAYgKcUsAAEAkAU4pIAAMBGApxTwAASqqqqqqqqqqqqqqqqAAAA1a5CAAAFfc7IqLn+OwABY9VVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETpB3BEAU5CAAAICEApyDwAAQBcA0CmgAAgDYCnFLAABFVVVVVVVVVVVVVVVVVVVVXAAAIJVwAAAHGvkAg2sYvfJExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROqPcDcBTangAAgHIDnYJAABAKAFNgeAACAYgOeQ8IAEqqqqqqqqqqqqgAAAABZEH1yAAACbrCPoACtQg9TAKqsFTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6gdwQQFOQYAACgcAOeg8AAGAmAc/AQQAIBMApyCAAARVVVVVVVVVVVWBAAAAK18+RkAAAAA9mSGAEPG1WAK4cklMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTph3BAAU7B4AAIBaAp1TAAAYDMCTkHiAAgEAIm1LAIDFVVVVVVVVVVVVWQAAAAAycTFQAAABmrg4Ac8Z3IArFhXUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOoHcEABz0EhAAgGICm1QAABgJwHPQeAADAXgKcg8AAEVVVVVVVVVVWEgAAACbNoULgAAAa3pwAAGlXACAGBh8E6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6wdwRwJNwiMACAdAGgQ8AAEA3AU+jAAAKA8CJtSwCAyqqqqqqqqqhAAAABEAvVAgAAAAUh2grwIBBhaQHE4s9B5MQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EEToB3AwAU2pIAAIBmAp1TwAAYB0ATigAAAoEYBoIJAABKqqqqqqqqrAAAAAAVKqQAABSLDtCCADQOhl8kgAV91gdUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROYPcCcAzyggAAgGICnVGAABgFADOASAACANgKcAsAAEVVVVVVVVVVVVVVWAAABiOgQAAGyYUfgACzxFeEACmWEHTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6YdwPQHPQwAADAaAicUcAhGAwAU5B4AAIA8B5tRgiARVVVVVVVVVVcAAAOwzVUCAAAAWyMuIYAAkQ1QIMBm8BjpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTph3A+AU7B4AAIByAp2BwAAQCQBzykhAAwEYCnFGAABKqqqqqqqqqqqqqAAAAuT3yMAAAA91quNoABRzFYBHPg2kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOkHcD8BzkEhAAgGIHnFMCIBgKAJNKMIACAPAiZAUAhEqqqqqqqqkAAAAA/JpTxmAAAEO6g34ADklDpRggGyzNR6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6gdwRAHPIeEACAVAKdUsAAGAjAc9BIAAIBoCJxDwiASqqqqqqqqqqpAAAAALFzP7gAAAN3jgQ4JjoR/ZAbX0KSpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETqh/A7Ac8gwAAICICJuCQCEQCkBTsBAAAgEwImwPCMDKqqqqqqqqqqqpAAAAAArhOmAAABstWGGgBxGa+UDZh3GkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOqHcDYBz0EgAAgGIInlFAIRgOgFOoeAACgVAecgwAhEqqqqqqqqqqqqqqqqwAAAABXFUFNsFtIAGEiqEgEFDGW6TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6IdwKgFOKSAADAYAicUEAhGApAc7BAgAIBaCJ2BwCESqqqqqqqqqqqqAAADHbTAgAAAD+lrcbBADt8jIAPNoWqpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETqB3AvAc6oYgAMCGB6BDwnAQCMBz8EgAAwGAIm4JAIRKqqqqqqqqqqqtAAAAAWLHWIAAApxA3AAEBB2mAK7PBDVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOkHcDUBTamAAAwHAImlMAIRAJgHPQQAACARgibUcAhEVVVVVVVVVVVVVVWAAAA+fVIiAAAIU8ONIABCycqAHkLVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6wdwRQFNwYAACgZgibUMAhEAvAk5BgwAIBaCJyCwDERVVVVVVVVVVVVVVVWQAAF7iAgAADuMvwQJmzvkoADcfQdMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTqD3A/Ac9BgQAOB0CJpSQCEQCMBzwGBAA4EwIm1GAURFVVVVVVVVVVVVVV4AAAAB4y2qkAAAIY+IWEYQzQGAtQt0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOmH8D4BTkEAAAgHAImlLCIBgKAFNqSAADgQAiaAgAxEVVVVVVVVgQAAAAX19MAAAFKkPsNCAAB+PZvVICvwXG3KTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6AdwNQHPwYAACAPAiZAkBQEAlAc5AwQAIBYCJyAwJESqqqqqqqqqqmAAAAAi1PWhAAAADCUgUggYAbQxJgToYapMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETph3ArAU4owAAICCCJyDwiAQCUBTsFAAAgFIIm1JAYRKqqqqqqqqqqqhVQDOSqAAAMJOgHGqAADKZScoQAqWYFrUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOmHcDkBz0GBAAgFwIm1BAcRAKwFOwEAACATgiaUkIgEVVVVVVVVVVVVVVVQAACQJVCAAAEZq0oOvC06MAFnV2HVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6IdwMwFOKSAADAaAibUUIgEApAc/BIQAMA0B5pRgFAxVVVVVVVVVEwAAABtVng2QwAAAA/dfGHiBHXhASdvfA5lMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGToB3ApAE6oAAAIBaCJtQgJA4CwBTsHgAAgEwImlMCMDlVVVVVVVVVVgAACCn8kkAAAaO0sKPgAAhpJkPBQ57EDlUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROiHcDwBz0EhAAgGwInVJCcBgGQROKCAQHASgiaUYBQEVVVVVVVVVVWAAAAAFVHrEAAAprOoKYIAgmJ0mJAJ9mKUTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6wdwOQFQQSAADAcAiaU8IwOA2Ac6h4QAIBYCJtTwpA6qqqqqqkAAAG5icyJgAAAAa3sXFoQAB5HKGqBAJ6KN4ZVMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETqB3A5AM/B4AAICACJuAgIEQC4BUKFAAAgDYImgJAIDKqqqqqqqtAAAAABzYUk4MAAAADVvg84QSXpkADs7e5hqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROmHcCMBTYHgAAoHYInFJAIRANAHPoeEACAVgiZUYKAMqqqqqqqEAAAAASBgiskhAAAACi1Qw14AOiEb2QF11xBVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6I9wLQDPKSAACAggiZUkKREAUAU+BYAAIBQCJtSACERVVVVVVVVVVVUhAAAAFZRqiQAACHdsKOMWZKDACFD5gdVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETqh3BCBE9B4RAICGCJ6DApAwBYA0ClgAAgGYInIPCcBFVVVVVVVVVVkAAA1IoeCeQAAE1jsGBawBGZ1wTQBalxK0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOoH8DABTihgAAoHYIm1PCIBAMgFNweAACASgiaAgBhEVVVVVVVVVYAAAFvkcAAAAAKzZnuNAGAERqfCQQYS8bcqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6gdwOAHQQeAADAbgeZU0JwMAuAU7B4AAIBUCJ2CwGESqqqqqqqqqqqqsAAAAAufCYsELYazQAHlwtJMMUA8KwtVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTrh3AzAk4pIgAICKCJyCwJEQDIBzyHhAAgGwIm4PCgDFVVVVVVVVVVVVXAAAAAKx5XAgAAACcSC4hYiEKuACWgpUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROsHcEIBTkGAAAgIgInYJCkDAGgFOqSAACAZAibgwAxEVVVVVVWAAAAAImyrTIAAAEWDxSEAIApLY2GYEAPQLuMqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk64dwSQJOIgIACAhAicg0CREApANBB4AAKBKB5xTQHESqqqqqqqqqqqqwAAAAAm41UgAAAKcOGTcBVxzsgIC2hk9MQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETpj3A8AU9BoAAIBuCJxSQCEQBcBT4FgAAwGAInoJCYDKqqqqqqqqqqMgAAAAihuSgQAAAAGpdR5AAsg3XIDqkQukxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOoHcDoETanhEAgH4Im1PCgDgKgRNKeEQDASgiZUkJgMqqqqqqqqpAAAAAuKedWCAAAAAk6eFvIHt4LgmkJNYuaHTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6odwKgFNqMAACAigibg8IgEA1BE8hgRgYBKCJtQgJESqqqqqqqqqqqqqqqqAAACucqgAAAQVLDjYBchVIFKXG8pMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTph3BCAdAhgQAIA8CJgCgJEQDACTkGDAAgFYIoEBAkRKqqqqqqqqqBAAAACzOkMMAAAAcNlwNPgGETklhAUkFdh0xBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROkPcDcBz0HgAAgIwIm4JCYDAGQHPAeAACAPAebUkBQMqqqqqqqqqqrBAAAACwZ0iMXilG3VgAA/YYKoEAWlT4heTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE64dwPQFOQwAADAdAibUkJgMA1AU6h4AAIBaCJyCQjAyqqqqqqqqqqqqqqqqqqqoVky5mAAAFNEDDIBFFQVTJ4cZMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETph3A7Ac/BAgAIB2CJpRgIEQCcBTingAAgEYImlJAgDKqqqqqqqqqqqqqqkAAAcU0GyEAAAAC5XEAGACBuIFjDDUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROoHcDwBT8FAAAgHwInYGCMDAJwDPweAACARgidUUBhGVVVVVVVVVVVVVVWAAABE0iQAAAAaukONgACY06RAlYWyTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6wdwPwHQIwEACAiAicg0JQEArBE2p4RAIBUCJxTwmA6qqqqqqqqqqpAAAAANtnKRAAAI2nB52AAelSiRksafYapMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EEToB3AsAM6poAAIBuCJpRgiAQBwAzylgAAwEoInFJCkDqqqqqqqqqqqqqqqqqqAAABM/UBLb4GrgATIt6hAIt8FakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROqHcDoBTkEAAAgIwInYPCgDAIwFNqMAACAWgifg8IgEqqqqqqqqgAAAlBh1BvAgAAAAauIYbQApbrpwgEtRrFqqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6gdwPQFPQaAACATAiXAsKQMAxAdAh4QAIBkCJuDwnASqqqqqqqqqqqqqqqqQAABozkI8AAADebwuAAKsVCBKJXVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETmh/AeAU2B4AAIBmCJlTwCAwBoAzylgAAgEoImgRCIBlVVVVVVVVVVVVVV4AAAAC0UolpCAAACRyDwBou6SDdgnUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOiHcDMETqhAEIwHgHnYNAcRAIARQQCAQGAQAibU0AgMVVVVVVVVVVVVVVWAAABC7qFAAAA3nAtyEDBqSEgdMKOqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk6IdwJwFOqGAADAgAidgoAhEArAU7BIAAIA2CJoBQFESqqqqqqqqqqqqqqqqAAAAJN9IgAABdFqkAf74J5BNC4hdMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETqB3A8AU5BIAAIBuCJtRgpA4C0BTcHgAAgEQInVGCMDqqqqqqqqqqqqqqqqpAAAAAUch2kQAACShpghAOj6gTuNUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROeHcCsAzylgAAwEYImQJCYDAKAHOwWEACASAecUkJwGVVVVVVVVVVVVVRAAAFz1WEAAAACa4uFsDUnKBBBqWGXVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk6wdwOwRNKSEQGAggicgsAxEAmAU7B4AAIBgCJyDwmAxVVVVVVVVVVVVVVYAAADQSrgAAAEtqj4ABgOvBAXk9mEdMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGToB3A1BE4pYBCMBiB5pSwlAQCEB0EEgAAwDgImlFAYDFVVVVVVVVVVVVVVwAABNMhyTkAAADHehAkg2qvkR1fDDExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOiH8EYCTkHiAAgFoImlJAMDAIwFOKWAADAMAicA0AgOqqqqqqqqqqqqqqqqwAAAABED1UAAABVnw4wQFagKWfC2TEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6IdwLgFOKQAADAbAicUYBREAiAE7AAAAIBGCJyAQCESqqqqqqqqqqqqqqsIAAAAViw+DgAAAoOuGGgErbJiLpKpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGToB3AvAU4owAAMBaCJlRgGAwCYETqmBEAwEwInFLCcBqqqqqqqqqqqqqrAAABln9gAAABLlwTwAaOpgQACehEKakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROgHcD4BTkHgAAgGAIm1JAkDgIgDPwUAACAKgiaAIAwMqqqqqqqqqqqqqoAAAOPvyAAAAAJKzukNAA6qOqQGd8GNTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6QdwKwDPqWAACAiAidgwJQEAbAU4BYAAIBQCJpSQoAxVVVVVVVVVVVVVVVXAAAAABm7kEAAAAbHgwKySgHnvg3VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EEToh3AuAM4pYAAMBiCJpQwDEQCEBz0BAAAgGAInILAIRFVVVVVVVVVVVVVVVVVVVVVVgAACZWGqQfAAdPVwAPrBOkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROiH8DYBTangAAgHIImlIAcRAIwFOKeAACAOgidAMAhGqqqqqqqqqqqqqqqqqoAAACZLBSAAAFZYV1DbpDQAM6bpTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE6AfwOQDPQeAACAbAiZUYIgEAXAM4BYAAIBECJkDAlASqqqqqqqqqqqqqqqqqqpAAAAAB0YSkgm4JwKzBsILZYJpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGToh/BAA87B4RAIBsCJlTQCEQB8BTingAAwCoCnACAABKqqqqqqqqqqqqqqqqqqqqqqB9klgAAAAAT5OAGuAQvhmkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROkHcCwAzqjAAAoG4Im1MCIBgHQFOKGAADAaAiagkBREqqqqqqqqqqqqqqqqqqqqEAACsngAAAAAj1Qb0yASV8M1TEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE6QdwLADOKMAACggAKdg8AAGAmAc7BYQAIBKCJ1RgiAZVVVVVVVVVVVVVVcAAAAAXLqoAAAAALotEAchUhAEi4NlMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EEToB3A6AU3BgAAIBgB5xRQCEQBYATYAAAAgEgImlGCIBFVVVVVVVVVVVVVVVVVVVVVVVYAAAAAKVXyEAlR5OAM2hUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROWHcCMAzqggAAgC4ImQJAMDAIQDOwSAACARAibUcAhEVVVVVVVVVVVVVVVVVVVVVYAAAF64AAAAHIh22nAAY7UqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk54dwLwPNKMEQCAYgidUUAhGAaAE6oAAAIBMAp2CQAASqqqqqqqqqqqqqqqqqqqoLzp0AAAAA1efkICLPVQBnfRVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTnB3BCAU3BIAAIAwCJoAgCEQBsETIBgEIgEIIm1CAIRFVVVVVVVVVVVVVVVVVVgAAANMZLAAAAACtWAAQZXACbIExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROWHcBcATQAAAAgGoCnYDAABAEgDPKCAACAPAKcUcAAGqqqqqqqqqqqqqqqqqsAAAAALaNXAAAATaQqGgKw250jVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE5odwIwBOqAAACAaAGhgIAAEAQAU0AoAAIBMCJtSACERVVVVVVVVVVVVVVVVVVYAAAEW1QAAAIVng3wAAwrUBmdJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EEToh3A2Ac7BgAAIBuAp6CQAAYBoAzijAAAgE4InYDCIBKqqqqqqqqqqqqqqqqqqqqqqqqqqwAAAAAieqD8kMr5DXUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOUHcDMBz8DAAAwBQAnAAAABAHwFOKSAADAMAKdUIAAGVVVVVVVVVVVVVVVVVcAAAAALLVwAAABfIQAbRPkwztklTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE5gdwJADPKMAADAUgKcUUAAEAVAU0BQAAIA+AaCAgAARVVVVVVVVVVVVVVVVVVVVVVVVVHOVwAAADKkB2UApY+CVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETmh3AUAU0BYAAIB8Ap2CwAAQB0AzqngAAwDgCnVCAABlVVVVVVVVVVVVVVVVVVVVVVVVWAAAAWSqELnDWdYAAb1ExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOcHcC4BTikgAAwF4Bn4GAABAIADPwSAACANAKcUIAAEqqqqqqqqqqqqqqqqqqqqqqqqqqoLzAAAAx2sJE6xLa5OTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE54/wOQHOQeAACATgKdUMAAEAeAc4CAQAIA2ApwCQAAaqqqqqqqqqqqqqqqqqqqqqqqqqqgbrgAAAGI0ilwADI1VMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTnB/ApAM8pYAAMBqCJlTQCEQCMBzsFgAAgCwCnALAABlVVVVVVVVVVVVVVVVVVwAAAAAieqEAAAbk4BeUyAlbkVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROQH8DYAzsFgAAgCICnACAABAFwFMgGAACADgGfAAAAEVVVVVVVVVVVVVVVVVVVVVVUtHjnzQAAAIasABQv6xmOqTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk54fwNQHPQSAACAVAKbUIAAEAlAU0pIAAMAwApsAgAARVVVVVVVVVVVVVVVVVVVVVVVVVVVUauuAAABqWTCIE1yJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETkh/ATAM2AQAAIBKAZ5QQAAYBYBTihgAAoDwHmQJCIBKqqqqqqqqqqqqqqqqqqqqqqqht4AAAAATXqF7z5EAR6qkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOSHcCwAzikgAAwAoBngBAABAIAFMAYAACgPAGdgsAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqB1yPUFxoCOtdTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE5A/wDQFNgWAACAUgGfUIAAGAWAM0BYAAIA0ApsCQAARVVVVVVVVVVVVVVVVVVVVVwAAAABo1asF/kBR4dJgT3JJMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETkD3AQAM0A4AAIBWApxSwAAYAsBTQBgAAgD4DnoGAABKqqqqqqqqqqqqqqqqqqqqqqwAAAABLSqAAABd1YCbUP60xBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOcHcDYAzsFgAAgEwCm1CAABAHwFNqeAADALgKXAsAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqE7kBh2oqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk5YfwIQFLgeAACgSgGdUsAAEAkAc7B4AAIAsAZ0DwAAaqqqqqqqqqqqqqqqqqqqqqqqqqqgIL5IIi9UAMprEm6ipMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETjj/ASAM2B4AAIBYAppSQAAQAkAz4EgAAgDACmwIAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgscrCBNIrawakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQROUP8AsBTQDAAAgGoDnYJAABAHAFLgYAACAMAGcAkAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoYnbBRqvBp6oIaTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE4g/wHQHLgeAACAJgKZAYAAEALAM4BoAAIAUAZwAQAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqmT1BxaVhWpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTmB/A6Ac5DAAAIAsApkDQAAQB0BTAHgAAgDAClwNAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqBD6xYwlQKkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOWHcDQBzkHhAAgFIBnFLAABAFADNAMAACAHgGYAkAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqCVyCKFBqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE4I/wAAB/gAAACAKAKZAYAAEAUAM0AwAAIAIAZwAQAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqBBAVhGpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTkB/AaAUuBQAAIAuAZgCwAAQBsAzilgAAgCwCmQLAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqgIY/oCPBUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROIP8BYAzYFgAAgCoCmAIAABAEQDMgaAACAGAGbAEAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVRag0+oOTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE4o/wFADMgWAACgNAGXAYAAFAUAM0AwAAIAYApkBgAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoG3VChyR9MQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGThD/AGAE6AAAAKAWAZsAQAAQBgBzIBAAAgB4BmQGAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqGQh4PExBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZOEP8BQBzADAAAgA4BmwCAABAEgFMgEAACACgGbAEAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoYwziLTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk4I/wDgDMAMAACgCAGdAEAAEATAMyAwAAIAKAZ0AQAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVRghhCpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTgD/AIAE2AAAAKAOAZsAgAAQAsAzYAgAAoBwBmQCAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqZGCdEUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZOCP8BkAzIBAAAoBABmQCAABABwDNgMAACACgGdAEAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQg+KTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk4A/wCwFMgGAACAAAD/AAAAEAVAMwBIAAIAOAZkAgAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhDHgaVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTgj/AVAMyBIAAIAOAZoAgAAQAwAzQDAAAgBABmQJAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVWLZhUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRN+P8AkAzIFgAAgAoBnQBAABACADMgSAACAFAKZAMAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUAsZhKTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE34/wAAB/gAAACAFgKZAYAAEAKAUyAYAAIAUApoAwAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqCMkGSJpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETfj/AGAM2AQAAIAKAaAAQAAQAcAzQDAAAgA4BnACAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoTAsSh6kxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQZN+P8AYAToAAAAoAwBnACAABADAFMgMAACADgGcAIAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhTDR+jKTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE3w/wAwDQACAACACgGdAEAAEAAAH+AAAAIAWApoBgAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhQfRdVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETfj/AFAM2AIAAIAKAZwAQAAQAkBTIBgAAgBQCmgDAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVHuOIGkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN8P8AMA0AAgAAgBYCmQCAABAAwDPgCAACACgGbAEAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqAwxVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk34/wBQDOACAACADgGbAIAAEAKAU0AQAAIAKAZsAQAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUaySpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTgD/ANAUuBYAAIAIAZwAQAAQAwAzQDAAAgA4BmgCAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhbmP0xBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQROAP8AoBTQBgAAgB4BmAGAABQAwDQACAACADAGaAIAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQlgcJ6OTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBk4A/wCwFNAGAACADgGaAYAAEALAUyAwAAIAOAZkBgAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQaohNVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTfj/AHAM0AQAAIAAAP8AAAAQAsBTIDAAAgA4BmgCAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVEDCApUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZN+P8AsBTADAAAgA4BmgGAABABADOACAACAEgGZAcAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQhGHYOKTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk3w/wBQDOACAACABgGgAEAAEAHAM0AwAAIAIAZ4AQAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhgNEjVMQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EETfD/ALAUyAwAAIAGAaEAQAAQAMAzwAgAAgAAA/wAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMWkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN8P8AsBTQBAAAgAgBnQBAABACADNASAACAAAD/AAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqDhDqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk4A/wDQFMgSAACADgGaAYAAEANAUwBIAAIAOAZoBgAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoUHYpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETfj/ANAUwA4AAIAKAZwAQAAQAUAzoAgAAgAYBoABAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqdUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQRN+P8AcAzYBAAAgAoBnABAABACQDNASAACADgGaAIAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUMqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE4A/wEAFLAaAACAFAKaAIAAEAJAM0BQAAIAAAP8AAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqSEpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTfj/AJAMuBYAAIAOAZsBgAAQAcAzYBAAAgAwBnACAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqVUxBTUUzLjk5LjVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQZN6P8AMAzwAgAAgAAA/wAAABAAwDNgCAACADgGbAIAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuOTkuNVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xBE3w/wBwDNgMAACACgGcAEAAEAJAMwBQAAIAGAZ8AQAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVW1MQU1FMy45OS41VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EGTfD/AHAM4AQAAIAOAZsBgAAQAMAz4AgAAgA4BmwCAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVakxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN4P8AMAz4AgAAgAAA/wAAABAAAB/gAAACAAAD/AAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE3o/wAwDQACAACAAAD/AAAAEAGAM4AQAAIAAAP8AAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpMQU1FMy45OS41qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EGTej/ADAM6AIAAIAGAaEAQAAQAcAzIBAAAgAYBnwBAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqkxBTUUzLjk5LjWqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN4P8AMAz4AgAAgAAA/wAAABAAAB/gAAACAAAD/AAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuOTkuNaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE3Y/wAAB/gAAACAAAD/AAAAEAAAH+AAAAIAAAP8AAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETeD/ADAM6AIAAIAAAP8AAAAQAMAzoAgAAgAAA/wAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN4P8AMAzoAgAAgAAA/wAAABAAAB/gAAACAAAD/AAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBE3Y/wAAB/gAAACAAAD/AAAAEAAAH+AAAAIAAAP8AAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7EETdj/AAAH+AAAAIAAAP8AAAAQAAAf4AAAAgAAA/wAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//sQRN2P8AAAf4AAAAgAAA0gAAABAAAB/gAAACAAADSAAAAEqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+xBk3Y/wAAB/gAAACAAAD/AAAAEAAAGkAAAAIAAANIAAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==");

  // js/anim/tnp.js
  var SCORE_W = 1e3;
  var BPM = 100;
  var RS = 4;
  var SHARP_KEY = { 0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6 };
  function notesByBar(xml) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const div = +doc.querySelector("divisions").textContent;
    const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    return [...doc.querySelectorAll("measure")].map((m) => [...m.querySelectorAll("note")].filter((n) => !n.querySelector("chord")).map((n) => {
      const p = n.querySelector("pitch"), q = +n.querySelector("duration").textContent / div;
      if (!p) return { midi: null, q };
      const alter = p.querySelector("alter") ? +p.querySelector("alter").textContent : 0;
      return { midi: 12 * (+p.querySelector("octave").textContent + 1) + STEP[p.querySelector("step").textContent] + alter, q };
    }));
  }
  function noteY(top, midi) {
    const idx = (Math.floor(midi / 12) - 1) * 7 + SHARP_KEY[midi % 12];
    return top + (38 - idx) * 5;
  }
  var jobs = {};
  function score(variant) {
    return jobs[variant] || (jobs[variant] = render(variant).catch((e) => {
      console.error("score", e);
      return null;
    }));
  }
  async function render(variant) {
    const live = variant === "live";
    const box2 = document.createElement("div");
    box2.style.cssText = `position:fixed;left:-${SCORE_W + 600}px;top:0;width:${SCORE_W}px;pointer-events:none`;
    document.body.appendChild(box2);
    const O = window.opensheetmusicdisplay;
    const color = live ? "#f4f4f1" : "#1c1915";
    const osmd = new O.OpenSheetMusicDisplay(box2, {
      backend: "svg",
      autoResize: false,
      pageFormat: "Endless",
      drawTitle: !live,
      drawSubtitle: false,
      drawComposer: !live,
      drawLyricist: false,
      drawPartNames: false,
      drawCredits: false,
      drawMeasureNumbers: true,
      drawMetronomeMarks: true,
      defaultColorMusic: color,
      defaultColorLabel: color,
      defaultColorTitle: color
    });
    const R2 = osmd.EngravingRules;
    R2.RenderXMeasuresPerLineAkaSystem = 4;
    R2.StretchLastSystemLine = true;
    R2.LastSystemMaxScalingFactor = 3;
    R2.MinSkyBottomDistBetweenSystems = 1.5;
    R2.MinimumDistanceBetweenSystems = 5.4;
    R2.RenderMeasureNumbersOnlyAtSystemStart = true;
    try {
      R2.StaffLineColor = color;
    } catch (e) {
    }
    await osmd.load(OdeToJoy_default);
    osmd.zoom = 1;
    osmd.render();
    const svg = box2.querySelector("svg");
    const U = 10, notes = notesByBar(OdeToJoy_default);
    const bars = osmd.GraphicSheet.MeasureList.map((row, i) => {
      const gm = row[0], ps = gm.PositionAndShape, top = gm.ParentStaffLine.PositionAndShape.AbsolutePosition.y * U;
      return {
        i,
        top,
        left: (ps.AbsolutePosition.x + ps.BorderLeft) * U,
        right: (ps.AbsolutePosition.x + ps.BorderRight) * U,
        notes: gm.staffEntries.map((se, k) => {
          const n = notes[i][k] || {};
          return { x: se.PositionAndShape.AbsolutePosition.x * U - 0.5, ...n, y: n.midi ? noteY(top, n.midi) : top + 20 };
        })
      };
    });
    bars.forEach((b, i) => {
      b.first = i === 0 || bars[i - 1].top !== b.top;
    });
    const w = +svg.getAttribute("width"), h = Math.ceil(+svg.getAttribute("height")) + 20;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("width", w * RS);
    svg.setAttribute("height", h * RS);
    let s = new XMLSerializer().serializeToString(svg);
    s = s.replace(/#000000|#000\b|"black"/g, (m) => m === '"black"' ? `"${color}"` : color);
    box2.remove();
    const svgImg = await new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
    if (!svgImg) return null;
    const img = document.createElement("canvas");
    img.width = w * RS;
    img.height = h * RS;
    img.getContext("2d").drawImage(svgImg, 0, 0, img.width, img.height);
    centre(img, w, h, bars);
    const tops = [...new Set(bars.map((b) => b.top))];
    const sys = tops.map((top, k) => ({
      k,
      top,
      bars: bars.filter((b) => b.top === top),
      y0: k ? (tops[k - 1] + 40 + top) / 2 : 0,
      y1: k < tops.length - 1 ? (top + 40 + tops[k + 1]) / 2 : h
    }));
    bars.forEach((b) => {
      b.sys = tops.indexOf(b.top);
    });
    return { img, w, h, bars, sys, x0: bars[0].left, x1: bars[3].right, variant };
  }
  function centre(img, w, h, bars) {
    const c = document.createElement("canvas");
    c.width = w * 2;
    c.height = h * 2;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] > 100;
    bars.forEach((b) => b.notes.forEach((n) => {
      if (n.midi == null) return;
      const found = [];
      [-2, 2].forEach((off) => {
        const y = Math.round((n.y + off) * 2);
        let best = null, run = null, lo = 1e9, hi = -1;
        const close = () => {
          if (!run) return;
          const len = (run.b - run.a) / 2;
          if (len >= 7 && len <= 18 && (!best || len > best.len)) best = { c: (run.a + run.b) / 4, len };
          run = null;
        };
        for (let x = Math.round((n.x - 22) * 2); x <= Math.round((n.x + 12) * 2); x++) {
          if (on(x, y)) {
            if (!run) run = { a: x, b: x };
            run.b = x;
            if (x >= (n.x - 12) * 2 && x <= (n.x + 9) * 2) {
              lo = Math.min(lo, x);
              hi = Math.max(hi, x);
            }
          } else close();
        }
        close();
        if (best) found.push(best.c);
        else if (hi > lo) found.push((lo + hi) / 4);
      });
      if (found.length) n.x = found.reduce((a, v) => a + v, 0) / found.length;
    }));
  }
  var PAD = 56;
  var paperJob = null;
  function paperTex() {
    return paperJob || (paperJob = score("photo").then((p) => {
      if (!p) return null;
      const w = p.w + PAD * 2, h = Math.min(p.h, p.sys[3].top + 40 + 58) + PAD * 2;
      const c = document.createElement("canvas");
      c.width = w * 3;
      c.height = h * 3;
      const g = c.getContext("2d");
      g.scale(3, 3);
      g.fillStyle = "#e9e3d4";
      g.fillRect(0, 0, w, h);
      let a = 11;
      const r = () => {
        a = a * 1664525 + 1013904223 >>> 0;
        return a / 4294967296;
      };
      for (let i = 0; i < 16e3; i++) {
        g.fillStyle = `rgba(70,55,35,${r() * 0.06})`;
        g.fillRect(r() * w, r() * h, 1.2, 1.2);
      }
      g.drawImage(p.img, PAD, PAD, p.w, p.h);
      const fold = g.createLinearGradient(w * 0.5, 0, w * 0.56, 0);
      fold.addColorStop(0, "rgba(60,45,25,0)");
      fold.addColorStop(0.5, "rgba(60,45,25,0.12)");
      fold.addColorStop(1, "rgba(60,45,25,0)");
      g.fillStyle = fold;
      g.fillRect(w * 0.48, 0, w * 0.1, h);
      return { c, w, h };
    }));
  }
  function glyphs(sc, k, up = 34) {
    const S = sc.sys[k], y0 = Math.floor(S.top - up), hh = up + 78, x0 = Math.floor(sc.x0 - 4), ww = Math.ceil(sc.x1 - sc.x0 + 8);
    const c = document.createElement("canvas");
    c.width = ww * 2;
    c.height = hh * 2;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(sc.img, x0 * RS, y0 * RS, ww * RS, hh * RS, 0, 0, ww * 2, hh * 2);
    const d = g.getImageData(0, 0, ww * 2, hh * 2).data, on = (x, y) => d[(y * ww * 2 + x) * 4 + 3] > 90;
    const rowFill = [];
    for (let y = 0; y < hh * 2; y++) {
      let n = 0;
      for (let x = 0; x < ww * 2; x += 3) if (on(x, y)) n++;
      rowFill.push(n / (ww * 2 / 3));
    }
    const line = (y) => rowFill[y] > 0.6;
    const cols = [];
    for (let x = 0; x < ww * 2; x++) {
      let n = 0, a = 1e9, b = -1;
      for (let y = 0; y < hh * 2; y++) if (!line(y) && on(x, y)) {
        n++;
        if (y < a) a = y;
        if (y > b) b = y;
      }
      cols.push({ n, a, b });
    }
    const out = [];
    let run = null;
    cols.forEach((cl, x) => {
      if (cl.n > 1) {
        if (!run) run = { x0: x, x1: x, a: cl.a, b: cl.b };
        run.x1 = x;
        run.a = Math.min(run.a, cl.a);
        run.b = Math.max(run.b, cl.b);
      } else if (run && x - run.x1 > 3) {
        out.push(run);
        run = null;
      }
    });
    if (run) out.push(run);
    return out.filter((r) => r.x1 - r.x0 > 2 && r.b - r.a > 6).map((r) => ({ x: x0 + r.x0 / 2 - 2, y: y0 + r.a / 2 - 2, w: (r.x1 - r.x0) / 2 + 4, h: (r.b - r.a) / 2 + 4 }));
  }
  var NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  var pitchName = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
  var ac = null;
  var banks = null;
  var muted = false;
  var tap = null;
  var sound = { toggle() {
    muted = !muted;
    return muted;
  }, get muted() {
    return muted;
  } };
  async function piano() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      banks = await Promise.all([[60, C4_default], [66, Fs4_default], [72, C5_default]].map(async ([m, u8]) => [m, await ac.decodeAudioData(u8.slice().buffer)]));
      tap = ac.createAnalyser();
      tap.fftSize = 1024;
      window.__audio = { level() {
        const d = new Float32Array(tap.fftSize);
        tap.getFloatTimeDomainData(d);
        return Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
      }, state: () => ac.state };
    }
    if (ac.state === "suspended") await ac.resume();
    return ac;
  }
  function play(list, bpm) {
    let stopped = false, srcs = [], out = null;
    if (window.__MANUAL || muted) return () => {
    };
    piano().then((ctx) => {
      if (stopped) return;
      const spq = 60 / bpm;
      out = ctx.createGain();
      out.gain.value = 0.8;
      out.connect(ctx.destination);
      out.connect(tap);
      let t = ctx.currentTime + 0.05;
      list.forEach((n) => {
        if (n.midi != null) {
          const [m, buf] = banks.reduce((a, b) => Math.abs(b[0] - n.midi) < Math.abs(a[0] - n.midi) ? b : a);
          const s = ctx.createBufferSource(), g = ctx.createGain(), len = n.q * spq;
          s.buffer = buf;
          s.playbackRate.value = Math.pow(2, (n.midi - m) / 12);
          g.gain.setValueAtTime(1, t);
          g.gain.setValueAtTime(1, t + len * 0.9);
          g.gain.exponentialRampToValueAtTime(1e-3, t + len * 0.9 + 0.4);
          s.connect(g).connect(out);
          s.start(t);
          s.stop(t + len + 0.5);
          srcs.push(s);
        }
        t += n.q * spq;
      });
    }).catch(() => {
    });
    return () => {
      stopped = true;
      srcs.forEach((s) => {
        try {
          s.stop();
        } catch (e) {
        }
      });
      if (out) out.disconnect();
    };
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  var WIN = { x: 140, y: 250, w: 880, bar: 40 };
  WIN.h = WIN.w * 9 / 16;
  WIN.s = WIN.w / W;
  var POPS = [
    { x: 178, y: 318, r: -1.4, t: "Unlock this song", b: "Buy" },
    { x: 548, y: 368, r: 1.1, t: "Start your free trial", b: "Start" },
    { x: 246, y: 452, r: 0.7, t: "Go Premium", b: "Upgrade" },
    { x: 640, y: 506, r: -0.9, t: "Book a lesson", b: "Book" },
    { x: 166, y: 584, r: 1.6, t: "Sign up to keep reading", b: "Sign up" },
    { x: 620, y: 640, r: -0.5, t: "Pro members only", b: "Join" },
    { x: 716, y: 300, r: 2.2, t: "Ad, skip in 5", b: null },
    { x: 306, y: 694, r: -1.8, t: "Get the app to continue", b: "Get" }
  ];
  var POP_H = 72;
  function browser(ctx, a = 1) {
    if (a <= 3e-3) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = rgba(INK, 0.34);
    ctx.lineWidth = 1.5;
    rrect(ctx, WIN.x - 0.75, WIN.y - 0.75, WIN.w + 1.5, WIN.bar + WIN.h + 1.5, 10);
    ctx.stroke();
    ctx.fillStyle = STONE;
    ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.bar);
    ctx.strokeStyle = rgba(INK, 0.2);
    ctx.beginPath();
    ctx.moveTo(WIN.x, WIN.y + WIN.bar);
    ctx.lineTo(WIN.x + WIN.w, WIN.y + WIN.bar);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(WIN.x + 22 + i * 18, WIN.y + WIN.bar / 2, 5, 0, 7);
      ctx.strokeStyle = rgba(INK, 0.4);
      ctx.stroke();
    }
    rrect(ctx, WIN.x + 96, WIN.y + 10, WIN.w - 120, WIN.bar - 20, 10);
    ctx.fillStyle = rgba(INK, 0.06);
    ctx.fill();
    zone(ctx, WIN.x, WIN.y, WIN.w, WIN.bar + WIN.h, "browser");
    ctx.restore();
  }
  function popup(ctx, P, p) {
    if (p.a <= 3e-3) return;
    ctx.save();
    ctx.globalAlpha *= p.a;
    ctx.translate(P.x + p.dx, P.y + p.dy);
    ctx.rotate(P.r * Math.PI / 180 * (1 - p.fly));
    ctx.scale(p.k, p.k);
    ctx.font = "600 23px Geist";
    const tw = ctx.measureText(P.t).width;
    ctx.font = "600 19px Geist";
    const bw = P.b ? ctx.measureText(P.b).width + 34 : 0;
    const POP_W = 62 + tw + (P.b ? 28 + bw + 16 : 26);
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    rrect(ctx, 0, 0, POP_W, POP_H, 12);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.shadowColor = "transparent";
    icon(ctx, "lock", 34, POP_H / 2, 30, PAPER);
    ctx.font = "600 23px Geist";
    ctx.fillStyle = PAPER;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ft(ctx, P.t, 62, POP_H / 2 + 1, { on: "browser" });
    if (P.b) {
      ctx.font = "600 19px Geist";
      rrect(ctx, POP_W - bw - 16, POP_H / 2 - 19, bw, 38, 19);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ft(ctx, P.b, POP_W - 16 - bw / 2, POP_H / 2 + 1, { on: "browser" });
    }
    ctx.restore();
  }
  function frame(ctx, video, x, y, s, a = 1, name = "The Struggle") {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = "#000";
    ctx.fillRect(x, y, W * s, H * s);
    if (video && video.readyState >= 2) {
      try {
        ctx.drawImage(video, x, y, W * s, H * s);
      } catch (e) {
      }
    } else if (s > 0.8) {
      label(ctx, `Video: ${name}`, x + W * s / 2, y + H * s / 2 - 18, { align: "center", color: MUTED, size: 22 });
      ctx.font = '400 20px "JetBrains Mono"';
      ctx.fillStyle = SOFT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ft(ctx, "assets/video/struggle.mp4", x + W * s / 2, y + H * s / 2 + 22);
    }
    ctx.restore();
  }
  var BILL = [
    { label: "Musicnotes, 1 song", amt: 8.99 },
    { label: "Musicnotes Pro trial", amt: 0, star: true },
    { label: "Fender Play, 1 year", amt: 149.99 },
    { label: "Guitar teacher, 1 hour", amt: 50 }
  ];
  var money = (v) => "$" + v.toFixed(2);
  function receipt(ctx, x, y, w, o) {
    const LH2 = 70, top = y + 96, lines = o.lines;
    const h = 96 + lines.length * LH2 + 150;
    ctx.save();
    ctx.globalAlpha *= o.a == null ? 1 : o.a;
    ctx.fillStyle = o.paper || INK;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    for (let px = x + w; px > x; px -= 20) {
      ctx.lineTo(px - 10, y + h + 12);
      ctx.lineTo(px - 20, y + h);
    }
    ctx.closePath();
    ctx.fill();
    zone(ctx, x, y, w, h + 12, "receipt");
    label(ctx, o.head || "Receipt", x + w / 2, y + 50, { align: "center", color: "#55554f", on: "receipt" });
    ctx.font = '400 27px "JetBrains Mono"';
    ctx.textBaseline = "middle";
    lines.forEach((ln, i) => {
      const p = o.shown[i] || 0;
      if (p <= 3e-3) return;
      const ly = top + i * LH2 + LH2 / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, ly - LH2 / 2, 40 + (w - 40) * ease.expoOut(p), LH2);
      ctx.clip();
      ctx.fillStyle = PAPER;
      ctx.textAlign = "left";
      ft(ctx, ln.label, x + 36, ly, { on: "receipt" });
      ctx.textAlign = "right";
      ft(ctx, money(ln.amt) + (ln.star ? "*" : ""), x + w - 36, ly, { on: "receipt" });
      ctx.restore();
      ctx.strokeStyle = "rgba(10,10,11,0.14)";
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(x + 36, ly + LH2 / 2);
      ctx.lineTo(x + w - 36, ly + LH2 / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    const ty = top + lines.length * LH2 + 58;
    ctx.save();
    if (o.totalA != null) ctx.globalAlpha *= o.totalA;
    ctx.fillStyle = PAPER;
    ctx.fillRect(x + 36, ty - 50, w - 72, 2);
    ctx.font = `500 ${lerp(34, 46, o.big || 0)}px "JetBrains Mono"`;
    ctx.textAlign = "left";
    ft(ctx, "Total", x + 36, ty, { on: "receipt" });
    ctx.textAlign = "right";
    ft(ctx, money(o.total || 0), x + w - 36, ty, { on: "receipt" });
    if (o.strike > 3e-3) {
      const tw = ctx.measureText(money(o.total || 0)).width;
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w - 36 - tw - 8, ty);
      ctx.lineTo(x + w - 36 - tw - 8 + (tw + 16) * o.strike, ty);
      ctx.stroke();
    }
    ctx.restore();
    if (o.note && (o.noteA || 0) > 3e-3) {
      ctx.save();
      ctx.globalAlpha *= o.noteA;
      ctx.font = '400 20px "JetBrains Mono"';
      ctx.fillStyle = "#55554f";
      ctx.textAlign = "left";
      ft(ctx, o.note, x + 36, ty + 52, { on: "receipt" });
      ctx.restore();
    }
    ctx.restore();
    return { h: h + 12, lineY: (i) => top + i * LH2 + LH2 / 2 };
  }

  // js/anim/paywall.js
  var shared = { video: null };
  var RX = 1180;
  var RY = 250;
  var RW = 600;
  var BIG = 1.5;
  function paywall(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const bill = opts.part === "bill";
    let video = null, here = false;
    if (!bill) {
      video = document.createElement("video");
      video.preload = "auto";
      video.playsInline = true;
      video.addEventListener("loadeddata", () => {
        shared.video = video;
        if (here && S.small === 0) play2();
      });
      video.src = opts.src || "assets/video/struggle.mp4";
    }
    const fresh = () => ({ a: 0, k: 0.92, dx: 0, dy: 10, fly: 0 });
    const S = { in: 0, small: 0, g: 1, pop: POPS.map(fresh), shown: BILL.map(() => 0), total: 0, big: 0, noteA: 0, rc: 0 };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    function play2() {
      if (!video || window.__MANUAL) return;
      const p = video.play();
      if (p) p.catch(() => {
        video.muted = true;
        video.play().catch(() => {
        });
      });
    }
    function lineTarget(i) {
      return { x: RX + 30, y: RY + 96 + i * 70 + 6 };
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      const e = ease.cubicInOut(S.small), g = ease.cubicInOut(S.g), k = lerp(1, BIG, g);
      const ox = lerp(0, (W - WIN.w * BIG) / 2 - WIN.x * BIG, g), oy = lerp(0, (H - (WIN.bar + WIN.h) * BIG) / 2 - WIN.y * BIG, g);
      frame(ctx, bill ? shared.video : video, lerp(0, ox + WIN.x * k, e), lerp(0, oy + (WIN.y + WIN.bar) * k, e), lerp(1, WIN.s * k, e), 1);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(k, k);
      browser(ctx, sm(0.55, 1, S.small));
      POPS.forEach((P, i) => popup(ctx, P, S.pop[i]));
      ctx.restore();
      if (bill) {
        kicker(ctx, "One song, 2026 prices", S.rc);
        ctx.save();
        ctx.translate((1 - S.rc) * 150, 0);
        receipt(ctx, RX, RY, RW, { a: S.rc, lines: BILL, shown: S.shown, total: S.total, big: S.big, note: "*then $36.99 a year", noteA: S.noteA });
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = S.rc;
        ctx.font = "300 20px Geist";
        ctx.fillStyle = SOFT;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ft(ctx, "Prices from musicnotes.com, fender.com and playguitar.com (US median lesson), November 2026", 140, 990);
        ctx.restore();
      }
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      if (!bill) {
        S.small = n >= 1 ? 1 : 0;
        S.g = 1;
        S.pop.forEach((p) => Object.assign(p, n >= 1 ? { a: 1, k: 1, dx: 0, dy: 0, fly: 0 } : fresh()));
        return;
      }
      S.small = 1;
      S.rc = 1;
      S.g = 0;
      S.pop.forEach((p, i) => Object.assign(p, i < n && i < BILL.length ? { a: 0, k: 0.5, dx: 0, dy: 0, fly: 1 } : { a: 1, k: 1, dx: 0, dy: 0, fly: 0 }));
      S.shown = BILL.map((_, i) => i < n ? 1 : 0);
      S.total = BILL.slice(0, n).reduce((s, it) => s + it.amt, 0);
      S.noteA = n >= 2 ? 1 : 0;
      S.big = n >= BILL.length ? 1 : 0;
    }
    function printLine(i) {
      const P = POPS[i], t = lineTarget(i), p = S.pop[i];
      tw.to(p, { dx: t.x - P.x, dy: t.y - P.y, k: 0.5, fly: 1 }, 0.9, ease.cubicInOut);
      later(520, () => tw.to(p, { a: 0 }, 0.35, ease.linear));
      later(640, () => tw.to(S.shown, { [i]: 1 }, 0.7, ease.linear));
      later(700, () => tw.to(S, { total: BILL.slice(0, i + 1).reduce((s, it) => s + it.amt, 0) }, 0.9, ease.cubicInOut));
      if (i === 1) later(900, () => tw.to(S, { noteA: 1 }, 0.6, ease.linear));
      if (i === BILL.length - 1) later(1500, () => tw.to(S, { big: 1 }, 0.9));
    }
    return {
      enter(step) {
        resize();
        here = true;
        set(step);
        if (bill && step === 0) {
          S.rc = 0;
          S.g = 1;
          tw.to(S, { g: 0 }, 1.1, ease.linear);
          later(800, () => tw.to(S, { rc: 1 }, 1));
        }
        if (!bill && step === 0 && video) {
          if (video.readyState >= 2) video.currentTime = 0;
          play2();
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) {
          set(n);
          if (!bill && n === 0) play2();
          return;
        }
        if (!bill && n === 1) {
          if (video) video.pause();
          tw.to(S, { small: 1 }, 1.4, ease.linear);
          POPS.forEach((P, i) => later(1250 + i * 110, () => tw.to(S.pop[i], { a: 1, k: 1, dy: 0 }, 0.45)));
        }
        if (bill && n >= 1 && n <= BILL.length) printLine(n - 1);
      },
      leave() {
        here = false;
        timers = [];
        loop.stop();
        if (video) video.pause();
      },
      replay() {
        if (!bill && video && S.small === 0) {
          video.currentTime = 0;
          play2();
        } else this.enter(0);
      }
    };
  }

  // js/anim/page.js
  var NEEDS = [
    { ic: "speaker-high", lb: "Hear it" },
    { ic: "repeat", lb: "Loop the hard bars" },
    { ic: "ear", lb: "Am I right?" },
    { ic: "signpost", lb: "What next?" }
  ];
  var STRIP_Y = 984;
  var SHOT = { cx: 960, cy: 534, w: 1400 };
  var COACH = ["Play bars 5-8 at 90% until you get three clean in a row.", "Three clean at 80% earned the next 10%."];
  var BAND_UP = 24;
  var BAND_DN = 64;
  var LOOPS = 5;
  var WRONG = 6;
  function page(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const mode = opts.mode || "dead", alive = mode === "alive", dead = mode === "dead", close = mode === "close";
    let photo2 = null, live = null, paper = null, K2 = 1.82, LX2 = 49, LY = 40, rowY = 620;
    const P0 = { tilt: 1, rot: -0.028, curl: 1, scale: 1, cx: SHOT.cx, cy: SHOT.cy, a: 1 };
    const S = {
      in: 0,
      chrome: 1,
      P: { ...P0 },
      live: 0,
      file: 0,
      conv: 0,
      row: [0, 0, 0, 0],
      ok: [0, 0, 0, 0],
      no: [0, 0, 0, 0],
      play: 0,
      drag: 0,
      arcs: 0,
      ask: 0,
      // the four failures (dead)
      dim: 0,
      stat: 0,
      guitar: Array(10).fill(0),
      out: Array(10).fill(0),
      sy: [0, 0, 0, 0],
      sa: [1, 1, 1, 1],
      // each system's offset and strength
      curA: 0,
      curX: 0,
      band: 0,
      reps: 0,
      offer: 0,
      auto: 0,
      trail: 0,
      slip: 0,
      coach: 0,
      typed: 0,
      words: 0
    };
    const tw = new Tweens();
    let T = 0, timers = [], stopSound = () => {
    }, hear = null, cur = 0;
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    Promise.all([score("photo"), score("live"), paperTex()]).then(([p, l, tex]) => {
      photo2 = p;
      live = l;
      paper = tex;
      if (!l) return;
      const top = l.sys[0].top - 32, bot = l.sys[3].top + 70;
      K2 = Math.min(1640 / (l.x1 - l.x0), 742 / (bot - top));
      LX2 = W / 2 - (l.x0 + l.x1) / 2 * K2;
      LY = 176 - top * K2;
      rowY = LY + (l.sys[1].top + BAND_DN) * K2 + 100;
      if (close) {
        S.live = 1;
        S.sa = [0, 0, 0, 1];
        S.sy[3] = 800 - (LY + l.sys[3].top * K2);
      }
      if (alive && cur > 0) set(cur);
    });
    function bend(P) {
      const N = 90, k = SHOT.w * P.scale / paper.w, rows = [];
      let total = 0;
      for (let r = 0; r < N; r++) {
        const v0 = r / N, v1 = (r + 1) / N, vm = (v0 + v1) / 2, s = 1 / (1 + P.tilt * 0.4 * (1 - vm));
        const h = paper.h / N * k * s;
        rows.push({ v0, v1, h, w: paper.w * k * s, bow: P.curl * 16 * Math.sin(Math.PI * vm) });
        total += h;
      }
      let y = -total / 2;
      rows.forEach((rw) => {
        rw.y = y;
        y += rw.h;
      });
      return { rows, k };
    }
    function at(B, P, px, py) {
      const v = clamp(py / paper.h, 0, 0.9999), r = Math.floor(v * B.rows.length), rw = B.rows[r];
      const y = rw.y + (v * B.rows.length - r) * rw.h, x = -rw.w / 2 + rw.bow + px / paper.w * rw.w;
      const c = Math.cos(P.rot), s = Math.sin(P.rot);
      return { x: P.cx + x * c - y * s, y: P.cy + x * s + y * c };
    }
    function drawPaper(B, P) {
      if (P.a <= 3e-3) return;
      ctx.save();
      ctx.globalAlpha *= P.a;
      ctx.translate(P.cx, P.cy);
      ctx.rotate(P.rot);
      const last = B.rows[B.rows.length - 1], top = B.rows[0].y, bot = last.y + last.h, half = last.w / 2;
      const edge = () => {
        ctx.beginPath();
        B.rows.forEach((rw, i) => i ? ctx.lineTo(-rw.w / 2 + rw.bow, rw.y) : ctx.moveTo(-rw.w / 2 + rw.bow, rw.y));
        ctx.lineTo(-last.w / 2 + last.bow, bot);
        ctx.lineTo(last.w / 2 + last.bow, bot);
        for (let i = B.rows.length - 1; i >= 0; i--) {
          const rw = B.rows[i];
          ctx.lineTo(rw.w / 2 + rw.bow, rw.y);
        }
        ctx.closePath();
      };
      ctx.save();
      edge();
      ctx.clip();
      B.rows.forEach((rw) => ctx.drawImage(paper.c, 0, rw.v0 * paper.c.height, paper.c.width, (rw.v1 - rw.v0) * paper.c.height, -rw.w / 2 + rw.bow - 4, rw.y, rw.w + 8, rw.h + 0.7));
      ctx.restore();
      edge();
      const gl = ctx.createLinearGradient(-half, top, half, bot);
      gl.addColorStop(0, `rgba(255,246,225,${0.05 * P.tilt})`);
      gl.addColorStop(0.55, "rgba(0,0,0,0)");
      gl.addColorStop(1, `rgba(0,0,0,${0.42 * P.tilt})`);
      ctx.fillStyle = gl;
      ctx.fill();
      ctx.restore();
      const a = at(B, P, 0, 0), b = at(B, P, paper.w, paper.h), c = at(B, P, 0, paper.h), d = at(B, P, paper.w, 0);
      const x0 = Math.min(a.x, c.x), x1 = Math.max(b.x, d.x), y0 = Math.min(a.y, d.y), y1 = Math.max(b.y, c.y);
      zone(ctx, x0, y0, x1 - x0, y1 - y0, "page");
    }
    function flatTarget() {
      const left = LX2 - PAD * K2, top = LY + (live.bars[0].top - PAD - photo2.bars[0].top) * K2;
      return { tilt: 0, rot: 0, curl: 0, scale: K2 * paper.w / SHOT.w, cx: left + paper.w * K2 / 2, cy: top + paper.h * K2 / 2, a: 1 };
    }
    const Lp = (x, y, k) => ({ x: LX2 + x * K2, y: LY + y * K2 + S.sy[k] });
    const notesOf = (from, to) => live.bars.slice(from, to).flatMap((b) => b.notes.map((n) => ({ ...n, top: b.top, k: b.sys })));
    const wipeY = () => lerp(-14, H + 14, S.conv);
    function strip() {
      const A = S.chrome * (1 - S.dim);
      if (A <= 3e-3) return;
      ctx.save();
      ctx.globalAlpha *= A;
      const any = Math.max(...S.row);
      ctx.strokeStyle = rgba(INK, 0.16 * any);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(140, STRIP_Y - 46);
      ctx.lineTo(1780, STRIP_Y - 46);
      ctx.stroke();
      ctx.font = "500 31px Geist";
      const ws = NEEDS.map((n) => 56 + ctx.measureText(n.lb).width + 54), gap = (1640 - ws.reduce((a, b) => a + b, 0)) / 3;
      let x = 140;
      NEEDS.forEach((n, i) => {
        const a = S.row[i], x0 = x;
        x += ws[i] + gap;
        if (a <= 3e-3) return;
        const y = STRIP_Y + (1 - a) * 10;
        ctx.save();
        ctx.globalAlpha *= a;
        icon(ctx, n.ic, x0 + 20, y, 42, INK);
        ctx.font = "500 31px Geist";
        ctx.fillStyle = INK;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ft(ctx, n.lb, x0 + 56, y + 1);
        const mx = x0 + ws[i] - 16;
        cross(ctx, mx, y, 22, S.no[i] * (1 - S.ok[i]), MUTED, 2.8);
        tick(ctx, mx, y, 30, S.ok[i], INK, 3.2);
        ctx.restore();
      });
      ctx.restore();
    }
    function failures(B, P) {
      if (S.play > 3e-3) {
        const c = at(B, P, paper.w / 2, paper.h * 0.47), k = 1 - 0.12 * Math.sin(Math.PI * sm(0.25, 0.45, S.play));
        ctx.save();
        ctx.globalAlpha *= sm(0, 0.15, S.play) * (1 - sm(0.75, 1, S.play));
        ctx.translate(c.x, c.y);
        ctx.scale(k, k);
        ctx.beginPath();
        ctx.arc(0, 0, 84, 0, 7);
        ctx.fillStyle = "rgba(10,10,11,0.84)";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-23, -38);
        ctx.lineTo(41, 0);
        ctx.lineTo(-23, 38);
        ctx.closePath();
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.restore();
      }
      if (S.drag > 3e-3) {
        const b4 = photo2.bars[4], b7 = photo2.bars[7], x0 = PAD + b4.notes[0].x - 14, x1 = PAD + b7.right, y0 = PAD + b4.top - BAND_UP, y1 = PAD + b4.top + BAND_DN;
        const w = Math.sin(Math.PI * clamp(S.drag, 0, 1)) * (x1 - x0), q = [at(B, P, x0, y0), at(B, P, x0 + w, y0), at(B, P, x0 + w, y1), at(B, P, x0, y1)];
        ctx.save();
        ctx.globalAlpha *= sm(0, 0.08, S.drag) * (1 - sm(0.86, 1, S.drag));
        ctx.strokeStyle = "#0a0a0b";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([12, 9]);
        ctx.beginPath();
        q.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(q[2].x + 22, q[2].y + 30, 34, 0, 7);
        ctx.fillStyle = "rgba(10,10,11,0.84)";
        ctx.fill();
        icon(ctx, "hand-pointing", q[2].x + 22, q[2].y + 30, 46, INK);
        ctx.restore();
      }
      if (S.arcs > 3e-3) {
        const x = lerp(1840, -120, S.arcs), cy = SHOT.cy;
        ctx.save();
        ctx.globalAlpha *= sm(0, 0.1, S.arcs) * (1 - sm(0.8, 1, S.arcs));
        ctx.globalCompositeOperation = "difference";
        ctx.strokeStyle = "#f4f4f1";
        ctx.lineWidth = 5.5;
        ctx.lineCap = "round";
        for (let i = 0; i < 5; i++) {
          ctx.globalAlpha *= 0.86;
          ctx.beginPath();
          ctx.arc(x + 430, cy, 150 + i * 58, Math.PI * 0.8, Math.PI * 1.2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (S.ask > 3e-3) {
        const c = at(B, P, paper.w / 2, paper.h * 0.47);
        ctx.save();
        ctx.globalAlpha *= S.ask;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 84, 0, 7);
        ctx.fillStyle = "rgba(10,10,11,0.84)";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.font = `500 104px ${DISPLAY}`;
        ctx.fillStyle = INK;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ft(ctx, "?", c.x, c.y + 5, { on: "page" });
        ctx.restore();
      }
    }
    function stat() {
      if (S.stat <= 3e-3) return;
      ctx.save();
      ctx.globalAlpha *= S.stat;
      ctx.font = `500 168px ${DISPLAY}`;
      ctx.letterSpacing = "-0.035em";
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ft(ctx, "9 in 10", 140, 400 + (1 - S.stat) * 14);
      ctx.letterSpacing = "0px";
      ctx.font = "400 40px Geist";
      ctx.fillStyle = CHAR;
      ft(ctx, "new guitarists quit within a year", 146, 476);
      ctx.font = "300 20px Geist";
      ctx.fillStyle = SOFT;
      ft(ctx, "Fender CEO Andy Mooney, interviews 2015 to 2022", 140, 990);
      ctx.restore();
      for (let i = 0; i < 10; i++) {
        const a = S.guitar[i];
        if (a <= 3e-3) continue;
        icon(ctx, "guitar-light", 226 + i * 163, 740 + (1 - a) * 16, 124, INK, a * (1 - 0.84 * S.out[i]));
      }
    }
    function liveScore(clipY) {
      if (S.live <= 3e-3 || !live) return;
      ctx.save();
      if (clipY != null) {
        ctx.beginPath();
        ctx.rect(0, 0, W, clipY);
        ctx.clip();
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, 0, W, clipY);
      }
      live.sys.forEach((sy, k) => {
        const a = S.live * S.sa[k];
        if (a <= 3e-3) return;
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.drawImage(live.img, 0, sy.y0 * RS, live.w * RS, (sy.y1 - sy.y0) * RS, LX2, LY + sy.y0 * K2 + S.sy[k], live.w * K2, (sy.y1 - sy.y0) * K2);
        if (clipY == null) zone(ctx, LX2 + live.x0 * K2, LY + (sy.top - 6) * K2 + S.sy[k], (live.x1 - live.x0) * K2, 52 * K2, "score");
        ctx.restore();
      });
      ctx.restore();
    }
    function cursor() {
      if (S.curA <= 3e-3 || !hear) return;
      const ns = notesOf(hear.from, hear.to), spq = 60 / BPM, t = T - hear.t0;
      let acc = 0, i = 0;
      for (; i < ns.length; i++) {
        if (t < acc + ns[i].q * spq) break;
        acc += ns[i].q * spq;
      }
      const n = ns[Math.min(i, ns.length - 1)], p = Lp(n.x, n.top, n.k);
      S.curX += (p.x - S.curX) * (1 - Math.exp(-28 * (S.dt || 0.016)));
      ctx.save();
      ctx.globalAlpha *= S.curA;
      ctx.fillStyle = ACCENT;
      rrect(ctx, S.curX - 3.5, p.y - 26 * K2, 7, 92 * K2, 3.5);
      ctx.fill();
      let on = 0;
      ns.forEach((m, j) => {
        const f = j <= i ? clamp(1 - (t - on) / 0.75, 0, 1) : 0;
        on += m.q * spq;
        if (f <= 0 || j > i) return;
        const q = Lp(m.x, m.y, m.k);
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(-0.36);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.6 * K2, 4.9 * K2, 0, 0, 7);
        ctx.fillStyle = rgba(ACCENT, f);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(q.x, q.y, (11 + 9 * (1 - f)) * K2, 0, 7);
        ctx.strokeStyle = rgba(ACCENT, f * 0.9);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      });
      ctx.restore();
      if (i >= ns.length && t > acc + 0.5) {
        hear = null;
        tw.to(S, { curA: 0 }, 0.6, ease.linear);
      }
    }
    function bandBox() {
      const b4 = live.bars[4], b7 = live.bars[7];
      return { a: Lp(b4.notes[0].x - 13, b4.top - BAND_UP, 1), z: Lp(b7.right, b4.top + BAND_DN, 1) };
    }
    function band() {
      if (S.band <= 3e-3) return;
      const { a, z } = bandBox(), w = (z.x - a.x) * ease.expoOut(clamp(S.band, 0, 1)), h = z.y - a.y;
      ctx.save();
      ctx.fillStyle = rgba(INK, 0.06);
      ctx.fillRect(a.x, a.y, w, h);
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(a.x + 0.5, a.y + 0.5, w, h);
      ctx.fillStyle = INK;
      rrect(ctx, a.x - 5, a.y - 10, 10, h + 20, 5);
      ctx.fill();
      rrect(ctx, a.x + w - 5, a.y - 10, 10, h + 20, 5);
      ctx.fill();
      if (S.reps > 0 && S.reps < LOOPS) {
        const f = S.reps - Math.floor(S.reps);
        ctx.fillStyle = ACCENT;
        rrect(ctx, a.x + 8 + (w - 16) * f - 3.5, a.y + 6, 7, h - 12, 3.5);
        ctx.fill();
      }
      ctx.restore();
    }
    function practice() {
      if (S.band <= 0.5) return;
      const y = rowY + S.sy[1], x0 = 140, R2 = 18, GAP2 = 58;
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const tempoA = sm(0, 0.4, S.reps);
      if (tempoA > 0) {
        ctx.save();
        ctx.globalAlpha *= tempoA;
        ctx.font = '500 30px "JetBrains Mono"';
        ctx.fillStyle = MUTED;
        ft(ctx, "80%", x0, y + 1);
        ctx.restore();
      }
      for (let i = 0; i < LOOPS; i++) {
        const p = sm(i + 0.86, i + 1, S.reps);
        if (p <= 0) continue;
        ctx.beginPath();
        ctx.arc(x0 + 118 + i * GAP2, y, R2 * (0.6 + 0.4 * p), 0, 7);
        if (i < 2) {
          ctx.strokeStyle = rgba(INK, 0.75 * p);
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = rgba(INK, p);
          ctx.fill();
        }
      }
      const ox = x0 + 118 + LOOPS * GAP2;
      if (S.offer > 3e-3) {
        const a = S.offer * (1 - S.auto);
        ctx.font = "500 28px Geist";
        const t = "Try 90%", w2 = ctx.measureText(t).width + 48;
        if (a > 3e-3) {
          ctx.save();
          ctx.globalAlpha *= a;
          rrect(ctx, ox, y - 26, w2, 52, 26);
          ctx.strokeStyle = rgba(INK, 0.6);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.textAlign = "center";
          ft(ctx, t, ox + w2 / 2, y + 1);
          ctx.restore();
        }
      }
      if (S.auto > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= S.auto;
        ctx.font = '500 30px "JetBrains Mono"';
        ctx.fillStyle = MUTED;
        ft(ctx, "90%", ox + 8, y + 1);
        const dx2 = ox + 8 + 118, p = S.slip;
        icon(ctx, "microphone", dx2 + 4, y, 46, ACCENT, 1 - p);
        if (p > 0) {
          ctx.beginPath();
          ctx.arc(dx2, y, R2, 0, 7);
          ctx.strokeStyle = rgba(ACCENT, p);
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.globalAlpha *= p;
          ctx.font = '500 30px "JetBrains Mono"';
          ctx.fillStyle = ACCENT;
          ft(ctx, "wrong note, bar 6", dx2 + 40, y + 1);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    function trail() {
      if (S.trail <= 3e-3 && S.slip <= 3e-3) return;
      const ns = notesOf(4, 8), pts = ns.map((n, i) => Lp(n.x, i === WRONG ? n.y - 10 : n.y, 1));
      const upto = S.trail * (pts.length - 1);
      ctx.save();
      if (S.slip > 3e-3) {
        const b = live.bars[5], a = Lp(b.left, b.top - BAND_UP, 1), z = Lp(b.right, b.top + BAND_DN, 1);
        ctx.fillStyle = rgba(ACCENT, 0.17 * S.slip);
        ctx.fillRect(a.x, a.y, z.x - a.x, z.y - a.y);
      }
      ctx.strokeStyle = rgba(ACCENT, 0.6);
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i > upto + 1) return;
        const f = clamp(upto - (i - 1), 0, 1);
        if (!i) ctx.moveTo(p.x, p.y);
        else {
          const q = pts[i - 1];
          ctx.lineTo(lerp(q.x, p.x, f), lerp(q.y, p.y, f));
        }
      });
      ctx.stroke();
      pts.forEach((p, i) => {
        if (i > upto) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (i === WRONG ? 5.4 : 4) * K2, 0, 7);
        ctx.fillStyle = ACCENT;
        ctx.fill();
      });
      if (S.slip > 3e-3) {
        const p = pts[WRONG];
        ctx.beginPath();
        ctx.arc(p.x, p.y, (15 + 12 * (1 - S.slip)) * K2, 0, 7);
        ctx.strokeStyle = rgba(ACCENT, S.slip);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }
    function coach() {
      if (S.coach <= 3e-3) return;
      const x = 140, y = rowY + S.sy[1] + 66, w = 1240, h = 140;
      ctx.save();
      ctx.globalAlpha *= S.coach;
      rrect(ctx, x, y, w, h, 18);
      ctx.strokeStyle = rgba(INK, 0.3);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      zone(ctx, x, y, w, h, "coach");
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(x + 46, y + 62, 11, 8, -0.35, 0, 7);
      ctx.fill();
      ctx.fillRect(x + 54.5, y + 24, 3.4, 39);
      const n = Math.round(S.typed), a = COACH[0].slice(0, n), b = COACH[1].slice(0, Math.max(0, n - COACH[0].length));
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "500 37px Geist";
      ctx.fillStyle = INK;
      ft(ctx, a, x + 96, y + 50, { on: "coach" });
      ctx.font = "400 28px Geist";
      ctx.fillStyle = CHAR;
      if (b) ft(ctx, b, x + 96, y + 98, { on: "coach" });
      ctx.restore();
    }
    function lastLine() {
      ctx.save();
      ctx.globalAlpha *= S.words;
      label(ctx, "Thank you", 140, 322);
      ctx.font = `500 148px ${DISPLAY}`;
      ctx.letterSpacing = "-0.035em";
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ft(ctx, "Now it listens.", 140, 478 + (1 - S.words) * 12);
      ctx.letterSpacing = "0px";
      ctx.font = '400 40px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ft(ctx, "the-nice-plates-gmgx.onrender.com", 140, 574);
      ctx.restore();
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      S.dt = dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      if (close) {
        if (live) {
          liveScore();
          cursor();
        }
        lastLine();
        return;
      }
      const converting = S.conv > 0 && S.conv < 1;
      if (paper) {
        const P = S.P, B = bend(P);
        ctx.save();
        ctx.globalAlpha *= S.in * (1 - S.dim);
        if (converting) {
          const yw = wipeY();
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, yw, W, H - yw);
          ctx.clip();
          drawPaper(B, P);
          ctx.restore();
        } else if (S.conv <= 0) drawPaper(B, P);
        if (dead) failures(B, P);
        ctx.restore();
      }
      liveScore(converting ? wipeY() : null);
      if (converting) {
        const yw = wipeY();
        ctx.save();
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, yw);
        ctx.lineTo(W, yw);
        ctx.stroke();
        const gl = ctx.createLinearGradient(0, yw - 90, 0, yw);
        gl.addColorStop(0, rgba(ACCENT, 0));
        gl.addColorStop(1, rgba(ACCENT, 0.14));
        ctx.fillStyle = gl;
        ctx.fillRect(0, yw - 90, W, 90);
        ctx.restore();
      }
      if (live && alive) {
        band();
        trail();
        cursor();
        practice();
        coach();
      }
      const A = S.in * S.chrome * (1 - S.dim);
      kicker(ctx, alive ? "The same page" : "The free route", A);
      ctx.save();
      ctx.globalAlpha *= A;
      ctx.font = '400 20px "JetBrains Mono"';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      if (S.file < 1) {
        ctx.save();
        ctx.globalAlpha *= 1 - S.file;
        ctx.fillStyle = SOFT;
        ft(ctx, "IMG_4127.JPG", 1780, 112);
        ctx.restore();
      }
      if (S.file > 0) {
        ctx.save();
        ctx.globalAlpha *= S.file;
        ctx.fillStyle = ACCENT;
        ft(ctx, "OdeToJoy.musicxml", 1780, 112);
        ctx.restore();
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= S.in;
      strip();
      ctx.restore();
      stat();
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      stopSound();
      hear = null;
      Object.assign(S, { in: 1, chrome: 1, play: 0, drag: 0, arcs: 0, ask: 0, curA: 0, words: 1 });
      if (close) return;
      if (dead) {
        S.P = { ...P0 };
        S.live = 0;
        S.file = 0;
        S.conv = 0;
        for (let i = 0; i < 4; i++) {
          S.row[i] = i < n ? 1 : 0;
          S.no[i] = i < n ? 1 : 0;
          S.ok[i] = 0;
        }
        S.dim = n >= 5 ? 1 : 0;
        S.stat = S.dim;
        S.guitar.fill(S.dim);
        S.out = S.out.map((_, i) => n >= 5 && i !== 7 ? 1 : 0);
        return;
      }
      const flat = n >= 1 && paper && live;
      S.P = flat ? { ...flatTarget(), a: 0 } : { ...P0 };
      S.live = flat ? 1 : 0;
      S.file = n >= 1 ? 1 : 0;
      S.conv = flat ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        S.row[i] = 1;
        S.no[i] = 1;
        S.ok[i] = n >= i + 2 ? 1 : 0;
      }
      const focus = n >= 3;
      S.sa = focus ? [0.28, 1, 0, 0] : [1, 1, 1, 1];
      S.sy = focus ? [20, 56, 120, 120] : [0, 0, 0, 0];
      S.band = focus ? 1 : 0;
      S.reps = focus ? LOOPS : 0;
      S.offer = focus ? 1 : 0;
      S.auto = n >= 4 ? 1 : 0;
      S.trail = S.auto;
      S.slip = S.auto;
      S.coach = n >= 5 ? 1 : 0;
      S.typed = n >= 5 ? COACH[0].length + COACH[1].length : 0;
      S.dim = 0;
      S.stat = 0;
    }
    function listen(from, to) {
      hear = { t0: T, from, to };
      S.curX = Lp(live.bars[from].notes[0].x, 0, live.bars[from].sys).x;
      tw.to(S, { curA: 1 }, 0.2, ease.linear);
      stopSound();
      stopSound = play(notesOf(from, to), BPM);
    }
    function forward(n) {
      if (dead) {
        if (n >= 1 && n <= 4) {
          const i = n - 1;
          tw.to(S.row, { [i]: 1 }, 0.6);
          if (i === 0) tw.to(S, { play: 1 }, 1.7, ease.linear);
          if (i === 1) tw.to(S, { drag: 1 }, 1.7, ease.linear);
          if (i === 2) tw.to(S, { arcs: 1 }, 1.9, ease.linear);
          if (i === 3) {
            tw.to(S, { ask: 1 }, 0.4, ease.linear);
            later(2200, () => tw.to(S, { ask: 0 }, 0.6, ease.linear));
          }
          later(1300, () => tw.to(S.no, { [i]: 1 }, 0.5, ease.linear));
        }
        if (n === 5) {
          tw.to(S, { dim: 1 }, 0.8, ease.linear);
          later(300, () => tw.to(S, { stat: 1 }, 1));
          for (let i = 0; i < 10; i++) later(500 + i * 70, () => tw.to(S.guitar, { [i]: 1 }, 0.7));
          let k = 0;
          for (let i = 0; i < 10; i++) if (i !== 7) later(1700 + k++ * 130, () => tw.to(S.out, { [i]: 1 }, 0.5, ease.linear));
        }
        return;
      }
      if (!alive || !paper || !live) return;
      if (n === 1) {
        tw.to(S, { chrome: 0 }, 0.35, ease.linear);
        tw.to(S.P, flatTarget(), 1.5, ease.cubicInOut);
        later(1560, () => {
          S.live = 1;
          S.conv = 1e-4;
          tw.to(S, { conv: 1 }, 1.9, ease.cubicInOut);
        });
        later(3480, () => {
          S.P.a = 0;
          S.conv = 1;
          S.file = 1;
          tw.to(S, { chrome: 1 }, 0.7, ease.linear);
        });
      }
      if (n === 2) {
        listen(0, 4);
        later(1200, () => tw.to(S.ok, { 0: 1 }, 0.7, ease.linear));
      }
      if (n === 3) {
        stopSound();
        hear = null;
        S.curA = 0;
        tw.to(S.sa, { 0: 0.28, 2: 0, 3: 0 }, 0.7, ease.linear);
        tw.to(S.sy, { 0: 20, 1: 56, 2: 120, 3: 120 }, 1);
        later(250, () => tw.to(S, { band: 1 }, 1, ease.linear));
        later(1300, () => tw.to(S, { reps: LOOPS }, 3.4, ease.linear));
        later(4800, () => tw.to(S, { offer: 1 }, 0.6, ease.linear));
        later(2300, () => tw.to(S.ok, { 1: 1 }, 0.7, ease.linear));
      }
      if (n === 4) {
        tw.to(S, { auto: 1 }, 0.5, ease.linear);
        later(500, () => tw.to(S, { trail: 1 }, 2.4, ease.linear));
        later(500 + 2400 * (WRONG / 14), () => tw.to(S, { slip: 1 }, 0.8));
        later(2700, () => tw.to(S.ok, { 2: 1 }, 0.7, ease.linear));
      }
      if (n === 5) {
        tw.to(S, { coach: 1 }, 0.5, ease.linear);
        later(300, () => tw.to(S, { typed: COACH[0].length + COACH[1].length }, 3.2, ease.linear));
        later(2600, () => tw.to(S.ok, { 3: 1 }, 0.7, ease.linear));
      }
    }
    return {
      enter(step) {
        resize();
        cur = step;
        set(step);
        if (close) {
          S.words = 0;
          tw.to(S, { words: 1 }, 1);
          later(900, () => {
            if (live) listen(12, 16);
          });
        } else if (step === 0) {
          S.in = 0;
          tw.to(S, { in: 1 }, dead ? 0.5 : 0.9, ease.linear);
          if (dead) {
            S.P.cy = -560;
            tw.to(S.P, { cy: SHOT.cy }, 1.4);
          }
          if (alive) {
            S.row.fill(0);
            NEEDS.forEach((_, i) => later(200 + i * 90, () => tw.to(S.row, { [i]: 1 }, 0.6)));
          }
        }
        loop.start();
      },
      step(n, dir) {
        cur = n;
        if (dir < 0) return set(n);
        forward(n);
      },
      leave() {
        timers = [];
        stopSound();
        hear = null;
        loop.stop();
      },
      replay() {
        if (close && live) listen(12, 16);
        else if (alive && live && S.ok[0] > 0.5 && S.band < 0.5) listen(0, 4);
        else this.enter(0);
      },
      mute() {
        stopSound();
        sound.toggle();
      }
    };
  }

  // js/anim/demo.js
  function demo(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const qr = new Image();
    qr.src = "assets/qr-site.svg";
    const video = document.createElement("video");
    video.preload = "auto";
    video.playsInline = true;
    let hasVideo = false;
    video.addEventListener("loadeddata", () => {
      hasVideo = true;
    });
    video.src = opts.src || "assets/video/demo-backup.mp4";
    const S = { in: 0, back: 0 };
    const tw = new Tweens();
    function draw(dt) {
      tw.update(dt);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "The real thing", S.in);
      ctx.save();
      ctx.globalAlpha *= S.in * (1 - S.back);
      ctx.font = `500 148px ${DISPLAY}`;
      ctx.letterSpacing = "-0.035em";
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ft(ctx, "Live demo", 140, 500);
      ctx.letterSpacing = "0px";
      ctx.font = '400 38px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ft(ctx, "the-nice-plates-gmgx.onrender.com", 144, 600);
      if (qr.complete && qr.naturalWidth) {
        ctx.drawImage(qr, 1500, 680, 280, 280);
        zone(ctx, 1500, 680, 280, 280, "qr");
      }
      ctx.restore();
      if (S.back > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= S.back;
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, W, H);
        if (hasVideo) {
          try {
            ctx.drawImage(video, 0, 0, W, H);
          } catch (e) {
          }
        } else {
          label(ctx, "Backup recording", W / 2, H / 2 - 18, { align: "center", size: 22 });
          ctx.font = '400 20px "JetBrains Mono"';
          ctx.fillStyle = SOFT;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ft(ctx, "assets/video/demo-backup.mp4", W / 2, H / 2 + 22);
        }
        ctx.restore();
      }
    }
    const loop = new Loop(draw);
    return {
      enter() {
        resize();
        tw.clear();
        S.in = 0;
        S.back = 0;
        tw.to(S, { in: 1 }, 0.9, ease.linear);
        loop.start();
      },
      step() {
      },
      leave() {
        video.pause();
        loop.stop();
      },
      backup() {
        const on = S.back < 0.5;
        tw.to(S, { back: on ? 1 : 0 }, 0.4, ease.linear);
        if (on && hasVideo && !window.__MANUAL) {
          video.currentTime = 0;
          video.play().catch(() => {
          });
        } else video.pause();
      },
      replay() {
        if (S.back > 0.5 && hasVideo) {
          video.currentTime = 0;
          video.play().catch(() => {
          });
        }
      }
    };
  }

  // js/anim/stack.js
  var MARG = 22;
  var SS = 1300 / (900 + MARG * 2);
  var ux = (u) => 480 + (u - 50 + MARG) * SS;
  var UP = 46;
  var UH = 124;
  var SH = UH * SS;
  var YA = 190;
  var YB = 560;
  var YC = 740;
  var STACK = [
    { y: YA + 62, name: "Flask", where: "Render, free tier" },
    { y: 410, name: "homr", where: "Azure, asleep until needed" },
    { y: 488, name: "Claude", where: "when homr can't read a page" },
    { y: YB + 22, name: "Postgres", where: "Neon" },
    { y: YC + 62, name: "Your browser", where: "draws, plays, listens" }
  ];
  var fmt = (q) => q === 0.5 ? "1/2" : q === 1.5 ? "1 1/2" : String(q);
  function stack(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    let photo2 = null, live = null, paper = null, boxes = [], notes = [];
    const S = { in: 0, strip: 0, up: 0, name: [0, 0, 0, 0, 0], scan: -1, read: 0, again: -1, kept: 0, drawn: 0, play: -1, heard: 0 };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    Promise.all([score("photo"), score("live"), paperTex()]).then(([p, l, tex]) => {
      photo2 = p;
      live = l;
      paper = tex;
      if (!p || !l) return;
      const y0 = p.sys[0].top - UP;
      boxes = glyphs(p, 0, 10).map((g) => ({ x: ux(g.x), y: YA + (g.y - y0) * SS, w: g.w * SS, h: g.h * SS }));
      notes = l.bars.slice(0, 4).flatMap((b) => b.notes.map((n) => ({ x: ux(n.x), y: (n.y - l.sys[0].top + UP) * SS, name: pitchName(n.midi), q: n.q, bar: b.i })));
    });
    const X02 = 480, X12 = 1780, headX = (p) => lerp(X02 - 12, X12 + 12, p);
    function names() {
      STACK.forEach((s, i) => {
        const a = S.name[i];
        if (a <= 3e-3) return;
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = "500 34px Geist";
        ctx.fillStyle = INK;
        ft(ctx, s.name, 140, s.y + (1 - a) * 8);
        ctx.font = '400 21px "JetBrains Mono"';
        ctx.fillStyle = MUTED;
        ft(ctx, s.where, 140, s.y + 37 + (1 - a) * 8);
        ctx.restore();
      });
    }
    function photoStrip() {
      if (S.strip <= 3e-3 || !paper) return;
      const e = ease.expoOut(S.strip), dx2 = (1 - e) * -260;
      ctx.save();
      ctx.globalAlpha *= sm(0, 0.4, S.strip);
      ctx.translate(X02 + 650 + dx2, YA + SH / 2);
      ctx.rotate((1 - S.up) * -0.014);
      ctx.translate(-650, -SH / 2);
      ctx.drawImage(paper.c, (PAD + 50 - MARG) * 3, (PAD + photo2.sys[0].top - UP) * 3, (900 + MARG * 2) * 3, UH * 3, 0, 0, 1300, SH);
      ctx.restore();
      zone(ctx, X02, YA, 1300, SH, "photo");
      if (S.up > 0 && S.up < 1) {
        ctx.fillStyle = rgba(INK, 0.9 * (1 - sm(0.85, 1, S.up)));
        ctx.fillRect(X02, YA + SH + 14, 1300 * ease.cubicInOut(sm(0, 0.8, S.up)), 3);
      }
      ctx.save();
      ctx.globalAlpha *= S.strip * S.in;
      ctx.font = '400 20px "JetBrains Mono"';
      ctx.fillStyle = SOFT;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ft(ctx, "IMG_4127.JPG", X12, YA - 24);
      ctx.restore();
    }
    function reading() {
      if (S.read <= 3e-3) return;
      const hx = headX(S.read);
      ctx.fillStyle = "rgba(10,10,11,0.62)";
      ctx.fillRect(X02, YA, clamp(hx - X02, 0, 1300), SH);
      ctx.save();
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2.4;
      boxes.forEach((b) => {
        if (b.x + b.w / 2 > hx) return;
        const p = clamp((hx - (b.x + b.w / 2)) / 70, 0, 1), k = 1 + 0.5 * (1 - ease.expoOut(p));
        ctx.globalAlpha = p;
        ctx.strokeRect(b.x + b.w / 2 - b.w * k / 2, b.y + b.h / 2 - b.h * k / 2, b.w * k, b.h * k);
      });
      ctx.restore();
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      notes.forEach((n) => {
        if (n.x > hx) return;
        const p = ease.expoOut(clamp((hx - n.x) / 90, 0, 1));
        ctx.globalAlpha = p;
        ctx.fillStyle = S.kept >= 1 ? INK : S.kept <= 0 ? ACCENT : INK;
        if (S.kept > 0 && S.kept < 1) ctx.fillStyle = `rgb(${lerp(255, 244, S.kept)},${lerp(214, 244, S.kept)},${lerp(10, 241, S.kept)})`;
        ctx.font = '500 26px "JetBrains Mono"';
        ft(ctx, n.name, n.x, YB + 24 - (1 - p) * 26, { on: "data" });
        ctx.fillStyle = S.kept > 0.5 ? MUTED : rgba(ACCENT, 0.7);
        ctx.font = '400 20px "JetBrains Mono"';
        ft(ctx, fmt(n.q), n.x, YB + 58 - (1 - p) * 26, { on: "data" });
      });
      ctx.restore();
    }
    function head(p, dashed) {
      if (p < 0 || p > 1) return;
      const x = headX(p), y0 = YA - 16, y1 = YB + 86;
      ctx.save();
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3.5;
      if (dashed) ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!dashed) {
        const gl = ctx.createLinearGradient(x - 80, 0, x, 0);
        gl.addColorStop(0, rgba(ACCENT, 0));
        gl.addColorStop(1, rgba(ACCENT, 0.13));
        ctx.fillStyle = gl;
        ctx.fillRect(x - 80, YA, 80, SH);
      }
      ctx.restore();
    }
    function table() {
      if (S.kept <= 3e-3 || !live) return;
      const e = ease.cubicInOut(S.kept), y0 = YB - 10, y1 = YB + 84;
      ctx.save();
      ctx.strokeStyle = rgba(INK, 0.34);
      ctx.lineWidth = 1;
      [y0, YB + 42, y1].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(X02, y + 0.5);
        ctx.lineTo(X02 + 1300 * e, y + 0.5);
        ctx.stroke();
      });
      [X02, ...live.bars.slice(0, 4).map((b) => ux(b.right) + (b.i === 3 ? MARG * SS : -14))].forEach((x) => {
        if (x - X02 > 1300 * e + 1) return;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, y0);
        ctx.lineTo(Math.round(x) + 0.5, y1);
        ctx.stroke();
      });
      zone(ctx, X02, y0, 1300, y1 - y0, "data");
      ctx.globalAlpha *= sm(0.5, 1, S.kept);
      ctx.font = '400 20px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ft(ctx, "pitch", X02 + 22, YB + 24, { on: "data" });
      ft(ctx, "beats", X02 + 22, YB + 58, { on: "data" });
      ctx.restore();
    }
    function liveStrip() {
      if (S.drawn <= 3e-3 || !live) return;
      const w = 1300 * ease.cubicInOut(S.drawn);
      ctx.save();
      ctx.beginPath();
      ctx.rect(X02, YC - 4, w, SH + 8);
      ctx.clip();
      ctx.drawImage(live.img, (50 - MARG) * RS, (live.sys[0].top - UP) * RS, (900 + MARG * 2) * RS, UH * RS, X02, YC, 1300, SH);
      ctx.restore();
      zone(ctx, X02, YC + 20, 1300, SH - 40, "live");
      if (S.drawn < 1) {
        ctx.fillStyle = INK;
        ctx.fillRect(X02 + w - 1.5, YC - 8, 3, SH + 16);
      }
      if (S.play >= 0) {
        const first = notes.filter((n) => n.bar < 2), t = S.play * first.length, i = Math.min(first.length - 1, Math.floor(t));
        if (S.play < 1) {
          ctx.fillStyle = ACCENT;
          rrect(ctx, first[i].x - 3.5, YC + (UP - 24) * SS, 7, 88 * SS, 3.5);
          ctx.fill();
        }
        first.forEach((n, j) => {
          const f = clamp(1 - (t - j) / 1.6, 0, 1);
          if (j > t || f <= 0) return;
          ctx.beginPath();
          ctx.arc(n.x, YC + n.y, (9 + 8 * (1 - f)) * SS, 0, 7);
          ctx.strokeStyle = rgba(ACCENT, f);
          ctx.lineWidth = 2.2;
          ctx.stroke();
        });
      }
      if (S.heard > 3e-3) {
        const rest = notes.filter((n) => n.bar >= 2), upto = S.heard * rest.length;
        ctx.fillStyle = ACCENT;
        rest.forEach((n, j) => {
          const p = clamp(upto - j, 0, 1);
          if (p <= 0) return;
          ctx.beginPath();
          ctx.arc(n.x, YC + n.y, 4.4 * SS * ease.expoOut(p), 0, 7);
          ctx.fill();
        });
      }
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "What happens to a photo", S.in);
      if (!photo2 || !live) return;
      photoStrip();
      table();
      reading();
      liveStrip();
      head(S.scan, false);
      head(S.again, true);
      names();
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      Object.assign(S, { in: 1, strip: 1, up: n >= 1 ? 1 : 0, scan: -1, again: -1, read: n >= 2 ? 1 : 0, kept: n >= 4 ? 1 : 0, drawn: n >= 5 ? 1 : 0, play: n >= 5 ? 1 : -1, heard: n >= 5 ? 1 : 0 });
      S.name = STACK.map((_, i) => n > i ? 1 : 0);
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          S.strip = 0;
          tw.to(S, { in: 1 }, 0.9, ease.linear);
          later(250, () => tw.to(S, { strip: 1 }, 1.3, ease.linear));
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        if (n === 1) {
          tw.to(S, { up: 1 }, 1.3, ease.linear);
          later(700, () => tw.to(S.name, { 0: 1 }, 0.7));
        }
        if (n === 2) {
          tw.to(S.name, { 1: 1 }, 0.7);
          later(350, () => {
            S.scan = 0;
            tw.to(S, { scan: 1.02, read: 1 }, 3, ease.cubicInOut, () => {
              S.scan = -1;
            });
          });
        }
        if (n === 3) {
          tw.to(S.name, { 2: 1 }, 0.7);
          later(350, () => {
            S.again = 0;
            tw.to(S, { again: 1.02 }, 1.5, ease.cubicInOut, () => {
              S.again = -1;
            });
          });
        }
        if (n === 4) {
          tw.to(S.name, { 3: 1 }, 0.7);
          later(200, () => tw.to(S, { kept: 1 }, 1.3, ease.linear));
        }
        if (n === 5) {
          tw.to(S.name, { 4: 1 }, 0.7);
          later(250, () => tw.to(S, { drawn: 1 }, 1.3, ease.linear));
          later(1700, () => {
            S.play = 0;
            tw.to(S, { play: 1 }, 8 * 60 / BPM * 0.5, ease.linear);
          });
          later(1700 + 2500, () => tw.to(S, { heard: 1 }, 1.6, ease.linear));
        }
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/anim/free.js
  var OURS = ["Your own sheet music", "No trial, no card", "Listen and loop", "Auto-mark and the coach"];
  var RW2 = 760;
  var RX2 = (W - RW2) / 2;
  var RY2 = 168;
  var LH = 86;
  var TOP = RY2 + 112;
  var DARK = "#0a0a0b";
  var GREY = "#55554f";
  function free(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const S = { in: 0, ln: BILL.map(() => 0), big: 0, note: 0, head: 0 };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    const amt = (i) => BILL[i].amt * (1 - ease.cubicInOut(sm(0.3, 0.95, S.ln[i])));
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "The same song", S.in);
      const h = 112 + BILL.length * LH + 214;
      ctx.save();
      ctx.globalAlpha *= S.in;
      ctx.translate(0, (1 - ease.expoOut(S.in)) * 40);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(RX2, RY2);
      ctx.lineTo(RX2 + RW2, RY2);
      ctx.lineTo(RX2 + RW2, RY2 + h);
      for (let px = RX2 + RW2; px > RX2; px -= 20) {
        ctx.lineTo(px - 10, RY2 + h + 12);
        ctx.lineTo(px - 20, RY2 + h);
      }
      ctx.closePath();
      ctx.fill();
      zone(ctx, RX2, RY2, RW2, h + 12, "receipt");
      label(ctx, "Receipt", RX2 + RW2 / 2, RY2 + 58, { align: "center", color: GREY, on: "receipt", alpha: 1 - S.head });
      label(ctx, "The Nice Plates", RX2 + RW2 / 2, RY2 + 58, { align: "center", color: GREY, on: "receipt", alpha: S.head });
      ctx.textBaseline = "middle";
      BILL.forEach((b, i) => {
        const p = S.ln[i], y = TOP + i * LH + LH / 2, xl = RX2 + 44, xr = RX2 + RW2 - 44;
        ctx.font = '400 32px "JetBrains Mono"';
        const oldA = 1 - sm(0.3, 0.5, p), newP = sm(0.45, 1, p);
        if (oldA > 3e-3) {
          ctx.save();
          ctx.globalAlpha *= oldA;
          ctx.fillStyle = DARK;
          ctx.textAlign = "left";
          ft(ctx, b.label, xl, y, { on: "receipt" });
          const w = ctx.measureText(b.label).width, s = sm(0, 0.28, p);
          if (s > 0) {
            ctx.strokeStyle = DARK;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(xl - 6, y);
            ctx.lineTo(xl - 6 + (w + 12) * s, y);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (newP > 3e-3) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(RX2, y - LH / 2, 44 + (RW2 - 240) * ease.expoOut(newP), LH);
          ctx.clip();
          ctx.fillStyle = DARK;
          ctx.textAlign = "left";
          ft(ctx, OURS[i], xl, y, { on: "receipt" });
          ctx.restore();
        }
        ctx.fillStyle = DARK;
        ctx.textAlign = "right";
        ft(ctx, money(amt(i)) + (b.star && p < 0.3 ? "*" : ""), xr, y, { on: "receipt" });
        ctx.strokeStyle = "rgba(10,10,11,0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(xl, y + LH / 2);
        ctx.lineTo(xr, y + LH / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      const ty = TOP + BILL.length * LH + 78, total = BILL.reduce((s, _, i) => s + amt(i), 0);
      ctx.fillStyle = DARK;
      ctx.fillRect(RX2 + 44, ty - 62, RW2 - 88, 2.5);
      ctx.font = `500 ${lerp(48, 64, S.big)}px "JetBrains Mono"`;
      ctx.textAlign = "left";
      ft(ctx, "Total", RX2 + 44, ty, { on: "receipt" });
      ctx.textAlign = "right";
      ft(ctx, money(Math.max(0, total)), RX2 + RW2 - 44, ty, { on: "receipt" });
      ctx.font = '400 22px "JetBrains Mono"';
      ctx.fillStyle = GREY;
      ctx.textAlign = "left";
      const starA = 1 - sm(0, 0.3, S.ln[1]);
      if (starA > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= starA;
        ft(ctx, "*then $36.99 a year", RX2 + 44, ty + 70, { on: "receipt" });
        ctx.restore();
      }
      if (S.note > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= S.note;
        ft(ctx, "Our side: under 1\xA2 when Claude reads a page", RX2 + 44, ty + 70, { on: "receipt" });
        ctx.restore();
      }
      ctx.restore();
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      Object.assign(S, { in: 1, ln: BILL.map(() => +(n >= 1)), head: +(n >= 1), big: +(n >= 2), note: +(n >= 2) });
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          tw.to(S, { in: 1 }, 1.1, ease.linear);
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        if (n === 1) {
          tw.to(S, { head: 1 }, 0.6, ease.linear);
          BILL.forEach((_, i) => later(200 + i * 620, () => tw.to(S.ln, { [i]: 1 }, 1.5, ease.linear)));
        }
        if (n === 2) {
          tw.to(S, { big: 1 }, 1);
          later(500, () => tw.to(S, { note: 1 }, 0.6, ease.linear));
        }
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/anim/thennow.js
  var L = { x: 140, y: 268, w: 736, h: 552 };
  var C = { x: 496, y: 206, w: 928, h: 696 };
  var R = { x: 1004, y: 314, w: 776, h: 485 };
  var PAIRS = [
    // [whiteboard fx, fy] -> [home fx, fy]
    [[0.173, 0.339], [0.067, 0.2]],
    // the sidebar
    [[0.513, 0.407], [0.465, 0.295]],
    // the piece tiles
    [[0.334, 0.712], [0.357, 0.115]],
    // time practiced
    [[0.632, 0.712], [0.775, 0.115]]
    // the streak
  ];
  function thennow(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const wb = photo("whiteboard.jpg"), home = photo("app-home.png");
    const S = { in: 0, now: 0, ln: PAIRS.map(() => 0) };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    function pic(im, r, a, dx2) {
      if (a <= 3e-3) return;
      ctx.save();
      ctx.globalAlpha *= a;
      if (ready(im)) ctx.drawImage(im, r.x + dx2, r.y, r.w, r.h);
      ctx.strokeStyle = rgba(INK, 0.22);
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x + dx2 + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      zone(ctx, r.x + dx2, r.y, r.w, r.h, "picture");
      ctx.restore();
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "The first sketch", S.in);
      const e = ease.cubicInOut(sm(0, 0.8, S.now)), wr = { x: lerp(C.x, L.x, e), y: lerp(C.y, L.y, e), w: lerp(C.w, L.w, e), h: lerp(C.h, L.h, e) };
      label(ctx, "Whiteboard, Sep 21", wr.x, wr.y - 30, { alpha: S.in });
      pic(wb, wr, S.in, 0);
      label(ctx, "Home, Nov 23", R.x, R.y - 30, { alpha: sm(0.6, 1, S.now) });
      pic(home, R, sm(0.45, 1, S.now), (1 - ease.expoOut(sm(0.45, 1, S.now))) * 60);
      PAIRS.forEach(([a, b], i) => {
        const p = S.ln[i];
        if (p <= 3e-3) return;
        const x1 = L.x + a[0] * L.w, y1 = L.y + a[1] * L.h, x2 = R.x + b[0] * R.w, y2 = R.y + b[1] * R.h;
        const e2 = ease.cubicInOut(p), mx = (x1 + x2) / 2;
        ctx.save();
        ctx.strokeStyle = rgba(INK, 0.75);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        const N = 40;
        for (let k = 1; k <= N * e2; k++) {
          const t = k / N;
          const x = (1 - t) ** 3 * x1 + 3 * (1 - t) ** 2 * t * mx + 3 * (1 - t) * t * t * mx + t ** 3 * x2;
          const y = (1 - t) ** 3 * y1 + 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3 * y2;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(x1, y1, 5, 0, 7);
        ctx.fill();
        if (e2 > 0.98) {
          ctx.beginPath();
          ctx.arc(x2, y2, 5, 0, 7);
          ctx.fill();
        }
        ctx.restore();
      });
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      S.in = 1;
      S.now = n >= 1 ? 1 : 0;
      S.ln = PAIRS.map(() => n >= 1 ? 1 : 0);
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          tw.to(S, { in: 1 }, 1, ease.linear);
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        if (n === 1) {
          tw.to(S, { now: 1 }, 1.7, ease.linear);
          PAIRS.forEach((_, i) => later(1700 + i * 220, () => tw.to(S.ln, { [i]: 1 }, 0.9, ease.linear)));
        }
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/anim/rhythm.js
  var DAY0 = Date.UTC(2026, 8, 16);
  var DAYS = 68;
  var X0 = 140;
  var X1 = 1780;
  var BASE = 800;
  var PLAN_Y = 214;
  var dx = (d) => X0 + (d + 0.5) / (DAYS + 1) * (X1 - X0);
  var day = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - DAY0) / 864e5);
  var COMMITS = "09-16 1;09-17 2;09-21 5;09-23 3;09-24 1;09-28 3;09-30 1;10-01 7;10-02 10;10-04 1;10-05 7;10-08 7;10-13 3;10-14 2;10-15 22;10-17 1;10-18 8;10-19 1;10-21 10;10-24 31;10-26 48;10-28 10;10-29 2;11-01 2;11-02 39;11-03 4;11-04 6;11-05 10;11-06 8;11-09 14;11-10 1;11-11 82;11-13 13;11-16 6;11-23 1".split(";").map((s) => {
    const [md, n] = s.split(" ");
    const [m, d] = md.split("-").map(Number);
    return { d: day(m, d), n: +n };
  });
  var TOTAL = COMMITS.reduce((s, c) => s + c.n, 0);
  var BL = 10;
  var GAP = 2;
  var BLOCKS = COMMITS.flatMap((c) => Array.from({ length: c.n }, (_, j) => ({ x: dx(c.d) - BL - GAP / 2 + j % 2 * (BL + GAP), y: BASE - 3 - (Math.floor(j / 2) + 1) * (BL + GAP) + GAP, at: (c.d + j / c.n * 0.9) / (DAYS + 1) })));
  var MEET = [];
  for (let d = 0; d <= DAYS; d++) {
    const wd = new Date(DAY0 + d * 864e5).getUTCDay();
    if (wd === 1 || wd === 4) MEET.push(d);
  }
  var MILES = [
    { d: day(10, 5), t: "pages and a database", row: 0 },
    { d: day(10, 15), t: "scores draw, sign in works", row: 1 },
    { d: day(10, 28), t: "it hears you play", row: 0 },
    { d: day(11, 11), t: "UI and accessibility fixes", row: 1 }
  ];
  var MONTHS = [["Oct", day(10, 1)], ["Nov", day(11, 1)]];
  function rhythm(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const S = { in: 0, plan: 0, sweep: 0, miles: 0, prs: 0 };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "Ten weeks", S.in);
      ctx.save();
      ctx.globalAlpha *= S.in;
      ctx.strokeStyle = rgba(INK, 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X0, BASE + 0.5);
      ctx.lineTo(X1, BASE + 0.5);
      ctx.stroke();
      label(ctx, "Sep 16", X0, BASE + 34);
      label(ctx, "Nov 23", X1, BASE + 34, { align: "right" });
      MONTHS.forEach(([m, d]) => {
        ctx.strokeStyle = rgba(INK, 0.4);
        ctx.beginPath();
        ctx.moveTo(dx(d) - 12, BASE);
        ctx.lineTo(dx(d) - 12, BASE + 12);
        ctx.stroke();
        label(ctx, m, dx(d) - 12, BASE + 34, { align: "center" });
      });
      ctx.restore();
      if (S.plan > 3e-3) {
        label(ctx, "The plan: meet every Monday and Thursday", X0, PLAN_Y - 38, { alpha: sm(0, 0.3, S.plan) });
        MEET.forEach((d, i) => {
          const p = sm(i / MEET.length * 0.75, i / MEET.length * 0.75 + 0.25, S.plan);
          if (p <= 0) return;
          ctx.strokeStyle = rgba(INK, 0.8 * p);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(dx(d), PLAN_Y);
          ctx.lineTo(dx(d), PLAN_Y + 34 * p);
          ctx.stroke();
        });
      }
      if (S.sweep > 0) {
        let n = 0;
        ctx.fillStyle = INK;
        for (const b of BLOCKS) {
          if (b.at > S.sweep) continue;
          n++;
          const p = clamp((S.sweep - b.at) / 0.03, 0, 1), e = ease.expoOut(p);
          ctx.globalAlpha = 0.25 + 0.75 * p;
          ctx.fillRect(b.x, b.y - (1 - e) * 22, BL, BL);
        }
        ctx.globalAlpha = 1;
        zone(ctx, X0, BASE - 500, X1 - X0, 500, "commits");
        if (S.sweep < 1) {
          const x = lerp(X0, X1, S.sweep);
          ctx.strokeStyle = rgba(INK, 0.5);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + 0.5, PLAN_Y + 44);
          ctx.lineTo(x + 0.5, BASE);
          ctx.stroke();
        }
        ctx.save();
        ctx.font = '500 34px "JetBrains Mono"';
        ctx.fillStyle = INK;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        const tail = S.prs > 0.5 ? ", 31 pull requests" : "";
        ft(ctx, `${S.sweep >= 1 ? TOTAL : n} commits${tail}`, X1, PLAN_Y - 38);
        ctx.restore();
      }
      MILES.forEach((m, i) => {
        const p = sm(i * 0.15, i * 0.15 + 0.4, S.miles);
        if (p <= 0) return;
        const x = dx(m.d), y = BASE + 92 + m.row * 54;
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.strokeStyle = rgba(INK, 0.5);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, BASE + 6);
        ctx.lineTo(x + 0.5, y - 18);
        ctx.stroke();
        const flip = m.row === 1;
        ctx.font = "400 28px Geist";
        ctx.fillStyle = CHAR;
        ctx.textAlign = flip ? "right" : "left";
        ctx.textBaseline = "middle";
        ft(ctx, m.t, x + (flip ? -12 : 12), y);
        ctx.restore();
      });
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      Object.assign(S, { in: 1, plan: 1, sweep: +(n >= 1), miles: +(n >= 2), prs: +(n >= 2) });
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          S.plan = 0;
          tw.to(S, { in: 1 }, 0.9, ease.linear);
          later(500, () => tw.to(S, { plan: 1 }, 2.2, ease.linear));
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        if (n === 1) {
          S.plan = 1;
          tw.to(S, { sweep: 1 }, 6.5, ease.linear);
        }
        if (n === 2) {
          tw.to(S, { miles: 1 }, 1.6, ease.linear);
          later(900, () => tw.to(S, { prs: 1 }, 0.3, ease.linear));
        }
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/anim/struggles.js
  var NAMES2 = ["Memory", "The database", "One codebase"];
  var bounce = (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  };
  var G = 800;
  var side = (mb) => 8.6 * Math.sqrt(mb);
  var RB = { x: 330, s: side(512) };
  var HS = side(1741);
  var AB = { x: 1070, s: side(4096) };
  var M0 = { bx: 870, by: G - 5, rot: 0 };
  var M1 = { bx: RB.x + RB.s / 2 + 56, by: G - RB.s, rot: 0.075 };
  var M2 = { bx: AB.x + AB.s / 2, by: G - 5, rot: 0 };
  var SV = { x: 250, y: 300, w: 580, h: 440 };
  var NE = { x: 1090, y: 300, w: 580, h: 440 };
  var ROWS = [["madhav", "Ode to Joy", "14 reps"], ["ava", "Minuet in G", "9 reps"], ["robert", "Ode to Joy", "6 reps"], ["zachary", "F\xFCr Elise", "11 reps"]];
  var MY = 680;
  var MX0 = 230;
  var MX1 = 1690;
  var HIT = 1290;
  var PRS = Array.from({ length: 8 }, (_, i) => 400 + i * 150);
  function struggles(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const S = {
      in: 0,
      sc: [1, 0, 0],
      done: [0, 0, 0],
      m: { ...M0, a: 1, no: 0, az: 0, sleep: 0 },
      d: { rows: 1, wipe: -1, spin: 0, no: 0, neon: 0, nrow: [0, 0, 0, 0], link: 0, wipe2: -1 },
      t: { a: 0, b: 0, hit: 0, fade: 0, pr: PRS.map(() => 0), ok: PRS.map(() => 0), n: 0 }
    };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    function tracker() {
      let x = 1780;
      ctx.save();
      ctx.globalAlpha *= S.in;
      for (let i = 2; i >= 0; i--) {
        const on = S.sc[i], str = NAMES2[i].toUpperCase();
        ctx.font = "500 20px Geist";
        ctx.letterSpacing = "0.14em";
        const w = ctx.measureText(str).width;
        ctx.letterSpacing = "0px";
        label(ctx, NAMES2[i], x - w, 112, { color: on > 0.5 ? INK : SOFT });
        tick(ctx, x - w - 22, 111, 18, S.done[i], MUTED, 2);
        x -= w + 78;
      }
      ctx.restore();
    }
    const under = (x, y, a, b, al) => {
      ctx.save();
      ctx.globalAlpha *= al;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "500 34px Geist";
      ctx.fillStyle = INK;
      ft(ctx, a, x, y);
      ctx.font = '400 24px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ft(ctx, b, x, y + 40);
      ctx.restore();
    };
    function memory(A) {
      const m = S.m;
      ctx.save();
      ctx.globalAlpha *= A;
      ctx.strokeStyle = rgba(INK, 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(140, G + 0.5);
      ctx.lineTo(1780, G + 0.5);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(RB.x, G - RB.s, RB.s, RB.s);
      zone(ctx, RB.x, G - RB.s, RB.s, RB.s, "render");
      under(RB.x, G + 52, "Render, free tier", "512 MB", 1);
      cross(ctx, RB.x + 300, G + 52, 26, m.no * (1 - m.az), MUTED, 3);
      if (m.az > 3e-3) {
        const p = ease.cubicInOut(m.az), per = AB.s * 4, len = per * p;
        ctx.save();
        ctx.setLineDash([len, per]);
        ctx.strokeRect(AB.x, G - AB.s, AB.s, AB.s);
        ctx.restore();
        under(AB.x, G + 52, "Azure", "4 GB", sm(0.5, 1, m.az));
        ctx.save();
        ctx.globalAlpha *= m.sleep;
        ctx.font = '400 24px "JetBrains Mono"';
        ctx.fillStyle = MUTED;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ft(ctx, "asleep until someone uploads", AB.x + AB.s, G + 52);
        ctx.restore();
      }
      if (m.a > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= m.a;
        ctx.translate(m.bx, m.by);
        ctx.rotate(m.rot);
        const f = 1 - 0.8 * m.sleep;
        ctx.fillStyle = rgba(INK, 0.94 * f);
        ctx.fillRect(-HS / 2, -HS, HS, HS);
        if (m.sleep > 3e-3) {
          ctx.strokeStyle = rgba(INK, 0.9 * m.sleep);
          ctx.lineWidth = 2;
          ctx.strokeRect(-HS / 2 + 1, -HS + 1, HS - 2, HS - 2);
        }
        zone(ctx, -HS / 2, -HS, HS, HS, "homr");
        const ink = m.sleep > 0.5 ? INK : PAPER;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = ink;
        ctx.font = '600 68px "Bricolage Grotesque"';
        ctx.letterSpacing = "-0.02em";
        ft(ctx, "homr", 0, -HS / 2 - 14, { on: "homr" });
        ctx.letterSpacing = "0px";
        ctx.font = '500 30px "JetBrains Mono"';
        ft(ctx, "1.7 GB", 0, -HS / 2 + 46, { on: "homr" });
        ctx.restore();
      }
      ctx.font = "300 20px Geist";
      ctx.fillStyle = SOFT;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ft(ctx, "Squares are drawn to scale by area.", 140, 990);
      ctx.restore();
    }
    function table(B, vis, sweepX) {
      ROWS.forEach((r, i) => {
        const a = vis(i);
        if (a <= 3e-3) return;
        const y = B.y + 78 + i * 88;
        ctx.save();
        ctx.globalAlpha *= a;
        if (sweepX != null) {
          ctx.beginPath();
          ctx.rect(sweepX, B.y, B.x + B.w - sweepX, B.h);
          ctx.clip();
        }
        ctx.fillStyle = rgba(INK, 0.07);
        ctx.fillRect(B.x + 30, y - 32, B.w - 60, 64);
        ctx.textBaseline = "middle";
        ctx.font = '500 25px "JetBrains Mono"';
        ctx.fillStyle = INK;
        ctx.textAlign = "left";
        ft(ctx, r[0], B.x + 52, y + 1, { on: "box" });
        ctx.fillStyle = CHAR;
        ft(ctx, r[1], B.x + 196, y + 1, { on: "box" });
        ctx.fillStyle = MUTED;
        ctx.textAlign = "right";
        ft(ctx, r[2], B.x + B.w - 52, y + 1, { on: "box" });
        ctx.restore();
      });
    }
    function database(A) {
      const d = S.d;
      ctx.save();
      ctx.globalAlpha *= A;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      rrect(ctx, SV.x, SV.y, SV.w, SV.h, 14);
      ctx.stroke();
      zone(ctx, SV.x, SV.y, SV.w, SV.h, "box");
      under(SV.x, SV.y + SV.h + 52, "Render", "the server's own disk", 1);
      cross(ctx, SV.x + SV.w - 20, SV.y + SV.h + 52, 26, d.no * (1 - d.neon), MUTED, 3);
      const sweeping = d.wipe >= 0 && d.wipe <= 1, sx = SV.x + SV.w * clamp(d.wipe, 0, 1);
      table(SV, () => d.rows, sweeping ? sx : null);
      [[d.wipe, 1], [d.wipe2, 1]].forEach(([p]) => {
        if (p < 0 || p > 1) return;
        const x = SV.x + SV.w * p;
        ctx.fillStyle = INK;
        ctx.fillRect(x - 2, SV.y - 16, 4, SV.h + 32);
      });
      ctx.save();
      ctx.translate(SV.x + 34, SV.y - 56);
      ctx.rotate(d.spin * Math.PI * 2);
      icon(ctx, "arrows-clockwise", 0, 0, 56, INK, sm(0, 0.06, d.spin + (d.no > 0 ? 1 : 0)));
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= sm(0, 0.06, d.spin + (d.no > 0 ? 1 : 0));
      ctx.font = '400 26px "JetBrains Mono"';
      ctx.fillStyle = CHAR;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ft(ctx, "redeploy", SV.x + 76, SV.y - 55);
      ctx.restore();
      if (d.neon > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= d.neon;
        ctx.translate((1 - ease.expoOut(d.neon)) * 50, 0);
        rrect(ctx, NE.x, NE.y, NE.w, NE.h, 14);
        ctx.stroke();
        zone(ctx, NE.x, NE.y, NE.w, NE.h, "box");
        under(NE.x, NE.y + NE.h + 52, "Neon", "Postgres, off the server", 1);
        icon(ctx, "database", NE.x + 34, NE.y - 56, 56, INK);
        table(NE, (i) => d.nrow[i], null);
        ctx.restore();
        ctx.strokeStyle = rgba(INK, 0.6);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(SV.x + SV.w + 14, SV.y + SV.h / 2);
        ctx.lineTo(lerp(SV.x + SV.w + 14, NE.x - 14, ease.cubicInOut(d.link)), SV.y + SV.h / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    const arc = (x0, x1, h, p, round) => {
      ctx.beginPath();
      const N = 48, up = 0.18;
      for (let k = 0; k <= N * p; k++) {
        const u = k / N, x = lerp(x0, x1, u);
        const e = round ? Math.sin(Math.PI * u) : u < up ? sm(0, up, u) : u > 1 - up ? 1 - sm(1 - up, 1, u) : 1;
        const y = MY - h * e;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    };
    function team(A) {
      const t = S.t;
      ctx.save();
      ctx.globalAlpha *= A;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(MX0, MY);
      ctx.lineTo(MX1, MY);
      ctx.stroke();
      ctx.font = '400 26px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ft(ctx, "main", MX0, MY + 44);
      ctx.save();
      ctx.globalAlpha *= 1 - t.fade;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      if (t.a > 3e-3) arc(390, HIT, 300, t.a);
      if (t.b > 3e-3) arc(560, HIT, 160, t.b);
      [[390, 300, t.a, 5], [560, 160, t.b, 4]].forEach(([x0, h, p, n]) => {
        for (let k = 0; k < n; k++) {
          const u = 0.24 + k * (0.52 / (n - 1));
          if (u > p) continue;
          ctx.beginPath();
          ctx.arc(lerp(x0, HIT, u), MY - h, 7, 0, 7);
          ctx.fillStyle = INK;
          ctx.fill();
        }
      });
      if (t.hit > 3e-3) {
        const k = 1 + 0.5 * (1 - ease.expoOut(t.hit));
        ctx.save();
        ctx.translate(HIT, MY);
        ctx.scale(k, k);
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, 7);
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.restore();
        cross(ctx, HIT, MY, 46 * k, t.hit, INK, 5);
        ctx.save();
        ctx.globalAlpha *= t.hit;
        ctx.font = '400 26px "JetBrains Mono"';
        ctx.fillStyle = CHAR;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ft(ctx, "both changed the same page", HIT + 70, MY - 52);
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      PRS.forEach((x, i) => {
        const p = t.pr[i];
        if (p <= 3e-3) return;
        arc(x, x + 104, 78, p, true);
        tick(ctx, x + 52, MY - 122, 30, t.ok[i], INK, 3.2);
      });
      if (t.n > 3e-3) {
        ctx.save();
        ctx.globalAlpha *= t.n;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = '500 34px "JetBrains Mono"';
        ctx.fillStyle = INK;
        ft(ctx, "31 pull requests", MX1, MY + 44);
        ctx.restore();
      }
      ctx.restore();
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "What broke", S.in);
      tracker();
      ctx.save();
      ctx.globalAlpha *= S.in;
      if (S.sc[0] > 3e-3) memory(S.sc[0]);
      if (S.sc[1] > 3e-3) database(S.sc[1]);
      if (S.sc[2] > 3e-3) team(S.sc[2]);
      ctx.restore();
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      const sc = n <= 2 ? 0 : n <= 4 ? 1 : 2;
      S.in = 1;
      S.sc = [0, 1, 2].map((i) => +(i === sc));
      S.done = [+(n >= 2), +(n >= 4), +(n >= 6)];
      Object.assign(S.m, n >= 2 ? { ...M2, a: 1, no: 1, az: 1, sleep: 1 } : n === 1 ? { ...M1, a: 1, no: 1, az: 0, sleep: 0 } : { ...M0, a: 1, no: 0, az: 0, sleep: 0 });
      Object.assign(S.d, { rows: n >= 3 ? 0 : 1, wipe: -1, wipe2: -1, spin: 0, no: +(n >= 3), neon: +(n >= 4), nrow: ROWS.map(() => +(n >= 4)), link: +(n >= 4) });
      Object.assign(S.t, { a: +(n >= 5), b: +(n >= 5), hit: +(n >= 5), fade: +(n >= 6), pr: PRS.map(() => +(n >= 6)), ok: PRS.map(() => +(n >= 6)), n: +(n >= 6) });
    }
    function swap(to, then) {
      tw.to(S.sc, { [to - 1]: 0 }, 0.4, ease.linear);
      later(380, () => tw.to(S.sc, { [to]: 1 }, 0.6, ease.linear));
      later(1150, then);
    }
    function forward(n) {
      const m = S.m, d = S.d, t = S.t;
      if (n === 1) {
        tw.to(m, { bx: M1.bx }, 1, ease.cubicInOut);
        tw.to(m, { by: M1.by - 110 }, 0.5, ease.cubicInOut, () => tw.to(m, { by: M1.by }, 0.95, bounce));
        later(560, () => tw.to(m, { rot: M1.rot }, 0.9));
        later(1500, () => tw.to(m, { no: 1 }, 0.5, ease.linear));
      }
      if (n === 2) {
        tw.to(m, { az: 1 }, 1, ease.linear);
        later(700, () => {
          tw.to(m, { bx: M2.bx, rot: 0 }, 1.3, ease.cubicInOut);
          tw.to(m, { by: M1.by - 150 }, 0.6, ease.cubicInOut, () => tw.to(m, { by: M2.by }, 0.75, bounce));
        });
        later(2500, () => tw.to(m, { sleep: 1 }, 1, ease.linear));
        later(2700, () => tw.to(S.done, { 0: 1 }, 0.6, ease.linear));
      }
      if (n === 3) swap(1, () => {
        tw.to(d, { spin: 1 }, 1.5, ease.cubicInOut);
        later(250, () => {
          d.wipe = 0;
          tw.to(d, { wipe: 1.02 }, 1.2, ease.cubicInOut, () => {
            d.wipe = -1;
            d.rows = 0;
          });
        });
        later(1500, () => tw.to(d, { no: 1 }, 0.5, ease.linear));
      });
      if (n === 4) {
        tw.to(d, { neon: 1 }, 0.9, ease.linear);
        later(400, () => tw.to(d, { link: 1 }, 0.8, ease.linear));
        ROWS.forEach((_, i) => later(700 + i * 130, () => tw.to(d.nrow, { [i]: 1 }, 0.5, ease.linear)));
        later(1900, () => {
          d.spin = 0;
          tw.to(d, { spin: 1 }, 1.5, ease.cubicInOut);
        });
        later(2150, () => {
          d.wipe2 = 0;
          tw.to(d, { wipe2: 1.02 }, 1.2, ease.cubicInOut, () => {
            d.wipe2 = -1;
          });
        });
        later(3400, () => tw.to(S.done, { 1: 1 }, 0.6, ease.linear));
      }
      if (n === 5) swap(2, () => {
        tw.to(t, { a: 1 }, 1.7, ease.cubicInOut);
        later(250, () => tw.to(t, { b: 1 }, 1.45, ease.cubicInOut));
        later(1700, () => tw.to(t, { hit: 1 }, 0.7));
      });
      if (n === 6) {
        tw.to(t, { fade: 1 }, 0.6, ease.linear);
        PRS.forEach((_, i) => {
          later(450 + i * 210, () => tw.to(t.pr, { [i]: 1 }, 0.45, ease.cubicInOut));
          later(450 + i * 210 + 380, () => tw.to(t.ok, { [i]: 1 }, 0.4, ease.linear));
        });
        later(2500, () => tw.to(t, { n: 1 }, 0.7, ease.linear));
        later(2700, () => tw.to(S.done, { 2: 1 }, 0.6, ease.linear));
      }
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          tw.to(S, { in: 1 }, 0.9, ease.linear);
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        forward(n);
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/anim/next.js
  var NAMES3 = ["Guitar tab", "Phone", "A piano part that follows", "Classes"];
  var K = 1640 / 900;
  var LX = 140 - 50 * K;
  var UP2 = 46;
  var UH2 = 124;
  var OPEN = [64, 59, 55, 50, 45, 40];
  var fretOf = (m) => {
    for (let s = 0; s < 6; s++) if (m >= OPEN[s]) return { s, f: m - OPEN[s] };
    return { s: 5, f: 0 };
  };
  var TAB_Y = 650;
  var TAB_GAP = 31;
  var PH = { x: 760, y: 150, w: 400, h: 800, r: 54 };
  var LAG = [0, 0, 0, 0, 12, 30, 52, 78, 100, 116, 126, 128, 104, 70, 24];
  var CHORDS = ["D", "D", "A", "A", "D", "D", "A", "D"];
  var TONES = { D: [1, 3, 4], A: [0, 2, 4] };
  var ROLL_Y = 600;
  var ROLL_GAP = 32;
  var CLASS = [["Maya", [0, 1, 1, 1, 1]], ["Leo", [0, 0, 1, 1, 1, 1]], ["Sam", [0, 1, 0, 1]], ["Priya", [1, 1, 1]], ["Noah", [0, 0]]];
  function next(host, opts, env) {
    const { ctx, resize } = makeCanvas(host, env.scale);
    const shot = photo("app-phone-practice.png");
    let live = null, notes = [], bars = [];
    const S = { in: 0, sc: [1, 0, 0, 0], tab: 0, drop: 0, shrink: 0, phone: 0, you: 0, follow: 0, card: 0, rows: CLASS.map(() => 0), dots: 0 };
    const tw = new Tweens();
    let T = 0, timers = [];
    const later = (ms, fn) => timers.push({ at: T + ms / 1e3, fn });
    score("live").then((l) => {
      live = l;
      if (!l) return;
      bars = l.bars.slice(0, 4);
      notes = bars.flatMap((b) => b.notes.map((n) => ({ x: LX + n.x * K, dy: (n.y - b.top) * K, midi: n.midi, q: n.q, bar: b.i, ...fretOf(n.midi) })));
    });
    function tracker() {
      let x = 1780;
      ctx.save();
      ctx.globalAlpha *= S.in;
      for (let i = 3; i >= 0; i--) {
        const str = NAMES3[i].toUpperCase();
        ctx.font = "500 20px Geist";
        ctx.letterSpacing = "0.14em";
        const w = ctx.measureText(str).width;
        ctx.letterSpacing = "0px";
        label(ctx, NAMES3[i], x - w, 112, { color: S.sc[i] > 0.5 ? INK : SOFT });
        x -= w + 56;
      }
      ctx.restore();
    }
    function line(sysK, x, y, k) {
      const sy = live.sys[sysK];
      ctx.drawImage(live.img, 0, (sy.top - UP2) * RS, live.w * RS, UH2 * RS, x, y - UP2 * k, live.w * k, UH2 * k);
      zone(ctx, x + 50 * k, y - 8 * k, 900 * k, 56 * k, "staff");
    }
    function tabs(A) {
      const Y0 = 380;
      ctx.save();
      ctx.globalAlpha *= A;
      if (S.shrink > 3e-3) {
        const e = ease.cubicInOut(S.shrink), k = lerp(1, 0.2, e);
        ctx.translate(lerp(0, PH.x + PH.w / 2 - 960 * 0.2, e), lerp(0, PH.y + PH.h / 2 - 580 * 0.2, e));
        ctx.scale(k, k);
        ctx.globalAlpha *= 1 - sm(0.55, 1, S.shrink);
      }
      line(0, LX, Y0, K);
      if (S.tab > 3e-3) {
        const w = 1640 * ease.cubicInOut(S.tab);
        ctx.strokeStyle = rgba(INK, 0.85);
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const y = TAB_Y + i * TAB_GAP;
          ctx.beginPath();
          ctx.moveTo(140, y);
          ctx.lineTo(140 + w, y);
          ctx.stroke();
        }
        [140, ...bars.map((b) => LX + b.right * K)].forEach((x) => {
          if (x - 140 > w + 1) return;
          ctx.beginPath();
          ctx.moveTo(x, TAB_Y);
          ctx.lineTo(x, TAB_Y + 5 * TAB_GAP);
          ctx.stroke();
        });
        zone(ctx, 140, TAB_Y - 8, 1640, 5 * TAB_GAP + 16, "tab");
        ctx.save();
        ctx.globalAlpha *= sm(0.1, 0.5, S.tab);
        ctx.font = '600 44px "Bricolage Grotesque"';
        ctx.fillStyle = INK;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ["T", "A", "B"].forEach((c, i) => ft(ctx, c, 186, TAB_Y + 22 + i * 56, { on: "tab" }));
        ctx.restore();
      }
      notes.forEach((n, i) => {
        const p = clamp(S.drop * (notes.length + 5) - i, 0, 1);
        if (p <= 0) return;
        const e = ease.cubicInOut(sm(0, 0.7, p)), y0 = Y0 + n.dy, y1 = TAB_Y + n.s * TAB_GAP, y = lerp(y0, y1, e), land = sm(0.62, 0.9, p);
        if (land < 1) {
          ctx.save();
          ctx.globalAlpha *= 1 - land;
          ctx.translate(n.x, y);
          ctx.rotate(-0.36);
          ctx.beginPath();
          ctx.ellipse(0, 0, 6.6 * K, 4.9 * K, 0, 0, 7);
          ctx.fillStyle = INK;
          ctx.fill();
          ctx.restore();
        }
        if (land > 0) {
          ctx.save();
          ctx.globalAlpha *= land;
          ctx.font = '500 36px "JetBrains Mono"';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const tw2 = ctx.measureText(String(n.f)).width;
          ctx.fillStyle = PAPER;
          ctx.fillRect(n.x - tw2 / 2 - 7, y1 - 15, tw2 + 14, 30);
          ctx.fillStyle = INK;
          ft(ctx, String(n.f), n.x, y1 + 2, { on: "tab" });
          ctx.restore();
        }
      });
      ctx.restore();
    }
    function phone(A) {
      ctx.save();
      ctx.globalAlpha *= A * S.phone;
      ctx.translate(0, (1 - ease.expoOut(S.phone)) * 40);
      rrect(ctx, PH.x, PH.y, PH.w, PH.h, PH.r);
      ctx.fillStyle = "#000";
      ctx.fill();
      if (ready(shot)) {
        const pad = 12;
        ctx.save();
        rrect(ctx, PH.x + pad, PH.y + pad, PH.w - pad * 2, PH.h - pad * 2, PH.r - pad);
        ctx.clip();
        const sw = PH.w - pad * 2, sh = PH.h - pad * 2, s = sw / shot.naturalWidth;
        ctx.drawImage(shot, 0, 0, shot.naturalWidth, sh / s, PH.x + pad, PH.y + pad, sw, sh);
        ctx.restore();
      }
      rrect(ctx, PH.x, PH.y, PH.w, PH.h, PH.r);
      ctx.strokeStyle = rgba(INK, 0.75);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      zone(ctx, PH.x, PH.y, PH.w, PH.h, "phone");
      ctx.restore();
    }
    function follow(A) {
      const Y0 = 300, YL = 486, lagOf = (i) => LAG[i];
      ctx.save();
      ctx.globalAlpha *= A;
      line(0, LX, Y0, K);
      label(ctx, "You", 140, YL, { color: ACCENT });
      label(ctx, "Piano", 140, ROLL_Y + 2 * ROLL_GAP);
      const head = S.you * (notes.length + 1);
      const starts = /* @__PURE__ */ new Set();
      bars.forEach((b) => {
        const ns = notes.filter((n) => n.bar === b.i);
        starts.add(notes.indexOf(ns[0]));
        starts.add(notes.indexOf(ns[2]));
      });
      notes.forEach((n, i) => {
        const p = clamp(head - i, 0, 1);
        if (p <= 0) return;
        const x = n.x + lagOf(i), e = ease.expoOut(p);
        ctx.strokeStyle = rgba(ACCENT, 0.5 * p);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(n.x, Y0 + 96);
        ctx.lineTo(lerp(n.x, x, e), lerp(Y0 + 96, YL - 16, e));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, YL, 9 * e, 0, 7);
        ctx.fillStyle = ACCENT;
        ctx.fill();
        if (starts.has(i)) {
          ctx.save();
          ctx.strokeStyle = rgba(ACCENT, 0.4 * p);
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.moveTo(x, YL + 18);
          ctx.lineTo(x, ROLL_Y + 4 * ROLL_GAP + 22);
          ctx.stroke();
          ctx.restore();
        }
      });
      ctx.strokeStyle = rgba(INK, 0.14);
      ctx.lineWidth = 1;
      for (let r = 0; r < 5; r++) {
        const y = ROLL_Y + r * ROLL_GAP;
        ctx.beginPath();
        ctx.moveTo(300, y + 0.5);
        ctx.lineTo(1780, y + 0.5);
        ctx.stroke();
      }
      zone(ctx, 300, ROLL_Y - 14, 1480, 4 * ROLL_GAP + 28, "roll");
      const beatX = [], beatLag = [];
      bars.forEach((b) => {
        const ns = notes.filter((n) => n.bar === b.i);
        [ns[0], ns[2]].forEach((n) => {
          beatX.push(n.x);
          beatLag.push(lagOf(notes.indexOf(n)));
        });
      });
      beatX.push(LX + bars[3].right * K - 4);
      beatLag.push(0);
      CHORDS.forEach((c, j) => {
        const p = clamp(S.in * 9 - j, 0, 1);
        if (p <= 0) return;
        const x0 = beatX[j] + beatLag[j] * S.follow, x1 = beatX[j + 1] + beatLag[j + 1] * S.follow - 12;
        TONES[c].forEach((r) => {
          const y = ROLL_Y + (4 - r) * ROLL_GAP;
          ctx.fillStyle = rgba(INK, 0.92 * p);
          rrect(ctx, x0, y - 10, x1 - x0, 20, 4);
          ctx.fill();
        });
      });
      ctx.restore();
    }
    function klass(A) {
      const CX = 140, CW = 800, kk = CW / 900, CY = 500;
      ctx.save();
      ctx.globalAlpha *= A;
      ctx.save();
      ctx.globalAlpha *= S.card;
      ctx.translate((1 - ease.expoOut(S.card)) * -40, 0);
      icon(ctx, "chalkboard-teacher", CX + 30, CY - 108, 64, INK);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "500 34px Geist";
      ctx.fillStyle = INK;
      ft(ctx, "Assigned", CX + 78, CY - 110);
      ctx.font = '400 26px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ft(ctx, "bars 5-8", CX + 240, CY - 109);
      ctx.fillStyle = rgba(INK, 0.06);
      ctx.fillRect(CX, CY - 46, CW, 150);
      ctx.strokeStyle = rgba(INK, 0.5);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(CX + 0.5, CY - 45.5, CW, 150);
      line(1, CX - 50 * kk, CY, kk);
      ctx.restore();
      CLASS.forEach(([name, tries], i) => {
        const a = S.rows[i];
        if (a <= 3e-3) return;
        const y = 316 + i * 108, x = 1110;
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.strokeStyle = rgba(INK, 0.5);
        ctx.lineWidth = 1.2;
        const p = ease.cubicInOut(a), x0 = CX + CW + 14, y0 = CY + 26, N = 30;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        for (let k = 1; k <= N * p; k++) {
          const u = k / N, mx = (x0 + x - 30) / 2;
          ctx.lineTo((1 - u) ** 3 * x0 + 3 * (1 - u) ** 2 * u * mx + 3 * (1 - u) * u * u * mx + u ** 3 * (x - 30), (1 - u) ** 3 * y0 + 3 * (1 - u) ** 2 * u * y0 + 3 * (1 - u) * u * u * y + u ** 3 * y);
        }
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = "500 34px Geist";
        ctx.fillStyle = INK;
        ft(ctx, name, x, y + 1);
        tries.forEach((t, j) => {
          const q = clamp(S.dots * 8 - j - i * 0.6, 0, 1);
          if (q <= 0) return;
          ctx.beginPath();
          ctx.arc(x + 230 + j * 56, y, 17 * ease.expoOut(q), 0, 7);
          if (t) {
            ctx.fillStyle = INK;
            ctx.fill();
          } else {
            ctx.strokeStyle = rgba(INK, 0.75);
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        });
        ctx.restore();
      });
      ctx.save();
      ctx.globalAlpha *= sm(0.6, 1, S.card);
      ctx.font = '400 22px "JetBrains Mono"';
      ctx.fillStyle = MUTED;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ft(ctx, "sent through Canvas", CX, CY + 146);
      ctx.restore();
      ctx.restore();
    }
    function draw(dt) {
      tw.update(dt);
      T += dt;
      if (timers.length) {
        const due = timers.filter((q) => q.at <= T);
        timers = timers.filter((q) => q.at > T);
        due.forEach((q) => q.fn());
      }
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);
      kicker(ctx, "Next", S.in);
      tracker();
      if (!live) return;
      ctx.save();
      ctx.globalAlpha *= S.in;
      if (S.sc[0] > 3e-3) tabs(S.sc[0]);
      if (S.sc[1] > 3e-3) phone(S.sc[1]);
      if (S.sc[2] > 3e-3) follow(S.sc[2]);
      if (S.sc[3] > 3e-3) klass(S.sc[3]);
      ctx.restore();
    }
    const loop = new Loop(draw);
    function set(n) {
      tw.clear();
      timers = [];
      const sc = Math.max(0, n - 1);
      Object.assign(S, { in: 1, sc: [0, 1, 2, 3].map((i) => +(i === sc)), tab: +(n >= 1), drop: +(n >= 1), shrink: 0, phone: +(n >= 2), you: +(n >= 3), follow: +(n >= 3), card: +(n >= 4), rows: CLASS.map(() => +(n >= 4)), dots: +(n >= 4) });
    }
    function swap(to) {
      tw.to(S.sc, { [to - 1]: 0 }, 0.4, ease.linear);
      later(360, () => tw.to(S.sc, { [to]: 1 }, 0.6, ease.linear));
    }
    function forward(n) {
      if (n === 1) {
        tw.to(S, { tab: 1 }, 1, ease.linear);
        later(800, () => tw.to(S, { drop: 1 }, 2.2, ease.linear));
      }
      if (n === 2) {
        tw.to(S, { shrink: 1 }, 1.1, ease.linear);
        later(500, () => {
          S.sc[1] = 1;
          tw.to(S, { phone: 1 }, 1, ease.linear);
        });
        later(1150, () => {
          S.sc[0] = 0;
          S.shrink = 0;
        });
      }
      if (n === 3) {
        swap(2);
        later(1100, () => tw.to(S, { you: 1 }, 3, ease.linear));
        later(3300, () => tw.to(S, { follow: 1 }, 1.4, ease.cubicInOut));
      }
      if (n === 4) {
        swap(3);
        later(500, () => tw.to(S, { card: 1 }, 0.9, ease.linear));
        CLASS.forEach((_, i) => later(1200 + i * 160, () => tw.to(S.rows, { [i]: 1 }, 0.8, ease.linear)));
        later(2300, () => tw.to(S, { dots: 1 }, 2.6, ease.linear));
      }
    }
    return {
      enter(step) {
        resize();
        set(step);
        if (step === 0) {
          S.in = 0;
          tw.to(S, { in: 1 }, 1, ease.linear);
        }
        loop.start();
      },
      step(n, dir) {
        if (dir < 0) return set(n);
        forward(n);
      },
      leave() {
        timers = [];
        loop.stop();
      },
      replay() {
        this.enter(0);
      }
    };
  }

  // js/deck.js
  var registry = { paywall, page, demo, stack, free, thennow, rhythm, struggles, next };
  var instances = /* @__PURE__ */ new WeakMap();
  var active = null;
  var activeSlide = null;
  var lastStep = 0;
  var isReceiver = /receiver/i.test(window.location.search);
  function stepIndexOf(slide) {
    const steps = [...slide.querySelectorAll(".step")];
    let n = 0;
    steps.forEach((s, i) => {
      if (s.classList.contains("visible")) n = i + 1;
    });
    return n;
  }
  function mount(slide) {
    const host = slide.querySelector("[data-anim]");
    if (!host) return null;
    let inst = instances.get(host);
    if (!inst) {
      const name = host.dataset.anim;
      const factory = registry[name];
      if (!factory) {
        console.warn("no anim", name);
        return null;
      }
      const opts = {};
      for (const [k, v] of Object.entries(host.dataset)) if (k !== "anim") opts[k] = v;
      inst = factory(host, opts, { scale: () => Reveal.getScale() });
      instances.set(host, inst);
    }
    return inst;
  }
  function activate(slide) {
    if (window.__AUDIT) window.__boxes = [];
    const inst = mount(slide);
    if (active && active !== inst) {
      try {
        active.leave();
      } catch (e) {
        console.error(e);
      }
    }
    active = inst;
    activeSlide = slide;
    lastStep = stepIndexOf(slide);
    if (inst) {
      try {
        inst.enter(lastStep);
      } catch (e) {
        console.error(e);
      }
    }
  }
  window.addEventListener("load", () => {
    Reveal.initialize({
      width: 1920,
      height: 1080,
      margin: 0,
      minScale: 0.1,
      maxScale: 3,
      center: false,
      hash: true,
      controls: false,
      progress: false,
      slideNumber: false,
      transition: "fade",
      transitionSpeed: "slow",
      backgroundTransition: "none",
      keyboard: true,
      overview: true,
      touch: true,
      hideInactiveCursor: true,
      hideCursorTime: 2e3,
      plugins: [RevealNotes]
    }).then(() => {
      const faces = ["300 20px Geist", "400 20px Geist", "500 20px Geist", "600 20px Geist", '400 20px "Bricolage Grotesque"', '500 20px "Bricolage Grotesque"', '600 20px "Bricolage Grotesque"', "400 20px Fraunces", "500 20px Fraunces", '400 20px "JetBrains Mono"', '500 20px "JetBrains Mono"'];
      score("photo");
      score("live");
      Promise.all(faces.map((f) => document.fonts.load(f))).catch(() => {
      }).then(() => document.fonts.ready).then(() => {
        activate(Reveal.getCurrentSlide());
        const rest = [...document.querySelectorAll(".reveal .slides section")];
        let i = 0;
        const next2 = () => {
          if (i >= rest.length) return;
          try {
            mount(rest[i++]);
          } catch (e) {
            console.error(e);
          }
          setTimeout(next2, 150);
        };
        setTimeout(next2, 2e3);
      });
    });
    Reveal.on("slidechanged", (e) => activate(e.currentSlide));
    Reveal.on("fragmentshown", (e) => {
      if (!(active && activeSlide && activeSlide.contains(e.fragment))) return;
      const n = stepIndexOf(activeSlide);
      if (n === lastStep) return;
      if (n - lastStep > 1) active.enter(n);
      else active.step(n, 1);
      lastStep = n;
    });
    Reveal.on("fragmenthidden", (e) => {
      if (!(active && activeSlide && activeSlide.contains(e.fragment))) return;
      const n = stepIndexOf(activeSlide);
      if (n === lastStep) return;
      active.step(n, -1);
      lastStep = n;
    });
    function hotkey(action) {
      if (isReceiver) {
        try {
          const main = window.parent && window.parent.opener;
          if (main) main.postMessage(JSON.stringify({ ns: "deck", action }), "*");
        } catch (e) {
        }
        return;
      }
      if (!active) return;
      if (action === "up" && active.nudge) active.nudge(1);
      else if (action === "down" && active.nudge) active.nudge(-1);
      else if (action === "replay" && active.replay) active.replay();
      else if (action === "mute" && active.mute) active.mute();
      else if (action === "backup" && active.backup) active.backup();
    }
    Reveal.addKeyBinding({ keyCode: 187, key: "=", description: "Nudge up (also +)" }, () => hotkey("up"));
    Reveal.addKeyBinding({ keyCode: 107, key: "+", description: "Nudge up" }, () => hotkey("up"));
    Reveal.addKeyBinding({ keyCode: 189, key: "-", description: "Nudge down" }, () => hotkey("down"));
    Reveal.addKeyBinding({ keyCode: 109, key: "-", description: "Nudge down" }, () => hotkey("down"));
    Reveal.addKeyBinding({ keyCode: 82, key: "r", description: "Replay" }, () => hotkey("replay"));
    Reveal.addKeyBinding({ keyCode: 77, key: "m", description: "Sound on or off" }, () => hotkey("mute"));
    Reveal.addKeyBinding({ keyCode: 68, key: "d", description: "Demo: play the backup recording" }, () => hotkey("backup"));
    Reveal.addKeyBinding({ keyCode: 88, key: "x", description: "Show or hide frames for photographs not added yet" }, () => {
      window.__SHOW_SLOTS = !window.__SHOW_SLOTS;
    });
    document.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !e.shiftKey) return;
      if (e.key === "+") hotkey("up");
      else if (e.key === "_") hotkey("down");
    });
    window.addEventListener("message", (e) => {
      if (typeof e.data !== "string") return;
      let d;
      try {
        d = JSON.parse(e.data);
      } catch (err) {
        return;
      }
      if (d && d.ns === "deck" && d.action) hotkey(d.action);
    });
    window.__deck = { active: () => active, Reveal, score };
  });
})();
