// An event's plan: rounds, each a date on a course, and the flights in each, every flight its own card scored its
// own way. A flight takes its players from the field or from earlier flights (places, winners, losers), and may add
// up the scores they bring from earlier flights. Nothing here draws or writes: the event page and the poster read it.
import * as S from "./store.js";
import * as Mo from "./model.js";
import { courseBy, plural, firstName } from "./ui.js";
import { liveBoard, matchRound } from "./screens/home.js";

export const FLIGHT_FORMATS = {
  stableford: ["Stableford", "points added up"],
  stroke: ["Stroke play", "net strokes added up"],
  match: ["Match play", "hole by hole on strokes, no handicap"],
  matchpts: ["Match play on points", "hole by hole on Stableford points, no handicap"],
  scramble: ["Scramble", "teams, one ball, net strokes"],
  scramblematch: ["Scramble match", "two teams, one ball each, hole by hole"],
};
export const PAIRINGS = {
  seeded: ["Best against worst", "1st against last, 2nd against second-last"],
  order: ["As the draw runs", "1 against 2, 3 against 4: winners meet winners"],
  draw: ["Drawn at random", ""],
};
export const isMatch = f => Mo.isMatchFormat(f.format);
/** A scramble flight's card is scored by teams, not golfers: nothing carries from it and nobody goes on from it. */
export const isTeam = f => Mo.isTeamFormat(f.format);
/** What a flight's board adds up: points, net strokes, or neither (a match, a scramble). Only like carries over to like. */
export const basisOf = f => isMatch(f) || isTeam(f) ? null : f.format === "stroke" ? "net" : "pts";
/** A flight players can be sent on from: anything but a scramble's teams. */
export const sends = f => !isTeam(f);
/** A board that ranks on net strokes: stroke play, and a scramble's team ball. */
export const onNet = f => f.format === "stroke" || f.format === "scramble";

/** The tee a seat plays: the one asked for when it has a rating for the golfer, else the first that has. */
export function teeFor(c, gender, want) {
  const rated = t => !!(c.tees[t] && c.tees[t].ratings && c.tees[t].ratings[gender === "f" ? "f" : "m"]);
  return rated(want) ? want : Object.keys(c.tees).find(rated) || want;
}
export const newId = p => `${p}${Math.random().toString(36).slice(2, 9)}`;

export function planOf(e) {
  const p = e.plan;
  if (p && Array.isArray(p.rounds) && p.rounds.length) return { teams: [], squads: {}, through: {}, ...p };
  // an event made before flights: a round a card, everyone in it, the board running on
  const cards = S.eventRounds(e.id);
  return {
    rounds: cards.map(r => ({ id: r.id, date: r.date, course: r.course })),
    flights: cards.map((r, i) => ({ id: r.id, round: r.id, name: "Everyone", format: e.format === "stroke" ? "stroke" : "stableford", from: [{ field: true }], carry: i ? [cards[i - 1].id] : [], pair: "seeded" })),
    teams: [], squads: {}, through: {},
  };
}

export const roundIndex = (P, rid) => P.rounds.findIndex(x => x.id === rid);
export const flightsIn = (P, rid) => P.flights.filter(f => f.round === rid);
export const flightById = (P, id) => P.flights.find(f => f.id === id) || null;
export const fromField = f => f.from.some(s => s.field);
/** A flight's card: the one that says so, or for an event made before flights the card the flight is named after. */
export const cardOf = (e, f) => S.eventRounds(e.id).find(r => (r.event && r.event.flight) === f.id) || S.getRound(f.id);
const people = r => r ? r.entries.filter(x => x.role !== "team") : [];
/** A flight whose card has its players on: what it took from earlier flights is settled. */
export const isSeated = (e, f) => people(cardOf(e, f)).length > 0;

/**
 * Whether a golfer was taken out of the event: a place of theirs went (or its account was erased) and none is left.
 * Somebody seated by hand who never had a place is not.
 */
export function takenOut(e, seat) {
  const theirs = S.state.eventSpots.filter(s => s.event_id === e.id && ((s.account && s.account === seat.accountId) || (s.golfer && s.golfer === (seat.contactId || seat.playerId))));
  return theirs.length > 0 && theirs.every(s => s.deleted || s.erased);
}

