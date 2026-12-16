// Dale's Daily: builds the day's hole from the library and plays shots through it. Pure and bit-exact in every JS engine:
// integers only, held in plain numbers and kept under 2^53, divided through idiv, square roots through isqrt, angles
// through a written-out sine table. No Math.sin, cos, exp, pow or random, so the Worker's replay agrees with every phone.
// Geometry is in millimetres, the ball in micrometres, time in ticks of 1/50 s.

import { LIBRARY } from "./library.js";

const ONE = 1048576;
const Q = [0,1608,3217,4825,6434,8042,9651,11259,12868,14476,16084,17693,19301,20909,22517,24125,25733,27341,28949,30557,32165,33773,35380,36988,38595,40203,41810,43417,45024,46631,48238,49845,51451,53058,54664,56270,57876,59482,61088,62694,64299,65905,67510,69115,70720,72325,73929,75534,77138,78742,80346,81950,83553,85156,86759,88362,89965,91567,93170,94772,96374,97975,99576,101178,102778,104379,105979,107580,109179,110779,112378,113978,115576,117175,118773,120371,121969,123566,125163,126760,128357,129953,131549,133145,134740,136335,137930,139524,141118,142712,144305,145898,147491,149083,150675,152267,153858,155449,157039,158630,160219,161809,163398,164987,166575,168163,169750,171337,172924,174510,176096,177682,179267,180851,182435,184019,185602,187185,188768,190350,191931,193512,195093,196673,198253,199832,201411,202989,204567,206144,207721,209298,210873,212449,214024,215598,217172,218745,220318,221891,223462,225034,226604,228175,229744,231313,232882,234450,236018,237585,239151,240717,242282,243847,245411,246974,248537,250100,251661,253223,254783,256343,257903,259461,261020,262577,264134,265690,267246,268801,270356,271909,273462,275015,276567,278118,279669,281218,282768,284316,285864,287411,288958,290504,292049,293594,295137,296680,298223,299765,301306,302846,304386,305924,307463,309000,310537,312073,313608,315142,316676,318209,319741,321273,322804,324334,325863,327391,328919,330446,331972,333498,335022,336546,338069,339591,341113,342633,344153,345672,347190,348707,350224,351740,353255,354769,356282,357794,359306,360816,362326,363835,365343,366851,368357,369863,371367,372871,374374,375876,377377,378878,380377,381875,383373,384870,386365,387860,389354,390847,392339,393831,395321,396810,398299,399786,401273,402758,404243,405727,407209,408691,410172,411652,413131,414609,416085,417561,419036,420510,421983,423455,424926,426396,427865,429333,430800,432266,433731,435195,436658,438120,439581,441041,442499,443957,445414,446869,448324,449778,451230,452681,454132,455581,457029,458476,459922,461367,462811,464254,465696,467136,468576,470014,471452,472888,474323,475757,477190,478621,480052,481482,482910,484337,485763,487188,488612,490034,491456,492876,494295,495713,497130,498546,499960,501374,502786,504197,505606,507015,508422,509828,511233,512637,514040,515441,516841,518240,519638,521034,522430,523824,525216,526608,527998,529387,530775,532162,533547,534931,536314,537696,539076,540455,541833,543209,544584,545958,547331,548702,550072,551441,552808,554175,555539,556903,558265,559626,560986,562344,563701,565057,566411,567764,569115,570466,571815,573162,574509,575853,577197,578539,579880,581220,582558,583894,585230,586564,587896,589227,590557,591886,593213,594538,595863,597186,598507,599827,601146,602463,603779,605093,606406,607717,609028,610336,611643,612949,614254,615556,616858,618158,619456,620754,622049,623343,624636,625927,627217,628505,629792,631077,632361,633643,634924,636204,637482,638758,640033,641306,642578,643848,645117,646384,647650,648914,650177,651438,652698,653956,655213,656468,657721,658973,660224,661472,662720,663965,665210,666452,667693,668933,670171,671407,672642,673875,675106,676336,677565,678791,680017,681240,682462,683683,684901,686119,687334,688548,689760,690971,692180,693387,694593,695797,697000,698201,699400,700598,701794,702988,704181,705372,706561,707749,708935,710119,711302,712483,713662,714840,716015,717190,718362,719533,720702,721870,723036,724200,725362,726523,727682,728839,729995,731148,732301,733451,734600,735747,736892,738035,739177,740317,741455,742592,743726,744859,745991,747120,748248,749374,750498,751621,752741,753860,754977,756093,757206,758318,759428,760536,761643,762747,763850,764951,766051,767148,768244,769338,770430,771520,772608,773695,774780,775862,776944,778023,779100,780176,781250,782322,783392,784460,785526,786591,787654,788715,789774,790831,791886,792939,793991,795041,796089,797134,798179,799221,800261,801299,802336,803371,804403,805434,806463,807490,808516,809539,810560,811580,812597,813613,814627,815638,816648,817656,818662,819666,820669,821669,822667,823664,824658,825651,826641,827630,828616,829601,830584,831565,832544,833521,834495,835468,836439,837409,838376,839341,840304,841265,842224,843181,844137,845090,846041,846990,847937,848883,849826,850767,851706,852644,853579,854512,855443,856373,857300,858225,859148,860069,860988,861905,862821,863734,864645,865554,866460,867365,868268,869169,870068,870964,871859,872752,873642,874531,875417,876302,877184,878064,878942,879818,880692,881564,882434,883302,884168,885032,885893,886753,887610,888465,889319,890170,891019,891866,892711,893553,894394,895233,896069,896903,897736,898566,899394,900220,901043,901865,902684,903502,904317,905130,905941,906750,907557,908361,909164,909964,910762,911558,912352,913144,913934,914721,915506,916290,917071,917849,918626,919401,920173,920943,921711,922477,923241,924002,924761,925519,926274,927026,927777,928525,929272,930016,930758,931497,932235,932970,933703,934434,935163,935889,936614,937336,938056,938773,939489,940202,940913,941622,942328,943033,943735,944435,945133,945828,946522,947213,947901,948588,949272,949955,950634,951312,951988,952661,953332,954000,954667,955331,955993,956653,957310,957965,958618,959269,959918,960564,961208,961849,962489,963126,963761,964393,965024,965652,966278,966901,967522,968141,968758,969372,969984,970594,971202,971807,972410,973011,973609,974205,974799,975391,975980,976567,977151,977734,978314,978892,979467,980040,980611,981180,981746,982310,982871,983430,983987,984542,985094,985644,986192,986737,987281,987821,988360,988896,989429,989961,990490,991017,991541,992063,992583,993100,993616,994128,994639,995147,995652,996156,996657,997156,997652,998146,998638,999127,999614,1000098,1000581,1001061,1001538,1002013,1002486,1002957,1003425,1003890,1004354,1004815,1005273,1005730,1006184,1006635,1007084,1007531,1007976,1008418,1008857,1009295,1009730,1010162,1010592,1011020,1011446,1011869,1012289,1012708,1013124,1013537,1013948,1014357,1014763,1015167,1015569,1015968,1016365,1016759,1017151,1017541,1017928,1018313,1018696,1019076,1019453,1019829,1020201,1020572,1020940,1021306,1021669,1022030,1022388,1022744,1023098,1023449,1023798,1024144,1024488,1024830,1025169,1025506,1025840,1026172,1026502,1026829,1027153,1027476,1027795,1028113,1028428,1028740,1029051,1029358,1029664,1029967,1030267,1030565,1030861,1031154,1031445,1031733,1032019,1032303,1032584,1032862,1033138,1033412,1033684,1033953,1034219,1034483,1034745,1035004,1035261,1035515,1035767,1036016,1036263,1036508,1036750,1036990,1037227,1037462,1037694,1037924,1038151,1038376,1038599,1038819,1039037,1039252,1039465,1039675,1039883,1040089,1040292,1040492,1040690,1040886,1041079,1041270,1041458,1041644,1041828,1042008,1042187,1042363,1042537,1042708,1042877,1043043,1043207,1043368,1043527,1043683,1043837,1043989,1044138,1044284,1044429,1044570,1044709,1044846,1044981,1045112,1045242,1045369,1045493,1045615,1045735,1045852,1045967,1046079,1046188,1046296,1046401,1046503,1046603,1046700,1046795,1046888,1046978,1047065,1047150,1047233,1047313,1047391,1047466,1047539,1047609,1047677,1047742,1047805,1047865,1047923,1047979,1048032,1048083,1048131,1048176,1048219,1048260,1048298,1048334,1048368,1048398,1048427,1048453,1048476,1048497,1048516,1048532,1048545,1048556,1048565,1048571,1048575,1048576];
const SAFE = 9007199254740991;
const MM = 1000, M = 1000;
// the sea is water that runs off the map: a penalty like water, drawn below the cliffs, and left out of the hole's bounds
const SURFACES = ["off", "rough", "fairway", "tee", "green", "sand", "water", "sea", "fringe", "path"];
export const OFF = 0, ROUGH = 1, FAIRWAY = 2, TEE = 3, GREEN = 4, SAND = 5, WATER = 6, SEA = 7, FRINGE = 8, PATH = 9, LOST = -1;
// which layer lies on top where two meet, highest first: the codes up to the sea in their own order (as every hole before
// engine 6 sorts them), the fringe under the green and the sand, a path over the rough only
const RANK = [0, 2, 4, 6, 8, 10, 12, 14, 7, 3];
export const wet = s => s === WATER || s === SEA;
export const PUTTER = 3;

let checking = false;
export const checks = on => { checking = on; };
const guard = n => { if (checking && (n > SAFE || n < -SAFE || n !== Math.trunc(n))) throw new Error(`unsafe integer ${n}`); return n; };

export const idiv = (a, b) => Math.trunc(guard(a) / b);

export function isqrt(n) {
  guard(n);
  if (n <= 0) return 0;
  let x = Math.floor(Math.sqrt(n));
  while (x * x > n) x--;
  while ((x + 1) * (x + 1) <= n) x++;
  return x;
}

export function sin(a) {
  a &= 4095;
  return a <= 1024 ? Q[a] : a <= 2048 ? Q[2048 - a] : a <= 3072 ? -Q[a - 2048] : -Q[4096 - a];
}
export const cos = a => sin(a + 1024);

// clockwise by h, with 0 pointing up the hole (+y)
export function rotate(x, y, h) {
  const c = cos(h), s = sin(h);
  return [idiv(x * c + y * s, ONE), idiv(-x * s + y * c, ONE)];
}

