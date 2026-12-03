// The ways a league is scored, in words, and the one place every standings table is computed.
import * as S from "../store.js";
import { esc, plural, safeCompute, ui, sheet, ordinal, courseTitle, fmtDate } from "../ui.js";
import { MATCH_TABLES, readsMatches, computeLeaving, isMatchFormat, standings, strokeStandings, matchStandings, gpStandings, eloStandings, majorsStandings, GP_POINTS, ELO, ELO_WEIGHTS, ELO_TYPICAL, ELO_MATCH_ROUND, majorSetting, grossRound, dayCard, leagueCards, tableMembers, fmtToPar, fmtParAvg, fix, REMOVED, apartRemoved, markTwins, dayKey, sharedPlaces, titlePlaces, cmpTuple, inSeatOrder, memberSet } from "../model.js";

export const FORMAT_NAMES = { stableford: "Stableford", stroke: "Stroke play", match: "Matchplay (stroke)",
  matchpts: "Matchplay (Stableford)", soccer: "Football table (stroke)", soccerpts: "Football table (Stableford)",
  gp: "Grand Prix (Stableford)", gpstroke: "Grand Prix (stroke)",
  elo: "Elo rating", elopts: "Elo (Stableford)", elostroke: "Elo (stroke)", elomatch: "Elo (matchplay)", majors: "Majors" };
export const GP_BASIS = { gp: "points", gpstroke: "gross" };
// every match table not on Stableford goes hole by hole on strokes taken, never on handicap
export const MATCH_BASIS = { match: "gross", matchpts: "points", soccer: "gross", soccerpts: "points" };
export const ELO_BASIS = { elo: "all", elopts: "points", elostroke: "gross", elomatch: "match" };
/** The game a head to head is compared in, named after what was picked: points are Stableford, not stroke play. */
export const basisGame = b => b === "points" ? "Stableford" : b === "gross" ? "Stroke play" : "Net stroke play";
export const basisTaker = b => b === "points" ? "the most points" : b === "gross" ? "the fewest strokes" : "the lowest net score";
export const basisWord = b => b === "points" ? "Stableford points" : b === "gross" ? "gross score" : "net strokes";
export const H2H_BASES = [["points", "Stableford", "the most Stableford points", "the higher Stableford points"],
  ["net", "Net score", "the lowest net score", "the lower net score"],
  ["gross", "Gross score", "the lowest gross score", "the lower gross score"]];
export const basisRow = b => H2H_BASES.find(x => x[0] === b) || H2H_BASES[0];
export const basisUnit = b => b === "points" ? "points" : b === "gross" ? "gross strokes" : "net strokes";
export const FORMAT_MODE = { stableford: "Stroke play", stroke: "Stroke play", gp: "Stroke play", gpstroke: "Stroke play",
  match: "Match play", matchpts: "Match play", soccer: "Match play", soccerpts: "Match play",
  elo: "Rating", elopts: "Rating", elostroke: "Rating", elomatch: "Rating", majors: "Stroke play" };
export const FORMAT_BLURB = {
  stableford: "Everyone's Stableford points added up; most points wins",
  stroke: "Everyone's strokes against par added up, no handicap; lowest wins",
  match: "Everyone out the same day plays a match, each hole to the fewest strokes taken, no handicap: 2 for a win, 1 for a draw",
  matchpts: "Everyone out the same day plays a match, each hole to the higher Stableford points: 2 for a win, 1 for a draw",
  soccer: "The same matches on strokes taken, in a football table: 3 for a win, 1 for a draw",
  soccerpts: "The same matches on Stableford points, in a football table: 3 for a win, 1 for a draw",
  gp: "Points for where you finish on each card on Stableford points, as in Formula 1: 25 for the win, then 18, 15, 12…",
  gpstroke: "The same points, with the day finished on strokes against par instead, no handicap; no card, no points",
  elo: "A rating that rises when you beat the players you were out with, more for beating better ones and by more; settled on Stableford, stroke play, a net and a gross match",
  elopts: "The same rating, with each pair settled on Stableford points",
  elostroke: "The same rating, with each pair settled on strokes taken, no handicap",
  elomatch: "The same rating, with each pair settled by a match on strokes taken, hole by hole, no handicap",
  majors: "Every day is a major with two trophies, the most Stableford points and the fewest strokes; the table counts trophies",
};
// The tables a match play round registers in. Every other table, and a society with none of these, never sees one.
export { MATCH_TABLES, readsMatches };

