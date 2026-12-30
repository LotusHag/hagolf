// The board while a round is in play.
import * as S from "../store.js";
import { isMatchFormat, handicapFor, soFar, cardTwins, inSeatOrder, groupRanking, computeLeaving, netBoard } from "../model.js";
import { courseBy, plural } from "../ui.js";
import { placed } from "../places.js";

/** The course handicap a seat plays off: its own, or on a card still being played the club table's for its tee. A finished card keeps what it was played off. */
export const pchOf = (r, e) => e.courseHandicap ?? (r.status === "done" ? null : S.getPch(e.contactId || e.playerId, r.course, e.tee));

/** This phone hides Stableford points while scoring; a match settled on points always shows them. */
export const pointsHidden = r => !!S.state.settings.hidePoints && !isMatchFormat(r.format);

/**
 * The board while a round is in play: points, strokes or net to par, over the holes each card has played, or match points
 * by group on match play in groups (`mp`). `net` forces net; `strokes` is points hidden.
 */
export function liveBoard(r, course = null, { net = false, strokes = false } = {}) {
  const c = course || courseBy(r.course);
  if (!c) return null;
  const rows = [], left = [];
  let through = 0;
  // a stroke card (a society's stroke day) goes on strokes taken; a scramble's team ball goes on net, except in a society
  // site's Major, where every team plays every other for match points, as its site ranks it (Golf Goons Rule M2.15)
  const teamsMatch = r.format === "scramble" && S.fixtureCard(r);
  const by = r.format === "groupmatch" || teamsMatch ? "match" : net ? "net" : r.format === "stroke" ? "gross" : strokes || r.format === "scramble" ? "net" : "pts";
  for (const e of S.scoringSeats(r)) {
    let info;
    const seat = { ...e, courseHandicap: pchOf(r, e), memberSeats: S.memberSeats(r, e) };
    // a golfer the card cannot give a handicap is never ranked off scratch: left out by name, as the finished round does,
    // except on strokes taken, which need no handicap
    try { info = handicapFor(c, seat, r.defaultTee, r.allowance); } catch (err) {
      try { if (by !== "gross") throw err; info = handicapFor(c, { ...seat, courseHandicap: 0 }, r.defaultTee, r.allowance); }
      catch (err2) { left.push({ id: e.playerId, name: e.name, why: `${e.name}: ${err.message}` }); continue; }
    }
    const t = soFar(e.scores, e.penalties, info.par, info.strokes);
    through = Math.max(through, t.holes);
    rows.push({ id: e.playerId, name: e.name, group: e.group || 1, pts: t.pts, holes: t.holes, gross: t.gross, toPar: t.gross - t.par, netToPar: t.gross - t.par - t.shots });
  }
  const G = by === "match" ? groupPlaces(r, c, teamsMatch ? 0 : undefined) : null;
  if (G) for (const x of rows) Object.assign(x, G.get(x.id) || { mp: 0, rank: Infinity });
  const key = { pts: x => -x.pts, net: x => x.netToPar, gross: x => x.toPar, match: x => x.rank }[by];
  // a finished card is ranked as its results are, countback and all; while it is played, level golfers share a place
  // whatever holes each has left: a hole still to play is no loss, so nobody sits below for it
  const final = r.status === "done" && !G ? finalOrder(r, c, by) : null, at = x => final.has(x.id) ? final.get(x.id) : Infinity;
  rows.sort((a, b) => (!!b.holes - !!a.holes) || (final ? at(a) - at(b) : 0) || key(a) - key(b) || String(a.name).localeCompare(String(b.name)));
  const fmtTo = v => v === 0 ? "E" : v > 0 ? `+${v}` : `${v}`;
  placed(rows, (x, y) => G ? x.cardPlace !== undefined && x.cardPlace === y.cardPlace : final ? at(x) === at(y) && at(x) !== Infinity : !!y.holes === !!x.holes && key(y) === key(x));
  // the public live board passes its course, and its seats come in the server's order already: a phone puts its own in it
  const seats = S.scoringSeats(r), twins = cardTwins((course ? seats : inSeatOrder(seats)).map(e => ({ id: e.playerId, name: e.name })));
  for (const x of rows) if (twins.has(x.id)) x.twin = twins.get(x.id);
  rows.forEach(x => { if (!x.holes) x.place = null; x.main = !x.holes ? "–" : G ? plural(x.mp, "match pt") : by === "pts" ? plural(x.pts, "pt") : by === "net" ? `${fmtTo(x.netToPar)} net` : fmtTo(x.toPar); x.sub = x.holes ? `thru ${x.holes}` : "not started"; });
  return { rows, through, by, left };
}

/** Each seat's match points on a match play in groups card (or a site Major's scramble, `size` 0: one group), its place among them and its rank (Rule M2.10). */
function groupPlaces(r, c, size) {
  try {
    const m = S.toModelRound(r);
    return new Map(groupRanking(computeLeaving(c, { ...m, final: true }), size ?? m.size, r.status === "done").map((x, i) => [x.id, { mp: x.pts, cardPlace: x.place, rank: i }]));
  } catch (err) { return new Map(); }
}

/** A finished card's order, as its results rank it: each seat's place on the board for `by`, countback and all. */
function finalOrder(r, c, by) {
  try {
    const M = computeLeaving(c, S.toModelRound(r));
    const board = by === "pts" ? M.stbl_board : by === "net" ? netBoard(M) : (M.gross || M).gross_board;
    // the board's own place, so golfers level on the whole countback share it; no return keeps its order
    const place = p => by === "pts" ? p.splace : by === "net" ? p.nplace : p.gplace;
    return new Map(board.map((p, i) => [p.id, place(p) ?? i + 1]));
  } catch (err) { return new Map(); }
}

/** A card as its matches are read: seats in name order, so a side's names come out the same on every phone. */
export const matchRound = r => {
  const m = S.toModelRound(r);
  return { ...m, entries: [...m.entries].sort((a, b) => String(a.name).localeCompare(String(b.name))), final: false };
};
