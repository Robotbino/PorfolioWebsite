# Portfolio — Design Language

Glossary for Bino Hlongwana's personal portfolio. It pins fuzzy words ("awwwards-worthy",
"tasteful", "the visitor") to precise meanings so design and motion decisions stay consistent.
This file is a glossary only — decisions live in `docs/adr/`; the architecture as built is walked
through in `docs/onboarding.html`.

## Language

**Awwwards-worthy**:
Built to the craft bar implied by the Awwwards rubric (Design 40% · Usability 30% ·
Creativity 20% · Content 10%) — not necessarily submitted. Pursued in two phases (see _Phase 1_,
_Phase 2_).
_Avoid_: "award-winning" (overclaims), "flashy", "fancy"

**Phase 1**:
The hiring portfolio, built to awwwards-craft standard. Optimises for the _Visitor_. The hiring
goal is served by impressing through craft and experience — not by fast information scanning.

**Phase 2**:
Pushing the concept far enough for an actual juried submission (the _Juror_). Sequenced after
Phase 1; same immersion-first priorities, higher polish and originality bar.

**Visitor** (who I optimise for):
Someone who engages with the experience. **Immersion outranks information scan-speed — even in
Phase 1.** (Supersedes an earlier "recruiter-speed wins" rule, dropped 2026-06-19.)

**Recruiter**:
A hiring reviewer doing a fast skim. Acknowledged, but explicitly **not** the optimisation target
— I bet on impressing them through craft, not catering to a 5-second skim.
_Avoid_: "user" (too vague)

**Juror**:
An Awwwards evaluator (or design peer) who gives ~60s to an immersive concept and rewards
originality + craft over information speed.
_Avoid_: "judge"

**Page** (retired):
The multipage framing — one URL per destination (`/`, `/work`, `/about`, `/contact`) with a
transition on entry/exit. Routing was removed when the site pivoted to the loop; there are no routes
in the app. Use _Destination_.
_Avoid_: "page", "route" (both describe the superseded framing)

**Less but better**:
The site's anchor principle (Dieter Rams), stated in the About copy. For motion it means restraint
over spectacle: opacity / blur / depth over distance, long calm `--ease-out-expo`, monochrome.
High-drama ideas (hyperspace warp, supernova) are explicitly rejected.
_Avoid_: "minimalist" used alone (implies sparse, which is not the point)

## The concept — Star-map wayfinding

**Star-map wayfinding**:
The unifying concept: the cosmos is the navigation system, not decoration. Each section of the loop
is a _Destination_; moving between them is _Travel_ across the star map; the constellation morph IS
the transition, driven continuously by scroll position.

**Destination**:
A full-viewport section of the looping scroll, presented as a place in the star map — Home, Work
(labelled "Experience"), About, Certifications, Contact. Each owns a constellation. Defined once in
`destinations.ts`, the single source of truth the shell sections, nav links, and constellation order
all derive from.
_Avoid_: "route" / "page" (that was the superseded multipage framing)

**Travel**:
Moving across the starfield from one _Destination_'s constellation to the next. Now scroll-driven:
the morph tracks scroll position continuously rather than firing on a navigation event. While the
stars re-form, the camera steps up to 15° aside and pulls back, then settles face-on at the next
_Destination_, so the figure reads exactly as the real one there. Must have a reduced-motion /
text-nav fallback. See [ADR-0014](adr/0014-star-map-in-webgl-and-one-camera.md).
_Avoid_: "page transition" (there is no routing); "background stars" (they are the map now, not a
backdrop)