/** "Round 2", or "Round 2 · Gold flight" when the round has more than one. */
export function flightTitle(P, f, short = false) {
  const k = roundIndex(P, f.round) + 1, many = flightsIn(P, f.round).length > 1;
  if (short) return many ? f.name : `Round ${k}`;
  return P.rounds.length > 1 && many ? `Round ${k} · ${f.name}` : many ? f.name : `Round ${k}`;
}

/** What a flight's board is called: a board that adds on earlier rounds is the event's overall one, not its last round's. */
export function boardTitle(P, f) {
  if (!carried(P, f).length) return flightTitle(P, f);
  return flightsIn(P, f.round).length > 1 ? `Overall · ${f.name}` : "Overall";
}

/** The flights whose scores a flight adds on: the ones it names, and the ones those name, each once. */
export function carried(P, f) {
  if (!basisOf(f)) return [];
  const out = new Map(), todo = [...(f.carry || [])];
  while (todo.length) {
    const x = flightById(P, todo.pop());
    if (!x || out.has(x.id) || x.id === f.id || basisOf(x) !== basisOf(f)) continue;
    out.set(x.id, x);
    todo.push(...(x.carry || []));
  }
  return [...out.values()];
}

/**
 * Each player on a flight's own card, by who they are: points, net to par and holes so far; and whoever the card
 * cannot rank (no index), by name and why, so a board never drops them without a word.
 */
function own(e, f) {
  const r = cardOf(e, f), L = r && liveBoard(r, null, { net: onNet(f) });
  const out = new Map(), left = [];
  if (!L) return { out, left };
  const seatOf = id => r.entries.find(s => s.playerId === id);
  L.rows.forEach((x, rank) => {
    const seat = seatOf(x.id);
    if (seat) out.set(S.seatIdentity(seat), { key: S.seatIdentity(seat), name: x.name, twin: x.twin, pts: x.pts, net: x.netToPar, holes: x.holes, rank, cardPlace: x.place ?? rank + 1, seat });
  });
  for (const x of L.left) { const seat = seatOf(x.id); left.push({ ...x, key: seat ? S.seatIdentity(seat) : x.id, card: r.id }); }
  return { out, left };
}

/**
 * Who a flight's board is about: on a round's only flight from the field, everybody its cards have, so the board
 * shows before its own card is seated and keeps anybody who missed a day; on any other flight, whoever is on its own
 * card, or before that is seated, whoever earlier flights are sending on to it.
 */
function boardOf(e, f, P, here) {
  if (fromField(f) && flightsIn(P, f.round).filter(fromField).length === 1) return () => true;
  if (here.size) return k => here.has(k);
  const E = fromField(f) ? { seeds: [] } : entrants(e, f, P), on = new Set(E.seeds.map(x => x.key));
  return k => on.has(k);
}

/**
 * A Stableford or stroke flight's board: its own card plus whatever its players carry in, from every one of those
 * cards. `here` marks who has a seat on the flight's own card. Nobody with a score yet sorts last. A board of one
 * finished card goes in that card's order, its countback, and only golfers the countback cannot split share a place;
 * on any other board level golfers share a `place` (`tied`), however many holes each has left.
 */
export function standing(e, f, P = planOf(e), { carry = true } = {}) {
  const rows = new Map(), here = new Set(), from = [f, ...(carry ? carried(P, f) : [])];
  const decided = from.length === 1 && (cardOf(e, f) || {}).status === "done";
  for (const [i, c] of from.entries()) for (const y of own(e, c).out.values()) {
    if (!i) here.add(y.key);
    const x = rows.get(y.key);
    if (!x) { rows.set(y.key, { ...y, rounds: y.holes ? 1 : 0, here: !i }); continue; }
    if (!y.holes) continue;
    x.pts += y.pts; x.net += y.net; x.holes += y.holes; x.rounds++;
  }
  const keep = boardOf(e, f, P, here), net = onNet(f), score = x => net ? x.net : -x.pts;
  const out = [...rows.values()].filter(x => keep(x.key)).sort((a, b) => (!!b.holes - !!a.holes) || (decided ? a.rank - b.rank : 0)
    || score(a) - score(b) || (from.length === 1 ? a.rank - b.rank : 0) || String(a.name).localeCompare(String(b.name)));
  return placed(out, (x, y) => !!x.holes === !!y.holes && (decided ? x.cardPlace === y.cardPlace : score(x) === score(y)));
}

