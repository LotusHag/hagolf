// Play: the first tab, and the front door. One big button, and under it only what you can act on now: the round
// you are in, a card somebody put you on, and your society's day. Everything else lives on the other tabs.
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import * as N from "../notify.js";
import * as F from "../social.js";
import { page, bind, esc, go, ui, plural, firstName, ordinal, courseTitle, courseBy, roundStatus, resumeHash, panel, leagueBadge, sheet, toast, atDoor, ICONS, shortDate, monthShort, roundName, roundPlace } from "../ui.js";
import { handicapFor, soFar, computeLeaving, netBoard, groupRanking, fmtIndex, FORMATS_ROUND, PLAY_GROUPS, PLAY_KINDS, kindOf, isMatchFormat, matchesOf, cardTwins, inSeatOrder } from "../model.js";
import { leagueResults, standingsFor, dayIs } from "./formats.js";
import { noteLine } from "./updates.js";
import { comingUp, eventRow, newEvent, settingUp } from "./event.js";
import { pchOf } from "./players.js";
import { placed } from "../flights.js";

// the kinds a new card offers; stroke stays only for society stroke days and older cards
export const ROUND_FORMATS = PLAY_KINDS;
export const formatLabel = k => (FORMATS_ROUND.find(f => f.key === k) || FORMATS_ROUND[0]).label;
/** The format a casual card starts in: the last one picked, if it is still on offer. A society's stroke day is not. */
export const offeredFormat = k => k !== "stroke" && FORMATS_ROUND.some(f => f.key === k) ? k : "stableford";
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

/** Why the server refused a change, with a card it names by its id named as the card is: "round 5bea…" reads "The Goons Dusk". */
export const refusalText = reason => String(reason || "").replace(/\bround ([0-9a-z][\w-]{7,})/gi, (all, id) => { const r = S.getRound(id); return r ? roundName(r) : "a card"; });

/** A card as its matches are read: seats in name order, so a side's names come out the same on every phone. */
export const matchRound = r => {
  const m = S.toModelRound(r);
  return { ...m, entries: [...m.entries].sort((a, b) => String(a.name).localeCompare(String(b.name))), final: false };
};

export function liveLine(r) {
  if (r.status !== "scoring") return "";
  if (isMatchFormat(r.format)) {
    const c = courseBy(r.course);
    try {
      const seat = S.mySeat(r), ms = c ? matchesOf(c, matchRound(r)) : [];
      const m = ms.length === 1 ? ms[0] : seat ? ms.find(x => x.group === S.groupOf(seat)) : null;
      return m && m.thru ? `<div class="live">${esc(m.result || m.status)}</div>` : "";
    } catch (e) { return ""; }
  }
  const L = liveBoard(r, null, { strokes: pointsHidden(r) });
  const v = x => x.main.replace(/ (match pts?|pts?|net)$/, "");
  // a golfer who has not started has no place yet
  const on = L ? L.rows.filter(x => x.place) : [];
  return on.length && L.through ? `<div class="live">through ${L.through} · ${on.slice(0, 3).map(x => `${x.tied ? "T" : ""}${x.place}. ${esc(firstName(x.name))}${x.twin ? ` (${x.twin})` : ""} <b>${v(x)}</b>`).join(" · ")}</div>` : "";
}

/** A round in progress as a card. */
export const nowCard = r => `<a class="now" href="${resumeHash(r)}"><div class="k">${r.status === "scoring" ? "Playing now" : "Being set up"} · ${esc(formatLabel(r.format))}</div><div class="name">${esc(roundName(r))}</div>
    <div class="small" style="opacity:.85">${esc([roundPlace(r, courseBy(r.course)), roundStatus(r)].filter(Boolean).join(" · "))}</div>${liveLine(r)}<span class="cta">${r.status === "scoring" ? "Continue scoring ›" : "Add players ›"}</span></a>`;

/** A date as the day over the month, the way a diary prints it. */
export const dayBlock = d => {
  const t = d ? new Date(`${d}T12:00:00`) : null;
  return t && !isNaN(t) ? `<span class="dblock"><b>${t.getDate()}</b><small>${monthShort(t)}</small></span>` : `<span class="dblock"><b>–</b></span>`;
};

