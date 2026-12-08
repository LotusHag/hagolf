// An event: a day of golf planned ahead. The organiser sets the field, the tee times, the teams and the draw;
// on the day it is the tee sheet every group starts from. It stays one card, so every group scores on it and
// one live board reads it. A society's event counts for the society the way any of its day cards does.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as Y from "../sync.js";
import * as Mo from "../model.js";
import { page, bind, esc, go, toast, plural, firstName, ordinal, fmtDate, courseTitle, courseBy, noCourse, sheet, confirmSheet, formSheet, onDesk, ui, monthShort, roundName, parseHI, hiOk } from "../ui.js";
import { runsIt } from "./league.js";
import { dayIs, markOf } from "./formats.js";
import { formatLabel, matchRound } from "./home.js";
import { seatMe, liveSheet, askMyIndex, fillMySeat } from "./together.js";
import { addSheet, inviteSheet, refreshTeam, dropRound, takeOff } from "./players.js";
import * as Fl from "../flights.js";

/** Whoever runs a card: its owner, or an organiser of the society whose day it is. */
export const runsCard = r => {
  const me = S.myAccount();
  if (!r.owner || r.owner === me) return true;
  const g = r.leagueId && S.getLeague(r.leagueId);
  return !!g && runsIt(g);
};

/**
 * A society fixture's card: the Worker makes its event, and on a site's major each stage's card, for a society. Postponing the fixture
 * is the way off it, never discarding the card; finished, it is still the fixture's result, so it stays the fixture's.
 */
export const fixtureEvent = S.fixtureEvent;
export const fixtureCard = r => !!r.eventId && fixtureEvent(S.getEvent(r.eventId));

/** Whoever runs an event's card (or a society fixture's): the card's runner, or the event's maker. */
export const runsEventCard = r => runsCard(r) || (!!r.eventId && (S.getEvent(r.eventId) || {}).owner === S.myAccount());
/** A finished card I do not run: I change my own scores on it and nothing else, as the server does (index.js refusedOnCard). */
export const lockedCard = r => r.status === "done" && !runsEventCard(r);
/** My own seat, or a scramble team I play in. */
const ownSeat = (r, e) => { const mine = S.mySeat(r); return !!mine && !!e && (e === mine || e.playerId === mine.playerId || (e.role === "team" && (e.members || []).includes(mine.playerId))); };
/**
 * Whether this phone writes a seat's scores: anybody's on a card being played, my own once it is done; on an event's,
 * whoever runs it, or my own group's until the card is done. Whoever runs a card writes every seat.
 */
export function writesSeat(r, e) {
  if (runsEventCard(r)) return true;
  if (!r.eventId) return r.status !== "done" || ownSeat(r, e);
  if (r.status === "done") return false;
  // a major is filled in on its day, live, as the Worker holds to (index.js onTheDay)
  if (majorCard(r) && r.date && r.date !== S.today()) return false;
  const mine = S.mySeat(r);
  return !!mine && !!e && S.groupOf(mine) === S.groupOf(e);
}
/** An event's card on one of its society's majors: its organisers set it up, its players score it on the day. */
const majorCard = r => { const g = r.leagueId && S.getLeague(r.leagueId); return !!g && markOf(g, S.leagueRoundRow(g.id, r.id)) > 0; };
/** Whether this phone changes a seat's penalties, tee and index: as its scores, but on a finished card only whoever runs it. */
export const setsSeat = (r, e) => writesSeat(r, e) && !lockedCard(r);

const planOf = r => ({ times: [], teams: [], ...(r.event || {}) });
const people = r => r.entries.filter(e => e.role !== "team");
const scrambleMatch = f => String(f || "").startsWith("scramblematch");
const { minutes, clock } = S;
const holeName = (c, h) => `${ordinal(c.first_hole + (h || 1) - 1)}`;
export const halfPts = n => n === 0.5 ? "½" : `${Math.floor(n)}${n % 1 ? "½" : ""}`;

const TEAM_MOST = 4;

function savePlan(r, patch) { r.event = { ...planOf(r), ...patch }; S.saveRound(r); }

/** A scramble plays one ball a team: a group is one team, or in a scramble match its two sides are. Made again whenever the groups change. */
function rebuildTeams(r, c) {
  const old = r.entries.filter(e => e.role === "team");
  if (!Mo.isTeamFormat(r.format) && !old.length) return;
  if (old.some(e => e.scores.some(v => v !== null))) return toast("Teams already have scores; move players on the card itself");
  // a member's side is its team's id; it goes back to the team's A or B before the teams are made again
  for (const e of people(r)) if (e.role === "member") { const t = old.find(x => x.playerId === e.side); e.role = "player"; e.side = t && (t.side === "A" || t.side === "B") ? t.side : e.side === "A" || e.side === "B" ? e.side : null; S.saveEntry(r, e); }
  for (const t of old) S.removeEntry(r, r.entries.indexOf(t));
  if (!Mo.isTeamFormat(r.format)) return;
  const vs = scrambleMatch(r.format);
  for (const g of Mo.groupsOf(people(r))) {
    const mine = people(r).filter(e => S.groupOf(e) === g);
    for (const sd of vs ? ["A", "B"] : [null]) {
      const ms = mine.filter(e => !sd || e.side === sd);
      // a field not drawn yet is not one team of eight
      if (!ms.length || ms.length > TEAM_MOST) continue;
      const t = S.addTeam(r, c.n, { name: "Team", members: ms.map(e => e.playerId), tee: ms[0].tee || r.defaultTee, group: g });
      t.squad = ms[0].squad || 0;
      if (sd) t.side = sd;
      refreshTeam(r, c, t);
    }
  }
}

