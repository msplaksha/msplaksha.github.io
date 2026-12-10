# MOSAIC site: notes for coding agents

The site is static HTML, CSS and vanilla JS, served by GitHub Pages from this folder. There is no build step, bundler, framework or package.json. People edit it by hand, so keep it that way. Content-editing steps for people are in `EDITING.md`; follow them for content tasks.

## Files

| Path | What it is |
|---|---|
| `*.html` (8) | One file per page. All content, home-page words included, is in these files. |
| `styles.css` | Shared styles for every page. |
| `motion/home.css` | Home-only styles: hero, dial, bento motion. |
| `theme-runtime.js` | Light/dark toggle, saved in `localStorage.theme`. |
| `nav-runtime.js` | Primary navigation. |
| `canvas-runtime.js` | `MosaicCanvasRuntime`: the one 30 fps frame loop, paused off-screen and by the motion toggle. |
| `footer.js` | Footer art. |
| `motion/cards.js` | `MosaicCards.mount(canvas, name)`: the card animations (`dna`, `cnn`, `cells`, `dogma`, `cnn2`). Helpers are on `MosaicCards.lib`. |
| `motion/research-art.js` | Research-page scenes, added to `window.MosaicCardsExtra` (names in `EDITING.md`). |
| `motion/genome.js` | Home Genomics story, `genome7`. Variant data is here; its words are in `index.html`. |
| `motion/transporter.js` + `motion/data/*.json` | Home Structure tab: GAT1 (PDB 7Y7W) transport cycle. |
| `motion/home-hero.js`, `motion/home-cards.js` | Home wiring (ES modules): tabs, dial, tooltips, project lists, timeline. |
| `motion/hero-art.js`, `motion/page-bg.js`, `motion/card-tilt.js` | Hero card art, page background tiles (`motion/bg/`), card lift, press and light (cards do not tilt). |
| `motion/film.js` + `media/lab-film-*` | Home film card: silent teaser loop, and the full film in a dialog, fetched only on Play. |
| `media/logo/` | Tree logo: `mosaic-tree.svg` (source), `mosaic-tree-mask.webp` (the header image), `mosaic-tree-parts.svg` (split into leaves for the hover breeze, loaded by `theme-runtime.js`), and the favicons (`icon-32.png`, `icon-180.png`). |
| `vendor/ui-sdk/` | Vendored web components (segmented control, tooltip, collapsible, timeline). Do not edit. |
| `members/`, `members/thumbs/`, `news_media/` | WebP photos; 80 px avatar thumbnails in `members/thumbs/`. |

## Rules

- **Words go in HTML, never in JS.** Home showcase text lives in `<template id="hero-text">` in `index.html`. Other home words live in attributes: `data-sub`, avatar `alt` + `data-role`, `.theme-projects`, `data-years`. JS reads them from there.
- **New animations** register on `window.MosaicCardsExtra` and are mounted with `MosaicCards.mount`. Never start your own `requestAnimationFrame` loop. Every animation must pause off-screen and stay still under `prefers-reduced-motion`.
- **Light and dark themes:** draw colours from `MosaicCards.pal()`. An element marked `.dark-island` stays dark in light mode; use `mosaicIsLight(el)` to test.
- **Images:** WebP. At most 1200 px for news photos and 600 px for member photos. Add `loading="lazy"` below the fold, and `fetchpriority="high"` on a page's main top image.
- **Formatting:** UTF-8; the repo stores LF line endings (git converts them on Windows). Keep each file's existing style. Do not minify; people read these files.
- **No new dependencies or build tools.** Prefer plain HTML and CSS features.
- **Cache tag:** every page links its CSS and JS with `?v=...` (for example `styles.css?v=r17c`). When you change `styles.css` or any script, change the tag on all 8 pages, or returning visitors keep the old file.

## Check before you commit

1. Serve the folder: `python -m http.server 8000`.
2. Open all 8 pages in dark and light mode, at desktop width and at 390 px.
3. The console must show no errors and nothing may overflow sideways.
4. On the home page, run the Structure, Genomics and Imaging tabs.
