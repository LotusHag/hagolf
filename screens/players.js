// The new round page: the course, the society and the game a line each, then one line a player: the name, the index
// they play off today and the tee they stand on, filled in from their last card. Until Start it is a draft only this
// phone has. Match play splits the lines into two sides; a scramble puts them into teams.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as Y from "../sync.js";
import * as Mo from "../model.js";
import { page, bind, whileShown, esc, go, ui, toast, plural, firstName, courseBy, noCourse, sheet, teeColor, shareLink, qrHtml, fmtDate, roundName, roundWhere, iconBtn, ICONS } from "../ui.js";
import { handicapFor, scratchFor } from "../model.js";
import { runsCard, runsEventCard, fixtureCard, lockedCard } from "./rights.js";
import { pchOf } from "./liveboard.js";
import { addSheet, sidedMatch, hiShown, setTypedHi, chOk, HI_RANGE, CH_RANGE } from "./seating.js";
import { gameSwitch, moreGames, setGame, countable, countsFor, countsSheet, optionsSheet, playerSheet, FIXED_WHY, GUEST_WHY } from "./seatsheet.js";

// no question first: Undo is right there, and Recently deleted at the foot of Stats › Rounds brings it back for 30 days after that
export function dropRound(rid) {
  const r = S.getRound(rid);
  if (!r) return go("#home");
  const back = r.status === "done" ? `#review/${rid}` : r.status === "setup" ? `#players/${rid}` : `#score/${rid}/${S.holeOf(r)}`;
  S.deleteRound(r.id);
  toast(`${roundName(r)} ${r.status === "done" ? "deleted" : "discarded"}`, 8000, { label: "Undo", fn: () => { S.restoreRound(rid); go(back); } });
  go("#home");
}

export function seatInfo(r, c, e) {
  try {
    if (Mo.isMatchFormat(r.format)) return scratchFor(c, e, r.defaultTee);
    return handicapFor(c, { ...e, courseHandicap: pchOf(r, e), memberSeats: S.memberSeats(r, e) }, r.defaultTee, r.allowance);
  } catch (err) {
    // a team has no handicap while one of its players has none: say whose
    const short = e.role === "team" ? r.entries.filter(m => (e.members || []).includes(m.playerId)).map(m => [m, seatInfo(r, c, m).error]).filter(x => x[1]) : [];
    return { error: short.length ? `no team handicap: ${short.map(([m, why]) => `${firstName(m.name)} ${why}`).join("; ")}` : err.message };
  }
}

/** A team's handicap from its members, the WHS way; recomputed whenever the team changes. */
export function refreshTeam(r, c, team) {
  // every player's course handicap or none: a team handicap off three of four players is a wrong one
  const chs = r.entries.filter(m => team.members.includes(m.playerId)).map(m => seatInfo(r, c, m).ch);
  const first = r.entries.find(m => team.members.includes(m.playerId));
  const whole = chs.length && chs.every(x => x !== undefined && x !== null);
  team.courseHandicap = whole ? Mo.teamHandicap(chs) : null;
  team.tee = first ? first.tee : r.defaultTee;
  team.name = team.members.length ? r.entries.filter(m => team.members.includes(m.playerId)).map(m => firstName(m.name)).join(" & ")
    : team.side === "A" || team.side === "B" ? `Team ${team.side}` : team.name;
  S.saveEntry(r, team);
}

/** A scramble match is always two teams, side A and side B; whatever is missing is made here. */
function twoSides(r, c) {
  const teams = r.entries.filter(e => e.role === "team");
  for (const sd of ["A", "B"]) {
    if (teams.some(t => t.side === sd)) continue;
    let t = teams.find(x => x.side !== "A" && x.side !== "B");
    if (!t) { t = S.addTeam(r, c.n, { name: `Team ${sd}`, members: [], tee: r.defaultTee }); teams.push(t); }
    S.setSide(r, t, sd);
  }
}

const scrambleMatch = f => String(f || "").startsWith("scramblematch");

