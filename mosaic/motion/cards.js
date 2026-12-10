/* MOSAIC card animations: dogma (central dogma), dna, cnn, cells on the home cards and cnn2 (blood-smear CNN with a loss plot) in the hero. MosaicCardsExtra adds more (see genome.js). */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var light = function () { return window.mosaicIsLight ? window.mosaicIsLight(window.mosaicCanvasNow) : document.documentElement.getAttribute("data-theme") === "light"; };
  var paused = function () { return document.documentElement.getAttribute("data-motion") === "paused"; };
  var reduced = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var raf = function (cb) { return window.MosaicCanvasRuntime ? window.MosaicCanvasRuntime.raf(cb) : requestAnimationFrame(cb); };
  var scrollGen = 0; addEventListener("scroll", function () { scrollGen++; }, { passive: true, capture: true }); addEventListener("resize", function () { scrollGen++; });

  function pal() {
    return light() ? {
      line: [44, 36, 54], wire: [60, 56, 80], text: "rgba(40,44,60,.78)", muted: "rgba(40,44,60,.48)", bg: [244, 247, 249], dim: 0.28,
      blue: [150, 190, 236], pink: [242, 160, 178], green: [170, 214, 146], lav: [196, 176, 232], orange: [244, 180, 110], teal: [130, 206, 196],
      sand: [240, 218, 160], loop: [226, 214, 198], red: [226, 96, 96], purple: [118, 78, 170], tealD: [16, 128, 116], pinkD: [200, 50, 116], gold: [214, 150, 20]
    } : {
      line: [6, 6, 12], wire: [170, 176, 200], text: "rgba(230,234,244,.82)", muted: "rgba(230,234,244,.45)", bg: [20, 22, 28], dim: 0.3,
      blue: [104, 150, 224], pink: [222, 112, 144], green: [124, 184, 112], lav: [152, 124, 214], orange: [226, 150, 80], teal: [84, 184, 172],
      sand: [214, 188, 124], loop: [156, 146, 134], red: [220, 84, 84], purple: [170, 130, 240], tealD: [80, 226, 204], pinkD: [255, 110, 170], gold: [255, 196, 70]
    };
  }
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var s = seed % 2147483647 || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function ball(c, x, y, r, col, lw, P) {
    c.beginPath(); c.arc(x, y, r + lw, 0, TAU); c.fillStyle = rgb(P.line); c.fill();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = rgb(col); c.fill();
  }
  // Goodsell outline: one silhouette per group (outline pass then fill pass), so inner atoms show no rings
  function group(c, pts, col, lw, P, alpha) {
    if (alpha != null) c.globalAlpha = alpha;
    for (var pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (var i = 0; i < pts.length; i++) { var p = pts[i], r = p[2] + (pass ? 0 : lw); c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, TAU); }
      c.fillStyle = rgb(pass ? col : P.line); c.fill();
    }
    c.globalAlpha = 1;
  }
  var lumpCache = {};
  function lump(seed, n, spread) {
    var k = seed + ":" + n; if (lumpCache[k]) return lumpCache[k];
    var r = rng(seed * 7919 + 3), out = [];
    for (var i = 0; i < n; i++) { var a = r() * TAU, d = Math.sqrt(r()) * spread; out.push([Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.55 + r() * 0.5]); }
    return (lumpCache[k] = out);
  }
  function blobAt(c, seed, n, x, y, R, col, lw, P, alpha, sx, sy) {
    var L = lump(seed, n, 1); group(c, L.map(function (p) { return [x + p[0] * R * (sx || 1), y + p[1] * R * (sy || 1), p[2] * R * 0.62]; }), col, lw, P, alpha);
  }
  // Text is drawn once into a small off-page canvas and stamped from then on. Setting a font on a canvas that is on the page
  // makes the browser bring the page's styles up to date first, and the card tilt changes them on every mouse move, so each
  // label used to cost a full style pass (~2.5 ms). Off-page canvases have no page styles to wait for.
  // the scenes are drawn on the processor: on integrated graphics, dozens of small canvases each redrawn 30 times a second
  // kept the graphics chip busy enough that a hover waited 100+ ms to show; the frame budget in canvas-runtime.js bounds the CPU cost
  var CPU = { willReadFrequently: true };
  var TXT = new Map(), TXT_DPR = Math.min(2, window.devicePixelRatio || 1), MEASURE = document.createElement("canvas").getContext("2d");
  function measure(s, font) { if (MEASURE.font !== font) MEASURE.font = font; return MEASURE.measureText(s).width; }
  function txt(c, s, x, y, size, col, align, weight, family) {
    var key = s + "|" + size + "|" + (weight || 600) + "|" + col + "|" + (family || ""), sp = TXT.get(key);
    if (!sp) {
      if (TXT.size > 600) TXT.clear();
      var font = (weight || 600) + " " + size + "px " + (family || "Inter, system-ui, sans-serif"), m = document.createElement("canvas").getContext("2d", CPU);
      m.font = font; var w = Math.ceil(m.measureText(s).width) + 4, h = Math.ceil(size * 1.6) + 4;
      m.canvas.width = w * TXT_DPR; m.canvas.height = h * TXT_DPR; m.scale(TXT_DPR, TXT_DPR); m.font = font; m.fillStyle = col; m.textBaseline = "alphabetic"; m.fillText(s, 2, Math.ceil(size * 1.15) + 2);
      sp = { cv: m.canvas, w: w, h: h, base: Math.ceil(size * 1.15) + 2, ready: document.fonts ? document.fonts.check(font) : true }; TXT.set(key, sp);
    }
    var dx = align === "center" ? -(sp.w - 4) / 2 : align === "right" ? -(sp.w - 4) : 0;
    c.drawImage(sp.cv, x + dx - 2, y - sp.base, sp.w, sp.h);
  }
  if (document.fonts) document.fonts.ready.then(function () { TXT.clear(); });
  function lipids(c, P, x0, x1, y, sc, t, lw, up) { // one leaflet row: heads + tails pointing away (up=true: tails go down)
    var sp = 7 * sc, hr = 2.6 * sc;
    c.beginPath();
    for (var x = x0; x <= x1; x += sp) for (var k = -1; k <= 1; k += 2) { var bx = x + k * hr * 0.4; c.moveTo(bx, y); c.lineTo(bx + Math.sin(t * 1.3 + x * 0.2 + k) * sc, y + (up ? 1 : -1) * 9 * sc); }
    c.lineCap = "round"; c.lineWidth = 1.2 * sc + 2 * lw; c.strokeStyle = rgb(P.line); c.stroke(); c.lineWidth = 1.2 * sc; c.strokeStyle = rgb(mix(P.sand, P.bg, 0.35)); c.stroke();
    var pts = []; for (var x2 = x0; x2 <= x1; x2 += sp) pts.push([x2, y + Math.sin(t + x2 * 0.1) * 0.4 * sc, hr]);
    group(c, pts, P.sand, lw, P);
  }

  // ====================== HOME ======================
  function dna(s, c, W, H, t, dt, P) {
    var lw = Math.max(0.8, H / 150), dx = Math.max(9, H * 0.085), N = Math.ceil(W / dx) + 1, cy = H / 2, R = H * 0.26, items = [];
    var bx = s.hover ? s.mx : W * (0.5 + 0.38 * Math.sin(t * 0.25)), zip = s.it < 2.6 ? W * ease(s.it / 2.6) : W + 99;
    var base = s.bases || (s.bases = Array.from({ length: 400 }, function (_, i) { return Math.floor(rng(i + 11)() * 4); }));
    var bcol = [P.teal, P.green, P.lav, P.blue];
    for (var i = 0; i < N; i++) {
      var x = i * dx, th = i * 0.63 + t * 0.9, open = Math.max(Math.exp(-Math.pow((x - bx) / (W * 0.075), 2)) * (s.hover ? 1 : 0.7), x > zip ? 1 : 0);
      var y1 = cy + R * Math.sin(th) - open * R * 0.95, z1 = Math.cos(th), y2 = cy + R * Math.sin(th + 2.4) + open * R * 0.95, z2 = Math.cos(th + 2.4);
      var b = base[(i + Math.floor(t * 0.9 / 0.63) * 0) % base.length];
      items.push({ z: Math.min(z1, z2) - 0.05, rung: 1, x: x, y1: y1, y2: y2, c1: bcol[b], c2: bcol[b ^ 1], open: open });
      items.push({ z: z1, x: x, y: y1, c: P.orange }); items.push({ z: z2, x: x + dx * 0.15, y: y2, c: P.sand });
    }
    items.sort(function (a, b2) { return a.z - b2.z; });
    c.lineCap = "round";
    items.forEach(function (it) {
      if (it.rung) {
        var gap = it.open * R * 0.6, m = (it.y1 + it.y2) / 2, w = Math.max(2.5, dx * 0.26); c.globalAlpha = 0.55 + 0.45 * (it.z + 1) / 2;
        [[it.y1, m - gap / 2, it.c1], [it.y2, m + gap / 2, it.c2]].forEach(function (h) {
          c.beginPath(); c.moveTo(it.x, h[0]); c.lineTo(it.x, h[1]); c.lineWidth = w + 2 * lw; c.strokeStyle = rgb(P.line); c.stroke(); c.lineWidth = w; c.strokeStyle = rgb(h[2]); c.stroke();
        }); c.globalAlpha = 1;
      } else ball(c, it.x, it.y, dx * 0.36 * (0.85 + 0.2 * (it.z + 1) / 2), mix(it.c, P.bg, (1 - it.z) * 0.18), lw, P);
    });
    if (s.it < 2.6) txt(c, "unzipping · replication fork", 10, H - 8, 10, P.muted);
  }

  // CNN on a microscopy patch: forward sweep, backward gradient sweep, weight update, loss curve. Hover the image = receptive field.
  function cnnSetup(s, S, P) {
    var key = S + (light() ? "L" : "D"); if (s.cnnKey === key) return; s.cnnKey = key;
    var cv = document.createElement("canvas"); cv.width = cv.height = 64; var g = cv.getContext("2d", { willReadFrequently: true }), r = rng(42); // read back once below: keep it off the GPU
    g.fillStyle = rgb(light() ? [246, 214, 226] : [70, 40, 58]); g.fillRect(0, 0, 64, 64);
    for (var k = 0; k < 9; k++) {
      var x = 6 + r() * 52, y = 6 + r() * 52, rr = 5 + r() * 5;
      g.fillStyle = rgb(light() ? [236, 180, 206] : [120, 70, 104]); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
      g.fillStyle = rgb(light() ? [96, 56, 150] : [176, 130, 236]); g.beginPath();
      for (var q = 0; q < 3; q++) { var a = r() * TAU; g.moveTo(x + Math.cos(a) * rr * 0.3 + rr * 0.45, y + Math.sin(a) * rr * 0.3); g.arc(x + Math.cos(a) * rr * 0.3, y + Math.sin(a) * rr * 0.3, rr * 0.45, 0, TAU); }
      g.fill();
    }
    var d = g.getImageData(0, 0, 64, 64).data, lum = new Float32Array(256);
    for (var yy = 0; yy < 16; yy++) for (var xx = 0; xx < 16; xx++) { var sum = 0; for (var a2 = 0; a2 < 4; a2++) for (var b2 = 0; b2 < 4; b2++) { var o = ((yy * 4 + a2) * 64 + xx * 4 + b2) * 4; sum += (d[o] + d[o + 1] + d[o + 2]) / 765; } lum[yy * 16 + xx] = sum / 16; }
    var L = function (x, y) { return lum[clamp(y, 0, 15) * 16 + clamp(x, 0, 15)]; }, f1 = [];
    for (var m = 0; m < 4; m++) { var mp = new Float32Array(64); for (var y3 = 0; y3 < 8; y3++) for (var x3 = 0; x3 < 8; x3++) {
      var X = x3 * 2, Y = y3 * 2, v;
      if (m === 0) v = 1 - (L(X, Y) + L(X + 1, Y) + L(X, Y + 1) + L(X + 1, Y + 1)) / 4;            // dark nuclei
      else if (m === 1) v = Math.abs(L(X + 2, Y) - L(X - 1, Y)) * 2.5;                                  // vertical edges
      else if (m === 2) v = Math.abs(L(X, Y + 2) - L(X, Y - 1)) * 2.5;                                  // horizontal edges
      else v = 1 - Math.abs(L(X, Y) - 0.72) * 3;                                                         // cytoplasm tone
      mp[y3 * 8 + x3] = clamp(v * 1.4 - 0.2, 0, 1); } f1.push(mp); }
    var f2 = []; for (var n = 0; n < 6; n++) { var m2 = new Float32Array(16); for (var y4 = 0; y4 < 4; y4++) for (var x4 = 0; x4 < 4; x4++) {
      var acc = 0; for (var c2 = 0; c2 < 4; c2++) { var w = Math.sin(n * 3.1 + c2 * 1.7); var mx = 0; for (var a3 = 0; a3 < 2; a3++) for (var b3 = 0; b3 < 2; b3++) mx = Math.max(mx, f1[c2][(y4 * 2 + a3) * 8 + x4 * 2 + b3]); acc += w * mx; }
      m2[y4 * 4 + x4] = clamp(0.5 + acc * 0.6, 0, 1); } f2.push(m2); }
    s.img = cv; s.f1 = f1; s.f2 = f2; s.dense = Array.from({ length: 8 }, function (_, i) { return 0.2 + 0.8 * Math.abs(Math.sin(i * 2.3 + 1)); });
    s.grad = Array.from({ length: 200 }, function (_, i) { return Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); });
    s.loss = s.loss || []; s.iter = s.iter || 0;
    // start with a few epochs already trained, so the loss plot is never an empty box
    while (s.iter < 12) { s.iter++; s.loss.push(-Math.log(clamp(1 - 0.78 * Math.exp(-s.iter / 7) + Math.sin(s.iter * 7.7) * 0.04, 0.05, 0.99))); }
  }
  function cnn(s, c, W, H, t, dt, P) {
    var big = H > 220, lw = Math.max(0.7, H / 220), pad = big ? 18 : 8, top = big ? 74 : 8, bot = big ? H - 96 : H - 24, h = bot - top;
    var S = Math.min(h, W * 0.24); cnnSetup(s, S, P);
    var speed = s.it < 5 ? 2.2 : 1, T = 4.2; s.ph = ((s.ph || 0) + dt * speed);
    if (s.ph >= T) { s.ph -= T; s.iter++; var pc = 1 - 0.78 * Math.exp(-s.iter / 7) + (Math.sin(s.iter * 7.7) * 0.04); s.loss.push(-Math.log(clamp(pc, 0.05, 0.99))); if (s.loss.length > 40) s.loss.shift(); }
    var ph = s.ph, fw = clamp(ph / 1.8, 0, 1), bw = clamp((ph - 1.8) / 1.6, 0, 1), up = clamp((ph - 3.4) / 0.8, 0, 1);
    var vert = big && H > W * 1.15, ix, iy, m1, m2, pos1 = [], pos2 = [], dn = [], on = [], inA, l1A, cols = [], rowsY = [];
    if (vert) {
      S = Math.min(W * 0.46, h * 0.28); ix = (W - S) / 2; iy = top; var gap = (h - S) / 4.2;
      rowsY = [iy + S / 2, iy + S + gap * 0.9, iy + S + gap * 1.9, iy + S + gap * 2.75, iy + S + gap * 3.4];
      m1 = Math.min((W - 2 * pad) / 4 - 10, gap * 0.62); m2 = Math.min((W - 2 * pad) / 6 - 8, gap * 0.5);
      for (var k = 0; k < 4; k++) pos1.push([W / 2 + (k - 1.5) * (m1 + 10) - m1 / 2, rowsY[1] - m1 / 2]);
      for (var k2 = 0; k2 < 6; k2++) pos2.push([W / 2 + (k2 - 2.5) * (m2 + 8) - m2 / 2, rowsY[2] - m2 / 2]);
      for (var d = 0; d < 8; d++) dn.push([W / 2 + (d - 3.5) * Math.min((W - 2 * pad) / 8.5, 30), rowsY[3]]);
      for (var o = 0; o < 3; o++) on.push([W * 0.36, rowsY[4] + (o - 1) * 15]);
      inA = [ix + S / 2, iy + S]; l1A = function (p) { return [p[0], p[1] - m1 / 2]; };
    } else {
      cols = [pad + S / 2, 0, 0, 0, W - pad - (big ? 70 : 34)]; var gx = (cols[4] - (pad + S)) / 4;
      cols[1] = pad + S + gx * 0.9; cols[2] = cols[1] + gx * 1.15; cols[3] = cols[2] + gx * 1.05;
      var cy = top + h / 2; ix = pad; iy = cy - S / 2; m1 = Math.min(gx * 0.42, h / 2.4); m2 = Math.min(gx * 0.32, h / 3.6);
      for (var k3 = 0; k3 < 4; k3++) pos1.push([cols[1] - m1 - 2 + (k3 % 2) * (m1 + 4), cy - m1 - 2 + Math.floor(k3 / 2) * (m1 + 4)]);
      for (var k4 = 0; k4 < 6; k4++) pos2.push([cols[2] - m2 - 2 + (k4 % 2) * (m2 + 4), cy - m2 * 1.5 - 4 + Math.floor(k4 / 2) * (m2 + 4)]);
      for (var d2 = 0; d2 < 8; d2++) dn.push([cols[3], cy + (d2 - 3.5) * Math.min(h / 8.5, 16)]);
      for (var o2 = 0; o2 < 3; o2++) on.push([cols[4], cy + (o2 - 1) * Math.min(h / 3.4, 30)]);
      inA = [ix + S, cy]; l1A = function (p) { return [p[0] - m1 / 2, p[1]]; };
    }
    var reveal = function (k) { return clamp(fw * 4.4 - k + 0.6, 0, 1); }, grad = function (k) { return bw > 0 ? clamp(bw * 4.4 - (4 - k) + 0.6, 0, 1) * (1 - up) : 0; };
    c.imageSmoothingEnabled = true; c.drawImage(s.img, ix, iy, S, S); c.strokeStyle = rgb(P.line); c.lineWidth = lw * 1.5; c.strokeRect(ix, iy, S, S);
    // connections: forward fills in teal along each wire as the sweep passes; backward re-strokes them pink by |grad|
    function wires(A, B, k, gi) {
      var r = reveal(k), g = grad(k);
      for (var a = 0; a < A.length; a++) for (var b = 0; b < B.length; b++) {
        var x0 = A[a][0], y0 = A[a][1], x1 = B[b][0], y1 = B[b][1], gw = s.grad[(gi + a * 7 + b * 3) % 200];
        c.lineWidth = 1; c.strokeStyle = rgba(P.wire, 0.12); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        if (r > 0) { c.strokeStyle = rgba(P.tealD, 0.18 + 0.4 * r * (1 - g)); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * r, y0 + (y1 - y0) * r); c.stroke(); }
        if (g > 0) { c.lineWidth = 0.6 + gw * 2.6 * g; c.strokeStyle = rgba(P.pinkD, 0.25 + 0.55 * gw * g); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + (x0 - x1) * g, y1 + (y0 - y1) * g); c.stroke(); }
        if (up > 0 && gw > 0.75) { c.lineWidth = 1.5; c.strokeStyle = rgba(P.gold, 0.6 * Math.sin(up * Math.PI)); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
      }
    }
    var c1 = pos1.map(function (p) { return [p[0] + m1 / 2, p[1] + m1 / 2]; }), c2c = pos2.map(function (p) { return [p[0] + m2 / 2, p[1] + m2 / 2]; });
    wires([inA], c1.map(l1A), 1, 0);
    wires(c1, c2c, 2, 17); wires(c2c, dn, 3, 61); wires(dn, on, 4, 113);
    function map(p, sz, n, vals, k, gi) {
      var cs = sz / n, r = reveal(k), g = grad(k);
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var v = vals[y * n + x] * r; c.fillStyle = rgb(mix(P.bg, P.tealD, v * 0.9)); c.fillRect(p[0] + x * cs, p[1] + y * cs, cs + 0.5, cs + 0.5);
        if (g > 0) { c.fillStyle = rgba(P.pinkD, s.grad[(gi + y * n + x) % 200] * g * 0.7); c.fillRect(p[0] + x * cs, p[1] + y * cs, cs + 0.5, cs + 0.5); }
      }
      c.strokeStyle = rgb(P.line); c.lineWidth = lw; c.strokeRect(p[0], p[1], sz, sz);
    }
    pos1.forEach(function (p, i) { map(p, m1, 8, s.f1[i], 1, i * 31); });
    pos2.forEach(function (p, i) { map(p, m2, 4, s.f2[i], 2, i * 13 + 5); });
    var nr = Math.min(h / 22, 6.5);
    dn.forEach(function (p, i) { var v = s.dense[i] * reveal(3), g = grad(3) * s.grad[i * 9 % 200]; ball(c, p[0], p[1], nr, mix(mix(P.bg, P.tealD, v), P.pinkD, g * 0.8), lw, P); });
    var pc = s.loss.length ? Math.exp(-s.loss[s.loss.length - 1]) : 0.3, probs = [pc, (1 - pc) * 0.6, (1 - pc) * 0.4], names = ["blast", "lymph", "neutro"];
    on.forEach(function (p, i) {
      var v = probs[i] * reveal(4), bwid = vert ? W * 0.4 : (big ? 60 : 28);
      c.fillStyle = rgba(P.wire, 0.12); c.fillRect(p[0] - 4, p[1] - 5, bwid, 10);
      c.fillStyle = rgb(i === 0 ? P.tealD : P.loop); c.fillRect(p[0] - 4, p[1] - 5, bwid * v, 10);
      if (grad(4) > 0) { c.fillStyle = rgba(P.pinkD, 0.6 * grad(4)); c.fillRect(p[0] - 4 + bwid * v, p[1] - 5, bwid * (i === 0 ? 1 - v : -v * 0.6), 10); }
      if (big) txt(c, names[i], vert ? p[0] + bwid + 4 : p[0] - 4, vert ? p[1] + 3 : p[1] - 8, 9, P.muted);
    });
    // receptive field (pointer over the input)
    if (s.hover && s.mx > ix && s.mx < ix + S && s.my > iy && s.my < iy + S) {
      var gx16 = Math.floor((s.mx - ix) / S * 16), gy16 = Math.floor((s.my - iy) / S * 16), cell = S / 16;
      c.strokeStyle = rgb(P.gold); c.lineWidth = 2; c.strokeRect(ix + (gx16 - 1) * cell, iy + (gy16 - 1) * cell, cell * 3, cell * 3);
      pos1.forEach(function (p) { var cs = m1 / 8, X = p[0] + (gx16 >> 1) * cs, Y = p[1] + (gy16 >> 1) * cs; c.strokeRect(X, Y, cs, cs); c.lineWidth = 0.8; c.beginPath(); c.moveTo(ix + (gx16 + 0.5) * cell, iy + (gy16 + 0.5) * cell); c.lineTo(X + cs / 2, Y + cs / 2); c.stroke(); c.lineWidth = 2; });
      pos2.forEach(function (p) { var cs = m2 / 4; c.strokeRect(p[0] + (gx16 >> 2) * cs, p[1] + (gy16 >> 2) * cs, cs, cs); });
      if (big) txt(c, "receptive field · pixel (" + gx16 + "," + gy16 + ")", ix, iy - 8, 10, P.text);
    }
    var label = ph < 1.8 ? "forward pass" : ph < 3.4 ? "backward pass · ∂L/∂w" : "update  w ← w − η∇L";
    var lc = ph < 1.8 ? P.tealD : ph < 3.4 ? P.pinkD : P.gold;
    txt(c, label, big ? pad : 8, big ? top - 14 : H - 5, big ? 12 : 10, rgb(lc), "left", 700);
    if (big) ["input", "conv1", "conv2", "dense", "softmax"].forEach(function (n, i) { if (vert) txt(c, n, pad, rowsY[i] + 3, 9, P.muted); else txt(c, n, i ? cols[i] : ix + S / 2, bot + 18, 9, P.muted, "center"); });
    // loss curve
    // small cards: the loss lives in the free strip along the bottom, right of the phase label, never over the network
    var lwid = big ? 132 : clamp(W * 0.3, 70, 130), lh = big ? 34 : 13, lx = big ? W - 150 : W - 8 - lwid, ly = big ? H - 40 : H - lh - 3;
    if (big || W > 220) {
      c.strokeStyle = rgba(P.wire, 0.25); c.lineWidth = 1; c.strokeRect(lx, ly, lwid, lh);
      if (s.loss.length > 1) { c.beginPath(); s.loss.forEach(function (v, i) { var X = lx + i / 39 * lwid, Y = ly + lh - clamp(v / 1.6, 0, 1) * lh; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.strokeStyle = rgb(P.pinkD); c.lineWidth = 1.5; c.stroke(); }
      var lt = "loss " + (s.loss.length ? s.loss[s.loss.length - 1].toFixed(2) : "—");
      if (big) txt(c, lt + "  · epoch " + s.iter, lx, ly - 5, 9, P.muted); else txt(c, lt, lx - 6, H - 5, 9, P.muted, "right");
    }
    if (s.it < 5 && big) txt(c, "⏩ training…", W - pad, top - 14, 11, rgb(P.gold), "right", 700);
  }

  // single-cell trajectory (haematopoiesis) with RNA-velocity streams; hover = lasso + marker genes
  var BR = [{ n: "Myeloid", g: ["MPO", "ELANE", "LYZ"], c: "orange", p: [[0.45, 0.5], [0.62, 0.36], [0.8, 0.22], [0.93, 0.16]] },
            { n: "Erythroid", g: ["HBB", "GATA1", "KLF1"], c: "pink", p: [[0.45, 0.5], [0.66, 0.52], [0.84, 0.5], [0.95, 0.54]] },
            { n: "Lymphoid", g: ["CD19", "PAX5", "IL7R"], c: "green", p: [[0.45, 0.5], [0.6, 0.66], [0.76, 0.8], [0.9, 0.86]] }];
  var STEM = [[0.05, 0.55], [0.18, 0.46], [0.32, 0.52], [0.45, 0.5]];
  function along(pts, u) { var n = pts.length - 1, f = clamp(u, 0, 0.9999) * n, i = Math.floor(f), r = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r]; }
  function cells(s, c, W, H, t, dt, P) {
    var lw = Math.max(0.6, H / 260), big = H > 220, top = big ? 64 : 6, bot = big ? H - 70 : H - 6, h = bot - top;
    if (!s.cells) {
      var r = rng(7); s.cells = []; s.streams = [];
      for (var i = 0; i < 320; i++) {
        var b = i % 3, u = r(), stem = u < 0.3, base = stem ? along(STEM, u / 0.3) : along(BR[b].p, (u - 0.3) / 0.7);
        s.cells.push({ b: stem ? -1 : b, u: u, ox: base[0] + (r() - 0.5) * 0.07, oy: base[1] + (r() - 0.5) * 0.09, nx: r(), ny: r(), ph: r() * TAU });
      }
      for (var k = 0; k < 36; k++) s.streams.push({ b: k % 3, u: r(), sp: 0.08 + r() * 0.06 });
    }
    var form = ease(s.it / 2.6), X = function (u) { return 6 + u * (W - 12); }, Y = function (v) { return top + v * h; };
    var lasso = s.hover && s.my > top - 10 ? [s.mx, s.my] : null, rad = big ? 60 : 30, count = [0, 0, 0, 0];
    var groups = { "-1": [], 0: [], 1: [], 2: [] }, hi = { "-1": [], 0: [], 1: [], 2: [] };
    s.cells.forEach(function (q) {
      var x = X(q.nx + (q.ox - q.nx) * form) + Math.sin(t * 0.8 + q.ph) * 1.2, y = Y(q.ny + (q.oy - q.ny) * form) + Math.cos(t * 0.7 + q.ph) * 1.2;
      var inL = lasso && Math.hypot(x - lasso[0], y - lasso[1]) < rad; if (inL) count[q.b + 1]++;
      (inL ? hi : groups)[q.b].push([x, y, (big ? 3.2 : 2.2) * (inL ? 1.4 : 1)]);
    });
    var colOf = function (b) { return b < 0 ? P.lav : P[BR[b].c]; };
    [-1, 0, 1, 2].forEach(function (b) { group(c, groups[b], colOf(b), lw, P, lasso ? 0.35 : 1); });
    [-1, 0, 1, 2].forEach(function (b) { if (hi[b].length) group(c, hi[b], colOf(b), lw, P); });
    if (form > 0.95) { // velocity streamlines: short tapered strokes advected along the branches
      c.lineCap = "round";
      s.streams.forEach(function (q) {
        q.u += dt * q.sp; if (q.u > 1) q.u -= 1;
        var path = q.u < 0.3 ? STEM : BR[q.b].p, uu = q.u < 0.3 ? q.u / 0.3 : (q.u - 0.3) / 0.7, a = along(path, uu), bb = along(path, Math.max(0, uu - 0.06));
        var fade = Math.sin(clamp(uu, 0, 1) * Math.PI);
        c.strokeStyle = rgba(P.wire, 0.55 * fade); c.lineWidth = big ? 2 : 1.4; c.beginPath(); c.moveTo(X(bb[0]), Y(bb[1])); c.lineTo(X(a[0]), Y(a[1])); c.stroke();
        var ang = Math.atan2(Y(a[1]) - Y(bb[1]), X(a[0]) - X(bb[0])), hx = X(a[0]), hy = Y(a[1]), hs = big ? 5 : 3.5;
        c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - hs * Math.cos(ang - 0.5), hy - hs * Math.sin(ang - 0.5)); c.moveTo(hx, hy); c.lineTo(hx - hs * Math.cos(ang + 0.5), hy - hs * Math.sin(ang + 0.5)); c.stroke();
      });
    }
    if (H > 110) {
      txt(c, "HSC", X(0.05), Y(0.55) - 10, big ? 11 : 9, P.text, "left", 700);
      BR.forEach(function (b) { var e = b.p[b.p.length - 1]; txt(c, b.n, X(e[0]), Y(e[1]) + (e[1] > 0.5 ? 16 : -10), big ? 11 : 9, P.text, "right", 700); });
    }
    if (lasso) {
      c.setLineDash([4, 4]); c.strokeStyle = rgb(P.gold); c.lineWidth = 1.5; c.beginPath(); c.arc(lasso[0], lasso[1], rad, 0, TAU); c.stroke(); c.setLineDash([]);
      var best = count.indexOf(Math.max.apply(null, count)) - 1, tot = count.reduce(function (a, b) { return a + b; }, 0);
      if (tot) {
        var genes = best < 0 ? ["CD34", "KIT", "PROM1"] : BR[best].g, bx = clamp(lasso[0] + rad + 8, 4, W - 112), by = clamp(lasso[1] - 30, 4, H - 64);
        c.fillStyle = rgba(P.bg, 0.92); c.fillRect(bx, by, 108, 58); c.strokeStyle = rgba(P.wire, 0.4); c.lineWidth = 1; c.strokeRect(bx, by, 108, 58);
        txt(c, (best < 0 ? "HSC" : BR[best].n) + " · " + tot + " cells", bx + 6, by + 12, 9, P.text, "left", 700);
        genes.forEach(function (g, i) { var v = 0.9 - i * 0.22 + Math.sin(t * 2 + i) * 0.04; txt(c, g, bx + 6, by + 26 + i * 12, 8.5, P.muted); c.fillStyle = rgb(colOf(best)); c.fillRect(bx + 44, by + 19 + i * 12, 58 * v, 7); });
      }
    }
    if (s.it < 2.6 && big) txt(c, "cells settling into a trajectory…", 12, top - 10, 11, P.muted);
  }

  // central dogma story, Goodsell style. Hover drives RNA polymerase along the DNA.
  function dogma(s, c, W, H, t, dt, P) {
    var lw = Math.max(0.8, H / 300), cy = H * 0.66, x0 = W * 0.04, x1 = W * 0.44, sc = Math.min(W / 160, H / 72);
    if (!s.d) s.d = { pol: x0, m: null, travel: [], pep: [], tr: null };
    var d = s.d, target = s.hover && s.mx > x0 && s.mx < x1 + 30 ? clamp(s.mx, x0, x1) : null;
    var prev = d.pol; d.pol = target != null ? d.pol + (target - d.pol) * Math.min(1, dt * 6) : d.pol + dt * (s.it < 3 ? 70 : 34);
    // DNA
    var pts1 = [], pts2 = [], rungs = [];
    for (var x = x0; x <= x1; x += sc * 2.2) {
      var bub = Math.exp(-Math.pow((x - d.pol) / (sc * 6), 2)), a = x * 0.09 + t * 1.2;
      var y1 = cy - Math.sin(a) * sc * 3 - bub * sc * 3, y2 = cy + Math.sin(a) * sc * 3 + bub * sc * 3;
      pts1.push([x, y1, sc * 1.1]); pts2.push([x, y2, sc * 1.1]); rungs.push([x, y1, y2, bub]);
    }
    c.lineCap = "round"; rungs.forEach(function (r) { if (r[3] > 0.5) return; c.lineWidth = sc * 0.9; c.strokeStyle = rgb(P.teal); c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(r[0], r[2]); c.stroke(); });
    group(c, pts1, P.orange, lw, P); group(c, pts2, P.sand, lw, P);
    // polymerase + growing mRNA
    if (d.pol > x1) { if (d.m) d.travel.push({ b: d.m.slice(), u: 0 }); d.m = null; d.pol = x0 - 30; }
    if (d.pol > x0) { if (!d.m) d.m = []; if (d.pol - prev > 0 && (!d.m.lastX || d.pol - d.m.lastX > sc * 2.4)) { d.m.lastX = d.pol; d.m.unshift([d.pol, cy - sc * 7]); } }
    if (d.m) { d.m.forEach(function (p, i) { if (i) { p[1] -= dt * 6; p[0] += Math.sin(t * 2 + i) * 0.15; } }); group(c, d.m.map(function (p) { return [p[0], p[1], sc * 1.05]; }), P.green, lw, P); }
    if (d.pol > x0 - 10) blobAt(c, 3, 11, Math.max(x0, d.pol), cy - sc * 1, sc * 5.5, P.lav, lw, P, 1, 1.1, 0.9);
    // ribosome
    var rx = W * 0.68, ry = cy - sc * 4;
    d.travel.forEach(function (m) {
      m.u += dt * 0.5; var head = [rx - sc * 4, ry + sc * 2], k = Math.min(1, m.u);
      m.b.forEach(function (p, i) { var tx = head[0] - i * sc * 2.2, ty = head[1] + Math.sin(i + t * 2) * sc * 0.6; p[0] += (tx - p[0]) * k * 0.08; p[1] += (ty - p[1]) * k * 0.08; });
      if (m.u > 1.6 && m.b.length) { if (!d.tr || d.tr.done) d.tr = { n: 0, born: t, done: false }; m.cool = (m.cool || 0) + dt; if (m.cool > 0.22) { m.cool = 0; m.b.pop(); d.tr.n++; } }
      group(c, m.b.map(function (p) { return [p[0], p[1], sc * 1.05]; }), P.green, lw, P);
    });
    d.travel = d.travel.filter(function (m) { if (!m.b.length && d.tr) { d.pep.push({ n: d.tr.n, born: t }); d.tr.done = true; } return m.b.length; });
    blobAt(c, 5, 16, rx, ry + sc * 2, sc * 7.5, P.sand, lw, P, 1, 1.2, 0.8);
    blobAt(c, 9, 11, rx + sc, ry - sc * 6, sc * 5, P.loop, lw, P, 1, 1.1, 0.8);
    function peptide(n, cx, cy2, fold, alpha) { var p = []; for (var i = 0; i < n; i++) { var a = i * 1.75, lx = cx + i * sc * 2.2, ly = cy2; p.push([lx + ((cx + sc * 6 + Math.cos(a) * sc * 3 + i * sc * 0.5) - lx) * fold, ly + ((cy2 - sc * 2 + Math.sin(a) * sc * 2.2 - i * sc * 0.3) - ly) * fold, sc * 1.25]); } group(c, p, P.pink, lw, P, alpha); }
    if (d.tr && !d.tr.done) peptide(d.tr.n, rx + sc * 7, ry - sc * 9, 0.3, 1);
    d.pep = d.pep.filter(function (p) { var age = t - p.born; peptide(p.n, rx + sc * 7 + age * sc * 3, ry - sc * 9 - age * sc * 1.2, ease(age / 1.6), clamp(1 - (age - 4) / 1.2, 0, 1)); return age < 5.2; });
    if (H > 140) {
      txt(c, "DNA", x0, cy + sc * 7 + 10, 10, P.muted); if (d.pol > x0) txt(c, "RNA pol", Math.max(x0, d.pol), cy - sc * 7.5, 9, P.muted, "center");
      txt(c, "mRNA", W * 0.52, ry - sc * 6, 10, P.muted, "center"); txt(c, "ribosome", rx, ry + sc * 9 + 12, 10, P.muted, "center");
      if (s.hover) txt(c, "you're driving transcription", 10, H - 8, 10, rgb(P.gold), "left", 700);
    }
  }

  // ====================== ROUND 5: hero tabs ======================
  function baseCol(b, P) { var L = light(); return { A: L ? [46, 150, 80] : [84, 200, 120], C: L ? [52, 104, 210] : [96, 150, 255], G: L ? [214, 130, 10] : [250, 170, 50], T: L ? [210, 50, 60] : [250, 90, 100] }[b]; }
  function tile(c, x, y, w, h, col, letter, alpha, P) {
    c.globalAlpha = alpha == null ? 1 : alpha; c.fillStyle = rgb(col); c.beginPath(); if (w > 1 && h > 0) { c.roundRect(x + 0.5, y, w - 1, h, Math.min(3, w / 4)); c.fill(); }
    if (letter && w >= 9) { var fz = Math.round(Math.min(11, w * 0.62) * 2) / 2; txt(c, letter, x + w / 2, y + h / 2 + fz * 0.36, fz, "rgba(255,255,255,.95)", "center", 800, "ui-monospace, Consolas, monospace"); }
    c.globalAlpha = 1;
  }
  function ideogram(c, P, x0, wd, y, band, z, label) {
    var ih = 10; c.fillStyle = rgb(P.loop); c.beginPath(); c.roundRect(x0, y, wd, ih, 5); c.fill();
    for (var b = 0; b < 26; b++) if (b % 2) { c.fillStyle = rgba(P.wire, (b % 5) * 0.07 + 0.1); c.fillRect(x0 + b / 26 * wd, y, wd / 26, ih); }
    c.fillStyle = rgba(P.wire, 0.35); c.beginPath(); c.arc(x0 + wd * 0.38, y + ih / 2, 3, 0, TAU); c.fill();
    c.strokeStyle = rgb(P.line); c.lineWidth = 1; c.beginPath(); c.roundRect(x0, y, wd, ih, 5); c.stroke();
    txt(c, label, x0, y - 5, 9, P.muted, "left", 700);
    var bw = wd * (0.5 - 0.48 * z) + 5, bx = x0 + band * wd; c.strokeStyle = rgb(P.gold); c.lineWidth = 1.6; c.strokeRect(bx - bw / 2, y - 3, bw, ih + 6);
    return [bx - bw / 2, bx + bw / 2, y + ih + 3];
  }
  function wedge(c, P, a0, a1, ay, b0, b1, by, k) { if (k <= 0) return; c.fillStyle = rgba(P.gold, 0.09 * k); c.beginPath(); c.moveTo(a0, ay); c.lineTo(a1, ay); c.lineTo(b1, by); c.lineTo(b0, by); c.fill(); }
  function geneModel(c, P, x0, wd, gy, exons, hiEx) {
    c.strokeStyle = rgb(P.wire); c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, gy); c.lineTo(x0 + wd, gy); c.stroke(); c.globalAlpha = 1;
    exons.forEach(function (e, i) { var ex = x0 + e[0] * wd; c.fillStyle = rgb(i === hiEx ? P.gold : P.blue); c.fillRect(ex, gy - 6, e[1] * wd, 12); c.strokeStyle = rgb(P.line); c.lineWidth = 1; c.strokeRect(ex, gy - 6, e[1] * wd, 12); });
  }

  // Draft I: a realistic blood smear, a symmetric network, activation maps as heatmaps, Grad-CAM on the input.
  function viridis(v) { v = clamp(v, 0, 1); var S = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]], f = v * 4, i = Math.min(3, Math.floor(f)); return mix(S[i], S[i + 1], f - i); }
  function smear() {
    var N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; var g = cv.getContext("2d", { willReadFrequently: true }), r = rng(907);
    g.fillStyle = "rgb(242,226,224)"; g.fillRect(0, 0, N, N);
    var cells = [{ k: "blast", x: 52, y: 56, r: 19 }, { k: "lymph", x: 101, y: 98, r: 11 }, { k: "neutro", x: 98, y: 24, r: 13 }];
    function free(x, y, rr) { return cells.every(function (q) { return Math.hypot(q.x - x, q.y - y) > q.r + rr - 3; }); }
    for (var n = 0, tries = 0; n < 34 && tries < 900; tries++) { var x = r() * N, y = r() * N, rr = 7 + r() * 2.2; if (!free(x, y, rr)) continue; n++;
      var grd = g.createRadialGradient(x, y, rr * 0.15, x, y, rr); grd.addColorStop(0, "rgb(240,196,198)"); grd.addColorStop(0.45, "rgb(232,160,168)"); grd.addColorStop(0.9, "rgb(206,112,128)"); grd.addColorStop(1, "rgba(190,100,116,0.0)");
      g.fillStyle = grd; g.beginPath(); g.ellipse(x, y, rr, rr * (0.88 + r() * 0.12), r() * TAU, 0, TAU); g.fill(); }
    function nucleus(x, y, rr, dark, lobes) { var pts = lobes || [[x, y, rr]]; pts.forEach(function (p) { var gr = g.createRadialGradient(p[0] - p[2] * 0.3, p[1] - p[2] * 0.3, 1, p[0], p[1], p[2]); gr.addColorStop(0, dark ? "rgb(92,46,130)" : "rgb(132,84,170)"); gr.addColorStop(1, dark ? "rgb(58,26,92)" : "rgb(96,52,140)"); g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); });
      for (var q = 0; q < rr * rr * 1.4; q++) { var a = r() * TAU, d = Math.sqrt(r()) * rr * 0.92; g.fillStyle = "rgba(40,10,70," + (0.08 + r() * 0.14).toFixed(2) + ")"; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1); } }
    var b = cells[0]; g.fillStyle = "rgb(184,170,222)"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); nucleus(b.x + 1, b.y, b.r * 0.84, false);
    [[b.x - 4, b.y - 3, 2.6], [b.x + 5, b.y + 4, 2.1]].forEach(function (p) { g.fillStyle = "rgba(190,160,220,.7)"; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); });
    var l = cells[1]; g.fillStyle = "rgb(170,186,232)"; g.beginPath(); g.arc(l.x, l.y, l.r, 0, TAU); g.fill(); nucleus(l.x - 1, l.y, l.r * 0.8, true);
    var ne = cells[2]; g.fillStyle = "rgb(226,200,220)"; g.beginPath(); g.arc(ne.x, ne.y, ne.r, 0, TAU); g.fill();
    for (var q2 = 0; q2 < 120; q2++) { var a2 = r() * TAU, d2 = Math.sqrt(r()) * ne.r; g.fillStyle = "rgba(200,140,180,.5)"; g.fillRect(ne.x + Math.cos(a2) * d2, ne.y + Math.sin(a2) * d2, 1, 1); }
    nucleus(ne.x, ne.y, 4, true, [[ne.x - 5, ne.y - 2, 3.8], [ne.x + 1, ne.y + 3, 3.6], [ne.x + 6, ne.y - 2, 3.4]]);
    var im = g.getImageData(0, 0, N, N), d = im.data; for (var k = 0; k < d.length; k += 4) { var nz = (r() - 0.5) * 14; d[k] += nz; d[k + 1] += nz; d[k + 2] += nz; } g.putImageData(im, 0, 0);
    var out = document.createElement("canvas"); out.width = out.height = N; var o = out.getContext("2d", CPU); o.filter = "blur(0.7px)"; o.drawImage(cv, 0, 0); o.filter = "none";
    var vg = o.createRadialGradient(N / 2, N / 2, N * 0.35, N / 2, N / 2, N * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(60,40,50,.28)"); o.fillStyle = vg; o.fillRect(0, 0, N, N);
    return { cv: out, cells: cells };
  }
  function cnn2Setup(s) {
    if (s.c2) return; var sm = smear(), N = 16, src = document.createElement("canvas"); src.width = src.height = N; var g = src.getContext("2d", { willReadFrequently: true }); g.drawImage(sm.cv, 0, 0, N, N);
    var d = g.getImageData(0, 0, N, N).data, R = [], Gc = [], B = []; for (var i = 0; i < N * N; i++) { R.push(d[i * 4] / 255); Gc.push(d[i * 4 + 1] / 255); B.push(d[i * 4 + 2] / 255); }
    var at = function (A, x, y) { return A[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)]; }, lum = R.map(function (v, i) { return (v + Gc[i] + B[i]) / 3; });
    var f1 = [function (x, y) { return (at(B, x, y) - at(Gc, x, y)) * 3.2; },                                            // nuclear stain (purple)
              function (x, y) { return Math.abs(at(lum, x + 1, y) - at(lum, x - 1, y)) * 3.4; },                           // vertical edges
              function (x, y) { return Math.abs(at(lum, x, y + 1) - at(lum, x, y - 1)) * 3.4; },                           // horizontal edges
              function (x, y) { return (at(R, x, y) - at(B, x, y)) * 2.6; }].map(function (fn) { var m = new Float32Array(N * N); for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) m[y * N + x] = clamp(fn(x, y), 0, 1); return m; });
    var pool = function (m) { var o = new Float32Array(64); for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) o[y * 8 + x] = Math.max(m[(2 * y) * N + 2 * x], m[(2 * y) * N + 2 * x + 1], m[(2 * y + 1) * N + 2 * x], m[(2 * y + 1) * N + 2 * x + 1]); return o; };
    var p = f1.map(pool), f2 = [function (i) { return p[0][i] * 1.3; }, function (i) { return (p[1][i] + p[2][i]) * 0.8; }, function (i) { return p[0][i] * (p[1][i] + p[2][i]) * 2.2; }, function (i) { return p[3][i] - p[0][i] * 0.8; }]
      .map(function (fn) { var m = new Float32Array(64); for (var i = 0; i < 64; i++) m[i] = clamp(fn(i), 0, 1); return m; });
    function heat(m, n) { var h = document.createElement("canvas"); h.width = h.height = n; var x = h.getContext("2d", CPU), im = x.createImageData(n, n); for (var i = 0; i < n * n; i++) { var col = viridis(m[i]); im.data[i * 4] = col[0]; im.data[i * 4 + 1] = col[1]; im.data[i * 4 + 2] = col[2]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return h; }
    var cam = new Float32Array(64), bc = sm.cells[0]; for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { var dx = (x + 0.5) * 16 - bc.x, dy = (y + 0.5) * 16 - bc.y; cam[y * 8 + x] = clamp(Math.exp(-(dx * dx + dy * dy) / (2 * 16 * 16)) * 1.1 * (0.6 + p[0][y * 8 + x] * 0.6), 0, 1); }
    var camC = document.createElement("canvas"); camC.width = camC.height = 8; var cx = camC.getContext("2d", CPU), ci = cx.createImageData(8, 8);
    for (var j = 0; j < 64; j++) { var v = cam[j], col = mix([60, 20, 120], [255, 200, 40], v); ci.data[j * 4] = col[0]; ci.data[j * 4 + 1] = col[1]; ci.data[j * 4 + 2] = col[2]; ci.data[j * 4 + 3] = Math.round(255 * clamp(v * 1.2 - 0.15, 0, 1)); } cx.putImageData(ci, 0, 0);
    s.c2 = { img: sm.cv, f1: f1, f2: f2, h1: f1.map(function (m) { return heat(m, 16); }), h2: f2.map(function (m) { return heat(m, 8); }), cam: camC, dense: Array.from({ length: 8 }, function (_, i) { return 0.25 + 0.75 * Math.abs(Math.sin(i * 2.3 + 1)); }) };
    s.grad = Array.from({ length: 200 }, function (_, i) { return Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); }); s.loss = s.loss || []; s.iter = s.iter || 0;
  }
  function cnn2(s, c, W, H, t, dt, P) {
    if (H < 260) return cnn(s, c, W, H, t, dt, P);
    cnn2Setup(s); var C = s.c2, pad = 16, gut = 44, top = 92, bot = H - (H > 520 ? 226 : 104), cxm = gut + (W - gut - pad) / 2, avail = W - gut - pad, lw = 1;
    var T = 4.2; s.ph = (s.ph || 0) + dt * (s.it < 5 ? 2.2 : 1);
    if (s.ph >= T) { s.ph -= T; if (s.iter >= 40) { s.iter = 0; s.loss = []; s.val = []; } s.iter++; var e = s.iter, nz = Math.sin(e * 7.7) * 0.035;
      s.val = s.val || []; s.loss.push(1.5 * Math.exp(-e / 7) + 0.14 + nz); s.val.push(1.52 * Math.exp(-e / 8.5) + 0.24 + Math.sin(e * 3.1) * 0.03 + 0.0016 * Math.pow(Math.max(0, e - 22), 1.6)); }
    var ph = s.ph, fw = clamp(ph / 1.8, 0, 1), bw = clamp((ph - 1.8) / 1.6, 0, 1), up = clamp((ph - 3.4) / 0.8, 0, 1);
    var reveal = function (k) { return clamp(fw * 4.4 - k + 0.6, 0, 1); }, grad = function (k) { return bw > 0 ? clamp(bw * 4.4 - (4 - k) + 0.6, 0, 1) * (1 - up) : 0; };
    // five rows on one axis, equal gaps
    var S = Math.min(avail * 0.5, (bot - top) * 0.3), m1 = Math.min((avail - 3 * 10) / 4, S * 0.52), m2 = m1 * 0.62, rowsH = [S, m1, m2, 12, 12], gapY = (bot - top - rowsH.reduce(function (a, b) { return a + b; }, 0)) / 4, ys = []; var yy = top;
    rowsH.forEach(function (h) { ys.push(yy); yy += h + gapY; });
    var ix = cxm - S / 2, iy = ys[0], row = function (n, sz, gap) { var w = n * sz + (n - 1) * gap, x0 = cxm - w / 2; return Array.from({ length: n }, function (_, i) { return x0 + i * (sz + gap); }); };
    var r1 = row(4, m1, 10), r2 = row(4, m2, 10 + (m1 - m2)), dn = row(8, 10, (Math.min(avail, 4 * m1 + 30) - 80) / 7), on = row(3, Math.min(48, avail / 3.6), 10);
    function link(ax, ay, bx, by, k, gi) { var r = reveal(k), g = grad(k), gw = s.grad[gi % 200];
      c.lineWidth = 1; c.strokeStyle = rgba(P.wire, 0.1); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      if (r > 0) { c.strokeStyle = rgba(P.tealD, 0.15 + 0.4 * r * (1 - g)); c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * r, ay + (by - ay) * r); c.stroke(); }
      if (g > 0) { c.lineWidth = 0.6 + gw * 2.2 * g; c.strokeStyle = rgba(P.pinkD, 0.2 + 0.55 * gw * g); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (ax - bx) * g, by + (ay - by) * g); c.stroke(); } }
    r1.forEach(function (x, i) { link(cxm, iy + S, x + m1 / 2, ys[1], 1, i * 7); });
    r1.forEach(function (x, i) { r2.forEach(function (x2, j) { link(x + m1 / 2, ys[1] + m1, x2 + m2 / 2, ys[2], 2, 17 + i * 5 + j * 3); }); });
    r2.forEach(function (x, i) { dn.forEach(function (x2, j) { link(x + m2 / 2, ys[2] + m2, x2 + 5, ys[3], 3, 61 + i * 7 + j * 3); }); });
    dn.forEach(function (x, i) { on.forEach(function (x2, j) { link(x + 5, ys[3] + 12, x2 + (on[1] - on[0] - 10) / 2, ys[4], 4, 113 + i * 3 + j * 5); }); });
    c.imageSmoothingEnabled = true; c.save(); c.beginPath(); c.roundRect(ix, iy, S, S, 6); c.clip(); c.drawImage(C.img, ix, iy, S, S);
    var camA = ph > 1.6 ? Math.min(1, (ph - 1.6) / 0.5) * (1 - up * 0.3) : 0; if (camA > 0 && s.iter > 1) { c.globalAlpha = camA * 0.7; c.drawImage(C.cam, ix, iy, S, S); c.globalAlpha = 1; }
    c.restore(); c.strokeStyle = rgb(P.line); c.lineWidth = 1.2; c.beginPath(); c.roundRect(ix, iy, S, S, 6); c.stroke();
    function map(x, y, sz, h, k, gi) { var r = reveal(k), g = grad(k); c.save(); c.beginPath(); c.roundRect(x, y, sz, sz, 3); c.clip();
      c.fillStyle = rgb(viridis(0)); c.fillRect(x, y, sz, sz); c.globalAlpha = r; c.drawImage(h, x, y, sz, sz); c.globalAlpha = 1;
      if (g > 0) { c.fillStyle = rgba(P.pinkD, 0.45 * g * (0.4 + s.grad[gi % 200] * 0.6)); c.fillRect(x, y, sz, sz); } c.restore();
      c.strokeStyle = rgb(P.line); c.lineWidth = 1; c.beginPath(); c.roundRect(x, y, sz, sz, 3); c.stroke(); }
    r1.forEach(function (x, i) { map(x, ys[1], m1, C.h1[i], 1, i * 31); });
    r2.forEach(function (x, i) { map(x, ys[2], m2, C.h2[i], 2, i * 13 + 5); });
    dn.forEach(function (x, i) { var v = C.dense[i] * reveal(3), g = grad(3) * s.grad[i * 9 % 200]; ball(c, x + 5, ys[3] + 6, 5.5, mix(mix(P.bg, P.tealD, v), P.pinkD, g * 0.8), lw, P); });
    var pc = s.loss.length ? clamp(Math.exp(-s.loss[s.loss.length - 1] * 1.4), 0.3, 0.95) : 0.3, probs = [pc, (1 - pc) * 0.6, (1 - pc) * 0.4], names = ["blast", "lymph", "neutro"], ow = on[1] - on[0] - 10;
    on.forEach(function (x, i) { var v = probs[i] * reveal(4); c.fillStyle = rgba(P.wire, 0.14); c.beginPath(); c.roundRect(x, ys[4], ow, 10, 5); c.fill();
      c.fillStyle = rgb(i === 0 ? P.tealD : P.loop); c.beginPath(); c.roundRect(x, ys[4], Math.max(4, ow * v), 10, 5); c.fill(); txt(c, names[i], x + ow / 2, ys[4] + 24, 9, i === 0 ? P.text : P.muted, "center", i === 0 ? 700 : 600); });
    ["input", "conv 1", "conv 2", "dense", "output"].forEach(function (n, i) { txt(c, n, pad, ys[i] + rowsH[i] / 2 + 3, 9, P.muted); });
    if (s.hover && s.mx > ix && s.mx < ix + S && s.my > iy && s.my < iy + S) {
      var gx = Math.floor((s.mx - ix) / S * 16), gyy = Math.floor((s.my - iy) / S * 16), cell = S / 16; c.strokeStyle = rgb(P.gold); c.lineWidth = 2; c.strokeRect(ix + (gx - 1) * cell, iy + (gyy - 1) * cell, cell * 3, cell * 3);
      r1.forEach(function (x) { var cs = m1 / 16; c.strokeRect(x + gx * cs, ys[1] + gyy * cs, cs, cs); }); r2.forEach(function (x) { var cs = m2 / 8; c.strokeRect(x + (gx >> 1) * cs, ys[2] + (gyy >> 1) * cs, cs, cs); }); }
    // header: what is happening (colour = phase) and the loss, side by side on one baseline
    var label = ph < 1.8 ? "forward" : ph < 3.4 ? "backprop" : "update", lc = ph < 1.8 ? P.tealD : ph < 3.4 ? P.pinkD : P.gold, hy = 70;
    c.fillStyle = rgb(lc); c.beginPath(); c.arc(pad + 4, hy - 4, 4, 0, TAU); c.fill(); txt(c, label, pad + 13, hy, 11, rgb(lc), "left", 700);
    txt(c, "epoch " + s.iter + " / 40", W - pad, hy, 10, P.muted, "right", 600);
    if (H > 520) lossPlot(s, c, W, H, P, ph / T, lc);
  }
  // train and validation loss: hairline grid, area under the training curve, labels at the line ends instead of a legend
  function lossPlot(s, c, W, H, P, f, lc) {
    var pad = 16, xL = pad + 26, xR = W - pad - 4, yT = H - 184, yB = H - 114, N = 40, ymax = 1.8, Lr = s.loss, Vr = s.val || [];
    var X = function (e) { return xL + (e / N) * (xR - xL); }, Y = function (v) { return yB - clamp(v / ymax, 0, 1) * (yB - yT); };
    txt(c, "Loss", pad, yT - 14, 10.5, P.text, "left", 800); txt(c, "cross-entropy · lower is better", pad + 32, yT - 14, 9, P.muted, "left", 500);
    c.lineWidth = 1; [0, 0.5, 1, 1.5].forEach(function (v) { var y = Math.round(Y(v)) + 0.5; c.strokeStyle = rgba(P.wire, v ? 0.09 : 0.22); c.beginPath(); c.moveTo(xL, y); c.lineTo(xR, y); c.stroke(); txt(c, v.toFixed(1), xL - 6, y + 3, 8.5, P.muted, "right", 500); });
    [0, 10, 20, 30, 40].forEach(function (e) { txt(c, String(e), X(e), yB + 12, 8.5, P.muted, "center", 500); }); txt(c, "epoch", xR, yB + 24, 8.5, P.muted, "right", 600);
    function pts(A) { var o = A.map(function (v, i) { return [X(i + 1), Y(v)]; }); if (o.length > 1 && f < 1) { var a = o[o.length - 2], b = o[o.length - 1], k = clamp(f * 1.6, 0, 1); o[o.length - 1] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; } return o; }
    function curve(o) { c.moveTo(o[0][0], o[0][1]); for (var i = 1; i < o.length - 1; i++) { var mx = (o[i][0] + o[i + 1][0]) / 2, my = (o[i][1] + o[i + 1][1]) / 2; c.quadraticCurveTo(o[i][0], o[i][1], mx, my); } var l = o[o.length - 1]; c.lineTo(l[0], l[1]); }
    var tp = pts(Lr), vp = pts(Vr);
    if (tp.length > 1) { var gr = c.createLinearGradient(0, yT, 0, yB); gr.addColorStop(0, rgba(P.tealD, 0.28)); gr.addColorStop(1, rgba(P.tealD, 0));
      c.beginPath(); curve(tp); c.lineTo(tp[tp.length - 1][0], yB); c.lineTo(tp[0][0], yB); c.closePath(); c.fillStyle = gr; c.fill();
      c.beginPath(); curve(tp); c.strokeStyle = rgb(P.tealD); c.lineWidth = 1.8; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); }
    if (vp.length > 1) { c.beginPath(); curve(vp); c.strokeStyle = rgb(P.pinkD); c.lineWidth = 1.5; c.stroke();
      var bi = 0; Vr.forEach(function (v, i) { if (v < Vr[bi]) bi = i; });
      if (bi < Vr.length - 3) { var bx = X(bi + 1), by = Y(Vr[bi]); c.strokeStyle = rgb(P.pinkD); c.lineWidth = 1.2; c.beginPath(); c.arc(bx, by, 3.2, 0, TAU); c.stroke(); txt(c, "best val", bx, by + 14, 8.5, rgb(P.pinkD), "center", 700); } }
    [[tp, Lr, P.tealD, "train", 13], [vp, Vr, P.pinkD, "val", -9]].forEach(function (S) { if (S[0].length < 2) return; var l = S[0][S[0].length - 1], v = S[1][S[1].length - 1];
      var right = l[0] < xR - 70; txt(c, S[3] + " " + v.toFixed(2), right ? l[0] + 8 : l[0] - 8, l[1] + S[4], 9, rgb(S[2]), right ? "left" : "right", 700); });
    if (tp.length) { var p = tp[tp.length - 1], pu = 0.5 + 0.5 * Math.sin(performance.now() / 260); c.fillStyle = rgba(lc, 0.25 * pu); c.beginPath(); c.arc(p[0], p[1], 6 + pu * 2, 0, TAU); c.fill(); c.fillStyle = rgb(lc); c.beginPath(); c.arc(p[0], p[1], 3, 0, TAU); c.fill(); }
  }

  var ANIMS = { dna: dna, cnn: cnn, cells: cells, dogma: dogma, cnn2: cnn2 };

  function mount(cv, kind) {
    var A = ANIMS[kind] || (window.MosaicCardsExtra && window.MosaicCardsExtra[kind]); if (!A) return;
    var ctx = cv.getContext("2d", CPU), s = { mx: -1, my: -1, hover: false, it: 0, introT: -20, press: 0 }, W = 0, H = 0, on = false, id = 0, last = 0, t0 = performance.now(), awayAt = 0;
    var host = cv.closest(".bt, .theme-project-card, .hm-panel, .theme-block, section") || cv;
    // phones get 20 fps instead of 30: the scenes read the same and cost a third less
    var gap = matchMedia("(max-width: 700px)").matches ? 47 : 31;
    var tx = -1, ty = -1, inside = false, linger = 0, down = false, vx = 0, vy = 0, rip = [];
    function fit() { var r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.max(1, Math.round(W * d)); cv.height = Math.max(1, Math.round(H * d)); ctx.setTransform(d, 0, 0, d, 0, 0); }
    // the pointer arrives on a stiff spring (weighted, but it keeps up at 30 fps); a touch keeps the scene "hovered" briefly so phones get the same reactions
    function follow(dt) {
      var active = inside || performance.now() < linger;
      if (!active) { s.hover = false; } else if (!s.hover) { s.hover = true; s.mx = tx; s.my = ty; vx = vy = 0; }
      else { var w = 40, n = Math.ceil(dt / 0.008), h = dt / n; for (var i = 0; i < n; i++) { vx += (w * w * (tx - s.mx) - 2 * w * vx) * h; vy += (w * w * (ty - s.my) - 2 * w * vy) * h; s.mx += vx * h; s.my += vy * h; } }
      s.press += ((down ? 1 : 0) - s.press) * Math.min(1, dt * (down ? 20 : 8));
    }
    function ripples(now, P) {
      rip = rip.filter(function (r) { var a = (now - r.t) / 480; if (a >= 1) return false; var e = 1 - Math.pow(1 - a, 3);
        ctx.strokeStyle = rgba(P.gold, 0.4 * (1 - a)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(r.x, r.y, 4 + e * 22, 0, TAU); ctx.stroke(); return true; });
    }
    function draw(now, dt) { window.mosaicCanvasNow = cv; var t = (now - t0) / 1000, P = pal(); s.it = t - s.introT; if (!W) fit(); follow(dt); ctx.clearRect(0, 0, W, H); A(s, ctx, W, H, t, dt, P); ripples(now, P); }
    function frame(now) { id = 0; if (!on) return; if (now - last > gap) { var dt = Math.min(0.1, (now - (last || now)) / 1000) || 0.03; last = now; draw(now, dt); } id = raf(frame); }
    // the canvas box is measured once per hover (and again after a scroll), never between another script's style writes
    var box = null, boxGen = -1;
    function at(e) { if (!box || boxGen !== scrollGen) { box = cv.getBoundingClientRect(); boxGen = scrollGen; } var r = box; tx = e.clientX - r.left; ty = e.clientY - r.top; return tx >= 0 && tx <= r.width && ty >= -20 && ty <= r.height + 20; }
    host.addEventListener("pointermove", function (e) { inside = at(e); if (e.pointerType !== "mouse") linger = performance.now() + 2500; });
    host.addEventListener("pointerenter", function () { box = null; });
    host.addEventListener("pointerleave", function () { inside = false; });
    host.addEventListener("pointerdown", function (e) { var hit = at(e); down = true; if (e.pointerType !== "mouse") { inside = hit; linger = performance.now() + 2500; }
      if (hit && ty >= 0 && ty <= H) { s.taps = (s.taps || 0) + 1; s.tapX = tx; s.tapY = ty; }
      if (hit && ty >= 0 && ty <= H && !s.noRipple) rip.push({ x: tx, y: ty, t: performance.now() }); });
    addEventListener("pointerup", function (e) { down = false; if (e.pointerType !== "mouse") { inside = false; linger = performance.now() + 2500; } });
    addEventListener("pointercancel", function () { down = false; });
    fit(); new ResizeObserver(function () { fit(); }).observe(cv);
    if (reduced()) { s.introT = -20; draw(performance.now() + 20000, 0.03); return; }
    draw(performance.now(), 0.03);
    new IntersectionObserver(function (es) { es.forEach(function (e) {
      var now = performance.now();
      if (e.isIntersecting) { on = true; if (!id) id = raf(frame); }
      else { on = false; awayAt = now; }
    }); }, { rootMargin: "25% 0px" }).observe(cv);
  }
  window.MosaicCards = { mount: mount, pal: pal, lib: { measure: measure, rgb: rgb, rgba: rgba, mix: mix, clamp: clamp, ease: ease, rng: rng, ball: ball, txt: txt, group: group, blobAt: blobAt, lipids: lipids, along: along, tile: tile, ideogram: ideogram, wedge: wedge, geneModel: geneModel, baseCol: baseCol, light: light } };
})();
