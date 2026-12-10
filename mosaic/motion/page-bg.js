/* MOSAIC page background, behind every page. Tiles are drawn once (and on a theme change) into fixed layers. The site uses 1 density map, served as ready-made tiles (motion/bg/density-*.webp, drawn by TILE.density and exported with lab/make-bg-tiles.js) so no page computes it; 2 genome ledger, 3 diffraction, 4 tissue, 5 journey are kept as alternatives. <html data-page-bg="N"> picks another. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  function isLight() { return document.documentElement.getAttribute("data-theme") === "light"; }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function accRGB(v, f) { var h = (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || f).replace("#", ""); if (h.length === 3) h = h.split("").map(function (q) { return q + q; }).join(""); var n = parseInt(h.slice(0, 6), 16); return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255); }
  function canvas(w, h, d) { var cv = document.createElement("canvas"); cv.width = Math.ceil(w * d); cv.height = Math.ceil(h * d); var c = cv.getContext("2d"); c.scale(d, d); return [cv, c]; }

  var TILE = {
    // a crystallographer's electron-density map: contour mesh around a wandering chain, with the stick model inside
    density: function (P) { var T = 640, k = canvas(T, T, 1.5), cv = k[0], c = k[1], r = rng(5), A = [], x = 100, y = 120, a = 0;
      for (var i = 0; i < 230; i++) { a += (r() - 0.5) * 1.6; x = (x + Math.cos(a) * 19 + T) % T; y = (y + Math.sin(a) * 19 + T) % T; A.push([x, y]); if (r() < 0.25) A.push([(x + Math.cos(a + 1.6) * 17 + T) % T, (y + Math.sin(a + 1.6) * 17 + T) % T, 1]); }
      var cs = 4, n = T / cs, F = new Float32Array((n + 1) * (n + 1)), s2 = 2 * 9.5 * 9.5;
      for (var j = 0; j <= n; j++) for (var ii = 0; ii <= n; ii++) { var px = ii * cs, py = j * cs, v = 0;
        for (var q = 0; q < A.length; q++) { var dx = px - A[q][0], dy = py - A[q][1]; dx -= Math.round(dx / T) * T; dy -= Math.round(dy / T) * T; var d2 = dx * dx + dy * dy; if (d2 < 1300) v += Math.exp(-d2 / s2); }
        F[j * (n + 1) + ii] = v; }
      [[0.5, P.acc(0.26), 0.8], [0.95, P.acc(0.2), 0.7], [1.5, P.acc2(0.34), 0.9]].forEach(function (L) { var lv = L[0]; c.strokeStyle = L[1]; c.lineWidth = L[2]; c.beginPath();
        for (var jj = 0; jj < n; jj++) for (var i2 = 0; i2 < n; i2++) { var w = n + 1, p0 = F[jj * w + i2], p1 = F[jj * w + i2 + 1], p2 = F[(jj + 1) * w + i2 + 1], p3 = F[(jj + 1) * w + i2], x0 = i2 * cs, y0 = jj * cs, p = [];
          if ((p0 > lv) !== (p1 > lv)) p.push(x0 + cs * (lv - p0) / (p1 - p0), y0); if ((p1 > lv) !== (p2 > lv)) p.push(x0 + cs, y0 + cs * (lv - p1) / (p2 - p1));
          if ((p3 > lv) !== (p2 > lv)) p.push(x0 + cs * (lv - p3) / (p2 - p3), y0 + cs); if ((p0 > lv) !== (p3 > lv)) p.push(x0, y0 + cs * (lv - p0) / (p3 - p0));
          if (p.length >= 4) { c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); } if (p.length === 8) { c.moveTo(p[4], p[5]); c.lineTo(p[6], p[7]); } }
        c.stroke(); });
      c.strokeStyle = P.ink(0.22); c.lineWidth = 1.2; c.lineCap = "round"; c.beginPath(); var prev = null;
      A.forEach(function (p) { if (p[2]) return; if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 30) { c.moveTo(prev[0], prev[1]); c.lineTo(p[0], p[1]); } prev = p; }); c.stroke();
      return { url: cv.toDataURL(), w: T, h: T }; },
    // a sequence ledger, GenBank-style: position numbers and blocks of ten, with the odd variant letter in colour
    genome: function (P) { var W = 960, LH = 19, rows = 30, k = canvas(W, rows * LH, 1.5), cv = k[0], c = k[1], r = rng(9), B = "acgt", start = 41196301;
      c.font = "500 11px ui-monospace, 'JetBrains Mono', Consolas, monospace"; c.textBaseline = "middle"; var cw = c.measureText("a").width;
      for (var row = 0; row < rows; row++) { var y = row * LH + LH / 2, x = 6, num = String(start + row * 120).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        c.fillStyle = P.ink(0.13); c.fillText(num.padStart(11, " "), x, y); x += cw * 13;
        for (var b = 0; b < 12; b++) { for (var q = 0; q < 10; q++) { var ch = B[Math.floor(r() * 4)];
            if (r() < 1 / 160) { c.fillStyle = P.acc2(0.6); c.fillText(ch.toUpperCase(), x, y); c.fillRect(x, y + 7, cw, 1); } else { c.fillStyle = P.ink(0.085); c.fillText(ch, x, y); } x += cw; }
          x += cw; } }
      return { url: cv.toDataURL(), w: W, h: rows * LH }; },
    // a cell section: Voronoi membranes with a nucleus in each cell (seamless, drawn per pixel once)
    tissue: function (P) { var T = 600, G = 15, S = T / G, r = rng(21), seeds = [];
      for (var j = 0; j < G; j++) for (var i = 0; i < G; i++) seeds.push([(i + 0.15 + r() * 0.7) * S, (j + 0.15 + r() * 0.7) * S, r(), r()]);
      var cv = document.createElement("canvas"); cv.width = T; cv.height = T; var c = cv.getContext("2d"), im = c.createImageData(T, T), D = im.data, ink = P.inkRGB, al = P.light ? 0.13 : 0.1;
      for (var y = 0; y < T; y++) for (var x = 0; x < T; x++) { var gx = Math.floor(x / S), gy = Math.floor(y / S), d1 = 1e9, d2 = 1e9;
        for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) { var cx = gx + ox, cy = gy + oy, wx = (cx + G) % G, wy = (cy + G) % G, s = seeds[wy * G + wx], dx = x - (s[0] + (cx - wx) * S), dy = y - (s[1] + (cy - wy) * S), d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        var e = Math.sqrt(d2) - Math.sqrt(d1); if (e < 2.4) { var o = (y * T + x) * 4, aa = (1 - e / 2.4) * al; D[o] = ink[0]; D[o + 1] = ink[1]; D[o + 2] = ink[2]; D[o + 3] = Math.round(aa * 255); } }
      c.putImageData(im, 0, 0);
      for (var oy2 = -1; oy2 <= 1; oy2++) for (var ox2 = -1; ox2 <= 1; ox2++) seeds.forEach(function (s) { var x = s[0] + ox2 * T, y = s[1] + oy2 * T; if (x < -20 || y < -20 || x > T + 20 || y > T + 20) return;
        c.fillStyle = P.acc(0.07 + s[2] * 0.05); c.strokeStyle = P.acc(0.17); c.lineWidth = 0.8; c.beginPath(); c.ellipse(x, y, 6 + s[2] * 3, 4.5 + s[3] * 2.5, s[3] * 3, 0, TAU); c.fill(); c.stroke(); });
      return { url: cv.toDataURL(), w: T, h: T }; }
  };
  // an X-ray diffraction image: one picture for the whole viewport (lattice spots, ice rings, beam stop)
  function diffraction(P) { var W = innerWidth, H = innerHeight, k = canvas(W, H, 1.25), cv = k[0], c = k[1], r = rng(3), cx = W * 0.62, cy = H * 0.36, M = Math.hypot(W, H) * 0.75;
    [0.23, 0.31, 0.47].forEach(function (f, i) { c.strokeStyle = P.ink(0.05 + i * 0.01); c.lineWidth = 6 - i * 1.5; c.beginPath(); c.arc(cx, cy, M * f, 0, TAU); c.stroke(); });
    var rot = 0.14, ax = [26 * Math.cos(rot), 26 * Math.sin(rot)], bx = [-11 * Math.sin(rot) + 6, 27 * Math.cos(rot)];
    for (var i = -60; i <= 60; i++) for (var j = -40; j <= 40; j++) { var x = cx + i * ax[0] + j * bx[0], y = cy + i * ax[1] + j * bx[1], d = Math.hypot(x - cx, y - cy);
      if (d < 22 || x < -5 || y < -5 || x > W + 5 || y > H + 5 || ((i + j) % 2 && r() < 0.6)) continue;
      var I = Math.pow(r(), 2.2) * Math.exp(-d / (M * 0.5)); if (I < 0.02) continue;
      var rr = 0.9 + I * 3.4;
      if (P.light) { c.fillStyle = P.acc(0.05 + I * 0.25); c.beginPath(); c.arc(x, y, rr * 2.6, 0, TAU); c.fill(); c.fillStyle = P.acc(0.22 + I * 0.9); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); }
      else { c.fillStyle = d < M * 0.2 ? P.acc(0.2 + I * 1.1) : P.ink(0.14 + I * 0.9); c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); } }
    var g = c.createRadialGradient(cx, cy, 0, cx, cy, 34); g.addColorStop(0, P.light ? "rgba(40,40,70,.18)" : "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 34, 0, TAU); c.fill();
    c.strokeStyle = P.light ? "rgba(40,40,70,.1)" : "rgba(0,0,0,.45)"; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(W + 10, cy - (W - cx) * 0.35); c.stroke();
    return { url: cv.toDataURL(), w: W, h: H, cover: true }; }

  var KEYS = ["", "density", "genome", "diffraction", "tissue", "journey"];
  function palette() { var L = isLight(), ink = L ? [30, 30, 70] : [222, 226, 255], a1 = accRGB("--accent1", "#7b61ff"), a2 = accRGB("--accent2", "#3ee8b5"), g = L ? 1.2 : 1;
    var f = function (rgb) { return function (a) { return "rgba(" + rgb + "," + (a * g).toFixed(3) + ")"; }; };
    return { light: L, inkRGB: ink, ink: f(ink.join(",")), acc: f(a1), acc2: f(a2) }; }
  function layer(cls) { var el = document.createElement("div"); el.className = "page-bg " + (cls || ""); el.setAttribute("aria-hidden", "true"); document.body.prepend(el); return el; }
  function setTile(el, t) { el.style.backgroundImage = "url(" + t.url + ")"; el.style.backgroundSize = t.cover ? "100% 100%" : t.w + "px " + t.h + "px"; el.style.backgroundRepeat = t.cover ? "no-repeat" : "repeat"; }

  window.PageBG = { mount: function (k) { var kind = KEYS[k]; if (!kind) return;
    var glow = layer("glow");
    if (kind === "density") { layer("density"); return; }
    var els = [], kinds = kind === "journey" ? ["density", "genome", "tissue"] : [kind];
    kinds.forEach(function () { els.push(layer()); });
    function paint() { var P = palette(); kinds.forEach(function (kk, i) { setTile(els[i], kk === "diffraction" ? diffraction(P) : TILE[kk](P)); }); scroll(); }
    var ticking = false;
    function scroll() { if (kinds.length < 2) return; var max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = scrollY / max;
      els.forEach(function (el, i) { el.style.opacity = Math.max(0, 1 - Math.abs(p - i / (kinds.length - 1)) * (kinds.length - 1) * 1.1).toFixed(3); }); }
    if (kinds.length > 1) addEventListener("scroll", function () { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; scroll(); }); }, { passive: true });
    if (kind === "diffraction") { var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(paint, 250); }); }
    paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  } };
  function boot() { window.PageBG.mount(+document.documentElement.getAttribute("data-page-bg") || 1); }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot); else boot();
})();
