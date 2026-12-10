/* Shared lifecycle for visible static-site canvas animations. */
(function (window, document) {
  "use strict";


  // One shared frame loop for every ambient canvas: 30 fps (20 on phones), paused by the site-wide motion toggle.
  var PHONE = !!(window.matchMedia && window.matchMedia("(max-width: 760px)").matches);
  var BASE_MS = PHONE ? 50 : 1000 / 30, queue = new Map(), nextId = 1e6, loopId = 0, last = 0, paused = false, FRAME_MS = BASE_MS;
  // One frame spends at most ~9 ms on canvases; the rest draw on the next display frame, so input is never stuck behind them.
  var carry = null;
  // A pointer arriving on a card (or a link or button), and any press, gets the next frame to itself: the canvases wait
  // ~2 frames so the hover or press reaches the screen without queuing behind their drawing.
  var holdUntil = 0;
  function hold(e) {
    if (e.pointerType === "touch") return;
    if (e.type === "pointerover") {
      var el = e.target.closest && e.target.closest(".pcard, a, button, [role=button]");
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    }
    holdUntil = performance.now() + 34;
  }
  window.addEventListener("pointerover", hold, { passive: true, capture: true });
  window.addEventListener("pointerdown", hold, { passive: true, capture: true });

  // After 20 s with no scroll, touch, pointer or key the page holds still: the canvases stop and <html data-idle>
  // pauses the CSS loops. The next input resumes them where they stopped (callbacks get a clock without the idle time).
  var IDLE_MS = 20000, lastInput = performance.now(), idleAt = 0, idleTotal = 0, idleTimer = 0, root = document.documentElement;
  function checkIdle() {
    var left = IDLE_MS - (performance.now() - lastInput);
    if (left > 0) { idleTimer = window.setTimeout(checkIdle, left + 50); return; }
    idleTimer = 0; idleAt = performance.now(); root.setAttribute("data-idle", "");
  }
  function wake() {
    lastInput = performance.now();
    if (!idleTimer && !idleAt) idleTimer = window.setTimeout(checkIdle, IDLE_MS + 50);
    if (!idleAt) return;
    idleTotal += lastInput - idleAt; idleAt = 0; last = 0; root.removeAttribute("data-idle");
    idleTimer = window.setTimeout(checkIdle, IDLE_MS + 50);
    if (ready && !paused && !tooSlow && queue.size && !loopId) schedule();
  }
  idleTimer = window.setTimeout(checkIdle, IDLE_MS + 50);
  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"].forEach(function (type) {
    window.addEventListener(type, wake, { passive: true, capture: true });
  });
  var lastTick = 0, slowFrames = 0, tooSlow = false, ready = false;

  // Sleep between frames instead of waking on every display refresh only to skip it: a 30 fps loop on a 60 or 120 Hz
  // screen otherwise wakes the page (and makes the browser produce a frame) two to four times per frame it draws.
  function schedule() {
    if (loopId) return;
    var wait = FRAME_MS - (performance.now() - last) - 6;
    if (wait > 1) loopId = window.setTimeout(function () { loopId = window.requestAnimationFrame(tick); }, wait);
    else loopId = window.requestAnimationFrame(tick);
  }
  function tick(now) {
    loopId = 0;
    var wait = holdUntil - performance.now();
    if (wait > 0) {
      if (carry) { carry.forEach(function (e) { queue.set(e[0], e[1]); }); carry = null; }
      loopId = window.setTimeout(function () { loopId = window.requestAnimationFrame(tick); }, wait);
      return;
    }
    if (carry) {
      var later = carry; carry = null;
      if (ready && !paused && !tooSlow && !idleAt) { run(later, now); return; }
      later.forEach(function (e) { queue.set(e[0], e[1]); });
    }
    if (!ready || paused || tooSlow || !queue.size) { lastTick = 0; return; }
    if (now - last < Math.max(0, FRAME_MS - 8)) { schedule(); return; }
    if (idleAt) { lastTick = 0; return; }
    // A device that can't paint a frame in ~90 ms for about a second can't animate smoothly:
    // hold the current frames still instead of blocking the main thread. Gaps over 1 s are tab switches or restarts.
    var gap = lastTick ? now - lastTick : 0;
    if (gap > 90 && gap < 1000) slowFrames++; else if (gap) slowFrames = Math.max(0, slowFrames - 1);
    lastTick = now;
    if (slowFrames >= 10) { tooSlow = true; lastTick = 0; return; }
    last = now;
    var due = Array.from(queue.entries());
    queue.clear();
    run(due, now);
  }
  var running = false;
  function run(due, now) {
    var start = performance.now(); running = true;
    for (var i = 0; i < due.length; i++) {
      if (i && performance.now() - start > 9) { carry = due.slice(i); break; }
      try { due[i][1](now - idleTotal); } catch (err) { (function (e) { setTimeout(function () { throw e; }); })(err); }
    }
    running = false;
    if (carry) loopId = window.requestAnimationFrame(tick);
    else if (queue.size) schedule();
  }

  function raf(cb) {
    var id = nextId++;
    queue.set(id, cb);
    if (!loopId && !running && ready && !paused && !tooSlow) schedule();
    return id;
  }

  function caf(id) {
    if (carry) carry = carry.filter(function (e) { return e[0] !== id; });
    if (!queue.delete(id)) window.cancelAnimationFrame(id);
  }

  function setPaused(value) {
    paused = !!value;
    if (!paused) { tooSlow = false; slowFrames = 0; lastTick = 0; }
    if (ready && !paused && queue.size && !loopId) schedule();
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }


  // Start canvases one per task so a screenful of them never becomes one long task.
  var startQueue = [], draining = false;
  function drain() {
    var canvas = startQueue.shift();
    if (canvas && canvas._mosaicRunning) canvas._mosaicAnimation(canvas);
    if (startQueue.length) setTimeout(drain, 0); else draining = false;
  }
  function startSoon(canvas) {
    startQueue.push(canvas);
    if (!draining) { draining = true; setTimeout(drain, 0); }
  }

  function mountAll(selector, animations, tint) {
    var canvases = document.querySelectorAll(selector);
    var reduced = prefersReducedMotion();
    var observer = (!reduced && "IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var canvas = entry.target;
        if (entry.isIntersecting) {
          if (!canvas._mosaicRunning) {
            canvas._mosaicRunning = true;
            startSoon(canvas);
          }
        } else if (canvas._mosaicRunning) {
          canvas._mosaicRunning = false;
          if (canvas._stop) canvas._stop();
        }
      });
    }, { rootMargin: "25% 0px" }) : null;

    canvases.forEach(function (canvas) {
      var animation = animations[canvas.dataset.anim];
      if (!animation || canvas._mosaicMounted) return;
      canvas._mosaicMounted = true;
      canvas._mosaicAnimation = animation;
      if (tint) tint(canvas.getContext("2d"));
      if (reduced) {
        animation(canvas);
        if (canvas._stop) canvas._stop();
      } else if (observer) {
        observer.observe(canvas);
      } else {
        canvas._mosaicRunning = true;
        animation(canvas);
      }
    });
  }

  function mount(options) {
    if (!options || !options.canvas || options.canvas._mosaicMounted) return;
    var canvas = options.canvas;
    var reduced = prefersReducedMotion();
    canvas._mosaicMounted = true;
    if (options.fit) options.fit();
    if (reduced || !("IntersectionObserver" in window)) {
      options.start();
      return;
    }
    var running = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !running) {
          running = true;
          options.start();
        } else if (!entry.isIntersecting && running) {
          running = false;
          options.stop();
        }
      });
    }, { rootMargin: "25% 0px" });
    observer.observe(canvas);
  }

  // Every canvas draws its first frame at once; motion waits until the page has loaded and the browser is idle.
  function becomeReady() {
    ready = true;
    if (!paused && queue.size && !loopId) schedule();
  }
  function afterLoad() {
    if (window.requestIdleCallback) window.requestIdleCallback(becomeReady, { timeout: 2000 });
    else setTimeout(becomeReady, 1000);
  }
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });

  window.MosaicCanvasRuntime = { mountAll: mountAll, mount: mount, raf: raf, caf: caf, setPaused: setPaused };
  setPaused(document.documentElement.getAttribute("data-motion") === "paused");
})(window, document);
