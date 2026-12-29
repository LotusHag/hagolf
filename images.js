// What every share button hands out: which images fit a round, a society, an event or your own numbers, which one
// each place opens on, and how each is drawn. ui.js's shareSheet shows them; every image a place has is listed there.
import * as S from "./store.js";
import * as B from "./brand.js";
import * as A from "./auth.js";
import { courseBy, courseTitle, plural, firstName, themeForRound, themeFor, appTheme, makeTheme, sizedLooks, fmtDate } from "./ui.js";
import { computeLeaving, leagueStats, isMatchFormat, onPoints, fix, fmtToPar, twinsOnCard, inSeatOrder } from "./model.js";
import { grossLeaderboard, stablefordLeaderboard, netLeaderboard, matchPoster, bothBoards, holesPoster, standingsPoster, dayPoster, eventPoster, STANDINGS_TITLES } from "./posters.js";
import * as Fl from "./flights.js";
import { statsFieldPoster, statsNinesPoster, statsExtrasPoster, statsPlayerPoster, statsMinePoster } from "./statsposters.js";
import { renderCards } from "./cards.js";
import { BRAND_STYLES, dayOutSheet, leagueSheet } from "./brandsheets.js";
import { leagueResults, standingsFor, FORMAT_NAMES, shownSeason, isMyRow } from "./screens/formats.js";
import { ninesForPoster, leagueRounds } from "./screens/stats.js";

// the extras (putts, fairways and the rest) go on every image of a card that kept them
const EXTRAS = { extras: true };

// ---------------------------------------------------------------- a round
/** Every round image by its key: what a person calls it, and how it is drawn. */
export const ROUND_IMAGES = {
  stbl: { name: "Stableford board", make: (M, T) => stablefordLeaderboard(M, T) },
  net: { name: "Net board", make: (M, T) => netLeaderboard(M, T) },
  gross: { name: "Gross board", make: (M, T) => grossLeaderboard(M, T) },
  both: { name: "Both boards", make: (M, T) => bothBoards(M, T) },
  match: { name: "The match", make: (M, T) => matchPoster(M, T) },
  holes: { name: "How the holes played", make: (M, T) => holesPoster(M, T) },
};

/**
 * The images that fit how a card was scored, its own board first. A match is read as the match, so no board
 * of net or points is offered on one; a stroke-play card is settled on net, so its board is the net board.
 */
export function roundKinds(M, brand = null) {
  const f = M.format || "stableford";
  const list = isMatchFormat(f) ? [...(M.matches.length ? ["match"] : []), "cards", "holes"]
    : onPoints(f) ? ["stbl", "gross", "both", "holes", "cards"] : ["net", "gross", "holes", "cards"];
  const allowed = B.kindsOf(brand);
  // a partner who offers a board offers the board this card is settled on, even one that is newer than its list
  return allowed ? list.filter(k => allowed.includes(k) || ((k === "net" || k === "match") && (allowed.includes("stbl") || allowed.includes("gross")))) : list;
}

/** Which seat on a round is mine: my own, or the scramble team I played in. */
function mySeatId(r) {
  const seat = S.mySeat(r);
  if (!seat) return null;
  if (seat.role !== "member") return seat.playerId;
  const team = r.entries.find(t => t.role === "team" && (t.members || []).includes(seat.playerId));
  return team ? team.playerId : null;
}

