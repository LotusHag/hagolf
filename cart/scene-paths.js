// Cart Racer: the cart paths as their own meshes over the ground. Needs window.THREE.
// A path is a ribbon swept round its centre line: spokes out from the line a metre apart, up one side, round the end,
// back down the other. Its top is sim.js's own ground (the land and lift-path.js's rise), so the wheels sit on it.
import * as M from "./sim.js";
import { segDist } from "./courses.js";

const STEP = 1, CAP = 10, UP = 0.04, KERB = 0.24, FOOT = 0.3;

// the points of a run of capsules laid end to end, a metre apart
function line(prims) {
  const pts = [[prims[0][0], prims[0][1]], ...prims.map(p => [p[2], p[3]])], out = [pts[0]];
  let need = STEP;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
    let at = 0;
    while (l - at >= need) { at += need; out.push([ax + (bx - ax) * at / l, az + (bz - az) * at / l]); need = STEP; }
    need -= l - at;
  }
  const end = pts.at(-1), last = out.at(-1);
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 0.3 || out.length < 2) out.push(end); else if (out.length > 1) out[out.length - 1] = end;
  return out;
}
// capsules that follow one another, as runs
function runs(prims) {
  const out = [];
  for (const p of prims) {
    const run = out.at(-1), q = run?.at(-1);
    if (q && Math.hypot(q[2] - p[0], q[3] - p[1]) < 0.01) run.push(p); else out.push([p]);
  }
  return out;
}

export function pathMeshes(h, look) {
  const THREE = window.THREE, path = h.shapes[6].prims, bridge = h.shapes[7].prims;
  if (!path.length) return [];
  const shade = (hex, k, to = 0) => { const c = new THREE.Color(hex).convertSRGBToLinear(); return [lerp(c.r * k, 1, to), lerp(c.g * k, 1, to), lerp(c.b * k, 1, to)]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const TOP = shade(look.path, 1), LINE = shade(look.path, 1, 0.6), EDGE = shade(look.path, 0.66), SIDE = shade(look.path, 0.42), WOOD = shade("#7a5a3c", 1);
  const pos = [], colr = [];
  const tri = (a, b, c, k) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-10) return;
    // every face of a path looks up or outward, so the side that shows is the one whose normal rises
    if (ny < 0) [b, c] = [c, b];
    pos.push(...a, ...b, ...c); colr.push(...k, ...k, ...k);
  };
  const onBridge = (x, z) => bridge.some(p => segDist(x, z, p[0], p[1], p[2], p[3]) < p[4] + 0.5);
  const onPath = (x, z) => path.some(p => segDist(x, z, p[0], p[1], p[2], p[3]) < p[4] - 0.3);

  function ribbon(prims, deck) {
    const pts = line(prims), n = pts.length, r = prims[0][4];
    // across: the centre line's half, the crown a metre at most a step, the rise, the kerb, then down its side
    const cols = [0, 0.12];
    for (let d = 1; d < r - 1.4 - 0.3; d += 1) cols.push(d);
    cols.push(r - 1.4, r - 0.7, r - KERB, r, r + (deck ? 0.08 : FOOT));
    const C = cols.length;
    const tan = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const spokes = [];
    const spoke = (i, dx, dz, side) => {
      const [cx, cz] = pts[i], v = [];
      for (let j = 0; j < C; j++) {
        const x = cx + dx * cols[j], z = cz + dz * cols[j];
        v.push([x, j === C - 1 ? M.groundAt(h, x, z) - (deck ? 0.7 : 0.12) : M.heightAt(h, x, z) + UP, z]);
      }
      const ex = cx + dx * r, ez = cz + dz * r;
      // where deck and path lie in one plane both keep one colour, as two there would flicker
      spokes.push({ v, dash: side && i % 5 < 2, plain: deck ? onPath(ex, ez) : onBridge(ex, ez) && onBridge(cx, cz) });
    };
    for (let i = 0; i < n; i++) { const [tx, tz] = tan(i); spoke(i, -tz, tx, true); }
    { const [tx, tz] = tan(n - 1); for (let q = 1; q < CAP; q++) { const a = Math.PI * q / CAP; spoke(n - 1, -tz * Math.cos(a) + tx * Math.sin(a), tx * Math.cos(a) + tz * Math.sin(a), false); } }
    for (let i = n - 1; i >= 0; i--) { const [tx, tz] = tan(i); spoke(i, tz, -tx, true); }
    { const [tx, tz] = tan(0); for (let q = 1; q < CAP; q++) { const a = Math.PI * q / CAP; spoke(0, tz * Math.cos(a) - tx * Math.sin(a), -tx * Math.cos(a) - tz * Math.sin(a), false); } }
    for (let s = 0; s < spokes.length; s++) {
      const a = spokes[s], b = spokes[(s + 1) % spokes.length], plain = a.plain || b.plain;
      for (let j = 0; j < C - 1; j++) {
        const k = j === C - 2 ? SIDE : plain ? TOP : j === C - 3 ? EDGE : j === 0 && a.dash && b.dash ? LINE : TOP;
        tri(a.v[j], b.v[j], a.v[j + 1], k); tri(b.v[j], b.v[j + 1], a.v[j + 1], k);
      }
    }
    return { pts, r, tan };
  }

  ribbon(path, false);
  const decks = runs(bridge).map(run => ribbon(run, true));
  const mesh = (p, c) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  };
  const out = [mesh(pos.splice(0), colr.splice(0))];

  // a bridge's rails: a post every three metres down each side, and one rail along their tops
  const box = (a, b, w, t) => {
    // a bar from a to b, w wide and t deep
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, fx = dx / l, fy = dy / l, fz = dz / l;
    let sx = fz, sz = -fx; const sl = Math.hypot(sx, sz);
    if (sl < 1e-4) { sx = 1; sz = 0; } else { sx /= sl; sz /= sl; }
    const ux = -fy * sx * 0 + (sz * fy), uy = sx * fz - sz * fx, uz = -sx * fy;
    const cs = [];
    for (const e of [a, b]) for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cs.push([e[0] + sx * p * w / 2 + ux * q * t / 2, e[1] + uy * q * t / 2, e[2] + sz * p * w / 2 + uz * q * t / 2]);
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (const [i, j, k, m] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      // wound to face away from the bar's middle
      const fc = [(cs[i][0] + cs[k][0]) / 2 - mid[0], (cs[i][1] + cs[k][1]) / 2 - mid[1], (cs[i][2] + cs[k][2]) / 2 - mid[2]];
      for (const [p, q, s] of [[cs[i], cs[j], cs[k]], [cs[i], cs[k], cs[m]]]) {
        const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
        const nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const flip = nn[0] * fc[0] + nn[1] * fc[1] + nn[2] * fc[2] < 0;
        pos.push(...p, ...(flip ? s : q), ...(flip ? q : s)); colr.push(...WOOD, ...WOOD, ...WOOD);
      }
    }
  };
  for (const { pts, r, tan } of decks) for (const side of [1, -1]) {
    let prev = null;
    for (let i = 0; i < pts.length; i += 3) {
      const [tx, tz] = tan(i), x = pts[i][0] - tz * side * (r - 0.3), z = pts[i][1] + tx * side * (r - 0.3), y = M.heightAt(h, x, z);
      const top = [x, y + 0.95, z];
      box([x, y, z], top, 0.2, 0.2);
      if (prev) box(prev, top, 0.1, 0.16);
      prev = top;
    }
  }
  if (pos.length) out.push(mesh(pos, colr));
  return out;
}
