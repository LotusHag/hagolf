// Cart Racer's courses: a fixed set of 18-hole courses, each hole grown from a seed by its own generator (nothing of
// Dale's Daily's designs). A hole starts as a route (legs and doglegs, smoothed), and everything is laid against it: the
// fairway, a cart path that swaps sides and wiggles, water where it tempts a short cut (a pond inside the dogleg, a
// stream across the fairway, a lake by the green), bunkers, deep rough, ramps that jump the water, trees. Every shape is
// a list of capsules [ax, az, bx, bz, r] (a disc when a = b), so the same lists are rasterised here (what the cart and
// the ball stand on, a cell a metre) and painted by game.js. Plan coordinates are metres, x and z; the tee is at the
// origin and the hole plays towards -z. Pure: no DOM, so the tests build every hole in Node.
// Changing anything that moves a hole means a new GEN: bests are kept per course and GEN (tests pin the fingerprints).
export const GEN = 1;
export const HOLES = 18;
export const SURF = { ROUGH: 0, FAIRWAY: 1, GREEN: 2, SAND: 3, WATER: 4, PATH: 5, TEE: 6, DEEP: 7, RAMP: 8 };
export const COURSES = [
  { id: "larch", name: "Larch Hollow", place: "woods" },
  { id: "dunmarrow", name: "Dunmarrow Links", place: "links" },
  { id: "copper", name: "Copper Mesa", place: "desert" },
  { id: "coconut", name: "Coconut Bay", place: "palms" },
  { id: "eagle", name: "Eagle's Pass", place: "mountain" },
  { id: "mere", name: "Mere End", place: "fens" },
];
export const courseKey = c => `${c.id}.${GEN}`;
export const PLACE_NAME = { woods: "The woods", links: "The links", desert: "The desert", palms: "The palms", mountain: "The mountain", fens: "The fens" };

// amp: the land's rise and fall (m); roll: its swells; bump: the moguls; trees: how much of the rough is wooded;
// pond, stream, lake: the chance of each; sand and deep: how many; kinds: what stands in the rough [trunk r, crown r, height].
// What sets a course apart: bend (how hard its holes turn; the woods wind through the trees, and sim.js gives them roots),
// dunes (big humps anywhere; the links throw the cart about), cross (bunkers across the fairway, each with a ramp to
// clear it; the desert), rivers (more streams across the hole; the palms), fall (the land's drop a metre toward the pin;
// the mountain is always downhill). The fens are the water.
const PLACES = {
  woods: { bend: 1.7, amp: 5, roll: 1, bump: 0.55, trees: 0.64, pond: 0.45, stream: 0.3, lake: 0.2, sand: 3, deep: 4, kinds: [[0.45, 2.6, 11], [0.4, 2.1, 8]] },
  links: { dunes: 9, amp: 3.5, roll: 2.1, bump: 1.1, trees: 0.16, pond: 0.15, stream: 0.5, lake: 0.1, sand: 6, deep: 7, kinds: [[1.3, 1.5, 1.5], [1.1, 1.3, 1.3]] },
  desert: { cross: 5, amp: 4, roll: 0.9, bump: 0.5, trees: 0.2, pond: 0.25, stream: 0.1, lake: 0.15, sand: 14, deep: 2, kinds: [[0.5, 0.9, 5], [1.6, 1.7, 1.6]] },
  palms: { rivers: 2, amp: 3, roll: 0.8, bump: 0.5, trees: 0.34, pond: 0.6, stream: 0.5, lake: 0.6, sand: 4, deep: 3, kinds: [[0.4, 2.4, 9], [1.1, 1.3, 1.4]] },
  mountain: { fall: 0.07, amp: 6, roll: 1.4, bump: 0.8, trees: 0.4, pond: 0.3, stream: 0.6, lake: 0.15, sand: 2, deep: 4, kinds: [[0.45, 2.4, 10], [1.7, 1.8, 1.8]] },
  fens: { amp: 1.2, roll: 0.5, bump: 0.4, trees: 0.16, pond: 0.8, stream: 1, lake: 0.8, sand: 2, deep: 5, kinds: [[0.4, 1.5, 13], [1, 1.2, 1.8]] },
};

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; }
const rng = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// value noise on a lattice, 0..1
const noise = seed => (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + seed | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const segDist = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const inPrims = (prims, x, z, pad = 0) => prims.some(p => segDist(x, z, p[0], p[1], p[2], p[3]) < p[4] + pad);

// corners cut n times, the ends kept
function chaikin(pts, n) {
  for (; n > 0; n--) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; out.push([lerp(ax, bx, 0.25), lerp(az, bz, 0.25)], [lerp(ax, bx, 0.75), lerp(az, bz, 0.75)]); }
    out.push(pts.at(-1)); pts = out;
  }
  return pts;
}
function resample(pts, step) {
  const out = [pts[0]]; let need = step;
  for (let i = 1; i < pts.length; i++) {
    let [ax, az] = pts[i - 1]; const [bx, bz] = pts[i]; let d = Math.hypot(bx - ax, bz - az);
    while (d >= need) { const t = need / d; ax = lerp(ax, bx, t); az = lerp(az, bz, t); out.push([ax, az]); d -= need; need = step; }
    need -= d;
  }
  return out;
}
const chain = (pts, r) => pts.slice(1).map((b, i) => [pts[i][0], pts[i][1], b[0], b[1], r]);
// a pond's outline: a disc with a few smaller ones leaning on it
function blob(rnd, x, z, r, n) {
  const out = [[x, z, x, z, r]];
  for (let k = 0; k < n; k++) { const a = rnd() * TAU, d = r * (0.45 + rnd() * 0.2), q = r * (0.55 + rnd() * 0.2); out.push([x + Math.cos(a) * d, z + Math.sin(a) * d, x + Math.cos(a) * d, z + Math.sin(a) * d, q]); }
  return out;
}