export function hash32(...xs) {
  let h = 0x811c9dc5;
  for (const x of xs) {
    h = Math.imul(h ^ (x & 0xffff), 0x01000193);
    h = Math.imul(h ^ ((x >>> 16) & 0xffff), 0x01000193);
  }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export const textCodes = s => Array.from(s, ch => ch.charCodeAt(0));

export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function pick(rng, items, weight) {
  let total = 0;
  for (const it of items) total += weight(it);
  if (!total) return null;
  let r = rng() % total;
  for (const it of items) { r -= weight(it); if (r < 0) return it; }
  return null;
}

// a week's bag shuffled by its own seed, so any day knows its place in it without building the others
function dealt(bag, weekKey, salt) {
  const rng = prng(hash32(weekKey, salt)), out = [...bag];
  for (let i = out.length - 1; i > 0; i--) { const j = rng() % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export const live = (x, day) => x.from <= day && (x.until === undefined || x.until === null || day <= x.until);

// a day is a calendar date, counted in days from 1 Jan 1970 (a Thursday); weeks run Monday to Sunday
// (integer civil-calendar arithmetic, so it reads the same in every engine and needs no Date)
export function dayNumber(date) {
  let y = +date.slice(0, 4);
  const m = +date.slice(5, 7), d = +date.slice(8, 10);
  if (m <= 2) y--;
  const era = Math.floor(y / 400), yoe = y - era * 400, doy = idiv(153 * (m + (m > 2 ? -3 : 9)) + 2, 5) + d - 1;
  return era * 146097 + yoe * 365 + idiv(yoe, 4) - idiv(yoe, 100) + doy - 719468;
}
export function dateOf(day) {
  const z = day + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
  const yoe = idiv(doe - idiv(doe, 1460) + idiv(doe, 36524) - idiv(doe, 146096), 365), doy = doe - (365 * yoe + idiv(yoe, 4) - idiv(yoe, 100));
  const mp = idiv(5 * doy + 2, 153), d = doy - idiv(153 * mp + 2, 5) + 1, m = mp < 10 ? mp + 3 : mp - 9, y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export const weekdayOf = day => (day + 3) % 7;
export const weekOf = day => Math.floor((day + 3) / 7);

// A day's hole is drawn from two keys the server makes from a secret: one for the day, one for its week (which deals
// the week's pars and moods). Tests and simulations use these public ones instead.
export const testKeys = day => ({ day: hash32(day, 0x44616c65), week: hash32(weekOf(day), 0x7765656b) });

// ---------------------------------------------------------------- the hole

function boxOf(pts) {
  const bb = [pts[0], pts[1], pts[0], pts[1]];
  for (let i = 2; i < pts.length; i += 2) {
    if (pts[i] < bb[0]) bb[0] = pts[i];
    if (pts[i + 1] < bb[1]) bb[1] = pts[i + 1];
    if (pts[i] > bb[2]) bb[2] = pts[i];
    if (pts[i + 1] > bb[3]) bb[3] = pts[i + 1];
  }
  return bb;
}

// the pieces laid end to end: each one turned by the heading so far and moved onto the last one's exit
export function stitch(pieces) {
  const layers = [], trees = [], joins = [], hills = [];
  let ox = 0, oy = 0, h = 0, tee = null, green = null;
  for (const p of pieces) {
    // shapes are written to the decimetre; Math.round of the product is the same in every engine
    const place = (x, y) => { const [rx, ry] = rotate(Math.round(x * MM), Math.round(y * MM), h); return [ox + rx, oy + ry]; };
    joins.push({ x: ox, y: oy, h });
    for (const [s, poly] of p.shapes) {
      const pts = [];
      for (const [x, y] of poly) pts.push(...place(x, y));
      layers.push({ s: SURFACES.indexOf(s), pts, bb: boxOf(pts) });
    }
    for (const [x, y, r, ht] of p.trees || []) trees.push([...place(x, y), r * MM, ht * MM]);
    for (const [x, y, r, flat, z] of p.hills || []) hills.push([...place(x, y), Math.round(r * MM), Math.round(flat * MM), Math.round(z * MM)]);
    if (p.tee) tee = place(p.tee[0], p.tee[1]);
    if (p.kind === "green") green = { pins: p.pins.map(([x, y]) => place(x, y)), slope: p.slope };
    if (p.kind !== "green") {
      const [ex, ey] = rotate((p.shift || 0) * MM, p.len * MM, h);
      ox += ex; oy += ey; h += p.turn || 0;
    }
  }
  joins.push({ x: ox, y: oy, h });
  layers.sort((a, b) => b.s - a.s);
  return { layers, trees, joins, tee, green, hills };
}

function inside(pts, px, py) {
  let hit = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i], yi = pts[i + 1], xj = pts[j], yj = pts[j + 1];
    if ((yi > py) !== (yj > py)) {
      const num = (py - yi) * (xj - xi), den = yj - yi, lhs = (px - xi) * den;
      if (den > 0 ? lhs < num : lhs > num) hit = !hit;
    }
  }
  return hit;
}

export function surfaceIn(layers, bounds, x, y) {
  if (bounds && (x < bounds[0] || y < bounds[1] || x > bounds[2] || y > bounds[3])) return LOST;
  for (const l of layers) {
    if (x < l.bb[0] || y < l.bb[1] || x > l.bb[2] || y > l.bb[3]) continue;
    if (inside(l.pts, x, y)) return l.s;
  }
  return OFF;
}
// rough past a place's out-of-bounds stakes (hole.oob, from engine 5) is the off ground
export function surfaceAt(hole, x, y) {
  const s = surfaceIn(hole.layers, hole.bounds, x, y);
  return s === ROUGH && hole.oob && outOfBounds(hole.oob, x, y) ? OFF : s;
}
export function outOfBounds(o, xm, ym) {
  const gx = xm - o.x0, gy = ym - o.y0, i = Math.floor(gx / o.cell), j = Math.floor(gy / o.cell);
  if (i < 0 || j < 0 || i >= o.nx - 1 || j >= o.ny - 1) return true;
  if (o.side && i * o.side > o.edge[j]) return false;
  return blend(o.d, j * o.nx + i, o.nx, idiv((gx - i * o.cell) * 1024, o.cell), idiv((gy - j * o.cell) * 1024, o.cell)) > o.m;
}

const CELL = 10000;
const cellKey = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);

// a hard day's woods stand thicker and closer to the line; a gentle day's thinner and further back. A place with
// `trees.rough` also keeps that many per mille in the rough (half on a gentle day, half again on a hard one), clear of
// the shorter grass by the same gap
function plantTrees(rng, env, layers, bounds, fixed, level) {
  const t = env.trees && { ...env.trees, keep: env.trees.keep + (level - 2) * 50, gap: env.trees.gap + 2 - level, rough: idiv((env.trees.rough || 0) * (2 + level), 4) }, trees = [...fixed];
  if (t) {
    const step = t.spacing * MM, jit = t.jitter * MM, most = Math.max(t.keep, t.rough);
    for (let y = bounds[1]; y <= bounds[3]; y += step) {
      for (let x = bounds[0]; x <= bounds[2]; x += step) {
        const keep = rng() % 1000, jx = rng() % (2 * jit + 1) - jit, jy = rng() % (2 * jit + 1) - jit;
        const r = (t.radius[0] + rng() % (t.radius[1] - t.radius[0] + 1)) * MM;
        const ht = (t.height[0] + rng() % (t.height[1] - t.height[0] + 1)) * MM;
        if (keep >= most) continue;
        const tx = x + jx, ty = y + jy, clear = r + t.gap * MM;
        const under = [[0, 0], [clear, 0], [-clear, 0], [0, clear], [0, -clear]].map(([dx, dy]) => surfaceIn(layers, bounds, tx + dx, ty + dy));
        if (keep < (under.every(s => s === OFF) ? t.keep : under.every(s => s === OFF || s === ROUGH) ? t.rough : 0))
          trees.push([tx, ty, r, ht]);
      }
    }
  }
  const grid = new Map();
  trees.forEach(([x, y, r], i) => {
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
      for (let cy = Math.floor((y - r) / CELL); cy <= Math.floor((y + r) / CELL); cy++) {
        const k = cellKey(cx, cy);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(i);
      }
  });
  return { trees, grid };
}

// ---------------------------------------------------------------- the ground
// a hill is [x, y, r, flat, z] in mm: level at z within `flat` of its centre, easing to nothing at r. The ground is the
// sum of them, worked in decimetres so every product stays well under 2^53. A negative z is a hollow.
const HCELL = 20000;

function hillGrid(hills) {
  const grid = new Map();
  hills.forEach(([x, y, r], i) => {
    for (let cx = Math.floor((x - r) / HCELL); cx <= Math.floor((x + r) / HCELL); cx++)
      for (let cy = Math.floor((y - r) / HCELL); cy <= Math.floor((y + r) / HCELL); cy++) {
        const k = cellKey(cx, cy);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(i);
      }
  });
  return grid;
}

// a hole's fall [x, y, r, flat, z] in mm: level at z within `flat` of the tee, easing to nothing at r as a hill does, but
// worked in thousandths of its shoulder so a shoulder a hundred metres wide stays far under 2^53
function fallAt([x, y, r, flat, z], xm, ym) {
  const dx = idiv(xm - x, 100), dy = idiv(ym - y, 100), u = isqrt(dx * dx + dy * dy) - idiv(flat, 100), w = idiv(r - flat, 100);
  if (u <= 0) return z;
  if (u >= w) return 0;
  const s = idiv(u * 1000, w), q = 1000000 - s * s;
  return idiv(idiv(z * q, 1000000) * q, 1000000);
}

// From rules.terrain.from the ground rolls on seeded noise: gradient noise on a lattice L mm wide, each corner's slope
// one of 32 directions from its own hash, blended with a quintic fade (6t⁵ − 15t⁴ + 10t³, in 1024ths); -1024..1024.
// Called every tick, so the fade and the directions are tables and the corner's hash a short fixed one.
const FADE = Array.from({ length: 1025 }, (_, t) => idiv(idiv(idiv(t * t, 1024) * t, 1024) * (idiv(t * (6 * t - 15360), 1024) + 10240), 1024));
const GX = Array.from({ length: 32 }, (_, k) => idiv(cos(k * 128), 1024)), GY = Array.from({ length: 32 }, (_, k) => idiv(sin(k * 128), 1024));
function corner(seed, ix, iy, dx, dy) {
  let h = Math.imul(seed ^ Math.imul(ix, 0x27d4eb2d), 0x85ebca6b) ^ Math.imul(iy, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
  h = (h ^ (h >>> 13)) & 31;
  return GX[h] * dx + GY[h] * dy;
}
function wave(seed, xm, ym, L) {
  const ix = Math.floor(xm / L), iy = Math.floor(ym / L), tx = idiv((xm - ix * L) * 1024, L), ty = idiv((ym - iy * L) * 1024, L), fx = FADE[tx], fy = FADE[ty];
  const d00 = corner(seed, ix, iy, tx, ty), d10 = corner(seed, ix + 1, iy, tx - 1024, ty), d01 = corner(seed, ix, iy + 1, tx, ty - 1024), d11 = corner(seed, ix + 1, iy + 1, tx - 1024, ty - 1024);
  const lo = d00 + idiv((d10 - d00) * fx, 1024), hi = d01 + idiv((d11 - d01) * fx, 1024);
  return idiv(lo + idiv((hi - lo) * fy, 1024), 724);
}
// octaves [L, amplitude, seed] in mm, summed
function waves(ws, xm, ym) {
  let h = 0;
  for (let i = 0; i < ws.length; i++) h += idiv(wave(ws[i][2], xm, ym, ws[i][0]) * ws[i][1], 1024);
  return h;
}
// 0 within `dead` mm, 1024 from dead + fade on, a smoothstep between
function ramp(d, dead, fade) {
  if (d <= dead) return 0;
  if (d >= dead + fade) return 1024;
  const u = idiv((d - dead) * 1024, fade);
  return idiv(idiv(u * u, 1024) * (3072 - 2 * u), 1024);
}
// a weight kept on the grid's nodes, blended between the four round a point
function blend(w, k, nx, fx, fy) {
  const lo = w[k] + idiv((w[k + 1] - w[k]) * fx, 1024), hi = w[k + nx] + idiv((w[k + nx + 1] - w[k + nx]) * fx, 1024);
  return lo + idiv((hi - lo) * fy, 1024);
}
// the fairway field cut into tiers `step` mm apart: each flat up to its bank, the last `bank` mm of a step climbed
// in a smoothstep, so a park is flats with short banks between them
function terrace(h, { step, bank }) {
  let q = idiv(h, step);
  if (h < 0 && q * step !== h) q--;
  const r = h - q * step, flat = step - bank;
  if (r <= flat) return q * step;
  const u = idiv((r - flat) * 1024, bank), s = idiv(idiv(u * u, 1024) * (3072 - 2 * u), 1024);
  return q * step + idiv(step * s, 1024);
}
// the noise's height in mm at a point: the fairway field by its weight, the green's by its own, eased towards its height
// at the pin within `ease` mm of it so the cup sits near level
function groundAt(g, xm, ym) {
  const gx = xm - g.x0, gy = ym - g.y0, i = Math.floor(gx / g.cell), j = Math.floor(gy / g.cell);
  if (i < 0 || j < 0 || i >= g.nx - 1 || j >= g.ny - 1) return 0;
  const k = j * g.nx + i, fx = idiv((gx - i * g.cell) * 1024, g.cell), fy = idiv((gy - j * g.cell) * 1024, g.cell);
  const wf = blend(g.wf, k, g.nx, fx, fy), wg = blend(g.wg, k, g.nx, fx, fy);
  let h = wf ? idiv((g.terrace ? terrace(waves(g.fair, xm, ym), g.terrace) : waves(g.fair, xm, ym)) * wf, 1024) : 0;
  if (wg) {
    let n = waves(g.green, xm, ym);
    const dx = xm - g.pin[0], dy = ym - g.pin[1], r2 = g.ease * g.ease, d2 = dx * dx + dy * dy;
    if (d2 < r2) { const u = idiv(d2 * 1024, r2); n = g.pinN + idiv((n - g.pinN) * idiv(u * (2048 - u), 1024), 1024); }
    h += idiv(n * wg, 1024);
  }
  // from engine 5 three more fields, each with its own weight on the grid: the wild ground's own noise away from the
  // play, a dish under each bunker, and a basin the water lies in, its shores falling to it. The dish is blended
  // level at every node, so its lip rounds over with no crease; the shore half so, or its long fall would step
  if (g.ww) { const w = blend(g.ww, k, g.nx, fx, fy); if (w) h += idiv(waves(g.wild, xm, ym) * w, 1024); }
  if (g.ws) { const w = blend(g.ws, k, g.nx, ramp(fx, 0, 1024), ramp(fy, 0, 1024)); if (w) h -= idiv(g.dish * w, 1024); }
  if (g.wb) { const w = blend(g.wb, k, g.nx, (fx + ramp(fx, 0, 1024)) >> 1, (fy + ramp(fy, 0, 1024)) >> 1); if (w) h -= idiv(g.basin * w, 1024); }
  return h;
}

// height of the ground in mm at a point in mm
export function heightAt(hole, xm, ym) {
  const near = hole.hillGrid.get(cellKey(Math.floor(xm / HCELL), Math.floor(ym / HCELL)));
  let h = hole.fall ? fallAt(hole.fall, xm, ym) : 0;
  if (hole.ground) h += groundAt(hole.ground, xm, ym);
  if (!near) return h;
  for (const i of near) {
    const [hx, hy, r, flat, z] = hole.hills[i];
    const dx = idiv(xm - hx, 100), dy = idiv(ym - hy, 100), u = isqrt(dx * dx + dy * dy) - idiv(flat, 100), w = idiv(r - flat, 100);
    if (u <= 0) { h += z; continue; }
    if (u >= w) continue;
    const q = w * w - u * u;
    h += idiv(z * q * q, w * w * w * w);
  }
  return h;
}

// the pull of the slope on a rolling ball, in µm per tick², from the fall across a metre around it
function tilt(hole, x, y, s) {
  const xm = idiv(x, M), ym = idiv(y, M), g = s === GREEN && hole.ground ? idiv(hole.engine.roll * hole.ground.pull, 1000) : hole.engine.roll;
  const fx = heightAt(hole, xm + 500, ym) - heightAt(hole, xm - 500, ym), fy = heightAt(hole, xm, ym + 500) - heightAt(hole, xm, ym - 500);
  return [-idiv(fx * g, 1000), -idiv(fy * g, 1000)];
}

// hills the woods throw up between the pieces' own: never on a green, a tee or water, nor near the hole's edge
// gentle days get fewer and lower hills, hard days more and taller ones, still within the slope cap
function scatterHills(rng, env, layers, bounds, shaped, level) {
  const t = env.hills, out = [];
  if (!t) return out;
  const keep = layers.filter(l => l.s === GREEN || l.s === TEE || wet(l.s));
  const want = idiv((t.count[0] + rng() % (t.count[1] - t.count[0] + 1)) * (2 + level), 4);
  for (let k = 0; k < want * 6 && out.length < want; k++) {
    const r = (t.radius[0] + rng() % (t.radius[1] - t.radius[0] + 1)) * MM, flat = idiv(r * (rng() % (t.flat + 1)), 100);
    // no shoulder steeper than about 1 in 3: the height stays within a fifth of the shoulder's width
    const cap = idiv((r - flat) * 20, 100), z = Math.max(-cap, Math.min(cap, idiv((t.height[0] + rng() % (t.height[1] - t.height[0] + 1)) * 100 * (2 + level), 4)));
    const x = bounds[0] + r + rng() % Math.max(1, bounds[2] - bounds[0] - 2 * r), y = bounds[1] + r + rng() % Math.max(1, bounds[3] - bounds[1] - 2 * r);
    const gap = r + t.gap * MM;
    if (!z || keep.some(l => x + gap > l.bb[0] && x - gap < l.bb[2] && y + gap > l.bb[1] && y - gap < l.bb[3])) continue;
    if ([...shaped, ...out].some(([hx, hy, hr]) => { const dx = idiv(x - hx, M), dy = idiv(y - hy, M), dd = idiv(r + hr, M); return dx * dx + dy * dy < dd * dd; })) continue;
    out.push([x, y, r, flat, z]);
  }
  return out;
}

// a mountain hole falls (or climbs) from the tee to the green on one wide shoulder, a ring round the tee: as wide as the
// stretch from the tee to the green allows clear of every pond, so tees, greens and water stay level, and no steeper
// than about 1 in 5 (its height within 13% of its width); none where that stretch is narrower than `width` m
function fallOf(rng, env, layers, [tx, ty]) {
  const t = env.fall, z = (rng() % 2 ? 1 : -1) * span(rng, t.height) * MM, gap = t.gap * MM;
  const reach = l => {
    let lo = Infinity, hi = 0;
    for (let i = 0; i < l.pts.length; i += 2) { const dx = l.pts[i] - tx, dy = l.pts[i + 1] - ty, d = isqrt(dx * dx + dy * dy); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    return [lo - gap, hi + gap];
  };
  const end = Math.min(...layers.filter(l => l.s === GREEN).map(l => reach(l)[0])), ponds = layers.filter(l => wet(l.s)).map(reach).sort((p, q) => p[0] - q[0]);
  let from = Math.max(...layers.filter(l => l.s === TEE).map(l => reach(l)[1])), best = [0, 0];
  for (const [lo, hi] of [...ponds, [end, end]]) {
    if (Math.min(lo, end) - from > best[1] - best[0]) best = [from, Math.min(lo, end)];
    from = Math.max(from, hi);
  }
  const [flat, r] = best, cap = idiv((r - flat) * 13, 100);
  return r - flat < t.width * MM ? null : [tx, ty, r, flat, Math.max(-cap, Math.min(cap, z))];
}

// The shapes a green is given from engine 2: first a fall across it, the shoulder of a wide hill whose middle lies off
// to one side, then tiers, crowns, hollows and ridges, each a hill (a ridge three in a row), steep as the day is hard
// but never past the cap, the ground round the pin kept near level, and never under water or a tee
const SHAPES = [[25000, 10000, 0, 0, 0], [9000, 6000, 45, 20, 0], [4000, 3500, 10, 0, 1], [4000, 3500, 10, 0, -1], [3000, 1500, 20, 0, 1]];
function shapeGreen(rng, rules, layers, hills, pin, level, want) {
  const green = layers.filter(l => l.s === GREEN), keep = layers.filter(l => wet(l.s) || l.s === TEE);
  const gb = green.reduce((b, l) => [Math.min(b[0], l.bb[0]), Math.min(b[1], l.bb[1]), Math.max(b[2], l.bb[2]), Math.max(b[3], l.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const onGreen = (x, y) => green.some(l => surfaceIn([l], null, x, y) === GREEN);
  const ground = list => ({ hills: list, hillGrid: hillGrid(list) });
  const fall = (g, x, y) => { const fx = heightAt(g, x + 500, y) - heightAt(g, x - 500, y), fy = heightAt(g, x, y + 500) - heightAt(g, x, y - 500); return isqrt(fx * fx + fy * fy); };
  const pinFall = g => Math.max(...[[0, 0], [1200, 0], [-1200, 0], [0, 1200], [0, -1200], [850, 850], [-850, 850], [850, -850], [-850, -850]].map(([dx, dy]) => fall(g, pin[0] + dx, pin[1] + dy)));
  const steepest = (g, x0, y0, r) => {
    let most = 0;
    for (let x = x0 - r; x <= x0 + r; x += 1000) for (let y = y0 - r; y <= y0 + r; y += 1000) if (onGreen(x, y)) most = Math.max(most, fall(g, x, y));
    return most;
  };
  const out = [];
  let tilted = false;
  for (let t = 0; t < want * 8 + 4 && out.length < want + 1; t++) {
    const kind = tilted ? 1 + rng() % (SHAPES.length - 1) : 0, [r0, rs, flat, fs, sign] = SHAPES[kind], r = r0 + rng() % (rs + 1);
    const dir = rng() % 4096, up = sign || (rng() % 2 ? 1 : -1), f = idiv(r * (flat + rng() % (fs + 1)), 100);
    const x = kind ? gb[0] + rng() % (gb[2] - gb[0] + 1) : pin[0] + idiv(idiv(r, 2) * sin(dir), ONE), y = kind ? gb[1] + rng() % (gb[3] - gb[1] + 1) : pin[1] + idiv(idiv(r, 2) * cos(dir), ONE);
    const z = up * idiv((r - f) * (kind ? rules.slope : rules.tilt)[level] * (60 + rng() % 41), 154000);
    if ((kind && !onGreen(x, y)) || !z) continue;
    if (!kind && t >= 4) { tilted = true; continue; }
    const group = kind === 4 ? [-1, 0, 1].map(k => [x + idiv(k * r * sin(dir), ONE), y + idiv(k * r * cos(dir), ONE), r, f, z]) : [[x, y, r, f, z]];
    if (group.some(([hx, hy]) => keep.some(l => { for (let i = 0; i < l.pts.length; i += 2) { const dx = idiv(l.pts[i] - hx, M), dy = idiv(l.pts[i + 1] - hy, M), rr = idiv(r, M) + 2; if (dx * dx + dy * dy <= rr * rr) return true; } return false; }))) continue;
    const was = ground([...hills, ...out]), now = ground([...hills, ...out, ...group]);
    if (pinFall(now) > Math.max(rules.pin[level], pinFall(was))) continue;
    if (group.some(([hx, hy]) => steepest(now, hx, hy, r) > Math.max(rules.cap, steepest(was, hx, hy, r)))) continue;
    out.push(...group);
    tilted = true;
  }
  return out;
}

// how far each node of a grid nx wide, c mm apart, lies from the nodes marked 0: two passes, straight steps c and
// diagonal ones 1.414 c (a chamfer distance, within 8% of the true one)
function spread(d, nx, c) {
  const e = idiv(c * 1414, 1000), n = d.length;
  for (let k = 0; k < n; k++) {
    const i = k % nx;
    if (i) d[k] = Math.min(d[k], d[k - 1] + c);
    if (k >= nx) d[k] = Math.min(d[k], d[k - nx] + c, i ? d[k - nx - 1] + e : Infinity, i < nx - 1 ? d[k - nx + 1] + e : Infinity);
  }
  for (let k = n - 1; k >= 0; k--) {
    const i = k % nx;
    if (i < nx - 1) d[k] = Math.min(d[k], d[k + 1] + c);
    if (k + nx < n) d[k] = Math.min(d[k], d[k + nx] + c, i < nx - 1 ? d[k + nx + 1] + e : Infinity, i ? d[k + nx - 1] + e : Infinity);
  }
  return d;
}

// The noise a hole's ground rolls on, from rules.terrain.from. Its weights are kept on a grid over the hole: every
// corner of a cell a tee, the water or a green reaches into is marked, so they lie exactly level under the fairway
// field, which eases back in away from them and out towards the hole's edge; the green's own field is whole on the
// green's corners and fades over its fringe. The green field's height is then scaled to make the green as steep as the
// day calls for and no steeper, and the ground round the pin no steeper than the pin allows: on a metre lattice, its
// slope at each point a straight line in the scale, and the points that came close checked again as built.
const RING = [[0, 0], [1200, 0], [-1200, 0], [0, 1200], [0, -1200], [850, 850], [-850, 850], [850, -850], [-850, -850]];
// how far each node of a grid over the hole (c mm cells from x0, y0) lies from the layers `which` picks: every node a
// layer covers or its edge crosses is 0
function nearGrid(layers, which, x0, y0, nx, ny, c) {
  const d = new Array(nx * ny).fill(Infinity), mark = (i, j) => { if (i >= 0 && j >= 0 && i < nx && j < ny) d[j * nx + i] = 0; };
  for (const l of layers.filter(l => which(l.s))) {
    const p = l.pts;
    for (let j = Math.max(0, Math.ceil((l.bb[1] - y0) / c)); j < ny && y0 + j * c <= l.bb[3]; j++) {
      const y = y0 + j * c, xs = [];
      for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > y) !== (p[b + 1] > y)) xs.push(p[a] + idiv((y - p[a + 1]) * (p[b] - p[a]), p[b + 1] - p[a + 1]));
      xs.sort((u, v) => u - v);
      for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.ceil((xs[q] - x0) / c); x0 + i * c <= xs[q + 1]; i++) mark(i, j);
    }
    for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) {
      const n = idiv(4 * Math.max(Math.abs(p[a] - p[b]), Math.abs(p[a + 1] - p[b + 1])), c) + 1;
      for (let s = 0; s <= n; s++) {
        const i = Math.floor((p[b] + idiv((p[a] - p[b]) * s, n) - x0) / c), j = Math.floor((p[b + 1] + idiv((p[a + 1] - p[b + 1]) * s, n) - y0) / c);
        mark(i, j); mark(i + 1, j); mark(i, j + 1); mark(i + 1, j + 1);
      }
    }
  }
  return spread(d, nx, c);
}

// From engine 5 a place may have out-of-bounds stakes `m` mm into the rough from the fairway, the tees and the green: on a
// coast hole on the land side only (the sea side's rough runs to the cliff). `edge` holds, for each row, the seaward
// edge of the fairway in cells, so rough beyond it is the sea's side.
function stakesOf(layers, bounds, m, coast) {
  const c = 2 * MM, [x0, y0] = bounds, nx = idiv(bounds[2] - x0, c) + 2, ny = idiv(bounds[3] - y0, c) + 2;
  const d = nearGrid(layers, s => s === FAIRWAY || s === TEE || s === GREEN, x0, y0, nx, ny, c);
  let side = 0;
  const sea = layers.filter(l => l.s === SEA);
  if (coast && sea.length) side = sea.reduce((s, l) => s + l.bb[0] + l.bb[2], 0) > sea.length * (x0 + bounds[2]) ? 1 : -1;
  const edge = new Array(ny).fill(-Infinity);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (d[j * nx + i] === 0) edge[j] = Math.max(edge[j], i * side);
  for (let j = 1; j < ny; j++) if (edge[j] === -Infinity) edge[j] = edge[j - 1];
  for (let j = ny - 2; j >= 0; j--) if (edge[j] === -Infinity) edge[j] = edge[j + 1];
  return { x0, y0, nx, ny, cell: c, d, m, side, edge };
}

function groundOf(rng, T, own, level, layers, bounds, base, pin, greens) {
  const c = T.cell * MM, [x0, y0] = bounds, nx = idiv(bounds[2] - x0, c) + 2, ny = idiv(bounds[3] - y0, c) + 2;
  const [flat, round, fringe, edge] = [T.fade.flat, T.fade.green, T.fade.fringe, T.fade.edge].map(m => m * MM);
  const near = which => nearGrid(layers, which, x0, y0, nx, ny, c);
  const dW = near(s => s === TEE || wet(s)), dG = near(s => s === GREEN), wf = new Int32Array(nx * ny), wg = new Int32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, rim = ramp(Math.min(i, nx - 1 - i, j, ny - 1 - j) * c, 0, edge);
    wf[k] = idiv(idiv(ramp(dW[k], 0, flat) * ramp(dG[k], 0, round), 1024) * rim, 1024);
    wg[k] = idiv((1024 - ramp(dG[k], 0, fringe)) * ramp(dW[k], 0, fringe), 1024);
  }
  const lv = T.level[level], fair = own.fair.map(([L, cm]) => [Math.round(L * MM), idiv(cm * 10 * lv, 1000), rng()]);
  const unit = own.green.map(([L, mm]) => [Math.round(L * MM), mm, rng()]);
  const terrace = own.terrace ? { step: own.terrace.step, bank: idiv(own.terrace.step * own.terrace.bank, 1000) } : null;
  const grid = { cell: c, x0, y0, nx, ny, wf, wg, fair: [], pin, ease: T.ease * MM, terrace };
  // engine 5's fields, where the place's ground has them. wild: [[L m, cm]...] and [near, far] m, its own noise on the
  // off ground, nothing within `near` of the mown ground or the sand and whole from `far`, out again at the map's edge.
  // sand: mm a bunker's floor lies under its lip, less within 3 m of a green so the green's own fall is untouched.
  // water: [mm, shore m], the water's level under the ground round it and how far its shores take to fall to it; left
  // out on a hole whose water lies within a shore's width of a green or a tee
  if (own.wild || own.sand || own.water) {
    const dP = near(s => s !== SEA && s !== WATER), dS = near(s => s === SAND), dWet = near(s => s === WATER), dT = near(s => s === TEE);
    const ww = new Int32Array(nx * ny), ws = new Int32Array(nx * ny), wb = new Int32Array(nx * ny);
    const [wn, wfar] = (own.wild?.reach || [6, 24]).map(m => m * MM), [basin, shoreM] = own.water || [0, 0], shore = shoreM * MM;
    let dry = !basin;
    for (let k = 0; k < nx * ny && !dry; k++) if (dWet[k] === 0 && Math.min(dG[k], dT[k]) < shore + 2 * c) dry = true;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, rim = ramp(Math.min(i, nx - 1 - i, j, ny - 1 - j) * c, 0, edge);
      if (own.wild) ww[k] = idiv(idiv(ramp(dP[k], wn, wfar - wn) * ramp(dW[k], 0, flat), 1024) * rim, 1024);
      if (own.sand) ws[k] = dS[k] === 0 ? idiv(ramp(dG[k], 1500, 1500) * ramp(dW[k], 0, 3000), 1024) : 0;
      if (!dry) wb[k] = 1024 - ramp(dWet[k], 0, shore);
    }
    if (own.wild) { grid.ww = ww; grid.wild = own.wild.waves.map(([L, cm]) => [Math.round(L * MM), cm * 10, rng()]); }
    if (own.sand) { grid.ws = ws; grid.dish = own.sand; }
    if (!dry) { grid.wb = wb; grid.basin = basin; }
  }
  const fieldOf = green => ({ ...grid, green, pinN: waves(green, pin[0], pin[1]) }), one = fieldOf(unit);

  // each point's fall, ‰, without the green field (b) and with it at scale 1024 (u)
  const fallOn = (h, x, y) => [h(x + 500, y) - h(x - 500, y), h(x, y + 500) - h(x, y - 500)], len = ([sx, sy]) => isqrt(sx * sx + sy * sy);
  const bare = (x, y) => heightAt(base, x, y), unitAt = (x, y) => groundAt(one, x, y), top = Math.min(greens.cap - 5, idiv(T.green[level] * own.steep, 1000)), pts = [];
  for (const l of layers.filter(l => l.s === GREEN)) for (let x = l.bb[0]; x <= l.bb[2]; x += 1000) for (let y = l.bb[1]; y <= l.bb[3]; y += 1000) {
    if (!inside(l.pts, x, y)) continue;
    const b = fallOn(bare, x, y), m = Math.max(top, len(b));
    pts.push({ x, y, b, u: fallOn(unitAt, x, y), m2: m * m });
  }
  const pinMost = Math.max(greens.pin[level], ...RING.map(([dx, dy]) => len(fallOn(bare, pin[0] + dx, pin[1] + dy))));
  for (const [dx, dy] of RING) { const x = pin[0] + dx, y = pin[1] + dy; pts.push({ x, y, b: fallOn(bare, x, y), u: fallOn(unitAt, x, y), m2: pinMost * pinMost }); }
  const scaled2 = (p, k) => { const sx = p.b[0] + idiv(p.u[0] * k, 1024), sy = p.b[1] + idiv(p.u[1] * k, 1024); return sx * sx + sy * sy; };
  let lo = 0, hi = T.most;
  while (lo < hi) { const k = idiv(lo + hi + 1, 2); if (pts.every(p => scaled2(p, k) <= p.m2)) lo = k; else hi = k - 1; }
  // as built, rounding to the millimetre may tip a point that came within 4‰ over
  for (let k = lo; ; k = idiv(k * 7, 8)) {
    const g = fieldOf(unit.map(([L, a, s]) => [L, idiv(a * k, 1024), s])), h = { ...base, ground: g };
    if (!k || pts.every(p => { const m = isqrt(p.m2); return isqrt(scaled2(p, k)) < m - 4 || len(fallOn((x, y) => heightAt(h, x, y), p.x, p.y)) <= m; })) return { ...g, fair, pull: 1000 };
  }
}

