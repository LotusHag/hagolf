// Cart Racer, played: the cart's driving and the ball's shots, in fixed steps of DT, with nothing drawn. The cart is
// always on the gas and steered by one number, -1..1. A turn the tyres cannot hold, or a jerk of the thumb, lets the
// back go (loose): it slides, turns quicker and scrubs speed if overdone; held at the edge it builds boost, which lifts
// the top speed, and a charge that is let go as a kick of speed when the slide ends. Flat out on good ground with nothing going wrong it also builds rush, a second and bigger lift that a
// tree, a spin, sand or the water takes away. A tree is ploughed through: a knock, a shove aside and a crawl. The ball is struck as the cart reaches it: how long the leg took against the quickest way there over
// the ground (a field of travel times to the ball, without the jumps) is the shot's quality q, which sets how far it
// goes, how well it bends along the hole and how near it finishes. On the green the putt always drops; q is how fast
// it rolls. The clock is the count of steps from the first touch to the ball dropping. Pure: the tests drive it in Node.
import { SURF, segDist, hash32 } from "./courses.js";
import { pathLift } from "./lift-path.js";
import { rampLift } from "./lift-ramp.js";
import { rootsOf } from "./roots.js";

export const DT = 1 / 120;
const S = SURF, TAU = Math.PI * 2;
// by surface: rough, fairway, green, sand, water, path, tee, deep rough, ramp
const TOP = [18, 23, 23, 9, 0, 27, 23, 12.5, 27];        // m/s flat out
const GRIP = [10, 12.5, 12.5, 7, 0, 15, 12.5, 8, 15];     // m/s² sideways before the back goes
const CARRY = [165, 205, 0, 110, 0, 205, 235, 130, 205];  // m a perfect shot carries from there
export const T = {
  accel: 15, brake: 24, gravity: 18, turn: 2.5, turnFade: 26,
  hold: 9, slide: 1.9,            // how fast sideways speed dies, gripping and (at the least) loose (1/s)
  lock: 0.62, regrip: 2.5,        // the slip (rad) full lock holds in a slide; how much sooner a centred thumb gets the grip back (1/s)
  flick: 0.12, flickAt: 0.35,     // a jerk is the thumb's travel inside this many seconds; the back goes past flickAt
  boost: 0.26, edge: [0.1, 0.56], // top speed gained at full boost; the slip (rad) that builds it
  charge: 1.4, kickAt: 0.3,       // s of slide in that band for a full charge; the least charge that kicks when the slide ends
  kick: 0.25, kickFor: 1.5, punch: 4, // top speed a full kick adds, the s it fades over, and the m/s it gives at once
  rush: 0.5, rushIn: 8,           // top speed gained by a long clean run, and the seconds flat out that takes
  woods: 7,                       // m/s the cart is knocked down to by a tree: slowed and shoved aside, never stopped
  spin: 0.72,                     // slip past this scrubs speed and loses the boost
  clear: [0.5, 1.1],             // m off the ground where the tyres start to lose their bite, and where it is gone: a hop keeps it
  reach: 3.4, sunk: 2,            // m from the ball that strikes it; s lost in the water
  fast: 0.8, slow: 1.25,           // the leg's time over the field's: perfect at fast, nothing at slow
};
export const EV = { AIR: 1, LAND: 2, HIT: 4, SPLASH: 8, BACK: 16, STRIKE: 32, REST: 64, HOLED: 128, PUTT: 256, ROOT: 512, RAIL: 1024, FULL: 2048, KICK: 4096 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

export const surfAt = (h, x, z) => { const i = Math.floor(x - h.x0), j = Math.floor(z - h.z0); return i < 0 || j < 0 || i >= h.W || j >= h.D ? S.ROUGH : h.surf[j * h.W + i]; };
// the land alone; what is built on it (the raised cart path, the ramps) is added by heightAt
export function groundAt(h, x, z) {
  const fx = clamp((x - h.x0) / 2, 0, h.nx - 1.001), fz = clamp((z - h.z0) / 2, 0, h.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * h.nx + i;
  return lerp(lerp(h.hts[o], h.hts[o + 1], u), lerp(h.hts[o + h.nx], h.hts[o + h.nx + 1], u), v);
}
export const heightAt = (h, x, z) => groundAt(h, x, z) + pathLift(h, x, z) + rampLift(h, x, z);
// the trees within reach of a point: fn(tree) for each in the cells round it
function nearTrees(h, x, z, fn) {
  const g = h.tgrid, ci = Math.floor((x - h.x0) / g.cs), cj = Math.floor((z - h.z0) / g.cs);
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) if (i >= 0 && j >= 0 && i < g.nx && j < g.nz) for (const t of g.cells[j * g.nx + i]) fn(h.trees[t]);
}

// ------------------------------------------------------------ the quickest way to a point

const FC = 3;
function speeds(h) {
  if (h.spd) return h.spd;
  const nx = Math.ceil(h.W / FC), nz = Math.ceil(h.D / FC), spd = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = h.x0 + (i + 0.5) * FC, z = h.z0 + (j + 0.5) * FC, s = surfAt(h, x, z);
    let v = TOP[s];
    // the bank of a pond is no place to drive flat out; a bridge is
    if (v && s !== S.RAMP && [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => surfAt(h, x + a, z + b) === S.WATER)) v *= s === S.PATH ? 0.8 : 0.55;
    spd[j * nx + i] = v;
  }
  return (h.spd = { nx, nz, v: spd });
}
/** Seconds from every cell to (x, z) at each surface's top speed, round the water: Dijkstra over cells of FC metres. */
export function fieldTo(h, x, z) {
  const { nx, nz, v } = speeds(h), cost = new Float64Array(nx * nz).fill(Infinity);
  const heap = [], push = (c, o) => { let i = heap.length; heap.push([c, o]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= c) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
    return top;
  };
  const o0 = clamp(Math.floor((z - h.z0) / FC), 0, nz - 1) * nx + clamp(Math.floor((x - h.x0) / FC), 0, nx - 1);
  cost[o0] = 0; push(0, o0);
  while (heap.length) {
    const [c, o] = pop();
    if (c > cost[o]) continue;
    const i = o % nx, j = (o - i) / nx;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj, q = b * nx + a;
      if ((!di && !dj) || a < 0 || b < 0 || a >= nx || b >= nz || !v[q]) continue;
      const nc = c + FC * (di && dj ? Math.SQRT2 : 1) * 2 / (v[q] + (v[o] || v[q]));
      if (nc < cost[q]) { cost[q] = nc; push(nc, q); }
    }
  }
  return { nx, nz, cost };
}
const cellOf = (h, f, x, z) => clamp(Math.floor((z - h.z0) / FC), 0, f.nz - 1) * f.nx + clamp(Math.floor((x - h.x0) / FC), 0, f.nx - 1);
export const costAt = (h, f, x, z) => f.cost[cellOf(h, f, x, z)];
// whether a cart's width along the straight line between two points stays out of the water
function dry(h, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(d / 1.5), px = -(bz - az) / d * 2.4, pz = (bx - ax) / d * 2.4;
  for (let i = 1; i <= n; i++) { const x = lerp(ax, bx, i / n), z = lerp(az, bz, i / n); if (surfAt(h, x, z) === S.WATER || surfAt(h, x + px, z + pz) === S.WATER || surfAt(h, x - px, z - pz) === S.WATER) return false; }
  return true;
}
/** The way to go from (x, z): the heading to the furthest cell down the field, within `steps`, that a straight line reaches dry. */
export function wayFrom(h, f, x, z, th = 0, steps = 5) {
  const o = cellOf(h, f, x, z), i0 = o % f.nx, j0 = (o - i0) / f.nx;
  let i = i0, j = j0, to = null;
  for (let n = 0; n < steps; n++) {
    let best = f.cost[j * f.nx + i], next = null;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < f.nx && b < f.nz && f.cost[b * f.nx + a] < best) { best = f.cost[b * f.nx + a]; next = [a, b]; } }
    if (!next) break;
    [i, j] = next;
    if (n < 2 || dry(h, x, z, h.x0 + (i + 0.5) * FC, h.z0 + (j + 0.5) * FC)) to = [i - i0, j - j0];
  }
  return to ? Math.atan2(to[0], to[1]) : th;
}