const parsOf = new Map();
/** A course's pars: four 3s, ten 4s and four 5s, never two 3s or two 5s in a row. */
export function pars(course) {
  if (!parsOf.has(course.id)) {
    const rnd = rng(hash32(`${course.id}.${GEN}.pars`));
    for (;;) {
      const p = [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5];
      for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
      if (!p.some((v, i) => i && v !== 4 && v === p[i - 1])) { parsOf.set(course.id, p); break; }
    }
  }
  return parsOf.get(course.id);
}
const holeSeed = (course, k) => hash32(`${course.id}.${GEN}.${k}`);

/** Hole k's par, its route from the tee to the pin (a point every 2 m) and its length: cheap, for the course's card. */
export function plan(course, k) {
  const par = pars(course)[k], rnd = rng(holeSeed(course, k));
  const len = par === 3 ? 130 + rnd() * 65 : par === 4 ? 300 + rnd() * 120 : 450 + rnd() * 90;
  const bendy = PLACES[course.place].bend || 1, turn = () => (rnd() < 0.5 ? -1 : 1) * Math.min(1.25, (0.3 + rnd() * 0.6) * bendy);
  const legs = par === 3 ? [[1, (rnd() - 0.5) * 0.3 * bendy]] : par === 4 ? (f => [[f, 0], [1 - f, turn()]])(0.45 + rnd() * 0.2)
    : ((f, g, t) => [[f, 0], [g, t], [1 - f - g, rnd() < 0.6 ? -t * (0.5 + rnd() * 0.6) : t * 0.5]])(0.3 + rnd() * 0.1, 0.3 + rnd() * 0.1, turn());
  let a = (rnd() - 0.5) * 0.2, x = 0, z = 0;
  const pts = [[0, 0]];
  for (const [f, t] of legs) { a += t; x += Math.sin(a) * len * f; z -= Math.cos(a) * len * f; pts.push([x, z]); }
  if (par === 3) pts.splice(1, 0, [x / 2 + (rnd() - 0.5) * 24, z / 2]);
  const route = resample(chaikin(pts, 3), 2);
  return { par, route, len: Math.round((route.length - 1) * 2) };
}
/** A course's card: each hole's par and metres. */
export const card = course => Array.from({ length: HOLES }, (_, k) => { const p = plan(course, k); return { par: p.par, len: p.len }; });