// What settles each game in the one-game Elo tables.
const ELO_GAME = {
  elopts: "Each game goes to whoever has more Stableford points.",
  elostroke: "Each game goes to whoever took fewer strokes, no handicap.",
  elomatch: "Each game is a match hole by hole on strokes taken, no handicap. A match play round counts as the match played.",
};
const ELO_WEIGHT_NAMES = { points: "Stableford", gross: "stroke play", netmatch: "net match", match: "gross match" };
const ELO_TYPICAL_WORDS = { points: n => `${n} Stableford points`, gross: n => `${n} strokes`, match: n => `${n} holes` };
// a normal win in the games this table plays, as the M line names it
const typical = kind => (kind === "elo" ? ["points", "gross", "match"] : [ELO_BASIS[kind]]).map(b => ELO_TYPICAL_WORDS[b](ELO_TYPICAL[b])).join(", ");

/** How an Elo table is worked out, kept short: the day, the formula, a line a letter, and the way into a worked example. */
function eloHow(kind) {
  const all = kind === "elo";
  const weights = Object.entries(ELO_WEIGHTS).map(([b, w]) => `${ELO_WEIGHT_NAMES[b]} ${w}`).join(", ");
  return `<p>Every day out you play everyone from the society on the same holes that day, all at once. Each of those games moves your rating; the day is them added up.</p>
<p class="elof">points = K × ${all ? "Σ w × " : ""}M × (R − E) ÷ N</p>
<p><b>K</b> ${ELO.k} a day, every day<br>
${all ? `<b>w</b> what each game counts: ${weights}<br>
` : ""}<b>M</b> how much you won by, against a normal win: ${typical(kind)}, half that on a nine; from ½ to 2, a little less when the favourite wins<br>
<b>R</b> 1 for a win, ½ for a draw, 0 for a loss<br>
<b>E</b> how likely you were to win, from both ratings<br>
<b>N</b> how many players you played</p>
<p>${all ? `Stableford and the net match use the handicap; stroke play and the gross match do not. A match play round counts as one match, worth ${ELO_MATCH_ROUND}, against the players in your match only.` : ELO_GAME[kind]} Everyone starts on 0 and nobody goes below it.</p>
<p>A society's organisers can make a day a major and have it count more, up to three times a day: either everyone's whole day, or only what whoever topped a board won there (the Stableford board for Stableford, the gross board for stroke play, the most matches won for a match), what anyone loses counting as on any other day.</p>
<p><button type="button" class="btn small" data-act="elo-demo" data-kind="${kind}">See it worked out ›</button></p>`;
}

// The worked example opens over whichever sheet holds the button; loaded only when it is asked for.
globalThis.document?.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act=elo-demo]");
  if (!b) return;
  const { eloDemoSheet } = await import("./elocalc.js");
  eloDemoSheet(b.dataset.kind || "elo");
});