// ------------------------------------------------------------ the cart

export function newCart(h) {
  const { x, z, th } = h.start;
  return { x, z, y: heightAt(h, x, z), vx: 0, vz: 0, vy: 0, th, steer: 0, tgt: 0, flick: 0, loose: 0, boost: 0, rush: 0, drift: 0, kick: 0, tree: null, root: -1, slip: 0, air: false, sunk: 0, safe: [], tick: 0, ev: 0, hit: 0 };
}
export const speedOf = c => Math.hypot(c.vx, c.vz);

/** One step of DT with the thumb at `target` (-1 left .. 1 right). c.ev gathers what happened, as EV bits. */
export function step(h, c, target, field) {
  c.tick++;
  if (c.sunk > 0) {
    if (--c.sunk === 0) {
      // back to where it was safe a second before, facing the way to the ball
      const p = c.safe[Math.max(0, c.safe.length - 5)] || h.start;
      Object.assign(c, { x: p.x, z: p.z, y: heightAt(h, p.x, p.z), vx: 0, vz: 0, vy: 0, th: field ? wayFrom(h, field, p.x, p.z, p.th) : p.th, loose: 0, boost: 0, rush: 0, drift: 0, kick: 0, tree: null, air: false, safe: [] });
      c.ev |= EV.BACK;
    }
    return;
  }
  target = clamp(target, -1, 1);
  c.flick = c.flick * Math.exp(-DT / T.flick) + Math.abs(target - c.tgt); c.tgt = target;
  c.steer += clamp(target - c.steer, -9 * DT, 9 * DT);
  c.kick = Math.max(0, c.kick - DT / T.kickFor);
  const v = speedOf(c), s = surfAt(h, c.x, c.z), bite = c.air ? 1 - clamp((c.y - heightAt(h, c.x, c.z) - T.clear[0]) / (T.clear[1] - T.clear[0]), 0, 1) : 1;
  const yaw = -c.steer * T.turn / (1 + v / T.turnFade) * (1 + 0.55 * c.loose) * lerp(0.35, 1, bite) * Math.min(1, v / 4);
  c.th += yaw * DT;
  const fx = Math.sin(c.th), fz = Math.cos(c.th), rx = -fz, rz = fx;
  let vf = c.vx * fx + c.vz * fz, vl = c.vx * rx + c.vz * rz;
  if (bite > 0) {
    const limit = GRIP[s] || 8, over = clamp((Math.abs(yaw) * v - limit) / limit, 0, 1), jerk = v > 10 ? clamp((c.flick - T.flickAt) / 0.6, 0, 1) : 0;
    c.loose = Math.max(c.loose - (1.5 + T.regrip * (1 - Math.abs(c.steer))) * DT, over, jerk);
    // loose, the sideways speed dies just fast enough that full lock holds T.lock of slip: the thumb alone slides, it never spins
    const free = Math.max(T.slide, T.turn / (1 + v / T.turnFade) * 1.55 * Math.min(1, v / 4) / Math.tan(T.lock));
    vl *= Math.exp(-lerp(T.hold, free, c.loose) * bite * DT);
    const base = TOP[s] || 6, slope = (heightAt(h, c.x + fx, c.z + fz) - heightAt(h, c.x - fx, c.z - fz)) / 2;
    // downhill the cart runs away with you: up to a third more, and a little less up a climb
    const top = c.tree ? T.woods : base * (1 + T.boost * c.boost + T.rush * c.rush + T.kick * c.kick) * (1 + clamp(-slope * 3, -0.12, 0.34));
    vf = vf < top ? Math.min(top, vf + T.accel * bite * DT) : Math.max(top, vf - T.brake * bite * DT);
    vf -= slope * 6 * DT;
    c.slip = Math.atan2(Math.abs(vl), Math.max(Math.abs(vf), 1));
    const grip = Math.abs(yaw) * v / limit;
    // rush: built flat out on ground made for driving, kept in the rough, lost in the slow stuff or with the back gone
    if (c.slip > T.spin || s === S.SAND || s === S.DEEP) c.rush = Math.max(0, c.rush - 0.9 * DT);
    else if (s !== S.ROUGH && vf > base * 0.9) c.rush = Math.min(1, c.rush + DT / T.rushIn);
    else if (vf < base * 0.6) c.rush = Math.max(0, c.rush - 0.4 * DT);
    if (c.slip > T.spin) { vf -= vf * 1.8 * (c.slip - T.spin) * DT; c.boost = Math.max(0, c.boost - 1.2 * DT); }
    else if (v > 10 && c.slip > T.edge[0] && c.slip < T.edge[1]) c.boost = Math.min(1, c.boost + 0.55 * DT);
    else if (v > 10 && grip > 0.7 && grip <= 1) c.boost = Math.min(1, c.boost + 0.3 * DT);
    else c.boost = Math.max(0, c.boost - 0.22 * DT);
    // the slide's charge: built in the same band, kept while it is overdone, let go as a kick when the tyres bite again
    if (c.slip > T.spin) c.drift = 0;
    else if (v > 10 && c.slip > T.edge[0] && c.slip < T.edge[1]) { if (c.drift < 1 && (c.drift = Math.min(1, c.drift + DT / T.charge)) === 1) c.ev |= EV.FULL; }
    else if (c.slip < T.edge[0] && c.loose < 0.3) { if (c.drift >= T.kickAt) { c.kick = c.drift; vf += T.punch * c.drift; c.ev |= EV.KICK; } c.drift = 0; }
  }
  c.vx = fx * vf + rx * vl; c.vz = fz * vf + rz * vl;
  c.x += c.vx * DT; c.z += c.vz * DT;
  // the box's edge turns the cart back
  if (c.x < h.x0 + 6 || c.x > h.x1 - 6) { c.x = clamp(c.x, h.x0 + 6, h.x1 - 6); c.vx *= -0.3; }
  if (c.z < h.z0 + 6 || c.z > h.z1 - 6) { c.z = clamp(c.z, h.z0 + 6, h.z1 - 6); c.vz *= -0.3; }

  // up and down: the cart leaves the ground when it falls away faster than the cart can follow
  const gh = heightAt(h, c.x, c.z);
  if (!c.air) {
    const vyG = (gh - c.y) / DT;
    if (c.vy - T.gravity * DT - vyG > 1.2) { c.air = true; c.ev |= EV.AIR; } else { c.y = gh; c.vy = Math.min(vyG, 14); }
  }
  if (c.air) {
    c.vy -= T.gravity * DT; c.y += c.vy * DT;
    if (c.y <= gh) { c.air = false; c.y = gh; c.hit = -c.vy; c.vy = 0; c.ev |= EV.LAND; const k = 1 - Math.min(0.03, c.hit * 0.004) - clamp((c.hit - 8) * 0.0175, 0, 0.07); c.vx *= k; c.vz *= k; if (c.hit > 10) c.rush *= 0.8; }
  }

  // a tree: the cart goes through, shoved to the side it was passing and held to a crawl while it is in there
  let tree = null;
  if (c.y - gh < 6) nearTrees(h, c.x, c.z, t => {
    const dx = c.x - t[0], dz = c.z - t[1], R = t[2] + 0.9;
    if (tree || Math.hypot(dx, dz) >= R || c.y - gh > t[4]) return;
    tree = t;
    const sp = speedOf(c) || 1, ux = c.vx / sp, uz = c.vz / sp, side = dx * -uz + dz * ux >= 0 ? 1 : -1;
    c.x += -uz * side * 5 * DT; c.z += ux * side * 5 * DT;
    if (c.tree === t) return;
    const k = sp > T.woods ? Math.max(T.woods / sp, 0.5) : 1;
    c.vx *= k; c.vz *= k; c.th -= side * 0.22; c.hit = sp; c.loose = 1; c.boost = 0; c.drift = 0; c.kick = 0; c.rush *= 0.35; c.ev |= EV.HIT;
  });
  c.tree = tree;
  // the woods' roots: crossing one hops the cart, twists it a little and shoves it sideways, each root its own way
  if (h.place === "woods" && !c.air && !tree) {
    let on = -1;
    nearTrees(h, c.x, c.z, t => { for (const r of (t.roots ||= rootsOf(t))) if (on < 0 && segDist(c.x, c.z, r[0], r[1], r[2], r[3]) < 0.45) on = Math.abs(Math.round(r[0] * 16) * 131 + Math.round(r[1] * 16)); });
    if (on >= 0 && on !== c.root) {
      const sp = speedOf(c), way = ((on * 2654435761) >>> 0) / 4294967296 - 0.5, rx = -Math.cos(c.th), rz = Math.sin(c.th);
      if (sp > 5) { c.air = true; c.vy = Math.min(3.4, 1.2 + sp * 0.07); c.th += way * 0.16; c.vx = c.vx * 0.96 + rx * way * 2.6; c.vz = c.vz * 0.96 + rz * way * 2.6; c.hit = sp; c.ev |= EV.ROOT; }
    }
    c.root = on;
  }

  // a bridge's rails hold the cart: off its edge toward the water it is put back inside and slides along
  let now = surfAt(h, c.x, c.z), deck = false;
  if (!c.air && h.bridge.length && (now === S.WATER || now === S.PATH)) {
    let best = 1e9, seg = null;
    for (const p of h.bridge) { const d = segDist(c.x, c.z, p[0], p[1], p[2], p[3]) - p[4]; if (d < best) { best = d; seg = p; } }
    deck = best < 0 && now === S.PATH;
    if (now === S.WATER && c.deck && best < 2.5) {
      const dx = seg[2] - seg[0], dz = seg[3] - seg[1], l2 = dx * dx + dz * dz || 1, u = clamp(((c.x - seg[0]) * dx + (c.z - seg[1]) * dz) / l2, 0, 1), ax = seg[0] + dx * u, az = seg[1] + dz * u;
      const d = Math.hypot(c.x - ax, c.z - az) || 1, nx = (c.x - ax) / d, nz = (c.z - az) / d, vn = c.vx * nx + c.vz * nz;
      c.x = ax + nx * (seg[4] - 0.8); c.z = az + nz * (seg[4] - 0.8);
      if (vn > 0) { c.vx -= 1.3 * vn * nx; c.vz -= 1.3 * vn * nz; c.hit = vn; if (vn > 2) c.ev |= EV.RAIL; }
      now = surfAt(h, c.x, c.z); deck = now === S.PATH;
    }
  }
  c.deck = deck;
  if (!c.air && now === S.WATER) { c.sunk = Math.round(T.sunk / DT); c.vx = c.vz = c.vy = 0; c.loose = c.boost = c.rush = c.drift = c.kick = 0; c.ev |= EV.SPLASH; return; }
  if (!c.air && c.tick % 30 === 0 && now !== S.SAND && now !== S.RAMP && speedOf(c) > 3) { c.safe.push({ x: c.x, z: c.z, th: c.th }); if (c.safe.length > 16) c.safe.shift(); }
}

