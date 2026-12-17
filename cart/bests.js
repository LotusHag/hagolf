// A course's bests in Cart Racer, as the phone keeps them and the Worker stores them: each hole's quickest time (ms)
// and fewest shots, which may come from different goes at it, and the best round's time and score.
import { HOLES } from "./courses.js";

const low = (a, b) => (a == null ? b ?? null : b == null ? a : Math.min(a, b));
export const blankBest = () => ({ holes: Array(HOLES).fill(null), time: null, score: null });
/** Two copies of a course's bests as one: the lower of each figure. */
export const mergeBest = (a, b) => ({
  holes: Array.from({ length: HOLES }, (_, k) => { const x = a?.holes?.[k], y = b?.holes?.[k]; return x && y ? [Math.min(x[0], y[0]), Math.min(x[1], y[1])] : x || y || null; }),
  time: low(a?.time, b?.time), score: low(a?.score, b?.score),
});