export const FORMAT_NOTES = {
  stableford: "<b>Stroke play.</b> Everyone plays for their own score and nobody plays against anybody: each round gives you your Stableford points and this table adds them up. <b>Rds</b> is rounds played, <b>Wins</b> how often you had the most points on the day, <b>Avg</b> your points per round.",
  stroke: "<b>Stroke play.</b> Each round counts the strokes you took against par, with no handicap, so −2 means two under, taken to 18 holes: a nine counts double. The table ranks on your average per 18 holes, lowest first, and equal averages go to whoever has more rounds with a score. <b>Rds</b> counts those rounds; a round you did not finish a full card for has no score and is marked NR beside your name.",
  match: "<b>Match play.</b> A match play round counts as the match that was played, with no handicap, side against side. On any other card, everyone out on it played a match against everyone else on it. Each hole goes to the fewest strokes taken, with no handicap, and whoever wins more holes wins the match. 2 points for a win, 1 each for a draw. <b>Up</b> is holes won minus holes lost across every match.",
  matchpts: "<b>Match play.</b> A match play round counts as the match that was played, with no handicap, side against side. On any other card, everyone out on it played a match against everyone else on it, and each hole goes to the higher Stableford points. Points stop at zero, so two ruined holes are halved where net scores would still separate them. 2 points for a win, 1 each for a draw. <b>Up</b> is holes won minus holes lost.",
  soccer: "<b>Match play, football table.</b> The same matches, each hole to the fewest strokes taken with no handicap, scored the way a football league is: 3 points for a win, 1 for a draw, nothing for a loss.",
  soccerpts: "<b>Match play, football table.</b> The same matches, each hole on the higher Stableford points, scored 3 for a win, 1 for a draw, nothing for a loss.",
  gp: `<b>Stroke play.</b> Each card hands out points for where you finished on the day on Stableford points, as Formula 1 does: ${GP_POINTS.join(", ")} down the board and nothing after that. Equal points are separated by countback; golfers level on all of it share the place and split the points of the places they cover, so T1 of two is 21.5 each and a win for both. Only this society's players count towards a position, so a guest cannot take the win off you.`,
  gpstroke: `<b>Stroke play.</b> The same ${GP_POINTS.join(", ")} down the board, with the day finished on strokes against par with no handicap rather than on points, so the best card takes the win instead of the best points haul and a 9 and an 18 are ranked the same way. Equal scores are separated by countback on strokes, and golfers level on all of it share the place and its points. A card you did not finish has no position and scores nothing, marked NR.`,
  elo: eloHow("elo"),
  elopts: eloHow("elopts"),
  elostroke: eloHow("elostroke"),
  elomatch: eloHow("elomatch"),
  majors: "<b>Stroke play.</b> Every day this society plays is a major with two trophies: the Stableford trophy for the most points, and the gross trophy for the fewest strokes taken, with no handicap. Golfers level on the total play extra holes for it, once every group is in: whoever is not best on one drops out until one is left, and an organiser enters each hole and its par. Until then they share it. The table counts trophies; golfers level on them share the place.",
};

const forKind = (Ms, kind) => readsMatches(kind) ? Ms : Ms.filter(M => !isMatchFormat(M.format));

// A society in seasons starts a fresh table on the first of its month every year; the year a season starts in names it.
export const seasonOf = (g, date) => { const [y, m] = String(date).split("-").map(Number); return m >= g.seasonStart ? y : y - 1; };
export const seasonName = (g, y) => g.seasonStart === 1 ? String(y) : `${y}–${String(y + 1).slice(2)}`;
export const currentSeason = g => g.seasonStart ? seasonOf(g, S.today()) : null;
export const shownSeason = g => g.seasonStart ? ui.season[g.id] ?? currentSeason(g) : null;
export const inSeason = (g, date, season) => season === null || (!!date && seasonOf(g, date) === season);

/** The bar over a society's pages that says which season they show, and opens the picker. */
export const seasonBar = g => g.seasonStart ? `<button class="seasonbar" data-act="season"><span class="caps">Season</span><b class="num">${esc(seasonName(g, shownSeason(g)))}</b><span class="chev">›</span></button>` : "";

/** Every season `rounds` were played in and the current one, newest first; true once one was picked. */
export async function pickSeason(g, rounds) {
  const years = [...new Set([currentSeason(g), ...rounds.filter(r => r.date).map(r => seasonOf(g, r.date))])].sort((a, b) => b - a);
  const v = await sheet({ title: "Season",
    body: `<div class="fmtpicks">${years.map(y => `<button class="fmtpick${y === shownSeason(g) ? " on" : ""}" data-sheet="${y}">
      <span><b>${esc(seasonName(g, y))}</b><small>${plural(rounds.filter(r => r.date && seasonOf(g, r.date) === y).length, "round")}</small></span></button>`).join("")}</div>`,
    actions: [{ label: "Cancel", value: "no" }] });
  if (!v || v === "no") return false;
  ui.season[g.id] = Number(v);
  return true;
}