// ------------------------------------------------------------ the hole played

export function newRun(h) {
  const run = { hole: h, cart: newCart(h), tick: 0, strokes: 0, ball: { x: h.tee[0], z: h.tee[1], lie: S.TEE, trees: false }, flight: null, last: null, over: false, ev: 0 };
  aim(run);
  return run;
}
// a new leg: the field to the ball, and what the quickest way there takes, with what the cart needs to get up to speed
function aim(run) {
  const c = run.cart;
  run.field = fieldTo(run.hole, run.ball.x, run.ball.z);
  run.leg0 = run.tick;
  const t = costAt(run.hole, run.field, c.x, c.z);
  run.tref = (Number.isFinite(t) ? t : 20) + 0.45 * Math.max(0, 27 - speedOf(c)) / T.accel;
}
export const quality = (t, tref) => clamp((T.slow - t / Math.max(tref, 0.3)) / (T.slow - T.fast), 0, 1);
/** What the shot would be worth if the cart reached the ball now. */
export const qualityNow = run => quality((run.tick - run.leg0) * DT, run.tref);
export const timeMs = run => Math.round(run.tick * 1000 * DT);
/** A time on the clock: 1:07.4 */
export const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${Math.floor(ms / 100) % 10}`;
export const QWORD = q => (q >= 1 ? "Perfect" : q >= 0.75 ? "Great" : q >= 0.45 ? "Good" : q >= 0.2 ? "Late" : "Weak");

const bez = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]];
/** Where a ball in flight is, t 0..1: [x, z, height over a straight line between its ends]. */
export const flightAt = (f, t) => { const [x, z] = bez(f.from, f.ctrl, f.to, t); return [x, z, 4 * f.peak * t * (1 - t)]; };

function strike(run) {
  const h = run.hole, b = run.ball, q = qualityNow(run), from = [b.x, b.z], pin = h.pin, dPin = Math.hypot(pin[0] - b.x, pin[1] - b.z);
  run.strokes++;
  if (b.lie === S.GREEN) {
    run.flight = { putt: true, from, ctrl: [(b.x + pin[0]) / 2, (b.z + pin[1]) / 2], to: pin, peak: 0, t: 0, dur: clamp(dPin / lerp(4, 14, q), 0.35, 2), holed: true, lie: S.GREEN };
    run.last = { q, putt: true, dist: dPin, pen: 0 };
    run.ev |= EV.STRIKE | EV.PUTT;
    return;
  }
  const carry = CARRY[b.lie] * (b.trees ? 0.6 : 1) * (0.5 + 0.5 * q), wild = (1 - q) ** 1.3;
  // which way this shot misses is the hole's and the stroke's, so the same drive always gets the same shot
  const way = hash32(`${h.seed}:${run.strokes}`) / 4294967296;
  let to, ctrl, approach = dPin <= carry;
  if (approach) {
    const err = wild * (8 + 0.22 * dPin) + 0.012 * dPin, a = way * TAU;
    to = [pin[0] + Math.cos(a) * err, pin[1] + Math.sin(a) * err]; ctrl = [(b.x + to[0]) / 2, (b.z + to[1]) / 2];
  } else {
    // straight at the pin, or bent along the hole: the better the leg, the more it follows the route round the trees
    let ib = 0, best = 1e9;
    h.route.forEach((p, i) => { const d = Math.hypot(p[0] - b.x, p[1] - b.z); if (d < best) { best = d; ib = i; } });
    // it is played for the fairway: the furthest mown point of the route in reach, short of the full carry if need be
    const mown = p => { const g = surfAt(h, p[0], p[1]); return g === S.FAIRWAY || g === S.GREEN || g === S.TEE; };
    let it = Math.min(h.route.length - 1, ib + Math.round(carry / 2));
    for (let j = it; j > ib + Math.round(carry / 4); j--) if (mown(h.route[j])) { it = j; break; }
    const on = h.route[it], mid = h.route[(ib + it) >> 1], shape = q ** 1.4;
    const dx = on[0] - b.x, dz = on[1] - b.z, d = Math.hypot(dx, dz) || 1, off = wild * 0.16 * carry * (way < 0.5 ? -1 : 1);
    // a miss is pulled back toward the fairway, the more tries the better the leg was
    for (const k of q >= 0.75 ? [1, 0.6, 0.3, 0] : q >= 0.4 ? [1, 0.6] : [1]) { to = [on[0] - dz / d * off * k, on[1] + dx / d * off * k]; if (mown(to)) break; }
    ctrl = [(b.x + to[0]) / 2 + shape * (mid[0] - (b.x + on[0]) / 2), (b.z + to[1]) / 2 + shape * (mid[1] - (b.z + on[1]) / 2)];
  }
  to = [clamp(to[0], h.x0 + 20, h.x1 - 20), clamp(to[1], h.z0 + 20, h.z1 - 20)];
  let dist = Math.hypot(to[0] - b.x, to[1] - b.z), f = { from, ctrl, to, peak: clamp(dist * 0.17, 2, 38), t: 0 };
  // a tree in the way stops it there: the ball is over a crown only while it is higher than the tree. A ball already
  // among the trees is punched out under them, which is what its shorter carry pays for
  const y0 = heightAt(h, b.x, b.z), y1 = heightAt(h, to[0], to[1]), N = 28;
  let stop = 0;
  for (let i = 3; i <= N && !stop && !b.trees; i++) {
    const [x, z, up] = flightAt(f, i / N), over = lerp(y0, y1, i / N) + up - heightAt(h, x, z);
    nearTrees(h, x, z, t => { if (!stop && over < t[4] && Math.hypot(x - t[0], z - t[1]) < t[3]) stop = i; });
  }
  if (stop) { const [x, z] = flightAt(f, (stop - 0.6) / N); f = { ...f, to: [x, z], ctrl: bez(from, ctrl, to, (stop - 0.6) / N / 2), peak: f.peak * 0.5 }; approach = false; dist = Math.hypot(x - b.x, z - b.z); }
  // in the water: a stroke, and dropped on the bank it last flew over
  let pen = 0;
  if (surfAt(h, f.to[0], f.to[1]) === S.WATER) {
    pen = 1; run.strokes++; f.wet = [...f.to];
    for (let i = N - 1; i >= 0; i--) { const [x, z] = flightAt(f, i / N); if (surfAt(h, x, z) !== S.WATER) { f.drop = [x, z]; break; } }
    f.drop ||= from;
  }
  const rest = f.drop || f.to;
  // never left against a trunk, where the cart could not get at it
  nearTrees(h, rest[0], rest[1], t => { const dx = rest[0] - t[0], dz = rest[1] - t[1], d = Math.hypot(dx, dz), R = t[2] + 2.4; if (d < R) { rest[0] = t[0] + (d ? dx / d : 1) * R; rest[1] = t[1] + (d ? dz / d : 0) * R; } });
  const s = surfAt(h, rest[0], rest[1]);
  f.holed = approach && !pen && Math.hypot(rest[0] - pin[0], rest[1] - pin[1]) < 0.7;
  if (f.holed) f.to = [...pin];
  f.lie = pen ? S.ROUGH : s === S.PATH || s === S.RAMP || s === S.TEE ? S.FAIRWAY : s;
  f.trees = false;
  nearTrees(h, rest[0], rest[1], t => { if (Math.hypot(rest[0] - t[0], rest[1] - t[1]) < t[3]) f.trees = true; });
  f.dur = 0.5 + dist / 75;
  run.flight = f;
  run.last = { q, dist, pen, tree: !!stop, lie: f.lie, trees: f.trees };
  run.ev |= EV.STRIKE;
  // the next leg starts now: the cart is on its way while the ball is in the air
  Object.assign(b, { x: rest[0], z: rest[1], lie: f.lie, trees: f.trees });
  if (!f.holed) aim(run);
}

/** One step of the hole with the thumb at `steer`. run.ev gathers EV bits until whoever draws it clears them. */
export function advance(run, steer) {
  if (run.over) return;
  const c = run.cart, b = run.ball;
  c.ev = 0;
  step(run.hole, c, steer, run.field);
  run.ev |= c.ev;
  run.tick++;
  if (run.flight) {
    const f = run.flight;
    f.t += DT;
    if (f.t < f.dur) return;
    run.flight = null;
    if (f.holed) { run.over = true; run.ev |= EV.HOLED; return; }
    run.ev |= EV.REST;
  }
  if (!c.sunk && Math.hypot(c.x - b.x, c.z - b.z) < T.reach && c.y - heightAt(run.hole, b.x, b.z) < 3.5) strike(run);
  if (run.strokes >= 15 && !run.flight) { run.over = true; run.ev |= EV.HOLED; }
}

/** A driver for the tests and for tuning: it steers down the field to the ball, round the trees, with a steady hand. */
export function botSteer(run) {
  const c = run.cart, h = run.hole, b = run.ball, near = Math.hypot(b.x - c.x, b.z - c.z) < 16;
  const want = near ? Math.atan2(b.x - c.x, b.z - c.z) : wayFrom(h, run.field, c.x + Math.sin(c.th) * 3, c.z + Math.cos(c.th) * 3, c.th, 9);
  let d = want - c.th;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  let dodge = 0;
  for (const reach of [5, 11]) nearTrees(h, c.x + Math.sin(c.th) * reach, c.z + Math.cos(c.th) * reach, t => {
    const dx = t[0] - c.x, dz = t[1] - c.z, ahead = dx * Math.sin(c.th) + dz * Math.cos(c.th), side = dz * Math.sin(c.th) - dx * Math.cos(c.th);
    if (ahead > 0 && ahead < 16 && Math.abs(side) < t[2] + 1.8) dodge = side > 0 ? -0.8 : 0.8;
  });
  // held against something: full lock one way for a second, then the other
  run.slowFor = speedOf(c) < 4 && !c.sunk ? (run.slowFor || 0) + 1 : 0;
  if (run.slowFor > 90) { run.freeUntil = run.tick + 130; run.freeWay = -(run.freeWay || 1); run.slowFor = 0; }
  run.bot = run.tick < run.freeUntil ? run.freeWay : lerp(run.bot || 0, clamp(-d * 1.3 + dodge, -1, 1), 0.12);
  return run.bot;
}
