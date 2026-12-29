// People: your friends, the requests either way, everybody you have typed onto a card, and the search box.
// A friend, from here, is a page with their game on it: their numbers, their latest rounds, and yours together.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import * as Y from "../sync.js";
import * as N from "../notify.js";
import { page, scrollPos, scrollAt, bind, esc, go, toast, ui, plural, firstName, ordinal, fmtDate, shortDate, avatar, sheet, confirmSheet, shareLink, qrHtml, ICONS, emptyState, roundClub, roundLoop, safeCompute, subtabs, courseBy, courseTitle, iconBtn, figRow, plainTips } from "../ui.js";
import { computeLeaving, fmtIndex, fmtToPar, fix, statSummary, isMatchFormat, isTeamFormat, apartRemoved, inSeatOrder } from "../model.js";
import { statLine, statHolesOf } from "./extras.js";
import { playerRounds, ninesPlayerBlock, gameOf, gameBody, donut, donutKey, pct, parOrBetter } from "./stats.js";
import { courseOf } from "./public.js";
import { buildRound } from "../model.js";
import { shotsBody } from "./shots.js";
import { leagueResults, standingsFor, standingValue, placeOrdinal, REMOVED } from "./formats.js";
import { matchFor } from "./mine.js";
import { parseHI, hiOk } from "../ui.js";
import { reportSheet } from "./report.js";

let searchTimer = null;

/** The line under a friend's name: their index and where they last played. */
function friendSub(f) {
  const c = f.last && courseBy(f.last.course);
  return [f.hi !== null && f.hi !== undefined ? `index ${fmtIndex(Number(f.hi))}` : "", f.last ? `${shortDate(f.last.date)}${c ? `, ${courseTitle(c)}` : ""}` : "no rounds yet"].filter(Boolean).join(" · ");
}
const lastDate = f => (f.last && f.last.date) || "";
const doneRounds = id => S.roundsOf(id).filter(r => r.status === "done");

/** Each erased golfer's erasedKey, by golfer id, read off the seats: one erased person can be several golfers in this address book. */
function erasedKeys() {
  const keys = new Map();
  for (const r of S.rounds()) for (const e of r.entries) if (e.erasedKey && e.name === REMOVED) keys.set(e.contactId || e.playerId, e.erasedKey);
  return keys;
}
/** A golfer as the tables know them: an erased one by erased:<key>, as seatIdentity keys them, so one person is one row and one number. */
const identOf = (p, keys) => p.name === REMOVED && keys.has(p.id) ? `erased:${keys.get(p.id)}` : p.id;
/** Every golfer in this address book who is the same erased person as `p`; just `p` for anyone else. */
const sameGolfers = (p, keys = erasedKeys()) => identOf(p, keys) === p.id ? [p.id] : S.players().filter(q => identOf(q, keys) === identOf(p, keys)).map(q => q.id);

/** Erased golfers are all "Removed player": numbered as the tables number them, in the order they first played on this phone's finished cards. */
function shownNames(list, keys = erasedKeys()) {
  const seatId = e => e.name === REMOVED && e.erasedKey ? `erased:${e.erasedKey}` : e.contactId || e.playerId;
  const Ms = S.rounds().filter(r => r.status === "done").map(r => ({ id: r.id, date: r.date, players: inSeatOrder(r.entries).map(e => ({ id: seatId(e), name: e.name })) }));
  return new Map(apartRemoved(list.map(p => ({ id: identOf(p, keys), name: p.name, golfer: p.id })), Ms).map(x => [x.golfer, x.name]));
}

