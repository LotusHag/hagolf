// Dale's Daily handicap: a day's result against that day's field, and the index from the best 8 of the last 20 days.
// Worked out on the Worker only, never on a phone, so it may use ordinary floating-point maths.

export const DH = { a: 27, b: 18, z: 2.5, lo: -6, hi: 54, ghost: 36, window: 20, best: 8, cap: 8, minField: 50, roll: 28 };
export const TEN_PLUS = 11;

// a day's scores counted into slots up to `top`: 1..11 for one hole (11 is 10+), 9..99 for nine
export function tally(scores, top = TEN_PLUS) {
  const c = new Array(top + 1).fill(0);
  for (const s of scores) c[s]++;
  return c;
}

const total = counts => counts.reduce((s, x) => s + x, 0);

export function placeOf(score, counts) {
  let better = 0;
  for (let s = 1; s < score; s++) better += counts[s];
  return { place: better + 1, tied: counts[score] > 1, of: total(counts) };
}

export function median(counts) {
  const n = total(counts);
  let seen = 0;
  for (let s = 1; s < counts.length; s++) { seen += counts[s]; if (seen * 2 >= n) return s; }
  return counts.length - 1;
}

// Acklam's rational approximation, good to about 1e-9
export function invNorm(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - lo) return -invNorm(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// a score's mid-rank against the field (those it beat, and half of those level), turned into a handicap-like number,
// moved by `shift` for how strong the field has been
export function dayValue(score, counts, dh = DH, shift = 0) {
  const n = total(counts);
  let worse = 0;
  for (let s = score + 1; s < counts.length; s++) worse += counts[s];
  const p = Math.min(1 - 0.5 / n, Math.max(0.5 / n, (worse + counts[score] / 2) / n));
  const z = Math.max(-dh.z, Math.min(dh.z, invNorm(p)));
  return Math.max(dh.lo, Math.min(dh.hi, Math.round((dh.a - dh.b * z + shift) * 10) / 10));
}

const mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length;

// A closed day: each player is placed in the day's field, and the whole field is moved by its strength, which is how
// its players did against a fixed field of reference bots, less the bots' own, averaged over the last `roll` days.
// Rank alone would drop every regular's index when beginners flood in; the bots are the one field that never changes.
// Both fields come as score counts. `recent` is the strengths of earlier days, newest last. A field under `minField`
// is placed among the bots instead.
export function closeDay(counts, refCounts, recent = [], dh = DH) {
  if (total(counts) < dh.minField) return { strength: null, shift: 0, by: refCounts, valueOf: s => dayValue(s, refCounts, dh) };
  const vsRef = c => { let sum = 0; for (let k = 1; k < c.length; k++) if (c[k]) sum += c[k] * dayValue(k, refCounts, dh); return sum / total(c); };
  const strength = vsRef(counts) - vsRef(refCounts);
  const shift = mean([...recent.filter(x => x !== null), strength].slice(-dh.roll));
  return { strength, shift, by: counts, valueOf: s => dayValue(s, counts, dh, shift) };
}

// the values that count: the best `best` of the last `window`, the missing ones ghosts
const counted = (used, dh) => {
  const last = used.slice(-dh.window);
  while (last.length < dh.window) last.push(dh.ghost);
  return last.sort((x, y) => x - y).slice(0, dh.best);
};

// One more day on an index: `recent` is the account's last `window` counted (`used`) values, oldest first. Missing
// days are padded with ghosts, and once there are `window` real days, one day counts at most `cap` below the worst
// of the days that count, so one lucky day moves the index by cap / best at most.
export function nextIndex(recent, value, dh = DH) {
  const floor = recent.length >= dh.window ? counted(recent, dh).at(-1) - dh.cap : -Infinity;
  const used = Math.max(value, floor), after = [...recent, used].slice(-dh.window);
  return { value, used, index: Math.round(counted(after, dh).reduce((s, x) => s + x, 0) / dh.best * 10) / 10 };
}

// the index after each day, from the day values in the order they were played
export function indexChain(values, dh = DH) {
  const recent = [], out = [];
  for (const v of values) {
    const step = nextIndex(recent.slice(-dh.window), v, dh);
    recent.push(step.used);
    out.push(step);
  }
  return out;
}

export const showDH = v => v === null || v === undefined ? "—" : v < 0 ? `+${(-v).toFixed(1)}` : v.toFixed(1);
