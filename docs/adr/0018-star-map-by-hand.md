# The star map answers the hand

**Status:** accepted (2026-12-22). Extends
[ADR-0014](0014-star-map-in-webgl-and-one-camera.md): the camera gains one more input, and the
_Star field_ now also moves around the cursor.

## Context

The star map had real depth, real distances and a camera, but a visitor could only watch it. It
turned a few degrees with the pointer and swung aside while scrolling; nothing on it could be
touched, and nothing said that its stars are real. It sits behind the page, so anything it answers
must never take a click, a text selection or a scroll from the content in front.

## Decision

- **Drag to turn.** Pressing the figure where no content is in front of it takes hold of it. It
  turns up to 70° sideways and 32° up or down, stiffening toward the limit rather than stopping,
  and springs back to face-on in about a second with the speed it was let go at. The spring is the
  one the Hairline figures use.
- **A morph takes the camera back.** The visitor's turn is weighted by one minus the swing, so the
  two never add up, and scrolling away always wins.
- **The field turns less than the figure.** Its share is capped at the angles a swing already uses,
  so the field's edge stays off screen without generating a wider sky.
- **Resting on a star names it**, with its distance in light-years, and lights it and its lines.
  The label takes the side that covers the fewest stars and lines.
- **The cursor works like a telescope.** Field stars part around it, and 2,000 fainter ones come
  into view within its reach, about 60 at a time. It runs in the vertex shader from one uniform;
  a hidden star is moved outside the clip volume, so it costs no fragments.
- **One place decides what the hand is doing.** `StarMapPointer` listens on the window, because the
  canvas is behind everything, and ignores presses that land on links, controls or text.
- **Touch turns sideways only.** The hero declares `touch-action: pan-y pinch-zoom`, so the browser
  keeps vertical scrolling and zoom. There is no cursor, so there are no names and no telescope.
- **Reduced motion keeps the names** and drops the rest.

## Rejected

- **three.js.** Weighed again for this. OGL, already loaded for the aurora, does all of it; three.js
  would add about 129 kB gzipped to a page that transfers about 118 kB.
- **Lines from the cursor to nearby stars.** Generic, and they would read as constellation links.
- **Free rotation with no return.** A figure left edge-on is no longer the constellation, and the
  figure is the page's wayfinding.

## Consequences

- `constellation.figures.ts` carries each star's name and distance as data.
- The names are an enhancement for a mouse: the map is `aria-hidden`, and nothing a visitor needs
  is only there. The SVG fallback has none of this.
