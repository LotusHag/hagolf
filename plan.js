// An event's plan, pure: its days, its rounds (a date on a course, in the order played) and the stages in each (a
// flight: its own card, scored its own way), and how each stage takes its players and scores from earlier ones.
// The app, the Worker (which refuses a plan of any other shape) and a society's site all read plans with this file.
import { isMatchFormat, isTeamFormat } from "./model.js";

export const FLIGHT_FORMATS = {
  stableford: ["Stableford", "points added up"],
  stroke: ["Stroke play", "net strokes added up"],
  match: ["Match play", "hole by hole on strokes, no handicap"],
  matchpts: ["Match play on points", "hole by hole on Stableford points, no handicap"],
  scramble: ["Scramble", "teams, one ball, net strokes"],
  scramblematch: ["Scramble match", "two teams, one ball each, hole by hole"],
  groupmatch: ["Match play in groups", "everyone against everyone in their group, net"],
};
/** A major's stages are planned in these: Stableford and stroke play are one (Golf Goons Format 1), saved as "stableford"; a stored "stroke" is that one too. */
export const STAGE_FORMATS = Object.keys(FLIGHT_FORMATS).filter(k => k !== "stroke");
export const ONE_ROUND = ["Stableford / stroke play", "one round, both titles: most points net, fewest strokes gross"];
/** A stage's format in words: a major's Stableford or stroke play stage is the one round. */
export const stageFormatName = f => isStrokeFormat(f) ? ONE_ROUND[0] : FLIGHT_FORMATS[f][0];
/** Stableford / stroke play (Format 1): one card giving Stableford points for the net title and strokes for the gross. */
export const isStrokeFormat = f => f === "stableford" || f === "stroke";
/** The titles a deciding stage gives unless the host says: both for Stableford / stroke play, gross for a stored "stroke" (announced as stroke play), net for the rest. */
export const defaultTitles = f => f === "stroke" ? "gross" : f === "stableford" ? "both" : "net";
/** What a Stableford / stroke play board ranks on, for its places and who goes on: strokes when it gives the gross title alone, else points; null for other formats. */
export const rankedOn = (f, titles) => !isStrokeFormat(f) ? null : titles === "gross" ? "gross" : "pts";
export const PAIRINGS = {
  seeded: ["Best against worst", "1st against last, 2nd against second-last"],
  order: ["As the draw runs", "1 against 2, 3 against 4: winners meet winners"],
  draw: ["Drawn at random", ""],
  hand: ["By hand", "the organiser pairs them on its tee sheet"],
};
export const HOLES = [18, 9];
export const isMatch = f => isMatchFormat(f.format);
/** A scramble flight's card is scored by teams, not golfers: nothing carries from it and nobody goes on from it. */
export const isTeam = f => isTeamFormat(f.format);
/** What a flight's board adds up: points, net strokes, or neither (a match, a scramble, match play in groups). Only like carries over to like. */
export const basisOf = f => isMatch(f) || isTeam(f) || f.format === "groupmatch" ? null : f.format === "stroke" ? "net" : "pts";
/** A flight players can be sent on from: anything but a scramble's teams. */
export const sends = f => !isTeam(f);
/** A board that ranks on net strokes: stroke play, and a scramble's team ball. */
export const onNet = f => f.format === "stroke" || f.format === "scramble";
export const newId = p => `${p}${Math.random().toString(36).slice(2, 9)}`;

export const roundIndex = (P, rid) => P.rounds.findIndex(x => x.id === rid);
export const flightsIn = (P, rid) => P.flights.filter(f => f.round === rid);
export const flightById = (P, id) => P.flights.find(f => f.id === id) || null;
export const fromField = f => f.from.some(s => s.field);

/** The event's days, in order, each with the time play starts that day if set: the days set, and any a round is on. */
export function daysOf(P) {
  const set = new Map((P.days || []).map(d => [d.date, d]));
  for (const rd of P.rounds) if (!set.has(rd.date)) set.set(rd.date, { date: rd.date });
  return [...set.values()].sort((a, b) => a.date.localeCompare(b.date));
}
export const dayIndex = (P, date) => daysOf(P).findIndex(d => d.date === date);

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

/** The flights nothing goes on from: the ones whose boards end the event. */
export function finals(P) {
  const used = new Set(P.flights.flatMap(f => [...f.from.map(s => s.flight), ...carried(P, f).map(x => x.id)]).filter(Boolean));
  return P.flights.filter(f => !used.has(f.id));
}

