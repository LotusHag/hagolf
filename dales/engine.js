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
const SURFACES = ["off", "rough", "fairway", "tee", "green", "sand", "water", "sea"];
export const OFF = 0, ROUGH = 1, FAIRWAY = 2, TEE = 3, GREEN = 4, SAND = 5, WATER = 6, SEA = 7, LOST = -1;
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

// a piece without environments is the woods' own
const envsOf = p => p.envs || ["woods"];
const live = (x, day) => x.from <= day && (x.until === undefined || x.until === null || day <= x.until);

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
export const surfaceAt = (hole, x, y) => surfaceIn(hole.layers, hole.bounds, x, y);

const CELL = 10000;
const cellKey = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);

// a hard day's woods stand thicker and closer to the line; a gentle day's thinner and further back
function plantTrees(rng, env, layers, bounds, fixed, level) {
  const t = env.trees && { ...env.trees, keep: env.trees.keep + (level - 2) * 50, gap: env.trees.gap + 2 - level }, trees = [...fixed];
  if (t) {
    const step = t.spacing * MM, jit = t.jitter * MM;
    for (let y = bounds[1]; y <= bounds[3]; y += step) {
      for (let x = bounds[0]; x <= bounds[2]; x += step) {
        const keep = rng() % 1000, jx = rng() % (2 * jit + 1) - jit, jy = rng() % (2 * jit + 1) - jit;
        const r = (t.radius[0] + rng() % (t.radius[1] - t.radius[0] + 1)) * MM;
        const ht = (t.height[0] + rng() % (t.height[1] - t.height[0] + 1)) * MM;
        if (keep >= t.keep) continue;
        const tx = x + jx, ty = y + jy, clear = r + t.gap * MM;
        if ([[0, 0], [clear, 0], [-clear, 0], [0, clear], [0, -clear]].every(([dx, dy]) => surfaceIn(layers, bounds, tx + dx, ty + dy) === OFF))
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

// height of the ground in mm at a point in mm
export function heightAt(hole, xm, ym) {
  const near = hole.hillGrid.get(cellKey(Math.floor(xm / HCELL), Math.floor(ym / HCELL)));
  if (!near) return 0;
  let h = 0;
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
function tilt(hole, x, y) {
  const xm = idiv(x, M), ym = idiv(y, M), g = hole.engine.roll;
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

// The shapes a green is given from engine 2: first a fall across it, the shoulder of a wide hill whose middle lies off
// to one side, then tiers, crowns, hollows and ridges, each a hill (a ridge three in a row), steep as the day is hard
// but never past the cap, the ground round the pin kept near level, and never under water or a tee
const SHAPES = [[25000, 10000, 0, 0, 0], [9000, 6000, 45, 20, 0], [4000, 3500, 10, 0, 1], [4000, 3500, 10, 0, -1], [3000, 1500, 20, 0, 1]];
function shapeGreen(rng, rules, layers, hills, pin, level) {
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
  const out = [], want = rules.count[level];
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

function fingerprint(hole) {
  const ints = [hole.day, hole.par, ...textCodes(hole.env.id), ...textCodes(hole.pieces.join(",")), ...hole.bounds,
    ...hole.tee, ...hole.pin, hole.wind.dir, hole.wind.w, hole.slope.dir, hole.slope.level];
  for (const l of hole.layers) ints.push(l.s, ...l.pts);
  for (const t of hole.trees) ints.push(...t);
  for (const t of hole.hills) ints.push(...t);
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

function choosePieces(rng, pool, par, mood, rules, level) {
  // the mood's pieces weigh more, and so do pieces as hard as the day: hard 0-3 against level 0-4, both on a 0-12 scale
  const w = p => (mood !== "mixed" && p.tags.includes(mood) ? rules.moodWeight : 1) * rules.fit[Math.abs(p.hard * 4 - level * 3)];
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

// A day is one hole, or from `rules.nine.from` nine: three in each environment, a par 3, 4 and 5 in their own order.
export const holesOn = (day, lib = LIBRARY) => day >= lib.rules.nine.from ? lib.rules.nine.envs.length * 3 : 1;
export function dayHole(day, keys, k, lib = LIBRARY) {
  if (holesOn(day, lib) === 1) return buildHole(day, keys, lib);
  const e = idiv(k, 3), pars = dealt([3, 4, 5], hash32(keys.day, e), 0x70617273);
  return buildHole(day, { day: hash32(keys.day, k + 1, 0x6e696e65), week: keys.week }, lib, null, { env: lib.rules.nine.envs[e], par: pars[k % 3], no: k });
}
export const buildDay = (day, keys, lib = LIBRARY) => Array.from({ length: holesOn(day, lib) }, (_, k) => dayHole(day, keys, k, lib));
export const dayFp = fps => fps.length === 1 ? fps[0] : hash32(...fps.map(f => parseInt(f, 16))).toString(16).padStart(8, "0");
// a day's score: each hole's, a hole not finished counting 10+
export const dayTotal = (scores, n) => scores.reduce((s, x) => s + x, 0) + 11 * (n - scores.length);
// on the wire and on record a one-hole day is its shots, a nine-hole day the shots of each hole
export const nest = (n, x) => n === 1 ? [x || []] : x || [];
export const unnest = (n, rounds) => n === 1 ? rounds[0] || [] : rounds;

// `fix` gives a nine-hole day's hole its environment, par and number
export function buildHole(day, keys, lib = LIBRARY, ids = null, fix = null) {
  const rules = lib.rules, rng = prng(keys.day), slot = weekdayOf(day);
  const env = fix ? lib.envs.find(e => e.id === fix.env) : pick(rng, lib.envs.filter(e => live(e, day)), e => e.weight || 1);
  let par = fix ? fix.par : dealt(rules.pars, keys.week, 0x70617273)[slot];
  const mood = fix ? rules.moods[rng() % rules.moods.length] : dealt(rules.moods, keys.week, 0x6d6f6f64)[slot];
  const pool = lib.pieces.filter(p => live(p, day) && envsOf(p).includes(env.id));
  let seq = ids ? ids.map(id => lib.pieces.find(p => p.id === id)) : null;
  if (seq) par = seq.length;
  const level = levelOf(day, lib), e = engineFor(day, lib);
  for (let t = 0; t < rules.tries && !seq; t++) seq = choosePieces(rng, pool, par, mood, rules, level);
  if (!seq) throw new Error(`no hole for day ${day}`);

  const { layers, trees: fixed, joins, tee, green, hills: shaped } = stitch(seq);
  const box = layers.filter(l => l.s !== SEA).reduce((b, l) => [Math.min(b[0], l.bb[0]), Math.min(b[1], l.bb[1]), Math.max(b[2], l.bb[2]), Math.max(b[3], l.bb[3])],
    [Infinity, Infinity, -Infinity, -Infinity]);
  const m = rules.margin * MM, bounds = [box[0] - m, box[1] - m, box[2] + m, box[3] + m];
  // gentle days: the middle pin, little wind, at most a gentle green; hard days: a pin off the middle, at least half
  // the wind and the firmest green the piece allows, less one
  const n = green.pins.length, r = rng() % n, pinNo = level <= 1 ? 0 : level >= 3 && n > 1 ? 1 + r % (n - 1) : r;
  const pinAt = green.pins[pinNo];
  const [w0, w1] = env.wind, wLo = w0 + idiv((w1 - w0) * Math.max(0, level - 1), 6), wHi = w0 + idiv((w1 - w0) * (1 + level), 5);
  const [s0, s1] = green.slope, sHi = level <= 1 ? Math.min(s1, 1) : s1, sLo = level >= 3 ? Math.max(s0, s1 - 1) : s0;
  const wind = { dir: rng() % 4096, w: wLo + rng() % (wHi - wLo + 1) };
  const slope = { dir: rng() % 4096, level: sLo + rng() % (sHi - sLo + 1) };
  const { trees, grid } = plantTrees(rng, env, layers, bounds, fixed, level);
  const hills = [...shaped, ...scatterHills(rng, env, layers, bounds, shaped, level)];
  // from engine 2 the green's shapes do the work the one even tilt did
  if (e.greens) { slope.level = 0; hills.push(...shapeGreen(rng, e.greens, layers, hills, [pinAt[0], pinAt[1]], level)); }

  const accel = (k, dir) => [idiv(k * sin(dir), ONE), idiv(k * cos(dir), ONE)];
  const own = e.envs?.[env.id] || env.lies || {};
  const lie = k => own[k] ? { ...e.lies[k], ...own[k] } : e.lies[k];
  const lies = [e.envs ? { ...env.off, ...own.off } : env.off, lie("rough"), lie("fairway"), lie("tee"), lie("green"), lie("sand"), null, null];
  // from engine 2 a hard day's greens run faster and hold an approach less
  if (e.greens) { const g = e.greens, l = lies[GREEN]; lies[GREEN] = { ...l, decel: idiv(l.decel * g.pace[level], 1000), bite: idiv(l.bite * g.hold[level], 1000) }; }
  const hole = {
    day, no: fix ? fix.no : null, key: keys.day, par, mood, level, env, engine: e, pieces: seq.map(p => p.id), layers, trees, grid, hills, hillGrid: hillGrid(hills), joins, bounds, lies,
    tee: [tee[0] * M, tee[1] * M], pin: [pinAt[0] * M, pinAt[1] * M],
    wind: { ...wind, a: accel(e.windK * wind.w, wind.dir) },
    slope: { ...slope, a: accel(e.slope[slope.level], slope.dir) },
    len: seq.reduce((s, p) => s + p.len, 0),
  };
  hole.fp = fingerprint(hole);
  return hole;
}

// ---------------------------------------------------------------- the ball

const lieAt = (hole, x, y) => surfaceAt(hole, idiv(x, M), idiv(y, M));
const penal = (hole, s) => wet(s) || s === LOST || (s === OFF && hole.env.off.penalty);

export function start(hole) {
  return { x: hole.tee[0], y: hole.tee[1], lie: TEE, strokes: 0, holed: false, over: false, shots: [] };
}

export function clubsFor(hole, st) {
  const lie = hole.lies[st.lie];
  return lie ? lie.clubs : [];
}

export const distMM = (ax, ay, bx, by) => { const dx = idiv(ax - bx, M), dy = idiv(ay - by, M); return isqrt(dx * dx + dy * dy); };

export function putterRange(hole, st) {
  const [lo, hi] = hole.engine.clubs[PUTTER].range;
  return Math.min(hi * MM, Math.max(lo * MM, 2 * distMM(st.x, st.y, hole.pin[0], hole.pin[1])));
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
  if (st.lie === GREEN) return PUTTER;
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
// touches the ground, 2 as it hits a tree, 3 as it drops in the cup
export function step(hole, st, input, onTick) {
  if (st.over) throw new Error("the hole is over");
  if (!validInput(hole, st, input)) throw new Error(`bad shot ${JSON.stringify(input)}`);
  const e = hole.engine, F = e.flight, [club, aim, power, spin = 0, height = 0] = input, sx = st.x, sy = st.y;
  let x = sx, y = sy, vx, vy, T = 0, apex = 0, t = 0, air = club !== PUTTER, ball = null, top = false, wx = 0, wy = 0;
  let lastX = sx, lastY = sy, landX = null, landY = null, midX = sx, midY = sy, holed = false, penalty = false, lipped = false;
  const roll = [], under = air ? treesOver(hole, idiv(sx, M), idiv(sy, M)).map(i => F ? ~i : i) : [];
  const z0 = heightAt(hole, idiv(sx, M), idiv(sy, M)) * M;
  let z = z0;
  const [cx, cy] = hole.pin, cup = e.cup;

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
      x += ball.vx; y += ball.vy; z += ball.vz;
      if (!top && ball.vz <= 0) { top = true; midX = x; midY = y; }
      const s = lieAt(hole, x, y), ground = heightAt(hole, idiv(x, M), idiv(y, M)) * M;
      if (s === LOST) { if (onTick) onTick(x, y, Math.max(z, ground), 0); penalty = true; break; }
      if (!penal(hole, s)) { lastX = x; lastY = y; }
      const tree = treeAt(hole, idiv(x, M), idiv(y, M), z - ground, under, F);
      if (tree >= 0) { under.push(tree); glance(ball, hole.trees[tree], idiv(x, M), idiv(y, M), z - ground, F); if (onTick) onTick(x, y, z, 2); continue; }
      if (z > ground) { if (onTick) onTick(x, y, z, 0); continue; }
      z = ground;
      if (landX === null) { landX = x; landY = y; }
      if (onTick) onTick(x, y, z, 1);
      if (penal(hole, s)) { penalty = true; break; }
      const px = idiv(x - cx, M), py = idiv(y - cy, M);
      if (s === GREEN && px * px + py * py <= cup.r * cup.r && isqrt(ball.vx * ball.vx + ball.vy * ball.vy) <= cup.dunk) {
        holed = true; x = cx; y = cy; if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 3); break;
      }
      if (bounce(hole, ball, x, y, hole.lies[s], F) < F.rollAt) { air = false; vx = ball.vx; vy = ball.vy; }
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
    const [ax, ay] = tilt(hole, x, y);
    vx += ax; vy += ay;
    const speed = isqrt(vx * vx + vy * vy);
    const px = idiv(x - cx, M), py = idiv(y - cy, M);
    if (speed <= lie.decel) {
      if (s === GREEN && px * px + py * py <= cup.r * cup.r) holed = true;
      break;
    }
    const over = s === GREEN && Math.abs(px) < 3000 && Math.abs(py) < 3000 && cupHit(px, py, idiv(vx, M), idiv(vy, M), cup.r);
    if (over && !lipped) {
      if (speed <= cup.speed) { holed = true; x = cx; y = cy; if (onTick) onTick(x, y, heightAt(hole, idiv(x, M), idiv(y, M)) * M, 3); break; }
      vx = idiv(vx * cup.lip, 1000); vy = idiv(vy * cup.lip, 1000);
    }
    lipped = over;
    const keep = Math.max(0, speed - lie.decel - idiv(speed * (lie.drag || 0), 1000));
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
  const lie = holed ? GREEN : lieAt(hole, x, y);
  const shot = { club, aim, power, spin, height, start: [sx, sy], mid: [midX, midY], land: [landX, landY], rest: [restX, restY], penalty, holed };
  const over = holed || strokes >= e.maxStrokes;
  return { x, y, lie, strokes, holed, over, shots: [...st.shots, shot] };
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