/** The one quiet line under the button: what you play off, and where you stand in your first society. */
function glance() {
  const a = A.account(), me = S.me();
  const hi = a && a.hi !== null && a.hi !== undefined ? a.hi : me ? S.currentIndex(me) : null;
  const bits = [];
  if (hi !== null && hi !== undefined) bits.push(`index ${fmtIndex(Number(hi))}`);
  const g = S.leagues()[0];
  if (g && me) {
    try {
      const { Ms, members } = leagueResults(g);
      const kind = S.cleanFormats(g.formats)[0];
      const row = standingsFor(g, Ms, members, kind).rows.find(r => r.id === S.myAccount() || r.id === S.identityOf(me.id) || r.id === me.id);
      if (row) bits.push(`${g.name} ${ordinal(row.place)}`);
    } catch (e) { /* a society with nothing in it yet */ }
  }
  return bits.length ? `<a class="glance" href="#me">${esc(bits.join(" · "))} ›</a>` : "";
}

/** Today's day cards in my societies, which I can come onto with one tap. */
function societyDays() {
  const today = S.today();
  const mine = new Set(S.leagues().map(g => g.id));
  return S.rounds().filter(r => r.leagueId && mine.has(r.leagueId) && r.date === today && r.status !== "done");
}

/** A card somebody put me on is no longer waiting on me once it is played: finished, gone, left, or its event over. */
function over(n) {
  if (n.kind !== "round_seated") return false;
  const r = S.state.rounds.find(x => x.id === n.ref);
  return !!r && (r.deleted || S.leftCard(r) || (r.eventId ? S.eventRounds(r.eventId).every(x => x.status === "done") : r.status === "done"));
}
/** Someone wants me on a card, or a seat on one may be mine. */
const asks = () => N.held().filter(n => !n.seen && ["round_seated", "league_invite"].includes(n.kind) && !over(n));

const onHome = () => ["", "#", "#home"].includes(location.hash);
const BECAUSE = { friend: "a friend kept it", society: "you share a society", card: "you have played together", index: "a handicap like yours" };

/**
 * Golfers on cards I can see who may be me: asked once a session, and a golfer turned down on this phone is not
 * asked about again. Nothing is claimed until I tick the cards.
 */
function maybeMe() {
  if (!A.signedIn()) return [];
  if (ui.maybeMe === undefined) {
    ui.maybeMe = [];
    F.suggestions().then(r => { ui.maybeMe = r.suggestions || []; if (ui.maybeMe.length && onHome()) home(); }).catch(() => {});
  }
  const no = new Set(S.state.settings.notMe || []);
  return ui.maybeMe.filter(x => !no.has(x.golfer) && x.cards.some(c => !c.taken));
}

/**
 * The people I played with lately who have an account and are not my friends yet, nor asked either way: offered as
 * friends once, here, after the round, rather than made friends by playing. "No" is remembered on this phone.
 */
