// Who's playing? The last screen before the first tee. One row a player: the name, the index they play off
// today and the tee they stand on, both filled in from their last card. Everything rare is behind a tap on the
// row; everything about the round itself is one line at the top. Match play splits the rows into two sides;
// a scramble puts them into teams.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import * as Y from "../sync.js";
import * as Mo from "../model.js";
import { page, bind, esc, go, ui, toast, plural, firstName, courseBy, noCourse, parseHI, hiOk, confirmSheet, promptSheet, sheet, teeColor, shareLink, qrHtml, fmtDate, avatar, roundName, roundWhere, iconBtn, ICONS } from "../ui.js";
import { handicapFor, scratchFor, fmtHcp, fmtIndex } from "../model.js";
import { brandField } from "./partner.js";
import { formatLabel } from "./home.js";
import { readsMatches, isMajors } from "./formats.js";
import { runsIt } from "./league.js";
import { runsCard, runsEventCard, fixtureCard, lockedCard } from "./event.js";
import { teeFor } from "../flights.js";


// no question first: Undo is right there, and Recently deleted at the foot of Stats › Rounds brings it back for 30 days after that
export function dropRound(rid) {
  const r = S.getRound(rid);
  if (!r) return go("#home");
  const back = r.status === "done" ? `#review/${rid}` : r.status === "setup" ? `#players/${rid}` : `#score/${rid}/${S.holeOf(r)}`;
  S.deleteRound(r.id);
  toast(`${roundName(r)} ${r.status === "done" ? "deleted" : "discarded"}`, 8000, { label: "Undo", fn: () => { S.restoreRound(rid); go(back); } });
  go("#home");
}

// a seat with no index shows an empty box, never "0.0": 0 is a scratch golfer
const hasHi = e => e.hi !== null && e.hi !== undefined && e.hi !== "";
const hiShown = e => hasHi(e) ? fmtIndex(Number(e.hi)) : "";
/** What an index box says: an index, null for an empty box (no index yet), NaN for one that is not an index. */
const typedHi = v => { const t = String(v ?? "").trim(); if (!t) return null; const hi = parseHI(t); return hiOk(hi) ? hi : NaN; };
/** Sets the seat's index from its box; an empty box takes it back to no index. False when the box holds no index. */
function setTypedHi(r, e, v) {
  const hi = typedHi(v);
  if (Number.isNaN(hi)) return false;
  if (hi === null) { if (hasHi(e)) { e.hi = null; S.saveEntry(r, e); } }
  else if (!hasHi(e) || hi !== Number(e.hi)) S.setEntryHi(r, e, hi);
  return true;
}
/** The course handicap a seat plays off: its own, or on a card still being played the club table's for its tee. A finished card keeps what it was played off. */
export const pchOf = (r, e) => e.courseHandicap ?? (r.status === "done" ? null : S.getPch(e.contactId || e.playerId, r.course, e.tee));
// one against one or two against two, each with a side; a scramble match picks sides by team
const sidedMatch = f => f === "match" || f === "matchpts";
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

/** How the match is settled, in words: nobody gets a shot in match play, except net on a society site's Major. */
function matchLine(r, c, g = 0) {
  if (!g && S.manyGroups(r)) return "";
  try {
    const m = { ...S.toModelRound(r), final: false };
    if (g) m.entries = m.entries.filter(e => (e.group || 1) === g);
    const M = Mo.matchPlay(c, m);
    const ball = M.kind === "fourball" ? "Better ball. " : "";
    const best = M.basis === "points" ? "most Stableford points against par" : M.net ? "fewest net strokes" : "fewest strokes";
    return `<p class="muted small strokesline">${ball}${M.net ? "Net: each player takes their own handicap strokes off each hole" : "No handicaps"}: each hole goes to the ${best}.</p>`;
  } catch (e) { return `<p class="muted small strokesline">${esc(e.message)}</p>`; }
}

const scrambleMatch = f => String(f || "").startsWith("scramblematch");

/** Strokes or points inside a way of playing, under Options: each row is the format it turns the card into, the first the one a card starts on. */
const HOLES_ON = ["Fewest strokes", "the lower score wins the hole"], HOLES_PTS = ["Most Stableford points", "points against par; two blow-ups halve the hole"];
const VARIANTS = {
  match: ["Each hole goes to", [["match", ...HOLES_ON], ["matchpts", ...HOLES_PTS]]],
  scramble: ["Ranked on", [["scramble", "Net strokes", "the lowest net score wins"], ["scramblepts", "Stableford points", "the most points wins"]]],
  scramblematch: ["Each hole goes to", [["scramblematch", ...HOLES_ON], ["scramblematchpts", ...HOLES_PTS]]],
};

