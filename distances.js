// How far each club goes, learned from range sessions: pure, in metres, no DOM, no store.
//
// A club in a session comes down to one figure (the median of its shots, or the rough number), each counting once.
// A club's carry is the recency-weighted mean of its figures from sessions with no conditions ticked. Each condition
// and each temperature band is one effect, pooled across every club, solved together by ridge regression on log ratios.

export const CONDITIONS = [
  { key: "wet", label: "Wet ground" }, { key: "windy", label: "Windy" },
  { key: "mats", label: "Mats" }, { key: "range_balls", label: "Range balls" }, { key: "sim", label: "Simulator" },
];
// one band a session; carries are measured at 10 to 20, so that band, like no band, has no effect of its own
export const TEMPS = [
  { key: "t_below", label: "Below −10 °C", short: "< −10" }, { key: "t_m10", label: "−10 to 0 °C", short: "−10–0" },
  { key: "t_0", label: "0 to 10 °C", short: "0–10" }, { key: "t_10", label: "10 to 20 °C", short: "10–20", neutral: true },
  { key: "t_20", label: "20 to 30 °C", short: "20–30" }, { key: "t_30", label: "Over 30 °C", short: "30 +" },
].map(t => ({ ...t, temp: true }));
const KEYS = [...CONDITIONS, ...TEMPS.filter(t => !t.neutral)].map(c => c.key);
const HALF_LIFE = 60;
// each condition starts with one imagined session of no effect: one real session counts half its measured effect
const LAMBDA = 1;
// a robust standard deviation from the median distance to the middle
const MAD_SD = 1.4826;
const MIN_SPREAD_SHOTS = 5;

const DAY = 86400000;
const dayOf = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY;
const weight = (a, b) => 0.5 ** (Math.abs(dayOf(a) - dayOf(b)) / HALF_LIFE);

export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function weightedMedian(pairs) {
  if (!pairs.length) return null;
  const s = [...pairs].sort((a, b) => a[0] - b[0]), half = s.reduce((t, p) => t + p[1], 0) / 2;
  let acc = 0;
  for (const [v, w] of s) { acc += w; if (acc >= half) return v; }
  return s[s.length - 1][0];
}

const weightedMean = pairs => {
  const w = pairs.reduce((t, p) => t + p[1], 0);
  return w ? pairs.reduce((t, p) => t + p[0] * p[1], 0) / w : null;
};

/** One club in one session: its carry and total figures, or null when nothing usable was typed. */
export function figureOf(entry) {
  const shots = (entry.shots || []).filter(s => s && s[0] > 0);
  if (shots.length) {
    const totals = shots.map(s => s[1]).filter(t => t > 0);
    return { carry: median(shots.map(s => s[0])), total: totals.length ? median(totals) : null, shots: shots.map(s => s[0]) };
  }
  return entry.rough_m > 0 ? { carry: entry.rough_m, total: null, shots: null } : null;
}

/** Solves A x = b for a small symmetric positive definite A (Gaussian elimination with partial pivoting). */
function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - M[r].slice(r + 1, n).reduce((t, v, k) => t + v * x[r + 1 + k], 0)) / M[r][r];
  return x;
}

/**
 * Everything learned: `effects` by condition key ({beta, pct, sessions}) and, by club id, what the bag and the club
 * page show. `clubs` are bag rows (retired ones too), `sessions` and `entries` the live range rows; `today` YYYY-MM-DD.
 */
export function learn(clubs, sessions, entries, today) {
  const byId = new Map(sessions.map(s => [s.session_id, s]));
  const fresh = new Map(clubs.map(c => [c.club_id, c.fresh_from || ""]));
  const obs = [];
  for (const e of entries) {
    const s = byId.get(e.session_id), f = s && fresh.has(e.club_id) ? figureOf(e) : null;
    if (!f) continue;
    const conds = (s.conditions || []).filter(k => KEYS.includes(k));
    obs.push({ club: e.club_id, session: s.session_id, date: s.date, conds, counts: s.date >= fresh.get(e.club_id), ...f });
  }
  const mine = new Map();
  for (const o of obs) (mine.get(o.club) || mine.set(o.club, []).get(o.club)).push(o);
  const plain = id => (mine.get(id) || []).filter(o => o.counts && !o.conds.length);
  const baseAt = (id, d, upTo = false) => weightedMean(plain(id).filter(o => !upTo || o.date <= d).map(o => [o.carry, weight(o.date, d)]));

  // each ticked session: its clubs against their baselines around that day, averaged in log space
  const rows = [];
  for (const s of sessions) {
    const conds = (s.conditions || []).filter(k => KEYS.includes(k));
    if (!conds.length) continue;
    const logs = obs.filter(o => o.session === s.session_id && o.counts).map(o => { const b = baseAt(o.club, s.date); return b ? Math.log(o.carry / b) : null; }).filter(v => v !== null);
    if (logs.length) rows.push({ conds, y: logs.reduce((t, v) => t + v, 0) / logs.length });
  }
  const K = KEYS.length, A = KEYS.map((_, i) => KEYS.map((_, j) => (i === j ? LAMBDA : 0))), b = Array(K).fill(0), n = Array(K).fill(0);
  for (const r of rows) {
    const idx = r.conds.map(k => KEYS.indexOf(k));
    for (const i of idx) { b[i] += r.y; n[i]++; for (const j of idx) A[i][j]++; }
  }
  const beta = solve(A, b);
  const effects = Object.fromEntries(KEYS.map((k, i) => [k, { beta: n[i] ? beta[i] : 0, pct: n[i] ? Math.exp(beta[i]) - 1 : 0, sessions: n[i] }]));
  const factor = conds => Math.exp(conds.reduce((t, k) => t + effects[k].beta, 0));

  const out = new Map();
  for (const c of clubs) {
    const all = (mine.get(c.club_id) || []).sort((x, y) => x.date.localeCompare(y.date));
    const counting = all.filter(o => o.counts), flat = plain(c.club_id);
    // a club with only ticked sessions: those, with their conditions taken out
    const from = flat.length ? flat.map(o => [o.carry, weight(o.date, today)]) : counting.map(o => [o.carry / factor(o.conds), weight(o.date, today)]);
    const totals = flat.filter(o => o.total).map(o => [o.total, weight(o.date, today)]);
    const devs = counting.filter(o => o.shots && o.shots.length > 1).flatMap(o => { const m = median(o.shots), w = weight(o.date, today); return o.shots.map(x => [Math.abs(x - m), w]); });
    const shotCount = counting.reduce((t, o) => t + (o.shots ? o.shots.length : 0), 0);
    out.set(c.club_id, {
      carry: weightedMean(from), total: weightedMean(totals),
      spread: devs.length >= MIN_SPREAD_SHOTS ? weightedMedian(devs) * MAD_SD : null,
      sessions: counting.length, shots: shotCount, any: all.length > 0, first: all.length ? all[0].date : null,
      points: all.map(o => ({ date: o.date, session: o.session, carry: o.carry, shots: o.shots ? o.shots.length : 0, ticked: o.conds.length > 0, counts: o.counts })),
      // what the bag said on each day a session counted: only sessions up to that day
      line: [...new Set(counting.map(o => o.date))].map(d => ({ date: d, carry: baseAt(c.club_id, d, true) })).filter(p => p.carry !== null),
    });
  }
  return { effects, clubs: out };
}