const fileName = (title, name, tag) => `${title} - ${name}${tag ? " (phone)" : ""}.png`.replace(/[\\/:*?"<>|]+/g, "-");
/** One image in the size this phone last chose, named the way a person would name it. */
const sized = (T, title, name, make) => sizedLooks(T).map(([Tz, tag]) => ({ fig: make(Tz), file: fileName(title, name, tag) }));

/** A card computed for its images, two golfers of one name on it numbered as its review numbers them. */
export const cardBoards = (r, c) => twinsOnCard(computeLeaving(c, S.toModelRound(r)), inSeatOrder(S.scoringSeats(r)).map(e => ({ id: e.playerId, name: e.name })));

function roundModel(rid) {
  const r = S.getRound(rid), c = r && courseBy(r.course);
  if (!c) return null;
  try { return { r, M: cardBoards(r, c) }; } catch (e) { return null; }
}

export function roundDefault(M, r) {
  const kinds = roundKinds(M, B.brandOfRound(r.id));
  if (M.field === 1 && !M.matches.length && kinds.includes("cards")) return "cards";
  return kinds[0];
}

/** "12 players · Daan first on 42": what the board says, in the words under its name. */
function roundSays(M, key) {
  if (key === "match") return M.matches.length === 1 ? (M.matches[0].result || M.matches[0].status) : plural(M.matches.length, "match", "matches");
  const top = key === "net" ? [...M.players].filter(p => p.net !== null).sort((a, b) => a.net - b.net)[0]
    : key === "gross" ? (M.gross || M).gross_board[0] : M.stbl_board[0];
  const v = !top ? "" : key === "net" ? `net ${top.net}` : key === "gross" ? `${top.gross}` : `${top.pts} pts`;
  return [plural(M.field, "player"), top && v ? `${firstName(top.name)} first on ${v}` : ""].filter(Boolean).join(" · ");
}

/**
 * Every image of a finished card: its boards, then every player's card, mine first. It opens on `want`, or on the board
 * the card is settled on; `pid` opens it on that player's card. Null while there is no finished card to draw.
 */
export function roundImages(rid, want = null, pid = null) {
  const x = roundModel(rid);
  if (!x || !x.M.field) return null;
  const { r, M } = x, brand = B.brandOfRound(rid);
  const T = makeTheme(themeForRound(rid));
  const kinds = roundKinds(M, brand), me = mySeatId(r);
  const draw = make => () => B.withBrand(brand, r.date, () => make());
  const choices = [];
  // a partner's round leads with the partner's own sheet, where the card is not settled as a match
  if (brand && !isMatchFormat(M.format)) {
    const st = styleOf(brand, "dayout");
    choices.push({ key: `bs:dayout:${st}`, label: `${brand.name}'s board`, sub: roundSays(M, kinds[0]), render: draw(() => sized(T, r.name, "Day out", Tz => dayOutSheet(M, Tz, st))) });
  }
  for (const k of kinds.filter(k => k !== "cards"))
    choices.push({ key: k, label: ROUND_IMAGES[k].name, sub: k === "both" || k === "holes" ? plural(M.field, "player") : roundSays(M, k), render: draw(() => sized(T, r.name, ROUND_IMAGES[k].name, Tz => ROUND_IMAGES[k].make(M, Tz))) });
  if (kinds.includes("cards")) {
    const players = [...M.players].sort((a, b) => (b.id === me) - (a.id === me));
    for (const p of players) choices.push({ key: `card:${p.id}`, group: "Cards", label: p.id === me ? "Your card" : p.name,
      sub: p.gross === null ? "no return" : `${p.gross} gross${isMatchFormat(M.format) ? "" : ` · ${p.pts} pts`}`,
      render: draw(() => sized(T, r.name, p.name, Tz => renderCards(M, Tz, [p.name], EXTRAS)[0].fig)) });
  }
  const key = pid ? `card:${pid}` : want || (choices[0]?.key.startsWith("bs:") ? choices[0].key : roundDefault(M, r));
  // "cards" is my card, or the first one when I am not on it
  const at = choices.findIndex(c => c.key === (key === "cards" ? `card:${me}` : key));
  return { choices, open: at >= 0 ? at : key === "cards" ? Math.max(choices.findIndex(c => c.group === "Cards"), 0) : 0 };
}

const styleOf = (b, kind) => { const s = b && b.template && b.template.styles && b.template.styles[kind]; return BRAND_STYLES[kind].some(x => x.key === s) ? s : BRAND_STYLES[kind][0].key; };

// ---------------------------------------------------------------- an event
/** The event's format as a poster: every round, every flight, who goes where, and how each stands. */
function eventFormat(e, P) {
  const finals = new Set(Fl.finals(P).map(f => f.id));
  const lines = f => Fl.isMatch(f)
    ? Fl.matchesOf(e, f).slice(0, 4).map(m => [`${m.sides.A.map(firstName).join(" & ")} v ${m.sides.B.map(firstName).join(" & ")}`, m.result ? m.margin : m.thru ? m.status.replace(/ thru \d+$/, "") : ""])
    : Fl.standing(e, f, P).filter(x => x.holes).slice(0, 3).map((x, i) => [`${i + 1}  ${x.name}${x.twin ? ` (${x.twin})` : ""}`, f.format === "stroke" ? fmtToPar(x.net) : `${x.mp ?? x.pts}`]);
  return {
    title: e.name, kicker: "The format",
    sub: P.rounds.length ? `${fmtDate(P.rounds[0].date)}${P.rounds.length > 1 ? ` – ${fmtDate(P.rounds[P.rounds.length - 1].date)}` : ""}` : "",
    rounds: P.rounds.map((rd, k) => ({ title: `${P.days ? "Stage" : "Round"} ${k + 1}`, sub: `${fmtDate(rd.date)} · ${courseTitle(courseBy(rd.course) || { name: rd.course })}`,
      flights: Fl.flightsIn(P, rd.id).map(f => {
        const to = f.from.map(s => s.flight).filter(Boolean);
        return { id: f.id, name: f.name, how: `${Fl.formatName(P, f.format)}${Fl.carried(P, f).length ? ", scores added on" : ""}`, from: (s => s.charAt(0).toUpperCase() + s.slice(1))(Fl.sourceText(P, f)),
          lines: lines(f), final: finals.has(f.id), to, carry: (f.carry || []).filter(id => !to.includes(id)) };
      }) })),
  };
}

/** A flight's board as a sheet: its places with what they carried in, or its matches. */
function flightBoard(e, P, f) {
  const rd = P.rounds.find(x => x.id === f.round), match = Fl.isMatch(f), mp = Fl.onMatchPts(P, f), net = !mp && Fl.onNet(f), carried = Fl.carried(P, f), carries = carried.length > 0;
  // a board that adds on earlier rounds is the event's overall one, not the last round's
  const first = carries ? P.rounds.find(x => carried.some(c => c.round === x.id)) : null;
  return { title: Fl.boardTitle(P, f), kicker: e.name, sub: first && first.date !== rd.date ? `${fmtDate(first.date)} to ${fmtDate(rd.date)}` : `${fmtDate(rd.date)} · ${courseTitle(courseBy(rd.course) || { name: rd.course })}`,
    right: Fl.formatName(P, f.format), unit: net ? "Net" : mp ? "Match points" : "Points",
    rows: match ? [] : Fl.standing(e, f, P).filter(x => x.holes).map(x => ({ place: x.place, tied: x.tied, name: x.name, twin: x.twin, value: net ? fmtToPar(x.net) : String(x.mp ?? x.pts),
      sub: carries ? `${plural(x.rounds, "round")} · ${x.holes} holes` : `${x.holes} holes` })),
    matches: match ? Fl.matchesOf(e, f).map(m => `${m.sides.A.join(" & ")} v ${m.sides.B.join(" & ")}: ${m.result || m.status}`) : [] };
}

/** An event's images: the format first, then the board of every flight that ends it and has a score on it. */
export function eventImages(id) {
  const e = S.getEvent(id), P = e && Fl.planOf(e), first = e && Fl.cardOf(e, P.flights[0]);
  if (!first) return null;
  const T = makeTheme(themeForRound(first.id));
  const D = eventFormat(e, P);
  const choices = [{ key: "format", label: "The format", sub: plural(P.rounds.length, P.days ? "stage" : "round"), render: () => sized(T, e.name, "The format", Tz => eventPoster(D, Tz)) }];
  for (const f of Fl.finals(P)) {
    const B = flightBoard(e, P, f);
    if (B.rows.length || B.matches.length) choices.push({ key: f.id, label: B.title, sub: Fl.flightState(e, f, P), render: () => sized(T, e.name, B.title, Tz => dayPoster(B, Tz)) });
  }
  return { choices, open: 0 };
}

// ---------------------------------------------------------------- a society
const tableLabel = (formats, kind) => formats.length === 1 && kind === "stableford" ? "The table" : `The table, ${FORMAT_NAMES[kind] || kind}`;

/**
 * Everything a society can send, in one list: a table for every way it is scored, the day (`day`, the one on screen or
 * the last one played, as league.js draws it: { D, rids }), the season's sheets, then every member's season, `pid`
 * (or me) first. It opens on `pid`'s season, else the day when `onDay`, else the table in `kind`. Null before a day is played.
 */
export function societyImages(gid, { kind, day = null, onDay = false, pid = null } = {}) {
  const g = S.getLeague(gid);
  if (!g) return null;
  const { Ms, members } = leagueResults(g, shownSeason(g));
  if (!Ms.length) return null;
  const brand = B.brandOfLeague(g), T = makeTheme(themeFor(g));
  const St = leagueStats(Ms, members);
  const draw = (title, name, make, date = null) => () => B.withBrand(brand, date, () => sized(T, title, name, make));
  const formats = S.cleanFormats(g.formats);
  const choices = formats.map(f => ({ key: `table:${f}`, label: tableLabel(formats, f),
    sub: (() => { const rows = standingsFor(g, Ms, members, f).rows; return rows.length ? `${plural(rows.length, "player")} · ${firstName(rows[0].name)} on top` : "nobody ranked yet"; })(),
    render: draw(g.name, STANDINGS_TITLES[f] || "Table", Tz => brand ? leagueSheet(standingsFor(g, Ms, members, f), g, Tz, f, styleOf(brand, "league")) : standingsPoster(standingsFor(g, Ms, members, f), g, Tz, f)) }));
  if (day) {
    choices.push({ key: "day", label: day.D.title, sub: day.D.says, render: draw(g.name, day.D.title, Tz => dayPoster(day.D, Tz)) });
    const holes = day.rids.length === 1 && roundModel(day.rids[0]);
    if (holes) choices.push({ key: "holes", label: `${day.D.title}: how the holes played`, sub: plural(holes.M.field, "player"),
      render: draw(holes.r.name, ROUND_IMAGES.holes.name, Tz => holesPoster(holes.M, Tz), holes.r.date) });
  }
  if (St.rounds.length) {
    choices.push({ key: "field", label: "How this society scores", sub: plural(St.field.cards, "day"), render: draw(g.name, "How this society scores", Tz => statsFieldPoster(St, g, Tz, EXTRAS)) });
    const N = ninesForPoster(leagueRounds(gid), members);
    if (N.length) choices.push({ key: "nines", label: "The nines walked", sub: plural(N.length, "loop"), render: draw(g.name, "The nines walked", Tz => statsNinesPoster(N, g, Tz)) });
    if (St.field.statline.any) choices.push({ key: "extras", label: "Putts, fairways and the rest", sub: `${plural(St.players.filter(p => p.statline.any).length, "player")} keep them`,
      render: draw(g.name, "Putts, fairways and the rest", Tz => statsExtrasPoster(St, g, Tz)) });
  }
  const me = S.me(), first = p => pid ? p.id === pid : isMyRow(p, me);
  for (const p of [...St.players].sort((a, b) => first(b) - first(a) || a.name.localeCompare(b.name)))
    choices.push({ key: `season:${p.id}`, group: "Seasons", label: p.name, sub: `${plural(p.played, "day")} · ${fix(p.avgPts)} points a round`,
      render: draw(g.name, p.name, Tz => statsPlayerPoster(St, p, g, Tz, EXTRAS)) });
  const want = pid ? `season:${pid}` : onDay && day ? "day" : `table:${formats.includes(kind) ? kind : formats[0]}`;
  return { choices, open: Math.max(choices.findIndex(c => c.key === want), 0) };
}

// ---------------------------------------------------------------- my own numbers
/** Every round I played, on one sheet: the handicap, the average, the best and the form the site promises. */
export function mineImages(St, p) {
  const acc = A.account();
  const hi = acc && acc.hi !== null && acc.hi !== undefined ? acc.hi : null;
  const T = makeTheme(appTheme());
  const name = (S.me() || {}).name || p.name;
  return { choices: [{ key: "mine", label: "Your season", sub: `${plural(p.played, "round")} · ${fix(p.avgPts)} points a round`,
    render: () => sized(T, name, "My season", Tz => statsMinePoster(St, p, Tz, { ...EXTRAS, hi, name })) }], open: 0 };
}
