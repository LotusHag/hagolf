// Cart Racer: the woods' shallow roots. A big tree there throws a few roots out over the ground, the same ones for
// the sim (which knocks the cart about as it crosses one) and the scene (which draws them). Pure.
const TAU = Math.PI * 2;

/** The roots of one tree [x, z, trunk r, crown r, height, kind]: [[ax, az, bx, bz], ...], none for the small kind. */
export function rootsOf(t) {
  if (t[5]) return [];
  let n = Math.imul(Math.round(t[0] * 8), 374761393) ^ Math.imul(Math.round(t[1] * 8), 668265263);
  const next = () => { n = Math.imul(n ^ n >>> 15, 2246822519); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
  const count = 3 + Math.floor(next() * 3), turn = next() * TAU, out = [];
  for (let i = 0; i < count; i++) {
    const a = turn + (i + (next() - 0.5) * 0.5) * TAU / count, len = t[3] * (0.9 + next() * 0.9) + 1.2;
    out.push([t[0] + Math.sin(a) * (t[2] + 0.5), t[1] + Math.cos(a) * (t[2] + 0.5), t[0] + Math.sin(a) * (t[2] + len), t[1] + Math.cos(a) * (t[2] + len)]);
  }
  return out;
}
