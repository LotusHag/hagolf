// What is mine: my stats under the top of the Me tab (my numbers, and every round I can see), my bag of club distances,
// and which extras I keep. The stats are one row of tabs over the same numbers.
import * as S from "../store.js";
import * as A from "../auth.js";
import { page, bind, esc, go, toast, ui, plural, firstName, fmtDate, shortDate, monthYear, scrollPos, scrollAt, roundWhere, roundClub, roundLoop, resumeHash, safeCompute, ICONS, emptyState, ordinal, sheet, formSheet, confirmSheet, figRow, plainTips } from "../ui.js";
import { condWords, unitsSwitch, freshSession } from "./range.js";
import { computeLeaving, fix, STAT_SWITCHES, matchWith } from "../model.js";
import { myGame, gameBody, donut, donutKey, pct, parOrBetter, ninesPlayed } from "./stats.js";
import { nineName } from "./play.js";
import { dayBlock, nowCard, formatLabel } from "./home.js";
import { sendMine } from "../images.js";
import { meHead } from "./me.js";

// Every topic of my game is a page of its own, one tap from a row on Me. Putts and strokes gained were tabs of their
// own before they became Shots, and head to head lives inside a society now: an old link still lands somewhere sensible.
const PAGES = { trends: "Index and trends", holes: "Holes by par", hardest: "Hardest holes", nines: "Nines", shots: "Shots",
  habits: "Habits", match: "Match play", records: "Records", scoring: "Scoring" };
const FORMER = { extras: "shots", sg: "shots", h2h: "scoring" };

/** How my holes go: the ring, its key, and one line of figures under it. */
function ring(p) {
  return `<div class="card statcard"><div class="dwrap">${donut(p.counts, `${pct(parOrBetter(p), p.holes)}%`, "par or better")}${donutKey(p.counts, p.played, "round")}</div>
    <p class="muted small statfoot">${plural(p.holes, "hole")} · ${plural(p.played, "round")} · ${fix(p.avgPts)} pts a round</p></div>`;
}

/** One row a topic, each with a figure of its own, opening that topic's page. */
function numberRows(p, rounds) {
  const a = A.account();
  const hi = a && a.hi !== null && a.hi !== undefined ? Number(a.hi) : null;
  const pars = Object.entries(p.byPar).filter(([, x]) => x && x.holes >= 6).sort((x, y) => x[1].pts - y[1].pts);
  const hard = p.bands && p.bands[0] && p.bands[0].holes >= 6 ? p.bands[0] : null;
  const nines = ninesPlayed(rounds, p.id).filter(n => n.bestPts !== null).sort((x, y) => y.bestPts - x.bestPts);
  const x = p.statline, kept = x && x.any;
  const last = rounds.map(r => r.date).filter(Boolean).sort().pop();
  const row = (k, title, fig, unit = "", sub = "") => figRow(`#stats/t/${k}`, title, fig, unit, sub);
  return `<div class="rows">
    ${hi !== null ? row("trends", "Index", fix(hi), "", "how your game has moved") : ""}
    ${pars.length ? row("holes", "Holes by par", fix(pars[0][1].pts, 2), "pts", `a hole on par ${pars[0][0]}s, your weakest`) : ""}
    ${hard ? row("hardest", "Hardest holes", fix(hard.pts, 2), "pts", "a hole on the hardest third") : ""}
    ${nines.length ? row("nines", "Nines", nines[0].bestPts, "pts", `best, ${nineName(nines[0].slug)}`) : ""}
    ${kept ? row("shots", "Shots", x.putts ? fix(x.putts.per18, 1) : x.gir ? `${Math.round(x.gir.pct * 100)}%` : `${Math.round(x.fairway.pct * 100)}%`, "", x.putts ? "putts a round" : x.gir ? "greens in regulation" : "fairways hit")
      : figRow("#me/keep", "Shots", "", "", "keep putts and fairways on your card")}
    ${row("habits", "Habits", p.bounce === null ? `±${fix(p.consistency)}` : `${Math.round(p.bounce * 100)}%`, "", p.bounce === null ? "points either side of your average" : "bounce back after a bad hole")}
    ${p.match ? row("match", "Match play", `${p.match.won}–${p.match.halved}–${p.match.lost}`, "", "won, halved, lost") : ""}
    ${figRow("#stats/rounds", "Rounds", p.played, "", last ? `last ${shortDate(last)}` : "")}
    ${p.bestRound ? row("records", "Records", p.bestRound.pts, "pts", "your best round") : ""}
  </div>`;
}

