// An event: rounds, each a date on a course, and flights in each round, every flight its own card scored its own
// way. A flight takes the field, or players from earlier flights (places, winners, losers), and may carry their
// scores on (flights.js). The page draws that plan as a flow, which is also where the organiser builds it; the
// boards are the flights nothing goes on from. Each flight's card stays an ordinary event card (#event/<card>).
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import * as Y from "../sync.js";
import * as Fl from "../flights.js";
import { page, bind, esc, go, ui, toast, plural, firstName, ordinal, fmtDate, shortDate, courseTitle, courseBy, sheet, formSheet, confirmSheet, shareLink, shareSheet, iconBtn, subtabs, avatar, parseHI, hiOk } from "../ui.js";
import { fmtIndex, snake, fillFromBottom, MAJOR_DECIDES, MAJOR_LEAD } from "../model.js";
import { runsIt, siteDraftWords } from "./league.js";
import { seatMe, askMyIndex, fillMySeat } from "./together.js";
import { seatOnEvent, askTeams, teamTable, hasBye, fixtureEvent, stillToDo } from "./event.js";
import { previewPage } from "./gate.js";
import { eventPlayoffs, playoffSheet } from "./playoff.js";
import { eventImages } from "../images.js";
import { accountsOn, reportWhat } from "./report.js";
import { leftLine, nameHtml, isMajors, marksMajors, siteOf } from "./formats.js";

const OPEN = { none: "Nobody: I fill every place", society: "Members of the society tap I'm in", link: "Anyone I send the link to" };
const OPEN_SHORT = { none: "you fill every place", society: "members tap I'm in", link: "anyone with the link" };
const SPLITS = { hcp: ["By handicap", "the lowest in the first division"], even: ["Evenly", "each division a spread of handicaps"], random: ["At random", ""] };

