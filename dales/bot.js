// Dale's Hole: the players the game plays itself. Dale, the simulations and the Worker's stand-in field share this one
// planner, and it is bit-exact like the engine, so Dale scores the same on every phone and on the Worker.

import { LIBRARY } from "./library.js";
import * as E from "./engine.js";

const M = 1000;
const { idiv } = E;

// direction from (0,0) to (dx,dy), 0 up the hole, clockwise, in 1/4096 of a turn
export function angleOf(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (!ax && !ay) return 0;
  let lo = 0, hi = 1024;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (ay * E.sin(mid) < ax * E.cos(mid)) lo = mid + 1; else hi = mid; }
  if (dx >= 0) return dy >= 0 ? lo : 2048 - lo;
  return dy < 0 ? 2048 + lo : (4096 - lo) & 4095;
}

function gauss(rng, sd) {
  let s = 0;
  for (let i = 0; i < 4; i++) s += rng() % 2001 - 1000;
  return idiv(s * sd, 1155);
}

const LIE_COST = [800, 250, 0, 0, 0, 450, 1000];

// strokes still to play from a lie and a distance, in thousandths: only for ranking one plan against another
function expect(lie, dmm) {
  const d = idiv(dmm, M);
  if (lie === E.GREEN) return d < 1 ? 1050 : d < 3 ? 1350 : d < 8 ? 1750 : d < 15 ? 1950 : 2150;
  return 2300 + idiv(d * 1000, 200) + LIE_COST[lie];
}

const mmOf = ([x, y]) => [idiv(x, M), idiv(y, M)];
const dist = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1]; return E.isqrt(dx * dx + dy * dy); };

// points along the line of play every 10 m, and 8 m either side of it, ending at the pin
function linePoints(hole) {
  const line = [...hole.joins.map(j => [j.x, j.y]), mmOf(hole.pin)], pts = [];
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, ay] = line[k], [bx, by] = line[k + 1], len = dist(line[k], line[k + 1]);
    if (!len) continue;
    const ox = idiv((by - ay) * 8000, len), oy = idiv(-(bx - ax) * 8000, len);
    for (let s = 0; s < len; s += 10000) {
      const x = ax + idiv((bx - ax) * s, len), y = ay + idiv((by - ay) * s, len);
      pts.push([x, y], [x + ox, y + oy], [x - ox, y - oy]);
    }
  }
  pts.push(mmOf(hole.pin));
  return pts;
}

const scaled = (a, per) => [idiv(a[0] * per, 1000), idiv(a[1] * per, 1000)];
const perceive = (hole, skill) => ({ ...hole, read: skill.slope, wind: { ...hole.wind, a: scaled(hole.wind.a, skill.wind) }, slope: { ...hole.slope, a: scaled(hole.slope.a, skill.slope) } });

function swingAt(seen, st, club, target) {
  const ball = mmOf([st.x, st.y]), full = E.carryOf(seen, st, club, 1000), c = seen.engine.clubs[club];
  if (!full) return null;
  // the rise or drop to the target, read as well as this player reads a slope
  const dz = idiv((E.heightAt(seen, target[0], target[1]) - E.heightAt(seen, ball[0], ball[1])) * seen.read, 1000);
  let aimPt = target, power = 0;
  for (let i = 0; i < 2; i++) {
    power = idiv(E.playsLike(seen, club, dist(ball, aimPt), dz) * 1000, full);
    if (power > 1050) return null;
    power = Math.min(1000, power);
    const T = Math.max(1, idiv(c.ticks * (2000 + 3 * power), 5000)), k = idiv(T * (T - 1), 2);
    aimPt = [target[0] - idiv(seen.wind.a[0] * k, M), target[1] - idiv(seen.wind.a[1] * k, M)];
  }
  return [club, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), power];
}

function puttAt(seen, st) {
  const ball = mmOf([st.x, st.y]), pin = mmOf(seen.pin), decel = seen.engine.lies.green.decel;
  // the break counts only until the ball reaches the cup, at the pace that dies 40 cm past it
  const past = 400, v0 = E.isqrt(2 * decel * (dist(ball, pin) + past) * M), vCup = E.isqrt(2 * decel * past * M);
  const t = idiv(v0 - vCup, decel), k = idiv(t * t, 2);
  const aimPt = [pin[0] - idiv(seen.slope.a[0] * k, M), pin[1] - idiv(seen.slope.a[1] * k, M)];
  const power = Math.min(1000, idiv((dist(ball, aimPt) + 400) * 1000, E.putterRange(seen, st)));
  return [E.PUTTER, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), power];
}

function outcome(seen, st, input) {
  const next = E.step(seen, st, input);
  return (next.strokes - st.strokes) * 1000 + (next.holed ? 0 : expect(next.lie, dist(mmOf([next.x, next.y]), mmOf(seen.pin))));
}

