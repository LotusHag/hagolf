// Scoring, one hole at a time. Every player (or scramble team) is one block: the score on a − / + stepper that
// starts at par, and beside it the extras that golfer keeps. The header carries three things and no more: the
// bag (club distances), the board (reference) and ⋯ (actions). Nothing here waits for the network: the pill
// says whether the card has reached the others yet.
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as Mo from "../model.js";
import { page, bind, esc, go, plural, courseBy, noCourse, ui, sheet, ICONS, firstName, toast, land , roundName, roundPlace} from "../ui.js";
import { handicapFor, scratchFor, stableford } from "../model.js";
import { scoreStepper, extrasRows, mark, movePad, keepPadIn, stepped } from "../pad.js";
import { statTap, statStep, seedStats, penAdd } from "./extras.js";
import { dropRound, inviteSheet, statsPick } from "./players.js";
import { nameHtml, dayIs, formatLabel } from "./formats.js";
import { writesSeat, setsSeat, hasBye } from "./event.js";
import { runsEventCard, runsCard, fixtureCard, lockedCard } from "./rights.js";
import { pchOf, liveBoard, pointsHidden } from "./liveboard.js";

const groupOf = rid => ui.groupFilter[rid] || 0;
const seatNow = (r, pid) => r.entries.find(e => e.playerId === pid) || null;
const rowOf = pid => [...document.querySelectorAll(".prow")].find(el => el.dataset.i === pid) || null;
/** Every golfer's heading is one height: a name too long for it is set smaller, never cut off, and only grows the row at the smallest size. */
const fitNames = (els = document.querySelectorAll(".phead")) => {
  for (const head of els) {
    const name = head.querySelector(".pname"), room = parseFloat(getComputedStyle(head).minHeight);
    name.style.fontSize = "";
    for (let px = parseFloat(getComputedStyle(name).fontSize); name.offsetHeight > room && px > 11;) name.style.fontSize = `${px = Math.max(11, px - 1)}px`;
  }
};
/** The card as the model reads it, one group of it when `g` is given: on a card of several groups each plays its own match. */
const groupRound = (r, g) => { const m = { ...S.toModelRound(r), final: false }; if (g) m.entries = m.entries.filter(e => (e.group || 1) === g); return m; };
const infoFor = (r, c, e) => {
  try {
    if (Mo.isMatchFormat(r.format) && !S.netCard(r)) return scratchFor(c, e, r.defaultTee);
    return handicapFor(c, { ...e, courseHandicap: pchOf(r, e), memberSeats: S.memberSeats(r, e) }, r.defaultTee, r.allowance);
  } catch (err) { return null; }
};