/** A society's finished rounds, in one season when it keeps them; `null` is every round. */
export function seasonRounds(g, season = currentSeason(g)) {
  const ids = new Set(S.leagueRoundIds(g.id));
  return S.rounds().filter(r => ids.has(r.id) && r.status === "done" && inSeason(g, r.date, season));
}

/** Computed rounds attached to a league (finished ones), the players in them, and the standings. */
export function leagueResults(g, season = currentSeason(g)) {
  const matches = S.cleanFormats(g.formats).some(readsMatches);
  const Ms = [];
  for (const r of seasonRounds(g, season).filter(r => matches || !isMatchFormat(r.format))) {
    // a league counts claimed contacts as one golfer, not one per address book; seats in the server's order, as the public board has them
    const M = safeCompute(computeLeaving, { ...r, entries: inSeatOrder(r.entries) }, true);
    if (M) Ms.push(Object.assign(M, majorFacts(g, r)));
  }
  const members = tableMembers(Ms, g.membersOnly ? S.tableCountingOf(g) : null);
  return { Ms, members, S: standings(Ms, members, g.bestN) };
}

/** The tables that count no handicap: a golfer left out for want of one still plays in them, off M.gross. */
export const GROSS_KINDS = new Set(["stroke", "gpstroke", "match", "soccer", "elostroke", "elomatch"]);
export const forTable = (Ms, kind) => GROSS_KINDS.has(kind) ? Ms.map(grossRound) : Ms;

/**
 * The golfers a set of rounds could not score, once each, and only those the table would count. `kind` is the table;
 * `season` the rounds their numbers are counted over, so one day's line numbers a golfer as the season's tables do.
 */
export function leftOut(Ms, members, kind = null, season = Ms) {
  const seen = new Map();
  for (const x of forTable(Ms, kind).flatMap(M => M.left || [])) if (!seen.has(x.id ?? x.name) && (!members.since || members.since.has(x.id))) seen.set(x.id ?? x.name, x);
  return numbered([...seen.values()], season);
}

/** Rows of a society's golfers with erased ones numbered (apartRemoved) and two of one name given `twin` (markTwins), as every table numbers them. */
export const numbered = (rows, MsIn) => { const Ms = forTable(MsIn, "stroke"); return markTwins(apartRemoved(rows, Ms), Ms); };

/** One quiet line naming who a board left out and why, so a missing day is never a mystery. */
export function leftLine(left, fix = "") {
  if (!left || !left.length) return "";
  const said = x => x.name.startsWith(REMOVED) && x.why.startsWith(REMOVED) ? REMOVED : x.name;   // apartRemoved numbered the name, not the reason
  const why = x => (x.why.startsWith(`${said(x)}:`) ? x.why.slice(said(x).length + 1) : x.why.slice(said(x).length)).replace(/;.*$/, "").trim();
  return `<p class="muted small leftout">Left out: ${left.map(x => `${nameHtml(x)} (${esc(why(x))})`).join(" · ")}.${fix}</p>`;
}

/** The standings for one way of scoring a league. Every screen and every poster goes through here. */
export function standingsFor(g, MsIn, members, kind) {
  const Sx = tableFor(g, forKind(forTable(MsIn, kind), kind), members, kind);
  return { ...Sx, rows: numbered(Sx.rows, MsIn) };
}

/** A golfer's name as a table shows it, with the quiet number that tells two of the same name apart (markTwins). */
export const nameHtml = r => `${esc(r.name)}${r.twin ? ` <span class="muted small">(${r.twin})</span>` : ""}`;

function tableFor(g, Ms, members, kind) {
  if (kind === "stroke") return strokeStandings(Ms, members, g.bestN);
  if (kind in GP_BASIS) return gpStandings(Ms, members, g.bestN, GP_POINTS, GP_BASIS[kind]);
  if (kind in MATCH_BASIS) return matchStandings(Ms, members, kind.startsWith("soccer") ? 3 : 2, 1, MATCH_BASIS[kind]);
  if (kind in ELO_BASIS) return eloStandings(Ms, members, ELO_BASIS[kind], null, majorSetting(g.majorElo));
  if (kind === "majors") return majorsStandings(Ms, members);
  return standings(Ms, members, g.bestN);
}

