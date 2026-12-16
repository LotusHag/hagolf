// Dale's Daily, drawn: a hole in three.js as a cartoon under a broadcast HUD, the swing meter and the ball's shape, the
// green read by its height and the field's shots in the air. The engine decides everything; this draws it and turns two
// taps and a shape into [club, aim, power] (and spin, from the second engine on, and height where the engine takes it). One renderer lives for the app's life and its canvas moves into whichever
// screen shows a hole. Needs window.THREE loaded first.
import * as E from "./engine.js";
import { dateWords, scoreWord } from "./words.js";
import * as F from "./feel.js";
import { haptic, hapticSuccess } from "../native.js";

const THREE = window.THREE;
const SURF = ["off", "rough", "fairway", "tee", "green", "sand", "water", "sea", "fringe", "path"];
const LIE = { rough: "Rough", fairway: "Fairway", tee: "Tee", green: "Green", sand: "Bunker", water: "Water", sea: "The sea", fringe: "Fringe", path: "Cart path" };
// a cart path's surface by place (engine 6): pale concrete in the sun, tarmac in the park
const PATH_LOOK = { desert: "#d8cdb5", palms: "#cdc6b2", park: "#8e8b84" };
const pathColour = h => PATH_LOOK[h.env.id] || "#a9a497";
const OFF_NAME = { floor: "Woods floor", heather: "Heather", hardpan: "Hardpan", marram: "Marram", snow: "Snow", jungle: "Jungle", mulch: "Mulch", scree: "Scree", reeds: "Reeds", "out of bounds": "Out of bounds" };
const lieName = s => s === E.OFF ? OFF_NAME[hole.lies[E.OFF].name] || "Rough" : s === E.SAND && dressOf(hole).sand || LIE[SURF[s]] || "Rough";
const CLUB = ["Driver", "Iron", "Wedge", "Putter"];
// the scene's own palette: the hole wears the woods, whatever the app's theme
const YOU = "#f5c84c", DALE = "#ff9a5c", FRIEND = "#7fd3ff";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const m1 = mm => (mm / 1000).toFixed(mm < 10000 ? 1 : 0);
// two CSS colours mixed in sRGB, t of the second
const mixCss = (a, b, t) => { const p = srgb(a), q = srgb(b), ch = k => Math.round((p[k] + (q[k] - p[k]) * t) * 255); return `rgb(${ch("r")},${ch("g")},${ch("b")})`; };

// ------------------------------------------------------------ painting the ground (2D, in mm, y up)

const polyOn = (g, pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
// the same shape with its corners rounded off by r (mm)
const roundedOn = (g, pts, r) => {
  const n = pts.length / 2, P = k => [pts[((k % n) + n) % n * 2], pts[((k % n) + n) % n * 2 + 1]];
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const [ax, ay] = P(k - 1), [bx, by] = P(k), [cx, cy] = P(k + 1), d1 = Math.hypot(bx - ax, by - ay) || 1, d2 = Math.hypot(cx - bx, cy - by) || 1, rr = Math.min(r, d1 / 2, d2 / 2);
    const sx = bx + (ax - bx) / d1 * rr, sy = by + (ay - by) / d1 * rr, ex = bx + (cx - bx) / d2 * rr, ey = by + (cy - by) / d2 * rr;
    if (k === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
    g.quadraticCurveTo(bx, by, ex, ey);
  }
  g.closePath();
};
// mown lanes in the place's stripe colour along the line of play, bending with it, every other lane of w mm; the line
// runs on past the tee and the pin so the lanes cover the fairway's ends
function lanes(g, colour, w, alpha) {
  const pts = line.map(([x, y]) => [x * 1000, y * 1000]), n = pts.length, ux = pts[1][0] - pts[0][0], uy = pts[1][1] - pts[0][1], vx = pts[n - 1][0] - pts[n - 2][0], vy = pts[n - 1][1] - pts[n - 2][1];
  pts.unshift([pts[0][0] - ux * 30, pts[0][1] - uy * 30]); pts.push([pts.at(-1)[0] + vx * 30, pts.at(-1)[1] + vy * 30]);
  g.save(); g.globalAlpha = alpha; g.strokeStyle = colour; g.lineWidth = w; g.lineJoin = "round";
  for (let k = -8; k <= 8; k += 2) {
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = pts[Math.max(0, i - 1)], [qx, qy] = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(qx - px, qy - py) || 1;
      g[i ? "lineTo" : "moveTo"](x + (qy - py) / d * k * w, y - (qx - px) / d * k * w);
    });
    g.stroke();
  }
  g.restore();
}
// a tee mown in squares, turned to the line it plays down
function checker(g, l, alpha) {
  const s = 2500, [x0, y0] = line[0], [x1, y1] = line[Math.min(5, line.length - 1)], R = Math.hypot(l.bb[2] - l.bb[0], l.bb[3] - l.bb[1]);
  g.save(); g.translate((l.bb[0] + l.bb[2]) / 2, (l.bb[1] + l.bb[3]) / 2); g.rotate(-Math.atan2(x1 - x0, y1 - y0));
  g.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let i = -Math.ceil(R / s); i * s < R; i++) for (let j = -Math.ceil(R / s); j * s < R; j++) if ((i + j) & 1) g.fillRect(i * s, j * s, s, s);
  g.restore();
}
// ------------------------------------------------------------ water as the eye sees it
// The engine's water is boxes and ovals: a stream a long thin box that ends where its design put it, a lake a few boxes
// laid over each other. The eye gets it softer: the hole's water rasterised on a half-metre grid, blurred and cut at the
// half, so every corner rounds off over about three metres and overlapping boxes join into one shore, while each
// straight bank stays where the engine has it (the ball plays the engine's water: the look moves it only at a corner,
// by about a metre). A stream runs on from both ends through the off ground, never over rough, fairway, sand or green
// and never into the sea, until the hole's margin or the first ground that is not off, and ends there in a round tip,
// its surface following the ground. waterLook returns { loops: [{ pts: [[x, y]...] m, hole: bool, level }], runs:
// [{ outline: [[x, y]...], rows: [[half width, x, y]...], w, level }] }
const WCELL = 0.5, WBLUR = 5, WOVER = 8;   // m a cell; the blur's radius in cells; m a run also goes into the mask
let waterL = null;
const ptIn = (pts, px, py) => { let hit = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) hit = !hit; } return hit; };
function waterLook(h) {
  const ws = h.layers.filter(l => l.s === E.WATER);
  if (!ws.length) return { loops: [], runs: [] };
  const surf = (x, y) => seaAt(x, y) ? E.SEA : E.surfaceIn(h.layers, h.bounds, Math.round(x * 1000), Math.round(y * 1000));
  const bm = h.bounds.map(v => v / 1000), polys = ws.map(l => { const p = []; for (let i = 0; i < l.pts.length; i += 2) p.push([l.pts[i] / 1000, l.pts[i + 1] / 1000]); return { pts: p, bb: l.bb.map(v => v / 1000), level: E.heightAt(h, l.pts[0], l.pts[1]) / 1000 }; });
  // a stream: a box at least four times as long as wide and no wider than 14 m; its runs from both ends
  const runs = [];
  for (const p of polys) {
    if (p.pts.length !== 4) continue;
    const e = [0, 1].map(k => Math.hypot(p.pts[k + 1][0] - p.pts[k][0], p.pts[k + 1][1] - p.pts[k][1])), long = e[0] >= e[1] ? 0 : 1, L = e[long], Wd = e[1 - long];
    if (L < 4 * Wd || Wd > 14) continue;
    const w = Wd / 2, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const ends = long === 0 ? [mid(p.pts[3], p.pts[0]), mid(p.pts[1], p.pts[2])] : [mid(p.pts[0], p.pts[1]), mid(p.pts[2], p.pts[3])];
    for (const [a, b] of [[ends[0], ends[1]], [ends[1], ends[0]]]) {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, nx = -uy, ny = ux;
      // march 1 m at a time past the end b: the middle and both banks must lie on off ground (or past the hole's bounds)
      let n = 0;
      const limit = (x, y) => x > bm[0] - 40 && x < bm[2] + 40 && y > bm[1] - 40 && y < bm[3] + 40;
      const okAt = (x, y) => { const s = surf(x, y); return s === E.OFF || s === E.LOST; };
      while (n < 400) {
        const x = b[0] + ux * (n + 1), y = b[1] + uy * (n + 1);
        if (!limit(x, y) || ![0, w + 1.5, -w - 1.5].every(k => okAt(x + nx * k, y + ny * k))) break;
        n++;
      }
      if (n < 6) continue;
      // rows from a metre inside the box to the end of the run, the last w metres rounding to a tip
      const rows = [];
      for (let t = -1; t <= n; t += 1) { const k = t > n - w ? Math.sqrt(Math.max(0, 1 - ((t - (n - w)) / w) ** 2)) : 1; rows.push([w * k, b[0] + ux * t, b[1] + uy * t]); }
      rows.push([0, b[0] + ux * n, b[1] + uy * n]);
      const outline = [...rows.map(([hw, x, y]) => [x + nx * hw, y + ny * hw]), ...rows.slice().reverse().map(([hw, x, y]) => [x - nx * hw, y - ny * hw])];
      runs.push({ outline, rows, w, level: p.level, u: [ux, uy], from: b, n });
    }
  }
  // the mask: every pond and stream, and the first metres of each run, on the grid
  const bb = polys.reduce((b, p) => [Math.min(b[0], p.bb[0]), Math.min(b[1], p.bb[1]), Math.max(b[2], p.bb[2]), Math.max(b[3], p.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const pad = (WBLUR + 2) * WCELL + WOVER, x0 = bb[0] - pad, y0 = bb[1] - pad, nx = Math.ceil((bb[2] - bb[0] + 2 * pad) / WCELL) + 1, ny = Math.ceil((bb[3] - bb[1] + 2 * pad) / WCELL) + 1;
  const m = new Float64Array(nx * ny);
  const stamp = pts => {
    const b = pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
    for (let j = Math.max(0, Math.floor((b[1] - y0) / WCELL)); j <= Math.min(ny - 1, Math.ceil((b[3] - y0) / WCELL)); j++) for (let i = Math.max(0, Math.floor((b[0] - x0) / WCELL)); i <= Math.min(nx - 1, Math.ceil((b[2] - x0) / WCELL)); i++) if (ptIn(pts, x0 + i * WCELL, y0 + j * WCELL)) m[j * nx + i] = 1;
  };
  for (const p of polys) stamp(p.pts);
  for (const r of runs) { const k = Math.min(r.n, WOVER), [ux, uy] = r.u, [nx_, ny_] = [-uy, ux], [bx, by] = r.from; stamp([[bx + nx_ * r.w - ux, by + ny_ * r.w - uy], [bx + nx_ * r.w + ux * k, by + ny_ * r.w + uy * k], [bx - nx_ * r.w + ux * k, by - ny_ * r.w + uy * k], [bx - nx_ * r.w - ux, by - ny_ * r.w - uy]]); }
  blur(m, nx, ny, WBLUR); blur(m, nx, ny, WBLUR);
  // the shore at the half, by marching squares, its pieces joined end to end into loops
  const segs = [], key = (x, y) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const at = (i, j) => m[j * nx + i], cut = (a, b) => (0.5 - a) / (b - a);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], xs = [i, i + 1, i + 1, i], ys = [j, j, j + 1, j + 1], hits = [];
    for (let e = 0; e < 4; e++) {
      const a = c[e], b = c[(e + 1) % 4];
      if ((a < 0.5) === (b < 0.5)) continue;
      const u = cut(a, b), n = (e + 1) % 4;
      hits.push([x0 + (xs[e] + (xs[n] - xs[e]) * u) * WCELL, y0 + (ys[e] + (ys[n] - ys[e]) * u) * WCELL]);
    }
    // a saddle (four crossings) is joined by the middle's value, so the two shores never cross
    if (hits.length === 4 && ((c[0] + c[1] + c[2] + c[3]) / 4 >= 0.5) !== (c[0] >= 0.5)) hits.push(hits.shift());
    for (let q = 0; q + 1 < hits.length; q += 2) segs.push([hits[q], hits[q + 1]]);
  }
  const ends = new Map(), add = (k, s) => { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(s); };
  segs.forEach((sg, n) => { add(key(...sg[0]), n); add(key(...sg[1]), n); });
  const used = new Uint8Array(segs.length), loops = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    const pts = [segs[n][0], segs[n][1]]; used[n] = 1;
    for (let guard = 0; guard < segs.length; guard++) {
      const k = key(...pts.at(-1)), next = (ends.get(k) || []).find(q => !used[q]);
      if (next === undefined) break;
      used[next] = 1;
      const sg = segs[next], p = key(...sg[0]) === k ? sg[1] : sg[0];
      if (key(...p) === key(...pts[0])) break;
      pts.push(p);
    }
    if (pts.length >= 6) loops.push({ pts });
  }
  // the shores wander a little (under a metre, over ten to thirty metres), as a dug bank does once the reeds take it:
  // one smooth field over the hole moves every point of every loop, so no shore crosses itself
  const sd = E.hash32(h.key, h.no, 0x73686f72) % 1000 / 1000 * TAU, wander = (x, y) => {
    const a = Math.sin(x / 7.3 + y / 11.1 + sd) + Math.sin(x / 13.7 - y / 5.9 + sd * 2), b = Math.cos(x / 9.1 - y / 12.3 + sd * 3) + Math.sin(y / 8.3 + x / 15.1 + sd);
    return [a * 0.4, b * 0.4];
  };
  for (const l of loops) l.pts = l.pts.map(([x, y]) => { const [dx, dy] = wander(x, y); return [x + dx, y + dy]; });
  for (const r of runs) {
    const [ux, uy] = r.u, nx_ = -uy, ny_ = ux;
    r.rows = r.rows.map(([hw, x, y], j) => [hw <= 0 ? 0 : Math.max(0.6, hw + (j === 0 || j === r.rows.length - 2 ? 0 : wander(x, y)[0] * 0.6)), x, y]);
    r.outline = [...r.rows.map(([hw, x, y]) => [x + nx_ * hw, y + ny_ * hw]), ...r.rows.slice().reverse().map(([hw, x, y]) => [x - nx_ * hw, y - ny_ * hw])];
  }
  // a loop inside another is the shore of an island; each loop lies at the level of the engine's water nearest it
  for (const l of loops) {
    l.hole = loops.some(o => o !== l && ptIn(o.pts, ...l.pts[0]));
    const [px, py] = l.pts[0], near = polys.reduce((b, p) => { const d = Math.hypot(px - (p.bb[0] + p.bb[2]) / 2, py - (p.bb[1] + p.bb[3]) / 2); return d < b[0] ? [d, p] : b; }, [Infinity, null])[1];
    l.level = near ? near.level : 0;
  }
  return { loops, runs };
}
// the water filled on the ground's paint: each shore's loop (an island's cut out), and each run; then the banks
function paintWater(g, c, D) {
  if (!waterL) return;
  const path = pts => { g.moveTo(pts[0][0] * 1000, pts[0][1] * 1000); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * 1000, pts[i][1] * 1000); g.closePath(); };
  g.fillStyle = D.water?.[0] || c.water; g.beginPath();
  for (const l of waterL.loops) path(l.pts);
  for (const r of waterL.runs) path(r.outline);
  g.fill("evenodd");
  g.strokeStyle = D.water?.[1] || "rgba(240,230,190,.9)"; g.lineWidth = 900; g.lineJoin = "round"; g.beginPath();
  for (const l of waterL.loops) path(l.pts);
  for (const r of waterL.runs) path(r.outline);
  g.stroke();
}

// a place's mires on the off ground (boggy sedge, not water), from the hole: [x, y, rx, ry, turn] in mm, for the paint and the reeds round them
function pools(h) {
  const P = dressOf(h).pools, out = [];
  if (!P) return out;
  const r = E.prng(E.hash32(h.key, h.no, 0x706f6f6c)), b = h.bounds, off = (x, y) => E.surfaceIn(h.layers, h.bounds, x, y) === E.OFF;
  for (let i = 0; i < 300 && out.length < P[0]; i++) {
    const x = b[0] + r() % (b[2] - b[0]), y = b[1] + r() % (b[3] - b[1]), rx = 6000 + r() % 12000, ry = 4000 + r() % 6000, a = (r() % 314) / 100;
    if ([[0, 0], [rx, 0], [-rx, 0], [0, rx], [0, -rx]].every(([dx, dy]) => off(x + dx, y + dy))) out.push([x, y, rx, ry, a]);
  }
  return out;
}
// the sea's run on a coast hole: its shapes end square at the pieces' ends, so from their last rows the coast runs on
// along those rows' line, out past the hole's edge, and the land ends there (the engine's ground there is lost or out
// of bounds either way, so the eye and the rules agree)
function coast(h) {
  const seas = h.layers.filter(l => l.s === E.SEA);
  if (!seas.length) return null;
  const bm = h.bounds.map(v => v / 1000), side = Math.sign(seas.reduce((t, l) => t + l.bb[0] + l.bb[2], 0)) || -1, edge = side > 0 ? bm[2] : bm[0];
  const yTop = Math.max(...seas.map(l => l.bb[3])) / 1000, yBot = Math.min(...seas.map(l => l.bb[1])) / 1000;
  const inSea = (x, y) => E.surfaceIn(seas, null, Math.round(clamp(x, -89.5, 89.5) * 1000), Math.round(clamp(y, yBot + 0.5, yTop - 0.5) * 1000)) === E.SEA;
  // the coast on an end row: the sea's last point towards the land
  const at = y => { let x = edge; for (let u = edge; side * u >= side * (side > 0 ? bm[0] : bm[2]); u -= side * 0.25) if (inSea(u, y)) x = u; return x; };
  const xTop = at(yTop - 0.5), xBot = at(yBot + 0.5);
  return { seas, side, edge, yTop, yBot, xTop, xBot, seaAt: (x, y) => y > bm[3] ? side * x > side * xTop : y < bm[1] ? side * x > side * xBot : inSea(x, y) };
}
function paintGround(g, h, hts = null) {
  const c = h.env.colours, b = h.bounds, r = E.prng(E.hash32(h.day, 77)), poly = pts => polyOn(g, pts), D = dressOf(h), mow = D.mow;
  // a fairway's outer edge, without the seams where its pieces meet: each side kept where either side of it is not fairway
  const rim = p => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, mx = (p[i] + p[j]) / 2, my = (p[i + 1] + p[j + 1]) / 2, d = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) || 1, nx = (p[j + 1] - p[i + 1]) / d * 1500, ny = (p[i] - p[j]) / d * 1500;
      if ([1, -1].some(k => E.surfaceIn(h.layers, h.bounds, Math.round(mx + nx * k), Math.round(my + ny * k)) !== E.FAIRWAY)) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[j], p[j + 1]); }
    }
  };
  g.fillStyle = c.off; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
  for (let i = 0; i < 2600; i++) {
    const x = b[0] + r() % (b[2] - b[0]), y = b[1] + r() % (b[3] - b[1]), k = r() % 3;
    g.fillStyle = k === 0 ? "rgba(0,0,0,.10)" : k === 1 ? "rgba(255,240,180,.08)" : c.speck;
    g.beginPath(); g.ellipse(x, y, 600 + r() % 1800, 400 + r() % 1000, (r() % 314) / 100, 0, 7); g.fill();
  }
  // the place's patches on its off ground: sand blowouts, snow, peat, leaf litter
  if (D.patches) {
    const [n, colour, size] = D.patches; g.fillStyle = colour;
    for (let i = 0, k = 0; i < n * 4 && k < n; i++) {
      const x = b[0] + r() % (b[2] - b[0]), y = b[1] + r() % (b[3] - b[1]);
      if (E.surfaceIn(h.layers, h.bounds, x, y) !== E.OFF) continue;
      k++; g.beginPath(); g.ellipse(x, y, size * (500 + r() % 600), size * (250 + r() % 300), (r() % 314) / 100, 0, 7); g.fill();
    }
  }
  // each mire three lobes of dark wet sedge, ringed by its reed bed and mottled in its middle: ground, never water, so
  // nothing in it shines or reads blue (the engine plays it as the off ground round it)
  for (const [x, y, rx, ry, a] of pools(h)) {
    const lobes = (k, colour) => { g.fillStyle = colour; g.beginPath(); for (const [u, v, s] of [[0, 0, 1], [0.5, 0.25, 0.6], [-0.45, -0.3, 0.7]]) { const ox = u * rx * Math.cos(a) - v * ry * Math.sin(a), oy = u * rx * Math.sin(a) + v * ry * Math.cos(a); g.moveTo(x + ox + rx * s * k * Math.cos(a), y + oy + rx * s * k * Math.sin(a));
 g.ellipse(x + ox, y + oy, rx * s * k, ry * s * k, a, 0, 7); } g.fill(); };
    lobes(1.3, D.pools[3]); lobes(1, D.pools[1]); lobes(0.5, "rgba(36,46,20,.2)");
  }

  const fringed = h.layers.some(l => l.s === E.FRINGE);
  for (const l of [...h.layers].reverse()) {
    const nm = SURF[l.s];
    // the water is painted softer below, from waterLook
    if (nm === "water") continue;
    // from engine 6 the fringe is a layer of its own, painted in place of this collar
    if ((nm === "green" && !fringed) || nm === "tee") { g.strokeStyle = c.fairway; g.lineWidth = 2600; g.lineJoin = "round"; poly(l.pts); g.stroke(); }
    // under the sea the ground drops away as a cliff: rock, with a band of it along the top
    if (nm === "sea") { g.fillStyle = g.strokeStyle = c.rock; g.lineWidth = 4500; g.lineJoin = "round"; poly(l.pts); g.fill(); g.stroke(); continue; }
    // a tee is mown between the fairway and the green, its corners rounded off
    g.fillStyle = nm === "tee" ? mixCss(c.fairway, c.green, 0.35) : nm === "fringe" ? mixCss(c.fairway, c.green, 0.55) : nm === "path" ? pathColour(h) : c[nm] || c.fairway;
    if (nm === "tee") roundedOn(g, l.pts, 2200); else poly(l.pts);
    g.fill();
    g.save(); poly(l.pts); g.clip();
    if (mow && nm === "fairway") {
      lanes(g, c.stripe, mow[0] * 1000, mow[1]);
      g.strokeStyle = `rgba(20,60,10,${mow[1] * 0.25})`; g.lineWidth = 1600; g.lineCap = "round"; rim(l.pts); g.stroke();
    }
    if (mow && nm === "tee") checker(g, l, mow[1] * 0.12);
    if (nm === "rough") for (let i = 0; i < 500; i++) {
      const x = l.bb[0] + r() % (l.bb[2] - l.bb[0] + 1), y = l.bb[1] + r() % (l.bb[3] - l.bb[1] + 1);
      g.fillStyle = i % 2 ? "rgba(0,40,0,.08)" : "rgba(255,255,200,.05)"; g.beginPath(); g.arc(x, y, 500 + r() % 1500, 0, 7); g.fill();
    }
    if (nm === "sand") {
      g.strokeStyle = "rgba(120,90,40,.18)"; g.lineWidth = 120;
      for (let y = l.bb[1]; y < l.bb[3]; y += 700) { g.beginPath(); g.moveTo(l.bb[0], y); g.bezierCurveTo(l.bb[0] + 4000, y + 500, l.bb[2] - 4000, y - 500, l.bb[2], y); g.stroke(); }
    }
    g.restore();
    if (nm === "sand") { g.strokeStyle = "rgba(90,70,30,.35)"; g.lineWidth = 450; poly(l.pts); g.stroke(); }
    if (nm === "path") { g.strokeStyle = "rgba(60,55,45,.3)"; g.lineWidth = 180; poly(l.pts); g.stroke(); }
  }
  paintWater(g, c, D);
  // past the sea's last rows the coast runs on to the hole's edge: rock, banded along its top like the sea's own
  const C = coast(h);
  if (C) for (const [xc, y0, y1] of [[C.xTop, C.yTop, b[3] / 1000], [C.xBot, b[1] / 1000, C.yBot]]) {
    const x0 = C.side > 0 ? xc : b[0] / 1000, x1 = C.side > 0 ? b[2] / 1000 : xc;
    g.fillStyle = g.strokeStyle = c.rock; g.lineWidth = 4500;
    g.fillRect(x0 * 1000, y0 * 1000, (x1 - x0) * 1000, (y1 - y0) * 1000);
    g.beginPath(); g.moveTo(xc * 1000, y0 * 1000); g.lineTo(xc * 1000, y1 * 1000); g.stroke();
  }
  // light on every slope from the hole's sun (behind the tee), so a rise towards the player is lit and the far side of a
  // roll falls into shade, and the map reads the ground too: one pixel for each vertex of the plane it is painted on
  // (its heights, sampled once), drawn stretched and smoothed, so the light runs across a slope with no tiles
  if (hts) {
    const { nx, ny, cw, ch, y: Y } = hts, sc = document.createElement("canvas"); sc.width = nx; sc.height = ny;
    const img = sc.getContext("2d").createImageData(nx, ny), at = (i, j) => Y[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)];
    // the sun's way across the ground, east and north; with it overhead, from the south
    const sl = Math.hypot(SUN.x, SUN.z), lx = sl > 0.05 ? SUN.x / sl : 0, ly = sl > 0.05 ? -SUN.z / sl : -1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      // rows run from the north edge down: j + 1 is a step south
      const fx = (at(i + 1, j) - at(i - 1, j)) / (2 * cw), fy = (at(i, j - 1) - at(i, j + 1)) / (2 * ch);
      const lit = -(fx * lx + fy * ly) * 4.5;
      img.data.set(lit > 0 ? [255, 250, 215, Math.min(0.2, lit * 0.5) * 255] : [20, 30, 10, Math.min(0.26, -lit * 0.6) * 255], (j * nx + i) * 4);
    }
    sc.getContext("2d").putImageData(img, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    g.drawImage(sc, -hts.px * 0.5, -hts.py * 0.5, nx * hts.px, ny * hts.py); g.restore();
  }
}
// ------------------------------------------------------------ reading the green: grass with a metre grid over it, each
// piece of a line coloured by the fall under it, and flecks that drift downhill

