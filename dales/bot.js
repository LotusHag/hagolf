// Dale's Daily: the players the game plays itself. Dale, the simulations and the Worker's stand-in field share this one
// planner, and it is bit-exact like the engine, so Dale scores the same on every phone and on the Worker.

import { LIBRARY } from "./library.js";
import * as E from "./engine.js";

const M = 1000;
const { idiv } = E;

// on a designed hole a player may shape a shot: the sidespins tried with driver, iron and wedge (the first both ways,
// the rest only the way that played better), and how far a shaped shot's spin misses (its sd), from the best band to the
// worst, and Dale's; a shape must beat the straight shot by half that sd, in thousandths of a stroke
const SHAPES = [[1000, 500], [1000, 500], [1000]], SHAPE_SD = [100, 500], DALE_SHAPE_SD = 300;
// on a designed hole a player lays up when it pays: LIBRARY.layup
const { step, min: LAY_MIN, tries: LAY_TRIES, spread: SPREAD, perM: PER_M, perAim: PER_AIM } = LIBRARY.layup, LAY_STEP = step * M;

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

// by surface code; every code needs one, or a ranking compares NaN and each JS engine sorts it its own way. A cart path
// (engine 6) costs a little more than the rough it drops into: where its kick leaves the ball is anyone's guess
const LIE_COST = [800, 250, 0, 0, 0, 450, 1000, 1000, 0, 300];

// strokes still to play from a lie and a distance, in thousandths: only for ranking one plan against another
function expect(lie, dmm, perM = 5) {
  const d = idiv(dmm, M);
  if (lie === E.GREEN) return d < 1 ? 1050 : d < 3 ? 1350 : d < 8 ? 1750 : d < 15 ? 1950 : 2150;
  // from engine 6 the fringe: a putt that has to run through a little slower grass first
  if (lie === E.FRINGE) return 100 + expect(E.GREEN, dmm);
  return 2300 + d * perM + LIE_COST[lie];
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
// from engine 2 the wind is the air the ball flies through and the break is in the ground itself, so the player sees
// both as strong as they read them
function perceive(hole, skill) {
  const seen = { ...hole, read: skill.slope, wind: { ...hole.wind, a: scaled(hole.wind.a, skill.wind) }, slope: { ...hole.slope, a: scaled(hole.slope.a, skill.slope) } };
  if (!hole.engine.flight) return seen;
  seen.shapes = !!hole.design && !skill.noShape; seen.shapeSd = skill.shape || 0;
  seen.lays = !!hole.design; seen.powerSd = skill.power; seen.mishit = skill.mishit;
  if (seen.lays) seen.perM = PER_M + idiv(skill.aim * PER_AIM, 1000);
  seen.wind.w = idiv(hole.wind.w * skill.wind, 1000); seen.read = 1000; seen.aimSd = skill.aim;
  seen.hills = hole.hills.map(([x, y, r, flat, z]) => [x, y, r, flat, idiv(z * skill.slope, 1000)]);
  const g = hole.ground, read = ws => ws.map(([L, a, s]) => [L, idiv(a * skill.slope, 1000), s]);
  if (g) seen.ground = { ...g, fair: read(g.fair), green: read(g.green), pinN: idiv(g.pinN * skill.slope, 1000) };
  return seen;
}
// a shot as the engine takes it: engine 2 adds the spin, none here
const input = (seen, club, aim, power) => seen.engine.flight ? [club, aim, power, 0] : [club, aim, power];

// where a shot first comes down (or hits a tree) in the player's own reading of the hole, in mm; under CALM tenths of a
// metre a second of wind the first guess stands
const DOWN = {}, CALM = 15;
function landing(seen, st, shot) {
  let at = null;
  try { E.step(seen, st, shot, (x, y, z, ev) => { if (ev === 1 || ev === 2) { at = [idiv(x, M), idiv(y, M)]; throw DOWN; } }); }
  catch (err) { if (err !== DOWN) throw err; }
  return at;
}

function swingAt(seen, st, club, target, fly = true) {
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
  if (!seen.engine.flight) return [club, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), power];
  // the wind's pull grows late in a real flight: in a breeze the shot chosen is flown once in the player's reading and
  // moved by its miss
  const shot = input(seen, club, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), power), at = fly && seen.wind.w >= CALM ? landing(seen, st, shot) : null;
  if (!at) return shot;
  aimPt = [aimPt[0] + target[0] - at[0], aimPt[1] + target[1] - at[1]];
  power = idiv(E.playsLike(seen, club, dist(ball, aimPt), dz) * 1000, full);
  return power > 1050 ? null : input(seen, club, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), Math.min(1000, power));
}