// the shot this player means to hit, before their own error
function plan(seen, pts, st) {
  if (st.lie === E.GREEN) return puttAt(seen, st);
  const ball = mmOf([st.x, st.y]), pin = mmOf(seen.pin), toPin = dist(ball, pin), cands = [];
  for (const club of E.clubsFor(seen, st)) {
    if (club === E.PUTTER) continue;
    const full = E.carryOf(seen, st, club, 1000);
    for (const p of pts) {
      const d = dist(ball, p);
      if (d < 3000 || d * 1000 > full * 1050 || dist(p, pin) > toPin + 10000) continue;
      const s = E.surfaceAt(seen, p[0], p[1]);
      if (s === E.LOST || s === E.WATER || (s === E.OFF && seen.env.off.penalty)) continue;
      cands.push({ club, p, cost: expect(s, dist(p, pin)) });
    }
  }
  cands.sort((a, b) => a.cost - b.cost);
  const tries = cands.slice(0, 3);
  // in the woods the cheap ranking only sees the pin; also try chipping out to the nearest grass, whichever way it lies
  if (st.lie === E.OFF) {
    const out = [];
    for (const p of pts) {
      const d = dist(ball, p), s = E.surfaceAt(seen, p[0], p[1]);
      if (d >= 3000 && (s === E.FAIRWAY || s === E.ROUGH)) out.push({ club: 2, p, d });   // the wedge
    }
    out.sort((a, b) => a.d - b.d);
    tries.push(...out.slice(0, 3));
  }
  let best = null, bestCost = 0;
  for (const c of tries) {
    const input = swingAt(seen, st, c.club, c.p);
    if (!input) continue;
    const cost = outcome(seen, st, input);
    if (!best || cost < bestCost) { best = input; bestCost = cost; }
  }
  return best || swingAt(seen, st, E.suggestClub(seen, st), pin) || [E.suggestClub(seen, st), angleOf(pin[0] - ball[0], pin[1] - ball[1]), 1000];
}

function miss(rng, skill, [club, aim, power]) {
  const putt = club === E.PUTTER;
  aim += gauss(rng, putt ? skill.puttAim : skill.aim);
  power += idiv(power * gauss(rng, putt ? skill.puttPower : skill.power), 1000);
  if (!putt && rng() % 1000 < skill.mishit) {
    if (rng() % 2) power = idiv(power * 600, 1000);
    else aim += rng() % 2 ? 80 : -80;
  }
  return [club, ((aim % 4096) + 4096) % 4096, Math.max(0, Math.min(1000, power))];
}

export function botRound(hole, skill, seed) {
  const rng = E.prng(seed), seen = perceive(hole, skill), pts = linePoints(hole), inputs = [];
  let st = E.start(hole);
  while (!st.over) {
    const input = miss(rng, skill, plan(seen, pts, st));
    inputs.push(input);
    st = E.step(hole, st, input);
  }
  return { inputs, state: st, score: E.scoreOf(st) };
}

const live = (x, day) => x.from <= day && (x.until === undefined || x.until === null || day <= x.until);

// Dale's tuning for the hole's day, and whether today is one of his shockers; his luck comes from the hole's own key,
// so nobody can know it before the hole is out
export function daleFor(hole, lib = LIBRARY) {
  const t = lib.dale.filter(d => live(d, hole.day)).at(-1);
  const { rate, ...worse } = t.shocker, shocker = E.hash32(hole.key, 0x73686f63) % 1000 < rate;
  return { skill: shocker ? { ...t, ...worse } : t, shocker };
}

export function daleRound(hole, lib = LIBRARY) {
  const { skill, shocker } = daleFor(hole, lib);
  return { ...botRound(hole, skill, E.hash32(hole.key, 0x64616c65)), shocker };
}

// band 0 is the best player, the last band a beginner
export function band(k, lib = LIBRARY) {
  const { best, worst, weights } = lib.field, n = weights.length - 1, out = {};
  for (const key of Object.keys(best)) out[key] = best[key] + idiv((worst[key] - best[key]) * k, n);
  return out;
}

// which band each of `size` players is in, dealt by the bands' weights
export function dealBands(size, lib = LIBRARY) {
  const w = lib.field.weights, total = w.reduce((s, x) => s + x, 0), out = [];
  for (let i = 0; i < size; i++) {
    let r = idiv(i * total, size), k = 0;
    while (r >= w[k]) r -= w[k++];
    out.push(k);
  }
  return out;
}

// the reference field: `size` bots of every band, the same skills every day, which the handicap measures the field by;
// bot i is always the same band with the same luck, so it can be played a few at a time
export const benchBot = (hole, i, size, lib = LIBRARY) => botRound(hole, band(dealBands(size, lib)[i], lib), E.hash32(hole.key, i, 0x62656e63)).score;
export const benchField = (hole, size, lib = LIBRARY) => Array.from({ length: size }, (_, i) => benchBot(hole, i, size, lib));
