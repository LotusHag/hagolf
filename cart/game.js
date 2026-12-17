// Cart Racer, drawn: a hole from courses.js in three.js, chased from behind the cart, and the thumb turned into the one
// number sim.js steers by. The ground is one mesh with the hole painted on it from the generator's own shapes; trees
// are two instanced meshes; the HUD is DOM over the canvas. One renderer lives for the app's life and its canvas moves
// into whichever screen shows a hole. Needs window.THREE loaded first.
import { SURF } from "./courses.js";
import * as M from "./sim.js";
import { pathMeshes } from "./scene-paths.js";
import { rampMeshes } from "./scene-ramps.js";
import { rootsOf } from "./roots.js";
import * as F from "../dales/feel.js";
import { haptic, hapticSuccess } from "../native.js";

const THREE = window.THREE;
const S = SURF, EV = M.EV, TAU = Math.PI * 2;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const col = hex => new THREE.Color(hex).convertSRGBToLinear();
const BALL = "#f5c84c";

// each place's colours and what stands in its rough: [crown colour, shape] for the generator's two kinds
const LOOK = {
  woods: { rough: "#58a046", fair: "#7cc455", stripe: "#8bd062", green: "#a6e36f", sand: "#f3e2ab", path: "#c9c4b6", water: "#3f9fd8", deep: "#3f7f38", sky: ["#3f9be8", "#d6ecf8"], trees: [["#2f7d45", "pine"], ["#4fa043", "round"]] },
  links: { rough: "#a3b05a", fair: "#86bb58", stripe: "#95c765", green: "#aadb78", sand: "#f4e6b6", path: "#d8cba6", water: "#4c8fb5", deep: "#c2ae5c", sky: ["#7fb0d4", "#e6eeee"], trees: [["#6f9330", "bush"], ["#d1b93c", "bush"]] },
  desert: { rough: "#e0bd84", fair: "#7cc458", stripe: "#8bd066", green: "#a2e072", sand: "#f8e8be", path: "#efe4cf", water: "#35aad0", deep: "#c9995e", sky: ["#3f9bea", "#f6e4cc"], trees: [["#57a050", "cactus"], ["#b8784f", "rock"]] },
  palms: { rough: "#45ad52", fair: "#68c95c", stripe: "#78d56a", green: "#9eea78", sand: "#fff2c8", path: "#e2dbc8", water: "#2cc0d4", deep: "#2f8a41", sky: ["#2aa4f0", "#d0f3f5"], trees: [["#35a850", "palm"], ["#49bd5c", "bush"]] },
  mountain: { rough: "#5f9860", fair: "#78bd6a", stripe: "#87c978", green: "#a3e08a", sand: "#ebe2c8", path: "#b3b0a8", water: "#4fa3dc", deep: "#467a4e", sky: ["#4f9be6", "#eaf1f7"], trees: [["#2f6a50", "pine"], ["#9a9ca1", "rock"]] },
  fens: { rough: "#86a552", fair: "#92c25e", stripe: "#a0ce6b", green: "#b1e07c", sand: "#ecdfae", path: "#c0a682", water: "#4b88a8", deep: "#6b853c", sky: ["#8ab4d2", "#eaf0e4"], trees: [["#68a040", "poplar"], ["#7d993e", "bush"]] },
};
const TRUNK = "#7a5536";
const shade = (hex, k) => { const c = new THREE.Color(hex).multiplyScalar(k); return `#${c.setRGB(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHexString()}`; };

// ------------------------------------------------------------ the pieces