// from engine 2: the putt rolled on the green as the player reads it, its aim and pace moved by where it stops against
// a spot 40 cm past the cup, a few times
const PUTT_TRIES = 4;
function puttOn(seen, st) {
  const ball = mmOf([st.x, st.y]), pin = mmOf(seen.pin), d = Math.max(1, dist(ball, pin)), range = E.putterRange(seen, st);
  const want = [pin[0] + idiv((pin[0] - ball[0]) * 400, d), pin[1] + idiv((pin[1] - ball[1]) * 400, d)];
  let aimPt = want, shot = null;
  for (let i = 0; i < PUTT_TRIES; i++) {
    // off the green (engine 6) the length the green would make of it
    const len = st.lie === E.GREEN ? dist(ball, aimPt) : E.puttLength(seen, st.x, st.y, aimPt[0] * M, aimPt[1] * M);
    shot = [E.PUTTER, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), Math.max(1, Math.min(1000, idiv(len * 1000, range))), 0];
    const next = E.step(seen, st, shot), ex = want[0] - idiv(next.x, M), ey = want[1] - idiv(next.y, M);
    if (next.holed || ex * ex + ey * ey < 150 * 150) break;
    aimPt = [aimPt[0] + ex, aimPt[1] + ey];
  }
  return shot;
}

function puttAt(seen, st) {
  if (seen.engine.flight) return puttOn(seen, st);
  const ball = mmOf([st.x, st.y]), pin = mmOf(seen.pin), decel = seen.lies[E.GREEN].decel;
  // the break counts only until the ball reaches the cup, at the pace that dies 40 cm past it
  const past = 400, v0 = E.isqrt(2 * decel * (dist(ball, pin) + past) * M), vCup = E.isqrt(2 * decel * past * M);
  const t = idiv(v0 - vCup, decel), k = idiv(t * t, 2);
  const aimPt = [pin[0] - idiv(seen.slope.a[0] * k, M), pin[1] - idiv(seen.slope.a[1] * k, M)];
  const power = Math.min(1000, idiv((dist(ball, aimPt) + 400) * 1000, E.putterRange(seen, st)));
  return [E.PUTTER, angleOf(aimPt[0] - ball[0], aimPt[1] - ball[1]), power];
}

function outcome(seen, st, input) {
  const next = E.step(seen, st, input);
  return (next.strokes - st.strokes) * 1000 + (next.holed ? 0 : expect(next.lie, dist(mmOf([next.x, next.y]), mmOf(seen.pin)), seen.perM));
}
// from engine 2 a ball meeting a tree glances off rather than dropping, so off the course a shot is weighed as the player
// will hit it: straight and a usual miss either way
function weigh(seen, st, input, bound = Infinity, center = null) {
  if (seen.lays) return spread(seen, st, input, center ?? outcome(seen, st, input), bound);
  if (!seen.aimSd || st.lie !== E.OFF) return outcome(seen, st, input);
  const [club, aim, ...rest] = input, at = d => outcome(seen, st, [club, (aim + d + 4096) % 4096, ...rest]);
  return idiv(at(0) + at(seen.aimSd) + at(-seen.aimSd), 3);
}