// the green's height in mm at a point in mm: the ground, and on the first engine's greens the even tilt it adds on top
// (a pull of a down the green is a fall of a / roll per mm)
function greenHeight(h) {
  const a = h.slope?.a, g = h.engine?.roll || 2800;
  if (!a || (!a[0] && !a[1])) return (x, y) => E.heightAt(h, x, y);
  return (x, y) => E.heightAt(h, x, y) - (a[0] * x + a[1] * y) / g;
}
const FLAT = 10;
const oklchOf = css => { const m = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(css || ""); return m ? m.slice(1, 4).map(Number) : [0.79, 0.16, 140]; };
const CELLMM = 250;
// samples the green's height every 25 cm: what the tint, the lines and the putting readout read
// a box blur of radius r over a grid, rows then columns, in place
function blur(z, nx, ny, r) {
  const row = new Float64Array(Math.max(nx, ny));
  for (const [n, m, ix] of [[nx, ny, (i, j) => j * nx + i], [ny, nx, (i, j) => i * nx + j]]) for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) row[i] = z[ix(i, j)];
    for (let i = 0; i < n; i++) { let s = 0; for (let d = -r; d <= r; d++) s += row[clamp(i + d, 0, n - 1)]; z[ix(i, j)] = s / (2 * r + 1); }
  }
}
function readGreen(h) {
  const Hf = greenHeight(h), greens = h.layers.filter(l => l.s === E.GREEN);
  if (!greens.length) return null;
  const bb = greens.reduce((b, l) => [Math.min(b[0], l.bb[0]), Math.min(b[1], l.bb[1]), Math.max(b[2], l.bb[2]), Math.max(b[3], l.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const x0 = bb[0] - CELLMM, y0 = bb[1] - CELLMM, nx = Math.ceil((bb[2] - bb[0]) / CELLMM) + 3, ny = Math.ceil((bb[3] - bb[1]) / CELLMM) + 3;
  const z = new Float64Array(nx * ny), on = new Uint8Array(nx * ny);
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * CELLMM, y = y0 + j * CELLMM, k = j * nx + i;
    z[k] = Hf(x, y);
    if (greens.some(l => E.surfaceIn([l], null, x, y) === E.GREEN)) { on[k] = 1; lo = Math.min(lo, z[k]); hi = Math.max(hi, z[k]); }
  }
  // smoothed over about a metre: the ground comes in whole millimetres, which reads as steps at 25 cm
  blur(z, nx, ny, 2); blur(z, nx, ny, 2);
  const relief = hi - lo;
  // the light by slope reads the ground smoothed over about three metres more: the slope of the smallest waves comes out
  // as a mottle that hides the break, while their height still shows in the shade and the lines
  const zs = z.slice(); blur(zs, nx, ny, 3); blur(zs, nx, ny, 3);
  // the fall a cell turns fully lit or dark at: the green's steepest quarter, never under 0.4%
  const at = (i, j) => z[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)], atS = (i, j) => zs[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)], fall = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (on[j * nx + i]) fall.push(Math.hypot(atS(i + 1, j) - atS(i - 1, j), atS(i, j + 1) - atS(i, j - 1)) / (2 * CELLMM));
  fall.sort((a, b) => a - b);
  return { Hf, greens, x0, y0, nx, ny, z, on, at, atS, lo, hi, relief, full: Math.max(0.004, fall[Math.floor(fall.length * 0.75)] || 0) };
}
// OKLCH to sRGB bytes (clipped), for the green's surface: Björn Ottosson's OKLab through LMS to linear sRGB, then the gamma
function oklchBytes(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return lin.map(v => { const u = clamp(v, 0, 1); return Math.round((u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055) * 255); });
}
// the metre grid over the green, a quarter-metre piece at a time, each piece filed by how steeply the green falls where
// it lies: [near flat, a fall of 1.2% or more, 2.5% or more, 4% or more], each a flat list of segments in mm; a piece
// is kept where its middle lies on the green
const GRID_STEPS = [0.012, 0.025, 0.04];
function gridLines(r) {
  const out = [[], [], [], []];
  if (!r) return out;
  const { x0, y0, nx, ny, atS, on } = r, x1 = x0 + (nx - 1) * CELLMM, y1 = y0 + (ny - 1) * CELLMM;
  const piece = (xa, ya, xb, yb) => {
    const i = Math.round(((xa + xb) / 2 - x0) / CELLMM), j = Math.round(((ya + yb) / 2 - y0) / CELLMM);
    if (i < 0 || j < 0 || i >= nx || j >= ny || !on[j * nx + i]) return;
    const f = Math.hypot(atS(i + 1, j) - atS(i - 1, j), atS(i, j + 1) - atS(i, j - 1)) / (2 * CELLMM);
    out[GRID_STEPS.filter(s => f >= s).length].push(xa, ya, xb, yb);
  };
  for (let x = Math.ceil(x0 / 1000) * 1000; x <= x1; x += 1000) for (let y = y0; y < y1; y += CELLMM) piece(x, y, x, y + CELLMM);
  for (let y = Math.ceil(y0 / 1000) * 1000; y <= y1; y += 1000) for (let x = x0; x < x1; x += CELLMM) piece(x, y, x + CELLMM, y);
  return out;
}
function paintRead(g, h, r) {
  if (!r) return;
  const { greens, x0, y0, nx, ny, z, lo, relief } = r;
  // the green stays grass: its own colour, a touch lighter where it is high and lit a little by its slope from the
  // north-west, no more than real light would do. The read itself is the metre grid drawn over it (gridLines) and
  // the drifting flecks
  const [L, C, Hh] = oklchOf(h.env.colours.green);
  const tc = document.createElement("canvas"); tc.width = nx; tc.height = ny;
  const tg = tc.getContext("2d"), img = tg.createImageData(nx, ny), { atS, full } = r;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, gx = (atS(i + 1, j) - atS(i - 1, j)) / (2 * CELLMM), gy = (atS(i, j + 1) - atS(i, j - 1)) / (2 * CELLMM);
    const lit = clamp((gy - gx) * 0.7071 / full, -1, 1), up = relief > FLAT ? (z[k] - lo) / relief * 2 - 1 : 0;
    const c = oklchBytes(L + 0.02 * up + 0.03 * lit, C, Hh);
    img.data[k * 4] = c[0]; img.data[k * 4 + 1] = c[1]; img.data[k * 4 + 2] = c[2]; img.data[k * 4 + 3] = 255;
  }
  tg.putImageData(img, 0, 0);
  g.save();
  g.beginPath(); for (const l of greens) { g.moveTo(l.pts[0], l.pts[1]); for (let i = 2; i < l.pts.length; i += 2) g.lineTo(l.pts[i], l.pts[i + 1]); g.closePath(); }
  g.clip();
  g.imageSmoothingEnabled = true;
  g.drawImage(tc, x0 - CELLMM / 2, y0 - CELLMM / 2, nx * CELLMM, ny * CELLMM);
  g.restore();
  // the green's edge, so the shading reads as the green and not as light on it
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 60;
  for (const l of greens) { polyOn(g, l.pts); g.stroke(); }
}

// ------------------------------------------------------------ the 3D world: metres, x east, y up, z = -north

const cv = document.createElement("canvas");
cv.className = "dh-cv";
cv.setAttribute("aria-label", "The hole in 3D, seen from behind the ball");
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
} catch { renderer = null; }
export const canDraw = () => !!renderer;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.2, 5000);
scene.fog = new THREE.Fog(0xffffff, 320, 1500);
let groundHole = null;
const G = (xm, ym) => groundHole ? E.heightAt(groundHole, Math.round(xm * 1000), Math.round(ym * 1000)) / 1000 : 0;
const W3 = (xm, ym, h = 0) => new THREE.Vector3(xm, h + G(xm, ym), -ym);
const A3 = (xm, ym, y) => new THREE.Vector3(xm, y, -ym);
const U3 = (x, y, z = 0) => W3(x / 1e6, y / 1e6, z / 1e6);
const pxCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const srgb = css => { pxCtx.fillStyle = "#000"; pxCtx.fillStyle = css; pxCtx.fillRect(0, 0, 1, 1); const d = pxCtx.getImageData(0, 0, 1, 1).data; return new THREE.Color(d[0] / 255, d[1] / 255, d[2] / 255); };
const lin = css => srgb(css).convertSRGBToLinear();
const canvasTex = (c, colour = true) => { const t = new THREE.CanvasTexture(c); if (colour) t.encoding = THREE.sRGBEncoding; if (renderer) t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
const YOU_L = lin(YOU);

const skyCanvas = document.createElement("canvas"); skyCanvas.width = 2048; skyCanvas.height = 512;
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.MeshBasicMaterial({ map: canvasTex(skyCanvas), side: THREE.BackSide, fog: false, depthWrite: false }));
sky.renderOrder = -1; scene.add(sky);
const SUN = new THREE.Vector3(), hemi = new THREE.HemisphereLight(0xdcecff, 0x5d6b3a, 0.5), sun = new THREE.DirectionalLight();
scene.add(hemi);
// the times of day, one for each hole from its key and never from the clock: the sky's top, middle and horizon, the
// clouds' shade and light, where the sun stands (x east, y up, z south: always behind a hole played north) and its colour
// and strength, and the hemisphere light's sky and ground
const TIMES = {
  morning: { sky: ["#5e9ade", "#b4d3ee", "#e9e8dc"], cloud: ["#dce6f0", "#ffffff"], sun: [0.8, 0.6, 0.45], light: 0xffe8c8, li: 0.66, hemi: [0xe8eefc, 0x5d6b3a] },
  midday: { sky: ["#3d86d6", "#8fc3ee", "#cfe3ea"], cloud: ["#d6e4f0", "#ffffff"], sun: [-0.55, 1, 0.45], light: 0xfff2dc, li: 0.62, hemi: [0xdcecff, 0x5d6b3a] },
  golden: { sky: ["#4f86cf", "#b5cde2", "#f1e0c4"], cloud: ["#eeded6", "#fff7ee"], sun: [-0.85, 0.5, 0.4], light: 0xffd2a0, li: 0.72, hemi: [0xf3dcc6, 0x6a5a3a] },
};
// lights the hole for its time of day and paints its sky, tinted towards the place's own; returns the horizon's colour,
// which the fog and the backdrop fade into
function daylight(h, D) {
  const names = D.times || Object.keys(TIMES), T = TIMES[names[E.hash32(h.key, h.no, 0x74696d65) % names.length]];
  const [n, tint, k] = D.sky, mix = (c, f) => tint ? new THREE.Color(c).lerp(new THREE.Color(tint), k * f).getStyle() : c;
  const hor = mix(T.sky[2], 1), g = skyCanvas.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256), r = E.prng(E.hash32(h.key, h.no, 0x636c64));
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(0.7, mix(T.sky[1], 0.5)); gr.addColorStop(1, hor);
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 256); g.fillStyle = hor; g.fillRect(0, 256, 2048, 256);
  for (let i = 0; i < n; i++) {
    const cx = r() % 2048, cy = 150 + r() % 85, w = 60 + r() % 120;
    for (let j = 0; j < 7; j++) {
      const x = cx + (j - 3) * w * 0.28, y = cy - Math.sin(j / 6 * Math.PI) * w * 0.22, rr = w * (0.18 + (r() % 100) / 700);
      g.fillStyle = T.cloud[0]; g.beginPath(); g.ellipse(x, y + rr * 0.25, rr, rr * 0.62, 0, 0, 7); g.fill();
      g.fillStyle = T.cloud[1]; g.beginPath(); g.ellipse(x, y, rr * 0.92, rr * 0.55, 0, 0, 7); g.fill();
    }
  }
  sky.material.map.needsUpdate = true;
  scene.fog.color.copy(lin(hor));
  SUN.set(...T.sun).normalize(); sun.color.setHex(T.light); sun.intensity = T.li;
  hemi.color.setHex(T.hemi[0]); hemi.groundColor.setHex(T.hemi[1]);
  return hor;
}

sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
function shadowOver(x, z, half) {
  sun.target.position.set(x, 0, z); sun.position.set(x + SUN.x * 300, SUN.y * 300, z + SUN.z * 300);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.near = 1; sc.far = 700; sc.updateProjectionMatrix();
}

const toonRamp = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: toonRamp, ...o });