function fingerprint(hole) {
  const ints = [hole.day, hole.par, ...textCodes(hole.env.id), ...textCodes(hole.pieces.join(",")), ...hole.bounds,
    ...hole.tee, ...hole.pin, hole.wind.dir, hole.wind.w, hole.slope.dir, hole.slope.level];
  for (const l of hole.layers) ints.push(l.s, ...l.pts);
  for (const t of hole.trees) ints.push(...t);
  for (const t of hole.hills) ints.push(...t);
  if (hole.fall) ints.push(...hole.fall);
  if (hole.ground) { for (const w of [...hole.ground.fair, ...hole.ground.green, ...(hole.ground.wild || [])]) ints.push(...w); ints.push(hole.ground.pull); if (hole.ground.terrace) ints.push(hole.ground.terrace.step, hole.ground.terrace.bank); if (hole.ground.dish) ints.push(hole.ground.dish); if (hole.ground.basin) ints.push(hole.ground.basin); if (hole.ground.dish || hole.ground.basin) ints.push(5); }
  if (hole.oob) ints.push(hole.oob.m);
  let h = 0x811c9dc5;
  for (const x of ints) {
    h = Math.imul(h ^ (x & 0xffff), 0x01000193);
    h = Math.imul(h ^ ((x >>> 16) & 0xffff), 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export const engineFor = (day, lib = LIBRARY) => lib.engines.filter(e => live(e, day)).at(-1);

// how hard a day plays, 0 gentle to 4 hard, from its weekday
export const levelOf = (day, lib = LIBRARY) => lib.rules.weekdays[weekdayOf(day)];

function choosePieces(rng, pool, par, mood, rules, level, bias = {}) {
  // the mood's pieces weigh more, and so do pieces as hard as the day: hard 0-3 against level 0-4, both on a 0-12 scale;
  // a place's bias weighs its own kind of piece more again
  const w = p => (mood !== "mixed" && p.tags.includes(mood) ? rules.moodWeight : 1) * rules.fit[Math.abs(p.hard * 4 - level * 3)]
    * p.tags.reduce((b, t) => b * (bias[t] || 1), 1);
  const suits = p => p.pars.includes(par);
  const seq = [];
  let join = null, h = 0, len = 0;
  const add = p => { seq.push(p); join = p.out; h += p.turn || 0; len += p.len; };
  const tee = pick(rng, pool.filter(p => p.kind === "tee" && suits(p)), w);
  if (!tee) return null;
  add(tee);
  for (let i = 0; i < par - 2; i++) {
    const mid = pick(rng, pool.filter(p => p.kind === "mid" && suits(p) && p.in === join && Math.abs(h + (p.turn || 0)) <= rules.heading), w);
    if (!mid) return null;
    add(mid);
  }
  const green = pick(rng, pool.filter(p => p.kind === "green" && suits(p) && p.in === join), w);
  if (!green) return null;
  add(green);
  const [lo, hi] = rules.lengths[par];
  return len >= lo && len <= hi ? seq : null;
}

// `ids` lays out a given run of pieces instead of the day's own, for the simulations

// From rules.draw.from a nine is drawn from the pool of ready-made holes (library.js pool, pool.js) by a key alone: its
// pars dealt again until no two 3s or two 5s are back to back (six deals in ten pass), then for each par a hole of that
// par live on the day, every live one as likely and none twice; place and hardness play no part. The day's nine is drawn
// by its day key, a 1v1's by its own.
export function drawPool(key, day, lib = LIBRARY) {
  const d = lib.rules.draw, used = new Set();
  let pars;
  for (let t = 0; ; t++) {
    pars = dealt(d.pars, hash32(key, t), 0x70617273);
    if (pars.every((p, i) => p === 4 || p !== pars[i - 1])) break;
  }
  const rng = prng(hash32(key, 0x706f6f6c));
  return pars.map(par => {
    const can = lib.pool.filter(h => h.par === par && live(h, day) && !used.has(h.id));
    if (!can.length) throw new Error(`no par ${par} in the pool on day ${day}`);
    const h = can[rng() % can.length];
    used.add(h.id);
    return h;
  });
}

// A pool hole: laid out from its entry alone (place, par, pieces or design, seed and hardness), with the engine and
// ground rules of the day it is played; `key` (the hole's key on the day) only changes what never touches play: Dale's
// luck, the reference bots, the time of day and the scenery's dress.
export function poolHole(entry, day, no, key, lib = LIBRARY) {
  const keys = { day: entry.seed, week: 0 }, h = entry.src === "pieces"
    ? buildHole(day, keys, lib, entry.pieces, { env: entry.place, par: entry.par, no, level: entry.level })
    : designHole(day, keys, no, entry.place, entry.par, lib.designs.find(d => d.id === entry.src), lib, entry.level);
  h.pool = entry.id;
  if (key !== undefined) h.key = key;
  return h;
}
// a pool hole's fingerprint without its day, which pool.js keeps so a change to what lays it out shows
export const poolFp = hole => fingerprint({ ...hole, day: 0 });
// a nine from the pool by a key: what a 1v1 plays; the day's nine is poolNine(keys.day, day)
export const poolNine = (key, day, lib = LIBRARY) => drawPool(key, day, lib).map((h, k) => poolHole(h, day, k, hash32(key, k + 1, 0x6e696e65), lib));

// A day is one hole, or from `rules.nine.from` nine: three in each environment, a par 3, 4 and 5 in their own order; from
// `rules.draw.from` nine from the pool, as drawPool deals them by the day key.
export const holesOn = (day, lib = LIBRARY) => day >= lib.rules.nine.from ? lib.rules.nine.envs.length * 3 : 1;
export function dayHole(day, keys, k, lib = LIBRARY) {
  if (holesOn(day, lib) === 1) return buildHole(day, keys, lib);
  const own = { day: hash32(keys.day, k + 1, 0x6e696e65), week: keys.week };
  if (day >= lib.rules.draw.from) return poolHole(drawPool(keys.day, day, lib)[k], day, k, own.day, lib);
  const e = idiv(k, 3), pars = dealt([3, 4, 5], hash32(keys.day, e), 0x70617273);
  return buildHole(day, own, lib, null, { env: lib.rules.nine.envs[e], par: pars[k % 3], no: k });
}
export const buildDay = (day, keys, lib = LIBRARY) => Array.from({ length: holesOn(day, lib) }, (_, k) => dayHole(day, keys, k, lib));
export const dayFp = fps => fps.length === 1 ? fps[0] : hash32(...fps.map(f => parseInt(f, 16))).toString(16).padStart(8, "0");
// a day's score: each hole's, a hole not finished counting 10+
export const dayTotal = (scores, n) => scores.reduce((s, x) => s + x, 0) + 11 * (n - scores.length);
// on the wire and on record a one-hole day is its shots, a nine-hole day the shots of each hole
export const nest = (n, x) => n === 1 ? [x || []] : x || [];
export const unnest = (n, rounds) => n === 1 ? rounds[0] || [] : rounds;

// `fix` gives a nine-hole day's hole its environment, par and number, and a pool hole its hardness
export function buildHole(day, keys, lib = LIBRARY, ids = null, fix = null) {
  const rules = lib.rules, rng = prng(keys.day), slot = weekdayOf(day);
  const env = fix ? lib.envs.find(e => e.id === fix.env) : pick(rng, lib.envs.filter(e => live(e, day)), e => e.weight || 1);
  let par = fix ? fix.par : dealt(rules.pars, keys.week, 0x70617273)[slot];
  const mood = fix ? rules.moods[rng() % rules.moods.length] : dealt(rules.moods, keys.week, 0x6d6f6f64)[slot];
  const pool = lib.pieces.filter(p => live(p, day) && p.envs.includes(env.id));
  let seq = ids ? ids.map(id => lib.pieces.find(p => p.id === id)) : null;
  if (seq) par = seq.length;
  const level = fix?.level ?? levelOf(day, lib), e = engineFor(day, lib);
  for (let t = 0; t < rules.tries && !seq; t++) seq = choosePieces(rng, pool, par, mood, rules, level, env.bias);
  if (!seq) throw new Error(`no hole for day ${day}`);

  const { layers, trees, joins, tee, green, hills } = stitch(seq);
  return lay(rng, day, keys, lib, { no: fix ? fix.no : null, level, par, mood, env, pieces: seq.map(p => p.id), len: seq.reduce((s, p) => s + p.len, 0), layers, trees, joins, tee, green, hills });
}

function liesFor(e, env, level, greens) {
  const own = e.envs?.[env.id] || env.lies || {};
  const lie = k => own[k] ? { ...e.lies[k], ...own[k] } : e.lies[k];
  const lies = [e.envs ? { ...env.off, ...own.off } : env.off, lie("rough"), lie("fairway"), lie("tee"), lie("green"), lie("sand"), null, null];
  // from engine 2 a hard day's greens run faster and hold an approach less
  if (greens) { const l = lies[GREEN]; lies[GREEN] = { ...l, decel: idiv(l.decel * greens.pace[level], 1000), bite: idiv(l.bite * greens.hold[level], 1000) }; }
  if (e.offCap) lies[OFF] = { ...lies[OFF], carry: lies[OFF].carry.map((c, k) => Math.min(c, lies[ROUGH].carry[k])) };
  if (e.fringe) { const g = lies[GREEN]; lies[FRINGE] = { ...g, decel: idiv(g.decel * e.fringe.slow, 1000), bite: idiv(g.bite * e.fringe.bite, 1000), clubs: e.fringe.clubs }; }
  if (e.path) lies[PATH] = e.path.lie;
  return lies;
}

// a polygon pushed out w mm all round: each corner along the mean of its two edges' outward normals, at most ~2.8 w
function grow(pts, w) {
  const n = pts.length >> 1, S = 1024, out = [];
  let area = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) area += pts[2 * j] * pts[2 * i + 1] - pts[2 * i] * pts[2 * j + 1];
  const sgn = area > 0 ? 1 : -1;
  const normal = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = isqrt(dx * dx + dy * dy) || 1; return [idiv(sgn * dy * S, L), idiv(-sgn * dx * S, L)]; };
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, x = pts[2 * i], y = pts[2 * i + 1];
    const [ux, uy] = normal(pts[2 * a], pts[2 * a + 1], x, y), [vx, vy] = normal(x, y, pts[2 * b], pts[2 * b + 1]);
    const bx = ux + vx, by = uy + vy, b2 = Math.max(bx * bx + by * by, idiv(S * S, 2));
    out.push(x + idiv(2 * w * S * bx, b2), y + idiv(2 * w * S * by, b2));
  }
  return out;
}