// several geometries as one, each in its own colour
function merge(list) {
  const pos = [], nor = [], colr = [];
  for (const [geo, hex] of list) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = col(hex);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) colr.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  return out;
}
// what stands in the rough, a unit wide and a unit tall: an instance scales it by its crown and its height
const cyl = (r0, r1, h, y, n = 6) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, y + h / 2, 0);
const blob = (ky, y) => new THREE.DodecahedronGeometry(1, 0).scale(1, ky, 1).translate(0, y, 0);
// the trunks are as thick as the generator's, which is what the cart hits
const SHAPES = {
  pine: c => merge([[cyl(0.14, 0.18, 0.24, 0), TRUNK], ...[0, 1, 2].map(k => [new THREE.ConeGeometry(1 - k * 0.22, 0.4, 6).translate(0, 0.42 + k * 0.2, 0), shade(c, 1 + k * 0.09)])]),
  round: c => merge([[cyl(0.15, 0.19, 0.5, 0), TRUNK], [blob(0.32, 0.68), c]]),
  poplar: c => merge([[cyl(0.2, 0.26, 0.2, 0), TRUNK], [cyl(0.75, 1, 0.5, 0.16), c], [new THREE.ConeGeometry(0.75, 0.34, 6).translate(0, 0.83, 0), shade(c, 1.08)]]),
  palm: c => merge([[cyl(0.1, 0.16, 0.9, 0), "#9a7850"], ...[0, 1, 2, 3, 4].map(k => [new THREE.ConeGeometry(0.42, 1, 4).scale(0.07, 1, 1).rotateZ(-Math.PI / 2 - 0.16).translate(0.47, 0.9, 0).rotateY(k * TAU / 5), k % 2 ? shade(c, 1.1) : c])]),
  bush: c => merge([[blob(0.58, 0.42), c]]),
  rock: c => merge([[new THREE.IcosahedronGeometry(1, 0).scale(1, 0.62, 0.85).translate(0, 0.38, 0), c]]),
  cactus: c => merge([[cyl(0.5, 0.5, 0.9, 0), c], [new THREE.ConeGeometry(0.5, 0.1, 6).translate(0, 0.95, 0), c],
    ...[[1, 0.42, 0.34], [-1, 0.3, 0.26]].flatMap(([d, y, hh]) => [[new THREE.BoxGeometry(0.5, 0.07, 0.4).translate(d * 0.68, y + 0.035, 0), c], [cyl(0.24, 0.24, hh, y), shade(c, 1.08)].map((g, i) => (i ? g : g.translate(d * 0.86, 0, 0)))])]),
};
const box = (w, h, d, hex, x = 0, y = 0, z = 0) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex];
// the cart faces +z; its wheels are their own meshes so the front pair can steer
function cartModel() {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), body = new THREE.Mesh(merge([
    box(1.3, 0.34, 2.3, "#f3efe2", 0, 0.52, 0), box(1.3, 0.3, 0.7, "#2f7d4f", 0, 0.82, 0.82), box(1.2, 0.5, 0.5, "#e9e4d4", 0, 0.92, -0.15),
    box(1.2, 0.16, 0.6, "#3b3b3b", 0, 0.72, 0.2), box(1.36, 0.07, 1.6, "#f3efe2", 0, 2, 0.05),
    ...[[-0.6, 0.72], [0.6, 0.72], [-0.6, -0.62], [0.6, -0.62]].map(([x, z]) => box(0.06, 1.3, 0.06, "#3b3b3b", x, 1.35, z)),
    box(0.5, 0.9, 0.36, "#c0392b", -0.28, 1.1, -0.98), box(0.5, 0.9, 0.36, "#27496d", 0.28, 1.1, -0.98),
    box(1, 0.16, 2, "#3b3b3b", 0, 0.28, 0),
  ]), mat);
  body.position.y = 0.2; g.add(body); g.body = body;
  // a pale hub with a bar across it, so the wheel's turning shows
  const disc = (r, w, hex) => [new THREE.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2), hex];
  const tyre = merge([disc(0.38, 0.26, "#26262a"), disc(0.2, 0.3, "#e9e4d4"), box(0.32, 0.09, 0.4, "#8d897c")]);
  g.wheels = [[0.72, 0.85], [-0.72, 0.85], [0.72, -0.8], [-0.72, -0.8]].map(([x, z]) => { const w = new THREE.Mesh(tyre, mat); w.position.set(x, 0.38, z); w.rotation.order = "YXZ"; w.home = [x, z]; g.add(w); return w; });
  return g;
}

// ------------------------------------------------------------ the ground's picture

// the hole painted from the generator's shapes, in metres: x across, z down the canvas
function paint(h, L) {
  const ppm = Math.min(6, 4096 / Math.max(h.W, h.D)), c = document.createElement("canvas");
  c.width = Math.round(h.W * ppm); c.height = Math.round(h.D * ppm);
  const g = c.getContext("2d");
  g.scale(ppm, ppm); g.translate(-h.x0, -h.z0); g.lineCap = g.lineJoin = "round";
  const [deep, fairway, sand, water, green, tee, path, bridge, dirt] = h.shapes.map(s => s.prims);
  const fill = (prims, colour, grow = 0) => {
    g.fillStyle = g.strokeStyle = colour;
    for (const [ax, az, bx, bz, r] of prims) {
      g.beginPath();
      if (ax === bx && az === bz) { g.arc(ax, az, r + grow, 0, TAU); g.fill(); } else { g.lineWidth = 2 * (r + grow); g.moveTo(ax, az); g.lineTo(bx, bz); g.stroke(); }
    }
  };
  g.fillStyle = L.rough; g.fillRect(h.x0, h.z0, h.W, h.D);
  // wide faint bands, so plain rough is still seen to move under the cart
  g.fillStyle = shade(L.rough, 1.025); for (let z = h.z0; z < h.z1; z += 48) g.fillRect(h.x0, z, h.W, 24);
  fill(deep, L.deep);
  // the fairway, mown in bands across the line of play
  fill(fairway, L.fair);
  g.save(); g.beginPath(); for (const [x, z, , , r] of fairway) { g.moveTo(x + r, z); g.arc(x, z, r, 0, TAU); } g.clip();
  g.strokeStyle = L.stripe; g.lineWidth = 90; g.lineCap = "butt";
  for (let i = 0; i + 5 < h.route.length; i += 10) { g.beginPath(); g.moveTo(...h.route[i]); for (let k = 1; k <= 5; k++) g.lineTo(...h.route[i + k]); g.stroke(); }
  g.restore();
  fill(sand, shade(L.sand, 0.86), 0.6); fill(sand, L.sand);
  fill(water, shade(L.sand, 1.04), 0.7); fill(water, L.water);
  fill(green, L.stripe, 1.6); fill(green, L.green);
  fill(tee, L.stripe);
  fill(path, L.path);
  fill(dirt, shade(L.sand, 0.7));
  fill(bridge, "#9a7850");
  g.fillStyle = shade(L.rough, 0.72);
  for (const r of h.ramps) { g.save(); g.translate(r.x, r.z); g.rotate(Math.atan2(r.dz, r.dx)); g.fillRect(0, -r.w / 2, r.l, r.w); g.restore(); }
  g.fillStyle = "#1c2416"; g.beginPath(); g.arc(h.pin[0], h.pin[1], 0.32, 0, TAU); g.fill();
  return c;
}

// ------------------------------------------------------------ the scene

