/**
 * The pacing shared by the graph interactives, matched to the structure builder
 * so every stepper on the site moves at the same speed. A step is long enough to
 * read (about three quarters of a second); the visual change inside it travels
 * over a little less than half that, and a short settle runs before the first
 * frame of a build edit. Reduced motion cancels all of it and lands at once.
 */
export const STEP_MS = 780;
export const SETTLE_MS = 320;
export const TRAVEL_MS = 420;
