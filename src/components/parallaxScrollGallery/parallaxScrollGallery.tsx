"use client";
import "./parallaxScrollGallery.css";
import { ParallaxScrollColumn } from "./parallaxScrollColumn";
import { useRef } from "react";
import { useScroll } from "framer-motion";
import { useWindowSize } from "../../hooks/useWindowSize";
import { useElementHeight } from "../../hooks/useElementHeight";

export const ParallaxScrollGallery = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const { height, width } = useWindowSize();
  const galleryHeight = useElementHeight(containerRef);

  // Each column's travel is computed from the measured sizes, so the gallery
  // height in the CSS only sets how long the user scrolls through it. Slightly
  // different speeds give the parallax; stagger sets which part of each column
  // is shown when it is taller than what the scroll can reveal.
  const columnProps = {
    scrollYProgress,
    galleryHeight,
    viewportHeight: height,
  };

  return (
    <div ref={containerRef} className="parallax-scroll-gallery">
      <ParallaxScrollColumn
        videos={[
          "https://d128kbp85lo7cj.cloudfront.net/reels/Corona.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Belcore.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/L'Equilibre.webm",
          "https://d128kbp85lo7cj.cloudfront.net/reels/Weekenders1.webm",
        ]}
        speed={0.5}
        stagger={0.2}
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
        stagger={0.1}
        {...columnProps}
      />
      {width >= 480 && (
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
