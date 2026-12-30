// Port of golf/model.py and golf/handicap.py. Same rules, same numbers: see app/tests/model.test.mjs.

// A hole with no score on a finished round counts as this many strokes, so one forgotten or picked-up
// hole no longer keeps a whole card off the boards. Keep in step with NO_SCORE in golf/model.py.
export const NO_SCORE = 10;

export function roundHalfUp(x) {
  // 0.5 rounds up; the epsilon absorbs binary floating point (22.6*122/113-2.9 = 21.4999...).
  return Math.floor(x + 0.5 + 1e-9);
}

export function courseHandicap(index, cr, slope, par, n) {
  // WHS. A 9-hole round uses half the index, not rounded first (that is how the club tables are built).
  if (n === 9) index = index / 2;
  else if (n !== 18) throw new Error(`course handicap knows 9 and 18 hole rounds, not ${n}`);
  return roundHalfUp(index * slope / 113 + (cr - par));
}

export function playingHandicap(ch, allowance = 100) {
  return allowance === 100 ? ch : roundHalfUp(ch * allowance / 100);
}

export function siRanks(si) {
  const order = si.map((v, h) => h).sort((a, b) => si[a] - si[b]);
  const ranks = new Array(si.length);
  order.forEach((h, r) => { ranks[h] = r + 1; });
  return ranks;
}

export function strokesPerHole(ch, si) {
  const n = si.length, ranks = siRanks(si);
  if (ch >= 0) {
    const base = Math.floor(ch / n), extra = ch % n;
    return ranks.map(r => base + (r <= extra ? 1 : 0));
  }
  const base = Math.floor(-ch / n), extra = (-ch) % n;
  return ranks.map(r => -(base + (r > n - extra ? 1 : 0)));
}

export function stableford(score, par, strokes) {
  return Math.max(0, 2 - (score - strokes - par));
}

export function ranks(values, lowerIsBetter = true) {
  return values.map(v => 1 + values.filter(w => lowerIsBetter ? w < v : w > v).length);
}

export function countbackSegments(n) {
  return n === 18 ? [9, 6, 3] : [6, 3];
}

export function outcome(delta) {
  return delta < 0 ? 0 : delta === 0 ? 1 : delta === 1 ? 2 : 3;
}

function mean(xs) {
  xs = xs.filter(x => x !== null && x !== undefined);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

const sum = xs => xs.reduce((a, b) => a + b, 0);

export function cmpTuple(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function fileSlug(name) {
  // File-name safe ASCII: Örjan Åström -> Orjan_Astrom, "van 't Hag" -> van_t_Hag
  const ascii = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\x00-\x7F]/g, "");
  return ascii.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "player";
}

/** Validates a course as build.py emits it and returns it with derived fields. */
export function prepareCourse(c) {
  if (c.unlisted) c = unlistedCourse(c);
  const n = c.par.length;
  const first = c.first_hole || 1;
  const tees = {};
  for (const [tee, t] of Object.entries(c.tees)) {
    const par = t.par || c.par;
    tees[tee] = { ...t, par, par_total: sum(par), rated: Object.keys(t.ratings || {}).length > 0 };
  }
  return { ...c, n, tees, course_par: sum(c.par), labels: c.par.map((_, h) => String(first + h)) };
}

/**
 * A course nobody has a card for carries only the pars typed in while it was played. A par still to come stands
 * in as a 4; the rating is neutral (course rating = par, slope 113), so the course handicap is the index itself;
 * and the stroke index is the hole order. Gross and net are exact; a Stableford total is too, unless a hole
 * scored nothing, because only that clip depends on where the strokes fall.
 */
export function unlistedCourse(c) {
  const par = c.par.map(p => p || 4);
  const rating = { cr: sum(par), slope: 113 };
  return { ...c, par, stroke_index: par.map((_, h) => h + 1), tees: { [UNLISTED_TEE]: { ratings: { m: rating, f: rating } } } };
}
export const UNLISTED_TEE = "any";

/** The holes of an unlisted course still waiting for their par, 0-based; none on a course with a card. */
export const holesWithoutPar = c => !c || !c.unlisted ? [] : c.par.map((p, h) => p ? null : h).filter(h => h !== null);

/**
 * The checks golf/model.py makes when it reads a course file, which nothing used to apply to a course typed
 * or scanned on a phone: those reach every other phone through the courses table without passing the desktop
 * kit at all. Throws an Error a person can act on. Takes a course in build.py's shape, before prepareCourse.
 */
export function validateCourse(c) {
  const name = c.name || c.slug || "course";
  const par = c.par, si = c.stroke_index;
  if (!Array.isArray(par) || !par.length || !Array.isArray(si) || !si.length) throw new Error(`${name}: needs par and stroke_index lists`);
  const n = par.length;
  if (n !== 9 && n !== 18) throw new Error(`${name}: ${n} holes, the handicap maths only knows 9 and 18 hole rounds`);
  if (par.some(p => !(p >= 3 && p <= 6))) throw new Error(`${name}: par needs a number between 3 and 6 for every hole`);
  if (si.length !== n) throw new Error(`${name}: par has ${n} holes but stroke_index has ${si.length}`);
  if (new Set(si).size !== n) throw new Error(`${name}: stroke_index has duplicates, every hole needs its own index`);
  if (!c.tees || !Object.keys(c.tees).length) throw new Error(`${name}: needs at least one tee with a course rating and slope`);
  for (const [tee, t] of Object.entries(c.tees)) {
    const tp = Array.isArray(t.par) ? t.par : par;
    if (tp.length !== n) throw new Error(`${name}: tee ${tee} par list has ${tp.length} holes for ${n}`);
    const parTotal = sum(tp);
    for (const [g, r] of Object.entries(t.ratings || {})) {
      if (!(r.cr > 0) || !(r.slope >= 55 && r.slope <= 155)) throw new Error(`${name}: tee ${tee} ${g === "f" ? "women's" : "men's"} rating needs a course rating and a slope between 55 and 155`);
      if (Math.abs(r.cr - parTotal) > 10) throw new Error(`${name}: tee ${tee} course rating ${r.cr} does not fit par ${parTotal} (an 18-hole rating on a 9-hole course?)`);
    }
    if (t.metres && t.metres.length !== n) throw new Error(`${name}: tee ${tee} has ${t.metres.length} lengths for ${n} holes`);
  }
  if ((c.nines || []).length && c.nines.length * 9 !== n) throw new Error(`${name}: nines lists ${c.nines.length} loops for ${n} holes`);
  return c;
}

// ---------------------------------------------------------------- clubs: a course is one way of walking a club
/**
 * A club draft -- what the "add a course" wizard has after the course database answered and the card was
 * photographed -- turned into one course per way of walking it: each nine on its own and, where the club has
 * two or more, every ordered pair. The rules are the ones courses/source/build_courses.py applies on the PC,
 * so a club added on a phone is put together the same way as one shipped with the kit:
 *   - the club's own numbers win wherever it publishes them, and a pair reversed is the same 18 holes;
 *   - otherwise an 18-hole rating is its two nines added with their slopes averaged, and its stroke index is
 *     the nines' difficulty order interleaved, odd numbers out and even back.
 * Every course says in `provenance` which of its numbers were published and which were worked out here.
 *
 * `club` is { name, slug, where, tees: [tee], loops: [{ key, name, short, family, alone, paired, par, rank,
 * stroke_index, metres: {tee: []}, ratings: {tee: {m|f: [cr, slope]}} }], layouts: [{ nines, slug, name,
 * stroke_index, ratings }] }.
 */
export function coursesFromClub(club) {
  const loops = club.loops || [];
  const nines = loops.filter(l => l.par.length === 9).map(l => l.key);
  const composes = nines.length >= 2;
  const keys = loops.map(l => [l.key]).concat(composes ? nines.flatMap(a => nines.filter(b => b !== a).map(b => [a, b])) : []);
  return keys.map(k => courseFromClub(club, k, composes));
}

const loopOf = (club, key) => (club.loops || []).find(l => l.key === key);
const layoutOf = (club, keys) => (club.layouts || []).find(l => String(l.nines) === String(keys));
const round1 = x => Math.round(x * 10) / 10;

/** The club's own ratings for these holes, and whether they are printed under the reverse order. */
function publishedRatings(club, keys) {
  const here = layoutOf(club, keys), back = layoutOf(club, [...keys].reverse());
  if (here && here.ratings) return { ratings: here.ratings, reversed: false };
  if (back && back.ratings) return { ratings: back.ratings, reversed: true };
  return null;
}

/** A nine the club does not rate on its own: its 18-hole tables minus the other nine, averaged. */
function nineRating(club, key) {
  const out = {};
  for (const tee of club.tees || []) {
    for (const g of ["m", "f"]) {
      const crs = [], srs = [];
      for (const other of (club.loops || []).map(l => l.key)) {
        if (other === key) continue;
        const base = ((loopOf(club, other).ratings || {})[tee] || {})[g];
        const pub = publishedRatings(club, [key, other]);
        const got = pub && (pub.ratings[tee] || {})[g];
        if (base && got) { crs.push(got[0] - base[0]); srs.push(2 * got[1] - base[1]); }
      }
      if (crs.length) (out[tee] = out[tee] || {})[g] = [round1(mean(crs)), Math.round(mean(srs))];
    }
  }
  return out;
}

/** { ratings by tee and gender, published: did the club give these?, reversed: from the other order? } */
function ratingsFor(club, keys) {
  if (keys.length === 1) {
    const lp = loopOf(club, keys[0]);
    if (lp.ratings && Object.keys(lp.ratings).length) return { ratings: lp.ratings, published: true, reversed: false };
    return { ratings: nineRating(club, keys[0]), published: false, reversed: false };
  }
  const pub = publishedRatings(club, keys);
  if (pub) return { ratings: pub.ratings, published: true, reversed: pub.reversed };
  const [a, b] = keys.map(k => ratingsFor(club, [k]).ratings);
  const out = {};
  for (const tee of club.tees || []) {
    for (const g of ["m", "f"]) {
      const x = (a[tee] || {})[g], y = (b[tee] || {})[g];
      if (x && y) (out[tee] = out[tee] || {})[g] = [round1(x[0] + y[0]), Math.round((x[1] + y[1]) / 2)];
    }
  }
  return { ratings: out, published: false, reversed: false };
}

/** { stroke index, published }. The order matters, so the reverse pair is no help here. */
function siFor(club, keys) {
  if (keys.length === 1) {
    const lp = loopOf(club, keys[0]);
    if (lp.stroke_index) return { si: lp.stroke_index, published: true };
    if (!lp.rank) throw new Error(`${lp.name || lp.key}: needs a stroke index, or the order its holes rank in`);
    return { si: lp.rank.map(r => 2 * r - 1), published: false };
  }
  const lay = layoutOf(club, keys);
  if (lay && lay.stroke_index) return { si: lay.stroke_index, published: true };
  const [a, b] = keys.map(k => loopOf(club, k));
  if (!a.rank || !b.rank) throw new Error(`${a.name} then ${b.name}: needs a stroke index on both nines`);
  return { si: a.rank.map(r => 2 * r - 1).concat(b.rank.map(r => 2 * r)), published: false };
}

function slugAndName(club, keys, composes) {
  const lay = layoutOf(club, keys);
  if (lay && lay.slug !== undefined && lay.slug !== null) return [lay.slug, lay.name];
  const lps = keys.map(k => loopOf(club, k));
  if (keys.length === 1) {
    const only = lps[0];
    const alone = only.alone === undefined ? only.key : only.alone;
    // Only a loop that is itself a nine is "…, 9 holes": a club can have two nines and a separate 18.
    return [alone, composes && only.par.length === 9 ? `${only.name}, 9 holes` : only.name];
  }
  const [a, b] = lps;
  const slug = `${a.paired || a.key}-${b.paired || b.key}`;
  if (a.family && a.family === b.family) return [slug, `${a.family} ${a.short} & ${b.short}`];
  return [slug, `${a.name} & ${b.name}`];
}

function courseFromClub(club, keys, composes) {
  const lps = keys.map(k => loopOf(club, k));
  const [tail, loopName] = slugAndName(club, keys, composes);
  const slug = [club.slug, tail].filter(Boolean).join("-");
  const par = lps.flatMap(l => l.par);
  const { ratings, published } = ratingsFor(club, keys);
  const { si, published: carded } = siFor(club, keys);
  const tees = {};
  for (const tee of club.tees || []) {
    const r = ratings[tee] || {};
    const metres = lps.flatMap(l => (l.metres || {})[tee] || []);
    const out = { ratings: {}, par, metres: metres.length === par.length ? metres : null };
    if (r.m) out.ratings.m = { cr: r.m[0], slope: r.m[1] };
    if (r.f) out.ratings.f = { cr: r.f[0], slope: r.f[1] };
    if (out.ratings.m || out.ratings.f || out.metres) tees[tee] = out;
  }
  const notes = [];
  if (!published) notes.push("ratings derived from the club's 18-hole tables, not published for this loop");
  if (!carded) notes.push("stroke index derived, no club card for this order");
  return {
    slug, name: club.name, loop: loopName, par, stroke_index: si, first_hole: 1,
    n: par.length, course_par: sum(par), tees,
    nines: composes ? keys.map(k => [club.slug, slugAndName(club, [k], composes)[0]].filter(Boolean).join("-")) : [],
    where: club.where || null,
    provenance: { ratings: published ? "published" : "derived", stroke_index: carded ? "published" : "derived" },
    source: club.source || "phone", notes,
  };
}

/** Course handicap, playing handicap and strokes per hole for one entry, before any score is in. Throws on bad input. */
export function handicapFor(courseIn, seat, defaultTee, allowance = 100) {
  const course = prepareCourse(courseIn);
  const entry = withTeamHandicap(course, seat, defaultTee);
  const tee = entry.tee || defaultTee;
  const t = course.tees[tee];
  if (!t) throw new Error(`tee '${tee}' is not on the course`);
  // as compute: a course handicap from the club table is all it needs; without one, no index is no handicap, never scratch
  const override = entry.courseHandicap !== null && entry.courseHandicap !== undefined && entry.courseHandicap !== "";
  const noIndex = entry.role === "team" || entry.hi === null || entry.hi === undefined || entry.hi === "";
  if (noIndex && !override) throw new Error(entry.role === "team" ? "no team handicap until every player has a handicap index" : "needs a handicap index");
  const hi = noIndex ? null : Number(entry.hi);
  if (!noIndex && !(hi >= -10 && hi <= 54)) throw new Error(`handicap index ${entry.hi} is outside the WHS range (+10 to 54)`);
  const gender = String(entry.gender || "m")[0];
  let ch;
  if (override) ch = Math.trunc(Number(entry.courseHandicap));
  else if (t.ratings && t.ratings[gender]) ch = courseHandicap(hi, t.ratings[gender].cr, t.ratings[gender].slope, t.par_total, course.n);
  else throw new Error(`the ${tee} tees have no ${gender === "f" ? "women's" : "men's"} rating on this course; pick another tee or set a course handicap`);
  const ph = playingHandicap(ch, Number(allowance) || 100);
  return { ch, ph, strokes: strokesPerHole(ph, course.stroke_index), par: t.par, tee };
}

/**
 * A scramble team's course handicap from its members' (`memberSeats`: hi, tee, gender, courseHandicap) as they
 * stand now, with the WHS team weights; null while one of them gives none.
 */
export function teamCourseHandicap(courseIn, memberSeats, defaultTee) {
  if (!Array.isArray(memberSeats) || !memberSeats.length) return null;
  try { return teamHandicap(memberSeats.map(m => handicapFor(courseIn, { ...m, role: "member" }, defaultTee).ch)); } catch (e) { return null; }
}

// an index changed since the team was drawn (the server placing an account, another phone) still counts:
// the course handicap on the team's seat only stands in while its members cannot give one
const withTeamHandicap = (course, p, defaultTee) => {
  if (p.role !== "team") return p;
  const ch = teamCourseHandicap(course, p.memberSeats, defaultTee);
  return ch === null ? p : { ...p, courseHandicap: ch };
};

/** What handicapFor gives a match player: the tee's par and not a shot anywhere. */
export function scratchFor(courseIn, entry, defaultTee) {
  const course = prepareCourse(courseIn);
  const tee = entry.tee || defaultTee;
  const t = course.tees[tee];
  if (!t) throw new Error(`tee '${tee}' is not on the course`);
  return { ch: 0, ph: 0, strokes: new Array(course.n).fill(0), par: t.par, tee };
}

/** The strokes a hole counts: a pick-up (0) counts NO_SCORE, and penalties land on top either way. */
export const holeStrokes = (v, pen = 0) => (v || NO_SCORE) + pen;

function totalsOf(sc, par, strokes, nr) {
  const nets = sc.map((s, h) => s === null ? null : s - strokes[h]);
  const hpts = sc.map((s, h) => s === null ? 0 : stableford(s, par[h], strokes[h]));
  const deltas = sc.map((s, h) => s === null ? null : s - par[h]);
  return { scores: sc, deltas, nets, hpts, pts: sum(hpts), gross: nr ? null : sum(sc), topar: nr ? null : sum(sc) - sum(par),
    net: nr ? null : sum(nets), counts: [0, 1, 2, 3].map(k => deltas.filter(d => d !== null && outcome(d) === k).length) };
}

/** What a hole with no score counts under a society's pickup rule, as a card says it; null when it counts NO_SCORE. */
export const pickupNote = M => M.pickup === "flight" ? "net double bogey, or 1 more than the worst score on the card if that is higher" : null;

// A society's pickup rule (round.pickup "flight", Golf Goons Rule M2.3): penalties still land on top.
function pickupsOnFlight(players, n) {
  for (let h = 0; h < n; h++) {
    const worst = Math.max(...players.filter(p => !p.filled[h] && p.scores[h] !== null).map(p => p.scores[h]));
    for (const p of players.filter(p => p.filled[h])) p.scores[h] = Math.max(p.par[h] + 2 + p.strokes[h], worst + 1) + p.penalty[h];
  }
  for (const p of players) if (p.filled.some(Boolean)) Object.assign(p, totalsOf(p.scores, p.par, p.strokes, p.nr));
}

/** The penalty strokes on each of `n` holes, from a card's penalties ({hole: 1-based, strokes}). */
export function penaltyStrokes(penalties, n) {
  const pen = new Array(n).fill(0);
  for (const x of penalties || []) { const h = Number(x.hole) - 1; if (h in pen) pen[h] += Number(x.strokes) || 0; }
  return pen;
}

/**
 * A card part-way through, over the holes that have a score, counted the way compute counts the finished card.
 * `par` and `shots` are per hole, as handicapFor gives them.
 */
export function soFar(scores, penalties, par, shots) {
  const pen = penaltyStrokes(penalties, scores.length);
  const t = { holes: 0, gross: 0, par: 0, shots: 0, pts: 0 };
  scores.forEach((v, h) => {
    if (v === null || v === undefined || v === "") return;
    const s = holeStrokes(Number(v), pen[h]);
    t.holes++; t.gross += s; t.par += par[h]; t.shots += shots[h]; t.pts += stableford(s, par[h], shots[h]);
  });
  return t;
}

/**
 * The gross and Stableford boards over a set of players on one course, countback and all, with the
 * places written onto the players. Shared by a round and by a league card of several rounds.
 */
function boards(players, n, segments) {
  const back = [...Array(n).keys()].reverse();
  const keyGross = p => [p.gross, ...segments.map(k => sum(p.scores.slice(n - k))), ...back.map(h => p.scores[h])];
  const keyPts = p => [-p.pts, ...segments.map(k => -sum(p.hpts.slice(n - k))), ...back.map(h => -p.hpts[h])];
  const finished = players.filter(p => !p.nr).sort((a, b) => cmpTuple(keyGross(a), keyGross(b)));
  const noReturn = players.filter(p => p.nr).sort((a, b) => cmpTuple([-a.holes_played, -a.pts], [-b.holes_played, -b.pts]));
  const stbl = [...players].sort((a, b) => cmpTuple(keyPts(a), keyPts(b)));
  // positions run 1, 2, 3 in board order: equal scores are separated by the countback, and golfers level on the
  // whole of it (the same card, hole for hole) share a place and are `tied`
  players.forEach(p => { p.gtied = p.stied = false; p.gcb = p.scb = null; });
  placeDown(finished, keyGross, "gplace", "gtied");
  noReturn.forEach(p => { p.gplace = null; });
  placeDown(stbl, keyPts, "splace", "stied");
  return { gross_board: [...finished, ...noReturn], stbl_board: stbl };
}

/**
 * Computes a round. `course` is a DATA.courses entry, `round` is
 * { name, date, defaultTee, allowance, final, entries: [{ name, hi, tee, gender, courseHandicap, scores, penalties }] }.
 * On a final round (the default, and what Python always does) a hole with no score counts NO_SCORE strokes.
 * While one is still being scored (`final: false`) a card with holes left is listed in M.unfinished and left
 * off the boards instead, so the live view stays honest. Throws an Error with a readable message on bad input.
 */
