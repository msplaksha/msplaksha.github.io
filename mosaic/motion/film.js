/* The lab film card on the home page: the silent teaser plays only while the card is on screen; "Watch the film" opens the full film in a dialog.
   The full film (13 MB) is requested only when someone presses play. */
(function () {
  "use strict";
  var card = document.querySelector(".a-film"); if (!card) return;
  var teaser = card.querySelector("video.teaser"), btn = card.querySelector(".play");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (teaser && !reduced) new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) teaser.play().catch(function () {}); else teaser.pause(); });
  }, { threshold: 0.4 }).observe(teaser);
  var dlg;
  btn.addEventListener("click", function () {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "film-dialog"; dlg.setAttribute("closedby", "any"); dlg.setAttribute("aria-label", "MOSAIC Lab film");
      dlg.innerHTML = '<button class="x" type="button" aria-label="Close film">×</button><video controls playsinline preload="none" width="1280" height="720" poster="media/lab-film-poster.jpg"><source src="' + btn.dataset.film + '" type="video/mp4"></video>';
      document.body.append(dlg);
      dlg.querySelector(".x").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("close", function () { dlg.querySelector("video").pause(); if (teaser && !reduced) teaser.play().catch(function () {}); btn.focus(); });
      // Safari has no closedby yet: close on a click on the backdrop
      if (!("closedBy" in HTMLDialogElement.prototype)) dlg.addEventListener("click", function (e) {
        if (e.target !== dlg) return; var r = dlg.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dlg.close();
      });
    }
    if (teaser) teaser.pause();
    dlg.showModal(); dlg.querySelector("video").play().catch(function () {});
  });
})();
