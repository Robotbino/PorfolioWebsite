# Bino Hlongwana | Portfolio

A portfolio built as one continuous scrolling journey — five destinations (Home, Experience, About, Certifications, Contact) connected by a morphing star map and a WebGL aurora, looping seamlessly back to the start.

**→ [binohlongwana.netlify.app](https://binohlongwana.netlify.app/)**

[![Live site](https://img.shields.io/badge/Live_Site-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://binohlongwana.netlify.app/)
![Angular](https://img.shields.io/badge/Angular_21-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-990000?style=for-the-badge&logo=webgl&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

There is no router and there are no page loads. The whole site is a single scrolling loop whose
position is a signal, read every frame by a single shared `requestAnimationFrame` pulse running
outside Angular's zone. Everything below follows from that one decision.

---

## Contents

- [Start here: the onboarding doc](#-start-here-the-onboarding-doc)
- [Getting started](#-getting-started)
- [Features](#-features)
- [Tech stack](#️-tech-stack)
- [How it works](#️-how-it-works)
- [Project structure](#-project-structure)
- [Architecture decisions](#-architecture-decisions)
- [Deployment](#-deployment)
- [Screenshots](#-screenshots)

---

## 📚 Start Here: The Onboarding Doc

The best way to understand how everything works together is the **[interactive engineering onboarding guide](docs/onboarding.html)** — a self-contained HTML doc (no build step, no dependencies; just open `docs/onboarding.html` in any browser). It walks through:

- **Quick Start** — prerequisites, install & run, script reference, deployment
- **Architecture** — the star-map wayfinding concept, an interactive system diagram, the scroll loop that acts as the site's spine, signals and the 60fps hot path, and the theming model
- **Component Map** — a directory tour, why there is no router, every component, core service, and data file
- **Modification Guide** — step-by-step recipes for adding a project, updating certifications, tweaking the constellation, tuning the aurora, and adding a whole new destination

Supporting references:

- **[CONTEXT.md](CONTEXT.md)** — the design-language glossary
- **[docs/adr](docs/adr)** — Architecture Decision Records for every significant design choice

---

## 🏃 Getting Started

### Prerequisites

- Node.js `^20.19`, `^22.12` or `>=24` (what Angular 21 supports; CI runs on 24)
- The Angular CLI comes with the project — `npm start` runs it

### Install and run

```bash
git clone https://github.com/Robotbino/PorfolioWebsite.git
```

```bash
cd PorfolioWebsite && npm install && npm start
```

Visit `http://localhost:4200`.

> The repo also carries `.claude/launch.json`, which starts the same server on
> **4388** for the in-editor preview. Both are the same `npm start`.

### Scripts

| Script           | What it does                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| `npm start`      | Dev server with live reload on `:4200`                                                             |
| `npm run build`  | Production build into `dist/professional-porfolio/browser`, then generates the CSP into `_headers` |
| `npm run watch`  | Rebuilding development bundle, no server                                                           |
| `npm test`       | Unit tests in Karma + Jasmine (headless)                                                           |
| `npm run lint`   | ESLint over TypeScript and templates                                                               |
| `npm run format` | Prettier over TypeScript and config                                                                |

### Tests

```bash
npm test
```

The pure logic lives in unit-tested modules with colocated `.spec.ts` files — scroll math, the
constellation morph and its driver, star depths from real distances, the star map's camera,
scene and renderer, the shared camera constant, the frame pulse, theme decisions, certifications
math, destinations, the aurora and star-map palettes, the Toolset orbit's projection, the role
figure's calendar and frame, the Contact dish's aim and reach, section arrival anchoring, hero parallax, in-viewport observation, scroll lock, motion math, and the
page-inert isolation behind both overlays. Anything that can be a pure function is one, precisely
so it can be tested without a DOM.

Karma runs headless via [karma.conf.js](karma.conf.js), so this works in CI and in a container.

> **No Chrome installed?** Point Karma at another Chromium build — for example, on Windows:
>
> ```bash
> CHROME_BIN="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" npm test
> ```

---

## ✨ Features

- **Looping Scroll** — The page scrolls through all five sections and wraps invisibly back to the top via a cloned seam, so the journey never ends
- **3D Star Map** — A WebGL scene (via [OGL](https://github.com/oframe/ogl)) morphs between five real constellations as you scroll, each star set at a depth taken from its real distance (log-scaled), so the figure is exact at rest and comes apart in depth as the camera steps aside between destinations; drag the constellation to turn it, rest on a star for its real name and distance, or move the cursor to bring fainter stars into view; an SVG drawing takes over without WebGL
- **WebGL Aurora** — A GLSL simplex-noise shader (via [OGL](https://github.com/oframe/ogl)) renders a living aurora behind every section; coarse-pointer devices get an animated CSS-gradient fallback instead of a shader
- **Single Frame Loop** — One shared `requestAnimationFrame` pulse runs outside Angular's zone and drives every animation, keeping change detection off the hot path
- **Role Figure** — Under the SITA positions, three photographic plates stand on a ledge ruled up to the current month, one plate per position. Left alone it plays a lap, lifting each plate in turn and lighting its line; hovering a position lifts that plate instead. Designed with [Hairline](https://hairline.lucasmarkes.com), drawn as static SVG and moved by CSS alone
- **Listening Dish** — A radio dish stands on the Contact colophon's rule in the bottom corner. It swings up from its stow on arrival, turns to listen wherever your mouse is, and surveys the sky over the page when left alone. Adapted from Hairline's Dish, drawn on the shared frame pulse only while it turns
- **Horizontal Projects Showcase** — The Experience section pins and scrolls its project cards sideways on the same rAF pulse, with keyboard framing and a progress indicator
- **Certification Spotlight** — Each certification opens full-size in a focus-trapped overlay with a verify link; on fine pointers a floating preview tethers to the cursor
- **Contact Form** — Visitors can send a message without leaving the page. [Netlify Forms](https://docs.netlify.com/manage/forms/setup/) receives it, so there is no backend; a hidden field catches spam bots, and a failed send keeps the message and offers the email address
- **Marquee Email** — The Contact finale features a large marquee email with one-click copy-to-clipboard, plus a colophon with a live SAST clock
- **Theme Toggle** — Dark/light mode with system-preference detection, `localStorage` persistence, and a signals-based `ThemeService` the whole app reacts to
- **No Theme Flash** — An inline pre-paint guard in `index.html` sets the theme class before Angular boots, mirroring `theme.decision.ts`
- **Accessible** — Semantic HTML, ARIA labels, keyboard navigation, and full `prefers-reduced-motion` support (the morph and aurora settle down when asked)
- **Responsive** — Optimized layouts for desktop, tablet, and mobile
- **CV Download** — One click, straight to your downloads folder — recruiters, this one's for you ;)

---

## 🛠️ Tech Stack

| Category   | Technologies                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Framework  | Angular 21 (standalone components + signals)                                                   |
| Language   | TypeScript 5.9                                                                                 |
| Graphics   | OGL (WebGL star map + aurora shader), SVG fallback, Web Animations                             |
| Styling    | CSS3 (Custom Properties, Flexbox, Grid)                                                        |
| Typography | Nohemi (display), Atkinson Hyperlegible (body/UI), Instrument Serif (accent) — all self-hosted |
| Icons      | Inline SVG (`shared/icon`)                                                                     |
| Testing    | Jasmine + Karma                                                                                |
| Hosting    | Netlify                                                                                        |

Runtime dependencies are deliberately few: Angular, OGL and RxJS. No animation library, no GSAP,
no UI kit, and no icon font — the motion is hand-rolled against the shared frame pulse, and the
sixteen icons ship as path data rather than the 299 kB Font Awesome cost to draw them.

---

## 🏗️ How It Works

The scroll loop is the spine of the site. `ScrollLoopService` owns the reader's **cycle position**
(0 = Home, 1 = Experience, … wrapping at the seam), with the arithmetic extracted into pure,
unit-tested functions in `scroll-loop.math.ts`. The app shell feeds it raw scroll offsets;
everything else — the constellation morph, the loop-aware nav muting, the projects showcase —
reads the position signal from the shared frame pulse without ever triggering change detection
at 60fps.

Three rules keep that hot path honest:

1. **One pulse.** `FramePulseService` owns the only `requestAnimationFrame` loop; components
   subscribe to it rather than starting their own.
2. **One observer seam.** `InViewportService` owns viewport observation, so offscreen work pauses
   instead of burning frames.
3. **Pure math, testable.** Anything that can be a function of numbers is one: `scroll-loop.math.ts`,
   `motion.math.ts`, `arrival.math.ts`, `certifications.math.ts`, `constellation-morph.ts`,
   `constellation-depth.ts`, `star-map.math.ts`, `tool-orbit.math.ts`, `role-figure.math.ts`,
   `contact-dish.math.ts`, `theme.decision.ts`.

There is deliberately **no Angular Router** and no NgModule: the app bootstraps through
`bootstrapApplication`, and the five destinations are defined once in
`src/app/destinations.ts` and composed into a single looping page by the app shell. Adding a
destination means adding an entry there — the nav, the constellation, and the loop arithmetic all
derive from that list.

Every component is `OnPush`, which the lint config enforces: with one shared frame loop driving
the animation, a default-strategy component would be re-checked on every event it never needs.

---

## 📁 Project Structure

```
src/app/
├── aurora/                    # WebGL aurora background (OGL + GLSL shader, coarse-pointer CSS fallback)
├── constellation/             # Star data (real distances), morph driver, interpolation, SVG fallback
├── core/                      # Services: frame pulse (shared rAF), theme, motion settings,
│                              #   in-viewport, scroll lock, nav transitions, aurora + star-map
│                              #   palettes, the shared camera constant
├── landingpage/               # Home / hero section + CV download
├── layout/site-nav/           # Navigation with loop-aware muting
├── pages/
│   ├── work/                  # Experience timeline, role figure, Toolset orbit in perspective + horizontal showcase
│   ├── about/
│   ├── certifications/        # Spotlight overlay (certifications-data.ts, certifications.math.ts)
│   └── contact/               # Contact form, marquee email, channels, colophon, the listening dish
├── star-map/                  # WebGL star map (OGL): camera rig, scene, renderer, shaders
├── shared/
│   ├── hairline/              # Hairline's vendored geometry, spring and palette (both figures)
│   ├── icon/                  # Inline SVG icon set (path data + <app-icon>)
│   └── theme-toggle/
├── destinations.ts            # Single source of truth for the five destinations
├── scroll-loop.service.ts     # Scroll cycle state + seam wrap
├── scroll-loop.math.ts        # Pure scroll math (unit-tested)
├── motion.math.ts             # Frame-rate-independent smoothing (unit-tested)
├── arrival.math.ts            # Where each section's arrival scale is anchored (unit-tested)
└── scroll-reveal.directive.ts # Fade-in-on-scroll behavior
src/
├── assets/                    # CV, portrait, project shots, certificate images, self-hosted fonts
├── index.html                 # Font preloads, pre-paint theme guard, JSON-LD
└── styles.css                 # Design tokens, @font-face, global type scale
public/                        # robots.txt, sitemap, manifest, icons, share card, form definition for Netlify
scripts/gen-headers.mjs        # Generates the CSP into the built _headers
.github/workflows/ci.yml       # Lint, format, test, build on every push
docs/
├── onboarding.html            # ⭐ Interactive engineering onboarding guide — start here
└── adr/                       # Architecture Decision Records
CONTEXT.md                     # Design-language glossary
```

---

## 📐 Architecture Decisions

Every significant design decision is recorded as an ADR — including the ones that were tried and
rejected, because the trail is the point.

| ADR                                                         | Decision                                                      | Status                       |
| ----------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------- |
| [0001](docs/adr/0001-full-multipage-immersion-first.md)     | Full multipage routing, immersion-first                       | accepted, superseded by 0003 |
| [0002](docs/adr/0002-star-map-wayfinding-concept.md)        | Star-map wayfinding as the unifying concept                   | accepted, revised by 0003    |
| [0003](docs/adr/0003-looping-scroll-real-constellations.md) | Looping-scroll immersion with real constellations             | accepted                     |
| [0004](docs/adr/0004-seamless-loop-clone-wrap.md)           | Seamless one-direction loop via a cloned Home buffer          | accepted                     |
| [0005](docs/adr/0005-loop-aware-nav-muting.md)              | Loop-aware (Home-anchored) navigation muting                  | accepted                     |
| [0006](docs/adr/0006-glass-card-surface.md)                 | Frosted-glass surface for content cards                       | **rejected**                 |
| [0007](docs/adr/0007-deepen-cycle-module.md)                | Deepen the Cycle into `ScrollLoopService`                     | accepted                     |
| [0008](docs/adr/0008-projects-showcase-legibility.md)       | Projects showcase — progress, focus, keyboard framing         | accepted                     |
| [0009](docs/adr/0009-inline-svg-icons.md)                   | Inline SVG icon set instead of an icon font                   | accepted                     |
| [0010](docs/adr/0010-standalone-angular-21.md)              | Standalone components on Angular 21                           | accepted                     |
| [0011](docs/adr/0011-projects-showcase-3d-cards.md)         | Projects showcase — cards in 3D space                         | accepted                     |
| [0012](docs/adr/0012-toolset-orbit.md)                      | Toolset orbit — a still black hole with ten tools circling it | accepted, revised by 0015    |
| [0013](docs/adr/0013-hero-depth-and-motion-system.md)       | Hero depth and one motion system                              | accepted, revised by 0014    |
| [0014](docs/adr/0014-star-map-in-webgl-and-one-camera.md)   | Star map in WebGL, and one shared camera                      | accepted                     |
| [0015](docs/adr/0015-toolset-orbit-in-perspective.md)       | Toolset orbit in perspective                                  | accepted                     |
| [0016](docs/adr/0016-experience-role-figure.md)             | A Hairline figure under the SITA positions                    | accepted                     |
| [0017](docs/adr/0017-contact-listening-dish.md)             | A listening dish in the Contact corner                        | accepted                     |
| [0018](docs/adr/0018-star-map-by-hand.md)                   | The star map answers the hand                                 | accepted                     |

---

## 🚀 Deployment

Live at **[binohlongwana.netlify.app](https://binohlongwana.netlify.app/)**, deployed to **Netlify**
via [netlify.toml](netlify.toml):

- Build: `npm run build` (`ng build`, then `scripts/gen-headers.mjs`)
- Publish directory: `dist/professional-porfolio/browser`
- SPA fallback: `/* → /index.html 200` (also mirrored in `src/_redirects`)
- Caching and security headers live in [netlify.toml](netlify.toml); the
  Content-Security-Policy is generated into `_headers` after each build, because
  it carries the hash of the pre-paint theme guard in `index.html`
- The contact form needs **form detection** enabled under Forms in the Netlify dashboard, plus an email
  notification for new submissions. Netlify reads the form's fields from
  [public/\_\_forms.html](public/__forms.html), so a new field has to be added there too

---

## 📸 Screenshots

<details>
<summary>Click to expand</summary>

### Dark Mode

![Portfolio in dark mode](src/assets/portfolio_dark_mode.webp)

### Light Mode

![Portfolio in light mode](src/assets/portfolio_light_mode.webp)

</details>

---

## 📬 Contact

**Bino Hlongwana** :)

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/bino-hlongwana-162226272)
[![GitHub](https://img.shields.io/badge/GitHub-100000?style=flat&logo=github&logoColor=white)](https://github.com/Robotbino)
[![Email](https://img.shields.io/badge/Email-D14836?style=flat&logo=gmail&logoColor=white)](mailto:HlongwanaBino@gmail.com)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