export { REMOVED };

/** A table place as it is shown: "T5" when it is shared, and the ordinal ("5th") or the bare number otherwise. */
export const placeText = r => `${r.tied ? "T" : ""}${r.place}`;
export const placeOrdinal = r => r.tied ? `T${r.place}` : ordinal(r.place);

/**
 * The most recent day, and the table as it stood before it. A league counts by the day, so the question
 * "did I move?" is the same table run again over everything but the last card -- which works for every way
 * of scoring without any of them knowing about it, and needs nothing stored.
 */
export function sinceLast(g, MsIn, members, kind) {
  const Ms = forKind(forTable(MsIn, kind), kind);
  const cards = leagueCards(Ms).filter(c => c.date);
  if (!cards.length) return null;
  // the unit is the day, not the card: one Sunday split over two loops is two cards and one outing, so
  // taking only one of them away would credit the other to the table "before" it was played
  const day = cards.reduce((d, c) => (String(c.date) > d ? String(c.date) : d), "");
  const onTheDay = cards.filter(c => String(c.date) === day);
  const before = Ms.filter(M => !onTheDay.some(c => c.rounds.includes(M)));
  const was = before.length ? new Map(standingsFor(g, before, members, kind).rows.map(r => [r.id, r.place])) : null;
  const last = onTheDay.reduce((x, y) => (y.players.length > x.players.length ? y : x));
  return { last, onTheDay, day, was, first: !before.length };
}

/**
 * The table as it stood after each day, one column a day, for the climb chart. Every way of scoring gets it
 * the way sinceLast does, by running the table again over a prefix of the days. Undated rounds count from the
 * start, as the Elo table plays them first.
 */
export function boardOverTime(g, Ms, members, kind) {
  const days = [...new Set(Ms.map(M => M.date).filter(Boolean))].sort();
  const now = standingsFor(g, Ms, members, kind).rows.filter(r => r.played);
  const players = now.map(r => ({ id: r.id, name: r.name, place: r.place, vals: [], played: [] }));
  const seen = new Map();
  for (const d of days) {
    const rows = new Map(standingsFor(g, Ms.filter(M => !M.date || M.date <= d), members, kind).rows.map(r => [r.id, r]));
    for (const p of players) {
      const r = rows.get(p.id), on = !!(r && r.played);
      p.vals.push(on ? decidingValue(kind, r) : null);
      // a day they sat out leaves the count where it was; the line carries on without a node there
      p.played.push(on && r.played > (seen.get(p.id) || 0));
      seen.set(p.id, on ? r.played : 0);
    }
  }
  return { days, players };
}

/** Stroke play is lowest-wins on a to-par total, which a chart of scores going up would draw upside down. */
export const climbs = kind => kind !== "stroke";

/** What a player's line in a league's table is worth, in that league's own units. */
export function standingValue(kind, r) {
  if (kind in ELO_BASIS) return `${Math.round(r.score)} pts`;
  if (kind === "stroke") return r.played ? fmtParAvg(r.counted) : "–";
  if (kind in MATCH_BASIS) return `${r.points} pts`;
  if (kind === "majors") return plural(r.counted, "trophy", "trophies");
  return `${r.counted} pts`;
}

/**
 * One standings row as the board draws it: the number the league is decided on, the unit under it, and the
 * figures that used to be columns said as one line. Every format keeps its own facts; only the shape is
 * shared, so a phone gets three things across instead of eight.
 */