// ---------------------------------------------------------------- one player, everything about this hole
function block(r, c, e, i, h, kinds) {
  const info = infoFor(r, c, e), ro = !writesSeat(r, e);
  const par = info ? info.par[h] : c.par[h];
  if (S.joinsLate(r, e, h))
    return `<div class="prow skip" data-i="${esc(i)}"><div class="phead"><span class="pname">${esc(e.name)}</span>
      <span class="muted small">joins at hole ${c.first_hole + e.fromHole - 1}</span></div></div>`;
  const v = e.scores[h], st = info && !c.unlisted ? info.strokes[h] : 0;
  // the card as it stood on this hole: going back takes the totals back with it
  const upTo = S.scoresTo(r, e, h), entered = upTo.some(x => x !== null);
  // points come off the same strokes in every format, so every card shows them beside the total; a match on strokes counts strokes
  const scored = !!info && !c.unlisted && !(Mo.isMatchFormat(r.format) && !Mo.onPoints(r.format));
  // counted the way the boards count it: a pick-up is NO_SCORE strokes, penalties on top
  const pen = Mo.penaltyStrokes(e.penalties, e.scores.length);
  const pts = !scored || v === null ? null : stableford(Mo.holeStrokes(v, pen[h]), par, info.strokes[h]);
  const zero = e.scores.map(() => 0), t = Mo.soFar(upTo, e.penalties, info ? info.par : zero, info ? info.strokes : zero);
  const gross = t.gross, toPar = info ? t.gross - t.par : null;
  // with points hidden, the second number is net to par, the way stroke play is counted
  const net = scored && pointsHidden(r), byPts = scored && !net;
  const vsPar = net ? toPar - t.shots : toPar;
  const fig = (n, unit) => `<b class="num">${n}</b><small>${unit}</small>`;
  const figure = byPts && !ui.tallyPar ? fig(t.pts, t.pts === 1 ? "pt" : "pts") : vsPar !== null ? fig(Mo.fmtToPar(vsPar), net ? "net" : "to par") : "";
  const tally = !entered ? "" : `<span class="ptally">
      <span class="ptot"><span class="pfig">${fig(gross, "strokes")}</span>${byPts ? `<button class="pfig ptgl" data-act="tally" aria-label="${ui.tallyPar ? `${Mo.fmtToPar(vsPar)} to par, show points` : `${plural(t.pts, "pt")}, show to par`}">${figure}</button>` : figure && `<span class="pfig">${figure}</span>`}</span>
      ${byPts ? (pts === null ? `<b class="phole gap" aria-hidden="true"></b>` : `<b class="phole num ${pts ? "" : "nil"}">${plural(pts, "pt")}</b>`) : ""}</span>`;
  const who = e.role === "team" ? `<small class="members">${esc(r.entries.filter(m => e.members.includes(m.playerId)).map(m => firstName(m.name)).join(", "))}</small>` : "";
  return `<div class="prow" data-i="${esc(i)}" role="group" aria-label="${esc(e.name)}">
    <div class="phead">
      <span class="pname">${Mo.isMatchFormat(r.format) && (e.side === "A" || e.side === "B") ? `<i class="side">${e.side}</i>` : ""}${esc(e.name)}${st > 0 ? `<i class="dots"><span>${"•".repeat(Math.min(st, 4))}</span><span class="sr">${plural(st, "stroke")}</span></i>` : st < 0 ? `<i class="dots"><span>${"−".repeat(Math.min(-st, 4))}</span><span class="sr">gives ${plural(-st, "stroke")} back</span></i>` : ""}${who}</span>
      ${tally}
    </div>
    ${ro ? `<div class="pscore"><span></span><span class="sval">${mark(v, par)}</span><span></span></div>`
      : `${scoreStepper(e, esc(i), h, par, scored && Mo.onPoints(r.format))}${e.role === "team" ? "" : extrasRows(c, e, esc(i), h, kinds, ui.penAsk === `${e.playerId}|${h}`, ui.fwAsk === `${e.playerId}|${h}`)}`}</div>`;
}

/** The state of a match, in one line, with a concede button for each side on this hole. */
function matchStrip(r, c, h, g) {
  if (!Mo.isMatchFormat(r.format) || !Mo.matchPlay) return "";
  if (!g && S.manyGroups(r)) return "";
  let M;
  try { M = Mo.matchPlay(c, groupRound(r, g)); } catch (e) {
    // an event's group with one side is a bye, or a late name still to be given a match: nothing to fix here
    const sides = new Set(groupRound(r, g).entries.map(x => x.side).filter(Boolean));
    if (r.eventId && sides.size < 2) return `<div class="matchstrip">${sides.size ? "A bye: nobody to play in this group" : "No match yet: whoever runs the event gives this group one"}</div>`;
    return `<div class="matchstrip warn">${esc(e.message)} <a href="#players/${r.id}${g ? `/${g}` : ""}">fix the sides</a></div>`;
  }
  const hole = M.holes[h];
  const decided = hole && hole.winner, mine = groupRound(r, g).entries.every(x => writesSeat(r, x));
  return `<div class="matchstrip"><b>${esc(M.result || M.status)}</b>
    ${decided || M.result || !mine ? "" : `<span class="concede">${["A", "B"].map(sd => {
      const team = M.kind === "scramble", who = team ? M.sides[sd][0] : M.sides[sd].map(firstName).join(" & ");
      return `<button class="btn small ghost" data-act="concede" data-s="${sd}">${esc(who)} concede${M.sides[sd].length > 1 || team && / & /.test(who) ? "" : "s"}</button>`;
    }).join("")}</span>`}</div>`;
}

const CARD_TABLES = new Set(["rounds", "round_entries", "scores", "hole_stats"]);
/**
 * Whether the server turned down a change this phone made lately, to this card (`rid`) or to anything: a score it will
 * never take must not read as synced, and a refusal on another card is not this one's.
 */
export const refusedNow = (rid = null) => (!!Y.sync.error && Y.sync.status === "idle")
  || S.unseenRefusals().some(q => !rid || (CARD_TABLES.has(q.table) && String(q.key).split("|")[0] === rid));

