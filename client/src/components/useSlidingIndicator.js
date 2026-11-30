import { useLayoutEffect, useState } from 'react';
import { EASE_OUT, prefersReducedMotion } from '../utils/motion';

/**
 * Measures the active item inside `containerRef` (found by `activeSelector`) and returns an
 * inline style that positions an absolutely placed highlight over it. The highlight glides
 * between items; the very first placement is instant so it doesn't fly in on page load.
 */
export default function useSlidingIndicator(containerRef, activeSelector, deps = []) {
  const [box, setBox] = useState(null);
  const [animated, setAnimated] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const measure = () => {
      const el = container.querySelector(activeSelector);
      if (!el) {
        setBox(null);
        return;
      }
      setBox((prev) => {
        const next = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
        return prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next;
      });
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) {
      ro.observe(container);
      Array.from(container.children).forEach((child) => ro.observe(child));
    }
    return () => ro?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // Turn on transitions only after the first placement has painted
  useLayoutEffect(() => {
    if (!box || animated) return undefined;
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [box, animated]);

  if (!box) return { style: null };

  return {
    style: {
      width: box.w,
      height: box.h,
      transform: `translate(${box.x}px, ${box.y}px)`,
      transition:
        animated && !prefersReducedMotion()
          ? `transform 340ms ${EASE_OUT}, width 340ms ${EASE_OUT}, height 340ms ${EASE_OUT}`
          : 'none',
    },
  };
}