export function boardLine(kind, r, g) {
  const cards = n => plural(n, "card");
  if (kind in ELO_BASIS) {
    const moved = r.last === null ? "" : ` · ${eloDelta(r.last)} last time`;
    return { value: String(Math.round(r.score)), unit: "pts",
      sub: `${plural(r.played, "day")}${moved}` };
  }
  if (kind in MATCH_BASIS) {
    const word = kind.startsWith("soccer") ? "played" : "matches";
    return { value: String(r.points), unit: "pts",
      sub: `${r.played} ${word} · ${r.won} W ${r.drawn} D ${r.lost} L${r.up ? ` · ${r.up > 0 ? "+" : ""}${r.up} up` : ""}` };
  }
  if (kind === "stroke") {
    const nr = r.nr ? ` · ${plural(r.nr, "no return")}` : "";
    const unit = g.bestN ? `best ${g.bestN} per 18` : "per 18";
    if (!r.played) return { value: "–", unit, sub: r.nr ? `no card returned${nr}` : "no cards yet" };
    return { value: fmtParAvg(r.counted), unit,
      sub: `${cards(r.played)}${g.bestN ? ` · ${fmtParAvg(r.avg)} over all` : ""}${r.wins ? ` · ${plural(r.wins, "win")}` : ""}${nr}` };
  }
  if (kind === "majors") return { value: String(r.counted), unit: r.counted === 1 ? "trophy" : "trophies",
    sub: `${plural(r.played, "major")}${r.counted ? ` · ${r.stbl} Stableford · ${r.gross} gross` : ""}` };
  if (kind in GP_BASIS) {
    const nr = r.nr ? ` · ${r.nr} scored nothing` : "";
    return { value: String(r.counted), unit: g.bestN ? `best ${g.bestN}` : "pts",
      sub: `${cards(r.played)}${r.wins ? ` · ${plural(r.wins, "win")}` : ""}${r.best ? ` · best ${r.best}` : ""}${nr}` };
  }
  return { value: String(r.counted), unit: g.bestN ? `best ${g.bestN}` : "pts",
    sub: `${cards(r.played)} · ${fix(r.avg)} avg${r.wins ? ` · ${plural(r.wins, "win")}` : ""}` };
}

/** How each table splits a tie, in the order its standings sort does. */
export const tieWords = kind => kind === "stroke" ? "Equal averages go to whoever has more rounds with a score, then the best round."
  : kind in MATCH_BASIS ? "Equal points go to more holes up, then more matches won."
  : kind in GP_BASIS ? "Equal points go to more wins, then the best day."
  : kind === "majors" ? "Golfers level on trophies share the place."
  : "Equal totals go to the higher average, then the best round.";

/** The value a table is actually ordered on, so the screen can tell when two rows were split on countback. */
export const decidingValue = (kind, r) => kind in MATCH_BASIS ? r.points : kind in ELO_BASIS ? Math.round(r.score) : r.counted;
export const eloDelta = d => { const x = Math.round(d); return x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "±0"; };

/** One player's working for one day of an Elo table, as eloStandings traces it; null when they had no game that day. */
export function eloWorking(g, MsIn, members, kind, id, date) {
  const trace = { id, date: String(date ?? "") };
  eloStandings(forKind(forTable(MsIn, kind), kind), members, ELO_BASIS[kind], trace, majorSetting(g.majorElo));
  return trace.cards ? trace : null;
}

// The parts of a day's Elo, in the order ELO_GAME explains them.
const ELO_PART_NAMES = { points: "Stableford", gross: "stroke play", netmatch: "net match", match: "gross match", net: "net score", played: "the match" };

/**
 * Where one day's rating change came from: each part as whole points that add up to the change shown, by
 * largest remainder, so "+4 Stableford · +7 gross match" never sums to something the board does not say.
 * Parts that come to 0 are left out. A day the floor at 0 cut short says so, rather than adding up wrong.
 */
