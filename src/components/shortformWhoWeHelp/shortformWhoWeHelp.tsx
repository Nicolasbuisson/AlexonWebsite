"use client";
import "./shortformWhoWeHelp.css";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

/* --- Item reveal --------------------------------------------------------- */

/** How far past the fold an item has to be before it reveals, in px. */
const REVEAL_INSET = 150;
/** How far each item rises on the way in, in px. Positive is below its own place. */
const ITEM_RISE = 100;
/** Seconds. Not a scrub, so this one is played rather than scrolled. */
const ITEM_FADE = 0.6;
/** Seconds between one item starting and the next when they reveal together. */
const ITEM_STAGGER = 0.15;

const items = [
  {
    title: "Personal brands",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/AlexParentAdvice-PersonalBrand.webm",
    description: (
      <>
        Content that puts your voice front and center, building{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          trust
        </span>{" "}
        and turning viewers into a loyal following.
      </>
    ),
  },
  {
    title: "Festivals",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/InternationalMontgolfieres-Festival.webm",
    description: (
      <>
        Trailers that build{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          hype
        </span>{" "}
        before your event and keep the energy alive long after it ends.
      </>
    ),
  },
  {
    title: "Products & services",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/ASICS-Product.webm",
    description: (
      <>
        Scroll-stopping ads that show off what you offer and give your audience
        a reason to{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          buy
        </span>
        .
      </>
    ),
  },
  {
    title: "Conferences",
    video:
      "https://d128kbp85lo7cj.cloudfront.net/shortform/LimeLifePalooza-Conference.webm",
    description: (
      <>
        Speaker highlights and event coverage that{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          extend
        </span>{" "}
        the reach of your conference far beyond the room.
      </>
    ),
  },
];

export const ShortformWhoWeHelp = () => {
  const gridRef = useRef<HTMLDivElement>(null);

  /**
   * Same observer-driven reveal as the guarantee section, but each item is
   * watched on its own rather than the grid as a whole. Below 1200px the items
   * stack into one or two columns that run well past the fold, so a single
   * trigger would play the lower ones before anyone scrolls to them. Items that
   * cross the line in the same frame arrive in one callback and stagger
   * together; the rest reveal as they're reached.
   */
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const items = Array.from(grid.children);

    gsap.set(items, { opacity: 0, y: ITEM_RISE });

    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target)
          .sort((a, b) => items.indexOf(a) - items.indexOf(b));
        if (!entering.length) return;

        // Nothing hides them again, so there is nothing left to watch for.
        entering.forEach((item) => observer.unobserve(item));
        gsap.to(entering, {
          opacity: 1,
          y: 0,
          duration: ITEM_FADE,
          stagger: ITEM_STAGGER,
          ease: "power2.out",
        });
      },
      // The observed item is the one being moved, so its ITEM_RISE offset
      // already pushes it that much further down; the inset is smaller than
      // the guarantee section's to make up for it.
      { rootMargin: `0px 0px -${REVEAL_INSET}px 0px` },
    );

    items.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      gsap.killTweensOf(items);
    };
  }, []);

  return (
    <section className="shortform-who-we-help-section">
      <h2>
        Tailored to <span>your needs</span>
      </h2>
      <div className="shortform-who-we-help-grid" ref={gridRef}>
        {items.map((item) => (
          <article className="shortform-who-we-help-item" key={item.title}>
            <video src={item.video} muted autoPlay loop playsInline></video>
            <div className="shortform-who-we-help-item-text">
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="shortform-who-we-help-section-description">
        We create content that will resonate with your{" "}
        <span className="shortform-who-we-help-highlight hero-paragraph-italic">
          target audience
        </span>{" "}
        no matter what your business is
      </p>
    </section>
  );
};