// grass grain multiplied over the painted ground, so it holds up close to the camera
const grain = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "rgb(228,228,228)"; g.fillRect(0, 0, 256, 256);
  const r = E.prng(0x67726e);
  for (let i = 0; i < 5000; i++) {
    const x = r() % 256, y = r() % 256, v = 190 + r() % 66, l = 3 + r() % 6;
    g.strokeStyle = `rgba(${v},${v},${v},.7)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() % 3) - 1, y - l); g.stroke();
  }
  const t = canvasTex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
// the cup is a real hole: every ground layer throws away what lies inside it
const CUP_R = 0.1, CUP_D = 0.11, cupU = { cupC: { value: new THREE.Vector2(0, 1e6) }, cupR: { value: CUP_R } };
function cutCup(sh) {
  Object.assign(sh.uniforms, cupU);
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vCupW;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvCupW = (modelMatrix * vec4(transformed, 1.0)).xz;");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vCupW; uniform vec2 cupC; uniform float cupR;")
    .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (distance(vCupW, cupC) < cupR) discard;");
}
function groundMaterial(map, rx, ry) {
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = sh => {
    cutCup(sh);
    sh.uniforms.grain = { value: grain }; sh.uniforms.grep = { value: new THREE.Vector2(rx, ry) };
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D grain; uniform vec2 grep;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= texture2D(grain, vUv * grep).rgb * 1.13;");
  };
  return m;
}

const ripples = (() => {
  const n = 128, hgt = new Float32Array(n * n), r = E.prng(0x77617465);
  for (let k = 0; k < 40; k++) { const cx = r() % n, cy = r() % n, f = 0.15 + (r() % 100) / 300; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) hgt[y * n + x] += Math.sin(Math.hypot(x - cx, y - cy) * f) * 0.5; }
  const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = hgt[y * n + (x + 1) % n] - hgt[y * n + (x + n - 1) % n], dy = hgt[((y + 1) % n) * n + x] - hgt[((y + n - 1) % n) * n + x], i = (y * n + x) * 4;
    img.data[i] = 128 + clamp(dx * 40, -127, 127); img.data[i + 1] = 128 + clamp(dy * 40, -127, 127); img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = canvasTex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.08, 0.08); return t;
})();

// screen-space thick lines: each segment a quad widened in clip space, so the width is in pixels at any distance
const res = new THREE.Vector2(1, 1);
function fatMaterial(colour, width, opacity, depthTest = true) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(colour) }, opacity: { value: opacity }, width: { value: width }, res: { value: res } },
    vertexShader: `attribute vec3 pb; attribute vec2 sd; uniform vec2 res; uniform float width;
      void main() {
        vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0), b = projectionMatrix * modelViewMatrix * vec4(pb, 1.0);
        if (a.w < 0.05 || b.w < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 d = (b.xy / b.w - a.xy / a.w) * res; d = length(d) > 0.0001 ? normalize(d) : vec2(1.0, 0.0);
        vec4 c = sd.y < 0.5 ? a : b;
        c.xy += vec2(-d.y, d.x) * sd.x * width / res * c.w;
        gl_Position = c;
      }`,
    fragmentShader: `uniform vec3 color; uniform float opacity; void main() { gl_FragColor = vec4(color, opacity); }`,
    transparent: true, depthTest, depthWrite: false, side: THREE.DoubleSide,
  });
}
function fatGeometry(segs) {
  const n = segs.length / 6, P = new Float32Array(n * 12), Q = new Float32Array(n * 12), S = new Float32Array(n * 8), I = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) { P.set(segs.subarray(i * 6, i * 6 + 3), (i * 4 + k) * 3); Q.set(segs.subarray(i * 6 + 3, i * 6 + 6), (i * 4 + k) * 3); S[(i * 4 + k) * 2] = k & 1 ? 1 : -1; S[(i * 4 + k) * 2 + 1] = k >> 1; }
    const v = i * 4; I.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("pb", new THREE.BufferAttribute(Q, 3)); g.setAttribute("sd", new THREE.BufferAttribute(S, 2));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
const polySegs = (pts, out = []) => { for (let i = 1; i < pts.length; i++) out.push(pts[i - 1].x, pts[i - 1].y, pts[i - 1].z, pts[i].x, pts[i].y, pts[i].z); return out; };
function fatLine(segs, mat) { const m = new THREE.Mesh(fatGeometry(new Float32Array(segs)), mat); m.frustumCulled = false; m.renderOrder = 5; return m; }

const shared = g => (g.userData.shared = true, g);
// merge parts into one geometry, flat shaded (each face its own normal: the low-poly look under the toon ramp); a part
// given as [geometry, "#colour"] gets that colour as vertex colour
function merge(list) {
  const parts = list.map(x => Array.isArray(x) ? x : [x, null]).map(([g, c]) => [g.index ? g.toNonIndexed() : g, c]);
  const coloured = parts.some(([, c]) => c), n = parts.reduce((s, [p]) => s + p.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), col = coloured ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const [p, c] of parts) {
    const k = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3);
    if (col) { const cc = lin(c || "#ffffff"); for (let i = 0; i < k; i++) col.set([cc.r, cc.g, cc.b], (o + i) * 3); }
    o += k;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  if (col) g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
const low = list => shared(merge(list));
const TAU = Math.PI * 2;
// low-poly parts: an icosahedron blob (20 faces, 80 at detail 1), a few-sided cone and cylinder
const blob = (r, x, y, z, sy = 1, d = 0) => new THREE.IcosahedronGeometry(r, d).scale(1, sy, 1).translate(x, y, z);
const cone = (r, h, y, n = 7) => new THREE.ConeGeometry(r, h, n).translate(0, y, 0);
const cyl = (r0, r1, h, n = 6, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
// unit trees: crown spans y 0..1 and radius about 1, scaled per tree to the engine's radius and height; each place has
// its own, and a kind with no trunk is all crown; thin narrows the trunk. A crown with coloured parts keeps them, times
// the tree's leaf colour (a snowy spruce: green tiers and white caps, with a near-white leaf)
const GORSE = low([blob(0.72, 0, 0.42, 0, 0.75), blob(0.55, 0.48, 0.36, 0.12, 0.8), blob(0.52, -0.45, 0.34, -0.2, 0.8)]);
const BROOM = low([blob(0.68, 0, 0.45, 0, 0.8), blob(0.5, 0.42, 0.4, -0.18, 0.8), blob(0.46, -0.38, 0.38, 0.22, 0.8)]);
const PALM = low([blob(0.16, 0, 0.3, 0), ...[0, 1, 2, 3, 4, 5, 6].map(k => new THREE.ConeGeometry(0.16, 1, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2 - 0.35).translate(0.48, 0.18, 0).rotateY(k * TAU / 7))]);
const BIRCH = low([blob(0.55, 0, 0.38, 0, 1.3, 1), blob(0.42, 0.32, 0.62, 0.1), blob(0.4, -0.3, 0.7, -0.1)]);
const POPLAR = low([blob(0.62, 0, 0.5, 0, 1.62, 1)]);
const ROUND = low([blob(0.78, 0, 0.5, 0, 0.9, 1), blob(0.5, 0.5, 0.36, 0.2), blob(0.48, -0.5, 0.38, -0.2)]);
// a spruce of four open tiers (no bases, never seen from below); snowy, each tier carries a white cap
const tier = (r, h, y) => new THREE.ConeGeometry(r, h, 7, 1, true).translate(0, y, 0);
const tiers = (snow = null) => low([0, 1, 2, 3].flatMap(k => { const t = tier(1 - k * 0.22, 0.38, 0.2 + k * 0.22); return snow ? [[t, "#2c5a44"], [tier((1 - k * 0.22) * 0.55, 0.17, 0.31 + k * 0.22), snow]] : [t]; }));
const TREES = { woods: [
  { name: "oak", base: 0.3, weight: 40, trunk: "#7a5232", leaf: ["#3f9f3b", "#4cae42", "#2f8c39", "#5bb849"], geo: low([blob(0.62, 0, 0.42, 0, 1, 1), blob(0.5, 0.45, 0.32, 0.15), blob(0.5, -0.4, 0.36, -0.2), blob(0.46, 0.05, 0.62, 0.05)]) },
  { name: "pine", base: 0.14, weight: 32, trunk: "#6b4a2e", leaf: ["#2b7c47", "#236d3e", "#33894f"], geo: low([cone(1, 0.5, 0.25), cone(0.78, 0.45, 0.55), cone(0.52, 0.4, 0.8)]) },
  { name: "birch", base: 0.32, weight: 16, trunk: "#efeee6", thin: 0.55, leaf: ["#8cc63f", "#9fd04b", "#7dbb3a"], geo: BIRCH },
  { name: "poplar", base: 0.12, weight: 12, trunk: "#6e5236", leaf: ["#4a9a4a", "#3e8a45"], geo: POPLAR },
], cliffs: [
  { name: "gorse", base: 0, weight: 55, leaf: ["#4f7f33", "#5d8a37", "#46752f"], geo: GORSE },
  { name: "broom", base: 0, weight: 25, leaf: ["#c9b43c", "#d8c24a", "#b9a535"], geo: BROOM },
  { name: "boulder", base: 0, weight: 20, leaf: ["#8f8b80", "#a09a8c", "#7f7b72"], geo: shared(new THREE.DodecahedronGeometry(0.8, 0).scale(1, 0.62, 0.9).translate(0, 0.42, 0)) },
], desert: [
  { name: "saguaro", base: 0, weight: 55, leaf: ["#4f8a4a", "#5a9450", "#467f43"], geo: low([
    cyl(0.2, 0.22, 0.96, 7).translate(0, 0.48, 0), blob(0.2, 0, 0.96, 0, 0.3),
    cyl(0.13, 0.13, 0.4).rotateZ(Math.PI / 2).translate(0.32, 0.42, 0), cyl(0.13, 0.13, 0.36).translate(0.52, 0.6, 0),
    cyl(0.12, 0.12, 0.36).rotateZ(Math.PI / 2).translate(-0.3, 0.55, 0), cyl(0.12, 0.12, 0.26).translate(-0.48, 0.68, 0)]) },
  { name: "palm", base: 0.78, weight: 20, trunk: "#8a6a44", thin: 0.5, leaf: ["#5f9a3c", "#6aa443", "#558f36"], geo: PALM },
  { name: "creosote", base: 0, weight: 25, leaf: ["#7d8f45", "#8a9a4a", "#6f8240"], geo: low([blob(0.6, 0, 0.4, 0, 0.7), blob(0.45, 0.42, 0.32, 0.1, 0.7), blob(0.42, -0.4, 0.3, -0.16, 0.7)]) },
], links: [
  { name: "gorse", base: 0, weight: 70, leaf: ["#56763a", "#4c6c34", "#5f7f3e"], geo: GORSE },
  { name: "broom", base: 0, weight: 30, leaf: ["#d6bd45", "#c9b03c"], geo: BROOM },
], frost: [
  { name: "spruce", base: 0.1, weight: 75, trunk: "#4e3826", leaf: ["#ffffff", "#eef4ee", "#f6f8f2"], geo: tiers("#f2f6fa") },
  { name: "fir", base: 0.08, weight: 25, trunk: "#4e3826", leaf: ["#ffffff", "#f2f6f2"], geo: low([0, 1, 2].flatMap(k => [[tier(0.8 - k * 0.22, 0.5, 0.25 + k * 0.27), "#3d6e55"], [tier((0.8 - k * 0.22) * 0.8, 0.3, 0.38 + k * 0.27), "#f4f7fa"]])) },
], palms: [
  { name: "palm", base: 0.7, weight: 30, trunk: "#8f7350", thin: 0.8, leaf: ["#4f9a3a", "#5aa640", "#468c34"], geo: low([blob(0.2, 0, 0.3, 0),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => new THREE.ConeGeometry(0.26, 1.2, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2 - (k % 2 ? 0.15 : 0.55)).translate(0.56, k % 2 ? 0.42 : 0.22, 0).rotateY(k * TAU / 11))]) },
  { name: "broadleaf", base: 0.3, weight: 70,
 trunk: "#6b5a44", leaf: ["#2f7d3a", "#3a8a3f", "#2a6e35"], geo: low([blob(0.7, 0, 0.5, 0, 0.65, 1), blob(0.55, 0.55, 0.42, 0.2, 0.7), blob(0.5, -0.5, 0.45, -0.25, 0.7)]) },
], park: [
  { name: "oak", base: 0.3, weight: 50, trunk: "#6e4b2e", leaf: ["#3f8f3a", "#4c9c40", "#367f35"], geo: ROUND },
  { name: "beech", base: 0.3, weight: 8, trunk: "#6e5a48", leaf: ["#6e4a3e", "#63443a"], geo: ROUND },
  { name: "cedar", base: 0.2, weight: 22, trunk: "#5e432c", leaf: ["#2f6a4a", "#2a5f43"], geo: low([0, 1, 2, 3].map(k => cyl(1 - k * 0.2, 0.92 - k * 0.2, 0.14, 8).translate(0, 0.2 + k * 0.25, 0))) },
  { name: "cypress", base: 0.06, weight: 16, trunk: "#5e432c", leaf: ["#3a6e3f", "#336339"], geo: low([blob(0.55, 0, 0.5, 0, 0.9, 1)]) },
], alpine: [
  { name: "spruce", base: 0.1, weight: 65, trunk: "#5a3f2a", leaf: ["#2c5e43", "#285a3e", "#336a4a"], geo: tiers() },
  { name: "larch", base: 0.14, weight: 35, trunk: "#6a4a2e", leaf: ["#7f9e46", "#89a64c", "#779641"], geo: low([cone(0.9, 0.6, 0.3, 6), cone(0.62, 0.55, 0.7, 6)]) },
], fens: [
  { name: "willow", base: 0.22, weight: 70, trunk: "#6b5a44", leaf: ["#8fae55", "#9bb860", "#84a34d"], geo: low([blob(0.72, 0, 0.6, 0, 0.6, 1), cyl(0.95, 0.62, 0.55, 9, true).translate(0, 0.3, 0)]) },
  { name: "alder", base: 0.14, weight: 25, trunk: "#5e4a36", leaf: ["#3f7a44", "#46824a"], geo: POPLAR },
  { name: "birch", base: 0.32, weight: 10, trunk: "#efeee6", thin: 0.55, leaf: ["#9cc25a", "#8cb84e"], geo: BIRCH },
] };
const trunkGeo = low([cyl(0.6, 1, 1, 6, true).translate(0, 0.5, 0)]);
Object.values(TREES).flat().forEach(t => t.leafL = t.leaf.map(lin));
const dotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); return canvasTex(c); })();
const KEEP = new Set([grain, ripples, dotTex]);
function dispose(g) {
  g.traverse(o => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { if (m.userData.shared) continue; if (m.map && !KEEP.has(m.map)) m.map.dispose(); m.dispose(); }
  });
  g.parent && g.parent.remove(g);
}

// trees as the engine sees them: a ball is knocked down anywhere inside the radius and below the height
let woods = [];
// the trees standing in the lower part of a view between its camera and what it looks at are taken out while it
// looks, so a crown by the camera never fills the bottom of the screen; with no view they all stand again. From the
// tee the clear stretch runs TEE_CLEAR m past the ball, but only crowns well off the line go: any a shot pushed or
// pulled 20 degrees could reach stay, so nothing that can stop the ball is ever hidden. The ones out are kept in cleared
const TEE_CLEAR = 30, cleared = new Set();
// every tree standing round the hole, by 10 m square, so the camera can be kept out of their crowns each frame
const treeCells = new Map(), cellKey = (i, j) => (i + 4096) * 8192 + j + 4096;
function fileTrees(trees) {
  treeCells.clear();
  for (const t of trees) { const k = cellKey(Math.floor(t[0] / 10), Math.floor(t[1] / 10)); if (!treeCells.has(k)) treeCells.set(k, []); treeCells.get(k).push(t); }
}
// the height a camera at (x, y) m must rise to so it is not inside a crown still standing in the view: a camera
// within 2.5 m of the ground is left alone, as it means to stand under the trees
function outOfCrowns(x, y, cy) {
  if (cy - G(x, y) < 2.5) return cy;
  const ci = Math.floor(x / 10), cj = Math.floor(y / 10);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const t of treeCells.get(cellKey(i, j)) || []) {
    if (cleared.has(t) || (x - t[0]) ** 2 + (y - t[1]) ** 2 > (t[2] + 0.5) ** 2) continue;
    const g = G(t[0], t[1]);
    if (cy < g + t[3] + 0.5 && cy > g + t[3] * 0.08) cy = g + t[3] + 0.5;
  }
  return cy;
}
function clearView(g) {
  let cx = 0, cy = 0, ux = 0, uy = 0, reach = 0, slope = 0, wide = 0;
  const past = g && st && !st.strokes && view !== 2 ? TEE_CLEAR : 0;
  cleared.clear();
  if (g) {
    cx = g.pos.x; cy = -g.pos.z; ux = g.look.x - g.pos.x; uy = -(g.look.z - g.pos.z);
    reach = Math.hypot(ux, uy); ux /= reach || 1; uy /= reach || 1;
    const half = camera.fov / 2 * Math.PI / 180;
    slope = Math.tan(Math.atan2(g.pos.y - g.look.y, reach) + half); wide = Math.tan(half) * camera.aspect;
    reach = Math.hypot(ballAt.x - g.pos.x, ballAt.z - g.pos.z);
  }
  for (const m of woods) {
    const a = m.instanceMatrix.array, ms = m.userData.mats;
    m.userData.trees.forEach(([x, y, r, ht], i) => {
      const s = (x - cx) * ux + (y - cy) * uy, off = Math.abs((x - cx) * uy - (y - cy) * ux);
      // up to level with the ball, but never a crown over the line just ahead of it, which can stop the shot
      const out = g && s > -r && s < reach + r + past && !(s > reach - 3 && off - r < 2 + Math.max(0, s - reach) * 0.36) && off - r < s * wide + 1 && G(x, y) + ht > g.pos.y - s * slope;
      if (out) cleared.add(m.userData.trees[i]);
      for (let k = 0; k < 16; k++) a[i * 16 + k] = out ? 0 : ms[i * 16 + k];
    });
    m.instanceMatrix.needsUpdate = true;
  }
}
function forest(list, env) {
  const KINDS = TREES[env] || TREES.woods, total = KINDS.reduce((s, t) => s + t.weight, 0), kinds = KINDS.map(() => []);
  list.forEach((t, i) => { let k = E.hash32(i, Math.round(t[0] * 10), Math.round(t[1] * 10)) % total, j = 0; while (k >= KINDS[j].weight) k -= KINDS[j++].weight; kinds[j].push(t); });
  const out = [], o = new THREE.Object3D();
  kinds.forEach((ts, kind) => {
    const n = ts.length, T = KINDS[kind]; if (!n) return;
    const crowns = new THREE.InstancedMesh(T.geo, toon({ vertexColors: !!T.geo.attributes.color }), n), trunks = T.trunk && new THREE.InstancedMesh(trunkGeo, toon({ color: lin(T.trunk) }), n);
    ts.forEach(([x, y, r, ht], i) => {
      o.rotation.set(0, (i * 2.399) % 6.283, 0);
      const gy = G(x, y);
      o.position.set(x, gy + ht * T.base, -y); o.scale.set(r, ht * (1 - T.base), r); o.updateMatrix(); crowns.setMatrixAt(i, o.matrix);
      crowns.setColorAt(i, T.leafL[Math.abs(i * 7 + Math.round(x)) % T.leafL.length]);
      if (!trunks) return;
      const tw = (0.3 + r * 0.03) * (T.thin || 1);
      o.position.set(x, gy - 0.4, -y); o.scale.set(tw, ht * (T.base + 0.1) + 0.4, tw); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    });
    crowns.castShadow = true; crowns.receiveShadow = true;
    for (const m of trunks ? [crowns, trunks] : [crowns]) { m.userData.trees = ts; m.userData.mats = m.instanceMatrix.array.slice(); woods.push(m); }
    out.push(crowns);
    if (trunks) { trunks.castShadow = true; out.push(trunks); }
  });
  return out;
}

// ------------------------------------------------------------ set dressing, for the eye only: each piece stands where the
// engine's ball can't be, or is low and flat enough that a ball passing through it reads as fine

const A = {
  bush: low([blob(0.7, 0, 0.45, 0), blob(0.55, 0.55, 0.35, 0.1), blob(0.5, -0.5, 0.32, -0.15)]),
  rock: shared(new THREE.DodecahedronGeometry(0.6, 0)),
  log: low([[cyl(0.3, 0.3, 1, 7).rotateZ(Math.PI / 2), "#7a5634"], [new THREE.CircleGeometry(0.29, 7).rotateY(Math.PI / 2).translate(0.501, 0, 0), "#d9b27c"], [new THREE.CircleGeometry(0.29, 7).rotateY(-Math.PI / 2).translate(-0.501, 0, 0), "#d9b27c"]]),
  mushroom: low([[cyl(0.035, 0.045, 0.12, 5).translate(0, 0.06, 0), "#f3ecd9"], [cone(0.11, 0.07, 0.14), "#d8432f"]]),
  flower: low([[cyl(0.008, 0.008, 0.14, 3, true).translate(0, 0.07, 0), "#3f7f2a"], [new THREE.OctahedronGeometry(0.045).scale(1, 0.55, 1).translate(0, 0.15, 0), "#ffffff"]]),
  tuft: low([0, 1, 2].map(k => new THREE.ConeGeometry(0.035, 0.32, 3, 1, true).translate(0, 0.16, 0).rotateZ(0.32 * Math.cos(k * 2.1)).rotateX(0.32 * Math.sin(k * 2.1)).translate(0.05 * Math.cos(k * 2.1), 0, 0.05 * Math.sin(k * 2.1)))),
  reed: low([0, 1, 2, 3, 4].flatMap(k => { const x = 0.12 * Math.cos(k * 1.3), z = 0.12 * Math.sin(k * 1.3), h = 1.1 + 0.12 * k;
    return [[cyl(0.012, 0.018, h, 3, true).translate(x, h / 2, z), "#5f8f3a"], ...(k % 2 ? [] : [[cyl(0.04, 0.04, 0.2, 5).translate(x, h - 0.05, z), "#6b4426"]])]; })),
  pad: shared(new THREE.CircleGeometry(0.42, 10, 0.35, TAU - 0.7).rotateX(-Math.PI / 2)),
  banana: low([0, 1, 2, 3, 4, 5].map(k => new THREE.ConeGeometry(0.42, 2.2, 4).scale(1, 1, 0.22).rotateZ(-1.05).translate(0.65, 0.85, 0).rotateY(k * TAU / 6 + 0.3 * (k % 2)))),
  fern: low([0, 1, 2, 3, 4, 5, 6].map(k => new THREE.ConeGeometry(0.16, 0.9, 3).scale(1, 1, 0.3).rotateZ(-0.75).translate(0.32, 0.36, 0).rotateY(k * TAU / 7))),
};
function scatter(geo, mat, items) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length)), o = new THREE.Object3D();
  items.forEach(({ x, y, h = 0, s = [1, 1, 1], rx = 0, ry = 0, rz = 0, c }, i) => {
    o.position.copy(W3(x, y, h)); o.rotation.set(rx, ry, rz); o.scale.set(...s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (c) m.setColorAt(i, c);
  });
  m.count = items.length; m.castShadow = true; m.receiveShadow = true;
  return m;
}
// a hole's static props gathered into one vertex-coloured mesh: each part placed in a frame (where a prop stands and
// which way it faces) at an offset, tilted rx about its own x
const frame = (p, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(p);
function kit() {
  const parts = [], m = new THREE.Matrix4(), e = new THREE.Euler();
  const add = (geo, colour, f, x = 0, y = 0, z = 0, rx = 0) => parts.push([geo.applyMatrix4(m.makeRotationFromEuler(e.set(rx, 0, 0)).setPosition(x, y, z)).applyMatrix4(f), colour]);
  return { parts, add, box: (w, h, d, ...at) => add(new THREE.BoxGeometry(w, h, d), ...at) };
}
// the frame of a run from a to b: at its middle, facing along it, with its length and the tilt that follows the ground
const runOf = (a, b) => { const len = Math.hypot(b.x - a.x, b.z - a.z); return { f: frame(a.clone().lerp(b, 0.5), Math.atan2(b.x - a.x, b.z - a.z)), len, rx: -Math.atan2(b.y - a.y, len) }; };
// edge props, one run of about 3 m at a time: a split-rail fence (post, rail), a dry-stone wall (three stones in turn, the
// cope), a clipped hedge (two greens in turn), white out-of-bounds stakes (one every other run)
const EDGES = {
  fence(K, a, b, [post, rail]) {
    const R = runOf(a, b);
    for (const p of [a, b]) K.box(0.14, 1.05, 0.14, post, frame(p), 0, 0.45);
    for (const y of [0.45, 0.85]) K.box(0.08, 0.1, R.len + 0.1, rail, R.f, 0, y, 0, R.rx);
  },
  wall(K, a, b, stones, i) {
    const R = runOf(a, b), ht = 0.42 + 0.05 * (i % 3);
    K.box(0.6, ht, R.len + 0.05, stones[i % 3], R.f, 0, ht / 2 - 0.05, 0, R.rx);
    K.box(0.66, 0.12, R.len + 0.05, stones[3], R.f, 0, ht, 0, R.rx);
  },
  hedge(K, a, b, leaves, i) { const R = runOf(a, b); K.box(0.9, 1.3, R.len + 0.1, leaves[i % 2], R.f, 0, 0.6, 0, R.rx); },
  stakes(K, a, b, [post], i) { if (i % 2) K.box(0.07, 0.9, 0.07, post, frame(a), 0, 0.4); },
};
// the horizon's shapes: a height in m at each angle round the hole, from three phases drawn from the hole
const RINGS = {
  hills: (a, p) => 70 + 35 * Math.sin(a * 3 + p[0]) + 22 * Math.sin(a * 7 + p[1]) + 10 * Math.sin(a * 17 + p[2]),
  cliffs: (a, p) => Math.max(18, 45 + 30 * Math.sin(a * 2 + p[0]) + 18 * Math.sin(a * 5 + p[1])),
  mesas: (a, p) => { const m = Math.sin(a * 5 + p[0]) + 0.6 * Math.sin(a * 13 + p[1]); return m > 0.75 ? 150 + 30 * Math.sin(a * 2 + p[2]) : m > 0.45 ? 95 : 22 + 8 * Math.sin(a * 9 + p[2]); },
  dunes: (a, p) => 14 + 9 * Math.abs(Math.sin(a * 11 + p[0])) + 6 * Math.abs(Math.sin(a * 23 + p[1])),
  downs: (a, p) => 40 + 18 * Math.sin(a * 4 + p[0]) + 10 * Math.sin(a * 9 + p[1]),
  peaks: (a, p) => { const t = x => 1 - Math.abs((x % 1 + 1) % 1 * 2 - 1); return 70 + 200 * t(a * 7 / TAU + p[0]) * (0.6 + 0.4 * Math.sin(a * 2 + p[1])) + 25 * t(a * 19 / TAU + p[2]); },
  isles: (a, p) => 35 + 130 * Math.max(0, Math.sin(a * 3 + p[0])) ** 3 + 20 * Math.sin(a * 8 + p[1]) + 8 * Math.sin(a * 21 + p[2]),
  flat: (a, p) => 8 + 3 * Math.sin(a * 13 + p[0]) + 2 * Math.sin(a * 31 + p[1]),
  // a skyline: 240 blocks round, each its own height from a hash, a few of them low
  city: (a, p) => { const k = Math.floor(a * 240 / TAU + p[0] * 10), q = ((Math.sin(k * 12.9898 + p[1]) * 43758.5453) % 1 + 1) % 1; return q < 0.18 ? 12 : 28 + 120 * q * q; },
  sea: () => 7,
};

// each place's dressing, all for the eye. What it scatters: [how many, colour]; logs and mushrooms only under trees;
// tufts in the rough, and on the off ground too where the third is true. outer: the trees past the hole's edge, [share
// kept %, radius, its spread, height, its spread]. ring: the horizon, a RINGS shape with its near and far layer's colours,
// teeth (m) for a treeline along the near one, cap (a share of the top) for snow above it. sky: [clouds, a tint, how far
// towards it], and times to keep to some of TIMES. edge: an EDGES kind, where ("side": out of bounds down the side away
// from the sea, "tee": across the back of the tee) and its colours. mow: [lane width m, strength], or none. A bush may
// be another A shape (third), a tuft bigger (fourth); reeds: how many stand on the off ground too; pools: mires on
// the off ground, of wet sedge that never reads as water [how many, tint, reeds round each, the reed bed's tint]; water: a pond's colour and its bank's. A ring's sea: the far layer
// is the sea in that colour, seen past the green where the near one dips; farShape: the far layer's own shape; ridge: a
// third layer nearer in, in that colour, half lost in the haze. land: the landing sound and puff on a surface, where it
// is not grass; sand: the place's word for its bunkers; tip: a TIPS line for the place. patches: [how many, colour,
// size m] painted on the off ground; plants: a second scatter on it [how many, colour, A shape]; benches: how many stand
// by the rough, a lamp beside every other; mills: windmills past the hole's edge, their sails still
const DRESS = {
  woods: { bushes: [220, "#3d8f3a"], rocks: [90, "#9a9a8e", 1], logs: 30, shrooms: true, tufts: [3500, "#4f8f37"], flowers: [160, ["#ffffff", "#ffd84a", "#c58ae8", "#ff8fb0"]],
    outer: [78, 3, 2, 14, 9], ring: { shape: "hills", near: "#86ab98", far: "#a3c2b4", teeth: 8 }, sky: [26], edge: { kind: "fence", at: ["tee"], colours: ["#7a5634", "#9a6f42"] }, mow: [7, 0.5] },
  cliffs: { bushes: [90, "#4f7f33"], rocks: [240, "#8f8b80", 1.5], logs: 0, shrooms: false, tufts: [3500, "#7a5a7e", true], flowers: [260, ["#b77fc4", "#9a63a8", "#d9a3df"]],
    outer: [14, 1.5, 1.5, 1.5, 1.5], ring: { shape: "cliffs", near: "#8aa29a", far: "#aebfbb" }, sky: [34, "#c9d6dc", 0.35], edge: { kind: "wall", at: ["tee"], colours: ["#9c978a", "#8d887c", "#aaa597", "#7b766b"] }, mow: [7, 0.5] },
  desert: { bushes: [70, "#8a9a4a"], rocks: [200, "#b4734c", 1.3], logs: 0, shrooms: false, tufts: [1600, "#b8a65a", true], flowers: [40, ["#f2c14e", "#e86a4a"]],
    outer: [7, 1, 1, 3, 4], ring: { shape: "mesas", near: "#c99468", far: "#d9a77a" }, sky: [6, "#f0dcc0", 0.4], mow: [7, 0.5], land: { off: "hard" } },
  links: { bushes: [40, "#5d7a3a"], rocks: [30, "#9a958a", 0.9], logs: 0, shrooms: false, tufts: [6000, "#c4b67c", true, 1.8], flowers: [60, ["#f4b6c8", "#ffffff", "#f2d46a"]],
    outer: [5, 1, 1, 1, 1], ring: { shape: "dunes", near: "#b9b48e", far: "#c9c7b0", sea: "#4f86a8" }, sky: [40, "#d3dbdc", 0.45], edge: { kind: "stakes", at: ["side"], colours: ["#f4f4ee"] }, mow: [9, 0.25], sand: "Pot bunker",
    patches: [36, "oklch(0.85 0.05 88)", 9] },
  frost: { bushes: [90, "#e8eef2"], rocks: [60, "#8c929a", 1], logs: 10, shrooms: false, tufts: [1200, "#b8b49a"], flowers: [0, []],
    outer: [60, 2.5, 1.5, 10, 6], ring: { shape: "downs", near: "#d3dde4", far: "#e4eaef", teeth: 6 }, sky: [26, "#e8eef2", 0.5], times: ["morning", "midday"],
    edge: { kind: "fence", at: ["tee"], colours: ["#5a4632", "#6e5840"] }, land: { off: "snow", rough: "snow" } },
  palms: { bushes: [700, "#3f8a3e", "fern"], plants: [420, "#2f7a38", "banana"], rocks: [30, "#5c5a55", 1], logs: 0, shrooms: false, tufts: [1500, "#a9a35a"], flowers: [140, ["#e8434f", "#ff8a3d", "#f06aa8", "#ffd84a"]],
    patches: [60, "oklch(0.36 0.07 80)", 5], outer: [92, 4, 2.5, 13, 7], ring: { shape: "isles", near: "#3f7a4a", far: "#86b09c", teeth: 6 }, sky: [18, "#c4e8f2", 0.25], mow: [7, 0.5], land: { off: "leaves" } },
  park: { bushes: [160, "#3f7f3a"], rocks: [20, "#9a9a8e", 0.8], logs: 8, shrooms: true, tufts: [2000, "#4f8f37"], flowers: [220, ["#ffd84a", "#ffffff", "#f2a33a"]],
    outer: [40, 5, 3, 16, 8], ring: { shape: "flat", near: "#6f9a6a", far: "#8a95a3", teeth: 9, farShape: "city" }, sky: [22], edge: { kind: "hedge", at: ["tee"], colours: ["#3e7a3a", "#376f34"] }, mow: [6, 0.65], benches: 14 },
  alpine: { bushes: [80, "#3f6a45"], rocks: [480, "#8e939a", 1.8], logs: 12, shrooms: false, tufts: [1800, "#6f9050"], flowers: [120, ["#4a6fe0", "#ffffff", "#f2d046"]],
    patches: [60, "oklch(0.96 0.01 240)", 6], outer: [55, 2.5, 1.5, 16, 8], ring: { shape: "peaks", near: "#5f7888", far: "#8ea4b2", cap: 0.5, ridge: "#44605a" }, sky: [14, "#dfeaf4", 0.2], times: ["morning", "midday"],
    edge: { kind: "fence", at: ["side"], colours: ["#6d6355", "#857a69"] }, mow: [7, 0.4], land: { off: "hard" }, tip: "thin" },
  fens: { bushes: [60, "#6b8a48"], rocks: [0, "#8f8f84", 1], logs: 6, shrooms: false, tufts: [4000, "#8a9a52", true], flowers: [80, ["#f2e04a", "#b98ae8", "#ffffff"]], reeds: 500,
    pools: [20, "rgba(78,92,46,.6)", 110, "rgba(178,160,92,.5)"], water: ["#4d7f86", "rgba(92,82,52,.7)"],
    patches: [40, "oklch(0.40 0.05 110)", 8], mills: 3, outer: [18, 4, 2, 9, 4], ring: { shape: "flat", near: "#7f9a7a", far: "#a9bcae", teeth: 7 }, sky: [60, "#d8dde0", 0.35], times: ["morning", "golden"], mow: [7, 0.4], land: { off: "reeds" } },
};
const dressOf = h => DRESS[h.env.id] || DRESS.woods;

// the horizon: one ring round the hole of two layers, far and near, each a RINGS shape seeded from the hole, shading from
// the haze at its foot to its own colour at the top, open on the sea side. Over the cap a band of its own in snow, so the
// snow line is level and never a streak down a face
function backdrop(h, R, hor, seaSide) {
  const r = E.prng(E.hash32(h.key, h.no, 0x72696e67)), b = h.bounds.map(v => v / 1000), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  const haze = lin(hor), snow = new THREE.Color(1, 1, 1), pos = [], col = [], N = 720, foot = -40;
  const open = a => seaSide ? clamp((0.05 - Math.cos(a) * seaSide) / 0.3, 0, 1) : 1;
  // past the green (a quarter turn) the near layer dips to a quarter where there is sea beyond it
  const dip = a => R.sea ? 0.25 + 0.75 * clamp((Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) - 0.4) / 0.5, 0, 1) : 1;
  [[2300, 1.35, R.sea || R.far, 0, R.sea ? "sea" : R.farShape || R.shape, () => 1, 0], [1750, 1, R.near, R.teeth || 0, R.shape, dip, 0], ...(R.ridge ? [[950, 0.55, R.ridge, 0, R.shape, dip, 0.45]] : [])].forEach(([d, k, colour, teeth, shape, low, mist]) => {
    const p = [0, 1, 2].map(() => (r() % 6000) / 1000), c = lin(colour);
    const ys = Array.from({ length: N + 1 }, (_, i) => (RINGS[shape](i / N * TAU, p) + (i % 2 ? teeth : 0)) * k * open(i / N * TAU) * low(i / N * TAU));
    const most = Math.max(...ys), cap = R.cap ? most * R.cap : Infinity;
    const P = (j, y, white) => { const a = j / N * TAU; pos.push(cx + Math.cos(a) * d, y, -(cy + Math.sin(a) * d)); const s = haze.clone().lerp(c, 0.25 + 0.75 * clamp((y - foot) / (most * 0.8 - foot), 0, 1)).lerp(haze, mist); if (white) s.lerp(snow, 0.9); col.push(s.r, s.g, s.b); };
    const band = (i, a0, a1, b0, b1, white) => { P(i, a0, white); P(i + 1, a1, white); P(i, b0, white); P(i, b0, white); P(i + 1, a1, white); P(i + 1, b1, white); };
    for (let i = 0; i < N; i++) {
      if (!ys[i] && !ys[i + 1]) continue;
      const l0 = Math.min(ys[i], cap), l1 = Math.min(ys[i + 1], cap);
      band(i, foot, foot, l0, l1, false);
      if (ys[i] > cap || ys[i + 1] > cap) band(i, l0, l1, ys[i], ys[i + 1], true);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
}

function decorate(h, visTrees, seaSide, hor) {
  const D = dressOf(h), g = new THREE.Group(), rnd = E.prng(E.hash32(h.day, 0x646563)), rf = () => (rnd() % 100000) / 100000;
  const surf = (x, y) => seaAt(x, y) ? E.SEA : E.surfaceIn(h.layers, h.bounds, Math.round(x * 1000), Math.round(y * 1000));
  const cell = new Map(), key = (x, y) => `${Math.floor(x / 10)},${Math.floor(y / 10)}`;
  for (const t of visTrees) { const k = key(t[0], t[1]); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(t); }
  const nearTree = (x, y, pad) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [tx, ty, r] of cell.get(key(x + dx * 10, y + dy * 10)) || []) if (Math.hypot(x - tx, y - ty) < r + pad) return true; return false; };
  const b = h.bounds.map(v => v / 1000), pick = () => [b[0] + rf() * (b[2] - b[0]), b[1] + rf() * (b[3] - b[1])];
  const nearRough = (x, y, d) => [[d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => { const s = surf(x + dx, y + dy); return s >= E.ROUGH && !E.wet(s); });
  const offFree = (x, y, pad) => surf(x, y) === E.OFF && [[pad, 0], [-pad, 0], [0, pad], [0, -pad]].every(([dx, dy]) => surf(x + dx, y + dy) === E.OFF) && !nearTree(x, y, pad * 0.5);
  const tint = (hex, j) => lin(hex).offsetHSL(0, 0, (rf() - 0.5) * j);
  const take = (n, tries, ok, make) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const [x, y] = pick(); if (ok(x, y)) out.push(make(x, y)); } return out; };

  const bushes = take(D.bushes[0], 6000, (x, y) => offFree(x, y, 1.5) && nearRough(x, y, 14), (x, y) => ({ x, y, s: [0.8 + rf(), 0.7 + rf() * 0.8, 0.8 + rf()], ry: rf() * TAU, c: tint(D.bushes[1], 0.12) }));
  const rk = D.rocks[2], rocks = take(D.rocks[0], 4000, (x, y) => offFree(x, y, 1.2 * rk), (x, y) => ({ x, y, h: 0.1, s: [(0.6 + rf() * 1.4) * rk, (0.4 + rf() * 0.7) * rk, (0.6 + rf() * 1.2) * rk], rx: rf(), ry: rf() * TAU, c: tint(D.rocks[1], 0.15) }));
  const logs = take(D.logs, 3000, (x, y) => offFree(x, y, 3), (x, y) => ({ x, y, h: 0.28, s: [2.5 + rf() * 3, 1, 1], ry: rf() * TAU }));
  const shrooms = [];
  if (D.shrooms) for (const [tx, ty] of visTrees) if (rf() < 0.12 && surf(tx, ty) === E.OFF) for (let k = 0; k < 1 + rnd() % 3; k++) { const a = rf() * TAU, d = 0.5 + rf() * 1.2; shrooms.push({ x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d, s: Array(3).fill(0.7 + rf() * 0.9), ry: rf() * TAU }); }
  g.add(scatter(A[D.bushes[2] || "bush"], toon(), bushes), scatter(A.rock, toon(), rocks), scatter(A.log, toon({ vertexColors: true }), logs), scatter(A.mushroom, toon({ vertexColors: true }), shrooms.slice(0, 400)));

  const tufts = take(D.tufts[0], 9000, (x, y) => surf(x, y) === E.ROUGH || (D.tufts[2] && surf(x, y) === E.OFF), (x, y) => ({ x, y, s: Array(3).fill((0.8 + rf() * 0.8) * (D.tufts[3] || 1)), ry: rf() * TAU, c: tint(D.tufts[1], 0.15) }));
  const FLOWERS = D.flowers[1];
  const flowers = [];
  take(D.flowers[0], 8000, (x, y) => { const s = surf(x, y); return (s === E.OFF || s === E.ROUGH) && nearRough(x, y, 6) && !nearTree(x, y, 0.5); }, (x, y) => [x, y]).forEach(([x, y]) => {
    const c = lin(FLOWERS[rnd() % FLOWERS.length]);
    for (let k = 0; k < 6 + rnd() % 10; k++) flowers.push({ x: x + (rf() - 0.5) * 2.4, y: y + (rf() - 0.5) * 2.4, s: Array(3).fill(0.8 + rf() * 0.6), c });
  });
  const plants = D.plants ? take(D.plants[0], 8000, (x, y) => surf(x, y) === E.OFF && !nearTree(x, y, 0.3), (x, y) => ({ x, y, s: Array(3).fill(0.7 + rf() * 0.8), ry: rf() * TAU, c: tint(D.plants[1], 0.15) })) : [];
  g.add(scatter(A.tuft, toon(), tufts), scatter(A.flower, toon({ vertexColors: true }), flowers), scatter(A[D.plants?.[2] || "fern"], toon(), plants));

  const reeds = [], pads = [], bankRocks = [];
  for (const l of h.layers.filter(l => l.s === E.WATER)) {
    const pts = []; for (let i = 0; i < l.pts.length; i += 2) pts.push([l.pts[i] / 1000, l.pts[i + 1] / 1000]);
    let area = 0, per = 0;
    for (let i = 0; i < pts.length; i++) { const [a, c] = [pts[i], pts[(i + 1) % pts.length]]; area += a[0] * c[1] - c[0] * a[1]; per += Math.hypot(c[0] - a[0], c[1] - a[1]); }
    const pond = Math.abs(area / 2) / per > 2.2;
    for (let i = 0; i < pts.length; i++) {
      const [a, c] = [pts[i], pts[(i + 1) % pts.length]], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      for (let u = 0; u < L; u += 1.6) {
        const x = a[0] + (c[0] - a[0]) * u / L, y = a[1] + (c[1] - a[1]) * u / L, nx = (c[1] - a[1]) / L, ny = -(c[0] - a[0]) / L;
        const inW = surf(x + nx * 0.8, y + ny * 0.8) === E.WATER ? 1 : -1, ix = x + nx * 0.7 * inW, iy = y + ny * 0.7 * inW;
        if (rf() < (pond ? 0.35 : 0.22)) reeds.push({ x: ix, y: iy, s: [0.8 + rf() * 0.6, 0.8 + rf() * 0.5, 0.8 + rf() * 0.6], ry: rf() * TAU });
        const out = surf(x - nx * 1.5 * inW, y - ny * 1.5 * inW);
        if (out === E.OFF && rf() < 0.2 && !nearTree(x - nx * inW, y - ny * inW, 0.3)) bankRocks.push({ x: x - nx * 0.6 * inW, y: y - ny * 0.6 * inW, h: 0.05, s: [0.5 + rf(), 0.35 + rf() * 0.4, 0.5 + rf()], ry: rf() * TAU, c: tint("#8f8f84", 0.12) });
      }
    }
    if (pond) {
      const bb = l.bb.map(v => v / 1000);
      for (let k = 0; k < 400 && pads.length < 70; k++) {
        const x = bb[0] + rf() * (bb[2] - bb[0]), y = bb[1] + rf() * (bb[3] - bb[1]);
        if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([dx, dy]) => surf(x + dx, y + dy) === E.WATER)) for (let j = 0; j < 1 + rnd() % 3; j++) pads.push({ x: x + rf() - 0.5, y: y + rf() - 0.5, h: 0.07, s: Array(3).fill(0.6 + rf() * 0.7), ry: rf() * TAU, c: tint("#4e9a3c", 0.12) });
      }
    }
  }
  const reed = (x, y) => ({ x, y, s: [0.8 + rf() * 0.6, 0.8 + rf() * 0.5, 0.8 + rf() * 0.6], ry: rf() * TAU });
  reeds.push(...take(D.reeds || 0, 9000, (x, y) => surf(x, y) === E.OFF && !nearTree(x, y, 0.5), reed));
  // a bed of reeds round each mire
  for (const [px, py, rx, ry, a] of pools(h)) for (let k = 0; k < D.pools[2]; k++) {
    const t = rf() * TAU, u = 0.8 + rf() * 0.45, ex = Math.cos(t) * rx / 1000 * u, ey = Math.sin(t) * ry / 1000 * u;
    const x = px / 1000 + ex * Math.cos(a) - ey * Math.sin(a), y = py / 1000 + ex * Math.sin(a) + ey * Math.cos(a);
    if (surf(x, y) === E.OFF && !nearTree(x, y, 0.5)) reeds.push(reed(x, y));
  }
  g.add(scatter(A.reed, toon({ vertexColors: true }), reeds), scatter(A.pad, toon({ side: THREE.DoubleSide }), pads), scatter(A.rock, toon(), bankRocks));

  // bunkers: a raised grass lip round the edge and a rake left in the sand
  const K = kit(), lips = [];
  for (const l of h.layers.filter(l => l.s === E.SAND)) {
    const pts = []; for (let i = 0; i < l.pts.length; i += 2) pts.push([l.pts[i] / 1000, l.pts[i + 1] / 1000]);
    let area = 0; for (let i = 0; i < pts.length; i++) { const [a, c] = [pts[i], pts[(i + 1) % pts.length]]; area += a[0] * c[1] - c[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1, ring = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], o = pts[(i - 1 + pts.length) % pts.length], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, nx = dy / d * sgn, ny = -dx / d * sgn;
      ring.push([W3(p[0], p[1], 0.03), W3(p[0] + nx * 0.35, p[1] + ny * 0.35, 0.2), W3(p[0] + nx * 1.1, p[1] + ny * 1.1, 0.0)]);
    });
    for (let i = 0; i < ring.length; i++) { const A0 = ring[i], B0 = ring[(i + 1) % ring.length]; for (let k = 0; k < 2; k++) lips.push(A0[k], B0[k], A0[k + 1], A0[k + 1], B0[k], B0[k + 1]); }
    const [cx, cy] = pts[rnd() % pts.length], [mx, my] = [(l.bb[0] + l.bb[2]) / 2000, (l.bb[1] + l.bb[3]) / 2000], rx = cx + (mx - cx) * 0.25, ry = cy + (my - cy) * 0.25, F = frame(W3(rx, ry, 0), rf() * TAU);
    K.box(1.7, 0.04, 0.04, "#c9a06a", F, 0, 0.05); K.box(0.05, 0.05, 0.55, "#3a3a36", F, 0.85, 0.05);
  }
  if (lips.length) {
    const lip = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(lips), toon({ color: lin(h.env.colours.rough).offsetHSL(0, 0, 0.04), side: THREE.DoubleSide }));
    lip.geometry.computeVertexNormals(); lip.receiveShadow = true; g.add(lip);
  }

  // a footbridge where a river crosses the line of play, off to the side in the rough
  for (const l of h.layers.filter(l => l.s === E.WATER)) {
    const wet = line.map(([x, y], i) => [x, y, i]).filter(([x, y]) => E.surfaceIn([l], null, Math.round(x * 1000), Math.round(y * 1000)) === E.WATER);
    if (!wet.length || wet.length > 40) continue;
    const i = wet[Math.floor(wet.length / 2)][2], [x0, y0] = line[i], [x1, y1] = line[Math.min(line.length - 1, i + 2)], d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d;
    for (const side of [24, -24]) {
      const cx = x0 + uy * side, cy = y0 - ux * side;
      let a = 0, c = 0; while (a < 20 && E.surfaceIn([l], null, Math.round((cx - ux * a) * 1000), Math.round((cy - uy * a) * 1000)) === E.WATER) a += 0.5;
      while (c < 20 && E.surfaceIn([l], null, Math.round((cx + ux * c) * 1000), Math.round((cy + uy * c) * 1000)) === E.WATER) c += 0.5;
      if (a + c < 2 || a + c > 18) continue;
      const span = a + c + 3, n = Math.ceil(span / 0.5), F = frame(W3(cx + ux * (c - a) / 2, cy + uy * (c - a) / 2, 0), Math.atan2(ux, uy) + Math.PI), lift = t => 0.55 * (1 - 4 * t * t);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5; K.box(2.2, 0.08, 0.46, k % 2 ? "#a67a4b" : "#9a6f42", F, 0, lift(t) + 0.15, t * span); }
      for (const sx of [-1.05, 1.05]) for (let k = 0; k <= 4; k++) { const t = k / 4 - 0.5; K.box(0.1, 0.9, 0.1, "#7d5634", F, sx, lift(t) + 0.6, t * span); }
      for (const sx of [-1.05, 1.05]) for (let k = 0; k < 8; k++) {
        const t0 = k / 8 - 0.5, t1 = (k + 1) / 8 - 0.5, z0 = t0 * span, z1 = t1 * span, l0 = lift(t0) + 1, l1 = lift(t1) + 1;
        K.box(0.08, 0.08, Math.hypot(z1 - z0, l1 - l0), "#8a6038", F, sx, (l0 + l1) / 2, (z0 + z1) / 2, -Math.atan2(l1 - l0, z1 - z0));
      }
      break;
    }
  }

  // yardage posts 200, 150 and 100 m from the pin, on the edge of the fairway
  const pinXY = pinM();
  [[200, "#3d7bd8"], [150, "#f4f4ee"], [100, "#e5483b"]].forEach(([dist, colour]) => {
    const i = line.findIndex(([x, y]) => Math.hypot(x - pinXY[0], y - pinXY[1]) <= dist);
    if (i <= 2 || Math.hypot(line[i][0] - h.tee[0] / 1e6, line[i][1] - h.tee[1] / 1e6) < 60) return;
    const [x0, y0] = line[i], [x1, y1] = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / d, ny = -(x1 - x0) / d;
    let k = 0; while (k < 30 && surf(x0 + nx * k, y0 + ny * k) === E.FAIRWAY) k += 0.5;
    const px = x0 + nx * (k + 1.2), py = y0 + ny * (k + 1.2);
    if (surf(px, py) === E.ROUGH) K.add(cyl(0.09, 0.09, 0.8, 6), colour, frame(W3(px, py)), 0, 0.4);
  });

  // the tee: its markers, a bench, a ball washer and a sign with the day
  const [tx, ty] = [h.tee[0] / 1e6, h.tee[1] / 1e6];
  for (const dx of [-2.5, 2.5]) K.add(new THREE.IcosahedronGeometry(0.13, 1), "#2f6fd8", frame(W3(tx + dx, ty + 1.5)), 0, 0.1);
  const bench = frame(W3(tx - 11, ty - 3), Math.PI / 2), washer = frame(W3(tx + 8, ty - 2)), post = frame(W3(tx - 7.5, ty + 3), 0.35);
  K.box(1.6, 0.06, 0.42, "#a67a4b", bench, 0, 0.45); K.box(1.6, 0.36, 0.06, "#a67a4b", bench, 0, 0.72, -0.2);
  for (const sx of [-0.7, 0.7]) K.box(0.08, 0.45, 0.4, "#4a4a44", bench, sx, 0.22);
  K.box(0.08, 1.0, 0.08, "#2f5f3a", washer, 0, 0.5); K.box(0.32, 0.3, 0.2, "#2f6fd8", washer, 0, 1.05); K.box(0.06, 0.2, 0.06, "#d9d9cf", washer, 0.2, 1.15);
  K.box(1.3, 0.82, 0.06, "#1e4029", post, 0, 1.25); for (const sx of [-0.5, 0.5]) K.box(0.08, 1.0, 0.08, "#7d5634", post, sx, 0.5);
  const sc = document.createElement("canvas"); sc.width = 256; sc.height = 160; const sg = sc.getContext("2d");
  sg.fillStyle = "#1e4029"; sg.fillRect(0, 0, 256, 160); sg.strokeStyle = "#f5c84c"; sg.lineWidth = 6; sg.strokeRect(6, 6, 244, 148);
  sg.fillStyle = "#f5ecd0"; sg.textAlign = "center"; sg.font = "600 50px Oswald, 'Arial Narrow', sans-serif"; sg.fillText(h.no === null ? dateWords(h.day) : `Hole ${h.no + 1}`, 128, 76, 230);
  sg.font = "600 30px Oswald, 'Arial Narrow', sans-serif"; sg.fillText(`Par ${h.par} · ${h.len} m`, 128, 126, 230);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.82), new THREE.MeshBasicMaterial({ map: canvasTex(sc) }));
  face.position.set(0, 1.25, 0.031); face.applyMatrix4(post); g.add(face);

  // fences and walls where the place has them, on the off ground or the rough and clear of the trees, in runs of 3 m
  if (D.edge) {
    const runs = [], s = seaSide ? -seaSide : rf() < 0.5 ? -1 : 1, x = s < 0 ? b[0] + 3 : b[2] - 3, [x1, y1] = line[Math.min(5, line.length - 1)], d = Math.hypot(x1 - tx, y1 - ty) || 1, ux = (x1 - tx) / d, uy = (y1 - ty) / d;
    if (D.edge.at.includes("side")) runs.push(Array.from({ length: Math.floor((b[3] - b[1] - 6) / 3) }, (_, i) => [x, b[1] + 3 + i * 3]));
    if (D.edge.at.includes("tee")) runs.push(Array.from({ length: 9 }, (_, i) => [tx - ux * 16 + uy * (i - 4) * 3, ty - uy * 16 - ux * (i - 4) * 3]));
    const ok = ([x, y]) => surf(x, y) <= E.ROUGH && !nearTree(x, y, 0.8);
    for (const run of runs) for (let i = 1; i < run.length; i++) if (ok(run[i - 1]) && ok(run[i])) EDGES[D.edge.kind](K, W3(...run[i - 1]), W3(...run[i]), D.edge.colours, i);
  }
  // white stakes along the line the engine stakes (hole.oob), about every 5 m, clear of the trees
  if (h.oob) for (const [x, y] of stakeLine(h)) if (!nearTree(x, y, 0.5)) K.box(0.1, 1.0, 0.1, "#f4f4ee", frame(W3(x, y)), 0, 0.5);

  // park benches on the off ground by the rough, each facing the line of play, a lamp beside every other one
  if (D.benches) take(D.benches, 6000, (x, y) => offFree(x, y, 2) && nearRough(x, y, 5) && !nearRough(x, y, 1.5), (x, y) => [x, y]).forEach(([x, y], i) => {
    const near = line.reduce((p, q) => Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? q : p), f = frame(W3(x, y), Math.atan2(near[0] - x, y - near[1]));
    K.box(1.6, 0.06, 0.42, "#a67a4b", f, 0, 0.45); K.box(1.6, 0.36, 0.06, "#a67a4b", f, 0, 0.72, -0.2);
    for (const sx of [-0.7, 0.7]) K.box(0.08, 0.45, 0.4, "#4a4a44", f, sx, 0.22);
    if (i % 2) { K.box(0.12, 3.4, 0.12, "#2e2e2a", f, 1.4, 1.7); K.add(new THREE.SphereGeometry(0.24, 8, 6), "#fff1c0", f, 1.4, 3.6); }
  });
  // windmills past the hole's edge, round it, their sails still (nothing loops)
  for (let i = 0; i < (D.mills || 0); i++) {
    const a = (i + 0.2 + rf() * 0.6) / D.mills * TAU, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const x = cx + Math.cos(a) * ((b[2] - b[0]) / 2 + 50 + rf() * 60), y = cy + Math.sin(a) * ((b[3] - b[1]) / 2 + 50 + rf() * 60), f = frame(W3(x, y), Math.atan2(cx - x, y - cy));
    K.add(cyl(1.5, 2.4, 10, 8), "#6b5236", f, 0, 5); K.add(new THREE.ConeGeometry(2.3, 2.6, 8), "#4a3b2c", f, 0, 11.2);
    for (const rz of [Math.PI / 4, -Math.PI / 4]) K.add(new THREE.BoxGeometry(0.3, 12, 0.14).rotateZ(rz), "#e8e2d2", f, 0, 10.4, 2.6);
  }
  // the horizon, and on the cliffs a lighthouse on the headland past the green
  g.add(backdrop(h, D.ring, hor, seaSide));
  if (seaSide) {
    const lh = frame(W3(coast(h).xTop - seaSide * 30, b[3] + 70));
    for (let k = 0; k < 6; k++) K.add(cyl(2.6 - k * 0.22, 2.8 - k * 0.22, 3, 12), k % 2 ? "#d8433a" : "#f4f1e8", lh, 0, 1.5 + k * 3);
    K.add(cyl(1.5, 1.5, 2.2, 12), "#ffe9a8", lh, 0, 19.1); K.add(new THREE.ConeGeometry(2, 2, 12), "#2c2c2a", lh, 0, 21.2);
  }
  const props = new THREE.Mesh(merge(K.parts), toon({ vertexColors: true }));
  props.castShadow = props.receiveShadow = true; g.add(props);
  return g;
}

// where the out-of-bounds stakes stand, in m: the grid's rough nodes in bounds with a neighbour out, thinned to 5 m apart
function stakeLine(h) {
  const o = h.oob, at = (i, j) => E.outOfBounds(o, o.x0 + i * o.cell, o.y0 + j * o.cell), out = [];
  for (let j = 1; j < o.ny - 1; j++) for (let i = 1; i < o.nx - 1; i++) {
    const x = o.x0 + i * o.cell, y = o.y0 + j * o.cell;
    if (E.surfaceIn(h.layers, h.bounds, x, y) !== E.ROUGH || at(i, j)) continue;
    const dx = at(i + 1, j) ? 1 : at(i - 1, j) ? -1 : 0, dy = at(i, j + 1) ? 1 : at(i, j - 1) ? -1 : 0;
    if (!dx && !dy) continue;
    const px = (x + dx * o.cell / 2) / 1000, py = (y + dy * o.cell / 2) / 1000;
    if (out.every(([qx, qy]) => Math.hypot(qx - px, qy - py) >= 5)) out.push([px, py]);
  }
  return out;
}

// a plane over box (mm) painted by paint(g, hts) at up to kMax pixels a metre, and laid on the ground with a vertex every
// seg m or a little less. The ground's heights are sampled once, at the vertices, and handed to the paint for its light;
// the normals come from the heights a metre either side, not from the next vertex, so the ground's whole millimetres
// don't show as facets in the light on a close-cut green
function paintPlane(box, kMax, maxPx, paint, seg = 2) {
  const wm = (box[2] - box[0]) / 1000, hm = (box[3] - box[1]) / 1000, k = Math.min(kMax, maxPx / Math.max(wm, hm));
  const c = document.createElement("canvas"); c.width = Math.ceil(wm * k); c.height = Math.ceil(hm * k);
  const pw = c.width / k, ph = c.height / k, nx = Math.ceil(pw / seg) + 1, ny = Math.ceil(ph / seg) + 1, cw = pw / (nx - 1), ch = ph / (ny - 1);
  const geo = new THREE.PlaneGeometry(pw, ph, nx - 1, ny - 1).rotateX(-Math.PI / 2);
  geo.translate(box[0] / 1000 + pw / 2, 0, -(box[3] / 1000 - ph / 2));
  const pos = geo.attributes.position, Y = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = -pos.getZ(i); Y[i] = G(x, y); pos.setY(i, seaAt(x, y) ? SEA_Y - 3 : Y[i]); }
  const g = c.getContext("2d");
  g.setTransform(k / 1000, 0, 0, -k / 1000, -box[0] * k / 1000, box[3] * k / 1000);
  paint(g, { nx, ny, cw, ch, y: Y, px: cw * k, py: ch * k });
  const nm = geo.attributes.normal, sp = Math.max(1, Math.round(1 / Math.min(cw, ch))), at = (i, j) => pos.getY(clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const dx = (at(i + sp, j) - at(i - sp, j)) / ((Math.min(nx - 1, i + sp) - Math.max(0, i - sp)) * cw), dz = (at(i, j + sp) - at(i, j - sp)) / ((Math.min(ny - 1, j + sp) - Math.max(0, j - sp)) * ch), l = Math.hypot(dx, 1, dz);
    nm.setXYZ(j * nx + i, -dx / l, 1 / l, -dz / l);
  }
  return { canvas: c, geo, pw, ph, box };
}

// the sea lies this far below the cliff tops; the engine's ball meets it at the ground's height, the eye sees it fall
const SEA_Y = -10;
let seaAt = () => false;
let detBox = [0, 0, 0, 0], terrain = [], world = null, base = null, readMesh = null, readLines = null, greenRead = null;
// the grid's lines, a fixed hairline on the screen however near, by the fall under them: pale where the green is near
// flat, then yellow, orange and red
const gridMats = [["#eef8dc", 1, 0.42], ["#ffe45c", 1, 0.8], ["#ffa53a", 1.25, 0.9], ["#f2553c", 1.25, 0.95]].map(a => fatMaterial(...a));
// the ground under them is pulled towards the eye in depth (polygonOffset), so the lines are pulled further, or they
// lose the depth test and vanish wherever the green is seen at a slant
for (const m of gridMats) { m.polygonOffset = true; m.polygonOffsetFactor = -6; m.polygonOffsetUnits = -6; }
const flag = new THREE.Group();
{
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3 + CUP_D, 8).translate(0, 1.15 - CUP_D / 2, 0), toon({ color: lin("#f6f6ef") }));
  // two faces back to back on one material, so the number reads the right way round from either side
  const clothMat = new THREE.MeshToonMaterial({ gradientMap: toonRamp, color: 0xffffff });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46).translate(0.38, 2.06, 0), clothMat);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.46).rotateY(Math.PI).translate(0.38, 2.06, 0), clothMat);
  flag.userData.cloth = cloth;
  pole.castShadow = cloth.castShadow = back.castShadow = true;
  flag.add(pole, cloth, back); scene.add(flag);
}
const cup = new THREE.Group();
{
  const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, "#f4f2ea"); gr.addColorStop(0.3, "#e6e3d8"); gr.addColorStop(0.32, "#3a3a30"); gr.addColorStop(1, "#14140f");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  const top = 0.045;   // up to the detailed green, which floats a little over the ground
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(CUP_R, CUP_R, CUP_D + top, 40, 1, true).translate(0, (top - CUP_D) / 2, 0), new THREE.MeshBasicMaterial({ map: canvasTex(c), side: THREE.BackSide }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 40).rotateX(-Math.PI / 2).translate(0, -CUP_D, 0), new THREE.MeshBasicMaterial({ color: 0x0e0e0a }));
  cup.add(wall, floor); scene.add(cup);
}
// a white ring round the cup while putting, grown with distance so the cup reads from across the green
const cupMark = new THREE.Mesh(new THREE.RingGeometry(CUP_R + 0.012, CUP_R + 0.05, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
cupMark.renderOrder = 3; scene.add(cupMark);
const R = 0.042;
// the ground round the green is drawn this far over the true ground, and the rest can sit a centimetre over it between vertices
const DET_UP = 0.04, onDrawn = (x, y) => x > detBox[0] && x < detBox[2] && y > detBox[1] && y < detBox[3] ? DET_UP + 0.006 : 0.012;
// a white ball with dimples all over: rows of them, fewer towards the poles and widened there, so on the sphere they
// come out even; the same picture is its bump map, so each dimple catches the light
const ballTex = (() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 18; row++) {
    const lat = (row + 0.5) / 18 * Math.PI - Math.PI / 2, k = Math.max(0.12, Math.cos(lat)), n = Math.max(3, Math.round(36 * k)), y = (row + 0.5) / 18 * 256;
    for (let i = 0; i < n; i++) {
      const x = (i + (row % 2) * 0.5) / n * 512, gr = g.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, 6);
      gr.addColorStop(0, "rgb(206,206,200)"); gr.addColorStop(0.75, "rgb(232,232,228)"); gr.addColorStop(1, "rgb(255,255,255)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, Math.min(40, 6 / k), 6, 0, 0, 7); g.fill();
    }
  }
  return canvasTex(c);
})();
const ballBump = new THREE.CanvasTexture(ballTex.image);
const ball = new THREE.Group(), ballSpin = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), toon({ map: ballTex, bumpMap: ballBump, bumpScale: 0.001 }));
ballSpin.castShadow = true;
ball.add(ballSpin, new THREE.Mesh(new THREE.SphereGeometry(R * 1.14, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1b2416, side: THREE.BackSide })));
scene.add(ball);
const ballAt = new THREE.Vector3(), lastBall = new THREE.Vector3();

// shadows: real ones from the sun, unless the app's first frames come too slowly; then for the rest of the app's life no
// shadow map, and a soft dot on the ground under each tree, set off away from the sun, and one under the ball
let slow = false, probe = [], drewAt = 0, standing = [];
const blobTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.6, "rgba(0,0,0,.75)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return canvasTex(c, false);
})();
KEEP.add(blobTex);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x0c1a08, map: blobTex, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
blobMat.userData.shared = true;   // the trees' dots join each hole's world, which is thrown away with the hole; this stays
const blobGeo = shared(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
const ballShade = new THREE.Mesh(blobGeo, blobMat);
ballShade.renderOrder = 3; ballShade.visible = false; scene.add(ballShade);
// one instanced dot for every tree; it joins the woods, so a tree cleared from a view takes its dot with it
function blobs(trees) {
  const m = new THREE.InstancedMesh(blobGeo, blobMat, trees.length), o = new THREE.Object3D(), lx = -SUN.x / SUN.y, ly = SUN.z / SUN.y;
  trees.forEach(([x, y, r, ht], i) => {
    const k = Math.min(r, ht * 0.2);
    o.position.copy(W3(x + lx * k, y + ly * k, 0.12)); o.rotation.set(0, (i * 1.7) % TAU, 0); o.scale.set(r * 2.4, 1, r * 2.1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  });
  m.renderOrder = 3; m.userData.trees = trees; m.userData.mats = m.instanceMatrix.array.slice(); woods.push(m);
  return m;
}
// the gaps between frames drawn one after another, the first 24 of the app's life: a median over 45 ms (under about 22
// frames a second) turns the shadow map off
function timeFrame(now) {
  if (drewAt) probe.push(now - drewAt);
  drewAt = now;
  if (probe.length < 24) return;
  probe.sort((a, b) => a - b);
  if (probe[12] > 45) {
    slow = true; renderer.shadowMap.enabled = false;
    scene.traverse(o => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; });
    world.add(blobs(standing));
  }
  probe = null;
}

// the aim: for full shots a line along the ground to the target, seen over any rise, and the flight faint above it; a row
// of dots for putts
let aimLine = null, aimKey = "";
const aimMat = fatMaterial(YOU, 4, 0.95, false), arcMat = fatMaterial("#ffffff", 3, 0.75);
const dropAim = () => { if (!aimLine) return; aimLine.children.forEach(c => c.geometry.dispose()); scene.remove(aimLine); aimLine = null; };
const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: YOU_L, transparent: true, depthWrite: false, depthTest: false }));
ring.renderOrder = 4;
const MAXDOTS = 140;
const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }), MAXDOTS);
dots.renderOrder = 4; dots.frustumCulled = false;
const pin3 = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = YOU; g.strokeStyle = "#1d1a08"; g.lineWidth = 5; g.beginPath(); g.arc(32, 26, 20, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(22, 40); g.lineTo(32, 62); g.lineTo(42, 40); g.fill(); g.stroke();
  return canvasTex(c);
})(), depthTest: false, transparent: true }));
pin3.center.set(0.5, 0); pin3.renderOrder = 6;
pin3.geometry.userData.shared = true;   // every sprite shares this one geometry
scene.add(ring, dots, pin3);
const fieldG = new THREE.Group();
scene.add(fieldG);

// the green's drift: while putting, faint flecks of light slide slowly downhill over its shading, faster where it falls
// faster, each living a few seconds where the putt is (between the ball and the cup) and then lit again elsewhere. One
// Points mesh whose buffers are written in place each frame; gone at the strike, and never with reduced motion
const DRIFT_N = 240, DRIFT_SPEED = 6, DRIFT_MAX = 0.3;   // m/s for each unit of fall (1% falls at 6 cm/s), and the most
const driftP = new Float32Array(DRIFT_N * 4);            // each fleck's x and y (m), its age and its life (s)
const driftGeo = new THREE.BufferGeometry();
driftGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DRIFT_N * 3), 3).setUsage(THREE.DynamicDrawUsage));
driftGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(DRIFT_N * 3), 3).setUsage(THREE.DynamicDrawUsage));
driftGeo.userData.shared = true;
const fleckTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), gr = g.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, "#fff"); gr.addColorStop(0.45, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return canvasTex(c); })();
const drift = new THREE.Points(driftGeo, new THREE.PointsMaterial({ size: 0.11, map: fleckTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
drift.frustumCulled = false; drift.renderOrder = 3; drift.visible = false; scene.add(drift);
// the way and speed downhill on each cell of the green's read, m/s east and north; and the cells on the green
let flow = null;
function driftField(r) {
  flow = null;
  if (!r || reduce) return;
  const { nx, ny, atS, on } = r, v = new Float32Array(nx * ny * 2), cells = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, gx = (atS(i + 1, j) - atS(i - 1, j)) / (2 * CELLMM), gy = (atS(i, j + 1) - atS(i, j - 1)) / (2 * CELLMM), f = Math.hypot(gx, gy);
    const sp = Math.min(DRIFT_MAX, f * DRIFT_SPEED) / (f || 1);
    v[k * 2] = -gx * sp; v[k * 2 + 1] = -gy * sp;
    if (on[k]) cells.push(k);
  }
  flow = { r, v, cells: Int32Array.from(cells) };
  for (let n = 0; n < DRIFT_N; n++) { driftP[n * 4 + 3] = 1; driftP[n * 4 + 2] = 1 + Math.random(); }   // all lit afresh on the first frame
}
// a fleck lit again: on the green, near the line from the ball to the cup where it can
function relight(n, bx, by, px, py, rad) {
  const { r, cells } = flow;
  let x = 0, y = 0;
  for (let t = 0; t < 8; t++) {
    const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * rad, u = Math.random();
    x = bx + (px - bx) * u + Math.cos(a) * d; y = by + (py - by) * u + Math.sin(a) * d;
    const i = Math.round((x * 1000 - r.x0) / CELLMM), j = Math.round((y * 1000 - r.y0) / CELLMM);
    if (i >= 0 && j >= 0 && i < r.nx && j < r.ny && r.on[j * r.nx + i]) break;
    const k = cells[Math.floor(Math.random() * cells.length)];
    x = (r.x0 + (k % r.nx) * CELLMM) / 1000; y = (r.y0 + Math.floor(k / r.nx) * CELLMM) / 1000;
  }
  driftP[n * 4] = x; driftP[n * 4 + 1] = y; driftP[n * 4 + 2] = 0; driftP[n * 4 + 3] = 2.5 + Math.random() * 2.5;
}
function stepDrift(dt) {
  const { r, v } = flow, pos = driftGeo.attributes.position.array, col = driftGeo.attributes.color.array;
  const [bx, by] = ballM(), [px, py] = pinM(), rad = clamp(Math.hypot(px - bx, py - by) * 0.35, 2, 8);
  for (let n = 0; n < DRIFT_N; n++) {
    const o = n * 4;
    driftP[o + 2] += dt;
    let x = driftP[o], y = driftP[o + 1];
    const i = Math.round((x * 1000 - r.x0) / CELLMM), j = Math.round((y * 1000 - r.y0) / CELLMM), k = j * r.nx + i;
    if (driftP[o + 2] >= driftP[o + 3] || i < 0 || j < 0 || i >= r.nx || j >= r.ny || !r.on[k]) { relight(n, bx, by, px, py, rad); x = driftP[o]; y = driftP[o + 1]; }
    else { x += v[k * 2] * dt; y += v[k * 2 + 1] * dt; driftP[o] = x; driftP[o + 1] = y; }
    // in and out over its life, never bright
    const a = 0.32 * Math.sin(Math.PI * clamp(driftP[o + 2] / driftP[o + 3], 0, 1));
    pos[n * 3] = x; pos[n * 3 + 1] = G(x, y) + DET_UP + 0.02; pos[n * 3 + 2] = -y;
    col[n * 3] = a; col[n * 3 + 1] = a; col[n * 3 + 2] = a * 0.9;
  }
  driftGeo.attributes.position.needsUpdate = true; driftGeo.attributes.color.needsUpdate = true;
}

// a strip of the world past the hole, just under the ground: flat, unless a mountain hole's fall runs out past the
// hole's edge, when it is cut every 6 m within the fall's reach of the tee and follows it
function sheet(h, x0, x1, y0, y1) {
  const f = h.fall?.map(v => v / 1000), pos = [], idx = [];
  const cuts = (a, b, c) => { const o = [a]; if (f) for (let v = Math.ceil((c - f[2]) / 6) * 6; v < Math.min(b, c + f[2]); v += 6) if (v > a) o.push(v); return [...o, b]; };
  const xs = cuts(x0, x1, f?.[0]), ys = cuts(y0, y1, f?.[1]), n = xs.length, uv = [];
  for (const y of ys) for (const x of xs) { pos.push(x, G(x, y) - 0.08, -y); uv.push(x / TILE, y / TILE); }
  for (let j = 1; j < ys.length; j++) for (let i = 1; i < n; i++) { const a = (j - 1) * n + i - 1, c = a + n; idx.push(a, a + 1, c, c, a + 1, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// a tile of the hole's off ground for the land round it, TILE m square at 4 px a metre, that wraps: the paint's own
// colour, specks and patches at the density they have on the hole
const TILE = 64;
function offTile(h) {
  const c = h.env.colours, D = dressOf(h), b = h.bounds, area = (b[2] - b[0]) * (b[3] - b[1]) / 1e6, r = E.prng(E.hash32(h.day, 78));
  const cv = document.createElement("canvas"); cv.width = cv.height = TILE * 4; const g = cv.getContext("2d"), k = 4;
  g.fillStyle = c.off; g.fillRect(0, 0, cv.width, cv.height);
  const wrap = (x, y, rx, ry, a) => { for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) { g.beginPath(); g.ellipse(x + dx * cv.width, y + dy * cv.height, rx, ry, a, 0, 7); g.fill(); } };
  const n = Math.round(2600 / area * TILE * TILE);
  for (let i = 0; i < n; i++) {
    const kind = r() % 3; g.fillStyle = kind === 0 ? "rgba(0,0,0,.10)" : kind === 1 ? "rgba(255,240,180,.08)" : c.speck;
    wrap(r() % cv.width, r() % cv.height, (600 + r() % 1800) / 1000 * k, (400 + r() % 1000) / 1000 * k, (r() % 314) / 100);
  }
  if (D.patches) {
    const [pn, colour, size] = D.patches, m = Math.round(pn / area * TILE * TILE); g.fillStyle = colour;
    for (let i = 0; i < m; i++) wrap(r() % cv.width, r() % cv.height, size * (500 + r() % 600) / 1000 * k, size * (250 + r() % 300) / 1000 * k, (r() % 314) / 100);
  }
  const t = canvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildWorld(h) {
  if (world) dispose(world);
  world = new THREE.Group(); scene.add(world);
  const D = dressOf(h), hor = daylight(h, D), c = h.env.colours, b = h.bounds, bm = b.map(v => v / 1000), cx = (bm[0] + bm[2]) / 2, cy = (bm[1] + bm[3]) / 2, inset = 1;
  // the sea: the side it lies on, and where the ground drops under it (the coast's run, out past the hole both ways)
  const C = coast(h), side = C?.side || 0, edge = C?.edge, seas = C?.seas || [];
  seaAt = C ? C.seaAt : () => false;
  waterL = waterLook(h);
  // the world past the hole, in four strips round it (none on the sea side, the end ones only up to the coast), open
  // where the hole's own ground lies so hollows show through; its ground is a tile of the hole's own off ground (the
  // same colour, specks and patches, the same grain), so the hole's edge is not a rectangle on the land
  const fm = groundMaterial(offTile(h), TILE / 2.5, TILE / 2.5), far = 3500;
  const strips = [[cx - far, bm[0] + inset, cy - far, cy + far], [bm[2] - inset, cx + far, cy - far, cy + far],
    [side < 0 ? C.xBot : bm[0] + inset, side > 0 ? C.xBot : bm[2] - inset, cy - far, bm[1] + inset], [side < 0 ? C.xTop : bm[0] + inset, side > 0 ? C.xTop : bm[2] - inset, bm[3] - inset, cy + far]];
  if (side) strips.splice(side > 0 ? 1 : 0, 1);
  groundHole = h;
  const around = new THREE.Mesh(merge(strips.map(s => sheet(h, ...s))), fm);
  around.receiveShadow = true; world.add(around);
  if (side) {
    const sm = new THREE.MeshPhongMaterial({ color: lin(c.water), specular: 0x9fc8e8, shininess: 50, normalMap: ripples, normalScale: new THREE.Vector2(0.6, 0.6) });
    for (const l of seas) {
      const sh = new THREE.Shape(); for (let i = 0; i < l.pts.length; i += 2) sh[i ? "lineTo" : "moveTo"](l.pts[i] / 1000, l.pts[i + 1] / 1000);
      world.add(new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, SEA_Y, 0), sm));
    }
    // the open sea past the hole's edge, and past the sea's last rows up to the coast's run
    // each rectangle's ripples tiled in metres, as the sea's own shapes tile theirs, so they meet without a seam
    const rect = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, SEA_Y, -(y0 + y1) / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i)); return new THREE.Mesh(g, sm); };
    world.add(rect(...(side > 0 ? [89, cx + far] : [cx - far, -89]), cy - far, cy + far));
    for (const [xc, y0, y1] of [[C.xTop, C.yTop, cy + far], [C.xBot, cy - far, C.yBot]]) { const [a, b] = side > 0 ? [xc, 89] : [-89, xc]; if (b > a) world.add(rect(a, b, y0, y1)); }
    // the cliff face: along the hole's edge where the land runs up to it, and past the hole along the coast's run
    const pos = [], d = SEA_Y - 3, span = (a, b, s) => { const o = []; for (let y = a; y < b; y += s) o.push(y); return [...o, b]; };
    const face = (x, ys, top) => { for (let i = 1; i < ys.length; i++) { const t0 = top(ys[i - 1]), t1 = top(ys[i]); if (t0 > d || t1 > d) pos.push(A3(x, ys[i - 1], t0), A3(x, ys[i - 1], d), A3(x, ys[i], t1), A3(x, ys[i], t1), A3(x, ys[i - 1], d), A3(x, ys[i], d)); } };
    face(C.xBot, span(cy - far, bm[1], 50), () => -0.08);
    face(edge, span(bm[1], bm[3], 2), y => seaAt(edge - side * 0.5, y) ? d : G(edge, y));
    face(C.xTop, span(bm[3], cy + far, 50), () => -0.08);
    const wall = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(pos), toon({ color: lin(c.rock), side: THREE.DoubleSide }));
    wall.geometry.computeVertexNormals(); world.add(wall);
  }
  // a vertex about every 1.25 m, so a fairway's rolls show from the tee, but no more than about 64 000 squares on the
  // biggest holes (then up to 1.45 m)
  base = paintPlane(b, 8, 4096, (g, hts) => paintGround(g, h, hts), clamp(Math.sqrt((bm[2] - bm[0]) * (bm[3] - bm[1]) / 64000), 1.25, 2));
  const baseMesh = new THREE.Mesh(base.geo, groundMaterial(canvasTex(base.canvas), base.pw / 2.5, base.ph / 2.5)); baseMesh.receiveShadow = true;
  const gb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of h.layers) if (l.s === E.GREEN) { gb[0] = Math.min(gb[0], l.bb[0]); gb[1] = Math.min(gb[1], l.bb[1]); gb[2] = Math.max(gb[2], l.bb[2]); gb[3] = Math.max(gb[3], l.bb[3]); }
  const box = [gb[0] - 12000, gb[1] - 12000, gb[2] + 12000, gb[3] + 12000];
  const det = paintPlane(box, 60, 2048, (g, hts) => paintGround(g, h, hts), 0.4);
  det.geo.translate(0, DET_UP, 0); detBox = box.map(v => v / 1000);
  const detMesh = new THREE.Mesh(det.geo, groundMaterial(canvasTex(det.canvas), det.pw / 2.5, det.ph / 2.5)); detMesh.receiveShadow = true;
  detMesh.material.polygonOffset = true; detMesh.material.polygonOffsetFactor = -2; detMesh.material.polygonOffsetUnits = -2;
  greenRead = readGreen(h); driftField(greenRead);
  const read = paintPlane(box, 80, 2048, g => paintRead(g, h, greenRead), 0.4);
  read.geo.translate(0, DET_UP + 0.005, 0);
  readMesh = new THREE.Mesh(read.geo, new THREE.MeshLambertMaterial({ map: canvasTex(read.canvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  readMesh.material.onBeforeCompile = sh => cutCup(sh);
  readMesh.renderOrder = 2; readMesh.visible = false;
  const lift = (segs, up = 0.02) => { const o = []; for (let i = 0; i < segs.length; i += 4) { const a = W3(segs[i] / 1000, segs[i + 1] / 1000, DET_UP + up), b = W3(segs[i + 2] / 1000, segs[i + 3] / 1000, DET_UP + up); o.push(a.x, a.y, a.z, b.x, b.y, b.z); } return o; };
  readLines = new THREE.Group(); readLines.visible = false;
  gridLines(greenRead).forEach((segs, k) => { if (segs.length) readLines.add(fatLine(lift(segs, 0.014), gridMats[k])); });
  world.add(baseMesh, detMesh, readMesh, readLines);
  terrain = [baseMesh, detMesh];
  // the water, as waterLook softens it: each shore's loop one flat sheet at its level, an island cut out of it; each
  // stream's run a ribbon that follows the ground, from its box's level over its first six metres
  const wm = new THREE.MeshPhongMaterial({ color: lin(D.water?.[0] || c.water), specular: 0xbfe4ff, shininess: 70, normalMap: ripples, normalScale: new THREE.Vector2(0.45, 0.45), transparent: true, opacity: 0.9 });
  for (const l of waterL.loops) {
    if (l.hole) continue;
    const sh = new THREE.Shape(); l.pts.forEach(([x, y], i) => sh[i ? "lineTo" : "moveTo"](x, y));
    for (const o of waterL.loops) if (o.hole && ptIn(l.pts, ...o.pts[0])) { const p = new THREE.Path(); o.pts.forEach(([x, y], i) => p[i ? "lineTo" : "moveTo"](x, y)); sh.holes.push(p); }
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, 0.05 + l.level, 0), wm);
    w.receiveShadow = true; world.add(w);
  }
  for (const r of waterL.runs) {
    const pos = [], uv = [], idx = [], cols = Math.max(2, Math.ceil(r.w * 2)) + 1, [ux, uy] = r.u, nx_ = -uy, ny_ = ux;
    r.rows.forEach(([hw, x, y], j) => {
      const t = Math.hypot(x - r.from[0], y - r.from[1]) * Math.sign((x - r.from[0]) * ux + (y - r.from[1]) * uy), k = clamp(t / 6, 0, 1), ease = k * k * (3 - 2 * k);
      for (let i = 0; i < cols; i++) {
        const s = (i / (cols - 1) * 2 - 1) * hw, px = x + nx_ * s, py = y + ny_ * s;
        pos.push(px, r.level + (G(px, py) - r.level) * ease + 0.07, -py); uv.push(px, py);
      }
      if (j) for (let i = 1; i < cols; i++) { const a = (j - 1) * cols + i - 1, b = a + cols; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const w = new THREE.Mesh(g, wm); w.receiveShadow = true; world.add(w);
  }
  const trees = h.trees.map(([x, y, r, ht]) => [x / 1000, y / 1000, r / 1000, ht / 1000]);
  // trees past the hole's edge, for the eye only: the engine never reaches them
  const rnd = E.prng(E.hash32(h.day, 0x6661)), M = 170, [keepPct, r0, rs, h0, hs] = D.outer;
  for (let x = bm[0] - M; x < bm[2] + M; x += 10) for (let y = bm[1] - M; y < bm[3] + M; y += 10) {
    const tx = x + (rnd() % 700) / 100, ty = y + (rnd() % 700) / 100, keep = rnd() % 100, r = r0 + (rnd() % 100) / 100 * rs, ht = h0 + (rnd() % 100) / 100 * hs;
    if ((tx > bm[0] && tx < bm[2] && ty > bm[1] && ty < bm[3]) || (side && seaAt(tx + side * 4, ty))) continue;
    if (keep < keepPct) trees.push([tx, ty, r, ht]);
  }
  woods = []; standing = trees; fileTrees(trees); world.add(...forest(trees, h.env.id));
  world.add(decorate(h, trees, side, hor));
  if (slow) world.add(blobs(trees));
  flag.position.copy(U3(h.pin[0], h.pin[1]));
  cup.position.copy(flag.position); cupU.cupC.value.set(flag.position.x, flag.position.z);
  cupMark.position.copy(flag.position).setY(flag.position.y + DET_UP + 0.008);
  const fc = document.createElement("canvas"); fc.width = 128; fc.height = 82; const fg = fc.getContext("2d");
  fg.fillStyle = "#e5483b"; fg.fillRect(0, 0, 128, 82); fg.fillStyle = "#fff"; fg.textAlign = "center"; fg.font = "600 52px Oswald, 'Arial Narrow', sans-serif"; fg.fillText(String(h.no === null ? +E.dateOf(h.day).slice(8) : h.no + 1), 64, 60);
  const cl = flag.userData.cloth; if (cl.material.map) cl.material.map.dispose(); cl.material.map = canvasTex(fc); cl.material.needsUpdate = true;
}

// ------------------------------------------------------------ state: one hole on screen at a time

let opts = null, els = {}, stage = null, mounted = false;
let hole = null, st = null, inputs = [], club = 0, mode = "play", lines = [], friends = [], stepK = 1, dale = null;
let aimRad = 0, tgt = 100, drag = null, flight = null, fly = null, goal = null, swing = null, line = [];
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const orbit = { theta: 0, phi: 0.9, r: 400, target: new THREE.Vector3() };
let W = 1, H = 1, awake = 0;
const wake = (ms = 400) => { awake = Math.max(awake, performance.now() + ms); };
const $ = k => els[k];

const ballM = () => [st.x / 1e6, st.y / 1e6];
const pinM = () => [hole.pin[0] / 1e6, hole.pin[1] / 1e6];
const aimInput = a => ((Math.round(a / (2 * Math.PI) * 4096) % 4096) + 4096) % 4096;
const putting = () => club === E.PUTTER;
const maxCarry = () => E.carryOf(hole, st, club, 1000, heightOf()) / 1000;
const aiming = () => !!(mode === "play" && st && !st.over && !flight && !fly);

// the line of play, tee through each join to the pin, sampled every 2 m
function centreline() {
  const pts = [[hole.tee[0] / 1e6, hole.tee[1] / 1e6]];
  for (const j of hole.joins.slice(1)) { const p = [j.x / 1000, j.y / 1000], q = pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1) pts.push(p); }
  pts.push(pinM());
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
// a first line: at the pin if the club reaches it, else down the line of play where the club comes down
function firstLine() {
  const [bx, by] = ballM(), [px, py] = pinM(), toPin = Math.hypot(px - bx, py - by);
  if (putting()) { aimRad = Math.atan2(px - bx, py - by); tgt = Math.min(toPin, E.putterRange(hole, st) / 1000); return; }
  const carry = maxCarry();
  let t = [px, py], d = toPin;
  if (toPin > carry * 1.02) {
    let i0 = 0, best = Infinity;
    line.forEach(([x, y], i) => { const dd = Math.hypot(x - bx, y - by); if (dd < best) { best = dd; i0 = i; } });
    let pick = null, err = Infinity;
    for (let i = i0; i < line.length; i++) { const e = Math.abs(Math.hypot(line[i][0] - bx, line[i][1] - by) - carry * 0.92); if (e < err) { err = e; pick = line[i]; } }
    if (pick) { t = pick; d = Math.hypot(t[0] - bx, t[1] - by); }
  }
  aimRad = Math.atan2(t[0] - bx, t[1] - by); tgt = clamp(d, 5, carry);
}

const treesNear = (x, y, d) => hole.trees.filter(([tx, ty]) => Math.abs(tx / 1000 - x) < d && Math.abs(ty / 1000 - y) < d).map(([tx, ty, r, ht]) => [tx / 1000, ty / 1000, r / 1000, ht / 1000]);
const clearAt = (x, y, h, near) => near.every(([tx, ty, r, ht]) => h > ht + 2 || Math.hypot(x - tx, y - ty) > r + 2);
function blocked(ax, ay, bx, by, near) {
  const vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
  return near.some(([tx, ty]) => { const u = clamp(((tx - ax) * vx + (ty - ay) * vy) / L2, 0, 1); return Math.hypot(ax + vx * u - tx, ay + vy * u - ty) < 0.9; });
}
const addressGoal = () => { const g = viewGoal(); clearView(g); return g; };
// the views the camera button turns through for a full shot, kept on the phone: behind the ball, high behind it with
// the whole line in sight, and high over where it comes down. A putt has its own
const VIEWS = ["behind the ball", "high behind the ball", "over where it lands"], VIEW_KEY = "dales-view";
let view = (() => { try { return clamp(Math.round(+localStorage.getItem(VIEW_KEY)) || 0, 0, VIEWS.length - 1); } catch (e) { return 0; } })();
function nextView() {
  view = (view + 1) % VIEWS.length;
  try { if (view) localStorage.setItem(VIEW_KEY, String(view)); else localStorage.removeItem(VIEW_KEY); } catch (e) { /* private mode: this visit only */ }
}
// the tops of the crowns standing near a point (m), above the ground there
const crownsOver = (x, y, d) => Math.max(0, ...standing.filter(([tx, ty, r]) => Math.abs(tx - x) < d + r && Math.abs(ty - y) < d + r && Math.hypot(tx - x, ty - y) < d + r).map(([tx, ty, , ht]) => G(tx, ty) + ht - G(x, y)));
// how high (m over the ball) a camera `back` m behind it must be to see over every crown ahead to a spot `D` m down the
// aim, 0.4 m over the ground there: the green on a par 3 ringed by trees, the fairway past a copse. Crowns the view
// clears anyway (back by the ball) are left out
function seeOver(bx, by, ux, uy, back, D) {
  const hb = G(bx, by), hp = G(bx + ux * D, by + uy * D) + 0.4 - hb, total = back + D;
  let need = 0;
  for (const [tx, ty, r, ht] of standing) {
    const u = (tx - bx) * ux + (ty - by) * uy;
    if (u < 4 || u > D - 1) continue;
    if (Math.abs((tx - bx) * uy - (ty - by) * ux) > r + 0.3) continue;
    const f = (back + u) / total, top = G(tx, ty) + ht - hb + 0.3;
    need = Math.max(need, (top - hp * f) / (1 - f));
  }
  return need;
}
// the pitch that puts the ball `under` radians under the middle of the screen, unless that would push a spot `D` m on
// (`rise` m over the ball) off the top; and the point 50 m along it the camera looks at
function lookFrom(pos, dir, up, back, D, rise) {
  const half = camera.fov / 2 * Math.PI / 180, ball = Math.atan2(up, back), far = Math.atan2(up - rise, back + D);
  const down = Math.min(ball - 15 * Math.PI / 180, far + half - 0.06);
  return pos.clone().addScaledVector(dir, Math.cos(down) * 50).add(new THREE.Vector3(0, -Math.sin(down) * 50, 0));
}
function viewGoal() {
  const [bx, by] = ballM(), b = W3(bx, by), dir = new THREE.Vector3(Math.sin(aimRad), 0, -Math.cos(aimRad));
  if (view === 2 && !putting()) {
    // high over where the ball comes down, still facing down the line, above any crowns there
    const ux = Math.sin(aimRad), uy = Math.cos(aimRad), tx = bx + ux * tgt, ty = by + uy * tgt;
    const up = Math.max(34, ...treesNear(tx, ty, 36).map(t => t[3] + 10));
    return { pos: W3(tx - ux * 30, ty - uy * 30, up), look: W3(tx + ux * 4, ty + uy * 4, 0), rate: 3 };
  }
  if (putting()) {
    // higher and looking down the line, framing the ball, where the putt should stop and the cup together
    const [px, py] = pinM(), ux = Math.sin(aimRad), uy = Math.cos(aimRad), tx = bx + ux * tgt, ty = by + uy * tgt;
    const L = Math.max(1, tgt, Math.hypot(px - bx, py - by)), back = 2.2 + L * 0.42, up = clamp(1.4 + L * 0.45, 1.6, 10);
    return { pos: b.clone().addScaledVector(dir, -back).setY(b.y + up), look: b.clone().lerp(W3((tx + px) / 2, (ty + py) / 2), 0.55), rate: 4 };
  }
  // under tall trees: low, under the crowns, and pulled in until no trunk stands between camera and ball
  const near = treesNear(bx, by, 12), woods = st.lie === E.OFF && hole.env.trees.height[0] > 8;
  if (woods) {
    let back = 4;
    for (const k of [4, 3, 2.2, 1.5, 1]) { back = k; if (!blocked(bx - Math.sin(aimRad) * k, by - Math.cos(aimRad) * k, bx, by, near)) break; }
    const lk = b.clone().addScaledVector(dir, 30);
    return { pos: b.clone().addScaledVector(dir, -back).setY(b.y + 1.4), look: W3(lk.x, -lk.z, 0.9), rate: 4 };
  }
  // the longer the club, the higher and further back, so where it comes down is seen about 6 degrees down rather than
  // squashed onto the horizon; turned down so the ball sits 15 degrees under the middle, clear of the buttons. Set by the
  // club, not the target, so the view holds still while the target is dragged. High behind: about three times as high
  // and half as far back again, so the whole flight and where it comes down are seen from above
  const d = clamp(maxCarry(), 20, 260), ux = Math.sin(aimRad), uy = Math.cos(aimRad), [px, py] = pinM(), high = view === 1;
  const reach = Math.min(d, Math.hypot(px - bx, py - by)), D = !st.strokes && hole.par === 3 ? Math.hypot(px - bx, py - by) : reach;
  const full = high ? 8 + d * 0.3 : 4 + d * 0.2;
  let back = full, up = high ? 6 + d * 0.3 : 1.5 + d * 0.12;
  for (const k of [1, 0.7, 0.5, 0.35]) { back = full * k; if (!blocked(bx - ux * back, by - uy * back, bx, by, near)) break; }
  // high enough to see over the crowns ahead to where it comes down (on a par 3's tee, to the green), up to 40 m over the
  // ball; and never inside a crown where it stands
  up = Math.max(up, Math.min(40, seeOver(bx, by, ux, uy, back, D)), crownsOver(bx - ux * back, by - uy * back, 1.5) + 2);
  const pos = b.clone().addScaledVector(dir, -back).setY(b.y + up);
  return { pos, look: lookFrom(pos, dir, up, back, D, G(bx + ux * D, by + uy * D) - G(bx, by)), rate: 4 };
}
const snapAddress = () => { goal = null; const g = addressGoal(); camPos.copy(g.pos); camLook.copy(g.look); wake(); };

// ------------------------------------------------------------ the loop: it draws only while something moves, and stops
// for good once the screen holding the canvas has gone

let last = performance.now(), clock = 0, raf = 0;
const tmp = new THREE.Object3D();
function loop(now) {
  if (!mounted) return;
  if (!cv.isConnected) { unmount(); return; }
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!hole) return;
  const putView = aiming() && putting(), drifting = !!(flow && putView && mode === "play" && !st.holed);
  if (!(now < awake || flight || fly || goal || swing || ringsLive() || drifting || fieldMoving())) { drewAt = 0; return; }
  clock += dt;
  if (fly) stepFly(now);
  if (flight) stepFlight(now, dt);
  stepRings(now);
  if (swing) { if (swing.prev) swing.vsync = Math.min(swing.vsync, Math.max(4, now - swing.prev)); swing.prev = now; stepSwing(now); }
  if (mode === "field") stepField(now);
  stepBursts(now); stepTrail(now); stepFlash(now);
  // a full swing on a still hole: only the meter moves, so the 3D frame is left as it was and the needle keeps the
  // screen's own pace, however slowly this phone draws the hole
  if (swing && !swing.putt && sceneStill()) { shown(swing); return; }
  if (goal) {
    const k = reduce ? 1 : 1 - Math.exp(-dt * goal.rate);
    camPos.lerp(goal.pos, k); camLook.lerp(goal.look, k);
    if (camPos.distanceTo(goal.pos) < 0.02 && camLook.distanceTo(goal.look) < 0.02) goal = null;
  }
  if (mode === "field") {
    // the view follows the shot shown: it glides to frame where the balls start and finish, putts close in
    const fr = anim?.frame;
    if (fr) { const k = reduce ? 1 : 1 - Math.exp(-dt * 2.5); orbit.target.lerp(fr.target, k); if (!orbit.held) orbit.r += (fr.r - orbit.r) * k; }
    const o = orbit, s = Math.sin(o.phi);
    camera.position.set(o.target.x + o.r * s * Math.sin(o.theta), o.r * Math.cos(o.phi), o.target.z + o.r * s * Math.cos(o.theta));
    camera.position.y = outOfCrowns(camera.position.x, -camera.position.z, camera.position.y);
    camera.lookAt(o.target);
    shadowOver(o.target.x, o.target.z, Math.min(320, o.r * 0.8));
  } else {
    const floorY = G(camPos.x, -camPos.z) + 0.5;
    if (camPos.y < floorY) camPos.y = floorY;
    camPos.y = outOfCrowns(camPos.x, -camPos.z, camPos.y);
    camera.position.copy(camPos);
    const ko = kickOffset(now); if (ko) camera.position.add(ko);
    camera.lookAt(camLook);
    stepPunch(now);
    const f = flight ? ballAt : camLook;
    shadowOver((camera.position.x + f.x) / 2, (camera.position.z + f.z) / 2, putView ? 40 : 120);
  }
  sky.position.copy(camera.position);
  if (!reduce) ripples.offset.set(clock * 0.004, clock * 0.0025);
  if (readMesh) readLines.visible = readMesh.visible = mode === "play" && (putView || (swing?.putt ?? false) || !!flight?.putt);
  // the drift runs while the putt is lined up and the meter runs, and stops at the strike
  drift.visible = !!(flow && mode === "play" && !flight && !st.holed && (putView || swing?.putt));
  if (drift.visible) stepDrift(dt);
  preview();
  // the flag stays in for a long putt, so the cup can be found, and comes out from close in
  const from = flight?.before || st, close = E.distMM(from.x, from.y, hole.pin[0], hole.pin[1]) < 2500;
  flag.visible = !(mode === "play" && (putView || flight?.putt) && close);
  cupMark.visible = mode === "play" && (putView || !!flight?.putt) && !st.holed;
  if (cupMark.visible) { const k = Math.max(1, camera.position.distanceTo(cupMark.position) / 4); cupMark.scale.set(k, 1, k); }
  flag.scale.setScalar(Math.max(1, camera.position.distanceTo(flag.position) / 32));
  // the ball sits on the ground at any size, and turns as it rolls
  const s = Math.max(1, camera.position.distanceTo(ballAt) / 12);
  const under = G(ballAt.x, -ballAt.z) - ballAt.y, lift = onDrawn(ballAt.x, -ballAt.z) * clamp(1 - under / 0.02, 0, 1);   // gone once it drops in the cup
  ball.scale.setScalar(s); ball.position.set(ballAt.x, ballAt.y + R * s + lift, ballAt.z);
  if (st.holed && !flight) ball.visible = mode === "play" && s < 1.5;   // from far off a grown ball would not fit the cup
  const dx = ballAt.x - lastBall.x, dz = ballAt.z - lastBall.z, moved = Math.hypot(dx, dz);
  if (moved > 1e-5 && moved < 20 && ballAt.y - G(ballAt.x, -ballAt.z) < 0.02) ballSpin.rotateOnWorldAxis(new THREE.Vector3(dz, 0, -dx).normalize(), moved / (R * s));
  lastBall.copy(ballAt);
  ballShade.visible = slow && ball.visible && under < 0.01;
  if (ballShade.visible) { ballShade.position.set(ballAt.x, ballAt.y + under + onDrawn(ballAt.x, -ballAt.z), ballAt.z); ballShade.scale.setScalar(R * 3 * s); }
  hudWind(); if (mapOn) drawMini();
  renderer.render(scene, camera);
  if (swing) shown(swing);
  if (probe) timeFrame(now);
}

function stepFly(now) {
  const f = fly, u = clamp((now - f.t0) / f.dur, 0, 1), e = u * u * (3 - 2 * u), at = s => line[clamp(Math.round(s / 2), 0, line.length - 1)];
  const s = e * f.L, p = at(s - 40), q = at(s + 70);
  camPos.copy(W3(p[0], p[1], 34)); camLook.copy(W3(q[0], q[1], 0));
  if (u >= 1) { fly = null; snapAddress(); hud(); }
}

function stepFlight(now, dt) {
  // a frame's timestamp can come a moment before the shot was struck: never read before the first point
  const f = flight, i = clamp(Math.floor((now - f.t0) / 1000 * 75), 0, f.n - 1), a = f.arr, end = i >= f.n - 1;
  ballAt.set(a[i * 3], a[i * 3 + 1] + (f.hop[i] || 0), a[i * 3 + 2]);
  if (trail) trail.mesh.geometry.setDrawRange(0, Math.min(trail.segs, Math.floor(i / trail.step)) * 6);
  stepStreak(f, i);
  while (f.bounce < f.bounces.length && i >= f.bounces[f.bounce][0]) {
    const [j, g, ev] = f.bounces[f.bounce++];
    if (ev === 2) { F.knock(g); haptic("LIGHT"); shakeTree(ballAt, g); } else if (ev === 4) { F.rim(g); haptic("LIGHT"); } else touchDown(f, j, g, now);
  }
  // after it comes down, a long run is followed: the view closes in behind it, never under the ground
  if (f.cut && !f.putt && !reduce) {
    const to = ballAt.clone().sub(camPos).setY(0), d = to.length();
    if (d > 38) { camPos.addScaledVector(to.normalize(), (d - 38) * (1 - Math.exp(-dt * 3))); camPos.y = Math.max(camPos.y, ballAt.y + 4); }
  }
  if (end && !f.endAt) {
    f.endAt = now;
    streak.visible = false;
    if (f.holed) { cupRipple(now); F.cup(); hapticSuccess(); celebrate(now, f.cup); }
    if (f.sea) { F.land("sea"); haptic("MEDIUM"); landFx("sea", ballAt, E.SEA, 1.2, null, now, true); }
  }
  if (end && f.holed) {
    const t = now - f.endAt, u = clamp(t / 230, 0, 1), m = 1 - (1 - clamp(t / 300, 0, 1)) ** 2, b = clamp((t - 230) / 260, 0, 1);
    f.sink ||= inCup();
    ballAt.x = f.cup.x + (f.sink.x - f.cup.x) * m; ballAt.z = f.cup.z + (f.sink.z - f.cup.z) * m;
    ballAt.y = cup.position.y - CUP_D * u * u + (b > 0 && b < 1 ? 0.025 * Math.sin(b * Math.PI) * (1 - b) : 0);
  }
  if (f.chase && i >= f.cutAt && !f.cut) { f.cut = true; camPos.copy(f.landCam); camLook.copy(ballAt); }
  if (f.putt && !reduce) {
    const k = 1 - Math.exp(-dt * 2.2), toward = end ? f.cupCam : ballAt.clone().addScaledVector(f.dir, -1.9).setY(ballAt.y + 0.75);
    camPos.lerp(toward, k);
  }
  camLook.lerp(end && f.holed ? f.cup : ballAt, reduce ? 1 : 1 - Math.exp(-dt * 7));
  if (end && now - f.endAt > (f.holed ? 1900 : 650)) { flight = null; f.done(); }
}

// ------------------------------------------------------------ the feel of a shot
// Everything here is for the eye only, never the engine's, and none of it is drawn under reduced motion. Sizes are in
// metres, grown with the camera's distance (far) so a burst 50 m off still reads, the way the ball itself is grown.
const far = at => Math.max(1, (camera.position.distanceTo(at) / 12) ** 0.7);
const WHITE = new THREE.Color(0xffffff);

// rings that spread over the ground: from the cup when a ball drops, on water where it goes in, a shock round the ball
// struck hard; four in turn, each able to wait a moment before it starts
const ringGeo = new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2);
const rings = [0, 1, 2, 3].map(() => {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: YOU_L, transparent: true, depthWrite: false }));
  m.renderOrder = 4; m.visible = false; scene.add(m);
  return { m, t0: 0, size: 1, dur: 1100, peak: 1, fast: false };
});
let ringNext = 0;
function splash(now, at, size = 1, colour = YOU_L, { dur = 1100, peak = 1, delay = 0, fast = false, glow = false } = {}) {
  if (reduce) return;
  const g = rings[ringNext++ % rings.length], mat = g.m.material;
  Object.assign(g, { t0: now + delay, size, dur, peak, fast });
  mat.color.copy(colour); mat.blending = glow ? THREE.AdditiveBlending : THREE.NormalBlending; mat.opacity = 0;
  g.m.position.copy(at).setY(at.y + 0.03); g.m.scale.setScalar(0.01); g.m.visible = true; wake(delay + dur);
}
const cupRipple = now => splash(now, flag.position);
const ringsLive = () => rings.some(g => g.m.visible);
function stepRings(now) {
  for (const g of rings) {
    if (!g.m.visible) continue;
    const u = (now - g.t0) / g.dur;
    if (u >= 1) { g.m.visible = false; continue; }
    if (u < 0) continue;
    // a shock races out and slows; a splash spreads steadily
    g.m.scale.setScalar((g.fast ? 0.1 + 0.9 * (1 - (1 - u) ** 3) : 0.08 + u * 0.5) * g.size);
    g.m.material.opacity = g.peak * (g.fast ? (1 - u) ** 2 : 1 - u);
  }
}

// bursts: bits of the ground thrown up that fall back and lie (bits), spray or dust that hangs and spreads (cloud), and
// sparks of light (glow). Twelve in turn, so a strike's can still be in the air when the landing's starts; each is one
// Points, drawn only while it lives. Stepped by the frame's time with drag, so leaves and dust can drift
const BURST_N = 64;
const burstMat = (map, glow) => new THREE.PointsMaterial({ size: 0.06, map, vertexColors: true, transparent: true, depthWrite: false, alphaTest: glow === null ? 0.2 : 0, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
const bursts = Array.from({ length: 12 }, () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BURST_N * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(BURST_N * 3), 3));
  const mats = { bits: burstMat(dotTex, null), cloud: burstMat(fleckTex, false), glow: burstMat(fleckTex, true) };
  const p = new THREE.Points(g, mats.bits);
  p.visible = false; p.frustumCulled = false; p.renderOrder = 3; scene.add(p);
  return { p, mats, look: "bits", t0: 0, last: 0, n: 0, life: 700, grav: 9.8, drag: 0, floor: 0, alpha: 1, size: 0.06, grow: 0, v: new Float32Array(BURST_N * 3) };
});
let burstNext = 0;
function burst(at, colour, { n = 16, dir = null, up = 2.2, spread = 1.2, size = 0.06, life = 700, grav = 9.8, drag = 0, look = "bits", alpha = 1, grow = 0, jitter = 0.12, mix = null, delay = 0, scale = 1, floor = at.y + 0.02 } = {}) {
  n = Math.min(Math.round(n), BURST_N);
  if (reduce || n < 1) return;
  const P = bursts[burstNext++ % bursts.length], pos = P.p.geometry.attributes.position, col = P.p.geometry.attributes.color, c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, r = Math.random() * spread * scale;
    pos.setXYZ(i, at.x, at.y + 0.02, at.z);
    P.v[i * 3] = Math.cos(a) * r + (dir ? dir.x * spread * scale : 0); P.v[i * 3 + 1] = up * scale * (0.5 + Math.random() * 0.7); P.v[i * 3 + 2] = Math.sin(a) * r + (dir ? dir.z * spread * scale : 0);
    c.copy(mix && Math.random() < 0.5 ? mix[Math.floor(Math.random() * mix.length)] : colour).offsetHSL(0, 0, (Math.random() - 0.5) * jitter); col.setXYZ(i, c.r, c.g, c.b);
  }
  pos.needsUpdate = col.needsUpdate = true; P.p.geometry.setDrawRange(0, n);
  P.p.material = P.mats[look];
  Object.assign(P, { look, n, life, grav, drag, alpha, grow, floor, t0: performance.now() + delay, size: size * Math.max(1, camera.position.distanceTo(at) / 12) });
  P.last = P.t0; P.p.material.size = P.size; P.p.material.opacity = delay ? 0 : alpha; P.p.visible = true; wake(delay + life);
}
function stepBursts(now) {
  for (const P of bursts) {
    if (!P.p.visible) continue;
    const u = (now - P.t0) / P.life;
    if (u >= 1) { P.p.visible = false; continue; }
    if (u < 0) continue;
    const dt = Math.min(0.05, Math.max(0, now - P.last) / 1000), k = Math.exp(-P.drag * dt), pos = P.p.geometry.attributes.position, a = pos.array, v = P.v;
    P.last = now;
    for (let i = 0; i < P.n * 3; i += 3) {
      if (!v[i] && !v[i + 1] && !v[i + 2]) continue;
      v[i] *= k; v[i + 2] *= k; v[i + 1] = v[i + 1] * k - P.grav * dt;
      a[i] += v[i] * dt; a[i + 1] += v[i + 1] * dt; a[i + 2] += v[i + 2] * dt;
      // a bit that falls is back down where it started and lies there; a cloud (grav under nought) rises
      if (P.grav > 0 && a[i + 1] < P.floor) { a[i + 1] = P.floor; v[i] = v[i + 1] = v[i + 2] = 0; }
    }
    pos.needsUpdate = true;
    P.p.material.opacity = P.alpha * (P.look === "bits" ? 1 - u * u : (1 - u) ** 1.5);
    if (P.grow) P.p.material.size = P.size * (1 + P.grow * u);
  }
}
// the new shaders made when a hole opens, not on the first strike, so that strike never stalls a frame
let warmed = false;
function warmFx() {
  if (warmed || reduce) return;
  warmed = true;
  const looks = ["bits", "cloud", "glow"];
  looks.forEach((k, i) => { const P = bursts[i]; P.p.material = P.mats[k]; P.p.geometry.setDrawRange(0, 0); P.p.visible = true; });
  flashS.visible = streak.visible = true;
  try { renderer.compile(scene, camera); } catch (e) { /* drawn on first use instead */ }
  looks.forEach((k, i) => { bursts[i].p.visible = false; }); flashS.visible = streak.visible = false;
}
const stopFx = () => { bursts.forEach(P => { P.p.visible = false; }); rings.forEach(g => { g.m.visible = false; }); flashS.visible = streak.visible = false; flashFx = null; endPunch(); };

// the strike's light: a flash at the ball as big as the ball was struck hard and clean, gone in a sixth of a second
const flashS = new THREE.Sprite(new THREE.SpriteMaterial({ map: fleckTex, color: 0xfff1d0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }));
flashS.renderOrder = 6; flashS.visible = false; scene.add(flashS);
let flashFx = null;
function flash(at, k) {
  if (reduce) return;
  flashFx = { t0: performance.now(), k, ball: 2 * R * Math.max(1, camera.position.distanceTo(at) / 12) };
  flashS.position.copy(at).setY(at.y + flashFx.ball / 2); flashS.visible = true; stepFlash(flashFx.t0);
}
function stepFlash(now) {
  if (!flashFx) return;
  const u = (now - flashFx.t0) / 170;
  if (u >= 1) { flashS.visible = false; flashFx = null; return; }
  const s = flashFx.ball * (4 + 10 * flashFx.k) * (0.7 + 0.6 * u);
  flashS.scale.set(s, s, 1); flashS.material.opacity = (1 - u) ** 2 * (0.45 + 0.55 * flashFx.k);
}
// and the view punched in on the ball for a moment, a few degrees narrower, easing back
const FOV = camera.fov;
let punch = null;
const endPunch = () => { if (!punch) return; punch = null; camera.fov = FOV; camera.updateProjectionMatrix(); };
function stepPunch(now) {
  if (!punch) return;
  const t = now - punch.t0;
  if (t > 900) { endPunch(); return; }
  camera.fov = FOV - punch.amt * (t < 0 ? 0 : t < 50 ? t / 50 : Math.exp(-(t - 50) / 170)); camera.updateProjectionMatrix();
}

// the ball's streak: the last twelfth of a second of its path drawn bright behind it, so a ball struck hard looks quick
// and a soft one leaves next to none; it shortens as the ball slows and is gone once it is down and running
const STREAK = 6, streakGeo = fatGeometry(new Float32Array(STREAK * 6)), streakMat = fatMaterial("#fff4d8", 6, 0);
streakMat.blending = THREE.AdditiveBlending;
const streak = new THREE.Mesh(streakGeo, streakMat);
streak.frustumCulled = false; streak.renderOrder = 6; streak.visible = false; scene.add(streak);
function stepStreak(f, i) {
  if (reduce || f.putt || i < 2 || i > f.landIdx + 3) { streak.visible = false; return; }
  const a = f.arr, lift = R * Math.max(1, camera.position.distanceTo(ballAt) / 12), P = streakGeo.attributes.position.array, Q = streakGeo.attributes.pb.array;
  const at = k => { const j = Math.max(0, i - k); return [a[j * 3], a[j * 3 + 1] + (f.hop[j] || 0) + lift, a[j * 3 + 2]]; };
  for (let s = 0; s < STREAK; s++) { const p = at(s), q = at(s + 1); for (let v = 0; v < 4; v++) { P.set(p, (s * 4 + v) * 3); Q.set(q, (s * 4 + v) * 3); } }
  streakGeo.attributes.position.needsUpdate = streakGeo.attributes.pb.needsUpdate = true;
  const v = Math.hypot(a[i * 3] - a[i * 3 - 3], a[i * 3 + 1] - a[i * 3 - 2], a[i * 3 + 2] - a[i * 3 - 1]) * 75, k = clamp((v - 10) / 50, 0, 1);
  streakMat.uniforms.width.value = 2 + 5 * k; streakMat.uniforms.opacity.value = 0.7 * k; streak.visible = k > 0.02;
}

// the strike: the ground the ball sat on thrown forward, as much as it was hit hard. A clean one (q from a push up)
// flashes and throws sparks, bigger the cleaner and harder (c); a mishit only thuds. Hard and clean (k = power times
// how clean) also sends a shock along the ground and punches the view in
function strikeFx(at, fwd, lie, power, q, now) {
  const k = power * q, c = q * (0.25 + 0.75 * power), sc = far(at), deep = ["sand", "snow"].includes(landKind(lie)), ground = groundColour(lie);
  burst(at, ground, { dir: fwd, n: (deep ? 34 : lie === E.TEE ? 10 : 16) * (0.6 + 0.6 * power), up: (deep ? 3.4 : 2) * (0.7 + 0.5 * power), spread: deep ? 1.6 : 1.1, scale: sc });
  if (deep) burst(at, ground, { dir: fwd, look: "cloud", n: 10, up: 1, spread: 1, size: 0.45, grow: 1.6, grav: -0.3, drag: 2.5, life: 1200, alpha: 0.5, scale: sc });
  if (q < 0.5) return;
  flash(at, c);
  burst(at, YOU_L, { look: "glow", dir: fwd, n: 6 + 40 * c, up: 1.5 + 5 * c, spread: 0.8 + 2.4 * c, size: 0.04 + 0.06 * c, life: 260 + 320 * c, grav: 5, drag: 3, mix: [WHITE], jitter: 0.2, scale: sc });
  if (k > 0.45) splash(now, at, (1.5 + 4.5 * k) * sc, WHITE, { dur: 420, peak: 0.6 * k, fast: true, glow: true });
  if (k > 0.3) punch = { t0: now, amt: 1.5 + 4.5 * k };
}

const surfAt = (xm, ym) => E.surfaceIn(hole.layers, hole.bounds, Math.round(xm * 1000), Math.round(ym * 1000));
function groundColour(s) {
  const c = hole.env.colours;
  return lin(s === E.SAND ? c.sand : s === E.GREEN ? c.green : s === E.FRINGE ? mixCss(c.fairway, c.green, 0.55) : s === E.PATH ? pathColour(hole)
    : s === E.FAIRWAY || s === E.TEE ? c.fairway : s === E.ROUGH ? c.rough : s === E.WATER || s === E.SEA ? "#ffffff" : c.off);
}
const landKind = s => s === E.SAND ? "sand" : s === E.GREEN || s === E.FRINGE ? "green" : s === E.PATH ? "hard" : s === E.WATER ? "water" : s === E.SEA ? "sea" : dressOf(hole).land?.[SURF[s]] || "grass";
const SPRAY = lin("#d6eef4");
// what a landing throws up, by its kind, as hard as the ball came down (k, about 1 for a full shot's). first: the first
// time down, which also rings water. Sand sprays and leaves a cloud; water throws a column and mist; snow a powder cloud;
// hardpan and scree dust and chips; the jungle leaves that drift down; the fens' reeds mud and drops; a green hardly
// anything, a few bright drops of dew
function landFx(kind, at, s, k, fwd, now, first) {
  const sc = far(at), o = { dir: fwd, scale: sc }, ground = groundColour(s);
  if (kind === "water" || kind === "sea") {
    const big = kind === "sea" ? 2.2 : 1;
    if (first) { splash(now, at, 4 * big * sc, WHITE); splash(now, at, 2 * big * sc, WHITE, { delay: 180, peak: 0.7 }); }
    burst(at, SPRAY, { scale: sc, n: 30 * k * big, up: 5 * k * Math.sqrt(big), spread: 0.6 * big, size: 0.07 * big, life: 1000, mix: [WHITE] });
    burst(at, WHITE, { scale: sc, look: "cloud", n: 8 * big, up: 1, spread: 1.2 * big, size: 0.5 * big, grow: 1.5, grav: -0.25, drag: 2, life: 1000, alpha: 0.45 });
    return;
  }
  if (kind === "sand") {
    burst(at, ground, { ...o, n: 40 * k, up: 3.4 * k, spread: 1.5, size: 0.055 });
    burst(at, ground, { ...o, look: "cloud", n: 10, up: 0.9, spread: 1.1, size: 0.5, grow: 1.8, grav: -0.25, drag: 2.5, life: 1400, alpha: 0.5 * Math.min(1, k) });
    return;
  }
  if (kind === "snow") {
    burst(at, WHITE, { ...o, n: 26 * k, up: 2.4 * k, spread: 1.6, jitter: 0.04 });
    burst(at, WHITE, { ...o, look: "cloud", n: 14, up: 1.1, spread: 1.4, size: 0.6, grow: 2.2, grav: -0.15, drag: 2, life: 1600, alpha: 0.7 * Math.min(1, k) });
    return;
  }
  if (kind === "hard") {
    burst(at, ground, { ...o, n: 12 * k, up: 2.8 * k, spread: 1.2, size: 0.05, jitter: 0.3 });
    burst(at, ground, { ...o, look: "cloud", n: 10, up: 0.8, spread: 1.2, size: 0.5, grow: 2.4, grav: -0.2, drag: 2.2, life: 1300, alpha: 0.45 * Math.min(1, k) });
    return;
  }
  if (kind === "leaves") {
    burst(at, lin(dressOf(hole).bushes[1]), { ...o, n: 26 * k, up: 3 * k, spread: 1.4, size: 0.08, grav: 2.2, drag: 3, life: 1800, jitter: 0.3 });
    return;
  }
  if (kind === "reeds") {
    if (first) splash(now, at, 1.5 * sc, WHITE);
    burst(at, ground, { ...o, n: 12 * k, up: 1.6 * k, spread: 0.7, jitter: 0.25, mix: [SPRAY] });
    return;
  }
  if (kind === "green") {
    burst(at, WHITE, { scale: sc, look: "glow", n: 6 * k, up: 1.1 * k, spread: 0.5, size: 0.035, life: 450, grav: 6, alpha: 0.8 });
    burst(at, ground, { ...o, n: 5 * k, up: 1 * k, spread: 0.5 });
    return;
  }
  // grass: cut bits of it, more out of the rough and higher, and a little dust
  const rough = s === E.ROUGH || s === E.OFF;
  burst(at, ground, { ...o, n: (rough ? 24 : 14) * k, up: (rough ? 2.6 : 2) * k, spread: rough ? 1.4 : 1.1, size: rough ? 0.07 : 0.06, jitter: rough ? 0.22 : 0.14 });
  if (k > 0.6) burst(at, ground.clone().lerp(WHITE, 0.35), { ...o, look: "cloud", n: 6, up: 0.6, spread: 0.9, size: 0.4, grow: 1.4, grav: -0.15, drag: 2.5, life: 800, alpha: 0.3 });
}
// the ball touching down (gain 1) or bouncing (less): its sound, and what it throws up, as hard as it came in. A bounce
// throws up less, and a soft one nothing
function touchDown(f, j, gain, now) {
  const a = f.arr, at = new THREE.Vector3(a[j * 3], a[j * 3 + 1], a[j * 3 + 2]), s = surfAt(at.x, -at.z), kind = landKind(s);
  F.land(kind, gain);
  if (gain >= 1) haptic("LIGHT");
  else if (gain < 0.3 || kind === "green") return;
  const p = j > 0 ? [a[j * 3 - 3], a[j * 3 - 2], a[j * 3 - 1]] : [at.x, at.y, at.z], v = Math.hypot(at.x - p[0], at.y - p[1], at.z - p[2]) * 75;
  const fwd = new THREE.Vector3(at.x - p[0], 0, at.z - p[2]), L = fwd.length();
  landFx(kind, at, s, clamp(v / 30, 0.35, 1.4) * Math.min(1, gain), L > 1e-6 ? fwd.divideScalar(L).multiplyScalar(0.5) : null, now, gain >= 1);
}
// a ball into a tree shakes some of it down: leaves, or in the frost snow, that drift to the ground
function shakeTree(at, g) {
  burst(at, lin(dressOf(hole).bushes[1]), { n: 6 + 18 * g, up: 1, spread: 1.4, size: 0.08, grav: 1.6, drag: 2.2, life: 1900, jitter: 0.25, scale: far(at), floor: G(at.x, -at.z) + 0.02 });
}
// in the hole: light thrown up out of the cup, more and higher the better the score; from a birdie in the field's
// colours and in waves, from an eagle (or an ace) three. A bogey or worse only drops, and the chime says which
function celebrate(now, at) {
  const d = st.strokes - hole.par, lvl = st.strokes === 1 || d <= -2 ? 3 : d === -1 ? 2 : d === 0 ? 1 : 0;
  F.cheer(lvl);
  if (!lvl) return;
  const sc = far(at), mix = lvl > 1 ? [WHITE, lin(FRIEND), lin(DALE)] : [WHITE];
  for (let w = 0; w < lvl; w++) burst(at, YOU_L, { look: "glow", n: [0, 22, 44, 60][lvl], up: [0, 2.6, 3.8, 5][lvl], spread: 0.4 + 0.25 * lvl, size: 0.04 + 0.015 * lvl, life: 900 + 250 * lvl, grav: 5, drag: 0.8, mix, jitter: 0.2, scale: sc, delay: 260 + w * 280 });
  for (let w = 1; w < lvl; w++) splash(now, at, (0.8 + 0.7 * w) * sc, YOU_L, { delay: 260 + w * 280, dur: 700, peak: 0.9, fast: true, glow: true });
}

// your ball's line through the air, drawn behind it as it goes and faded out once it has stopped
let trail = null;
const trailMat = fatMaterial(YOU, 3, 0.85);
function dropTrail() { if (!trail) return; trail.mesh.geometry.dispose(); scene.remove(trail.mesh); trail = null; }
function makeTrail(arr, n, p = 1) {
  dropTrail();
  const step = 2, pts = [];
  for (let i = 0; i < n; i += step) pts.push(new THREE.Vector3(arr[i * 3], arr[i * 3 + 1] + 0.03, arr[i * 3 + 2]));
  if (pts.length < 2) return;
  const mesh = fatLine(polySegs(pts), trailMat);
  mesh.geometry.setDrawRange(0, 0); scene.add(mesh);
  trail = { mesh, step, segs: pts.length - 1, fade: 0, alpha: 0.5 + 0.4 * p };
  trailMat.uniforms.opacity.value = trail.alpha; trailMat.uniforms.width.value = 2 + 2.5 * p;
}
function stepTrail(now) {
  if (!trail?.fade) return;
  const u = (now - trail.fade) / 1200;
  if (u >= 1) dropTrail(); else trailMat.uniforms.opacity.value = trail.alpha * (1 - u);
}

// the camera knocked back a little as the club strikes, and settling
let kick = null;
function kickOffset(now) {
  if (!kick) return null;
  const t = now - kick.t0;
  if (t >= 700) { kick = null; return null; }
  return kick.v.clone().multiplyScalar(t < 0 ? 0 : t < 45 ? t / 45 : Math.exp(-(t - 45) / 130));
}

// a ball that goes over the cliff falls on to the sea below, for the eye only: the engine's ball stops at the ground's height
function seaFall(arr) {
  const n = arr.length / 3;
  let i = 1; while (i < n && !(seaAt(arr[i * 3], -arr[i * 3 + 2]) && arr[i * 3 + 1] <= 0.3)) i++;
  if (i >= n) return arr;
  const out = Array.from(arr.subarray(0, i * 3 + 3));
  let [x, y, z] = out.slice(-3), vx = x - arr[i * 3 - 3], vy = y - arr[i * 3 - 2], vz = z - arr[i * 3 - 1];
  for (let k = 0; k < 240 && y > SEA_Y; k++) { vx *= 0.99; vz *= 0.99; vy -= 9.8 / 75 / 75; x += vx; y = Math.max(SEA_Y, y + vy); z += vz; out.push(x, y, z); }
  return new Float32Array(out);
}

// ------------------------------------------------------------ the swing meter and the shot's shape
// full shots: Swing, tap on the white mark for power, then tap in the middle of the five bands for a straight one;
// putts: Putt, one tap at the mark for distance. Before it, the ball can be shaped: drawn or faded (sidespin, from the
// second engine) and hit high or low (where the engine takes a height); the aim turns so the shaped shot, in still air,
// still comes down on the target

const riseTo = () => { const [bx, by] = ballM(); return G(bx + Math.sin(aimRad) * tgt, by + Math.cos(aimRad) * tgt) - G(bx, by); };
// a putt off the green (engine 6) is marked as long as the green it would make, the slower ground counted
const puttPlays = () => st.lie === E.GREEN || !hole.engine.fringe ? tgt
  : E.puttLength(hole, st.x, st.y, st.x + Math.round(Math.sin(aimRad) * tgt * 1e6), st.y + Math.round(Math.cos(aimRad) * tgt * 1e6)) / 1000;
const playsAs = () => putting() ? puttPlays() : E.playsLike(hole, club, Math.round(tgt * 1000), Math.round(riseTo() * 1000), heightOf()) / 1000;
const wantPower = () => clamp(Math.round(playsAs() / (putting() ? E.putterRange(hole, st) / 1000 : maxCarry()) * 1000), 1, 1000);
const ZONE = 0.12;
const powerAt = x => Math.round(clamp((x - ZONE) / (1 - ZONE), 0, 1) * 1000);
const xOfPower = p => ZONE + p / 1000 * (1 - ZONE);
const bounce = u => { const k = ((u % 2) + 2) % 2; return k <= 1 ? k : 2 - k; };
// how fast the old meter's needle came back through its band, in bars a second, which sets the bands' pace: the driver
// hurries, the wedge gives time
const BACK = [0.75, 0.65, 0.55];
// right of the middle a push right, left of it a pull left; the club decides how far a miss strays
const SPREAD = [6, 4.5, 3.5, 0];

// the shape: sidespin in steps, draw (curving left) to fade (curving right), and the height
const SPIN = [-1000, -500, 0, 500, 1000], SPIN_WORD = ["Strong draw", "Draw", "Straight", "Fade", "Strong fade"], HIGH_WORD = ["Low", "", "High"];
let shape = { spin: 2, high: 1 };
const shapes = () => bounces2() && !putting();
const heights = () => shapes() && E.validInput(hole, st, [club, 0, 500, 0, 1]);
const spinOf = () => shapes() ? SPIN[shape.spin] : 0;
const heightOf = () => heights() ? shape.high - 1 : 0;
const shapeWords = () => [SPIN_WORD[shape.spin], HIGH_WORD[shape.high]].filter(Boolean).join(" · ");
function shotInput(power, aim) {
  const input = [club, aimInput(aim), power];
  if (bounces2()) input.push(putting() ? 0 : spinOf());
  if (heightOf()) input.push(heightOf());
  return input;
}
// the line to start it on, so its still-air flight comes down on the target: three turns of the start by how far off
// the landing comes out
function aimFor(power) {
  let a = aimRad;
  if (!E.flightPreview || putting() || (!spinOf() && !heightOf())) return a;
  for (let k = 0; k < 3; k++) {
    const path = E.flightPreview(hole, st, shotInput(power, a)), end = path?.at(-1);
    if (!end || path.length < 2) break;
    const off = Math.atan2(end[0] - st.x, end[1] - st.y) - aimRad;
    a -= Math.atan2(Math.sin(off), Math.cos(off));
  }
  return a;
}
const resetShape = () => { shape = { spin: 2, high: 1 }; shapeOpen = false; };
// whether the shaping picker is open over the small ball; it shuts when the swing starts
let shapeOpen = false;
function setShape(ds, dh) {
  if (!aiming() || swing || !shapes()) return;
  shape = { spin: clamp(shape.spin + ds, 0, 4), high: heights() ? clamp(shape.high + dh, 0, 2) : 1 };
  aimKey = ""; hud(); wake();
}

function startSwing() {
  if (!aiming() || swing || drag) return;
  F.unlock();   // a tap: the one moment a browser lets sound start
  hideCallout(); replay($("swingbtn"), "dh-press");
  const putt = putting(), want = wantPower(), mark = putt ? want / 1000 : xOfPower(want);
  // a longer shot takes longer to reach its mark, so short ones move slowly
  const reach = putt ? clamp(0.8 + tgt * 0.06, 0.8, 2.2) : 0.65 + 0.75 * want / 1000;
  swing = { putt, phase: "up", t0: performance.now(), x: 0, speed: Math.max(0.1, mark / reach), power: 0, want, aim: aimFor(want), log: [], vsync: 17, prev: 0, v: null };
  shapeOpen = false; hideMeter(); $("meter").hidden = false;
  // the mark, and round it the glow that is Pure: within 3% of it on a full shot, 2.5% on a putt
  const tol = putt ? 25 : 30;
  $("mmark").style.left = `${want / 10}%`;
  $("msweet").style.left = `${Math.max(0, want - tol) / 10}%`; $("msweet").style.width = `${(Math.min(1000, want + tol) - Math.max(0, want - tol)) / 10}%`;
  $("msay").textContent = "Tap on the mark";
  stepSwing(performance.now()); hud(); wake();
}
// the power needle's place as a share of the bar: the bar is power, 0 to 100%. A full shot's needle starts a little
// before nought (the old meter's band, where it sat), so it holds at the left a moment before it climbs
const barOf = (s, x) => clamp(s.putt ? x : (x - ZONE) / (1 - ZONE), 0, 1);
const needleAt = (s, now) => bounce((now - s.t0) / 1000 * s.speed);
// the second tap: a needle runs across five bands, way left, left, the middle, right and way right. It waits at the
// right a beat (WAIT ms) while the bands drop in, then sweeps back and forth, crossing each band as fast as the old
// meter's needle came back through its band (the same milliseconds for each, by the club), so a shot is no easier or
// harder to strike than it was. err is how far off the middle, in the old band's halves: within 0.35 straight, out to
// 1 a push or pull, out to EDGE big
const EDGE = 2.5, WAIT = 220;
const aimSpeed = () => BACK[club] / (ZONE / 2);
const aimErr = (s, now) => EDGE - 2 * EDGE * bounce(Math.max(0, now - s.t0 - WAIT) / 1000 * aimSpeed() / (2 * EDGE));
const bandOf = e => e < -1 ? 0 : e <= -0.35 ? 1 : e < 0.35 ? 2 : e <= 1 ? 3 : 4;
const pinAt = e => (e + EDGE) / (2 * EDGE);
function stepSwing(now) {
  const s = swing;
  if (s.phase === "up") { s.v = s.x = needleAt(s, now); showPower(barOf(s, s.x)); return; }
  s.v = s.e = aimErr(s, now); $("mpin").style.transform = `translateX(${pinAt(s.e) * 100}%)`;
}
// what the meter showed this phase, frame by frame: when each frame was done and where its needle stood (the last 40)
function shown(s) {
  if (s.v === null) return;
  s.log.push(performance.now(), s.v); s.v = null;
  if (s.log.length > 80) s.log.splice(0, 2);
}
// the needle as it was on screen when the finger came down. A frame is up about a refresh after it is done, so it is the
// last one done a refresh or more before the tap: what the eye saw, however fast or slowly this phone draws. Before a
// frame of this phase is up, the needle is where the phase starts it
function seenAt(s, at) {
  const L = s.log, vs = clamp(s.vsync, 4, 17);
  for (let i = L.length - 2; i >= 0; i -= 2) if (L[i] + vs <= at) return L[i + 1];
  return s.phase === "up" ? needleAt(s, s.t0) : aimErr(s, s.t0);
}
const sceneStill = () => mode === "play" && !goal && !fly && !flight && !ringsLive() && !bursts.some(P => P.p.visible) && !flashFx && !punch && !trail?.fade;
function showPower(v) { $("mneedle").style.transform = `translateX(${v * 100}%)`; $("mfill").style.transform = `translateX(${v * 100}%)`; }
// a class taken off and put back, so its animation runs again from the start
const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
function flashAt(el, v) { el.style.left = `${v * 100}%`; replay(el, "dh-lit"); }
// a tap's own time, when the browser gives one on the page's clock, so a handler kept waiting behind a slow frame never
// reads as a late tap
const when = e => { const t = e?.timeStamp, now = performance.now(); return t > 0 && now - t >= 0 && now - t < 1000 ? t : now; };
function tapSwing(at = performance.now()) {
  const s = swing; if (!s) return;
  replay($("swingbtn"), "dh-press");
  if (s.phase === "up") {
    const x = seenAt(s, at);
    if (s.putt) return release(0, Math.round(clamp(x, 0, 1) * 1000));
    s.power = Math.max(1, powerAt(x));
    const onMark = Math.abs(s.power - s.want) <= 30;
    Object.assign(s, { phase: "back", t0: at, e: EDGE, log: [], v: null });
    F.tick(onMark); haptic();
    // the power sets where it was read: a flash there, the bar settles, and the bands drop in under it
    showPower(s.power / 1000); flashAt($("mflash"), s.power / 1000);
    $("mbar").classList.add("dh-set"); $("mbar").classList.toggle("dh-onmark", onMark);
    $("maim").hidden = false; replay($("maim"), "dh-in");
    $("msay").textContent = "Tap in the middle";
    stepSwing(performance.now()); return;
  }
  const e = seenAt(s, at);
  release(Math.abs(e) < 0.35 ? 0 : e, 0, e);
}
// a word for the strike, stamped on the meter as it is struck, and how clean it was for the sound (1 pure)
function strikeWord(s, power, err) {
  if (s.putt) { const d = power - s.want; return Math.abs(d) <= 25 ? { w: "Pure", q: 1 } : { w: d > 0 ? "Firm" : "Soft", q: 0.7 }; }
  if (err === 0) return Math.abs(power - s.want) <= 30 ? { w: "Pure", q: 1 } : spinOf() ? { w: spinOf() > 0 ? "Fade" : "Draw", q: 0.9 } : { w: "Straight", q: 0.85 };
  const big = Math.abs(err) > 1, way = err > 0 ? "push" : "pull";
  return big ? { w: `Big ${way}`, q: 0.2 } : { w: way[0].toUpperCase() + way.slice(1), q: 0.55 };
}
// the meter holds, frozen where it was struck, with the word and the band it was struck in lit, then goes
let meterT = 0;
function hideMeter() {
  clearTimeout(meterT); const m = els.meter; if (!m) return;
  m.hidden = true; m.classList.remove("dh-struck", "dh-pure");
  els.mbar.classList.remove("dh-set", "dh-onmark"); els.maim.hidden = true; els.maim.classList.remove("dh-done");
  for (const b of els.maim.querySelectorAll(".dh-hit")) b.classList.remove("dh-hit");
}
// err: what the strike counts (0 straight); seen: where the needle was read on the bands
function release(err, puttPower, seen = 0) {
  const s = swing; swing = null;
  const power = s.putt ? Math.max(1, puttPower) : s.power, deg = err * SPREAD[club];
  const word = strikeWord(s, power, err), m = $("meter");
  $("msay").textContent = word.w; m.classList.add("dh-struck"); m.classList.toggle("dh-pure", word.q >= 1);
  if (s.putt) { showPower(power / 1000); flashAt($("mflash"), power / 1000); $("mbar").classList.toggle("dh-onmark", word.q >= 1); }
  else {
    $("mpin").style.transform = `translateX(${pinAt(seen) * 100}%)`; flashAt($("mflash2"), pinAt(seen));
    replay($("maim").querySelectorAll(".dh-b")[bandOf(seen)], "dh-hit"); $("maim").classList.add("dh-done");
  }
  clearTimeout(meterT); meterT = setTimeout(hideMeter, 800);
  F.strike(club, power / 1000, word.q);
  haptic(s.putt ? (word.q >= 1 ? "MEDIUM" : "LIGHT") : word.q >= 1 ? "HEAVY" : "MEDIUM");
  const how = err === 0 ? "dead straight" : `${Math.abs(deg).toFixed(1)}° ${Math.abs(err) > 1 ? "way " : ""}${err > 0 ? "right" : "left"}`;
  const note = s.putt ? `Struck at ${Math.round(power / 10)}%, the mark was ${Math.round(s.want / 10)}%.` : `Power ${Math.round(power / 10)}%, the mark was ${Math.round(s.want / 10)}%; ${how}${shapes() ? `, ${shapeWords().toLowerCase()}` : ""}.`;
  const input = shotInput(power, (s.putt ? aimRad : s.aim) + deg * Math.PI / 180);
  resetShape();
  hit(input, note, word.q);
}

// ------------------------------------------------------------ playing

// the second engine says when the ball meets the ground (1), a tree (2) or the cup (3), with the frame it happened on
function shotFrames(input, keep) {
  const before = st, frames = keep ? [before.x / 1e6, U3(before.x, before.y).y, -before.y / 1e6] : null, contacts = [];
  st = E.step(hole, st, input, keep ? (x, y, z, ev) => { frames.push(x / 1e6, z / 1e6, -y / 1e6); if (ev) contacts.push([frames.length / 3 - 1, ev]); } : null);
  inputs.push(input);
  return { before, arr: keep && new Float32Array(frames), contacts };
}
const bounces2 = () => !!hole.engine?.flight;
// each contact's sound as hard as the ball came in, against the first landing's; the cup's rim (4) rings by the pace
// itself, and is all a putt has
function contactGains(arr, contacts, putt = false) {
  const speed = j => j > 0 ? Math.hypot(arr[j * 3] - arr[j * 3 - 3], arr[j * 3 + 1] - arr[j * 3 - 2], arr[j * 3 + 2] - arr[j * 3 - 1]) : 0;
  const hits = contacts.filter(c => c[1] !== 3 && (!putt || c[1] === 4)), first = hits.findIndex(c => c[1] === 1), v0 = first >= 0 ? speed(hits[first][0]) || 1 : 1;
  return hits.map(([j, ev], k) => [j, ev === 4 ? clamp(speed(j) / 0.04, 0.25, 1) : k === first ? 1 : clamp(speed(j) / v0, 0.08, ev === 2 ? 1 : 0.8), ev]);
}
// a holed ball rests against the cup's wall off to one side, where the pole does not hide it
function inCup() {
  const d = cup.position.clone().sub(camera.position).setY(0);
  if (d.lengthSq() > 1e-6) d.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 3);
  return cup.position.clone().addScaledVector(d, CUP_R - R - 0.008).setY(cup.position.y - CUP_D);
}
const placeBall = () => { ballAt.copy(st.holed ? inCup() : U3(st.x, st.y)); lastBall.copy(ballAt); ball.visible = mode === "play"; };

// a spot beside where the ball comes down, out of the trees; above the crowns if there is none
function landingCam(lx, ly, dx, dy) {
  const near = treesNear(lx, ly, 70);
  for (const [f, s] of [[42, 16], [42, -16], [30, 24], [30, -24], [-18, 20], [-18, -20]]) {
    const x = lx + dx * f + dy * s, y = ly + dy * f - dx * s;
    if (clearAt(x, y, 7, near)) return W3(x, y, 7);
  }
  return W3(lx + dx * 42 + dy * 16, ly + dy * 42 - dx * 16, Math.max(0, ...near.map(t => t[3])) + 10);
}
// small hops after landing, for the eye only: the engine's ball rolls flat, and the replay is the engine's
// and where it comes back down after each, with how hard (for the sound)
function hops(arr, landIdx, n, putt) {
  const out = new Float32Array(n), contacts = [];
  if (putt || landIdx >= n - 2) return { y: out, contacts };
  const v = Math.hypot(arr[(landIdx + 1) * 3] - arr[landIdx * 3], arr[(landIdx + 1) * 3 + 2] - arr[landIdx * 3 + 2]);
  let A = clamp(v * 2.4, 0, 1.8), P = Math.round(clamp(A * 16, 5, 22)), i = landIdx;
  const A0 = A;
  while (A > 0.04 && i < n) {
    for (let k = 0; k < P && i + k < n; k++) out[i + k] = A * Math.sin(Math.PI * k / P);
    i += P; A *= 0.38; P = Math.max(4, Math.round(P * 0.65));
    if (i < n) contacts.push([i, Math.min(0.6, 1.3 * A / A0)]);
  }
  return { y: out, contacts };
}

// what a penalty shot went into: the sea (where it first came down), the place's lost ground (where it stopped: the
// jungle) or water; with what the note and the callout say
const surfOf = p => p[0] === null ? null : E.surfaceAt(hole, Math.round(p[0] / 1000), Math.round(p[1] / 1000));
const penaltyOf = s => surfOf(s.land) === E.SEA ? "sea" : hole.lies[E.OFF].penalty && surfOf(s.rest) === E.OFF ? hole.lies[E.OFF].name : "water";
const PENALTY = {
  sea: ["In the sea: one shot penalty, dropped by where it went over.", "In the sea", "Dropped by where it went over"],
  water: ["In the water or lost: one shot penalty, dropped where it went in.", "Water or lost", "Dropped where it went in"],
  jungle: ["Lost in the jungle: one shot penalty, dropped where it went in.", "Lost in the jungle", "Dropped where it went in"],
  "out of bounds": ["Out of bounds: one shot penalty, dropped where it went out.", "Out of bounds", "Dropped where it went out"],
};
// q: how cleanly it was struck, 1 pure (from the meter's word)
function hit(input, note, q = 0.85) {
  tipKey = null;
  const shot = shotFrames(input, true), before = shot.before, s = st.shots.at(-1), pen = s.penalty && (PENALTY[penaltyOf(s)] || PENALTY.water), sea = pen === PENALTY.sea || !!(pen && s.rest[0] !== null && seaAt(s.rest[0] / 1e6, s.rest[1] / 1e6));
  const arr = sea ? seaFall(shot.arr) : shot.arr, n = arr.length / 3;
  opts.onShot?.(inputs.slice(), st);
  const done = () => {
    if (trail) { trail.fade = performance.now(); wake(1300); }
    const what = pen ? pen[0] : st.holed ? "In the hole." : `${CLUB[input[0]]}: ${m1(E.distMM(before.x, before.y, s.rest[0], s.rest[1]))} m${s.relief ? ", on the cart path, dropped off it free" : ""}, now ${lieName(st.lie)}.`;
    $("note").textContent = `${what} ${note || ""}`;
    const left = m1(E.distMM(s.rest[0], s.rest[1], hole.pin[0], hole.pin[1]));
    if (st.holed) callout(scoreWord(st.strokes, hole.par), `${st.strokes} shot${st.strokes > 1 ? "s" : ""}`, st.strokes < hole.par || st.strokes === 1);
    // the penalty stroke is said in the note and counted on the card: the callout says where it went and the drop
    else if (pen) callout(pen[1], pen[2]);
    // a ball the cup turned away says so; otherwise on the green the putt's line is the picture, and the cards already
    // say where the ball is
    else if (s.met) callout(s.met === "lip" ? "Lipped out" : s.met === "pin" ? "Off the pin" : "Off the rim", `${left} m`);
    else if (s.relief) callout("Free drop", "Off the cart path");
    else if (st.lie !== E.GREEN) callout(`${m1(E.distMM(before.x, before.y, s.rest[0], s.rest[1]))} m`, lieName(st.lie));
    if (!st.over) { club = E.suggestClub(hole, st); firstLine(); goal = addressGoal(); goal.rate = 3; }
    placeBall(); hud(); wake();
    if (st.over) opts.onOver?.(st, inputs.slice());
  };
  if (reduce || n < 2) {
    if (s.holed) { F.cup(); hapticSuccess(); celebrate(performance.now(), U3(s.rest[0], s.rest[1])); }
    else if (input[0] !== E.PUTTER) F.land(sea ? "sea" : landKind(st.lie));
    done(); snapAddress(); return;
  }
  const v2 = bounces2(), putt = input[0] === E.PUTTER, firstDown = v2 ? shot.contacts.find(c => c[1] === 1) : null;
  let landIdx = 0;
  if (firstDown) landIdx = firstDown[0];
  else for (let i = 0; i < n; i++) if (arr[i * 3 + 1] > G(arr[i * 3], -arr[i * 3 + 2]) + 0.01) landIdx = i + 1;
  const sx = s.start[0] / 1e6, sy = s.start[1] / 1e6, lx = s.land[0] / 1e6, ly = s.land[1] / 1e6, D = Math.hypot(lx - sx, ly - sy) || 1;
  const dx = (lx - sx) / D, dy = (ly - sy) / D;
  // the first engine's ball rolls flat once down, so its hops are drawn for the eye; the second's bounce for real
  const hp = v2 ? { y: new Float32Array(n), contacts: [] } : hops(arr, landIdx, n, putt || sea), now = performance.now(), p = input[2] / 1000, k = p * q;
  const bounces = sea || (putt && !v2) ? [] : v2 ? contactGains(arr, shot.contacts, putt) : [[Math.min(landIdx, n - 1), 1], ...hp.contacts];
  // the ball hops a touch as it meets the cup's rim
  for (const [j, , ev] of bounces) if (ev === 4) for (let k = 0; k < 6 && j + k < n; k++) hp.y[j + k] = Math.max(hp.y[j + k], 0.018 * Math.sin(Math.PI * k / 6));
  flight = {
    // the ball waits a moment as it is struck, so the strike lands before it goes: longer the harder and cleaner it was
    arr, n, done, sea, t0: now + (putt ? 40 : Math.round(55 + 55 * k)), endAt: 0, cut: false, hop: hp.y, landIdx,
    bounce: 0, bounces,
    chase: input[0] !== E.PUTTER && D > 60, cutAt: Math.floor(landIdx * 0.42), landCam: landingCam(lx, ly, dx, dy),
    putt, holed: s.holed, before,
    // where a holed ball sinks and the view settles: any club, a chip or a holed approach as well as a putt
    cup: s.holed || putt ? U3(s.rest[0], s.rest[1]) : null,
  };
  if (!putt) {
    // the strike thrown up off the ball; the camera knocked back off it as hard and clean as it was hit; its line
    const at = U3(before.x, before.y), fwd = new THREE.Vector3(dx, 0, -dy), back = camPos.clone().sub(at).setY(0);
    strikeFx(at, fwd, before.lie, p, q, now);
    if (back.lengthSq() > 1e-6) kick = { t0: now, v: back.normalize().multiplyScalar(0.06 + 0.34 * p * Math.sqrt(q)).setY(0.03 + 0.06 * k) };
    makeTrail(arr, n, p);
  }
  if (flight.putt) {
    const rx = s.rest[0] / 1e6 - sx, ry = s.rest[1] / 1e6 - sy, R2 = Math.hypot(rx, ry) || 1, dir = new THREE.Vector3(rx / R2, 0, -ry / R2);
    flight.dir = dir;
    flight.cupCam = flight.cup.clone().addScaledVector(dir, -1.1).add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.35)).setY(flight.cup.y + 1.0);
  }
  hud();
}

// ------------------------------------------------------------ previews, HUD, minimap

function preview() {
  const show = aiming();
  ring.visible = show; dots.visible = show && putting(); pin3.visible = show && !putting();
  $("target").hidden = !show;
  if (!show) { dropAim(); aimKey = ""; return; }
  const [bx, by] = ballM(), ux = Math.sin(aimRad), uy = Math.cos(aimRad), d = tgt, key = `${aimRad}|${tgt}|${club}|${st.x}|${st.y}|${shape.spin}|${shape.high}`;
  if (key !== aimKey) {
    aimKey = key;
    dropAim();
    if (putting()) {
      const n = Math.min(MAXDOTS, Math.floor(d / 0.3));
      for (let i = 0; i < MAXDOTS; i++) { const u = (i + 1) * 0.3; tmp.position.copy(W3(bx + ux * u, by + uy * u, 0.05)); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(i < n ? 1 : 0); tmp.updateMatrix(); dots.setMatrixAt(i, tmp.matrix); }
      tmp.scale.setScalar(1); dots.instanceMatrix.needsUpdate = true;
      ring.position.copy(W3(bx + ux * d, by + uy * d, 0.05)); ring.material.color.set(0xffffff);
      $("target").textContent = `${d.toFixed(1)} m`;
    } else {
      const power = wantPower(), pts = flightLine(power, bx, by, ux, uy, d);
      const on = [], n = Math.max(2, Math.ceil(d / 2));
      for (let i = 0; i <= n; i++) { const s = 0.6 + (d - 0.6) * i / n; on.push(W3(bx + ux * s, by + uy * s, 0.12)); }
      aimLine = new THREE.Group(); aimLine.add(fatLine(polySegs(pts), arcMat), fatLine(polySegs(on), aimMat)); scene.add(aimLine);
      ring.position.copy(W3(bx + ux * d, by + uy * d, 0.06)); ring.material.color.copy(YOU_L);
      const plays = playsShown(power, ux, uy, d), tg = $("target");
      tg.textContent = `${Math.round(d)} m`;
      if (plays) { const sm = document.createElement("small"); sm.textContent = `plays ${Math.round(plays)}`; tg.append(sm); }
    }
  }
  ring.scale.setScalar(putting() ? 0.16 : Math.max(1.2, camera.position.distanceTo(ring.position) * 0.016));
  if (!putting()) { pin3.position.copy(ring.position); pin3.scale.setScalar(camera.position.distanceTo(ring.position) * 0.05); }
  // the label sits just under the target, where the camera puts it this frame
  const v = tagAt.copy(ring.position).project(camera), on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, tg = $("target");
  tg.style.visibility = on ? "" : "hidden";
  if (on) tg.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v.y) / 2 * H + 10).toFixed(1)}px) translateX(-50%)`;
}
const tagAt = new THREE.Vector3();
// what the shot plays as, for the eye only: the still-air carry that comes down on the target after its rise or drop,
// stretched or shrunk by how much the wind moves where the planned shot comes down along the line; said only when that
// is 5% or more from the target. The meter's mark is left to the still-air plan, as the aim line is
const DOWN = {};
function landOf(h, input) {
  let at = null;
  try { E.step(h, st, input, (x, y, z, ev) => { if (ev) { at = [x / 1e6, y / 1e6]; throw DOWN; } }); } catch (e) { if (e !== DOWN) throw e; }
  return at;
}
function playsShown(power, ux, uy, d) {
  let need = playsAs();
  if (hole.wind.w) {
    try {
      const input = shotInput(power, aimFor(power)), [bx, by] = ballM(), open = { ...hole, grid: new Map() };
      const still = landOf({ ...open, wind: { ...hole.wind, w: 0, a: [0, 0] } }, input), blown = landOf(open, input);
      const along = p => p ? (p[0] - bx) * ux + (p[1] - by) * uy : 0, cs = along(still), cw = along(blown);
      if (cs > 1 && cw > 1) need *= cs / cw;
    } catch (e) { /* a plan the engine turns down: the rise alone */ }
  }
  return Math.abs(need - d) >= d * 0.05 ? need : 0;
}
// the still-air flight the planned power gives: the engine's own where it can say, else the first engine's parabola
function flightLine(power, bx, by, ux, uy, d) {
  if (E.flightPreview) {
    const path = E.flightPreview(hole, st, shotInput(power, aimFor(power)));
    if (path?.length > 1) return path.map(([x, y, z]) => new THREE.Vector3(x / 1e6, z / 1e6 + 0.05, -y / 1e6));
  }
  const apex = apexOf(club, power), C = maxCarry() * power / 1000, hb = G(bx, by), pts = [];
  for (let i = 0; i <= 40; i++) { const s = d * i / 40; pts.push(A3(bx + ux * s, by + uy * s, hb + 4 * apex * s * (C - s) / (C * C) + 0.05)); }
  pts[40] = W3(bx + ux * d, by + uy * d, 0.05);
  return pts;
}
// a club's top of flight in metres at a power: the first engine's own; for any other, a sixth of what it carries
const apexOf = (c, power) => { const k = hole.engine?.clubs?.[c]; return k?.apex ? k.apex * (300 + 0.7 * power) / 1000 : (k?.carry || 150) * power / 1000 / 6; };