// each shape's cells take its surface, a later shape over an earlier one
function raster(shapes, x0, z0, W, D) {
  const surf = new Uint8Array(W * D);
  for (const { s, prims } of shapes) for (const [ax, az, bx, bz, r] of prims) {
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - r - x0)), i1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r - x0));
    const j0 = Math.max(0, Math.floor(Math.min(az, bz) - r - z0)), j1 = Math.min(D - 1, Math.ceil(Math.max(az, bz) + r - z0));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (segDist(x0 + i + 0.5, z0 + j + 0.5, ax, az, bx, bz) <= r) surf[j * W + i] = s;
  }
  return surf;
}
// for every height vertex within pad of a shape: fn(index, signed distance to the shape's edge, the capsule)
function stamp(prims, pad, g, fn) {
  for (const p of prims) {
    const [ax, az, bx, bz, r] = p, R = r + pad;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - g.x0) / 2)), i1 = Math.min(g.nx - 1, Math.ceil((Math.max(ax, bx) + R - g.x0) / 2));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - g.z0) / 2)), j1 = Math.min(g.nz - 1, Math.ceil((Math.max(az, bz) + R - g.z0) / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = segDist(g.x0 + i * 2, g.z0 + j * 2, ax, az, bx, bz) - r; if (d < pad) fn(j * g.nx + i, d, p); }
  }
}

const built = new Map();
/** Hole k of a course, whole: what it is made of, what lies where, how high the ground is, what stands on it. */
export function buildHole(course, k) {
  const key = `${course.id}:${k}`;
  if (!built.has(key)) {
    if (built.size > 3) built.delete(built.keys().next().value);
    let h = null;
    // a hole whose water cuts the green off from the tee is laid again with less water
    for (let attempt = 0; !h && attempt < 8; attempt++) h = tryHole(course, k, attempt);
    if (!h) throw new Error(`Cart Racer: ${course.id} hole ${k + 1} could not be laid`);
    built.set(key, h);
  }
  return built.get(key);
}