/** Places down a board, 1, 2, 3: a row `level` with the one above it shares its place, and both are `tied`. */
export function placed(rows, level) {
  rows.forEach((x, i) => { x.place = i && level(x, rows[i - 1]) ? rows[i - 1].place : i + 1; });
  for (const x of rows) x.tied = rows.filter(y => y.place === x.place).length > 1;
  return rows;
}

/** Whoever a flight's board leaves out, once each: on its own card or a card it adds on, the card could not rank them. */
export function leftOf(e, f, P = planOf(e), { carry = true } = {}) {
  if (isMatch(f)) return [];
  const mine = own(e, f), here = new Set([...mine.out.keys(), ...mine.left.map(x => x.key)]), keep = boardOf(e, f, P, here);
  const seen = new Map(mine.left.map(x => [x.key, x]));
  for (const c of carry ? carried(P, f) : []) for (const x of own(e, c).left) if (!seen.has(x.key) && keep(x.key)) seen.set(x.key, x);
  return [...seen.values()];
}

/** The matches on a match flight's card, as they stand. */
export function matchesOf(e, f) {
  const r = cardOf(e, f), c = r && courseBy(r.course);
  if (!c || !people(r).length) return [];
  try { return Mo.matchesOf(c, matchRound(r)); } catch (err) { return []; }
}

/**
 * Who came through a match flight, in the order its matches are drawn, and who went out. A seat with nobody to play
 * is a bye and goes through; a halved match waits for the organiser to say who won the play-off.
 */
export function outcomes(e, f, P = planOf(e)) {
  const r = cardOf(e, f), ms = matchesOf(e, f), seats = people(r);
  const winners = [], losers = [], halved = [], unplaced = [];
  let pending = 0;
  for (const g of Mo.groupsOf(seats)) {
    const mine = seats.filter(x => S.groupOf(x) === g), m = ms.find(x => x.group === g);
    // a seat with no side is still to be placed by hand, not a bye
    if (!m) { if (mine.length && mine.every(x => x.side) && new Set(mine.map(x => x.side)).size === 1) winners.push(...mine); else { pending++; unplaced.push(...mine.filter(x => !x.side)); } continue; }
    const won = m.result ? m.leader || P.through[`${f.id}:${g}`] || null : null;
    if (m.result && !m.leader) halved.push({ group: g, match: m, picked: won });
    if (!won) { pending++; continue; }
    winners.push(...mine.filter(x => x.side === won));
    losers.push(...mine.filter(x => x.side && x.side !== won));
  }
  return { winners, losers, halved, pending, unplaced, matches: ms };
}

const ordinalOf = n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
/** "top 2 of Group A", "Group B from 3rd down", "winners of Champions", "the field". */
export function sourceText(P, f) {
  if (fromField(f)) return flightsIn(P, f.round).filter(fromField).length > 1 ? "part of the field" : "the field";
  return f.from.map(s => {
    const x = flightById(P, s.flight);
    if (!x) return "";
    const of = flightTitle(P, x, true);
    if (s.take === "winners") return `winners of ${of}`;
    if (s.take === "losers") return `losers of ${of}`;
    const a = s.a || 1, b = s.b || null;
    return a === 1 && !b ? `all of ${of}` : a === 1 ? `top ${b} of ${of}` : b === a ? `${ordinalOf(a)} of ${of}` : b ? `${ordinalOf(a)}–${ordinalOf(b)} of ${of}` : `${of} from ${ordinalOf(a)} down`;
  }).filter(Boolean).join(", ");
}

/**
 * Who a flight fed by earlier flights gets, best first: each source's list, dealt across so every source's first
 * comes before anyone's second (Group A's winner, Group B's winner, Group A's second ...). Not ready while a source
 * is still being played, or a halved match there waits on the organiser.
 */