/** Whose putts, fairways and the rest this card keeps, in one row of a sheet; "Me" only when I have a seat on it. */
export function statsPick(r) {
  const who = S.cardStatsWho(r), seats = S.statsSeats(r);
  const ws = [["off", "Nobody"], ...(S.mySeat(r) ? [["me", "Me"]] : []), ["all", seats.length === r.entries.length ? "Everyone" : "My group"]];
  return `<div class="efield statswho"><span class="flab">Putts, fairways and the rest for</span><div class="eseg">${ws.map(([w, label]) =>
    `<button data-sheet="stats-${w}" class="${who === w ? "on" : ""}" aria-pressed="${who === w}">${label}</button>`).join("")}</div></div>`;
}

// ---------------------------------------------------------------- the screen
/** Whether a card's course can still be put right: nothing scored, and not a card a society, an event or a fixture made for its course. */
export const courseSwaps = r => !r.leagueId && !r.eventId && !r.event && !fixtureCard(r) && (!!r.draft || !(courseBy(r.course) || { unlisted: true }).unlisted)
  && [...r.entries, ...r.removed].every(e => e.scores.every(v => v === null));

/** What each may change on this card: `edits` a seat at all, `hiFree` its index, `teeFree` its tee. */
function rights(r) {
  // a society fixture's seats, sides and teams are its flights on the society's site: here each changes only their own seat
  const fixed = fixtureCard(r), mine = S.mySeat(r), own = e => !!mine && e.playerId === mine.playerId;
  // on an event's card I do not run, every seat's index and tee are the organiser's: I only fill my own index when it has none
  const guest = !!r.eventId && !runsEventCard(r), locked = fixed || guest;
  return { fixed, guest, locked, edits: e => !locked || own(e), hiFree: e => !fixed && (!guest || (own(e) && e.hi == null && e.courseHandicap == null)), teeFree: !fixed && !guest };
}

/** One golfer, one line: the name (tapped: the rare things), the index and the tee they stand on (tapped: the others slide out). */
function seatRow(r, c, e, can, groups) {
  const i = esc(e.playerId), match = Mo.isMatchFormat(r.format), info = seatInfo(r, c, e);   // a row is its golfer: another phone's change can reorder the card while this is open
  const sub = [groups ? `group ${e.group || 1}` : "", (e.fromHole || 1) > 1 && e.fromHole - 1 !== S.startOf(r, e) ? `from hole ${c.first_hole + e.fromHole - 1}` : ""].filter(Boolean).join(", ");
  const tag = can.edits(e) ? "button" : "div", tees = c.unlisted ? [] : Object.keys(c.tees), open = ui.teeAsk === e.playerId;
  const side = sidedMatch(r.format) && !can.locked ? `<div class="sides" role="group" aria-label="${esc(e.name)}'s side">${["A", "B"].map(sd => `<button data-act="side" data-i="${i}" data-s="${sd}" class="${e.side === sd ? "on" : ""}" aria-pressed="${e.side === sd}">${sd}</button>`).join("")}</div>` : "";
  return `<div class="seat" data-i="${i}">
    <${tag} class="wname" ${can.edits(e) ? `data-act="psheet" data-i="${i}"` : ""}><b>${esc(e.name)}</b>${sub || info.error ? `<small>${esc(sub)}${info.error ? ` <span class="warn">${esc(info.error)}</span>` : ""}</small>` : ""}</${tag}>
    ${side}${match ? "" : `<input class="hi num" data-act="hi" data-i="${i}" inputmode="decimal" value="${esc(hiShown(e))}" placeholder="none" aria-label="${esc(e.name)}'s handicap index" ${can.hiFree(e) ? "" : "disabled"}>`}
    ${tees.length ? `<button class="tee now" style="--c:${teeColor(e.tee)}" data-act="tees" data-i="${i}" aria-expanded="${open}" aria-label="${esc(e.name)}: ${esc(e.tee)} tee" ${can.teeFree ? "" : "disabled"}><i></i></button>` : ""}
    ${open && can.teeFree ? `<div class="teepick" role="group" aria-label="Tee">${tees.map(t => `<button class="tee ${t === e.tee ? "on" : ""}" style="--c:${teeColor(t)}" data-act="tee" data-i="${i}" data-t="${esc(t)}" aria-label="${esc(t)} tee" aria-pressed="${t === e.tee}"><i></i></button>`).join("")}</div>` : ""}
  </div>`;
}