/** The rounds of mine these numbers leave out, and why: a round played with no index is not silently missing. `none`: nothing is counted yet. */
function missedLine({ Ms, meId }, none = false) {
  const why = Ms.map(M => (M.left || []).find(x => x.id === meId)).filter(Boolean)
    .map(x => (x.why.startsWith(`${x.name}:`) ? x.why.slice(x.name.length + 1) : x.why.slice(x.name.length)).replace(/;.*$/, "").trim());
  if (!why.length) return "";
  const reasons = esc([...new Set(why)].join("; "));
  // the account's index is for cards from now on; a card already played keeps the index its seat had
  const link = why.some(w => w.includes("handicap index")) ? ` <a href="#me/account">Set your index for new rounds ›</a> A round already played takes one on its own card, from whoever ran it.` : "";
  const says = none ? `${why.length === 1 ? "Your round is not counted" : `None of your ${why.length} rounds is counted`}: ${reasons}.`
    : `${plural(why.length, "round")} ${why.length === 1 ? "is" : "are"} not in these numbers: ${reasons}.`;
  return `<p class="muted small center">${says}${link}</p>`;
}

export function stats(view, topic) {
  const t = FORMER[topic] || topic;
  if (view === "rounds") return roundsList();
  if (view === "t" && PAGES[t]) return topicPage(t);
  const game = myGame(), { p } = game;
  page("Me", `
    ${meHead()}
    ${p ? `<h2>${ICONS.habits}How your holes go</h2>${ring(p)}
      <h2>${ICONS.chart}Your numbers</h2>${numberRows(p, game.rounds)}
      <div class="rows foot"><button class="hrow" data-act="send-mine"><span class="t"><b>Send your season</b><span>One image: your form, your best, how your holes go</span></span><span class="chev">›</span></button></div>`
      : missedLine(game, true) ? emptyState("chart", "No numbers yet") : emptyState("chart", "No numbers yet", "Play a round, or scan an old card, and they start here.")}
    ${missedLine(game, !p)}`,
    { back: "", tabs: "me" });
  bind(ev => { if (ev.target.closest("[data-act=send-mine]")) { const { St, p } = myGame(); return p && sendMine(St, p); } });
}

/** One topic of my game on a page of its own: its charts, and how they are worked out in one row at the foot. */
function topicPage(t) {
  const game = myGame(), { p } = game;
  // the hardest holes are the stroke-index cut of the same page as holes by par
  if (t === "holes" || t === "hardest") ui.pane.holes = t === "hardest" ? "index" : "par";
  const topic = t === "hardest" ? "holes" : t;
  page(PAGES[t], `${plainTips(gameBody(game, topic))}
    ${topic === "shots" && !(p && p.statline.any) ? `<p class="muted small center">Keep putts and fairways on your card and greens, the spread off the tee and your putting appear here. <a href="#me/keep">Choose what you keep ›</a></p>` : ""}
    ${missedLine(game, !p)}`, { back: "#me" });
}

// ---------------------------------------------------------------- every round I can see
/** My side's result in a match: won, lost or halved, and by how much. */
export function matchFor(M, seat, r) {
  // in a scramble match my side is my team's
  const team = seat.role === "member" ? r.entries.find(t => t.role === "team" && (t.members || []).includes(seat.playerId)) : null;
  const side = (team || seat).side || "";
  const m = matchWith(M.matches, (team || seat).playerId);
  if (!m || (side !== "A" && side !== "B")) return null;
  const mine = m.leader === side, n = Math.abs(m.up);
  const word = !m.result ? `THRU ${m.thru}` : !m.leader ? "HALVED" : mine ? "WON" : "LOST";
  // the margin from my side, the way a match card reads it: 3&2 either way, otherwise holes up or down
  const margin = !m.leader ? "AS" : m.result && m.left ? `${n}&${m.left}` : `${n} ${mine ? "UP" : "DN"}`;
  const other = m.sides[side === "A" ? "B" : "A"];
  return { word, margin, against: `v ${other.map(firstName).join(" & ")}` };
}