const cv = document.createElement("canvas");
cv.className = "dh-cv";
cv.setAttribute("aria-label", "The hole in 3D, seen from behind the cart");
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
} catch { renderer = null; }
export const canDraw = () => !!renderer;
/** The hole being played, for the tests' driver to steer by. */
export const playing = () => run;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.3, 2600);
const hemi = new THREE.HemisphereLight(0xffffff, 0x9db08a, 0.74), sun = new THREE.DirectionalLight(0xfff6e2, 0.62);
sun.position.set(-0.5, 1, 0.35);
scene.add(hemi, sun);
const world = new THREE.Group(), cart = cartModel();
scene.add(world, cart);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }));
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 70, 10, 1, true).translate(0, 35, 0), new THREE.MeshBasicMaterial({ color: col(BALL), transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
const flag = new THREE.Group();
flag.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6).translate(0, 1.7, 0), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })),
  new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 3.4, 0), new THREE.Vector3(1.3, 3, 0), new THREE.Vector3(0, 2.6, 0)]), new THREE.MeshBasicMaterial({ color: col("#e0392b"), side: THREE.DoubleSide })));
const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 4, 32, 32, 30); gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
scene.add(ball, beam, flag, shadow);
// dust, turf and spray: a few small lumps thrown up and gone
const PUFFS = 48, puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial(), PUFFS), puff = Array.from({ length: PUFFS }, () => ({ life: 0 }));
puffs.frustumCulled = false; puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
for (let i = 0; i < PUFFS; i++) puffs.setColorAt(i, new THREE.Color(1, 1, 1));
scene.add(puffs);
let puffAt = 0;
const mat4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), tmpC = new THREE.Color();
const tints = {};
// tyre marks: flat strips laid behind the back wheels in a slide, the oldest written over
const MARKS = 360, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14180f, transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), MARKS);
marks.frustumCulled = false; marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(marks);
let markAt = 0;
const trail = [{ on: false, x: 0, y: 0, z: 0 }, { on: false, x: 0, y: 0, z: 0 }], e3 = new THREE.Euler();
function wipeMarks() { mat4.makeScale(0, 0, 0); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, mat4); marks.instanceMatrix.needsUpdate = true; trail[0].on = trail[1].on = false; }
wipeMarks();
// the ground as it is drawn: the mesh's own triangles (split b to c) under what is built on it, where sim.js reads it smooth
function drawnY(h, x, z) {
  const fx = clamp((x - h.x0) / 2, 0, h.nx - 1.001), fz = clamp((z - h.z0) / 2, 0, h.nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * h.nx + i;
  const a = h.hts[o], b = h.hts[o + 1], c = h.hts[o + h.nx], d = h.hts[o + h.nx + 1];
  return (u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)) + M.heightAt(h, x, z) - M.groundAt(h, x, z);
}
// one wheel's mark, from where it last was to here, once it has gone far enough to be worth a strip
function layMark(t, x, y, z, on) {
  if (!on) { t.on = false; return; }
  if (!t.on) { t.on = true; t.x = x; t.y = y; t.z = z; return; }
  const dx = x - t.x, dy = y - t.y, dz = z - t.z, d = Math.hypot(dx, dz);
  if (d < 1.4) return;
  marks.setMatrixAt(markAt = (markAt + 1) % MARKS, mat4.compose(v3.set((x + t.x) / 2, (y + t.y) / 2 + 0.05, (z + t.z) / 2), q4.setFromEuler(e3.set(-Math.atan2(dy, d), Math.atan2(dx, dz), 0, "YXZ")), s3.set(1, 1, d + 0.1)));
  marks.instanceMatrix.needsUpdate = true; q4.identity();
  t.x = x; t.y = y; t.z = z;
}
function throwUp(x, y, z, hex, n, up = 2, out = 2, big = 1) {
  if (reduce) return;
  for (; n > 0; n--) { const p = puff[puffAt = (puffAt + 1) % PUFFS], a = Math.random() * TAU; Object.assign(p, { x, y, z, vx: Math.cos(a) * out * Math.random(), vy: up * (0.5 + Math.random()), vz: Math.sin(a) * out * Math.random(), life: 0.5 + Math.random() * 0.3, size: (0.6 + Math.random() * 0.8) * big }); puffs.setColorAt(puffAt, tints[hex] ||= col(hex)); }
  puffs.instanceColor.needsUpdate = true;
}
function stepPuffs(dt) {
  puff.forEach((p, i) => {
    if (p.life > 0) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 6 * dt; }
    const k = p.life > 0 ? p.size * Math.min(1, p.life * 3) : 0;
    puffs.setMatrixAt(i, mat4.compose(v3.set(p.x || 0, p.y || 0, p.z || 0), q4, s3.set(k, k, k)));
  });
  puffs.instanceMatrix.needsUpdate = true;
}

