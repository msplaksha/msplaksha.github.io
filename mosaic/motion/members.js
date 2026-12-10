/* Members page: tap a portrait to open its story (hover and keyboard focus open it without this); tap again or another one to close. */
(function () {
  "use strict";
  var grid = document.querySelector(".poster-grid"); if (!grid) return;
  grid.addEventListener("click", function (e) {
    var c = e.target.closest(".poster:not(.join-poster)"); if (!c || e.target.closest("a")) return;
    var was = c.classList.contains("open");
    grid.querySelectorAll(".poster.open").forEach(function (x) { x.classList.remove("open"); });
    if (!was) c.classList.add("open");
  });
})();
