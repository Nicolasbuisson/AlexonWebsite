"use client";
import { RefObject, useEffect, useState } from "react";

// Layout height of an element, kept up to date as it resizes. offsetHeight
// ignores transforms, so this is safe to use on elements that are animated.
export const useElementHeight = (ref: RefObject<HTMLElement | null>) => {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return height;
};