export function compute(courseIn, round) {
  const course = prepareCourse(courseIn);
  const n = course.n, si = course.stroke_index;
  const defaultTee = round.defaultTee || Object.keys(course.tees)[0];
  if (!course.tees[defaultTee]) throw new Error(`default tee '${defaultTee}' is not on the course`);
  const allowance = Number(round.allowance ?? 100);
  if (!(allowance >= 10 && allowance <= 100)) throw new Error("allowance must be between 10 and 100 percent");
  const format = round.format || "stableford", scratch = isMatchFormat(format);
  const M = {
    name: String(round.name || "Round"), date: round.date || null, format, course, defaultTee, allowance, n, si,
    labels: course.labels, par: course.tees[defaultTee].par, course_par: course.tees[defaultTee].par_total,
    segments: countbackSegments(n), unfinished: [], pickup: round.pickup === "flight" ? "flight" : null,
  };
  const entries = round.entries || [];
  const teesUsed = new Set(entries.map(p => p.tee || defaultTee));
  const teeLine = teesUsed.size <= 1 ? defaultTee : "mixed tees";
  M.sub = [course.name, course.loop, String(course.loop || "").endsWith(`, ${n} holes`) ? "" : `${n} holes`, course.unlisted ? "" : teeLine, `par ${M.course_par}`].filter(Boolean).join(", ");

  const players = [];
  const seen = new Set();
  for (const seat of entries) {
    const p = scratch ? seat : withTeamHandicap(course, seat, defaultTee);
    const name = String(p.name || "").trim();
    if (!name) continue;
    // a seat is who a player is, not their name: two Jans on one card are two players
    const key = p.id !== undefined && p.id !== null ? `id:${p.id}` : `name:${name}`;
    if (seen.has(key)) throw new Error(`'${name}' is on the card twice`);
    seen.add(key);
    // a seat the card cannot score says which seat it is, so a board can leave that one golfer out (computeLeaving)
    const fail = (message, noHandicap = false) => Object.assign(new Error(message), { entry: seat, entryId: seat.id ?? null, noHandicap });
    let scores = p.scores;
    const fromHole = Number(p.fromHole || 1) || 1;
    if (!(fromHole >= 1 && fromHole <= n)) throw fail(`${name}: from hole must be between 1 and ${n}`);
    const start = Number.isInteger(p.startHole) && p.startHole >= 0 && p.startHole < n ? p.startHole : 0;
    const skipped = [...Array(n).keys()].map(h => missedHole(h, n, fromHole, start));  // joined late: these holes were not played at all
    const empty = s => s === null || s === undefined || s === "";
    scores = !scores || scores.length !== n ? null : scores.map((s, h) => skipped[h] || empty(s) ? null : Number(s));
    const missing = scores ? scores.some((s, h) => !skipped[h] && s === null) : true;
    // A card with nothing on it at all is someone who did not play, not someone missing a hole.
    if (!scores || scores.every(s => s === null) || (missing && round.final === false)) {
      M.unfinished.push(name);
      continue;
    }
    if (scores.some(s => s !== null && !Number.isInteger(s))) throw fail(`${name}: scores must be whole numbers`);
    if (scores.some(s => s !== null && (s < 0 || s > 30))) throw fail(`${name}: a hole score outside 0 to 30 looks like a typo`);
    const tee = p.tee || defaultTee;
    const t = course.tees[tee];
    if (!t) throw fail(`${name}: tee '${tee}' is not on the course`);
    const par = t.par;
    const gender = String(p.gender || "m").toLowerCase()[0];
    if (gender !== "m" && gender !== "f") throw fail(`${name}: gender must be m or f`);
    // match play is played off the strokes taken: nobody gets a shot, so nobody needs an index
    let hi = null, ch = 0, override = false;
    if (!scratch) {
      // a course handicap from the club table is all the scoring needs; without one, the index is
      override = p.courseHandicap !== null && p.courseHandicap !== undefined && p.courseHandicap !== "";
      // a scramble team's handicap is its course handicap, made from its players' (withTeamHandicap), never an index of its own
      const noIndex = p.role === "team" || p.hi === null || p.hi === undefined || p.hi === "";
      if (noIndex && !override) throw fail(p.role === "team" ? `${name}: no team handicap until every player has a handicap index` : `${name}: needs a handicap index`, p.role !== "team");
      hi = noIndex ? null : Number(p.hi);
      if (!noIndex && !(hi >= -10 && hi <= 54)) throw fail(`${name}: handicap index ${hi} is outside the WHS range (+10 to 54)`);
      if (override) ch = Math.trunc(Number(p.courseHandicap));
      else if (t.ratings && t.ratings[gender]) ch = courseHandicap(hi, t.ratings[gender].cr, t.ratings[gender].slope, t.par_total, n);
      else throw fail(`${name} plays the ${tee} tees, which have no ${gender === "f" ? "women's" : "men's"} rating; ` +
                      `pick another tee or give ${name} a course handicap from the club table`, true);
    }
    const ph = scratch ? 0 : playingHandicap(ch, allowance);
    const pen = new Array(n).fill(0);
    const pens = [];
    for (const x of p.penalties || []) {
      const h = Number(x.hole), k = Number(x.strokes);
      // a hole the card doesn't have counts nothing, as penaltyStrokes treats it on the pad
      if (!(h >= 1 && h <= n)) continue;
      if (!(k >= 1)) throw fail(`${name}: penalty on hole ${h} with ${k} strokes is not possible`);
      pen[h - 1] += k;
      pens.push({ hole: h, label: course.labels[h - 1], strokes: k, reason: String(x.reason || "") });
    }
    const picked = scores.map(s => s === 0);
    // Nothing entered, or picked up: the hole counts NO_SCORE strokes, plus any penalty, like every other hole.
    const filled = scores.map((s, h) => !skipped[h] && (s === null || s === 0));
    const sc = scores.map((s, h) => skipped[h] ? null : holeStrokes(s, pen[h]));
    const strokes = strokesPerHole(ph, si);
    const nr = skipped.some(Boolean);  // only a late start leaves a card without a gross now
    const played = sc.filter(x => x !== null).length;
    // The extras hang off the strokes actually played, which is the raw score: a hole picked up or never
    // entered was not holed out, and the penalty strokes added on top of a card were never struck at all.
    const rawStats = Array.isArray(p.stats) ? p.stats : [];
    const holeStats = sc.map((_, h) => holeStat(rawStats[h], { strokes: skipped[h] || filled[h] ? null : scores[h], par: par[h] }));
    players.push({
      name, hi, ch, ph, ch_override: override, tee, par, gender, id: p.id ?? null, from_hole: fromHole, skipped, group: p.group || 1,
      start_hole: start,  // the hole they teed off on, 0-based in card order
      raw_scores: scores, penalty: pen, penalties: pens, penalty_total: sum(pen), picked, filled, nr,
      holes_played: played, strokes, stats: holeStats, statline: statSummary(holeStats),
      ...totalsOf(sc, par, strokes, nr),
    });
  }
  if (M.pickup) pickupsOnFlight(players, n);
  M.players = players;
  M.field = players.length;
  M.stats_on = players.some(p => p.statline.any);   // nothing about the extras is drawn when nobody kept any

  for (let h = 0; h < n; h++) {
    const col = players.map(p => p.scores[h]);
    players.forEach((p, i) => {
      const others = col.filter((v, j) => j !== i && v !== null);
      const own = col[i];
      p.vsrest = p.vsrest || new Array(n).fill(null);
      p.rank = p.rank || new Array(n).fill(null);
      p.vsrest[h] = own === null ? null : (others.length ? own - sum(others) / others.length : 0);
      p.rank[h] = own === null ? null : 1 + others.filter(v => v < own).length;
    });
  }

  Object.assign(M, boards(players, n, M.segments));

  const dt = course.tees[defaultTee];
  const metres = dt.metres;
  const holes = [];
  for (let h = 0; h < n; h++) {
    const col = players.map(p => p.scores[h]).filter(v => v !== null);
    const avg = mean(col);
    const vspar = mean(players.map(p => p.deltas[h]));
    holes.push({
      hole: h + 1, label: course.labels[h], par: dt.par[h], si: si[h], metres: metres ? metres[h] : null, n: col.length,
      avg: avg !== null ? avg : dt.par[h], vspar: vspar !== null ? vspar : 0,
      counts: [0, 1, 2, 3].map(k => players.filter(p => p.deltas[h] !== null && outcome(p.deltas[h]) === k).length),
      avg_pts: mean(players.map(p => p.hpts[h])) || 0,
    });
  }
  ranks(holes.map(h => Math.round(h.vspar * 1e6) / 1e6), false).forEach((d, i) => { holes[i].difficulty = d; });
  M.holes = holes;
  // a match card is read as the match; its strokes and points are not a round of golf anyone played for
  M.matches = [];
  if (scratch) try { M.matches = matchesOf(courseIn, round); } catch (e) { M.matches = []; }
  M.match = M.matches.length === 1 ? M.matches[0] : null;
  return M;
}

// ---------------------------------------------------------------- round formats
// every way a card can be scored; a new card picks one of the kinds, and strokes or points under the round's Options.
// Stroke play and Stableford are one card; a society's stroke day keeps "stroke" so its board ranks on strokes taken.
export const FORMATS_ROUND = [
  { key: "stableford", label: "Stableford / stroke play", blurb: "points, net and gross on one card" },
  { key: "stroke", label: "Stroke play", blurb: "ranked on strokes taken" },
  { key: "match", label: "Match play", blurb: "hole by hole, fewest strokes, no handicap" },
  { key: "matchpts", label: "Match play on points", blurb: "hole by hole, most Stableford points, no handicap" },
  { key: "scramble", label: "Scramble", blurb: "teams, one ball, net strokes" },
  { key: "scramblepts", label: "Scramble on points", blurb: "teams, one ball, Stableford points" },
  { key: "scramblematch", label: "Scramble match", blurb: "two teams, one ball each, hole by hole" },
  { key: "scramblematchpts", label: "Scramble match on points", blurb: "two teams, one ball each, hole by hole on points" },
  { key: "groupmatch", label: "Match play in groups", blurb: "everyone against everyone in their group, net" },
];
// a group is how the ball is played; a group with no kinds yet is not offered
export const PLAY_GROUPS = [
  { key: "individual", label: "Individual", blurb: "everyone plays their own ball", kinds: [
    { key: "stableford", label: "Stableford / stroke play", blurb: "points, net and gross on one card" },
    { key: "match", label: "Match play", blurb: "hole by hole, one or two a side, no handicap" }] },
  { key: "team", label: "Team", blurb: "one ball a team", kinds: [
    { key: "scramble", label: "Scramble", blurb: "every team for itself, play the best ball" },
    { key: "scramblematch", label: "Scramble match", blurb: "two teams, hole by hole, no handicap" }] },
  // behind the sheet's fifth tile, on a sheet of its own: this list can grow without crowding the four above it
  { key: "more", label: "More ways to play", blurb: "games and every other format", kinds: [
    { key: "groupmatch", label: "Match play in groups", blurb: "everyone against everyone in their group, net" }] },
];
export const PLAY_KINDS = PLAY_GROUPS.flatMap(g => g.kinds);
export const kindOf = f => {
  const k = String(f || "stableford");
  return k.startsWith("scramblematch") ? "scramblematch" : k.startsWith("scramble") ? "scramble" : k === "groupmatch" ? "groupmatch" : k.startsWith("match") ? "match" : "stableford";
};
export const isMatchFormat = f => f === "match" || f === "matchpts" || f === "scramblematch" || f === "scramblematchpts";
export const isTeamFormat = f => String(f || "").startsWith("scramble");
/** Whether a card is settled on Stableford points rather than strokes. */
export const onPoints = f => f === "stableford" || String(f || "").endsWith("pts");

// WHS scramble allowances in whole percent, lowest course handicap first
const TEAM_WEIGHTS = { 1: [100], 2: [35, 15], 3: [30, 20, 10], 4: [25, 20, 15, 10] };

export function teamHandicap(courseHandicaps) {
  const chs = courseHandicaps.map(Number).sort((a, b) => a - b);
  // the WHS table stops at four: a bigger team uses the four-player weights on its lowest four, the rest count 0
  const w = TEAM_WEIGHTS[Math.min(chs.length, 4)] || [];
  return roundHalfUp(w.reduce((t, k, i) => t + k * chs[i], 0) / 100);
}

/**
 * The match as it was played: side against side, each hole to the fewest strokes taken ("match") or the most
 * Stableford points against par ("matchpts"). Nobody gets a shot, unless `round.net` (a society site's Major, Golf Goons
 * Rules M1.2, M2.4): then each player takes their own playing handicap's strokes off each hole by stroke index, never
 * the difference between the two. A fourball side counts its better ball.
 */
export function matchPlay(courseIn, round) {
  const course = prepareCourse(courseIn);
  const n = course.n;
  const points = onPoints(round.format);
  const defaultTee = round.defaultTee || Object.keys(course.tees)[0];
  const entries = (round.entries || []).filter(e => String(e.name || "").trim());
  const A = entries.filter(e => e.side === "A"), B = entries.filter(e => e.side === "B");
  if (A.length + B.length !== entries.length) throw new Error("everyone in a match plays for side A or side B");
  const teams = entries.some(e => e.role === "team");
  if (teams && (A.length !== 1 || B.length !== 1)) throw new Error(`a scramble match is one team against another, not ${A.length} against ${B.length}`);
  if (!(A.length === 1 || A.length === 2) || B.length !== A.length) {
    throw new Error(`match play is one against one or two against two, not ${A.length} against ${B.length}`);
  }
  const kind = teams ? "scramble" : A.length === 1 ? "singles" : "fourball";
  const blank = v => v === null || v === undefined || v === "";
  const seats = entries.map(e => {
    const name = String(e.name).trim();
    const tee = course.tees[e.tee || defaultTee] || course.tees[defaultTee];
    const from = Number(e.fromHole || 1) || 1;
    const pen = penaltyStrokes(e.penalties, n);
    const raw = Array.isArray(e.scores) ? e.scores : [];
    const start = Number.isInteger(e.startHole) && e.startHole >= 0 && e.startHole < n ? e.startHole : 0;
    const late = h => missedHole(h, n, from, start), picked = h => !blank(raw[h]) && Number(raw[h]) === 0;
    const shots = netShots(course, e, defaultTee, round);
    // out: no ball on the hole. A pick-up on strokes gives the hole away; on points it is a zero, which can still halve
    const out = [...Array(n).keys()].map(h => late(h) || (!points && picked(h)));
    const value = [...Array(n).keys()].map(h => out[h] || blank(raw[h]) ? null
      : points ? -(picked(h) ? 0 : stableford(Number(raw[h]) + pen[h], tee.par[h], shots[h])) : Number(raw[h]) + pen[h] - shots[h]);
    // the golfers behind a seat: a scramble team is its members, so each of them won or lost the match
    const golfers = Array.isArray(e.memberIds) && e.memberIds.length
      ? e.memberIds.map((id, i) => ({ id, name: (e.members || [])[i] || name })) : [{ id: e.id ?? name, name }];
    return { name, id: e.id ?? name, side: e.side, out, value, golfers };
  });
  const sideBest = (k, h) => {
    const mine = seats.filter(s => s.side === k);
    const vs = mine.map(s => s.value[h]).filter(v => v !== null);
    return vs.length ? { v: Math.min(...vs), out: false } : { v: null, out: mine.every(s => s.out[h]) };
  };
  // A and B are each side's score on the hole as it is read: strokes, or points
  const shown = v => v === null ? null : points ? -v : v;
  const holes = [];
  for (let h = 0; h < n; h++) {
    const a = sideBest("A", h), b = sideBest("B", h);
    let winner = null;
    if (a.v !== null && b.v !== null) winner = a.v < b.v ? "A" : b.v < a.v ? "B" : "halved";
    else if (a.out && b.out) winner = "halved";
    else if (a.out && b.v !== null) winner = "B";
    else if (b.out && a.v !== null) winner = "A";
    holes.push({ hole: h + 1, A: shown(a.v), B: shown(b.v), winner, counted: false });
  }
  // a hole still waiting is stepped over, so one forgotten score does not freeze the match; holes after it closes do not count
  let up = 0, thru = 0, closed = false;
  for (const x of holes) {
    if (!x.winner) continue;
    thru++;
    x.counted = true;
    up += x.winner === "A" ? 1 : x.winner === "B" ? -1 : 0;
    if (Math.abs(up) > n - thru) { closed = true; break; }
  }
  const left = n - thru;
  const leader = up > 0 ? "A" : up < 0 ? "B" : null;
  const sides = { A: A.map(e => String(e.name).trim()), B: B.map(e => String(e.name).trim()) };
  const ids = { A: seats.filter(s => s.side === "A").map(s => s.id), B: seats.filter(s => s.side === "B").map(s => s.id) };
  const players = { A: seats.filter(s => s.side === "A").flatMap(s => s.golfers), B: seats.filter(s => s.side === "B").flatMap(s => s.golfers) };
  const squads = { A: (A[0] || {}).squad || 0, B: (B[0] || {}).squad || 0 };
  const label = k => sides[k].join(" & ");
  const margin = Math.abs(up);
  // a scramble team is one seat named after its members ("Anna & Bo"), and a pair wins, not wins
  const wins = k => `${label(k)} ${sides[k].length > 1 || / & /.test(sides[k][0]) ? "win" : "wins"}`;
  const result = !closed && thru < n ? null : !leader ? "Halved" : `${wins(leader)} ${left ? `${margin}&${left}` : `${margin} UP`}`;
  const status = result || (!leader ? (thru ? `All square thru ${thru}` : "All square") : `${label(leader)} ${margin} UP thru ${thru}`);
  return { kind, basis: points ? "points" : "strokes", net: !!round.net, sides, ids, players, squads, holes, up, thru, left, closed, leader, status, result,
    // the score the way a match card reads it: "2 UP", "3&2", "halved"
    margin: !leader ? "halved" : left && result ? `${margin}&${left}` : `${margin} UP` };
}

// the strokes a seat gets on each hole in a net match; one with no handicap plays off scratch rather than leave the match unread
function netShots(course, e, defaultTee, round) {
  if (!round.net) return new Array(course.n).fill(0);
  try { return handicapFor(course, e, defaultTee, round.allowance || 100).strokes; } catch (err) { return new Array(course.n).fill(0); }
}

/** The match a seat played in: its own, or its scramble team's. */
export const matchWith = (matches, seatId) => (matches || []).find(m => m.ids.A.includes(seatId) || m.ids.B.includes(seatId)) || null;
/** Everyone who played a card: a match's golfers, a scramble team's members, never the team itself; one with no handicap too, off M.gross. */
export function golfersOf(MIn) {
  const M = MIn.gross || MIn;
  return M.matches && M.matches.length ? M.matches.flatMap(m => [...m.players.A, ...m.players.B]) : M.players;
}

/**
 * Who a society's table counts: everyone on its cards, or, for a society that chooses, only the golfers in `only`
 * (golfer id -> the date they count from, null for every card; see tableCounting). The ids come back as a list,
 * carrying `only` as `since` for memberSet. The app's tables, its posters and the public board all ask here.
 */
export function tableMembers(results, only = null) {
  const ids = [...new Set(results.flatMap(golfersOf).map(p => p.id).filter(Boolean))];
  return only ? Object.assign(ids.filter(id => only.has(id)), { since: only }) : ids;
}

/**
 * The golfers a society that chooses counts, and from when: its owner and members on automatically (a member's
 * claimed golfer with them), anyone else only once an organiser switched them on. `members` and `table` are
 * league_members and league_table rows as stored; a golfer's date is their table row's, or every card without one.
 */
export function tableCounting(owner, members, table) {
  const rows = new Map(table.filter(t => !t.deleted).map(t => [t.golfer_id, t]));
  const from = id => (rows.get(id) || {}).counts_from || null;
  const out = new Map([...rows.values()].filter(t => t.counts).map(t => [t.golfer_id, t.counts_from || null]));
  for (const m of members.filter(m => !m.deleted)) {
    out.set(m.account_id, from(m.account_id));
    if (m.claim_state === "confirmed" && m.claimed_player) out.set(m.claimed_player, from(m.account_id));
  }
  if (owner) out.set(owner, from(owner));
  return out;
}

export const groupsOf = entries => [...new Set((entries || []).map(e => e.group || 1))].sort((a, b) => a - b);

/** One hole between two sides: 1 to `a`, -1 to `b`, 0 halved. A side that picked up loses it; both picked up halve it. */
function holeBetween(a, b, h) {
  const x = !!(a.out && a.out[h]), y = !!(b.out && b.out[h]);
  if (x || y) return x && y ? 0 : x ? -1 : 1;
  if (a.nets[h] === null || a.nets[h] === undefined || b.nets[h] === null || b.nets[h] === undefined) return 0;
  return Math.sign(b.nets[h] - a.nets[h]);
}

/**
 * Every side in `field` (a player, or a scramble team) against every other over holes [from, to), on net strokes (the Golf
 * Goons' Rules M2.8, M2.9, M2.15, M2.16): a win 1 match point, a halved match ½, a loss 0. `out[h]` is a hole picked up.
 * Holes nobody has played yet are halved, so it reads a match in progress as it stands.
 */
export function matchPoints(field, from = 0, to = 18) {
  const pts = new Map(field.map(p => [p.id, 0]));
  field.forEach((a, i) => field.slice(i + 1).forEach(b => {
    let d = 0;
    for (let h = from; h < to; h++) d += holeBetween(a, b, h);
    pts.set(a.id, pts.get(a.id) + (d > 0 ? 1 : d ? 0 : 0.5));
    pts.set(b.id, pts.get(b.id) + (d < 0 ? 1 : d ? 0 : 0.5));
  }));
  return pts;
}