function friendOffers() {
  const me = S.myAccount();
  if (!me) return [];
  const H = F.held();
  const known = new Set([...H.friends, ...H.incoming, ...H.outgoing, ...H.blocked].map(x => x.id));
  const no = new Set(S.state.settings.friendNo || []);
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
  const out = new Map();
  for (const r of S.rounds()) {
    if (r.status !== "done" || (r.date || "") < since || !S.mySeat(r)) continue;
    for (const e of r.entries) if (e.accountId && e.accountId !== me && !known.has(e.accountId) && !no.has(e.accountId) && !out.has(e.accountId)) out.set(e.accountId, { id: e.accountId, name: e.name, date: r.date });
  }
  return [...out.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
}

const twoButtons = (yes, no, id, labels = ["Add", "No"]) => `<span class="btnrow" style="margin:0;flex:none"><button class="btn small primary" data-act="${yes}" data-g="${esc(id)}">${labels[0]}</button><button class="btn small" data-act="${no}" data-g="${esc(id)}">${labels[1]}</button></span>`;

async function takeMaybe(x) {
  const { cardsSheet, claimCard } = await import("./gate.js");
  const ticks = await cardsSheet({ title: "Were these you?", lead: `${x.name}${x.by ? ` on ${x.by}'s cards` : ""}. Tick the ones that were you.`,
    cards: x.cards.map(claimCard), ticked: false });
  if (!ticks) return;
  try {
    const r = await F.claimSuggestion(x.golfer, ticks.mine);
    toast(`${plural(r.rounds, "round")} added to yours`);
    ui.maybeMe = undefined;
    await Y.pull();
  } catch (e) { toast(e.message, 5000); }
  home();
}

export function home() {
  const rounds = S.rounds();
  // an event is on the go for me once my group has a score; until then it waits under Coming up
  const myGroupOff = r => { const s = S.mySeat(r); return !!s && r.entries.some(e => S.groupOf(e) === S.groupOf(s) && e.scores.some(v => v !== null)); };
  // a card I left is no card to carry on with, though a seat I played keeps it readable as my round
  const open = rounds.filter(r => r.status !== "done" && !S.leftCard(r) && (S.iPlayed(r) || S.isScorer(r)) && (!r.event || myGroupOff(r)));
  const events = comingUp().filter(r => !open.includes(r));
  const days = societyDays().filter(r => !open.includes(r) && !r.event);
  const banners = [];
  if (Y.sync.status === "error") banners.push(`<button class="banner warn" data-act="retry">Couldn't sync: ${esc(Y.sync.error || "")}. Tap to retry.</button>`);
  // a change the server will never take is said until it is looked at, not only until the next push goes through
  const refused = S.state.quarantine.filter(q => q.at > (S.state.settings.refusedSeen || ""));
  if (refused.length) banners.push(`<button class="banner warn" data-act="refused-seen">The server refused ${plural(refused.length, "change")} from this phone: ${esc(refusalText(refused[refused.length - 1].reason))}. Got it</button>`);
  if (Y.sync.status === "signedout") banners.push(`<a class="banner warn" href="#welcome">Signed out. Everything is kept on this phone; sign in to keep syncing.</a>`);
  if (window.__updateReady) banners.push(`<button class="banner accent" data-act="update">A new version is ready. Tap to reload.</button>`);
  if (S.state.settings.movedSeen !== 2 && rounds.length) banners.push(`<div class="banner accent moved"><b>Things moved.</b> Your rounds and numbers are under Me now, below your golfer, bag and friends; settings are a tap in from there. Dale's Daily and games against friends are in the new Arcade. <button class="btn small" data-act="moved-ok">Got it</button></div>`);
  const cur = open[0];
  const hero = cur
    ? `<a class="playbtn cont" href="${resumeHash(cur)}"><span class="pk">${esc(formatLabel(cur.format))} · ${esc(roundName(cur))}</span><b>${cur.status === "scoring" ? `Continue · hole ${Math.min(S.holeOf(cur) + 1, (courseBy(cur.course) || {}).n || 18)}` : "Continue"}</b>${liveLine(cur)}</a>
       <button class="btn wide" data-act="play">${ICONS.plus} Start another round</button>`
    : `<button class="playbtn" data-act="play"><b>Play</b><span class="pk">Stroke play, Stableford, match play or scramble</span></button>`;
  const others = open.slice(1);
  const ask = asks(), maybe = maybeMe(), wants = A.signedIn() ? F.held().incoming : [], offers = friendOffers();
  const places = N.held().filter(n => !n.seen && ["event_spot", "event_spot_given"].includes(n.kind));
  const games = N.held().filter(n => !n.seen && n.kind === "arcade_challenge");
  const waiting = [
    ...places.map(n => { const p = n.payload || {}, [eid, spot] = String(n.ref).split("|");
      return n.kind === "event_spot"
        ? `<div class="hrow"><span class="t"><b>${esc(p.event || "An event")}</b><span>${esc(["a place for you", p.by ? `from ${p.by}` : ""].filter(Boolean).join(" · "))}</span></span>${twoButtons("place", "noplace", `${eid}|${spot}`, ["Accept", "No"])}</div>`
        : `<a class="hrow" href="#series/${esc(eid)}" data-act="seen" data-key="${esc(N.keyOf(n))}"><span class="t"><b>You're in ${esc(p.event || "an event")}</b><span>see the rounds and the field</span></span><span class="chev">›</span></a>`; }),
    ...games.map(n => `<div class="hrow"><span class="t"><b>${esc(n.actor_name || "A friend")}</b><span>${n.payload && n.payload.again ? "asks for another nine in the Arcade" : "challenges you to nine holes in the Arcade"}</span></span>${twoButtons("game", "nogame", n.match_id, ["Accept", "No"])}</div>`),
    ...ask.map(n => noteLine(n)),
    ...wants.map(p => `<div class="hrow"><span class="t"><b>${esc(p.name)}</b><span>wants to be your friend</span></span>${twoButtons("accept", "decline", p.id, ["Accept", "No"])}</div>`),
    ...maybe.map(x => `<div class="hrow"><span class="t"><b>Is this you? ${esc(x.name)}</b><span>${esc([`${plural(x.cards.filter(c => !c.taken).length, "card")}${x.by ? ` kept by ${x.by}` : ""}`, BECAUSE[x.why[0]]].filter(Boolean).join(" · "))}</span></span>${twoButtons("maybe", "notme", x.golfer, ["Look", "Not me"])}</div>`),
    ...offers.map(o => `<div class="hrow"><span class="t"><b>Add ${esc(firstName(o.name))} as a friend?</b><span>you played together ${esc(shortDate(o.date))}</span></span>${twoButtons("befriend", "nofriend", o.id)}</div>`),
  ];
  const setup = settingUp();
  page("Hagolf", `
    ${banners.join("")}
    <section class="playhero">${hero}${glance()}</section>
    ${events.length || setup ? panel("flag", "Coming up", `<div class="rows">${setup}${events.map(eventRow).join("")}<button class="hrow more" data-act="new-event"><span class="t"><b>New event</b><span>A day for a group: the field, tee times, the draw and a live board</span></span></button></div>`) : ""}
    ${others.length ? panel("play", "Also on the go", `<div class="rows">${others.map(r => `<a class="hrow" href="${resumeHash(r)}"><span class="t"><b>${esc(roundName(r))}</b><span>${esc(formatLabel(r.format))} · ${esc(roundStatus(r))}</span></span><span class="chev">›</span></a>`).join("")}</div>`) : ""}
    ${waiting.length ? panel("friend", "Waiting on you", `<div class="rows">${waiting.join("")}</div>`) : ""}
    ${days.length ? panel("leagues", "Today in your society", `<div class="rows">${days.map(r => {
      const g = S.getLeague(r.leagueId), seated = !!S.mySeat(r);
      return `<div class="hrow lead">${leagueBadge(g)}<span class="t"><b>${esc(g ? g.name : r.name)}</b><span>${esc([courseTitle(courseBy(r.course) || { name: r.course }), dayIs(r), plural(r.entries.filter(e => e.role !== "team").length, "player")].filter(Boolean).join(" · "))}</span></span>
        ${seated ? `<a class="btn small" href="${resumeHash(r)}">Open</a>` : `<button class="btn small primary" data-act="dayjoin" data-rid="${esc(r.id)}">I'm playing</button>`}</div>`;
    }).join("")}</div>`) : ""}
    <p class="center quietlinks">${!rounds.length && !events.length && !days.length && !waiting.length ? `Played with someone on Hagolf? Ask them for the card's link.<br>` : ""}<button class="linkish" data-act="have-link">Have a link or a code?</button>${events.length || setup ? "" : ` · <button class="linkish" data-act="new-event">New event</button>`}${atDoor() ? ` · <a href="#get">Put Hagolf on this phone</a>` : ""}</p>`,
    { back: "", tabs: "home", brand: "center" });
  if (ui.playSheet) { ui.playSheet = false; formatSheet(); }
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "play") return formatSheet();
    if (act === "retry") { await Y.pushAndPull(); return home(); }
    if (act === "update") { if (window.__updateWorker) window.__updateWorker.postMessage("skipWaiting"); return; }
    if (act === "moved-ok") { S.setSetting("movedSeen", 2); return home(); }
    if (act === "refused-seen") { S.seeRefusals(); return home(); }
    if (act === "have-link") return haveLink();
    if (act === "new-event") return newEvent();
    if (act === "dayjoin") { const { joinDay } = await import("./together.js"); return joinDay(b.dataset.rid); }
    if (act === "maybe") return takeMaybe(ui.maybeMe.find(x => x.golfer === b.dataset.g));
    if (["accept", "decline", "befriend"].includes(act)) {
      b.disabled = true;
      try { await (act === "accept" ? F.accept : act === "decline" ? F.decline : F.request)(b.dataset.g); } catch (e) { toast(e.message, 5000); }
      if (act === "befriend") toast("Asked");
      return home();
    }
    if (act === "place" || act === "noplace") {
      const [eid, spot] = b.dataset.g.split("|"), key = `event_spot|${eid}|${spot}`;
      b.disabled = true;
      try {
        if (act === "place") { await F.acceptPlace(eid, spot); await Y.resync(); toast("You're in"); }
        else await F.declinePlace(eid, spot);
        N.drop(key);
      } catch (e) {
        toast(e.message, 5000);
        // the event or the place is gone: the notice goes with it rather than asking again
        if (e.status === 404) { N.drop(key); return home(); }
      }
      return act === "place" && S.getEvent(eid) ? go(`#series/${eid}`) : home();
    }
    if (act === "game" || act === "nogame") {
      b.disabled = true;
      try { await A.api(`/arcade/${encodeURIComponent(b.dataset.g)}/${act === "game" ? "accept" : "decline"}`, {}); } catch (e) { toast(e.message, 5000); }
      N.drop(`arcade_challenge|${b.dataset.g}`);
      return act === "game" ? go(`#arcade/${b.dataset.g}`) : home();
    }
    if (act === "seen") { N.markSeen([b.dataset.key]); return; }
    if (act === "nofriend") { S.setSetting("friendNo", [...new Set([...(S.state.settings.friendNo || []), b.dataset.g])].slice(-200)); return home(); }
    if (act === "notme") { S.setSetting("notMe", [...new Set([...(S.state.settings.notMe || []), b.dataset.g])].slice(-200)); return home(); }
  });
}

