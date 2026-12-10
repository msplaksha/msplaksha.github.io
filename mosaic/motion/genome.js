/* MOSAIC hero, Genomics tab: chromosome -> gene -> letters -> reads -> the variant -> codon -> protein -> people. Reads are simulated; sequences and ClinVar classifications are real. Options in window.MosaicHero.genOpts. */
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var CODE = (function () { var b = "TCAG", aa = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG", T = {}, i = 0; for (var x = 0; x < 4; x++) for (var y = 0; y < 4; y++) for (var z = 0; z < 4; z++) T[b[x] + b[y] + b[z]] = aa[i++]; return T; })();
  var AA3 = { A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", E: "Glu", Q: "Gln", G: "Gly", H: "His", I: "Ile", L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "Stop" };
  var LOCI = [
    { g: "BRCA1", chr: "chr17", band: 0.52, nex: 22, hiEx: 3, ctx: "CCAGAAGAAAGGGCCTTCACAGTGTCCTTTATGTAAGAATGATAT", ref: "T", alt: "G", c: "c.181T>G", cn: 181, n: 61, len: 1863, cv: 17661,
      dom: [[1, 109, "RING"], [1650, 1857, "BRCT"]], risk: [55, 72, 13], riskWho: "women with a harmful BRCA1 variant", riskBase: "women overall", riskWhat: "breast cancer by their 70s" },
    { g: "BRCA1", chr: "chr17", band: 0.52, nex: 22, hiEx: 15, ctx: "CTGAAATATTTTCTAGGAATTGCGGGAGGAAAATGGGTAGTTAGC", ref: "C", alt: "A", c: "c.5123C>A", cn: 5123, n: 1708, len: 1863, cv: 55407,
      dom: [[1, 109, "RING"], [1650, 1857, "BRCT"]], risk: [55, 72, 13], riskWho: "women with a harmful BRCA1 variant", riskBase: "women overall", riskWhat: "breast cancer by their 70s" },
    { g: "BRCA2", chr: "chr13", band: 0.28, nex: 26, hiEx: 17, ctx: "AGTGGCCATTATTGAACTTACAGATGGGTGGTATGCTGTTAAGGC", ref: "G", alt: "C", c: "c.8167G>C", cn: 8167, n: 2723, len: 3418, cv: 52515,
      dom: [[2479, 3190, "DNA-binding"]], risk: [45, 69, 13], riskWho: "women with a harmful BRCA2 variant", riskBase: "women overall", riskWhat: "breast cancer by their 70s" },
    { g: "TP53", chr: "chr17", band: 0.09, nex: 10, hiEx: 3, ctx: "CACATGACGGAGGTTGTGAGGCGCTGCCCCCACCATGAGCGCTGC", ref: "G", alt: "A", c: "c.524G>A", cn: 524, n: 175, len: 393, cv: 12374,
      dom: [[94, 292, "DNA-binding"]], risk: [70, 90, 40], riskWho: "people with Li-Fraumeni (men to women)", riskBase: "people overall", riskWhat: "a cancer in their lifetime" }];
  LOCI.forEach(function (L) { var p = (L.cn - 1) % 3; L.s0 = 22 - p; L.cod = L.ctx.slice(L.s0, L.s0 + 3); L.codAlt = L.cod.slice(0, p) + L.alt + L.cod.slice(p + 1); L.aa = AA3[CODE[L.cod]]; L.aaAlt = AA3[CODE[L.codAlt]]; L.pr = L.aa + L.n + L.aaAlt; });
  var PACE = 1.25, DUR = { 5: 8, 6: 8.8, 7: 10, 8: 10.5, 9: 12.5 };
  // the words live in index.html, in <template id="hero-text">, so they can be edited without touching this file
  var WORDS = document.getElementById("hero-text"), CHAP = [], NOTE = "";
  if (WORDS) { WORDS = WORDS.content; CHAP = [].map.call(WORDS.querySelectorAll("[data-chapters] li"), function (li) { return li.textContent.trim(); });
    NOTE = (WORDS.querySelector("[data-genomics-note]") || {}).innerHTML || "";
    LOCI.forEach(function (L) { var ol = WORDS.querySelector('[data-variant="' + L.c + '"]'); L.lines = ol ? [].map.call(ol.children, function (li) { return li.innerHTML.trim(); }) : [];
      if (L.lines.length && NOTE) L.lines[L.lines.length - 1] += " " + NOTE; }); }

  function say(h) { if (window.HMsay) window.HMsay(h); }
  function cap(h) { if (window.HMcap) window.HMcap(h); }

  function genome7(s, c, W, H, t, dt, P) {
    var K = window.MosaicCards.lib, rgb = K.rgb, rgba = K.rgba, clamp = K.clamp, ease = K.ease, tile = K.tile, txt = K.txt, bc = K.baseCol, light = K.light();
    var O = (window.MosaicHero && window.MosaicHero.genOpts) || { find: "blink", pace: "auto", end: "people" }, red = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pad = 16, x0 = pad, wd = W - 2 * pad, NB = 25, OFF = 10, tw = wd / NB, vcol = 12;
    s.noRipple = true;
    var G = s.g7;
    if (!G || s.it < G.it0 - 0.5) G = s.g7 = { li: G ? G.li : 0, t0: t, it0: s.it, reads: null, found: 0, by: "", stage: 0, stT: 0, dwell: 0, swept: {}, taps: s.taps || 0, msg: "", lastTap: 0 };
    if (red && !G.found) { G.found = 1e-3; G.by = "auto"; G.stage = O.end === "protein" ? 7 : 8; }
    var L = LOCI[G.li % LOCI.length], u = t - G.t0;
    if (!G.reads) { var r = K.rng(G.li * 31 + 11), rows = []; G.reads = []; G.ex = []; for (var e = 0; e < L.nex; e++) G.ex.push([e / L.nex + r() * 0.012, 0.012 + r() * 0.016]);
      for (var k = 0; k < 48; k++) { var st = Math.floor(r() * (NB + 6)) - 6, len = 8 + Math.floor(r() * 5), row = 0; while (rows[row] != null && rows[row] > st) row++; rows[row] = st + len + 1;
        var errs = {}; for (var q = 0; q < len; q++) if (r() < 0.016 && st + q !== vcol) errs[q] = "ACGT"[Math.floor(r() * 4)];
        G.reads.push({ st: st, len: len, row: row, at: 5.5 + k * 0.06 + r() * 0.35, alt: r() < 0.5, errs: errs }); }
      cap(L.g + " " + L.c + " · p." + L.aa + L.n + L.aaAlt + ' · <a class="hm-link" href="https://www.ncbi.nlm.nih.gov/clinvar/variation/' + L.cv + '/" target="_blank" rel="noopener">ClinVar ' + L.cv + "</a>"); }
    function base(j) { var i = OFF + j; return i >= 0 && i < L.ctx.length ? L.ctx[i] : null; }

    // ---------- story clock ----------
    var newTap = (s.taps || 0) !== G.taps; G.taps = s.taps || 0;
    if (!G.found) G.stage = u < 2.2 ? 0 : u < 4.2 ? 1 : u < 5.6 ? 2 : u < 9.4 ? 3 : 4;
    else {
      var last = O.end === "protein" ? 7 : 9, since = t - G.stT, ready = since > 1.2;
      var next = O.pace === "tap" ? (newTap && ready) || since > 30 : since > DUR[G.stage];
      if (next) { if (G.stage >= last) { G.fade = G.fade || t; } else { G.stage++; G.stT = t; } }
    }
    var fade = G.fade ? clamp((t - G.fade) / 0.7, 0, 1) : 0;
    if (fade >= 1) { s.g7 = { li: G.li + 1, t0: t, it0: s.it, reads: null, found: 0, by: "", stage: 0, stT: 0, dwell: 0, swept: {}, taps: s.taps || 0, msg: "", lastTap: 0 }; return; }
    c.globalAlpha = 1 - fade;

    // ---------- ladder: chromosome → gene → letters ----------
    var top = 78, z = red ? 1 : ease(u / 1.8), box = K.ideogram(c, P, x0, wd, top, L.band, z, L.chr), gy = top + 46, z2 = red ? 1 : ease((u - 2.2) / 1.4);
    K.wedge(c, P, box[0], box[1], box[2], x0, x0 + wd, gy - 12, 1 - z2 * 0.6);
    K.geneModel(c, P, x0, wd, gy, G.ex, z2 > 0 ? L.hiEx : -1); txt(c, L.g, x0, gy - 13, 11, P.text, "left", 800);
    var ry0 = gy + 38, ex = G.ex[L.hiEx]; if (z2 > 0) K.wedge(c, P, x0 + ex[0] * wd, x0 + (ex[0] + ex[1]) * wd, gy + 7, x0, x0 + wd, ry0 - 3, z2);
    var rv = red ? 1 : ease((u - 4.2) / 1);
    for (var b = 0; b < NB; b++) { var f = clamp(rv * 1.6 - b / NB * 0.6, 0, 1); if (f > 0) tile(c, x0 + b * tw, ry0, tw, 14, bc(base(b), P), base(b), f, P); }

    // ---------- codons and amino acids (after the find) ----------
    var aaY = ry0 + 17, vx = x0 + vcol * tw, cdK = G.stage >= 6 ? (red ? 1 : ease((t - (G.stage === 6 ? G.stT : 0)) / 0.6)) : 0;
    if (cdK > 0) {
      var flip = G.stage > 6 || red ? 1 : ease((t - G.stT - 1.6) / 0.5);
      c.globalAlpha = cdK * (1 - fade);
      for (var j = -2; j < NB; j++) { if (((OFF + j - L.s0) % 3 + 3) % 3) continue; var cx = x0 + j * tw, isV = OFF + j === L.s0, cw = 3 * tw;
        if (cx < x0 - 1 || cx + cw > x0 + wd + 1) continue; var cod = (base(j) || "") + (base(j + 1) || "") + (base(j + 2) || ""), aa = cod.length === 3 ? AA3[CODE[cod]] : "";
        if (isV && flip > 0.5) aa = L.aaAlt;
        c.fillStyle = isV ? rgba(flip > 0.5 ? P.pinkD : P.lav, isV ? 0.95 : 0.5) : rgba(P.lav, light ? 0.45 : 0.4); c.beginPath(); c.roundRect(cx + 1.5, aaY, cw - 3, 13, 6.5); c.fill();
        if (aa) txt(c, aa, cx + cw / 2, aaY + 9.8, 9, isV ? "#fff" : light ? "rgba(40,30,70,.85)" : "rgba(255,255,255,.88)", "center", 800); }
      c.strokeStyle = rgba(P.pinkD, 0.9); c.lineWidth = 1.5; var vcx = x0 + (L.s0 - OFF) * tw; c.beginPath(); c.roundRect(vcx, ry0 - 2, 3 * tw, aaY + 15 - ry0, 5); c.stroke();
      c.globalAlpha = 1 - fade;
    }

    // ---------- reads ----------
    var rh = 7, ry = ry0 + 36, maxY = H - 222, maxRow = Math.floor((maxY - ry) / (rh + 2)), dep = 0, alt = 0, cnt = {}, ppl = G.stage >= 8 ? (red ? 1 : ease((t - (G.stage === 8 ? G.stT : 0)) / 0.8)) : 0;
    var inReads = s.hover && s.my > ry0 - 6 && s.my < maxY + 4 && s.mx > x0 && s.mx < x0 + wd, hov = inReads ? Math.floor((s.mx - x0) / tw) : -1;
    if (O.find === "sweep" && hov >= 0 && u > 4) G.swept[hov] = 1;
    var hintStart = 9.4 + (O.find === "hidden" ? 7 : 0), hint = O.find === "sweep" ? 0 : clamp((u - hintStart) / 6, 0, 1) * (G.found ? 0 : 1), blink = 0.5 + 0.5 * Math.sin(u * TAU / 1.4);
    var readsA = 1 - ppl * 0.9;
    if (hint > 0) { c.fillStyle = rgba(P.gold, (0.05 + 0.16 * blink) * hint); c.fillRect(vx - 1, ry - 3, tw + 2, maxY - ry + 6); }
    c.save(); c.beginPath(); c.rect(x0, ry - 4, wd, maxY - ry + 8); c.clip();
    G.reads.forEach(function (rd) {
      if (u < rd.at || rd.row > maxRow) return;
      var a = red ? 1 : ease((u - rd.at) / 0.45), X = x0 + rd.st * tw + (1 - a) * 26, y = ry + rd.row * (rh + 2);
      c.globalAlpha = a * readsA * (1 - fade); c.fillStyle = rgba(P.wire, light ? 0.28 : 0.3); c.beginPath(); c.roundRect(X, y, rd.len * tw, rh, 3); c.fill();
      for (var q2 = 0; q2 < rd.len; q2++) { var col = rd.st + q2, ref = base(col); if (!ref) continue; var own = col === vcol && rd.alt ? L.alt : rd.errs[q2] || ref; if (own === ref) continue;
        c.fillStyle = rgb(bc(own, P)); c.fillRect(X + q2 * tw + 0.6, y, tw - 1.2, rh);
        if (col === vcol && hint > 0) { c.fillStyle = rgba([255, 255, 255], 0.55 * hint * blink); c.fillRect(X + q2 * tw + 0.6, y, tw - 1.2, rh); } }
      if (a > 0.9) { if (rd.st <= vcol && rd.st + rd.len > vcol) { dep++; if (rd.alt) alt++; }
        if (hov >= 0 && rd.st <= hov && rd.st + rd.len > hov) { var o2 = hov === vcol && rd.alt ? L.alt : rd.errs[hov - rd.st] || base(hov); cnt[o2] = (cnt[o2] || 0) + 1; } }
    });
    c.restore(); c.globalAlpha = 1 - fade;
    // sweep: each column you pass leaves its tally (what fraction of reads say each letter)
    if (O.find === "sweep" && G.stage <= 5) for (var col2 = 0; col2 < NB; col2++) { if (!G.swept[col2]) continue; var tl = {}, tot = 0;
      G.reads.forEach(function (rd) { if (rd.row > maxRow || rd.st > col2 || rd.st + rd.len <= col2 || u < rd.at + 0.4) return; var o3 = col2 === vcol && rd.alt ? L.alt : rd.errs[col2 - rd.st] || base(col2); tl[o3] = (tl[o3] || 0) + 1; tot++; });
      var yy = maxY + 6; ["A", "C", "G", "T"].forEach(function (k2) { if (!tl[k2]) return; var hh = tl[k2] / tot * 22; yy -= 0; c.fillStyle = rgb(bc(k2, P)); c.fillRect(x0 + col2 * tw + 1, yy, tw - 2, hh); yy += hh; }); }

    // ---------- the find ----------
    if (!G.found && u > 6.2) {
      var onV = inReads && hov === vcol;
      G.dwell = onV ? G.dwell + dt : Math.max(0, G.dwell - dt * 2);
      var tapHit = newTap && s.tapY > ry0 - 6 && s.tapY < maxY + 4 && Math.abs(s.tapX - (vx + tw / 2)) < tw * 1.2;
      if ((O.find === "sweep" ? G.swept[vcol] && G.dwell > 0.15 : G.dwell > 0.35) || tapHit) { G.found = t; G.by = "you"; }
      else if (u > hintStart + 14) { G.found = t; G.by = "auto"; }
      if (G.found) { G.stage = 5; G.stT = t; }
    }
    if (hov >= 0 && !G.found) { var hx = x0 + hov * tw; c.strokeStyle = rgba(P.gold, 0.7); c.lineWidth = 1; c.strokeRect(hx, ry0 - 1, tw, maxY - ry0 + 2);
      var tot2 = 0, xx = clamp(hx - 20, 4, W - 48); Object.keys(cnt).forEach(function (k3) { tot2 += cnt[k3]; });
      if (tot2 && O.find !== "sweep") ["A", "C", "G", "T"].forEach(function (k4) { var w2 = (cnt[k4] || 0) / tot2 * 44; if (w2 > 0) { c.fillStyle = rgb(bc(k4, P)); c.fillRect(xx, maxY + 6, w2, 6); xx += w2; } }); }
    var cl = G.found ? (red ? 1 : ease((t - G.found) / 0.6)) : 0;
    if (cl > 0) {
      var colH = maxY - ry0 + 4, glow = 0.5 + 0.5 * Math.sin((t - G.found) * 3);
      c.globalAlpha = (1 - ppl * 0.85) * (1 - fade);
      c.fillStyle = rgba(P.gold, (0.07 + 0.05 * glow) * cl); c.fillRect(vx - 1, ry0 - 3, tw + 2, colH);
      c.strokeStyle = rgba(P.gold, 0.9 * cl); c.lineWidth = 2; c.beginPath(); c.roundRect(vx - 1, ry0 - 3, tw + 2, colH, 4); c.stroke();
      c.globalAlpha = 1 - fade;
      c.save(); c.beginPath(); c.rect(vx + tw / 2, ry0, tw / 2 + 1, 14); c.clip(); tile(c, vx, ry0, tw, 14, bc(L.alt, P), "", cl, P); c.restore();
      var bx = clamp(vx - 34, 4, W - 72), by = ry0 - 22; c.globalAlpha = cl * (1 - fade);
      c.fillStyle = rgba(P.bg, 0.94); c.beginPath(); c.roundRect(bx, by, 68, 17, 8); c.fill(); c.strokeStyle = rgba(P.gold, 0.7); c.lineWidth = 1; c.stroke();
      txt(c, L.ref, bx + 12, by + 12.5, 11, rgb(bc(L.ref, P)), "center", 800); txt(c, "›", bx + 24, by + 12, 11, P.muted, "center", 700); txt(c, L.alt, bx + 36, by + 12.5, 11, rgb(bc(L.alt, P)), "center", 800);
      var fr = dep ? alt / dep : 0.5; c.fillStyle = rgb(bc(L.ref, P)); c.fillRect(bx + 46, by + 6, 16 * (1 - fr), 5); c.fillStyle = rgb(bc(L.alt, P)); c.fillRect(bx + 46 + 16 * (1 - fr), by + 6, 16 * fr, 5);
      c.globalAlpha = 1 - fade;
    }

    // ---------- protein ----------
    var pb = G.stage >= 7 ? (red ? 1 : ease((t - (G.stage === 7 ? G.stT : 0)) / 0.7)) : 0, py = H - 204;
    if (pb > 0) { var mxp = x0 + (L.n / L.len) * wd;
      c.globalAlpha = pb * (1 - fade) * (1 - ppl);
      c.strokeStyle = rgba(P.pinkD, 0.55); c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + (L.s0 - OFF + 1.5) * tw, aaY + 15); c.lineTo(mxp, py - 16); c.stroke(); c.setLineDash([]);
      c.globalAlpha = pb * (1 - fade); c.fillStyle = rgba(P.wire, 0.25); c.beginPath(); c.roundRect(x0, py, wd, 8, 4); c.fill();
      L.dom.forEach(function (d) { var dx = x0 + (d[0] / L.len) * wd, dw = Math.max(6, (d[1] - d[0]) / L.len * wd); c.fillStyle = rgb(P.lav); c.beginPath(); c.roundRect(dx, py - 1, dw, 10, 4); c.fill();
        txt(c, d[2], clamp(dx + dw / 2, x0 + 18, W - 34), py + 21, 9, P.muted, "center", 700); });
      c.strokeStyle = rgb(P.pinkD); c.lineWidth = 1.5; c.beginPath(); c.moveTo(mxp, py - 1); c.lineTo(mxp, py - 11); c.stroke(); K.ball(c, mxp, py - 15, 5, P.pinkD, 1, P);
      txt(c, L.pr, clamp(mxp + (mxp > W / 2 ? -10 : 10), 30, W - 30), py - 24, 10, rgb(P.pinkD), mxp > W / 2 ? "right" : "left", 800);
      txt(c, L.len + " aa", x0 + wd, py - 6, 9, P.muted, "right", 600);
      c.globalAlpha = 1 - fade; }

    // ---------- people: 100 dots each, carriers vs everyone ----------
    if (ppl > 0) {
      var pitch = Math.min(9, (maxY - ry - 18) / 10), gw = pitch * 10, gap = Math.max(24, (wd - 2 * gw) / 3), gx = [x0 + gap, x0 + 2 * gap + gw], gy0 = ry - 2;
      [[L.risk[0], L.risk[1]], [L.risk[2], L.risk[2]]].forEach(function (R, side) {
        for (var i = 0; i < 100; i++) { var col3 = i % 10, row3 = Math.floor(i / 10), dx2 = gx[side] + col3 * pitch + pitch / 2, dy2 = gy0 + (9 - row3) * pitch + pitch / 2, show = clamp(ppl * 140 - i, 0, 1);
          var hit = i < R[0], maybe = !hit && i < R[1];
          c.globalAlpha = show * (1 - fade); c.beginPath(); c.arc(dx2, dy2, pitch * 0.36, 0, TAU);
          c.fillStyle = hit ? rgb(P.pinkD) : maybe ? rgba(P.pinkD, 0.45) : rgba(P.wire, light ? 0.22 : 0.25); c.fill(); }
        c.globalAlpha = ppl * (1 - fade);
        txt(c, R[0] === R[1] ? "≈ " + R[0] : R[0] + "–" + R[1], gx[side] + gw / 2, gy0 + gw + 14, 12, rgb(side ? P.wire : P.pinkD), "center", 800);
        txt(c, side ? L.riskBase : "with this kind of variant", gx[side] + gw / 2, gy0 + gw + 26, 9, P.muted, "center", 600); });
      c.globalAlpha = 1 - fade;
    }

    c.globalAlpha = 1;

    // ---------- narration ----------
    var m = L.lines[G.stage] || "";
    if (G.stage === 5) m = (G.by === "you" ? "That one. " : "Here. ") + m;
    if (O.pace === "tap" && G.found && !G.fade && G.stage < (O.end === "protein" ? 7 : 9)) m += ' <span class="hm-more" aria-hidden="true">›</span>';
    var total = O.end === "protein" ? 8 : 10, dots = ""; for (var di = 0; di < total; di++) dots += '<i' + (di < G.stage ? ' class="done"' : di === G.stage ? ' class="now"' : "") + "></i>";
    m = '<span class="hm-kick"><span class="hm-num">' + String(G.stage + 1).padStart(2, "0") + '</span>' + (CHAP[G.stage] || "") + '<span class="hm-dots" aria-hidden="true">' + dots + "</span></span>" + '<span class="hm-line">' + m + "</span>";
    if (m !== G.msg) { G.msg = m; say(m); }
  }
  window.MosaicCardsExtra = Object.assign(window.MosaicCardsExtra || {}, { genome7: genome7 });
})();
