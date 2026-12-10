/* MOSAIC home cards: arrive in reading order, a light that follows the pointer, stats that count up (with a
   publications-per-year chart), names on the people stack, project lists inside the theme cards, a gliding
   highlight on lists and the news as a timeline. Content stays readable without this script. */
{
  document.documentElement.classList.add("home-fx");
  const red = matchMedia("(prefers-reduced-motion: reduce)").matches;
  await Promise.all(["tooltip", "collapsible", "timeline"].map(m => import(`../vendor/ui-sdk/web/${m}.js`)));
  const cards = [...document.querySelectorAll(".bento .bt")];
  // arrive once, in reading order, when the grid first scrolls into view
  if (!red) { cards.forEach(c => c.setAttribute("data-pre", "")); const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
    const row = cards.filter(c => c.hasAttribute("data-pre") && Math.abs(c.getBoundingClientRect().top - e.target.getBoundingClientRect().top) < 40);
    row.forEach((c, i) => setTimeout(() => c.removeAttribute("data-pre"), i * 60)); }), { rootMargin: "0px 0px 200% 0px" }); cards.forEach(c => io.observe(c)); }
  // the light that follows the pointer is set by card-tilt.js

  // stats
  const dest = { members: "members.html", publications: "publications.html", "research themes": "projects.html", "clinical & academic partners": "collaborations.html" };
  const statsCard = document.querySelector(".a-stats");
  statsCard.querySelectorAll(".stat").forEach(st => { const lab = st.querySelector("span")?.textContent.trim(), href = dest[lab]; if (!href) return; const a = document.createElement("a"); a.href = href; a.append(...st.childNodes); st.append(a);
    const YEARS = (st.dataset.years || "").split(" ").filter(Boolean).map(p => p.split(":").map(Number));
    if (lab === "publications" && YEARS.length) { const ch = document.createElement("span"); ch.className = "pubyears"; ch.setAttribute("aria-hidden", "true"); ch.innerHTML = YEARS.map((y, i) => `<i class="${y[1] ? "" : "z"}" style="--v:${y[1]};--i:${i}" data-y="${y[0]}" data-n="${y[1]}"></i>`).join("");
      const capEl = document.createElement("small"); capEl.className = "pubcap"; capEl.textContent = `${YEARS[0][0]} – ${YEARS.at(-1)[0]}`; a.append(ch, capEl);
      ch.addEventListener("pointerover", e => { const b = e.target.closest("i"); if (!b) return; ch.querySelectorAll("i[data-on]").forEach(x => x.removeAttribute("data-on")); b.setAttribute("data-on", ""); capEl.textContent = `${b.dataset.y} · ${b.dataset.n} paper${b.dataset.n === "1" ? "" : "s"}`; });
      ch.addEventListener("pointerleave", () => { ch.querySelectorAll("i[data-on]").forEach(x => x.removeAttribute("data-on")); capEl.textContent = `${YEARS[0][0]} – ${YEARS.at(-1)[0]}`; }); } });
  // the numbers themselves count up in card-tilt.js (it replays on every return); it reads the target from data-to
  statsCard.querySelectorAll(".stat b").forEach(b => { b.dataset.to = b.textContent.trim(); });
  const grow = () => statsCard.querySelectorAll(".pubyears i").forEach(i => i.style.setProperty("--g", 1));
  if (red) grow(); else { const io2 = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io2.disconnect(); setTimeout(grow, 150); } }, { threshold: 0.5 }); io2.observe(statsCard); }

  // people: names on a grouped tooltip (name = the photo's alt, role = data-role, both in index.html)
  document.querySelectorAll(".a-people .avatars img").forEach((img, i) => { const p = [img.alt, img.dataset.role || ""]; if (!p[0]) return;
    const tip = document.createElement("ui-tooltip"); tip.setAttribute("delay", "250"); tip.setAttribute("close-delay", "80");
    const trig = document.createElement("ui-tooltip-trigger"), a = document.createElement("a"); a.href = "members.html"; a.style.setProperty("--i", i);
    const content = document.createElement("ui-tooltip-content"); content.className = "home-tip"; content.setAttribute("side", "top"); content.hidden = true; content.innerHTML = `${p[0]}<small>${p[1]}</small>`;
    img.replaceWith(tip); a.append(img); trig.append(a); tip.append(trig, content); });

  // research themes: in-card project list (the hidden .theme-projects list in each card in index.html)
  document.querySelectorAll(".a-theme").forEach(th => { const href = th.querySelector(".card-link")?.getAttribute("href"), more = th.querySelector(".more"), list = [...th.querySelectorAll(".theme-projects li")].map(li => li.textContent.trim()); if (!list.length || !more) return;
    const col = document.createElement("ui-collapsible");
    col.innerHTML = `<ui-collapsible-trigger><button class="home-more" type="button">See ${list.length} projects <span class="chev" aria-hidden="true">›</span></button></ui-collapsible-trigger>
      <ui-collapsible-panel class="home-proj" hidden><ol>${list.map((n, i) => `<li style="--i:${i}"><a href="${href}">${n}</a></li>`).join("")}</ol></ui-collapsible-panel>`;
    more.replaceWith(col);
    th.addEventListener("keydown", e => { if (e.key === "Escape" && col.open) { col.open = false; col.querySelector("button").focus(); } }); });

  // lists: a gliding highlight
  document.querySelectorAll(".bento .mini-list").forEach(ul => { const g = document.createElement("span"); g.className = "glide"; g.setAttribute("aria-hidden", "true"); ul.prepend(g); let on = false;
    const to = li => { g.toggleAttribute("data-snap", !on); g.style.setProperty("--y", li.offsetTop - 6 + "px"); g.style.setProperty("--h", li.offsetHeight + 12 + "px"); g.setAttribute("data-on", ""); on = true; requestAnimationFrame(() => g.removeAttribute("data-snap")); };
    ul.addEventListener("pointerover", e => { const li = e.target.closest("li"); if (li && e.pointerType === "mouse") to(li); });
    ul.addEventListener("focusin", e => { const li = e.target.closest("li"); if (li) to(li); });
    const off = () => { g.removeAttribute("data-on"); on = false; }; ul.addEventListener("pointerleave", off); ul.addEventListener("focusout", e => { if (!ul.contains(e.relatedTarget)) off(); }); });

  // more news as a timeline
  const n2 = document.querySelector(".a-news2 .mini-list");
  if (n2) { const items = [...n2.querySelectorAll("li")].map(li => [li.querySelector("a").outerHTML, li.querySelector("small").textContent]);
    const tl = document.createElement("ui-timeline"); tl.setAttribute("aria-label", "More news");
    tl.innerHTML = items.map((it, i) => `<ui-timeline-item status="${i ? "complete" : "current"}"><ui-timeline-marker></ui-timeline-marker><ui-timeline-connector></ui-timeline-connector><ui-timeline-title>${it[0]}</ui-timeline-title><ui-timeline-time>${it[1]}</ui-timeline-time></ui-timeline-item>`).join("");
    n2.replaceWith(tl); }

}