/**
 * A match play in groups card ranked (Rules M2.8-M2.10): everyone against everyone in their group off their own card, net,
 * the whole card one group when `size` is 0, else each tee group its own. Group 1 first, then match points; level in a
 * group shares a place. A hole not yet entered is halved.
 */
// on a finished card a hole left blank is lost, as one picked up (Rule M2.9, the Worker's sidesOf); while it is played, still to come
export function groupRanking(M, size = 0, done = false) {
  const sides = M.players.map(p => ({ id: p.id ?? p.name, name: p.name, group: size ? p.group : 1,
    nets: p.nets.map((v, h) => p.raw_scores[h] === null ? null : v), out: done ? p.filled : p.picked }));
  const pts = new Map();
  for (const g of new Set(sides.map(s => s.group))) for (const [id, v] of matchPoints(sides.filter(s => s.group === g), 0, M.n)) pts.set(id, v);
  const rows = sides.map(s => ({ id: s.id, name: s.name, group: s.group, pts: pts.get(s.id) })).sort((a, b) => a.group - b.group || b.pts - a.pts);
  rows.forEach((x, i) => { const y = rows[i - 1]; x.place = y && y.group === x.group && y.pts === x.pts ? y.place : i + 1; });
  for (const x of rows) x.tied = rows.filter(y => y.place === x.place).length > 1;
  return rows;
}

/**
 * Rule M2.7: `seeds` (best first) in groups of `size` from the bottom, whoever is left at the top group 1; one left over
 * takes the best seed of the group below (in pairs, joins it). Group 1 first: 10 in fours is 2, 4, 4; 9 is 2, 3, 4.
 * Size 0 is everyone one group.
 */
export function fillFromBottom(seeds, size) {
  const n = seeds.length, r = size ? n % size : 0, full = k => Array(Math.max(0, k / size)).fill(size);
  const sizes = !size || n <= size ? [n] : !r ? full(n) : r > 1 ? [r, ...full(n - r)] : size > 2 ? [2, size - 1, ...full(n - 1 - size)] : [3, ...full(n - 3)];
  let at = 0;
  return sizes.filter(Boolean).map(k => seeds.slice(at, at += k));
}

/** Every match on a card: each group plays its own, side A against side B. A group not set up as a match is left out. */
export function matchesOf(courseIn, round) {
  const gs = groupsOf(round.entries);
  if (gs.length <= 1) return [{ ...matchPlay(courseIn, round), group: gs[0] || 1 }];
  const out = [];
  for (const g of gs) {
    try { out.push({ ...matchPlay(courseIn, { ...round, entries: round.entries.filter(e => (e.group || 1) === g) }), group: g }); } catch (e) { /* not a match yet */ }
  }
  return out;
}

/** An event's teams: a match won is a point for the winner's team, a halved one half each. `live` counts matches still going as they stand. */
export function teamPoints(matches, names) {
  const rows = names.map((name, i) => ({ squad: i + 1, name, pts: 0, live: 0, won: 0, halved: 0, lost: 0 }));
  for (const m of matches) for (const k of ["A", "B"]) {
    const row = rows[(m.squads ? m.squads[k] : 0) - 1];
    if (!row || !m.thru) continue;
    const got = m.leader === k ? 1 : !m.leader ? 0.5 : 0;
    row.live += got;
    if (!m.result) continue;
    row.pts += got;
    row[got === 1 ? "won" : got ? "halved" : "lost"]++;
  }
  return rows.sort((a, b) => b.pts - a.pts || b.live - a.live);
}

/** The fewest groups of at most `size`, as even as they come: ten in fours is 4, 3, 3. */
export function groupSizes(n, size) {
  const k = Math.ceil(n / Math.max(1, size));
  return Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
}

/** Items dealt into k piles down a snake of `key`, so each pile gets a spread: the even way to split a field. */
export function snake(items, k, key) {
  const piles = Array.from({ length: k }, () => []);
  [...items].sort((a, b) => key(a) - key(b)).forEach((x, i) => { const lap = Math.floor(i / k), pos = i % k; piles[lap % 2 ? k - 1 - pos : pos].push(x); });
  return piles;
}

function shuffled(xs, rand) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * A random draw. Stroke play fills groups of up to `size` as evenly as they come. A match is two sides of
 * `perSide` (one or two), one match a group; with event teams (`squadOf`) the two sides of a match are always
 * different teams. Whoever cannot make a full side or find an opponent is `left`, for the organiser to place.
 */
export function drawGroups(ids, { size = 4, perSide = 0, squadOf = null, rand = Math.random } = {}) {
  if (!perSide) {
    const order = shuffled(ids, rand), groups = [];
    let at = 0;
    for (const n of groupSizes(order.length, size)) { groups.push({ players: order.slice(at, at + n) }); at += n; }
    return { groups, left: [] };
  }
  const left = [], units = new Map();
  const pools = new Map();
  for (const id of shuffled(ids, rand)) { const k = squadOf ? squadOf(id) || 0 : 0; if (!pools.has(k)) pools.set(k, []); pools.get(k).push(id); }
  for (const [k, pool] of pools) {
    if (squadOf && !k) { left.push(...pool); continue; }   // in a team event, nobody plays for no team
    const full = pool.length - pool.length % perSide;
    left.push(...pool.slice(full));
    units.set(k, Array.from({ length: full / perSide }, (_, i) => pool.slice(i * perSide, (i + 1) * perSide)));
  }
  const groups = [];
  if (!squadOf) {
    const all = units.get(0) || [];
    for (let i = 0; i + 1 < all.length; i += 2) groups.push({ A: all[i], B: all[i + 1] });
    if (all.length % 2) left.push(...all[all.length - 1]);
    return { groups, left };
  }
  // the two teams with the most sides still waiting meet, until one team is all that is left
  for (;;) {
    const open = [...units.entries()].filter(([, u]) => u.length).sort((a, b) => b[1].length - a[1].length || rand() - 0.5);
    if (open.length < 2) { for (const [, u] of open) for (const x of u) left.push(...x); break; }
    groups.push({ A: open[0][1].pop(), B: open[1][1].pop() });
  }
  return { groups: shuffled(groups, rand), left };
}

const pointsSaid = (n, w = "pt") => `${n} ${w}${n === 1 ? "" : "s"}`;
// the side behind reads its own end of the match: "lost 3&2", "lost 1 DOWN", "2 DOWN thru 6"
const trailing = m => { const down = `${Math.abs(m.up)} DOWN`; return m.result ? `lost ${m.left ? m.margin : down}` : `${down} thru ${m.thru}`; };

export function roundRanking(courseIn, round) {
  const format = round.format || "stableford";
  if (!FORMATS_ROUND.some(f => f.key === format)) throw new Error(`'${format}' is not a round format`);
  if (isMatchFormat(format)) {
    const matches = matchesOf(courseIn, round), many = matches.length > 1;
    const rows = matches.flatMap(m => ["A", "B"].map(k => ({ place: !m.leader || m.leader === k ? 1 : 2, tied: !m.leader, id: many ? `${m.group}${k}` : k, name: m.sides[k].join(" & "),
      main: m.leader && m.leader !== k ? trailing(m) : m.status, sub: many ? `group ${m.group}` : null, group: m.group })).sort((a, b) => a.place - b.place));
    return { format, rows, matches, match: many ? null : matches[0] };
  }
  const M = compute(courseIn, round);
  if (format === "groupmatch") return { format, rows: groupRanking(M, round.size || 0, round.final === true).map(x => ({ ...x, main: pointsSaid(x.pts, "match pt"), sub: round.size ? `group ${x.group}` : null })) };
  const row = (p, place, tied, main, sub) => ({ place, tied: !!tied, id: p.id ?? p.name, name: p.name, main, sub });
  const entryOf = p => (round.entries || []).find(e => p.id !== null ? e.id === p.id : String(e.name || "").trim() === p.name) || {};
  // two members of one name on the card (every erased one is "Removed player") are told apart, (1) and (2) in card order
  const count = new Map(), seen = new Map();
  for (const n of (round.entries || []).flatMap(e => e.members || [])) count.set(n, (count.get(n) || 0) + 1);
  const said = new Map((round.entries || []).map(e => [e, (e.members || []).map(n => count.get(n) < 2 ? n : `${n} (${seen.set(n, (seen.get(n) || 0) + 1).get(n)})`)]));
  const team = p => (said.get(entryOf(p)) || []).join(", ");
  if (format === "stableford" || format === "scramblepts") return { format, rows: M.stbl_board.map(p => row(p, p.splace, p.stied, pointsSaid(p.pts), format === "scramblepts" ? team(p) : null)) };
  const n = M.n;
  const sub = p => format === "scramble" ? team(p) : p.nr ? `${p.holes_played} of ${n} holes` : `gross ${p.gross}`;
  return { format, rows: netBoard(M).map(p => row(p, p.nplace, p.ntied, p.nr ? "NR" : `net ${p.net}`, sub(p))) };
}

/** The players in net order, each with `nplace`: ties split by the gross board's countback on net strokes, no return last. */
export function netBoard(M) {
  const n = M.n, back = [...Array(n).keys()].reverse();
  const keyNet = p => [p.net, ...M.segments.map(k => sum(p.nets.slice(n - k))), ...back.map(h => p.nets[h])];
  const finished = M.players.filter(p => !p.nr).sort((a, b) => cmpTuple(keyNet(a), keyNet(b)));
  const noReturn = M.players.filter(p => p.nr).sort((a, b) => b.holes_played - a.holes_played);
  placeDown(finished, keyNet, "nplace", "ntied");
  return [...finished, ...noReturn.map(p => Object.assign(p, { nplace: null, ntied: false }))];
}

/** A finished card's players in board order, countback and all, read on points, net or gross (liveBoard's `by`). */
export const countbackOrder = (M, by) => by === "pts" ? M.stbl_board : by === "net" ? netBoard(M) : M.gross_board;

/** What the server renames a golfer to when their account is erased. */
export const REMOVED = "Removed player";

/**
 * Golfers whose account was erased are all called "Removed player"; on one table they are told apart as
 * "Removed player (1)", "(2)" in the order they first played in `Ms` (by date, then card), so the number is the
 * same in every table of those rounds and on every phone. Returns new rows where it renames any; one such golfer
 * alone keeps the plain name.
 */
export function apartRemoved(rows, Ms = []) {
  if (!rows.some(r => r.name === REMOVED)) return rows;
  const byDay = [...Ms].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.id).localeCompare(String(b.id)));
  const ids = [...new Set([...byDay.flatMap(golfersOf), ...rows].filter(p => p.name === REMOVED).map(p => String(p.id)))];
  if (ids.length < 2) return rows;
  return rows.map(r => r.name === REMOVED ? { ...r, name: `${REMOVED} (${ids.indexOf(String(r.id)) + 1})` } : r);
}

/**
 * Two golfers who share a name on one society's cards are told apart by a number, (1) and (2), in the order they
 * first played in `Ms` as apartRemoved numbers erased golfers, so the same golfer has the same number in every
 * table and on every phone. Returns the rows, a clashing one given `twin`; the name itself is left as it is.
 */
export function markTwins(rows, Ms = []) {
  const key = n => String(n || "").trim().toLowerCase();
  const byDay = [...Ms].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.id).localeCompare(String(b.id)));
  const ids = new Map();
  for (const p of [...byDay.flatMap(golfersOf), ...rows]) {
    if (p.id === null || p.id === undefined || p.name === REMOVED) continue;
    if (!ids.has(key(p.name))) ids.set(key(p.name), []);
    if (!ids.get(key(p.name)).includes(String(p.id))) ids.get(key(p.name)).push(String(p.id));
  }
  return rows.map(r => {
    const list = r.id === null || r.id === undefined ? null : ids.get(key(r.name));
    return list && list.length > 1 ? { ...r, twin: list.indexOf(String(r.id)) + 1 } : r;
  });
}

/**
 * A phone's seats in the order the server keeps them (public.js sorts a card's seats by player_id), so a number given
 * by card order is the same on every phone and on the public boards, whatever order the seats reached this phone in.
 */
export const inSeatOrder = (seats, key = s => s.playerId) => [...seats].sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);

/** Golfers on one card who share a name, erased ones ("Removed player") among them: id -> 1, 2 in the order `seats` ({ id, name }) come. */
export function cardTwins(seats) {
  const key = n => String(n || "").trim().toLowerCase(), out = new Map();
  for (const s of seats) {
    const same = seats.filter(x => key(x.name) === key(s.name));
    if (same.length > 1) out.set(s.id, same.indexOf(s) + 1);
  }
  return out;
}

/** A computed card whose golfers sharing a name carry `twin` (cardTwins of `seats`), so its boards and images tell them apart. */
export function twinsOnCard(M, seats) {
  const t = cardTwins(seats);
  for (const p of [...M.players, ...(M.gross ? M.gross.players : [])]) if (t.has(p.id)) p.twin = t.get(p.id);
  return M;
}

/** sharedPlaces written onto the rows themselves: `place` and `tied` name the fields. */
function placeDown(rows, key, place = "place", tied = "tied") {
  sharedPlaces(rows, key).forEach((x, i) => { rows[i][place] = x.place; rows[i][tied] = x.tied; });
  return rows;
}

/**
 * Places down rows already in order: a row level with the one above on `key` (a number or a list of them) shares
 * its place, 1, 2, 2, 4, and both are `tied`. Returns new rows with `place` and `tied`.
 */
export function sharedPlaces(rows, key) {
  const keys = rows.map(x => [].concat(key(x)));
  const level = i => i > 0 && i < rows.length && cmpTuple(keys[i], keys[i - 1]) === 0;
  let place = 0;
  return rows.map((x, i) => {
    if (!level(i)) place = i + 1;
    return { ...x, place, tied: level(i) || level(i + 1) };
  });
}

// ---------------------------------------------------------------- formatting, as golf/theme.py
/** Fixed decimals with Python's round-half-even on exact ties, so 0.25 prints 0.2 as on the desktop. */
export function fix(v, d = 1) {
  const m = 10 ** d, x = v * m, f = Math.floor(x), diff = x - f;
  let r = diff === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(x);
  if (r === 0) r = 0;
  return (r / m).toFixed(d);
}

export function fmtToPar(v) {
  v = Math.round(v);
  return v === 0 ? "E" : v > 0 ? `+${v}` : String(v);
}

export function fmtSigned(v, d = 1) {
  return (v > 0 ? "+" : "") + fix(v, d);
}

/** An average against par to one decimal: "+7.5", "E", "-1.5". */
export const fmtParAvg = v => Math.round(v * 10) === 0 ? "E" : fmtSigned(v);

export function fmtHcp(v) {
  return v < 0 ? `+${-v}` : String(v);
}

export function fmtIndex(hi) {
  return hi < 0 ? `+${fix(-hi, 1)}` : fix(hi, 1);
}

// ---------------------------------------------------------------- the extras: putts, fairways and the rest
/**
 * What a card can record beyond the number of strokes. Each is its own switch: a phone that wants putts and
 * nothing else keeps putts and nothing else, and a card with every switch off is exactly the card the app
 * kept before any of this existed.
 *
 * `derived` marks what the app works out for itself. Those are never switched on, never asked about on a
 * hole and never drawn as a chip -- they are here only so a table can name them. `perHole` is what the
 * scoring strip draws for the rest.
 */
export const STAT_KINDS = [
  { key: "putts", col: "putts", label: "Putts", short: "Putts", word: "putts", perHole: "count", derived: false,
    blurb: "How many of your strokes were putts. On its own this also gives greens in regulation and up and down." },
  { key: "fairway", col: "fairway", label: "Fairways hit", short: "Fairway", word: "fairways", perHole: "fairway", derived: false,
    blurb: "Whether the tee shot finished on the fairway. Not asked on a par 3, which has none." },
  { key: "gir", col: "gir", label: "Greens in regulation", short: "GIR", word: "greens", perHole: null, derived: true,
    blurb: "Whether the green was reached with two strokes left for par. Never asked for: it falls out of your putts, so keeping those is what turns it on." },
  { key: "penaltyShots", col: "penalty_shots", label: "Penalty shots", short: "Penalties", word: "penalty shots", perHole: "count", derived: false,
    blurb: "How many of the strokes you took were penalties: water, out of bounds, an unplayable lie. Tapping one in puts it on the hole's score at once, so your points drop with it." },
  { key: "bunker", col: "bunker_shots", label: "Bunker shots", short: "Sand", word: "bunker shots", perHole: "count", derived: false,
    blurb: "How many shots you played from a greenside bunker. One is the ordinary visit; two is the hole that got away. Whether you saved par from it comes from your score." },
];
export const STAT_KEYS = STAT_KINDS.map(k => k.key);
/** The ones a card actually asks about, and so the only ones with a switch and a chip. */
export const STAT_SWITCHES = STAT_KINDS.filter(k => !k.derived);
export const STAT_SWITCH_KEYS = STAT_SWITCHES.map(k => k.key);

/** The ways a fairway can be missed. An old `miss` has no side. */
export const FAIRWAY_MISSES = ["left", "right", "short", "long"];
const isMiss = f => f !== null && f !== undefined && f !== "hit";

/** A par 3 has no fairway, so asking about one is asking a question with no answer. */
export const hasFairway = par => par >= 4;

/**
 * Greens in regulation, from strokes and putts alone: the ball was on the green after `strokes - putts`,
 * and regulation is two strokes fewer than par. This is why putts are the one extra worth having -- they
 * carry GIR and up and down with them.
 */
export function girFrom(strokes, putts, par) {
  if (strokes === null || putts === null) return null;
  return strokes - putts <= par - 2;
}

/** An empty per-hole record, which is what every hole starts as. */
export const blankStat = () => ({ putts: null, fairway: null, gir: null, penaltyShots: null, water: null, bunker: null });

// how many of a hole's penalty shots went in the water: never more than the penalties, and unknown on a hole kept
// before water was asked, even a clean one, so older rounds never read as dry
export const waterOf = (pen, water) => pen === null || pen === undefined || water === null || water === undefined ? null : Math.min(water, pen);

/** What a scored hole starts at: the ordinary answer, there to be nudged rather than typed out. */
export const STAT_START = { putts: 2, fairway: "hit", penaltyShots: 0, bunker: 0 };

/** True when a per-hole record says nothing at all, and so need not be stored or synced. */
export const emptyStat = x => !x || STAT_KEYS.every(k => x[k] === null || x[k] === undefined);

/**
 * One hole's extras, resolved: what was recorded, with GIR filled in from the putts when it was not answered
 * by hand. `strokes` is what was actually played -- null on a hole picked up or never entered, because a hole
 * that was not holed out has no meaningful putt count and must not be averaged as though it had.
 */
export function holeStat(raw, { strokes, par }) {
  const x = { ...blankStat(), ...(raw || {}) };
  const played = strokes !== null && strokes !== undefined;
  const putts = played ? x.putts : null;
  const gir = x.gir === null || x.gir === undefined ? girFrom(played ? strokes : null, putts, par) : !!x.gir;
  return {
    par, strokes: played ? strokes : null,
    putts,
    fairway: hasFairway(par) ? (x.fairway ?? null) : null,
    gir,
    penaltyShots: x.penaltyShots ?? null,
    water: waterOf(x.penaltyShots, x.water),
    bunker: x.bunker === null || x.bunker === undefined ? null : (x.bunker === true ? 1 : Number(x.bunker)),
    topar: played ? strokes - par : null,
  };
}

const ratio = (hit, of) => of ? hit / of : null;

/** The four ways to miss a fairway, side by side: { holes, cost }, the cost null until that side and the fairway have four holes each. */
function missCost(fw) {
  const at = side => fw.filter(h => h.fairway === side), hit = at("hit"), base = mean(hit.map(h => h.topar));
  const sides = FAIRWAY_MISSES.map(side => { const hs = at(side); return [side, { holes: hs.length, cost: hs.length < 4 || hit.length < 4 ? null : mean(hs.map(h => h.topar)) - base }]; });
  return sides.some(([, x]) => x.holes) ? Object.fromEntries(sides) : null;
}

/**
 * The extras over any set of holes -- one round, one season, one player, a whole league. Every section counts
 * only the holes that answered it, so turning a switch on halfway through a season skews nothing: a putting
 * average over nine holes says nine holes.
 *
 * Up and down and sand saves are not asked for anywhere. They fall out: an up and down is a green missed and
 * par still made, a sand save is a bunker visited and par still made.
 */
