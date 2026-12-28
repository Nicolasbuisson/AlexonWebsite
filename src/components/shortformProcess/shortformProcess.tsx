"use client";
import "./shortformProcess.css";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * A ring that draws itself clockwise from 12 o'clock as the reader scrolls,
 * with one point per step spaced evenly around it. Each time the line reaches
 * a point, that step's card comes in: on wide screens beside the point,
 * outside the ring, where it stays; on narrow ones through the carousel under
 * the diagram. The last arc runs from step five back to step one, which is
 * what makes the diagram read as a cycle rather than a list -- and three
 * things say so outright: an arrowhead riding the front of the line, a wave
 * of pulses round the points from step one as the line arrives back at it,
 * and a line of copy in the middle of the ring that comes in after them.
 */

/** A step of the process. Every step owns one point on the ring. */
type Step = {
  id: string;
  /** Human-readable name of the stage. */
  label: string;
  /** What the stage involves, in at most two sentences. */
  description: string;
  /**
   * Stroked line-art icon from Lucide, authored in a 24x24 box. Lucide ships
   * each icon as several elements -- <circle>, <rect>, <line>, multiple
   * <path>s -- so each one here is flattened into a single d.
   */
  icon: string;
};

/** Flow order, clockwise from 12 o'clock. Also the order the timeline runs. */
const STEPS: Step[] = [
  {
    id: "target",
    label: "Strategy",
    description:
      "We define who you are talking to and what the content has to achieve. Every decision after this is measured against those goals.",
    // lucide/target -- three concentric circles, as arc pairs.
    icon: "M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  },
  {
    id: "clipboard",
    label: "Plan",
    description:
      "The strategy turns into a concrete calendar of hooks, formats and posting cadence. You sign off on it before anything is shot.",
    // lucide/clipboard-check -- board, then the clip <rect>, then the tick.
    icon: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM9 14l2 2 4-4",
  },
  {
    id: "camera",
    label: "Film",
    description:
      "We capture weeks of content in a single focused shoot. Batching keeps production light and your calendar clear.",
    // lucide/video -- body <rect> first, then the lens wedge.
    icon: "M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM16 13l5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",
  },
  {
    id: "film",
    label: "Edit",
    description:
      "Every take is cut, captioned and scored into a piece that holds attention from the first frame. You review each edit before it ships.",
    // lucide/film -- frame <rect>, then the two rails, then the sprockets.
    icon: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 3v18M17 3v18M3 12h18M3 7.5h4M3 16.5h4M17 7.5h4M17 16.5h4",
  },
  {
    id: "rocket",
    label: "Publish & Optimize",
    description:
      "We distribute the content at the times your audience is watching. By analyzing what works best, we improve our system with each round.",
    // lucide/rocket -- body first, then the two fins, then the exhaust.
    icon: "M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2zM9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09",
  },
];

/* --- Ring geometry ------------------------------------------------------ */

const CENTER = 300;
const VIEWBOX = 2 * CENTER;
/** Leaves room inside the viewBox for the points, which straddle the ring. */
const RADIUS = 280;
const POINT_RADIUS = 10;
/** Polar angle of step one, in SVG degrees: 0 points right, so -90 is up. */
const START_ANGLE = -90;

/**
 * The ring as two half arcs from 12 o'clock, clockwise (sweep 1) -- a single
 * arc cannot end where it starts. Starting at step one is what puts point i
 * at i / STEPS.length of the way along it.
 */
const RING_PATH =
  `M${CENTER} ${CENTER - RADIUS}` +
  `A${RADIUS} ${RADIUS} 0 1 1 ${CENTER} ${CENTER + RADIUS}` +
  `A${RADIUS} ${RADIUS} 0 1 1 ${CENTER} ${CENTER - RADIUS}`;

/**
 * Arrowhead, back of the barbs to tip and barb to barb, in viewBox units.
 * Twice as wide as it is long makes a right angle at the tip.
 */
const ARROW_LENGTH = 14;
const ARROW_WIDTH = 28;
/**
 * The arrowhead at 12 o'clock with its tip on the ring, pointing clockwise:
 * an open chevron, barb to tip to barb. The timeline turns it about the
 * centre to keep it on the front of the line. It is straight-sided against a
 * ring that curves away under it, but over 14 units the ring drops less than
 * half of one.
 */
const ARROW_PATH =
  `M${CENTER - ARROW_LENGTH} ${CENTER - RADIUS - ARROW_WIDTH / 2}` +
  `L${CENTER} ${CENTER - RADIUS}` +
  `L${CENTER - ARROW_LENGTH} ${CENTER - RADIUS + ARROW_WIDTH / 2}`;
/**
 * Where the line and the arrowhead stop on their way back into step one, in
 * steps round the ring. Short of the point's centre by its outer edge (its
 * radius plus half its 3-unit stroke) and the arrowhead's round cap (half its
 * 4-unit stroke) -- both strokes are in the stylesheet -- so the arrowhead
 * ends touching the point rather than disappearing under it. The line stops
 * there too, or it would run on past the arrowhead's tip.
 */
const LOOP_END =
  STEPS.length -
  (((POINT_RADIUS + 1.5 + 2) / RADIUS) * (180 / Math.PI)) /
    (360 / STEPS.length);

/**
 * The arrowhead's transform once the line has come `i` steps round the ring:
 * a turn about the ring's centre, so a rotation is a place on the ring. Tweened as an SVG
 * attribute, which GSAP interpolates number by number, rather than through
 * its own rotation and svgOrigin, which flung the arrow off the canvas here.
 */
const arrowAt = (i: number) => ({
  attr: {
    transform: `rotate(${(i * 360) / STEPS.length} ${CENTER} ${CENTER})`,
  },
});
/** How far the ripple from step one spreads, as a multiple of a point. */
const RIPPLE_SPREAD = 3;

/** Which side of its point a card sits on in the wide layout. */
type Side = "top" | "right" | "left";

type Point = {
  /** Centre, in viewBox units. */
  x: number;
  y: number;
  side: Side;
  /**
   * Whether a side card hangs from the point rather than centring on it. Only
   * points in the lower half do: centred there, the top of the card would
   * reach up into the ring where it bulges out towards it.
   */
  hangs: boolean;
};

/** Indexed the same as STEPS. */
const POINTS: Point[] = STEPS.map((_, i) => {
  const angle = ((START_ANGLE + (i * 360) / STEPS.length) * Math.PI) / 180;
  const cos = Math.cos(angle);
  return {
    x: CENTER + RADIUS * Math.cos(angle),
    y: CENTER + RADIUS * Math.sin(angle),
    // A point this close to the vertical axis has no room beside it, so its
    // card goes above. With five steps from 12 o'clock that is only step one.
    side: Math.abs(cos) < 0.2 ? "top" : cos > 0 ? "right" : "left",
    hangs: Math.sin(angle) > 0,
  };
});

/* --- Timing ------------------------------------------------------------- */

/** Timeline units the line takes to run from one point to the next. */
const SEGMENT_DRAW = 1;
/** Timeline units the diagram takes to fade in as the cycle starts. */
const DIAGRAM_FADE = 0.3;
/** Timeline units a point takes to pop in once the line reaches it. */
const POINT_POP = 0.3;
/** Timeline units a card takes to come in beside its point (wide layout). */
const CARD_REVEAL = 0.5;
/** How far a card travels outward from the ring as it comes in, in px. */
const CARD_REVEAL_SHIFT = 24;
/** Timeline units the carousel takes to shift by one slot (narrow layout). */
const CARD_SLIDE = 0.6;
/** Timeline unit at which the line arrives back at step one. */
const LOOP_CLOSE = STEPS.length * SEGMENT_DRAW;
/*
 * The wave of pulses as the loop closes. Played rather than scrubbed, so
 * these are in seconds, not timeline units -- see the pulse timeline.
 */
/** Seconds a point takes to swell, and to settle back. */
const PULSE_SWELL = 0.25;
const PULSE_SETTLE = 0.4;
/** How far each point swells. */
const POINT_SWELL_SCALE = 1.5;
/** Seconds a point's ripple takes to spread out and fade. */
const PULSE_RIPPLE = 0.8;
/**
 * Seconds between one point pulsing and the next. The last of five finishes
 * 1.4s after the first starts.
 */
const PULSE_STAGGER = 0.15;
/**
 * Seconds the copy in the ring takes to come in. Played rather than
 * scrubbed, like the wave.
 */
const CAPTION_FADE = 0.4;
/**
 * The point whose pulse sets the copy coming in, by index: the fourth, so it
 * arrives as the wave is finishing rather than after it.
 */
const CAPTION_CUE = 4;
/** How far the copy rises on the way in, in px. */
const CAPTION_RISE = 12;
/**
 * Timeline units the closed ring holds before the pin lets go, rather than
 * releasing from under a diagram the reader has not had a moment with.
 */
const CYCLE_HOLD = 1.2;

/**
 * Pixels of scroll the whole cycle is spread over: five segments plus the
 * hold is 6.2 units, at the ~400px per step the cycle reads well at.
 */
const SCROLL_DISTANCE = 2480;
const PIN_TOP_OFFSET = 32; // 2rem
const PIN_TOP_OFFSET_NARROW = 0;

/* --- Card layouts ------------------------------------------------------- */

/** Where a card coming in starts, relative to its resting place. */
const REVEAL_FROM: Record<Side, [x: number, y: number]> = {
  top: [0, CARD_REVEAL_SHIFT],
  right: [-CARD_REVEAL_SHIFT, 0],
  left: [CARD_REVEAL_SHIFT, 0],
};

/**
 * Wide screens: each card beside its own point, placed there by the
 * stylesheet from the --x / --y the card carries. Cards only ever arrive, so
 * by the end the reader has the whole cycle in front of them.
 *
 * Every property either layout touches is stated in both, so switching between
 * them leaves nothing behind from the other one.
 */
const besideCardState = (
  { side, hangs }: Point,
  shown: boolean,
): gsap.TweenVars => {
  const [x, y] = shown ? [0, 0] : REVEAL_FROM[side];
  return {
    xPercent: 0,
    x,
    // The stylesheet puts a side card's top edge level with its point; this
    // centres the ones that do not hang. Done here rather than with CSS
    // translate, which GSAP's own transform would not compose with reliably.
    yPercent: side !== "top" && !hangs ? -50 : 0,
    y,
    scale: 1,
    transformOrigin: "50% 50%",
    opacity: shown ? 1 : 0,
  };
};

/**
 * Narrow screens keep the carousel, because there is no room beside the ring.
 * The cards ride a line of slots numbered by their offset from the current
 * step: 0 is the slot on show, -1 the step just finished, +1 the one coming
 * next. Every step shifts each card one slot closer to 0 and on out the far
 * side; a card past the limit is parked in the last slot with nothing showing,
 * so it holds still until its turn comes round.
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
 * nothing to put a gap between.
 */
const CARD_SLIDE_GAP = 32; // 2rem

/**
 * One slot, crossed horizontally: the next card in from the right as the
 * current one leaves to the left. The limit is 1, because one slot off centre
 * is already out of frame.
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
 * on. Keep in step with the breakpoint in the stylesheet, which places the
 * cards for the wide layout.
 *
 * Both halves have to be declared, and they have to cover every width between
 * them: matchMedia only runs its callback if one of its queries matches.
 * Writing the second as the negation of the first is what guarantees the
 * cover -- a hand-written (max-width: 1200px) would strand the fractional
 * widths between them, which real devices do report.
 *
 * The .02 keeps "strictly wider than 1200" true at the precision browsers
 * actually resolve a query to, which is a 64th of a pixel.
 */
const WIDE_LAYOUT = "(min-width: 1200.02px)";
const NARROW_LAYOUT = `not all and ${WIDE_LAYOUT}`;

/** Slot a card sits in once the carousel has run out of room for it. */
const cardSlot = (layout: CardLayout, offset: number) =>
  Math.max(-layout.slotLimit, Math.min(layout.slotLimit, offset));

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
  const gridRef = useRef<HTMLDivElement>(null);
  const diagramRef = useRef<SVGSVGElement>(null);
  const ringRef = useRef<SVGPathElement>(null);
  const arrowRef = useRef<SVGPathElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  // All three indexed the same as STEPS.
  const pointRefs = useRef<Array<SVGCircleElement | null>>([]);
  const rippleRefs = useRef<Array<SVGCircleElement | null>>([]);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  gsap.registerPlugin(ScrollTrigger);

  /**
   * The heading reveals itself once, off its own observer rather than off the
   * cycle timeline: it is not part of the pin, and has been on screen for a
   * while by the time the cycle starts.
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
     * Only the cards differ between the two layouts -- the ring and its points
     * are the same animation at every width -- so this is one callback reading
     * a condition rather than two timelines kept in sync by hand. GSAP re-runs
     * it when the query flips, reverting everything the previous run set.
     */
    const mm = gsap.matchMedia(containerRef);

    // isNarrow is never read: it is declared so that one query always matches,
    // which is what gets this callback run at all. See the queries themselves.
    mm.add({ isWide: WIDE_LAYOUT, isNarrow: NARROW_LAYOUT }, (context) => {
      const isWide = Boolean(context.conditions?.isWide);
      /** Clamped slot for a card `offset` steps from the current one. */
      const slot = (offset: number) => cardSlot(SLIDING_CARDS, offset);

      const ring = ringRef.current;
      if (!ring) return;
      const points = pointRefs.current.filter(Boolean);
      const cards = cardRefs.current.filter(
        (el): el is HTMLDivElement => el !== null,
      );

      // Nothing is drawn until the scrub says so: one dash the length of the
      // ring, offset by all of it. Measured rather than set with pathLength=1,
      // because GSAP rounds the offset to whole units, which on a ring one
      // unit long leaves it only drawn or not.
      const ringLength = ring.getTotalLength();
      /** Dash offset once the line has come `i` steps round the ring. */
      const offsetAt = (i: number) => ringLength * (1 - i / STEPS.length);
      gsap.set(ring, {
        strokeDasharray: ringLength,
        strokeDashoffset: ringLength,
      });
      // The diagram, the points, the ripple and the copy in the ring all start
      // at opacity 0 in the stylesheet, which also keeps them hidden before
      // this has run at all.
      gsap.set(points, { scale: 0, transformOrigin: "50% 50%" });

      if (isWide) {
        cards.forEach((card, i) => {
          gsap.set(card, besideCardState(POINTS[i], false));
        });
      } else {
        // The carousel opens one slot short of the first step, so the first
        // card arrives as the ring starts rather than starting in place. That
        // is the layout for a notional step -1.
        cards.forEach((card, i) => {
          gsap.set(card, SLIDING_CARDS.state(slot(i + 1)));
        });
      }

      const cycleTimeline = gsap.timeline({
        defaults: { ease: "none" }, // linear so scrub maps 1-to-1 with scroll
        scrollTrigger: {
          // Only the diagram and its cards are pinned; the heading scrolls
          // away above them, which is what leaves room for the card over
          // the ring on wide screens.
          trigger: gridRef.current,
          pin: true,
          anticipatePin: 1,
          start: `center center+=${isWide ? PIN_TOP_OFFSET : PIN_TOP_OFFSET_NARROW}`,
          end: `+=${SCROLL_DISTANCE}`,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      /**
       * Brings step `active`'s card in. On wide screens that is the one card
       * stepping out from its point; on narrow ones the whole carousel shifts
       * a slot so the card before it leaves.
       *
       * Both ends of every move are stated explicitly. A plain .to() would
       * record its start value the first time it renders, and a scrub can jump
       * the playhead across several steps at once, which leaves those tweens
       * rendering out of order and reading a start value from the wrong slot.
       * immediateRender is off so each fromTo does not stamp its from-state at
       * build time.
       */
      const showStep = (active: number, at: number) => {
        if (isWide) {
          const point = POINTS[active];
          cycleTimeline.fromTo(
            cards[active],
            besideCardState(point, false),
            {
              ...besideCardState(point, true),
              duration: CARD_REVEAL,
              immediateRender: false,
            },
            at,
          );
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

      // The diagram comes into view as the cycle starts.
      cycleTimeline.fromTo(
        diagramRef.current,
        { opacity: 0 },
        { opacity: 1, duration: DIAGRAM_FADE, immediateRender: false },
        0,
      );

      STEPS.forEach((_, i) => {
        // The line has just reached point i (step one is where it starts)...
        const at = i * SEGMENT_DRAW;
        cycleTimeline.to(
          points[i],
          { scale: 1, opacity: 1, duration: POINT_POP, ease: "back.out(2.5)" },
          at,
        );
        showStep(i, at);

        // ...and carries on to the next one, the last arc closing the ring
        // back on step one -- up to its edge, see LOOP_END. fromTo for the
        // same reason as the cards: every segment tweens the same property on
        // the same path.
        const to = i + 1 === STEPS.length ? LOOP_END : i + 1;
        cycleTimeline.fromTo(
          ring,
          { strokeDashoffset: offsetAt(i) },
          {
            strokeDashoffset: offsetAt(to),
            duration: SEGMENT_DRAW,
            immediateRender: false,
          },
          at,
        );
        // The arrowhead keeps pace with the front of the line: the same
        // stretch of the ring, over the same time, at the same linear rate.
        cycleTimeline.fromTo(
          arrowRef.current,
          arrowAt(i),
          {
            ...arrowAt(to),
            duration: SEGMENT_DRAW,
            immediateRender: false,
          },
          at,
        );
      });

      /*
       * The loop closes, and a wave of pulses runs round the points from step
       * one, the same way the line did: each point swells, settles and sends
       * a ring out from itself. It is its own timeline, played in seconds
       * rather than scrubbed, so once it starts it runs out at its own pace
       * whatever the reader does with the scroll.
       *
       * Both ends of every tween are stated so that a restart always plays
       * the same wave, whatever the last one was interrupted at.
       */
      const ripples = rippleRefs.current.filter(Boolean);
      const pulse = gsap.timeline({ paused: true });
      points.forEach((point, i) => {
        const at = i * PULSE_STAGGER;
        pulse.fromTo(
          point,
          { scale: 1 },
          {
            scale: POINT_SWELL_SCALE,
            duration: PULSE_SWELL,
            ease: "power2.out",
            immediateRender: false,
          },
          at,
        );
        pulse.fromTo(
          point,
          { scale: POINT_SWELL_SCALE },
          {
            scale: 1,
            duration: PULSE_SETTLE,
            ease: "power2.inOut",
            immediateRender: false,
          },
          at + PULSE_SWELL,
        );
        // Spread by its radius rather than scaled, so the stroke holds its
        // width as it grows.
        pulse.fromTo(
          ripples[i],
          { attr: { r: POINT_RADIUS }, opacity: 1 },
          {
            attr: { r: POINT_RADIUS * RIPPLE_SPREAD },
            opacity: 0,
            duration: PULSE_RIPPLE,
            ease: "power1.out",
            immediateRender: false,
          },
          at,
        );
      });

      /*
       * The copy in the ring comes in as the fourth point starts to pulse.
       * Its own tween rather than part of the wave, so the way back up can
       * take it out again without touching a wave that is still running.
       */
      const captionIn = gsap.fromTo(
        captionRef.current,
        { opacity: 0, y: CAPTION_RISE },
        {
          opacity: 1,
          y: 0,
          duration: CAPTION_FADE,
          ease: "power2.out",
          paused: true,
          immediateRender: false,
        },
      );
      /** Whether the line is past the loop closing, as of the last crossing. */
      let looped = false;
      // Checked, because a wave left running on the way back up still
      // finishes, and the copy should not follow it in above the close.
      pulse.call(
        () => {
          if (looped) captionIn.restart();
        },
        [],
        CAPTION_CUE * PULSE_STAGGER,
      );

      // The scroll only sets these off: the wave once each time the line
      // closes the loop on the way down, and the copy back out on the way up.
      // A callback in a scrubbed timeline fires when the playhead crosses it
      // in either direction, so the scroll direction tells them apart.
      cycleTimeline.call(
        () => {
          looped = cycleTimeline.scrollTrigger?.direction === 1;
          if (looped) {
            captionIn.pause(0);
            pulse.restart();
          } else {
            // Fades out from wherever it is; from nothing, does nothing.
            captionIn.reverse();
          }
        },
        [],
        LOOP_CLOSE,
      );

      // A timeline is only as long as its children, so tweening nothing is
      // how it is told to hold: there is no property involved, only length.
      cycleTimeline.to({}, { duration: CYCLE_HOLD }, LOOP_CLOSE);
    });

    return () => mm.revert();
  }, []);

  return (
    <div className="shortform-process-container" ref={containerRef}>
      <h2 ref={headingRef}>
        A proven content system delivers <span>consistent</span> results
      </h2>
      <div className="shortform-process-grid" ref={gridRef}>
        <svg
          ref={diagramRef}
          className="cycle-diagram"
          width={VIEWBOX}
          height={VIEWBOX}
          viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={`process of creation: ${STEPS.map((s) => s.label).join(", ")}`}
        >
          <path ref={ringRef} className="cycle-diagram__ring" d={RING_PATH} />
          {/* Under the points, so it slides beneath each one as it passes. It
            comes to rest against step one's edge, pointing into it. */}
          <path
            ref={arrowRef}
            className="cycle-diagram__arrow"
            d={ARROW_PATH}
            transform={arrowAt(0).attr.transform}
          />
          {/* Under the points, so each ripple starts out from behind its own
            point's edge. */}
          {POINTS.map((point, i) => (
            <circle
              key={STEPS[i].id}
              ref={(el) => {
                rippleRefs.current[i] = el;
              }}
              className="cycle-diagram__ripple"
              cx={point.x}
              cy={point.y}
              r={POINT_RADIUS}
            />
          ))}
          {POINTS.map((point, i) => (
            <circle
              key={STEPS[i].id}
              ref={(el) => {
                pointRefs.current[i] = el;
              }}
              className="cycle-diagram__point"
              cx={point.x}
              cy={point.y}
              r={POINT_RADIUS}
            />
          ))}
        </svg>
        {/* HTML rather than SVG text, for the site's fonts and real wrapping.
          The stylesheet stacks it on the diagram's cell. */}
        <p ref={captionRef} className="cycle-diagram__caption">
          We{" "}
          <span className="hero-paragraph-italic text-accent-solid">
            improve
          </span>{" "}
          on every{" "}
          <span className="hero-paragraph-italic text-accent-solid">
            iteration
          </span>
        </p>
        <div className="shortform-process-cards-container">
          {STEPS.map((step, i) => (
            <div
              key={step.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={`shortform-process-card shortform-process-card--${POINTS[i].side}${POINTS[i].hangs ? " shortform-process-card--hanging" : ""}`}
              // The point's centre as a fraction of the diagram, which is what
              // the wide layout positions the card from.
              style={
                {
                  "--x": POINTS[i].x / VIEWBOX,
                  "--y": POINTS[i].y / VIEWBOX,
                } as CSSProperties
              }
            >
              <div className="shortform-process-card-header">
                {/* Lucide's own rendering defaults, at a thinner stroke. */}
                <svg
                  className="shortform-process-card-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={step.icon} />
                </svg>
                <span>{String(i + 1).padStart(2, "0")}</span>
              </div>
              <p className="shortform-process-card-title">{step.label}</p>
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