function tryHole(course, k, attempt) {
  const P = PLACES[course.place], { par, route, len } = plan(course, k), seed = holeSeed(course, k);
  const rnd = rng(seed ^ Math.imul(attempt + 1, 0x9e3779b1)), wet = Math.max(0, 1 - attempt * 0.3);
  const n = route.length, tee = route[0], pin = route[n - 1], greenR = 13 + rnd() * 3;
  // the route run on behind the tee (where the cart starts) and past the pin (where the path goes round the green)
  const BACK = 62, dir = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const t0 = dir(route[0], route[3]), tn = dir(route[n - 4], pin), ext = [];
  for (let s = BACK; s > 0; s -= 2) ext.push([tee[0] - t0[0] * s, tee[1] - t0[1] * s]);
  const i0 = ext.length;
  ext.push(...route);
  for (let s = 2; s <= greenR + 14; s += 2) ext.push([pin[0] + tn[0] * s, pin[1] + tn[1] * s]);
  const E = ext.length, tan = i => dir(ext[clamp(i - 2, 0, E - 1)], ext[clamp(i + 2, 0, E - 1)]), nrm = i => { const [tx, tz] = tan(i); return [tz, -tx]; };
  const sOf = i => (i - i0) * 2, iOf = s => clamp(Math.round(s / 2) + i0, 0, E - 1);
  const at = (s, lat = 0) => { const i = iOf(s), [nx, nz] = nrm(i); return [ext[i][0] + nx * lat, ext[i][1] + nz * lat]; };
  const offRoute = (x, z) => { let best = 1e9; for (let i = 0; i < E; i += 2) best = Math.min(best, Math.hypot(x - ext[i][0], z - ext[i][1])); return best; };

  // the fairway: from fs to the green, as wide as hw(s) either side
  const wb = 12 + rnd() * 4, ph = rnd() * TAU, fs = par === 3 ? len - 40 : 46 + rnd() * 14, fe = len - greenR * 0.5;
  const hw = s => wb * (0.85 + 0.22 * Math.sin(s / 37 + ph));
  const fairway = [];
  for (let s = fs; s <= fe; s += 3) { const [x, z] = at(s); fairway.push([x, z, x, z, hw(s)]); }
  const green = [[pin[0], pin[1], pin[0], pin[1], greenR], ...blob(rnd, pin[0], pin[1], greenR, 2).slice(1)];
  const teeBox = [[tee[0] - t0[0] * 3, tee[1] - t0[1] * 3, tee[0] + t0[0] * 5, tee[1] + t0[1] * 5, 4]];

  // the cart path: beside the fairway, crossing it where its side flips, wiggling, round the green to behind it
  const side0 = rnd() < 0.5 ? 1 : -1, flips = [];
  if (par > 3 && rnd() < 0.75) flips.push(len * (0.3 + rnd() * 0.2));
  if (par === 5 && rnd() < 0.6) flips.push(len * (0.6 + rnd() * 0.15));
  const sideAt = s => flips.reduce((v, f) => v * (1 - 2 * smooth(f - 24, f + 24, s)), side0);
  const ph2 = rnd() * TAU, wig = 3.5 + rnd() * 2.5;
  const offAt = s => { const g = smooth(len - greenR - 30, len - greenR, s); return sideAt(s) * lerp(s < fs - 10 ? 9 : hw(s) + 8, greenR + 7, g) + wig * Math.sin(s / 19 + ph2) * (1 - g); };
  let pathPts = [];
  for (let i = 0; i < E; i += 3) { const o = offAt(sOf(i)), [nx, nz] = nrm(i), x = ext[i][0] + nx * o, z = ext[i][1] + nz * o; if (offRoute(x, z) > Math.abs(o) * 0.8 - 1) pathPts.push([x, z]); }
  pathPts = chaikin(pathPts, 2);
  const path = chain(pathPts, 3.1), start = { x: pathPts[0][0], z: pathPts[0][1], th: Math.atan2(pathPts[2][0] - pathPts[0][0], pathPts[2][1] - pathPts[0][1]) };

  // water, where it tempts: a pond inside the sharpest bend, a stream across the line of play, a lake by the green
  const waters = [], ramps = [], keepOff = p => Math.hypot(p[0] - tee[0], p[1] - tee[1]) > p[4] + 10 && Math.hypot(p[0] - start.x, p[1] - start.z) > p[4] + 9 && Math.hypot(p[0] - pin[0], p[1] - pin[1]) > p[4] + greenR + 1;
  const addWater = prims => { prims = prims.filter(p => keepOff(p) && keepOff([p[2], p[3], 0, 0, p[4]])); if (prims.length) waters.push({ prims }); return prims.length > 0; };
  let track = [];
  if (par > 3) {
    let ic = 0, bend = 0;
    for (let i = i0 + 30; i < i0 + n - 30; i++) { const a = tan(i - 15), b = tan(i + 15), c = a[0] * b[1] - a[1] * b[0]; if (Math.abs(c) > Math.abs(bend)) { bend = c; ic = i; } }
    if (Math.abs(bend) > 0.2 && rnd() < P.pond * wet) {
      // the inside of the bend is where the far leg leans to
      const R = 7.5 + rnd() * 2, [nx, nz] = nrm(ic), a = tan(ic - 15), b = tan(ic + 15), inside = (b[0] - a[0]) * nx + (b[1] - a[1]) * nz > 0 ? 1 : -1;
      const lat = inside * (hw(sOf(ic)) + R + 5 + rnd() * 4), cx = ext[ic][0] + nx * lat, cz = ext[ic][1] + nz * lat;
      if (addWater(blob(rnd, cx, cz, R, 2))) { const d = dir(ext[ic - 45], ext[ic + 45]); ramps.push({ x: cx - d[0] * (R * 1.2 + 14), z: cz - d[1] * (R * 1.2 + 14), dx: d[0], dz: d[1], l: 11, w: 7, h: 2.2 }); }
    } else if (Math.abs(bend) > 0.25 && rnd() < 0.8) {
      // no pond there: a dirt track cuts the corner instead, straight through the rough, narrow and unsmoothed
      const [nx, nz] = nrm(ic), a = tan(ic - 15), b = tan(ic + 15), inside = (b[0] - a[0]) * nx + (b[1] - a[1]) * nz > 0 ? 1 : -1, reach = 60 + rnd() * 25;
      track = [at(sOf(ic) - reach, inside * (hw(sOf(ic) - reach) + 4)), at(sOf(ic) + reach, inside * (hw(sOf(ic) + reach) + 4))];
    }
  }
  const streams = (P.stream * wet >= 1 && par === 5 ? 2 : rnd() < P.stream * wet ? 1 : 0) + (par > 3 ? Math.round((P.rivers || 0) * wet) : 0);
  for (let q = 0; q < streams; q++) {
    const sc = len * (streams > 1 ? 0.24 + q * 0.44 / (streams - 1) + rnd() * 0.06 : 0.38 + rnd() * 0.3);
    if (sc < 55 || sc > len - greenR - 35) continue;
    const i = iOf(sc), [nx, nz] = nrm(i), [tx, tz] = tan(i), r = 3.6 + rnd(), f = rnd() * TAU, reach = 55 + rnd() * 25, pts = [];
    for (let u = -reach; u <= reach; u += 10) { const w = 6 * Math.sin(u / 17 + f); pts.push([ext[i][0] + nx * u + tx * w, ext[i][1] + nz * u + tz * w]); }
    if (!addWater(chain(pts, r))) continue;
    // its ramp: along the line of play, the lip three metres short of the bank, on the first line across that keeps
    // clear of the path's bridge
    lines: for (const lat of [0, 9, -9, 17, -17]) {
      const ox = ext[i][0] + nx * lat, oz = ext[i][1] + nz * lat;
      for (let u = -40; u < 10; u += 0.5) {
        if (!inPrims(waters.at(-1).prims, ox + tx * u, oz + tz * u)) continue;
        const ramp = { x: ox + tx * (u - 14), z: oz + tz * (u - 14), dx: tx, dz: tz, l: 11, w: 7, h: 2.2 };
        if (inPrims(path, ramp.x, ramp.z, 6) || inPrims(path, ox + tx * (u - 3), oz + tz * (u - 3), 6) || inPrims(path, ox + tx * (u + 12), oz + tz * (u + 12), 6)) break;
        ramps.push(ramp);
        break lines;
      }
    }
  }
  if (rnd() < P.lake * wet) {
    const R = 12 + rnd() * 6, s = -Math.sign(sideAt(len)) || 1, [nx, nz] = nrm(i0 + n - 1);
    addWater(blob(rnd, pin[0] + nx * s * (greenR + R + 3), pin[1] + nz * s * (greenR + R + 3), R, 3));
  }
  const water = waters.flatMap(w => w.prims);

  // sand beside the fairway and round the green; deep rough further out
  const sand = [], deep = [];
  for (let q = Math.round(P.sand * (0.6 + rnd() * 0.6)); q > 0; q--) {
    const r = 4 + rnd() * 2.5 + (course.place === "desert" && rnd() < 0.4 ? 6 : 0);
    if (par > 3 && rnd() < 0.55) { const s = lerp(fs + 30, fe - 30, rnd()), [x, z] = at(s, (rnd() < 0.5 ? -1 : 1) * (hw(s) + r * 0.6)); sand.push(...blob(rnd, x, z, r, 2)); }
    else { const a = rnd() * TAU, d = greenR + r * 0.5 + 1.5; sand.push(...blob(rnd, pin[0] + Math.cos(a) * d, pin[1] + Math.sin(a) * d, Math.min(r, 6), 1)); }
  }
  // bunkers right across the line of play, each with a ramp set before it to clear it
  if (par > 3) for (let q = 0, n = Math.round((P.cross || 0) * (0.7 + rnd() * 0.5)); q < n; q++) {
    const s = lerp(fs + 34, fe - 46, (q + 0.2 + rnd() * 0.6) / n), i = iOf(s), lat = (rnd() - 0.5) * hw(s) * 1.5, r = 4.5 + rnd() * 2.5, [x, z] = at(s, lat), [tx, tz] = tan(i);
    sand.push(...blob(rnd, x, z, r, 2));
    ramps.push({ x: x - tx * (r * 1.7 + 12), z: z - tz * (r * 1.7 + 12), dx: tx, dz: tz, l: 9, w: 6, h: 1.6 });
  }
  for (let q = P.deep; q > 0; q--) { const s = lerp(20, len - 20, rnd()), [x, z] = at(s, (rnd() < 0.5 ? -1 : 1) * (hw(s) + 14 + rnd() * 22)); deep.push(...blob(rnd, x, z, 7 + rnd() * 5, 3)); }

  // a kicker or two on the fairway, for the air
  if (par > 3) for (let q = 1 + (rnd() < 0.5 ? 1 : 0); q > 0; q--) { const s = lerp(fs + 20, fe - 50, rnd()), i = iOf(s), [x, z] = at(s, (rnd() - 0.5) * hw(s) * 1.2), [tx, tz] = tan(i); ramps.push({ x, z, dx: tx, dz: tz, l: 9, w: 6, h: 1.6 }); }

  // the path over water is a bridge: wider, and its ground held above the water
  const wetSeg = path.map(p => inPrims(water, p[0], p[1], 1) || inPrims(water, p[2], p[3], 1) || inPrims(water, (p[0] + p[2]) / 2, (p[1] + p[3]) / 2, 1));
  const bridge = path.filter((p, i) => wetSeg[i] || wetSeg[i - 1] || wetSeg[i + 1]).map(p => [p[0], p[1], p[2], p[3], 5.5]);
  // the track is dropped where it would run through water, sand or the green
  const trackPrims = track.length ? chain(resample(track, 4), 1.8) : [], blocked = [...water, ...sand, ...green];
  const dirt = trackPrims.some(p => inPrims(blocked, p[0], p[1], 3)) ? [] : trackPrims;

  // the box everything lies in, and what lies where, a cell a metre
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of [...ext, ...pathPts]) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const M = 56; x0 = Math.floor((x0 - M) / 4) * 4; z0 = Math.floor((z0 - M) / 4) * 4; x1 = Math.ceil((x1 + M) / 4) * 4; z1 = Math.ceil((z1 + M) / 4) * 4;
  const W = x1 - x0, D = z1 - z0, S = SURF;
  const shapes = [{ s: S.DEEP, prims: deep }, { s: S.FAIRWAY, prims: fairway }, { s: S.SAND, prims: sand }, { s: S.WATER, prims: water }, { s: S.GREEN, prims: green }, { s: S.TEE, prims: teeBox }, { s: S.PATH, prims: path }, { s: S.PATH, prims: bridge }, { s: S.PATH, prims: dirt }];
  let surf = raster(shapes, x0, z0, W, D);
  const sAt = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= W || j >= D ? S.ROUGH : surf[j * W + i]; };

  // a ramp stays if it stands on grass and what it throws the cart over is clear: no water, or water it can carry
  const soft = s => s === S.ROUGH || s === S.FAIRWAY || s === S.DEEP;
  const flies = r => {
    for (let u = 0; u <= r.l; u += 2) for (const v of [-r.w / 2, 0, r.w / 2]) if (!soft(sAt(r.x + r.dx * u - r.dz * v, r.z + r.dz * u + r.dx * v))) return false;
    let first = -1, last = -1;
    for (let u = 1; u <= 44; u++) if (sAt(r.x + r.dx * (r.l + u), r.z + r.dz * (r.l + u)) === S.WATER) { if (first < 0) first = u; last = u; }
    return first < 0 || (first <= 9 && last <= 20);
  };
  const kept = ramps.filter(flies);
  const rampPrims = kept.map(r => [r.x, r.z, r.x + r.dx * r.l, r.z + r.dz * r.l, r.w / 2]);
  shapes.push({ s: S.RAMP, prims: rampPrims });
  surf = raster(shapes, x0, z0, W, D);

  // the pin, the tee and the cart's start must be on one piece of land
  const cs = 3, cx = Math.ceil(W / cs), cz = Math.ceil(D / cs), seen = new Uint8Array(cx * cz), cellOf = (x, z) => Math.floor((z - z0) / cs) * cx + Math.floor((x - x0) / cs);
  const queue = [cellOf(pin[0], pin[1])]; seen[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q], i = c % cx, j = (c - i) / cx;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, o = b * cx + a; if (a >= 0 && b >= 0 && a < cx && b < cz && !seen[o] && sAt(x0 + (a + 0.5) * cs, z0 + (b + 0.5) * cs) !== S.WATER) { seen[o] = 1; queue.push(o); } }
  }
  if (!seen[cellOf(tee[0], tee[1])] || !seen[cellOf(start.x, start.z)]) return null;

  // the ground: the land's rise, its swells and its moguls; smooth under the path, the green and the tee, cut down to
  // each water's level with a bank, held up under a bridge, and run out to nothing at the box's edge
  const g = { x0, z0, nx: W / 2 + 1, nz: D / 2 + 1 }, N = g.nx * g.nz, hts = new Float32Array(N);
  const n1 = noise(seed), n2 = noise(seed + 1), n3 = noise(seed + 2), n4 = noise(seed + 3), n5 = noise(seed + 4);
  const land = (x, z) => (P.fall || 0) * Math.hypot(x - pin[0], z - pin[1]) + P.amp * (n1(x / 150, z / 150) * 1.4 + n5(x / 70, z / 70) * 0.6 - 1) + P.roll * 2.6 * (n2(x / 34, z / 34) - 0.5);
  for (const w of waters) w.level = Math.min(...w.prims.flatMap(p => [land(p[0], p[1]), land(p[2], p[3])])) - 0.5;
  const dPath = new Float32Array(N).fill(1e9), sdW = new Float32Array(N).fill(1e9), lvl = new Float32Array(N), held = new Uint8Array(N);
  stamp(path, 8, g, (o, d) => { if (d < dPath[o]) dPath[o] = d; });
  for (const w of waters) stamp(w.prims, 8, g, (o, d) => { if (d < sdW[o]) { sdW[o] = d; lvl[o] = w.level; } });
  stamp(bridge, 3, g, o => { held[o] = 1; });
  const humps = [];
  for (let q = Math.round((P.dunes || 0) * (0.7 + rnd() * 0.6) * (par - 2) / 2); q > 0; q--) { const sd = lerp(40, len - greenR - 30, rnd()), [x, z] = at(sd, (rnd() - 0.5) * hw(sd) * 3.2); if (!inPrims(water, x, z, 14) && Math.hypot(x - tee[0], z - tee[1]) > 30) humps.push([x, z, 7 + rnd() * 5, 1.1 + rnd() * 1.1]); }
  for (let q = 2 + Math.floor(rnd() * 3); q > 0; q--) { const p = pathPts[Math.floor(lerp(14, pathPts.length - 8, rnd()))]; if (p && !inPrims(water, p[0], p[1], 9)) humps.push([p[0], p[1]]); }
  for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) {
    const o = j * g.nx + i, x = x0 + i * 2, z = z0 + j * 2;
    const gW = 1 - smooth(greenR, greenR + 9, Math.hypot(x - pin[0], z - pin[1])), tW = 1 - smooth(6, 14, Math.hypot(x - tee[0], z - tee[1]));
    const flat = Math.max(1 - smooth(0.5, 6, dPath[o]), gW, tW), mog = 0.35 + 0.65 * smooth(0.45, 0.62, n3(x / 55, z / 55));
    let h = lerp(land(x, z), land(pin[0], pin[1]) + (land(x, z) - land(pin[0], pin[1])) * 0.35, gW) + P.bump * 3.2 * (n4(x / 8.5, z / 8.5) - 0.5) * mog * (1 - flat);
    if (sdW[o] < 8) { h = lerp(h, lvl[o] + clamp(sdW[o] * 0.3, -1.3, 2.4), 1 - smooth(1, 8, sdW[o])); if (held[o]) h = Math.max(h, lvl[o] + 0.5); }
    for (const [hx, hz, hr = 5, hh = 0.8] of humps) { const d = Math.hypot(x - hx, z - hz); if (d < hr) h += hh * (1 - (d / hr) ** 2) ** 2; }
    hts[o] = h * smooth(0, 30, Math.min(x - x0, x1 - x, z - z0, z1 - z));
  }

  // what stands in the rough: a wall of it round the box, and woods where the noise says, clear of everything played on
  const trees = [], lanes = kept.map(r => [r.x, r.z, r.x + r.dx * (r.l + 40), r.z + r.dz * (r.l + 40), 7]);
  const clear = (x, z) => { if (sAt(x, z) !== S.ROUGH) return false; for (let a = 0; a < 8; a++) if (sAt(x + Math.cos(a * TAU / 8) * 4, z + Math.sin(a * TAU / 8) * 4) !== S.ROUGH) return false; return true; };
  for (let z = z0 + 5; z < z1 - 5; z += 6.5) for (let x = x0 + 5; x < x1 - 5; x += 6.5) {
    const tx = x + (rnd() - 0.5) * 5, tz = z + (rnd() - 0.5) * 5, pick = rnd(), size = 0.8 + rnd() * 0.45, edge = Math.min(tx - x0, x1 - tx, tz - z0, z1 - tz);
    if (!(edge < 18 ? pick < 0.85 : n3(tx / 48 + 9, tz / 48) < P.trees)) continue;
    if (!clear(tx, tz) || offRoute(tx, tz) < 12 || Math.hypot(tx - start.x, tz - start.z) < 14 || inPrims(lanes, tx, tz) || inPrims(path, tx, tz, 3.5) || inPrims(dirt, tx, tz, 2.2)) continue;
    const kind = edge < 18 ? 0 : rnd() < 0.72 ? 0 : 1, [r, cr, th] = P.kinds[kind];
    trees.push([tx, tz, r * size, cr * size, th * size, kind]);
  }
  const TC = 12, tnx = Math.ceil(W / TC), tnz = Math.ceil(D / TC), cells = Array.from({ length: tnx * tnz }, () => []);
  trees.forEach((t, i) => cells[Math.floor((t[1] - z0) / TC) * tnx + Math.floor((t[0] - x0) / TC)].push(i));

  return { course: course.id, place: course.place, k, par, len, seed, route, tee, pin, greenR, start, x0, z0, x1, z1, W, D, surf, nx: g.nx, nz: g.nz, hts,
    shapes, waters, bridge, ramps: kept, humps, trees, tgrid: { cs: TC, nx: tnx, nz: tnz, cells } };
}

/** A number that changes when anything a hole plays on changes: the tests pin one per hole, so a changed generator means a new GEN. */
export function fingerprint(h) {
  let f = hash32(`${h.par}:${h.len}:${h.W}:${h.D}:${h.trees.length}`);
  for (let i = 0; i < h.surf.length; i++) f = Math.imul(f ^ h.surf[i], 16777619);
  for (let i = 0; i < h.hts.length; i += 7) f = Math.imul(f ^ Math.round(h.hts[i] * 4), 16777619);
  return f >>> 0;
}