export function statSummary(holes) {
  const hs = holes.filter(Boolean);
  const withPutts = hs.filter(h => h.putts !== null);
  const girHoles = hs.filter(h => h.gir !== null);
  const greens = girHoles.filter(h => h.gir);
  const missed = girHoles.filter(h => !h.gir && h.topar !== null);
  const fw = hs.filter(h => hasFairway(h.par) && h.fairway !== null);
  const sandAsked = hs.filter(h => h.bunker !== null);
  const sand = sandAsked.filter(h => h.bunker > 0);
  const sandShots = sand.reduce((a, h) => a + h.bunker, 0);
  const pen = hs.filter(h => h.penaltyShots !== null);
  const wet = hs.filter(h => h.water !== null && h.water !== undefined);
  const total = xs => xs.reduce((a, h) => a + h.putts, 0);
  const fwGir = fw.filter(h => h.gir !== null);
  const fwHit = fwGir.filter(h => h.fairway === "hit"), fwMiss = fwGir.filter(h => h.fairway !== "hit");
  const greensScored = greens.filter(h => h.topar !== null);
  const pars = [...new Set(girHoles.map(h => h.par))].sort((a, b) => a - b);
  // Holes that actually answered something, not holes on the card. Every hole carries a record once anything
  // is switched on, so counting those would tell somebody who marked one green that it was "over 18 holes".
  const said = h => STAT_KEYS.some(k => h[k] !== null && h[k] !== undefined);
  return {
    holes: hs.filter(said).length,
    any: withPutts.length + fw.length + girHoles.length + sand.length + pen.length > 0,
    putts: !withPutts.length ? null : {
      holes: withPutts.length, total: total(withPutts), avg: mean(withPutts.map(h => h.putts)),
      per18: mean(withPutts.map(h => h.putts)) * 18,
      one: withPutts.filter(h => h.putts === 1).length,
      none: withPutts.filter(h => h.putts === 0).length,
      three: withPutts.filter(h => h.putts >= 3).length,
    },
    fairway: !fw.length ? null : {
      holes: fw.length, hit: fw.filter(h => h.fairway === "hit").length,
      pct: ratio(fw.filter(h => h.fairway === "hit").length, fw.length),
      misses: Object.fromEntries(FAIRWAY_MISSES.map(m => [m, fw.filter(h => h.fairway === m).length])),
      vague: fw.filter(h => isMiss(h.fairway) && !FAIRWAY_MISSES.includes(h.fairway)).length,
    },
    gir: !girHoles.length ? null : { holes: girHoles.length, hit: greens.length, pct: ratio(greens.length, girHoles.length) },
    // The same greens split by the kind of hole. Only the pars actually walked appear, so a nine of par 3s
    // has one entry and not three empty ones.
    girByPar: !girHoles.length ? null : Object.fromEntries(pars.map(par => {
      const at = girHoles.filter(h => h.par === par);
      return [par, { holes: at.length, hit: at.filter(h => h.gir).length, pct: ratio(at.filter(h => h.gir).length, at.length) }];
    })),
    // What the fairway is worth, in greens. Both sides of this need the tee shot *and* the putts on the same
    // hole, so it appears only on a card that kept both.
    fromFairway: fwHit.length < 4 || fwMiss.length < 4 ? null : {
      hit: { holes: fwHit.length, gir: fwHit.filter(h => h.gir).length, pct: ratio(fwHit.filter(h => h.gir).length, fwHit.length) },
      miss: { holes: fwMiss.length, gir: fwMiss.filter(h => h.gir).length, pct: ratio(fwMiss.filter(h => h.gir).length, fwMiss.length) },
      edge: ratio(fwHit.filter(h => h.gir).length, fwHit.length) - ratio(fwMiss.filter(h => h.gir).length, fwMiss.length),
    },
    // What each kind of miss costs: strokes against par after it, less those after a fairway hit.
    missCost: missCost(fw.filter(h => h.topar !== null)),
    // Greens hit and turned into a birdie: the putter's half of the green, where up and down is the other one.
    birdies: !greensScored.length ? null : {
      holes: greensScored.length, made: greensScored.filter(h => h.topar <= -1).length,
      pct: ratio(greensScored.filter(h => h.topar <= -1).length, greensScored.length),
    },
    // Par or better after missing the green, however it arrived: a par 5 reached in four and two-putted
    // counts, which is why this needs only the score and never the putts.
    upDown: !missed.length ? null : {
      holes: missed.length, made: missed.filter(h => h.topar <= 0).length,
      pct: ratio(missed.filter(h => h.topar <= 0).length, missed.length),
    },
    sand: !sand.length ? null : {
      holes: sand.length, saved: sand.filter(h => h.topar !== null && h.topar <= 0).length,
      pct: ratio(sand.filter(h => h.topar !== null && h.topar <= 0).length, sand.length),
    },
    // A hole that kept bunkers and found none still counts towards how often you find one.
    bunkers: !sandAsked.length ? null : {
      holes: sandAsked.length, visits: sand.length, shots: sandShots,
      per18: (sand.length / sandAsked.length) * 18,
      out: sand.length ? sandShots / sand.length : null,
      takes: [1, 2, 3].map(k => sand.filter(h => k < 3 ? h.bunker === k : h.bunker >= 3).length),
    },
    // What a green is worth, in strokes: the same question `fromFairway` asks of the tee shot, one club
    // further on. Both sides need enough holes behind them or the gap is one bad hole rather than a habit.
    fromGir: greensScored.length < 4 || missed.length < 4 ? null : {
      hit: { holes: greensScored.length, topar: mean(greensScored.map(h => h.topar)) },
      miss: { holes: missed.length, topar: mean(missed.map(h => h.topar)) },
      edge: mean(missed.map(h => h.topar)) - mean(greensScored.map(h => h.topar)),
    },
    penalty: !pen.length ? null : { holes: pen.length, total: pen.reduce((a, h) => a + h.penaltyShots, 0) },
    water: !wet.length ? null : { holes: wet.length, total: wet.reduce((a, h) => a + h.water, 0) },
  };
}

/** A ratio as a percentage, for display. Named apart from the app's own `pct`, which takes a part and a whole. */
export const fmtPct = v => v === null || v === undefined ? "–" : `${Math.round(v * 100)}%`;

/**
 * How many attempts a rate needs before it is drawn as one. Under this it stays the fraction it was: three
 * sand saves out of three is a fact, and 100% is a claim about a player.
 */
export const RATE_MIN = 8;

/**
 * How few attempts make a rate not worth drawing at all. Under `RATE_MIN` a rate is still a fact worth
 * reading -- 5 of 7 fairways says something -- but under this it says nothing anybody wants to look at: one
 * greenside bunker all season is a bunker, not a sand-save percentage, and a tile reading "0/1 sand" is a
 * hole in the page where a statistic should be. Each reading names its own floor.
 */
const SHOW_MIN = 5;

/** The readings the personal card's strip and a poster's columns take, headline only, in the order drawn. */
export const STRIP_KEYS = ["putts", "gir", "fairway", "upDown", "penalty"];
/** The Stats screen's player-by-player table has room for the bunker columns a card strip does not. */
export const TABLE_KEYS = [...STRIP_KEYS, "bunkers", "sandOut"];

/**
 * One summary read out as a list of readings, so the tiles on screen, the strip on a card and the rows on a
 * poster all say the same thing in the same order. Nothing here is computed: `statSummary` did the sums, and
 * this only decides what each one is called and how it is written down.
 *
 * `title` is for a poster row, `label` for a tile caption, `name` the same caption with nothing appended to
 * it, `short` for a narrow table head. `big` is the figure as a season reads it and `count` as one round does:
 * a percentage over enough attempts against the fraction it came from, because 0% of 9 greens is a hole in
 * the page where 0 of 9 is a fact. `value` is the number a bar or a comparison uses, null where there is no
 * single number to compare. `deep` marks the ones that are interesting rather than headline: the screen and
 * the card leave them out, the posters take them.
 */
export function statReadings(x, { per18 = false } = {}) {
  if (!x || !x.any) return [];
  const out = [];
  const s = n => n === 1 ? "" : "s";
  // `pair` marks a reading that means something set against somebody else's: a rate or an average, never a
  // raw count. One player's 7 three-putts against a whole league's 17 is not a comparison, it is two
  // different questions, and a bar drawn between them says the wrong thing in the right colours.
  // `always` is for a family drawn side by side, where one fraction among percentages reads as a mistake
  const rate = (key, part, of, { title, label, short, group, deep = false, lower = false, min = SHOW_MIN, always = false }) => {
    if (!of || of < min) return;
    const pct = part / of, enough = always || of >= RATE_MIN;
    out.push({ key, group, deep, lower, pair: true, title, short, name: label, n: of, value: pct, fmt: fmtPct,
      big: enough ? fmtPct(pct) : `${part}/${of}`,
      count: `${part}/${of}`,
      label: enough ? `${label}, ${part} of ${of}` : label,
      sub: `${part} of ${of}` });
  };
  const num = (key, value, { title, label, short, group, deep = false, lower = false, pair = false, sub = "", big, n = null, fmt = v => String(v) }) =>
    out.push({ key, group, deep, lower, pair, title, short, name: label, n, value, fmt, big: big ?? fmt(value), count: big ?? fmt(value), label, sub });

  const p = x.putts;
  if (p) {
    num("putts", per18 ? p.per18 : p.total, {
      title: per18 ? "Putts per 18" : "Putts", group: "putting", lower: true, pair: per18, n: p.holes, short: "Putts",
      big: per18 ? fix(p.per18, 1) : String(p.total),
      label: per18 ? "putts per 18" : `putts in ${p.holes} hole${s(p.holes)}`,
      sub: per18 ? `over ${p.holes} holes` : `${p.holes} hole${s(p.holes)}`,
      fmt: v => per18 ? fix(v, 1) : String(Math.round(v)) });
    const overHoles = `in ${p.holes} hole${s(p.holes)}`;
    if (p.one) num("onePutt", p.one, { title: "One-putts", label: `one-putt${s(p.one)}`, short: "One-putts", group: "putting", deep: true, n: p.holes, sub: overHoles });
    if (p.three) num("threePutt", p.three, { title: "Three-putts", label: `three-putt${s(p.three)}`, short: "Three-putts", group: "putting", deep: true, lower: true, n: p.holes, sub: overHoles });
  }
  if (x.gir) rate("gir", x.gir.hit, x.gir.holes, { title: "Greens in regulation", label: "greens in regulation", short: "GIR", group: "striking", min: 4 });
  if (x.fairway) {
    rate("fairway", x.fairway.hit, x.fairway.holes, { title: "Fairways hit", label: "fairways hit", short: "Fairways", group: "striking", min: 4 });
    const { left: L, right: R, long, short } = x.fairway.misses;
    // A count of each side, never a headline: it has no single number to compare and it is the widest thing
    // a tile is ever asked to hold, so it goes where there is room for it.
    if (L + R >= 4) num("fairwayMiss", null, {
      title: "Where the tee shot misses", short: "Misses", group: "striking", deep: true, big: `${L}L, ${R}R`,
      label: L === R ? "missed both ways" : `misses mostly ${L > R ? "left" : "right"}`,
      sub: `${L + R + long + short} tee shot${s(L + R + long + short)} missed${long ? `, ${long} long` : ""}${short ? `, ${short} short` : ""}` });
  }
  if (x.fromFairway) {
    const f = x.fromFairway;
    // One number, not two: what hitting the fairway is worth in greens. The two rates it came from stay in
    // the sub, because the reading is the gap between them and a tile that showed only one would not say that.
    const edge = v => `${fmtSigned(Math.round(v * 100), 0)}%`;
    num("fromFairway", f.edge, {
      title: "What the fairway is worth", short: "Fairway worth", group: "striking", deep: true, pair: true,
      big: edge(f.edge), label: "greens gained by hitting the fairway",
      sub: `${fmtPct(f.hit.pct)} from it, ${fmtPct(f.miss.pct)} from the rough`, fmt: edge });
  }
  if (x.fromGir) {
    const g = x.fromGir;
    const edge = v => fix(v, 2);
    num("fromGir", g.edge, {
      title: "What a green is worth", short: "Green worth", group: "striking", deep: true, pair: true,
      big: edge(g.edge), label: "strokes saved by hitting the green",
      sub: `${fmtSigned(g.hit.topar, 2)} on it, ${fmtSigned(g.miss.topar, 2)} off`, fmt: edge });
  }
  if (x.birdies) rate("birdies", x.birdies.made, x.birdies.holes, { title: "Greens turned into birdies", label: "birdie conversion", short: "Birdies", group: "striking", deep: true, min: 6 });
  if (x.girByPar) for (const par of Object.keys(x.girByPar)) {
    const g = x.girByPar[par];
    rate(`girPar${par}`, g.hit, g.holes, { title: `Greens in regulation on par ${par}s`, label: `GIR on par ${par}s`, short: `GIR par ${par}s`, group: "striking", deep: true, min: 4, always: true });
  }
  if (x.upDown) rate("upDown", x.upDown.made, x.upDown.holes, { title: "Up and down", label: "up and down", short: "Up & down", group: "saves" });
  // Sand saves ask the same question of a handful of holes, so they do not belong beside the readings every
  // card can answer. Worth keeping, worth folding away.
  if (x.sand) rate("sand", x.sand.saved, x.sand.holes, { title: "Sand saves", label: "sand saves", short: "Sand", group: "saves", deep: true, min: 6 });
  const b = x.bunkers;
  if (b && b.holes >= 9) num("bunkers", per18 ? b.per18 : b.visits, {
    title: per18 ? "Bunkers per 18" : "Bunkers", short: "Bunkers", group: "trouble", deep: true, lower: true, pair: per18, n: b.holes,
    big: per18 ? fix(b.per18, 1) : String(b.visits), label: per18 ? "bunkers per 18" : `bunker${s(b.visits)}`,
    sub: `over ${b.holes} holes`, fmt: v => per18 ? fix(v, 1) : String(Math.round(v)) });
  if (b && b.visits >= 3) num("sandOut", b.out, {
    title: "Shots to get out of a bunker", short: "Getting out", group: "trouble", deep: true, lower: true, pair: true, n: b.visits,
    big: fix(b.out, 1), label: "shots to get out", sub: `each, ${b.visits} bunkers`, fmt: v => fix(v, 1) });
  if (x.penalty) num("penalty", x.penalty.total, {
    title: "Penalty shots", label: `penalty shot${s(x.penalty.total)}`, short: "Penalties", group: "trouble",
    lower: true, n: x.penalty.holes, sub: `over ${x.penalty.holes} hole${s(x.penalty.holes)}` });
  return out;
}

/** The readings two summaries can be set against each other on: the same key, on both sides, with a number. */
export function statPairs(mine, theirs, opts = {}) {
  const a = statReadings(mine, opts), b = new Map(statReadings(theirs, opts).map(r => [r.key, r]));
  return a.filter(r => r.pair && r.value !== null && b.has(r.key) && b.get(r.key).value !== null)
    .map(r => ({ ...r, theirs: b.get(r.key).value, theirN: b.get(r.key).n }));
}

// ---------------------------------------------------------------- strokes gained, against the people who were there
/**
 * Strokes gained, with the field as the baseline instead of a tour.
 *
 * The published version of this statistic needs the distance and lie of every shot and a tour benchmark to
 * subtract from. Neither exists on a scorecard, so this does the thing a scorecard *can* support honestly:
 * it compares you with the people who played the same holes on the same day. Positive means you took fewer
 * strokes than they did.
 *
 *     total       = what they averaged on the hole  −  what you took
 *     putting     = what they averaged in putts     −  what you putted
 *     tee to green = total − putting
 *
 * The three are additive because an average is linear, so the split always adds back up to the whole. Off
 * the tee and approach are NOT separated: knowing the fairway was missed says nothing about how far away
 * the next shot was, and inventing that split is where this would stop being true.
 *
 * Two hole sets, kept apart on purpose. `total` runs over every hole you and somebody else both holed out.
 * The split runs only over the holes where putts were written down on *both* cards -- in a fourball where
 * only you count putts there is no putting baseline, and the honest answer is to say so rather than to
 * compare your putts against a number nobody recorded.
 *
 * A hole picked up or never finished is left out of all of it: there is no stroke count to gain against.
 *
 * `cards` are computed rounds (use `leagueCards` first for a league, so every group that walked the same
 * loop that day is one field). `against` names one opponent for a head-to-head, or is null for the field.
 */
export function strokesGained(cards, pid, { basis = "gross", against = null } = {}) {
  const value = (p, h) => basis === "net" ? p.nets[h] : p.scores[h];
  const holed = (p, h) => p.scores[h] !== null && !p.skipped[h] && !p.filled[h];
  const puttsOf = (p, h) => (p.stats && p.stats[h] && p.stats[h].putts !== null && p.stats[h].putts !== undefined) ? p.stats[h].putts : null;
  let holes = 0, total = 0, splitHoles = 0, splitTotal = 0, putting = 0, rounds = 0, opponents = new Set();
  const byPar = {};
  for (const card of cards) {
    const me = card.players.find(p => p.id !== null && p.id === pid);
    if (!me) continue;
    const others = card.players.filter(p => p !== me && (against === null ? true : p.id === against));
    if (!others.length) continue;
    let counted = 0;
    for (let h = 0; h < card.n; h++) {
      if (!holed(me, h)) continue;
      const pool = others.filter(o => holed(o, h));
      if (!pool.length) continue;
      holes++; counted++;
      const gained = mean(pool.map(o => value(o, h))) - value(me, h);
      total += gained;
      const par = (me.par || card.par || [])[h];
      if (par) { byPar[par] = byPar[par] || { holes: 0, total: 0 }; byPar[par].holes++; byPar[par].total += gained; }
      const myPutts = puttsOf(me, h);
      if (myPutts === null) continue;
      const poolP = pool.filter(o => puttsOf(o, h) !== null);
      if (!poolP.length) continue;
      splitHoles++;
      splitTotal += mean(poolP.map(o => value(o, h))) - value(me, h);
      putting += mean(poolP.map(o => puttsOf(o, h))) - myPutts;
    }
    if (counted) { rounds++; for (const o of others) if (o.id) opponents.add(o.id); }
  }
  const per18 = v => holes ? (v / holes) * 18 : null;
  return {
    basis, holes, rounds, opponents: opponents.size, total: holes ? total : null, per18: per18(total),
    // each kind of hole's share of `per18`, so the three add back up to it; `perHole` is the same gain a hole
    byPar: Object.fromEntries(Object.entries(byPar).map(([k, v]) => [k, { ...v, per18: per18(v.total), perHole: v.total / v.holes }])),
    // The split only speaks where both cards kept putts; `holes` above is the wider set.
    split: !splitHoles ? null : {
      holes: splitHoles, total: splitTotal, putting, teeToGreen: splitTotal - putting,
      per18: { total: (splitTotal / splitHoles) * 18, putting: (putting / splitHoles) * 18, teeToGreen: ((splitTotal - putting) / splitHoles) * 18 },
    },
  };
}

// ---------------------------------------------------------------- nines: an 18-hole round split back into its loops
/**
 * The nines of a round exactly as they played that day: a slice of the finished round, nothing re-scored,
 * so the strokes received are the ones the player actually had. This is what the round's own screens show.
 * Returns one entry per nine (two for an 18, one for a nine), or null when the course does not declare nines.
 */
export function halves(M, p) {
  const nines = (M.course && M.course.nines) || [];
  if (nines.length < 1 || M.n !== nines.length * 9) return null;
  return nines.map((slug, i) => {
    const from = i * 9, sc = p.scores.slice(from, from + 9), par = p.par.slice(from, from + 9);
    const whole = sc.every(x => x !== null);
    return {
      slug, from, holes: sc.filter(x => x !== null).length,
      gross: whole ? sum(sc) : null,
      topar: whole ? sum(sc) - sum(par) : null,
      net: whole ? sum(p.nets.slice(from, from + 9)) : null,
      pts: sum(p.hpts.slice(from, from + 9)),
    };
  });
}

/**
 * A round for a board: a golfer the card cannot score (no index, a tee with no rating, a typo) is left out and named in
 * `left`, instead of the whole round going with them. An error that is the round's own still throws.
 */
export function computeLeaving(course, round) {
  let entries = round.entries || [];
  const left = [], gone = new Set(), noHandicap = new Set();
  for (;;) {
    try { return withGross(course, round, Object.assign(compute(course, { ...round, entries }), { left }), gone, noHandicap); } catch (e) {
      // by the seat itself, never its name: two "Removed player" on one card are two golfers
      const bad = e.entry && entries.includes(e.entry) ? e.entry : null;
      if (!bad) throw e;
      left.push({ id: bad.id ?? null, name: String(bad.name || "").trim(), why: e.message });
      gone.add(bad);
      if (e.noHandicap) noHandicap.add(bad);
      entries = entries.filter(p => p !== bad);
    }
  }
}

/**
 * A golfer left out only for want of a handicap (no index, a tee with no rating for them) still has a gross card:
 * `M.gross` is the round again with those golfers in it off scratch, for the tables that count no handicap
 * (strokes, the gross Grand Prix, match play on strokes taken). Their points and net there mean nothing, and
 * nothing reads them. Only made when someone was left out that way; a card that still cannot be read gets none.
 */
function withGross(course, round, M, gone, noHandicap) {
  if (!noHandicap.size) return M;
  const seats = [...gone], left = M.left.filter((x, i) => !noHandicap.has(seats[i]));
  const entries = (round.entries || []).filter(p => noHandicap.has(p) || !gone.has(p)).map(p => noHandicap.has(p) ? { ...p, courseHandicap: 0, grossOnly: true } : p);
  try {
    const G = Object.assign(compute(course, { ...round, entries }), { left });
    const gross = new Set(entries.filter(x => x.grossOnly).map(x => x.id ?? String(x.name || "").trim()));
    for (const p of G.players) if (gross.has(p.id ?? p.name)) p.grossOnly = true;
    return Object.defineProperty(M, "gross", { value: G, enumerable: false, configurable: true, writable: true });
  } catch (e) { return M; }
}