export function eloDay(h) {
  const keys = Object.keys(ELO_PART_NAMES).filter(k => k in h.parts);
  const floored = Math.round(h.delta) !== h.change && h.rating === 0;
  const target = floored ? Math.round(h.delta) : h.change;
  const whole = keys.map(k => Math.floor(h.parts[k]));
  let left = target - whole.reduce((a, b) => a + b, 0);
  const byFrac = keys.map((k, i) => [i, h.parts[k] - whole[i]]).sort((a, b) => b[1] - a[1]);
  for (let j = 0; left > 0 && j < byFrac.length; j++, left--) whole[byFrac[j][0]]++;
  for (let j = byFrac.length - 1; left < 0 && j >= 0; j--, left++) whole[byFrac[j][0]]--;
  const parts = keys.map((k, i) => [ELO_PART_NAMES[k], whole[i]]).filter(([, v]) => v !== 0);
  return { change: h.change, parts: parts.length > 1 || floored ? parts : [], floored };
}

/** What a round is settled on in each way of scoring: Stableford points, net strokes, or strokes taken. */
export const dayBasis = kind => GP_BASIS[kind] || MATCH_BASIS[kind] || (kind === "elomatch" || kind === "elostroke" || kind === "stroke" ? "gross" : "points");

/**
 * One day's board in the league's own currency. A football-table or stroke-play league whose day is read off
 * the Stableford board crowns the wrong player in the largest type on the screen, so the sort follows the
 * league.
 */
/** A match on a society's day, in words: "Ties beat Maurits 2 UP", or how it stands. */
export function matchSentence(m) {
  const names = k => m.sides[k].join(" & ");
  if (!m.result) return `${names("A")} v ${names("B")}: ${m.status}`;
  if (!m.leader) return `${names("A")} and ${names("B")} halved`;
  return `${names(m.leader)} beat ${names(m.leader === "A" ? "B" : "A")} ${m.margin}`;
}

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
// club first, loop second: "18 holes" alone does not say where the day was
export const dayWhere = c => (c.course && (c.course.unlisted ? c.course.loop || c.course.name : courseTitle(c.course))) || c.name || "";
/** What a major is called: the name on its first card (its event's, for a major set up as one), else its date. */
export const majorName = c => {
  const r = (c.rounds || []).map(M => S.getRound(M.id)).find(Boolean);
  return (r && String(r.name || "").trim()) || (c.date ? fmtDate(c.date) : c.name || "");
};
/** How a society is laid out (MAJORS-PLAN.md): "season", "tour" (a season with majors in it) or "majors" (majors alone). */
export const layoutOf = g => g.layout || (S.cleanFormats(g.formats).join() === "majors" ? "majors" : "season");
/** A society of majors alone: a few days that matter, run by its organisers, every one of them a major. */
export const isMajors = g => layoutOf(g) === "majors";
/** Whether a society's organisers make a day a major or an ordinary one: every society but one of majors alone, where all are. */
export const marksMajors = g => !isMajors(g);
/** Whether a day is one of a society's majors. */
export const isMajorDay = (g, c) => isMajors(g) || !!c.major;
/**
 * What a society's round is, said before it is played: "Major · Stableford and gross trophies · counts twice in the Elo",
 * or the tables an ordinary day counts for. `short` says just "Major" or the table it opens on. Null off a society.
 */
export function dayIs(r, short = false) {
  const g = r.leagueId && S.getLeague(r.leagueId);
  if (!g) return null;
  const fs = S.cleanFormats(g.formats), m = majorSetting(g.majorElo);
  if (isMajors(g) || (S.leagueRoundRow(g.id, r.id) || {}).major) return short ? "Major" : ["Major", "Stableford and gross trophies",
    !isMajors(g) && m.weight !== 1 && fs.some(f => f in ELO_BASIS) ? `counts ${majorTimes(m.weight)} in the Elo` : ""].filter(Boolean).join(" · ");
  return short ? FORMAT_NAMES[fs[0]] : fs.map(f => FORMAT_NAMES[f]).join(", ");
}
/** A major's Elo weight in words: "twice", "one and a half times". */
export const majorTimes = w => ({ 1: "once", 1.5: "one and a half times", 2: "twice", 3: "three times" })[w] || `${w} times`;
/**
 * What a round's day is in a society: `major`, and on a major its play-offs ({} until one is entered); a society site's fixture
 * has none, its site confirming the champions. `row` is the round's society row as the public board serves it, else the phone's.
 */