/** Whoever runs an event: its maker, or an organiser of its society. */
export const runsSeries = e => !!e && (!e.owner || e.owner === S.myAccount() || (!!e.leagueId && !!S.getLeague(e.leagueId) && runsIt(S.getLeague(e.leagueId))));
/** Whoever seats an event and keeps its field: not on a society site's major (its Worker does) nor on a day played before it was one. */
const runsField = e => runsSeries(e) && !fixtureEvent(e) && !S.playedEvent(e);
/** Whoever changes an event's stages: on a society site's major only the society's organisers, on a played day nobody. */
const plansSeries = e => fixtureEvent(e) ? !!e.plan && !!S.getLeague(e.leagueId) && runsIt(S.getLeague(e.leagueId)) : runsSeries(e) && !S.playedEvent(e);
const addDays = (d, n) => { const t = new Date(`${d}T12:00:00`); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
const courseName = slug => courseTitle(courseBy(slug) || { name: slug });
const played = r => !!r && r.entries.some(x => x.scores.some(v => v !== null));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// a society's site takes a major of 1 to 6 stages (its Worker's MOST_STAGES, society/stages.js)
const FIXTURE_STAGES = 6;
const newFlight = (rid, name) => ({ id: Fl.newId("f"), round: rid, name, format: "stableford", from: [{ field: true }], carry: [], pair: "seeded" });

// ---------------------------------------------------------------- the plan and its cards
const cardName = (e, P, f) => `${e.name}${P.rounds.length > 1 ? `, round ${Fl.roundIndex(P, f.round) + 1}` : ""}${Fl.flightsIn(P, f.round).length > 1 ? ` · ${f.name}` : ""}`;

/** The plan saved, and every flight's card made or brought into line with it: name, date, course, format, teams. */
export function savePlan(e, P) {
  // an older society fixture's event has no plan: its card follows the fixture's flights, and a plan would make it an event of its own
  if (fixtureEvent(e) && !e.plan && S.eventRounds(e.id).length) return;
  e.plan = P;
  S.saveEvent(e);
  // a site's major has its cards made and marked by the Worker once the plan is up; a played day's cards are as they were played
  if (P.fixture || S.playedEvent(e)) return;
  for (const f of P.flights) {
    const rd = P.rounds.find(x => x.id === f.round), c = rd && courseBy(rd.course);
    if (!c) continue;
    const tees = Object.keys(c.tees), tee = tees.includes("yellow") ? "yellow" : tees[0];
    let r = Fl.cardOf(e, f);
    if (!r) {
      r = S.createRound({ course: rd.course, name: cardName(e, P, f), date: rd.date, defaultTee: tee, allowance: 100, format: f.format, leagueId: e.leagueId });
      r.eventId = e.id;
      r.event = { times: [], teams: P.teams, flight: f.id };
      S.saveRound(r);
      if (e.leagueId) S.setLeagueRound(e.leagueId, r.id, true, majorMark(e, P, f));
      continue;
    }
    // a card somebody has scored on keeps its mark: its trophies and its Elo are the past
    const mark = majorMark(e, P, f), row = e.leagueId && !played(r) && S.leagueRoundRow(e.leagueId, r.id);
    if (row && mark !== undefined && Number(row.major || 0) !== mark) S.setLeagueRound(e.leagueId, r.id, true, mark);
    // a card with scores keeps the day and the format it was played on, as it keeps its course
    const want = { name: cardName(e, P, f), ...!played(r) && { date: rd.date, format: f.format } };
    let changed = Object.keys(want).some(k => r[k] !== want[k]);
    Object.assign(r, want);
    // a course changes only before anybody has a score on it; every seat goes on the new course's tee
    if (r.course !== rd.course && !played(r)) {
      r.course = rd.course; r.defaultTee = tee; changed = true;
      for (const x of r.entries) { x.tee = tee; S.saveEntry(r, x); }
    }
    if (!r.event || r.event.flight !== f.id || JSON.stringify(r.event.teams || []) !== JSON.stringify(P.teams)) { r.event = { times: [], ...(r.event || {}), teams: P.teams, flight: f.id }; changed = true; }
    if (changed) S.saveRound(r);
  }
}

/**
 * What a flight's card is in its society: on a major, a card that decides it or a stage leading on to one (a seeding or
 * qualifying round, which hands out no trophies); undefined off a major, so a mark an organiser set stays.
 */
function majorMark(e, P, f) {
  const g = e.leagueId && S.getLeague(e.leagueId);
  if (!g || !(P.major || isMajors(g))) return undefined;
  return Fl.deciding(P).some(x => x.id === f.id) ? MAJOR_DECIDES : MAJOR_LEAD;
}

/**
 * What a card of an event is on a major by the event's plan: the card that decides it, or a stage leading on to it.
 * Undefined when the event has no plan of its own (a day played before it was a major) or the card is in no flight.
 */
export function planMark(e, id) {
  if (!e || !e.plan || S.playedEvent(e)) return undefined;
  const P = Fl.planOf(e), f = P.flights.find(x => (Fl.cardOf(e, x) || {}).id === id);
  return f ? Fl.deciding(P).some(x => x.id === f.id) ? MAJOR_DECIDES : MAJOR_LEAD : undefined;
}

/** Flights gone from the plan, their cards with them, and every other flight's link to them. */
function dropFlights(e, P, ids) {
  if (!P.fixture) for (const f of P.flights.filter(x => ids.includes(x.id))) { const r = Fl.cardOf(e, f); if (r) S.deleteRound(r.id); }
  P.flights = P.flights.filter(x => !ids.includes(x.id));
  for (const f of P.flights) {
    f.from = f.from.filter(s => !ids.includes(s.flight));
    if (!f.from.length) f.from = [{ field: true }];
    f.carry = (f.carry || []).filter(id => !ids.includes(id));
  }
}

// ---------------------------------------------------------------- making one
// Dutch ordinals: 1ste, 2de ... 7de, 8ste, 9de ... 19de, 20ste and up
const dutchOrdinal = n => `${n}${n === 1 || n === 8 || n >= 20 ? "ste" : "de"}`;
/**
 * A society of majors' next edition, named as its last one was with the number one up ("1ste Apeliotes Invitational"
 * becomes "2de Apeliotes Invitational", "1e" becomes "2e"); with no such name, the society's name after the count.
 */
function nextEdition(g) {
  const rs = S.leagueRoundIds(g.id).filter(id => isMajors(g) || (S.leagueRoundRow(g.id, id) || {}).major).map(id => S.getRound(id)).filter(r => r && r.date);
  const n = new Set(rs.map(r => r.date)).size + 1;
  const last = rs.sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const m = last && /^(\d+)(ste|de|e|st|nd|rd|th)\s+(.+)$/i.exec(String(last.name || "").trim());
  if (!m) return `${ordinal(n)} ${g.name}`;
  const k = Number(m[1]) + 1, suffix = m[2].toLowerCase();
  return `${suffix === "e" ? `${k}e` : ["ste", "de"].includes(suffix) ? dutchOrdinal(k) : ordinal(k)} ${m[3]}`;
}

/**
 * The first question: what it is called, its first and last day, and for a society that keeps majors among its days,
 * whether it is one (`asMajor` ticks it, as the Majors tab asks). One day goes on to its course; a major, or an event of
 * more than one day, is set up from its days, its stages stacked on its page.
 */
export async function newSeries(leagueId = null, asMajor = false) {
  if (!A.signedIn()) { toast("Sign in to run an event"); return go("#home"); }
  const g = leagueId && S.getLeague(leagueId), major = !!g && isMajors(g), marks = !!g && marksMajors(g);
  const suggest = !g ? "" : major || asMajor ? nextEdition(g) : `${g.name} cup`;
  // the title and the lead follow the switch: a major is set up from its days, an event from its first course
  const site = siteOf(g);
  const words = on => on ? ["New major", `Its stages, the field and the tee times go on its page; the players score their own group on the day.${site ? ` ${siteDraftWords(site)}` : ""}`]
    : ["New event", "One day goes on to its course. With a last day, its stages are set on its page, each with its course."];
  const [title, lead] = words(major || asMajor);
  const [v, f] = await formSheet({ title, lead, body: `
    <label>Name<input name="name" maxlength="80" value="${esc(suggest)}" placeholder="e.g. Club weekend" required></label>
    <div class="two"><label>First day<input name="date" type="date" value="${S.today()}"></label>
      <label>Last day<input name="last" type="date" placeholder="the same day"></label></div>
    ${marks ? `<label class="switch"><span>A major<small>A Stableford and a gross trophy, a tie for either goes to extra holes, and it counts in the Majors table</small></span><input type="checkbox" name="major" ${asMajor ? "checked" : ""}></label>` : ""}`,
    actions: [{ label: "Next", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }],
    onOpen: el => { const sw = el.querySelector("input[name=major]");
      if (sw) sw.addEventListener("change", () => { const [t, l] = words(sw.checked); el.querySelector("h3").textContent = t; el.querySelector(".lead").textContent = l; }); } });
  // opened from a link to #newevent, the step is left the way it was come to
  if (v !== "ok" || !f) { if (location.hash.startsWith("#newevent")) history.back(); return; }
  const name = String(f.get("name") || "").trim() || suggest || "Event", date = f.get("date") || S.today();
  // a major, or an event of more than one day, is made from its days alone: its stages are stacked on its page, tee times and players come later
  const asOne = major || (marks && f.get("major") === "on");
  if (asOne || f.get("last") > date) return byDays(leagueId, name, date, f.get("last"), asOne);
  toCourses({ leagueId: leagueId || null, make: { name, date }, label: name });
}

/** The days from the first to the last (the first alone when the last is not after it), at most two weeks of them. */
function daysFrom(first, last) {
  const out = [{ date: first }];
  while (last && last > out[out.length - 1].date && out.length < Fl.PLAN_MOST.days) out.push({ date: addDays(out[out.length - 1].date, 1) });
  return out;
}

/**
 * A day already played, made a major: an event of its cards as they are, so its page shows the day's boards. The groups
 * that played one course on one day are one round, each group's card a flight beside the others (all of them deciding,
 * not stacked stages where only the last would). No card is changed: the plan names them by their ids.
 */
export function playedMajor(leagueId, name, cards) {
  const holes = r => { const n = holesOf(r.course); return Fl.HOLES.includes(n) ? { holes: n } : {}; };
  const e = S.newEventRecord({ name, leagueId }), rounds = [], flights = [];
  for (const r of [...cards].sort((a, b) => a.date.localeCompare(b.date))) {
    let rd = rounds.find(x => x.date === r.date && x.course === r.course);
    if (!rd) rounds.push(rd = { id: r.id, date: r.date, course: r.course, ...holes(r) });
    flights.push({ ...newFlight(rd.id, "Everyone"), id: r.id, format: Fl.FLIGHT_FORMATS[r.format] ? r.format : "stableford" });
  }
  for (const rd of rounds) { const fs = flights.filter(f => f.round === rd.id); if (fs.length > 1) fs.forEach((f, i) => { f.name = `Group ${i + 1}`; }); }
  e.plan = { days: [...new Set(cards.map(r => r.date))].sort().map(date => ({ date })), rounds, flights, teams: [], squads: {}, through: {}, major: true };
  S.saveEvent(e);
  return e;
}

/** An event set up from its days, a major or not: its stages are stacked on its Format tab. */
function byDays(leagueId, name, first, last, major) {
  const e = S.newEventRecord({ name, leagueId });
  savePlan(e, { days: daysFrom(first, last), rounds: [], flights: [], teams: [], squads: {}, through: {}, ...major && { major: true } });
  ui.seriesTab = { ...(ui.seriesTab || {}), [e.id]: "format" };
  go(`#series/${e.id}`);
}

function toCourses(ef) {
  ui.eventFor = ef;
  if (location.hash === "#new") dispatchEvent(new HashChangeEvent("hashchange")); else go("#new");
}

/** A course picked on Play's course screen for an event: its first round, a new round, or a round moved. */
export function seriesCourse(slug) {
  const ef = ui.eventFor;
  ui.eventFor = null;
  if (ef.make) {
    const e = S.newEventRecord({ name: ef.make.name, leagueId: ef.leagueId });
    const rid = Fl.newId("r");
    savePlan(e, { rounds: [{ id: rid, date: ef.make.date, course: slug }], flights: [newFlight(rid, "Everyone")], teams: [], squads: {}, through: {} });
    ui.seriesNew = e.id;
    return go(`#series/${e.id}`);
  }
  const e = S.getEvent(ef.eventId);
  if (!e) return go("#home");
  const P = Fl.planOf(e);
  if (ef.round) { const rd = P.rounds.find(x => x.id === ef.round); if (rd) Object.assign(rd, { course: slug }, rd.holes && { holes: holesOf(slug) || rd.holes }); }
  else addRound(P, slug);
  savePlan(e, P);
  go(`#series/${e.id}`);
}

// ---------------------------------------------------------------- a major's stages, stacked
const holesOf = slug => { const c = courseBy(slug); return c ? (c.par || []).length : 0; };
const nineOf = c => (c.nines || []).length === 1;
/** The nines at the club a course is at, for a stage of 9 holes to play any of. */
const clubNines = c => S.courses().filter(x => x.name === c.name && (x.where || {}).town === (c.where || {}).town && holesOf(x.slug) === 9);
/**
 * The course a new stage most likely plays, from the one before it: the same 18 again; the first nine of an 18; on the
 * same day after a nine, the club's next nine, as the club pairs them; after a nine, the club's own 18 with it in it, the
 * first the course list has. Null when there is no telling, and the organiser picks it.
 */
function nextCourse(prev, holes, sameDay) {
  const c = prev && courseBy(prev);
  if (!c) return null;
  const club = S.courses().filter(x => x.name === c.name);
  if (holes === 18) return holesOf(c.slug) === 18 ? c.slug : (club.find(x => (x.nines || []).length === 2 && x.nines.includes(c.slug)) || {}).slug || null;
  if (!nineOf(c)) return (c.nines || [])[0] || null;
  if (!sameDay) return c.slug;
  const pair = club.find(x => (x.nines || []).length === 2 && x.nines[0] === c.slug);
  return pair ? pair.nines[1] : c.slug;
}

/** The plan's stages as stacked blocks, or null when it has flights the stacker cannot show (the flow edits those). */
const stacked = P => Fl.stagesOf(P);
const keepOf = P => ({ teams: P.teams, squads: P.squads, through: P.through, ...P.at && { at: P.at }, ...P.major && { major: true }, ...P.fixture && { fixture: P.fixture } });

/**
 * A stage on top of the others, or (`at`) one of them changed: its day, how it is played, its holes, and, after the first,
 * what it takes from the stage before. How many go on and who meets whom show only when they apply (app.css,
 * .stagesheet). Once there is more than one stage, the major's overview heads the sheet, this stage in it as it is set
 * now, so the whole is seen before it is saved.
 */
const radio = (name, val, [b, sub], on, off = "") => `<label class="radiorow"><input type="radio" name="${name}" value="${val}" ${on ? "checked" : ""}${off}><span><b>${esc(b)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></label>`;
async function stageSheet(e, P, at = null) {
  const stages = stacked(P) || [], days = Fl.daysOf(P), i = at === null ? stages.length : at, was = stages[i] || null;
  const prev = stages[i - 1], next = stages[i + 1], prevF = prev && Fl.flightById(P, prev.flight);
  // a stage is on the day of the one before it or later, and not after the one it sends players on to
  const day = was ? was.date : prev ? prev.date : days[0].date, open = days.map((d, k) => ({ ...d, k })).filter(d => (!prev || d.date >= prev.date) && (!next || d.date <= next.date));
  const links = prevF ? Fl.linksAfter(prevF) : [];
  const fmt = was ? was.format : prev ? prev.format : "stableford", holes0 = (was && was.holes) || (prev && prev.holes) || 18, size0 = was && was.size !== undefined ? was.size : 4;
  const link0 = was ? (links.includes(was.link) ? was.link : "field") : links[1], card = was && Fl.cardOf(e, Fl.flightById(P, was.flight));
  const many = stages.length + (was ? 0 : 1) > 1;
  // a stage whose card has scores keeps its day, its format and its holes: the form shows them, greyed, and reads them as they were
  const locked = played(card), off = locked ? " disabled" : "";
  // the stages as they would be with this one as the form says
  const read = fd => {
    const holes = locked ? was.holes : Number(fd.get("holes")) || 18, date = locked ? was.date : open.some(d => d.date === fd.get("date")) ? fd.get("date") : day;
    // a stage changed keeps its course unless its holes or its day change; else it follows the stage before, as a new one does
    const course = was && was.holes === holes && was.date === date ? was.course : prev ? nextCourse(prev.course, holes, prev.date === date) : was ? nextCourse(was.course, holes, false) : null;
    const s = { ...was || {}, date, format: locked ? was.format : fd.get("fmt"), holes, link: fd.get("link") || "field", top: fd.get("top"), pair: fd.get("pair") || "seeded", size: Number(fd.get("size")), course };
    return was ? stages.map((x, k) => k === i ? s : x) : [...stages, s];
  };
  const lines = list => Fl.planLines(Fl.planFromStages(list, P.days || days, keepOf(P)), fieldOf(e, P)).map((x, k) => `<li${k === i ? ` class="this"` : ""}>${esc(x)}</li>`).join("");
  const drop = !!was && !played(card);
  const [v, fd] = await formSheet({ title: `Stage ${i + 1}`, lead: many ? "" : `${P.major ? "A major" : "An event"} of one round is this one stage.`, body: `<div class="stagesheet">
    ${many ? `<ol class="planlines">${lines(was ? stages : [...stages, { date: day, format: fmt, holes: holes0, link: link0 || "field", pair: "seeded", size: size0 }])}</ol>` : ""}
    ${locked ? `<p class="muted small">Its card has scores, so its day, how it is played and its holes stay as they are.</p>` : ""}
    ${open.length > 1 ? `<label>Day<select name="date"${off}>${open.map(d => `<option value="${d.date}" ${d.date === day ? "selected" : ""}>Day ${d.k + 1} · ${esc(fmtDate(d.date))}</option>`).join("")}</select></label>` : `<input type="hidden" name="date" value="${day}">`}
    <p class="pickline">How it is played</p><div class="card radios">${Fl.formatChoices(P, fmt).map(([k, t]) => radio("fmt", k, t, Fl.isChoice(P, k, fmt), off)).join("")}</div>
    <div class="insize"><p class="pickline">Players in a group</p><div class="segpick">${[[0, "Everyone"], [2, "2"], [3, "3"], [4, "4"]].map(([k, t]) => `<label><input type="radio" name="size" value="${k}" ${k === size0 ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></div>
    <p class="pickline">Holes</p><div class="segpick">${Fl.HOLES.map(h => `<label><input type="radio" name="holes" value="${h}" ${h === holes0 ? "checked" : ""}${off}><span>${h} holes</span></label>`).join("")}</div>
    <p class="finalwhy" hidden></p>
    ${links.length > 1 ? `<p class="pickline">Who plays it</p><div class="card radios">${links.map(k => radio("link", k, Fl.LINKS[k], k === link0)).join("")}</div>
      <label class="ontop">How many go on<input name="top" inputmode="numeric" placeholder="all of them" value="${esc(was && was.top ? String(was.top) : "")}"></label>
      <div class="pairs"><p class="pickline">In match play, who meets whom</p><div class="card radios">${Object.entries(Fl.PAIRINGS).map(([k, t]) => radio("pair", k, t, k === ((was && was.pair) || "seeded"))).join("")}</div></div>` : ""}
    </div>`,
    actions: [{ label: was ? "Done" : "Add the stage", value: "ok", kind: "primary" }, ...card ? [{ label: "Its tee sheet", value: "card" }] : [],
      ...drop ? [{ label: "Remove the stage", value: "drop", kind: "danger" }] : was ? [] : [{ label: "Cancel", value: "no" }]],
    // the overview follows the form as it is filled in
    // a knockout that decides it ends in one match of two, as the Worker refuses otherwise: the stages for its winners said, or Done held, as it is filled in
    onOpen: el => { const ol = el.querySelector(".planlines"), f = el.querySelector("#formsheet"), why = el.querySelector(".finalwhy"), done = el.querySelector("button[data-sheet=ok]");
      const check = () => { const list = read(new FormData(f)), F = finalPlan(e, P, list); if (ol) ol.innerHTML = lines([...list, ...F.more]);
        why.textContent = F.why; why.hidden = !F.why; why.className = `finalwhy ${F.block ? "banner warn" : "muted small"}`; done.disabled = F.block; };
      for (const k of ["change", "input"]) f.addEventListener(k, check);
      check(); } });
  if (v === "card") return card && go(`#event/${card.id}`);
  if (v === "drop") {
    if (!await confirmSheet(`Remove stage ${i + 1}?`, `${card ? "Its card goes with it. " : ""}${next ? "The stage after it takes from the one before instead." : ""}`.trim() || "It goes from the plan.", { label: "Remove", danger: true })) return;
    if (card && !P.fixture) S.deleteRound(card.id);
    return savePlan(e, Fl.planFromStages(stages.filter((x, k) => k !== i), P.days || days, keepOf(P)));
  }
  if (v !== "ok" || !fd) return;
  const list = read(fd), F = finalPlan(e, P, list);
  if (F.block) return toast(F.why, 6000);
  const Q = Fl.planFromStages([...list, ...F.more], P.days || days, keepOf(P));
  savePlan(e, Q);
  const rd = !Q.fixture && Q.rounds.find(x => !x.course);
  if (rd) toCourses({ eventId: e.id, round: rd.id, label: `${e.name} · stage ${Fl.roundIndex(Q, rd.id) + 1}` });
}

/** How many are in the field, for planning a knockout from it; null on a site's major (its field is its flights) or while nobody is in. */
const fieldOf = (e, P) => P.fixture ? null : playing(e.id).length || null;

/**
 * A knockout that decides it, planned down to one final of 2 (plan.js finalProblem): the stages for its winners still to
 * stack after the last (`more`), said in `why`; or why it can't end so, with `block` set.
 */
function finalPlan(e, P, list) {
  const field = fieldOf(e, P), w = Fl.finalProblem(list, field), last = list.at(-1), n = Fl.playersIn(list, field).at(-1);
  if (!w) return { why: "", more: [], block: false };
  if (n === null) return { why: `The last stage is match play, so it must come down to one match of 2 players: ${P.fixture ? "a stage before it sends a number on, the top 2 for one final" : "put the field in first, on the Field tab, so the knockout is planned down to its final, or let the top 2 go on"}.`, more: [], block: true };
  if (!(n > 2)) return { why: `${w}.`, more: [], block: true };
  const more = [];
  for (let k = n, at = last; k > 2; k = Math.ceil(k / 2)) more.push(at = { date: last.date, format: last.format, holes: last.holes, link: "winners", pair: last.pair, course: nextCourse(at.course, last.holes, true) });
  if (list.length + more.length > (P.fixture ? FIXTURE_STAGES : Fl.PLAN_MOST.rounds)) return { why: `${n} players take more knockout stages than a plan holds: let fewer go on.`, more: [], block: true };
  return { why: `${n} players reach this knockout: ${more.length === 1 ? "a final for its 2 winners goes" : `${more.length} more stages for the winners, down to a final of 2, go`} on after it.`, more, block: false };
}

/** A day of the event: when play starts that day, or the day taken out when nothing is played on it. */
async function daySheet(e, P, date) {
  // a site's major starts on its fixture's date: its first day stays
  const days = Fl.daysOf(P), k = Fl.dayIndex(P, date), d = days[k], used = P.rounds.some(rd => rd.date === date) || (!!P.fixture && k === 0);
  const [v, fd] = await formSheet({ title: `Day ${k + 1}`, lead: fmtDate(date), body: `<label>Play starts<input name="start" type="time" value="${esc(d.start || "")}"></label>
    <p class="muted small">When everyone is due at the course. Tee times go on each stage's tee sheet.</p>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(used || days.length < 2 ? [] : [{ label: "Take the day out", value: "drop", kind: "danger" }])] });
  if (v === "drop") { P.days = days.filter(x => x.date !== date); return savePlan(e, P); }
  if (v !== "ok" || !fd) return;
  const start = String(fd.get("start") || "");
  P.days = days.map(x => x.date === date ? { date, ...(/^\d{2}:\d{2}$/.test(start) && { start }) } : x);
  savePlan(e, P);
}

/** One more day after the last, while the event has fewer than two weeks of them; not on a site's major. */
function addDay(e, P) {
  const days = Fl.daysOf(P);
  // a site's major has the days its fixture was sent with, as many as the society's rules allow
  if (P.fixture) return;
  if (days.length >= Fl.PLAN_MOST.days) return toast("Two weeks is the most an event runs");
  P.days = [...days, { date: addDays(days[days.length - 1].date, 1) }];
  savePlan(e, P);
}

/** A round after the last: the day after it, one flight going on the way the last one went. */
function addRound(P, course) {
  const prev = P.rounds[P.rounds.length - 1], pf = Fl.flightsIn(P, prev.id);
  const rid = Fl.newId("r");
  P.rounds.push({ id: rid, date: addDays(prev.date, 1), course });
  const f = newFlight(rid, "Everyone");
  // one board running on: the same players, their scores carried; a match or a scramble adds nothing up to carry
  if (pf.length === 1 && Fl.basisOf(pf[0])) Object.assign(f, { name: pf[0].name, format: pf[0].format, carry: [pf[0].id],
    from: Fl.fromField(pf[0]) ? [{ field: true }] : [{ flight: pf[0].id, take: "places", a: 1, b: null }] });
  P.flights.push(f);
}

// ---------------------------------------------------------------- seating
/** The places that play: an erased account's place stays in the list, but takes no place and no seat on rounds to come. */
const playing = id => S.fieldOf(id).filter(s => !s.erased);
const onCard = (r, s) => r.entries.some(x => (s.account && x.accountId === s.account) || (s.golfer && (x.contactId || x.playerId) === s.golfer));

/**
 * What a place plays off: once an account holds it, the account's own index and gender (a friend's, or what the server
 * says of the field) win over anything typed; else a seat moved on from an earlier round keeps its own, else the golfer's
 * as I keep it. An index nobody knows stays null, shown as "no index", never a guess of 54. Offline, an account that is
 * not a friend goes on as typed, and the server puts its own index on the seat when it lands.
 */
function playsOff(s, known = {}, friends = F.held().friends) {
  const g = s.golfer && S.golfers().find(p => p.id === s.golfer);
  const a = s.account && (known[s.account] || friends.find(x => x.id === s.account));
  const hi = [a && a.hi, s.seat ? s.hi : null, g && S.currentIndex(g), s.hi].find(v => v !== null && v !== undefined && v !== "");
  return { hi: hi === undefined ? null : Number(hi), gender: (a && a.gender) || (s.seat && s.gender) || (g && g.gender) || s.gender || "m" };
}
/** A place's handicap, for splitting a field: no index goes in with the highest. */
const rankOf = (s, known, friends) => playsOff(s, known, friends).hi ?? 54;

/** The index and gender of every account holding a place, as the server has them; nothing when offline. */
export const fieldIndexes = async id => { try { return (await F.eventIndexes(id)).places || {}; } catch (err) { return {}; } };

/**
 * The golfer a place sits as: the one it names, else my contact for its account, linked when it is a friend's (as
 * adding a friend to a card does). Null leaves the seat to be found by name.
 */
function golferOf(s) {
  const g = s.golfer && S.golfers().find(p => p.id === s.golfer);
  if (g || !s.account) return g || null;
  const mine = S.players().find(p => p.linkedAccount === s.account);
  if (mine || !F.friendById(s.account)) return mine || null;
  const p = S.upsertPlayer(s.name, null, null);
  if (p.linkedAccount && p.linkedAccount !== s.account) return null;
  if (!p.linkedAccount) { p.linkedAccount = s.account; S.touch("players", p); S.save(); }
  return p;
}

/** A seat on a card for a golfer: an account in its own seat, a golfer as it is, under the name the place goes by. */
export function placeOn(r, c, s, known = {}) {
  if (onCard(r, s)) return null;
  if (s.account && s.account === S.myAccount()) return seatMe(r);
  const g = golferOf(s);
  const o = playsOff(s, known);
  const e = S.addEntry(r, c.n, { name: s.name, hi: o.hi, tee: Fl.teeFor(c, o.gender, s.seat && s.tee || r.defaultTee), gender: o.gender, courseHandicap: null,
    accountId: s.account || (g && g.linkedAccount) || null, golfer: g });
  // an account's place goes by the name they signed up with, not my contact's spelling
  if (s.account && s.name && e.name !== s.name) { e.name = s.name; S.saveEntry(r, e); }
  return e;
}

const piles = (xs, k) => Array.from({ length: k }, (_, i) => Math.floor(xs.length / k) + (i < xs.length % k ? 1 : 0))
  .reduce((out, n) => { const at = out.flat().length; out.push(xs.slice(at, at + n)); return out; }, []);

/**
 * The field onto a round's flights from the field. One such flight takes everyone; several share the field out
 * the way the organiser picks, the first time; anybody new later goes to whichever has fewest.
 */
function seatField(e, P, rid, split = "even", known = {}) {
  const fs = Fl.flightsIn(P, rid).filter(Fl.fromField), cards = fs.map(f => Fl.cardOf(e, f)).filter(Boolean);
  if (!cards.length) return { n: 0, alone: 0 };
  const friends = F.held().friends;
  const field = playing(e.id).map(s => ({ ...s, rank: rankOf(s, known, friends) })).filter(s => !cards.some(r => onCard(r, s)));
  const k = cards.length, fresh = cards.every(r => !r.entries.length);
  const order = split === "random" ? [...field].sort(() => Math.random() - 0.5) : [...field].sort((a, b) => a.rank - b.rank);
  const dealt = k === 1 ? [field] : !fresh ? null : split === "even" ? snake(field, k, s => s.rank) : piles(order, k);
  let n = 0, alone = 0;
  const teamed = new Map(cards.map(r => [r.id, r.entries.some(x => x.role === "team")]));
  field.forEach(s => {
    const r = dealt ? cards[dealt.findIndex(p => p.includes(s))] : [...cards].sort((a, b) => a.entries.length - b.entries.length)[0];
    const seat = placeOn(r, courseBy(r.course), s, known);
    if (!seat) return;
    seat.squad = P.squads[s.spot] || 0;
    if (seatOnEvent(r, courseBy(r.course), seat, teamed.get(r.id))) alone++;
    n++;
  });
  return { n, alone };
}

/**
 * Places not on the cards yet, each onto every round whose one flight from the field takes the whole field: adding
 * somebody to the event seats them. A round shared between divisions waits for its Put the field on, which asks how.
 */
function seatPlaces(e, P, known = {}) {
  return P.rounds.filter(rd => Fl.flightsIn(P, rd.id).filter(Fl.fromField).length === 1 && (Fl.cardOf(e, Fl.flightsIn(P, rd.id).find(Fl.fromField)) || {}).status !== "done")
    .reduce((n, rd) => n + seatField(e, P, rd.id, "even", known).n, 0);
}

/** Who's playing, then whoever is new seated on the rounds that take the whole field: the one way into an event's field. */
export async function addToField(e) {
  await fieldSheet(e);
  const ev = S.getEvent(e.id);
  if (ev && runsField(ev)) seatPlaces(ev, Fl.planOf(ev), await fieldIndexes(ev.id));
}

/**
 * Before the field goes on a round played on points or net strokes: golfers with no index are named, since its board
 * cannot rank them until they have one. True to seat them anyway.
 */
async function noIndexOk(e, P, rid, known) {
  if (!Fl.flightsIn(P, rid).some(f => Fl.fromField(f) && (Fl.basisOf(f) || f.format === "groupmatch"))) return true;
  const none = playing(e.id).filter(s => playsOff(s, known).hi === null);
  if (!none.length) return true;
  const names = none.map(s => s.name).join(", ");
  return confirmSheet(`${plural(none.length, "golfer has", "golfers have")} no index`, `${names}: the board leaves them out until they have one. Give an index by tapping the name on the tee sheet, or ask them to set it under Me.`, { label: "Put the field on anyway" });
}

/**
 * The players a flight gets from earlier flights, on its card in order: a match flight paired as the organiser chose,
 * match play in groups filled from the bottom (Rule M2.7), group 1 the first tee group; anything else in fours with the
 * leaders out last.
 */
function seatThrough(e, P, f, known = {}) {
  const r = Fl.cardOf(e, f), c = r && courseBy(r.course), E = Fl.entrants(e, f, P);
  if (!c || !E.ready) return 0;
  const seats = E.seeds.map(x => seatSent(r, c, x, known)).filter(Boolean);
  const put = (s, group, side) => { s.group = group; s.side = side; S.saveEntry(r, s); };
  // a bye has nobody to play: its card is in from the start, so the round does not wait on it
  if (Fl.isMatch(f)) Fl.pairUp(seats.length, f.pair || "seeded").forEach(([a, b], i) => { if (b === undefined) seats[a].signed = true; put(seats[a], i + 1, "A"); if (b !== undefined) put(seats[b], i + 1, "B"); });
  else if (f.format === "groupmatch" && f.size) fillFromBottom(seats, f.size).forEach((g, i) => g.forEach(s => put(s, i + 1, null)));
  else piles([...seats].reverse(), Math.ceil(seats.length / 4)).forEach((pile, i) => pile.forEach(s => put(s, i + 1, null)));
  // what the boards said when it was seated: Run it tells only of what changes after this
  Fl.noteSeen(e, P, f);
  savePlan(e, P);
  return seats.length;
}

/** A golfer sent on from an earlier flight, on a card as they were seated there. */
function seatSent(r, c, x, known) {
  const s = placeOn(r, c, { name: x.name, account: x.seat.accountId, golfer: x.seat.contactId, hi: x.seat.hi, gender: x.seat.gender, seat: true }, known) || r.entries.find(y => S.seatIdentity(y) === x.key);
  if (s) s.squad = x.seat.squad || 0;
  return s;
}

/**
 * The places a seated flight has nobody for, filled from its boards in order before its card starts: in a match, a
 * golfer left with nobody to play gets the newcomer (never a bye given at the draw); else the group with fewest, up to four.
 */
function seatRest(e, P, f, known = {}) {
  const r = Fl.cardOf(e, f), c = r && courseBy(r.course);
  if (!c) return 0;
  const seats = Fl.restOf(e, f, P).map(x => seatSent(r, c, x, known)).filter(Boolean);
  for (const s of seats) {
    const others = r.entries.filter(y => y !== s && y.role !== "team"), groups = [...new Set(others.map(S.groupOf))], mates = g => others.filter(y => S.groupOf(y) === g);
    const next = Math.max(0, ...groups) + 1;
    if (Fl.isMatch(f)) {
      const g = groups.find(k => mates(k).length === 1 && !mates(k)[0].signed);
      s.group = g || next; s.side = g ? (mates(g)[0].side === "B" ? "A" : "B") : "A";
    } else {
      const g = groups.filter(k => mates(k).length < 4).sort((a, b) => mates(a).length - mates(b).length)[0];
      s.group = g || next; s.side = null;
    }
    S.saveEntry(r, s);
  }
  if (!P.through[Fl.seenKey(f)]) { Fl.noteSeen(e, P, f); savePlan(e, P); }
  return seats.length;
}

/** What is ready to be seated now: a round's field, a flight's qualifiers. */
function toSeat(e, P) {
  const out = [];
  for (const rd of P.rounds) {
    const fs = Fl.flightsIn(P, rd.id), cards = fs.map(f => Fl.cardOf(e, f));
    if (cards.every(r => r && r.status === "done")) continue;
    const k = Fl.roundIndex(P, rd.id) + 1;
    if (fs.filter(Fl.fromField).length > 1 && playing(e.id).some(s => !cards.some(r => r && onCard(r, s))))
      out.push({ act: "seatfield", id: rd.id, title: `Put the field on ${P.days ? "stage" : "round"} ${k}`, sub: "shared between its divisions, ready to draw" });
    for (const f of fs.filter(x => !Fl.fromField(x))) {
      const r = Fl.cardOf(e, f);
      if (!r || r.entries.length) continue;
      const E = Fl.entrants(e, f, P);
      if (E.ready && E.seeds.length) out.push({ act: "seatflight", id: f.id, title: `Seat ${Fl.flightTitle(P, f)}`, sub: `${plural(E.seeds.length, "player")} through${Fl.isMatch(f) ? `, ${Fl.PAIRINGS[f.pair || "seeded"][0].toLowerCase()}` : ""}${Fl.noIndex(E.left)}` });
    }
  }
  // a seated flight a golfer went from (taken out, moved by hand): the board's next one fills the place; a tie on who waits on the pick
  const tied = new Set(Fl.cutTies(e, P).flatMap(t => t.players.map(x => x.key)));
  for (const m of Fl.gapsOf(e, P).filter(g => !g.players.some(x => tied.has(x.key)))) {
    const who = m.players.map(x => firstName(x.name)).join(", "), n = m.players.length;
    out.push(m.started ? { act: "place", id: (Fl.cardOf(e, m.flight) || {}).id, title: `${Fl.flightTitle(P, m.flight)} has ${n === 1 ? "a place" : `${n} places`} nobody fills`,
      sub: `${Fl.boardTitle(P, m.from)} gives ${n === 1 ? "it" : "them"} to ${who}: its card has started, so add ${n === 1 ? "them" : "whoever plays"} on its tee sheet` }
      : { act: "seatrest", id: m.flight.id, title: `Seat the rest of ${Fl.flightTitle(P, m.flight)}`, sub: `${plural(n, "player")} through: ${who}` });
  }
  return out;
}

/** Every group of a card has handed in or has a score on every hole: the day only waits on being closed. */
const finished = r => { const seats = r.entries.filter(x => x.role !== "member"); return seats.length > 0 && seats.every(x => x.signed || x.scores.every(v => v !== null)); };
/**
 * A card whose groups are all in, which a later flight takes places from: its board only sends them on once it is closed
 * (flights.js entrants), said as "Close Stage 1 to seat Stage 2". Null otherwise.
 */
function closeToSeat(e, P, f, r) {
  const next = P.flights.find(x => x.from.some(s => s.flight === f.id && s.take === "places") && !Fl.isSeated(e, x));
  return next && finished(r) ? `Close ${Fl.flightTitle(P, f)} to seat ${Fl.flightTitle(P, next)}` : null;
}

const flightOfCard = (e, P, r) => P.flights.find(f => (Fl.cardOf(e, f) || {}).id === r.id) || null;
/** My tee time on card `r`, from its tee sheet, or null. */
function myTee(r) {
  const seat = S.mySeat(r), c = courseBy(r.course), g = seat ? S.groupOf(seat) : 0;
  return seat && c ? (S.startSlots(r, c.n, g)[g - 1] || {}).t || null : null;
}

/** My next card in an event: one I have a seat on, or the one I can take a seat on myself. */
function myNext(e, P) {
  const at = r => { const f = flightOfCard(e, P, r); return f ? P.flights.indexOf(f) : -1; };
  const left = S.eventRounds(e.id).filter(r => r.status !== "done").sort((a, b) => at(a) - at(b));
  // the latest stage I am seated on: a stage's card stays open until it is marked done, after the next one is seated
  const mine = [...left].reverse().find(r => S.mySeat(r));
  if (mine) return { r: mine, seated: true };
  const first = left[0], open = first ? P.flights.filter(f => Fl.fromField(f) && f.round === (flightOfCard(e, P, first) || {}).round) : [];
  return open.length === 1 ? { r: Fl.cardOf(e, open[0]), seated: false }
    : { r: first || null, seated: false, wait: open.length > 1 ? "your division is set when the field is shared out" : `you're drawn after the ${P.days ? "stage" : "round"} before` };
}

// ---------------------------------------------------------------- the boards
const toPar = v => v === 0 ? "E" : v > 0 ? `+${v}` : `${v}`;
// match points as a card says them: 2½, ½
const mpText = v => `${Math.floor(v) || (v % 1 ? "" : "0")}${v % 1 ? "½" : ""}`;
function ranking(rows, net, sub, value = null) {
  if (!rows.length) return `<p class="muted">Nobody has a score yet.</p>`;
  return `<div class="ranking">${rows.map(x => `<div class="rankrow"><span class="pos">${x.tied ? "T" : ""}${x.place}</span>
    <span class="t"><b>${nameHtml(x)}</b><small>${esc(sub(x))}</small></span><span class="v num">${value ? value(x) : net ? toPar(x.net) : x.pts}</span></div>`).join("")}</div>`;
}
const matchRows = ms => ms.length ? `<div class="rows">${ms.map(m => `<div class="hrow"><span class="t"><b>${esc(m.sides.A.join(" & "))} <i class="vsmark">v</i> ${esc(m.sides.B.join(" & "))}</b>
  <span>${esc(m.result || m.status)}</span></span></div>`).join("")}</div>` : `<p class="muted">No matches drawn yet.</p>`;

/** A flight's board: its matches, or everybody on it with what they carried in, and who it cannot rank yet. */
function board(e, P, f, carry = true) {
  if (Fl.isMatch(f)) return matchRows(Fl.matchesOf(e, f));
  const carries = carry && Fl.carried(P, f).length > 0, left = Fl.leftOf(e, f, P, { carry });
  // whoever runs it can give an index on the tee sheet of the card that left them out
  const fix = left.length && runsField(e) ? ` <a class="linkish" href="#event/${esc(left[0].card)}">Set ${left.length === 1 ? "it" : "them"} on the tee sheet ›</a>` : "";
  // match play in groups (and a site Major's scramble) ranks on match points, as its card does, not on the points or net under them
  const gm = Fl.onMatchPts(P, f);
  return ranking(Fl.standing(e, f, P, { carry }).filter(x => x.holes), !gm && Fl.onNet(f), x => carries ? `${plural(x.rounds, "round")} · ${x.holes} holes` : `thru ${x.holes}${gm ? " · match pts" : ""}`, gm ? x => mpText(x.mp || 0) : null) + leftLine(left, fix);
}

// ---------------------------------------------------------------- the flow
// a site's major has a stage's card once its Worker makes it
const stateOf = (e, P, f) => Fl.flightState(e, f, P) || (P.fixture && !Fl.cardOf(e, f) ? "waiting for its card" : "");
function flightBox(e, P, f, stage = false) {
  const from = f.from.map(s => s.flight).filter(Boolean), carry = (f.carry || []).filter(id => !from.includes(id));
  let st = stateOf(e, P, f);
  const pairs = Fl.isMatch(f) && !Fl.fromField(f), k = Fl.roundIndex(P, f.round);
  const how = `${Fl.formatName(P, f.format)}${f.format === "groupmatch" ? f.size ? ` of ${f.size}` : ", as one group" : ""}${pairs ? ` · ${Fl.PAIRINGS[f.pair || "seeded"][0].toLowerCase()}` : ""}`;
  // a stage under the one before: who plays it as the stacker says it; the first stage is everyone, said by nothing
  const who = !stage ? `${cap(Fl.sourceText(P, f))}${Fl.carried(P, f).length ? ", scores added on" : ""}`
    : S.playedEvent(e) ? "" : Fl.fromField(f) ? (f.carry || []).length ? "Everyone, scores added on" : k ? "Everyone again" : "" : `${cap(Fl.sourceText(P, f))}${Fl.carried(P, f).length ? ", scores added on" : ""}`;
  const named = !stage || f.name !== "Everyone";
  // a stage waiting on the one before says so already in who plays it
  if (stage && /^after /.test(st)) st = "";
  return `<button class="flight" data-act="flight" data-flight="${esc(f.id)}" data-from="${esc(from.join(" "))}" data-carry="${esc(carry.join(" "))}">
    <b>${esc(named ? f.name : how)}</b>${named ? `<span>${esc(how)}</span>` : ""}
    ${who ? `<small>${esc(who)}</small>` : ""}${st ? `<small class="state">${esc(st)}</small>` : ""}</button>`;
}

/** The plan as it runs, round under round, a line from each flight to the ones it sends players on to. */
function flow(e, P, edit) {
  // only a plan set up by its days (a major) is stacked as stages; an event made from a course adds rounds
  // a major's stages are stacked whole: splitting one into flights is for events built from a course, and groups are a format
  const days = Fl.daysOf(P), many = days.length > 1, stages = !!P.days && stacked(P);
  // under its days, a stage says its day and course (whose name says its holes); a round says its date
  const where = rd => [P.days ? many ? `Day ${Fl.dayIndex(P, rd.date) + 1}` : "" : fmtDate(rd.date), rd.course ? courseName(rd.course) : `course to pick · ${rd.holes || 18} holes`].filter(Boolean).join(" · ");
  // a major set up as stages: its days, each when play starts, then its stages stacked, and one button for the next
  const dayRows = P.days ? `<div class="rows">${days.map((d, i) => `<${edit ? `button data-act="day" data-date="${esc(d.date)}"` : "div"} class="hrow"><span class="t"><b>${many ? `Day ${i + 1} · ` : ""}${esc(fmtDate(d.date))}</b><span>${esc(d.start ? `play starts ${d.start}` : edit ? "set when play starts" : "")}</span></span>${edit ? `<span class="chev">›</span>` : ""}</${edit ? "button" : "div"}>`).join("")}</div>
    ${edit && !P.fixture ? `<div class="btnrow"><button class="btn small" data-act="addday">Add a day</button></div>` : ""}` : "";
  return `${dayRows}${P.rounds.length ? `<div class="flow">${P.rounds.map((rd, k) => `<section class="flowround">
      <div class="flowtop"><${edit ? `button data-act="round" data-round="${esc(rd.id)}"` : "div"} class="flowhead"><b>${P.days ? "Stage" : "Round"} ${k + 1}</b><span>${esc(where(rd))}</span></${edit ? "button" : "div"}>
        ${edit && !P.fixture && !stages ? `<button class="btn small flowadd" data-act="addflight" data-round="${esc(rd.id)}">Add a division</button>` : ""}</div>
      <div class="flowrow">${Fl.flightsIn(P, rd.id).map(f => flightBox(e, P, f, !!stages)).join("")}</div></section>`).join("")}
    <svg class="flowlines" aria-hidden="true"></svg></div>` : `<p class="muted">No stages yet.</p>`}
    ${edit && stages && stages.length ? finalWarn(e, P, stages) : ""}
    ${edit ? stages ? P.fixture && P.rounds.length >= FIXTURE_STAGES ? "" : `<button class="btn wide${P.rounds.length ? "" : " primary"}" data-act="addstage">Add a stage</button>` : `<button class="btn wide" data-act="addround">Add a round</button>` : ""}`;
}

/** A knockout planned before the field changed size no longer ends in one final: said where its stages are. */
function finalWarn(e, P, stages) {
  const F = finalPlan(e, P, stages);
  return F.why ? `<p class="banner warn">${esc(F.block ? F.why : "The knockout no longer comes down to one final of 2: open its last stage and tap Done to add the stages for its winners.")}</p>` : "";
}

// the lines are drawn once the boxes have their places, and again whenever the flow changes size
let watching = null;
function watchFlow() {
  if (!watching) watching = new ResizeObserver(drawFlow);
  watching.disconnect();
  const root = document.querySelector(".flow");
  if (root) watching.observe(root);
}

/**
 * Solid where players go on, dashed where only their scores do. A line bends in the gap above the round it goes
 * to, passes behind that round's heading, and drops straight into its box.
 */
function drawFlow() {
  const root = document.querySelector(".flow"), svg = root && root.querySelector(".flowlines");
  if (!svg) return;
  const box = root.getBoundingClientRect(), rect = id => { const el = root.querySelector(`.flight[data-flight="${CSS.escape(id)}"]`); return el && el.getBoundingClientRect(); };
  const n = v => v.toFixed(1), paths = [];
  for (const el of root.querySelectorAll(".flight[data-flight]")) {
    const t = el.getBoundingClientRect(), head = el.closest(".flowround").querySelector(".flowtop").getBoundingClientRect();
    for (const [key, cls] of [["from", ""], ["carry", "carry"]]) for (const id of (el.dataset[key] || "").split(" ").filter(Boolean)) {
      const s = rect(id);
      if (!s) continue;
      const x0 = s.left + s.width / 2 - box.left, y0 = s.bottom - box.top, x1 = t.left + t.width / 2 - box.left, y1 = t.top - box.top;
      const ya = head.top - box.top - 6, yb = head.bottom - box.top + 6, m = (ya - y0) / 2;
      paths.push(`<path class="${cls}" d="M${n(x0)} ${n(y0)} C${n(x0)} ${n(y0 + m)} ${n(x1)} ${n(ya - m)} ${n(x1)} ${n(ya)} M${n(x1)} ${n(yb)} L${n(x1)} ${n(y1)}"/>`);
    }
  }
  svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
  svg.innerHTML = paths.join("");
}

// ---------------------------------------------------------------- the organiser's sheets
/** A flight, on screen a division: its name, how it is played, who plays in it, what carries on, and for a match who meets whom. */
async function flightSheet(e, P, f, rid) {
  const fresh = !f;
  f = f ? { ...f } : { ...newFlight(rid, `Division ${Fl.flightsIn(P, rid).length + 1}`) };
  const k = Fl.roundIndex(P, f.round), earlier = P.flights.filter(x => Fl.roundIndex(P, x.round) < k && Fl.sends(x));
  const src = id => f.from.find(s => s.flight === id) || {}, field = Fl.fromField(f);
  const opt = (val, label, on) => `<option value="${val}" ${on ? "selected" : ""}>${label}</option>`;
  const radio = (name, val, [b, sub], on) => `<label class="radiorow"><input type="radio" name="${name}" value="${val}" ${on ? "checked" : ""}><span><b>${esc(b)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></label>`;
  const sources = earlier.map(x => Fl.isMatch(x)
    ? `<label>${esc(Fl.flightTitle(P, x))}<select name="take_${x.id}">${opt("", "Nobody", !src(x.id).take)}${opt("winners", "Its winners", src(x.id).take === "winners")}${opt("losers", "Its losers", src(x.id).take === "losers")}</select></label>`
    : `<p class="pickline">${esc(Fl.flightTitle(P, x))}</p><div class="three">
        <label>Sends on<select name="take_${x.id}">${opt("", "Nobody", !src(x.id).take)}${opt("places", "Places", src(x.id).take === "places")}</select></label>
        <label>From place<input name="a_${x.id}" inputmode="numeric" value="${src(x.id).a || 1}"></label>
        <label>To place<input name="b_${x.id}" inputmode="numeric" value="${src(x.id).b || ""}" placeholder="last"></label></div>`).join("");
  const carriable = earlier.filter(x => Fl.basisOf(x));
  const [v, fd] = await formSheet({ title: fresh ? "New division" : f.name, body: `
    <label>Name<input name="name" maxlength="80" value="${esc(f.name)}"></label>
    <p class="pickline">How it is played</p><div class="card radios">${Fl.formatChoices(P, f.format).map(([key, t]) => radio("fmt", key, t, Fl.isChoice(P, key, f.format))).join("")}</div>
    ${earlier.length ? `<p class="pickline">Who plays</p><div class="card radios">${radio("who", "field", ["The field", "everyone in the event, or a share of it"], field)}${radio("who", "flights", ["From earlier rounds", "what each sends on, below"], !field)}</div>
      ${sources}
      ${carriable.length ? `<p class="pickline">Add on their scores from</p><div class="fmtlist">${carriable.map(x => `<label><input type="checkbox" name="carry" value="${esc(x.id)}" ${(f.carry || []).includes(x.id) ? "checked" : ""}> <span><b>${esc(Fl.flightTitle(P, x))}</b><small>${esc(Fl.formatName(P, x.format))}</small></span></label>`).join("")}</div>` : ""}
      <p class="pickline">In match play, who meets whom</p><div class="card radios">${Object.entries(Fl.PAIRINGS).map(([key, t]) => radio("pair", key, t, (f.pair || "seeded") === key)).join("")}</div>` : ""}`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(fresh ? [] : [{ label: "Its tee sheet", value: "card" }]),
      ...(!fresh && Fl.flightsIn(P, f.round).length > 1 ? [{ label: "Remove the division", value: "drop", kind: "danger" }] : [])] });
  if (v === "card") { const r = Fl.cardOf(e, f); return r && go(`#event/${r.id}`); }
  if (v === "drop") {
    if (played(Fl.cardOf(e, f))) return toast("Its card has scores on it");
    if (!await confirmSheet(`Remove ${f.name}?`, "Its card goes with it, and anything that took players from it takes the field instead.", { label: "Remove", danger: true })) return;
    dropFlights(e, P, [f.id]);
    return savePlan(e, P);
  }
  if (v !== "ok" || !fd) return;
  const num = x => Math.min(999, Math.max(0, Math.floor(Number(x) || 0)));
  f.name = String(fd.get("name") || "").trim() || f.name;
  f.format = Fl.FLIGHT_FORMATS[fd.get("fmt")] ? fd.get("fmt") : f.format;
  f.pair = Fl.PAIRINGS[fd.get("pair")] ? fd.get("pair") : f.pair || "seeded";
  // only like adds on to like: a match or a scramble carries nothing
  f.carry = Fl.basisOf(f) ? fd.getAll("carry").filter(id => { const x = Fl.flightById(P, id); return x && Fl.basisOf(x) === Fl.basisOf(f); }) : [];
  if (fd.get("who") === "flights") {
    const from = earlier.map(x => { const t = fd.get(`take_${x.id}`); if (!t) return null;
      if (t !== "places") return { flight: x.id, take: t };
      const a = num(fd.get(`a_${x.id}`)) || 1, b = num(fd.get(`b_${x.id}`)) || null;
      return { flight: x.id, take: t, a, b: b && Math.max(a, b) }; }).filter(Boolean);
    if (from.length) f.from = from; else { f.from = [{ field: true }]; toast("Nothing earlier sends anybody on: it takes the field", 4000); }
  } else f.from = [{ field: true }];
  if (fresh) P.flights.push(f); else Object.assign(Fl.flightById(P, f.id), f);
  savePlan(e, P);
}

/** A round: its date, its course, or taking it out. */
async function roundSheet(e, P, rd) {
  const k = Fl.roundIndex(P, rd.id) + 1, fs = Fl.flightsIn(P, rd.id), busy = fs.some(f => played(Fl.cardOf(e, f))), w = P.days ? "stage" : "round";
  // a card with scores keeps its date; a site's major plays on its days, and its first stays on the fixture's date
  const days = Fl.daysOf(P), pick = P.fixture && !busy && days.length > 1;
  const date = busy ? `<label>Date<input name="date" type="date" value="${esc(rd.date)}" disabled></label><p class="muted small">Its card has scores, so its date stays.</p>`
    : pick ? `<label>Day<select name="date">${days.map((d, i) => `<option value="${d.date}" ${d.date === rd.date ? "selected" : ""}>Day ${i + 1} · ${esc(fmtDate(d.date))}</option>`).join("")}</select></label>`
    : P.fixture ? `<input type="hidden" name="date" value="${esc(rd.date)}">` : `<label>Date<input name="date" type="date" value="${esc(rd.date)}"></label>`;
  // a stage of 9 holes plays any of its club's nines; a site's major's 18 is the site's to change
  const c = courseBy(rd.course), nines = !busy && P.days && c && holesOf(c.slug) === 9 ? clubNines(c) : [];
  const ninePick = nines.length > 1 ? `<p class="pickline">Which nine</p><div class="card radios">${nines.map(x => radio("nine", esc(x.slug), [String(x.loop || x.slug).replace(/,?\s*9 holes$/i, ""), `par ${(x.par || []).reduce((a, b) => a + b, 0)}`], x.slug === rd.course)).join("")}</div>` : "";
  const [v, fd] = await formSheet({ title: `${cap(w)} ${k}`, lead: courseName(rd.course), body: date + ninePick,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(busy || P.fixture ? [] : [{ label: "Change the course", value: "course" }]),
      ...(busy || P.rounds.length < 2 ? [] : [{ label: `Remove the ${w}`, value: "drop", kind: "danger" }])] });
  if (v === "course") return toCourses({ eventId: e.id, round: rd.id, label: `${e.name} · ${w} ${k}` });
  if (v === "drop") {
    if (!await confirmSheet(`Remove ${w} ${k}?`, `Its ${P.days ? "card goes" : "divisions and their cards go"} with it.`, { label: "Remove", danger: true })) return;
    dropFlights(e, P, fs.map(f => f.id));
    P.rounds = P.rounds.filter(x => x.id !== rd.id);
    return savePlan(e, P);
  }
  if (v !== "ok" || !fd) return;
  if (busy) return;
  const was = rd.date, order = [...P.rounds], sound = !Fl.planProblem(P);
  if (nines.some(x => x.slug === fd.get("nine"))) rd.course = fd.get("nine");
  rd.date = P.fixture && !days.some(d => d.date === fd.get("date")) ? rd.date : fd.get("date") || rd.date;
  P.rounds.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // a round never goes before one it takes players or scores from, nor after one that takes from it
  if (sound && Fl.planProblem(P)) { rd.date = was; P.rounds.splice(0, P.rounds.length, ...order); return toast("That date puts it before a round it takes players or scores from, or after one that takes from it", 4500); }
  savePlan(e, P);
}

// a place in the field goes by its spot, anybody else by who they are
const squadKey = (spots, x) => { const s = spots.find(y => onCard({ entries: [x] }, y)); return s ? s.spot : S.seatIdentity(x); };

/** One golfer to another team, by hand on a tee sheet: for the whole event, on every card still to finish. */
export function moveTeam(e, x, sq) {
  const P = Fl.planOf(e), spots = S.fieldOf(e.id), key = squadKey(spots, x);
  P.squads = { ...P.squads, [key]: sq };
  savePlan(e, P);
  for (const r of S.eventRounds(e.id).filter(c => c.status !== "done")) {
    for (const y of r.entries.filter(z => z.role !== "team" && squadKey(spots, z) === key && z.squad !== sq)) { y.squad = sq; S.saveEntry(r, y); }
    teamsFollow(r);
  }
}

/** A scramble team's seat plays for the team its members are on, once they all are on one. */
function teamsFollow(r) {
  for (const t of r.entries.filter(x => x.role === "team")) {
    const sqs = new Set(r.entries.filter(m => (t.members || []).includes(m.playerId)).map(m => m.squad || 0));
    const [sq] = sqs;
    if (sqs.size === 1 && (t.squad || 0) !== sq) { t.squad = sq; S.saveEntry(r, t); }
  }
}

/** Teams across the event: every match in every flight scores for them. The field and anybody seated outside it are dealt together. */
export async function eventTeamsSheet(e) {
  const P = Fl.planOf(e), [v, teams] = await askTeams(P.teams);
  if (!v) return;
  const spots = S.fieldOf(e.id), friends = F.held().friends, old = P.squads || {};
  const cards = S.eventRounds(e.id).filter(x => x.status !== "done");
  const keyOf = x => squadKey(spots, x);
  const people = new Map(spots.map(s => [s.spot, rankOf(s, {}, friends)]));
  for (const r of cards) for (const x of r.entries.filter(y => y.role !== "team")) if (!people.has(keyOf(x))) people.set(keyOf(x), Number(x.hi) || 0);
  // dealt down the handicaps, so no team is stacked
  const dealt = teams.length ? snake([...people.keys()], teams.length, k => people.get(k)) : [];
  P.teams = teams;
  P.squads = {};
  dealt.forEach((pile, i) => pile.forEach(k => { P.squads[k] = v === "split" || !old[k] || old[k] > teams.length ? i + 1 : old[k]; }));
  savePlan(e, P);
  for (const r of cards) for (const x of r.entries.filter(y => y.role !== "team")) {
    const sq = P.squads[keyOf(x)] || 0;
    if (x.squad !== sq) { x.squad = sq; S.saveEntry(r, x); }
  }
  cards.forEach(teamsFollow);
}

/** A match that was halved: whoever won the play-off goes on, or in a match nothing goes on from (the final), wins it. */
async function throughSheet(e, P, f, h) {
  const names = k => h.match.sides[k].join(" & ");
  const v = await sheet({ title: halvedAsk(P, f), lead: `${names("A")} and ${names("B")} halved in ${Fl.flightTitle(P, f)}.`,
    actions: [{ label: names("A"), value: "A", kind: "primary" }, { label: names("B"), value: "B" }, { label: "Cancel", value: "no" }] });
  if (v !== "A" && v !== "B") return;
  Fl.setThrough(P, `${f.id}:${h.group}`, v);
  savePlan(e, P);
}

const halvedAsk = (P, f) => Fl.finals(P).includes(f) ? "Who won the play-off?" : "Who went through?";

/**
 * Golfers level where a cut falls: the organiser ticks who went through, the last round's countback ticked to start
 * with, and said to be that; when that card cannot part them either, nobody is ticked until somebody says. A run that
 * two cuts fall inside asks where each of them goes, so the whole run is put in order.
 */
async function cutSheet(e, P, t, err = "", kept = null) {
  if (t.parts.length > 2) return partsSheet(e, P, t);
  const many = t.into === "above" ? t.above : t.players.length - t.above, order = t.picked ? t.players : t.byCard;
  const on = new Set(kept || (!t.picked && !t.split ? [] : (t.into === "above" ? order.slice(0, t.above) : order.slice(t.above)).map(x => x.key)));
  const why = t.picked ? "Ticked: as you said before." : t.split ? "Ticked: who goes through on countback over the last round's card."
    : "The last round's card is level too, so countback cannot part them: tick who went through.";
  const [v, fd] = await formSheet({ title: "Who went through?",
    lead: `${t.players.map(x => x.name).join(", ")} are level in ${Fl.boardTitle(P, t.from)}, and ${many === 1 ? "one goes" : `${many} go`} on to ${Fl.flightTitle(P, t.to)}. ${why}`,
    body: `${err ? `<div class="banner warn">${esc(err)}</div>` : ""}<div class="fmtlist">${t.byCard.map(x => `<label><input type="checkbox" name="pick" value="${esc(x.key)}" ${on.has(x.key) ? "checked" : ""}> <span><b>${esc(x.name)}</b><small>${esc(cutScore(t, x))}</small></span></label>`).join("")}</div>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  if (v !== "ok" || !fd) return;
  const ticked = fd.getAll("pick");
  if (ticked.length !== many) return cutSheet(e, P, t, `Tick ${many === 1 ? "one" : many}: ${many === 1 ? "that is who goes" : "that is how many go"} on to ${Fl.flightTitle(P, t.to)}. Nothing is saved until you do.`, ticked);
  if (t.picked && settled(e, t)) return toast(`Where they go on to has been seated since: the pick stands`, 4500);
  const yes = t.byCard.filter(x => ticked.includes(x.key)), no = t.byCard.filter(x => !ticked.includes(x.key));
  Fl.setThrough(P, t.key, (t.into === "above" ? [...yes, ...no] : [...no, ...yes]).map(x => x.key));
  savePlan(e, P);
}
/** A flight a place of the run goes to has been seated, from a pick made before: what it took stays as it was. */
const settled = (e, t) => t.across.some(f => Fl.isSeated(e, f));
const cutScore = (t, x) => Fl.onNet(t.from) ? `${toPar(x.net)} net` : `${x.pts} pts`;
const partName = (P, p) => p.to.length ? `on to ${p.to.map(f => Fl.flightTitle(P, f)).join(" and ")}` : "out";

/** A level run two cuts or more fall inside: where each golfer goes, as many to each as it has places; the run's order follows. */
async function partsSheet(e, P, t, err = "", kept = null) {
  // where each was put before, or by the countback; a card that cannot part them puts nobody anywhere
  const order = t.picked ? t.players : t.split ? t.byCard : null, at = {};
  if (kept) for (const [k, v] of kept) { if (v !== "" && v !== null) at[k] = Number(v); }
  else if (order) { let i = 0; t.parts.forEach((p, k) => { for (let j = 0; j < p.n; j++) at[order[i++].key] = k; }); }
  const why = t.picked ? "As you said before." : t.split ? "Set by countback over the last round's card." : "The last round's card is level too, so countback cannot part them: say where each goes.";
  const [v, fd] = await formSheet({ title: "Who went through?",
    lead: `${t.players.map(x => x.name).join(", ")} are level in ${Fl.boardTitle(P, t.from)}: ${t.parts.map(p => `${p.n} ${partName(P, p)}`).join(", ")}. ${why}`,
    body: (err ? `<div class="banner warn">${esc(err)}</div>` : "") + t.byCard.map(x => `<label>${esc(x.name)} <span class="muted">${esc(cutScore(t, x))}</span><select name="to:${esc(x.key)}">
      <option value="" ${at[x.key] === undefined ? "selected" : ""}>–</option>${t.parts.map((p, k) => `<option value="${k}" ${at[x.key] === k ? "selected" : ""}>${esc(cap(partName(P, p)))}</option>`).join("")}</select></label>`).join(""),
    actions: [{ label: "Done", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  if (v !== "ok" || !fd) return;
  const to = new Map(t.byCard.map(x => [x.key, fd.get(`to:${x.key}`)]));
  const into = t.parts.map((p, k) => t.byCard.filter(x => to.get(x.key) === String(k)));
  // every part with a wrong count is named, so one Done is enough once they are put right
  const off = t.parts.filter((p, k) => into[k].length !== p.n);
  if (off.length) return partsSheet(e, P, t, `${cap(off.map(p => `${p.n === 1 ? "one goes" : `${p.n} go`} ${partName(P, p)}`).join(", "))}: say where each of them goes. Nothing is saved until you do.`, to);
  if (t.picked && settled(e, t)) return toast(`Where they go on to has been seated since: the pick stands`, 4500);
  Fl.setThrough(P, t.key, into.flat().map(x => x.key));
  savePlan(e, P);
}

/** What moved since a flight was seated, in a line: who it holds that the board, or their match, no longer sends there. */
function movedWhy(m, on = "it", then = ": move anybody by hand on its tee sheet, or keep it as it is") {
  const who = m.players.map(x => firstName(x.name)).join(", "), one = m.players.length === 1;
  return m.turned ? `${who} ${m.turned} the match that put ${one ? "them" : "them all"} on ${on}${then}` : `${who} kept ${one ? "a place" : "places"} on ${on} the board no longer gives${then}`;
}

/** A flight that kept who it took after its boards changed: to its tee sheet to move somebody, or kept as it is. True when it went to the tee sheet. */
async function movedSheet(e, P, m) {
  const v = await sheet({ title: `${Fl.boardTitle(P, m.from)} has changed`, lead: `${movedWhy(m, Fl.flightTitle(P, m.to), ".")} Keeping it as it is takes this off Run it until the board changes again.`,
    actions: [{ label: "Open its tee sheet", value: "sheet", kind: "primary" }, { label: "Keep it as it is", value: "keep" }, { label: "Cancel", value: "no" }] });
  if (v === "sheet") { const r = Fl.cardOf(e, m.to); if (r) go(`#event/${r.id}`); return !!r; }
  if (v === "keep") { Fl.noteSeen(e, P, m.to); savePlan(e, P); }
  return false;
}

/** Several flights from the field in one round: how the field is shared between them, the first time. */
async function splitSheet(e, P, rid) {
  const fs = Fl.flightsIn(P, rid).filter(Fl.fromField);
  if (fs.length < 2 || fs.some(f => (Fl.cardOf(e, f) || { entries: [] }).entries.length)) return "even";
  const [v, fd] = await formSheet({ title: "Share the field", lead: `${plural(playing(e.id).length, "player")} between ${fs.map(f => f.name).join(", ")}. Move anybody afterwards from a name on the tee sheet.`,
    body: `<div class="card radios">${Object.entries(SPLITS).map(([k, [b, sub]], i) => `<label class="radiorow"><input type="radio" name="split" value="${k}" ${i ? "" : "checked"}><span><b>${b}</b>${sub ? `<small>${sub}</small>` : ""}</span></label>`).join("")}</div>`,
    actions: [{ label: "Share it out", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  return v === "ok" && fd ? fd.get("split") || "even" : null;
}

/**
 * Who's playing: friends, people played with and new names, each optionally with an address the invite goes to. A name
 * added opens it again, empty, for the next (`added`); a wrong index opens it again as it was filled in (`kept`), with why.
 */
async function fieldSheet(e, added = "") {
  const inField = new Set(S.fieldOf(e.id).flatMap(s => [s.account, s.golfer]).filter(Boolean));
  const friends = F.held().friends.filter(f => !inField.has(f.id));
  // a name I keep whose place in an earlier event an account took is that account, not a name to send nowhere
  const held = p => p.linkedAccount || (S.state.eventSpots.find(s => s.golfer === p.id && s.account) || {}).account || null;
  const all = S.golfers().map(p => ({ p, acct: held(p) }));
  const known = all.filter(({ p, acct }) => !inField.has(p.id) && !(acct && (inField.has(acct) || friends.some(f => f.id === acct) || acct === S.myAccount() || F.friendById(acct))))
    .filter((x, i, xs) => !x.acct || xs.findIndex(y => y.acct === x.acct) === i).sort((a, b) => a.p.name.localeCompare(b.p.name));
  const me = S.myAccount() && !inField.has(S.myAccount());
  const tick = (val, name, sub) => `<label><input type="checkbox" name="pick" value="${esc(val)}"> <span><b>${esc(name)}</b><small>${esc(sub)}</small></span></label>`;
  // on Hagolf but not a friend: their own yes is needed, so they wait in grey with what it takes
  const grey = (name, sub) => `<label class="muted"><input type="checkbox" disabled> <span><b>${esc(name)}</b><small>${esc(sub)}</small></span></label>`;
  const hiSub = hi => hi !== null && hi !== undefined ? `index ${fmtIndex(Number(hi))}` : "";
  const [v, f] = await formSheet({ title: "Who's playing?", lead: added ? `${added} is in. The next name, or Done.` : "Tick who is in. A new name can take an address: the invite goes there, and their place waits for them when they sign in with it.", body: `
    <div class="fmtlist">${me ? tick("me:", "Me", "I'm playing too") : ""}${friends.map(x => tick(`friend:${x.id}`, x.name, ["friend", hiSub(x.hi)].filter(Boolean).join(" · "))).join("")}
      ${known.map(({ p, acct }) => acct ? grey(p.name, "on Hagolf: add them as a friend to put them in") : tick(`golfer:${p.id}`, p.name, hiSub(S.currentIndex(p)) || "played with you")).join("")}</div>
    <p class="pickline">Somebody new</p>
    <div class="two"><label>Name<input name="name" autocomplete="off" placeholder="Name" maxlength="80"></label><label>Email <span class="muted">(optional)</span><input name="email" type="email" inputmode="email" autocomplete="off" placeholder="their address"></label></div>
    <div class="two"><label>Index <span class="muted">(optional)</span><input name="hi" inputmode="decimal" autocomplete="off" placeholder="e.g. 18,4"></label><label>Plays off<select name="gender"><option value="m">Men's ratings</option><option value="f">Women's ratings</option></select></label></div>`,
    actions: [{ label: "Add to the field", value: "ok", kind: "primary" }, { label: added ? "Done" : "Cancel", value: "no" }],
    check: (v, fd) => { const t = String(fd.get("hi") || "").trim(); return v === "ok" && t && !hiOk(parseHI(t)) ? "Handicap index between +10 and 54, e.g. 18,4, or left empty. Nothing is saved until you do." : null; } });
  if (v !== "ok" || !f) return;
  const add = [];
  for (const val of f.getAll("pick")) {
    const [kind, id] = val.split(":");
    if (kind === "me") add.push({ name: (A.account() || {}).name || "Me", account: S.myAccount(), golfer: S.me() ? S.me().id : null });
    if (kind === "friend") { const x = friends.find(y => y.id === id); add.push({ name: x.name, account: x.id }); }
    if (kind === "golfer") { const x = known.find(y => y.p.id === id); if (x && !x.acct) add.push({ name: x.p.name, golfer: x.p.id, account: null }); }
  }
  const name = String(f.get("name") || "").trim(), typed = String(f.get("hi") || "").trim(), hi = typed ? parseHI(typed) : null;
  if (name) add.push({ name, golfer: S.upsertPlayer(name, hi, f.get("gender") === "f" ? "f" : "m").id, email: String(f.get("email") || "").trim() || null });
  if (!add.length) return;
  try {
    await Y.push();
    const res = await F.eventField(e.id, add);
    const sent = res.added.filter(x => x.link);
    await Y.pull();
    toast(`${plural(res.added.length, "player")} in the field${sent.length ? `; ${sent.filter(x => x.mailed).length ? "invites sent" : "share their links"}` : ""}`, 4000);
    for (const x of sent.filter(y => !y.mailed)) await shareLink(x.link, `Your place in ${e.name}`, `${x.name}, your place in ${e.name}`);
  } catch (err) {
    toast(notUp(err), 6000);
    // a full field still keeps whoever went in before it filled
    try { await Y.pull(); } catch (e2) { /* offline: the next sync shows them */ }
    return;
  }
  if (name) return fieldSheet(e, name);
}

/** How big the field is, and who may take a place nobody was put in. */
async function placesSheet(e) {
  const [v, f] = await formSheet({ title: "Open places", body: `
    <label>Places in the field <span class="muted">(0 is no limit)</span><input name="spots" inputmode="numeric" value="${e.spots || 0}"></label>
    <p class="pickline">Who may take an open place</p><div class="card radios">${Object.entries(OPEN).filter(([k]) => k !== "society" || e.leagueId).map(([k, t]) =>
      `<label class="radiorow"><input type="radio" name="open" value="${k}" ${(e.openTo || "none") === k ? "checked" : ""}><span><b>${esc(t)}</b></span></label>`).join("")}</div>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }] });
  if (v !== "ok" || !f) return;
  e.spots = Math.max(0, Math.min(200, Math.floor(Number(f.get("spots")) || 0)));
  e.openTo = Object.keys(OPEN).includes(f.get("open")) ? f.get("open") : "none";
  S.saveEvent(e);
  if (e.openTo === "link") await linkOut(e);
}

/** The link's own sheet: send it, or make a new one when it went somewhere it should not have. */
async function linkSheet(e) {
  const v = await sheet({ title: "The link", lead: "Whoever opens it takes an open place. A new link stops the old one working; places already taken stay.",
    actions: [{ label: "Send the link", value: "send", kind: "primary" }, { label: "Make a new link", value: "reset" }, { label: "Cancel", value: "no" }] });
  if (v === "send" || v === "reset") await linkOut(e, v === "reset");
}

/** An error said plainly: an event the server has not had yet, because this phone is offline or made a lot today. */
function notUp(err) {
  if (err.status !== 404 || !/no such event/.test(err.message)) return err.message;
  return /a lot today/.test(Y.sync.error || "") ? "This event has not reached the server: you have made a lot of events today, so it goes up tomorrow. Its field and link wait until then."
    : "This event has not reached the server yet: it goes up when this phone syncs, and its field and link with it.";
}

async function linkOut(e, reset = false) {
  try {
    await Y.push();
    const r = await F.eventLink(e.id, reset);
    await shareLink(r.url, `Play in ${e.name}`, `${e.name}: take a place`);
  } catch (err) { toast(notUp(err), 6000); }
}

// ---------------------------------------------------------------- the page
export function series(id, tab = null) {
  const e = S.getEvent(id);
  // drawn again after a sync took it away: say so where the page was, rather than send the phone elsewhere
  if (!e) return page("An event", `<p class="muted">This event is not here any more: whoever ran it may have cancelled it.</p><a class="btn" href="#home">Back to Play</a>`, { back: "#home", bell: false });
  // a society fixture's field, cards and seating are the society site's: its organisers change a major's stages, nothing else
  const P = Fl.planOf(e), field = S.fieldOf(id), taking = playing(id).length, fixture = fixtureEvent(e), past = S.playedEvent(e), runs = runsField(e), place = S.myPlace(id);
  const g = e.leagueId ? S.getLeague(e.leagueId) : null;
  // a played day made a major keeps its cards as they are: the event names them, they do not name it
  const own = S.eventRounds(id), cards = own.length ? own : P.flights.map(f => Fl.cardOf(e, f)).filter(Boolean), left = cards.filter(r => r.status !== "done");
  left.forEach(fillMySeat);
  const live = cards.filter(played), anyLive = live.length > 0;
  const now = cards.find(r => r.status === "scoring") || live[live.length - 1] || left[0] || cards[0];
  const nowRound = now && flightOfCard(e, P, now);
  const show = (ui.seriesTab && ui.seriesTab[id]) || tab || (anyLive ? "overall" : "format");

  // places taken since (by link, I'm in, an invite said yes to) go on the rounds that take the whole field, from one phone: its maker's
  if (runs && !past && (!e.owner || e.owner === S.myAccount())) seatPlaces(e, P);
  const N = myNext(e, P), nr = N.r;
  // a major being set up has no cards until a stage has its course (a site's, until its Worker makes them): still to be built, not over
  const building = !cards.length && !!P.days && (plansSeries(e) || fixture), editing = plansSeries(e) && (left.length > 0 || building);
  const me = building ? "" : !cards.length ? `<p class="muted">This event has no rounds left.</p>`
    : !left.length ? `<a class="btn primary wide" href="#review/${esc(cards[cards.length - 1].id)}">The last round's results</a>`
    : (place || N.seated) && nr ? `<div class="card todaycard"><div><div class="k caps">${nr.date === S.today() ? "Today" : esc(fmtDate(nr.date))}</div>
        <div class="name">${hasBye(nr, S.mySeat(nr)) ? "You have a bye: you go through" : myTee(nr) ? `You're off at ${esc(myTee(nr))}` : "You're in"}</div><div class="muted small">${esc(N.wait ? N.wait : [flightOfCard(e, P, nr) ? Fl.flightTitle(P, flightOfCard(e, P, nr)) : "", courseName(nr.course)].filter(Boolean).join(" · "))}</div></div>
        ${N.wait || hasBye(nr, S.mySeat(nr)) || String(nr.date || "") > S.today() ? "" : `<button class="btn primary" data-act="teeoff" data-rid="${esc(nr.id)}">${played({ entries: [S.mySeat(nr)].filter(Boolean) }) ? "Open my card" : "Tee off"}</button>`}</div>`
    : fixture || !((e.openTo === "society" && g) || runs) ? ""
    : e.spots && taking >= e.spots ? `<p class="muted">The field is full.</p>` : `<button class="btn primary wide" data-act="join">I'm in</button>`;

  const fins = Fl.finals(P), teams = Fl.eventTeams(e, P);
  // a final whose players are not known yet (a knockout not drawn, a flight still to be seated from a cut not made):
  // Overall is the boards that decide who is in it, each once when two finals are fed by the same one
  // a flight not seated waits, unless it adds on earlier scores and knows who it gets: then its board is those totals
  const waits = f => !Fl.fromField(f) && (Fl.isMatch(f) ? !Fl.matchesOf(e, f).length : !Fl.isSeated(e, f) && (!Fl.carried(P, f).length || !Fl.entrants(e, f, P).ready));
  const feeders = f => f.from.map(s => Fl.flightById(P, s.flight)).filter(x => x && Fl.sends(x));
  const shown = new Set();
  // down every level still waiting to the boards that decide it (a qualifier before its knockout is drawn), each once
  const finalBoard = f => {
    if (!waits(f)) return `${fins.length > 1 || teams ? `<h2>${esc(Fl.boardTitle(P, f))}</h2>` : ""}${board(e, P, f)}`;
    const deciding = [], waiting = [];
    const walk = x => { if (shown.has(x.id)) return; shown.add(x.id); if (!waits(x)) return deciding.push(x); feeders(x).forEach(walk); waiting.push(x); };
    walk(f);
    return `${deciding.map(x => `<h2>${esc(Fl.boardTitle(P, x))}</h2>${board(e, P, x)}`).join("")}
      ${waiting.map(x => `<p class="muted">${esc(`${Fl.flightTitle(P, x)}: ${stateOf(e, P, x) || "no matches drawn yet"}`)}</p>`).join("")}`;
  };
  // a major's trophy level at the top once its day is in: its play-off is settled here, as on the society's day page
  const levels = show === "overall" ? eventPlayoffs(e) : [];
  const playoffs = levels.map(({ B }, k) => {
    const who = B.run.alive.map(id => firstName((B.board.find(p => String(p.id) === id) || {}).name || "?")).join(" & ");
    return g && runsIt(g) ? `<div class="rows"><button class="hrow" data-act="playoff" data-id="${k}"><span class="t"><b>${esc(`Level${levels.length > 1 ? ` for the ${B.title.toLowerCase()} trophy` : ""}: play-off on extra holes`)}</b><span>${esc(`${who} · extra hole ${B.run.holes.length + 1}`)}</span></span><span class="chev">›</span></button></div>`
      : `<p class="muted small">${esc(`${who} are level: a play-off on extra holes settles it.`)}</p>`;
  }).join("");
  const overall = `${teams ? `<h2>Teams</h2>${teamTable(teams)}` : ""}${fins.map(finalBoard).join("")}${playoffs}`;
  const roundFlights = nowRound ? Fl.flightsIn(P, nowRound.round) : [];
  const roundBody = roundFlights.map(f => { const r = Fl.cardOf(e, f); return `${roundFlights.length > 1 ? `<h2>${esc(f.name)}</h2>` : ""}${board(e, P, f, false)}
    ${r ? `<div class="btnrow"><a class="btn" href="#review/${esc(r.id)}">Everybody's cards</a><a class="btn" href="#event/${esc(r.id)}">Tee sheet</a></div>` : ""}`; }).join("");
  const tabs = subtabs([["overall", "Overall"], ["round", `${P.days ? "Stage" : "Round"}${nowRound ? ` ${Fl.roundIndex(P, nowRound.round) + 1}` : ""}`], ["format", "Format"], ...past ? [] : [["field", `Field ${taking}${e.spots ? `/${e.spots}` : ""}`]]]
    .map(([k, t]) => `<button class="${show === k ? "on" : ""}" data-act="tab" data-tab="${k}">${esc(t)}</button>`).join(""), true);
  const open = e.spots ? Math.max(0, e.spots - taking) : 0;
  const teamOf = s => P.teams[(P.squads[s.spot] || 0) - 1];
  // taken out: the rounds after are not on this phone any more, so its boards would stand still with me on them
  const gone = !runs && !place && !fixture && !past && P.flights.some(f => !Fl.cardOf(e, f));
  const mineDone = cards.filter(r => S.mySeat(r));
  const goneNote = `<p class="muted">You are not in this event's field any more, so its boards are not on your phone.${mineDone.length ? " The cards you played stay yours:" : ""}</p>
    ${mineDone.length ? `<div class="btnrow">${mineDone.map(r => { const f = flightOfCard(e, P, r); return `<a class="btn" href="#review/${esc(r.id)}">${esc(f ? Fl.flightTitle(P, f) : r.name)}</a>`; }).join("")}</div>` : ""}`;
  const body = gone && (show === "overall" || show === "round") ? goneNote
    : show === "overall" ? overall
    : show === "round" ? roundBody || `<p class="muted">Nobody has a score yet.</p>`
    : show === "format" ? flow(e, P, editing)
    : `<div class="list">${field.map(s => `<div><span class="lead">${avatar(s.name, "", s.account && F.lookOf(s.account))}<div><div class="name">${esc(s.name)}</div><div class="muted small">${esc([s.erased ? "account removed; their place is free again" : s.account ? (s.account === S.myAccount() ? "you" : "on Hagolf") : s.invited ? "invited" : "a name, not on Hagolf yet", runs && !s.account && !s.erased && playsOff(s).hi === null ? "no index" : "", teamOf(s)].filter(Boolean).join(" · "))}</div></div></span>${runs ? `<button class="btn small" data-act="out" data-spot="${esc(s.spot)}" data-name="${esc(s.name)}">Out</button>` : ""}</div>`).join("")}
        ${open ? `<div><div><div class="name muted">${plural(open, "open place")}</div><div class="muted small">${esc(e.openTo === "none" ? "for you to fill" : OPEN[e.openTo])}</div></div></div>` : ""}</div>
        ${!field.length && !open ? `<p class="muted">Nobody yet.</p>` : ""}`;

  const row = (act, title, sub, idv = "") => `<button class="hrow" data-act="${act}"${idv ? ` data-id="${esc(idv)}"` : ""}><span class="t"><b>${esc(title)}</b><span>${esc(sub)}</span></span><span class="chev">›</span></button>`;
  // a pick can be changed until the flight it sends players on to is seated
  const fedOn = f => P.flights.some(x => x.from.some(s => s.flight === f.id) && (Fl.cardOf(e, x) || { entries: [] }).entries.length);
  const halves = P.flights.filter(Fl.isMatch).flatMap(f => Fl.outcomes(e, f, P).halved.filter(h => !h.picked || !fedOn(f)).map(h => ({ f, h })));
  // a late golfer with no match holds the next round up until they are placed or taken out
  const loose = P.flights.filter(Fl.isMatch).flatMap(f => Fl.outcomes(e, f, P).unplaced.map(x => ({ f, x })));
  const alone = P.flights.filter(Fl.isTeam).flatMap(f => Fl.loneTeams(e, f).map(t => ({ f, t })));
  // what each card still needs before its day, a line each, to the place on its card that does it
  const todo = left.map(r => {
    const f = flightOfCard(e, P, r), close = f && closeToSeat(e, P, f, r), d = !close && stillToDo(r);
    return close ? row("todo", close, "", `${r.id}:close`) : d ? row("todo", `${f ? Fl.flightTitle(P, f) : r.name} · ${d[1]}`, "", `${r.id}:${d[0]}`) : "";
  }).join("");
  const run = editing && fixture ? `<p class="muted small">The host sets the field and the tee times on ${esc(g ? g.name : "the society")}'s site.</p>`
    : editing && runs ? `<h2>Run it</h2><div class="rows">${todo}
      ${loose.map(({ f, x }) => row("place", `${x.name} has no match`, `${Fl.flightTitle(P, f)}: place ${x.gender === "f" ? "her" : "him"} or take ${x.gender === "f" ? "her" : "him"} out`, (Fl.cardOf(e, f) || {}).id)).join("")}
      ${alone.map(({ f, t }) => row("place", `${t.name} is a team on their own`, `${Fl.flightTitle(P, f)}: move them into a team on the tee sheet, or take them out`, (Fl.cardOf(e, f) || {}).id)).join("")}
      ${halves.map(({ f, h }) => row("through", halvedAsk(P, f), h.picked ? `${h.match.sides[h.picked].join(" & ")} ${Fl.finals(P).includes(f) ? "won" : "went through"} the halved match: change it` : `${h.match.sides.A.join(" & ")} v ${h.match.sides.B.join(" & ")}, halved`, `${f.id}:${h.group}`)).join("")}
      ${Fl.movedSince(e, P).map(m => row("moved", `${Fl.boardTitle(P, m.from)} has changed since ${Fl.flightTitle(P, m.to)} was seated`, movedWhy(m), m.to.id)).join("")}
      ${Fl.cutTies(e, P).map(t => row("cut", "Who went through?", `${t.players.map(x => firstName(x.name)).join(", ")} level at the cut in ${Fl.boardTitle(P, t.from)}${t.picked ? ": your pick stands, change it" : ""}`, t.key)).join("")}
      ${toSeat(e, P).map(x => row(x.act, x.title, x.sub, x.id)).join("")}
      ${row("field", "Who's playing?", "friends, people you played with, new names and their addresses")}
      ${row("places", "Open places", `${e.spots ? plural(e.spots, "place") : "no limit"} · ${OPEN_SHORT[e.openTo || "none"]}`)}
      ${e.openTo === "link" ? row("link", "Send the link", "whoever opens it takes an open place") : ""}
      ${!P.major && (P.teams.length || P.flights.some(Fl.isMatch)) ? row("teams", "Teams", P.teams.length ? `${P.teams.join(" v ")}: every match scores for them` : "none: every match stands alone") : ""}
    </div><p class="center" style="margin-top:18px"><button class="btn small danger" data-act="drop">Cancel the event</button></p>` : "";
  const images = anyLive || P.flights.length > 1;
  const others = accountsOn([...field, { account: e.owner, name: F.nameOf(e.owner) }].filter(x => x.name));

  const days = Fl.daysOf(P), span = days.length ? `${fmtDate(days[0].date)}${days.length > 1 ? ` – ${fmtDate(days[days.length - 1].date)}` : ""}` : "";
  page(e.name, `${me}${tabs}${body}${run}`,
    { back: g ? `#league/${g.id}/days` : "#home", sub: [span, P.rounds.length || !P.days ? plural(P.rounds.length, P.days ? "stage" : "round") : "", g ? g.name : ""].filter(Boolean).join(" · "), bell: false, actions: (images ? iconBtn("images", "share", "Share") : "") + (A.signedIn() && others.length ? iconBtn("report", "flag", "Report or block") : "") });
  watchFlow();
  if (ui.seriesNew === id) { ui.seriesNew = null; addToField(e).then(() => series(id)); }
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, Pn = Fl.planOf(e);
    if (act === "tab") { ui.seriesTab = { ...(ui.seriesTab || {}), [id]: b.dataset.tab }; return series(id); }
    if (act === "teeoff") return teeOff(S.getRound(b.dataset.rid));
    if (act === "todo") { const [rid, a] = b.dataset.id.split(":"); ui.cardAct = { id: rid, act: a, then: a === "close" ? `#series/${id}` : null }; return go(`#event/${rid}`); }
    if (act === "flight") {
      const f = Fl.flightById(Pn, b.dataset.flight);
      if (!editing) { const r = f && Fl.cardOf(e, f); return r && go(`#event/${r.id}`); }
      const st = Pn.days && stacked(Pn), at = st && f ? st.findIndex(x => x.flight === f.id) : -1;
      if (at >= 0) await stageSheet(e, Pn, at); else await flightSheet(e, Pn, f);
    }
    if (act === "addflight") await flightSheet(e, Pn, null, b.dataset.round);
    if (act === "round") await roundSheet(e, Pn, Pn.rounds.find(x => x.id === b.dataset.round));
    if (act === "addstage") await stageSheet(e, Pn);
    if (act === "day") await daySheet(e, Pn, b.dataset.date);
    if (act === "addday") addDay(e, Pn);
    if (act === "addround") return toCourses({ eventId: id, label: `${e.name} · round ${Pn.rounds.length + 1}` });
    if (act === "seatfield") {
      const split = await splitSheet(e, Pn, b.dataset.id);
      if (!split) return;
      const known = await fieldIndexes(id);
      if (!await noIndexOk(e, Pn, b.dataset.id, known)) return;
      const { n, alone } = seatField(e, Pn, b.dataset.id, split, known);
      toast(!n ? "Everybody in the field is on it already" : `${plural(n, "player")} put on ${Pn.days ? "stage" : "round"} ${Fl.roundIndex(Pn, b.dataset.id) + 1}${alone ? `; ${alone} with no match yet, each in a group of their own to place by hand` : ""}`, alone ? 6000 : 2600);
    }
    if (act === "seatrest") { const f = Fl.flightById(Pn, b.dataset.id), n = f ? seatRest(e, Pn, f, await fieldIndexes(id)) : 0; toast(`${plural(n, "player")} on ${f ? Fl.flightTitle(Pn, f) : "it"}`); }
    if (act === "moved") { const m = Fl.movedSince(e, Pn).find(x => x.to.id === b.dataset.id); if (m && await movedSheet(e, Pn, m)) return; }
    if (act === "seatflight") { const f = Fl.flightById(Pn, b.dataset.id), n = f ? seatThrough(e, Pn, f, await fieldIndexes(id)) : 0; toast(`${plural(n, "player")} on ${f ? Fl.flightTitle(Pn, f) : "it"}`); }
    if (act === "through") {
      const [fid, grp] = b.dataset.id.split(":"), f = Fl.flightById(Pn, fid);
      const h = f && Fl.outcomes(e, f, Pn).halved.find(x => String(x.group) === grp);
      if (h) await throughSheet(e, Pn, f, h);
    }
    if (act === "playoff") { const L = eventPlayoffs(e)[Number(b.dataset.id)]; if (L) await playoffSheet(e.leagueId, L.c, L.B, L.B.run.holes.length); }
    if (act === "cut") { const t = Fl.cutTies(e, Pn).find(x => x.key === b.dataset.id); if (t) await cutSheet(e, Pn, t); }
    if (act === "place") return go(`#event/${b.dataset.id}`);
    if (act === "report") return reportWhat(null, others);
    if (act === "images") { const I = eventImages(id); return I ? shareSheet({ lead: e.name, ...I }) : toast("Nothing to draw yet"); }
    if (act === "join") b.disabled = true;
    if (act === "join") {
      // the event's cards are readable now, so Home asks again who I may be on them
      try { await Y.push(); await F.joinEvent(id); ui.maybeMe = undefined; await Y.resync(); toast("You're in"); } catch (err) { toast(err.message, 5000); }
    }
    if (act === "field") await addToField(e);
    if (act === "places") await placesSheet(e);
    if (act === "link") await linkSheet(e);
    if (act === "teams") await eventTeamsSheet(e);
    if (act === "out") {
      const relink = e.openTo === "link" ? " The open link still works for them: make a new link under Send the link to stop it." : "";
      if (!await confirmSheet(`Take ${b.dataset.name} out?`, `Their place goes, and their seat on every round they have not started. A card they have scores on keeps them until you take them off its tee sheet.${relink}`, { label: "Take out", danger: true })) return;
      const s = field.find(x => x.spot === b.dataset.spot);
      try { await F.eventOut(id, b.dataset.spot); if (s) unseat(left, s); await Y.pull(); } catch (err) { toast(err.message, 5000); }
    }
    if (act === "drop") {
      const kept = cards.filter(played).length;
      if (!await confirmSheet(`Cancel ${e.name}?`, `The field goes, and every round nobody has scored on. ${kept > 1 ? `The ${kept} rounds with scores stay` : "A round somebody has scored on stays"} in everyone's history as a finished round.`, { label: "Cancel the event", danger: true })) return;
      // only the event goes up as called off: the server keeps every card somebody scored, on this phone or another,
      // and the next pull takes the rest away; this phone never deletes a card it may not have seen every score of
      let sent = false;
      try { await Y.push(); await F.cancelEvent(id); sent = true; } catch (err) { if (err.status && err.status !== 404) return toast(err.message, 5000); }
      // called off on the server already: the row is not pushed again, as a later write to it would only muddle when it went
      e.deleted = true;
      if (sent) S.save(); else S.saveEvent(e);
      try { await Y.push(); await Y.pull(); } catch (err) { /* offline: the event goes up as called off with the next sync */ }
      return go(g ? `#league/${g.id}/days` : "#home");
    }
    series(id);
  });
}

/** Somebody taken out of the field: off every card still to finish that they have no score on. */
function unseat(cards, s) {
  for (const r of cards) for (const x of r.entries.filter(y => y.role !== "team" && onCard({ entries: [y] }, s) && !y.scores.some(v => v !== null))) {
    for (const t of r.entries.filter(y => y.role === "team" && (y.members || []).includes(x.playerId))) S.setTeamMembers(r, t, t.members.filter(m => m !== x.playerId));
    S.removeEntry(r, r.entries.indexOf(x));
  }
}

/** Onto my card in the event, taking a seat on a flight from the field if I have none yet: my group's tee, or its scores once it has started. */
async function teeOff(r) {
  if (!r) return;
  const c = courseBy(r.course);
  if (!S.mySeat(r)) {
    await askMyIndex(r);
    const e = seatMe(r);
    if (!e) return toast("Set your name and handicap under Me first");
    seatOnEvent(r, c, e);
  }
  const g = S.groupOf(S.mySeat(r)), started = r.entries.some(x => S.groupOf(x) === g && x.scores.some(v => v !== null));
  go(started ? `#score/${r.id}/${S.holeOf(r)}` : `#players/${r.id}/${g}`);
}

// ---------------------------------------------------------------- #ev/<token>: a place in an event, from a link
/** The event a link opens: before signing in, what it is and who is in it; signed in, one tap takes the place. */
// a link is spent once its place is taken: a redraw of #ev/<token> after that goes to the event, not to "used"
const taken = new Map();
export async function eventLink(token) {
  if (!token) return go("#home");
  if (taken.has(token)) return taken.get(token) && go(`#series/${taken.get(token)}`);
  page("An event", `<p class="muted center">Opening the event…</p>`, { bare: !A.signedIn() });
  let P;
  try { P = await F.previewEvent(token); } catch (err) {
    const off = err.status === 410, said = off ? "This event was called off" : "This link has been used";
    const gone = `<h3>${said}</h3><p class="muted">${off ? "Whoever ran it called it off, so there is no place to take. A round somebody played in it stays in their history." : "If the place was yours, it is under the event on Play."}</p>`;
    return A.signedIn() ? (toast(said, 5000), go("#home")) : previewPage("An event", gone, "#home");
  }
  const head = `<h3>${esc(P.event.name)}</h3><p class="muted">${esc(P.rounds.map(r => `${shortDate(r.date)} ${courseTitle(courseBy(r.course) || { name: r.course })}`).join(" · "))}</p>
    ${P.spot ? `<p>Your place: <b>${esc(P.spot.name)}</b></p>` : P.open !== null ? `<p>${plural(P.open, "open place")} left</p>` : ""}
    <p class="muted small">${esc(P.field.map(x => firstName(x.name)).join(", ") || "Nobody in it yet")}</p>`;
  if (!A.signedIn()) return previewPage("An event", head, `#ev/${token}`);
  const full = !P.spot && P.open === 0;
  page("An event", `<div class="card">${head}</div>${full ? `<p class="muted">Every place is taken. Ask whoever runs it to make room.</p>`
    : `<button class="btn primary wide" data-act="take">${P.spot ? "That's me: take my place" : "I'm in"}</button>`}`, { back: "#home" });
  bind(async ev => {
    const b = ev.target.closest("[data-act=take]");
    if (!b) return;
    b.disabled = true;
    taken.set(token, null);
    try { const r = await F.takeEventPlace(token); taken.set(token, r.event); ui.maybeMe = undefined; await Y.resync(); toast("You're in"); go(`#series/${r.event}`); }
    catch (err) { taken.delete(token); b.disabled = false; toast(err.status === 410 ? "This event was called off" : err.message, 5000); }
  });
}