// a shot as meant (center), pulled and pushed (a shaped one's spin missing the same way) and struck long and short, as
// a three-point Gauss-Hermite rule in aim and in power; a mishit, as often as the player mishits, comes off short half
// the time and wide the other half. One that already plays worse as meant than `bound` is not weighed further.
function spread(seen, st, [club, aim, power, spin], center, bound) {
  if (center > bound) return center;
  const da = idiv(seen.aimSd * SPREAD, 1000), dp = idiv(idiv(power * seen.powerSd, 1000) * SPREAD, 1000), ds = spin && idiv(seen.shapeSd * SPREAD, 1000);
  const at = (a, p, s) => outcome(seen, st, [club, (aim + a + 4096) % 4096, Math.max(0, Math.min(1000, p)), Math.max(-1000, Math.min(1000, s))]);
  const wide = at(-da, power, spin - ds) + at(da, power, spin + ds);
  const usual = idiv(2 * center + wide + at(0, power - dp, spin) + at(0, power + dp, spin), 6), m = seen.mishit;
  return usual + idiv(m * (idiv(at(0, idiv(power * 600, 1000), spin) + idiv(wide, 2), 2) - usual), 1000);
}

// the shot this player means to hit, before their own error
function plan(seen, pts, st) {
  if (st.lie === E.GREEN || st.lie === E.FRINGE) return puttAt(seen, st);
  const ball = mmOf([st.x, st.y]), pin = mmOf(seen.pin), toPin = dist(ball, pin), cands = [], clubs = E.clubsFor(seen, st).filter(c => c !== E.PUTTER);
  for (const club of clubs) {
    const full = E.carryOf(seen, st, club, 1000), short = seen.lays && club !== clubs.at(-1) ? idiv(full * LAY_MIN, 1000) : 3000;
    for (const p of pts) {
      const d = dist(ball, p);
      if (d < short || d * 1000 > full * 1050 || dist(p, pin) > toPin + 10000) continue;
      const s = E.surfaceAt(seen, p[0], p[1]);
      if (s === E.LOST || E.wet(s) || (s === E.OFF && seen.lies[E.OFF].penalty)) continue;
      cands.push({ club, p, s, cost: expect(s, dist(p, pin)) });
    }
  }
  cands.sort((a, b) => a.cost - b.cost);
  // in the woods the cheap ranking only sees the pin; also try chipping out to the nearest grass, whichever way it lies
  const out = [];
  if (st.lie === E.OFF) {
    for (const p of pts) {
      const d = dist(ball, p), s = E.surfaceAt(seen, p[0], p[1]);
      if (d >= 3000 && (s === E.FAIRWAY || s === E.ROUGH)) out.push({ club: 2, p, s, d });   // the wedge
    }
    out.sort((a, b) => a.d - b.d);
  }
  const tries = seen.lays ? layups(seen, st, ball, cands, out.slice(0, 3)) : [...cands.slice(0, 3), ...out.slice(0, 3)];
  let best = null, bestCost = Infinity;
  for (const c of tries) {
    const shot = c.shot || swingAt(seen, st, c.club, c.p, false);
    if (!shot) continue;
    const cost = weigh(seen, st, shot, bestCost, c.center);
    if (cost < bestCost) { best = { ...c, shot }; bestCost = cost; }
  }
  // the one chosen is moved for the wind, and kept as it was if moving it would play worse (into a tree it missed)
  if (best) {
    const moved = swingAt(seen, st, best.club, best.p);
    const shot = !moved ? best.shot : moved.join() !== best.shot.join() && weigh(seen, st, moved, bestCost) > bestCost ? best.shot : moved;
    return seen.shapes ? shape(seen, st, tries, best.s, shot) : shot;
  }
  return swingAt(seen, st, E.suggestClub(seen, st), pin) || input(seen, E.suggestClub(seen, st), angleOf(pin[0] - ball[0], pin[1] - ball[1]), 1000);
}