export function entrants(e, f, P = planOf(e)) {
  if (fromField(f)) return { ready: true, seeds: [], waiting: "", left: [] };
  const lists = [], left = new Map();
  for (const s of f.from) {
    const x = flightById(P, s.flight), r = x && cardOf(e, x);
    if (!x || !r) continue;
    if (isMatch(x)) {
      const o = outcomes(e, x, P);
      if (o.pending || !people(r).length) return { ready: false, seeds: [], waiting: flightTitle(P, x), left: [] };
      lists.push((s.take === "losers" ? o.losers : o.winners).filter(seat => !takenOut(e, seat)).map(seat => ({ key: S.seatIdentity(seat), name: seat.name, seat })));
    } else {
      if (r.status !== "done") return { ready: false, seeds: [], waiting: flightTitle(P, x), left: [] };
      const rows = sentOrder(e, x, P), [a, b] = cutOf(s, rows);
      // a cut that falls between level golfers waits for the organiser's word on who went through
      if (splits(rows, a, b).some(g => !picked(P, x, g))) return { ready: false, seeds: [], waiting: flightTitle(P, x), tie: true, left: [] };
      lists.push(rows.slice(a - 1, b).filter(Boolean));
      // a golfer the board could not rank has no place to be sent on from: said, never dropped without a word
      for (const y of leftOf(e, x, P)) if (!rows.some(z => z && z.key === y.key)) left.set(y.key, y);
    }
  }
  const seeds = [], seen = new Set();
  for (let i = 0; lists.some(l => i < l.length); i++) for (const l of lists) if (l[i] && !seen.has(l[i].key)) { seen.add(l[i].key); seeds.push(l[i]); }
  return { ready: true, seeds, waiting: "", left: [...left.values()] };
}

const cutOf = (s, rows) => { const a = Math.max(1, s.a || 1); return [a, s.b ? Math.max(a, s.b) : rows.length]; };
/** Where the organiser's word on golfers level at a place on a board is kept, beside the halved matches'. */
export const tieKey = (x, g) => `${x.id}@${g[0].place}`;
// a pick still stands when somebody in it was taken out of the event since: the rest keep its order
const picked = (P, x, g) => { const v = P.through[tieKey(x, g)]; return Array.isArray(v) && g.every(y => v.includes(y.key)); };
/** Each run of golfers level at one place on a board, from the top: only runs of two or more. */
const levelRuns = rows => rows.filter((x, i) => x && i && rows[i - 1] && x.place === rows[i - 1].place && x.place !== (rows[i - 2] || {}).place).map(x => rows.filter(y => y && y.place === x.place));
/**
 * The level runs a seated flight has not settled: a golfer on a seated flight's card stays where that flight took
 * them, so only the others of a run still wait on a word. Those are in board order, so their runs are found the same way.
 */
const freeRuns = rows => levelRuns(rows.filter(y => y && !y.held));
/** Whether a cut after position i (between places i and i+1) falls inside run g: some of it above, some below. */
const cutIn = (rows, g, i) => i > 0 && i < rows.length && g.some(y => rows.indexOf(y) < i) && g.some(y => rows.indexOf(y) >= i);
/** The level runs a cut of places a to b falls inside: some of each go through and some do not. */
const splits = (rows, a, b) => freeRuns(rows).filter(g => [a - 1, b].some(i => cutIn(rows, g, i)));

/** The flights already seated that take places (not winners or losers) on board x: what each took is on its card. */
const seatedTakers = (e, P, x) => P.flights.filter(f => f.from.some(s => s.flight === x.id && s.take !== "winners" && s.take !== "losers") && isSeated(e, f));
const keysOn = (e, f) => new Set(people(cardOf(e, f)).map(S.seatIdentity));

/** A finished board's own players, level golfers in the order the organiser said, else as the board has them. */
function pickedOrder(e, x, P) {
  const all = standing(e, x, P).filter(y => y.here);
  for (const g of levelRuns(all)) {
    const v = P.through[tieKey(x, g)];
    // a pick made on part of a run (the rest went to a flight seated before) orders that part; the rest go first
    if (!Array.isArray(v) || !g.some(y => v.includes(y.key))) continue;
    const at = y => v.includes(y.key) ? v.indexOf(y.key) : -1;
    all.splice(all.indexOf(g[0]), g.length, ...[...g].sort((p, q) => at(p) - at(q)));
  }
  return all;
}

/**
 * A finished board's players in the order they are sent on. The organiser's pick comes first; then a golfer on the card
 * of a flight already seated keeps a place that flight takes (`held`), whatever the board says since (a corrected
 * card, a golfer taken out, a pick changed); the other places go to everybody else in board order, a golfer taken out
 * of the event leaving theirs to the next one in. A seated flight's place nobody holds goes to the next golfer in board
 * order while its card has no score (`fills`, for Run it to seat); once it has, the place stays empty (null) and `gaps`
 * says who the board would give it to.
 */