/** A net match, as a society site's Major is, or why the match cannot be played yet; an ordinary match says nothing. */
function matchLine(r, c, g) {
  if (!g && S.manyGroups(r)) return "";
  try {
    const m = { ...S.toModelRound(r), final: false };
    if (g) m.entries = m.entries.filter(e => (e.group || 1) === g);
    return Mo.matchPlay(c, m).net ? `<p class="muted small strokesline">Net: everyone takes their own handicap strokes off each hole.</p>` : "";
  } catch (e) { return `<p class="muted small strokesline">${esc(e.message)}</p>`; }
}

/** A team: its players to take out, and who is still free to put in. */
function teamCard(r, c, t, can, free) {
  const vs = scrambleMatch(r.format), id = esc(t.playerId);
  // worked out from the members whenever they all have one; typed only for a team the app cannot work out
  const derived = Mo.teamCourseHandicap(c, S.memberSeats(r, t), r.defaultTee);
  return `<div class="card team"><div class="whotop"><div class="wname"><b>${esc(t.name)}</b>${vs ? "" : `<small>team handicap ${derived ?? t.courseHandicap ?? "–"}</small>`}</div>
      ${vs || can.locked || derived !== null ? "" : `<label class="hiin"><span class="flab">Team hcp</span><input class="efv" data-act="teamch" data-tid="${id}" inputmode="numeric" value="${t.courseHandicap ?? ""}"></label>`}</div>
    <div class="chips-wrap">${r.entries.filter(m => t.members.includes(m.playerId)).map(m => can.locked ? `<span class="pchip on"><span>${esc(m.name)}</span></span>`
      : `<button class="pchip on" data-act="unteam" data-tid="${id}" data-pid="${esc(m.playerId)}"><span>${esc(m.name)}</span><small>tap to take out</small></button>`).join("")}
      ${can.locked ? "" : free.map(m => `<button class="pchip" data-act="toteam" data-tid="${id}" data-pid="${esc(m.playerId)}"><span><span class="plus">+</span>${esc(m.name)}</span></button>`).join("")}</div></div>`;
}

/** Everyone on the card, in sides for a match and with their teams for a scramble. */
function field(r, c, g, people, can) {
  const groups = people.length > 4 || people.some(e => (e.group || 1) > 1), row = e => seatRow(r, c, e, can, groups), seats = list => `<div class="seats">${list.map(row).join("")}</div>`;
  if (sidedMatch(r.format)) {
    const on = sd => people.filter(e => e.side === sd), none = people.filter(e => e.side !== "A" && e.side !== "B");
    return `${none.length ? seats(none) : ""}${["A", "B"].map(sd => `<h2>Side ${sd}</h2>${on(sd).length ? seats(on(sd)) : `<p class="muted small">Nobody yet.</p>`}`).join("")}${on("A").length && on("B").length ? matchLine(r, c, g) : ""}`;
  }
  if (!Mo.isTeamFormat(r.format)) return seats(people);
  const vs = scrambleMatch(r.format), teams = r.entries.filter(e => e.role === "team" && (!g || S.groupOf(e) === g)), free = people.filter(e => e.role !== "member");
  const card = t => teamCard(r, c, t, can, free), stray = teams.filter(t => t.side !== "A" && t.side !== "B");
  return `${seats(people)}
    ${vs ? `${["A", "B"].map(sd => `<h2>Side ${sd}</h2>${teams.filter(t => t.side === sd).map(card).join("")}`).join("")}${stray.length ? `<h2>Not in the match</h2>${stray.map(card).join("")}` : ""}` : teams.length ? `<h2>Teams</h2>${teams.map(card).join("")}` : ""}
    ${g || can.locked ? "" : `<div class="btnrow">${vs ? "" : `<button class="btn" data-act="newteam">+ Team</button>`}${people.length >= 2 ? `<button class="btn" data-act="autoteams">Make teams for me</button>` : ""}</div>`}
    ${vs && teams.some(t => t.members.length) ? matchLine(r, c, g) : ""}`;
}