/** What a group is doing now: handed in, on the course, or still to go off. */
function groupState(r, g, slot) {
  if (S.groupIn(r, g)) return "in";
  const seats = r.entries.filter(e => S.groupOf(e) === g && e.role !== "member");
  const thru = Math.max(0, ...seats.map(e => e.scores.filter(v => v !== null).length));
  if (thru) return `thru ${thru}`;
  return slot && slot.t ? (r.date === S.today() ? `due ${slot.t}` : "") : "";
}

const sideOf = (r, e) => {
  if (e.role !== "member") return e.side;
  const t = r.entries.find(x => x.role === "team" && (x.members || []).some(m => m === e.playerId || m === e.name));
  return t ? t.side : null;
};

/** A knockout's odd one out: alone on their side of a group with nobody to play, so they go through without a card to score. */
export const hasBye = (r, e) => !!e && Mo.isMatchFormat(r.format) && people(r).length > 1 && !!sideOf(r, e)
  && people(r).filter(x => S.groupOf(x) === S.groupOf(e)).every(x => sideOf(r, x) === sideOf(r, e));

/**
 * The tee sheet: one row a group, its time and hole, who is in it and how it stands. Shared by the event page
 * and the public live board, which hands in its own round and its own matches.
 */
export function teeSheet(r, c, { matches = [], tap = false, index = false } = {}) {
  const P = planOf(r), ps = people(r), match = Mo.isMatchFormat(r.format);
  const gs = Mo.groupsOf(ps), sl = S.startSlots(r, c.n, gs.length ? gs[gs.length - 1] : 1);
  // an index nobody knows is said, in grey, where the organiser can see to it
  const none = v => v === null || v === undefined || v === "";
  const noIndex = e => index && !match && none(e.hi) && none(e.courseHandicap) ? ` <small class="muted">no index</small>` : "";
  const nameBtn = e => `${tap ? `<button class="linkish" data-act="move" data-pid="${esc(e.playerId)}">${esc(e.name)}</button>` : esc(e.name)}${noIndex(e)}`;
  const team = k => P.teams[k - 1] ? P.teams[k - 1] : "";
  return `<div class="rows evsheet">${gs.map(g => {
    const mine = ps.filter(e => S.groupOf(e) === g), slot = sl[g - 1] || {};
    const m = match ? matches.find(x => x.group === g) : null;
    const who = match && mine.some(e => sideOf(r, e))
      ? ["A", "B"].map(sd => mine.filter(e => sideOf(r, e) === sd).map(nameBtn).join(" & ") || "–").join(" <i class=\"vsmark\">v</i> ")
      : mine.map(nameBtn).join(", ");
    const sides = m && m.squads && P.teams.length ? [...new Set([team(m.squads.A), team(m.squads.B)])].filter(Boolean).join(" v ") : P.teams.length && !match ? [...new Set(mine.map(e => team(e.squad)).filter(Boolean))].join(", ") : "";
    // who leads the match goes in words under the names; the margin alone is the number on the right
    const ahead = m && m.thru && m.leader ? `${m.sides[m.leader].map(firstName).join(" & ")} ${m.result ? "won" : "up"}` : m && m.result ? "halved" : "";
    const state = [groupState(r, g, slot), ahead].filter(Boolean).join(" · ");
    return `<div class="hrow lead evrow">
      ${tap ? `<button class="dblock tblock" data-act="slot" data-g="${g}">` : `<span class="dblock tblock">`}<b class="num">${esc(slot.t || "–")}</b><small>${esc(holeName(c, slot.h))}</small>${tap ? "</button>" : "</span>"}
      <span class="t"><span class="evnames">${who}</span><span>${esc([`Group ${g}`, sides, state].filter(Boolean).join(" · "))}</span></span>
      ${m && m.thru ? `<span class="v">${esc(m.leader ? m.margin : "AS")}</span>` : S.groupIn(r, g) ? `<span class="v ok">✓</span>` : ""}</div>`;
  }).join("")}</div>`;
}

/** The teams in a team event, with what they have won so far and what they would have if every match ended now. */
export function teamTable(rows) {
  // level teams share a place
  const pos = x => rows.findIndex(y => y.pts === x.pts) + 1;
  return `<div class="ranking">${rows.map((x, i) => `<div class="rankrow ${i === 0 && x.live ? "p1" : ""}"><span class="pos">${pos(x)}</span>
    <span class="t"><b>${esc(x.name)}</b><small>${esc([`${x.won} won`, `${x.halved} halved`, `${x.lost} lost`, x.live !== x.pts ? `${halfPts(x.live)} as it stands` : ""].filter(Boolean).join(" · "))}</small></span>
    <span class="v">${halfPts(x.pts)}</span></div>`).join("")}</div>`;
}

function matchesNow(r, c) {
  if (!Mo.isMatchFormat(r.format)) return [];
  try { return Mo.matchesOf(c, matchRound(r)); } catch (e) { return []; }
}

// ---------------------------------------------------------------- making one
/** New event: a few questions, a course for each round, then its page. A society's event belongs to it from the start. */
export async function newEvent(leagueId = null, asMajor = false) {
  const { newSeries } = await import("./series.js");
  return newSeries(leagueId, asMajor);
}