function clearWorld() {
  for (const o of [...world.children]) { world.remove(o); o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }
}
// the woods' roots: a low ridge along each, thick at the trunk and run out to nothing
function rootMesh(h) {
  const pos = [];
  for (const t of h.trees) for (const [ax, az, bx, bz] of rootsOf(t)) {
    const d = Math.hypot(bx - ax, bz - az) || 1, px = -(bz - az) / d, pz = (bx - ax) / d, N = 4;
    for (let i = 0; i < N; i++) {
      const at = u => { const x = lerp(ax, bx, u), z = lerp(az, bz, u), w = 0.34 * (1 - u * 0.75), y = M.heightAt(h, x, z); return [[x - px * w, y - 0.03, z - pz * w], [x, y + 0.2 * (1 - u * 0.8), z], [x + px * w, y - 0.03, z + pz * w]]; };
      const [l0, m0, r0] = at(i / N), [l1, m1, r1] = at((i + 1) / N);
      pos.push(...l0, ...l1, ...m0, ...m0, ...l1, ...m1, ...m0, ...m1, ...r0, ...r0, ...m1, ...r1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col("#6b4a2c"), flatShading: true, side: THREE.DoubleSide }));
}
let L = LOOK.woods, mapBase = null, sky3 = null;
function buildWorld(h) {
  clearWorld();
  L = LOOK[h.place];
  const pic = paint(h, L), tex = new THREE.CanvasTexture(pic);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  mapBase = pic;
  // the ground: a vertex every 2 m, as sim.js reads it
  const n = h.nx * h.nz, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array((h.nx - 1) * (h.nz - 1) * 6);
  for (let j = 0, o = 0; j < h.nz; j++) for (let i = 0; i < h.nx; i++, o++) { pos[o * 3] = h.x0 + i * 2; pos[o * 3 + 1] = h.hts[o]; pos[o * 3 + 2] = h.z0 + j * 2; uv[o * 2] = i * 2 / h.W; uv[o * 2 + 1] = 1 - j * 2 / h.D; }
  for (let j = 0, k = 0; j < h.nz - 1; j++) for (let i = 0; i < h.nx - 1; i++) { const a = j * h.nx + i, b = a + 1, c = a + h.nx, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  world.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex })));
  // the land beyond the box, level with its edge: four sheets round it
  const mx = (h.x0 + h.x1) / 2, mz = (h.z0 + h.z1) / 2, FAR = 3000, sheet = (w, d, x, z) => [new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0, z), L.rough];
  world.add(new THREE.Mesh(merge([sheet(FAR, 2 * FAR + h.D, h.x0 - FAR / 2, mz), sheet(FAR, 2 * FAR + h.D, h.x1 + FAR / 2, mz), sheet(h.W, FAR, mx, h.z0 - FAR / 2), sheet(h.W, FAR, mx, h.z1 + FAR / 2)]), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // water, flat at each one's level
  for (const w of h.waters) {
    const list = [];
    for (const [ax, az, bx, bz, r] of w.prims) {
      list.push([new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2).translate(ax, w.level, az), L.water]);
      if (ax !== bx || az !== bz) list.push([new THREE.PlaneGeometry(2 * r, Math.hypot(bx - ax, bz - az)).rotateX(-Math.PI / 2).rotateY(Math.atan2(bx - ax, bz - az)).translate((ax + bx) / 2, w.level, (az + bz) / 2), L.water],
        [new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2).translate(bx, w.level, bz), L.water]);
    }
    world.add(new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  // what stands in the rough
  L.trees.forEach(([hex, shape], kind) => {
    const mine = h.trees.filter(t => t[5] === kind);
    if (!mine.length) return;
    const mesh = new THREE.InstancedMesh(SHAPES[shape](hex), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), mine.length);
    mine.forEach((t, i) => {
      mesh.setMatrixAt(i, mat4.compose(v3.set(t[0], M.heightAt(h, t[0], t[1]) - 0.1, t[1]), q4.setFromAxisAngle(s3.set(0, 1, 0), (t[0] * 7 + t[1] * 3) % TAU), s3.set(t[3], t[4], t[3])));
      mesh.setColorAt(i, tmpC.setScalar(((t[0] * 13 + t[1] * 7) % 1 + 1) % 1 < 0.5 ? 1 : 0.9));
    });
    q4.identity();
    world.add(mesh);
  });
  // each tree's shade: a disc laid on the slope under it, in one solid colour so overlaps are no darker and the map stays clean
  if (h.trees.length) {
    const lie = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: col(shade(L.rough, 0.84)), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), h.trees.length);
    h.trees.forEach((t, i) => {
      const x = t[0] + t[3] * 0.2, z = t[1] + t[3] * 0.15, r = t[3] * 0.85;
      v3.set(M.heightAt(h, x - 1, z) - M.heightAt(h, x + 1, z), 2, M.heightAt(h, x, z - 1) - M.heightAt(h, x, z + 1)).normalize();
      lie.setMatrixAt(i, mat4.compose(proj.set(x, M.heightAt(h, x, z) + 0.04, z), q4.setFromUnitVectors(s3.set(0, 1, 0), v3), s3.set(r, 1, r)));
    });
    q4.identity();
    world.add(lie);
  }
  // the sky: one colour overhead running down to the haze, which is also the fog's
  const sky = new THREE.SphereGeometry(2400, 16, 10), top = col(L.sky[0]), low = col(L.sky[1]), cs = [];
  for (let i = 0; i < sky.attributes.position.count; i++) { const c = low.clone().lerp(top, clamp(sky.attributes.position.getY(i) / 900, 0, 1)); cs.push(c.r, c.g, c.b); }
  sky.setAttribute("color", new THREE.Float32BufferAttribute(cs, 3));
  const dome = new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  world.add(dome); sky3 = dome;
  world.add(...pathMeshes(h, L), ...rampMeshes(h, L));
  if (h.place === "woods") world.add(rootMesh(h));
  scene.fog = new THREE.Fog(col(L.sky[1]), 220, 1100);
  flag.position.set(h.pin[0], M.heightAt(h, h.pin[0], h.pin[1]), h.pin[1]);
}

// ------------------------------------------------------------ the hole on screen

