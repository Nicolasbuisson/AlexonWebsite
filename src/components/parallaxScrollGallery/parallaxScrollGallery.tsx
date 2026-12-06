"use client";
import "./parallaxScrollGallery.css";
import { ParallaxScrollColumn } from "./parallaxScrollColumn";
import { useEffect, useRef, useState } from "react";
import { useScroll } from "framer-motion";
import { useWindowSize } from "../../hooks/useWindowSize";
import { useElementHeight } from "../../hooks/useElementHeight";

// The gallery is one screen tall plus SCROLL_PER_OVERFLOW times the part of a
// column that doesn't fit on one screen. A column then reveals
// speed * SCROLL_PER_OVERFLOW of that overflow on every screen size, so the
// same speed and stagger look the same everywhere. Keep it at or below
// 1 / (fastest column speed), otherwise that column runs out of content.
const SCROLL_PER_OVERFLOW = 1.7;
// Desktop columns overflow a lot, so cap the scroll length there (in screens).
const MAX_GALLERY_SCREENS = 5;

export const ParallaxScrollGallery = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const { height, width } = useWindowSize();
  const galleryHeight = useElementHeight(containerRef);
  const showThirdColumn = width >= 480;

  // Height of the tallest column. Column heights only depend on the gallery's
  // width, so sizing the gallery from them can't loop.
  const [columnHeight, setColumnHeight] = useState(0);
  useEffect(() => {
    const gallery = containerRef.current;
    if (!gallery) return;
    const columns = Array.from(gallery.children) as HTMLElement[];
    const observer = new ResizeObserver(() =>
      setColumnHeight(Math.max(...columns.map((c) => c.offsetHeight))),
    );
    columns.forEach((column) => observer.observe(column));
    return () => observer.disconnect();
  }, [showThirdColumn]);

  // svh rather than window.innerHeight so the height doesn't change when the
  // mobile URL bar shows or hides, which would shift the page mid-scroll.
  // Until the columns are measured, the CSS height applies.
  const galleryStyle =
    columnHeight > 0
      ? {
          height: `clamp(100svh, calc(${1 - SCROLL_PER_OVERFLOW} * 100svh + ${
            SCROLL_PER_OVERFLOW * columnHeight
          }px), ${MAX_GALLERY_SCREENS * 100}svh)`,
        }
      : undefined;

  // Each column's travel is computed from the measured sizes. Slightly
  // different speeds give the parallax; stagger sets which part of each column
  // is shown when it is taller than what the scroll can reveal.
  const columnProps = {
    scrollYProgress,
    galleryHeight,
    viewportHeight: height,
  };

  return (
    <div
      ref={containerRef}
      className="parallax-scroll-gallery"
      style={galleryStyle}
    >
      <ParallaxScrollColumn
        videos={[
          "https://d128kbp85lo7cj.cloudfront.net/reels/Corona.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Belcore.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/L'Equilibre.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Weekenders1.webm",
        ]}
        speed={0.62}
        stagger={0.25}
        {...columnProps}
      />
      <ParallaxScrollColumn
        videos={[
          "https://d128kbp85lo7cj.cloudfront.net/reels/Claptone.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Elewana.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Prepinson.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Weekenders2.webm",
        ]}
        speed={0.4}
        stagger={0.3}
        {...columnProps}
      />
      {showThirdColumn && (
        <ParallaxScrollColumn
          videos={[
            "https://d128kbp85lo7cj.cloudfront.net/reels/Vacier.webm",
            "https://d128kbp85lo7cj.cloudfront.net/reels/Atlantis.webm",
            "https://d128kbp85lo7cj.cloudfront.net/reels/Ylee.webm",
            "https://d128kbp85lo7cj.cloudfront.net/reels/CoinbasePenrosePartners.webm",
          ]}
          speed={0.5}
          stagger={0.5}
          {...columnProps}
        />
      )}
    </div>
  );
};