export function majorFacts(g, r, row = S.leagueRoundRow(g.id, r.id)) {
  const major = isMajors(g) || !!(row && row.major);
  const fixture = r.eventId && S.fixtureEvent(S.getEvent(r.eventId));
  return { major, playoffs: major && !fixture ? (row && row.playoffs) || {} : null };
}
// a day's card off the rounds a table reads, so a gross board has the golfers with no index the gross table counts
const tableCards = new WeakMap();
function tableCard(kind, c, Ms) {
  if (!GROSS_KINDS.has(kind) || !Ms.some(M => M.gross)) return c;
  if (!tableCards.has(Ms)) tableCards.set(Ms, leagueCards(forTable(Ms, kind)));
  return dayCard(tableCards.get(Ms), String(c.key ?? c.id)) || c;
}

/**
 * Which row is this phone's. A league collapses a claimed contact into the account that claimed it, so my
 * line is under my identity as often as under my own id; asking only for `me.id` leaves a claimed player
 * unmarked on every board. One answer, used by every screen that draws a standings row.
 */
export const isMyRow = (r, me) => !!me && !!r && (r.id === S.identityOf(me.id) || r.id === me.id);
export const myRow = (rows, me) => (me && rows.find(r => isMyRow(r, me))) || null;

export function standingsTable(kind, Sx, g, me, cls = "") {
  const rows = Sx.rows;
  const mark = r => isMyRow(r, me) ? "acc" : "";
  if (!rows.length) return `<p class="muted center">Nothing to rank yet.</p>`;
  if (kind === "stableford") return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>Rds</th><th>Wins</th><th>Best</th><th>Avg</th><th>${g.bestN ? `Best ${g.bestN}` : "Points"}</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}</td><td>${r.played}</td><td>${r.wins}</td><td>${r.best}</td><td>${fix(r.avg)}</td><td class="acc">${r.counted}</td></tr>`).join("")}</tbody></table>`;
  if (kind === "majors") return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>Majors</th><th>Stableford</th><th>Gross</th><th>Trophies</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}</td><td>${r.played}</td><td>${r.stbl}</td><td>${r.gross}</td><td class="acc">${r.counted}</td></tr>`).join("")}</tbody></table>`;
  if (kind in GP_BASIS) return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>Rds</th><th>Wins</th><th>Best</th><th>Avg</th><th>${g.bestN ? `Best ${g.bestN}` : "Points"}</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}${r.nr ? ` <span class="muted small">(${r.nr} NR)</span>` : ""}</td><td>${r.played}</td><td>${r.wins}</td><td>${r.best}</td><td>${fix(r.avg)}</td><td class="acc">${r.counted}</td></tr>`).join("")}</tbody></table>`;
  if (kind in ELO_BASIS) return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>Days</th><th>W</th><th>D</th><th>L</th><th>Peak</th><th>Last</th><th>Pts</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${Math.round(r.peak)}</td><td>${r.last === null ? "–" : eloDelta(r.last)}</td><td class="acc">${Math.round(r.score)}</td></tr>`).join("")}</tbody></table>`;
  if (kind === "stroke") return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>Rds</th><th>Wins</th><th>Best</th><th>Avg</th><th>${g.bestN ? `Best ${g.bestN}` : "Per 18"}</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}${r.nr ? ` <span class="muted small">(${r.nr} NR)</span>` : ""}</td><td>${r.played}</td><td>${r.wins}</td><td>${r.best === null ? "–" : fmtParAvg(r.best)}</td><td>${r.played ? fmtParAvg(r.avg) : "–"}</td><td class="acc">${r.played ? fmtParAvg(r.counted) : "–"}</td></tr>`).join("")}</tbody></table>`;
  return `<table class="stand ${cls}"><thead><tr><th class="pos">#</th><th class="l">Player</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Up</th><th>Pts</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${mark(r)}"><td class="pos">${placeText(r)}</td><td class="l">${nameHtml(r)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.up > 0 ? "+" : ""}${r.up}</td><td class="acc">${r.points}</td></tr>`).join("")}</tbody></table>`;
}