/** Whether this match counts for each society that has a table for match play; a society day card always does. */
function countsPick(r) {
  if (r.leagueId || !Mo.isMatchFormat(r.format)) return "";
  const gs = S.leagues().filter(g => S.cleanFormats(g.formats).some(readsMatches));
  if (!gs.length) return "";
  const on = new Set(S.leaguesOfRound(r.id).map(g => g.id));
  return `<h2>Counts for</h2><div class="card radios">${gs.map(g => `<label class="radiorow"><input type="checkbox" data-act="counts" data-g="${esc(g.id)}" ${on.has(g.id) ? "checked" : ""}>
    <span><b>${esc(g.name)}</b><small>${on.has(g.id) ? "in its match play and Elo tables" : "a friendly: this society never sees it"}</small></span></label>`).join("")}</div>`;
}

/** Whose putts, fairways and the rest this card keeps, in one row of a sheet; "Me" only when I have a seat on it. */
export function statsPick(r) {
  const who = S.cardStatsWho(r), seats = S.statsSeats(r);
  const ws = [["off", "Nobody"], ...(S.mySeat(r) ? [["me", "Me"]] : []), ["all", seats.length === r.entries.length ? "Everyone" : "My group"]];
  return `<div class="efield statswho"><span class="flab">Putts, fairways and the rest for</span><div class="eseg">${ws.map(([w, label]) =>
    `<button data-sheet="stats-${w}" class="${who === w ? "on" : ""}" aria-pressed="${who === w}">${label}</button>`).join("")}</div></div>`;
}

// ---------------------------------------------------------------- the screen
/** Whether a card's course can still be put right: nothing scored, and not a card a society, an event or a fixture made for its course. */
export const courseSwaps = r => !r.leagueId && !r.eventId && !r.event && !fixtureCard(r) && !(courseBy(r.course) || { unlisted: true }).unlisted
  && [...r.entries, ...r.removed].every(e => e.scores.every(v => v === null));

