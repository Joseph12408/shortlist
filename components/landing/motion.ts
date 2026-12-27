import type { Transition } from "framer-motion";

/**
 * Every timing on the home page, in one place. The page should feel like things
 * settle rather than stop: long tails, soft springs, and each change starting
 * before the last one has finished.
 */

type Curve = [number, number, number, number];

/** Quick to respond, slow to settle. For anything arriving. */
export const SETTLE: Curve = [0.22, 1, 0.36, 1];
/** Gentle at both ends. For crossfades and anything leaving. */
export const MELT: Curve = [0.45, 0.05, 0.25, 1];

export const cssCurve = (c: Curve) => `cubic-bezier(${c.join(",")})`;

/** Left column and paper contents changing between sections. */
export const textIn: Transition = { duration: 0.95, ease: SETTLE };
export const textOut: Transition = { duration: 0.5, ease: MELT };

/** The sheet of paper arriving with the first section, and leaving back to the hero. */
export const paperIn: Transition = { duration: 1.1, ease: SETTLE, delay: 0.18 };
export const paperOut: Transition = { duration: 0.5, ease: MELT };
/** Seconds the first section's cards hold back so the paper can settle first. */
export const PAPER_SETTLE = 0.6;

/** Floating glass cards. */
export const cardIn = (delay: number): Transition => ({
    y: { type: "spring", visualDuration: 0.65, bounce: 0.22, delay },
    scale: { type: "spring", visualDuration: 0.65, bounce: 0.22, delay },
    opacity: { duration: 0.6, ease: "easeOut", delay },
});
export const cardOut: Transition = { duration: 0.5, ease: MELT };

/** Score gauges and category bars. */
export const FILL_SECONDS = 1.2;

/** The scan line: runs to the middle, drifts past it once, settles back. */
export const scanSpring: Transition = { type: "spring", visualDuration: 0.95, bounce: 0.42, delay: 0.35 };
export const scanBack: Transition = { duration: 0.9, ease: MELT };

/**
 * Cover letter on phones: the job post waits this long in the middle of the
 * page, then glides to its edge ahead of the writing. The writing itself is
 * timed in landing.css.
 */
export const JOB_POST_GLIDE = 0.65;
export const glide: Transition = { type: "spring", visualDuration: 0.8, bounce: 0.16 };

/** Sections easing in the first time they are reached. */
export const reveal: Transition = { duration: 1.1, ease: SETTLE };