export function people() {
  const acct = A.account();
  const held = F.held();
  const me = S.me();
  const friendIds = new Set(held.friends.map(f => f.id));
  // an erased golfer with no finished card left to show is nobody to look up: they would only pile up as "Removed player"
  const kept = S.players().filter(p => (!me || p.id !== me.id) && !friendIds.has(p.linkedAccount) && !(p.name === REMOVED && !doneRounds(p.id).length));
  const keys = erasedKeys(), named = shownNames(kept, keys);
  // one erased person is one row, however many golfers their seats were in this address book: the first stands for them all
  const rows = new Map();
  for (const p of kept) { const k = identOf(p, keys); if (!rows.has(k)) rows.set(k, { ...p, name: p.name === REMOVED ? named.get(p.id) : p.name, rounds: new Set() }); }
  for (const p of kept) doneRounds(p.id).forEach(r => rows.get(identOf(p, keys)).rounds.add(r.id));
  const contacts = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const personRow = (p, sub, href, extra = "") => `<a href="${href}"><span class="lead">${avatar(p.name, "", p.look)}<div><div class="name">${esc(p.name)}</div><div class="muted small">${esc(sub)}</div></div></span>${extra}<span class="chev">›</span></a>`;
  const friends = [...held.friends].sort((x, y) => lastDate(y).localeCompare(lastDate(x)) || x.name.localeCompare(y.name));
  const q = ui.search || "";
  const found = ui.found;
  page("People", `
    ${acct ? `<input id="q" class="search" placeholder="Find someone you've played with" value="${esc(q)}" autocomplete="off" autocapitalize="off">
    ${q.trim().length >= 2 ? `<div class="list" id="found">${found === null ? `<div class="muted small">Searching…</div>` : found.length ? found.map(p => `<div><span class="lead">${avatar(p.name, "", p.look)}<div><div class="name">${esc(p.name)}</div><div class="muted small">${p.league ? "in a society with you" : "played with you"}</div></div></span>
        ${p.state === "accepted" ? `<a class="btn small" href="#person/${esc(p.id)}">Friend</a>` : p.state === "requested" ? `<span class="muted small">Asked</span>` : `<button class="btn small primary" data-act="request" data-id="${esc(p.id)}">Add</button>`}</div>`).join("")
        : `<div class="muted small">Nobody by that name you've shared a card or a society with. Send them your link instead.</div>`}</div>` : ""}` : `<div class="banner"><a href="#welcome">Sign in</a> to add friends.</div>`}
    ${held.incoming.length ? `<h2>Requests</h2><div class="list">${held.incoming.map(p => `<div><span class="lead">${avatar(p.name, "", p.look)}<div><div class="name">${esc(p.name)}</div><div class="muted small">wants to be your friend</div></div></span>
      <span class="btnrow" style="margin:0;flex:none"><button class="btn small primary" data-act="accept" data-id="${esc(p.id)}">Accept</button><button class="btn small" data-act="decline" data-id="${esc(p.id)}">No</button></span></div>`).join("")}</div>` : ""}
    ${friends.length ? `<h2>Friends</h2><div class="list">${friends.map(f => personRow(f, friendSub(f), `#person/${esc(f.id)}`)).join("")}</div>`
      : acct ? emptyState("people", "No friends yet", "Find someone you've played with above, or send them your link.") : ""}
    ${acct ? `<div class="btnrow"><button class="btn" data-act="mylink">${ICONS.link} Send my link</button><button class="btn" data-act="myqr">${ICONS.qr} My QR code</button></div>` : ""}
    ${held.outgoing.length ? `<h2>Asked</h2><div class="list">${held.outgoing.map(p => `<div><span class="lead">${avatar(p.name, "", p.look)}<div><div class="name">${esc(p.name)}</div><div class="muted small">waiting for them</div></div></span><button class="btn small" data-act="decline" data-id="${esc(p.id)}">Cancel</button></div>`).join("")}</div>` : ""}
    ${contacts.length ? `<h2>On your cards</h2><div class="list">${contacts.map(p => personRow(p, [p.hi !== null && p.hi !== undefined ? `index ${fmtIndex(Number(p.hi))}` : "", plural(p.rounds.size, "round")].filter(Boolean).join(" · "), `#player/${p.id}`)).join("")}</div>` : ""}
    ${held.blocked.length ? `<h2>Blocked</h2><div class="list">${held.blocked.map(p => `<div><span class="lead">${avatar(p.name, "", p.look)}<div><div class="name">${esc(p.name)}</div><div class="muted small">cannot find you, ask you or send you cards</div></div></span><button class="btn small" data-act="unblock" data-id="${esc(p.id)}" data-name="${esc(p.name)}">Unblock</button></div>`).join("")}</div>` : ""}`,
    { back: "#me", bell: false });
  const qEl = document.getElementById("q");
  if (qEl) qEl.addEventListener("input", () => {
    ui.search = qEl.value;
    clearTimeout(searchTimer);
    if (qEl.value.trim().length < 2) { ui.found = null; return redraw(); }
    ui.found = null;
    searchTimer = setTimeout(async () => {
      try { const r = await F.search(qEl.value.trim()); ui.found = r.people; } catch (e) { ui.found = []; toast(e.message, 4000); }
      if (location.hash === "#people") redraw();
    }, 350);
  });
  const redraw = () => { const y = scrollPos(); people(); scrollAt(y); const n = document.getElementById("q"); if (n && document.activeElement !== n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    try {
      if (act === "request") { b.disabled = true; const r = await F.request(id); toast(r.state === "accepted" ? "You are now friends" : "Asked"); ui.found = null; ui.search = ""; }
      if (act === "accept") { await F.accept(id); toast("You are now friends"); }
      if (act === "decline") { await F.decline(id); }
      if (act === "unblock") { b.disabled = true; await F.unblock(id); toast(`${firstName(b.dataset.name)} is unblocked`); }
      if (act === "mylink") return sendMyLink();
      if (act === "myqr") return showMyLink();
    } catch (e) { toast(e.message, 5000); }
    people();
  });
  const before = JSON.stringify(held);
  if (acct) F.refresh().then(next => { if (location.hash === "#people" && JSON.stringify(next) !== before) redraw(); });
}

/** My friend link to send, or as a QR code, where it can also be replaced by a new one. */
export async function sendMyLink() {
  if (!F.held().code) await F.refresh();
  return shareLink(F.myLink(), "Add me on Hagolf", "Add me on Hagolf");
}
export async function showMyLink() {
  await F.refresh();
  const renew = F.held().code ? [{ label: "Make a new link", value: "new" }] : [];
  const v = await sheet({ title: "Your friend link", lead: "Whoever scans this and taps Add is your friend straight away.", body: `${qrHtml(F.myLink())}<div class="linkbox">${esc(F.myLink())}</div>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...renew] });
  if (v !== "new") return;
  if (await confirmSheet("Make a new link?", "Whoever opens the old one can then only ask to be your friend.", { label: "Make a new link" })) {
    try { await F.newLink(); toast("New link made"); } catch (e) { toast(e.message, 5000); }
  }
  return showMyLink();
}