/**
 * Holes [from, from+9) lifted out and computed as a nine-hole round on `nineCourse`, which carries that
 * loop's own stroke index and its own course rating and slope. Strokes received are worked out again from
 * the nine's rating, so a loop walked inside an 18 is on the same footing as the same loop walked alone.
 * That makes it the right basis for "how does this player do on Noord" and the wrong one for "what did
 * they score that day" -- use halves() for the latter.
 *
 * A tee the nine has no rating for cannot give that player their strokes: an 18-hole course handicap from a
 * club table says nothing about half a loop. Those players are left off and named in M.unrated, rather than
 * thrown over, so one unratable card does not take the whole field's nine with it.
 */
export function computeNine(nineCourse, round, from) {
  const shift = p => ({ ...p, hole: Number(p.hole) - from });
  const tees = prepareCourse(nineCourse).tees;
  const fallback = round.defaultTee || Object.keys(tees)[0];
  const rated = e => {
    const t = tees[e.tee || fallback];
    return !!(t && t.ratings && t.ratings[String(e.gender || "m").toLowerCase()[0]]);
  };
  const entries = (round.entries || []).filter(rated).map(e => ({
    ...e,
    courseHandicap: null,  // an 18-hole course handicap means nothing here; the nine has its own rating
    scores: (e.scores || []).slice(from, from + 9),
    fromHole: Math.max(1, Math.min(9, (Number(e.fromHole || 1) || 1) - from)),
    // a start inside this nine stays where it is on the nine; one outside it starts the nine at its first hole
    startHole: Number.isInteger(e.startHole) && e.startHole >= from && e.startHole < from + 9 ? e.startHole - from : undefined,
    penalties: (e.penalties || []).filter(p => Number(p.hole) > from && Number(p.hole) <= from + 9).map(shift),
  }));
  const M = compute(nineCourse, { ...round, final: true, entries });
  M.unrated = (round.entries || []).filter(e => !rated(e)).map(e => ({ id: e.id ?? null, name: String(e.name || "").trim() }));
  return M;
}

// ---------------------------------------------------------------- seasons: what a league counts as one card
/**
 * A league's unit is the day, not the sheet a group handed in. Every round attached to a league with the
 * same date on the same loop is one card, so two fourballs round the Noord on a Sunday are one field of
 * eight and not two fields of four weighed against each other. Nothing caps how many players that comes
 * to. A round with no date stays on its own: an undated sheet says nothing about which day it belongs to.
 *
 * The same player on two of the day's sheets with other scores played twice: those sheets are days of their
 * own (apartDays), so nobody is twice in one field. Identical scores are one sheet handed in by both groups.
 * Every league table below groups its rounds this way before it counts anything, so callers pass the computed
 * rounds; grouping again changes nothing.
 */
export function leagueCards(results) {
  const by = new Map();
  for (const M of results) {
    const key = M.date ? `${M.date}|${(M.course && (M.course.slug || M.course.name)) || ""}` : `round|${M.id}`;
    if (!by.has(key)) by.set(key, []);
    by.get(key).push(M);
  }
  // a day split over cards keys each by its first round's id, never its place, so a link keeps its card when another sheet comes in
  const firstId = part => part.map(M => String(M.id)).sort((a, b) => a.localeCompare(b))[0];
  return [...by.entries()].flatMap(([key, Ms]) => apartDays(Ms).map((part, i, parts) => oneCard(parts.length > 1 ? `${key}|${firstId(part)}` : key, part)));
}

/**
 * The day a link names. A day split over cards (somebody went round twice) keys each card by its first round's id,
 * so a link keeps its card when another sheet comes in; an older link (`date|course|2`, or the date alone) is
 * read as best it can be: the card holding that round, else that card of the date, else the date's first.
 */
export function dayCard(cards, want) {
  const exact = cards.find(x => String(x.key ?? x.id) === want);
  if (exact) return exact;
  const m = /^(\d{4}-\d{2}-\d{2}\|[^|]*)(?:\|(.+))?$/.exec(want);
  if (!m) return null;
  const same = cards.filter(x => String(x.key) === m[1] || String(x.key).startsWith(`${m[1]}|`));
  const tail = m[2] || "";
  return same.find(x => (x.rounds || []).some(M => String(M.id) === tail)) || (/^\d+$/.test(tail) && same[Number(tail) - 1]) || same[0] || null;
}

/** A day's sheets in as few fields as keep each golfer once; sheets placed in id order, so every phone and the public board agree. */
function apartDays(Ms) {
  const parts = [];
  for (const M of [...Ms].sort((a, b) => String(a.id).localeCompare(String(b.id)))) {
    const sheets = isMatchFormat(M.format) ? [] : M.players.filter(p => p.id !== null).map(p => [p.id, (p.raw_scores || []).join(",")]);
    const fits = part => sheets.every(([id, sheet]) => !part.sheets.has(id) || part.sheets.get(id) === sheet);
    let part = parts.find(fits);
    if (!part) parts.push(part = { Ms: [], sheets: new Map() });
    part.Ms.push(M);
    for (const [id, sheet] of sheets) part.sheets.set(id, sheet);
  }
  return parts.map(x => Ms.filter(M => x.Ms.includes(M)));
}

/** One day's rounds as a single card, shaped like a computed round so every table reads it the same way. */
function oneCard(key, Ms) {
  const players = [];
  const sheets = new Set();
  // a match round is on the day but in nobody's round of golf: its players play the match and nothing else
  const strokeMs = Ms.filter(M => !isMatchFormat(M.format));
  for (const M of strokeMs) for (const p of M.players) {
    // the same name against the same holes is one sheet handed in twice; anything else is a second go
    const sheet = p.raw_scores ? `${p.id ?? p.name}|${p.raw_scores.join(",")}` : null;
    if (sheet !== null && sheets.has(sheet)) continue;
    if (sheet !== null) sheets.add(sheet);
    players.push({ ...p, roundId: p.roundId ?? M.id, roundName: p.roundName ?? M.name });
  }
  const card = { ...(strokeMs[0] || Ms[0]), id: key, key, rounds: Ms, players, field: players.length, match: null,
    matches: Ms.flatMap(M => (M.matches || []).map(m => ({ ...m, roundId: M.id, date: M.date }))),
    name: [...new Set(Ms.map(M => M.name))].join(", "), major: majorOfDay(Ms), playoffs: (Ms.find(M => M.playoffs) || {}).playoffs ?? null,
    champions: (Ms.find(M => M.champions) || {}).champions ?? null };
  // a card of one round is that round's board again; several need the countback run over the lot. The
  // per-hole field figures (`holes`, and each player's `vsrest`) stay as the round computed them: nothing
  // a league reads goes through them, and every table below works off the players and the boards.
  if (card.n && card.segments && players.every(p => p.hpts && p.scores)) Object.assign(card, boards(players, card.n, card.segments));
  else card.stbl_board = [...players].sort((a, b) => (b.pts || 0) - (a.pts || 0));
  return card;
}

// ---------------------------------------------------------------- seasons: standings for a group across rounds
/**
 * Who a table counts: `memberIds` are golfer ids, or [id, since] pairs that count a golfer only on cards dated
 * `since` or later (or ids carrying such a map as `.since`, as tableMembers gives them). Shaped like a Set, so
 * anything that takes one takes this.
 */
export function memberSet(memberIds) {
  const since = new Map(), dated = (memberIds && memberIds.since) || new Map();
  for (const m of memberIds || []) if (Array.isArray(m)) since.set(m[0], m[1] || ""); else since.set(m, dated.get(m) || "");
  return { has: (id, date) => since.has(id) && (!since.get(id) || String(date || "") >= since.get(id)) };
}

/**
 * `results` is a list of computed rounds (M) with `.id`; `memberIds` the roster ids in the group; `bestN` 0 for all.
 * Only members count, so a guest never changes the table. Returns rows sorted by running total then average.
 */
export function standings(results, memberIds, bestN = 0) {
  const members = memberSet(memberIds);
  const rows = new Map();
  const roundsIn = [];
  for (const M of leagueCards(results)) {
    const mine = M.players.filter(p => p.id !== null && members.has(p.id, M.date));
    if (!mine.length) continue;
    roundsIn.push(M);
    const best = Math.max(...mine.map(p => p.pts));
    for (const p of mine) {
      if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, rounds: [], wins: 0, gross_topar: [], hi: p.hi });
      const r = rows.get(p.id);
      r.name = p.name;
      r.hi = p.hi;
      r.rounds.push({ round: p.roundId ?? M.id, name: M.name, date: M.date, pts: p.pts, gross: p.gross, topar: p.topar, net: p.net });
      if (p.pts === best) r.wins += 1;
    }
  }
  const out = [...rows.values()].map(r => {
    const pts = r.rounds.map(x => x.pts);
    const sortedPts = [...pts].sort((a, b) => b - a);
    const counted = bestN > 0 ? sortedPts.slice(0, bestN) : sortedPts;
    return {
      ...r, played: pts.length, total: sum(pts), counted: sum(counted), counted_n: counted.length,
      avg: pts.length ? sum(pts) / pts.length : 0, best: pts.length ? Math.max(...pts) : 0,
    };
  });
  out.sort((a, b) => b.counted - a.counted || b.avg - a.avg || b.best - a.best || a.name.localeCompare(b.name));
  placeDown(out, r => [-r.counted, -r.avg, -r.best]);   // level on everything but the name: a shared place
  return { rows: out, rounds: roundsIn, bestN };
}

/**
 * Stroke play league: strokes taken against par, no handicap, scaled to 18 holes (a nine counts double), and ranked
 * on the average of the rounds counted (the best N, or all), lowest first; equal averages go to more rounds.
 * A round without a return (a late start) counts as played with no score: it is in `nr`, never in the average.
 */
export function strokeStandings(results, memberIds, bestN = 0) {
  const members = memberSet(memberIds);
  const rows = new Map();
  const cards = leagueCards(results);
  for (const M of cards) {
    const mine = M.players.filter(p => p.id !== null && members.has(p.id, M.date));
    if (!mine.length) continue;
    const returned = mine.filter(p => p.topar !== null);
    const best = returned.length ? Math.min(...returned.map(p => p.topar)) : null;
    for (const p of mine) {
      if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, rounds: [], wins: 0, nr: 0 });
      const r = rows.get(p.id);
      r.name = p.name;
      if (p.topar === null) { r.nr += 1; continue; }
      const holes = p.scores.length;
      r.rounds.push({ round: p.roundId ?? M.id, name: M.name, date: M.date, gross: p.gross, topar: p.topar, holes, per18: p.topar * 18 / holes });
      if (p.topar === best) r.wins += 1;
    }
  }
  const avg = xs => xs.length ? sum(xs) / xs.length : null;
  const out = [...rows.values()].map(r => {
    const tp = r.rounds.map(x => x.per18).sort((a, b) => a - b);
    const counted = bestN > 0 ? tp.slice(0, bestN) : tp;
    return { ...r, played: tp.length, counted: avg(counted), counted_n: counted.length, avg: avg(tp), best: tp.length ? tp[0] : null };
  });
  out.sort((a, b) => (b.played > 0) - (a.played > 0) || (a.counted ?? 0) - (b.counted ?? 0) || b.played - a.played ||
    (a.best ?? 99) - (b.best ?? 99) || a.name.localeCompare(b.name));
  placeDown(out, r => [r.played > 0 ? 0 : 1, r.counted ?? 0, -r.played, r.best ?? 99]);
  return { rows: out, rounds: cards, bestN };
}

/**
 * What one hole is worth to a player in a given currency, lowest wins:
 *   "net"    net strokes -- ordinary golf matchplay.
 *   "points" Stableford points, negated. Points floor at zero, so two blow-ups halve the hole
 *            where net strokes would still separate them.
 *   "gross"  strokes as they were taken, handicaps ignored.
 */
const holeValue = (p, h, basis) => basis === "points" ? -p.hpts[h] : basis === "gross" ? p.scores[h] : p.nets[h];
/** A whole round in the same currency as it is read, and again as a value where lowest wins. */
const roundScore = (p, basis) => basis === "points" ? p.pts : basis === "gross" ? p.gross : p.net;
const roundValue = (p, basis) => basis === "points" ? -p.pts : roundScore(p, basis);

/**
 * One match, hole by hole, in the currency `basis` names (see `holeValue`).
 * A hole only one of them returned goes to the other. Returns holes up for a (negative = b up).
 */
export function matchResult(pa, pb, basis = "net") {
  const t = matchTally(pa, pb, basis);
  return { up: t.won - t.lost, holes: t.won + t.halved + t.lost };
}

/** The holes of one match as a's won, halved and lost (see `matchResult`). */
export function matchTally(pa, pb, basis = "net") {
  let won = 0, halved = 0, lost = 0;
  for (let h = 0; h < pa.nets.length; h++) {
    const na = pa.nets[h] === null, nb = pb.nets[h] === null;
    if (na && nb) continue;
    if (na) { lost++; continue; }
    if (nb) { won++; continue; }
    const x = holeValue(pa, h, basis), y = holeValue(pb, h, basis);
    if (x < y) won++; else if (y < x) lost++; else halved++;
  }
  return { won, halved, lost };
}

/**
 * The games a card's match rounds hold: each league player on one side against each on the other, never a
 * partner. `s` and `up` are from `a`'s side; `up` is the holes the match was won by when it ended.
 */
export function matchGames(card, members) {
  const out = [];
  for (const m of card.matches || []) {
    const s = m.up > 0 ? 1 : m.up < 0 ? 0 : 0.5;
    for (const a of m.players.A) for (const b of m.players.B) {
      if (a.id === b.id || !members.has(a.id, card.date) || !members.has(b.id, card.date)) continue;
      out.push({ a, b, s, up: m.up, match: m });
    }
  }
  return out;
}

/** Match play's own record per player, off the match rounds alone: matches and holes won, halved and lost. */
export function matchRecords(results, memberIds) {
  const members = memberSet(memberIds);
  const rows = new Map();
  for (const card of leagueCards(results)) for (const m of card.matches || []) for (const k of ["A", "B"]) {
    const sign = k === "A" ? 1 : -1;
    m.players[k].forEach(({ id, name }) => {
      if (!members.has(id, card.date)) return;
      if (!rows.has(id)) rows.set(id, { id, name, played: 0, won: 0, halved: 0, lost: 0, holesWon: 0, holesHalved: 0, holesLost: 0 });
      const r = rows.get(id), up = sign * m.up;
      r.played++;
      if (up > 0) r.won++; else if (up < 0) r.lost++; else r.halved++;
      for (const h of m.holes.filter(x => x.counted)) {
        if (h.winner === "halved") r.holesHalved++; else if (h.winner === k) r.holesWon++; else r.holesLost++;
      }
    });
  }
  return rows;
}

/**
 * Matchplay league: every pair who shared a round played a match hole by hole, on strokes taken unless
 * `basis` says Stableford points. `win` and `draw` set what a result is worth, so the same maths gives a
 * golf matchplay table (2 and 1) or a football one (3 and 1).
 */
export function matchStandings(results, memberIds, win = 2, draw = 1, basis = "gross") {
  const members = memberSet(memberIds);
  const rows = new Map();
  const row = p => { if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, played: 0, won: 0, drawn: 0, lost: 0, up: 0 }); const r = rows.get(p.id); r.name = p.name; return r; };
  const cards = leagueCards(results);
  for (const M of cards) {
    const mine = M.players.filter(p => p.id !== null && members.has(p.id, M.date));
    for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) {
      if (mine[i].id === mine[j].id) continue;  // two goes on the same day is not a match against yourself
      const { up, holes } = matchResult(mine[i], mine[j], basis);
      if (!holes) continue;
      const a = row(mine[i]), b = row(mine[j]);
      a.played++; b.played++; a.up += up; b.up -= up;
      if (up > 0) { a.won++; b.lost++; } else if (up < 0) { b.won++; a.lost++; } else { a.drawn++; b.drawn++; }
    }
    // a match that was played counts as it was played, whatever this table settles a stroke round on
    for (const g of matchGames(M, members)) {
      const a = row(g.a), b = row(g.b);
      a.played++; b.played++; a.up += g.up; b.up -= g.up;
      if (g.up > 0) { a.won++; b.lost++; } else if (g.up < 0) { b.won++; a.lost++; } else { a.drawn++; b.drawn++; }
    }
  }
  const out = [...rows.values()].map(r => ({ ...r, points: win * r.won + draw * r.drawn }));
  out.sort((a, b) => b.points - a.points || b.up - a.up || b.won - a.won || a.name.localeCompare(b.name));
  placeDown(out, r => [-r.points, -r.up, -r.won]);
  return { rows: out, rounds: cards, win, draw, basis };
}

// The classic Formula 1 points table: winning a round is worth far more than turning up.
export const GP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

/**
 * The day's finishing order among a league's own players, so a guest never takes a position off them.
 * On Stableford that is the round's own board, countback and all; on net strokes it is net against par
 * with the same countback run on net scores, and a player without a card is not in the order at all.
 */
function gpBoard(M, members, basis) {
  const mine = M.stbl_board.filter(p => p.id !== null && members.has(p.id, M.date));
  const key = dayKey(M, basis);
  if (basis !== "net" && basis !== "gross") return { order: mine, nr: [], key };
  const returned = mine.filter(p => p[basis === "net" ? "net" : "topar"] !== null && !p.nr);
  return { order: [...returned].sort((a, b) => cmpTuple(key(a), key(b))), nr: mine.filter(p => !returned.includes(p)), key };
}

/**
 * What ranks a day's golfers on `basis` ("points", "net" or "gross"), lowest first, countback and all: golfers
 * level on all of it share a place. Gross is to par, so a card off a tee with another par is not behind before it starts.
 */
export function dayKey(M, basis) {
  const [total, holes, sign] = basis === "net" ? ["net", "nets", 1] : basis === "gross" ? ["topar", "scores", 1] : ["pts", "hpts", -1];
  const n = M.n, segments = M.segments || [], back = [...Array(n || 0).keys()].reverse();
  return p => !p[holes] ? [sign * (p[total] ?? 0)]
    : [sign * p[total], ...segments.map(k => sign * sum(p[holes].slice(n - k))), ...back.map(h => sign * p[holes][h])];
}

/** `level` golfers sharing `place` each take the average of the points for the places they cover, to a tenth: T1 of two is (25 + 18) / 2. */
export const gpShare = (table, place, level = 1) =>
  Math.round(sum([...Array(level).keys()].map(k => table[place - 1 + k] ?? 0)) / level * 10) / 10;

/**
 * Grand Prix scoring: each round hands out points by finishing position, as Formula 1 does, so one
 * good day counts for more than being steadily mid-table. `basis` is what settles the day: "points"
 * the Stableford board, "gross" strokes taken, "net" net score. A small turnout still gives the winner full points.
 */
export function gpStandings(results, memberIds, bestN = 0, table = GP_POINTS, basis = "points") {
  const members = memberSet(memberIds);
  const rows = new Map();
  const cards = leagueCards(results);
  const row = p => {
    if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, scores: [], wins: 0, best: 0, nr: 0 });
    const r = rows.get(p.id);
    r.name = p.name;
    return r;
  };
  for (const M of cards) {
    const { order, nr, key } = gpBoard(M, members, basis);
    for (const p of nr) row(p).nr += 1;   // no card, no position, no points
    const placed = sharedPlaces(order, key);
    placed.forEach((x, i) => {
      const r = row(order[i]);
      const pts = gpShare(table, x.place, placed.filter(y => y.place === x.place).length);
      r.scores.push(pts);
      if (x.place === 1) r.wins += 1;
      r.best = Math.max(r.best, pts);
    });
  }
  const tenths = v => Math.round(v * 10) / 10;
  const out = [...rows.values()].map(r => {
    const sorted = [...r.scores].sort((a, b) => b - a);
    const counted = bestN > 0 ? sorted.slice(0, bestN) : sorted;
    return { ...r, played: r.scores.length, total: tenths(sum(r.scores)), counted: tenths(sum(counted)), counted_n: counted.length,
      avg: r.scores.length ? sum(r.scores) / r.scores.length : 0 };
  });
  out.sort((a, b) => b.counted - a.counted || b.wins - a.wins || b.best - a.best || a.name.localeCompare(b.name));
  placeDown(out, r => [-r.counted, -r.wins, -r.best]);
  return { rows: out, rounds: cards, bestN, table, basis };
}

// Majors from this day settle a trophy tied on the total on extra holes; majors played before it keep the countback they were decided on
export const PLAYOFFS_FROM = "2026-12-02";

// M.playoffs is set on a major's day, and null off one or on a society site's fixture (its site confirms the champions); a play-off
// set up for other golfers than `tied` (a score corrected since) is stale
export function playoffRun(M, basis, tied) {
  if (!M.playoffs || String(M.date || "") < PLAYOFFS_FROM || tied.length < 2) return null;
  const ids = tied.map(p => String(p.id)), P = M.playoffs[basis];
  const same = !!P && Array.isArray(P.players) && P.players.length === ids.length && ids.every(id => P.players.includes(id));
  const holes = same && Array.isArray(P.holes) ? P.holes : [];
  let alive = ids;
  const out = [];
  for (const h of holes) {
    const s = alive.map(id => Number((h && h.strokes || {})[id]));
    if (alive.length < 2 || s.some(x => !(x > 0))) break;
    const best = Math.min(...s);
    out.push(alive.filter((_, i) => s[i] > best));
    alive = alive.filter((_, i) => s[i] === best);
  }
  return { basis, players: ids, holes: holes.slice(0, out.length), next: holes[out.length] || null, out, alive,
    winner: alive.length === 1 ? alive[0] : null, stale: !!P && !same };
}

