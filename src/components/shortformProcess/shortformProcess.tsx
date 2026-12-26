"use client";
import "./shortformProcess.css";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Five arrows chasing each other around a 600x600 ring, clockwise:
 * target -> clipboard -> camera -> film -> rocket -> back to target.
 *
 * The arrows are built from the constants under "Arrow geometry" rather than
 * stored as paths, and every size there is a design value times ARROW_SCALE --
 * so making the arrows thinner or fatter is that one number. Figures below are
 * at the current scale of 0.75.
 *
 * BAND. Symmetric about a constant midline at r=204: the half-width tapers from
 * 25.5px at the tail (51px wide) to 34.5px at the head base (69px wide), and
 * BOTH edges taper by the same amount. That symmetry is what keeps a tail
 * centred inside the head lapping over it. Tapering only the inner edge --
 * with the outer pinned to a circle -- drifts the centreline outward at the
 * tail, so the tail sticks out further on the outer side than the inner one.
 * The cost of fixing it is that the outer edge is a spiral rather than a
 * circular arc, so the silhouette breathes between r=229.5 and r=238.5.
 *
 * HEAD. A symmetric straight-edged triangle, 69px long with a 73deg tip, big
 * enough for the icon to sit inside it. Base midpoint and tip both sit on the
 * midline and the barbs go PERPENDICULAR to that base->tip axis, which makes
 * the two slanted edges exactly equal (85.7px each). Barbs on a radial line
 * instead leave the tip visibly off-centre, because the perpendicular bisector
 * of a radial segment is the tangent and the midline curves away from it.
 *
 * OVERLAP. Those straight head edges cut a chord inside the outer radius, so
 * each arrow sweeps 89.25deg -- 17.25deg more than the 72deg it owns -- to
 * keep the next arrow's blunt tail end buried under the head. 10.75deg is the
 * minimum that still works, so there is room to spare. The overlap scales
 * with the head, so that margin holds at any ARROW_SCALE from 0.5 up.
 *
 * Every arrow and every icon is its own <path> so they can be animated
 * independently -- see the scroll timeline below.
 */

/**
 * A step of the process. Every step owns one arrow on the ring, built from its
 * tailAngle -- see ARROWS, which is indexed the same as STEPS.
 */
type Step = {
  id: string;
  /** Human-readable name of the stage, used for the accessible description. */
  label: string;
  /** What the stage involves, in at most two sentences. */
  description: string;
  /**
   * Polar angle of the blunt tail edge, in SVG degrees about (300,300) -- so
   * 0 points right and angles grow clockwise on screen. The arrow runs from
   * here to tailAngle + ARROW_SWEEP, where its tip sits on the midline.
   */
  tailAngle: number;
  /**
   * Stroked line-art icon from Lucide, authored in a 24x24 box. Lucide ships
   * each icon as several elements -- <circle>, <rect>, <line>, multiple
   * <path>s -- so each one here is flattened into a single d: the reveal below
   * drives one dashoffset per icon, which needs one path to measure.
   * Subpaths are ordered so the icon draws itself outside-in.
   */
  icon: string;
};