function hudWind() {
  const w = hole.wind, f = camera.getWorldDirection(new THREE.Vector3()), yaw = Math.atan2(f.x, -f.z) * 180 / Math.PI;
  $("windtxt").textContent = w.w ? `${(w.w / 10).toFixed(1)} m/s` : "calm";
  $("windarrow").style.transform = `rotate(${w.dir * 360 / 4096 - yaw}deg)`;
  $("windarrow").style.opacity = w.w ? 1 : 0.3;
}

let mapOn = false;
function drawMini() {
  const mini = $("mini"), mg = mini.getContext("2d");
  const dpr = Math.min(2, devicePixelRatio || 1), cw = mini.clientWidth * dpr, ch = mini.clientHeight * dpr;
  if (!cw || !ch) return;
  if (mini.width !== cw || mini.height !== ch) { mini.width = cw; mini.height = ch; }
  const bx = base.box.map(v => v / 1000), wm = bx[2] - bx[0], hm = bx[3] - bx[1], k = Math.min(cw / wm, ch / hm), ox = (cw - wm * k) / 2, oy = (ch - hm * k) / 2;
  const P = (x, y) => [ox + (x - bx[0]) * k, oy + (bx[3] - y) * k];
  mg.clearRect(0, 0, cw, ch); mg.drawImage(base.canvas, ox, oy, wm * k, hm * k);
  const [fx, fy] = P(...pinM());
  mg.fillStyle = "#e5483b"; mg.beginPath(); mg.arc(fx, fy, 3.5 * dpr, 0, 7); mg.fill();
  if (mode === "field") {
    const f = camera.position, t = orbit.target, [cx, cy] = P(f.x, -f.z), [tx, ty] = P(t.x, -t.z);
    mg.strokeStyle = "#fff"; mg.lineWidth = dpr; mg.beginPath(); mg.moveTo(cx, cy); mg.lineTo(tx, ty); mg.stroke();
    return;
  }
  const b = flight ? [ballAt.x, -ballAt.z] : ballM(), [qx, qy] = P(...b);
  if (aiming()) {
    const [ex, ey] = P(b[0] + Math.sin(aimRad) * tgt, b[1] + Math.cos(aimRad) * tgt);
    mg.strokeStyle = YOU; mg.lineWidth = 1.5 * dpr; mg.beginPath(); mg.moveTo(qx, qy); mg.lineTo(ex, ey); mg.stroke();
  }
  if (!st.holed) { mg.fillStyle = "#fff"; mg.strokeStyle = "#111"; mg.lineWidth = dpr; mg.beginPath(); mg.arc(qx, qy, 3 * dpr, 0, 7); mg.fill(); mg.stroke(); }
}

