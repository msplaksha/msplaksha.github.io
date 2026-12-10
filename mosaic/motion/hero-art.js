/* MOSAIC hero copy-card art, anchored in the card's bottom-right corner and fading toward the text. The site uses 'dendrite'; solar, contour, phyllo and moire are kept as alternatives. ~12 fps, paused off-screen, still on phones and under reduced motion. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var raf = function (cb) { return window.MosaicCanvasRuntime ? window.MosaicCanvasRuntime.raf(cb) : requestAnimationFrame(cb); };
  function isLight() { return document.documentElement.getAttribute("data-theme") === "light"; }
  function hex(v, f) { var h = (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || f).replace("#", ""); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join(""); var n = parseInt(h.slice(0, 6), 16); return isNaN(n) ? [123, 97, 255] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  // value noise + fractal sum
  var PERM = (function () { var p = [], s = 17; for (var i = 0; i < 256; i++) p.push(i); for (var j = 255; j > 0; j--) { s = (s * 16807) % 2147483647; var k = s % (j + 1), t = p[j]; p[j] = p[k]; p[k] = t; } return p.concat(p); })();
  function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var h = function (a, b) { return PERM[(PERM[a & 255] + b) & 255] / 255; }, a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, o) { var s = 0, a = 0.5, f = 1; for (var i = 0; i < (o || 4); i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

  var SEED = {};
  var ART = {
    solar: function (c, W, H, t, C) {
      var ax = W * 0.9, ay = H * 0.96, R = Math.min(W, H) * 1.05, L = C.light;
      var ink = L ? mix(C.a, [22, 20, 60], 0.55) : C.a, ink2 = L ? mix(C.b, [10, 50, 60], 0.5) : C.b;
      if (L) { var hg = c.createRadialGradient(ax, ay, 0, ax, ay, R * 0.32); hg.addColorStop(0, "rgba(255,170,80,.30)"); hg.addColorStop(0.4, "rgba(255,190,120,.10)"); hg.addColorStop(1, "rgba(255,210,160,0)"); c.fillStyle = hg; c.beginPath(); c.arc(ax, ay, R * 0.32, 0, TAU); c.fill(); }
      c.lineWidth = L ? 0.7 : 1; for (var k = 1; k <= 5; k++) { c.strokeStyle = rgba(ink, C.al * (L ? 0.55 : 0.35)); c.beginPath(); c.arc(ax, ay, R * k / 6, 0, TAU); c.stroke(); }
      var N = L ? 300 : 240; c.lineCap = "round";
      for (var i = 0; i < N; i++) { var th = Math.PI + (i / N) * Math.PI * 0.62 - 0.05, n = fbm(Math.cos(th) * 2.2 + t * 0.04, Math.sin(th) * 2.2 - t * 0.03, 5), Lr = R * (0.25 + 0.75 * Math.pow(n, 1.6) * 1.35), r0 = (L ? 34 : 26) + n * 24;
        c.strokeStyle = rgba(mix(ink, ink2, i / N), C.al * (L ? 0.9 + n * 1.3 : 0.5 + n)); c.lineWidth = L ? (i % 6 === 0 ? 0.9 : 0.5) : (i % 6 === 0 ? 1.3 : 0.75);
        var cs = Math.cos(th), sn = Math.sin(th);
        if (L) { var rm = r0 + (Lr - r0) * 0.38; c.strokeStyle = "rgba(226,128,40," + (C.al * (1.1 + n * 1.4)).toFixed(3) + ")"; c.beginPath(); c.moveTo(ax + cs * r0, ay + sn * r0); c.lineTo(ax + cs * rm, ay + sn * rm); c.stroke();
          c.strokeStyle = rgba(mix(ink, ink2, i / N), C.al * (0.9 + n * 1.3)); c.beginPath(); c.moveTo(ax + cs * rm, ay + sn * rm); c.lineTo(ax + cs * Lr, ay + sn * Lr); c.stroke(); }
        else { c.beginPath(); c.moveTo(ax + cs * r0, ay + sn * r0); c.lineTo(ax + cs * Lr, ay + sn * Lr); c.stroke(); } }
      if (false) { c.fillStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.arc(ax, ay, 26, 0, TAU); c.fill(); c.strokeStyle = rgba(ink, 0.45); c.lineWidth = 1; c.stroke();
        c.strokeStyle = "rgba(240,160,70,.55)"; c.lineWidth = 1.5; c.beginPath(); c.arc(ax, ay, 29, 0, TAU); c.stroke(); }
      if (!L) { var g = c.createRadialGradient(ax, ay, 0, ax, ay, 70); g.addColorStop(0, rgba(C.b, C.al * 1.4)); g.addColorStop(1, rgba(C.b, 0)); c.fillStyle = g; c.beginPath(); c.arc(ax, ay, 70, 0, TAU); c.fill(); }
      return [ax, ay, R];
    },
    contour: function (c, W, H, t, C) {
      var ax = W * 0.86, ay = H * 0.9, cs = 12, nx = Math.ceil(W / cs) + 1, ny = Math.ceil(H / cs) + 1, F = new Float32Array(nx * ny), R = Math.hypot(W, H) * 0.7;
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var x = i * cs, y = j * cs, d = Math.hypot(x - ax, y - ay) / R;
        F[j * nx + i] = fbm(x * 0.0045 + t * 0.03, y * 0.0045 - t * 0.02, 4) * 0.9 + d * 0.9 - Math.exp(-d * d * 18) * 0.35; }
      var LV = 14; c.lineWidth = 1;
      for (var l = 0; l < LV; l++) { var lv = 0.25 + l * 0.085; c.strokeStyle = rgba(mix(C.b, C.a, l / LV), C.al * (l % 4 === 0 ? 1.3 : 0.75)); c.lineWidth = l % 4 === 0 ? 1.25 : 0.8; c.beginPath();
        for (var jj = 0; jj < ny - 1; jj++) for (var ii = 0; ii < nx - 1; ii++) {
          var a = F[jj * nx + ii], b = F[jj * nx + ii + 1], cc = F[(jj + 1) * nx + ii + 1], dd = F[(jj + 1) * nx + ii], m = (a > lv) | ((b > lv) << 1) | ((cc > lv) << 2) | ((dd > lv) << 3);
          if (m === 0 || m === 15) continue; var x0 = ii * cs, y0 = jj * cs, p = [];
          if ((a > lv) !== (b > lv)) p.push([x0 + cs * (lv - a) / (b - a), y0]); if ((b > lv) !== (cc > lv)) p.push([x0 + cs, y0 + cs * (lv - b) / (cc - b)]);
          if ((dd > lv) !== (cc > lv)) p.push([x0 + cs * (lv - dd) / (cc - dd), y0 + cs]); if ((a > lv) !== (dd > lv)) p.push([x0, y0 + cs * (lv - a) / (dd - a)]);
          if (p.length >= 2) { c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); } if (p.length === 4) { c.moveTo(p[2][0], p[2][1]); c.lineTo(p[3][0], p[3][1]); } }
        c.stroke(); }
      return [ax, ay, R * 1.1];
    },
    phyllo: function (c, W, H, t, C) {
      var ax = W * 0.86, ay = H * 0.86, N = 1500, k = Math.min(W, H) * 0.0165, GA = Math.PI * (3 - Math.sqrt(5));
      for (var i = 1; i < N; i++) { var r = k * Math.sqrt(i), th = i * GA + t * 0.05, x = ax + Math.cos(th) * r, y = ay + Math.sin(th) * r; if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        var s = k * (0.16 + 0.26 * Math.sqrt(i / N)) * (0.8 + 0.2 * Math.sin(i * 0.05 - t * 0.6)); c.fillStyle = rgba(mix(C.b, C.a, i / N), C.al * 2.6); c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); }
      return [ax, ay, k * Math.sqrt(N) * 1.05];
    },
    dendrite: function (c, W, H, t, C) {
      var R = Math.min(W, H) * 1.1, MAXD = 10, P = [], tips = []; for (var q = 0; q <= MAXD; q++) P.push([]);
      // a branch's shape (bend, spread, forks) depends only on its seed, so it is worked out once; only the sway uses time
      function br(x, y, a, len, d, seed) { if (d > MAXD || len < 2.5) return;
        var K = SEED[seed] || (SEED[seed] = [vn(seed, 5.5) - 0.5, 0.26 + vn(seed, 3.1) * 0.3, vn(seed, 1.7), vn(seed, 2.3), vn(seed, 4.4) > 0.58, vn(seed, 6.6) > 0.68]);
        var wave = Math.sin(t * 0.55 - d * 0.6 + seed * 0.011) * 0.03 * d, a2 = a + (vn(seed * 0.37, t * 0.25) - 0.5) * 0.16 + wave,
          x2 = x + Math.cos(a2) * len, y2 = y + Math.sin(a2) * len, bend = K[0] * len * 0.28,
          cx = (x + x2) / 2 - Math.sin(a2) * bend, cy = (y + y2) / 2 + Math.cos(a2) * bend;
        P[d].push(x, y, cx, cy, x2, y2); if (d === MAXD && (seed & 3) === 0) tips.push(x2, y2);
        var spread = K[1], r1 = K[2], r2 = K[3];
        br(x2, y2, a2 - spread, len * (0.66 + r1 * 0.14), d + 1, seed * 2 + 1); br(x2, y2, a2 + spread * 0.9, len * (0.64 + r2 * 0.14), d + 1, seed * 2 + 2);
        if (d < 4 && K[4]) br(x2, y2, a2 + (r1 - 0.5) * 0.3, len * 0.5, d + 2, seed * 3 + 7);
        if (d > 1 && d < 6 && K[5]) { var mx = (x + x2) / 2, my = (y + y2) / 2; br(mx, my, a2 + (r2 > 0.5 ? 1 : -1) * (0.7 + r1 * 0.3), len * 0.34, d + 2, seed * 5 + 11); } }
      br(W * 0.93, H * 1.02, -Math.PI * 0.62, R * 0.23, 0, 1); br(W * 0.93 + 30, H * 1.02, -Math.PI * 0.5, R * 0.16, 1, 7); br(W * 1.01, H * 0.8, -Math.PI * 0.86, R * 0.12, 2, 13);
      c.lineCap = "round";
      for (var d = 0; d <= MAXD; d++) { var A = P[d]; if (!A.length) continue; c.strokeStyle = rgba(mix(C.a, C.b, d / MAXD), C.al * (1.7 - d * 0.1)); c.lineWidth = Math.max(0.5, 3.2 - d * 0.3); c.beginPath();
        for (var i = 0; i < A.length; i += 6) { c.moveTo(A[i], A[i + 1]); c.quadraticCurveTo(A[i + 2], A[i + 3], A[i + 4], A[i + 5]); } c.stroke(); }
      c.fillStyle = rgba(C.b, C.al * 1.4); c.beginPath(); for (var j = 0; j < tips.length; j += 2) { c.moveTo(tips[j] + 1.3, tips[j + 1]); c.arc(tips[j], tips[j + 1], 1.3, 0, TAU); } c.fill();
      return [W * 0.93, H * 1.02, R];
    },
    moire: function (c, W, H, t, C) {
      var ax = W * 0.9, ay = H * 0.95, R = Math.hypot(W, H) * 0.75, bx = ax - 22 + Math.cos(t * 0.15) * 14, by = ay - 10 + Math.sin(t * 0.11) * 10; c.lineWidth = 0.8;
      c.strokeStyle = rgba(C.a, C.al * 1.1); c.beginPath(); for (var r = 8; r < R; r += 7) { c.moveTo(ax + r, ay); c.arc(ax, ay, r, 0, TAU); } c.stroke();
      c.strokeStyle = rgba(C.b, C.al * 1.1); c.beginPath(); for (var r2 = 8; r2 < R; r2 += 7.4) { c.moveTo(bx + r2, by); c.arc(bx, by, r2, 0, TAU); } c.stroke();
      return [ax, ay, R * 0.95];
    }
  };

  window.HeroArt = { mount: function (cv, kind) {
    var draw = ART[kind]; if (!draw || !cv.getContext) return;
    var ctx = cv.getContext("2d"), W = 0, H = 0, on = false, id = 0, last = 0, t = 0, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // on phones the art sits faint in one corner, so it is drawn once and left still
    var still = reduced || matchMedia("(max-width: 760px)").matches;
    function size() { var r = cv.getBoundingClientRect(); if (!r.width) return; var d = Math.min(1.25, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
    var C = null;
    function colours() { var L = isLight(); C = { a: hex("--accent1", "#7b61ff"), b: hex("--accent2", "#3ee8b5"), al: L ? 0.46 : 0.17, light: L };
      if (L) { C.a = mix(C.a, [34, 22, 96], 0.2); C.b = mix(C.b, [6, 92, 78], 0.35); } }
    function render() {
      if (!W) size(); if (!W) return; if (!C) colours(); var L = C.light;
      ctx.clearRect(0, 0, W, H); var A = draw(ctx, W, H, t, C);
      // fade toward the copy: strong in the empty corner, gone under the text. The mask only changes with size or theme, so it is drawn once.
      if (!M || M.k !== W + "x" + H + L) M = mask(A, L);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(M.cv, 0, 0); ctx.restore();
    }
    var M = null;
    function mask(A, L) { var m = document.createElement("canvas"); m.width = cv.width; m.height = cv.height; var c = m.getContext("2d"), d = cv.width / W; c.scale(d, d);
      var g = c.createRadialGradient(A[0], A[1], A[2] * 0.12, A[0], A[1], A[2] * (L ? 0.78 : 0.9)); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.55, "rgba(0,0,0,.75)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "destination-in"; var lg = c.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(0.42, "rgba(0,0,0,.25)"); lg.addColorStop(0.75, "rgba(0,0,0,1)"); c.fillStyle = lg; c.fillRect(0, 0, W, H);
      // narrow cards stack the text over the whole width, so the art keeps to the bottom corner and stays faint
      if (W < 560) { var vg = c.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(0.6, "rgba(0,0,0,.12)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H); }
      return { cv: m, k: W + "x" + H + L }; }
    // the shared loop paints the hero at 30 fps; drawing on the next vsync puts this in the frame between, so the two never share one
    // its clock advances by frame gaps of at most 0.2 s, so a pause never makes the art jump
    function frame(now) { id = 0; if (!on) return; if (now - last > 83) { t += Math.min(now - (last || now), 200) / 1000; last = now; requestAnimationFrame(render); } id = raf(frame); }
    size(); render();
    new ResizeObserver(function () { size(); render(); }).observe(cv);
    new MutationObserver(function () { colours(); render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (still) return;
    var inView = false; function gate() { on = inView && !document.hidden; if (!on) last = 0; if (on && !id) id = raf(frame); }
    new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting; gate(); }); }, { rootMargin: "25% 0px" }).observe(cv);
    document.addEventListener("visibilitychange", gate);
  } };
})();