function roundsList() {
  const rounds = S.rounds();
  const open = rounds.filter(r => r.status !== "done");
  const finished = rounds.filter(r => r.status === "done");
  const shared = S.sharedWithMe();
  const f = ui.roundsFilter;
  const shown = f === "mine" ? finished.filter(r => S.mySeat(r)) : f === "shared" ? finished.filter(r => shared.has(r.id)) : finished;
  const q = (ui.search || "").toLowerCase().trim();
  const hit = r => !q || [fmtDate(r.date), roundWhere(r), r.name, ...r.entries.map(e => e.name)].join(" ").toLowerCase().includes(q);
  const thisYear = String(new Date().getFullYear());
  const row = r => {
    const M = safeCompute(computeLeaving, r);
    const seat = S.mySeat(r);
    const mine = M && seat ? M.players.find(x => x.id === seat.playerId) : null;
    const year = r.date && !String(r.date).startsWith(thisYear) ? String(r.date).slice(0, 4) : "";
    const won = M && seat ? matchFor(M, seat, r) : null;
    const val = won ? `<span class="v">${esc(won.margin)}<small class="u"> ${won.word}</small><small class="pl">${esc(won.against)}</small></span>`
      : !mine ? `<span class="chev">›</span>` : r.format === "stroke" ? `<span class="v">${mine.net ?? "NR"}<small class="u"> NET</small></span>`
      : `<span class="v">${mine.pts}<small class="u"> PTS</small><small class="pl">${mine.stied ? "T" : ""}${ordinal(mine.splace)} of ${M.field}</small></span>`;
    return `<a class="rround hrow lead" href="${resumeHash(r)}">${dayBlock(r.date)}
      <span class="t"><b>${esc(roundClub(r))}${shared.has(r.id) ? ` <i class="tag">shared</i>` : ""}</b>
        <span>${esc([year, roundLoop(r), formatLabel(r.format), plural(r.entries.filter(e => e.role !== "team").length, "player")].filter(Boolean).join(" · "))}</span></span>
      ${val}</a>`;
  };
  const list = shown.filter(hit);
  // a round of an event that was called off went with the event: it is not this phone's to bring back
  const gone = S.recentlyDeleted().filter(r => (r.status !== "done" || S.iPlayed(r)) && !(r.eventId && !S.getEvent(r.eventId)));
  page("Rounds", `
    ${open.length ? `<h2>Playing now</h2>${open.map(nowCard).join("")}` : ""}
    <div class="filter mini"><button data-act="rf" data-v="all" class="${f === "all" ? "on" : ""}">All</button><button data-act="rf" data-v="mine" class="${f === "mine" ? "on" : ""}">Mine</button><button data-act="rf" data-v="shared" class="${f === "shared" ? "on" : ""}">Shared</button></div>
    ${finished.length > 6 ? `<input id="q" class="search" placeholder="Search by date, course or player" value="${esc(ui.search || "")}" autocomplete="off">` : ""}
    ${list.length ? `<div class="rows rlist">${list.map(row).join("")}</div>` : (finished.length ? `<p class="muted center small">Nothing here.</p>` : emptyState("golf", "No rounds yet", "Press Play, or scan an old paper card."))}
    ${gone.length ? `<h2>Recently deleted</h2>
    <div class="list">${gone.map(r => `<div><div><div class="name">${esc(r.name)}</div><div class="muted small">${esc(roundWhere(r))} · ${esc(fmtDate(r.date))}</div></div><button class="btn small" data-act="restore" data-rid="${r.id}">Restore</button></div>`).join("")}</div>` : ""}`,
    { back: "#me", actions: `<a class="iconbtn" href="#scan" aria-label="Scan a paper card">${ICONS.camera}</a>` });
  const qEl = document.getElementById("q");
  if (qEl) qEl.addEventListener("input", () => { ui.search = qEl.value; const y = scrollPos(); roundsList(); scrollAt(y); const n = document.getElementById("q"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
  bind(ev => {
    const b = ev.target.closest("[data-act=rf]");
    if (b) { ui.roundsFilter = b.dataset.v; return roundsList(); }
    const rs = ev.target.closest("[data-act=restore]");
    if (rs) { S.restoreRound(rs.dataset.rid); toast("Restored on every phone"); return roundsList(); }
  });
}

// ---------------------------------------------------------------- my bag
/** Metres or yards, for the bag and every hole's length; kept on the account so another phone follows. */
export function setUnits(v) {
  S.setSetting("units", v);
  if (A.signedIn()) A.update({ units: v }).catch(() => {});
}

export function bagPage() {
  const clubs = S.bag(), u = S.units(), sessions = S.rangeSessions(), retired = S.retiredClubs();
  const row = c => {
    const k = S.carryOf(c);
    const sub = k.from === "fresh" ? `Fresh from ${shortDate(c.fresh_from)}` : c.note;
    return `<button data-act="club" data-id="${esc(c.club_id)}"><div><div class="name">${esc(S.clubLabel(c, clubs))}</div>${sub ? `<div class="muted small">${esc(sub)}</div>` : ""}</div>
      <span class="num bagnum">${k.carry ? S.lengthIn(k.carry) : "–"}<small>${k.total ? ` / ${S.lengthIn(k.total)}` : ""} ${u}</small></span></button>`;
  };
  page("My bag", `
    ${unitsSwitch()}
    ${clubs.length ? `<button class="btn primary wide" data-act="log">Log a range session</button>
      <div class="list bag">${clubs.map(row).join("")}</div>
      <p class="muted small center">Carry, then total. The bag button on the scoring screen shows these on every hole.</p>`
      : `${emptyState("bag", "Your clubs and how far they go", "Note them once; they're one tap away on every hole.")}<button class="btn primary wide" data-act="starter">Start with a usual bag</button>`}
    <button class="btn wide" data-act="add">+ Add a club</button>
    ${sessions.length ? `<h2>Range sessions</h2><div class="list">${sessions.map(x => {
      const n = S.rangeEntries(x.session_id).length;
      return `<a href="#range/${esc(x.session_id)}"><div><div class="name">${esc([shortDate(x.date), x.place].filter(Boolean).join(" · "))}</div>${x.conditions.length ? `<div class="muted small">${esc(condWords(x.conditions))}</div>` : ""}</div>
        <span class="muted small">${plural(n, "club")}</span></a>`;
    }).join("")}</div>` : ""}
    ${retired.length ? `<h2>Retired</h2><div class="list">${retired.map(c => `<a href="#club/${esc(c.club_id)}"><div><div class="name">${esc(fullName(c))}</div>
      <div class="muted small">${esc(bagDates(c))}</div></div><span class="chev">›</span></a>`).join("")}</div>` : ""}`,
    { back: "#me", bell: false });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "units") { setUnits(b.dataset.v); return bagPage(); }
    if (act === "log") { freshSession(); return go("#range/new"); }
    if (act === "starter") { S.STARTER_BAG.forEach((club, i) => S.saveClub({ club, sort: i })); return bagPage(); }
    if (act === "add") { await clubSheet(null); return bagPage(); }
    if (act === "club") return go(`#club/${b.dataset.id}`);
  });
}