/**
 * The flights that decide a major planned this way: of stacked stages the last alone, as a society's site crowns it, even
 * when a stage before it sends nobody on (everyone plays again); otherwise every flight nothing follows (finals).
 */
export function deciding(P) {
  const list = P.days && stagesOf(P);
  return list && list.length ? [P.flights.find(f => f.id === list.at(-1).flight)].filter(Boolean) : finals(P);
}

/**
 * The matches a seeded list makes, as indexes into it: [a, b], or [a] for a bye. An odd one out is the top seed's
 * bye when seeded, the last one's otherwise. By hand pairs nobody: the organiser does, on the tee sheet.
 */
export function pairUp(n, how, rand = Math.random) {
  let idx = [...Array(n).keys()];
  if (how === "hand") return [];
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

/** "Round 2", or "Round 2 · Gold flight" when the round has more than one; a major set up by its days says "Stage 2". */
export function flightTitle(P, f, short = false) {
  const k = roundIndex(P, f.round) + 1, many = flightsIn(P, f.round).length > 1, w = P.days ? "Stage" : "Round";
  if (short) return many ? f.name : `${w} ${k}`;
  return P.rounds.length > 1 && many ? `${w} ${k} · ${f.name}` : many ? f.name : `${w} ${k}`;
}

export const ordinalOf = n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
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
    return a === 1 && !b ? `all of ${of}` : a === 1 ? `top ${b} of ${of}` : b && b <= a ? `${ordinalOf(a)} of ${of}` : b ? `${ordinalOf(a)}–${ordinalOf(b)} of ${of}` : `${of} from ${ordinalOf(a)} down`;
  }).filter(Boolean).join(", ");
}

// ---------------------------------------------------------------- stages: the plan as blocks stacked one on another
/**
 * How a stage follows the one before it, as the stacker offers it: the whole field again (`field`), the whole field
 * with the scores added on (`carry`), the top `top` going on (`places`, scores carried when they add up alike), or the
 * winners of a match (`winners`). `pair` says who meets whom when the stage is match play.
 */
export const LINKS = {
  field: ["Everyone again", "a board of its own"],
  carry: ["Everyone, scores added on", "one board over both"],
  places: ["The top go on", "places 1 to a number you pick"],
  winners: ["Winners go on", "of the matches before"],
};

/**
 * A plan from stacked stages ({ date, format, holes, link, top, pair, size }), each its own round with one flight, in order.
 * Match play in groups is in groups of `size`, by default 4 when fed by places and the whole field as one group otherwise.
 * A top below 2 is everyone: one going on is no stage, and a society's site refuses it.
 */
export function planFromStages(stages, days = [], keep = {}) {
  const P = { teams: [], squads: {}, through: {}, ...keep, days, rounds: [], flights: [] };
  stages.forEach((s, i) => {
    const rid = s.round || newId("r"), prev = P.flights[i - 1];
    P.rounds.push({ id: rid, date: s.date, course: s.course || null, holes: HOLES.includes(s.holes) ? s.holes : 18 });
    const f = { id: s.flight || newId("f"), round: rid, name: s.name || "Everyone", format: FLIGHT_FORMATS[s.format] ? s.format : "stableford", from: [{ field: true }], carry: [], pair: PAIRINGS[s.pair] ? s.pair : "seeded" };
    const link = prev ? linkFor(prev, s.link) : "field";
    if (link === "places") f.from = [{ flight: prev.id, take: "places", a: 1, b: Math.floor(Number(s.top) || 0) >= 2 ? Math.floor(Number(s.top)) : null }];
    if (link === "winners") f.from = [{ flight: prev.id, take: "winners" }];
    if ((link === "carry" || link === "places") && basisOf(prev) && basisOf(prev) === basisOf(f)) f.carry = [prev.id];
    if (f.format === "groupmatch") f.size = WHOLE(s.size, 0, 8) ? s.size : fromField(f) ? 0 : 4;
    P.flights.push(f);
  });
  return P;
}

/**
 * How many play each of stacked stages ({ format, link, top }), or null where it is the whole field and `field`, its size,
 * is not known: the top n are n, the winners of a match half of those who played it (a bye goes through), and scores
 * added on, or the top with no number, as many as before.
 */