export function players(rid, only = 0, keep = false) {
  const r = S.getRound(rid);
  if (!r) return go("#home");
  const c = courseBy(r.course);
  if (!c) return noCourse(r);
  // a finished card I do not run: its players, handicaps and tees are whoever runs it's to change; the card shows them
  if (!S.isScorer(r) || lockedCard(r)) return go(`#review/${rid}`);
  const tees = Object.keys(c.tees);
  const fmt = r.format || "stableford";
  // an event's group checks in on its own before it tees off: only its players, and its teams come from the draw
  const g = Number(only) || 0, inG = e => !g || S.groupOf(e) === g;
  if (scrambleMatch(fmt) && !r.event) twoSides(r, c);
  const lg = S.leaguesOfRound(rid);
  const me = S.myAccount();
  const people = r.entries.filter(e => e.role !== "team" && inG(e));
  const showGroups = people.length > 4 || people.some(e => (e.group || 1) > 1);
  const match = Mo.isMatchFormat(fmt);
  const who = S.cardStatsWho(r);
  // a society fixture's seats, sides and teams are its flights on the society's site: here each changes only their own seat
  const fixed = fixtureCard(r), mine = S.mySeat(r), own = e => !!mine && e.playerId === mine.playerId;
  // on an event's card I do not run, every seat's index and tee are the organiser's: I only fill my own index when it has none
  const guest = !!r.eventId && !runsEventCard(r), locked = fixed || guest, edits = e => !locked || own(e);
  const hiFree = e => !fixed && (!guest || (own(e) && e.hi == null && e.courseHandicap == null)), teeFree = () => !fixed && !guest;

  const row = e => {
    const i = esc(e.playerId);   // a row is its golfer: another phone's change can reorder the card while this is open
    const info = seatInfo(r, c, e);
    const sub = [e.accountId && e.accountId === me ? "you" : "",
      info.error || match ? "" : `course hcp ${fmtHcp(info.ch)}`, showGroups ? `group ${e.group || 1}` : "", (e.fromHole || 1) > 1 && e.fromHole - 1 !== S.startOf(r, e) ? `from hole ${c.first_hole + e.fromHole - 1}` : "", who === "some" && e.trackStats ? "putts and the rest" : ""].filter(Boolean).join(" · ");
    const side = sidedMatch(fmt) && !locked ? `<div class="eseg sides">${["A", "B"].map(sd => `<button data-act="side" data-i="${i}" data-s="${sd}" class="${e.side === sd ? "on" : ""}">${sd}</button>`).join("")}</div>` : "";
    return `<div class="card who" data-i="${i}">
      <div class="whotop"><${edits(e) ? `button class="wname" data-act="psheet" data-i="${i}"` : `div class="wname"`}><b>${esc(e.name)}</b><small>${esc(sub)}${info.error ? ` <span class="warn">${esc(info.error)}</span>` : ""}</small></${edits(e) ? "button" : "div"}>
        ${side}
        ${match ? "" : `<label class="hiin"><span class="flab">Index</span><input class="efv hi" data-act="hi" data-i="${i}" inputmode="decimal" value="${esc(hiShown(e))}" placeholder="none" aria-label="${esc(e.name)}'s handicap index" ${hiFree(e) ? "" : "disabled"}></label>`}</div>
      ${c.unlisted || e.role === "member" && fmt === "scramble" && false ? "" : `<div class="tees">${tees.map(t => `<button class="tee ${t === e.tee ? "on" : ""}" style="--c:${teeColor(t)}" data-act="tee" data-i="${i}" data-t="${esc(t)}" aria-label="${esc(t)} tee" aria-pressed="${t === e.tee}" ${teeFree() ? "" : "disabled"}><i></i></button>`).join("")}</div>`}
    </div>`;
  };

  let rows;
  if (sidedMatch(fmt)) {
    const a = people.filter(e => e.side === "A"), b = people.filter(e => e.side === "B"), none = people.filter(e => e.side !== "A" && e.side !== "B");
    rows = `${g || fixtureCard(r) ? "" : countsPick(r)}
      ${none.length ? none.map(row).join("") : ""}
      <h2>Side A</h2>${a.map(row).join("") || `<p class="muted small">Nobody yet.</p>`}
      <h2>Side B</h2>${b.map(row).join("") || `<p class="muted small">Nobody yet.</p>`}
      ${a.length && b.length ? matchLine(r, c, g) : ""}`;
  } else if (Mo.isTeamFormat(fmt)) {
    const teams = r.entries.filter(e => e.role === "team" && inG(e));
    const free = people.filter(e => e.role !== "member");
    const vs = scrambleMatch(fmt);
    // worked out from the members whenever they all have one; typed only for a team the app cannot work out
    const derived = t => Mo.teamCourseHandicap(c, S.memberSeats(r, t), r.defaultTee);
    const card = t => `<div class="card team"><div class="whotop"><div class="wname"><b>${esc(t.name)}</b>${vs ? "" : `<small>team handicap ${derived(t) ?? t.courseHandicap ?? "–"}</small>`}</div>
          ${vs || locked || derived(t) !== null ? "" : `<label class="hiin"><span class="flab">Team hcp</span><input class="efv" data-act="teamch" data-tid="${esc(t.playerId)}" inputmode="numeric" value="${t.courseHandicap ?? ""}"></label>`}</div>
        <div class="chips-wrap">${r.entries.filter(m => t.members.includes(m.playerId)).map(m => locked ? `<span class="pchip on"><span>${esc(m.name)}</span></span>`
          : `<button class="pchip on" data-act="unteam" data-tid="${esc(t.playerId)}" data-pid="${esc(m.playerId)}"><span>${esc(m.name)}</span><small>tap to take out</small></button>`).join("")}
          ${locked ? "" : free.map(m => `<button class="pchip" data-act="toteam" data-tid="${esc(t.playerId)}" data-pid="${esc(m.playerId)}"><span><span class="plus">+</span>${esc(m.name)}</span></button>`).join("")}</div></div>`;
    const sided = ["A", "B"].map(sd => `<h2>Side ${sd}</h2>${teams.filter(t => t.side === sd).map(card).join("")}`).join("");
    const stray = teams.filter(t => t.side !== "A" && t.side !== "B");
    rows = `${g || fixtureCard(r) ? "" : countsPick(r)}${people.map(row).join("")}
      ${vs ? `${sided}${stray.length ? `<h2>Not in the match</h2>${stray.map(card).join("")}` : ""}` : `<h2>Teams</h2>${teams.map(card).join("")}`}
      ${g || locked ? "" : `<div class="btnrow">${vs ? "" : `<button class="btn" data-act="newteam">+ Team</button>`}${people.length >= 2 ? `<button class="btn" data-act="autoteams">Make teams for me</button>` : ""}</div>`}
      ${vs && teams.some(t => t.members.length) ? matchLine(r, c, g) : ""}
      ${teams.length && !vs ? `<p class="muted small">Team handicaps follow the World Handicap System: 35% and 15% for two, 30/20/10 for three, 25/20/15/10 for four.</p>` : ""}`;
  } else rows = people.map(row).join("");
  // the server keeps a fixture's tees, start holes and ratings as the society set them: said, not silently put back
  if (fixed && !g) rows = `<p class="muted small">${FIXED_WHY}</p>${rows}`;

  const opts = [formatLabel(fmt), r.date === S.today() ? "today" : fmtDate(r.date), r.allowance !== 100 && !match ? `${r.allowance}%` : "", lg.length ? `counts: ${lg.map(g => g.name).join(", ")}` : ""].filter(Boolean).join(" · ");
  // the course on a line of its own, whole: tapped, Where? again, to put this same card on the club meant
  const where = courseSwaps(r) ? `<button data-act="course" aria-label="Change the course: ${esc(roundWhere(r))}"><span>${esc(roundWhere(r))}</span><span class="chev">›</span></button>` : `<p>${esc(roundWhere(r))}</p>`;
  const ready = sidedMatch(fmt) ? people.some(e => e.side === "A") && people.some(e => e.side === "B")
    : Mo.isTeamFormat(fmt) && !scrambleMatch(fmt) ? r.entries.some(e => e.role === "team" && inG(e) && e.members.length)
    : scrambleMatch(fmt) ? ["A", "B"].every(sd => r.entries.some(e => e.role === "team" && inG(e) && e.side === sd && e.members.length)) && !r.entries.some(e => e.role === "team" && inG(e) && e.side !== "A" && e.side !== "B" && e.members.length)
    : people.length > 0;
  const bar = !people.length ? `<button class="btn" disabled>Add players to start</button>`
    : r.status === "done" ? `<a class="btn primary" href="#review/${rid}">Back to the card ›</a>`
    : `<button class="btn primary" data-act="tee-off" ${ready ? "" : "disabled"}>${r.status === "setup" ? "Tee off" : "Back to scoring ›"}</button>`;
  // giving the round up lives under the menu, not on the page
  const drops = runsCard(r) && !fixtureCard(r) && !r.keptFrom;
  page(g ? `Group ${g}` : "Who's playing?", g ? `
    <p class="muted small">${guest ? "Check everyone is here, then tee off." : "Check everyone's index and tee, then tee off."}</p>
    ${rows || `<p class="muted center small">Nobody in this group.</p>`}`
    : `
    <div class="optbox">${where}${fixtureCard(r) ? `<p>${esc(opts)}</p>` : `<button data-act="options"><span>${esc(opts)}</span><span class="chev">›</span></button>`}</div>
    ${rows || `<p class="muted center small">Nobody yet.</p>`}
    ${(r.eventId && !runsEventCard(r)) || fixtureCard(r) ? "" : `<div class="btnrow stack"><button class="btn" data-act="add">+ Add player</button>${runsEventCard(r) ? `<button class="btn" data-act="invite">${ICONS.friend} Invite to this card</button>` : ""}</div>`}`,
  { back: r.status === "done" ? `#review/${rid}` : r.event ? `#event/${rid}` : "#home", bar, keepScroll: keep, bell: false, actions: drops && !g ? iconBtn("menu", "more", "More") : "" });

  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    const e = b.dataset.i !== undefined ? r.entries.find(x => x.playerId === b.dataset.i) || null : null;
    if (act === "tee-off") {
      if (r.status === "setup") { r.status = "scoring"; S.saveRound(r); }
      if (g) ui.groupFilter[rid] = g;
      const h = S.groupStart(r, g || 1);
      if (h !== null && people.every(e => e.scores.every(v => v === null))) S.setHole(r, h);
      return go(`#score/${r.id}/${S.holeOf(r)}`);
    }
    if (act === "drop-round") return dropRound(rid);
    if (act === "menu") {
      const v = await sheet({ title: roundName(r), body: `<div class="list"><button data-sheet="drop"><span class="lead">${ICONS.x}<div><div class="name">${r.status === "done" ? "Delete this round" : "Discard this round"}</div><div class="muted small">Everywhere · Undo is there for a moment</div></div></span></button></div>`, actions: [{ label: "Cancel", value: "no" }] });
      if (v === "drop") dropRound(rid);
      return;
    }
    if (act === "course") return go(`#new/swap/${rid}`);
    // a society fixture's format, name and day are the fixture's, set on the society's site
    if (act === "options") { if (!fixtureCard(r)) await optionsSheet(r, c); return players(rid, only, true); }
    if (act === "add") { if (!fixtureCard(r)) await addSheet(r, c); return players(rid, only, true); }
    if (act === "invite") return runsEventCard(r) ? inviteSheet(r) : undefined;   // only whoever runs the card makes its code (the server refuses others)
    if (["psheet", "tee", "side"].includes(act) && !(e && edits(e))) return players(rid, only, true);
    if (!teeFree() && act === "tee") return players(rid, only, true);
    if (locked && ["side", "newteam", "toteam", "unteam", "autoteams"].includes(act)) return players(rid, only, true);
    if (act === "psheet") { await playerSheet(r, c, e, fixed ? FIXED_WHY : guest ? GUEST_WHY : null, !hiFree(e)); return players(rid, only, true); }
    if (act === "tee") { e.tee = b.dataset.t; S.saveEntry(r, e); teamsChanged(r, c); return players(rid, only, true); }
    if (act === "side") { S.setSide(r, e, b.dataset.s); return players(rid, only, true); }
    if (act === "newteam") { S.addTeam(r, c.n, { name: `Team ${r.entries.filter(x => x.role === "team").length + 1}`, members: [], tee: r.defaultTee }); return players(rid, only, true); }
    if (act === "toteam" || act === "unteam") {
      const t = r.entries.find(x => x.playerId === b.dataset.tid);
      const next = act === "toteam" ? [...t.members, b.dataset.pid] : t.members.filter(x => x !== b.dataset.pid);
      S.setTeamMembers(r, t, next);
      tidyTeam(r, c, t);
      return players(rid, only, true);
    }
    if (act === "autoteams") { await autoTeams(r, c); return players(rid, only, true); }
  });
  document.querySelector("main").addEventListener("change", ev => {
    const el = ev.target.closest("[data-act]");
    if (!el) return;
    if (el.dataset.act === "counts") { S.setLeagueRound(el.dataset.g, r.id, el.checked); return players(rid, only, true); }
    if (el.dataset.act === "hi") {
      const e = r.entries.find(x => x.playerId === el.dataset.i);
      if (!e || !hiFree(e)) return players(rid, only, true);
      if (!setTypedHi(r, e, el.value)) { el.value = hiShown(e); return toast(`${HI_RANGE}; empty for none`); }
      teamsChanged(r, c); players(rid, only, true);
    }
    if (el.dataset.act === "teamch") {
      if (locked) return players(rid, only, true);
      const t = r.entries.find(x => x.playerId === el.dataset.tid), v = el.value.trim();
      if (v !== "" && !chOk(Number(v))) return toast(CH_RANGE);
      t.courseHandicap = v === "" ? null : Number(v); S.saveEntry(r, t); players(rid, only, true);
    }
  });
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