// the hole's few words: the hole card (number, par, metres to the cup) and the wind up top, and one bar along the
// foot with the club, the swing and the shaping ball; the edges go quiet while the ball is struck and moving
const FLAG = `<svg class="dh-flag" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 15V1.5"/><path class="f" d="M4.5 2h8l-2.2 2.6L12.5 7.2h-8z"/></svg>`;
const holeNo = () => String(hole.no === null ? +E.dateOf(hole.day).slice(8) : hole.no + 1);
function hud() {
  showTip();
  const busy = !!(flight || fly), v = flight?.before || st;
  stage.classList.toggle("dh-quiet", busy && mode === "play");
  stage.classList.toggle("dh-swinging", !!swing);
  stage.dataset.state = mode === "field" ? "field" : !$("intro").hidden ? "intro" : swing ? "swing" : busy ? "moving" : st.over ? "over" : "address";
  $("fieldbar").hidden = mode !== "field";
  $("minibox").hidden = !mapOn; $("map").setAttribute("aria-pressed", String(mapOn));
  $("holeno").textContent = holeNo();
  const s = $("status");
  $("where").textContent = `Par ${hole.par}`;
  if (mode === "field") { s.textContent = `Shot ${stepK}`; $("shotcard").hidden = $("contact").hidden = $("swingbox").hidden = $("look").hidden = true; return; }
  if (v.over) s.innerHTML = `<b>${scoreWord(E.scoreOf(v), hole.par)}</b>`;
  else s.innerHTML = `<span class="dh-sr">Shot ${v.strokes + 1}, </span>${FLAG}<b>${m1(E.distMM(v.x, v.y, hole.pin[0], hole.pin[1]))} m</b><span class="dh-sr"> to the pin</span>`;
  const idle = !st.over && !busy, clubs = E.clubsFor(hole, st), putt = putting();
  $("shotcard").hidden = $("swingbox").hidden = !idle;
  $("club").disabled = clubs.length < 2 || !!swing;
  $("club").innerHTML = `<b>${CLUB[club]}</b>`;
  $("club").setAttribute("aria-label", clubs.length < 2 ? CLUB[club] : `${CLUB[club]}: tap for the next club`);
  $("shapebtn").setAttribute("aria-label", `Shape: ${shapeWords()}`);
  $("swingbtn").textContent = swing ? "Tap" : putt ? "Putt" : "Swing";
  $("contact").hidden = !idle || !shapes();
  if (!idle || !shapes()) shapeOpen = false;
  $("contact").classList.toggle("dh-flat", !heights());
  $("pick").hidden = !shapeOpen; $("shapebtn").setAttribute("aria-expanded", String(shapeOpen));
  $("cdot").style.transform = `translate(${(shape.spin - 2) * 11}px, ${(1 - shape.high) * 15}px)`;
  $("cdot2").style.transform = `translate(${(shape.spin - 2) * 8}px, ${(1 - shape.high) * 11}px)`;
  for (const [el, on] of [["cdraw", shape.spin < 2], ["cfade", shape.spin > 2], ["chigh", shape.high > 1], ["clow", shape.high < 1]]) $(el).setAttribute("aria-pressed", String(on));
  $("look").hidden = !idle || putt;
  $("look").dataset.view = String(view); $("look").setAttribute("aria-label", `Camera: ${VIEWS[view]}. Tap for ${VIEWS[(view + 1) % VIEWS.length]}`);
}
// what the shot did, said big over the hole for a moment once the ball has stopped
let calloutT = 0;
function hideCallout() { clearTimeout(calloutT); if (els.callout) els.callout.hidden = true; }
function callout(big, sub, gold = false) {
  $("callbig").textContent = big; $("callsub").textContent = sub;
  const c = $("callout"); c.hidden = false; c.classList.toggle("dh-gold", gold); replay(c, "dh-in");
  clearTimeout(calloutT); calloutT = setTimeout(hideCallout, 1600);
}