// ---------------------------------------------------------------- the organiser's sheets
// stroke play and Stableford are one card to play, but an event's board ranks on one of them
const EVENT_KINDS = { stableford: ["Stableford", "the board ranked on points"], stroke: ["Stroke play", "the board ranked on net score"] };
// on a major's stage card (`r`) Stableford and stroke play are named as the one round that gives both titles
const oneRound = r => { const ev = r && r.eventId && S.getEvent(r.eventId); return !!ev && Fl.formatName(Fl.planOf(ev), "stroke") === Fl.ONE_ROUND[0]; };
const eventLabel = (k, r = null) => (k === "stableford" || k === "stroke") && oneRound(r) ? Fl.ONE_ROUND[0] : (EVENT_KINDS[k] || [formatLabel(k)])[0];

/** What an event's card is on its own page: a stage of a plan set up by its days, a division of a round shared out, else a round. */
function cardWord(r) {
  const ev = r.eventId && S.getEvent(r.eventId);
  if (!ev) return "The event";
  const P = Fl.planOf(ev), f = P.flights.find(x => x.id === ((r.event && r.event.flight) || r.id));
  return P.days ? "The stage" : f && Fl.flightsIn(P, f.round).length > 1 ? "The division" : "The round";
}

/** A flight's card is named and dated by its event, and played in one of the flights' ways, which goes back on the plan. */
async function detailsSheet(r) {
  const match = Mo.isMatchFormat(r.format), ev = r.eventId && S.getEvent(r.eventId);
  // a major's stage offers Stableford and stroke play as the one round that gives both titles
  const one = oneRound(r);
  const kinds = (ev ? Mo.FORMATS_ROUND.filter(x => Fl.FLIGHT_FORMATS[x.key]) : Mo.FORMATS_ROUND).filter(x => !one || x.key !== "stroke")
    .map(x => one && x.key === "stableford" ? { key: r.format === "stroke" ? "stroke" : x.key, own: Fl.ONE_ROUND } : x);
  const [v, f] = await formSheet({ title: cardWord(r), body: `
    ${ev ? "" : `<label>Name<input name="name" maxlength="80" value="${esc(r.name)}"></label>
    <label>Date<input name="date" type="date" value="${esc(r.date || "")}"></label>`}
    <p class="pickline">How it is played</p>
    <div class="card radios">${kinds.map(x => `<label class="radiorow"><input type="radio" name="fmt" value="${x.key}" ${r.format === x.key ? "checked" : ""}><span><b>${esc(x.own ? x.own[0] : eventLabel(x.key))}</b><small>${esc(x.own ? x.own[1] : (EVENT_KINDS[x.key] || [])[1] || x.blurb)}</small></span></label>`).join("")}</div>
    ${match ? "" : `<label>Handicap allowance<select name="allow">${[100, 95, 90, 85, 75].map(a => `<option value="${a}" ${Number(r.allowance) === a ? "selected" : ""}>${a}%</option>`).join("")}</select></label>`}`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }] });
  if (v !== "ok" || !f) return;
  const was = r.format;
  r.name = String(f.get("name") || "").trim() || r.name;
  r.date = f.get("date") || r.date;
  r.format = f.get("fmt") || r.format;
  if (ev) {
    const P = Fl.planOf(ev), fl = P.flights.find(x => x.id === ((r.event && r.event.flight) || r.id));
    if (fl && fl.format !== r.format) { fl.format = r.format; const { savePlan } = await import("./series.js"); savePlan(ev, P); }
  }
  if (f.get("allow") !== null) r.allowance = Number(f.get("allow")) || 100;
  if (!Mo.isMatchFormat(r.format) && planOf(r).teams.length) r.event = { ...planOf(r), teams: [] };
  S.saveRound(r);
  if (was !== r.format && people(r).some(e => S.groupOf(e) > 1)) toast("The format changed: draw the groups again", 4000);
}

