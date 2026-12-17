// Cart Racer: how far a ramp stands above the land at a point, in metres. Pure; sim.js adds it to the ground.
// A ramp is a wedge from nothing at its start to r.h at its lip. Its sides and its back are steep banks, not walls:
// sim.js puts a cart on the ground under it, so a sheer face would throw a cart that drove into one into the sky.
export const RAMP = { curve: 1.4, side: 1.2, back: 1.5 };

export function rampLift(h, x, z) {
  let up = 0;
  for (const r of h.ramps) {
    const ax = x - r.x, az = z - r.z, u = ax * r.dx + az * r.dz;
    if (u <= 0 || u >= r.l + RAMP.back) continue;
    const v = Math.abs(az * r.dx - ax * r.dz), edge = r.w / 2 + RAMP.side;
    if (v >= edge) continue;
    const top = u <= r.l ? r.h * (u / r.l) ** RAMP.curve : r.h * (1 - (u - r.l) / RAMP.back);
    up = Math.max(up, top * Math.min(1, (edge - v) / RAMP.side));
  }
  return up;
}