/** Synced, sending, refused or offline: the trust signal on a shared card with one bar of signal. */
function syncPill(rid) {
  if (!Y.enabled()) return "";
  const waiting = Object.values(S.dirty()).some(m => Object.keys(m).length);
  const off = typeof navigator !== "undefined" && navigator.onLine === false;
  const [cls, word] = off ? ["off", "Offline, saved on phone"] : Y.sync.status === "error" ? ["off", "Not sent yet, saved on phone"]
    : waiting ? ["wait", "Saved on phone, sending"] : refusedNow(rid) ? ["off", "Some changes refused"] : ["ok", "Synced"];
  return `<span class="syncpill ${cls}" data-rid="${esc(rid)}">${word}</span>`;
}
/** The pill redrawn in place, easing in only when what it says has changed. */
function swapPill(pill) {
  const was = pill.textContent;
  pill.outerHTML = syncPill(pill.dataset.rid);
  const now = document.querySelector(".syncpill");
  if (now && now.textContent !== was) now.classList.add("fresh");
}
// a push that lands changes nothing on the card, so nothing redraws it: the pill has to hear about it itself
Y.onChange(() => { const pill = document.querySelector(".syncpill"); if (pill) swapPill(pill); });
// what each hole showed when it was last drawn, so another scorer's numbers can be picked out as they arrive
const SEEN = new Map();

// ---------------------------------------------------------------- the bag, the board and the menu
export async function bagSheet(r, c, h) {
  const mine = S.mySeat(r);
  const tee = (mine && mine.tee) || r.defaultTee;
  const m = c.tees[tee] && c.tees[tee].metres ? c.tees[tee].metres[h] : null;
  const par = c.par[h];
  const u = S.units(), list = S.bag();
  const near = par === 3 ? S.nearestClub(m) : null;
  const bag = list.map(x => ({ x, k: S.carryOf(x) })).sort((a, b) => (b.k.carry || 0) - (a.k.carry || 0));
  const rows = `<div class="bagrows">${bag.map(({ x, k }) => `<div class="bagrow ${near && near.club_id === x.club_id ? "on" : ""}"><b>${esc(S.clubLabel(x, list))}</b>
        <span class="num">${k.carry ? `${S.lengthIn(k.carry)}` : "–"}<small>${k.total ? ` / ${S.lengthIn(k.total)}` : ""} ${u}</small></span>${x.note ? `<small class="muted">${esc(x.note)}</small>` : ""}</div>`).join("")}</div>
        ${near ? `<p class="muted small">Nearest carry to the hole: ${esc(S.clubLabel(near, list))}.</p>` : ""}`;
  await sheet({ title: `Hole ${c.first_hole + h}, par ${par}`, lead: m ? `${S.lengthIn(m)} ${u} from the ${tee} tee` : "No length for this hole",
    body: list.length ? rows : `<p class="muted">No clubs yet. Note your distances once and they're here on every hole.</p>`,
    actions: [{ label: list.length ? "Edit my bag" : "Set up my bag", value: "edit" }, { label: "Close", value: "no", kind: "primary" }] })
    .then(v => { if (v === "edit") go("#bag"); });
}