// A cart path along one side of the line of play (the joins, then the pin): every `step` mm along it, the nearest
// offset out from it where the path and `clear` mm round it lie on rough (or off ground that is no penalty), widened to
// its neighbours' so it never cuts a bulge, and kept in runs of at least `min`. The side is the seed's, or the other
// when that one has under 40% of the line.
function cartPath(layers, P, env, joins, pin, seed) {
  const line = [];
  for (const [x, y] of [...joins.map(j => [j.x, j.y]), pin]) if (!line.length || line.at(-1)[0] !== x || line.at(-1)[1] !== y) line.push([x, y]);
  const S = 1024, st = [];
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, ay] = line[k], [bx, by] = line[k + 1], L = isqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
    if (!L) continue;
    for (let t = 0; t < L; t += P.step) st.push([ax + idiv((bx - ax) * t, L), ay + idiv((by - ay) * t, L), idiv((bx - ax) * S, L), idiv((by - ay) * S, L)]);
  }
  const open = (x, y) => { const s = surfaceIn(layers, null, x, y); return s === ROUGH || s === OFF && !env.off.penalty; };
  const lay = side => {
    const at = ([x, y, tx, ty], o) => [x + idiv(side * ty * o, S), y - idiv(side * tx * o, S)];
    const clear = (p, o) => { const [x, y] = at(p, o), [tx, ty] = [p[2], p[3]], c = P.clear;
      return open(x, y) && open(x + idiv(side * ty * c, S), y - idiv(side * tx * c, S)) && open(x - idiv(side * ty * c, S), y + idiv(side * tx * c, S))
        && open(x + idiv(tx * c, S), y + idiv(ty * c, S)) && open(x - idiv(tx * c, S), y - idiv(ty * c, S)); };
    const first = st.map(p => { for (let o = 6000; o <= P.most; o += 1000) if (clear(p, o)) return o; return null; });
    // the widest within two stations, then that averaged over five, so it bends gently round a bulge rather than kinking
    const wide = first.map((o, k) => o === null ? null : Math.max(...first.slice(Math.max(0, k - 2), k + 3).map(v => v ?? 0)));
    const off = wide.map((o, k) => {
      if (o === null) return null;
      const near = wide.slice(Math.max(0, k - 2), k + 3).filter(v => v !== null), m = idiv(near.reduce((s, v) => s + v, 0), near.length);
      return m <= P.most && clear(st[k], m) ? m : null;
    });
    // a point whose own corners of the strip (across the path as laid, not the line of play) leave the rough goes, and
    // the runs are cut again, until every corner stands on it
    const pos = off.map((o, k) => o === null ? null : at(st[k], o));
    for (let pass = 0; ; pass++) {
      const runs = [];
      let run = null;
      pos.forEach((p, k) => { if (!p) { run = null; return; } if (!run) runs.push(run = []); run.push(k); });
      let cut = false;
      for (const r of runs) edges(r.map(k => pos[k])).forEach((c, i) => { if (!open(c[0], c[1]) || !open(c[2], c[3])) { pos[r[i]] = null; cut = true; } });
      if (!cut || pass >= 8) return runs.filter(r => r.every(k => pos[k]) && (r.length - 1) * P.step >= P.min).map(r => r.map(k => pos[k]));
    }
  };
  // each point's two corners, half the path's width either side of its run
  const h = idiv(P.w, 2), edges = r => r.map(([x, y], k) => {
    const [ax, ay] = r[Math.max(0, k - 1)], [bx, by] = r[Math.min(r.length - 1, k + 1)], dx = bx - ax, dy = by - ay, L = isqrt(dx * dx + dy * dy) || 1;
    const nx = idiv(dy * h, L), ny = idiv(-dx * h, L);
    return [x + nx, y + ny, x - nx, y - ny];
  });
  const rng = prng(seed), side = rng() % 2 ? 1 : -1, count = rs => rs.reduce((n, r) => n + r.length, 0);
  let runs = lay(side);
  if (count(runs) * 10 < st.length * 4) { const other = lay(-side); if (count(other) > count(runs)) runs = other; }
  return runs.map(r => {
    const left = [], right = [];
    for (const [lx, ly, rx, ry] of edges(r)) { left.push(lx, ly); right.unshift(rx, ry); }
    const pts = [...left, ...right];
    return { s: PATH, pts, bb: boxOf(pts) };
  });
}