export function playersIn(stages, field = null) {
  const out = [];
  stages.forEach((s, i) => {
    const prev = i ? out[i - 1] : null, link = i ? s.link || "field" : "field", top = Math.floor(Number(s.top) || 0);
    out.push(link === "places" ? top >= 2 ? top : prev : link === "winners" ? prev === null ? null : Math.ceil(prev / 2) : link === "carry" ? prev : field);
  });
  return out;
}

/**
 * Why stacked stages can't end as planned, or null: a knockout that decides it comes down to one match, of 2 players.
 * `field` is the field's size where it is known. A sentence without its full stop.
 */
export function finalProblem(stages, field = null) {
  const last = stages.at(-1);
  if (!last || !isMatch(last) || isTeam(last)) return null;
  const n = playersIn(stages, field).at(-1);
  if (n === 2) return null;
  const has = n === null ? "the whole field" : `${n} player${n === 1 ? "" : "s"}`;
  return n !== null && n < 2 ? `The last stage is match play with only ${has} left for it: take it out, so the stage before decides it`
    : `The last stage is match play, so it must come down to one match of 2 players, and it has ${has}: let the top 2 go on, or add a stage for the winners (a final)`;
}

/** The links a stage after `prev` can have: winners only after a match, places only after a board, none after a scramble. */
export const linksAfter = prev => !sends(prev) ? ["field"] : isMatch(prev) ? ["field", "winners"] : basisOf(prev) ? ["field", "carry", "places"] : ["field", "places"];
const linkFor = (prev, want) => linksAfter(prev).includes(want) ? want : "field";

/**
 * A plan read back as stacked stages, when it is one: every round one flight, each taking the field or the flight just
 * before it. Null for anything the stacker cannot show (several flights in a round, a stage fed from further back, scores
 * carried other than its link carries them), which the event page then edits flight by flight: stacked again, the stages
 * give back the same flights.
 */
export function stagesOf(P) {
  if (P.rounds.some(rd => flightsIn(P, rd.id).length !== 1)) return null;
  const out = [];
  for (const [i, rd] of P.rounds.entries()) {
    const f = flightsIn(P, rd.id)[0], prev = i ? flightsIn(P, P.rounds[i - 1].id)[0] : null;
    const s = { round: rd.id, flight: f.id, name: f.name, date: rd.date, course: rd.course, holes: rd.holes || null, format: f.format, pair: f.pair || "seeded", link: "field", top: null,
      ...f.format === "groupmatch" && { size: f.size ?? 0 } };
    const src = f.from[0];
    if (!fromField(f)) {
      if (!prev || f.from.length !== 1 || src.flight !== prev.id) return null;
      if (src.take === "winners") s.link = "winners";
      else if (src.take === "places" && (src.a || 1) === 1) Object.assign(s, { link: "places", top: src.b });
      else return null;
    } else if ((f.carry || []).length) {
      if (f.carry.length !== 1 || f.carry[0] !== (prev && prev.id)) return null;
      s.link = "carry";
    }
    out.push(s);
  }
  const back = planFromStages(out);
  return back.flights.every(f => JSON.stringify(shapeOf(f)) === JSON.stringify(shapeOf(flightById(P, f.id)))) ? out : null;
}
// what a flight is made of, a missing part read as its readers read it
const shapeOf = f => [f.id, f.round, f.name, f.format, f.pair || "seeded", f.format === "groupmatch" ? f.size ?? 0 : null, f.carry || [],
  f.from.map(s => s.field ? true : [s.flight, s.take, s.a ?? 1, s.b ?? null])];

/**
 * The plan in a few lines, a stage a line, a major's in its stage formats: "Day 1 · 9 holes Stableford", "then the top 8 ·
 * 9 holes match play, best against worst". `field` is the field's size where it is known, so a knockout's last match reads as the final.
 */
export function planLines(P, field = null) {
  const multi = daysOf(P).length > 1, stacked = stagesOf(P), n = stacked && playersIn(stacked, field);
  return P.rounds.map((rd, i) => flightsIn(P, rd.id).map(f => {
    const fmt = P.major || P.fixture ? stageFormatName(f.format) : FLIGHT_FORMATS[f.format][0], holes = rd.holes ? `${rd.holes} holes ` : "";
    const who = i === 0 || fromField(f) ? (f.carry || []).length ? "everyone, scores added on" : i ? "everyone again" : "" : sourceText(P, f);
    // a last knockout of 2 is the final: no pairing to tell
    const pair = !isMatch(f) || fromField(f) ? "" : n && n[i] === 2 && i === P.rounds.length - 1 ? ", the final" : `, ${PAIRINGS[f.pair || "seeded"][0].toLowerCase()}`;
    const groups = f.format !== "groupmatch" ? "" : f.size ? ` of ${f.size}` : ", as one group";
    return `${multi ? `Day ${dayIndex(P, rd.date) + 1} · ` : ""}${who ? `${who} · ` : ""}${holes}${fmt.toLowerCase()}${groups}${pair}`;
  })).flat();
}

