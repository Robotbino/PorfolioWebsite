import { Spring, spring, stepS } from '../shared/hairline/hairline.motion';
import { easeToward, smoothingK } from '../motion.math';
import { STAR_COUNT } from '../constellation/constellation.figures';
import { STAR_STRIDE } from './star-map.scene';
import { Framing, TURN, turnAngle } from './star-map.math';

/**
 * Content a mouse press belongs to: links, controls, and text the reader may
 * want to select. The map sits behind the page, so it only answers where
 * nothing in front of it would.
 */
const CONTENT =
  'a, button, input, textarea, select, label, p, h1, h2, h3, h4, h5, h6, li, dl, img, svg, article, nav, form, [role="dialog"]';
/** A finger can't select text by dragging, so only things that respond to a tap are off limits. */
const CONTROLS = 'a, button, input, textarea, select, label, nav, [role="dialog"]';

/** How far from a star's centre, in CSS px, the mouse still counts as on it. */
const HOVER_RADIUS = 26;
/** How far past the figure's box a press still takes hold of it, as a share of its width. */
const GRAB_REACH = 0.58;
/** Per-frame easing at 60Hz: the bend trailing the cursor, and stars lighting up. */
const BEND_EASE = 0.18;
const EMPHASIS_EASE = 0.16;

const GRAB_CLASS = 'star-map-grab';
const GRABBING_CLASS = 'star-map-grabbing';

/**
 * What the visitor's hand is doing to the star map: turning the constellation
 * by dragging it, resting on a star, or passing over the field. Events only
 * record; `step` runs once per drawn tick and turns them into the eased
 * numbers the camera, the figure and the field shader read.
 */
export class StarMapPointer {
  /** The constellation's turn, in radians, already limited. */
  turnYaw = 0;
  turnPitch = 0;
  /** Where the field bends, in CSS px on the canvas, and how strongly (0…1). */
  readonly bend = { x: 0, y: 0, strength: 0 };
  /** How lit each star is by the hover, 0…1. */
  readonly emphasis = new Float64Array(STAR_COUNT);
  /** The star under the mouse, or -1. */
  hovered = -1;
  /** Whether the last step changed anything that is drawn. */
  moving = false;

  private readonly yaw: Spring = spring(0, TURN.spring);
  private readonly pitch: Spring = spring(0, TURN.spring);
  private dragId = -1;
  private dragTouch = false;
  private lastX = 0;
  private lastY = 0;
  private movedX = 0;
  private movedY = 0;

  private x = 0;
  private y = 0;
  private inside = false;
  private overContent = true;

  constructor(
    private readonly framing: Readonly<Framing>,
    private readonly allowed: () => boolean,
  ) {}