// from engine 6: a fringe round every green and the place's cart path, sorted into the hole's layers by RANK (stable, so
// the layers already there keep their order)
function collars(layers, e, env, joins, pins, seed) {
  const out = [...layers];
  if (e.fringe) for (const l of layers) if (l.s === GREEN) { const pts = grow(l.pts, e.fringe.w); out.push({ s: FRINGE, pts, bb: boxOf(pts) }); }
  if (e.path && e.path.envs.includes(env.id)) out.push(...cartPath(out, e.path, env, joins, pins[0], seed));
  return out.sort((p, q) => RANK[q.s] - RANK[p.s]);
}

// a hole's shapes (in mm) made playable: its bounds, pin, wind, woods, hills and green shapes drawn in that order from
// its own rng, and its lies
function lay(rng, day, keys, lib, f) {
  const { env, green } = f, level = f.level ?? levelOf(day, lib), e = engineFor(day, lib);
  // from engine 6 a fringe round each green and in some places a cart path, laid from their own seed so nothing else
  // on the hole moves; a tree the piece or design stood on the path goes
  const layers = e.fringe || e.path ? collars(f.layers, e, env, f.joins, green.pins, hash32(keys.day, 0x70617468)) : f.layers;
  const fixed = layers === f.layers ? f.trees : f.trees.filter(([x, y]) => surfaceIn(layers, null, x, y) !== PATH);
  const box = layers.filter(l => l.s !== SEA).reduce((b, l) => [Math.min(b[0], l.bb[0]), Math.min(b[1], l.bb[1]), Math.max(b[2], l.bb[2]), Math.max(b[3], l.bb[3])],
    [Infinity, Infinity, -Infinity, -Infinity]);
  const m = lib.rules.margin * MM, bounds = [box[0] - m, box[1] - m, box[2] + m, box[3] + m];
  // gentle days: the middle pin, little wind, at most a gentle green; hard days: a pin off the middle, at least half
  // the wind and the firmest green the piece allows, less one
  const n = green.pins.length, r = rng() % n, pinNo = level <= 1 ? 0 : level >= 3 && n > 1 ? 1 + r % (n - 1) : r;
  const pinAt = green.pins[pinNo];
  const [w0, w1] = env.wind, wLo = w0 + idiv((w1 - w0) * Math.max(0, level - 1), 6), wHi = w0 + idiv((w1 - w0) * (1 + level), 5);
  const [s0, s1] = green.slope, sHi = level <= 1 ? Math.min(s1, 1) : s1, sLo = level >= 3 ? Math.max(s0, s1 - 1) : s0;
  const wind = { dir: rng() % 4096, w: wLo + rng() % (wHi - wLo + 1) };
  const slope = { dir: rng() % 4096, level: sLo + rng() % (sHi - sLo + 1) };
  // from engine 5 an engine may plant a place's trees its own way (e.trees), under the piece's own woods
  const tr = e.trees?.[env.id] ? { ...env.trees, ...e.trees[env.id] } : env.trees, base = tr === env.trees ? env : { ...env, trees: tr };
  const woods = f.woods && tr ? { ...base, trees: { ...tr, ...f.woods } } : base;
  const { trees, grid } = plantTrees(rng, woods, layers, bounds, fixed, level);
  // from rules.terrain.from noise does the scattered hills' work, and the green's crowns, hollows and ridges
  // from engine 5 an engine may lay a place's ground its own way (e.grounds) and stake its rough (e.envs[place].oob)
  const own = env.ground && { ...env.ground, ...e.grounds?.[env.id] }, stakes = e.envs?.[env.id]?.oob;
  const greens = e.greens && { ...e.greens, ...green.shape }, T = greens && own && day >= lib.rules.terrain.from ? lib.rules.terrain : null;
  const hills = [...f.hills, ...(T ? [] : scatterHills(rng, env, layers, bounds, f.hills, level))], fall = env.fall ? fallOf(rng, env, layers, f.tee) : null;
  // from engine 2 the green's shapes do the work the one even tilt did; under the noise only the fall across it is
  // left, as steep as the place's greens play but never past what the pin allows
  const lean = T ? { ...greens, tilt: greens.tilt.map((t, l) => Math.min(greens.pin[l], idiv(t * own.steep, 1000))) } : greens;
  if (greens) { slope.level = 0; hills.push(...shapeGreen(rng, lean, layers, hills, [pinAt[0], pinAt[1]], level, T ? 0 : greens.count[level])); }
  const hg = hillGrid(hills), ground = T && groundOf(rng, T, own, level, layers, bounds, { hills, hillGrid: hg, fall }, [pinAt[0], pinAt[1]], greens);
  // a green's slopes pull harder than the engine's roll, but on the steepest the cap allows never past `rest` of its
  // friction, so a ball still comes to rest anywhere on it
  const lies = liesFor(e, env, level, greens);
  if (ground) ground.pull = Math.min(T.pull[level], idiv(lies[GREEN].decel * T.rest * 1000, greens.cap * e.roll));

  const accel = (k, dir) => [idiv(k * sin(dir), ONE), idiv(k * cos(dir), ONE)];
  const hole = {
    day, no: f.no, key: keys.day, par: f.par, mood: f.mood, level, env, engine: e, pieces: f.pieces, layers, trees, grid, hills, hillGrid: hg, fall, ground, joins: f.joins, bounds,
    oob: stakes ? stakesOf(layers, bounds, stakes * MM, env.coast) : null,
    lies, tee: [f.tee[0] * M, f.tee[1] * M], pin: [pinAt[0] * M, pinAt[1] * M],
    wind: { ...wind, a: accel(e.windK * wind.w, wind.dir) },
    slope: { ...slope, a: accel(e.slope[slope.level], slope.dir) },
    len: f.len,
  };
  hole.fp = fingerprint(hole);
  return hole;
}

// ---------------------------------------------------------------- holes laid out from designs
// A design is a hole drawn from legs whose lengths are shares of how far a club goes in that place, turns the key may
// mirror, fairway and rough whose widths run along each leg, and features placed from the legs' ends; in a coast place
// (env.coast) the sea runs along one side. designHole lays one out in a place, for a par, from the hole's own keys, so
// the phone and the Worker build the same hole from keys they already hold.

// how far a full, straight shot goes in still air on level fairway in a place, carry and run, in mm
const reaches = new Map();
function reachOf(e, env, club) {
  const id = `${e.id}:${env.id}:${club}`;
  if (!reaches.has(id)) {
    const big = 2000000, pts = [-big, -big, big, -big, big, big, -big, big];
    const flat = { engine: e, env, lies: liesFor(e, env, 0, e.greens), layers: [{ s: FAIRWAY, pts, bb: boxOf(pts) }], bounds: null, hills: [], hillGrid: new Map(),
      trees: [], grid: new Map(), wind: { dir: 0, w: 0, a: [0, 0] }, slope: { a: [0, 0] }, pin: [0, -big * M], tee: [0, 0] };
    reaches.set(id, idiv(step(flat, start(flat), e.flight ? [club, 0, 1000, 0] : [club, 0, 1000]).y, M));
  }
  return reaches.get(id);
}

const span = (rng, [lo, hi]) => lo + rng() % (hi - lo + 1);
// a width in mm at a share of a leg: one width, or [per mille, metres] stations with straight runs between
function widthAt(ws, pm) {
  if (!Array.isArray(ws)) return Math.round(ws * MM);
  let i = 0;
  while (i < ws.length - 1 && ws[i + 1][0] <= pm) i++;
  const [p0, w0] = ws[i], [p1, w1] = ws[Math.min(i + 1, ws.length - 1)], a = Math.round(w0 * MM);
  return pm <= p0 || p1 === p0 ? a : a + idiv((Math.round(w1 * MM) - a) * (pm - p0), p1 - p0);
}
// an edge's slow wander, in mm either way, at s mm along it
function wobble(rng, amp) {
  const a = rng() % 4096, b = rng() % 4096;
  return s => idiv(amp * (2 * sin(a + idiv(s * 4096, 61000)) + sin(b + idiv(s * 4096, 23000))), 3 * ONE);
}