function deal(e, x, P) {
  const all = pickedOrder(e, x, P), on = new Map(seatedTakers(e, P, x).map(f => [f.id, keysOn(e, f)]));
  const held = all.filter(y => [...on.values()].some(k => k.has(y.key))), left = new Set(held);
  const free = all.filter(y => !left.has(y) && !takenOut(e, y.seat)), gaps = [];
  let peek = 0;
  const rows = all.map((y, i) => {
    const by = takersAt(P, x, all, i).filter(f => on.has(f.id));
    if (!by.length) return free.shift() || null;
    // the best golfer still to place whom every seated flight taking this place has on its card, else any one of them
    const any = z => left.has(z) && by.some(f => on.get(f.id).has(z.key)), every = z => any(z) && by.every(f => on.get(f.id).has(z.key));
    const z = held.find(every) || held.find(any) || null;
    if (z) { left.delete(z); z.held = true; return z; }
    if (by.some(f => started(e, f))) { gaps.push({ by, player: free[peek++] || null }); return null; }
    const w = free.shift() || null;
    if (w) { w.fills = by; gaps.push({ by, player: w }); }
    return w;
  });
  while (rows.length && !rows[rows.length - 1]) rows.pop();
  return { rows, gaps };
}
const sentOrder = (e, x, P) => deal(e, x, P).rows;
/** A flight's card has a score on it, or is finished: nobody is added to it by the app any more. */
const started = (e, f) => { const r = cardOf(e, f); return !r || r.status === "done" || r.entries.some(s => (s.scores || []).some(v => v !== null && v !== undefined)); };

/**
 * Seated flights with a place nobody holds, each once: `players` are who the board gives those places to, in board
 * order, and `started` says the card has scores, so they go on by hand on its tee sheet rather than from Run it.
 */
export function gapsOf(e, P = planOf(e)) {
  const out = new Map();
  for (const x of P.flights) {
    const r = cardOf(e, x);
    if (isMatch(x) || !r || r.status !== "done") continue;
    for (const g of deal(e, x, P).gaps) for (const f of g.by) {
      const m = out.get(f.id) || { flight: f, from: x, players: [], started: started(e, f) };
      if (g.player && !m.players.includes(g.player)) m.players.push(g.player);
      out.set(f.id, m);
    }
  }
  return [...out.values()].filter(m => m.players.length && (cardOf(e, m.flight) || {}).status !== "done");
}

/** Who a seated flight still gets from the boards that feed it, in board order: its places nobody holds. */
export const restOf = (e, f, P = planOf(e)) => (gapsOf(e, P).find(m => m.flight.id === f.id && !m.started) || { players: [] }).players;

/**
 * Where each golfer stood on the boards feeding a flight, as a seated flight saw them: their place among those still in
 * the event, in the order the board sends them (0 taken out), and for a match "w" or "l". Kept in the plan when the
 * flight is seated, or the organiser keeps it as it is.
 */
function standsOn(e, P, f) {
  const out = {};
  for (const s of f.from) {
    const x = flightById(P, s.flight), r = x && cardOf(e, x);
    if (!x || !r) continue;
    if (isMatch(x)) { const o = outcomes(e, x, P); for (const y of o.winners) out[S.seatIdentity(y)] = "w"; for (const y of o.losers) out[S.seatIdentity(y)] = "l"; }
    else if (r.status === "done") Object.assign(out, Object.fromEntries(livePlaces(e, x, P).pos));
  }
  return out;
}
/** A finished board in the order it sends golfers on, without those taken out (`live`), and each one's place in that (`pos`, 0 out). */
function livePlaces(e, x, P) {
  const all = pickedOrder(e, x, P), live = all.filter(y => !takenOut(e, y.seat));
  return { all, live, pos: new Map(all.map(y => [y.key, live.indexOf(y) + 1])) };
}
export const seenKey = f => `seen:${f.id}`;
/** The plan's word on what a flight saw of its boards: what Run it measures "has changed since" against. */
export const noteSeen = (e, P, f) => setThrough(P, seenKey(f), standsOn(e, P, f));
/** A decision in the plan, stamped, so a stale copy of the plan from another device cannot undo it (sync.js). */
export function setThrough(P, k, v) {
  P.through = { ...P.through, [k]: v };
  P.at = { ...(P.at || {}), [k]: new Date().toISOString() };
}

/**
 * Golfers a seated flight holds whom its board no longer sends there, because the board changed after it was seated: a
 * card corrected, a golfer above taken out, a pick changed; on a match, the match went the other way. The flight keeps
 * who it took; Run it says so, so the organiser can move somebody by hand or keep it as it is. A golfer level with one
 * the flight takes is left to the pick.
 */