async function boardSheet(r, c) {
  const groups = [...new Set(r.entries.map(e => e.group || 1))].sort((a, b) => a - b);
  const gf = groupOf(r.id);
  let board, through = 0;
  if (Mo.isMatchFormat(r.format) && Mo.matchPlay) {
    let list = [];
    try { list = Mo.matchesOf(c, groupRound(r, 0)).filter(M => !gf || M.group === gf); } catch (e) { list = []; }
    const side = (M, k) => { const n = esc(M.sides[k].join(" & ")); return M.leader === k ? `<b>${n}</b>` : n; };
    const score = M => M.leader ? M.margin : M.result ? "Halved" : "All square";
    board = list.length ? `<div class="mboard">${list.map(M => `<div class="mrowb"><span class="who">${groups.length > 1 ? `${M.group}. ` : ""}${side(M, "A")} v ${side(M, "B")}</span>
      <span class="num">${esc(score(M))}${!M.result && M.thru ? `<small>thru ${M.thru}</small>` : ""}</span></div>`).join("")}</div>` : `<p class="muted">Nothing to rank yet.</p>`;
  } else {
    const L = liveBoard(r, null, { strokes: pointsHidden(r) });
    const list = L ? L.rows.filter(x => !gf || x.group === gf) : [];
    through = L ? L.through : 0;
    board = list.length ? holeGrid(r, c, list, L.by !== "pts", pointsHidden(r), L.by === "pts") : `<p class="muted">Nothing to rank yet.</p>`;
  }
  const v = await sheet({ title: formatLabel(r.format), lead: `${r.name}, as it stands`,
    body: `${groups.length > 1 ? `<div class="filter">${[0, ...groups].map(g => `<button data-sheet="gf-${g}" class="${gf === g ? "on" : ""}">${g ? `Group ${g}` : "All"}</button>`).join("")}</div>` : ""}${board}`,
    actions: [{ label: "Close", value: "no", kind: "primary" }],
    // open on the holes being played, not on hole 1, when the card is wider than the phone
    onOpen: el => { const w = el.querySelector(".hgwrap"), td = w && w.querySelector(`[data-h="${Math.max(0, through - 1)}"]`); if (td) w.scrollLeft = Math.max(0, td.offsetLeft - w.clientWidth / 2); } });
  return v;
}

/** Every player a row, every hole a box, the total at the far right, in points where those decide (`ptsLead`); rows in the order of the board. */
export function holeGrid(r, c, list, onStrokes, hidePts = false, ptsLead = false) {
  const seats = new Map(S.scoringSeats(r).map(e => [e.playerId, e]));
  const holes = c.par.map((_, h) => h);
  const head = `<tr class="hghead"><th class="hgname">Hole</th>${holes.map(h => `<th>${c.first_hole + h}</th>`).join("")}<th class="hgtot">Tot</th></tr>
    <tr class="hgpar"><th class="hgname">Par</th>${holes.map(h => `<td>${c.par[h] ?? ""}</td>`).join("")}<td class="hgtot">${c.par.reduce((a, p) => a + (p || 0), 0)}</td></tr>`;
  const rows = list.map(x => {
    const e = seats.get(x.id);
    if (!e) return "";
    const info = infoFor(r, c, e);
    const pen = Mo.penaltyStrokes(e.penalties, e.scores.length);
    const pts = h => { const v = e.scores[h]; return hidePts || !info || c.unlisted || v === null ? "" : stableford(Mo.holeStrokes(v, pen[h]), info.par[h], info.strokes[h]); };
    const cells = holes.map(h => S.joinsLate(r, e, h) ? `<td data-h="${h}"></td>`
      : `<td data-h="${h}">${mark(e.scores[h], info ? info.par[h] : c.par[h])}<small class="hgpts num">${pts(h)}</small></td>`).join("");
    const tot = !x.holes ? "" : `${hidePts ? "" : `<small>${plural(x.pts, "pt")}</small>`}${onStrokes ? `<small>${esc(x.main)}</small>` : ""}`;
    const total = ptsLead && x.holes ? `<b class="num">${x.pts}<i>${x.pts === 1 ? "pt" : "pts"}</i></b><small>${plural(x.gross, "stroke")}</small>` : `<b class="num">${x.holes ? x.gross : "–"}</b>${tot}`;
    return `<tr><th class="hgname"><b>${x.place ?? "–"}</b> ${nameHtml(x)}</th>${cells}<td class="hgtot">${total}</td></tr>`;
  }).join("");
  return `<div class="hgwrap"><table class="hgrid">${head}${rows}</table></div>`;
}

/** Penalty strokes on this hole for one golfer: a breach found after the hole, which the card adds on top. */
const penaltyTakers = (r, h) => S.scoringSeats(r).filter(e => !S.joinsLate(r, e, h) && setsSeat(r, e));
async function penaltySheet(r, c, h) {
  const who = penaltyTakers(r, h);
  const pid = await sheet({ title: `Penalty on hole ${c.first_hole + h}`, lead: "Who takes it?",
    body: `<div class="list">${who.map(e => `<button data-sheet="${esc(e.playerId)}"><span class="lead"><div class="name">${esc(e.name)}</div></span></button>`).join("")}</div>`,
    actions: [{ label: "Cancel", value: "no" }] });
  const was = who.find(x => x.playerId === pid);
  if (!was) return;
  const n = await sheet({ title: `Penalty for ${firstName(was.name)}`, lead: `Added to hole ${c.first_hole + h}. Remove it on the card if it was wrong.`,
    actions: [{ label: "2 strokes", value: "2", kind: "primary" }, { label: "1 stroke", value: "1" }, { label: "Cancel", value: "no" }] });
  if (n !== "1" && n !== "2") return;
  const e = seatNow(r, pid);   // looked up again: the card may have moved on while the sheet was open
  if (!e) return;
  e.penalties = [...(e.penalties || []), { hole: h + 1, strokes: Number(n) }];
  S.saveEntry(r, e);
  toast(`+${n} for ${firstName(e.name)} on hole ${c.first_hole + h}`);
}