  attach(): void {
    window.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onUp, { passive: true });
    window.addEventListener('pointercancel', this.onUp, { passive: true });
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerout', this.onOut, { passive: true });
  }

  detach(): void {
    window.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerout', this.onOut);
    this.dragId = -1;
    document.documentElement.classList.remove(GRAB_CLASS, GRABBING_CLASS);
  }

  /**
   * Advance by `dt` ms. `stars` is the last drawn frame's records, and
   * `resting` whether they form a whole figure (a star can't be named halfway
   * to becoming another). Reduced motion keeps the hover and drops the rest.
   */
  step(dt: number, stars: Float32Array, resting: boolean, reduce: boolean): void {
    this.hovered =
      resting && this.inside && !this.overContent && this.dragId < 0 ? this.starAt(stars) : -1;
    if (reduce) {
      this.settle();
      return;
    }

    let moving = this.dragId >= 0;
    if (dt > 0) {
      moving = this.stepTurn(dt / 1000) || moving;
    }

    const bend = this.bend;
    const k = smoothingK(dt, BEND_EASE);
    if (bend.strength === 0) {
      // Arriving from nowhere: open under the cursor, not on the way to it.
      bend.x = this.x;
      bend.y = this.y;
    }
    const beforeX = bend.x;
    const beforeY = bend.y;
    const beforeStrength = bend.strength;
    bend.x = easeToward(bend.x, this.x, k);
    bend.y = easeToward(bend.y, this.y, k);
    bend.strength = easeToward(bend.strength, this.inside ? 1 : 0, k);
    moving ||= bend.x !== beforeX || bend.y !== beforeY || bend.strength !== beforeStrength;

    const lit = smoothingK(dt, EMPHASIS_EASE);
    for (let i = 0; i < STAR_COUNT; i++) {
      const before = this.emphasis[i];
      this.emphasis[i] = easeToward(before, i === this.hovered ? 1 : 0, lit);
      moving ||= this.emphasis[i] !== before;
    }
    this.moving = moving;
  }

  private stepTurn(seconds: number): boolean {
    let moving: boolean;
    if (this.dragId >= 0) {
      // The figure stays under the hand; the speed is kept for the release.
      const perPx = TURN.perBox / Math.max(1, this.framing.boxW);
      moving = this.movedX !== 0 || this.movedY !== 0;
      this.hold(this.yaw, -this.movedX * perPx, seconds);
      this.hold(this.pitch, this.dragTouch ? 0 : this.movedY * perPx, seconds);
      this.movedX = this.movedY = 0;
    } else {
      const yaw = stepS(this.yaw, seconds);
      const pitch = stepS(this.pitch, seconds);
      moving = yaw || pitch;
    }
    this.turnYaw = turnAngle(this.yaw.x, TURN.yawMax);
    this.turnPitch = turnAngle(this.pitch.x, TURN.pitchMax);
    return moving;
  }

  private hold(axis: Spring, by: number, seconds: number): void {
    axis.x += by;
    const speed = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, by / seconds));
    // Averaged over a few frames: one coalesced move event is a poor measure.
    axis.v += (speed - axis.v) * 0.3;
  }

  private settle(): void {
    this.release();
    this.yaw.x = this.yaw.v = this.pitch.x = this.pitch.v = 0;
    this.turnYaw = this.turnPitch = 0;
    this.bend.strength = 0;
    this.emphasis.fill(0);
    this.moving = false;
  }

  /** The nearest star to the mouse within HOVER_RADIUS, or -1. */
  private starAt(stars: Float32Array): number {
    let best = -1;
    let bestDistance = HOVER_RADIUS;
    for (let i = 0; i < STAR_COUNT; i++) {
      const distance = Math.hypot(
        stars[i * STAR_STRIDE] - this.x,
        stars[i * STAR_STRIDE + 1] - this.y,
      );
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    }
    return best;
  }

  private withinReach(x: number, y: number): boolean {
    const { cx, cy, boxW } = this.framing;
    return Math.hypot(x - cx, y - cy) <= boxW * GRAB_REACH;
  }

  private readonly onDown = (e: PointerEvent): void => {
    if (this.dragId >= 0 || !e.isPrimary || e.button !== 0 || !this.allowed()) {
      return;
    }
    const touch = e.pointerType === 'touch';
    if (!this.withinReach(e.clientX, e.clientY) || within(e, touch ? CONTROLS : CONTENT)) {
      return;
    }
    this.dragId = e.pointerId;
    this.dragTouch = touch;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.movedX = this.movedY = 0;
    this.yaw.v = this.pitch.v = 0;
    if (!touch) {
      document.documentElement.classList.add(GRABBING_CLASS);
    }
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (e.pointerId === this.dragId) {
      this.movedX += e.clientX - this.lastX;
      this.movedY += e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    }
    if (e.pointerType === 'touch') {
      return;
    }
    this.x = e.clientX;
    this.y = e.clientY;
    this.inside = true;
    this.overContent = within(e, CONTENT);
    document.documentElement.classList.toggle(
      GRAB_CLASS,
      !this.overContent && this.allowed() && this.withinReach(this.x, this.y),
    );
  };

  /** Also a touch the browser has taken over for scrolling. */
  private readonly onUp = (e: PointerEvent): void => {
    if (e.pointerId === this.dragId) {
      this.release();
    }
  };

  private readonly onBlur = (): void => this.release();

  private readonly onOut = (e: PointerEvent): void => {
    if (!e.relatedTarget && e.pointerType !== 'touch') {
      this.inside = false;
    }
  };

  private release(): void {
    if (this.dragId >= 0) {
      this.dragId = -1;
      document.documentElement.classList.remove(GRABBING_CLASS);
    }
  }
}

function within(e: Event, selector: string): boolean {
  return e.target instanceof Element && e.target.closest(selector) !== null;
}
