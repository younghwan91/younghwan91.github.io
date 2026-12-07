<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/brand/wordmark-dark.svg">
  <img alt="younghwan91.github.io" src="docs/images/brand/wordmark-light.svg" height="52">
</picture>

# younghwan91.github.io

**Personal résumé homepage styled as a late-90s desktop — where each section of the CV opens as an interactive program window.**

Zero-build static site served directly by GitHub Pages at [younghwan91.github.io](https://younghwan91.github.io/).

[![Live Site](https://img.shields.io/badge/Live-younghwan91.github.io-008080)](https://younghwan91.github.io/)
[![Static HTML](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20JS-4c1)](index.html)

[Live site](https://younghwan91.github.io/) · [Quick start](#quick-start) · [What's inside](#whats-inside) · [Docs](docs/guide.md)

</div>

<p align="center">
  <img src="r_goals.png" width="49%" alt="GOALS derivative-only surrogate plot comparing noisy mini-batch loss with sampled directional derivatives">
  <img src="r_subdim.png" width="49%" alt="Sub-dimensional surrogate plot on the 2-D Ackley function with a 1-D quadratic fit">
  <br>
  <sub>Research illustrations embedded in <code>career.txt</code> and generated with Matplotlib in <code>tools/make_figures.py</code>.</sub>
</p>

## Quick start

```bash
git clone https://github.com/younghwan91/younghwan91.github.io.git
cd younghwan91.github.io
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser to preview the desktop locally. No build step, bundler, or credentials are required.

## What's inside

- **Retro 90s desktop shell:** Teal `#008080` workspace, beveled `#c0c0c0` window chrome, `IBM Plex Sans` and `Noto Sans KR` typography, pixel-art SVG sprites, a `Start` menu, and a bottom taskbar with a live clock.
- **Eight interactive CV windows:** Drag title bars on screens `>= 900px`, minimize or close `me.bmp`, `about.txt`, `Open source`, `timeline.exe`, `career.txt`, `Education`, `papers.txt`, and `Skills`, and switch focus from the taskbar or icon rail.
- **True-scale career timeline:** `timeline.exe` plots roles across University of Pretoria, bitsensing, and Doosan Robotics from 2011 to today, marking six peer-reviewed papers and ten patent applications by year.
- **Open-source showcase:** `C:\Open source` highlights [`kiwoom-client`](https://github.com/younghwan91/kiwoom-client), [`fin-checkup`](https://github.com/younghwan91/fin-checkup), and [`kiwoom-order-guard`](https://github.com/younghwan91/kiwoom-order-guard), alongside links to other KRX repositories.
- **Engineering and research visuals:** Robotic sanding lab photos, 4D imaging radar views, and three numerical optimization figures ([`r_goals.png`](r_goals.png), [`r_subdim.png`](r_subdim.png), [`r_sensors.png`](r_sensors.png)) in `career.txt`.
- **Zero-build GitHub Pages deployment:** Self-contained [`index.html`](index.html) paired with [`.nojekyll`](.nojekyll) and [`robots.txt`](robots.txt).

## Research figures

[`tools/make_figures.py`](tools/make_figures.py) uses `numpy` and `matplotlib` (STIX serif style at 220 DPI) to reproduce the three optimization illustrations in the current working directory:

```bash
python3 tools/make_figures.py
```

- `a_goals.png` (committed as [`r_goals.png`](r_goals.png)): GOALS gradient-only 1-D line-search surrogate on noisy mini-batch loss.
- `a_subdim.png` (committed as [`r_subdim.png`](r_subdim.png)): 1-D quadratic subspace surrogate on the 2-D Ackley function.
- `a_sensors.png` (committed as [`r_sensors.png`](r_sensors.png)): Cantilever beam FEM stress mesh with spring supports and six selected sensor nodes.

## Docs

| Doc | What's inside |
|---|---|
| [Repository guide](docs/guide.md) | Repository layout, desktop window inventory, and figure script details |
| [`index.html`](index.html) | Single-page desktop markup, styles, and window management script |
| [`tools/make_figures.py`](tools/make_figures.py) | Matplotlib script for the GOALS, sub-dimensional surrogate, and sensor-placement figures |

## Contributing & Contact

- **Issues and pull requests:** Open an issue or pull request on [GitHub](https://github.com/younghwan91/younghwan91.github.io) if you spot a layout bug, accessibility issue, or broken link.
- **Direct contact:** Reach Younghwan Chae by [email](mailto:chyohw97@gmail.com) or on [LinkedIn](https://www.linkedin.com/in/younghwan-chae/), or download the [English](https://github.com/younghwan91/resume/releases/latest/download/resume_en.pdf) and [Korean](https://github.com/younghwan91/resume/releases/latest/download/resume_ko.pdf) résumé PDFs.

## License

No `LICENSE` file is present in this repository. Unless noted otherwise, the site source, personal copy, and figure assets belong to Younghwan Chae.
