/* Phones: swipe the home showcase left or right to change Structure / Genomics / Imaging.
   A quick flick counts even if it is short; mostly-vertical moves are left to page scrolling. */
(function () {
  "use strict";
  var panel = document.querySelector(".hm-panel");
  if (!panel || !matchMedia("(pointer: coarse)").matches) return;
  var hint = panel.querySelector(".swipe-hint"), x0 = 0, y0 = 0, t0 = 0, on = false;
  panel.addEventListener("touchstart", function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); on = e.touches.length === 1; }, { passive: true });
  panel.addEventListener("touchend", function (e) {
    if (!on) return; on = false;
    if (e.target.closest(".hm-tabs")) return;
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, v = Math.abs(dx) / Math.max(1, Date.now() - t0);
    if ((Math.abs(dx) < 40 && v < 0.35) || Math.abs(dy) > Math.abs(dx) * 0.8) return;
    var seg = panel.querySelector(".hm-tabs"), tabs = Array.from(panel.querySelectorAll(".hm-tab"));
    var cur = tabs.findIndex(function (x) { return x.getAttribute("value") === seg.value; });
    var next = tabs[(Math.max(0, cur) + (dx < 0 ? 1 : tabs.length - 1)) % tabs.length];
    if (next) next.click();
    if (hint) hint.classList.add("gone");
    if (navigator.vibrate) navigator.vibrate(8);
  }, { passive: true });
})();