const teamsChanged = (r, c) => { for (const t of r.entries.filter(e => e.role === "team")) refreshTeam(r, c, t); };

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

// ---------------------------------------------------------------- the round's own options, in one sheet
async function optionsSheet(r, c) {
  // a society of majors alone takes its rounds from its organisers, so nobody else is offered it, nor takes a round out of it
  const gs = S.leagues().filter(g => !isMajors(g) || runsIt(g));
  const on = new Set(S.leaguesOfRound(r.id).map(g => g.id));
  const tile = Mo.kindOf(r.format);
  const v = await sheet({ title: "This round", body: `<form id="optf">
      ${Mo.PLAY_GROUPS.filter(g => g.kinds.length).map(g => `<p class="pickline">${esc(g.label)}</p><div class="card radios">${g.kinds.map(f =>
        `<label class="radiorow"><input type="radio" name="fmt" value="${f.key}" ${tile === f.key ? "checked" : ""}><span><b>${esc(f.label)}</b><small>${esc(f.blurb)}</small></span></label>`).join("")}</div>`).join("")}
      ${Object.entries(VARIANTS).map(([k, [head, rows]]) => `<div data-variant="${k}" ${tile === k ? "" : "hidden"}><p class="pickline">${head}</p><div class="card radios">${rows.map(([f, label, sub], i) =>
        `<label class="radiorow"><input type="radio" name="v-${k}" value="${f}" ${(tile === k ? r.format === f : !i) ? "checked" : ""}><span><b>${label}</b><small>${sub}</small></span></label>`).join("")}</div></div>`).join("")}
      <label>Name<input name="name" maxlength="80" value="${esc(r.name)}"></label>
      <div class="two"><label>Date<input name="date" type="date" value="${esc(r.date || "")}"></label>
      ${Mo.isMatchFormat(r.format) ? "" : `<label>Allowance<select name="allow">${[100, 95, 90, 85, 75].map(a => `<option value="${a}" ${Number(r.allowance) === a ? "selected" : ""}>${a}%</option>`).join("")}</select></label>`}</div>
      ${brandField("rbrand", r.brand || null)}
      ${gs.length && !r.leagueId ? `<p class="pickline">Counts for</p><div class="checks">${gs.map(g => `<label><input type="checkbox" name="lg" value="${g.id}" ${on.has(g.id) ? "checked" : ""}> ${esc(g.name)}</label>`).join("")}</div>` : ""}
    </form>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }],
    onOpen: el => {
      el.addEventListener("change", () => {
        window.__opt = new FormData(el.querySelector("#optf"));
        el.querySelectorAll("[data-variant]").forEach(d => { d.hidden = d.dataset.variant !== window.__opt.get("fmt"); });
      });
      window.__opt = new FormData(el.querySelector("#optf"));
    } });
  const f = window.__opt;
  window.__opt = null;
  if (v !== "ok" || !f) return;
  const kind = f.get("fmt") || tile;
  r.format = f.get(`v-${kind}`) || (kind === tile ? r.format : kind);
  r.name = String(f.get("name") || "").trim().slice(0, 80) || r.name;
  r.date = f.get("date") || r.date;
  if (f.get("allow") !== null) r.allowance = Number(f.get("allow")) || 100;
  if (f.get("rbrand") !== null) r.brand = f.get("rbrand") || null;
  S.state.settings.lastFormat = r.format;
  S.saveRound(r);
  if (gs.length && !r.leagueId) {
    const want = new Set(f.getAll("lg"));
    for (const g of gs) if (want.has(g.id) !== on.has(g.id)) S.setLeagueRound(g.id, r.id, want.has(g.id));
  }
  if (sidedMatch(r.format)) {
    const people = r.entries.filter(e => e.role !== "team");
    people.forEach((e, k) => { if (e.side !== "A" && e.side !== "B") S.setSide(r, e, k % 2 ? "B" : "A"); });
  }
}

// ---------------------------------------------------------------- adding people
const HI_RANGE = "Handicap index between +10 and 54, e.g. 18,4";
/** The index to seat someone off: a number, null to go on without one (the card plays them off 54), false when cancelled. */
async function askIndex(name) {
  const v = await promptSheet(`${firstName(name)}'s handicap index`, "For example 18,4 or +2.1. None yet? Leave it empty: they play off 54 on this card.",
    { placeholder: "18,4", inputmode: "decimal", label: "Add", check: t => Number.isNaN(typedHi(t)) ? HI_RANGE : null });
  return v === null ? false : typedHi(v);
}

/** The most a handicap index can be (WHS): what a card plays somebody off when nobody knows theirs. */
const NO_INDEX = 54;
/** A seat on the card, on the tee they last played that the course rates for them, and off 54 when no index is known: on the card only. */
export function seat(r, c, p, hi, accountId, theirs = false) {
  const tees = Object.keys(c.tees);
  const people = r.entries.filter(e => e.role !== "team");
  const all = S.cardStatsWho(r) === "all" || !people.length && !!S.state.settings.statsEveryone;
  const mine = !!accountId && accountId === S.myAccount(), a = mine ? A.account() : null;
  const gender = (a && a.gender) || p.gender || "m";
  // seated with no index first, so nothing writes 54 onto their golfer: it stays empty until they set one
  const e = S.addEntry(r, c.n, { name: p.name, hi: hi ?? (a ? a.hi : null) ?? null, tee: teeFor(c, gender, S.lastTee(p.id, r.course, tees) || r.defaultTee), gender, courseHandicap: null,
    accountId, golfer: theirs ? p : null, trackStats: all || (mine && S.keepsAny(S.myKeep())) });
  if (!hasHi(e)) { e.hi = NO_INDEX; S.saveEntry(r, e); }
  if (sidedMatch(r.format)) S.setSide(r, e, people.filter(x => x.side === "A").length <= people.filter(x => x.side === "B").length ? "A" : "B");
  return e;
}

/** A course handicap the server takes: a whole number from -25 to 90 (index.js RANGES). */
export const chOk = n => Number.isInteger(n) && n >= -25 && n <= 90;
const CH_RANGE = "A course handicap is a whole number from -25 to 90";

/** A new golfer in my book under a name another of mine has already: an id of its own, not the one the name gives. */
export function freshGolfer(name, hi, gender = "m") {
  const p = { id: `p${S.uid().replace(/-/g, "").slice(0, 16)}`, owner: S.myAccount(), linkedAccount: null, name, hi, gender,
    created: S.today(), hiUpdated: new Date().toISOString(), aliases: [], deleted: false };
  S.state.players.push(p);
  S.touch("players", p);
  S.save();
  return p;
}

export async function addSheet(r, c) {
  // nobody plays off a handicap in a match, so nobody is asked for one
  const match = Mo.isMatchFormat(r.format);
  const onCard = new Set(r.entries.map(e => e.contactId || e.playerId));
  const onCardAccounts = new Set(r.entries.map(e => e.accountId).filter(Boolean));
  const me = S.me();
  // friends first, whoever I played with last at the top
  const lastWith = new Map();
  for (const x of S.rounds()) for (const e of x.entries) if (e.accountId && (x.date || "") > (lastWith.get(e.accountId) || "")) lastWith.set(e.accountId, x.date || "");
  const friends = F.held().friends.filter(f => !onCardAccounts.has(f.id) && f.id !== S.myAccount())
    .sort((a, b) => (lastWith.get(b.id) || "").localeCompare(lastWith.get(a.id) || "") || a.name.localeCompare(b.name));
  const roster = S.players().filter(p => !onCard.has(p.id) && !(p.linkedAccount && onCardAccounts.has(p.linkedAccount)) && !friends.some(f => f.id === p.linkedAccount)).sort((a, b) => a.name.localeCompare(b.name));
  // the golfers my playing partners keep, from cards we shared: the same guest, not a second copy of them
  const covered = new Set([S.myAccount(), ...onCardAccounts, ...friends.map(f => f.id), ...roster.map(p => p.linkedAccount)].filter(Boolean));
  const theirs = !S.myAccount() ? [] : S.golfers().filter(g => g.owner && g.owner !== S.myAccount() && !onCard.has(g.id) && !(g.linkedAccount && covered.has(g.linkedAccount)))
    .filter((g, i, all) => !g.linkedAccount || all.findIndex(x => x.linkedAccount === g.linkedAccount) === i);
  const keeper = owner => { for (const x of S.rounds()) { const e = x.entries.find(y => y.accountId === owner); if (e) return firstName(e.name); } return null; };
  const twin = name => [...roster, ...theirs].filter(x => S.nameKey(x.name) === S.nameKey(name)).length > 1;
  const playedWith = [...roster.filter(p => !me || p.id !== me.id).map(p => ({ kind: "roster", p })), ...theirs.map(p => ({ kind: "golfer", p }))]
    .sort((a, b) => a.p.name.localeCompare(b.p.name));
  const pwSub = ({ kind, p }) => [hiSub(S.currentIndex(p)), kind === "golfer" && twin(p.name) && keeper(p.owner) ? `kept by ${keeper(p.owner)}` : ""].filter(Boolean).join(" · ");
  const hiSub = hi => hi !== null && hi !== undefined ? `index ${fmtIndex(Number(hi))}` : "no index yet";
  const line = (kind, id, name, sub, look = null) => `<button class="addrow" data-sheet="${kind}:${esc(id)}" data-q="${esc(name.toLowerCase())}">${avatar(name, "", look)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="plus">+</span></button>`;
  const v = await sheet({ title: "Add a player", body: `
    <input id="aq" class="search" placeholder="Search, or type a new name" autocomplete="off" maxlength="80">
    <div id="alist">
      ${me && !onCard.has(me.id) ? line("roster", me.id, me.name, "you", F.lookOf(S.myAccount())) : ""}
      ${friends.length ? `<p class="pickline">Friends</p>${friends.map(f => line("friend", f.id, f.name, hiSub(f.hi), f.look)).join("")}` : ""}
      ${playedWith.length ? `<p class="pickline">Played with</p>${playedWith.map(x => line(x.kind, x.p.id, x.p.name, pwSub(x), x.p.linkedAccount && F.lookOf(x.p.linkedAccount))).join("")}` : ""}
    </div>
    <button class="addrow new" id="anew" data-sheet="new:" hidden><span class="plus">+</span><span><b id="anewname"></b><small>add to the card</small></span></button>`,
    onOpen: el => {
      const q = el.querySelector("#aq");
      q.addEventListener("input", () => {
        const t = q.value.trim().toLowerCase();
        el.querySelectorAll("#alist .addrow").forEach(b => { b.hidden = !!t && !b.dataset.q.includes(t); });
        const nw = el.querySelector("#anew");
        nw.hidden = !t;
        el.querySelector("#anewname").textContent = q.value.trim();
        nw.dataset.sheet = `new:${q.value.trim()}`;
      });
      q.focus();
    } });
  if (!v) return;
  const [kind, ...rest] = v.split(":");
  const id = rest.join(":");
  // an index nobody knows is asked once; left empty they play off 54 on this card, and false is the sheet cancelled
  const indexFor = (hi, name) => hi !== null && hi !== undefined || match ? hi ?? null : askIndex(name);
  if (kind === "friend") {
    const f = F.friendById(id);
    if (!f) return;
    const hi = await indexFor(f.hi, f.name);
    if (hi === false) return;
    const p = S.upsertPlayer(f.name, hi, f.gender || "m");
    if (p.linkedAccount !== f.id) { p.linkedAccount = f.id; S.touch("players", p); S.save(); }
    seat(r, c, p, hi, f.id);
  } else if (kind === "roster") {
    const p = S.players().find(x => x.id === id);
    if (!p) return;
    const known = S.currentIndex(p), hi = await indexFor(known, p.name);
    if (hi === false) return;
    if (hi !== known && hi !== null && me && p.id === me.id && A.signedIn()) { try { await A.update({ hi }); } catch (e) { /* the seat still carries it */ } }
    seat(r, c, p, hi, p.linkedAccount || null);
  } else if (kind === "golfer") {
    const p = S.golfers().find(x => x.id === id);
    if (!p) return;
    const hi = await indexFor(S.currentIndex(p), p.name);
    if (hi === false) return;
    seat(r, c, p, hi, p.linkedAccount || null, true);
  } else if (kind === "new") {
    const name = id.trim().slice(0, 80);
    if (!name) return;
    const twin = r.entries.some(e => S.nameKey(e.name) === S.nameKey(name));
    if (twin && !await confirmSheet(`Another ${firstName(name)}?`, `Someone called ${name} is already on this card. Add a second one?`, { label: "Add" })) return;
    const hi = await indexFor(null, name);
    if (hi === false) return;
    // a second golfer of the same name is somebody else: a golfer of their own, never the one already seated
    if (twin) return seat(r, c, freshGolfer(name, hi), hi, null, true);
    const p = S.findPlayer(name) || S.upsertPlayer(name, hi, "m");
    seat(r, c, p, hi, p.linkedAccount || null);
  }
}

// ---------------------------------------------------------------- one player, the rare things
/** Why a fixture card's index, tee, start hole and rating cannot be changed here. */
const FIXED_WHY = "Indexes, tees, start holes and ratings are the society's: they are set on its site.";
/** Why they cannot on an event's card whoever runs it set them on. */
const GUEST_WHY = "Indexes, tees, start holes and ratings are set by whoever runs the event.";
/** `why` says why the seat's tee, start, rating and group are fixed here (none: they are not); `hiOff`, the index too. */
async function playerSheet(r, c, shown, why = null, hiOff = false) {
  const fixed = !!why;
  let e = shown;
  const tees = Object.keys(c.tees);
  const info = seatInfo(r, c, e);
  const ov = pchOf(r, e);
  // a fixture's groups and field are its flights: a golfer is taken off, or moved, on the society's site
  const showGroups = !fixed && (r.entries.length > 4 || r.entries.some(x => (x.group || 1) > 1));
  const v = await sheet({ title: e.name, lead: Mo.isMatchFormat(r.format) ? "Match play: no handicap" : info.error ? info.error : `Course handicap ${fmtHcp(info.ch)} · plays off ${fmtHcp(info.ph)}`, body: `<form id="psf">
      ${Mo.isMatchFormat(r.format) ? "" : `<div class="two"><label>Handicap index <span class="muted">(empty: none yet)</span><input name="hi" inputmode="decimal" value="${esc(hiShown(e))}" ${hiOff ? "disabled" : ""}></label>
        ${fixed ? "" : `<label>Course hcp <span class="muted">(club table)</span><input name="pch" inputmode="numeric" value="${ov ?? ""}" placeholder="worked out"></label>`}</div>`}
      ${c.unlisted ? "" : `<p class="pickline">Tee</p><div class="tees">${tees.map(t => `<label class="tee ${t === e.tee ? "on" : ""}" style="--c:${teeColor(t)}"><input type="radio" name="tee" value="${esc(t)}" ${t === e.tee ? "checked" : ""} ${fixed ? "disabled" : ""} hidden><i></i></label>`).join("")}</div>`}
      <div class="two"><label>Starts at<select name="from" ${fixed ? "disabled" : ""}>${c.par.map((_, k) => `<option value="${k + 1}" ${(e.fromHole || 1) === k + 1 ? "selected" : ""}>Hole ${c.first_hole + k}</option>`).join("")}</select></label>
        <label>Tees rated for<select name="gender" ${fixed ? "disabled" : ""}><option value="m" ${e.gender !== "f" ? "selected" : ""}>Men</option><option value="f" ${e.gender === "f" ? "selected" : ""}>Women</option></select></label></div>
      ${fixed ? `<p class="muted small">${esc(why)}</p>` : ""}
      ${showGroups ? `<label>Group<input name="grp" inputmode="numeric" maxlength="2" value="${e.group || 1}"></label>` : ""}
      <label class="switchrow"><input type="checkbox" name="track" ${e.trackStats ? "checked" : ""}> Keep putts, fairways and the rest for ${esc(firstName(e.name))}</label>
    </form>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(fixed ? [] : [{ label: `Take ${firstName(e.name)} off the card`, value: "remove", kind: "danger" }])],
    check: (v, el) => {
      if (v !== "ok") return null;
      const f = new FormData(el.querySelector("#psf")), raw = String(f.get("pch") || "").trim();
      if (f.get("hi") !== null && Number.isNaN(typedHi(f.get("hi")))) return `${HI_RANGE}; empty for none`;
      return f.get("pch") !== null && raw !== "" && raw !== String(ov ?? "") && !chOk(Number(raw)) ? CH_RANGE : null;
    },
    onOpen: el => {
      el.querySelectorAll(".tees input").forEach(i => i.addEventListener("change", () => el.querySelectorAll(".tees .tee").forEach(t => t.classList.toggle("on", t.querySelector("input").checked))));
      const keep = () => { window.__ps = new FormData(el.querySelector("#psf")); };
      el.addEventListener("change", keep); el.addEventListener("input", keep); keep();
    } });
  const f = window.__ps;
  window.__ps = null;
  e = r.entries.find(x => x.playerId === shown.playerId);   // looked up again: the card may have moved on while the sheet was open
  if (!e) return;
  if (v === "remove" && !fixed) {
    if (e.scores.every(s => s === null) || await confirmSheet(`Take ${e.name} off?`, "Their scores on this card go too.", { label: "Take off", danger: true })) {
      takeOff(r, c, e);
    }
    return;
  }
  if (v !== "ok" || !f) return;
  if (f.get("hi") !== null) setTypedHi(r, e, f.get("hi"));
  // a disabled field is not in the form: a fixture's tee, start hole and rating stay as the society set them
  if (!fixed) {
    if (f.get("tee")) e.tee = f.get("tee");
    e.fromHole = Number(f.get("from")) || 1;
    e.gender = f.get("gender") === "f" ? "f" : "m";
  }
  if (f.get("grp") !== null) e.group = Math.min(40, Math.max(1, Math.floor(Number(f.get("grp")) || 1)));   // the server takes groups 1..40
  e.trackStats = f.get("track") === "on";
  const raw = String(f.get("pch") || "").trim();
  // only a number typed here is written: a match sheet has no such box, and Done on a box left as it was must not wipe
  // the club table. A finished card keeps its own number on the seat and never writes the club table.
  if (!fixed && f.get("pch") !== null && raw !== String(ov ?? "")) {
    const n = raw === "" ? null : Number(raw);
    if (r.status === "done") e.courseHandicap = n;
    else { e.courseHandicap = null; S.setPch(e.contactId || e.playerId, r.course, e.tee, n); }
  }
  S.saveEntry(r, e);
  teamsChanged(r, c);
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
