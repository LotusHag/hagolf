// A major's play-off on extra holes, settled by its society's organisers: on the day's page, or on the event's page.
import * as S from "../store.js";
import * as Fl from "../flights.js";
import { esc, formSheet } from "../ui.js";
import { playoffRun, leagueCards, decidesMajor, isMatchFormat } from "../model.js";
import { leagueResults, rankedDay, seasonOf, isMajors } from "./formats.js";

/** Who is still in a play-off when extra hole `i` is played. */
export const inPlayoff = (run, i) => run.players.filter(id => !run.out.slice(0, i).flat().includes(id));

/**
 * Extra hole `i` of a board's play-off (`B`: its title, board and run) on day `c` of society `gid`: its par and everyone's
 * strokes, or the hole taken out. True once saved, for the caller to draw its page again. A stroke left out opens the
 * sheet again as it was filled in (`kept`), saying so.
 */
export async function playoffSheet(gid, c, B, i) {
  if (!B) return false;
  const { title, board, run } = B, was = (c.playoffs || {})[run.basis];
  const holes = run.stale || !was ? [] : [...(was.holes || [])], h = holes[i] || {}, inIt = inPlayoff(run, i);
  // a new extra hole is played to the par of the one before, else of the loop's last hole
  const par = Number(h.par) || Number((holes[i - 1] || {}).par) || (c.par || []).slice(-1)[0] || 4;
  const name = id => (board.find(p => String(p.id) === id) || {}).name || "?";
  const opts = (n, from, to) => Array.from({ length: to - from + 1 }, (_, k) => from + k).map(x => `<option value="${x}" ${x === n ? "selected" : ""}>${x}</option>`).join("");
  const [v, f] = await formSheet({ title: `Extra hole ${i + 1}`, lead: `${title} play-off. Whoever is not best on it drops out.`, body: `
    <label>Par<select name="par">${opts(par, 2, 6)}</select></label>
    <div class="two">${inIt.map((id, k) => `<label>${esc(name(id))}<select name="s${k}"><option value="">–</option>${opts(Number((h.strokes || {})[id]), 1, 15)}</select></label>`).join("")}</div>`,
    actions: [{ label: "Save", value: "ok", kind: "primary" }, ...(holes[i] ? [{ label: "Take this hole out", value: "drop", kind: "danger" }] : []), { label: "Cancel", value: "no" }],
    check: (v, fd) => v === "ok" && inIt.some((_, k) => !Number(fd.get(`s${k}`))) ? "Enter everyone's strokes on the hole. Nothing is saved until you do." : null });
  // who drops out on each hole up to this one: a change to it that leaves someone else in plays the holes after it again
  const outTo = hs => JSON.stringify(playoffRun({ date: c.date, playoffs: { [run.basis]: { players: run.players, holes: hs } } }, run.basis, run.players.map(id => ({ id }))).out.slice(0, i + 1));
  const before = outTo(holes);
  if (v === "drop") holes.splice(i);
  else if (v === "ok" && f) {
    const strokes = Object.fromEntries(inIt.map((id, k) => [id, Number(f.get(`s${k}`)) || 0]));
    holes[i] = { par: Number(f.get("par")) || par, strokes };
    if (holes.length > i + 1 && outTo(holes) !== before) holes.splice(i + 1);
  } else return false;
  S.setPlayoff(gid, (c.rounds || []).map(M => M.id), run.basis, { players: run.players, holes });
  return true;
}

/**
 * The play-offs an event's major still waits on, once every card of its deciding day is in: the day as its society reads
 * it (`c`) and each trophy's board level at the top (`B`). None off a society, and none for a final decided in match play,
 * whose halved match the organiser settles as who won it.
 */
export function eventPlayoffs(e) {
  const g = e.leagueId && S.getLeague(e.leagueId);
  if (!g || !e.plan || S.fixtureEvent(e)) return [];
  const ids = new Set(Fl.deciding(Fl.planOf(e)).map(f => (Fl.cardOf(e, f) || {}).id).filter(Boolean)), first = [...ids].map(S.getRound).find(Boolean);
  if (!first || isMatchFormat(first.format) || !S.eventRounds(e.id).filter(r => r.date === first.date).every(r => r.status === "done")) return [];
  const { Ms, members } = leagueResults(g, g.seasonStart ? seasonOf(g, first.date) : null);
  const c = leagueCards(Ms).find(d => (d.rounds || []).some(M => ids.has(M.id)));
  if (!c || !(decidesMajor(c) || (!c.major && isMajors(g)))) return [];
  return [["Stableford", "stableford"], ["Gross", "stroke"]].map(([title, k]) => { const [D, board, run] = rankedDay(k, c, Ms, members); return { title, D, board, run }; })
    .filter(B => B.run && !B.run.winner).map(B => ({ c, B }));
}