// still in (or the winner) share 1st with no countback; those out go last-out first, a drop shared by two split on countback.
// A society site's confirmed champions (M.champions[basis], golfer ids) hold 1st whatever the card says.
export function titlePlaces(M, basis, rows, key, inTitle = () => true) {
  const named = M.champions && M.champions[basis];
  if (Array.isArray(named) && named.length) {
    const won = rows.filter(p => named.includes(String(p.id))), rest = sharedPlaces(rows.filter(p => !won.includes(p)), key);
    return [...won.map(p => ({ ...p, place: 1, tied: won.length > 1 })), ...rest.map(p => ({ ...p, place: p.place + Math.max(won.length, 1) }))];
  }
  const eligible = rows.filter(inTitle), top = eligible.length ? key(eligible[0])[0] : null;
  const run = playoffRun(M, basis, eligible.filter(p => key(p)[0] === top));
  if (!run) return sharedPlaces(rows, key);
  const stage = p => { const i = run.out.findIndex(o => o.includes(String(p.id))); return i < 0 ? 0 : run.out.length - i; };
  // a guest level at the top can never take the trophy, so goes after everyone in the play-off
  const k = p => !run.players.includes(String(p.id)) ? key(p)[0] === top ? [top, run.out.length + 1, ...key(p).slice(1)] : key(p)
    : stage(p) ? [top, stage(p), ...key(p).slice(1)] : [top, 0];
  return Object.assign(sharedPlaces([...rows].sort((a, b) => cmpTuple(k(a), k(b))), k), { playoff: run });
}

// a team's members as the model works its handicap out from them; none at all when one of them is not on the board
const seatsOf = (ids, entriesIn) => {
  const seats = (ids || []).map(id => id && entriesIn.find(x => x.id === id));
  return seats.length && seats.every(Boolean) ? seats.map(m => ({ hi: m.hi, tee: m.tee, gender: m.gender || "m", courseHandicap: m.courseHandicap })) : null;
};

export function buildRound(P, r, entriesIn, scoresIn, course, final = true) {
  const n = course.n || (course.par || []).length;
  const entries = entriesIn.map(e => {
    const scores = new Array(n).fill(null);
    for (const s of scoresIn) if (s.id === e.id && s.hole < n) scores[s.hole] = s.strokes;
    return { id: e.id, name: e.name, hi: e.hi, tee: e.tee, gender: e.gender || "m", group: e.group || 1, courseHandicap: e.courseHandicap, scores, penalties: e.penalties || [], fromHole: e.fromHole || 1,
      side: e.side || null, role: e.role || "player", members: e.members || [],
      // a team's members by the ids the board gives them, so a scramble match counts for each of them
      memberIds: e.role === "team" ? (e.memberIds || (e.members || []).map(n => (entriesIn.find(x => x.role === "member" && x.name === n) || {}).id)).filter(Boolean) : null,
      memberSeats: e.role === "team" ? seatsOf(e.memberIds, entriesIn) : null };
  });
  // a scramble team scores and its members do not, the way the app reads its own cards
  const M = Object.assign(computeLeaving(course, { format: r.format || "stableford", name: r.name, date: r.date, defaultTee: r.defaultTee, allowance: r.allowance || 100, final, net: !!r.net, pickup: r.pickup || null,
    entries: entries.filter(e => e.role !== "member") }), { id: r.id });
  // a board that keeps handicaps off sends no index, so the server says why it could not give a course handicap
  for (const x of M.left) { const e = entriesIn.find(y => y.id === x.id && y.noHandicap); if (e) x.why = `${x.name}: ${e.noHandicap}`; }
  return M;
}

/**
 * A society's board (the public board's payload, and a society site's) as its tables count it: a team plays only a scramble
 * match it won or lost, a member only through a team, and each round keeps whether its day is a major there and its
 * play-offs (formats.js majorFacts on a phone). A round whose course is unknown, or that cannot be scored, is left out.
 * `courseOf(slug)` finds a course; by default the payload's own.
 */
export function boardRounds(P, courseOf = slug => { const k = (P.courses || []).find(x => x.slug === slug); return k && k.data ? { ...k.data, slug } : null; }) {
  const Ms = [];
  for (const r of P.rounds) {
    const course = courseOf(r.course);
    if (!course) continue;
    const teams = String(r.format || "").startsWith("scramblematch");
    try {
      const M = buildRound(P, r, P.entries.filter(e => e.roundId === r.id && (teams || e.role !== "team")), P.scores.filter(s => s.roundId === r.id), course);
      Ms.push(Object.assign(M, { major: Number(r.major) || 0, playoffs: r.playoffs || null, champions: r.champions || null }));
    } catch (e) { console.warn("board: round left out", r.id, e.message); }
  }
  return Ms;
}

/**
 * The Majors table: every major (a card with `major` set) has two trophies, the Stableford one on points and the gross
 * one on strokes taken (off `M.gross`, so a golfer without a handicap can still win it), each settled by titlePlaces;
 * ordinary days count for nothing here. The table places on trophies alone, so golfers level on them share a place;
 * Stableford trophies and then majors played only order the rows within it.
 */
export function majorsStandings(results, memberIds) {
  const members = memberSet(memberIds);
  const rows = new Map();
  const row = p => {
    if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, days: new Set(), stbl: 0, gross: 0, pts: [] });
    const r = rows.get(p.id);
    r.name = p.name;
    return r;
  };
  // only the deciding rounds make a major's cards, so a lead-in stage on the same loop that day never shares their boards
  const deciders = results.filter(decidesMajor), cards = leagueCards(deciders);
  // a major played in stages is its event: a player of any of its stages played it once
  const majorKey = M => M.eventId || (M.key ?? M.id);
  const crown = (M, basis, field) => {
    const { order, nr, key } = gpBoard(M, members, basis);
    for (const p of [...order, ...nr]) row(p).days.add(majorKey(M));
    for (const x of titlePlaces(M, basis, order, key)) if (x.place === 1) row(x)[field] += 1;
    return order;
  };
  for (const M of cards) for (const p of crown(M, "points", "stbl")) row(p).pts.push(p.pts);
  for (const M of leagueCards(deciders.map(grossRound))) crown(M, "gross", "gross");
  // decided in match play, a major has one title, its handicap one (the site's net title): each match won on its deciding card
  for (const M of cards) for (const m of M.matches || []) for (const k of ["A", "B"]) for (const p of m.players[k]) {
    if (p.id === null || p.id === undefined || !members.has(p.id, M.date)) continue;
    row(p).days.add(majorKey(M));
    if (m.result && m.leader === k) row(p).stbl += 1;
  }
  for (const M of results) if (Number(M.major) === MAJOR_LEAD && M.eventId) for (const p of golfersOf(M)) if (p.id !== null && p.id !== undefined && members.has(p.id, M.date)) row(p).days.add(M.eventId);
  const out = [...rows.values()].map(({ days, pts, ...r }) => ({ ...r, played: days.size, wins: r.stbl + r.gross,
    counted: r.stbl + r.gross, best: pts.length ? Math.max(...pts) : 0, avg: pts.length ? sum(pts) / pts.length : 0 }));
  out.sort((a, b) => b.counted - a.counted || b.stbl - a.stbl || b.played - a.played || a.name.localeCompare(b.name));
  placeDown(out, r => -r.counted);
  return { rows: out, rounds: cards, bestN: 0 };
}

// The rating is the number shown: it starts at 0 and never goes below it. Every day is worth the same K; a newcomer
// needs no bigger one, since beating players rated far above already moves them most (E).
// `loss`: a game that costs points costs this share of it, so every game adds to the field and even results still climb.
export const ELO = { start: 0, k: 100, scale: 400, loss: 0.75 };
// A society's own numbers (leagues.elo): K a day, and a normal win in Stableford points, strokes and holes; each from
// its list, so the words on every screen stay true, and anything else is the default.
export const ELO_KS = [50, 75, 100, 150, 200];
export const ELO_WINS = { points: [2, 3, 4, 5, 6], strokes: [2, 3, 3.5, 4, 5, 6], holes: [1, 2, 3, 4] };
const pickOf = (list, x, d) => list.includes(Number(x)) ? Number(x) : d;
export const eloSetting = x => ({ k: pickOf(ELO_KS, x && x.k, ELO.k), points: pickOf(ELO_WINS.points, x && x.points, ELO_TYPICAL.points),
  strokes: pickOf(ELO_WINS.strokes, x && x.strokes, ELO_TYPICAL.gross), holes: pickOf(ELO_WINS.holes, x && x.holes, ELO_TYPICAL.match) });
/** The typical margin of each game under a society's setting, as eloMarginParts reads it. */
export const eloTypical = e => ({ points: e.points, gross: e.strokes, net: e.strokes, netmatch: e.holes, match: e.holes, played: e.holes });
// The combined table: Stableford 0.6 and stroke play 0.2, the net and the gross match 0.1 each, so the games with the
// handicap count 0.7 and the ones without 0.3 (DESIGN-RULES, 29 Dec 2026).
export const ELO_WEIGHTS = { points: 0.6, gross: 0.2, netmatch: 0.1, match: 0.1 };
// In the combined table a game without the handicap counts at most a normal win (M's m held to this), however big:
// between a 23 and a 43 handicap ten strokes is an ordinary day, and at 2 stroke play outweighed Stableford.
// The one-game tables keep 2, since there every game is settled the same way.
export const ELO_GROSS_CAP = 1;
export const ELO_GROSS_GAMES = ["gross", "match", "played"];
// A match play round in the combined table: one way of comparing two golfers, so a little under a round's four.
export const ELO_MATCH_ROUND = 0.75;
// The tables a match play round registers in (screens/formats.js, and a society's site); every other table never sees one.
export const MATCH_TABLES = ["match", "matchpts", "soccer", "soccerpts", "elo", "elomatch"];
export const readsMatches = kind => MATCH_TABLES.includes(kind);

// ---------------------------------------------------------------- a society's tables
// How a society's rounds become its tables and its days' boards, for the app's screens (screens/formats.js) and for a
// society's own site, which load this file rather than keep a copy of the sums.
export const GP_BASIS = { gp: "points", gpstroke: "gross" };
// every match table not on Stableford goes hole by hole on strokes taken, never on handicap
export const MATCH_BASIS = { match: "gross", matchpts: "points", soccer: "gross", soccerpts: "points" };
export const ELO_BASIS = { elo: "all", elopts: "points", elostroke: "gross", elomatch: "match" };

// the Majors table reads a match that decides a major, and no other
export const forKind = (Ms, kind) => readsMatches(kind) ? Ms : Ms.filter(M => !isMatchFormat(M.format) || (kind === "majors" && decidesMajor(M)));

/** The tables that count no handicap: a golfer left out for want of one still plays in them, off M.gross. */
export const GROSS_KINDS = new Set(["stroke", "gpstroke", "match", "soccer", "elostroke", "elomatch"]);
export const forTable = (Ms, kind) => GROSS_KINDS.has(kind) ? Ms.map(grossRound) : Ms;

/** Rows of a society's golfers with erased ones numbered (apartRemoved) and two of one name given `twin` (markTwins), as every table numbers them. */
export const numbered = (rows, MsIn) => { const Ms = forTable(MsIn, "stroke"); return markTwins(apartRemoved(rows, Ms), Ms); };

/** The standings for one way of scoring a league. Every screen and every poster goes through here. */
export function standingsFor(g, MsIn, members, kind) {
  const Sx = tableFor(g, forKind(forTable(MsIn, kind), kind), members, kind);
  return { ...Sx, rows: numbered(Sx.rows, MsIn) };
}

function tableFor(g, Ms, members, kind) {
  if (kind === "stroke") return strokeStandings(Ms, members, g.bestN);
  if (kind in GP_BASIS) return gpStandings(Ms, members, g.bestN, GP_POINTS, GP_BASIS[kind]);
  if (kind in MATCH_BASIS) return matchStandings(Ms, members, kind.startsWith("soccer") ? 3 : 2, 1, MATCH_BASIS[kind]);
  if (kind in ELO_BASIS) return eloStandings(Ms, members, ELO_BASIS[kind], null, majorSetting(g.majorElo), eloSetting(g.elo));
  if (kind === "majors") return majorsStandings(Ms, members);
  return standings(Ms, members, g.bestN);
}

/** What a round is settled on in each way of scoring: Stableford points, net strokes, or strokes taken. */
export const dayBasis = kind => GP_BASIS[kind] || MATCH_BASIS[kind] || (kind === "elomatch" || kind === "elostroke" || kind === "stroke" ? "gross" : "points");

/**
 * One day's board in the league's own currency. A football-table or stroke-play league whose day is read off
 * the Stableford board crowns the wrong player in the largest type on the screen, so the sort follows the
 * league.
 */
export function dayBoard(kind, card) {
  const basis = dayBasis(kind);
  const rows = [...(card.stbl_board || [])], key = dayKey(card, basis);
  if (basis === "points") return { basis, rows, value: p => String(p.pts), unit: "pts", key };
  const par = card.course_par ?? 0;
  const net = p => basis === "gross" ? p.topar ?? null : p.net === null || p.net === undefined ? null : p.net - par;
  const back = p => net(p) === null || p.nr;
  rows.sort((a, b) => back(a) - back(b) || (back(a) ? 0 : cmpTuple(key(a), key(b))));
  return { basis, rows, value: p => net(p) === null ? "NR" : fmtToPar(net(p)), unit: basis === "gross" ? "gross" : "net", key: p => back(p) ? null : key(p) };
}

/** Who won the day: everyone on the first place. */
export const dayWinners = board => board.filter(p => p.place === 1);
/** One day ranked on `kind` as the society sees it: [its board, the society's golfers and guests placed on it, the trophy's play-off or null]. */
export function rankedDay(kind, cardIn, Ms, members) {
  const card = tableCard(kind, cardIn, Ms), D = dayBoard(kind, card), on = memberSet(members);
  const board = D.rows.filter(p => p.id === null || on.has(p.id, card.date)), done = board.filter(p => D.key(p) !== null);
  // a guest can be on the board but never take a society's trophy
  const placed = D.basis === "points" || D.basis === "gross" ? titlePlaces(card, D.basis, done, D.key, p => p.id !== null) : sharedPlaces(done, D.key);
  return [D, numbered([...placed, ...board.filter(p => D.key(p) === null).map(p => ({ ...p, place: null, tied: false }))], Ms), placed.playoff || null];
}

// a day's card off the rounds a table reads, so a gross board has the golfers with no index the gross table counts
const tableCards = new WeakMap();
function tableCard(kind, c, Ms) {
  if (!GROSS_KINDS.has(kind) || !Ms.some(M => M.gross)) return c;
  if (!tableCards.has(Ms)) tableCards.set(Ms, leagueCards(forTable(Ms, kind)));
  return dayCard(tableCards.get(Ms), String(c.key ?? c.id)) || c;
}

// A round's mark in a society (league_rounds.major): 0 an ordinary day, MAJOR_DECIDES a major's card that decides it, MAJOR_LEAD
// one of its stages that sends players or scores on to a later one (a seeding or qualifying round): it hands out no trophies.
export const MAJOR_DECIDES = 1, MAJOR_LEAD = 2;
export const decidesMajor = M => !!M.major && Number(M.major) !== MAJOR_LEAD;
/** A day's mark from its cards': deciding when any card decides, a lead-in when all of them lead on. */
export const majorOfDay = Ms => Ms.some(decidesMajor) ? MAJOR_DECIDES : Ms.some(M => M.major) ? MAJOR_LEAD : 0;

// What a major counts for in a society's Elo, its organisers' setting: `weight` times an ordinary day, on the whole day
// (`counts` "day": everyone's gains and losses) or on what whoever topped a game's board won in it ("won"). Weight 1 is no
// different. `stages` "all" counts every stage of a major so; "final" only the ones that decide it, a lead-in not at all.
export const MAJOR_WEIGHTS = [1, 1.5, 2, 3];
export const majorSetting = x => ({ weight: MAJOR_WEIGHTS.includes(Number(x && x.weight)) ? Number(x.weight) : 1, counts: x && x.counts === "won" ? "won" : "day",
  stages: x && x.stages === "final" ? "final" : "all" });

/** A round as the tables that count no handicap read it (`M.gross`, golfers with no index played off scratch), its day's facts kept. */
export const grossRound = M => M.gross ? { ...M.gross, id: M.id, major: M.major, playoffs: M.playoffs, champions: M.champions } : M;

/**
 * A round's mark in a society as every table counts it (0, MAJOR_DECIDES or MAJOR_LEAD): every day of a society of majors
 * alone; else its organisers' mark, and in a society with a site only once the site has announced or recorded the day's
 * fixture (`row.fixture`, the Worker's). The app, the public board and the Worker all decide it here.
 */
export const majorMarkOf = (layout, site, row) => layout === "majors" ? Number(row && row.major) || MAJOR_DECIDES
  : !row || !Number(row.major) || (site && !(row.fixture && !row.fixture.draft)) ? 0 : Number(row.major);

/**
 * One pair's verdict in one currency: `s` is 1, ½ or 0 for `pa`, `d` the margin in strokes, points or holes
 * (null when only one of them returned a card, so there is no margin to read). Null when there is no game.
 */
function eloGame(pa, pb, basis) {
  if (basis === "match" || basis === "netmatch") {
    // "match" is strokes taken on each hole, no handicap, as a real match is played; "netmatch" each hole on net
    const { up, holes } = matchResult(pa, pb, basis === "match" ? "gross" : "net");
    return holes ? { s: up > 0 ? 1 : up < 0 ? 0 : 0.5, d: up, n: pa.nets.length } : null;
  }
  const n = (pa.scores || pa.nets || []).length || 18;
  if (basis === "points") return { s: pa.pts > pb.pts ? 1 : pa.pts < pb.pts ? 0 : 0.5, d: pa.pts - pb.pts, n };
  // "gross" is strokes taken, handicaps ignored, so it does not repeat the Stableford table's handicap;
  // "net" stays for anything older that asks for it. One card is one loop, so neither needs par taken off.
  const field = basis === "gross" ? "gross" : "net";
  const na = pa[field] ?? null, nb = pb[field] ?? null;
  if (na === null && nb === null) return null;
  if (na === null || nb === null) return { s: na === null ? 0 : 1, d: null, n };
  return { s: na < nb ? 1 : na > nb ? 0 : 0.5, d: nb - na, n };
}

// The margin that counts as a typical win (M = 1) in each game, over 18 holes; a nine expects half of it.
export const ELO_TYPICAL = { points: 4, gross: 3.5, net: 3.5, netmatch: 2, match: 2, played: 2 };

/**
 * How much a margin counts. `d` is read against the game's typical margin for the holes played, on a log curve from
 * ½ (a draw or a narrow win) to `most`: 2 (five times typical or more), or ELO_GROSS_CAP where the combined table asks. `lead` is the winner's rating minus the loser's: a
 * favourite winning big is what the ratings expected, an underdog winning big is not, so M shrinks or grows by
 * 2.2 / (lead / 1000 + 2.2), as FiveThirtyEight's football ratings do, with the lead held to ±1000.
 */
export function eloMarginParts(d, basis = "points", holes = 18, lead = 0, typical = ELO_TYPICAL, most = 2) {
  if (d === null) return { t: null, m: 1, f: 1, M: 1, most };
  const t = (typical[basis] ?? 4) * (holes || 18) / 18;
  const m = Math.min(most, Math.max(0.5, Math.log(1 + 3 * Math.abs(d) / t) / Math.log(4)));
  const f = 2.2 / (Math.max(-1000, Math.min(1000, lead)) * 0.001 + 2.2);
  return { t, m, f, M: m * f, most };
}
export const eloMargin = (...a) => eloMarginParts(...a).M;
export const eloExpected = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / ELO.scale));

const firsts = (rows, key) => {
  const best = rows.length ? rows.map(key).reduce((a, b) => cmpTuple(a, b) <= 0 ? a : b) : null;
  return new Set(rows.filter(r => cmpTuple(key(r), best) === 0).map(r => r.id));
};

/**
 * Who topped each game's board on a major's card, as the game `b` asks: Stableford, gross or net on the day's board with
 * its countback; a match (gross or net, each pair) or a match play round on matches won, then holes up. Level is shared.
 */