/**
 * How are you playing? One tap: every kind, under the group it belongs to (how the ball is played), and the card
 * opens on it. The last kind played is lit. Strokes or points inside a kind is the round's Options, strokes first.
 */
export async function formatSheet() {
  const on = kindOf(offeredFormat(S.state.settings.lastFormat));
  const more = PLAY_GROUPS.find(g => g.key === "more");
  const v = await sheet({ title: "How are you playing?", body: `${PLAY_GROUPS.filter(g => g.kinds.length && g !== more).map(g => `<p class="pickline">${esc(g.label)}</p>
    <div class="fmtgrid">${g.kinds.map(k => `<button class="fmttile ${k.key === on ? "on" : ""}" data-sheet="${k.key}"><b>${esc(k.label)}</b><small>${esc(k.blurb)}</small></button>`).join("")}</div>`).join("")}
    <div class="fmtgrid rows"><button class="fmttile ${more.kinds.some(k => k.key === on) ? "on" : ""}" data-sheet="more"><b>More</b><small>${esc(more.blurb)}</small></button></div>
    <p class="center"><a class="linkish" href="#scan" data-sheet="scan">Scan a paper card instead ›</a></p>` });
  if (!v) return;
  if (v === "scan") return go("#scan");
  if (v === "more") return moreSheet();
  S.setSetting("lastFormat", v);
  ui.eventFor = null;
  go(`#new`);
}

