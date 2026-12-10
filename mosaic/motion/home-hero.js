/* MOSAIC home hero: the GAT1 transport cycle (Structure), the variant story (Genomics) and a CNN learning to read a
   blood smear (Imaging), switched by the tabs. The cycle runs by itself; the pointer only turns the protein.
   The dial under the picture follows the cycle's four stations and can set it. */
const HERO_OPTS = { lipid: "cg", bead: 0.55, res: 2, rim: false, mute: 0.4, ls: 1.4, curve: 4, cover: 0.2, rows: 3, gaba: "skel", cue: "arrows",
  zoom: 0.85, speed: 0.7, slowmo: 0.55, amp: 3, intro: 1.2, trails: true, arrows: true, ghost: false,
  genOpts: { find: "blink", pace: "tap", end: "people" }, gen: "genome7", img: "cnn2" };
window.MosaicHero = HERO_OPTS;

const [D, S] = await Promise.all([fetch("motion/data/gat1-7y7w.json").then(r => r.json()), fetch("motion/data/gat1-states.json").then(r => r.json())]);
await import("../vendor/ui-sdk/web/segmented-control.js");
document.querySelectorAll(".motion-card").forEach(c => MosaicCards.mount(c, c.dataset.kind));

const R = HERO_OPTS, host = document.querySelector(".hm-stage"), say = document.querySelector(".hm-say"), box = document.querySelector(".hm-state");
let alt = document.querySelector(".hm-alt");
const red = matchMedia("(prefers-reduced-motion: reduce)").matches;
const GABA_SVG = '<svg class="ion gaba" viewBox="0 0 30 12" aria-hidden="true"><path d="M5 8 L10 3 L15 8 L20 3 L24 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="4" cy="8" r="2.4" class="n"/><circle cx="26.5" cy="4" r="2.2" class="o"/><circle cx="25" cy="10" r="2.2" class="o"/></svg>';
const ION = { na: '<i class="ion na" aria-hidden="true"></i>Na⁺', cl: '<i class="ion cl" aria-hidden="true"></i>Cl⁻', gaba: GABA_SVG + "GABA" };
// the words live in index.html, in <template id="hero-text">; {na} {cl} {gaba} there become the ion marks
const WORDS = document.getElementById("hero-text").content, word = (sel, fb = "") => { const e = WORDS.querySelector(sel); return e ? e.innerHTML.trim() : fb; };
const fill = s => s.replace(/\{(na|cl|gaba)\}/g, (_, k) => ION[k]);
const PHASE = {}, SUB = {}, CAP = {};
for (const k of ["out", "closing", "occ", "opening", "in", "reset"]) { PHASE[k] = fill(word(`[data-phase="${k}"]`)); SUB[k] = WORDS.querySelector(`[data-dial="${k}"]`)?.textContent.trim() || ""; }
for (const k of ["protein", "umap", "nn"]) { const e = WORDS.querySelector(`[data-cap="${k}"]`); CAP[k] = [e?.dataset.title || "", e ? e.innerHTML.trim() : ""]; }
const NAMES = { out: "Outward‑open", occ: "Occluded", in: "Inward‑open" }, ORDER = ["out", "occ", "in"];