// ---------------------------------------------------------------- the shape every copy of a plan must have
const ID = x => typeof x === "string" && /^[A-Za-z0-9_.:|-]{1,100}$/.test(x);
const DAY = x => typeof x === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
const TIME = x => typeof x === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const WHOLE = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const obj = x => !!x && typeof x === "object" && !Array.isArray(x);
export const PLAN_MOST = { days: 14, rounds: 20, flights: 40, from: 8, teams: 12 };

/** What is wrong with a plan, in a few words, or null when every part of it is a shape the app reads. */
export function planProblem(P) {
  if (!obj(P)) return "the plan is not an object";
  const list = (k, most) => Array.isArray(P[k]) && P[k].length <= most;
  if (P.days !== undefined && !(list("days", PLAN_MOST.days) && P.days.every(d => obj(d) && DAY(d.date) && (d.start === undefined || d.start === null || TIME(d.start)))))
    return "a day is not a date with a start time";
  if (!list("rounds", PLAN_MOST.rounds) || !list("flights", PLAN_MOST.flights)) return "too many rounds or flights";
  const rounds = new Map();
  for (const rd of P.rounds) {
    if (!obj(rd) || !ID(rd.id) || !DAY(rd.date)) return "a round has no id or date";
    if (rounds.has(rd.id)) return "two rounds have the same id";
    if (!(rd.course === null || rd.course === undefined || (typeof rd.course === "string" && /^[a-z0-9][a-z0-9_-]{0,99}$/.test(rd.course)))) return "a round's course is not a course";
    if (rd.holes !== undefined && rd.holes !== null && !HOLES.includes(rd.holes)) return "a round is not 9 or 18 holes";
    rounds.set(rd.id, rounds.size);
  }
  const flights = new Map(P.flights.map(f => [obj(f) && f.id, f]));
  if (flights.size !== P.flights.length) return "two flights have the same id";
  for (const f of P.flights) {
    if (!obj(f) || !ID(f.id) || !rounds.has(f.round) || typeof f.name !== "string" || f.name.length > 80) return "a flight has no id, round or name";
    if (!FLIGHT_FORMATS[f.format]) return `${f.name}: not a format a flight plays`;
    if (f.pair !== undefined && !PAIRINGS[f.pair]) return `${f.name}: not a pairing`;
    if (!Array.isArray(f.from) || !f.from.length || f.from.length > PLAN_MOST.from) return `${f.name}: nobody plays it`;
    const earlier = id => flights.has(id) && rounds.get(flights.get(id).round) < rounds.get(f.round);
    for (const s of f.from) {
      if (!obj(s)) return `${f.name}: a source is not an object`;
      if (s.field) continue;
      const x = flights.get(s.flight);
      if (!earlier(s.flight) || !sends(x)) return `${f.name}: takes players from a flight that is not before it`;
      // b below a reads as a alone
      if (s.take === "places" ? isMatch(x) || !WHOLE(s.a ?? 1, 1, Infinity) || !(s.b === null || s.b === undefined || WHOLE(s.b, 1, Infinity))
        : !["winners", "losers"].includes(s.take) || !isMatch(x)) return `${f.name}: takes the wrong thing from ${x.name}`;
    }
    if (f.carry !== undefined && !(Array.isArray(f.carry) && f.carry.every(earlier))) return `${f.name}: adds on scores from a flight that is not before it`;
    if (f.size !== undefined && !WHOLE(f.size, 0, 8)) return `${f.name}: groups of 0 to 8 players`;
  }
  if (P.teams !== undefined && !(list("teams", PLAN_MOST.teams) && P.teams.every(t => typeof t === "string" && t.length <= 200))) return "a team has no name";
  for (const k of ["squads", "through", "at"]) if (P[k] !== undefined && !obj(P[k])) return `${k} is not an object`;
  if (P.major !== undefined && typeof P.major !== "boolean") return "major is not true or false";
  if (P.fixture !== undefined && !ID(P.fixture)) return "the fixture is not an id";
  return null;
}