export function movedSince(e, P = planOf(e)) {
  const out = new Map();
  // a flight seated after the change took who the board gave it then: only what moved since it was seated is told
  const changed = (f, y, now) => { const was = P.through[seenKey(f)]; return !was || was[y.key] !== now; };
  const add = (x, f, y, turned = null) => { const m = out.get(f.id) || { from: x, to: f, players: [], turned }; if (!m.players.includes(y)) m.players.push(y); out.set(f.id, m); };
  for (const x of P.flights) {
    const r = cardOf(e, x);
    if (!r) continue;
    if (isMatch(x)) { matchMoved(e, P, x, changed, add); continue; }
    if (r.status !== "done") continue;
    const { all, live, pos } = livePlaces(e, x, P);
    const takes = (f, y) => live.some((z, i) => z.place === y.place && takersAt(P, x, live, i).includes(f));
    for (const f of seatedTakers(e, P, x)) for (const k of keysOn(e, f)) {
      const y = all.find(z => z.key === k);
      if (y && pos.get(k) && !takes(f, y) && changed(f, y, pos.get(k))) add(x, f, y);
    }
  }
  return [...out.values()];
}

/** A seated taker of a match flight's winners (or losers) holding a golfer whose match has gone the other way since. */
function matchMoved(e, P, x, changed, add) {
  const o = outcomes(e, x, P), side = new Map([...o.winners.map(y => [S.seatIdentity(y), "w"]), ...o.losers.map(y => [S.seatIdentity(y), "l"])]);
  for (const f of P.flights.filter(y => isSeated(e, y))) for (const s of f.from.filter(s => s.flight === x.id && (s.take === "winners" || s.take === "losers"))) {
    const want = s.take === "winners" ? "w" : "l";
    for (const seat of people(cardOf(e, x))) {
      const key = S.seatIdentity(seat), y = { key, name: seat.name, seat };
      if (side.has(key) && side.get(key) !== want && keysOn(e, f).has(key) && changed(f, y, side.get(key))) add(x, f, y, want === "w" ? "lost" : "won");
    }
  }
}

/**
 * Every run of level golfers on a finished board that a cut into a flight still to be seated falls inside, once each:
 * who is level, the order the last round's card puts them in (its countback, `split` when it parts them), and the
 * organiser's pick when there is one. `parts` is where the run's places go, from the top: each part's places taken by
 * the same flights (`to`, none for out) and how many (`n`); a run one cut falls inside has two parts, one across two
 * cuts three or more, and the pick is one order of the whole run. For one cut, `above` is how many go above it, `to`
 * the flight asking and `into` whether it takes those above the cut or below. Run it asks "Who went through?" for each.
 * A golfer a seated flight holds is not in a run: where they went is settled. `across` is every flight the whole run's
 * places go to; a pick stands once any of them is seated.
 */
export function cutTies(e, P = planOf(e)) {
  const out = new Map();
  for (const f of P.flights.filter(y => !fromField(y) && !people(cardOf(e, y)).length)) for (const s of f.from) {
    const x = flightById(P, s.flight), r = x && cardOf(e, x);
    if (!x || isMatch(x) || !r || r.status !== "done") continue;
    const rows = sentOrder(e, x, P), [a, b] = cutOf(s, rows);
    for (const g of splits(rows, a, b)) {
      const k = tieKey(x, g), at = g.map(y => rows.indexOf(y)), cut = [a - 1, b].find(i => cutIn(rows, g, i));
      if (out.has(k)) continue;
      const byCard = [...g].sort((p, q) => p.rank - q.rank), parts = partsOf(P, x, rows, at), was = picked(P, x, g);
      // every flight a place of the whole run goes to, the held golfers' too: once one is seated from a pick, it stands
      const across = [...new Set(partsOf(P, x, rows, rows.flatMap((y, i) => y && y.place === g[0].place ? [i] : [])).flatMap(p => p.to))];
      if (was && across.some(y => isSeated(e, y))) continue;
      out.set(k, { key: k, from: x, to: f, players: g, above: at.filter(i => i < cut).length, into: cut === b ? "above" : "below", byCard, parts, across,
        split: new Set(g.map(y => y.cardPlace)).size === g.length, picked: was });
    }
  }
  return [...out.values()];
}