/** The course, the society and the game: one line each, tapped to change. */
function setup(r, can) {
  const c = courseBy(r.course), chev = `<span class="chev">›</span>`, line = (act, main, sub, label) => `<${act ? `button data-act="${act}" aria-label="${esc(label)}"` : "div"} class="pick"><span><b>${esc(main)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span>${act ? chev : ""}</${act ? "button" : "div"}>`;
  const day = r.date === S.today() ? "" : fmtDate(r.date), club = c.unlisted ? r.name : c.name;
  const names = countsFor(r).map(g => g.name).join(", "), may = !can.locked && countable(r).length > 0;
  return `<div class="picks">
      ${line(courseSwaps(r) ? "course" : "", club, [c.unlisted ? `${c.n} holes` : c.loop, day].filter(Boolean).join(", "), `Change the course: ${roundWhere(r)}`)}
      ${may || names ? line(may ? "counts" : "", names || "No society", names ? "counts for the table" : "", `Counts for ${names || "no society"}, change`) : ""}
    </div>${can.locked || r.event ? "" : gameSwitch(r.format)}`;
}

/** Whether the sides or teams are such that the round can start. */
function ready(r, people, inG) {
  if (sidedMatch(r.format)) return people.some(e => e.side === "A") && people.some(e => e.side === "B");
  const teams = r.entries.filter(e => e.role === "team" && inG(e) && e.members.length);
  if (scrambleMatch(r.format)) return ["A", "B"].every(sd => teams.some(t => t.side === sd)) && teams.every(t => t.side === "A" || t.side === "B");
  return Mo.isTeamFormat(r.format) ? teams.length > 0 : people.length > 0;
}

export function players(rid, only = 0) {
  const r = S.getRound(rid);
  if (!r) return go("#home");
  const c = courseBy(r.course);
  if (!c) return noCourse(r);
  // a finished card I do not run: its players, handicaps and tees are whoever runs it's to change; the card shows them
  if (!S.isScorer(r) || lockedCard(r)) return go(`#review/${rid}`);
  // an event's group checks in on its own before it tees off: only its players, and its teams come from the draw
  const g = Number(only) || 0, inG = e => !g || S.groupOf(e) === g;
  if (scrambleMatch(r.format) && !r.event) twoSides(r, c);
  const people = r.entries.filter(e => e.role !== "team" && inG(e)), can = rights(r);
  if (!people.some(e => e.playerId === ui.teeAsk)) ui.teeAsk = null;
  // the server keeps a fixture's tees, start holes and ratings as the society set them: said, not silently put back
  const rows = `${can.fixed && !g ? `<p class="muted small">${FIXED_WHY}</p>` : ""}${people.length ? field(r, c, g, people, can) : ""}`;
  const add = (r.eventId && !runsEventCard(r)) || fixtureCard(r) ? "" : `<div class="btnrow stack"><button class="btn" data-act="add">${ICONS.plus} Add players</button></div>`;
  const bar = !people.length ? `<button class="btn" disabled>Add players to start</button>`
    : r.status === "done" ? `<a class="btn primary" href="#review/${rid}">Back to the card ›</a>`
    : `<button class="btn primary" data-act="tee-off" ${ready(r, people, inG) ? "" : "disabled"}>${r.status === "setup" ? "Start" : "Back to scoring"}</button>`;
  page(g ? `Group ${g}` : r.status === "setup" ? "New round" : "Players", g
    ? `<p class="muted small">${can.guest ? "Check everyone is here, then tee off." : "Check everyone's index and tee, then tee off."}</p>${rows || `<p class="muted center small">Nobody in this group.</p>`}`
    : `${setup(r, can)}${rows || `<p class="muted center small">Nobody yet.</p>`}${add}`,
  { back: r.status === "done" ? `#review/${rid}` : r.event ? `#event/${rid}` : "#home", bar, bell: false, inPlace: `players/${rid}/${g}`,
    actions: g || fixtureCard(r) ? "" : `${runsEventCard(r) ? iconBtn("invite", "friend", "Invite to this card") : ""}${iconBtn("options", "more", "Name, date and options")}` });
  const again = () => players(rid, only);
  bind(ev => clicked(ev, { r, c, g, can, people, again }));
  document.querySelector("main").addEventListener("change", ev => typed(ev, { r, c, can, again }), whileShown());
}