const fullName = c => c.name ? `${c.club} · ${c.name}` : c.club;
/** "Mar 2025 – Nov 2026": from its first session to the day it left the bag. */
function bagDates(c) {
  const first = S.learned().clubs.get(c.club_id)?.first;
  return first ? `${monthYear(first)} – ${monthYear(c.retired)}` : `until ${monthYear(c.retired)}`;
}

async function clubSheet(c) {
  const u = S.units(), x = c ? S.learned().clubs.get(c.club_id) : null, learnt = x && x.any;
  const k = c && learnt ? S.carryOf(c) : null;
  const [v, d] = await formSheet({ title: c ? fullName(c) : "A club", body: `
      <label>Club<input name="club" value="${esc(c ? c.club : "")}" maxlength="40" placeholder="7 iron" autocapitalize="words"></label>
      <label>Name <span class="muted">optional</span><input name="name" value="${esc(c ? c.name || "" : "")}" maxlength="60" placeholder="Qi10, the old Ping"></label>
      ${learnt ? `<p class="muted small">${k.carry ? `${S.lengthIn(k.carry)} ${u} carry, from ${plural(x.sessions, "session")}` : `Fresh from ${shortDate(c.fresh_from)}: no session since`}</p>`
        : `<div class="two"><label>Carry (${u})<input name="carry" inputmode="numeric" value="${c && c.carry_m ? S.lengthIn(c.carry_m) : ""}"></label>
        <label>Total (${u}) <span class="muted">optional</span><input name="total" inputmode="numeric" value="${c && c.total_m ? S.lengthIn(c.total_m) : ""}"></label></div>`}
      <label>Note <span class="muted">optional</span><input name="note" value="${esc(c ? c.note || "" : "")}" maxlength="200" placeholder="into the wind: one more club"></label>
      ${c && !c.retired ? `<div class="clubplace"><span>Place in the bag</span><div><span class="muted" id="clubat">${clubAt(c.club_id)}</span>
        <button type="button" class="btn small" data-move="-1" aria-label="Move up">↑</button><button type="button" class="btn small" data-move="1" aria-label="Move down">↓</button></div></div>` : ""}`,
    actions: [{ label: "Save", value: "ok", kind: "primary" }, ...(c ? [{ label: "Delete", value: "del", kind: "danger" }] : []), { label: "Cancel", value: "no" }],
    onOpen: el => {
      const f = el.querySelector("#formsheet");
      f.club.focus();
      // moves take effect at once, so the list behind is already in its new order whichever way the sheet shuts
      f.addEventListener("click", ev => { const m = ev.target.closest("[data-move]"); if (!m) return; S.moveClub(c.club_id, +m.dataset.move); f.querySelector("#clubat").textContent = clubAt(c.club_id); });
    } });
  if (v === "del" && c) return deleteClub(c, x);
  const kind = d && String(d.get("club") || "").trim();
  if (v !== "ok" || !kind) return;
  const typed = learnt ? { carry_m: c.carry_m, total_m: c.total_m } : { carry_m: S.lengthOut(d.get("carry")), total_m: S.lengthOut(d.get("total")) };
  const saved = S.saveClub({ club_id: c ? c.club_id : undefined, club: kind, name: String(d.get("name") || "").trim(), note: String(d.get("note") || "").trim(), ...typed });
  if (typed.carry_m && !(c && c.carry_m)) S.placeByCarry(saved.club_id);
  if (!c) await offerToRetire(saved);
}

