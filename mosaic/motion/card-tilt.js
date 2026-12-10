/* MOSAIC cards, on every page: a spring-driven tilt toward the pointer and press, and the one card light and edge (styles.css) that follows the pointer.
   "Float" (prototype r19): every card tilts; wide cards tilt less so big panels do not swing.
   The spring only runs while a card moves, so idle cards cost nothing. */
(function () {
  "use strict";
  var scrollGen = 0; addEventListener("scroll", function () { scrollGen++; }, { passive: true, capture: true }); addEventListener("resize", function () { scrollGen++; });
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var cards = document.querySelectorAll(".bt, .theme-project-card, .member-card, .alumni-card, .pi-banner, .collab-card, .join-why-card, .join-role-card, .update-card, .pub-item, .theme-block, .join-hero-section, .about-section");
  // one light for the whole page, moved into the card the pointer enters: a pair in every card kept dozens of large
  // layers alive on the graphics chip, and that alone delayed hovers by tens of milliseconds on integrated graphics
  var softBox = null, edgeBox = null, soft = null, edge = null;
  if (fine) { softBox = document.createElement("span"); softBox.className = "fx-soft"; softBox.setAttribute("aria-hidden", "true"); softBox.append(document.createElement("i"));
    edgeBox = softBox.cloneNode(true); edgeBox.className = "fx-edge"; soft = softBox.firstChild; edge = edgeBox.firstChild; }
  cards.forEach(function (el) {
    el.classList.add("pcard"); if (!el.classList.contains("bt")) el.classList.add("fx-card");
    var w = 0, h = 0;
    var st = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, p: 1, vp: 0, tp: 1, run: false, last: 0 };
    function tick(now) {
      var dt = Math.min(0.05, (now - (st.last || now)) / 1000) || 0.016; st.last = now;
      var n = Math.ceil(dt / 0.008), h = dt / n;
      for (var i = 0; i < n; i++) {
        st.vx += (420 * (st.tx - st.x) - 30 * st.vx) * h; st.vy += (420 * (st.ty - st.y) - 30 * st.vy) * h; st.x += st.vx * h; st.y += st.vy * h;
        st.vp += (900 * (st.tp - st.p) - 42 * st.vp) * h; st.p += st.vp * h;
      }
      el.style.setProperty("--rx", st.x.toFixed(3) + "deg"); el.style.setProperty("--ry", st.y.toFixed(3) + "deg"); el.style.setProperty("--ps", st.p.toFixed(4));
      var still = Math.abs(st.tx - st.x) + Math.abs(st.ty - st.y) + Math.abs(st.vx) + Math.abs(st.vy) + Math.abs(st.tp - st.p) * 50 + Math.abs(st.vp) < 0.01;
      if (still) { st.run = false; st.last = 0; } else requestAnimationFrame(tick);
    }
    function kick() { if (!st.run) { st.run = true; requestAnimationFrame(tick); } }
    // the card box is measured once per hover (and after a scroll): measuring on every move forced a layout, and the tilt itself skewed it
    var box = null, boxGen = -1;
    function light(e) {
      var r = box, t = "translate(" + ((e.clientX - r.left) / r.width * w).toFixed(1) + "px," + ((e.clientY - r.top) / r.height * h).toFixed(1) + "px)";
      soft.style.transform = t; edge.style.transform = t;
    }
    el.addEventListener("pointerenter", function (e) {
      w = el.offsetWidth; h = el.offsetHeight; box = el.getBoundingClientRect(); boxGen = scrollGen;
      if (soft && e.pointerType !== "touch") { light(e); if (softBox.parentNode !== el) el.append(softBox, edgeBox); }
    });
    el.addEventListener("pointermove", function (e) {
      if (!box || boxGen !== scrollGen) { box = el.getBoundingClientRect(); boxGen = scrollGen; }
      var r = box, x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (soft && softBox.parentNode === el) light(e);
      if (!reduced && fine && !el.querySelector("canvas")) { var k = Math.max(0.25, Math.min(1, 420 / r.width)); st.tx = (0.5 - y) * 6 * k; st.ty = (x - 0.5) * 7 * k; kick(); }
    });
    el.addEventListener("pointerleave", function () { st.tx = 0; st.ty = 0; st.tp = 1; if (!reduced) kick(); });
    el.addEventListener("pointerdown", function () { if (reduced) return; st.tp = 0.985; kick(); });
    el.addEventListener("pointerup", function () { st.tp = 1; kick(); });
  });
  function countUp(b) {
    var to = parseInt(b.dataset.to || b.textContent, 10); b.dataset.to = to; if (reduced) { b.textContent = to; return; }
    var t0 = performance.now(); (function step(now) { var f = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - f, 3); b.textContent = Math.round(to * e); if (f < 1) requestAnimationFrame(step); })(t0);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var el = e.target;
      if (e.isIntersecting) {
        if (el.dataset.seen) return; el.dataset.seen = "1";
        el.classList.remove("moment"); void el.offsetWidth; el.classList.add("moment");
        el.querySelectorAll(".stat b").forEach(countUp);
      }
    });
  }, { rootMargin: "0px 0px 20% 0px" });
  cards.forEach(function (el) { io.observe(el); });
})();