// ---------------------------------------------------------------- a friend's game
const GAME_KEY = id => `hagolf-game-${id}`;
const heldGame = id => { try { return JSON.parse(localStorage.getItem(GAME_KEY(id))) || null; } catch (e) { return null; } };
const keepGame = (id, g) => { try { localStorage.setItem(GAME_KEY(id), JSON.stringify(g)); } catch (e) { /* full */ } };

/** A friend's rounds as the server hands them over (their own seat only), computed like my own. */
function friendGame(id, name, G) {
  const Ms = [];
  for (const r of (G && G.rounds) || []) {
    if (isTeamFormat(r.format) || isMatchFormat(r.format)) continue;
    const course = courseOf(r.course, G.courses);
    if (!course) continue;
    const entry = { id, name, hi: r.seat.hi, tee: r.seat.tee, gender: r.seat.gender, courseHandicap: r.seat.courseHandicap, group: 1, fromHole: r.seat.fromHole, penalties: r.seat.penalties };
    try { Ms.push(buildRound(null, r, [entry], r.scores.map(([hole, strokes]) => ({ id, hole, strokes })), course)); }
    catch (e) { console.warn("friend round left out", r.id, e.message); }
  }
  return gameOf(Ms, id);
}

/** Their latest rounds: the ones we played together open; the rest are theirs and only listed. */
function latestRounds(G, id) {
  const rows = ((G && G.rounds) || []).slice(0, 12).map(r => {
    const c = courseOf(r.course, G.courses);
    const mine = S.getRound(r.id);
    const M = mine ? safeCompute(computeLeaving, mine, true) : null;
    const x = M && M.players.find(q => q.id === id);
    const body = `<div><div class="name">${esc(c ? courseTitle(c) : r.name)}</div><div class="muted small">${esc(fmtDate(r.date))}${x ? ` · ${x.pts} pts` : ""}</div></div>`;
    return mine ? `<a href="#review/${r.id}">${body}<span class="chev">›</span></a>` : `<div>${body}</div>`;
  }).join("");
  return rows ? `<h2>Latest rounds</h2><div class="list">${rows}</div>` : "";
}