/** A new club of a kind already in the bag: the old one can retire, and the new one takes its place. */
async function offerToRetire(nu) {
  const old = S.bag().find(y => y !== nu && y.club.trim().toLowerCase() === nu.club.trim().toLowerCase());
  if (!old) return;
  const v = await sheet({ title: `Retire ${fullName(old)}?`, lead: `Your new ${nu.club} takes its place in the bag. Its sessions stay with it.`,
    actions: [{ label: "Retire it", value: "ok", kind: "primary" }, { label: "Keep both", value: "no" }] });
  if (v === "ok") S.replaceClub(old.club_id, nu.club_id);
}

/** For a club typed by mistake. One with sessions is better retired, which keeps them. */
async function deleteClub(c, x) {
  if (!x || !x.any) { S.removeClub(c.club_id); return go("#bag"); }
  const n = new Set(x.points.map(p => p.session)).size;
  const v = await sheet({ title: `Delete ${fullName(c)}?`, lead: `It also comes out of ${plural(n, "range session")}. Retire it instead to keep them.`,
    actions: [...(c.retired ? [] : [{ label: "Retire it", value: "retire", kind: "primary" }]), { label: "Delete", value: "del", kind: "danger" }, { label: "Cancel", value: "no" }] });
  if (v === "retire") S.retireClub(c.club_id);
  if (v === "del") { S.removeClub(c.club_id); go("#bag"); }
}