/** The flights that take place i+1 of board x. */
const takersAt = (P, x, rows, i) => P.flights.filter(f => f.from.some(s => s.flight === x.id && s.take !== "winners" && s.take !== "losers" && (([a, b]) => i + 1 >= a && i + 1 <= b)(cutOf(s, rows))));

/** Where the given places of a board go, top first: runs of places the same flights take, each with those flights and its size. */
function partsOf(P, x, rows, at) {
  const parts = [];
  for (const i of at) {
    const to = takersAt(P, x, rows, i), last = parts[parts.length - 1], same = last && last.to.length === to.length && last.to.every((f, j) => f === to[j]);
    if (same) last.n++; else parts.push({ to, n: 1 });
  }
  return parts;
}

/** The scramble teams of one golfer on a flight's card still to play, where the other teams are more: each to be put in a team by hand. */
export function loneTeams(e, f) {
  const r = cardOf(e, f), teams = r && r.status !== "done" ? r.entries.filter(x => x.role === "team") : [];
  return teams.some(t => (t.members || []).length > 1) ? teams.filter(t => (t.members || []).length === 1) : [];
}

/**
 * The matches a seeded list makes, as indexes into it: [a, b], or [a] for a bye. An odd one out is the top seed's
 * bye when seeded, the last one's otherwise.
 */
export function pairUp(n, how, rand = Math.random) {
  let idx = [...Array(n).keys()];
  if (how === "draw") for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const out = [];
  if (how === "seeded") {
    if (n % 2) { out.push([idx[0]]); idx = idx.slice(1); }
    for (let i = 0; i < idx.length / 2; i++) out.push([idx[i], idx[idx.length - 1 - i]]);
    return out;
  }
  for (let i = 0; i < idx.length; i += 2) out.push(idx.slice(i, i + 2));
  return out;
}

/** The flights nothing goes on from: the ones whose boards end the event. */
export function finals(P) {
  const used = new Set(P.flights.flatMap(f => [...f.from.map(s => s.flight), ...carried(P, f).map(x => x.id)]).filter(Boolean));
  return P.flights.filter(f => !used.has(f.id));
}

/** Team points across every match in the event. */
export function eventTeams(e, P = planOf(e)) {
  if (!P.teams.length) return null;
  return Mo.teamPoints(P.flights.filter(isMatch).flatMap(f => matchesOf(e, f)), P.teams);
}

/** "; Dan, Hal left out: no index", for golfers a board could not rank, or nothing. */
export const noIndex = left => !left || !left.length ? "" : `; ${left.map(x => firstName(x.name)).join(", ")} left out: ${left.every(x => /index/.test(x.why)) ? "no index" : "no handicap"}`;
// what is on a flight's card, not the field: before the field is put on it, fewer than the places taken
const seated = n => `${plural(n, "player")} on its card`;

/** Where a flight stands, in a few words: who leads, who won, how many matches are settled. */
export function flightState(e, f, P = planOf(e)) {
  const r = cardOf(e, f);
  if (!r) return "";
  const n = people(r).length;
  if (!n) {
    if (fromField(f)) return "";
    const E = entrants(e, f, P);
    return E.ready ? `${E.seeds.length} through, to be seated${noIndex(E.left)}` : E.tie ? `a tie at the cut in ${E.waiting}` : `after ${E.waiting}`;
  }
  if (isMatch(f)) {
    const o = outcomes(e, f, P), ms = o.matches, place = o.unplaced.length ? ` · ${o.unplaced.length} to place` : "";
    if (ms.length === 1 && ms[0].thru) return (ms[0].result ? (ms[0].leader ? ms[0].result : o.winners.length ? `${o.winners.map(x => x.name).join(" & ")} won the play-off` : "Halved") : ms[0].status) + place;
    const done = ms.filter(m => m.result).length;
    return (ms.length ? `${ms.length} ${ms.length === 1 ? "match" : "matches"}${done ? ` · ${done} decided` : ""}` : seated(n)) + place;
  }
  const rows = standing(e, f, P), top = rows[0];
  if (!top || !top.holes) return seated(n);
  const v = onNet(f) ? `${top.net === 0 ? "E" : top.net > 0 ? `+${top.net}` : top.net} net` : `${top.pts} pts`;
  return `${r.status === "done" ? "won by" : "led by"} ${top.name}, ${v}${top.rounds > 1 ? ` over ${top.rounds} rounds` : ""}`;
}
