# Repository guide

New here? Start with the [README](../README.md).

<!-- toc -->
- [Repository Layout](#repository-layout)
- [Desktop Windows](#desktop-windows)
- [Research Figure Script](#research-figure-script)
- [Tests](#tests)
<!-- /toc -->

## Repository Layout

| Path | Purpose |
|------|---------|
| [`index.html`](../index.html) | Single-page desktop UI, styles, and interactive window logic |
| [`tools/make_figures.py`](../tools/make_figures.py) | Script that generates research/perception figure PNGs |
| [`tests/site.test.cjs`](../tests/site.test.cjs) | Browser checks for the layout and window behaviour, run by the `Test` workflow |
| [`.nojekyll`](../.nojekyll) | Disables Jekyll processing on GitHub Pages |
| [`robots.txt`](../robots.txt) | Crawler configuration |
| `me.jpg`, `w_*.jpg`, `r_*.png`, `logo_*` | Portrait, work, figure, and employer logo assets |
| `docs/images/brand/` | Light/dark wordmark SVGs used in the README hero, and the matching icon |

## Desktop Windows

[`index.html`](../index.html) renders eight interactive windows, a left icon rail, a `Start` menu, and a fixed bottom taskbar:

| Window title | Element ID | Contents |
|---|---|---|
| `me.bmp - Paint` | `w-me` | Portrait photo (`me.jpg`, `480 × 480`) |
| `about.txt - Notepad` | `w-about` | Summary bio, contact links, and EN/KO PDF résumé buttons |
| `C:\Open source - Explorer` | `w-oss` | Featured Python/web tools (`kiwoom-client`, `fin-checkup`, `kiwoom-order-guard`) |
| `timeline.exe` | `w-timeline` | True-scale career timeline (2011 to present) with paper and patent markers |
| `career.txt - Notepad` | `w-career` | Experience at Doosan Robotics, bitsensing, and University of Pretoria with images |
| `Education` | `w-edu` | University of Pretoria degrees (`PhD`, `MEng`, `BEng Hons`, `BEng`) and honors |
| `papers.txt - Notepad` | `w-papers` | Six peer-reviewed publications (2017–2025) and ten patent applications (2023–2025) |
| `Skills - Control Panel` | `w-skills` | Skill chips grouped across seven categories |

On viewports `>= 900px`, window title bars can be dragged to reposition windows; on narrower screens, windows stack vertically with the icon rail placed below.

## Research Figure Script

[`tools/make_figures.py`](../tools/make_figures.py) (`python3 tools/make_figures.py`) requires `numpy` and `matplotlib` and generates three 220-DPI PNG files in the working directory. The committed `r_*.png` copies are resized to 1000 px wide and reduced to a colour palette; do the same before replacing one, because `index.html` declares their size:

- `a_goals.png` — GOALS derivative-only 1-D line-search surrogate on noisy mini-batch loss (committed as [`r_goals.png`](../r_goals.png))
- `a_subdim.png` — 1-D quadratic subspace surrogate on the 2-D Ackley function (committed as [`r_subdim.png`](../r_subdim.png))
- `a_sensors.png` — Cantilever beam FEM stress mesh with spring supports and selected sensor nodes (committed as [`r_sensors.png`](../r_sensors.png))

## Tests

[`tests/site.test.cjs`](../tests/site.test.cjs) opens `index.html` in headless Chromium and checks the layout at nine widths, window actions, dragging and keyboard focus. The site itself needs none of this; install Playwright only to run the checks (Node.js 20 or later):

```bash
npm install --no-save --no-package-lock playwright@1.66.1
npx playwright install chromium
node --test tests/site.test.cjs
```