async function timesSheet(r, c) {
  const P = planOf(r), k = Math.max(Mo.groupsOf(people(r)).length, Mo.groupSizes(people(r).length, 4).length, 1);
  const first = (P.times[0] || {}).t || "09:00";
  const shotgun = P.times.length > 1 && P.times.every(x => x.t === P.times[0].t);
  const [v, f] = await formSheet({ title: "Tee times", lead: "Every group gets a time and a hole. Change one by tapping its time on the tee sheet.", body: `
    <div class="two"><label>First tee<input name="first" type="time" value="${esc(first)}"></label>
      <label>Groups<input name="k" inputmode="numeric" value="${k}"></label></div>
    <div class="card radios">${[["tee", "Off the 1st", "one group after another"], ["shotgun", "Shotgun", "everyone at once, each group on its own hole"]].map(([val, label, sub]) =>
      `<label class="radiorow"><input type="radio" name="start" value="${val}" ${(val === "shotgun") === shotgun ? "checked" : ""}><span><b>${label}</b><small>${sub}</small></span></label>`).join("")}</div>
    <label>Minutes between groups<select name="gap">${[7, 8, 9, 10, 11, 12, 15].map(m => `<option value="${m}" ${m === 10 ? "selected" : ""}>${m}</option>`).join("")}</select></label>`,
    actions: [{ label: "Set the times", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  if (v !== "ok" || !f) return;
  const n = Math.max(1, Math.min(60, Math.floor(Number(f.get("k")) || k))), start = minutes(f.get("first")) ?? 540, gap = Number(f.get("gap")) || 10;
  const gun = f.get("start") === "shotgun";
  savePlan(r, { times: Array.from({ length: n }, (_, i) => gun ? { t: clock(start), h: i % c.n + 1 } : { t: clock(start + i * gap), h: 1 }) });
}

async function slotSheet(r, c, g) {
  const sl = S.startSlots(r, c.n, g)[g - 1];
  const [v, f] = await formSheet({ title: `Group ${g}`, body: `<div class="two">
      <label>Time<input name="t" type="time" value="${esc(sl.t || "")}"></label>
      <label>Starts on<select name="h">${c.par.map((_, i) => `<option value="${i + 1}" ${sl.h === i + 1 ? "selected" : ""}>${holeName(c, i + 1)}</option>`).join("")}</select></label></div>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }] });
  if (v !== "ok" || !f) return;
  const times = S.startSlots(r, c.n, g);
  times[g - 1] = { t: f.get("t") || null, h: Number(f.get("h")) || 1 };
  savePlan(r, { times });
}

/** How many teams and what they are called; "split" deals the field out again, "keep" leaves everybody where they are. */
export async function askTeams(current) {
  const n = current.length;
  const names = k => Array.from({ length: k }, (_, i) => current[i] || ["Red", "Blue", "Gold", "Green", "White", "Black"][i] || `Team ${i + 1}`);
  const [v, f] = await formSheet({ title: "Teams", lead: "Every match is two teams. A win is a point for the winner's team, a halved match half each.", body: `
    <label>How many teams<select name="k">${[0, 2, 3, 4, 5, 6].map(k => `<option value="${k}" ${k === n ? "selected" : ""}>${k ? k : "No teams"}</option>`).join("")}</select></label>
    ${names(6).map((x, i) => `<label class="teamname" ${i >= Math.max(n, 2) ? "hidden" : ""}>Team ${i + 1}<input name="t${i}" maxlength="60" value="${esc(x)}"></label>`).join("")}`,
    actions: [{ label: "Split the field evenly", value: "split", kind: "primary" }, { label: "Keep who is in which", value: "keep" }, { label: "Cancel", value: "no" }] });
  if (!["split", "keep"].includes(v) || !f) return [null, current];
  const k = Number(f.get("k")) || 0;
  return [v, Array.from({ length: k }, (_, i) => String(f.get(`t${i}`) || "").trim().slice(0, 60) || `Team ${i + 1}`)];
}

async function teamsSheet(r) {
  const [v, teams] = await askTeams(planOf(r).teams), k = teams.length;
  if (!v) return;
  savePlan(r, { teams });
  const ps = people(r);
  // dealt down the handicaps, so no team is stacked
  const piles = k ? Mo.snake(ps, k, e => Number(e.hi) || 0) : [ps];
  piles.forEach((pile, i) => { for (const e of pile) { const sq = k && (v === "split" || !e.squad || e.squad > k) ? i + 1 : k ? e.squad : 0; if (e.squad !== sq) { e.squad = sq; S.saveEntry(r, e); } } });
}

async function drawSheet(r, c) {
  const ps = people(r), match = Mo.isMatchFormat(r.format), P = planOf(r);
  if (ps.length < 2) return toast("Add players under Add to the field first");
  const vs = scrambleMatch(r.format);
  const choices = !match ? [[4, "Fourballs", "groups of up to four, as even as they come"], [3, "Threeballs", "groups of up to three"]]
    : vs ? [[2, "Two against two", "one ball a pair"]] : [[2, "Two against two", "better ball"], [1, "One against one", "singles"]];
  const [v, f] = await formSheet({ title: "Draw the groups", lead: `${plural(ps.length, "player")}${P.teams.length ? `, ${P.teams.length} teams: every match is one team against another` : ""}. Tap a name on the tee sheet afterwards to move it.`,
    body: `<div class="card radios">${choices.map(([k, label, sub], i) => `<label class="radiorow"><input type="radio" name="n" value="${k}" ${i ? "" : "checked"}><span><b>${label}</b><small>${sub}</small></span></label>`).join("")}</div>`,
    actions: [{ label: "Draw at random", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  if (v !== "ok" || !f) return;
  if (ps.some(e => e.scores.some(x => x !== null)) && !await confirmSheet("Draw again?", "Some players already have scores; they keep them, in their new group.", { label: "Draw again" })) return;
  const n = Number(f.get("n"));
  const byId = new Map(ps.map(e => [e.playerId, e]));
  const res = Mo.drawGroups(ps.map(e => e.playerId), match ? { perSide: n, squadOf: P.teams.length ? id => byId.get(id).squad : null } : { size: n });
  const put = (id, g, side) => { const e = byId.get(id); if (S.groupOf(e) !== g || (e.side || null) !== side) { e.group = g; e.side = side; S.saveEntry(r, e); } };
  res.groups.forEach((x, i) => { if (x.players) x.players.forEach(id => put(id, i + 1, null)); else ["A", "B"].forEach(sd => x[sd].forEach(id => put(id, i + 1, sd))); });
  res.left.forEach(id => put(id, res.groups.length + 1, null));
  rebuildTeams(r, c);
  if (res.left.length) toast(`${plural(res.left.length, "player")} without a match: in group ${res.groups.length + 1} to place by hand`, 5000);
}

/** The other flights of the round a flight's card is in, each with its card. */
function otherFlights(r) {
  const ev = r.eventId && S.getEvent(r.eventId);
  if (!ev) return [];
  const P = Fl.planOf(ev), mine = P.flights.find(x => x.id === ((r.event && r.event.flight) || r.id));
  return mine ? Fl.flightsIn(P, mine.round).filter(x => x !== mine).map(x => ({ f: x, r: Fl.cardOf(ev, x) })).filter(x => x.r && x.r.status !== "done") : [];
}

/** One golfer by hand: another group, the other side, another team, or another flight of the round. */
async function moveSheet(r, c, e) {
  const P = planOf(r), gs = Mo.groupsOf(people(r)), match = Mo.isMatchFormat(r.format);
  const next = (gs[gs.length - 1] || 0) + 1, others = e.scores.some(x => x !== null) ? [] : otherFlights(r);
  const [v, f] = await formSheet({ title: e.name, body: `
    ${others.length ? `<p class="pickline">Division</p><div class="card radios">${[{ f: { id: "", name: "This one" } }, ...others].map(x => `<label class="radiorow"><input type="radio" name="fl" value="${esc(x.f.id)}" ${x.f.id ? "" : "checked"}><span><b>${esc(x.f.name)}</b></span></label>`).join("")}</div>` : ""}
    <p class="pickline">Group</p><div class="card radios">${[...gs, next].map(g => `<label class="radiorow"><input type="radio" name="g" value="${g}" ${S.groupOf(e) === g ? "checked" : ""}><span><b>${g === next ? "A new group" : `Group ${g}`}</b>
      <small>${esc(people(r).filter(x => S.groupOf(x) === g && x !== e).map(x => firstName(x.name)).join(", "))}</small></span></label>`).join("")}</div>
    ${match ? `<p class="pickline">Side</p><div class="card radios">${["A", "B"].map(sd => `<label class="radiorow"><input type="radio" name="side" value="${sd}" ${e.side === sd ? "checked" : ""}><span><b>Side ${sd}</b></span></label>`).join("")}</div>` : ""}
    ${match ? "" : `<label>Index <span class="muted">(empty: no index yet)</span><input name="hi" inputmode="decimal" autocomplete="off" value="${esc(e.hi === null || e.hi === undefined ? "" : Mo.fmtIndex(Number(e.hi)))}" placeholder="18,4"></label>`}
    ${P.teams.length ? `<p class="pickline">Team</p><div class="card radios">${P.teams.map((t, i) => `<label class="radiorow"><input type="radio" name="sq" value="${i + 1}" ${e.squad === i + 1 ? "checked" : ""}><span><b>${esc(t)}</b></span></label>`).join("")}</div>` : ""}`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, { label: `Take ${firstName(e.name)} out`, value: "out", kind: "danger" }] });
  if (v === "out") {
    if (await confirmSheet(`Take ${e.name} out of the event?`, e.scores.some(x => x !== null) ? "Their scores go too." : "", { label: "Take out", danger: true })) {
      takeOff(r, c, e);
    }
    return;
  }
  if (v !== "ok" || !f) return;
  const to = f.get("fl") && others.find(x => x.f.id === f.get("fl"));
  if (to) {
    const { placeOn } = await import("./series.js"), c2 = courseBy(to.r.course);
    const seat = placeOn(to.r, c2, { name: e.name, account: e.accountId, golfer: e.contactId, hi: e.hi, gender: e.gender, tee: e.tee, seat: true });
    if (seat) { seat.squad = e.squad || 0; seatOnEvent(to.r, c2, seat); }
    S.removeEntry(r, r.entries.indexOf(e));
    rebuildTeams(r, c);
    return toast(`${firstName(e.name)} moved to ${to.f.name}`);
  }
  const typed = f.get("hi") === null ? null : String(f.get("hi")).trim(), hi = typed ? parseHI(typed) : null;
  if (typed && !hiOk(hi)) return toast("Handicap index between +10 and 54, e.g. 18,4", 4000);
  if (typed !== null && hi !== e.hi) { if (hi === null) e.hi = null; else S.setEntryHi(r, e, hi); }
  e.group = Number(f.get("g")) || S.groupOf(e);
  if (f.get("side")) e.side = f.get("side");
  const sq = Number(f.get("sq")) || 0, ev = r.eventId && S.getEvent(r.eventId);
  if (sq && sq !== e.squad && ev) { const { moveTeam } = await import("./series.js"); moveTeam(ev, e, sq); }
  else if (sq) e.squad = sq;
  S.saveEntry(r, e);
  rebuildTeams(r, c);
}

async function sendDraw(r) {
  try {
    await Y.push();
    const res = await A.api(`/round/${r.id}/eventdraw`, {});
    toast(res.told ? `Sent to ${plural(res.told, "player")}` : "Nobody on the field has the app yet; share the link instead", 4000);
    savePlan(r, { sent: drawKey(r) });
  } catch (e) { toast(e.message, 5000); }
}

/** The draw as it stands, in a few letters: its times and who is in which group. Sent with it, so a change after shows. */
function drawKey(r) {
  const s = JSON.stringify([planOf(r).times, people(r).map(e => `${e.playerId}:${S.groupOf(e)}`).sort()]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/**
 * What a card of an event still needs before its day, in words, with the act on its page that does it: the groups drawn,
 * tee times set, the draw sent (again, once it changed). Null when nothing does, or nobody is on it yet.
 */
export function stillToDo(r) {
  const ps = people(r), P = planOf(r), others = ps.some(e => e.accountId && e.accountId !== S.myAccount());
  if (!ps.length || r.status === "done") return null;
  if (ps.length > (Mo.isMatchFormat(r.format) ? 2 : TEAM_MOST) && Mo.groupsOf(ps).length === 1) return ["draw", "groups not drawn"];
  if (!P.times.length) return ["times", "tee times not set"];
  if (others && P.sent !== drawKey(r)) return ["send", P.sent ? "draw changed since it was sent" : "draw not sent"];
  return null;
}

/**
 * Somebody new on an event: the smallest group, the shorter side of its match, the smaller team. A drawn card keeps
 * its groups: on a match already drawn, or every group of it full, or a scramble card with a team on it, they get a
 * group of their own to be placed by hand, the way the draw leaves its odd ones out: true then. A drawn fourball never
 * takes a fifth, and a drawn team is never undone by a late name. `teamed` is whether the scramble had teams before a
 * batch of names went on, so a field put on one by one is not drawn by its own first name.
 */
export function seatOnEvent(r, c, e, teamed = r.entries.some(x => x.role === "team")) {
  const others = people(r).filter(x => x !== e), gs = Mo.groupsOf(others), match = Mo.isMatchFormat(r.format);
  const n = g => others.filter(x => S.groupOf(x) === g).length;
  const scored = x => x.scores.some(v => v !== null);
  const k = planOf(r).teams.length, onTeam = i => others.filter(x => x.squad === i).length;
  if (k && !e.squad) e.squad = Array.from({ length: k }, (_, i) => i + 1).sort((x, y) => onTeam(x) - onTeam(y))[0];
  const full = gs.length > 0 && gs.every(g => n(g) >= TEAM_MOST);
  const sided = match && others.some(x => sideOf(r, x));
  const drawn = sided && (gs.length > 1 || full || others.some(scored));
  const playing = Mo.isTeamFormat(r.format) && teamed;
  if (drawn || playing) {
    e.group = (gs[gs.length - 1] || 0) + 1;
    e.side = null;
    S.saveEntry(r, e);
    // never a lone golfer on a scramble card: a team of their own until they are placed
    if (Mo.isTeamFormat(r.format)) { const t = S.addTeam(r, c.n, { name: "Team", members: [e.playerId], tee: e.tee || r.defaultTee, group: e.group }); t.squad = e.squad || 0; refreshTeam(r, c, t); }
    toast(runsCard(r) ? `${firstName(e.name)} has no match yet: in group ${e.group} to place by hand` : `You're in group ${e.group} until whoever runs it gives you a match`, 5000);
    return true;
  }
  // one group before the draw is the whole field, however many; once there are groups, a full set opens another
  e.group = gs.length > 1 && full ? gs[gs.length - 1] + 1 : gs.length <= 1 ? gs[0] || 1 : gs.reduce((best, g) => (n(g) < n(best) ? g : best), gs[0]);
  // sides go on as people come while the group is still a match; a bigger field waits for the draw
  if (match) {
    const mates = others.filter(x => S.groupOf(x) === e.group), on = sd => mates.filter(x => sideOf(r, x) === sd).length;
    e.side = mates.length < TEAM_MOST ? (on("A") <= on("B") ? "A" : "B") : null;
  }
  S.saveEntry(r, e);
  rebuildTeams(r, c);
  return false;
}

/**
 * I'm in: a society member comes onto its event themself; the organiser just takes a seat. On a round of an event
 * with a field, the place in the field comes first, and the seat on this round with it.
 */
async function joinEvent(r, c) {
  if (!A.signedIn()) return toast("Sign in first");
  const mine = r.owner === S.myAccount();
  try {
    if (r.eventId && !mine && !S.myPlace(r.eventId)) { await A.api(`/event/${encodeURIComponent(r.eventId)}/join`, {}); await Y.resync(); }
    else if (!r.eventId && !mine) { await A.api(`/round/${r.id}/dayjoin`, {}); await Y.pull(); }
  } catch (e) { return toast(e.message, 5000); }
  r = S.getRound(r.id) || r;
  await askMyIndex(r);
  const e = seatMe(r);
  if (!e) return toast("Set your name and handicap under Me first");
  if (!seatOnEvent(r, c, e)) toast("You're in");
}

// ---------------------------------------------------------------- the page
export function event(rid) {
  const r = S.getRound(rid);
  if (!r) return page("An event", `<p class="muted">This card is not here any more: whoever ran the event may have cancelled it.</p><a class="btn" href="#home">Back to Play</a>`, { back: "#home", bell: false });
  if (!r.event) return go("#home");
  const c = courseBy(r.course);
  if (!c) return noCourse(r);
  if (S.isScorer(r)) S.settleDay(r);
  fillMySeat(r);
  const P = planOf(r), runs = runsCard(r), done = r.status === "done";
  const ps = people(r), mine = S.mySeat(r), g = mine ? S.groupOf(mine) : 0;
  const sl = mine ? S.startSlots(r, c.n, g)[g - 1] : null;
  const ms = matchesNow(r, c);
  const started = mine && r.entries.some(e => S.groupOf(e) === g && e.scores.some(v => v !== null));
  const ev = r.eventId ? S.getEvent(r.eventId) : null;
  const inSociety = !!(r.leagueId && S.getLeague(r.leagueId));
  // a society fixture's field is its flights, founders' included: nobody comes onto it by hand
  const fixture = fixtureCard(r);
  const canJoin = !mine && !done && !fixture && A.signedIn() && (runs || (ev ? !!S.myPlace(ev.id) || (ev.openTo === "society" && inSociety) : inSociety));
  const lg = r.leagueId ? S.getLeague(r.leagueId) : null;
  const bye = !!ev && hasBye(r, mine);

  const me = done ? `<a class="btn primary wide" href="#review/${rid}">The results</a>`
    : bye ? `<div class="card todaycard"><div><div class="k caps">${r.date === S.today() ? "Today" : esc(fmtDate(r.date))}</div>
        <div class="name">You have a bye</div><div class="muted small">nobody to play in this round: you go through</div></div></div>`
    : mine ? `<div class="card todaycard"><div><div class="k caps">${r.date === S.today() ? "Today" : esc(fmtDate(r.date))}</div>
        <div class="name">${sl && sl.t ? `You're off at ${esc(sl.t)}` : "You're in"}</div>
        <div class="muted small">${esc([`group ${g}`, sl ? `from the ${holeName(c, sl.h)}` : "", P.teams[mine.squad - 1] || ""].filter(Boolean).join(" · "))}</div></div>
        ${!started && String(r.date || "") > S.today() ? "" : `<a class="btn primary" href="${started || r.status === "done" ? `#score/${rid}/${S.holeOf(r)}` : `#players/${rid}/${g}`}">${started ? "Open my card" : "Tee off"}</a>`}</div>`
    : canJoin ? `<button class="btn primary wide" data-act="join">I'm in</button>` : "";
  const teams = P.teams.length && Mo.isMatchFormat(r.format) ? `<h2>${ev ? "Teams on this card" : "Teams"}</h2>${teamTable(Mo.teamPoints(ms, P.teams))}` : "";
  const sheetHead = `<h2>${Mo.groupsOf(ps).length > 1 || P.times.length ? "Tee sheet" : "The field"} <small class="muted">${plural(ps.length, "player")}</small></h2>`;
  // a late golfer left with no match holds a knockout up: whoever runs it can still place them, or take them out, once the day is done
  const loose = Mo.isMatchFormat(r.format) && ps.some(e => !sideOf(r, e));
  // a fixture's groups, times and format are its flights on the society's site: the card follows them
  const field = ps.length ? teeSheet(r, c, { matches: ms, tap: runs && !fixture && (!done || loose), index: !done }) : `<p class="muted">Nobody yet.${runs && !fixture ? " Add players under Add to the field below, or send the invite link." : ""}</p>`;
  const row = (act, title, sub) => `<button class="hrow" data-act="${act}"><span class="t"><b>${esc(title)}</b><span>${esc(sub)}</span></span><span class="chev">›</span></button>`;
  const run = runs && !done ? `<h2>Run it</h2><div class="rows">
      ${fixture ? "" : `${row("details", cardWord(r), `${eventLabel(r.format, r)}${Mo.isMatchFormat(r.format) || r.allowance === 100 ? "" : ` · ${r.allowance}%`}`)}
      ${row("add", "Add to the field", ev ? "a place in the event, and a seat on its rounds" : "friends, people you played with, guests")}
      ${row("invite", "Invite by link", ev ? "whoever opens it gets a place in the field and a seat here" : lg ? `members of ${lg.name} can also tap I'm in` : "whoever opens it takes a seat")}
      ${row("times", "Tee times", P.times.length ? `${P.times[0].t || "–"}${P.times.length > 1 ? ` · ${plural(P.times.length, "group")}` : ""}${P.times.length > 1 && P.times.every(x => x.t === P.times[0].t) ? " · shotgun" : ""}` : "not set")}
      ${Mo.isMatchFormat(r.format) && !(ev && ev.plan && ev.plan.major) ? row("teams", "Teams", P.teams.length ? P.teams.join(" v ") : "none: every match stands alone") : ""}
      ${row("draw", "Draw the groups", "at random; tap a name above to move it")}`}
      ${row("send", "Send the draw", "everyone on the field is told their time, hole and group")}
      ${row("live", "Live board", r.live ? "on: anyone with the link follows it" : "a link for the clubhouse screen and home")}
      ${r.status !== "setup" && !fixture ? row("close", "Close the day", "every card counts as it stands") : ""}
    </div>${fixture ? `<p class="muted small">The field, the groups, the times and the format are the fixture's: change them on ${lg ? esc(lg.name) : "the society"}'s site. The day ends when every group has handed in.</p>` : ""}${r.status === "setup" && !fixture ? `<p class="center" style="margin-top:18px"><button class="btn small danger" data-act="drop">Cancel the event</button></p>` : ""}` : "";
  const sub = [fmtDate(r.date), courseTitle(c), dayIs(r, true) === "Major" ? "Major" : "", eventLabel(r.format, r), lg ? lg.name : ""].filter(Boolean).join(" · ");
  const desk = onDesk() && run;
  page(roundName(r), desk ? `<div class="evgrid"><div>${me}${teams}${sheetHead}${field}</div><div>${run}</div></div>` : `${me}${teams}${sheetHead}${field}${run}`,
    { back: ev ? `#series/${ev.id}` : lg ? `#league/${lg.id}/days` : "#home", sub: ev ? `${ev.name} · ${sub}` : sub, bell: false, wide: !!desk });
  // `then` is where a line on the event page's Run it that opened this card wants to be once the day is closed
  const doAct = async (act, b = null, then = null) => {
    // these wait on the server: the button says so until the page is drawn again
    if (b && ["join", "send", "live"].includes(act)) b.disabled = true;
    // a fixture's card follows its flights: what changes it is on the society's site, whatever a stale page offers
    if (fixtureCard(r) && ["details", "add", "invite", "times", "slot", "teams", "draw", "move", "drop", "close"].includes(act)) return event(rid);
    if (act === "join") await joinEvent(r, c);
    else if (act === "details") { await detailsSheet(r); rebuildTeams(r, c); }
    // on an event's card the field is the event's: a place, and the seat with it (series.js addToField)
    else if (act === "add" && r.eventId && S.getEvent(r.eventId)) { const { addToField } = await import("./series.js"); await addToField(S.getEvent(r.eventId)); }
    else if (act === "add") {
      const was = new Set(r.entries), teamed = r.entries.some(x => x.role === "team");
      await addSheet(r, c);
      for (const e of r.entries.filter(x => !was.has(x) && x.role !== "team")) seatOnEvent(r, c, e, teamed);
    }
    else if (act === "invite") return inviteSheet(r);
    else if (act === "times") await timesSheet(r, c);
    else if (act === "slot") await slotSheet(r, c, Number(b.dataset.g));
    else if (act === "teams") {
      const ev = r.eventId && S.getEvent(r.eventId);
      if (ev) { const { eventTeamsSheet } = await import("./series.js"); await eventTeamsSheet(ev); } else await teamsSheet(r);
      rebuildTeams(r, c);
    }
    else if (act === "draw") await drawSheet(r, c);
    else if (act === "move") { const e = r.entries.find(x => x.playerId === b.dataset.pid); if (e) await moveSheet(r, c, e); }
    else if (act === "send") await sendDraw(r);
    else if (act === "live") await liveSheet(r);
    else if (act === "drop") return dropRound(rid);
    else if (act === "close") {
      const out = [...new Set(r.entries.filter(x => !x.signed).map(S.groupOf))];
      if (!await confirmSheet("Close the day?", out.length ? `${out.length === 1 ? `Group ${out[0]} has` : `Groups ${out.join(", ")} have`} not handed in. Their cards count as they stand.` : "Every group is in.", { label: "Close the day" })) return;
      r.status = "done"; S.saveRound(r);
      return go(then || `#review/${rid}`);
    }
    event(rid);
  };
  bind(async e2 => { const b = e2.target.closest("[data-act]"); if (b) await doAct(b.dataset.act, b); });
  // opened from the event page's Run it on what it says is still to do: that is done here at once
  const asked = ui.cardAct && ui.cardAct.id === rid ? ui.cardAct : null;
  if (asked) { ui.cardAct = null; doAct(asked.act, null, asked.then); }
}

/** Events I am on or my societies hold, from today on: what Play lists under its button. An event of several rounds is one line, its next round's. */
export function comingUp() {
  const today = S.today(), mine = new Set(S.leagues().map(g => g.id));
  // an event of several flights is its next card I am on, or else its next card
  const nextOf = id => { const left = S.eventRounds(id).filter(x => x.status !== "done"); return left.find(x => S.mySeat(x)) || left[0]; };
  return S.rounds().filter(r => r.event && r.status !== "done" && (r.date || "") >= today && (!r.eventId || nextOf(r.eventId) === r)
      && (S.mySeat(r) || (r.leagueId && mine.has(r.leagueId)) || runsCard(r) || (r.eventId && S.myPlace(r.eventId))))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String((planOf(a).times[0] || {}).t || "").localeCompare(String((planOf(b).times[0] || {}).t || "")));
}

/**
 * Events with no card yet (a major, or an event of several days, being set up) as rows: a society's, or else the ones I
 * made. Nothing else lists them until a stage has its course.
 */
export const settingUp = (leagueId = null) => S.state.events.filter(e => (e.leagueId || null) === leagueId && S.getEvent(e.id) && !S.playedEvent(e) && !S.eventRounds(e.id).length
  && (leagueId || !e.owner || e.owner === S.myAccount())).map(e => {
  const days = (e.plan && e.plan.days) || [];
  return `<a class="hrow" href="#series/${esc(e.id)}"><span class="t"><b>${esc(e.name)}</b><span>${esc(["being set up", days.length ? fmtDate(days[0].date) : ""].filter(Boolean).join(" · "))}</span></span><span class="chev">›</span></a>`;
}).join("");

/** One event as a row: the day, the name, and my tee time once there is one. */
export function eventRow(r) {
  const c = courseBy(r.course), mine = S.mySeat(r), P = planOf(r);
  const sl = mine && c ? S.startSlots(r, c.n, S.groupOf(mine))[S.groupOf(mine) - 1] : null;
  const t = new Date(`${r.date}T12:00:00`);
  const n = people(r).length, placed = r.eventId && S.myPlace(r.eventId);
  const when = sl && sl.t ? `you're off ${sl.t}` : mine ? "you're in" : placed && !n ? "you have a place; the field is not out yet" : n ? plural(n, "player") : "the field is not out yet";
  const ev = r.eventId && S.getEvent(r.eventId);
  return `<a class="hrow lead" href="${ev ? `#series/${esc(ev.id)}` : `#event/${esc(r.id)}`}"><span class="dblock"><b>${isNaN(t) ? "–" : t.getDate()}</b><small>${isNaN(t) ? "" : monthShort(t)}</small></span>
    <span class="t"><b>${esc(ev ? ev.name : r.name)}</b><span>${esc([c ? courseTitle(c) : r.course, dayIs(r, true) === "Major" ? "Major" : "", eventLabel(r.format, r), P.teams.length ? P.teams.join(" v ") : "", when].filter(Boolean).join(" · "))}</span></span><span class="chev">›</span></a>`;
}
