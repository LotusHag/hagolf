// What a link opens for anybody: a league's board, or one card. Read from the public endpoints with no session,
// drawn with the same tables the app uses for its own, so the two can never disagree.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import { page, bind, esc, go, ui, plural, courseBy, subtabs, tip, paint, themeNamed, appTheme, fmtDate } from "../ui.js";
import { computeLeaving, fmtToPar, fmtHcp, outcome, NO_SCORE, isMatchFormat, tableMembers } from "../model.js";
import { FORMAT_NAMES, FORMAT_NOTES, standingsFor, standingsTable, readsMatches, shownSeason, inSeason, seasonName, seasonBar, pickSeason, leftOut, leftLine } from "./formats.js";

export const courseOf = (slug, list) => courseBy(slug) || (() => { const k = (list || []).find(x => x.slug === slug); return k && k.data ? { ...k.data, slug } : null; })();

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
  const M = Object.assign(computeLeaving(course, { format: r.format || "stableford", name: r.name, date: r.date, defaultTee: r.defaultTee, allowance: r.allowance || 100, final,
    entries: entries.filter(e => e.role !== "member") }), { id: r.id });
  // a board that keeps handicaps off sends no index, so the server says why it could not give a course handicap
  for (const x of M.left) { const e = entriesIn.find(y => y.id === x.id && y.noHandicap); if (e) x.why = `${x.name}: ${e.noHandicap}`; }
  return M;
}

const signInLine = () => A.signedIn() ? "" : ` <a href="#welcome">Sign in</a> to keep rounds and societies of your own.`;

export async function board(token) {
  if (!token) return go("#home");
  page("Board", `<p class="muted center" style="margin-top:40px">Loading the board…</p>`, { back: "#home", brand: true, bell: false });
  let P;
  try { P = await F.publicBoard(token); }
  catch (e) { return page("Board", `<div class="banner warn">${e.status === 404 ? "This board is private, or the link is not right." : esc(e.message)}</div>`, { back: "#home", brand: true, bell: false }); }
  const g = { id: P.league.id, name: P.league.name, formats: S.cleanFormats(P.league.formats), bestN: P.league.bestN || 0, seasonStart: P.league.seasonStart || null, theme: P.league.theme || null, layout: P.league.layout || null, majorElo: P.league.majorElo || null };
  const season = shownSeason(g), rounds = P.rounds.filter(r => inSeason(g, r.date, season));
  const Ms = [];
  for (const r of rounds) {
    const course = courseOf(r.course, P.courses);
    if (!course) continue;
    // a team is nobody's round in a society, as in the app's own tables, except a scramble match it won or lost
    const teams = String(r.format || "").startsWith("scramblematch");
    try {
      const M = buildRound(P, r, P.entries.filter(e => e.roundId === r.id && (teams || e.role !== "team")), P.scores.filter(s => s.roundId === r.id), course);
      Ms.push(Object.assign(M, { major: !!r.major, playoffs: r.playoffs || null }));   // as formats.js majorFacts
    }
    catch (e) { console.warn("board: round left out", r.id, e.message); }
  }
  paint(themeNamed(g.theme) || appTheme());
  // as leagueResults: a society with no table for match play never sees a match, and a match's golfers are its players
  if (!g.formats.some(readsMatches)) Ms.splice(0, Ms.length, ...Ms.filter(M => !isMatchFormat(M.format)));
  const members = tableMembers(Ms, P.league.membersOnly ? new Map(P.members || []) : null);
  const pick = g.formats.includes(ui.boardFmt) ? ui.boardFmt : g.formats[0];
  const body = seasonBar(g) + (Ms.length ? `
      ${g.formats.length > 1 ? subtabs(g.formats.map(f => `<button data-act="bfmt" data-f="${f}" class="${f === pick ? "on" : ""}">${FORMAT_NAMES[f]}</button>`).join("")) : ""}
      ${standingsTable(pick, standingsFor(g, Ms, members, pick), g, null)}
      ${leftLine(leftOut(Ms, members, pick))}
      ${tip(FORMAT_NOTES[pick], "How this table is scored")}`
    : `<p class="muted center" style="margin:30px 0 14px">No finished rounds on this board${season === null ? "" : " this season"} yet.</p>`);
  page(g.name, `${body}<p class="muted small center" style="margin-top:18px">${P.league.showHandicaps ? "" : "Handicaps are not shown on this board. "}Shared from Hagolf.${signInLine()}</p>`,
    { back: "#home", brand: true, bell: false, sub: `${season === null ? "" : `Season ${seasonName(g, season)} · `}${plural(rounds.length, "round")} · ${g.formats.map(f => FORMAT_NAMES[f]).join(", ")}` });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (b && b.dataset.act === "bfmt") { ui.boardFmt = b.dataset.f; board(token); }
    if (b && b.dataset.act === "season" && await pickSeason(g, P.rounds)) board(token);
  });
}

