import { STAR_COUNT } from '../constellation/constellation.figures';
import { Framing, TURN } from './star-map.math';
import { StarMapPointer } from './star-map.pointer';
import { STAR_STRIDE } from './star-map.scene';

const FRAME = 1000 / 60;
const FRAMING: Framing = { canvasW: 1440, canvasH: 900, cx: 720, cy: 450, boxW: 520 };

/**
 * The hand on the star map, driven by real pointer events and a stepped clock:
 * what it takes hold of, what it leaves to the page, and that it lets go.
 */
describe('StarMapPointer', () => {
  let hand: StarMapPointer;
  let allowed: boolean;
  let empty: HTMLElement;
  let text: HTMLElement;
  let link: HTMLElement;
  /** Star i sits at (600 + 40i, 450). */
  const stars = new Float32Array(STAR_COUNT * STAR_STRIDE);

  beforeEach(() => {
    for (let i = 0; i < STAR_COUNT; i++) {
      stars[i * STAR_STRIDE] = 600 + 40 * i;
      stars[i * STAR_STRIDE + 1] = 450;
    }
    allowed = true;
    empty = document.body.appendChild(document.createElement('div'));
    text = empty.appendChild(document.createElement('p'));
    link = empty.appendChild(document.createElement('a'));
    hand = new StarMapPointer(FRAMING, () => allowed);
    hand.attach();
  });

  afterEach(() => {
    hand.detach();
    empty.remove();
  });

  function fire(type: string, x: number, y: number, init: PointerEventInit = {}, on = empty): void {
    on.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: x,
        clientY: y,
        ...init,
      }),
    );
  }
  function step(frames = 1, resting = true, reduce = false): void {
    for (let i = 0; i < frames; i++) {
      hand.step(FRAME, stars, resting, reduce);
    }
  }
  const root = document.documentElement.classList;

  it('turns the figure with the hand: its near side follows the drag', () => {
    fire('pointerdown', 720, 450);
    fire('pointermove', 820, 490);
    step();

    // The camera goes the other way round, so the figure turns to the right and down.
    expect(hand.turnYaw).toBeLessThan(-0.2);
    expect(hand.turnPitch).toBeGreaterThan(0.1);
    expect(root).toContain('star-map-grabbing');
  });

  it('never turns past its limits, however far the drag goes', () => {
    fire('pointerdown', 720, 450);
    fire('pointermove', 9000, 9000);
    step();

    expect(Math.abs(hand.turnYaw)).toBeLessThanOrEqual(TURN.yawMax);
    expect(Math.abs(hand.turnPitch)).toBeLessThanOrEqual(TURN.pitchMax);
  });

  it('springs back to face-on after release, and then rests', () => {
    fire('pointerdown', 720, 450);
    fire('pointermove', 900, 450);
    step();
    fire('pointerup', 900, 450);
    step(1);
    expect(hand.turnYaw).not.toBe(0);
    step(300);

    expect(hand.turnYaw).toBe(0);
    expect(hand.moving).toBeFalse();
    expect(root).not.toContain('star-map-grabbing');
  });

  it('leaves text, links, right clicks and presses away from the figure to the page', () => {
    fire('pointerdown', 720, 450, {}, text);
    fire('pointerdown', 720, 450, {}, link);
    fire('pointerdown', 720, 450, { button: 2 });
    fire('pointerdown', 100, 100);
    fire('pointermove', 900, 450);
    step();

    expect(hand.turnYaw).toBe(0);
  });

  it('turns only sideways under a finger, starts on text, and yields to a scroll', () => {
    const touch = { pointerType: 'touch' };
    fire('pointerdown', 720, 450, touch, text);
    fire('pointermove', 780, 500, touch, text);
    step();
    expect(hand.turnYaw).toBeLessThan(0);
    expect(hand.turnPitch).toBe(0);

    fire('pointercancel', 780, 500, touch, text);
    step(300);
    expect(hand.turnYaw).toBe(0);
  });

  it('finds the star under the mouse, unless content is in front of it', () => {
    fire('pointermove', 643, 455);
    step();
    expect(hand.hovered).toBe(1);

    fire('pointermove', 643, 455, {}, text);
    step();
    expect(hand.hovered).toBe(-1);

    fire('pointermove', 643, 520);
    step();
    expect(hand.hovered).toBe(-1);
  });

  it('names no star while the figure is becoming another', () => {
    fire('pointermove', 640, 450);
    step(1, false);
    expect(hand.hovered).toBe(-1);
  });

  it('opens the bend under the cursor and closes it when the mouse leaves', () => {
    fire('pointermove', 300, 200);
    step();
    expect(hand.bend.x).toBe(300);
    expect(hand.bend.strength).toBeGreaterThan(0);
    step(120);
    expect(hand.bend.strength).toBe(1);

    fire('pointerout', 0, 0);
    step(120);
    expect(hand.bend.strength).toBe(0);
  });

  it('keeps only the hover under reduced motion', () => {
    fire('pointerdown', 720, 450);
    fire('pointermove', 900, 450);
    step();
    allowed = false;
    step(1, true, true);
    expect(hand.turnYaw).toBe(0);
    expect(hand.bend.strength).toBe(0);
    expect(hand.moving).toBeFalse();

    fire('pointerdown', 720, 450);
    fire('pointermove', 640, 450);
    step(1, true, true);
    expect(hand.turnYaw).toBe(0);
    expect(hand.hovered).toBe(1);
  });

  it('takes its listeners and cursor with it', () => {
    fire('pointerdown', 720, 450);
    hand.detach();
    fire('pointermove', 900, 450);
    step();

    expect(hand.turnYaw).toBe(0);
    expect(root).not.toContain('star-map-grab');
    expect(root).not.toContain('star-map-grabbing');
  });
});