async function menuSheet(r, c, h) {
  const v = await sheet({ title: roundName(r), body: `<div class="list">
      ${lockedCard(r) ? "" : `<button data-sheet="players"><span class="lead">${ICONS.people}<div><div class="name">Players, sides and handicaps</div></div></span><span class="chev">›</span></button>`}
      ${!runsEventCard(r) || fixtureCard(r) ? "" : `<button data-sheet="invite"><span class="lead">${ICONS.link}<div><div class="name">Invite to this card</div><div class="muted small">They score with you, live</div></div></span><span class="chev">›</span></button>`}
      ${Mo.isMatchFormat(r.format) ? "" : `<button data-sheet="pts"><span class="lead">${ICONS.settings}<div><div class="name">${pointsHidden(r) ? "Show Stableford points" : "Hide Stableford points"}</div><div class="muted small">On this phone; the card still keeps them</div></div></span></button>`}
      ${penaltyTakers(r, h).length ? `<button data-sheet="pen"><span class="lead">${ICONS.plus}<div><div class="name">Penalty strokes on hole ${c.first_hole + h}</div><div class="muted small">For a breach found after the hole</div></div></span><span class="chev">›</span></button>` : ""}
      <button data-sheet="card"><span class="lead">${ICONS.card}<div><div class="name">The whole card</div></div></span><span class="chev">›</span></button>
      <button data-sheet="live"><span class="lead">${ICONS.trophy}<div><div class="name">${r.live ? "Live board is on" : "Show it on a live board"}</div><div class="muted small">For the people at home and the clubhouse screen</div></div></span><span class="chev">›</span></button>
    </div>${statsPick(r)}`, actions: [...(runsCard(r) && !fixtureCard(r) && !r.keptFrom ? [{ label: "Discard this round", value: "drop", kind: "danger" }] : []), { label: "Close", value: "no" }] });
  if (v === "players") return go(`#players/${r.id}`);
  if (v === "invite") return inviteSheet(r);
  if (v && v.startsWith("stats-")) { S.setCardStats(r, v.slice(6)); return score(r.id, S.holeOf(r)); }
  if (v === "pts") { S.setSetting("hidePoints", !S.state.settings.hidePoints); return score(r.id, S.holeOf(r)); }
  if (v === "pen") { await penaltySheet(r, c, h); return score(r.id, h); }
  if (v === "card") return go(`#review/${r.id}`);
  if (v === "live") { const { liveSheet } = await import("./together.js"); return liveSheet(r); }
  if (v === "drop") return dropRound(r.id);
}

/** Gives a hole up for one side, and offers it back: these scores may have been entered already. */
function concede(r, c, h, side, shown) {
  if (!shown.every(x => writesSeat(r, x))) return;
  // conceding is the side picking up: their ball is out of the hole, which loses it to any score
  // a partner who joins later has no hole here to give up
  const wrote = shown.filter(x => x.side === side && !S.joinsLate(r, x, h)).map(e => ({ e, to: 0 }));
  // the hole waits for a ball from the other side: give it par only when nobody there has a score, and only one of them
  const them = shown.filter(x => x.side !== side), stand = them.find(x => !S.joinsLate(r, x, h));
  if (stand && them.every(x => x.scores[h] === null)) wrote.push({ e: stand, to: c.par[h] });
  const was = wrote.map(({ e, to }) => ({ pid: e.playerId, to, v: e.scores[h] }));
  for (const { e, to } of wrote) S.setScore(r, e, h, to);
  const undo = () => {
    // a score another phone has put there since stays
    const now = S.getRound(r.id);
    if (!now) return;
    for (const { pid, to, v } of was) { const e = seatNow(now, pid); if (e && e.scores[h] === to) S.setScore(now, e, h, v); }
    if (location.hash.startsWith(`#score/${r.id}`)) score(r.id, S.holeOf(now));
  };
  toast(`Hole ${c.first_hole + h} conceded`, 8000, { label: "Undo", fn: undo });
  score(r.id, h);
}

