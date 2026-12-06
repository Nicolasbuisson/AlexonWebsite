import "./parallaxScrollColumn.css";
import { motion, MotionValue, useTransform } from "framer-motion";
import { useRef } from "react";
import { useElementHeight } from "../../hooks/useElementHeight";

interface IProps {
  videos: string[];
  scrollYProgress: MotionValue<number>;
  galleryHeight: number;
  viewportHeight: number;
  // How fast the column moves up the screen, as a fraction of the scroll
  // speed: 0 pins it in place (the gallery slides over it like a window),
  // 1 scrolls it with the page. The same value feels the same on every
  // screen size.
  speed?: number;
  // The part of the column that never comes into view is split between its
  // top and bottom: 0 cuts it all off the bottom (the first video is fully
  // seen), 1 cuts it all off the top (the last video is fully seen).
  stagger?: number;
}

export const ParallaxScrollColumn = (props: IProps) => {
  const {
    videos,
    scrollYProgress,
    galleryHeight,
    viewportHeight,
    speed = 0.1,
    stagger = 0.5,
  } = props;
  const columnRef = useRef<HTMLDivElement>(null);
  const columnHeight = useElementHeight(columnRef);

  // scrollYProgress runs from the gallery's top entering at the bottom of the
  // screen (0) to its bottom leaving at the top (1). Between p0 and p1 the
  // gallery fills the whole screen: p0 is when its top reaches the top of the
  // screen, p1 when its bottom reaches the bottom of the screen.
  const scrollDistance = galleryHeight + viewportHeight;
  const p0 = viewportHeight / scrollDistance;
  const p1 = galleryHeight / scrollDistance;
  const measured =
    columnHeight > 0 && galleryHeight > 0 && viewportHeight > 0;

  // While the gallery fills the screen, the column moves up by
  // speed * (p1 - p0) * scrollDistance. Whatever is left of its height beyond
  // one screen never comes into view: cut topCrop off the top and the rest off
  // the bottom.
  const travel = speed * (p1 - p0) * scrollDistance;
  const hiddenHeight = columnHeight - viewportHeight - travel;
  const topCrop = stagger * hiddenHeight;

  const y = useTransform(scrollYProgress, (p) => {
    if (!measured) return 0;

    // Position of the column's top relative to the top of the screen: topCrop
    // above it at p0, then moving up at a constant speed for the whole scroll.
    // Subtracting the gallery's own position on screen gives the transform.
    const screenTop = -topCrop - speed * (p - p0) * scrollDistance;
    const galleryTop = viewportHeight - p * scrollDistance;
    const linearY = screenTop - galleryTop;

    // The part of the gallery that is on screen, in gallery coordinates.
    // Keep the column covering it so the background never shows where a
    // column is. Normally the motion above already does this; the clamp only
    // kicks in when a column is too short for its speed, i.e. shorter than one
    // screen plus its travel.
    const visibleTop = Math.max(0, p * scrollDistance - viewportHeight);
    const visibleBottom = Math.min(galleryHeight, p * scrollDistance);
    return Math.min(visibleTop, Math.max(visibleBottom - columnHeight, linearY));
  });

  return (
    <motion.div
      ref={columnRef}
      className="parallax-scroll-column"
      style={{ y }}
    >
      {videos.map((vid, i) => {
        return vid ? (
          <video
            key={`parallax-scroll-video-${i}-${vid}`}
            src={vid}
            autoPlay
            muted
            loop
            playsInline
          ></video>
        ) : (
          <></>
        );
      })}
    </motion.div>
  );
};