function layups(seen, st, ball, cands, out) {
  const bins = new Map(), flown = [];
  for (const c of cands) { const k = c.club * 1000 + idiv(dist(ball, c.p), LAY_STEP); if (!bins.has(k)) bins.set(k, c); }
  for (const c of [...bins.values(), ...out]) {
    const shot = swingAt(seen, st, c.club, c.p, false);
    if (shot) flown.push({ ...c, shot, center: outcome(seen, st, shot) });
  }
  flown.sort((a, b) => a.center - b.center);
  const picked = flown.filter((c, i) => flown.findIndex(x => x.club === c.club) === i);
  for (const c of flown) if (picked.length < LAY_TRIES && !picked.includes(c)) picked.push(c);
  return picked;
}

// the straight shot stands unless it meets a tree, costs a penalty or stops on a worse surface than it was aimed at;
// then every target the planner tried is tried with shapes, aimed and struck by where each lands with the trees away
function shape(seen, st, tries, want, shot) {
  let hit = false;
  const next = E.step(seen, st, shot, (x, y, z, ev) => { hit ||= ev === 2; });
  if (!hit && next.strokes === st.strokes + 1 && LIE_COST[next.lie] <= LIE_COST[want]) return shot;
  const bare = { ...seen, trees: [], grid: new Map() }, ball = mmOf([st.x, st.y]), margin = idiv(seen.shapeSd, 2);
  let best = shot, bestCost = weigh(seen, st, shot);
  for (const { club, p } of tries) {
    const base = swingAt(seen, st, club, p, false);
    if (!base) continue;
    const curve = spin => {
      const at = landing(bare, st, [club, base[1], base[2], spin]), d = at && dist(ball, at);
      if (!d) return Infinity;
      const aim = (base[1] + angleOf(p[0] - ball[0], p[1] - ball[1]) - angleOf(at[0] - ball[0], at[1] - ball[1]) + 4096) % 4096;
      const power = idiv(base[2] * dist(ball, p), d);
      if (power > 1050) return Infinity;
      const tried = [club, aim, Math.min(1000, power), spin], cost = weigh(seen, st, tried, bestCost - margin) + margin;
      if (cost < bestCost) { best = tried; bestCost = cost; }
      return cost;
    };
    const [full, ...finer] = SHAPES[club], way = curve(-full) <= curve(full) ? -1 : 1;
    for (const m of finer) curve(way * m);
  }
  return best;
}

function miss(rng, skill, [club, aim, power, ...rest]) {
  const putt = club === E.PUTTER;
  aim += gauss(rng, putt ? skill.puttAim : skill.aim);
  power += idiv(power * gauss(rng, putt ? skill.puttPower : skill.power), 1000);
  if (!putt && rng() % 1000 < skill.mishit) {
    if (rng() % 2) power = idiv(power * 600, 1000);
    else aim += rng() % 2 ? 80 : -80;
  }
  // the shape's spin misses by the band's sd; the height (-1, 0 or 1) is kept as planned
  const [spin, ...height] = rest, shaped = rest.length ? [spin && Math.max(-1000, Math.min(1000, spin + gauss(rng, skill.shape || 0)))] : [];
  return [club, ((aim % 4096) + 4096) % 4096, Math.max(0, Math.min(1000, power)), ...shaped, ...height];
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
  return { skill: { shape: DALE_SHAPE_SD, ...(shocker ? { ...t, ...worse } : t) }, shocker };
}

export function daleRound(hole, lib = LIBRARY) {
  const { skill, shocker } = daleFor(hole, lib);
  return { ...botRound(hole, skill, E.hash32(hole.key, 0x64616c65)), shocker };
}

// band 0 is the best player, the last band a beginner
export function band(k, lib = LIBRARY) {
  const { best, worst, weights } = lib.field, n = weights.length - 1, out = {};
  for (const key of Object.keys(best)) out[key] = best[key] + idiv((worst[key] - best[key]) * k, n);
  out.shape ??= SHAPE_SD[0] + idiv((SHAPE_SD[1] - SHAPE_SD[0]) * k, n);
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