function majorWinners(M, members, duels) {
  const tallied = rows => firsts(rows, r => [-r.won, -r.up]);
  const pairs = b => tallied([...duels].map(([id, list]) => {
    const gs = list.flatMap(x => x.games.filter(g => g.b === b));
    return { id, won: gs.filter(g => g.s === 1).length, up: gs.reduce((t, g) => t + (g.d ?? 0), 0), n: gs.length };
  }).filter(r => r.n));
  const played = () => {
    const rows = new Map();
    for (const m of M.matches || []) for (const k of ["A", "B"]) for (const p of m.players[k]) {
      if (!members.has(p.id, M.date)) continue;
      if (!rows.has(p.id)) rows.set(p.id, { id: p.id, won: 0, up: 0 });
      const r = rows.get(p.id), up = (k === "A" ? 1 : -1) * m.up;
      r.won += up > 0 ? 1 : 0; r.up += up;
    }
    return tallied([...rows.values()]);
  };
  // a trophy's board goes to its play-off, as the day's page has it
  const board = b => { const { order, key } = gpBoard(M, members, b);
    return b === "points" || b === "gross" ? new Set(titlePlaces(M, b, order, key).filter(x => x.place === 1).map(x => x.id)) : firsts(order, key); };
  const seen = {};
  return b => seen[b] ??= b === "played" ? played() : b === "match" || b === "netmatch" ? pairs(b) : board(b);
}

/**
 * Elo over a league's days. Every pair of the league's players on a card played a game in each currency of
 * `basis` ("points", "gross", "net", "match", or "all" for ELO_WEIGHTS); winning is what decides the sign and the
 * margin decides the size. A player's day is K / (opponents) times the sum over opponents, so a field of
 * twenty moves nobody further than a two-ball. Days run in date order, every card of a day off the ratings
 * from before it; nothing is stored, so a change here recalculates every society.
 *
 * The rating is what a player sees, as `score` in whole points: it starts at 0 and never goes below 0, so at 0
 * a loss costs nothing. Not zero-sum: a game that costs points costs ELO.loss of it, so the field rises as it plays.
 *
 * On a major (a card with `major` set), `majors` (majorSetting) says what it counts for, and whether a lead-in stage counts at all: `weight` times everyone's day, or
 * `weight` times what whoever topped a game's board (majorWinners) won in it, a game anyone lost counting as on any other day.
 * `elo` (eloSetting) is the society's K and its normal wins; a change to it, like one to `majors`, counts back over every day.
 *
 * `trace` ({ id, date }) fills in that player's working for that day: `cards`, one per card they were on, each with
 * K, N, every opponent's E and games, and what a major added, then `before` and `after`. Nothing is recorded for anyone else.
 */
export function eloStandings(results, memberIds, basis = "all", trace = null, majors = null, elo = null) {
  const members = memberSet(memberIds);
  const weights = basis === "all" ? ELO_WEIGHTS : { [basis]: 1 };
  const setting = eloSetting(elo), typical = eloTypical(setting);
  const rows = new Map();
  const row = p => {
    if (!rows.has(p.id)) rows.set(p.id, { id: p.id, name: p.name, rating: ELO.start, score: 0, played: 0, won: 0, drawn: 0, lost: 0,
      peak: 0, last: null, lastDate: null, history: [] });
    const r = rows.get(p.id);
    r.name = p.name;
    return r;
  };
  // a major's lead-in stage stays out of the Elo when the society counts only the stages that decide one
  const cards = leagueCards(results).filter(M => !(majors && majors.stages === "final" && M.major && !decidesMajor(M)));
  const days = new Map();
  for (const M of cards) {
    const k = M.date || "";
    if (!days.has(k)) days.set(k, []);
    days.get(k).push(M);
  }
  for (const date of [...days.keys()].sort()) {
    const delta = new Map(), parts = new Map();
    for (const M of days.get(date)) {
      const mine = M.players.filter(p => p.id !== null && members.has(p.id, M.date));
      const duels = new Map();
      const duel = (me, them, games) => {
        if (!games.length) return;
        row(me); row(them);
        if (!duels.has(me.id)) duels.set(me.id, []);
        duels.get(me.id).push({ them: them.id, games, a: me, b: them });
      };
      for (const pa of mine) for (const pb of mine) {
        if (pa !== pb && pa.id !== pb.id) {
          duel(pa, pb, Object.entries(weights).map(([b, w]) => ({ ...eloGame(pa, pb, b), w, b })).filter(x => x.s !== undefined));
        }
      }
      // a match is the one game it was, on the holes it was won by; only the tables built for match play read it.
      const mw = basis === "all" ? ELO_MATCH_ROUND : 1;
      for (const g of basis === "all" || basis === "match" ? matchGames(M, members) : []) {
        const n = (g.match.holes || []).length || 18;
        duel(g.a, g.b, [{ s: g.s, d: g.up, n, w: mw, b: "played", margin: g.match.margin }]);
        duel(g.b, g.a, [{ s: 1 - g.s, d: -g.up, n, w: mw, b: "played", margin: g.match.margin }]);
      }
      const major = !!M.major && !!majors && majors.weight !== 1;
      const crowned = major && majors.counts === "won" ? majorWinners(M, members, duels) : null;
      for (const [id, list] of duels) {
        const ra = rows.get(id);
        const k = setting.k;
        // the same sum as one number, kept apart by the currency each game was settled in, so a day can say where it was won
        if (!parts.has(id)) parts.set(id, {});
        const split = parts.get(id);
        const seen = trace && id === trace.id && String(date) === trace.date ? { k, N: list.length, rating: ra.rating, opponents: [] } : null;
        let sum = 0;
        const own = {};
        for (const { them, games, a, b } of list) {
          const E = eloExpected(ra.rating, rows.get(them).rating);
          const ws = games.reduce((t, x) => t + x.w, 0);
          // a card's games share one whole game between them; a match play round keeps its own, smaller weight
          const w = games.some(x => x.b === "played") ? 1 : ws;
          const shown = [];
          const gap = ra.rating - rows.get(them).rating;
          for (const x of games) {
            const most = basis === "all" && ELO_GROSS_GAMES.includes(x.b) ? ELO_GROSS_CAP : 2;
            const P = eloMarginParts(x.d, x.b, x.n, x.s === 1 ? gap : x.s === 0 ? -gap : 0, typical, most);
            const L = x.s < E ? ELO.loss : 1;
            const v = x.w * P.M * L * (x.s - E) / w;
            sum += v;
            own[x.b] = (own[x.b] || 0) + v;
            if (seen) shown.push({ b: x.b, w: x.w / w, s: x.s, d: x.d, n: x.n, t: P.t, m: P.m, f: P.f, M: P.M, most, L, v, margin: x.margin ?? null });
          }
          if (seen) {
            // the two cards as they were handed in, so the working can start from the golf rather than the sums
            const played = games.some(x => x.b === "played");
            const card = p => ({ gross: p.gross ?? null, pts: p.pts ?? null });
            const holes = !played && a.nets && b.nets ? { netmatch: matchTally(a, b, "net"), match: matchTally(a, b, "gross") } : null;
            seen.opponents.push({ id: them, name: rows.get(them).name, rating: rows.get(them).rating, E, games: shown, v: shown.reduce((t, x) => t + x.v, 0),
              played, mine: played ? null : card(a), theirs: played ? null : card(b), holes });
          }
          const s = games.reduce((t, x) => t + x.w * x.s, 0) / ws;
          if (s > 0.5) ra.won++; else if (s < 0.5) ra.lost++; else ra.drawn++;
        }
        const extra = {};
        if (major) for (const [b, v] of Object.entries(own)) if (!crowned || (v > 0 && crowned(b).has(id))) extra[b] = v * (majors.weight - 1);
        for (const [b, v] of Object.entries(own)) split[b] = (split[b] || 0) + k * (v + (extra[b] || 0)) / list.length;
        const won = sum + Object.values(extra).reduce((t, v) => t + v, 0);
        if (seen) { Object.assign(seen, { sum, major: major ? majors : null, extra, delta: k * won / list.length }); (trace.cards ||= []).push(seen); }
        delta.set(id, (delta.get(id) || 0) + k * won / list.length);
      }
    }
    // applied after the whole day, so the second loop of a Sunday is not played against the first loop's ratings
    for (const [id, d] of delta) {
      const r = rows.get(id);
      const was = r.score;
      if (trace && id === trace.id && String(date) === trace.date) Object.assign(trace, { before: r.rating, after: Math.max(0, r.rating + d), delta: d });
      r.rating = Math.max(0, r.rating + d); r.score = Math.round(r.rating); r.played++; r.last = r.score - was; r.lastDate = date || null;
      r.peak = Math.max(r.peak, r.score);
      // `parts` add up to `delta`; `change` is what the shown score did, which the floor at 0 can make smaller
      r.history.push({ date: date || null, rating: r.rating, score: r.score, delta: d, change: r.last, parts: parts.get(id) || {} });
    }
  }
  // alone on every card is nobody played, as in the match tables
  const out = [...rows.values()].filter(r => r.played);
  // equal whole points go to the unrounded rating, then to whoever has played more
  out.sort((a, b) => b.score - a.score || b.rating - a.rating || b.played - a.played || a.name.localeCompare(b.name));
  placeDown(out, r => [-r.score, -r.rating, -r.played]);
  return { rows: out, rounds: cards, basis };
}

/**
 * Two players in a league: every attached round they both played, and every way of comparing them --
 * points, net, gross, birdies, the holes, the match, the run of results at the end.
 * `basis` is the currency a round and a hole are settled in ("points", "net" or "gross"); the rest of
 * the numbers are there whichever is chosen. A round only one of them returned a card for goes to the
 * one who did, the way a hole does.
 */
export function headToHead(results, a, b, basis = "net") {
  const rounds = [];
  for (const M of leagueCards(results)) {
    // a card is the whole day, so a group each and never a word between them is still a meeting
    for (const pa of M.players.filter(p => p.id === a)) for (const pb of M.players.filter(p => p.id === b)) {
      const m = matchResult(pa, pb, basis);
      let holesA = 0, holesB = 0, halved = 0;
      for (let h = 0; h < pa.nets.length; h++) {
        const na = pa.nets[h] === null, nb = pb.nets[h] === null;
        if (na && nb) continue;
        if (na) { holesB++; continue; }
        if (nb) { holesA++; continue; }
        // settled the way matchResult settles a hole, so the tally and the running match never disagree
        const x = holeValue(pa, h, basis), y = holeValue(pb, h, basis);
        if (x < y) holesA++; else if (y < x) holesB++; else halved++;
      }
      // the round in the chosen currency: what the board shows, who took the day, and by how much
      const va = roundValue(pa, basis), vb = roundValue(pb, basis);
      const sa = roundScore(pa, basis), sb = roundScore(pb, basis);
      const winner = va === null && vb === null ? "tie" : va === null ? "b" : vb === null ? "a"
        : va < vb ? "a" : vb < va ? "b" : "tie";
      rounds.push({ id: pa.roundId ?? M.id, name: M.name, date: M.date, where: M.course.name, loop: M.course.loop || "",
        ptsA: pa.pts, ptsB: pb.pts, grossA: pa.gross, grossB: pb.gross, netA: pa.net, netB: pb.net,
        scoreA: sa, scoreB: sb,
        margin: va === null || vb === null ? null : Math.abs(va - vb),
        birdiesA: pa.counts[0], birdiesB: pb.counts[0], holesA, holesB, halved,
        winner, up: m.up, matchWinner: m.up > 0 ? "a" : m.up < 0 ? "b" : "tie" });
    }
  }
  rounds.sort((x, y) => (x.date || "").localeCompare(y.date || ""));
  const sumBy = k => rounds.reduce((s, r) => s + r[k], 0);
  const avg = k => rounds.length ? sumBy(k) / rounds.length : 0;
  const bestOf = (k, lowest) => {
    const xs = rounds.map(r => r[k]).filter(v => v !== null);
    return xs.length ? (lowest ? Math.min(...xs) : Math.max(...xs)) : null;
  };
  // Strokes only compare over the rounds where both of them returned a card.
  const both = rounds.filter(r => r.grossA !== null && r.grossB !== null);
  const avgBoth = k => both.length ? both.reduce((s, r) => s + r[k], 0) / both.length : null;
  const widest = who => rounds.filter(r => r.winner === who && r.margin !== null)
    .reduce((best, r) => !best || r.margin > best.margin ? r : best, null);
  // The run at the end of the list. A halved round breaks it, so a streak is always one name repeated.
  let streak = { who: null, n: 0 };
  for (let i = rounds.length - 1; i >= 0; i--) {
    const w = rounds[i].winner;
    if (w === "tie" || (streak.who && w !== streak.who)) break;
    streak = { who: w, n: streak.n + 1 };
  }
  return { rounds, streak,
    winsA: rounds.filter(r => r.winner === "a").length, winsB: rounds.filter(r => r.winner === "b").length,
    ties: rounds.filter(r => r.winner === "tie").length, ptsA: sumBy("ptsA"), ptsB: sumBy("ptsB"),
    avgPtsA: avg("ptsA"), avgPtsB: avg("ptsB"), bestPtsA: bestOf("ptsA", false), bestPtsB: bestOf("ptsB", false),
    avgGrossA: avgBoth("grossA"), avgGrossB: avgBoth("grossB"), bestGrossA: bestOf("grossA", true), bestGrossB: bestOf("grossB", true),
    avgNetA: avgBoth("netA"), avgNetB: avgBoth("netB"), bestNetA: bestOf("netA", true), bestNetB: bestOf("netB", true),
    birdiesA: sumBy("birdiesA"), birdiesB: sumBy("birdiesB"),
    holesA: sumBy("holesA"), holesB: sumBy("holesB"), holesHalved: sumBy("halved"), up: sumBy("up"),
    widestA: widest("a"), widestB: widest("b"),
    matchA: rounds.filter(r => r.matchWinner === "a").length, matchB: rounds.filter(r => r.matchWinner === "b").length, matchTies: rounds.filter(r => r.matchWinner === "tie").length };
}

// ---------------------------------------------------------------- statistics over a set of rounds
/**
 * The six ways a hole ends, good to bad. Kept to six so the distribution still reads as one ring;
 * the donut and every distribution bar in the app go in this order.
 */
export const SCORE_BUCKETS = [
  { key: "eagle", label: "Eagle or better", short: "Eagle+" },
  { key: "birdie", label: "Birdie", short: "Birdie" },
  { key: "par", label: "Par", short: "Par" },
  { key: "bogey", label: "Bogey", short: "Bogey" },
  { key: "double", label: "Double bogey", short: "Double" },
  { key: "triple", label: "Triple or worse", short: "Triple+" },
];

export function scoreBucket(delta) {
  return delta <= -2 ? 0 : delta === -1 ? 1 : delta === 0 ? 2 : delta === 1 ? 3 : delta === 2 ? 4 : 5;
}

/** Sample standard deviation: how far a player's rounds scatter around their own average. */
export function stdev(xs) {
  if (xs.length < 2) return null;
  const m = mean(xs);
  return Math.sqrt(sum(xs.map(x => (x - m) ** 2)) / (xs.length - 1));
}

/**
 * Every hole every one of these players has walked in these rounds, as one flat list. Each row carries
 * what the hole was (par, stroke index, how hard it ranks on its card) and what they did with it, so any
 * split -- by par, by difficulty, by player -- is one filter away. Holes nobody played (a late start) are
 * left out; a hole counted NO_SCORE is a hole that was walked and belongs in the numbers.
 */
export function statHoles(results, memberIds) {
  const members = memberSet(memberIds);
  const out = [];
  for (const M of leagueCards(results)) {
    const rank = siRanks(M.si);
    const where = M.course.name;
    for (const p of M.players) {
      if (p.id === null || !members.has(p.id, M.date)) continue;
      for (let h = 0; h < M.n; h++) {
        if (p.scores[h] === null) continue;
        out.push({
          pid: p.id, card: M.key ?? M.id, round: p.roundId ?? M.id, where, hole: h, label: M.labels[h], si: M.si[h],
          band: rank[h] <= M.n / 3 ? 0 : rank[h] > (2 * M.n) / 3 ? 2 : 1,  // hardest third, middle, easiest third
          par: p.par[h], score: p.scores[h], delta: p.deltas[h], pts: p.hpts[h], bucket: scoreBucket(p.deltas[h]),
          stat: p.stats ? p.stats[h] : null,   // so any split of these holes can be summarised the same way
          start: p.start_hole ?? 0,            // where they teed off, so the holes can be read in the order walked
        });
      }
    }
  }
  return out;
}

/** Counts and averages over a set of holes, split by par and by how hard the hole ranks on its card. */
function tally(hs) {
  const counts = new Array(SCORE_BUCKETS.length).fill(0);
  for (const h of hs) counts[h.bucket]++;
  const part = xs => ({
    holes: xs.length, avg: mean(xs.map(h => h.score)), vspar: mean(xs.map(h => h.delta)), pts: mean(xs.map(h => h.pts)),
    counts: SCORE_BUCKETS.map((_, k) => xs.filter(h => h.bucket === k).length),
  });
  const byPar = {};
  for (const par of [...new Set(hs.map(h => h.par))].sort((a, b) => a - b)) byPar[par] = part(hs.filter(h => h.par === par));
  // One line covers both the player and the field, since both come through here.
  return { ...part(hs), counts, byPar, bands: [0, 1, 2].map(b => part(hs.filter(h => h.band === b))),
    statline: statSummary(hs.map(h => h.stat)) };
}

/**
 * One player's line from one round, with what the rest of the league did that day beside it.
 * `place` is their position among the league's own players, as the league's tables take it, so a
 * guest can never take a win off a member; `splace` is where they came on the day among everyone.
 */
function roundLine(M, p, others, place, of) {
  const n = M.n, counts = new Array(SCORE_BUCKETS.length).fill(0);
  let chances = 0, backs = 0, blowups = 0;
  for (let h = 0; h < n; h++) {
    const d = p.deltas[h];
    if (d === null) continue;
    counts[scoreBucket(d)]++;
    if (d >= 2) blowups++;
    // bounce-back: the hole straight after dropping a shot, played in par or better
    if (d >= 1 && h + 1 < n && p.deltas[h + 1] !== null) { chances++; if (p.deltas[h + 1] <= 0) backs++; }
  }
  const half = Math.floor(n / 2);  // points a hole in each half: a nine and an eighteen only average together per hole
  const otherTopar = others.map(q => q.topar).filter(v => v !== null);
  return {
    id: p.roundId ?? M.id, card: M.key ?? M.id, name: M.name, date: M.date, where: M.course.name, loop: M.course.loop || "", n,
    pid: p.id, player: p.name, pts: p.pts, gross: p.gross, topar: p.topar, net: p.net, ph: p.ph, hi: p.hi,
    place, of, splace: p.splace, field: M.field, counts, holes: p.holes_played,
    penalties: p.penalty_total, counted10: p.filled.filter(Boolean).length,
    chances, backs, blowups, first: sum(p.hpts.slice(0, half)) / half, last: sum(p.hpts.slice(n - half)) / half,
    fieldPts: others.length ? mean(others.map(q => q.pts)) : null,
    fieldTopar: otherTopar.length ? mean(otherTopar) : null,
  };
}

/**
 * Everything the rounds of a league can say about the players in it: the field as a whole, and each
 * player both on their own and against the rest of the field on exactly the rounds they were there for.
 * `results` is a list of computed rounds (M) with `.id`, `memberIds` the league's own players, so a
 * guest never moves a number. Returns { rounds, holes, field, players } with players sorted by average
 * points. Everything on the Stats screen is read straight off this.
 */