async function clicked(ev, { r, c, g, can, people, again }) {
  const b = ev.target.closest("[data-act]"), act = b && b.dataset.act;
  // the tees put away by a tap anywhere else, and the row drawn back
  const open = ui.teeAsk;
  if (open && act !== "tee") { ui.teeAsk = null; again(); }
  if (!b) return;
  const e = b.dataset.i !== undefined ? r.entries.find(x => x.playerId === b.dataset.i) || null : null;
  if (act === "tee-off") return start(r, g, people);
  if (act === "course") return go(`#new/swap/${r.id}`);
  if (act === "invite") { if (!runsEventCard(r)) return; if (A.signedIn()) S.startDraft(r); return inviteSheet(r); }   // only whoever runs the card makes its code (the server refuses others)
  if (act === "options") { const drops = runsCard(r) && !fixtureCard(r) && !r.keptFrom, v = fixtureCard(r) ? null : await optionsSheet(r, drops); return v === "drop" ? dropRound(r.id) : again(); }
  if (act === "counts") { await countsSheet(r); return again(); }
  if (act === "game") { const k = b.dataset.k === "more" ? await moreGames(r.format) : b.dataset.k; if (k && !can.locked) await setGame(r, k); return again(); }
  if (act === "add") { if (!fixtureCard(r)) await addSheet(r, c); return again(); }
  if (["psheet", "tees", "tee", "side"].includes(act) && !(e && can.edits(e) && (can.teeFree || !act.startsWith("tee")))) return again();
  if (can.locked && ["side", "newteam", "toteam", "unteam", "autoteams"].includes(act)) return again();
  if (act === "tees") { if (open !== e.playerId) ui.teeAsk = e.playerId; return again(); }
  if (act === "psheet") await playerSheet(r, c, e, can.fixed ? FIXED_WHY : can.guest ? GUEST_WHY : null, !can.hiFree(e));
  else if (act === "tee") { ui.teeAsk = null; e.tee = b.dataset.t; S.saveEntry(r, e); teamsChanged(r, c); }
  else if (act === "side") S.setSide(r, e, b.dataset.s);
  else if (act === "newteam") S.addTeam(r, c.n, { name: `Team ${r.entries.filter(x => x.role === "team").length + 1}`, members: [], tee: r.defaultTee });
  else if (act === "toteam" || act === "unteam") {
    const t = r.entries.find(x => x.playerId === b.dataset.tid);
    if (t) { S.setTeamMembers(r, t, act === "toteam" ? [...t.members, b.dataset.pid] : t.members.filter(x => x !== b.dataset.pid)); tidyTeam(r, c, t); }
  } else if (act === "autoteams") await autoTeams(r, c);
  else return;
  again();
}

/** A box typed in: an index, or a team's handicap. */
function typed(ev, { r, c, can, again }) {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  if (el.dataset.act === "hi") {
    const e = r.entries.find(x => x.playerId === el.dataset.i);
    if (!e || !can.hiFree(e)) return again();
    const ok = setTypedHi(r, e, el.value);
    el.value = hiShown(e);
    if (!ok) return toast(`${HI_RANGE}; empty for none`);
    teamsChanged(r, c); again();
  }
  if (el.dataset.act === "teamch") {
    if (can.locked) return again();
    const t = r.entries.find(x => x.playerId === el.dataset.tid), v = el.value.trim();
    if (v !== "" && !chOk(Number(v))) return toast(CH_RANGE);
    t.courseHandicap = v === "" ? null : Number(v); S.saveEntry(r, t); again();
  }
}