const TOPICS = [["scoring", "Scoring"], ["trends", "Trends"]];

/** One account: a friend, with their game, or somebody in a society with me. */
export async function person(id, topic) {
  if (!id) return go("#people");
  const me = S.myAccount();
  if (id === me) return go("#me");
  const f = F.friendById(id);
  const held = F.held();
  const incoming = held.incoming.find(p => p.id === id), outgoing = held.outgoing.find(p => p.id === id), blocked = held.blocked.some(p => p.id === id);
  const contacts = S.players().filter(p => p.linkedAccount === id);
  const name = F.nameOf(id) || (N.held().find(n => n.account_id === id && n.name) || {}).name || "Somebody";
  const first = firstName(name);
  const on = TOPICS.some(([k]) => k === topic) ? topic : "scoring";
  const mine = S.me();
  const together = mine ? S.rounds().filter(r => r.status === "done" && r.entries.some(e => e.playerId === mine.id) && r.entries.some(e => S.identityOf(e.playerId) === id || e.accountId === id)) : [];
  const roundRow = r => {
    const M = safeCompute(computeLeaving, r);
    const them = M ? M.players.find(p => p.id === id || contacts.some(c => c.id === p.id) || (r.entries.find(e => e.playerId === p.id) || {}).accountId === id) : null;
    const us = M && mine ? M.players.find(p => p.id === mine.id) : null;
    const loop = roundLoop(r);
    return `<a href="#review/${r.id}"><div><div class="name">${esc(roundClub(r))}</div><div class="muted small">${loop ? `${esc(loop)} · ` : ""}${esc(fmtDate(r.date))}${them ? ` · ${esc(first)} ${them.pts} pts` : ""}${us ? ` · you ${us.pts} pts` : ""}</div></div><span class="chev">›</span></a>`;
  };
  const draw = (G, keep) => page(name, `
    <div class="person">${avatar(name, "big", F.lookOf(id))}<div class="who"><div class="name">${esc(name)}</div><div class="handle">${f ? esc(friendSub(f)) : incoming ? "wants to be your friend" : outgoing ? "asked, waiting for them" : blocked ? "blocked" : "not a friend yet"}</div></div></div>
    ${incoming ? `<div class="btnrow"><button class="btn primary" data-act="accept">Accept</button><button class="btn" data-act="decline">No</button></div>` : ""}
    ${!f && !incoming && !outgoing && !blocked && A.signedIn() ? `<div class="btnrow"><button class="btn primary" data-act="request">${ICONS.friend} Add as a friend</button></div>` : ""}
    ${f ? `${subtabs(TOPICS.map(([k, label]) => `<button data-act="tab" data-t="${k}" class="${k === on ? "on" : ""}">${label}</button>`).join(""))}
      ${G ? gameBody(friendGame(id, name, G), on, first) : `<p class="muted center" style="margin:30px 0">Loading ${esc(first)}'s rounds…</p>`}
      ${on === "scoring" && G ? latestRounds(G, id) : ""}` : ""}
    ${together.length ? `<h2>Rounds together</h2><div class="list">${together.map(roundRow).join("")}</div>` : ""}
    ${f ? `<div class="list" style="margin-top:18px">
      <button data-act="invite"><span class="lead">${ICONS.trophy}<div><div class="name">Invite to a society</div></div></span><span class="chev">›</span></button>
      <button data-act="sharecard"><span class="lead">${ICONS.card}<div><div class="name">Send ${esc(first)} a card</div></div></span><span class="chev">›</span></button>
    </div>` : ""}
    ${A.signedIn() ? `<div class="btnrow" style="margin-top:24px">${f ? `<button class="btn danger" data-act="remove">Remove friend</button>` : outgoing ? `<button class="btn" data-act="decline">Cancel</button>` : ""}
      ${blocked ? `<button class="btn" data-act="unblock">Unblock</button>` : `<button class="btn danger" data-act="block">Block</button>`}<button class="btn" data-act="report">Report</button></div>` : ""}`,
    { back: "#people", keepScroll: keep });
  const onClick = async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    try {
      if (act === "tab") return go(b.dataset.t === "scoring" ? `#person/${id}` : `#person/${id}/${b.dataset.t}`);
      if (act === "request") { const r = await F.request(id); toast(r.state === "accepted" ? "You are now friends" : "Asked"); return person(id); }
      if (act === "accept") { await F.accept(id); toast("You are now friends"); return person(id); }
      if (act === "decline") { await F.decline(id); return person(id); }
      if (act === "remove") { if (await confirmSheet(`Remove ${first}?`, "You stop seeing each other's numbers. You can add each other again any time. Your old friend link then only asks you.", { label: "Remove", danger: true })) { await F.remove(id); go("#people"); } return; }
      if (act === "block") { if (await confirmSheet(`Block ${first}?`, "They cannot find you, ask you or share cards with you. Neither of you can join the other's events or cards. They are not told. Rounds you played together and societies you are both in are unchanged. Your old friend link then only asks you.", { label: "Block", danger: true })) { await F.block(id); go("#people"); } return; }
      if (act === "unblock") { b.disabled = true; await F.unblock(id); toast(`${first} is unblocked`); return person(id); }
      if (act === "report") return reportSheet({ kind: "person", id }, name);
      if (act === "invite") {
        const gs = S.leagues();
        if (!gs.length) return toast("You have no society to invite them to yet");
        const v = await sheet({ title: `Invite ${first} to`, body: `<div class="list">${gs.map(g => `<button data-act="${esc(g.id)}" data-sheet-act><span class="lead">${ICONS.trophy}<div><div class="name">${esc(g.name)}</div></div></span><span class="chev">›</span></button>`).join("")}</div>`, actions: [{ label: "Cancel", value: "no" }] });
        if (v && v !== "no") { await F.inviteFriend(v, id); toast("Invited"); }
        return;
      }
      if (act === "sharecard") {
        const rs = S.rounds().filter(r => r.status === "done" && S.iPlayed(r)).slice(0, 30);
        if (!rs.length) return toast("No finished card of yours to send yet");
        const v = await sheet({ title: `Send ${first} a card`, body: `<div class="list">${rs.map(r => `<button data-act="${esc(r.id)}" data-sheet-act><div><div class="name">${esc(roundClub(r))}</div><div class="muted small">${roundLoop(r) ? `${esc(roundLoop(r))} · ` : ""}${esc(fmtDate(r.date))}</div></div><span class="chev">›</span></button>`).join("")}</div>`, actions: [{ label: "Cancel", value: "no" }] });
        if (v && v !== "no") { await F.shareRound(v, [id]); toast("Sent"); }
      }
    } catch (e) { toast(e.message, 5000); }
  };
  const show = (G, keep = false) => { draw(G, keep); bind(onClick); };
  show(f ? heldGame(id) : null, !!topic);
  if (!f || !A.signedIn()) return;
  try {
    const G = await F.game(id);
    keepGame(id, G);
    if (location.hash.startsWith(`#person/${id}`)) show(G, true);
  } catch (e) { if (!heldGame(id)) toast(e.message, 5000); }
}