/** The fifth tile: every other way of playing, one tile a row, as many as the list holds. */
async function moreSheet() {
  const on = kindOf(offeredFormat(S.state.settings.lastFormat)), more = PLAY_GROUPS.find(g => g.key === "more");
  const v = await sheet({ title: more.label, body: `<div class="fmtgrid rows">${more.kinds.map(k => `<button class="fmttile ${k.key === on ? "on" : ""}" data-sheet="${k.key}"><b>${esc(k.label)}</b><small>${esc(k.blurb)}</small></button>`).join("")}</div>` });
  if (!v) return;
  S.setSetting("lastFormat", v);
  ui.eventFor = null;
  go(`#new`);
}

/** A link or a code pasted in: an installed iPhone app cannot catch links, so this is how an invite reaches it. */
export async function haveLink() {
  const v = await sheet({ title: "Have a link or a code?", lead: "Paste an invite link, or type the code you were given.",
    body: `<form id="linkf"><input name="v" autocomplete="off" autocapitalize="off" placeholder="https://… or a 10-letter code"></form>`,
    actions: [{ label: "Open it", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }],
    onOpen: (el, close) => { const f = el.querySelector("#linkf"); f.v.focus(); f.addEventListener("submit", e => { e.preventDefault(); window.__linkV = f.v.value; close("ok"); }); el.querySelector("[data-sheet=ok]").addEventListener("click", () => { window.__linkV = f.v.value; }, { once: true }); } });
  const text = String(window.__linkV || "").trim();
  window.__linkV = null;
  if (v !== "ok" || !text) return;
  const hash = text.includes("#") ? text.slice(text.indexOf("#")) : null;
  if (hash && /^#(j|join|add|you|board|card|ev|addemail|live)\//.test(hash)) return go(hash);
  if (/^[a-z0-9]{10}$/i.test(text)) return go(`#j/${text.toLowerCase()}`);
  if (/^[A-Za-z0-9_-]{20,}$/.test(text)) return go(`#join/${text}`);
  toast("That doesn't look like a Hagolf link or code");
}