// ------------------------------------------------------------ the field's shots, as thick arcs in the air

function arcPts(s, n = 20) {
  const v = p => [p[0] / 1e6, p[1] / 1e6], a = v(s.start), m = v(s.mid), l = v(s.land), r = v(s.rest), out = [];
  const bez = (p0, c, p1, u) => [(1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * c[0] + u * u * p1[0], (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * c[1] + u * u * p1[1]];
  if (s.club === E.PUTTER) {
    const c = [2 * m[0] - (a[0] + r[0]) / 2, 2 * m[1] - (a[1] + r[1]) / 2];
    for (let i = 0; i <= n; i++) { const p = bez(a, c, r, i / n); out.push(W3(p[0], p[1], 0.06)); }
    return out;
  }
  const c = [2 * m[0] - (a[0] + l[0]) / 2, 2 * m[1] - (a[1] + l[1]) / 2], cl = hole.engine?.clubs?.[s.club];
  const D = Math.hypot(l[0] - a[0], l[1] - a[1]), full = (cl?.carry || D) * s.power / 1000;
  const apex = apexOf(s.club, s.power) * clamp(D / (full * 0.85 || 1), 0.3, 1);
  const ha = G(a[0], a[1]), hl = G(l[0], l[1]);
  for (let i = 0; i <= n; i++) { const u = i / n, p = bez(a, c, l, u); out.push(A3(p[0], p[1], ha + (hl - ha) * u + 4 * apex * u * (1 - u) + 0.06)); }
  if (Math.hypot(r[0] - l[0], r[1] - l[1]) > 0.3) out.push(W3(r[0], r[1], 0.06));
  return out;
}
// a name over a friend's ball, a fixed size on screen (under 1% of its height) and a little see-through, so the hole shows
function label(text, at) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), font = "600 34px Oswald, 'Arial Narrow', sans-serif";
  g.font = font; const w = Math.ceil(g.measureText(text).width) + 24; c.width = w; c.height = 48;
  g.fillStyle = "rgba(10,24,15,.85)"; g.fillRect(0, 0, w, 48); g.font = font; g.fillStyle = FRIEND; g.textBaseline = "middle"; g.fillText(text, 12, 26);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(c), depthTest: false, transparent: true, opacity: 0.7, sizeAttenuation: false }));
  sp.center.set(0.5, -0.4); sp.scale.set(0.0065 * w / 48, 0.0065, 1); sp.position.copy(at); sp.renderOrder = 30;
  return sp;
}
// every line is cut into the same SEGS pieces and laid out piece by piece across the players, so drawing the first k
// pieces grows all of them together; a ball rides each line's tip
const SEGS = 25, FLY_MS = 2600, HOLD_MS = 1100;
let anim = null, autoplay = true;
function arcFixed(s) {
  const p = arcPts(s, SEGS - 1);
  while (p.length < SEGS + 1) p.push(p.at(-1));
  return p;
}
const tipOf = (p, j) => { const i = Math.min(SEGS - 1, Math.floor(j)); return p[i].clone().lerp(p[i + 1], Math.min(1, j - i)); };
function heads(colour, size, n) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: colour, size, map: dotTex, alphaTest: 0.5, sizeAttenuation: false, transparent: true, opacity: 0.95, depthTest: false }));
  m.frustumCulled = false; m.renderOrder = 40; return m;
}
// what the view frames for a shot: every named ball's start and finish, and the crowd's middle 80% each way, so one
// wild shot doesn't pull it out; far enough back that it all fits, never closer than a putt needs; on a narrow
// (portrait) screen its width is what limits, so it stands further back
function frameOf(named, crowd) {
  const ends = p => [p[0], p[SEGS]];
  let pts = named.flatMap(n => ends(n.pts));
  if (crowd.length) {
    const qs = crowd.flatMap(ends), at = (vs, f) => vs.slice().sort((a, b) => a - b)[Math.floor(f * (vs.length - 1))];
    const xs = qs.map(v => v.x), zs = qs.map(v => v.z), x0 = at(xs, 0.1), x1 = at(xs, 0.9), z0 = at(zs, 0.1), z1 = at(zs, 0.9);
    pts = pts.concat(qs.filter(v => v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1));
  }
  if (!pts.length) return null;
  const box = new THREE.Box3().setFromPoints(pts), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  return { target: new THREE.Vector3(c.x, G(c.x, -c.z), c.z), r: clamp(Math.max(size.x, size.z) * 1.2 / Math.min(1, camera.aspect) + 10, 12, 900) };
}
function buildField() {
  while (fieldG.children.length) dispose(fieldG.children[0]);
  const crowd = lines.map(shots => shots[stepK - 1]).filter(Boolean).map(arcFixed), named = [];
  for (const f of friends.slice(0, 30)) { const s = f.shots[stepK - 1]; if (s) named.push({ pts: arcFixed(s), colour: FRIEND, width: 3.5, name: f.name }); }
  const ds = dale?.state.shots[stepK - 1]; if (ds) named.push({ pts: arcFixed(ds), colour: DALE, width: 5 });
  const ms = st.shots[stepK - 1]; if (ms) named.push({ pts: arcFixed(ms), colour: YOU, width: 6 });
  anim = { t0: null, last: 0, crowd, named, line: null, dots: null, frame: frameOf(named, crowd) };
  orbit.held = false;
  if (crowd.length) {
    const segs = [];
    for (let j = 0; j < SEGS; j++) for (const p of crowd) segs.push(p[j].x, p[j].y, p[j].z, p[j + 1].x, p[j + 1].y, p[j + 1].z);
    anim.line = fatLine(segs, fatMaterial("#ffffff", 2.2, 0.32, false)); anim.dots = heads(0xffffff, 6, crowd.length);
    fieldG.add(anim.line, anim.dots);
  }
  for (const n of named) {
    n.line = fatLine(polySegs(n.pts), fatMaterial(n.colour, n.width, 1, false)); n.dot = heads(new THREE.Color(n.colour), n.width + 6, 1);
    fieldG.add(n.line, n.dot);
    if (n.name) { n.label = label(n.name, n.pts.at(-1)); fieldG.add(n.label); }
  }
  fieldG.children.forEach((c, i) => { if (c.renderOrder < 30) c.renderOrder = 10 + i; });
  stepField(null);
  wake();
}
// how far the lines have drawn, then on to the next shot while playing; reduced motion shows each shot drawn
function stepField(now) {
  const a = anim; if (!a) return;
  // a frame that comes late (the first, drawing the whole hole) holds the flight rather than skipping it
  if (now !== null) { if (a.t0 === null) a.t0 = now; else if (now - a.last > 250) a.t0 += now - a.last - 17; a.last = now; }
  const u = reduce ? 1 : now === null ? 0 : clamp((now - a.t0) / FLY_MS, 0, 1), e = 1 - (1 - u) * (1 - u), j = e * SEGS;
  const put = (pts, m) => { const v = tipOf(pts, j); m.geometry.attributes.position.setXYZ(0, v.x, v.y, v.z); m.geometry.attributes.position.needsUpdate = true; return v; };
  if (a.line) {
    a.line.geometry.setDrawRange(0, Math.ceil(j) * a.crowd.length * 6);
    const pos = a.dots.geometry.attributes.position;
    a.crowd.forEach((p, i) => { const v = tipOf(p, j); pos.setXYZ(i, v.x, v.y, v.z); });
    pos.needsUpdate = true;
  }
  for (const n of a.named) {
    n.line.geometry.setDrawRange(0, Math.ceil(j) * 6);
    const v = put(n.pts, n.dot); if (n.label) n.label.position.copy(v);
  }
  if (reduce || !autoplay || now === null || now - a.t0 < FLY_MS + HOLD_MS) return;
  if (stepK >= fieldMost()) { autoplay = false; fieldPanel(); return; }
  stepK++; fieldPanel(); buildField(); hud();
}
const fieldMost = () => Math.max(1, st.shots.length, dale?.state.shots.length || 0, ...lines.map(r => r.length), ...friends.map(f => f.shots.length));
const fieldMoving = () => !!(mode === "field" && anim && (!reduce && (autoplay || anim.t0 === null || performance.now() - anim.t0 < FLY_MS)
  || (anim.frame && (orbit.target.distanceTo(anim.frame.target) > 0.05 || (!orbit.held && Math.abs(orbit.r - anim.frame.r) > 0.05)))));