function clubAt(id) {
  const list = S.bag();
  return `${list.findIndex(x => x.club_id === id) + 1} of ${list.length}`;
}

// ---------------------------------------------------------------- one club: its carry over time and its sessions
export function clubPage(id) {
  const c = S.clubById(id);
  if (!c) return go("#bag");
  const x = S.learned().clubs.get(id), k = S.carryOf(c), u = S.units();
  const sessions = new Map(S.rangeSessions().map(s => [s.session_id, s]));
  const rows = x.points.slice().reverse();
  const cut = rows.findIndex(p => !p.counts);
  const sessionRow = p => { const s = sessions.get(p.session);
    return `<a href="#range/${esc(p.session)}" class="${p.counts ? "" : "faded"}"><div><div class="name">${esc(shortDate(p.date))}</div>${s && s.conditions.length ? `<div class="muted small">${esc(condWords(s.conditions))}</div>` : ""}</div>
      <span class="num bagnum">${S.lengthIn(p.carry)}<small> ${p.shots ? plural(p.shots, "shot") : "roughly"}</small></span></a>`; };
  const facts = [k.from === "sessions" ? plural(x.sessions, "session") : k.from === "fresh" ? `Fresh from ${shortDate(c.fresh_from)}: no session since` : "As typed: no sessions yet",
    x.shots ? plural(x.shots, "shot") : ""].filter(Boolean).join(" · ");
  page(c.club, `
    ${c.name ? `<p class="muted center">${esc(c.name)}</p>` : ""}
    <div class="clubfig"><b class="num">${k.carry ? S.lengthIn(k.carry) : "–"}<small> ${u} carry</small></b>${x.spread ? `<b class="num">± ${S.lengthIn(x.spread)}<small> ${u}</small></b>` : ""}</div>
    <p class="muted small center">${esc(facts)}${c.retired ? ` · retired ${esc(shortDate(c.retired))}` : ""}</p>
    ${x.points.length > 1 ? `<h2>Carry over time</h2>${carryChart(c, x)}` : ""}
    ${rows.length ? `<h2>Sessions</h2><div class="list bag">${rows.map((p, i) => `${i === cut && i > 0 ? `<div class="freshline muted small">Fresh from ${esc(shortDate(c.fresh_from))}</div>` : ""}${sessionRow(p)}`).join("")}</div>` : ""}
    <button class="btn wide" data-act="edit">Edit</button>
    ${c.retired ? `<button class="btn wide" data-act="back">Back in the bag</button>`
      : `<button class="btn wide" data-act="fresh">${c.fresh_from ? `Fresh from ${esc(shortDate(c.fresh_from))}` : "Start fresh from a date"}</button><button class="btn wide" data-act="retire">Retire it</button>`}`,
    { back: "#bag", bell: false });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "edit") { await clubSheet(c); return S.clubById(id) ? clubPage(id) : null; }
    if (act === "back") { S.unretireClub(id); return clubPage(id); }
    if (act === "retire" && await confirmSheet(`Retire ${fullName(c)}?`, "It leaves the bag today. Its sessions stay with it, and it can come back.", { label: "Retire it" })) { S.retireClub(id); return go("#bag"); }
    if (act === "fresh") { await freshSheet(c); return clubPage(id); }
  });
}

async function freshSheet(c) {
  const [v, d] = await formSheet({ title: "Start fresh", lead: `Sessions before this day stop counting for ${c.club}. They stay in its history.`,
    body: `<label>From<input name="from" type="date" value="${esc(c.fresh_from || S.today())}" max="${S.today()}"></label>`,
    actions: [{ label: "Start fresh", value: "ok", kind: "primary" }, ...(c.fresh_from ? [{ label: "Count every session again", value: "clear" }] : []), { label: "Cancel", value: "no" }] });
  if (v === "ok" && d.get("from")) S.startFresh(c.club_id, d.get("from") > S.today() ? S.today() : d.get("from"));
  if (v === "clear") S.startFresh(c.club_id, null);
}