**Constellation** (a Destination's emblem):
A **real** astronomical figure, one per _Destination_ — Ursa Major (Home), Orion (Work), Leo
(About), Corona Borealis (Certifications), Cygnus (Contact). All share the **same star count**
(`STAR_COUNT = 8`) so any two morph 1:1, but each keeps its **own real asterism lines**, which
cross-fade through the dim point of each transition. Authored in the `Star`/`Link` data format in
`constellation.figures.ts`, with each star's real distance and spectral class: drawn in WebGL, every
star sits on its sight line at a depth taken from its real distance (log-scaled and clamped), so the figure is exact from the resting
camera and comes apart in depth when the camera moves. A visitor can drag it to turn it, and rest on a star to
read its name and distance. The SVG drawing is the fallback.
(Bespoke, meaning-evoking figures were the original plan; ADR-0003 replaced them with real ones —
see [ADR-0003](adr/0003-looping-scroll-real-constellations.md) and
[ADR-0014](adr/0014-star-map-in-webgl-and-one-camera.md).)

**Star field**:
The faint background stars of the WebGL star map, spread in depth behind the constellations. They
never twinkle; they move when the camera does (pointer, or _Travel_), and around the cursor, where
they part and fainter ones come into view. See [ADR-0018](adr/0018-star-map-by-hand.md).
_Avoid_: "particles" (they are a place, not an effect)

**Camera**:
The one perspective the page's 3D shares — the hero exit, the project drum, the certificate
preview and the star map: `--camera-perspective` (1600px), mirrored as
`CAMERA_PERSPECTIVE_PX` and used as the star map's focal length, so a depth in CSS and a depth in
the star field mean the same thing. The _Toolset orbit_ is an illustration with its own stage and
scales its own camera to it.

**Wayfinding** (how nav reveals):
**Progressive.** A conventional labeled nav is the baseline and always operable (keyboard,
screen-reader, reduced-motion). The star-map interaction is revealed as an enhancement for visitors
who explore. The map is **never the only way** to navigate.

## The loop

> The site is now ONE continuous, downward-looping vertical scroll. The multipage routes were first
> made vestigial by the pivot and have since been removed entirely — there is no router in the app.
> See [ADR-0003](adr/0003-looping-scroll-real-constellations.md) for the pivot and
> [ADR-0004](adr/0004-seamless-loop-clone-wrap.md) for the seamless wrap.

**Cycle**:
One full pass through the five _Destinations_ (Home → Work → About → Certifications → Contact). In pixels it is the
scroll offset of the _Loop clone_'s top; the wrap subtracts exactly one cycle.

**Seam**:
The wrap point where the bottom of the loop rejoins the top. It is _invisible_: the reset happens on
a frame where the _Loop clone_ is pixel-identical to the real Home.
_Avoid_: "teleport" / "snap" (that was the old, visible behaviour I replaced).

**Loop clone**:
A second, non-interactive copy of the Home section placed after Contact. It gives the Contact→Home
morph its scroll distance _and_ acts as the seam buffer. It is `inert` + `aria-hidden` (no duplicate
tab stops or landmarks) and always visible (never caught mid-reveal).

**One-direction**:
The loop only wraps **downward**; scrolling up is normal native scroll and clamps at Home. Fully
bidirectional looping was rejected (fights native scroll at the top; jank risk).

## Interaction states & surfaces

**Nav fade**:
While scrolled away from Home, the Work/About/Certifications/Contact links fade to a faint ghost (still
focusable) and the Home (house) icon shrinks and mutes; full nav appears only at the Home
_Destination_. Driven by loop-aware distance-from-Home (not raw `scrollY`), so it is symmetric
around the _Seam_ and never pops there. Reveals to full on hover / focus; off under reduced
motion. A sibling **legibility scrim** — a `--scrim-rgb` gradient behind the bar, driven by the
same loop-aware distance but written on _every_ device and never zeroed by hover — keeps body
copy readable behind the transparent nav where the fade can't (touch, reduced motion, hover).
No blur, still no frosted backdrop. See [ADR-0005](adr/0005-loop-aware-nav-muting.md).

**Icon at viewport centre**:
The instant an About ledger's **numeral** crosses the vertical middle of the viewport — an
`IntersectionObserver` with `rootMargin: -50% 0 -50% 0`. It lights the numeral, and its icon
reacts through a sibling selector. (The name is from the card design the editorial rebuild
deleted; the observed element has been the numeral since.) It triggers the icon glow.

**Icon glow on centre**:
The one-shot icon animation played each time an icon reaches viewport centre — a small `scale`
pop with the glow ramping on, then settling back. Replaces the old hover-only infinite glow
(hover still works). Re-arms on exit, so it recurs each loop. Off under reduced motion.

**Inline icon**:
One of sixteen glyphs drawn from path data in `shared/icon`, rendered `1em` square in
`currentColor` by `<app-icon>`. Replaced the Font Awesome webfonts (~299 kB for those sixteen
shapes) — see [ADR-0009](adr/0009-inline-svg-icons.md). Because it is a path and not text, it takes
`filter: drop-shadow()`, never `text-shadow`.
_Avoid_: "icon font" (there isn't one any more)

**Portrait plate** (Plate 00):
The one photograph on the site: a square studio portrait in the About _Destination_, set as the
facts ledger's first entry — the ledger's column, its hairline rule, the plate, then the
Experience and Education rules. It hangs out of flow from the header's grid into the empty band
right of "About Me", so it adds no height on desktop; its size is coupled to the header by design.
No mask, tint or frame in either theme. It develops in (blur → sharp) after the type lands, and
its rule lights on the same centre crossing as the ledger numerals.
_Avoid_: "avatar", "headshot card" (both imply a chip or a surface — this is a print on the page)

**Toolset orbit**:
The illustration in the Experience _Destination_'s second ledger slot: a still black-hole image
(one crop per theme, its edges dissolved into the page by a mask) with ten tool logos travelling
two rings in perspective, directly on the orbit lines: larger and brighter on the near side, below
the hole, and always in front of it. Only the logos move, and only while it is on screen; under
reduced motion it is a still picture. See [ADR-0012](adr/0012-toolset-orbit.md) and
[ADR-0015](adr/0015-toolset-orbit-in-perspective.md).
_Avoid_: "skills table" (it replaced one), "video" (it isn't one)

**Role figure** (Plates 01–03):
The line drawing under the SITA positions in the Experience _Destination_: three glass
photographic plates in the groove of a ruled ledge, one standing on each month a position began.
The same field is on every plate, and one mark has crept between exposures. The scale is engraved
up to the current month in Pretoria, and the ledge runs on to the next June. At rest the newest
plate stands half lifted with the one bright edge, floating a little. Hovering a position line
lifts its plate, and the neighbours rise less. Left alone on screen, it plays a lap: each plate in
turn, oldest first, lighting its line, every 8 seconds. It engraves itself in once on arrival,
holds still off screen and under reduced motion, and is hidden when the role stacks. It was
designed with Hairline (source in `docs/hairline/plates/`) and ships as static SVG moved by CSS.
See [ADR-0016](adr/0016-experience-role-figure.md).
_Avoid_: "timeline" (it is a picture of one, not a chart), "Plate 00 series" in copy (the
portrait's name is internal)

**Listening dish**:
The radio dish standing on the Contact _Destination_'s colophon rule, in the bottom-right corner,
adapted from Hairline's Dish. It arrives stowed and swings up to rest, listening at the sky over
the page. While a mouse moves anywhere on screen it turns to listen there; left alone it surveys
the sky a stop at a time. It holds still off screen and under reduced motion, and is hidden below
1240px, where the corner closes. Source in `docs/hairline/listening/`. See
[ADR-0017](adr/0017-contact-listening-dish.md).
_Avoid_: "satellite" (it receives; nothing orbits), "radar" (it doesn't sweep for targets)

**Hero parallax**:
Depth near Home: the headline drifts a few pixels against the pointer while the star map's
camera orbits a point just in front of the constellation, so the figure drifts with the pointer and
the _Star field_ behind it moves further. One writer feeds both copies of the hero, so the _Seam_
never shows; the headline's part fades out away from Home (the camera keeps a gentle 30%) and all
of it is off for touch and reduced motion. See
[ADR-0013](adr/0013-hero-depth-and-motion-system.md) and
[ADR-0014](adr/0014-star-map-in-webgl-and-one-camera.md).

**Hero exit**:
Scrolling away from Home, the poster recedes into the _Camera_'s space, tips back from its foot
and dims. Scroll-linked, no script; it begins only after the hero's foot reaches the bottom of the
viewport.

**Drawn rule**:
A ledger hairline that draws itself left to right as its block arrives — the Experience index's
native beat, shared by the section kickers and the About, Certifications and Contact ledgers.
_Avoid_: "divider animation"

**Glass card** _(rejected — not in the codebase)_:
A frosted content-card surface (warm tint + `backdrop-filter` blur, hairline + top highlight,
depth shadow) proposed in [ADR-0006](adr/0006-glass-card-surface.md) but never implemented — the
editorial rebuild replaced every card with boxless hairline ledgers and radial scrims, and the
`--glass-*` tokens have been removed. The term is kept only so the ADR trail resolves; reach for
the **boxless scrim** idiom (see the section spreads), not a glass surface.