/** Whether a name on my cards can still be sent its rounds: never one on Hagolf already, nor an erased golfer's placeholder. */
export const sendable = p => !p.linkedAccount && p.name !== REMOVED;

/** A name on my cards gets its own link: opening it and tapping "These are mine" makes those rounds theirs. */
export async function sendTheirRounds(p) {
  try {
    const r = await F.contactLink(p.id);
    await shareLink(r.url, "Your rounds on Hagolf", `${firstName(p.name)}, the rounds I kept for you on Hagolf`);
  } catch (e) { toast(e.message, 5000); }
}

/** A contact on my cards: how their holes go, where they stand, every round, and the place their name and index are edited. */
export function player(id, sub = "") {
  const p = S.state.players.find(x => x.id === id && !x.deleted);
  // a league collapses a claimed contact into the account that claimed it, so an id from a board is as often
  // an account as a contact: send it to the page that knows about it rather than dropping it on the friends tab
  if (!p) return S.players().some(x => x.linkedAccount === id) || id === S.myAccount() ? person(id) : go("#people");
  const me = S.me();
  const isMe = !!me && me.id === p.id;
  const rs = playerRounds(p.id, sameGolfers(p));
  // a match is won on holes, so its strokes and points stay out of the numbers below
  const golf = rs.filter(o => !isMatchFormat(o.r.format));
  const game = gameOf(golf.map(o => o.M), p.id), G = game.p;
  const first = firstName(p.name);
  const shown = p.name === REMOVED ? shownNames([p]).get(p.id) : p.name;
  const back = `#player/${esc(id)}`;
  if (sub === "numbers") {
    const career = statSummary(statHolesOf(golf, p.id));
    const nines = ninesPlayerBlock(S.roundsOf(p.id), p.id, isMe ? "you" : first);
    page(`${isMe ? "Your" : `${first}'s`} numbers`, G ? plainTips(`${shotsBody(career, golf.map(o => o.M), p.id, "everyone else on the card")}${nines}${gameBody(game, "holes")}${gameBody(game, "habits")}`)
      : `<p class="muted center" style="margin:30px 0">No finished rounds yet.</p>`, { back });
    return;
  }
  const leagueLines = S.leagues().map(g => {
    const { Ms, members } = leagueResults(g);
    const kind = S.cleanFormats(g.formats)[0];
    const row = standingsFor(g, Ms, members, kind).rows.find(r => r.id === S.identityOf(p.id) || r.id === p.id);
    return row ? `<a href="#league/${g.id}/p/${esc(row.id)}"><span class="lead">${ICONS.leagues}<div><div class="name">${esc(g.name)}</div><div class="muted small">${placeOrdinal(row)} · ${esc(standingValue(kind, row))}</div></div></span><span class="chev">›</span></a>` : "";
  }).filter(Boolean).join("");
  const ring = G ? `<div class="card statcard"><div class="dwrap">${donut(G.counts, `${pct(parOrBetter(G), G.holes)}%`, "par or better")}${donutKey(G.counts, G.played, "round")}</div>
    <p class="muted small statfoot">${plural(G.holes, "hole")} · ${fix(G.avgPts)} pts a round${G.played > 1 ? ` · best ${G.bestPts}` : ""}</p></div>` : "";
  const list = rs.map(({ r, M, x, seat }) => {
    const where = [roundClub(r), roundLoop(r)].filter(Boolean).join(", ");
    // playerRounds has the golfer's seat answer to the golfer's id on M
    const won = matchFor(M, { ...seat, playerId: x.id }, r);
    if (won) return figRow(`#review/${r.id}`, fmtDate(r.date), esc(won.margin), won.word.toLowerCase(), `${where} · ${won.against} · match play`);
    return figRow(`#review/${r.id}`, fmtDate(r.date), x.pts, "pts", `${where} · ${x.stied ? "T" : ""}${ordinal(x.splace)} of ${M.field}${x.gross !== null ? ` · gross ${x.gross} ${fmtToPar(x.topar)}` : " · no return"}${x.statline.any ? ` · ${statLine(x.statline)}` : ""}`);
  }).join("");
  const linkedTo = p.linkedAccount && !isMe ? F.friendById(p.linkedAccount) : null;
  const ownName = !isMe && A.signedIn() && p.owner === S.myAccount();
  page(isMe ? "My rounds" : firstName(shown), `
    <div class="person">${avatar(p.name, "big", isMe ? F.lookOf(S.myAccount()) : linkedTo && linkedTo.look)}<div class="who"><div class="name">${esc(shown)}</div><div class="handle">${p.hi !== null && p.hi !== undefined ? `index ${fmtIndex(Number(p.hi))} · ` : ""}${plural(rs.length, "round")}${linkedTo ? ` · <a href="#person/${esc(p.linkedAccount)}">friend</a>` : ""}</div></div></div>
    ${ring}
    ${leagueLines || G ? `<div class="list">${leagueLines}${G ? `<a href="${back}/numbers"><span class="lead">${ICONS.chart}<div><div class="name">Numbers</div><div class="muted small">shots, nines, holes by par, habits</div></div></span><span class="chev">›</span></a>` : ""}</div>` : ""}
    <h2>${ICONS.card}Rounds</h2>
    ${list ? `<div class="rows">${list}</div>` : `<p class="muted center">No finished rounds yet.</p>`}
    ${ownName && p.linkedAccount ? `<div class="rows foot"><button class="hrow" data-act="not-them"><span class="t"><b>Not ${esc(first)}?</b><span>Unlink the account these rounds went to</span></span><span class="chev">›</span></button></div>` : ""}
    ${isMe ? "" : `<details class="card fold" style="margin-top:18px"><summary>Name, index and rating</summary>
      <form class="form open" id="pform"><label>Name<input name="name" maxlength="80" value="${esc(p.name)}" autocapitalize="words" required></label>
        <div class="two"><label>Handicap index<input name="hi" inputmode="decimal" value="${p.hi !== null && p.hi !== undefined ? fmtIndex(Number(p.hi)) : ""}"></label>
        <label>Rating<select name="gender"><option value="m" ${p.gender !== "f" ? "selected" : ""}>Men's</option><option value="f" ${p.gender === "f" ? "selected" : ""}>Women's</option></select></label></div>
        <div class="two"><button class="btn primary" type="submit">Save</button>${rs.length ? "" : `<button class="btn danger" type="button" data-act="del-player">Delete</button>`}</div></form></details>`}`,
    { back: isMe ? "#me" : "#people", actions: ownName && sendable(p) ? iconBtn("send-rounds", "share", `Send ${first} their rounds`) : "" });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "send-rounds") return sendTheirRounds(p);
    if (b.dataset.act === "not-them") {
      if (!await confirmSheet(`Not ${first}?`, `The account you linked stops being ${first} on your cards: those rounds go back to the name, and you stop being friends.`, { label: "Unlink", danger: true })) return;
      try { await F.contactUnlink(p.id); toast("Back to just a name"); await Y.resync(); player(id); } catch (e) { toast(e.message, 5000); }
    }
    if (b.dataset.act === "del-player" && await confirmSheet("Delete this player?", "They go from your address book on every phone.", { label: "Delete", danger: true })) { S.deletePlayer(p.id); go("#people"); }
  });
  const pform = document.getElementById("pform");
  if (pform) pform.addEventListener("submit", ev => {
    ev.preventDefault();
    const f = ev.target, raw = f.hi.value.trim(), hi = raw ? parseHI(raw) : null;
    if (raw && !hiOk(hi)) return toast("Handicap index between +10 and 54");
    const other = S.findPlayer(f.name.value);
    if (other && other.id !== p.id) return toast("Another player already has that name");
    if (hi !== p.hi) p.hiUpdated = new Date().toISOString();
    p.hi = hi; p.gender = f.gender.value;
    if (f.name.value.trim() !== p.name) S.renamePlayer(p, f.name.value); else { S.touch("players", p); S.save(); }
    toast("Saved"); player(id);
  });
}
