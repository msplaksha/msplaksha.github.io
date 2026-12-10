/* MOSAIC hero: GAT1 (7Y7W) in a coarse-grained membrane running the alternating-access cycle by itself; the pointer only turns the protein. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var isLight = function () { return window.mosaicIsLight ? window.mosaicIsLight(document.querySelector(".hm-panel")) : document.documentElement.getAttribute("data-theme") === "light"; };
  var reduced = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var raf = function (cb) { return window.MosaicCanvasRuntime ? window.MosaicCanvasRuntime.raf(cb) : requestAnimationFrame(cb); };

  function pal(L) {
    return L ? {
      bg: [244, 247, 249], line: [52, 46, 70], text: "rgba(50,54,72,.62)", ink: [40, 44, 60],
      seq: [[150, 186, 238], [140, 214, 204], [196, 178, 236]], gate: [222, 40, 128], gateHi: [255, 120, 190], white: [255, 255, 255], black: [0, 0, 0],
      na: [122, 92, 232], cl: [34, 160, 92], gC: [200, 128, 10], gN: [50, 90, 210], gO: [212, 56, 50],
      nc3: [92, 130, 226], nh3: [60, 176, 186], cno: [200, 92, 172], po4: [236, 156, 60], gl: [234, 124, 120],
      tail: [150, 140, 120], dbl: [214, 150, 60], roh: [226, 96, 96], ring: [170, 140, 80], sugar: [80, 170, 130], ino: [120, 176, 80]
    } : {
      bg: [20, 22, 28], line: [6, 6, 12], text: "rgba(220,226,240,.55)", ink: [236, 238, 246],
      seq: [[104, 146, 222], [74, 178, 168], [146, 118, 212]], gate: [255, 70, 160], gateHi: [255, 150, 205], white: [255, 255, 255], black: [0, 0, 0],
      na: [170, 140, 255], cl: [90, 222, 140], gC: [255, 190, 80], gN: [120, 160, 255], gO: [255, 110, 100],
      nc3: [86, 128, 228], nh3: [64, 180, 188], cno: [204, 90, 176], po4: [232, 152, 58], gl: [228, 112, 112],
      tail: [176, 168, 150], dbl: [230, 180, 100], roh: [226, 96, 96], ring: [200, 172, 110], sugar: [90, 190, 150], ino: [140, 190, 100]
    };
  }
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function eio(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rng(seed) { var s = seed % 2147483647 || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function label(c, P, s, x, y) { c.fillStyle = P.text; c.font = "700 9px Inter, system-ui, sans-serif"; c.letterSpacing = "1.5px"; c.fillText(s.toUpperCase(), x, y); c.letterSpacing = "0px"; }

  // ---------- model: one bead per residue ----------
  function prep(D, S) {
    var n = D.n, sx = new Float64Array(n), sy = new Float64Array(n), sz = new Float64Array(n), cnt = new Int32Array(n);
    for (var i = 0; i < D.atomRes.length; i++) { var r = D.atomRes[i]; if (r < 0) continue; sx[r] += D.atoms[3 * i]; sy[r] += D.atoms[3 * i + 1]; sz[r] += D.atoms[3 * i + 2]; cnt[r]++; }
    var M = { n: n, X0: new Float32Array(n), Y0: new Float32Array(n), Z0: new Float32Array(n), X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), pz: new Float32Array(n) };
    for (var q = 0; q < n; q++) { var c = cnt[q]; M.X[q] = M.X0[q] = (c ? sx[q] / c : D.ca[3 * q]) / 10; M.Y[q] = M.Y0[q] = (c ? sy[q] / c : D.ca[3 * q + 1]) / 10; M.Z[q] = M.Z0[q] = (c ? sz[q] / c : D.ca[3 * q + 2]) / 10; }
    var groups = [], g = null;
    for (var k = 0; k < n; k++) { var t = D.ss[k] === "H" ? "H" : "L"; if (!g || g.type !== t || g.res.length > 9) { g = { type: t, res: [] }; groups.push(g); } g.res.push(k); }
    M.dIn = Float32Array.from(S["in"], function (v) { return v / 10; }); M.dOut = Float32Array.from(S.out, function (v) { return v / 10; });
    // how far each group moves into the outward-open pose (outer gate) and the inward-open pose (inner gate), normalised separately
    function norm(key) {
      var d = key === "o" ? M.dOut : M.dIn, mv = groups.map(function (gr) { var a = 0, y = 0; gr.res.forEach(function (r3) { a += Math.hypot(d[3 * r3], d[3 * r3 + 1], d[3 * r3 + 2]); y += M.Y0[r3]; }); y /= gr.res.length;
        // the outer gate is what moves on the extracellular side, the inner gate on the cytoplasmic side
        return a / gr.res.length * (key === "o" ? clamp((y + 4) / 10, 0.05, 1) : clamp((4 - y) / 10, 0.05, 1)); });
      groups.forEach(function (gr, i2) { if (gr.res[0] < 4 || gr.res[gr.res.length - 1] > n - 7) mv[i2] = 0; });
      var srt = mv.slice().sort(function (a, b) { return a - b; }), lo = srt[Math.floor(srt.length * 0.66)], hi = srt[Math.floor(srt.length * 0.96)];
      groups.forEach(function (gr, i2) { gr[key] = clamp((mv[i2] - lo) / (hi - lo + 1e-6), 0, 1); });
    }
    norm("o"); norm("i");
    groups.forEach(function (gr) { var m = 0; gr.res.forEach(function (r4) { m += r4; }); gr.t = m / gr.res.length / n; gr.z = 0; });
    M.G = groups;
    // a few groups to carry the arrows: the two that move most for each gate, not next to each other
    function pick(key) { var out = []; groups.slice().sort(function (a, b) { return b[key] - a[key]; }).forEach(function (gr) { if (out.length >= 2 || gr[key] < 0.6) return;
      if (out.some(function (o) { return Math.abs(o.res[0] - gr.res[0]) < 40; })) return; out.push(gr); }); return out; }
    M.arrows = pick("o").map(function (gr) { return { gr: gr, gate: "o" }; }).concat(pick("i").map(function (gr) { return { gr: gr, gate: "i" }; }));
    var lig = D.ligand.filter(function (a) { return a.res !== "NAG"; }).map(function (a) { return { res: a.res, el: a.el, x: a.xyz[0] / 10, y: a.xyz[1] / 10, z: a.xyz[2] / 10 }; });
    M.gaba = lig.filter(function (a) { return a.res === "ABU"; });
    var gc = [0, 0, 0]; M.gaba.forEach(function (a) { gc[0] += a.x / M.gaba.length; gc[1] += a.y / M.gaba.length; gc[2] += a.z / M.gaba.length; }); M.gc = gc;
    M.na = lig.filter(function (a) { return a.res === "NA"; }); M.cl = lig.filter(function (a) { return a.res === "CL"; });
    return M;
  }
  function morph(M, wIn, wOut, amp) { for (var r = 0; r < M.n; r++) { var k = 3 * r, dx = (M.dIn[k] * wIn + M.dOut[k] * wOut) * amp, dy = (M.dIn[k + 1] * wIn + M.dOut[k + 1] * wOut) * amp, dz = (M.dIn[k + 2] * wIn + M.dOut[k + 2] * wOut) * amp, d = Math.hypot(dx, dy, dz), f = d > 9 ? 9 / d : 1;
    M.X[r] = M.X0[r] + dx * f; M.Y[r] = M.Y0[r] + dy * f; M.Z[r] = M.Z0[r] + dz * f; } }
  function centroid(M, gr, wIn, wOut, amp) { var x = 0, y = 0, z = 0; gr.res.forEach(function (r) { var k = 3 * r; x += M.X0[r] + (M.dIn[k] * wIn + M.dOut[k] * wOut) * amp; y += M.Y0[r] + (M.dIn[k + 1] * wIn + M.dOut[k + 1] * wOut) * amp; z += M.Z0[r] + (M.dIn[k + 2] * wIn + M.dOut[k + 2] * wOut) * amp; }); var n = gr.res.length; return [x / n, y / n, z / n]; }
  function rotator(yaw, pitch) { var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return function (x, y, z) { var x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; }; }
  function seqCol(P, t) { return t < 0.5 ? mix(P.seq[0], P.seq[1], t * 2) : mix(P.seq[1], P.seq[2], (t - 0.5) * 2); }

  // ---------- transport cycle (16 units): [u, wIn, wOut]; longer swings and a longer occluded hold than round 6 ----------
  var CYC = [[0, 0, 1], [5.4, 0, 1], [7.6, 0, 0], [9.0, 0, 0], [11.2, 1, 0], [13.4, 1, 0], [14.8, 0, 0], [16, 0, 1]];
  var REST = { out: 3, occ: 8.3, "in": 12.3 };
  function cycleW(u) { u = ((u % 16) + 16) % 16; for (var i = 0; i < CYC.length - 1; i++) if (u >= CYC[i][0] && u <= CYC[i + 1][0]) { var f = eio((u - CYC[i][0]) / (CYC[i + 1][0] - CYC[i][0])), a = CYC[i], b = CYC[i + 1];
    return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, (b[1] - a[1] || b[2] - a[2]) ? Math.sin(f * Math.PI) : 0]; } return [0, 1, 0]; }
  function phaseOf(u) { return u < 5.4 ? "out" : u < 7.6 ? "closing" : u < 9.0 ? "occ" : u < 11.2 ? "opening" : u < 13.4 ? "in" : "reset"; }
  function stepOf(u) { return u < 6.5 || u >= 15.4 ? "out" : u < 10.1 ? "occ" : u < 14.1 ? "in" : "occ"; }

  // ---------- lipids (local frame: dx along the membrane, d = depth below the head, Å) ----------
  var SPEC = {
    PC: [["nc3", 0, 0, 2.1], ["po4", 0, 3.5, 2.1], ["gl", -0.7, 6.8, 2.0], ["gl", 2.4, 7.4, 2.0], ["tail", -0.8, 10.4, 2.0], ["tail", -0.7, 13.7, 2.0], ["tail", -0.8, 17.0, 2.0], ["tail", -0.6, 20.2, 2.0],
      ["tail", 2.8, 10.8, 2.0], ["dbl", 3.4, 14.0, 2.0], ["tail", 5.0, 16.8, 2.0], ["tail", 5.6, 19.8, 2.0]],
    PE: null, PS: null,
    CHOL: [["roh", 0, 4.6, 1.6], ["ring", -0.5, 7.4, 1.9], ["ring", 0.9, 9.6, 1.9], ["ring", -0.4, 11.9, 1.9], ["ring", 0.7, 14.1, 1.8], ["tail", 0.2, 17.0, 1.7], ["tail", 0.9, 19.6, 1.6]],
    PIP2: null, GM1: null
  };
  SPEC.PE = SPEC.PC.map(function (b, i) { return i === 0 ? ["nh3", 0, 0.4, 1.9] : b; });
  SPEC.PS = SPEC.PC.map(function (b, i) { return i === 0 ? ["cno", 0, 0, 2.2] : b; });
  SPEC.PIP2 = [["ino", 0, -1.2, 2.2], ["po4", -2.6, -3.2, 1.5], ["po4", 2.4, -3.4, 1.5]].concat(SPEC.PC.slice(1));
  SPEC.GM1 = [["sugar", 0, -9.6, 1.9], ["sugar", -2.2, -6.6, 1.9], ["sugar", 1.6, -5.8, 1.9], ["sugar", -0.4, -2.8, 1.9], ["sugar", 2.8, -10.4, 1.7], ["sugar", 0.4, 0.2, 1.9]].concat(SPEC.PC.slice(1));
  var BOND = { PC: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [3, 8], [8, 9], [9, 10], [10, 11]], CHOL: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 3], [2, 4]] };
  BOND.PE = BOND.PS = BOND.PC;
  BOND.PIP2 = [[0, 1], [0, 2], [0, 3]].concat(BOND.PC.slice(1).map(function (b) { return [b[0] + 2, b[1] + 2]; }));
  BOND.GM1 = [[0, 1], [1, 3], [2, 3], [0, 4], [3, 5], [5, 6]].concat(BOND.PC.slice(1).map(function (b) { return [b[0] + 5, b[1] + 5]; }));
  var HEADY = 22;
  // rows: 0 = front (in front of the protein), 1 = back, 2 = far back
  var ROW = [{ sc: 1.06, fog: 0, side: 1 }, { sc: 0.94, fog: 0.4, side: -1 }, { sc: 0.84, fog: 0.62, side: -1.5 }];
  function makeLipids(xmin, xmax, seed, ls, rows) {
    var r = rng(seed), out = [];
    [1, -1].forEach(function (side) {
      for (var row = rows - 1; row >= 0; row--) {
        var step = 8.4 * ls * ROW[row].sc * 0.92, x0 = xmin + (row % 2 ? step / 2 : row === 2 ? step / 4 : 0) + r() * 2;
        for (var x = x0; x < xmax; x += step + (r() - 0.5) * 1.2) {
          var p = r(), sp = side > 0 ? (p < 0.5 ? "PC" : p < 0.8 ? "CHOL" : p < 0.92 ? "PC" : "GM1") : (p < 0.38 ? "PE" : p < 0.6 ? "PS" : p < 0.84 ? "CHOL" : p < 0.92 ? "PC" : "PIP2");
          out.push({ x: x, side: side, row: row, sp: sp, flip: r() < 0.5 ? -1 : 1, ph: r() * TAU, dy: (r() - 0.5) * 1.4 });
        }
      }
    });
    return out;
  }

  window.MosaicTransporter = { mount: function (host, D, S, opts) {
    opts = opts || {};
    var M = prep(D, S), cv = document.createElement("canvas"); cv.className = "hm-stage-canvas"; host.appendChild(cv);
    var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = 1, lip = [], band = null, t0 = performance.now(), last = 0, on = false, id = 0, awayAt = 0;
    var u = REST.out - 1.4, mode = "auto", hold = 0, tween = null, drag = null, vel = 0, ly = 0, lp = 0, vy = 0, vp = 0, ptr = null, trails = {}, lastStep = "", intro = 0, act = [0, 0];
    var LS = function () { return opts.ls || 1.3; };
    var vYaw = 0, vPitch = 0, wYaw = 0, wPitch = 0, bandKey = "";
    function YAW() { return 0.5 + vYaw; } function PITCH() { return 0.12 + vPitch; }
    function geom() { var z = opts.zoom || 1, s = Math.min(W / 100, H / 150) * z; return { sc: s, cx: W / 2, cy: H * 0.43 }; }
    function fit() { var b = host.getBoundingClientRect(); if (!b.width || !b.height) return; dpr = Math.min(1.5, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var g = geom(), half = W / 2 / g.sc + 14; lip = makeLipids(-half, half, 7, LS(), opts.rows || 3); band = null; mem.key = ""; mem.pk = ""; }

    // silhouette of the protein in the membrane (rest pose), to decide which front lipids pass in front of it
    function silhouette(rot) { var b = {}; for (var r = 0; r < M.n; r++) { var p = rot(M.X0[r], M.Y0[r], M.Z0[r]), k = Math.round(p[1] / 4); if (Math.abs(p[1]) > 44) continue; var e = b[k] || (b[k] = [1e9, -1e9]); e[0] = Math.min(e[0], p[0] - 2.6); e[1] = Math.max(e[1], p[0] + 2.6); } return b; }
    function inside(x, y, m) { var e = band[Math.round(y / 4)]; return e && x > e[0] + m && x < e[1] - m; }
    function ringR() { var lo = 1e9, hi = -1e9; Object.keys(band).forEach(function (k) { if (Math.abs(k * 4) < 22) { lo = Math.min(lo, band[k][0]); hi = Math.max(hi, band[k][1]); } }); return { c: (lo + hi) / 2, r: (hi - lo) / 2 + 8 }; }

    // ---------- protein ----------
    function gateW(gr, w) { var o = gr.o * (0.18 + 0.4 * w[1] + 0.9 * act[0]), i = gr.i * (0.18 + 0.4 * w[0] + 0.9 * act[1]); return clamp(Math.max(o, i), 0, 1); }
    function drawProtein(P, g, rot, lw, w) {
      for (var r = 0; r < M.n; r++) { var p = rot(M.X[r], M.Y[r], M.Z[r]); M.px[r] = p[0]; M.py[r] = p[1]; M.pz[r] = p[2]; }
      var zmin = 1e9, zmax = -1e9; M.G.forEach(function (gr) { var s = 0; gr.res.forEach(function (r2) { s += M.pz[r2]; }); gr.z = s / gr.res.length; zmin = Math.min(zmin, gr.z); zmax = Math.max(zmax, gr.z); });
      var order = M.G.slice().sort(function (a, b) { return a.z - b.z; }), span = zmax - zmin || 1, R = 2.9 * g.sc, tint = opts.gates !== "plain";
      if (opts.rim) { ctx.beginPath(); for (var q = 0; q < M.n; q++) { var x = g.cx + M.px[q] * g.sc, y = g.cy - M.py[q] * g.sc, rr = R + lw + 2.6; ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU); }
        ctx.fillStyle = isLight() ? "rgba(255,255,255,.96)" : "rgba(14,15,20,.96)"; ctx.fill();
        ctx.beginPath(); for (var q2 = 0; q2 < M.n; q2++) { var x2 = g.cx + M.px[q2] * g.sc, y2 = g.cy - M.py[q2] * g.sc, r2 = R + lw + 3.6; ctx.moveTo(x2 + r2, y2); ctx.arc(x2, y2, r2, 0, TAU); }
        ctx.globalCompositeOperation = "destination-over"; ctx.fillStyle = isLight() ? "rgba(120,110,170,.35)" : "rgba(160,170,255,.22)"; ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
      order.forEach(function (gr) {
        var col = seqCol(P, gr.t), depth = (gr.z - zmin) / span, gw = tint ? gateW(gr, w) : 0;
        if (gw > 0) col = mix(col, gw > 0.75 ? P.gateHi : P.gate, gw);
        col = mix(col, P.bg, (1 - depth) * 0.3 * (1 - gw));
        for (var pass = 0; pass < 2; pass++) { ctx.beginPath();
          gr.res.forEach(function (r3) { var x = g.cx + M.px[r3] * g.sc, y = g.cy - M.py[r3] * g.sc, rr = R + (pass ? 0 : lw + (gw > 0.55 ? 1.2 : 0)); ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU); });
          ctx.fillStyle = pass ? rgb(col) : gw > 0.55 ? rgba(P.gateHi, 0.9) : rgb(P.line); ctx.fill(); }
        ctx.beginPath(); gr.res.forEach(function (r4) { if (r4 % 2) return; var x = g.cx + M.px[r4] * g.sc - R * 0.3, y = g.cy - M.py[r4] * g.sc - R * 0.32; ctx.moveTo(x + R * 0.34, y); ctx.arc(x, y, R * 0.34, 0, TAU); });
        ctx.fillStyle = rgba(P.white, isLight() ? 0.3 : 0.12); ctx.fill();
      });
    }
    // arrows on the gates: point from where a gate is to where it will be a moment later; they show up just before it moves
    function drawArrows(P, g, rot, amp) {
      if (opts.arrows === false) return;
      var ahead = cycleW(u + 0.8), now = cycleW(u);
      M.arrows.forEach(function (A) {
        var a = centroid(M, A.gr, now[0], now[1], amp), b = centroid(M, A.gr, ahead[0], ahead[1], amp), pa = rot(a[0], a[1], a[2]), pb = rot(b[0], b[1], b[2]);
        var x0 = g.cx + pa[0] * g.sc, y0 = g.cy - pa[1] * g.sc, dx = (pb[0] - pa[0]) * g.sc, dy = -(pb[1] - pa[1]) * g.sc, d = Math.hypot(dx, dy);
        if (d < 1.2) return; var al = clamp((d - 1.2) / 4, 0, 1), len = clamp(d * 2.4, 16, 34) * (opts.arrowSize || 1), ux = dx / d, uy = dy / d;
        var sx = x0 - ux * len * 0.15, sy = y0 - uy * len * 0.15, ex = sx + ux * len, ey = sy + uy * len, hw = 5.5 * (opts.arrowSize || 1);
        ctx.globalAlpha = al; ctx.lineCap = "round"; ctx.lineJoin = "round";
        for (var pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? rgb(P.gateHi) : rgb(isLight() ? P.white : P.line); ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = pass ? 3 : 6.5;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex - ux * hw, ey - uy * hw); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ex + ux * (pass ? 0 : 2), ey + uy * (pass ? 0 : 2)); ctx.lineTo(ex - ux * hw * 1.6 - uy * hw, ey - uy * hw * 1.6 + ux * hw); ctx.lineTo(ex - ux * hw * 1.6 + uy * hw, ey - uy * hw * 1.6 - ux * hw); ctx.closePath(); ctx.fill(); if (!pass) ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });
    }
    // ghost: a dashed outline of the gate helices where they will be at the next state
    function drawGhost(P, g, rot, amp) {
      if (!opts.ghost) return; var a2 = Math.max(act[0], act[1]); if (a2 < 0.05) return;
      var nx = nextRest(), wt = cycleW(REST[nx]);
      ctx.beginPath();
      M.G.forEach(function (gr) { if (Math.max(gr.o, gr.i) < 0.5) return; gr.res.forEach(function (r) { var k = 3 * r, p = rot(M.X0[r] + (M.dIn[k] * wt[0] + M.dOut[k] * wt[1]) * amp, M.Y0[r] + (M.dIn[k + 1] * wt[0] + M.dOut[k + 1] * wt[1]) * amp, M.Z0[r] + (M.dIn[k + 2] * wt[0] + M.dOut[k + 2] * wt[1]) * amp);
        var x = g.cx + p[0] * g.sc, y = g.cy - p[1] * g.sc; ctx.moveTo(x + 2.9 * g.sc, y); ctx.arc(x, y, 2.9 * g.sc, 0, TAU); }); });
      ctx.fillStyle = rgba(P.gateHi, 0.22 * a2); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = rgba(P.gateHi, 0.5 * a2); ctx.stroke();
    }
    function nextRest() { var ph = phaseOf(u); return ph === "closing" ? "occ" : ph === "opening" ? "in" : ph === "reset" ? "out" : stepOf(u); }
    function sitesXY(rot, g) { var f = function (a) { var p = rot(a.x, a.y, a.z); return [g.cx + p[0] * g.sc, g.cy - p[1] * g.sc]; }; return { gaba: f({ x: M.gc[0], y: M.gc[1], z: M.gc[2] }), na1: f(M.na[0]), na2: f(M.na[1]), cl: f(M.cl[0]) }; }

    // ---------- lipids ----------
    function lipidPts(P, g, L, t, mp, ring) {
      var spec = SPEC[L.sp], s = L.side, R0 = ROW[L.row], k = LS() * R0.sc, ls = LS();
      // the ring: inside the protein's reach, the front row dips toward the viewer and the back rows rise behind it
      var rr = clamp(1 - Math.pow((L.x - ring.c) / ring.r, 2), 0, 1), curve = (opts.curve == null ? 5 : opts.curve) * ls * Math.sqrt(rr) * Math.abs(R0.side);
      var yHead = s * (HEADY * ls + L.dy) + (L.row === 0 ? -curve : curve * 0.9);
      var fog = R0.fog, push = 0, pts = [];
      if (mp) { var dx = L.x - mp[0], dyy = yHead * 0.5 - mp[1], dd = Math.hypot(dx, dyy); if (dd < 12) push = (1 - dd / 12) * 1.2 * Math.sign(dx || 1); }
      for (var i = 0; i < spec.length; i++) { var b = spec[i], deep = clamp(b[2] / 20, 0, 1), wob = (0.2 + 0.8 * deep * deep) * Math.sin(t * 1.1 + L.ph + i * 0.7);
        var col = P[b[0]]; if (opts.mute) col = mix(col, isLight() ? [196, 196, 204] : [112, 114, 126], opts.mute);
        pts.push([g.cx + (L.x + b[1] * L.flip * k + wob + push * (1 - deep)) * g.sc, g.cy - (yHead - s * b[2] * k) * g.sc, b[3] * g.sc * k * (opts.lipid === "skel" ? 1 : opts.bead || 1), mix(col, P.bg, fog), b[0]]); }
      return { pts: pts, k: k * g.sc, a: 1 - fog * 0.55, yHead: yHead };
    }
    // skeletal formula: zig-zag acyl chains (one with a cis double bond), glycerol, phosphate, head group
    function drawSkeletal(P, L, Q, t) {
      var pts = Q.pts, s = L.side, k = Q.k, a = Q.a, lwid = Math.max(1.1, k * 0.36), dark = isLight();
      var tailC = rgba(dark ? mix(P.tail, P.line, 0.25) : mix(P.tail, P.white, 0.1), a);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = lwid;
      if (L.sp === "CHOL") { var o = pts[0], cx = o[0], cy = o[1], h = 1.35 * k; ctx.strokeStyle = rgba(P.ring, a);
        for (var rI = 0; rI < 4; rI++) { var ry = cy + s * (2.2 + rI * 2.3) * k, rx = cx + (rI % 2 ? 1 : -1) * 0.75 * k, nv = rI === 3 ? 5 : 6; ctx.beginPath(); for (var v = 0; v <= nv; v++) { var an = v / nv * TAU + Math.PI / 6; ctx[v ? "lineTo" : "moveTo"](rx + Math.cos(an) * h, ry + Math.sin(an) * h); } ctx.stroke(); }
        var sw = Math.sin(t * 0.9 + L.ph) * 0.25; ctx.beginPath(); ctx.moveTo(cx + 0.3 * k, cy + s * 10.6 * k); for (var z = 0; z < 6; z++) ctx.lineTo(cx + ((z % 2 ? 0.9 : -0.2) + sw * z * 0.4) * k, cy + s * (11.8 + z * 1.15) * k); ctx.strokeStyle = tailC; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy - s * 0.6 * k, 0.75 * k, 0, TAU); ctx.fillStyle = rgba(P.roh, a); ctx.fill(); return; }
      var off = L.sp === "PIP2" ? 2 : L.sp === "GM1" ? 5 : 0, head = pts[0], po4 = pts[1 + off], glA = pts[2 + off], glB = pts[3 + off];
      ctx.strokeStyle = rgba(dark ? mix(P.tail, P.line, 0.25) : mix(P.tail, P.white, 0.25), a); ctx.beginPath(); ctx.moveTo(head[0], head[1]); ctx.lineTo(po4[0], po4[1]); ctx.lineTo(glA[0], glA[1]); ctx.lineTo(glB[0], glB[1]); ctx.stroke();
      [[glA, 0], [glB, 1]].forEach(function (c2) { var x = c2[0][0], y = c2[0][1], kink = c2[1] === 1, sw = Math.sin(t * 0.8 + L.ph + c2[1] * 1.7) * 0.16;
        ctx.beginPath(); ctx.moveTo(x, y); var n = 16, st = 1.12 * k, dirx = 0, k0 = 8, bx = 0, by = 0;
        for (var i = 1; i <= n; i++) { if (kink && i === k0) { dirx = 0.42 * L.flip; bx = x; by = y; } x += (i % 2 ? 0.55 : -0.55) * k + (dirx + sw * i * 0.12) * st; y += s * st * (kink && i > k0 ? 0.92 : 1); ctx.lineTo(x, y); }
        ctx.strokeStyle = tailC; ctx.stroke();
        if (kink) { ctx.beginPath(); ctx.moveTo(bx + 0.7 * k, by + s * 0.3 * k); ctx.lineTo(bx + 0.7 * k + (0.55 + dirx) * st, by + s * st * 1.2); ctx.strokeStyle = rgba(P.dbl, a); ctx.stroke(); } });
      [[head, head[3], 0.95], [po4, P.po4, 1.05], [glA, P.gl, 0.55], [glB, P.gl, 0.55]].forEach(function (at) { ctx.beginPath(); ctx.arc(at[0][0], at[0][1], at[2] * k, 0, TAU); ctx.fillStyle = rgba(at[1], a); ctx.fill(); });
      if (L.sp === "GM1") pts.slice(0, 6).forEach(function (q) { ctx.beginPath(); for (var v = 0; v <= 6; v++) { var an = v / 6 * TAU; ctx[v ? "lineTo" : "moveTo"](q[0] + Math.cos(an) * q[2] * 0.6, q[1] + Math.sin(an) * q[2] * 0.6); } ctx.strokeStyle = rgba(P.sugar, a); ctx.stroke(); });
      if (L.sp === "PIP2") [pts[1], pts[2]].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 0.9 * k, 0, TAU); ctx.fillStyle = rgba(P.po4, a); ctx.fill(); });
    }
    function drawBeads(P, L, Q, B) { var bonds = BOND[L.sp], res = opts.res || 1; bonds.forEach(function (bd) { var a = Q.pts[bd[0]], b = Q.pts[bd[1]]; B.bonds.push(a, b);
      if (res > 1 && (b[4] === "tail" || b[4] === "dbl" || b[4] === "ring")) for (var i = 1; i < res; i++) { var f = i / res; B.beads.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.min(a[2], b[2]) * 0.92, b[3], b[4]]); } });
      Q.pts.forEach(function (q) { B.beads.push(q); }); }
    function flushBeads(P, g, B, lw, front) {
      ctx.beginPath(); for (var i = 0; i < B.bonds.length; i += 2) { ctx.moveTo(B.bonds[i][0], B.bonds[i][1]); ctx.lineTo(B.bonds[i + 1][0], B.bonds[i + 1][1]); }
      var fine = opts.bead || 1, olw = Math.max(0.5, lw * fine); ctx.strokeStyle = rgba(P.line, front ? 0.85 : 0.5); ctx.lineWidth = Math.max(0.8, g.sc * 0.5 * Math.sqrt(fine)); ctx.stroke();
      ctx.beginPath(); B.beads.forEach(function (q) { ctx.moveTo(q[0] + q[2] + olw, q[1]); ctx.arc(q[0], q[1], q[2] + olw, 0, TAU); }); ctx.fillStyle = rgb(P.line); ctx.fill();
      var byCol = {}; B.beads.forEach(function (q) { var key = q[3].join(); (byCol[key] || (byCol[key] = [])).push(q); });
      Object.keys(byCol).forEach(function (key) { var list = byCol[key]; ctx.beginPath(); list.forEach(function (q) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU); }); ctx.fillStyle = rgb(list[0][3]); ctx.fill(); });
      if (front) { ctx.beginPath(); B.beads.forEach(function (q) { var x = q[0] - q[2] * 0.3, y = q[1] - q[2] * 0.32; ctx.moveTo(x + q[2] * 0.36, y); ctx.arc(x, y, q[2] * 0.36, 0, TAU); }); ctx.fillStyle = rgba(P.white, isLight() ? 0.35 : 0.16); ctx.fill(); }
    }
    var mem = { t: -1, key: "" };
    function memLayer(name) { var c = mem[name]; if (!c) c = mem[name] = document.createElement("canvas"); if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } return c; }
    function membranes(P, g, t, lw, mp) {
      var key = [W, H, isLight(), opts.lipid, opts.zoom, LS(), opts.curve, opts.cover, opts.rows, opts.bead, opts.res, opts.mute].join(), stale = key !== mem.key || t - mem.t > 0.12 || t < mem.t || (!!mp !== !!mem.mp);
      if (!stale) return; mem.key = key; mem.t = t; mem.mp = !!mp;
      var keep = ctx, ring = ringR();
      [["back", true], ["front", false]].forEach(function (Lr) { var c = memLayer(Lr[0]), x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); ctx = x;
        var B = opts.lipid === "skel" ? null : { bonds: [], beads: [] }, Bc = B && !Lr[1] ? { bonds: [], beads: [] } : null, cover = opts.cover == null ? 0.5 : opts.cover;
        lip.forEach(function (L) { if ((L.row !== 0) !== Lr[1]) return;
          var Q = lipidPts(P, g, L, t, mp, ring), dim = 1;
          if (!Lr[1]) { var ym = L.side * 10 * LS(); if (inside(L.x, Q.yHead, 3) || inside(L.x, ym, 3) || inside(L.x + 3 * L.flip, ym, 3)) { if (cover <= 0.02) return; dim = cover; } }
          if (B) { if (dim < 1) { if (Bc) drawBeads(P, L, Q, Bc); return; } drawBeads(P, L, Q, B); } else { ctx.globalAlpha = dim; drawSkeletal(P, L, Q, t); ctx.globalAlpha = 1; } });
        if (B) flushBeads(P, g, B, lw, !Lr[1]); if (Bc && Bc.beads.length) { var cc = memLayer("cover"), cx2 = cc.getContext("2d"); cx2.setTransform(dpr, 0, 0, dpr, 0, 0); cx2.clearRect(0, 0, W, H); var keep2 = ctx; ctx = cx2; flushBeads(P, g, Bc, lw, true); ctx = keep2; ctx.globalAlpha = cover; ctx.drawImage(cc, 0, 0, W, H); ctx.globalAlpha = 1; } });
      ctx = keep;
    }

    // ---------- ligands ----------
    function ligPos(k, u, st, g) {
      var ls = LS(), site = st[k], top = [st.gaba[0] + 2 * g.sc, g.cy - (HEADY * ls + 8) * g.sc], bot = [st.gaba[0] - 2 * g.sc, g.cy + (HEADY * ls + 8) * g.sc];
      var T = { na1: [0.4, 11.7, 0], na2: [1.2, 12.1, 1], cl: [2.0, 12.5, 2], gaba: [2.8, 11.4, 3] }[k], bulk = [g.cx + (-34 + T[2] * 22) * g.sc * 0.62, Math.max(96 + (T[2] % 2) * 14, g.cy - (HEADY * ls + 20 + (T[2] % 2) * 6) * g.sc)];
      var free = [bulk[0] + Math.sin(u * 0.9 + T[2]) * 2.5 * g.sc, bulk[1] + Math.cos(u * 0.7 + T[2] * 2) * 1.6 * g.sc], a = 1, p, moving = 0;
      if (u < T[0]) p = free;
      else if (u < T[0] + 2.4) { var f = (u - T[0]) / 2.4; if (f < 0.5) { var e = eio(f * 2); p = [free[0] + (top[0] - free[0]) * e, free[1] + (top[1] - free[1]) * e]; } else { var e2 = eio(f * 2 - 1); p = [top[0] + (site[0] - top[0]) * e2, top[1] + (site[1] - top[1]) * e2]; } moving = Math.sin(f * Math.PI); }
      else if (u < T[1]) p = site;
      else if (u < T[1] + 2.6) { var h = (u - T[1]) / 2.6, e3 = eio(Math.min(1, h * 1.6)); p = h < 0.62 ? [site[0] + (bot[0] - site[0]) * e3, site[1] + (bot[1] - site[1]) * e3] : [bot[0] + (h - 0.62) * 30 * (T[2] - 1.5), bot[1] + (h - 0.62) * 60]; moving = Math.sin(Math.min(1, h * 1.6) * Math.PI) * 0.9; a = h < 0.7 ? 1 : 1 - (h - 0.7) / 0.3; }
      else { p = free; a = clamp((u - 14.6) / 1.2, 0, 1); }
      return { p: p, a: a, m: moving };
    }
    // shaded sphere (CPK style) with the element symbol and charge
    // Ions and GABA look the same every frame (only position, angle and fade change), so each is drawn once into a
    // small sprite at the canvas's pixel density and stamped; the gradients and blurred text shadows were most of a frame.
    var sprites = {};
    function sprite(key, w, h, paint) {
      var c = sprites[key]; if (c && c._dpr === dpr) return c;
      c = sprites[key] = document.createElement("canvas"); c._dpr = dpr; c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
      var keep = ctx; ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paint(); ctx = keep; return c;
    }
    function labelS(P, s, x, y) { var w = s.length * 9 + 12, sp = sprite("lab" + s + P.text, w, 16, function () { label(ctx, P, s, 0, 12); }); ctx.drawImage(sp, x, y - 12, w, 16); }
    function ion(P, x, y, r, col, sym, ch, a) {
      if (a <= 0) return; var R = r + 4, sp = sprite("ion" + sym + col.join() + r.toFixed(2) + isLight(), R * 2, R * 2, function () { ionDraw(P, R, R, r, col, sym, ch, 1); });
      ctx.globalAlpha = a; ctx.drawImage(sp, x - R, y - R, R * 2, R * 2); ctx.globalAlpha = 1;
    }
    function ionDraw(P, x, y, r, col, sym, ch, a) {
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r + 1.2, 0, TAU); ctx.fillStyle = rgb(P.line); ctx.fill();
      var gr = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r); gr.addColorStop(0, rgb(mix(col, P.white, 0.6))); gr.addColorStop(0.5, rgb(col)); gr.addColorStop(1, rgb(mix(col, P.black, 0.38)));
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = gr; ctx.fill();
      var fs = Math.max(7, r * 0.82); ctx.font = "800 " + fs.toFixed(1) + "px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 2; var tw = ctx.measureText(sym).width; ctx.fillText(sym, x - fs * 0.18, y + fs * 0.36);
      ctx.font = "800 " + (fs * 0.72).toFixed(1) + "px Inter, system-ui, sans-serif"; ctx.fillText(ch, x - fs * 0.18 + tw / 2 + fs * 0.26, y - fs * 0.1); ctx.shadowBlur = 0; ctx.textAlign = "left"; ctx.globalAlpha = 1;
    }
    // GABA as a skeletal formula: H3N+ – CH2 – CH2 – CH2 – C(=O)O−
    function gabaSkel(P, g, x, y, ang, a) {
      if (a <= 0) return; var b0 = Math.max(9.5, g.sc * 3.3) * (opts.gabaSize || 1), E = b0 * 4.2;
      var sp = sprite("gaba" + b0.toFixed(2) + isLight(), E * 2, E * 2, function () { gabaSkelDraw(P, g, E, E, 0, 1); });
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(sp, -E, -E, E * 2, E * 2); ctx.restore(); ctx.globalAlpha = 1;
    }
    function gabaSkelDraw(P, g, x, y, ang, a) {
      var b = Math.max(9.5, g.sc * 3.3) * (opts.gabaSize || 1), c30 = Math.cos(Math.PI / 6), s30 = 0.5, vx = [], light = isLight();
      for (var i = 0; i < 5; i++) vx.push([i * b * c30, (i % 2 ? -1 : 0) * b * s30]);
      var cx0 = vx[4][0] / 2 + b * 0.25, cy0 = -b * 0.2;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.translate(-cx0, -cy0); ctx.globalAlpha = a; ctx.lineCap = "round"; ctx.lineJoin = "round";
      var C = vx[4], O1 = [C[0] + b * c30, C[1] - b * s30], O2 = [C[0], C[1] + b];
      function bonds(wd, col) { ctx.lineWidth = wd; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(vx[0][0] + b * 0.32, vx[0][1] - b * 0.18); for (var j = 1; j < 5; j++) ctx.lineTo(vx[j][0], vx[j][1]); ctx.lineTo(O2[0], O2[1] - b * 0.3); ctx.stroke();
        ctx.beginPath(); var nx = -(O1[1] - C[1]) / b, ny = (O1[0] - C[0]) / b; ctx.moveTo(C[0] + nx * 1.6, C[1] + ny * 1.6); ctx.lineTo(O1[0] - b * 0.28 + nx * 1.6, O1[1] + b * 0.16 + ny * 1.6); ctx.moveTo(C[0] - nx * 1.6, C[1] - ny * 1.6); ctx.lineTo(O1[0] - b * 0.28 - nx * 1.6, O1[1] + b * 0.16 - ny * 1.6); ctx.stroke(); }
      bonds(5, light ? "rgba(255,255,255,.95)" : rgba(P.line, 0.95)); bonds(1.8, rgb(P.gC));
      ctx.font = "800 " + Math.round(b * 0.95) + "px Inter, system-ui, sans-serif"; ctx.lineWidth = 3.5; ctx.strokeStyle = light ? "rgba(255,255,255,.95)" : rgba(P.line, 0.95);
      function lab(s, xx, yy, col, al) { ctx.textAlign = al; ctx.strokeText(s, xx, yy); ctx.fillStyle = rgb(col); ctx.fillText(s, xx, yy); }
      lab("H₃N⁺", vx[0][0] + b * 0.38, vx[0][1] + b * 0.34, P.gN, "right"); lab("O", O1[0] + b * 0.02, O1[1] + b * 0.32, P.gO, "left"); lab("O⁻", O2[0], O2[1] + b * 0.62, P.gO, "center");
      ctx.textAlign = "left"; ctx.restore(); ctx.globalAlpha = 1;
    }
    function gabaCPK(P, g, x, y, ang, a) {
      var c = Math.cos(ang), s = Math.sin(ang), K = g.sc * 1.9, pts = M.gaba.map(function (at) { var dx = at.x - M.gc[0], dy = at.y - M.gc[1]; return [x + (dx * c - dy * s) * K, y - (dx * s + dy * c) * K, at.el]; });
      ctx.globalAlpha = a; ctx.lineCap = "round"; var bonds = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]];
      ctx.strokeStyle = rgb(P.line); ctx.lineWidth = g.sc * 0.9 + 2.4; ctx.beginPath(); bonds.forEach(function (bd) { ctx.moveTo(pts[bd[0]][0], pts[bd[0]][1]); ctx.lineTo(pts[bd[1]][0], pts[bd[1]][1]); }); ctx.stroke();
      ctx.strokeStyle = rgb(mix(P.gC, P.white, 0.3)); ctx.lineWidth = g.sc * 0.9; ctx.stroke();
      pts.slice().sort(function (p1, p2) { return p1[1] - p2[1]; }).forEach(function (q) { var col = q[2] === "N" ? P.gN : q[2] === "O" ? P.gO : P.gC, r = (q[2] === "C" ? 1.15 : 1.3) * g.sc;
        ctx.beginPath(); ctx.arc(q[0], q[1], r + 1, 0, TAU); ctx.fillStyle = rgb(P.line); ctx.fill();
        var gr = ctx.createRadialGradient(q[0] - r * 0.35, q[1] - r * 0.4, r * 0.1, q[0], q[1], r); gr.addColorStop(0, rgb(mix(col, P.white, 0.6))); gr.addColorStop(0.55, rgb(col)); gr.addColorStop(1, rgb(mix(col, P.black, 0.35)));
        ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.fillStyle = gr; ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    function drawLigands(P, g, st, t) {
      var col = { na1: P.na, na2: P.na, cl: P.cl, gaba: P.gC };
      ["cl", "na2", "na1", "gaba"].forEach(function (k) {
        var L = ligPos(k, u, st, g), x = L.p[0], y = L.p[1], tr = trails[k] || (trails[k] = []);
        tr.unshift([x, y]); if (tr.length > 7) tr.pop();
        if (L.a <= 0.01) return;
        if (opts.trails !== false) for (var i = 2; i < tr.length; i++) { var q = tr[i]; if (Math.hypot(q[0] - x, q[1] - y) < 2) continue; ctx.beginPath(); ctx.arc(q[0], q[1], (k === "gaba" ? 3.4 : k === "cl" ? 2.6 : 2.1) * g.sc * (1 - i / 9), 0, TAU); ctx.fillStyle = rgba(col[k], 0.16 * L.a * (1 - i / 8)); ctx.fill(); }
        var halo = 0.14 + 0.3 * L.m; ctx.beginPath(); ctx.arc(x, y, (k === "gaba" ? 6.4 : k === "cl" ? 4.8 : 4.2) * g.sc, 0, TAU); ctx.fillStyle = rgba(col[k], halo * L.a * (isLight() ? 0.6 : 0.5)); ctx.fill();
        var tumble = u < 2.8 || u > 11.4 ? Math.sin(t * 0.7) * 0.3 : 0;
        if (k === "gaba") (opts.gaba === "cpk" ? gabaCPK : gabaSkel)(P, g, x, y, tumble, L.a);
        else if (k === "cl") ion(P, x, y, 3.3 * g.sc, P.cl, "Cl", "−", L.a);
        else ion(P, x, y, 2.7 * g.sc, P.na, "Na", "+", L.a);
      });
    }

    // ---------- frame ----------
    function draw(t, dt) {
      if (!W || !H || host.hidden) return;
      var P = pal(isLight()), g = geom(), lw = Math.max(0.9, g.sc * 0.32), rot0 = rotator(0.5, 0.12);
      var bk = Math.round(YAW() / 0.06) + ":" + Math.round(PITCH() / 0.06); if (!band || bk !== bandKey) { band = silhouette(rotator(YAW(), PITCH())); bandKey = bk; mem.key = ""; }
      advance(dt);
      var w = cycleW(u), w2 = cycleW(u + 0.15), amp = opts.amp == null ? 3 : opts.amp;
      act = [clamp(Math.abs(w2[1] - w[1]) / 0.1, 0, 1), clamp(Math.abs(w2[0] - w[0]) / 0.1, 0, 1)];
      morph(M, w[0], w[1], amp);
      var rot = rotator(YAW(), PITCH()), st = sitesXY(rot, g), mp = null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      // one body: the whole scene comes into focus together, nothing assembles from parts
      var fi = opts.intro > 0 && !reduced() ? clamp(intro / opts.intro, 0, 1) : 1; intro += dt;
      membranes(P, g, t, lw, mp);
      ctx.globalAlpha = ease(fi * 1.6); ctx.drawImage(mem.back, 0, 0, W, H); ctx.globalAlpha = 1;
      var pk = [w[0].toFixed(3), w[1].toFixed(3), act[0].toFixed(2), act[1].toFixed(2), YAW().toFixed(3), PITCH().toFixed(3), isLight(), W, H, opts.gates, opts.zoom, amp, opts.rim].join(), pc = memLayer("prot");
      if (pk !== mem.pk) { mem.pk = pk; var keep = ctx, px = pc.getContext("2d"); px.setTransform(dpr, 0, 0, dpr, 0, 0); px.clearRect(0, 0, W, H); ctx = px; drawProtein(P, g, rot, lw, w); ctx = keep; }
      if (fi < 1) { ctx.filter = "blur(" + ((1 - ease(fi)) * 7).toFixed(1) + "px)"; ctx.globalAlpha = ease(fi); }
      ctx.drawImage(pc, 0, 0, W, H); ctx.filter = "none"; ctx.globalAlpha = 1;
      drawGhost(P, g, rot, amp);
      ctx.globalAlpha = ease(fi * 1.6); ctx.drawImage(mem.front, 0, 0, W, H); ctx.globalAlpha = 1;
      if (fi >= 1) { drawArrows(P, g, rot, amp); drawLigands(P, g, st, t); }
      labelS(P, "extracellular", 14, 66); labelS(P, "cytoplasm", 14, Math.min(H - 150, g.cy + (HEADY * LS() + 14) * g.sc));
      var s2 = stepOf(u), ph = phaseOf(u); if (s2 + ph !== lastStep) { lastStep = s2 + ph; if (opts.onState) opts.onState(s2, ph); }
      if (opts.onFrame) opts.onFrame(u, w, act, ph);
    }
    function yaw() { return 0.5; }
    function advance(dt) {
      var now = performance.now();
      if (!drag) { vYaw += wYaw * dt; vPitch = clamp(vPitch + wPitch * dt, -0.5, 0.5); var k = Math.exp(-3.2 * dt); wYaw *= k; wPitch *= k;
        if (Math.abs(vPitch) > 0.001 && Math.abs(wPitch) < 0.05) vPitch *= Math.exp(-0.6 * dt); }
      if (tween) { tween.f = Math.min(1, tween.f + dt / tween.d); u = (tween.a + tween.delta * eio(tween.f) + 16) % 16; if (tween.f >= 1) { tween = null; mode = "hold"; hold = now + (opts.holdMs || 4000); } return; }
      if (mode === "hold") { if (now > hold) mode = "auto"; else return; }
      var slow = opts.slowmo == null ? 0.55 : opts.slowmo, m = Math.max(act[0], act[1]);
      u = (u + dt * (opts.speed == null ? 0.7 : opts.speed) * (1 - slow * m)) % 16;
    }
    function nearestRest(dir) { var best = null; ["out", "occ", "in"].forEach(function (k) { var d = ((REST[k] - u) % 16 + 24) % 16 - 8; if (dir && Math.sign(d) !== Math.sign(dir) && Math.abs(d) > 0.4) d += 16 * Math.sign(dir); if (!best || Math.abs(d) < Math.abs(best[1])) best = [k, d]; }); return best; }
    function settle() { vel = 0; var b = nearestRest(0); tween = { a: u, delta: b[1], f: 0, d: 0.8 + Math.abs(b[1]) * 0.2 }; }
    function goTo(k) { var d = ((REST[k] - u) % 16 + 24) % 16 - 8; if (Math.abs(d) < 0.05) return; tween = { a: u, delta: d, f: 0, d: Math.max(0.9, Math.abs(d) * 0.42) }; vel = 0; if (reduced()) { u = REST[k]; tween = null; mode = "hold"; hold = performance.now() + 1e9; draw(30, 0); } }

    // pointer: drag turns the protein in 3D (yaw freely, pitch a little), with inertia on release; the cycle is never touched
    cv.addEventListener("pointerdown", function (e) { if (drag) return; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), id: e.pointerId }; wYaw = wPitch = 0; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener("pointermove", function (e) { if (!drag || e.pointerId !== drag.id) return; var now = performance.now(), dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, dtt = Math.max(8, now - drag.lt) / 1000;
      vYaw += dx * 0.0105; vPitch = clamp(vPitch - dy * 0.006, -0.5, 0.5); wYaw = wYaw * 0.5 + (dx * 0.0105 / dtt) * 0.5; wPitch = wPitch * 0.5 + (-dy * 0.006 / dtt) * 0.5;
      drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now; if (reduced()) draw(30, 0); });
    function up(e) { if (!drag || (e && e.pointerId !== drag.id)) return; if (performance.now() - drag.lt > 90) { wYaw = wPitch = 0; } wYaw = clamp(wYaw, -4, 4); wPitch = clamp(wPitch, -2, 2); drag = null; }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

    function frame(now) { id = 0; if (!on) return; var dt = Math.min(0.1, (now - (last || now)) / 1000) || 0.016; if (now - last > 28) { last = now; draw((now - t0) / 1000, dt); } id = raf(frame); }
    fit(); new ResizeObserver(function () { fit(); if (!on || reduced()) draw(30, 0); }).observe(host);
    new MutationObserver(function () { mem.pk = ""; if (!on || reduced()) draw(30, 0); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    var api = { goTo: goTo, resetView: function () { wYaw = -vYaw * 2; wPitch = -vPitch * 2; }, replay: function () { intro = 0; }, redraw: function () { band = null; fit(); draw(30, 0); }, state: function () { return stepOf(u); }, phase: function () { return phaseOf(u); }, u: function () { return u; } };
    if (reduced()) { u = REST.occ; mode = "hold"; hold = performance.now() + 1e9; draw(30, 0); return api; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { var now = performance.now();
      if (e.isIntersecting) { on = true; last = 0; if (!id) id = raf(frame); } else { on = false; awayAt = now; } }); }, { rootMargin: "25% 0px" }).observe(host);
    return api;
  } };
})();