function fieldPanel() {
  const n = k => lines.filter(r => r.length >= k).length + friends.filter(f => f.shots.length >= k).length;
  const most = fieldMost();
  $("steps").innerHTML = (reduce ? "" : `<button type="button" class="btn small" data-play aria-pressed="${autoplay}">${autoplay ? "Pause" : "Play"}</button>`) + Array.from({ length: Math.max(1, most) }, (_, i) => `<button type="button" class="btn small" data-step="${i + 1}" aria-pressed="${i + 1 === stepK}" ${n(i + 1) || st.shots[i] || dale?.state.shots[i] ? "" : "disabled"}>${i + 1}</button>`).join("");
  const shown = lines.length + friends.length;
  $("stepnote").textContent = shown ? `Shot ${stepK}: ${n(stepK)} of the ${shown} shown took one.${dale && !dale.state.shots[stepK - 1] ? " Dale was already in." : ""}` : "Nobody else has finished yet.";
}

// ------------------------------------------------------------ tips: each shows the first time its thing comes up, once per
// account

let tipKey = null;
const TIPS = {
  wind: "The line is drawn in still air: aim into the wind.",
  rise: "Uphill plays longer, downhill shorter.",
  woods: "In the woods only the iron and wedge work, 60% as far. Chip out.",
  heather: "Heather: only the iron and wedge work, about 70% as far.",
  hardpan: "Hardpan: the iron and wedge go three quarters as far, and run.",
  marram: "Marram: only the iron and wedge work, about 60% as far.",
  snow: "Snow: only the iron and wedge work, short, and the ball stops where it lands.",
  jungle: "The jungle is lost: a shot, and a drop where it went in.",
  mulch: "Mulch: only the iron and wedge work, about 70% as far.",
  scree: "Scree: only the iron and wedge work, about 70% as far, and it kicks on.",
  reeds: "Reeds: only the wedge gets out, about two thirds as far.",
  pot: "Pot bunker: only the wedge gets out, and it comes out short.",
  thin: "Thin air: off the tee and the fairway a shot carries 8% further.",
  sea: "The sea costs a shot. You drop by where it went over.",
  sand: "Out of sand the ball comes up short. The wedge loses least.",
  water: "Water or lost costs a shot. You drop where it went in.",
  aim: "Tap to aim. Swing, then tap on the mark and in the middle.",
  curve: "Shape it on the ball: Draw or Fade bends it, High or Low sets how high it flies.",
  "out of bounds": "White stakes stand close by the fairway here: past them is out of bounds.",
  putt: "Tap to aim. Putt, then tap on the mark.",
  green: "Yellow, orange and red lines are steeper ground. The specks drift downhill.",
};
function tipFor() {
  if (st.over || flight || fly || swing || mode !== "play" || !$("intro").hidden) return null;
  const want = [];
  const last = st.shots.at(-1);
  if (last?.penalty) want.push(penaltyOf(last));
  if (st.lie === E.OFF) want.push(hole.env.id === "woods" ? "woods" : hole.lies[E.OFF].name);
  if (st.lie === E.SAND) want.push(dressOf(hole).sand ? "pot" : "sand");
  want.push(putting() ? "putt" : "aim");
  if (dressOf(hole).tip) want.push(dressOf(hole).tip);
  if (putting() && greenRead && greenRead.relief >= 30) want.push("green");
  if (!putting() && hole.wind.w >= 15) want.push("wind");
  if (!putting() && Math.abs(riseTo()) >= 2) want.push("rise");
  if (!putting() && bounces2() && inputs.length >= 2) want.push("curve");
  return want.find(k => !opts.tips?.[k]) || null;
}
function showTip() {
  if (!tipKey) { tipKey = tipFor(); if (tipKey) opts.onTip?.(tipKey); }
  let text = tipKey && !(flight || swing) ? TIPS[tipKey] : null;
  if (st.over && !flight && opts.onNext) text = opts.overText?.(st) || null;
  // the first shots of a round get how to play, when no tip is due
  if (!text && mode === "play" && $("intro").hidden && !st.over && !(flight || fly || swing) && inputs.length < 2) text = TIPS[putting() ? "putt" : "aim"];
  $("tip").hidden = !text; if (text) $("tiptext").textContent = text;
  $("tipgo").hidden = !(st.over && !flight && opts.onNext); $("tipgo").textContent = opts.nextLabel || "Next hole";
  $("tipx").hidden = !tipKey;
}