/** Flow order. Also the order the animation timeline steps through. */
const STEPS: Step[] = [
  {
    id: "target",
    label: "Strategy",
    description:
      "We define who you are talking to and what the content has to achieve. Every decision after this is measured against those goals.",
    tailAngle: 139,
    // lucide/target -- three concentric circles, as arc pairs.
    icon: "M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  },
  {
    id: "clipboard",
    label: "Plan",
    description:
      "The strategy turns into a concrete calendar of hooks, formats and posting cadence. You sign off on it before anything is shot.",
    tailAngle: 211,
    // lucide/clipboard-check -- board, then the clip <rect>, then the tick.
    icon: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM9 14l2 2 4-4",
  },
  {
    id: "camera",
    label: "Film",
    description:
      "We capture weeks of content in a single focused shoot. Batching keeps production light and your calendar clear.",
    tailAngle: 283,
    // lucide/video -- body <rect> first, then the lens wedge.
    icon: "M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM16 13l5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",
  },

  {
    id: "film",
    label: "Edit",
    description:
      "Every take is cut, captioned and scored into a piece that holds attention from the first frame. You review each edit before it ships.",
    tailAngle: 355,
    // lucide/film -- frame <rect>, then the two rails, then the sprockets.
    icon: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 3v18M17 3v18M3 12h18M3 7.5h4M3 16.5h4M17 7.5h4M17 16.5h4",
  },
  {
    id: "rocket",
    label: "Publish & Optimize",
    description:
      "We distribute the content at the times your audience is watching. By analyzing what works best, we improve our system with each round.",
    tailAngle: 67,
    // lucide/rocket -- body first, then the two fins, then the exhaust.
    icon: "M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09",
  },
];

/**
 * Every arrow must paint above the one it laps onto, which is a cycle: target
 * over clipboard over camera over film over rocket -- and rocket over target.
 * No flat paint order satisfies all five, so we paint STEPS in reverse (rocket
 * first, target last) and then re-stamp rocket's head on top through a wedge
 * clip to close the loop. The wedge only spans rocket's own arrowhead, where
 * the only other geometry is target's tail.
 */
const PAINT_ORDER = STEPS.map((step, index) => ({
  step,
  index,
})).reverse();

const CYCLE_CLOSER_ID = "rocket";

/* --- Arrow geometry ----------------------------------------------------- */

const CENTER = 300;
const MIDLINE_RADIUS = 204;

/**
 * The one size knob. Every length below is the arrow's original design value
 * times this, so the band, the head, the overlap and the icon all shrink or
 * grow together and the icon keeps fitting its head the same way.
 */
const ARROW_SCALE = 0.75;

/** Band half-width at the blunt tail, and where it meets the head's base. */
const TAIL_HALF_WIDTH = 34 * ARROW_SCALE;
const HEAD_BASE_HALF_WIDTH = 46 * ARROW_SCALE;
/** Base midpoint to tip, and base midpoint to each barb: a 73deg tip. */
const HEAD_LENGTH = 92 * ARROW_SCALE;
const HEAD_HALF_WIDTH = 68 * ARROW_SCALE;
/**
 * Degrees from an arrow's tail edge to its tip: the slot it owns plus enough
 * overlap to bury the next tail under the head. See OVERLAP above.
 */
const ARROW_SWEEP = 360 / STEPS.length + 23 * ARROW_SCALE;
/**
 * Every icon is 24x24, so they all share one recipe: centre the box on the
 * origin, scale it, then move it onto the head's axis ICON_INSET in from the
 * base. Scaling multiplies the stroke too, so the stylesheet divides it back
 * out -- the value is handed over as --icon-scale on the <svg>.
 */
const ICON_SCALE = 2.3 * ARROW_SCALE;
const ICON_INSET = 24 * ARROW_SCALE;
/** Longest stretch of a band edge drawn as one cubic, in degrees. */
const EDGE_SEGMENT = 15;

type Point = [number, number];

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;
const fmt = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

const polar = (degrees: number, radius: number): Point => [
  CENTER + radius * Math.cos(toRadians(degrees)),
  CENTER + radius * Math.sin(toRadians(degrees)),
];

/** Polar angle of a point, unwrapped to sit at or after `from`. */
const angleAfter = ([x, y]: Point, from: number) => {
  let angle = toDegrees(Math.atan2(y - CENTER, x - CENTER));
  while (angle < from) angle += 360;
  return angle;
};

type Arrow = {
  /** Filled arrow body. */
  path: string;
  /** Places the icon box inside the head: re-origin, scale, position. */
  iconTransform: string;
  /** Angular span of the head, barb to tip -- what the cycle closer clips to. */
  headStart: number;
  tipAngle: number;
};

const buildArrow = (tailAngle: number): Arrow => {
  const tipAngle = tailAngle + ARROW_SWEEP;
  // The head's axis is a chord of the midline, so its base midpoint sits back
  // from the tip by the angle that chord subtends.
  const baseAngle =
    tipAngle - 2 * toDegrees(Math.asin(HEAD_LENGTH / (2 * MIDLINE_RADIUS)));
  const base = polar(baseAngle, MIDLINE_RADIUS);
  const tip = polar(tipAngle, MIDLINE_RADIUS);
  const axisLength = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  const axis: Point = [
    (tip[0] - base[0]) / axisLength,
    (tip[1] - base[1]) / axisLength,
  ];
  // Perpendicular to the axis, pointing away from the centre.
  const normal: Point =
    axis[1] * (base[0] - CENTER) - axis[0] * (base[1] - CENTER) > 0
      ? [axis[1], -axis[0]]
      : [-axis[1], axis[0]];
  const along = (from: Point, dir: Point, distance: number): Point => [
    from[0] + dir[0] * distance,
    from[1] + dir[1] * distance,
  ];
  const outerBarb = along(base, normal, HEAD_HALF_WIDTH);
  const innerBarb = along(base, normal, -HEAD_HALF_WIDTH);

  // The band tapers linearly in angle from the tail to the head's base, and
  // side is +1 for the outer edge, -1 for the inner one.
  const taper =
    (HEAD_BASE_HALF_WIDTH - TAIL_HALF_WIDTH) / (baseAngle - tailAngle);
  const edgeRadius = (side: number, angle: number) =>
    MIDLINE_RADIUS + side * (TAIL_HALF_WIDTH + taper * (angle - tailAngle));
  const edgePoint = (side: number, angle: number) =>
    polar(angle, edgeRadius(side, angle));
  /** d(edgePoint)/d(angle), per degree. */
  const edgeTangent = (side: number, angle: number): Point => {
    const r = edgeRadius(side, angle);
    const cos = Math.cos(toRadians(angle));
    const sin = Math.sin(toRadians(angle));
    const dr = side * taper;
    const k = toRadians(1);
    return [dr * cos - r * k * sin, dr * sin + r * k * cos];
  };

  // Where an edge runs into the head's base line. Each edge crosses it once
  // between tail and tip, so bisection on the side of the line finds it.
  const meetBase = (side: number) => {
    let lo = tailAngle;
    let hi = tipAngle;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const [x, y] = edgePoint(side, mid);
      if ((x - base[0]) * axis[0] + (y - base[1]) * axis[1] < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  // The edge as cubics, control points a third of the way along each end's
  // tangent. On a spiral this gentle that is well inside a pixel.
  const edgeCurve = (side: number, from: number, to: number) => {
    const count = Math.ceil(Math.abs(to - from) / EDGE_SEGMENT);
    const step = (to - from) / count;
    let d = "";
    for (let i = 0; i < count; i++) {
      const a0 = from + i * step;
      const a1 = a0 + step;
      const c0 = along(edgePoint(side, a0), edgeTangent(side, a0), step / 3);
      const c1 = along(edgePoint(side, a1), edgeTangent(side, a1), -step / 3);
      d += `C${fmt(c0)} ${fmt(c1)} ${fmt(edgePoint(side, a1))}`;
    }
    return d;
  };

  const outerMeet = meetBase(1);
  const innerMeet = meetBase(-1);
  const path =
    `M${fmt(edgePoint(1, tailAngle))}` +
    edgeCurve(1, tailAngle, outerMeet) +
    `L${fmt(outerBarb)}L${fmt(tip)}L${fmt(innerBarb)}` +
    `L${fmt(edgePoint(-1, innerMeet))}` +
    edgeCurve(-1, innerMeet, tailAngle) +
    "Z";

  const icon = along(base, axis, ICON_INSET);
  return {
    path,
    iconTransform: `translate(${fmt(icon)}) scale(${ICON_SCALE}) translate(-12 -12)`,
    headStart: Math.min(
      angleAfter(outerBarb, tailAngle),
      angleAfter(innerBarb, tailAngle),
    ),
    tipAngle,
  };
};

/** Indexed the same as STEPS. */
const ARROWS = STEPS.map((step) => buildArrow(step.tailAngle));

/**
 * The wedge the cycle closer is re-stamped through: from just behind its
 * rearmost barb to just past its tip, out past the ring. Always under 180deg
 * and clockwise, so large-arc 0, sweep 1.
 */
const CYCLE_CLOSER_CLIP = (() => {
  const closer = ARROWS[STEPS.findIndex((s) => s.id === CYCLE_CLOSER_ID)];
  const from = polar(closer.headStart - 3, CENTER);
  const to = polar(closer.tipAngle + 2, CENTER);
  return `M${CENTER} ${CENTER} L${fmt(from)} A${CENTER} ${CENTER} 0 0 1 ${fmt(to)} Z`;
})();

/* --- Reveal geometry ---------------------------------------------------- */

/**
 * Each arrow is unmasked by a fat arc stroked along the midline, so the reveal
 * front is a radial line sweeping tail -> head. The stroke has to be wide
 * enough to clear the widest part of the arrow, which is the head barbs at
 * r=154 and r=254.4 -- 150 covers r=129..279 with room to spare.
 */
const REVEAL_BAND = 150;
/** Degrees of slack at both ends so the butt caps never clip the tail or tip. */
const REVEAL_PAD = 3;

/** Midline arc spanning one arrow, from just behind its tail to past its tip. */
const revealArc = (tailAngle: number) => {
  const [x0, y0] = polar(tailAngle - REVEAL_PAD, MIDLINE_RADIUS);
  const [x1, y1] = polar(tailAngle + ARROW_SWEEP + REVEAL_PAD, MIDLINE_RADIUS);
  // Always under 180deg, always clockwise: large-arc 0, sweep 1.
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${MIDLINE_RADIUS} ${MIDLINE_RADIUS} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

/** Length of the path, used to park a dashoffset at "not drawn yet". */
const pathLength = (_: number, el: SVGPathElement) => el.getTotalLength();

/**
 * Where each step's icon starts drawing, relative to the end of its own arrow
 * reveal: the rear barb of the head is in view by ~73% of the sweep, so
 * starting the icon 0.25 before the reveal lands puts it inside a head that
 * already exists.
 */
const ICON_LEAD = 0.25;
/** Timeline units an icon takes to draw itself. */
const ICON_DRAW = 0.5;
/** Timeline units an arrow takes to wipe from its tail to its tip. */
const ARROW_DRAW = 1;

/* --- Card timing -------------------------------------------------------- */

/** Timeline units the carousel takes to shift by one slot. */
const CARD_SLIDE = 0.6;

/* --- Card layouts ------------------------------------------------------- */

/**
 * Wide screens: a stack that only ever grows. Every card shares one grid cell,
 * waits off the bottom of the screen, and rises onto the front of the deck as
 * its own arrow is drawn -- covering the body of the card before it while
 * leaving its title on show. Nothing leaves, so by the end the reader has the
 * whole process in front of them as a deck of titles under the step they are
 * on.
 *
 * Each landing pushes every card already there one level further back: up by
 * CARD_RECEDE_Y and down in scale by CARD_RECEDE_SCALE, so the deck tapers off
 * into the background with the oldest card smallest and highest. The whole
 * deck moves together, so the strip of title showing between one card and the
 * next stays CARD_STACK_OFFSET throughout. Scale is pinned to the top edge so
 * that strip is measured from where the card's title actually is.
 *
 * Paint order is the DOM order the cards are rendered in: a transformed element
 * paints as a positioned one, so the later card in the markup is the one on
 * top. That is the order we want, which is why no z-index is set here.
 *
 * Scrub runs this backwards as well, which is what drops a card back off the
 * bottom on the way up.
 */

/** How much of the card underneath stays visible. Enough for its title. */
const CARD_STACK_OFFSET = 48;
/**
 * How far the last card lands below the first, and so how much taller the
 * finished stack is than any one card in it. Derived rather than typed out, so
 * the stack stays centred if the offset or the number of steps changes.
 */
const CARD_STACK_DEPTH = (STEPS.length - 1) * CARD_STACK_OFFSET;
/** How far a card rises, in px, each level it is pushed back. */
const CARD_RECEDE_Y = 12;
/**
 * How much a card shrinks each level it is pushed back. With five steps the
 * card at the very back ends at 0.84.
 */
const CARD_RECEDE_SCALE = 0.04;
/**
 * Timeline units a card takes to rise. Tied to the arrow it belongs to, so the
 * card lands on the beat its arrow finishes filling.
 */
const CARD_RISE = ARROW_DRAW;
/**
 * How far below its resting place a card waits. The pin holds the stack around
 * the middle of the window, so half a viewport already clears the bottom of
 * the screen -- and it asks the card to cover half the ground in the one
 * arrow-draw it has to get there, which is the difference between rising and
 * being flung. Function-based so it re-resolves when the ScrollTrigger
 * refreshes on a resize -- see invalidateOnRefresh.
 */
const cardEntryTravel = () => window.innerHeight * 0.5;

/**
 * Where card `index` sits once step `active` has landed. A card whose step has
 * not come yet is waiting off the bottom of the screen; the rest are `depth`
 * levels behind the front of the deck.
 *
 * Every property either layout touches is stated in both, so switching between
 * them leaves nothing behind from the other one -- the stack never moves
 * sideways, but it has to say so.
 */
const stackCardState = (index: number, active: number): gsap.TweenVars => {
  const shown = index <= active;
  const depth = active - index;
  return {
    xPercent: 0,
    x: 0,
    yPercent: 0,
    /**
     * The grid has one row to centre, one card tall, but the stack grows
     * downward out of it: centring that row hangs the finished deck half the
     * depth too low, and starting it at the top leaves it the same distance
     * too high. Lifting every card by half the depth centres the stack as a
     * whole, which is the midpoint between the two.
     *
     * That is the finished deck. Before then the whole deck sits one
     * CARD_RECEDE_Y lower for every card still to come, and the rise it makes
     * as each one lands is the recede.
     */
    y: shown
      ? index * CARD_STACK_OFFSET -
        CARD_STACK_DEPTH / 2 +
        (STEPS.length - 1 - active) * CARD_RECEDE_Y
      : cardEntryTravel,
    scale: shown ? 1 - depth * CARD_RECEDE_SCALE : 1,
    transformOrigin: "50% 0%",
    opacity: shown ? 1 : 0,
  };
};

/**
 * Narrow screens keep the carousel, because there is no room for a column of
 * five beside a diagram that has already dropped below it. The cards ride a
 * line of slots numbered by their offset from the step being drawn: 0 is the
 * slot on show, -1 the step just finished, +1 the one coming next. Every step
 * shifts each card one slot closer to 0 and on out the far side; a card past
 * the limit is parked in the last slot with nothing showing, so it holds still
 * until its turn comes round.
 */
type CardLayout = {
  /** Slots either side of 0. A card beyond it is clamped into the last one. */
  slotLimit: number;
  /** Where a card sits, and how it looks, in a given slot. */
  state: (slot: number) => gsap.TweenVars;
};

/** Slot pitch for the sliding layout, in percent of a card's own width. */
const CARD_SLIDE_OFFSET = 100;
/**
 * Extra pitch on top of that width, in px, and so the literal gap between the
 * card leaving and the card arriving. It cannot come from `gap` on their
 * container: every card is in the same grid cell, and a grid with one cell has
 * nothing to put a gap between. The space has to be carried by the move
 * itself -- which is why it is stated here in px rather than as more percent,
 * since a gap that grew with the card would not be a gap so much as a pause.
 */
const CARD_SLIDE_GAP = 32; // 2rem

/**
 * Narrow screens: one slot, crossed horizontally. There is no width to spare
 * for a neighbour to be legible beside it, so the cards travel single file --
 * the next one in from the right as the current one leaves to the left -- and
 * the limit drops to 1, because one slot off centre is already out of frame.
 *
 * A pitch of a full card width plus the gap is what keeps the two cards in
 * flight apart: halfway through a shift they are CARD_SLIDE_GAP from each
 * other rather than edge to edge, each most of the way out of the frame its
 * container clips. GSAP renders the two as translate(%) translate(px), so they
 * simply add up.
 */
const SLIDING_CARDS: CardLayout = {
  slotLimit: 1,
  state: (slot) => ({
    // Travel is right to left, so the slot sign is the direction: the slot
    // ahead of centre (+1) waits out to the right, the one behind it (-1) has
    // already left to the left.
    xPercent: slot * CARD_SLIDE_OFFSET,
    x: slot * CARD_SLIDE_GAP,
    yPercent: 0,
    y: 0,
    scale: 1,
    transformOrigin: "50% 50%",
    opacity: slot === 0 ? 1 : 0,
  }),
};

/**
 * Which layout is in play, as the pair of queries gsap.matchMedia() branches
 * on. Keep in step with the breakpoint in the stylesheet, which clips the
 * sliding layout's frame -- one picks the animation, the other holds it inside
 * the column.
 *
 * Both halves have to be declared, and they have to cover every width between
 * them: matchMedia only runs its callback if one of its queries matches, so a
 * lone "is it wide" would leave narrow screens with no timeline at all rather
 * than the other branch of one. Writing the second as the negation of the
 * first is what guarantees the cover -- a hand-written (max-width: 940px) would
 * strand the fractional widths between them, which real devices do report.
 *
 * The .02 keeps "strictly wider than 940" true at the precision browsers
 * actually resolve a query to, which is a 64th of a pixel.
 */
const WIDE_LAYOUT = "(min-width: 940.02px)";
const NARROW_LAYOUT = `not all and ${WIDE_LAYOUT}`;

/**
 * Where the pin tucks itself closer to the top. Its own breakpoint rather than
 * the layout's: the heading wants that room back well before the cards change
 * how they move, so the two are free to sit at different widths.
 */
const NARROW_PIN = "(max-width: 1200px)";

/** Slot a card sits in once the carousel has run out of room for it. */
const cardSlot = (layout: CardLayout, offset: number) =>
  Math.max(-layout.slotLimit, Math.min(layout.slotLimit, offset));

/**
 * Timeline units the finished cycle holds before the pin lets go. Every step
 * spans ARROW_DRAW - ICON_LEAD + ICON_DRAW, so at five steps this is half a
 * step's worth of stillness on the end, with the ring closed and the whole
 * deck of cards up.
 */
const CYCLE_HOLD = 0.6;

/**
 * Pixels of scroll the whole five-step cycle is spread over. Tied to the pin
 * rather than to the container's height, so pacing is a number we pick instead
 * of a side effect of how tall the heading happens to wrap.
 *
 * The scrub maps the timeline's whole length onto this distance, so the hold
 * is paid for out of it unless the distance grows to match: five steps of 1.25
 * plus CYCLE_HOLD is 6.85 units, at the ~333px per unit the cycle was already
 * being read at.
 */
const SCROLL_DISTANCE = 2280;
const PIN_TOP_OFFSET = 32; // 2rem
const PIN_TOP_OFFSET_NARROW = 0;

/* --- Heading reveal ----------------------------------------------------- */

/** How far past the fold the heading has to be before it reveals, in px. */
const HEADING_REVEAL_INSET = 220;
/** How far it rises on the way in, in px. Positive is below its own place. */
const HEADING_RISE = 24;
/** Seconds. Not a scrub, so this one is played rather than scrolled. */
const HEADING_FADE = 0.6;

export const ShortFormProcess = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // All four are indexed the same as STEPS.
  const arrowRefs = useRef<Array<SVGPathElement | null>>([]);
  const revealRefs = useRef<Array<SVGPathElement | null>>([]);
  const iconRefs = useRef<Array<SVGPathElement | null>>([]);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  gsap.registerPlugin(ScrollTrigger);

  /**
   * The heading reveals itself once, off its own observer rather than off the
   * cycle timeline: that timeline is scrubbed and does not begin until the
   * section pins, by which point the heading has been on screen for a while.
   */
  useLayoutEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;

    gsap.set(heading, { opacity: 0, y: HEADING_RISE });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        // Nothing hides it again, so there is nothing left to watch for.
        observer.disconnect();
        gsap.to(heading, {
          opacity: 1,
          y: 0,
          duration: HEADING_FADE,
          ease: "power2.out",
        });
      },
      // A negative bottom margin pulls the root's lower edge up the screen, so
      // "intersecting" comes to mean "this far past the fold" rather than
      // "touching it". The other three edges stay where they are, which is
      // what still fires this for someone who loads the page already scrolled
      // down to it.
      { rootMargin: `0px 0px -${HEADING_REVEAL_INSET}px 0px` },
    );

    observer.observe(heading);

    return () => {
      observer.disconnect();
      gsap.killTweensOf(heading);
    };
  }, []);

  useLayoutEffect(() => {
    /**
     * Only the cards differ between the two layouts -- the arrows, their masks
     * and the icons are the same animation at every width -- so this is one
     * callback reading a condition rather than two timelines kept in sync by
     * hand. GSAP re-runs it when the query flips, reverting everything the
     * previous run set on the way.
     */
    const mm = gsap.matchMedia(containerRef);

    // isNarrow is never read: it is declared so that one query always matches,
    // which is what gets this callback run at all. See the queries themselves.
    mm.add(
      { isWide: WIDE_LAYOUT, isNarrow: NARROW_LAYOUT, isNarrowPin: NARROW_PIN },
      (context) => {
        const isWide = Boolean(context.conditions?.isWide);
        // Its own breakpoint, so this one is not isWide.
        const pinTopOffset = context.conditions?.isNarrowPin
          ? PIN_TOP_OFFSET_NARROW
          : PIN_TOP_OFFSET;
        /** Clamped slot for a card `offset` steps from the one being drawn. */
        const slot = (offset: number) => cardSlot(SLIDING_CARDS, offset);

        const reveals = revealRefs.current.filter(Boolean);
        const icons = iconRefs.current.filter(Boolean);
        const cards = cardRefs.current.filter(
          (el): el is HTMLDivElement => el !== null,
        );

        // Nothing is drawn until the scrub says so.
        gsap.set([...reveals, ...icons], {
          strokeDasharray: pathLength,
          strokeDashoffset: pathLength,
        });

        if (isWide) {
          // The whole stack waits off the bottom of the screen: the layout for
          // a notional step -1, before any card has landed.
          cards.forEach((card, i) => {
            gsap.set(card, stackCardState(i, -1));
          });
        } else {
          // The carousel opens one slot short of the first step, so the first
          // card arrives as the first arrow draws rather than starting in
          // place. That is the layout for a notional step -1.
          cards.forEach((card, i) => {
            gsap.set(card, SLIDING_CARDS.state(slot(i + 1)));
          });
        }

        /**
         * ...except that a parked dashoffset does not reliably hide a path made
         * of several subpaths. The dash pattern restarts at every subpath, and
         * at each restart the renderer paints a degenerate round cap -- a dot --
         * even though the whole subpath sits inside a gap. That is one stray dot
         * per subpath after the first, which is exactly what showed up around
         * the rocket (two fins and the exhaust) before its arrowhead arrived.
         * Lengthening the dash period does not help, because the dots are not
         * leftover path: they are caps on nothing. So the icons are also held
         * out of the render tree until their own tween starts.
         */
        gsap.set(icons, { visibility: "hidden" });

        const cycleTimeline = gsap.timeline({
          defaults: { ease: "none" }, // linear so scrub maps 1-to-1 with scroll
          scrollTrigger: {
            trigger: containerRef.current,
            // Lock the diagram in the middle of the viewport and hold it there
            // for SCROLL_DISTANCE, so the cycle can take as long as it likes
            // without the container scrolling out from under it. ScrollTrigger
            // adds the matching page height itself via its pin-spacer.
            pin: true,
            anticipatePin: 1,
            start: `center center+=${pinTopOffset}`,
            end: `+=${SCROLL_DISTANCE}`,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });

        /**
         * Brings step `active`'s card in, which means something different in
         * each layout: on wide screens that one card rises onto the front of
         * the stack while every card already there recedes a level, while on
         * narrow ones the whole carousel shifts a slot so the card before it
         * leaves.
         *
         * Both ends of every move are stated explicitly. A plain .to() would
         * record its start value the first time it renders, and a scrub can jump
         * the playhead across several steps at once, which leaves those tweens
         * rendering out of order and reading a start value from the wrong slot.
         * immediateRender is off for the same reason it is off elsewhere here:
         * otherwise each fromTo would stamp its from-state at build time.
         */
        const showStep = (active: number, at: number) => {
          if (isWide) {
            cards.forEach((card, i) => {
              // Still waiting off-screen for a later step.
              if (i > active) return;

              // For the card arriving, the step before is its hidden state, so
              // this one move covers both the rise and the recede.
              cycleTimeline.fromTo(
                card,
                stackCardState(i, active - 1),
                {
                  ...stackCardState(i, active),
                  duration: CARD_RISE,
                  immediateRender: false,
                },
                at,
              );
            });
            return;
          }

          cards.forEach((card, i) => {
            const from = slot(i - active + 1); // its slot on the step before
            const to = slot(i - active);
            // Already parked out of frame and staying there -- nothing moves.
            if (from === to) return;

            cycleTimeline.fromTo(
              card,
              SLIDING_CARDS.state(from),
              {
                ...SLIDING_CARDS.state(to),
                duration: CARD_SLIDE,
                immediateRender: false,
              },
              at,
            );
          });
        };

        /**
         * Where the step being built begins. Every tween is positioned
         * absolutely off this rather than appended, because the card slide and
         * the arrow it belongs to start together and run for different lengths
         * -- appending would stack them end to end instead.
         */
        let stepStart = 0;

        STEPS.forEach((_, i) => {
          // The carousel shifts as the step begins, so the card being described
          // is on show for as long as its arrow is being drawn.
          showStep(i, stepStart);

          // The arrow wipes from its tail to its tip...
          cycleTimeline.to(
            reveals[i],
            { strokeDashoffset: 0, duration: ARROW_DRAW },
            stepStart,
          );
          // ...and the icon draws itself over the last stretch, which is exactly
          // when the head it sits in comes into view (the rear barb arrives at
          // ~73% of the sweep, the tip lands at 100%).
          const iconStart = stepStart + ARROW_DRAW - ICON_LEAD;
          // Scrub runs this backwards too, and GSAP reverts a .set() on reverse,
          // so the icon hides itself again when you scroll back up.
          // immediateRender is on by default for zero-duration tweens, which
          // would unhide every icon the moment the timeline is built.
          cycleTimeline.set(
            icons[i],
            { visibility: "visible", immediateRender: false },
            iconStart,
          );
          cycleTimeline.to(
            icons[i],
            { strokeDashoffset: 0, duration: ICON_DRAW },
            iconStart,
          );

          // The next step starts where this one's icon finishes drawing.
          stepStart = iconStart + ICON_DRAW;
        });

        // A timeline is only as long as its children, so without this it would
        // end on the frame the last icon finishes and the pin would release
        // from under a diagram the reader has not had a moment to look at.
        // Tweening nothing is how a timeline is told to hold: there is no
        // property involved, only length.
        cycleTimeline.to({}, { duration: CYCLE_HOLD }, stepStart);
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <div className="shortform-process-container" ref={containerRef}>
      <h2 ref={headingRef}>
        A proven content system delivers <span>consistent</span> results
      </h2>
      <div className="shortform-process-grid">
        <svg
          className="cycle-diagram"
          width={600}
          height={600}
          viewBox="0 0 600 600"
          xmlns="http://www.w3.org/2000/svg"
          style={{ "--icon-scale": ICON_SCALE } as CSSProperties}
          role="img"
          aria-label={`process of creation: ${STEPS.map((s) => s.label).join(", ")}`}
        >
          <defs>
            <clipPath id="cycle-head-clip">
              <path d={CYCLE_CLOSER_CLIP} />
            </clipPath>

            {STEPS.map((step, i) => (
              <mask
                key={`reveal-${step.id}`}
                id={`cycle-reveal-${step.id}`}
                maskUnits="userSpaceOnUse"
                x={0}
                y={0}
                width={600}
                height={600}
              >
                <path
                  ref={(el) => {
                    revealRefs.current[i] = el;
                  }}
                  className="cycle-diagram__reveal"
                  d={revealArc(step.tailAngle)}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={REVEAL_BAND}
                />
              </mask>
            ))}
          </defs>

          {/* White body, black outline (width in the stylesheet). Where a head
            laps a tail, the head's outline stays visible on top so the two
            arrows never merge. */}
          <g className="cycle-diagram__arrows" fill="#fff" stroke="#000">
            {PAINT_ORDER.map(({ step, index }) => (
              <path
                key={`arrow-${step.id}`}
                ref={(el) => {
                  arrowRefs.current[index] = el;
                }}
                id={`cycle-arrow-${step.id}`}
                className="cycle-diagram__arrow"
                d={ARROWS[index].path}
                mask={`url(#cycle-reveal-${step.id})`}
              />
            ))}

            {/* Clones the mask along with the geometry, so the re-stamp reveals
              in step with the arrow it duplicates. */}
            <use
              href={`#cycle-arrow-${CYCLE_CLOSER_ID}`}
              clipPath="url(#cycle-head-clip)"
            />
          </g>

          {/* Lucide's own rendering defaults. The width is in the stylesheet,
            which compensates for ICON_SCALE -- see the transform recipe above. */}
          <g
            className="cycle-diagram__icons"
            fill="none"
            stroke="#000"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {STEPS.map((step, i) => (
              <g key={`icon-${step.id}`} transform={ARROWS[i].iconTransform}>
                <path
                  ref={(el) => {
                    iconRefs.current[i] = el;
                  }}
                  id={`cycle-icon-${step.id}`}
                  className="cycle-diagram__icon"
                  d={step.icon}
                />
              </g>
            ))}
          </g>
        </svg>
        <div className="shortform-process-cards-container">
          {STEPS.map((step, i) => (
            <div
              key={step.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="shortform-process-card"
            >
              <p className="shortform-process-card-title">
                <span>{i + 1}.</span> {step.label}
              </p>
              <p className="shortform-process-card-description">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