function buildDial() {
  const R0 = 34, pt = (deg, r) => [52 + r * Math.sin(deg * Math.PI / 180), 52 - r * Math.cos(deg * Math.PI / 180)];
  const ST = [0, 90, 180, 270];
  const LAB = [["outward", 0, "middle", 0, -10], ["occluded", 90, "start", 11, 3], ["inward", 180, "middle", 0, 16], ["empty", 270, "end", -11, 3]];
  const nodes = ST.map((d, i) => { const [x, y] = pt(d, R0); return `<g class="q3-node${i === 3 ? " e" : ""}" data-i="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="halo" r="10"/><circle class="rip" r="6"/><circle class="dot" r="${i === 3 ? 3.6 : 5}"/></g>`; }).join("");
  const labs = LAB.map(([t, d, an, dx, dy], i) => { const [x, y] = pt(d, R0); return `<text class="q3-lab" data-i="${i}" x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${an}">${t}</text>`; }).join("");
  const items = ORDER.map(k => `<ui-segmented-control-item value="${k}"><span class="sr">${NAMES[k]}</span></ui-segmented-control-item>`).join("");
  return `<div class="hm-sp q3"><div class="q3-text"><span class="q3-k">step <b class="q3-n">1</b> of 4</span><strong class="q3-name">Outward‑open</strong><span class="q3-sub">open to the outside · GABA binds</span></div>
    <div class="q3-dial"><svg viewBox="-16 -2 150 108" aria-hidden="true"><circle class="q3-trk" cx="52" cy="52" r="${R0}"/><circle class="q3-trail" cx="52" cy="52" r="${R0}" pathLength="360" transform="rotate(-90 52 52)"/>
      <g class="q3-glyph" transform="translate(52 52)"><path class="q3-h q3-l" d="M-13,-11 L-3.5,-11 L-2,0 L-3.5,11 L-13,11 Z"/><path class="q3-h q3-r" d="M13,-11 L3.5,-11 L2,0 L3.5,11 L13,11 Z"/><circle class="q3-g" r="2.7"/></g>
      ${nodes}${labs}<circle class="q3-mk" r="3.6" cx="52" cy="18"/></svg>
    <ui-segmented-control class="hm-seg" aria-label="Transport state" default-value="out">${items}</ui-segmented-control></div></div>`;
}
box.innerHTML = buildDial(); box.dataset.style = "3";
const seg = box.querySelector(".hm-seg");
let kindNow = "protein", phaseNow = "out", quiet = false;
const swap = (el, text) => { if (!el || el.textContent === text) return; el.textContent = text; if (!red) el.animate([{ opacity: 0, filter: "blur(4px)", transform: "translateY(4px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], { duration: 260, easing: "cubic-bezier(.23,1,.32,1)" }); };
window.HMsay = html => { if (say.innerHTML === html) return; say.innerHTML = html;
  if (!red) say.animate([{ opacity: 0, filter: "blur(3px)", transform: "translateY(3px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], { duration: 260, easing: "cubic-bezier(.23,1,.32,1)" }); };
window.HMcap = html => { if (kindNow === "umap") document.querySelector(".hm-cs").innerHTML = html; };
R.onState = (step, phase) => { phaseNow = phase; box.dataset.step = step;
  if (seg && seg.value !== step) { quiet = true; seg.value = step; quiet = false; }
  if (kindNow === "protein") HMsay(PHASE[phase]); };

// the dial: one marker rides the real cycle; a station lights (with a ripple) while the cycle rests there
box.querySelectorAll(".q3 ui-segmented-control-item").forEach((it, i) => it.style.setProperty("--a", i * 90 + "deg"));
const q = box.querySelector(".q3"), mk = q.querySelector(".q3-mk"), trail = q.querySelector(".q3-trail"), gb = q.querySelector(".q3-g"),
  nodes = [...q.querySelectorAll(".q3-node")], labs = [...q.querySelectorAll(".q3-lab")], nm = q.querySelector(".q3-name"), sub = q.querySelector(".q3-sub"), num = q.querySelector(".q3-n");
const SEG = [[0, 5.4, 0, 0], [5.4, 7.6, 0, 90], [7.6, 9, 90, 90], [9, 11.2, 90, 180], [11.2, 13.4, 180, 180], [13.4, 14.8, 180, 270], [14.8, 16, 270, 360]];
const ss = x => x * x * (3 - 2 * x), angOf = u => { for (const g of SEG) if (u < g[1]) return g[2] + (g[3] - g[2]) * ss((u - g[0]) / (g[1] - g[0])); return 0; };
const NM = ["Outward‑open", "Occluded", "Inward‑open", "Empty, resetting"];
let lit = -2, lastSub = "", lastNm = -1;
let gk = "", mv = null, phs = "";
const glyph = q.querySelector(".q3-l").parentNode;
R.onFrame = (u, w, act, ph) => {
  // only write what changed, and on the glyph alone, so the panel is not restyled every frame
  const k = w[1].toFixed(2) + w[0].toFixed(2); if (k !== gk) { gk = k; glyph.style.setProperty("--wo", w[1].toFixed(2)); glyph.style.setProperty("--wi", w[0].toFixed(2)); }
  const m = Math.max(act[0], act[1]) > 0.12; if (m !== mv) { mv = m; box.toggleAttribute("data-moving", m); } if (ph !== phs) { phs = ph; box.dataset.phase = ph; }
  const a = angOf(u) % 360, rad = a * Math.PI / 180; mk.setAttribute("cx", (52 + 34 * Math.sin(rad)).toFixed(2)); mk.setAttribute("cy", (52 - 34 * Math.cos(rad)).toFixed(2));
  trail.style.strokeDasharray = `${Math.max(0.01, a).toFixed(1)} 360`;
  const L = [0, 90, 180, 270].findIndex(d => Math.abs(((a - d + 540) % 360) - 180) < 4);
  if (L !== lit) { lit = L; nodes.forEach((n, i) => n.toggleAttribute("data-lit", i === L)); labs.forEach((n, i) => n.toggleAttribute("data-lit", i === L));
    if (L >= 0 && !red) nodes[L].querySelector(".rip").animate([{ transform: "scale(1)", opacity: 0.75 }, { transform: "scale(2.8)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.23,1,.32,1)" });
    if (L >= 0 && L !== lastNm) { lastNm = L; swap(nm, NM[L]); num.textContent = L + 1; } }
  if (SUB[ph] !== lastSub) { lastSub = SUB[ph]; swap(sub, SUB[ph]); }
  mk.toggleAttribute("data-empty", u >= 12.2 && u < 15.6);
  const gy = u < 5.4 ? -6 : u < 9 ? -6 + 6 * ss((u - 5.4) / 3.6) : u < 11.2 ? 6 * ss((u - 9) / 2.2) : u < 12.6 ? 6 + 8 * ss((u - 11.2) / 1.4) : u < 15.2 ? 14 : -14 + 8 * ss((u - 15.2) / 0.8);
  gb.setAttribute("cy", gy.toFixed(2)); gb.style.opacity = u >= 12.2 && u < 15.4 ? 0 : 1;
};
seg.addEventListener("valuechange", e => { if (quiet || !window.HERO || e.detail.value === window.HERO.state()) return; window.HERO.goTo(e.detail.value); });
window.HERO = MosaicTransporter.mount(host, D, S, R);

const ICON = { protein: '<circle cx="6.5" cy="9.5" r="3.2"/><circle cx="11.5" cy="6.5" r="3.2"/><circle cx="11.5" cy="12" r="3"/>',
  umap: '<path d="M4 2c0 5 9 5 9 12M13 2c0 5-9 5-9 12"/><path d="M5.5 5h6M5.5 11h6"/>',
  nn: '<circle cx="8.5" cy="8.5" r="6"/><circle cx="8.5" cy="8.5" r="2.3"/>' };
const panelEl = document.querySelector(".hm-panel");
document.querySelectorAll(".hm-tabs .hm-tab").forEach((it, i) => { const k = it.getAttribute("value"), name = it.textContent.trim();
  it.innerHTML = `<span class="tn">0${i + 1}</span><svg class="ti" viewBox="0 0 17 17" aria-hidden="true">${ICON[k]}</svg><span class="tl"><span class="tx">${name}</span></span><span class="ts">${it.dataset.sub || ""}</span>`; it.setAttribute("aria-label", name); });
let started = false, altKind = null;
function show(kind) {
  kindNow = kind; document.querySelector(".hm-cn").textContent = CAP[kind][0]; document.querySelector(".hm-cs").innerHTML = CAP[kind][1];
  box.hidden = kind !== "protein"; say.innerHTML = kind === "protein" ? PHASE[phaseNow] : "";
  panelEl.dataset.kind = kind;
  host.hidden = kind !== "protein"; alt.hidden = kind === "protein";
  if (kind !== "protein" && altKind !== kind) { const fresh = alt.cloneNode(); alt.replaceWith(fresh); alt = fresh; fresh.hidden = false; MosaicCards.mount(fresh, kind === "umap" ? R.gen : R.img); altKind = kind; }
  if (!red && started) (kind === "protein" ? host : alt).animate([{ opacity: 0, filter: "blur(6px)", transform: "scale(.985)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], { duration: 340, easing: "cubic-bezier(.23,1,.32,1)" });
  started = true;
}
document.querySelector(".hm-tabs").addEventListener("valuechange", e => show(e.detail.value));
document.querySelector(".hm-tabs").value = "protein";
show("protein");