function course(rng, d, env, e, coast) {
  const flip = d.mirror && rng() % 2 ? -1 : 1, nodes = [[0, 0]], heads = [], lens = [], mm = v => Math.round(v * MM);
  let h = 0;
  for (const leg of d.legs) {
    h += flip * (leg.turn ? span(rng, leg.turn) : 0);
    const L = leg.reach ? idiv(reachOf(e, env, leg.reach[0]) * span(rng, leg.reach.slice(1)), 1000) : span(rng, leg.len) * MM, [x, y] = nodes.at(-1), [dx, dy] = rotate(0, L, h);
    nodes.push([x + dx, y + dy]); heads.push(h); lens.push(L);
  }
  const last = lens.length, gh = heads[last - 1], shapes = [], trees = [], hills = [];
  // a node and the heading of the leg that reaches it (the tee, the first leg's), moved along and across it; or a share of a leg
  const frame = f => {
    const [k, a, side] = f.on || f.at, hk = f.on ? heads[k] : heads[Math.max(0, k - 1)];
    const [rx, ry] = rotate(mm(flip * side), f.on ? idiv(lens[k] * a, 1000) : mm(a), hk);
    return [nodes[k][0] + rx, nodes[k][1] + ry, hk];
  };
  const put = (s, [cx, cy], hd, local) => {
    const pts = [];
    for (const [x, y] of local) { const [rx, ry] = rotate(x, y, hd); pts.push(cx + rx, cy + ry); }
    shapes.push({ s, pts, bb: boxOf(pts) });
  };
  // an oval len along and wid across, its edge a little uneven, or a plain box
  const blob = (len, wid, box) => {
    const a = idiv(len, 2), b = idiv(wid, 2), pts = [];
    if (box) return [[-b, -a], [b, -a], [b, a], [-b, a]];
    for (let j = 0; j < 24; j++) { const t = idiv(j * 4096, 24), k = 960 + rng() % 81; pts.push([idiv(idiv(b * sin(t), ONE) * k, 1000), idiv(idiv(a * cos(t), ONE) * k, 1000)]); }
    return pts;
  };
  // a mere's outline: an oval len along and wid across, slow lobes of up to `lobes` per mille on it
  const lobed = (len, wid, lobes) => {
    const a = idiv(len, 2), b = idiv(wid, 2), p = [rng() % 4096, rng() % 4096, rng() % 4096], pts = [];
    for (let j = 0; j < 40; j++) {
      const t = idiv(j * 4096, 40), k = 1000 + idiv(lobes * (3 * sin(2 * t + p[0]) + 2 * sin(3 * t + p[1]) + sin(5 * t + p[2])), 6 * ONE);
      pts.push([idiv(idiv(b * sin(t), ONE) * k, 1000), idiv(idiv(a * cos(t), ONE) * k, 1000)]);
    }
    return pts;
  };
  // a band along leg k, its width from the stations, rounded off where it starts and stops; a width of 0 leaves a gap
  const strip = (s, k, widths, amp) => {
    const L = lens[k], n = Math.max(2, idiv(L, 4000)), wl = wobble(rng, amp), wr = wobble(rng, amp), runs = [];
    let run = null;
    for (let i = 0; i <= n; i++) {
      const w = idiv(widthAt(widths, idiv(i * 1000, n)), 2);
      if (w <= 0) { run = null; continue; }
      if (!run) runs.push(run = []);
      run.push([idiv(L * i, n), w]);
    }
    for (const r of runs) {
      const [t0, r0] = r[0], [t1, r1] = r.at(-1), pts = r.map(([t, w]) => [-Math.max(idiv(w, 2), w + wl(t)), t]);
      for (let j = 1; j < 6; j++) { const a = idiv(j * 2048, 6); pts.push([-idiv(r1 * cos(a), ONE), t1 + idiv(r1 * sin(a), ONE)]); }
      for (let i = r.length - 1; i >= 0; i--) pts.push([Math.max(idiv(r[i][1], 2), r[i][1] + wr(r[i][0])), r[i][0]]);
      for (let j = 1; j < 6; j++) { const a = idiv(j * 2048, 6); pts.push([idiv(r0 * cos(a), ONE), t0 - idiv(r0 * sin(a), ONE)]); }
      put(s, nodes[k], heads[k], pts);
    }
  };

  // each leg's rough, by default 16 m either side of its fairway
  const roughs = d.legs.map((leg, k) => {
    const fw = leg.fw ?? 32, rough = leg.rough ?? (Array.isArray(fw) ? fw.map(([p, w]) => [p, w + 32]) : fw + 32);
    strip(ROUGH, k, rough, 1500); strip(FAIRWAY, k, fw, 700);
    return rough;
  });
  put(TEE, nodes[0], heads[0], blob(12000, 10000, true));
  const g = d.green, [gl, gw] = g.size.map(mm), around = mm(g.rough ?? 10), a = idiv(gl, 5), b = idiv(gw, 5);
  put(GREEN, nodes[last], gh, blob(gl, gw));
  if (around) put(ROUGH, nodes[last], gh, blob(gl + 2 * around, gw + 2 * around));
  const pins = (g.pins ? g.pins.map(([p, q]) => [mm(p), mm(q)]) : [[0, 0], [a, -b], [-a, b], [a, b]])
    .map(([p, q]) => { const [x, y] = rotate(flip * q, p, gh); return [nodes[last][0] + x, nodes[last][1] + y]; });

  for (const f of d.features || []) {
    if (f.envs && !f.envs.includes(env.id)) continue;
    const [x, y, fh] = f.kind === "ring" ? [...nodes[last], gh] : frame(f), hd = fh + flip * (f.angle || 0);
    if (f.kind === "hill") hills.push([x, y, mm(f.r), mm(f.flat), mm(f.z)]);
    else if (f.kind === "trees") {
      const [l, w] = (f.size || [0, 0]).map(v => idiv(mm(v), 2));
      for (let i = 0; i < f.count;) {
        const u = rng() % 2001 - 1000, v = rng() % 2001 - 1000;
        if (u * u + v * v > 1000000) continue;
        const [rx, ry] = rotate(idiv(w * u, 1000), idiv(l * v, 1000), hd);
        trees.push([x + rx, y + ry, span(rng, f.r) * MM, span(rng, f.ht) * MM]);
        i++;
      }
    } else if (f.kind === "ring") {
      const R = mm(f.radius);
      for (let i = 0; i < f.count; i++) {
        const t = idiv(i * 4096, f.count) + rng() % 121 - 60, q = 2048 - flip * t, rr = R + rng() % 3001 - 1500;
        if ((f.gaps || []).some(([c, w]) => 2 * Math.abs(((t - c) % 4096 + 6144) % 4096 - 2048) <= w)) continue;
        const [rx, ry] = rotate(idiv(rr * sin(q), ONE), idiv(rr * cos(q), ONE), gh);
        trees.push([x + rx, y + ry, span(rng, f.r) * MM, span(rng, f.ht) * MM]);
      }
    } else if (f.kind === "moat") {
      // water all round an island: a mere with the island left out of it, one outline cut through to the island's
      const out = lobed(mm(f.size[0]), mm(f.size[1]), f.lobes || 0), isle = blob(mm(f.island[0]), mm(f.island[1]));
      put(WATER, [x, y], hd, [...out, out[0], isle[0], ...isle.slice(1).reverse(), isle[0]]);
    } else if (f.kind === "burn") {
      // a winding stream, size[1] wide in its middle and run out to a point over its last 16 m at both ends
      const L = mm(f.size[0]), hw = idiv(mm(f.size[1]), 2), n = Math.max(8, idiv(L, 4000)), w = wobble(rng, mm(f.wind ?? 3)), l = [], r = [];
      for (let i = 0; i <= n; i++) {
        const t = idiv(L * i, n), half = Math.max(250, Math.min(hw, idiv(hw * Math.min(i, n - i), 4))), c = w(t);
        l.push([c - half, t - idiv(L, 2)]); r.push([c + half, t - idiv(L, 2)]);
      }
      put(WATER, [x, y], hd, [...l, ...r.reverse()]);
    } else put(SURFACES.indexOf(f.kind), [x, y], hd, f.lobes ? lobed(mm(f.size[0]), mm(f.size[1]), f.lobes) : blob(mm(f.size[0]), mm(f.size[1]), f.box));
  }

  // the sea along one side: the rough's edge pushed out a little, from behind the tee to past the green, kept wherever
  // it stays as far from the whole line of play, cut into short stretches so the hills inland can stand
  if (coast) {
    const side = flip * (d.sea ?? (d.legs.reduce((s, l) => s + (l.turn ? l.turn[0] : 0), 0) > 0 ? -1 : 1)), wl = wobble(rng, 2500), line = [], coastPts = [];
    for (let k = 0; k < last; k++) for (let t = 0; t <= lens[k]; t += 6000) line.push(rotate(0, t, heads[k]).map((v, i) => v + nodes[k][i]));
    const greenClear = idiv(Math.max(gl, gw), 2) + around + 3000;
    for (let k = 0, s = 0; k < last; k++) for (let t = k ? 0 : -30000; t <= lens[k] + (k === last - 1 ? 45000 : 0); t += 6000, s += 6000) {
      const off = idiv(widthAt(roughs[k],Math.max(0, Math.min(1000, idiv(t * 1000, lens[k])))), 2) + mm(d.coast ?? 3) + wl(s);
      const [px, py] = rotate(side * off, t, heads[k]).map((v, i) => v + nodes[k][i]), near = (cx, cy, r) => { const dx = px - cx, dy = py - cy; return dx * dx + dy * dy < r * r; };
      if (line.some(([cx, cy]) => near(cx, cy, off - 1500)) || near(...nodes[last], greenClear)) continue;
      const [fx, fy] = rotate(side * 150000, 0, heads[k]);
      coastPts.push([px, py, px + fx, py + fy]);
    }
    for (let i = 0; i + 1 < coastPts.length; i += 6) {
      const run = coastPts.slice(i, i + 7);
      put(SEA, [0, 0], 0, [...run.map(([x, y]) => [x, y]), ...run.reverse().map(([, , x, y]) => [x, y])]);
    }
  }

  shapes.sort((p, q) => q.s - p.s);
  return {
    layers: shapes, hills, woods: d.woods, tee: [0, 0], len: idiv(lens.reduce((s, L) => s + L, 0), MM),
    trees: trees.filter(([x, y]) => { const s = surfaceIn(shapes, null, x, y); return s === ROUGH || s === OFF; }),
    joins: nodes.map(([x, y], k) => ({ x, y, h: heads[Math.min(k, last - 1)] })),
    green: { pins, slope: [0, 0], shape: g.shape },
  };
}

// a hole from a design: `keys` are the hole's own ({ day, week }), `no` its number in the nine (or null), `env` a place's
// id; the design must allow that place and par; `level` (0-4) a pool hole's hardness in place of the day's
export function designHole(day, keys, no, env, par, design, lib = LIBRARY, level = null) {
  const place = lib.envs.find(e => e.id === env), rng = prng(keys.day);
  if (!place || !design.envs.includes(env) || !design.pars.includes(par)) throw new Error(`design ${design.id} makes no par ${par} in the ${env}`);
  const laid = course(rng, design, place, engineFor(day, lib), !!place.coast);
  return Object.assign(lay(rng, day, keys, lib, { no, level: level ?? undefined, par, env: place, pieces: [design.id], ...laid }), { design: design.id });
}

// ---------------------------------------------------------------- the ball

const lieAt = (hole, x, y) => surfaceAt(hole, idiv(x, M), idiv(y, M));
const penal = (hole, s) => wet(s) || s === LOST || (s === OFF && hole.lies[OFF].penalty);

export function start(hole) {
  return { x: hole.tee[0], y: hole.tee[1], lie: TEE, strokes: 0, holed: false, over: false, shots: [] };
}

export function clubsFor(hole, st) {
  const lie = hole.lies[st.lie];
  return lie ? lie.clubs : [];
}

export const distMM = (ax, ay, bx, by) => { const dx = idiv(ax - bx, M), dy = idiv(ay - by, M); return isqrt(dx * dx + dy * dy); };

// From engine 6 a putt off the green is as long as the green it would take to slow it as much: from a to b (µm), in
// mm, each 20 cm counted by how many times the green's hold its ground has (20 times for ground that stops a ball)
export function puttLength(hole, ax, ay, bx, by) {
  const d = distMM(ax, ay, bx, by), n = Math.max(1, idiv(d + 199, 200)), g = hole.lies[GREEN].decel;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const s = lieAt(hole, ax + idiv((bx - ax) * (2 * i + 1), 2 * n), ay + idiv((by - ay) * (2 * i + 1), 2 * n)), l = s >= 0 && hole.lies[s];
    sum += s === GREEN ? 1000 : l && l.decel && !penal(hole, s) ? Math.min(20000, idiv(l.decel * 1000, g)) : 20000;
  }
  return idiv(d * idiv(sum, n), 1000);
}

export function putterRange(hole, st) {
  const [lo, hi] = hole.engine.clubs[PUTTER].range;
  const d = hole.engine.fringe && st.lie !== GREEN ? puttLength(hole, st.x, st.y, hole.pin[0], hole.pin[1]) : distMM(st.x, st.y, hole.pin[0], hole.pin[1]);
  return Math.min(hi * MM, Math.max(lo * MM, 2 * d));
}

// still-air carry of a full-swing club from this lie, in mm, for the screen and the bots; from engine 2 a low or high
// shot (height -1 or 1) carries its share of that (the club's low or high, per mille)
export function carryOf(hole, st, club, power, height = 0) {
  const c = hole.engine.clubs[club], lie = hole.lies[st.lie];
  if (club === PUTTER) return idiv(putterRange(hole, st) * power, 1000);
  const carry = idiv(idiv(c.carry * MM * power, 1000) * lie.carry[club], 1000);
  return height ? idiv(carry * shapeOf(c, height)[2], 1000) : carry;
}

// the still-air carry a full swing needs to come down on a spot dz mm above the ball and d mm away: it lands on the way
// down, falling 4·apex for every carry (from engine 2, as steeply as its flight comes down), so a rise costs carry and a
// drop gives it back
export function playsLike(hole, club, d, dz, height = 0) {
  const e = hole.engine, c = e.clubs[club];
  let need = d;
  if (e.flight) {
    const rows = carryTable(e, club, 1000, height);
    for (let i = 0; i < 3; i++) need = Math.max(idiv(d, 4), d + idiv(dz * rows[Math.min(rows.length - 1, idiv(speedFor(e, club, need, 1000, height) + 15, 30))].run, 1000));
    return need;
  }
  for (let i = 0; i < 3; i++) {
    const power = Math.min(1000, idiv(need * 1000, c.carry * MM)), fall = idiv(4 * c.apex * MM * (300 + idiv(7 * power, 10)), 1000);
    need = idiv(d * fall, Math.max(idiv(fall, 4), fall - dz));
  }
  return need;
}

// the putter on the green, else the shortest club that reaches the pin, else the longest the lie allows
export function suggestClub(hole, st) {
  const clubs = clubsFor(hole, st);
  if (st.lie === GREEN || st.lie === FRINGE) return PUTTER;
  const swings = clubs.filter(c => c !== PUTTER), d = distMM(st.x, st.y, hole.pin[0], hole.pin[1]);
  for (let i = swings.length - 1; i >= 0; i--) if (carryOf(hole, st, swings[i], 1000) >= d) return swings[i];
  return swings[0];
}

function cupHit(px, py, dx, dy, r) {
  const r2 = r * r;
  if (!dx && !dy) return px * px + py * py <= r2;
  const d0 = px * dx + py * dy;
  if (d0 >= 0) return px * px + py * py <= r2;
  const ex = px + dx, ey = py + dy;
  if (ex * dx + ey * dy <= 0) return ex * ex + ey * ey <= r2;
  const cr = px * dy - py * dx;
  return cr * cr <= r2 * (dx * dx + dy * dy);
}

