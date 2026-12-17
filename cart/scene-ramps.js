// Cart Racer: the ramps as their own meshes standing on the ground. Needs window.THREE.
import { groundAt } from "./sim.js";
import { rampLift, RAMP } from "./lift-ramp.js";

const DECK = "#c98a3c", WALL = "#8a5524", MARK = "#fff3c4";

export function rampMeshes(h, look) {
  const THREE = window.THREE;
  if (!h.ramps.length) return [];
  const deck = [], wall = [], mark = [];
  for (const r of h.ramps) {
    // a point of the ramp, u along it and v across, at the height the cart is driven at
    const at = (u, v, up = 0.08) => { const x = r.x + r.dx * u - r.dz * v, z = r.z + r.dz * u + r.dx * v; return [x, groundAt(h, x, z) + rampLift(h, x, z) + up, z]; };
    const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...b, ...d, ...c);
    const hw = r.w / 2, us = [], vs = [-hw - RAMP.side];
    for (let i = 0; i <= 6; i++) us.push(r.l * i / 6);
    us.push(r.l + RAMP.back);
    for (let i = 0; i <= 4; i++) vs.push(-hw + r.w * i / 4);
    vs.push(hw + RAMP.side);
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++)
      quad(us[i + 1] <= r.l && vs[j] >= -hw && vs[j + 1] <= hw ? deck : wall, at(us[i], vs[j]), at(us[i + 1], vs[j]), at(us[i], vs[j + 1]), at(us[i + 1], vs[j + 1]));
    // the foot goes into the land all the way round, so no gap shows where the ground's own triangles dip
    const rim = [...us.map(u => [u, vs[0]]), ...vs.map(v => [us.at(-1), v]), ...us.map(u => [u, vs.at(-1)]).reverse(), ...vs.map(v => [0, v]).reverse()];
    for (let i = 0; i + 1 < rim.length; i++) quad(wall, at(...rim[i]), at(...rim[i + 1]), at(...rim[i], -0.6), at(...rim[i + 1], -0.6));
    // chevrons up the deck, each arm in three pieces so it lies on the curve, and a band along the lip
    for (let u = 2.6; u < r.l - 1; u += 2.6) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const v0 = s * (hw - 0.7) * (1 - k / 3), v1 = s * (hw - 0.7) * (1 - (k + 1) / 3), u0 = u - 1.7 * (1 - k / 3), u1 = u - 1.7 * (1 - (k + 1) / 3);
      quad(mark, at(u0, v0, 0.13), at(u1, v1, 0.13), at(u0 - 0.9, v0, 0.13), at(u1 - 0.9, v1, 0.13));
    }
    for (let j = 1; j + 2 < vs.length; j++) quad(mark, at(r.l - 0.6, vs[j], 0.13), at(r.l, vs[j], 0.13), at(r.l - 0.6, vs[j + 1], 0.13), at(r.l, vs[j + 1], 0.13));
  }
  const mesh = (tris, hex, lift) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), flatShading: true, side: THREE.DoubleSide, polygonOffset: lift, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  };
  return [mesh(wall, WALL, false), mesh(deck, DECK, false), mesh(mark, MARK, true)];
}
