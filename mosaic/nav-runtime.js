/* Primary navigation: inline row when it fits, popover menu when it doesn't. */
(function () {
  "use strict";

  function init() {
    var header = document.querySelector(".site-header");
    var list = document.getElementById("site-menu");
    if (!header || !list || header.dataset.navReady) return;
    header.dataset.navReady = "true";

    if (!Object.prototype.hasOwnProperty.call(HTMLElement.prototype, "popover")) {
      list.removeAttribute("popover");
      header.classList.add("is-wide", "no-popover");
      return;
    }

    var wide = null, lastWidth = 0;

    function measure() {
      var width = header.clientWidth;
      // Collapsed rows are only remeasured when the header grows, so shrinking never thrashes.
      if (wide === false && width <= lastWidth) return;
      // Measuring with fallback fonts collapsed the nav, then fonts widened it back; wait for them once.
      if (wide === null && document.fonts && document.fonts.status === "loading") return;
      var wasOpen = list.matches(":popover-open");
      header.classList.add("is-measuring", "is-wide");
      list.removeAttribute("popover");
      var fits = header.scrollWidth <= header.clientWidth + 1;
      if (!fits) {
        header.classList.remove("is-wide");
        list.setAttribute("popover", "auto");
        if (wasOpen) list.showPopover();
      }
      wide = fits;
      lastWidth = width;
      header.dataset.navMeasured = "true";
      requestAnimationFrame(function () { header.classList.remove("is-measuring"); });
    }

    var observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(list);
    measure();
    // Fallback-font widths would collapse the nav, then the real fonts would widen it back.
    if (document.fonts) document.fonts.ready.then(measure);

    list.addEventListener("click", function (event) {
      if (event.target.closest("a") && list.matches(":popover-open")) list.hidePopover();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
