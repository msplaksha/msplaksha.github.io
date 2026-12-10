/* MOSAIC research page: one scene per project, drawn in the home cards' style (outlined beads, soft labels, the pointer drives the story).
   Registered on MosaicCardsExtra and mounted with MosaicCards.mount, so they share the cards' frame loop, off-screen pause and reduced motion. Illustrations, not data. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var K = window.MosaicCards.lib, rgb = K.rgb, rgba = K.rgba, mix = K.mix, clamp = K.clamp, ease = K.ease, rng = K.rng,
    txt = K.txt, group = K.group, blobAt = K.blobAt, lipids = K.lipids;
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }
  function unit(W, H) { return Math.min(W / 334, H / 110); }
  function hint(c, s, P, msg, H, y) { if (!s.hover) return; y = y || H - 7; var w = window.MosaicCards.lib.measure(msg, "700 9.5px Inter, system-ui, sans-serif");
    c.fillStyle = rgba(P.bg, 0.85); c.beginPath(); c.roundRect(3, y - 11, w + 10, 15, 4); c.fill(); txt(c, msg, 8, y, 9.5, rgb(P.gold), "left", 700); }
  function bilayer(c, P, x0, x1, yTop, u, t, lw) { lipids(c, P, x0, x1, yTop, u, t, lw, true); lipids(c, P, x0, x1, yTop + 22 * u, u, t + 1, lw, false); }

  // Blood-brain barrier: drugs bounce off the endothelium unless a transporter carries them through. The pointer guides one.
  function bbb(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), mT = H * 0.38, mB = mT + 22 * u, tx = W * 0.64, cyc = (t * 0.32) % 1, out = cyc < 0.5;
    c.fillStyle = rgba(P.red, 0.07); c.fillRect(0, 0, W, mT - 2); c.fillStyle = rgba(P.lav, 0.06); c.fillRect(0, mB + 2, W, H - mB);
    bilayer(c, P, 4, tx - 22 * u, mT, u, t, lw); bilayer(c, P, tx + 22 * u, W - 4, mT, u, t, lw);
    // transporter: two bead columns that open to the blood, then to the brain
    var open = out ? ease(Math.min(1, cyc * 6)) * (1 - ease((cyc - 0.4) * 10)) : ease(Math.min(1, (cyc - 0.5) * 6)) * (1 - ease((cyc - 0.9) * 10));
    [-1, 1].forEach(function (sd) { var pts = []; for (var k = 0; k <= 6; k++) { var f = k / 6, w = 4 * u + open * 7 * u * (out ? 1 - f : f), y = mT - 6 * u + f * (mB - mT + 12 * u);
      pts.push([tx + sd * (w + 3 * u), y, 3.6 * u]); pts.push([tx + sd * (w + 9 * u), y + 2 * u, 3.4 * u]); } group(c, pts, sd < 0 ? P.teal : mix(P.teal, P.blue, 0.35), lw, P); });
    if (!s.dr) { var r = rng(4); s.dr = []; for (var i = 0; i < 9; i++) s.dr.push({ x: r() * W, y: 6 + r() * (mT - 14), vx: (r() - 0.5) * 30, vy: (r() - 0.5) * 30, st: 0, a: 0 }); }
    var carried = s.dr.some(function (d) { return d.st === 1; }), near = null, best = 1e9;
    if (s.hover && s.my < mT) s.dr.forEach(function (d) { var dd = Math.hypot(d.x - s.mx, d.y - s.my); if (d.st === 0 && dd < best) { best = dd; near = d; } });
    s.dr.forEach(function (d) {
      if (d.st === 0) {
        if (d === near) { d.vx += (s.mx - d.x) * dt * 6; d.vy += (s.my - d.y) * dt * 6; d.vx *= 0.9; d.vy *= 0.9; }
        else { d.vx += (Math.random() - 0.5) * 60 * dt; d.vy += (Math.random() - 0.5) * 60 * dt; d.vx *= 0.985; d.vy *= 0.985; }
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.x < 4 || d.x > W - 4) { d.vx *= -1; d.x = clamp(d.x, 4, W - 4); }
        if (d.y < 5) { d.vy = Math.abs(d.vy); }
        if (d.y > mT - 7 * u) { d.y = mT - 7 * u; d.vy = -Math.abs(d.vy) - 8; }
        if (out && open > 0.6 && !carried && Math.abs(d.x - tx) < 10 * u && d.y > mT - 14 * u) { d.st = 1; carried = true; }
      } else if (d.st === 1) { d.x += (tx - d.x) * dt * 5; d.y += ((out ? mT + 4 * u : mB + 4 * u) - d.y) * dt * 3; if (!out && open > 0.6 && d.y > mB) { d.st = 2; d.vy = 16; d.vx = (Math.random() - 0.5) * 18; } }
      else { d.x += d.vx * dt; d.y += d.vy * dt; d.vy *= 0.99; d.a += dt; if (d.a > 3 || d.y > H + 6) { d.st = 0; d.a = 0; d.x = Math.random() * W * 0.5; d.y = 8; d.vy = 10; } }
      var al = d.st === 2 ? clamp(1 - (d.a - 2) / 1, 0, 1) : 1, cr = 2.3 * u;
      group(c, [[d.x - cr, d.y, cr], [d.x + cr, d.y - cr * 0.6, cr], [d.x + cr * 0.3, d.y + cr, cr * 0.9]], d === near ? P.gold : P.orange, lw, P, al);
    });
    if (H > 90) { txt(c, "BLOOD", 8, 12, 8.5, P.muted, "left", 700); txt(c, "BRAIN", 8, H - (s.hover ? 18 : 7), 8.5, P.muted, "left", 700); txt(c, "transporter", tx, mB + 18 * u, 8.5, P.text, "center"); }
    hint(c, s, P, "you're steering a drug to the transporter", H);
  }

  // Cytokine meets its receptor; the bond sends a signal into the cell. Pull the cytokine with the pointer to feel the bond's force.
  function cytokine(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), mY = H * 0.8, rx = W * 0.5, site = [rx, H * 0.34];
    bilayer(c, P, 4, W - 4, mY, u, t, lw);
    var arm = function (sd, col) { var pts = []; for (var k = 0; k <= 7; k++) { var f = k / 7, y = mY - 2 * u - f * (mY - site[1] - 8 * u), x = rx + sd * (5 * u + Math.pow(f, 2) * 11 * u); pts.push([x, y, 3.8 * u]); } group(c, pts, col, lw, P); };
    arm(-1, P.lav); arm(1, P.blue);
    if (!s.ck) s.ck = { x: -20, y: H * 0.2, st: 0, bt: 0, f: 0, pulses: [] };
    var k = s.ck, pull = s.hover && k.st === 1;
    if (k.st === 0) { k.x += (site[0] - k.x) * dt * 1.6; k.y += (site[1] - k.y) * dt * 1.6 + Math.sin(t * 3) * 0.3; if (Math.hypot(k.x - site[0], k.y - site[1]) < 2 * u) { k.st = 1; k.bt = t; } }
    else if (k.st === 1) {
      if (t - k.bt > 0.4 && (t - k.bt) % 1.3 < dt) k.pulses.push({ a: 0 });
      var dx = pull ? s.mx - site[0] : 0, dy = pull ? s.my - site[1] : 0, d = Math.hypot(dx, dy); k.f = d * 0.55 / u;
      k.x = site[0] + dx * 0.18; k.y = site[1] + dy * 0.18;
      if (k.f > 40 || (!pull && t - k.bt > 6)) { k.st = 2; k.broke = pull ? Math.round(k.f) : 0; k.bt = t; k.vx = pull ? dx * 0.6 : 40; k.vy = pull ? dy * 0.6 : -30; }
    } else { k.x += k.vx * dt; k.y += k.vy * dt; if (t - k.bt > 2.2) { k.st = 0; k.x = -20; k.y = H * 0.2; } }
    k.pulses = k.pulses.filter(function (p) { p.a += dt * 0.9; var y = site[1] + 6 * u + p.a * (H - site[1]); if (y > H) return false;
      c.strokeStyle = rgba(P.gold, 0.8 * (1 - p.a)); c.lineWidth = 1.5; c.beginPath(); c.arc(rx, y, 3 + p.a * 6, 0, TAU); c.stroke(); return true; });
    if (pull) { c.setLineDash([3, 3]); c.strokeStyle = rgb(P.gold); c.lineWidth = 1.2; c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(s.mx, s.my); c.stroke(); c.setLineDash([]);
      txt(c, Math.round(k.f) + " pN", clamp(s.mx + 8, 4, W - 40), clamp(s.my - 6, 10, H - 4), 10, rgb(P.gold), "left", 800); }
    blobAt(c, 21, 12, k.x, k.y, 9 * u, P.pink, lw, P, k.st === 2 ? clamp(1 - (t - k.bt) / 2, 0, 1) : 1, 1.1, 0.9);
    if (k.st === 2 && k.broke) txt(c, "bond broke at " + k.broke + " pN", W - 8, 14, 9.5, rgb(P.gold), "right", 700);
    if (H > 90) { if (!s.hover) txt(c, "cytokine", 8, 14, 8.5, P.muted, "left", 700); txt(c, "receptor", rx + 22 * u, mY - 18 * u, 8.5, P.text); }
    hint(c, s, P, "pull the cytokine off its receptor", H, 15);
  }

  // DgoR: a sugar binds one end of the repressor; the change travels through the protein and it lets go of the DNA, switching the gene on.
  function allostery(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), dY = H * 0.8, A = s.al || (s.al = { st: 0, bt: 0, ex: W * 0.9, ey: H * 0.12, lift: 0, m: [] });
    var s1 = [], s2 = []; for (var x = 4; x < W; x += 4.6 * u) { var a = x * 0.08 + t * 0.8; s1.push([x, dY - 3 * u + Math.sin(a) * 2 * u, 2.6 * u]); s2.push([x + 2 * u, dY + 3 * u - Math.sin(a) * 2 * u, 2.6 * u]); }
    group(c, s2, P.sand, lw, P); group(c, s1, P.orange, lw, P);
    var cx = W * 0.44, pocket = [cx - 13 * u, dY - 36 * u - A.lift];
    // the sugar: drifts in, or follows the pointer
    var tgt = s.hover ? [s.mx, s.my] : A.st === 0 ? pocket : [W * 0.92, H * 0.1];
    if (A.st !== 1) { A.ex += (tgt[0] - A.ex) * dt * (s.hover ? 6 : 0.7); A.ey += (tgt[1] - A.ey) * dt * (s.hover ? 6 : 0.7); }
    if (A.st === 0 && Math.hypot(A.ex - pocket[0], A.ey - pocket[1]) < 7 * u) { A.st = 1; A.bt = t; }
    var since = t - A.bt, wave = A.st === 1 ? clamp(since / 1.1, 0, 1) : 0;
    if (A.st === 1) { A.ex = pocket[0]; A.ey = pocket[1]; A.lift += ((wave >= 1 ? 16 * u : 0) - A.lift) * dt * 4; if (since > 5.5) { A.st = 2; A.bt = t; } }
    else { A.lift += (0 - A.lift) * dt * 3; if (A.st === 2 && since > 2.5 && A.lift < 1) A.st = 0; }
    var free = A.lift > 10 * u;
    if (free && Math.random() < dt * 3) A.m.push({ x: cx + 26 * u, a: 0 });
    A.m = A.m.filter(function (m) { m.a += dt; m.x += dt * 30 * u; var pts = []; for (var i = 0; i < 4; i++) pts.push([m.x - i * 4.4 * u, dY - 12 * u - m.a * 6 * u + Math.sin(m.a * 3 + i) * u, 2.4 * u]); group(c, pts, P.green, lw, P, clamp(1.6 - m.a / 2, 0, 1)); return m.a < 3.2; });
    [[-1, 11], [1, 13]].forEach(function (h) { var x = cx + h[0] * 11 * u, y = dY - 19 * u - A.lift;
      blobAt(c, h[1], 12, x, y, 12 * u, P.blue, lw, P, 1, 0.9, 1.25);
      if (wave > 0) { var top = y - 18 * u, bot = y + 18 * u, front = top + (bot - top) * wave; c.save(); c.beginPath(); c.rect(0, top, W, front - top); c.clip(); blobAt(c, h[1], 12, x, y, 12 * u, mix(P.blue, P.gold, 0.55), lw, P, 1, 0.9, 1.25); c.restore(); } });
    c.strokeStyle = rgba(P.wire, 0.5); c.lineWidth = 1; c.beginPath(); c.arc(pocket[0], pocket[1], 5 * u, 0, TAU); c.stroke();
    var er = 2.4 * u; group(c, [[A.ex - er, A.ey, er], [A.ex + er, A.ey, er], [A.ex, A.ey - er * 1.4, er]], P.gold, lw, P);
    if (H > 90) { txt(c, "DgoR", cx + 30 * u, dY - 26 * u - A.lift, 9, P.text, "left", 700); txt(c, free ? "gene on" : "gene off", W - 8, dY - 14 * u, 9, free ? rgb(P.green) : P.muted, "right", 700); txt(c, "sugar", A.ex + 8 * u, A.ey - 6 * u, 8.5, P.muted); }
    hint(c, s, P, "drop the sugar into the pocket", H);
  }

  // Explainable peptide design: the model's attribution over each residue; pointing at a residue swaps it for alanine and the prediction answers.
  function peptide(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), SEQ = "KWLRRIFGAVKP", IMP = [0.55, 0.8, 0.25, 0.7, 0.6, 0.15, 0.65, -0.2, -0.1, 0.1, 0.45, -0.35];
    var CL = { K: "blue", R: "blue", W: "purple", F: "purple", L: "sand", I: "sand", V: "sand", A: "sand", G: "loop", P: "loop" };
    var n = SEQ.length, x0 = W * 0.06, x1 = W * 0.7, step = (x1 - x0) / (n - 1), y = H * 0.66, base = H * 0.42, scan = clamp(s.it / 2.2, 0, 1);
    var hov = s.hover && s.mx < x1 + step / 2 ? clamp(Math.round((s.mx - x0) / step), 0, n - 1) : -1, act = 0;
    for (var i = 0; i < n; i++) { var imp = i === hov ? 0 : IMP[i]; act += imp; var x = x0 + i * step, shown = clamp((scan * n - i), 0, 1);
      var bh = Math.abs(imp) * 28 * u * shown; c.fillStyle = rgb(imp >= 0 ? P.gold : P.lav); c.globalAlpha = 0.85; c.beginPath(); c.roundRect(x - 3 * u, imp >= 0 ? base - bh : base, 6 * u, Math.max(1, bh), 2); c.fill(); c.globalAlpha = 1; }
    c.strokeStyle = rgba(P.wire, 0.35); c.lineWidth = 1; c.beginPath(); c.moveTo(x0 - 6, base); c.lineTo(x1 + 6, base); c.stroke();
    var pts = []; for (var j = 0; j < n; j++) pts.push([x0 + j * step, y + Math.sin(t * 1.6 + j * 0.8) * 3 * u, 6.2 * u]);
    pts.forEach(function (p, j) { var aa = j === hov ? "A" : SEQ[j]; group(c, [p], P[CL[aa]], lw, P, j === hov ? 1 : 0.95); txt(c, aa, p[0], p[1] + 3.2 * u, 8.5 * u, "rgba(10,10,16,.85)", "center", 800); });
    var full = IMP.reduce(function (a, b) { return a + b; }, 0), v = clamp(act / full, 0, 1.2), mw = Math.min(W * 0.14, 24 * u), mx = W * 0.87 - mw / 2, mh = H * 0.5, my0 = H * 0.2;
    c.strokeStyle = rgba(P.wire, 0.45); c.lineWidth = 1; c.strokeRect(mx, my0, mw, mh);
    c.fillStyle = rgb(v > 0.8 ? P.green : v > 0.6 ? P.gold : P.red); c.fillRect(mx + 2, my0 + mh - (mh - 4) * Math.min(1, v * scan) - 2, mw - 4, (mh - 4) * Math.min(1, v * scan));
    txt(c, "activity", mx + mw / 2, my0 + mh + 12, 8.5, P.muted, "center", 700);
    if (H > 90) txt(c, hov >= 0 ? SEQ[hov] + (hov + 1) + "A: " + (IMP[hov] > 0.4 ? "a key residue" : IMP[hov] < 0 ? "this one was holding it back" : "little effect") : "why the model likes it", x0 - 4, 12, 9, hov >= 0 ? rgb(P.gold) : P.muted, "left", 700);
    hint(c, s, P, "point at a residue to swap it for alanine", H);
  }

  // Hepcidin and iron: iron leaves the gut cell through ferroportin; hepcidin plugs it. Without the pointer the hormone comes and goes; pointing holds it in place.
  function iron(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), mx = W * 0.42, gy = H * 0.5, I = s.fe || (s.fe = { p: [], lvl: 0.5, h: 0 });
    c.fillStyle = rgba(P.sand, 0.05); c.fillRect(0, 0, mx - 22 * u, H); c.fillStyle = rgba(P.red, 0.07); c.fillRect(mx, 0, W, H);
    c.save(); c.translate(mx, 0); c.rotate(Math.PI / 2); bilayer(c, P, 4, gy - 16 * u, 0, u, t, lw); bilayer(c, P, gy + 16 * u, H - 4, 0, u, t, lw); c.restore();
    var plug = s.hover ? 1 : (t % 9) > 5.5 ? 1 : 0; I.h += (plug - I.h) * dt * 3;
    [-1, 1].forEach(function (sd) { var pts = []; for (var k = 0; k <= 5; k++) { var f = k / 5, x = mx - 22 * u + f * 22 * u; pts.push([x, gy + sd * (6 * u + 1.5 * u * Math.sin(t * 2 + k)), 3.6 * u]); pts.push([x, gy + sd * 12 * u, 3.4 * u]); } group(c, pts, P.teal, lw, P); });
    if (Math.random() < dt * 9 && I.p.length < 30) I.p.push({ x: 8 + Math.random() * (mx - 50 * u), y: 10 + Math.random() * (H - 20), st: 0 });
    I.p = I.p.filter(function (q) {
      if (q.st === 0) { q.x += (mx - 26 * u - q.x) * dt * 0.8; q.y += (gy - q.y) * dt * 0.8; if (q.x > mx - 28 * u && I.h < 0.5) q.st = 1; }
      else if (q.st === 1) { q.x += dt * 50 * u; q.y += (gy - q.y) * dt * 6; if (q.x > mx + 18 * u) q.st = 2; }
      else { q.x += dt * 40 * u; q.y += Math.sin(t * 3 + q.x) * 0.4; }
      group(c, [[q.x, q.y, 2.6 * u]], P.orange, lw, P); return q.x < W - 30 * u;
    });
    var flowing = I.p.filter(function (q) { return q.st > 0; }).length; I.lvl = clamp(I.lvl + (flowing * 0.02 - 0.05) * dt, 0.05, 1);
    if (I.h > 0.05) { var hx = mx + 24 * u - I.h * 6 * u, pts = []; for (var i = 0; i < 5; i++) pts.push([hx + i * 4.2 * u, gy - 6 * u + Math.sin(i * 1.3 + t) * 2 * u, 2.7 * u]); group(c, pts, P.pink, lw, P, I.h); }
    var bx = W - 20 * u, bh = H * 0.62, by = H * 0.16; c.strokeStyle = rgba(P.wire, 0.45); c.lineWidth = 1; c.strokeRect(bx, by, 10 * u, bh);
    c.fillStyle = rgba(P.green, 0.18); c.fillRect(bx, by + bh * 0.35, 10 * u, bh * 0.3); c.fillStyle = rgb(P.orange); c.fillRect(bx + 2, by + bh * (1 - I.lvl), 10 * u - 4, bh * I.lvl);
    if (H > 90) { txt(c, "gut cell", 8, 12, 8.5, P.muted, "left", 700); txt(c, "blood", mx + 28 * u, 12, 8.5, P.muted, "left", 700); txt(c, "iron", bx + 5 * u, by + bh + 11, 8, P.muted, "center", 700); if (I.h > 0.5) txt(c, "hepcidin", mx + 26 * u, gy + 22 * u, 8.5, rgb(P.pink), "left", 700); }
    hint(c, s, P, "hold hepcidin in the iron exit", H);
  }

  // Coronary syndrome: DNA, RNA and protein each add a little; together they make a sharper risk call. Point at a layer to see what it adds.
  function cardiac(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.7, u * 0.8), ex = (t * 60) % W, ey = H * 0.17;
    c.lineJoin = "round"; c.beginPath(); for (var x = 0; x <= W * 0.66; x += 2) { var ph = ((x + t * 60) % 90) / 90, v = ph > 0.42 && ph < 0.47 ? -1 : ph > 0.47 && ph < 0.5 ? 0.6 : ph > 0.62 && ph < 0.72 ? -0.25 * Math.sin((ph - 0.62) / 0.1 * Math.PI) : 0; var yy = ey + v * 11 * u; if (x) c.lineTo(x, yy); else c.moveTo(x, yy); }
    c.lineWidth = 3.2; c.strokeStyle = rgb(P.line); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = rgb(P.pink); c.stroke();
    var rows = [["DNA", P.orange, 0.42, 0.12], ["RNA", P.green, 0.6, 0.22], ["protein", P.pink, 0.78, 0.34]], hr = s.hover ? Math.round((s.my / H - 0.42) / 0.18) : -1, score = 0; if (hr > 2 || (s.hover && s.my < H * 0.3)) hr = -1;
    rows.forEach(function (r, i) { var y = H * r[2], on = hr < 0 || hr === i, pts = [], hot = []; for (var k = 0; k < 12; k++) { var x2 = 44 * u + k * (W * 0.5 / 12), big = (k * 7 + i * 3) % 5 === 0; (big ? hot : pts).push([x2, y + Math.sin(t * 1.5 + k + i) * 1.2 * u, (big ? 3.6 : 2.4) * u]); }
      group(c, pts, r[1], lw, P, on ? 0.9 : 0.3); group(c, hot, mix(r[1], P.gold, 0.5), lw, P, on ? 1 : 0.3); txt(c, r[0], 6, y + 3, 8.5, on ? P.text : P.muted, "left", 700);
      if (on) { score += r[3]; hot.forEach(function (h, j) { var f = ((t * 0.5 + j * 0.3 + i * 0.2) % 1), tx = W * 0.82, ty = H * 0.56; c.fillStyle = rgba(P.gold, 0.7 * (1 - f)); c.beginPath(); c.arc(h[0] + (tx - h[0]) * ease(f), h[1] + (ty - h[1]) * ease(f), 1.8 * u, 0, TAU); c.fill(); }); } });
    var gx = W * 0.82, gyy = H * 0.56, R = 23 * u, val = score / 0.68; c.lineCap = "round"; c.lineWidth = 5 * u; c.strokeStyle = rgba(P.wire, 0.25); c.beginPath(); c.arc(gx, gyy, R, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
    c.strokeStyle = rgb(val > 0.9 ? P.gold : P.teal); c.beginPath(); c.arc(gx, gyy, R, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * val); c.stroke();
    txt(c, Math.round(val * 100) + "%", gx, gyy + 4, 11, P.text, "center", 800); txt(c, hr >= 0 ? rows[hr][0] + " alone" : "risk call · all three", gx, gyy + R + 10, 8.5, P.muted, "center", 700);
    hint(c, s, P, "point at a layer to see what it adds", H);
  }

  // ALS: many genes change their expression; only a few are structurally constrained. A scan sorts them; point at a gene to see its links.
  function network(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.6, u * 0.7);
    if (!s.nw || s.nw.W !== W) { var r = rng(17), N = [], tries = 0; while (N.length < 24 && tries++ < 900) { var x = W * 0.05 + r() * W * 0.9, y = H * 0.14 + r() * H * 0.68; if (N.every(function (q) { return Math.hypot(q.x - x, q.y - y) > 26 * u; })) N.push({ x: x, y: y, c: r() < 0.2, p: r() * TAU }); }
      var E = []; N.forEach(function (a, i) { N.map(function (b, j) { return [Math.hypot(a.x - b.x, a.y - b.y), j]; }).sort(function (p, q) { return p[0] - q[0]; }).slice(1, 3).forEach(function (d) { E.push([i, d[1]]); }); }); s.nw = { N: N, E: E, W: W }; }
    var nw = s.nw, sx = ((t * 0.12) % 1.25) * W, hov = -1, bd = 14 * u;
    if (s.hover) nw.N.forEach(function (q, i) { var d = Math.hypot(q.x - s.mx, q.y - s.my); if (d < bd) { bd = d; hov = i; } });
    var nb = {}; if (hov >= 0) nw.E.forEach(function (e) { if (e[0] === hov) nb[e[1]] = 1; if (e[1] === hov) nb[e[0]] = 1; });
    nw.E.forEach(function (e) { var a = nw.N[e[0]], b = nw.N[e[1]], lit = hov >= 0 && (e[0] === hov || e[1] === hov); c.strokeStyle = lit ? rgba(P.gold, 0.8) : rgba(P.wire, 0.22); c.lineWidth = lit ? 1.6 : 1; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); });
    var plain = [], cons = [], dim = [];
    nw.N.forEach(function (q, i) { var seen = q.x < sx, rr = (3.2 + 0.8 * Math.sin(t * 2 + q.p)) * u, p = [q.x, q.y, rr * (i === hov ? 1.35 : 1)];
      (seen ? (q.c ? cons : dim) : plain).push(p); });
    group(c, plain, P.teal, lw, P); group(c, dim, mix(P.teal, P.bg, 0.55), lw, P); group(c, cons, P.gold, lw, P);
    cons.forEach(function (p) { c.strokeStyle = rgba(P.gold, 0.55); c.lineWidth = 1.2; c.beginPath(); c.arc(p[0], p[1], p[2] + 4 * u, 0, TAU); c.stroke(); });
    if (sx < W) { c.strokeStyle = rgba(P.wire, 0.35); c.setLineDash([2, 4]); c.beginPath(); c.moveTo(sx, 4); c.lineTo(sx, H - 4); c.stroke(); c.setLineDash([]); }
    if (hov >= 0) { var q = nw.N[hov]; txt(c, q.x < sx ? (q.c ? "constrained: a rescue candidate" : "changed, not constrained") : "not scanned yet", clamp(q.x, 60, W - 60), q.y - 10 * u, 9, rgb(P.gold), "center", 700); }
    else if (H > 90) txt(c, "◎ constrained   ● expression only", 8, 12, 8.5, P.muted, "left", 700);
    hint(c, s, P, "point at a gene to see its links", H);
  }

  // AISAP: a bone-marrow slide, classified tile by tile; the tally builds the cellularity call. The pointer is a lens.
  function slide(s, c, W, H, t, dt, P) {
    var u = unit(W, H), lw = Math.max(0.6, u * 0.7), CLS = [["blast", "red"], ["myeloid", "orange"], ["erythroid", "pinkD"], ["lymphoid", "blue"]], tw = 30 * u, cols = Math.ceil(W * 0.74 / tw), rows = Math.ceil(H / tw);
    if (!s.sl || s.sl.W !== W) { var r = rng(29), C = []; for (var i = 0, tries = 0; i < 46 && tries < 600; tries++) { var cx = 6 + r() * (W * 0.74 - 12), cy = 6 + r() * (H - 12); if (C.some(function (q) { return Math.hypot(q.x - cx, q.y - cy) < 17 * u; })) continue; C.push({ x: cx, y: cy, k: Math.floor(Math.pow(r(), 1.6) * 4), sd: 30 + i, rr: 3.6 + r() * 2 }); i++; } s.sl = { C: C, W: W }; }
    var cyc = (t * 1.6) % (cols * rows + 8), done = Math.floor(cyc), tally = [0, 0, 0, 0];
    c.fillStyle = rgba(P.pink, 0.05); c.fillRect(0, 0, W * 0.74, H);
    s.sl.C.forEach(function (q) { var ti = Math.floor(q.y / tw) * cols + Math.floor(q.x / tw), seen = ti < done; if (seen) tally[q.k]++;
      blobAt(c, q.sd, 5, q.x, q.y, q.rr * u, mix(P.pink, P.bg, 0.35), lw, P, 0.9); group(c, [[q.x + u, q.y, q.rr * 0.45 * u]], P.purple, lw, P);
      if (seen) { c.strokeStyle = rgb(P[CLS[q.k][1]]); c.lineWidth = 1.2; c.beginPath(); c.arc(q.x, q.y, q.rr * u + 2, 0, TAU); c.stroke(); } });
    if (done < cols * rows) { var tx = (done % cols) * tw, ty = Math.floor(done / cols) * tw; c.strokeStyle = rgb(P.gold); c.lineWidth = 1.5; c.strokeRect(tx + 0.5, ty + 0.5, tw - 1, tw - 1); }
    var bx = W * 0.79, bw = W * 0.18, max = Math.max(1, Math.max.apply(null, tally));
    CLS.forEach(function (k, i) { var y = H * 0.2 + i * H * 0.18; txt(c, k[0], bx, y, 8, P.muted, "left", 700); c.fillStyle = rgb(P[k[1]]); c.fillRect(bx, y + 3, bw * tally[i] / max, 5 * u); });
    if (s.hover && s.mx < W * 0.74) { var L = 20 * u, near = null, nd = L; s.sl.C.forEach(function (q) { var d = Math.hypot(q.x - s.mx, q.y - s.my); if (d < nd) { nd = d; near = q; } });
      c.strokeStyle = rgba(P.wire, 0.8); c.lineWidth = 1.5; c.beginPath(); c.arc(s.mx, s.my, L, 0, TAU); c.stroke(); if (near) txt(c, CLS[near.k][0], clamp(s.mx, 30, W * 0.74 - 30), s.my - L - 4, 9.5, rgb(P.gold), "center", 800); }
    hint(c, s, P, "the lens names the cell under it", H);
  }

  // Mutation hotspots: reads pile up over a sequence; at the hotspots the reads disagree with the reference. Point at a column to read it.
  function hotspots(s, c, W, H, t, dt, P) {
    var u = unit(W, H), bc = K.baseCol, cw = 11 * u, n = Math.floor(W / cw), off = Math.floor(t * 1.2), B = "ACGT", HOT = { 7: "T", 19: "A", 26: "G" };
    var ref = function (i) { return B[Math.floor(hash(i * 13 + 5) * 4)]; }, hc = s.hover ? Math.floor(s.mx / cw) : -1;
    for (var j = 0; j < n; j++) { var i = j + off, b = ref(i), hot = HOT[i % 31]; K.tile(c, j * cw, H * 0.08, cw, 13 * u, bc(b, P), b, j === hc ? 1 : 0.8, P);
      for (var rr = 0; rr < 5; rr++) { var y = H * 0.3 + rr * 9 * u, cover = hash(i * 7 + rr * 1013) < 0.82; if (!cover) continue; var alt = hot && rr % 2 === 0;
        c.fillStyle = alt ? rgb(bc(hot, P)) : rgba(P.wire, j === hc ? 0.5 : 0.25); c.fillRect(j * cw + 1, y, cw - 2, 6 * u); }
      if (hot) { var fi = 0.35 + 0.1 * Math.sin(t + i), fg = 0.06; c.fillStyle = rgb(P.gold); c.fillRect(j * cw + 1, H - 6 - fi * 55 * u, cw / 2 - 1, fi * 55 * u); c.fillStyle = rgb(P.lav); c.fillRect(j * cw + cw / 2, H - 6 - fg * 55 * u, cw / 2 - 1, Math.max(2, fg * 55 * u));
        c.strokeStyle = rgba(P.gold, 0.6); c.lineWidth = 1.2; c.strokeRect(j * cw + 0.5, H * 0.08 - 2, cw - 1, H * 0.3 + 46 * u - H * 0.08); } }
    if (hc >= 0) { var hi = hc + off, hb = HOT[hi % 31]; txt(c, hb ? ref(hi) + ">" + hb + " · a hotspot, more often seen here" : "position " + (hi + 1) + " · matches the reference", 8, H - 7, 9.5, rgb(P.gold), "left", 700); }
    else if (H > 90) { var lx = W - 96; c.fillStyle = rgb(P.gold); c.fillRect(lx, H - 13, 6, 6); txt(c, "India", lx + 9, H - 7, 8.5, P.muted, "left", 700); c.fillStyle = rgb(P.lav); c.fillRect(lx + 46, H - 13, 6, 6); txt(c, "global", lx + 55, H - 7, 8.5, P.muted, "left", 700); }
  }

  window.MosaicCardsExtra = Object.assign(window.MosaicCardsExtra || {}, { bbb: bbb, cytokine: cytokine, allostery: allostery, peptide: peptide, iron: iron, cardiac: cardiac, network: network, slide: slide, hotspots: hotspots });
})();