const windWord = w => w < 10 ? "calm" : w < 25 ? "a light breeze" : w < 38 ? "breezy" : "windy";
const LEVEL = ["a gentle one", "an easy-going one", "a steady one", "a testing one", "a tough one"];
const WEEKDAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function showIntro(on) {
  $("intro").hidden = !on; stage.classList.toggle("opening", on); if (!on) return;
  const climb = (E.heightAt(hole, hole.pin[0] / 1000, hole.pin[1] / 1000) - E.heightAt(hole, hole.tee[0] / 1000, hole.tee[1] / 1000)) / 1000;
  const nine = hole.no !== null;
  $("introtag").textContent = opts.tag || "";
  $("introno").textContent = holeNo();
  $("introtitle").textContent = nine ? `Hole ${hole.no + 1} · Par ${hole.par}` : `${dateWords(hole.day)} · Par ${hole.par}`;
  $("introsub").textContent = [`${m1(E.distMM(hole.tee[0], hole.tee[1], hole.pin[0], hole.pin[1]))} m`, hole.env.name,
    `${windWord(hole.wind.w)}${hole.wind.w >= 10 ? ` ${(hole.wind.w / 10).toFixed(1)} m/s` : ""}`,
    Math.abs(climb) >= 1.5 ? `${climb > 0 ? "uphill" : "downhill"} ${Math.abs(climb).toFixed(0)} m` : "level",
    nine ? LEVEL[hole.level] : `${WEEKDAY[E.weekdayOf(hole.day)]}, ${LEVEL[hole.level]}`].join(" · ");
}
const startPlay = () => { showIntro(false); if (fly) { fly = null; snapAddress(); } hud(); };

// ------------------------------------------------------------ input on the canvas, which lives as long as the app

const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hitP = new THREE.Vector3();
function groundAt(e) {
  const r = cv.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  ground.constant = -ballAt.y;
  return ray.ray.intersectPlane(ground, hitP) ? [hitP.x, -hitP.z] : null;
}
function puttTo(e) {
  const p = groundAt(e); if (!p) return;
  const [bx, by] = ballM(), d = Math.hypot(p[0] - bx, p[1] - by); if (d < 0.05) return;
  aimRad = Math.atan2(p[0] - bx, p[1] - by); tgt = clamp(d, 0.2, E.putterRange(hole, st) / 1000);
}
// a tap on the ground: that spot becomes the target, with the shortest club that reaches it after the rise or drop
function aimAtTap(e) {
  const r = cv.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hitAt = ray.intersectObjects(terrain)[0]; if (!hitAt) return;
  const [bx, by] = ballM(), px = hitAt.point.x, py = -hitAt.point.z, d = Math.hypot(px - bx, py - by); if (d < 3) return;
  const swings = E.clubsFor(hole, st).filter(c => c !== E.PUTTER), dz = Math.round((G(px, py) - G(bx, by)) * 1000);
  club = swings.slice().reverse().find(c => E.playsLike(hole, c, Math.round(d * 1000), dz) <= E.carryOf(hole, st, c, 1000)) ?? swings[0];
  aimRad = Math.atan2(px - bx, py - by); tgt = clamp(d, 5, maxCarry());
  goal = addressGoal(); goal.rate = 3; hud();
}
const onStage = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const touches = new Map();
cv.addEventListener("pointerdown", e => {
  if (!mounted || !hole) return;
  hideCallout();
  if (shapeOpen) { shapeOpen = false; hud(); }
  if (!$("intro").hidden) { startPlay(); return; }   // the tap that clears the opening card only clears it
  if (fly) { fly = null; snapAddress(); hud(); return; }
  if (flight) { flight.t0 = -1e9; return; }
  if (swing) { tapSwing(when(e)); return; }
  cv.setPointerCapture(e.pointerId);
  if (mode === "field") {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    drag = touches.size === 2 ? { kind: "pinch", d: Math.hypot(...[...touches.values()].reduce((a, b) => [a[0] - b[0], a[1] - b[1]])) } : { kind: "orbit", x: e.clientX, y: e.clientY };
    return;
  }
  if (!aiming() || drag) return;
  const [x, y] = onStage(e);
  if (putting()) { drag = { kind: "putt" }; puttTo(e); wake(); return; }
  drag = { kind: "aim", x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
});
cv.addEventListener("pointermove", e => {
  if (!drag) return;
  if (drag.kind === "pinch") {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size < 2) return;
    const d = Math.hypot(...[...touches.values()].reduce((a, b) => [a[0] - b[0], a[1] - b[1]]));
    orbit.r = clamp(orbit.r * drag.d / (d || 1), 10, 1400); orbit.held = true; drag.d = d; wake(); return;
  }
  if (drag.kind === "orbit") {
    orbit.theta -= (e.clientX - drag.x) * 0.006; orbit.phi = clamp(orbit.phi - (e.clientY - drag.y) * 0.004, 0.12, 1.4);
    drag.x = e.clientX; drag.y = e.clientY; wake(); return;
  }
  if (drag.kind === "putt") { puttTo(e); wake(); return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
  drag.moved = true;
  aimRad += (e.clientX - drag.x) * 0.0025;
  tgt = clamp(tgt - (e.clientY - drag.y) * maxCarry() / (0.9 * H), 5, maxCarry());
  drag.x = e.clientX; drag.y = e.clientY;
  snapAddress();
});
const endDrag = e => {
  touches.delete(e.pointerId);
  if (!drag) return;
  const { kind, moved } = drag;
  drag = kind === "pinch" && touches.size === 1 ? { kind: "orbit", x: [...touches.values()][0][0], y: [...touches.values()][0][1] } : null;
  if (kind === "putt") { goal = addressGoal(); goal.rate = 3; }
  if (kind === "aim" && !moved && e.type === "pointerup") aimAtTap(e);
  wake();
};
cv.addEventListener("pointerup", endDrag);
cv.addEventListener("pointercancel", endDrag);
cv.addEventListener("wheel", e => { if (!mounted || mode !== "field") return; e.preventDefault(); orbit.r = clamp(orbit.r * Math.exp(e.deltaY * 0.001), 10, 1400); orbit.held = true; wake(); }, { passive: false });

// the keyboard: arrows aim, Space swings and taps the meter, Escape lets a swing go; W/S and A/D shape the shot
function onKey(e) {
  if (e.target.closest?.("button, input, textarea, select") || mode !== "play" || !hole || e.type === "keyup") return;
  hideCallout();
  if (e.key === " ") {
    e.preventDefault();
    if (e.repeat) return;
    if (!$("intro").hidden || fly) { startPlay(); return; }
    if (swing) tapSwing(when(e)); else startSwing();
    return;
  }
  if (e.key === "Escape" && swing) { swing = null; hideMeter(); hud(); return; }
  if (!aiming() || swing) return;
  const k = e.key.toLowerCase();
  if (k === "a" || k === "d" || k === "w" || k === "s") { setShape(k === "a" ? -1 : k === "d" ? 1 : 0, k === "w" ? 1 : k === "s" ? -1 : 0); return; }
  const turn = putting() ? 0.004 : 0.01, far = putting() ? E.putterRange(hole, st) / 1000 : maxCarry();
  if (e.key === "ArrowLeft") aimRad -= turn; else if (e.key === "ArrowRight") aimRad += turn;
  else if (e.key === "ArrowUp") tgt = Math.min(far, tgt + (putting() ? 0.2 : 2));
  else if (e.key === "ArrowDown") tgt = Math.max(putting() ? 0.2 : 5, tgt - (putting() ? 0.2 : 2));
  else return;
  e.preventDefault(); snapAddress();
}
const sized = new ResizeObserver(() => {
  if (!stage || !renderer) return;
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
  res.set(W, H); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); wake();
});

// ------------------------------------------------------------ mounting

const MARKUP = `<div class="dh-stage" data-el="stage">
  <div class="dh-hud dh-top">
    <div class="dh-plate dh-holecard"><b class="dh-no" data-el="holeno"></b><div><p class="dh-sr" data-el="label"></p><p class="dh-where" data-el="where"></p><p class="dh-status" data-el="status"></p></div></div>
    <div class="dh-side">
      <div class="dh-plate dh-wind"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M20 4v3M20 33v3M4 20h3M33 20h3" class="tick"/><path data-el="windarrow" d="M20 8l7 12h-4.5v12h-5V20H13z"/></svg><span data-el="windtxt">calm</span></div>
      <button type="button" class="dh-ic dh-look" data-el="look" data-view="0" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 10a1.5 1.5 0 0 1 1.5-1.5h1.8l1.4-2h3.6l1.4 2h1.8a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="9" cy="13.5" r="2.8"/><path class="v1" d="M19.5 11V4M17 6.5l2.5-2.5 2.5 2.5"/><path class="v2" d="M19.5 4v7M17 8.5l2.5 2.5 2.5-2.5"/></svg></button>
      <button type="button" class="dh-ic dh-map" data-el="map" aria-label="Map of the hole" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/></svg></button>
      <button type="button" class="dh-ic dh-sound" data-el="sound" aria-label="Sound" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path class="on" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>
    </div>
  </div>
  <p class="dh-target" data-el="target" hidden></p>
  <div class="dh-mini" data-el="minibox" hidden><canvas data-el="mini" aria-label="The whole hole from above"></canvas></div>
  <div class="dh-callout" data-el="callout" hidden><b data-el="callbig"></b><span data-el="callsub"></span></div>
  <div class="dh-intro" data-el="intro" hidden><b class="dh-no" data-el="introno"></b><em data-el="introtag"></em><b data-el="introtitle"></b><span data-el="introsub"></span><button type="button" data-el="introplay">Play</button></div>
  <div class="dh-meter" data-el="meter" hidden>
    <p class="dh-msay" data-el="msay"></p>
    <div class="dh-bar" data-el="mbar"><span class="dh-track"><i class="dh-fill" data-el="mfill"></i></span><i class="dh-sweet" data-el="msweet"></i><i class="dh-mark" data-el="mmark"></i><i class="dh-needle" data-el="mneedle"></i><i class="dh-flash" data-el="mflash"></i></div>
    <div class="dh-aim" data-el="maim" hidden><i class="dh-b dh-way"></i><i class="dh-b dh-near"></i><i class="dh-b dh-mid"></i><i class="dh-b dh-near dh-r"></i><i class="dh-b dh-way dh-r"></i><i class="dh-needle dh-pin" data-el="mpin"></i><i class="dh-flash" data-el="mflash2"></i></div>
  </div>
  <div class="dh-hud dh-bottom">
    <div class="dh-shotcard" data-el="shotcard">
      <button type="button" class="dh-club" data-el="club"></button>
    </div>
    <div class="dh-swingbox" data-el="swingbox">
      <button type="button" class="dh-swing" data-el="swingbtn">Swing</button>
    </div>
    <div class="dh-contact" data-el="contact" hidden>
      <button type="button" class="dh-shapebtn" data-el="shapebtn" aria-expanded="false" aria-label="Shape: Straight"><span class="dh-ballc dh-ballmini" aria-hidden="true"><i data-el="cdot2"></i></span></button>
      <div class="dh-pick" data-el="pick" role="group" aria-label="Shape the shot" hidden>
        <button type="button" data-el="chigh" data-sh="0,1">High</button>
        <button type="button" data-el="cdraw" data-sh="-1,0">Draw</button>
        <div class="dh-ballc" data-el="ballc" aria-hidden="true"><i data-el="cdot"></i></div>
        <button type="button" data-el="cfade" data-sh="1,0">Fade</button>
        <button type="button" data-el="clow" data-sh="0,-1">Low</button>
      </div>
    </div>
  </div>
</div>
<div class="dh-tip" data-el="tip" role="status" hidden><span data-el="tiptext"></span><button type="button" class="dh-x" data-el="tipx" aria-label="Close the tip">×</button><button type="button" class="dh-go" data-el="tipgo" hidden>Play today's round</button></div>
<p class="dh-note" data-el="note" aria-live="polite"></p>
<div class="dh-field" data-el="fieldbar" hidden>
  <div class="dh-steps" data-el="steps"></div>
  <p class="dh-key"><span><i class="you"></i>You</span><span><i class="dale"></i>Dale</span><span><i class="friend"></i>Friends</span><span><i class="others"></i>Everyone else</span></p>
  <p class="dh-stepnote" data-el="stepnote"></p>
</div>`;

function unmount() {
  if (!mounted) return;
  mounted = false; cancelAnimationFrame(raf);
  removeEventListener("keydown", onKey);
  sized.disconnect();
  swing = null; flight = null; fly = null; drag = null; touches.clear();
  hideMeter(); clearTimeout(calloutT); dropTrail(); kick = null; stopFx(); F.rest();
}

/**
 * Show a hole in `root`. opts: hole, dale (his round), label (which hole, over the stage), tag (the opening card's first line), inputs (shots
 * already played: no opening, carry on from there), tips and onTip(key), onShot(inputs, st) after every stroke,
 * onOver(st, inputs) once the last ball has stopped; onNext, with nextLabel and overText, for a button under the hole
 * once it is over (the next of the day's holes). Returns a handle.
 */
export function mountGame(root, o) {
  unmount();
  opts = o;
  root.innerHTML = MARKUP;
  els = {}; root.querySelectorAll("[data-el]").forEach(el => { els[el.dataset.el] = el; });
  stage = els.stage; els.label.textContent = o.label || "";
  if (!renderer) { stage.insertAdjacentHTML("beforeend", `<p class="dh-nogl">This phone can't draw 3D (WebGL is off), so Dale's Daily can't be played here.</p>`); return { destroy() {}, setMode() {}, showField() {} }; }
  stage.prepend(cv);
  mounted = true;
  addEventListener("keydown", onKey);
  sized.observe(stage);
  W = stage.clientWidth || 1; H = stage.clientHeight || 1;

  $("tipx").addEventListener("click", () => { tipKey = null; $("tip").hidden = true; });
  // Safari lets sound start on a finger lifting more surely than on one coming down: any lift on the hole opens it
  stage.addEventListener("touchend", F.unlock, { passive: true }); stage.addEventListener("pointerup", F.unlock);
  // a tap on these takes no focus, so Space still swings
  for (const k of ["sound", "map", "look", "club", "swingbtn", "contact"]) $(k).addEventListener("pointerdown", e => e.preventDefault());
  for (const k of ["look", "club", "contact"]) $(k).addEventListener("pointerdown", hideCallout);
  // the button acts as it is pressed, not as the finger comes off; a click with no pointer is the keyboard's
  $("swingbtn").addEventListener("pointerdown", e => { if (swing) tapSwing(when(e)); else startSwing(); });
  $("swingbtn").addEventListener("click", e => { if (e.detail) return; if (swing) tapSwing(when(e)); else startSwing(); });
  $("contact").addEventListener("click", e => { const b = e.target.closest("[data-sh]"); if (b) setShape(...b.dataset.sh.split(",").map(Number)); });
  $("shapebtn").addEventListener("click", () => { shapeOpen = !shapeOpen; hud(); });
  $("ballc").addEventListener("click", e => {
    // a tap on the ball: where on it, left a draw, right a fade, above high, below low
    const r = $("ballc").getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1;
    if (!aiming() || swing || !shapes()) return;
    shape = { spin: clamp(Math.round(2 + dx * 2.4), 0, 4), high: heights() ? clamp(Math.round(1 - dy * 1.4), 0, 2) : 1 };
    aimKey = ""; hud(); wake();
  });
  $("sound").setAttribute("aria-pressed", String(F.soundOn()));
  $("sound").addEventListener("click", () => { const on = !F.soundOn(); F.setSound(on); $("sound").setAttribute("aria-pressed", String(on)); });
  $("map").addEventListener("click", () => { mapOn = !mapOn; hud(); wake(); });
  $("tipgo").addEventListener("click", () => opts.onNext?.());
  $("introplay").addEventListener("click", startPlay);
  $("look").addEventListener("click", () => { nextView(); goal = addressGoal(); hud(); wake(); });
  $("club").addEventListener("click", () => {
    const clubs = E.clubsFor(hole, st);
    if (swing || clubs.length < 2) return;
    const was = club, keepAim = aimRad; club = clubs[(clubs.indexOf(club) + 1) % clubs.length];
    firstLine();
    if (was !== E.PUTTER && !putting()) aimRad = keepAim;
    aimKey = ""; goal = addressGoal(); hud(); wake();
  });
  $("steps").addEventListener("click", e => {
    if (e.target.closest("[data-play]")) {
      // Play on a finished shot moves on, and from the last one starts again
      autoplay = !autoplay;
      if (autoplay && (!anim || (anim.t0 !== null && performance.now() - anim.t0 >= FLY_MS))) { stepK = stepK >= fieldMost() ? 1 : stepK + 1; buildField(); hud(); }
      fieldPanel(); wake(); return;
    }
    const b = e.target.closest("[data-step]"); if (b) { stepK = +b.dataset.step; autoplay = false; fieldPanel(); buildField(); hud(); }
  });

  hole = o.hole; st = E.start(hole); inputs = []; resetShape(); hideCallout(); dale = o.dale; lines = []; friends = []; stepK = 1;
  tipKey = null;
  flight = null; fly = null; goal = null; drag = null; swing = null; aimKey = ""; mode = "play";
  line = centreline(); buildWorld(hole); warmFx();
  while (fieldG.children.length) dispose(fieldG.children[0]);
  fieldG.visible = false;
  const keep = o.inputs && o.inputs.length ? o.inputs : null;
  if (keep) for (const i of keep) { if (st.over) break; try { shotFrames(i, false); } catch { break; } }
  club = E.suggestClub(hole, st); if (!st.over) firstLine();
  placeBall();
  if (!reduce && !keep) { clearView(null); fly = { t0: performance.now(), L: line.length * 2, dur: 1600 + line.length * 2 * 6 }; stepFly(performance.now()); }
  else snapAddress();
  showIntro(!keep && !st.over);
  hud(); wake(1000);
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return {
    destroy: unmount,
    get state() { return st; },
    get inputs() { return inputs.slice(); },
    setMode(md) {
      if (!mounted) return;
      if (flight) { flight.t0 = -1e9; stepFlight(performance.now(), 1); }
      swing = null; hideMeter(); hideCallout(); dropTrail(); kick = null; stopFx();
      fly = null; mode = md; showIntro(false);
      fieldG.visible = md === "field";
      if (md === "field") {
        clearView(null); stepK = 1; autoplay = !reduce; fieldPanel(); buildField();
        const [tx, ty] = [hole.tee[0] / 1e6, hole.tee[1] / 1e6], [px, py] = pinM(), bx = base.box.map(v => v / 1000);
        orbit.target.copy(W3((tx + px) / 2, (ty + py) / 2, 0));
        orbit.theta = Math.atan2(-(px - tx), py - ty); orbit.phi = 0.9;
        orbit.r = Math.max(bx[2] - bx[0], bx[3] - bx[1]) * 0.62;
      } else snapAddress();
      placeBall(); hud(); wake();
    },
    // the field's lines: each an unpacked path (E.unpackPath); friends as { name, shots }
    showField(rows, named) {
      lines = rows; friends = named; stepK = 1; autoplay = !reduce;
      if (mounted && mode === "field") { fieldPanel(); buildField(); hud(); }
    },
  };
}