/** A swipe across the card turns the page the way the bar's two buttons do, whichever hole the group started on. */
function swipes(main, on, back) {
  let x0 = null, y0 = null;
  main.addEventListener("touchstart", e => {
    x0 = null;
    if (e.touches.length === 1 && !e.target.closest(".xpop, .xscrim, .holestrip")) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }
  }, { passive: true });
  main.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { const to = dx < 0 ? on : back; if (to) go(to); }
  }, { passive: true });
}

// ---------------------------------------------------------------- the screen
export function score(rid, hArg) {
  const r = S.getRound(rid);
  if (!r) return go("#home");
  const c = courseBy(r.course);
  if (!c) return noCourse(r);
  if (!S.isScorer(r)) return go(`#review/${rid}`);
  const n = c.n;
  const h = Math.max(0, Math.min(n - 1, Number(hArg) || 0));
  if (r.status === "setup") { r.status = "scoring"; S.saveRound(r); }
  if (S.holeOf(r) !== h) S.setHole(r, h);
  // my own seat keeps what I keep, without anyone asking
  const mine = S.mySeat(r);
  if (mine && !mine.trackStats && r.status !== "done" && S.keepsAny(S.myKeep()) && !(S.state.settings.trackAsked || {})[rid]) {
    S.state.settings.trackAsked = { ...(S.state.settings.trackAsked || {}), [rid]: 1 };
    S.setTrackStats(r, mine, true);
  }
  const seats = S.scoringSeats(r);
  const groups = [...new Set(seats.map(e => e.group || 1))].sort((a, b) => a - b);
  const myGroup = mine ? mine.group || 1 : 0;
  // the pad follows my group, also when the organiser moves me, until a group is picked for it
  ui.groupAuto = ui.groupAuto || {};
  const auto = ui.groupFilter[rid] === undefined || ui.groupFilter[rid] === ui.groupAuto[rid];
  if (auto && groups.length > 1 && myGroup) ui.groupFilter[rid] = ui.groupAuto[rid] = myGroup;
  const gf = groups.includes(groupOf(rid)) ? groupOf(rid) : 0;
  // a bye on an event's knockout has nothing to score: said once, with the way back, instead of a pad for one
  const bye = !!r.eventId && hasBye(r, mine) && (gf ? gf === myGroup : groups.length === 1);
  const shown = seats.filter(e => !gf || (e.group || 1) === gf);
  const kinds = S.statsFor(rid);
  const tee = (mine && mine.tee) || r.defaultTee;
  const metres = c.tees[tee] && c.tees[tee].metres;

  const rows = Math.ceil(n / 9);
  const strip = c.par.map((_, k) => {
    const playing = shown.filter(e => !S.joinsLate(r, e, k));
    const done = playing.length && playing.every(e => e.scores[k] !== null);
    const some = shown.some(e => e.scores[k] !== null);
    return `<a class="hstep num ${k === h ? "cur" : ""} ${done ? "done" : some ? "some" : ""}" href="#score/${rid}/${k}" data-h="${k}" ${k === h ? 'aria-current="true"' : ""}>${c.first_hole + k}</a>`;
  }).join("");

  const noPar = c.unlisted && !c.par[h];
  const meta = c.unlisted
    ? `<div class="efield hpar"><span class="flab">Par</span><div class="eseg">${[3, 4, 5].map(p => `<button data-act="set-par" data-p="${p}" class="${c.par[h] === p ? "on" : ""}">${p}</button>`).join("")}</div></div>`
    : `<div class="hmeta"><b>Par ${c.par[h]}</b>${metres ? `, ${S.lengthIn(metres[h])} ${S.units()}` : ""}, SI ${c.stroke_index[h]}</div>`;
  const body = `
    <div class="holebar"><span class="hnum num">${c.first_hole + h}</span>${meta}${syncPill(rid)}</div>
    <div class="holestrip" style="--n:${Math.ceil(n / rows)}">${strip}</div>
    ${gf ? `<button class="gfchip" data-act="board">Group ${gf}, all groups ›</button>` : ""}${r.event ? `<a class="gfchip" href="#event/${rid}">Tee sheet ›</a>` : ""}
    ${bye ? `<p class="muted center">You have a bye: nobody to play in this round, so you go through with no card to score. Nothing to do here.</p>
      <p class="center"><a class="btn" href="${r.eventId && S.getEvent(r.eventId) ? `#series/${r.eventId}` : `#event/${rid}`}">Back to the event ›</a></p>`
    : `${matchStrip(r, c, h, gf)}
    ${noPar ? `<p class="muted center">What par is hole ${c.first_hole + h}? Pick it above and the scores open.</p>`
      : `${shown.some(e => !writesSeat(r, e)) ? `<p class="muted small center">${r.status !== "done" ? "Other groups score on their own phones: you follow them here." : r.eventId ? "The card is closed: only whoever runs it changes a score now." : "The card is closed: you change only your own scores now."}</p>` : ""}<div class="prows" id="rows">${shown.map(e => block(r, c, e, e.playerId, h, kinds)).join("")}</div>`}
    ${seats.length ? "" : `<p class="muted center">No players. <a href="#players/${rid}">Add some</a>.</p>`}`}
    <p class="sr" id="said" aria-live="polite"></p>`;
  // the card runs round from the hole this group teed off on: off the tenth, 10 to 18 and then 1 to 9
  const start = S.groupStart(r, gf || myGroup || 1) ?? 0;
  const next = (h + 1) % n, prev = (h - 1 + n) % n, last = next === start;
  const onward = last ? "Finish" : `Hole ${c.first_hole + next}`;
  const onTo = last ? `#review/${rid}` : `#score/${rid}/${next}`;
  const done = () => { const p = shown.filter(x => !S.joinsLate(r, x, h)); return p.length && p.every(x => x.scores[h] !== null); };
  const bar = `${h === start ? (lockedCard(r) ? `<a class="btn half" href="#review/${rid}">‹ The card</a>` : `<a class="btn half" href="#players/${rid}">‹ Players</a>`) : `<a class="btn half" href="#score/${rid}/${prev}">‹ Hole ${c.first_hole + prev}</a>`}
    <a class="btn half ${done() ? "primary" : ""}" href="${onTo}">${esc(onward)} ›</a>`;
  const here = `${rid}/${h}`, again = ui.lastScore === here;
  ui.lastScore = here;
  if (!again) ui.fwAsk = null;
  const before = again ? SEEN.get(here) : null, now = Object.fromEntries(r.entries.map(e => [e.playerId, e.scores[h]]));
  SEEN.set(here, now);
  page(roundName(r), body, { back: "#home", bar, sub: [dayIs(r, true), dayIs(r, true) && formatLabel(r.format) === formatLabel("stableford") ? "" : formatLabel(r.format), !c.unlisted && roundName(r) !== c.name ? c.name : roundPlace(r, c)].filter(Boolean).join(", "), bell: false, keepScroll: again,
    actions: `<button class="iconbtn" data-act="bag" aria-label="My bag">${ICONS.bag}</button><button class="iconbtn" data-act="board" aria-label="The board">${ICONS.table}</button><button class="iconbtn" data-act="menu" aria-label="More">${ICONS.more}</button>` });
  fitNames();
  if (ui.fwAsk) keepPadIn();
  // on a small phone the holes are one row that scrolls: the hole being played stands in the middle of it
  const strip1 = document.querySelector(".holestrip"), cur = strip1.querySelector(".cur");
  strip1.scrollLeft = cur.offsetLeft - strip1.offsetLeft - (strip1.clientWidth - cur.offsetWidth) / 2;
  // the theme's own font can arrive after the first measure, and a turned phone has another width
  document.fonts?.ready.then(() => fitNames());
  window.onresize = () => fitNames();

  const remark = () => {
    const chip = document.querySelector(`.holestrip [data-h="${h}"]`);
    const d = !!done(), some = shown.some(e => e.scores[h] !== null);
    if (chip) { chip.classList.toggle("done", d); chip.classList.toggle("some", !d && some); }
    const ow = document.querySelector("footer.bar a:last-child");
    if (ow) ow.classList.toggle("primary", d);
    const pill = document.querySelector(".syncpill");
    if (pill) swapPill(pill);
    if (Mo.isMatchFormat(r.format)) { const ms = document.querySelector(".matchstrip"); if (ms) ms.outerHTML = matchStrip(r, c, h, gf); }
  };
  const refresh = e => {
    const el = rowOf(e.playerId);
    // the button that was tapped is drawn anew, and keeps the focus for whoever scores without a finger on the glass
    const was = el?.contains(document.activeElement) ? document.activeElement.dataset : null;
    if (el) { el.outerHTML = block(r, c, e, e.playerId, h, kinds); if (was) [...rowOf(e.playerId).querySelectorAll("[data-act]")].find(b => b.dataset.act === was.act && b.dataset.k === was.k)?.focus({ preventScroll: true }); fitNames(rowOf(e.playerId).querySelectorAll(".phead")); }
    now[e.playerId] = e.scores[h];
    remark();
  };
  /** The new score lands as it does under a thumb, and is said aloud. */
  const landed = e => {
    const v = e.scores[h];
    document.getElementById("said").textContent = v === 0 ? `${e.name}: picked up` : `${e.name}: ${v}, ${Mo.SCORE_BUCKETS[Mo.scoreBucket(v - c.par[h])].label.toLowerCase()}`;
    land(rowOf(e.playerId)?.querySelector(".sval .mk"));
  };
  if (before) for (const [pid, v] of Object.entries(now)) if (before[pid] !== v) rowOf(pid)?.querySelector(".sval")?.classList.add("fresh");

  swipes(document.querySelector("main"), onTo, h === start ? null : `#score/${rid}/${prev}`);

  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, at = [...document.querySelectorAll(".ptgl")].indexOf(b);
    // a penalty half added is let go by any other tap, and its row drawn back to the stepper
    if (ui.penAsk && act !== "pen-add" && !(act === "x-inc" && b.dataset.k === "penaltyShots")) {
      const open = r.entries.find(x => ui.penAsk === `${x.playerId}|${h}`);
      ui.penAsk = null;
      if (open) refresh(open);
    }
    if (act === "bag") return bagSheet(r, c, h);
    if (act === "board") { const v = await boardSheet(r, c); if (v && String(v).startsWith("gf-")) { ui.groupFilter[rid] = Number(String(v).slice(3)); delete ui.groupAuto[rid]; return score(rid, h); } return; }
    if (act === "menu") return menuSheet(r, c, h);
    if (act === "tally") { ui.tallyPar = !ui.tallyPar; score(rid, h); return document.querySelectorAll(".ptgl")[Math.max(0, at)]?.focus(); }
    if (act === "set-par") { S.setPar(r, h, Number(b.dataset.p)); return score(rid, h); }
    if (act === "concede") return concede(r, c, h, b.dataset.s, shown);
    if (noPar) return;
    // a row is its golfer, never a row number: another phone's change can reorder the card under the finger
    const e = seatNow(r, b.dataset.i);
    if (!e || S.joinsLate(r, e, h) || !writesSeat(r, e)) return;
    if (["inc", "dec", "par", "pickup"].includes(act)) {
      const par = c.par[h], v = stepped(act, e.scores[h], par, `${rid}|${e.playerId}|${h}`);
      if (v === undefined) return;
      S.setScore(r, e, h, v);
      if (e.role !== "team") seedStats(r, e, h, c, kinds);
      refresh(e);
      return landed(e);
    }
    const stood = e.scores[h];   // a penalty moves the score as well, and that has to be seen
    if (act === "x-inc" && b.dataset.k === "penaltyShots") { ui.penAsk = `${e.playerId}|${h}`; return refresh(e); }
    if (act === "x-inc" || act === "x-dec") { statStep(r, e, h, b.dataset.k, act === "x-inc" ? 1 : -1, c, kinds); refresh(e); return e.scores[h] === stood ? undefined : landed(e); }
    if (act === "pen-add") { ui.penAsk = null; penAdd(r, e, h, b.dataset.v === "water", c, kinds); refresh(e); return e.scores[h] === stood ? undefined : landed(e); }
    if (act === "fw-ask" || act === "st-fw") {
      ui.fwAsk = act === "fw-ask" && !ui.fwAsk ? `${e.playerId}|${h}` : null;
      if (act === "st-fw") statTap(r, e, h, act, b);
      return movePad(() => rowOf(e.playerId)?.querySelector(".xfw"), () => refresh(e), act === "st-fw" ? b.dataset.v : null);
    }
  });
}