/** Off the first tee: a draft becomes a real card here, and the scores open. */
function start(r, g, people) {
  S.startDraft(r);
  if (r.status === "setup") { r.status = "scoring"; S.saveRound(r); }
  if (g) ui.groupFilter[r.id] = g;
  const h = S.groupStart(r, g || 1);
  if (h !== null && people.every(e => e.scores.every(v => v === null))) S.setHole(r, h);
  return go(`#score/${r.id}/${S.holeOf(r)}`);
}

/** A team after its members changed: made again from who is left, or gone when nobody is, except a scramble match's own two sides. */
function tidyTeam(r, c, t) {
  if (!t.members.length && !(scrambleMatch(r.format) && (t.side === "A" || t.side === "B"))) S.removeEntry(r, r.entries.indexOf(t));
  else refreshTeam(r, c, t);
}

/** A golfer taken off the card, and out of any team they were in. */
export function takeOff(r, c, e) {
  const teams = r.entries.filter(x => x.role === "team" && (x.members || []).includes(e.playerId));
  for (const t of teams) S.setTeamMembers(r, t, t.members.filter(m => m !== e.playerId));
  S.removeEntry(r, r.entries.indexOf(e));
  for (const t of teams) tidyTeam(r, c, t);
}

export const teamsChanged = (r, c) => { for (const t of r.entries.filter(e => e.role === "team")) refreshTeam(r, c, t); };

/** Teams of two, three or four, drawn so each has a spread of handicaps: a snake down the list. */
async function autoTeams(r, c) {
  const people = r.entries.filter(e => e.role !== "team");
  const vs = scrambleMatch(r.format);
  const v = vs ? "2" : await sheet({ title: "Make teams", lead: `${plural(people.length, "player")}. How many in a team?`,
    actions: [2, 3, 4].filter(n => n <= people.length).map(n => ({ label: `Teams of ${n}`, value: String(n), kind: n === 2 ? "primary" : "" })) });
  if (!v) return;
  const size = Number(v), k = vs ? 2 : Math.max(1, Math.round(people.length / size));
  for (const t of r.entries.filter(e => e.role === "team")) S.removeEntry(r, r.entries.indexOf(t));
  const sorted = [...people].sort((a, b) => (Number(a.hi) || 0) - (Number(b.hi) || 0));
  const groups = Array.from({ length: k }, () => []);
  sorted.forEach((e, i) => { const round = Math.floor(i / k), pos = i % k; groups[round % 2 ? k - 1 - pos : pos].push(e.playerId); });
  groups.forEach((g, i) => { const t = S.addTeam(r, c.n, { name: `Team ${i + 1}`, members: g, tee: r.defaultTee }); if (vs) S.setSide(r, t, "AB"[i]); refreshTeam(r, c, t); });
}

// ---------------------------------------------------------------- inviting onto the card
export async function inviteSheet(r) {
  if (!A.signedIn()) return toast("Sign in to invite people");
  try {
    await Y.push();
    const res = await A.api(`/round/${r.id}/invite`, {});
    await sheet({ title: "Invite to this card", lead: "Whoever opens this can take their seat and score with you, until the round is saved.",
      body: `${qrHtml(res.url)}<div class="linkbox">${esc(res.url)}</div><p class="center">Or tell them the code <b class="num">${esc(res.code)}</b></p>`,
      actions: [{ label: "Send the link", value: "share", kind: "primary" }, { label: "Done", value: "no" }] }).then(v => v === "share" && shareLink(res.url, `Score with me on Hagolf`, `${r.name}: take your seat on my card`));
  } catch (e) { toast(e.message, 5000); }
}