/** Each session's figure as a dot (hollow with conditions ticked), what the bag said as the line, a fresh start and a retirement marked. */
function carryChart(c, x) {
  const W = 300, H = 110, T = 14, B = 8, L = 4, R = 8;
  const day = d => Date.parse(d + "T12:00:00Z") / 864e5;
  const marks = [c.fresh_from && { date: c.fresh_from, label: "fresh" }, c.retired && { date: c.retired, label: "retired" }].filter(Boolean);
  const dates = [...x.points.map(p => p.date), ...marks.map(m => m.date)].map(day);
  const d0 = Math.min(...dates), d1 = Math.max(...dates);
  const vs = [...x.points.map(p => p.carry), ...x.line.map(p => p.carry)];
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (hi - lo < 10) { const mid = (hi + lo) / 2; lo = mid - 5; hi = mid + 5; }
  const px = d => L + (d1 === d0 ? (W - L - R) / 2 : ((day(d) - d0) / (d1 - d0)) * (W - L - R));
  const py = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const u = S.units();
  const dots = x.points.map(p => `<circle class="tdot${p.ticked ? " hollow" : ""}${p.counts ? "" : " faded"}" cx="${px(p.date).toFixed(1)}" cy="${py(p.carry).toFixed(1)}" r="3"><title>${esc(`${shortDate(p.date)} · ${S.lengthIn(p.carry)} ${u}`)}</title></circle>`).join("");
  const line = x.line.map((p, i) => `${i ? "L" : "M"}${px(p.date).toFixed(1)},${py(p.carry).toFixed(1)}`).join(" ");
  const flags = marks.map(m => `<line class="tmark" x1="${px(m.date).toFixed(1)}" x2="${px(m.date).toFixed(1)}" y1="${T - 4}" y2="${H - B}"></line><text class="tmarktext" x="${(px(m.date) + 3).toFixed(1)}" y="${T - 4}">${m.label}</text>`).join("");
  const span = [...x.points.map(p => p.date), ...marks.map(m => m.date)].sort(), first = span[0], last = span[span.length - 1];
  return `<svg class="tchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${c.club}: carry from ${shortDate(first)} to ${shortDate(last)}`)}">${flags}${dots}
    ${line ? `<path class="tline" d="${line}"></path>` : ""}</svg>
    <div class="tdates muted"><span>${esc(shortDate(first))}</span><span>${esc(shortDate(last))}</span></div>`;
}

// ---------------------------------------------------------------- which extras I keep
export function keepPage() {
  const k = S.myKeep() || {};
  const adv = S.keepsAny(k);
  const opt = (v, label, sub) => `<label class="radiorow"><input type="radio" name="keep" value="${v}" ${(v === "advanced") === adv ? "checked" : ""}><span><b>${esc(label)}</b><small>${esc(sub)}</small></span></label>`;
  page("Stats I keep", `
    <div class="card radios">
      ${opt("simple", "Simple", "just the score on every hole")}
      ${opt("advanced", "Advanced", "putts, fairways, bunker shots and penalties as well")}
    </div>
    ${adv ? `<div class="card checks">${STAT_SWITCHES.map(s => `<label><input type="checkbox" name="kind" value="${s.key}" ${k[s.key] ? "checked" : ""}> ${esc(s.label)}</label>`).join("")}</div>
    <p class="muted small">Greens in regulation, up and down and sand saves are worked out from these.</p>` : ""}
    <p class="muted small">This follows you onto every card. Who's playing keeps them for nobody, you or everyone on that card.</p>`,
    { back: "#me/settings", bell: false });
  document.querySelector("main").addEventListener("change", ev => {
    if (ev.target.name === "keep") {
      S.setMyKeep(ev.target.value === "advanced" ? S.KEEP_PRESETS.all : S.KEEP_PRESETS.score);
    } else if (ev.target.name === "kind") {
      // unticking the last one is choosing Simple
      S.setMyKeep(Object.fromEntries(STAT_SWITCHES.map(s => [s.key, !!document.querySelector(`input[name=kind][value=${s.key}]`).checked])));
    } else return;
    if (A.signedIn()) A.update({ keep: S.myKeep() }).catch(e => toast(e.message));
    keepPage();
  });
}