const MARKUP = `<div class="dh-stage cr-stage" data-el="stage">
  <div class="cr-top">
    <div class="cr-plate"><b data-el="clock">0:00.0</b><span data-el="label"></span></div>
    <button type="button" class="dh-ic" data-el="again" data-reset aria-label="Start the hole again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4h4"/></svg></button>
    <button type="button" class="dh-ic dh-sound" data-el="sound" aria-label="Sound" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path class="on" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></button>
  </div>
  <div class="cr-power" data-el="powerbox"><b data-el="pword"></b><span><i data-el="power"></i><u></u></span></div>
  <canvas class="cr-map" data-el="map" aria-label="The hole from above"></canvas>
  <div class="cr-mark" data-el="mark" hidden><i data-el="marrow"></i><b data-el="markd"></b></div>
  <div class="dh-callout" data-el="callout" hidden><b data-el="callbig"></b><span data-el="callsub"></span></div>
  <div class="cr-rush" data-el="rush" aria-hidden="true"></div>
  <div class="cr-drive" data-el="drive"><span class="cr-speed" data-el="speed"><b data-el="kmh">0</b> km/h</span><span class="cr-boost"><i data-el="boost"></i></span><span class="cr-steer" data-el="steerbar"><i data-el="knob"></i></span></div>
  <div class="cr-card" data-el="card"></div>
</div>`;

const clock = M.clock, VMAX = 27 * (1 + M.T.boost + M.T.rush);
let punch = 0, roll = 0, load = 0, shownCh = -1;
let shownV = 0, gainT = 0, bobY = 0, bobV = 0;
const LIE = ["Rough", "Fairway", "Green", "Bunker", "Water", "Fairway", "Fairway", "Deep rough", "Fairway"];
const DUST = h => [L.rough, L.fair, L.green, L.sand, "#ffffff", L.path, L.fair, L.deep, "#c98a3c"][M.surfAt(h, run.cart.x, run.cart.z)];

let opts = null, els = {}, stage = null, mounted = false, raf = 0, run = null, hole = null;
let W = 1, H = 1, started = false, last = 0, acc = 0, steer = 0, steerId = null, steerX = 0, camYaw = 0, shake = 0, lean = 0, pitch = 0, calloutT = 0, hum = null, mapK = 1, sinkY = 0;
const $ = k => els[k];
const sized = new ResizeObserver(() => { if (!mounted) return; W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); });

function callout(big, sub, gold = false) {
  $("callbig").textContent = big; $("callsub").textContent = sub;
  const c = $("callout"); c.hidden = false; c.classList.toggle("dh-gold", gold); c.classList.remove("dh-in"); void c.offsetWidth; c.classList.add("dh-in");
  calloutT = 1.8;
}

// the card before the hole and after it: the hole, a figure or two, and one joined bar of what can be done next
function card(html) { const c = $("card"); c.innerHTML = html; c.hidden = !html; }
function intro() {
  const b = opts.best;
  card(`<b class="dh-no">${hole.k + 1}</b><div class="cr-what"><b>${hole.len} m</b><span>${b ? `Best ${clock(b[0])}` : opts.tip ? "Slide your thumb to steer. The quicker you reach the ball, the better the shot." : opts.tag || ""}</span></div>
    <div class="cr-acts"><button type="button" class="primary" data-go>Drive</button></div>`);
}
function result() {
  const ms = M.timeMs(run), b = opts.best, quicker = !b || ms < b[0];
  card(`<b class="dh-no">${hole.k + 1}</b><div class="cr-what"><b>${clock(ms)}</b><span>${quicker ? "Your best" : `Best ${clock(b[0])}`}</span></div>
    <div class="cr-acts">${opts.actions.map((a, i) => `<button type="button" class="${a.primary ? "primary" : ""}" data-act="${i}">${a.label}</button>`).join("")}</div>`);
}

function begin() {
  if (started || !run) return;
  started = true; last = performance.now(); acc = 0;
  card("");
  F.unlock(); hum ||= F.motor();
}

// back to the start of the hole with the clock at nothing, straight into driving
function again() {
  if (!started || !run || run.over) return;
  run = M.newRun(hole);
  shake = 0; sinkY = 0; acc = 0; calloutT = 0; shownV = 0; camYaw = run.cart.th; punch = 0; wipeMarks();
  $("callout").hidden = true;
}

function down(e) {
  if (e.target.closest("button, a")) return;
  F.unlock();
  if (!started || steerId !== null) return;
  steerId = e.pointerId; steerX = e.clientX; steer = 0;
}
// past full lock the anchor is dragged along, so the way back answers from the first pixel
function move(e) { if (e.pointerId === steerId) { steerX = clamp(steerX, e.clientX - W * 0.2, e.clientX + W * 0.2); steer = clamp((e.clientX - steerX) / (W * 0.2), -1, 1); } }
function up(e) { if (e.pointerId === steerId) { steerId = null; steer = 0; } }
function tap(e) {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.go !== undefined) begin();
  else if (b.dataset.reset !== undefined) again();
  else if (b.dataset.act) opts.actions[+b.dataset.act].fn();
}