export function leagueStats(results, memberIds) {
  const members = memberSet(memberIds);
  const cards = leagueCards(results);
  const holes = statHoles(cards, memberIds);
  const matches = matchRecords(results, memberIds);
  const rounds = [];
  const names = new Map();
  for (const M of cards) {
    const mine = M.players.filter(p => p.id !== null && members.has(p.id, M.date));
    const board = M.stbl_board.filter(p => p.id !== null && members.has(p.id, M.date));
    for (const p of mine) {
      names.set(p.id, p.name);
      rounds.push(roundLine(M, p, mine.filter(q => q.id !== p.id), board.indexOf(p) + 1, board.length));
    }
  }
  rounds.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

  const best = (xs, key, lowest = false) => xs.filter(x => x[key] !== null)
    .sort((a, b) => (lowest ? a[key] - b[key] : b[key] - a[key]) || String(a.date || "").localeCompare(String(b.date || "")))[0] || null;

  const players = [...names.keys()].map(id => {
    const rs = rounds.filter(r => r.pid === id);
    const myCards = new Set(rs.map(r => r.card));
    const mine = tally(holes.filter(h => h.pid === id));
    // the rest of the league, on the same days only, so the comparison is like for like
    const rest = tally(holes.filter(h => h.pid !== id && myCards.has(h.card)));
    const pts = rs.map(r => r.pts);
    const topars = rs.map(r => r.topar).filter(v => v !== null);
    const vs = rs.filter(r => r.fieldPts !== null);
    const vsTopar = rs.filter(r => r.fieldTopar !== null && r.topar !== null);
    const chances = sum(rs.map(r => r.chances)), backs = sum(rs.map(r => r.backs));
    // the run of rounds at the end in which they were above the rest of the field
    let streak = 0;
    for (let i = rs.length - 1; i >= 0; i--) {
      if (rs[i].fieldPts === null || rs[i].pts <= rs[i].fieldPts) break;
      streak++;
    }
    const half = Math.floor(rs.length / 2);
    // a nine counted as half an eighteen, so a society that mixes the two can still average its rounds
    const p18 = rs.map(r => r.pts * 18 / r.n);
    // strokes only from rounds with every hole holed out, the same four readings as the points
    const holed = rs.filter(r => r.gross !== null);
    const strokeLine = f => {
      const v = holed.map(f), h = Math.floor(v.length / 2);
      return { avg: mean(v), spread: stdev(v), form: v.length >= 3 ? mean(v.slice(-3)) : null,
        trend: v.length >= 4 ? mean(v.slice(h)) - mean(v.slice(0, h)) : null, rounds: v.length };
    };
    return {
      id, name: names.get(id), played: rs.length, rounds: rs, ...mine, rest, match: matches.get(id) || null,
      totalPts: sum(pts), avgPts: mean(pts), bestPts: pts.length ? Math.max(...pts) : null,
      worstPts: pts.length ? Math.min(...pts) : null, consistency: stdev(pts),
      avgTopar: mean(topars), bestTopar: topars.length ? Math.min(...topars) : null,
      returns: topars.length, wins: rs.filter(r => r.place === 1).length,
      podiums: rs.filter(r => r.place <= 3).length, avgPlace: mean(rs.map(r => r.place)),
      vsField: vs.length ? mean(vs.map(r => r.pts - r.fieldPts)) : null,
      beat: vs.filter(r => r.pts > r.fieldPts).length, beatOf: vs.length,
      vsFieldTopar: vsTopar.length ? mean(vsTopar.map(r => r.topar - r.fieldTopar)) : null,
      streak, form: rs.length >= 3 ? mean(rs.slice(-3).map(r => r.pts)) : null,
      trend: rs.length >= 4 ? mean(rs.slice(half).map(r => r.pts)) - mean(rs.slice(0, half).map(r => r.pts)) : null,
      per18: { avg: mean(p18), spread: stdev(p18), form: rs.length >= 3 ? mean(p18.slice(-3)) : null,
        trend: rs.length >= 4 ? mean(p18.slice(half)) - mean(p18.slice(0, half)) : null },
      strokes: strokeLine(r => r.gross), strokes18: strokeLine(r => r.gross * 18 / r.n),
      nines: rs.filter(r => r.n === 9).length,
      bounce: chances ? backs / chances : null, bounceOf: chances,
      blowups: rs.length ? sum(rs.map(r => r.blowups)) / rs.length : null,
      penalties: sum(rs.map(r => r.penalties)), counted10: sum(rs.map(r => r.counted10)),
      firstHalf: mean(rs.map(r => r.first)), lastHalf: mean(rs.map(r => r.last)),
      bestRound: best(rs, "pts"), lowRound: best(rs, "topar", true),
      mostBirdies: rs.map(r => ({ ...r, birdies: r.counts[0] + r.counts[1] }))
        .sort((a, b) => b.birdies - a.birdies)[0] || null,
    };
  }).sort((a, b) => (b.avgPts ?? -1) - (a.avgPts ?? -1) || b.played - a.played || a.name.localeCompare(b.name));

  const field = {
    ...tally(holes), players: players.length, rounds: rounds.length,
    cards: new Set(rounds.map(r => r.card)).size,
    avgPts: mean(rounds.map(r => r.pts)), avgTopar: mean(rounds.map(r => r.topar)),
    bestRound: best(rounds, "pts"), lowRound: best(rounds, "topar", true),
    mostBirdies: rounds.map(r => ({ ...r, birdies: r.counts[0] + r.counts[1] })).sort((a, b) => b.birdies - a.birdies)[0] || null,
    bounce: sum(rounds.map(r => r.chances)) ? sum(rounds.map(r => r.backs)) / sum(rounds.map(r => r.chances)) : null,
  };
  return { rounds, holes, field, players, matches: [...matches.values()] };
}

/**
 * Whether a player who joined at `fromHole` (1-based) missed hole `h` (0-based), counting in the order the group walked
 * from `start`: off the tenth, joining at the twelfth misses the tenth and eleventh, never the first nine. Joining at
 * the group's own start, or at 1, misses nothing.
 */
export const missedHole = (h, n, fromHole, start = 0) => fromHole > 1 && (h - start + n) % n < (fromHole - 1 - start + n) % n;

/**
 * Which hole a card was started on, read off when each score was entered (`stamps`, one ISO time or null a
 * hole, in card order): a group that went off the tenth enters 10 to 18 and then 1 to 9. Every hole is tried
 * as the start, and the one that puts the most neighbouring holes in time order wins, reading round the card.
 * A score corrected later can tie two starts; then the hole whose score went in earliest wins, and after that
 * the card's own order. A card with fewer than two stamps says nothing and starts at `fallback`.
 * Returns a 0-based hole index. O(n^2) for n holes, so at most 324 comparisons.
 */
export function playStart(stamps, fallback = 0) {
  const n = (stamps || []).length;
  const at = (stamps || []).map(t => t ? String(t) : null);
  if (at.filter(Boolean).length < 2) return fallback;
  let best = fallback, bestScore = -1, bestFirst = null;
  for (const s of [fallback, ...Array(n).keys()]) {
    if (!at[s]) continue;
    let ok = 0, prev = null;
    for (let k = 0; k < n; k++) {
      const t = at[(s + k) % n];
      if (!t) continue;
      if (prev !== null && prev <= t) ok++;
      prev = t;
    }
    if (ok > bestScore || (ok === bestScore && at[s] < bestFirst)) { best = s; bestScore = ok; bestFirst = at[s]; }
  }
  return best;
}

/**
 * The hole a card still being scored was started on, for a total that must never drop a hole: a score put right later
 * is not taken for a start, which playStart may do. `at` is when each hole was first entered, null while it is open.
 * With holes open it is the one after the longest open stretch; on a full card another hole than the first needs the
 * order of entry to speak for it clearly. O(n^3) on a full card, n at most 18.
 */
export function startedOn(at) {
  const n = at.length, open = h => at[(h + n) % n] === null, all = [...Array(n).keys()];
  if (all.every(open)) return 0;
  if (all.some(open)) {
    const before = h => { let k = 0; while (open(h - k - 1)) k++; return k; };
    return all.filter(h => !open(h)).reduce((a, h) => before(h) > before(a) ? h : a);
  }
  const wrong = s => { let k = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (at[(s + i) % n] > at[(s + j) % n]) k++; return k; };
  const best = all.slice(3).reduce((a, s) => wrong(s) < wrong(a) ? s : a, 0);
  // a real start there puts every hole before it after every other; a scanned card, all entered at once, does not
  return wrong(0) > best * (n - best) * 0.75 && wrong(best) * 4 < wrong(0) ? best : 0;
}

/**
 * Every run of three holes or more at par or better, read in the order each player walked them: from the hole
 * they teed off on round to the one before it (10 to 18, then 1 to 9, for a group off the tenth), and from the
 * last hole of one card into the first of their next. A hole left blank breaks a run, inside a round or at the
 * seam (a card that stops short of its last hole), and so does any bogey.
 *
 * One line a run, in the shape every honours list takes: `at` is when it reached its full length, `from` the
 * round it began in, `round` the one it ended in, and `ongoing` that it is the player's last run and nothing
 * has broken it yet. O(holes).
 */
function streaks(St, ex, idx, keeps = h => h.delta !== null && h.delta <= 0) {
  const out = [];
  for (const p of St.players) {
    let run = null, prev = null;  // prev: the last hole walked, as { r, pos }, null after a break
    const close = () => { if (run && run.value >= 3) out.push(run); run = null; };
    for (const r of p.rounds) {
      const e = ex(r);
      const n = r.n, start = e && e.hs.length ? e.hs[0].start : 0;
      // in the order walked: where they teed off is position 0, the hole before it the last
      const hs = e ? e.hs.map(h => ({ h, pos: (h.hole - start + n) % n })).sort((a, b) => a.pos - b.pos) : [];
      // a card that stops short, or one that does not begin at its start, does not join on to the next
      if (!hs.length || hs[0].pos !== 0 || !prev || prev.pos !== prev.n - 1) prev = null;
      for (const { h, pos } of hs) {
        const joins = prev && (prev.r === r ? pos === prev.pos + 1 : true);
        if (!joins) close();
        if (!keeps(h)) close();
        else {
          if (!run) run = { pid: p.id, name: p.name, value: 0, from: r, ongoing: false };
          run.value++;
          run.round = r;
          run.at = idx.get(r) * 100 + pos;
        }
        prev = { r, pos, n };
      }
    }
    // still going only if nothing came after it, not even a blank last hole that the next card would break on
    if (run && prev && prev.pos === prev.n - 1) run.ongoing = true;
    close();
  }
  return out;
}

/**
 * The records on a society's honours board, in the order it shows them, in two halves: the honours everyone
 * is after, and the booby prizes nobody wants. Which half a record is in is said here and nowhere else.
 */
export const HONOURS_GOOD = ["low18", "low9", "stb18", "stb9", "birdies", "eagles", "run", "margin", "bounce",
  "fairways", "gir", "oneputts", "putts18", "elo", "aces", "played"];
export const HONOURS_BAD = ["lastplaces", "lowstb18", "blobs", "blobrun", "worsthole", "blowups", "threeputts", "penalties", "bunker"];
export const HONOUR_KEYS = [...HONOURS_GOOD, ...HONOURS_BAD];
const BOOBY = new Set(HONOURS_BAD);

/**
 * The society's honours board, read off what leagueStats returns: every record in HONOUR_KEYS, each with its
 * `top` best lines: a round's record lists the best rounds and a run's the longest runs, so one player can
 * hold several places; a count (aces, rounds) has one line a player, and so does the highest Elo rating, each
 * player's peak, dated by the day they first reached it. `elo` is the rows of the society's Elo table, or null
 * when it keeps none, and then that record is left off the board altogether. The best number holds the record,
 * and anyone who beats it takes it over; level on it, whoever got there first keeps it (a round's record by
 * the day it was set, a count by the round it reached that number). The other players level with the holder
 * are named in `also`.
 *
 * Every record comes back, held or not: one nobody has a number for yet has `value` null and an empty
 * `board`, so the screen can show it as there for the taking. Each entry is
 * { key, booby, lower, value, pid, name, round, from, ongoing, also, board }, the holder's fields copied
 * from board[0]; `round` is the line from St.rounds the record was set in, null for a count. `booby` says
 * which half of the board it is in (HONOURS_BAD); a booby prize is held by the worst number the same way.
 * The worst hole is one line a hole, with `hole` the row from St.holes beside its round.
 * One pass over the holes and one over the rounds, then a sort a record: O(holes log holes + rounds log rounds).
 */
export function achievements(St, top = 10, elo = null) {
  // what a round's holes say beyond its line: putts, greens, fairways, sand, penalties, aces and blobs, and the
  // holes themselves for the runs. Each extra keeps a count of the holes that answered it (`*Kept`), so a card
  // that never asked has no number rather than a zero.
  const extra = new Map();
  const has = v => v !== null && v !== undefined;
  for (const h of St.holes) {
    const k = `${h.pid}|${h.round}`;
    let e = extra.get(k);
    if (!e) extra.set(k, e = { one: 0, three: 0, putts: 0, putted: 0, aces: 0, blobs: 0, greens: 0, girKept: 0,
      fairways: 0, fwKept: 0, pens: 0, penKept: 0, sand: 0, sandKept: 0, hs: [] });
    const s = h.stat || {};
    if (has(s.putts)) { e.putted++; e.putts += s.putts; if (s.putts === 1) e.one++; if (s.putts >= 3) e.three++; }
    if (has(s.gir)) { e.girKept++; if (s.gir) e.greens++; }
    if (has(s.fairway)) { e.fwKept++; if (s.fairway === "hit") e.fairways++; }
    if (has(s.penaltyShots)) { e.penKept++; e.pens += s.penaltyShots; }
    if (has(s.bunker)) { e.sandKept++; e.sand += s.bunker; }
    if (h.score === 1) e.aces++;
    if (h.pts === 0) e.blobs++;
    e.hs.push(h);
  }
  const ex = r => extra.get(`${r.pid}|${r.id}`) || null;
  const rs = St.rounds;  // oldest first
  const idx = new Map(rs.map((r, i) => [r, i]));
  // a count off the extras, only on a card that kept that extra at all
  const xtra = (kept, val) => r => { const e = ex(r); return e && e[kept] ? e[val] : null; };
  // every round that has a number, each its own line: one player can hold several places on the list
  const perRound = (xs, val, lower = false) => xs.map(r => ({ r, v: val(r) }))
    .filter(({ v }) => v !== null && v !== undefined && (lower || v >= 1))
    .map(({ r, v }) => ({ pid: r.pid, name: r.player, value: v, at: idx.get(r) * 100, round: r }));
  // a running count, dated by the round that brought it to where it stands
  const perCount = val => St.players.map(p => {
    let n = 0, at = 0;
    for (const r of p.rounds) { const d = val(r); if (d > 0) { n += d; at = idx.get(r) * 100; } }
    return n ? { pid: p.id, name: p.name, value: n, at, round: null } : null;
  }).filter(Boolean);
  const holed = n => rs.filter(r => r.n === n && r.gross !== null);
  const kept = r => ex(r) && ex(r).putted ? ex(r) : null;
  // the winner's lead on the day over the next member on the same card; level at the top is no margin at all
  const onCard = new Map();
  for (const r of rs) { if (!onCard.has(r.card)) onCard.set(r.card, []); onCard.get(r.card).push(r); }
  const margin = r => {
    if (r.place !== 1) return null;
    const rest = onCard.get(r.card).filter(q => q !== r).map(q => q.pts);
    return rest.length ? r.pts - Math.max(...rest) : null;
  };
  // the worst hole: strokes over par on a hole actually holed out, so a pick-up (counted NO_SCORE) never wins it
  const byLine = new Map(rs.map(r => [`${r.pid}|${r.id}`, r]));
  const worstHoles = St.holes.filter(h => h.stat && has(h.stat.strokes) && h.delta >= 1).map(h => {
    const r = byLine.get(`${h.pid}|${h.round}`);
    return r && { pid: h.pid, name: r.player, value: h.delta, at: idx.get(r) * 100 + h.hole, round: r, hole: h };
  }).filter(Boolean);
  const lists = {
    low18: [perRound(holed(18), r => r.gross, true), true],
    low9: [perRound(holed(9), r => r.gross, true), true],
    stb18: [perRound(rs.filter(r => r.n === 18), r => r.pts)],
    stb9: [perRound(rs.filter(r => r.n === 9), r => r.pts)],
    birdies: [perRound(rs, r => r.counts[0] + r.counts[1])],
    eagles: [perCount(r => r.counts[0])],
    run: [streaks(St, ex, idx)],
    margin: [perRound(rs, margin)],
    bounce: [perRound(rs, r => r.backs)],
    fairways: [perRound(rs, xtra("fwKept", "fairways"))],
    gir: [perRound(rs, xtra("girKept", "greens"))],
    oneputts: [perRound(rs, r => kept(r) && kept(r).one)],
    // fewest putts only over an eighteen with every hole's putts kept, or a round that skipped some would win it
    putts18: [perRound(rs.filter(r => r.n === 18 && ex(r) && ex(r).putted === 18), r => ex(r).putts, true), true],
    // everyone on the table gets a line, even one who never climbed off 0; nobody holds it until someone has
    elo: elo && [!elo.some(r => r.peak >= 1) ? [] : elo.map(r => {
      const day = (r.history.find(x => x.score === r.peak) || {}).date || null;
      return { pid: r.id, name: r.name, value: r.peak, at: day ? Number(day.replace(/-/g, "")) * 100 : 1e12, round: null, date: day };
    })],
    aces: [perCount(r => ex(r) ? ex(r).aces : 0)],
    played: [perCount(() => 1)],
    // the booby prizes: the worst number "holds" them, by the same rules as the honours
    lastplaces: [perCount(r => r.of >= 3 && r.place === r.of ? 1 : 0)],
    // only an eighteen walked from the first hole to the last: a late start's missing holes are not a bad day
    lowstb18: [perRound(rs.filter(r => r.n === 18 && r.holes === 18), r => r.pts, true), true],
    blobs: [perRound(rs, r => ex(r) && ex(r).blobs)],
    blobrun: [streaks(St, ex, idx, h => h.pts === 0)],
    worsthole: [worstHoles],
    blowups: [perRound(rs, r => r.blowups)],
    threeputts: [perRound(rs, r => kept(r) && kept(r).three)],
    penalties: [perRound(rs, xtra("penKept", "pens"))],
    bunker: [perRound(rs, xtra("sandKept", "sand"))],
  };
  return HONOUR_KEYS.filter(key => lists[key]).map(key => {
    const [list, lower = false] = lists[key];
    // level and set on the same card (two counts reaching a number the same day) goes by name, so it never flickers
    const board = list.sort((a, b) => (lower ? a.value - b.value : b.value - a.value) || a.at - b.at || a.name.localeCompare(b.name)).slice(0, top);
    const w = board[0] || null;
    return { key, booby: BOOBY.has(key), lower, board, value: w ? w.value : null, pid: w ? w.pid : null, name: w ? w.name : null,
      round: w ? w.round : null, from: w ? w.from || null : null, ongoing: !!(w && w.ongoing),
      // level with the holder: the other players who matched it, each once, never the holder themselves
      also: w ? [...new Map(list.filter(x => x.value === w.value && x.pid !== w.pid).map(x => [x.pid, x.name])).values()] : [] };
  });
}

// ---------------------------------------------------------------- one player against another

/** Pearson correlation. Null under three pairs, or when one side never moves and there is nothing to correlate. */
export function correlation(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

/**
 * A player against each of the others over the rounds they actually shared, and the thing a
 * head-to-head cannot say: whether the other one's own day moves theirs. `basis` is the currency --
 * Stableford points, net strokes or gross strokes -- and everything is read a hole at a time, because a
 * league mixes nines and eighteens and half a round must not sit beside a whole one; `scale` is the hole
 * count when every shared round has the same one, null when they mix, and only then does the screen
 * multiply back up to a round. On strokes a round only one of them returned a card for cannot be
 * compared and drops out, so `played` is the rounds this currency can actually speak for.
 *
 * `onGood` and `onBad` are what the player scored on the rounds where the rival played better than their
 * own average over those same rounds, and on the rounds where they did not: measured against the rival's
 * own average, so a good player is not simply always on song and a weak one never. Both sides need two
 * rounds before either appears. `rounds` is the list leagueStats returns, so guests are already out.
 * `lift` and `corr` are in better-is-more terms whatever the currency; `myAvg`, `theirAvg`, `onGood` and
 * `onBad` are the numbers as they are read, and `lower` says which way round that is.
 */
export function rivals(rounds, pid, basis = "points") {
  const ours = new Map();  // card -> the player's own line from that day, or lines, if they went round twice
  for (const r of rounds) {
    if (r.pid !== pid || !r.n) continue;
    const k = r.card ?? r.id;
    if (!ours.has(k)) ours.set(k, []);
    ours.get(k).push(r);
  }
  const others = new Map();
  for (const r of rounds) {
    if (r.pid === pid || !r.n) continue;
    const mine = ours.get(r.card ?? r.id);
    if (!mine) continue;
    if (!others.has(r.pid)) others.set(r.pid, { id: r.pid, name: r.player, pairs: [] });
    for (const me of mine) others.get(r.pid).pairs.push({ me, them: r });
  }
  const lower = basis !== "points";
  const score = r => basis === "points" ? r.pts : basis === "gross" ? r.gross : r.net;
  const rate = r => { const v = score(r); return v === null ? null : v / r.n; };  // a hole at a time, as it is read
  const value = r => { const x = rate(r); return x === null ? null : lower ? -x : x; };  // and again, where more is better
  return [...others.values()].map(o => {
    const pairs = o.pairs.filter(p => rate(p.me) !== null && rate(p.them) !== null)
      .sort((a, b) => String(a.me.date || "").localeCompare(String(b.me.date || "")));
    if (!pairs.length) return null;
    const ns = new Set(pairs.map(p => p.me.n));
    const myRate = pairs.map(p => rate(p.me)), theirRate = pairs.map(p => rate(p.them));
    const myValue = pairs.map(p => value(p.me)), theirValue = pairs.map(p => value(p.them));
    const theirMean = mean(theirValue);
    // A round that lands on their average is neither a good day nor a bad one. The tolerance matters:
    // the mean of a list of rates and one of those same rates can differ in the last bit, and with small
    // integer point totals a round sitting exactly on the average is an ordinary occurrence, not a freak.
    const EPS = 1e-9;
    const good = pairs.filter(p => value(p.them) > theirMean + EPS), bad = pairs.filter(p => value(p.them) < theirMean - EPS);
    const split = good.length >= 2 && bad.length >= 2;
    const onGood = split ? mean(good.map(p => rate(p.me))) : null;
    const onBad = split ? mean(bad.map(p => rate(p.me))) : null;
    const won = pairs.filter(p => value(p.me) > value(p.them)).length;
    const lost = pairs.filter(p => value(p.me) < value(p.them)).length;
    return {
      id: o.id, name: o.name, played: pairs.length, scale: ns.size === 1 ? [...ns][0] : null, basis, lower,
      myAvg: mean(myRate), theirAvg: mean(theirRate), won, lost, tied: pairs.length - won - lost,
      goodN: good.length, badN: bad.length, onGood, onBad,
      lift: split ? mean(good.map(p => value(p.me))) - mean(bad.map(p => value(p.me))) : null,
      corr: correlation(myValue, theirValue), pairs,
    };
  }).filter(Boolean).sort((a, b) => b.played - a.played || a.name.localeCompare(b.name));
}