// From engine 5 the cup is met where this tick's run comes closest to it, px, py mm off and dx, dy mm a tick: over the
// hole it drops when under the speed the cup takes at that offset (all of cup.speed through the middle, less out to
// the edge), rattles in off the back when within 1/heart of the middle and not much faster, and otherwise lips out: turned away
// from the cup to the side it passes on, most half way out and hardly at all square on or at the very edge, keeping
// little of its pace square on and most at the edge. A ball creeping to the lip topples in; one that grazes the rim is
// clipped a little off its line and slowed. Returns null when the cup is not met.
// From engine 6 (cup.chance) what that gave beyond the honest cup, the creep to the lip and the rattle, drops only when
// `luck` (0-999, the stroke's own) is under the odds for how near honest it came; the rest catch the lip: a creeping
// ball runs round it (`round`, how near honest per 1024) before it spins out, a fast one pops out over the back.
const odds = (cup, near) => cup.chance[1] + idiv((cup.chance[0] - cup.chance[1]) * near, 1024);
function cupMeet(px, py, dx, dy, speed, cup, luck = 0) {
  const r2 = cup.r * cup.r, dd = dx * dx + dy * dy, raw = dd ? idiv(-(px * dx + py * dy) * 1024, dd) : 0;
  // not yet: the ball comes closest on a later tick
  if (raw > 1024) return null;
  const t = Math.max(0, raw), qx = px + idiv(dx * t, 1024), qy = py + idiv(dy * t, 1024), d2 = qx * qx + qy * qy;
  if (d2 > cup.rim * cup.rim) return null;
  const d = isqrt(d2), left = dx * qy - dy * qx > 0;
  if (d2 <= r2) {
    const vcap = idiv(cup.speed * (1024 - idiv(cup.edge * d2, r2)), 1024);
    if (speed <= vcap) return { holed: true, qx, qy };
    const vback = idiv(vcap * cup.back, 1000);
    if (cup.heart * d <= cup.r && speed <= vback && (!cup.chance || luck < odds(cup, 1024 - idiv((speed - vcap) * 1024, Math.max(1, vback - vcap)))))
      return { holed: true, rattle: true, qx, qy };
    const turn = idiv(cup.turn * sin(idiv(2048 * d, cup.r)), ONE);
    return { qx, qy, turn: left ? -turn : turn, keep: cup.lip + idiv((1000 - cup.lip) * d, cup.r) };
  }
  if (speed <= cup.topple && d <= cup.r + cup.lean) {
    const near = 1024 - idiv((d - cup.r) * 1024, cup.lean);
    if (!cup.chance || luck < odds(cup, near)) return { holed: true, qx, qy };
    return { qx, qy, round: near, left };
  }
  return { qx, qy, turn: left ? -cup.graze : cup.graze, keep: cup.brush };
}
// From engine 5 a shot that is not a putt is helped to the hole in a few quiet ways (chip in the library). Within zone.r
// mm of the cup, a ball coming at it on a line that passes within zone.wide mm is bent towards it: rolling (the zone
// is chip) as a slope would bend it, pushed across its line by up to zone.pull a tick²; coming down through the air
// (chip.air) the same, as a breath of wind would; off a bounce, as a kick, turned by up to `kick` 4096ths of a turn.
// Never past pointing at the hole, its pace untouched
function bent(vx, vy, px, py, zone, kick) {
  const chip = zone;
  const d2 = px * px + py * py, speed = isqrt(vx * vx + vy * vy), to = -(px * vx + py * vy);
  if (!speed || to <= 0 || d2 >= chip.r * chip.r) return [vx, vy];
  const along = idiv(to, speed), qx = -px - idiv(along * vx, speed), qy = -py - idiv(along * vy, speed), miss = isqrt(qx * qx + qy * qy);
  if (!miss || !along || miss > chip.wide) return [vx, vy];
  const a = Math.min(kick ? idiv(speed * kick, 652) : chip.pull, idiv(speed * miss, along));
  return [vx + idiv(a * qx, miss), vy + idiv(a * qy, miss)];
}
// the green's hold on a chip rolling at the hole (its line within chip.near mm of it, inside chip.r): one that would die short
// rolls on under chip.ease per mille of the hold, one that would reach the hole too fast for it is held by chip.check
function holdFor(vx, vy, px, py, speed, decel, chip, cup) {
  const d2 = px * px + py * py, to = -(px * vx + py * vy);
  if (to <= 0 || d2 >= chip.r * chip.r) return decel;
  const cr = vx * py - vy * px, v2 = speed * speed;
  if (cr * cr > chip.near * chip.near * v2) return decel;
  const need = 2 * decel * isqrt(d2) * M;
  return idiv(decel * (v2 < need ? chip.ease : v2 - need > cup.speed * cup.speed ? chip.check : 1000), 1000);
}
// a ball in the air meets the flagstick when this tick's flight, from px, py mm off the pin by dx, dy, passes within
// pin.r of it: one no faster than pin.speed is stopped dead and falls down the stick, a faster one comes off it to the
// side it passed on, keeping pin.keep per mille. Returns where it met it, or null
export function pinMeet(b, px, py, pin) {
  const dx = idiv(b.vx, M), dy = idiv(b.vy, M), dd = dx * dx + dy * dy;
  if (!cupHit(px, py, dx, dy, pin.r)) return null;
  const t = dd ? Math.max(0, Math.min(1024, idiv(-(px * dx + py * dy) * 1024, dd))) : 0, qx = px + idiv(dx * t, 1024), qy = py + idiv(dy * t, 1024);
  if (isqrt(b.vx * b.vx + b.vy * b.vy) <= pin.speed) { b.vx = 0; b.vy = 0; }
  else {
    const turn = idiv(pin.turn * Math.min(pin.r, isqrt(qx * qx + qy * qy)), pin.r);
    [b.vx, b.vy] = rotate(b.vx, b.vy, dx * qy - dy * qx > 0 ? -turn : turn);
    b.vx = idiv(b.vx * pin.keep, 1000); b.vy = idiv(b.vy * pin.keep, 1000);
  }
  if (b.vz > 0) b.vz = idiv(b.vz * pin.keep, 1000);
  b.back = 0; b.side = 0;
  return [qx, qy];
}

function treesOver(hole, xm, ym) {
  const near = hole.grid.get(cellKey(Math.floor(xm / CELL), Math.floor(ym / CELL))) || [];
  return near.filter(i => { const [tx, ty, r] = hole.trees[i], dx = xm - tx, dy = ym - ty; return dx * dx + dy * dy <= r * r; });
}

// the tree whose canopy a ball meets below its top, or -1: one the ball lies under, or has already hit, it passes.
// From engine 2 (F) a tree is a trunk under a crown: a ball below the crown meets only the trunk, and one that lay
// under the crown (skip holds ~i) passes only the crown
function treeAt(hole, xm, ym, z, skip, F) {
  const near = hole.grid.get(cellKey(Math.floor(xm / CELL), Math.floor(ym / CELL)));
  if (!near) return -1;
  for (const i of near) {
    const [tx, ty, r, ht] = hole.trees[i], crown = !F || z >= idiv(ht * F.crown, 1000) * M;
    if (z >= ht * M || skip.includes(i) || crown && skip.includes(~i)) continue;
    const dx = xm - tx, dy = ym - ty, tr = crown ? r : idiv(r * F.trunk, 1000);
    if (dx * dx + dy * dy <= tr * tr) return i;
  }
  return -1;
}

// ---------------------------------------------------------------- the flight, from engine 2

// a tick in the air: gravity, drag against the moving air, lift from backspin and a push sideways from sidespin; spin
// beyond what the speed can use (cap per 10000 of it) adds nothing, so a slow, spinning ball never climbs away
function fly(b, F, wx, wy) {
  const rx = b.vx - wx, ry = b.vy - wy, rz = b.vz, sp = isqrt(rx * rx + ry * ry + rz * rz), rh = isqrt(rx * rx + ry * ry);
  let ax = -idiv(sp * rx, F.drag), ay = -idiv(sp * ry, F.drag), az = -idiv(sp * rz, F.drag) - F.g;
  if (rh) {
    const most = idiv(sp * F.cap, 10000), lift = idiv(Math.min(b.back, most) * sp, F.lift), up = idiv(lift * rz, sp);
    const push = idiv(Math.max(-most, Math.min(most, b.side)) * sp, F.side);
    ax += idiv(push * ry - up * rx, rh); ay -= idiv(push * rx + up * ry, rh); az += idiv(lift * rh, sp);
  }
  b.vx += ax; b.vy += ay; b.vz += az;
  b.back -= idiv(b.back * F.decay, 100000); b.side -= idiv(b.side * F.decay, 100000);
}

// a low or high shot: [launch angle added, backspin per mille, carry per mille]
const shapeOf = (c, height) => height < 0 ? c.low : height > 0 ? c.high : null;

// a club struck at q per mille of its launch speed, its backspin `keep` per mille of the club's from this lie, flown
// low or high by its shape
function launch(c, q, aim, keep, shape) {
  const up = shape ? c.launch + shape[0] : c.launch, v = idiv(c.v0 * q, 1000), vh = idiv(v * cos(up), ONE);
  let back = idiv(idiv(c.spin * keep, 1000) * (500 + idiv(q, 2)), 1000);
  if (shape) back = idiv(back * shape[1], 1000);
  return { vx: idiv(vh * sin(aim), ONE), vy: idiv(vh * cos(aim), ONE), vz: idiv(v * sin(up), ONE), back, side: 0 };
}

// each club's carry over flat ground in still air at every launch speed, in mm, with how far it runs on for every
// mm it falls as it comes down
const tables = new Map();
function carryTable(e, club, keep, height = 0) {
  const id = `${e.id}:${club}:${keep}:${height}`;
  if (!tables.has(id)) {
    const rows = [];
    for (let q = 0; q <= 1200; q += 30) {
      const b = launch(e.clubs[club], q, 0, keep, shapeOf(e.clubs[club], height));
      let y = 0, z = 0, py = 0, pz = 0, t = 0;
      if (q) do { py = y; pz = z; fly(b, e.flight, 0, 0); y += b.vy; z += b.vz; t++; } while (z > 0 && t < e.maxTicks);
      rows.push({ q, carry: idiv(pz > z ? py + idiv((y - py) * pz, pz - z) : y, M), run: pz > z ? idiv((y - py) * 1000, pz - z) : 0 });
    }
    tables.set(id, rows);
  }
  return tables.get(id);
}
// the launch speed, per mille, that carries `carry` mm
function speedFor(e, club, carry, keep, height = 0) {
  const rows = carryTable(e, club, keep, height);
  let i = 1;
  while (i < rows.length - 1 && rows[i].carry < carry) i++;
  const a = rows[i - 1], b = rows[i];
  return Math.max(0, a.q + idiv((carry - a.carry) * (b.q - a.q), Math.max(1, b.carry - a.carry)));
}

// the ball meets the ground and leaves it at the ground's own slope, keeping `bounce` of its speed into the ground
// and `grip` of its speed along it, less what its backspin bites; returns how fast it leaves the ground
function bounce(hole, b, x, y, lie, F) {
  const xm = idiv(x, M), ym = idiv(y, M);
  const fx = heightAt(hole, xm + 500, ym) - heightAt(hole, xm - 500, ym), fy = heightAt(hole, xm, ym + 500) - heightAt(hole, xm, ym - 500);
  const nn = isqrt(fx * fx + fy * fy + 1000000), vn = idiv(b.vz * 1000 - b.vx * fx - b.vy * fy, nn);
  if (vn >= 0) return vn;
  const tx = b.vx + idiv(vn * fx, nn), ty = b.vy + idiv(vn * fy, nn), tz = b.vz - idiv(vn * 1000, nn), th = isqrt(tx * tx + ty * ty + tz * tz);
  const along = Math.max(-idiv(th, 4), idiv(th * lie.grip, 1000) - b.back * lie.bite), out = -idiv(vn * lie.bounce, 1000);
  b.vx = (th ? idiv(tx * along, th) : 0) - idiv(out * fx, nn);
  b.vy = (th ? idiv(ty * along, th) : 0) - idiv(out * fy, nn);
  b.vz = (th ? idiv(tz * along, th) : 0) + idiv(out * 1000, nn);
  b.back = idiv(b.back * F.spinKeep, 1000); b.side = 0;
  return out;
}

// off a trunk: bounced away from it; into a crown: most of the pace gone, nudged outward, falling through the leaves
function glance(b, [tx, ty, , ht], xm, ym, z, F) {
  const nx = xm - tx, ny = ym - ty, nl = isqrt(nx * nx + ny * ny) || 1, trunk = z < idiv(ht * F.crown, 1000) * M, keep = trunk ? F.bark : F.canopy;
  const vr = idiv(b.vx * nx + b.vy * ny, nl);
  if (trunk && vr < 0) { b.vx -= idiv(2 * vr * nx, nl); b.vy -= idiv(2 * vr * ny, nl); }
  b.vx = idiv(b.vx * keep, 1000); b.vy = idiv(b.vy * keep, 1000);
  if (!trunk) {
    const hs = isqrt(b.vx * b.vx + b.vy * b.vy);
    b.vx += idiv(hs * nx, 4 * nl); b.vy += idiv(hs * ny, 4 * nl); b.vz = idiv(Math.min(0, b.vz) * keep, 1000);
  }
  b.back = idiv(b.back * keep, 1000); b.side = 0;
}

// ---------------------------------------------------------------- a stroke

// engine 1 takes [club, aim, power], engine 2 [club, aim, power, spin] or [club, aim, power, spin, height]: spin
// -1000..1000 curving it right, height -1 low, 0 as the club flies, 1 high; neither on a putt
export function validInput(hole, st, input) {
  if (!Array.isArray(input) || (hole.engine.flight ? input.length < 4 || input.length > 5 : input.length !== 3)) return false;
  const [club, aim, power, spin = 0, height = 0] = input;
  return input.every(Number.isInteger) && aim >= 0 && aim < 4096 && power >= 0 && power <= 1000 && spin >= -1000 && spin <= 1000
    && height >= -1 && height <= 1 && (club !== PUTTER || !spin && !height) && clubsFor(hole, st).includes(club);
}