function events() {
  const ev = run.ev, c = run.cart;
  run.ev = 0;
  if (!ev) return;
  const gy = M.heightAt(hole, c.x, c.z);
  if (ev & EV.LAND && c.hit > 3) { F.land("hard", clamp(c.hit / 14, 0.15, 1)); haptic(c.hit > 8 ? "MEDIUM" : "LIGHT"); shake = Math.max(shake, clamp(c.hit / 30, 0, 0.5)); throwUp(c.x, gy, c.z, DUST(hole), 5, 2.5, 3); }
  if (ev & EV.ROOT) bobV += 1.6;
  if (ev & EV.LAND) bobV -= Math.min(c.hit, 12) * 0.3;
  if (ev & EV.ROOT) { F.land("hard", 0.35); haptic("LIGHT"); shake = Math.max(shake, 0.3); throwUp(c.x, gy + 0.1, c.z, "#6b4a2c", 3, 1.6, 1.6); }
  if (ev & EV.RAIL) { F.knock(clamp(c.hit / 20, 0.2, 0.7)); haptic("LIGHT"); shake = Math.max(shake, 0.25); }
  if (ev & EV.FULL) { F.charged(); haptic("LIGHT"); }
  if (ev & EV.KICK) {
    F.kick(c.kick); haptic(c.kick > 0.7 ? "HEAVY" : "MEDIUM"); punch = c.kick;
    const d = $("drive"); d.classList.remove("kick"); void d.offsetWidth; d.classList.add("kick");
    throwUp(c.x - Math.sin(c.th) * 1.2, gy + 0.3, c.z - Math.cos(c.th) * 1.2, "#ffcf3a", 8, 2.4, 3.5, 0.6);
  }
  if (ev & EV.HIT) { F.knock(clamp(c.hit / 16, 0.3, 1)); haptic("HEAVY"); shake = 0.7; throwUp(c.x, gy + 1.2, c.z, L.deep, 10, 4, 4); }
  if (ev & EV.SPLASH) { F.land("water"); haptic("HEAVY"); throwUp(c.x, gy + 0.6, c.z, "#e8f6ff", 16, 6, 4); callout("Splash", "Back on dry land in a moment"); }
  if (ev & EV.STRIKE) {
    const l = run.last, gold = l.q >= 1;
    F.strike(l.putt ? 3 : l.dist > 160 ? 0 : l.dist > 70 ? 1 : 2, 0.4 + 0.6 * l.q, l.q); haptic("MEDIUM");
    if (l.putt) callout(M.QWORD(l.q), "Putt", gold);
    else callout(M.QWORD(l.q), `${Math.round(l.dist)} m · ${l.pen ? "In the water" : l.tree ? "Hit a tree" : l.trees ? "In the trees" : LIE[l.lie]}`, gold);
  }
  if (ev & EV.REST) F.land(run.ball.lie === S.SAND ? "sand" : run.ball.lie === S.GREEN ? "green" : "grass", 0.6);
  if (ev & EV.HOLED) {
    F.cup(); F.cheer(!opts.best || M.timeMs(run) < opts.best[0] ? 2 : 1); hapticSuccess();
    hum?.stop(); hum = null;
    $("clock").textContent = clock(M.timeMs(run));
    opts.onOver?.({ ms: M.timeMs(run), strokes: run.strokes });
    $("callout").hidden = true; calloutT = 0;
    result();
  }
}

