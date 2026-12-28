/** The motion tokens from styles/tokens.css, in seconds for Framer Motion. */
export const DURATION = { fast: 0.26, base: 0.52, slow: 1 } as const;
export const EASE = [0.32, 0.72, 0, 1] as const;
/** Seconds the wave of a season takes, and when it has passed the middle and the top of the window. */
export const WAVE = { whole: 1.5, middle: 0.7, top: 1.05, sinkingTop: 0.4 } as const;
/** For things that leave: no sudden start and no sudden end. */
export const EASE_AWAY = [0.4, 0, 0.6, 1] as const;