/** `#card/<token>`: one round, read only, for whoever has the link. */
export async function card(token) {
  if (!token) return go("#home");
  page("Card", `<p class="muted center" style="margin-top:40px">Loading the card…</p>`, { back: "#home", brand: true, bell: false });
  let P;
  try { P = await F.publicCard(token); }
  catch (e) { return page("Card", `<div class="banner warn">${e.status === 404 ? "This card is not shared any more, or the link is not right." : esc(e.message)}</div>`, { back: "#home", brand: true, bell: false }); }
  const course = courseOf(P.round.course, P.course ? [P.course] : []);
  if (!course) return page("Card", `<div class="banner warn">The course of this card is not known here.</div>`, { back: "#home", brand: true, bell: false });
  let M;
  try { M = buildRound(P, P.round, P.entries, P.scores, course); } catch (e) { return page("Card", `<div class="banner warn">${esc(e.message)}</div>`, { back: "#home", brand: true, bell: false }); }
  const c = course;
  const chips = p => p.scores.map((v, i) => {
    const par = c.par[i];
    const cls = p.skipped[i] ? "empty" : v === null ? "empty" : v === 0 ? "pick" : ["under", "par", "bogey", "double"][outcome(v - par)];
    return `<span class="chip ${cls}"><small>${(c.first_hole || 1) + i}</small>${p.skipped[i] ? "—" : v === null ? "–" : v === 0 ? String(NO_SCORE) : v}</span>`;
  }).join("");
  const rows = M.stbl_board.map(p => `<div class="card pl ${ui.expanded === p.id ? "open" : ""}">
      <button class="row plain" data-act="expand" data-pid="${esc(p.id)}">
        <div class="who"><span class="pos ${p.splace === 1 ? "p1" : ""}">${p.stied ? "T" : ""}${p.splace}</span><div><div class="name">${esc(p.name)}</div><div class="muted small">hcp ${fmtHcp(p.ph)} · ${esc(p.tee)}</div></div></div>
        <div class="nums"><span><b class="num">${p.gross === null ? "NR" : p.gross}</b><small>gross${p.topar !== null ? " " + fmtToPar(p.topar) : ""}</small></span><span><b class="num">${p.net === null ? "NR" : p.net}</b><small>net</small></span><span class="acc"><b class="num">${p.pts}</b><small>pts</small></span></div></button>
      ${ui.expanded === p.id ? `<div class="chips">${chips(p)}</div>` : ""}</div>`).join("");
  page(P.round.name, `<p class="muted small" style="margin:4px 4px 8px">${esc(fmtDate(P.round.date))} · ${esc(c.loop ? `${c.name} · ${c.loop}` : c.name)} · ${plural(M.field, "player")}</p>${rows}${leftLine(M.left)}
    <p class="muted small center" style="margin-top:18px">Shared from Hagolf. Tap a player for their holes.${signInLine()}</p>`,
    { back: "#home", brand: true, bell: false, sub: "Shared card" });
  bind(ev => { const b = ev.target.closest("[data-act=expand]"); if (b) { ui.expanded = ui.expanded === b.dataset.pid ? null : b.dataset.pid; card(token); } });
}