const proj = new THREE.Vector3();
function draw(dt) {
  const c = run.cart, b = run.ball, v = M.speedOf(c), fx = Math.sin(c.th), fz = Math.cos(c.th), gy = M.heightAt(hole, c.x, c.z);
  // the cart: on the ground's slope, leaning out of a turn, nose down in the air; under the water while it is sunk
  sinkY = c.sunk ? Math.min(1.6, sinkY + dt * 2.5) : 0;
  const along = (M.heightAt(hole, c.x + fx, c.z + fz) - M.heightAt(hole, c.x - fx, c.z - fz)) / 2, across = (M.heightAt(hole, c.x - fz, c.z + fx) - M.heightAt(hole, c.x + fz, c.z - fx)) / 2;
  pitch = lerp(pitch, (c.air ? clamp(-c.vy * 0.03, -0.35, 0.35) : -Math.atan(along)) - (reduce ? 0 : 0.07 * punch), Math.min(1, dt * 12));
  lean = lerp(lean, (c.air ? 0 : -Math.atan(across)) - c.steer * 0.1 * Math.min(1, v / 14) * (1 + c.loose), Math.min(1, dt * 10));
  cart.position.set(c.x, c.y - sinkY, c.z); cart.rotation.set(pitch, c.th, lean, "YXZ");
  cart.wheels[0].rotation.y = cart.wheels[1].rotation.y = -c.steer * 0.45;
  // suspension: the body bounces on a soft spring; each wheel reaches for the ground under it as far as its travel goes
  if (!reduce) { bobV += (-150 * bobY - 9 * bobV) * dt; bobY += bobV * dt; if (bobY < -0.18 || bobY > 0.28) { bobY = clamp(bobY, -0.18, 0.28); bobV = 0; } }
  cart.body.position.y = 0.2 + bobY;
  // the turning is held under the rate where the hub's bar would seem to run backwards
  const sp = Math.sin(pitch), sl = Math.sin(lean), spin = reduce || c.sunk ? 0 : Math.min(v / 0.38 * dt, 0.6);
  for (const w of cart.wheels) {
    const lx = w.home[0], lz = w.home[1], under = M.heightAt(hole, c.x + fx * lz + fz * lx, c.z + fz * lz - fx * lx);
    const to = 0.38 + clamp(under - (c.y - sp * lz + sl * lx), -0.24, 0.18);
    // pushed up at once by the ground, let down by its spring
    w.position.y = to > w.position.y ? to : lerp(w.position.y, to, Math.min(1, dt * 16));
    w.rotation.x += spin;
  }
  shadow.position.set(c.x, gy + 0.05, c.z); shadow.rotation.y = c.th; shadow.material.opacity = clamp(1 - (c.y - gy) / 8, 0.25, 1); shadow.visible = !c.sunk;
  // the back tyres in a slide: dust from each, pale and then gold as the slide charges, and the marks they leave
  const rolling = !c.air && !c.sunk && v > 9, slid = rolling && c.loose > 0.35, mark = slid && c.slip > 0.12, sx = fz * 0.66, sz = -fx * 0.66, bx = c.x - fx * 0.8, bz = c.z - fz * 0.8;
  if ((slid || (rolling && M.surfAt(hole, c.x, c.z) === S.SAND)) && Math.random() < dt * (30 + 70 * c.slip)) { const k = Math.random() < 0.5 ? 1 : -1; throwUp(bx + sx * k, gy + 0.2, bz + sz * k, c.drift >= 1 ? "#ffcf3a" : c.drift >= M.T.kickAt ? "#fff1b8" : DUST(hole), 1, 1.6, 1.4, c.drift >= M.T.kickAt ? 0.6 : 1); }
  layMark(trail[0], bx + sx, mark ? drawnY(hole, bx + sx, bz + sz) : 0, bz + sz, mark); layMark(trail[1], bx - sx, mark ? drawnY(hole, bx - sx, bz - sz) : 0, bz - sz, mark);
  stepPuffs(dt);

  // the ball: in the air along its flight, or where it lies, under its beam
  const f = run.flight;
  if (f) { const t = clamp(f.t / f.dur, 0, 1), [x, z, upY] = M.flightAt(f, f.putt ? t : 1 - (1 - t) ** 1.6), y0 = M.heightAt(hole, f.from[0], f.from[1]), y1 = M.heightAt(hole, f.to[0], f.to[1]); ball.position.set(x, (f.putt ? M.heightAt(hole, x, z) : lerp(y0, y1, t) + upY) + 0.34, z); }
  else ball.position.set(b.x, M.heightAt(hole, b.x, b.z) + 0.34, b.z);
  ball.visible = !run.over;
  beam.visible = !run.over && !(f && f.holed);
  beam.position.set(b.x, M.heightAt(hole, b.x, b.z), b.z);

  // the camera: behind where the cart is going and a little round toward its nose, so a slide shows and the corner is seen into;
  // lower, further back and wider as it goes faster, thrown back by a kick and leant with the turn
  const heading = v > 6 ? Math.atan2(c.vx, c.vz) : c.th;
  let nose = c.th - heading; nose = v > 6 ? clamp(Math.atan2(Math.sin(nose), Math.cos(nose)), -0.8, 0.8) : 0;
  let d = heading + 0.35 * nose - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  camYaw += d * Math.min(1, dt * 6);
  punch = Math.max(0, punch - dt * 1.6);
  const fast = clamp((v - 24) / (VMAX - 24), 0, 1), back = 9 + (reduce ? 0 : 2.5 * fast + 1.6 * punch);
  const cxs = Math.sin(camYaw), czs = Math.cos(camYaw), px = c.x - cxs * back, pz = c.z - czs * back;
  shake = Math.max(0, shake - dt * 2.2);
  const jolt = reduce ? 0 : shake * 0.5 + fast * 0.05 + punch * 0.08;
  camera.position.set(px + (Math.random() - 0.5) * jolt, Math.max(c.y + 4.4 - (reduce ? 0 : 0.6 * fast), M.heightAt(hole, px, pz) + 1.6) + (Math.random() - 0.5) * jolt, pz);
  camera.lookAt(c.x + cxs * 24, c.y + 2.4, c.z + czs * 24);
  roll = lerp(roll, reduce ? 0 : c.steer * 0.045 * Math.min(1, v / 18) * (1 + 0.5 * c.loose), Math.min(1, dt * 5));
  camera.rotateZ(-roll);
  const fov = reduce ? 74 : 68 + 20 * clamp(v / VMAX, 0, 1) + 4 * c.boost + 9 * punch;
  if (Math.abs(fov - camera.fov) > 0.05) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * (punch > 0 ? 10 : 4))); camera.updateProjectionMatrix(); }
  // the sky goes with the camera, so the far plane never cuts into it
  sky3?.position.set(camera.position.x, 0, camera.position.z);
  renderer.render(scene, camera);
  hud(dt, v);
}

