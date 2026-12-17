// Cart Racer: how far the raised cart path stands above the land at a point, in metres. Pure; sim.js adds it to the ground.
import { segDist } from "./courses.js";

// The shoulder is a convex parabola, not a short straight bevel: sim.js throws the cart with whatever climb it had when
// the ground's rise drops by more than about 1.35 m/s in a step, so the rise must die away slowly. 2·H/RUN² is the bend,
// and under 0.06 /m the cart stays down at any speed it reaches (about 52 m/s).
export const PATH = { H: 0.2, OUT: 1.3, IN: 1.4 };
const RUN = PATH.OUT + PATH.IN, CS = 8;

// the path and bridge capsules by cell of CS metres, so a point asks only the few near it
function index(h) {
  const nx = Math.ceil(h.W / CS), nz = Math.ceil(h.D / CS), cells = new Array(nx * nz).fill(null);
  for (const p of [...h.shapes[6].prims, ...h.shapes[7].prims]) {
    const pad = p[4] + PATH.OUT;
    const i0 = Math.max(0, Math.floor((Math.min(p[0], p[2]) - pad - h.x0) / CS)), i1 = Math.min(nx - 1, Math.floor((Math.max(p[0], p[2]) + pad - h.x0) / CS));
    const j0 = Math.max(0, Math.floor((Math.min(p[1], p[3]) - pad - h.z0) / CS)), j1 = Math.min(nz - 1, Math.floor((Math.max(p[1], p[3]) + pad - h.z0) / CS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (cells[j * nx + i] ||= []).push(p);
  }
  return (h.plift = { nx, nz, cells });
}

/** Metres inside the path's edge at (x, z): negative outside, -Infinity far from any path. */
export function pathInside(h, x, z) {
  const g = h.plift || index(h), i = Math.floor((x - h.x0) / CS), j = Math.floor((z - h.z0) / CS);
  const near = i < 0 || j < 0 || i >= g.nx || j >= g.nz ? null : g.cells[j * g.nx + i];
  let sd = -Infinity;
  if (near) for (const p of near) { const d = p[4] - segDist(x, z, p[0], p[1], p[2], p[3]); if (d > sd) sd = d; }
  return sd;
}

export function pathLift(h, x, z) {
  const sd = pathInside(h, x, z);
  if (sd <= -PATH.OUT) return 0;
  if (sd >= PATH.IN) return PATH.H;
  const t = 1 - (sd + PATH.OUT) / RUN;
  return PATH.H * (1 - t * t);
}