// one stroke: returns the next state; onTick(x, y, z, ev) sees every tick for drawing and hashing, ev 1 as the ball
// touches the ground, 2 as it hits a tree, 3 as it drops in the cup, 4 (from engine 5) as it meets the cup's rim or
// the flagstick
export function step(hole, st, input, onTick) {
  if (st.over) throw new Error("the hole is over");
  if (!validInput(hole, st, input)) throw new Error(`bad shot ${JSON.stringify(input)}`);
  const e = hole.engine, F = e.flight, [club, aim, power, spin = 0, height = 0] = input, sx = st.x, sy = st.y;
  let x = sx, y = sy, vx, vy, T = 0, apex = 0, t = 0, air = club !== PUTTER, ball = null, top = false, wx = 0, wy = 0;
  let lastX = sx, lastY = sy, landX = null, landY = null, midX = sx, midY = sy, holed = false, penalty = false, lipped = false, met = null;
  const roll = [], under = air ? treesOver(hole, idiv(sx, M), idiv(sy, M)).map(i => F ? ~i : i) : [];
  const z0 = heightAt(hole, idiv(sx, M), idiv(sy, M)) * M;
  let z = z0;
  // from engine 5 the flag is in for every shot but a putt: the cup takes such a ball faster (chip.cup)
  const [cx, cy] = hole.pin, chip = club !== PUTTER && e.chip || null, cup = chip ? chip.cup : e.cup;
  let pinned = !chip;
  // from engine 6 the stroke's own luck at the cup: the same shot from the same spot always meets the same luck
  const luck = cup.chance ? hash32(sx, sy, aim, power, st.strokes, 0x6c697073) % 1000 : 0;

  if (air && F) {
    const c = e.clubs[club], keep = hole.lies[st.lie].spin[club];
    ball = launch(c, speedFor(e, club, carryOf(hole, st, club, power, height), keep, height), aim, keep, shapeOf(c, height));
    ball.side = idiv(idiv(c.side * spin, 1000) * keep, 1000);
    const w = hole.wind.w * F.wind;
    wx = idiv(w * sin(hole.wind.dir), ONE); wy = idiv(w * cos(hole.wind.dir), ONE);
  } else if (air) {
    const c = e.clubs[club], carry = carryOf(hole, st, club, power) * M;
    T = Math.max(1, idiv(c.ticks * (2000 + 3 * power), 5000));
    apex = idiv(c.apex * M * MM * (300 + idiv(7 * power, 10)), 1000);
    const v = idiv(carry, T);
    vx = idiv(v * sin(aim), ONE); vy = idiv(v * cos(aim), ONE);
  } else {
    const v0 = isqrt(2 * hole.lies[GREEN].decel * putterRange(hole, st) * idiv(M * power, 1000));
    vx = idiv(v0 * sin(aim), ONE); vy = idiv(v0 * cos(aim), ONE);
  }

  for (let n = 0; n < e.maxTicks; n++) {
    if (air && ball) {
      fly(ball, F, wx, wy);
      if (chip && ball.vz < 0 && Math.abs(x - cx) < chip.air.r * M && Math.abs(y - cy) < chip.air.r * M) [ball.vx, ball.vy] = bent(ball.vx, ball.vy, idiv(x - cx, M), idiv(y - cy, M), chip.air, 0);
      x += ball.vx; y += ball.vy; z += ball.vz;
      if (!top && ball.vz <= 0) { top = true; midX = x; midY = y; }
      const s = lieAt(hole, x, y), ground = heightAt(hole, idiv(x, M), idiv(y, M)) * M;
      if (s === LOST) { if (onTick) onTick(x, y, Math.max(z, ground), 0); penalty = true; break; }
      if (!penal(hole, s)) { lastX = x; lastY = y; }
      const tree = treeAt(hole, idiv(x, M), idiv(y, M), z - ground, under, F);
      if (tree >= 0) { under.push(tree); glance(ball, hole.trees[tree], idiv(x, M), idiv(y, M), z - ground, F); if (onTick) onTick(x, y, z, 2); continue; }
      if (!pinned && z > ground && z - ground < chip.pin.h * M && Math.abs(x - cx) < 3000 * M && Math.abs(y - cy) < 3000 * M) {
        const at = pinMeet(ball, idiv(x - ball.vx - cx, M), idiv(y - ball.vy - cy, M), chip.pin);
        if (at) { pinned = true; met = "pin"; x = cx + at[0] * M; y = cy + at[1] * M; if (onTick) onTick(x, y, z, 4); continue; }
      }
      if (z > ground) { if (onTick) onTick(x, y, z, 0); continue; }
      z = ground;
      if (landX === null) { landX = x; landY = y; }
      if (onTick) onTick(x, y, z, 1);
      if (penal(hole, s)) { penalty = true; break; }
      const px = idiv(x - cx, M), py = idiv(y - cy, M), d2 = px * px + py * py;
      if (s === GREEN && d2 <= cup.r * cup.r && isqrt(ball.vx * ball.vx + ball.vy * ball.vy) <= cup.dunk) {
        holed = true; x = cx; y = cy; if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 3); break;
      }
      if (cup.rim && s === GREEN && d2 <= cup.rim * cup.rim) {
        // down on the rim: clipped away from the cup
        [ball.vx, ball.vy] = rotate(ball.vx, ball.vy, ball.vx * py - ball.vy * px > 0 ? -cup.graze : cup.graze);
        ball.vx = idiv(ball.vx * cup.brush, 1000); ball.vy = idiv(ball.vy * cup.brush, 1000);
        if (onTick) onTick(x, y, z, 4); met = "rim";
      }
      const up = bounce(hole, ball, x, y, hole.lies[s], F);
      if (chip) [ball.vx, ball.vy] = bent(ball.vx, ball.vy, px, py, chip, chip.kick);
      if (up < F.rollAt) { air = false; vx = ball.vx; vy = ball.vy; }
      continue;
    }
    if (air) {
      x += vx; y += vy; t++;
      vx += hole.wind.a[0]; vy += hole.wind.a[1];
      // the ball keeps falling past T into a dip and meets a rise early
      z = z0 + idiv(4 * apex * t * (T - t), T * T);
      const ground = heightAt(hole, idiv(x, M), idiv(y, M)) * M;
      if (t === idiv(T, 2)) { midX = x; midY = y; }
      const s = lieAt(hole, x, y), knocked = treeAt(hole, idiv(x, M), idiv(y, M), z - ground, under) >= 0;
      if (onTick) onTick(x, y, Math.max(z, ground), knocked ? 2 : z <= ground ? 1 : 0);
      if (s === LOST) { penalty = true; break; }
      if (!penal(hole, s)) { lastX = x; lastY = y; }
      if (knocked || z <= ground) {
        air = false; landX = x; landY = y;
        if (penal(hole, s)) { penalty = true; break; }
        const keep = knocked ? 0 : hole.lies[s].keep[club];
        vx = idiv(vx * keep, 1000); vy = idiv(vy * keep, 1000);
        if (knocked && midX === sx && midY === sy) { midX = idiv(sx + x, 2); midY = idiv(sy + y, 2); }
      }
      continue;
    }
    const s = lieAt(hole, x, y);
    if (penal(hole, s)) { penalty = true; break; }
    lastX = x; lastY = y;
    const lie = hole.lies[s];
    if (!lie.decel) break;
    if (s === GREEN) { vx += hole.slope.a[0]; vy += hole.slope.a[1]; }
    const [ax, ay] = tilt(hole, x, y, s);
    vx += ax; vy += ay;
    const px = idiv(x - cx, M), py = idiv(y - cy, M), nearCup = s === GREEN && Math.abs(px) < 3000 && Math.abs(py) < 3000;
    if (chip && Math.abs(px) < chip.r && Math.abs(py) < chip.r) [vx, vy] = bent(vx, vy, px, py, chip, 0);
    const speed = isqrt(vx * vx + vy * vy), decel = chip && nearCup ? holdFor(vx, vy, px, py, speed, lie.decel, chip, cup) : lie.decel;
    if (speed <= decel) {
      if (s === GREEN && px * px + py * py <= cup.r * cup.r) holed = true;
      break;
    }
    if (!cup.rim) {
      const over = nearCup && cupHit(px, py, idiv(vx, M), idiv(vy, M), cup.r);
      if (over && !lipped) {
        if (speed <= cup.speed) { holed = true; x = cx; y = cy; if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 3); break; }
        vx = idiv(vx * cup.lip, 1000); vy = idiv(vy * cup.lip, 1000);
      }
      lipped = over;
    } else {
      const m = nearCup && !lipped && cupMeet(px, py, idiv(vx, M), idiv(vy, M), speed, cup, luck);
      if (m) {
        x = cx + m.qx * M; y = cy + m.qy * M;
        if (m.rattle && onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 4);
        // from engine 6 a holed ball stays where it met the cup, and the screen drops it in from there
        if (m.holed) { holed = true; met = m.rattle ? "rattle" : met; if (!cup.chance) { x = cx; y = cy; } if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 3); break; }
        if (m.round !== undefined) {
          // round the lip at the distance it met it, an eighth of a turn to three eighths (the nearer honest the further), then
          // off it along its edge and a little out
          // (worked in µm: turning a vector of a few cm in whole mm would shrink it into the hole)
          let ox = m.qx * M, oy = m.qy * M;
          const rr = isqrt(ox * ox + oy * oy) || 1, d = Math.max(16, idiv(speed * 652, rr)), turn = m.left ? d : -d;
          if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 4);
          for (let a = 0, sweep = 512 + m.round; a < sweep; a += d) {
            [ox, oy] = rotate(ox, oy, turn); x = cx + ox; y = cy + oy;
            roll.push(x, y);
            if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 0);
          }
          const [nx, ny] = rotate(ox, oy, turn), tx = nx - ox, ty = ny - oy, tl = isqrt(tx * tx + ty * ty) || 1, out = idiv(speed * cup.lip, 1000) + idiv(speed, 4);
          vx = idiv(tx * out, tl) + idiv(ox * idiv(speed, 4), rr); vy = idiv(ty * out, tl) + idiv(oy * idiv(speed, 4), rr);
          met = "lip"; lipped = true; continue;
        }
        met = m.qx * m.qx + m.qy * m.qy <= cup.r * cup.r ? "lip" : "rim";
        [vx, vy] = rotate(vx, vy, m.turn); vx = idiv(vx * m.keep, 1000); vy = idiv(vy * m.keep, 1000);
        roll.push(x, y);
        if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 4);
        lipped = true; continue;
      }
      lipped = lipped && px * px + py * py <= cup.rim * cup.rim;
    }
    const keep = Math.max(0, speed - decel - idiv(speed * (lie.drag || 0), 1000));
    vx = idiv(vx * keep, speed); vy = idiv(vy * keep, speed);
    x += vx; y += vy;
    roll.push(x, y);
    if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 0);
  }

  if (landX === null) { landX = sx; landY = sy; }
  if (ball && !top) { midX = idiv(sx + landX, 2); midY = idiv(sy + landY, 2); }
  if (club === PUTTER && roll.length) { const k = (roll.length >> 2) << 1; midX = roll[k]; midY = roll[k + 1]; }
  const restX = x, restY = y;
  let strokes = st.strokes + 1;
  if (penalty) {
    strokes++;
    const back = distMM(sx, sy, lastX, lastY), d = e.drop * MM;
    if (back <= d) { x = sx; y = sy; } else {
      x = lastX + idiv((sx - lastX) * d, back);
      y = lastY + idiv((sy - lastY) * d, back);
      if (penal(hole, lieAt(hole, x, y))) { x = lastX; y = lastY; }
    }
  }
  // from engine 6 a ball at rest on a cart path is dropped off it free, no nearer the hole
  let relief = false;
  if (!holed && e.path && lieAt(hole, x, y) === PATH) { [x, y] = reliefFrom(hole, x, y); relief = true; }
  const lie = holed ? GREEN : lieAt(hole, x, y);
  // met (from engine 5): how the shot last met the cup, "lip" (over it and out), "rim" (clipped its edge) or "rattle" (in off the
  // back); from engine 5 also "pin" (off the flagstick)
  const shot = { club, aim, power, spin, height, start: [sx, sy], mid: [midX, midY], land: [landX, landY], rest: [restX, restY], penalty, holed, met };
  if (relief) shot.relief = true;
  const over = holed || strokes >= e.maxStrokes;
  return { x, y, lie, strokes, holed, over, shots: [...st.shots, shot] };
}

// the nearest spot off the path (30 cm rings, 16 ways round) that is playable and no nearer the hole, and half a metre on
function reliefFrom(hole, x, y) {
  const [cx, cy] = hole.pin, was = distMM(x, y, cx, cy);
  const fine = (px, py) => { const s = lieAt(hole, px, py); return s !== PATH && s !== LOST && !penal(hole, s) && distMM(px, py, cx, cy) >= was; };
  for (let r = 300; r <= 20000; r += 300) for (let k = 0; k < 16; k++) {
    const ux = sin(k * 256), uy = cos(k * 256), px = x + idiv(ux * r, ONE) * M, py = y + idiv(uy * r, ONE) * M;
    if (!fine(px, py)) continue;
    const qx = x + idiv(ux * (r + 500), ONE) * M, qy = y + idiv(uy * (r + 500), ONE) * M;
    return fine(qx, qy) ? [qx, qy] : [px, py];
  }
  return [x, y];
}

export const scoreOf = st => st.holed ? st.strokes : 11;

// a shot's flight in still air from the ball to where it first comes down, as [x, y, z] in µm: the line the screen draws
const DOWN = {};
export function flightPreview(hole, st, input) {
  if (input[0] === PUTTER) return [];
  const still = { ...hole, wind: { ...hole.wind, w: 0, a: [0, 0] }, grid: new Map() }, pts = [[st.x, st.y, heightAt(hole, idiv(st.x, M), idiv(st.y, M)) * M]];
  try { step(still, st, input, (x, y, z, ev) => { pts.push([x, y, z]); if (ev) throw DOWN; }); } catch (err) { if (err !== DOWN) throw err; }
  return pts;
}

// where a shot comes to rest in still air with nothing in its way, [x, y] in µm: the screen's carry and run
export function previewRest(hole, st, input) {
  return step({ ...hole, wind: { ...hole.wind, w: 0, a: [0, 0] }, grid: new Map() }, st, input).shots.at(-1).rest;
}

// which way and how steeply the ground falls at a point in mm: mm of drop per metre, east and north
export const slopeAt = (hole, xm, ym) => [heightAt(hole, xm - 500, ym) - heightAt(hole, xm + 500, ym), heightAt(hole, xm, ym - 500) - heightAt(hole, xm, ym + 500)];

// a whole round from its inputs, as the Worker replays it; the hash covers every tick
export function play(hole, inputs, onTick) {
  let st = start(hole), h = 0x811c9dc5;
  const tick = (x, y, z) => {
    h = Math.imul(h ^ (x & 0xffff), 0x01000193); h = Math.imul(h ^ ((x >>> 16) & 0xffff), 0x01000193);
    h = Math.imul(h ^ (y & 0xffff), 0x01000193); h = Math.imul(h ^ ((y >>> 16) & 0xffff), 0x01000193);
    if (onTick) onTick(x, y, z);
  };
  for (const input of inputs) {
    if (st.over) throw new Error("shots after the hole was over");
    st = step(hole, st, input, tick);
  }
  return { state: st, score: st.over ? scoreOf(st) : null, hash: (h >>> 0).toString(16).padStart(8, "0") };
}

// a shot as its club, power and four points (start, top of the flight, landing, rest) in quarter metres from the
// hole's corner: the field's lines. A putt has no landing; its top point stands in.
export function packPath(hole, shots) {
  const [bx, by] = hole.bounds, out = [];
  const q = v => Math.max(0, Math.min(65535, idiv(v, 250000)));
  for (const s of shots) {
    out.push(s.club, s.power);
    for (const [x, y] of [s.start, s.mid, s.land[0] === null ? s.mid : s.land, s.rest]) out.push(q(x - bx * M), q(y - by * M));
  }
  return out;
}
export function unpackPath(hole, ints) {
  const [bx, by] = hole.bounds, shots = [];
  for (let i = 0; i + 9 < ints.length; i += 10) {
    const pt = k => [bx * M + ints[i + k] * 250000, by * M + ints[i + k + 1] * 250000];
    shots.push({ club: ints[i], power: ints[i + 1], start: pt(2), mid: pt(4), land: pt(6), rest: pt(8) });
  }
  return shots;
}
