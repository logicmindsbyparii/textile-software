// Small motion helpers shared by tab-like controls.

export const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Fade + rise the content that follows a tab control, so switching tabs feels continuous.
 * Works whether the panel re-mounts or just re-renders. If the control sits alone inside a
 * wrapper, climbs up until it finds following siblings (the panels).
 */
export function playPanelTransition(anchor) {
  if (!anchor || prefersReducedMotion() || typeof anchor.animate !== 'function') return;

  let node = anchor;
  while (node.parentElement && !node.nextElementSibling && node.parentElement.tagName !== 'MAIN') {
    node = node.parentElement;
  }

  for (let sib = node.nextElementSibling; sib; sib = sib.nextElementSibling) {
    if (getComputedStyle(sib).position === 'fixed') continue;
    sib.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: EASE_OUT }
    );
  }
}