function hud(dt, v) {
  const c = run.cart, b = run.ball;
  if (!run.over) $("clock").textContent = clock(M.timeMs(run));
  // the leg's time running out: the bar empties as the shot gets worse, past the mark where it stops being perfect
  const q = M.qualityNow(run), live = started && !run.over && !run.flight?.holed;
  $("powerbox").hidden = !live; $("drive").style.visibility = run.over ? "hidden" : "";
  $("power").style.transform = `scaleX(${clamp(1 - (run.tick - run.leg0) * M.DT / (M.T.slow * run.tref), 0, 1)})`;
  $("pword").textContent = M.QWORD(q);
  $("powerbox").classList.toggle("gold", q >= 1);
  // speed: the figure, a bar to flat out, gold while the cart is still gaining, and streaks round the edge past cruising
  load = lerp(load, clamp((v - shownV) / Math.max(dt, 0.004) / M.T.accel, -1, 1), Math.min(1, dt * 6));
  const gain = v - shownV > dt * 0.8 && v > 20; shownV = v;
  gainT = gain ? 0.35 : Math.max(0, gainT - dt);
  $("kmh").textContent = Math.round(v * 3.6);
  $("boost").style.transform = `scaleX(${clamp(v / VMAX, 0, 1)})`;
  $("drive").classList.toggle("up", gainT > 0);
  const fast = reduce ? 0 : Math.max(clamp((v - 24) / (VMAX - 24), 0, 1), punch);
  $("rush").style.opacity = fast; if (fast) $("rush").style.transform = `rotate(${Math.random() * 360}deg) scale(${1.5 + Math.random() * 0.15})`;
  $("knob").style.transform = `translateX(${c.tgt * 46}px)`;
  // the knob wears the slide's charge: a ring that grows, gold when it is full
  const ch = Math.round(c.drift * 20) / 20;
  if (ch !== shownCh) { shownCh = ch; $("steerbar").style.setProperty("--c", ch); $("steerbar").classList.toggle("full", ch >= 1); }
  if (calloutT > 0 && (calloutT -= dt) <= 0) $("callout").hidden = true;
  // the ball's marker: over the ball with the metres to it, or at the screen's edge pointing the way
  const mark = $("mark"), dist = Math.hypot(b.x - c.x, b.z - c.z);
  mark.hidden = run.over || !started;
  if (!mark.hidden) {
    proj.set(b.x, M.heightAt(hole, b.x, b.z) + 5, b.z).project(camera);
    const behind = proj.z > 1, sx = (behind ? -proj.x : proj.x) * 0.5 + 0.5, sy = -proj.y * 0.5 + 0.5, off = behind || sx < 0.06 || sx > 0.94 || sy < 0.14 || sy > 0.8;
    const x = clamp(behind ? (sx < 0.5 ? 0.06 : 0.94) : sx, 0.06, 0.94) * W, y = clamp(behind ? 0.5 : sy, 0.14, 0.8) * H;
    mark.style.transform = `translate(${x}px, ${y}px)`;
    mark.classList.toggle("off", off);
    if (off) $("marrow").style.transform = `rotate(${Math.atan2(y - H / 2, x - W / 2) + Math.PI / 2}rad)`;
    $("markd").textContent = `${Math.round(dist)} m`;
  }
  // the map: the hole from above, the pin, the ball and the cart
  const m = $("map"), g = m.getContext("2d"), X = x => (x - hole.x0) * mapK, Z = z => (z - hole.z0) * mapK;
  g.drawImage(mapBase, 0, 0, m.width, m.height);
  const dot = (x, z, r, fill) => { g.beginPath(); g.arc(X(x), Z(z), r, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#16210f"; g.stroke(); };
  dot(hole.pin[0], hole.pin[1], 4, "#e0392b"); dot(b.x, b.z, 4, BALL); dot(c.x, c.z, 5, "#ffffff");
  const under = c.air || c.sunk ? S.FAIRWAY : M.surfAt(hole, c.x, c.z);
  hum?.set(clamp(v / 30, 0, 1.8), c.air ? 0 : c.loose, c.slip, c.drift, under === S.ROUGH ? 0.5 : under === S.DEEP || under === S.SAND ? 1 : 0, load);
}

function frame(now) {
  if (!cv.isConnected) { unmount(); return; }
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (started && !run.over) { acc += dt; while (acc >= M.DT) { M.advance(run, steer); acc -= M.DT; } events(); }
  draw(dt);
}
const hidden = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; F.rest(); } else if (mounted && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

function unmount() {
  if (!mounted) return;
  mounted = false;
  cancelAnimationFrame(raf); raf = 0;
  sized.disconnect(); document.removeEventListener("visibilitychange", hidden);
  hum?.stop(); hum = null; F.rest();
  clearWorld(); cv.remove();
  run = null;
}

/**
 * A hole in `root`. o: { hole, label, tag, tip, best: [ms, strokes] | null, onOver({ ms, strokes }), actions: [{ label,
 * primary, fn }] shown once the hole is over }. Returns { destroy }.
 */
export function mountCart(root, o) {
  unmount();
  opts = o; hole = o.hole;
  root.innerHTML = MARKUP;
  els = {}; root.querySelectorAll("[data-el]").forEach(el => { els[el.dataset.el] = el; });
  stage = els.stage;
  stage.prepend(cv);
  mounted = true; started = false; steer = 0; steerId = null; shake = 0; calloutT = 0; sinkY = 0;
  run = M.newRun(hole);
  buildWorld(hole);
  camYaw = run.cart.th; camera.fov = 74; punch = 0; shownCh = -1; wipeMarks();
  $("label").textContent = o.label || "";
  // the map: as wide as it needs for a hole this long, in the screen's own pixels
  const m = $("map"), mh = Math.min(170, 84 * hole.D / hole.W), mw = mh * hole.W / hole.D, dpr = Math.min(2, devicePixelRatio || 1);
  m.style.width = `${mw}px`; m.style.height = `${mh}px`; m.width = Math.round(mw * dpr); m.height = Math.round(mh * dpr); mapK = m.width / hole.W;
  $("sound").setAttribute("aria-pressed", String(F.soundOn()));
  $("sound").addEventListener("click", () => { const on = !F.soundOn(); F.setSound(on); $("sound").setAttribute("aria-pressed", String(on)); if (!on) { hum?.stop(); hum = null; } else if (started && !run.over) hum = F.motor(); });
  stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("click", tap);
  sized.observe(stage);
  W = stage.clientWidth || 1; H = stage.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  document.addEventListener("visibilitychange", hidden);
  intro();
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return { destroy: unmount };
}
