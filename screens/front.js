// What the first page has to say apart from the society itself: what went wrong, what waits on me, what else is on.
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import { LEGAL_CHANGED } from "./legal.js";
import * as N from "../notify.js";
import * as F from "../social.js";
import { redraw, esc, go, ui, plural, firstName, courseTitle, courseBy, roundStatus, resumeHash, panel, leagueBadge, toast, atDoor, shortDate, monthShort, roundName, roundPlace } from "../ui.js";
import { PLAY_KINDS, isMatchFormat, matchesOf } from "../model.js";
import { dayIs, formatLabel } from "./formats.js";
import { openRounds } from "./log.js";
import { noteLine } from "./updates.js";
import { comingUp, eventRow, settingUp } from "./event.js";
import { matchRound, liveBoard, pointsHidden } from "./liveboard.js";

// the kinds a new card offers; stroke stays only for society stroke days and older cards
export const ROUND_FORMATS = PLAY_KINDS;

/** Why the server refused a change, with a card it names by its id named as the card is: "round 5bea…" reads "The Goons Dusk". */
export const refusalText = reason => String(reason || "").replace(/\bround ([0-9a-z][\w-]{7,})/gi, (all, id) => { const r = S.getRound(id); return r ? roundName(r) : "a card"; });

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
  return on.length && L.through ? `<div class="live">${on.slice(0, 3).map(x => `${esc(firstName(x.name))}${x.twin ? ` (${x.twin})` : ""} <b>${v(x)}</b>`).join(", ")}</div>` : "";
}

/** A round in progress as a card. */
export const nowCard = r => `<a class="now" href="${resumeHash(r)}"><div class="k">${r.status === "scoring" ? "Playing now" : "Being set up"}, ${esc(formatLabel(r.format))}</div><div class="name">${esc(roundName(r))}</div>
    <div class="small" style="opacity:.85">${esc([roundPlace(r, courseBy(r.course)), roundStatus(r)].filter(Boolean).join(", "))}</div>${liveLine(r)}<span class="cta">${r.status === "scoring" ? "Continue scoring" : "Add players"}</span></a>`;

/** A date as the day over the month, the way a diary prints it. */
export const dayBlock = d => {
  const t = d ? new Date(`${d}T12:00:00`) : null;
  return t && !isNaN(t) ? `<span class="dblock"><b>${t.getDate()}</b><small>${monthShort(t)}</small></span>` : `<span class="dblock"><b>–</b></span>`;
};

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
    F.suggestions().then(r => { ui.maybeMe = r.suggestions || []; if (ui.maybeMe.length && onHome()) redraw(); }).catch(() => {});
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
  redraw();
}

/** What went wrong or changed, said until it is looked at. */
function bannerList(rounds) {
  const banners = [];
  if (Y.sync.status === "error") banners.push(`<button class="banner warn" data-act="retry">Couldn't sync: ${esc(Y.sync.error || "")}. Tap to retry.</button>`);
  // a change the server will never take is said until it is looked at, not only until the next push goes through
  const refused = S.state.quarantine.filter(q => q.at > (S.state.settings.refusedSeen || ""));
  if (refused.length) banners.push(`<button class="banner warn" data-act="refused-seen">The server refused ${plural(refused.length, "change")} from this phone: ${esc(refusalText(refused[refused.length - 1].reason))}. Got it</button>`);
  if (Y.sync.status === "signedout") banners.push(`<a class="banner warn" href="#welcome">Signed out. Everything is kept on this phone; sign in to keep syncing.</a>`);
  if (window.__updateReady) banners.push(`<button class="banner accent" data-act="update">A new version is ready. Tap to reload.</button>`);
  if (S.state.settings.movedSeen !== 3 && rounds.length) banners.push(`<div class="banner accent"><b>The games have their own apps now.</b> Dale's Daily has the day's nine holes, the Grind and your 1v1s, with this account and these friends. Cart Racer is an app by itself. <div class="btnrow"><a class="btn small" href="https://dales.hagolf.app">Dale's Daily</a><a class="btn small" href="https://cartracer.hagolf.app">Cart Racer</a><button class="btn small" data-act="moved-ok">Got it</button></div></div>`);
  if (A.signedIn() && S.state.settings.legalSeen !== LEGAL_CHANGED) banners.push(`<div class="banner accent">The terms and the privacy policy changed on ${LEGAL_CHANGED}. <div class="btnrow"><a class="btn small" href="#legal/terms">Terms</a><a class="btn small" href="#legal/privacy">Privacy</a><button class="btn small" data-act="legal-ok">Got it</button></div></div>`);
  return banners;
}

function waitingRows() {
  const ask = asks(), maybe = maybeMe(), wants = A.signedIn() ? F.held().incoming : [], offers = friendOffers();
  const places = N.held().filter(n => !n.seen && ["event_spot", "event_spot_given"].includes(n.kind));
  return [
    ...places.map(n => { const p = n.payload || {}, [eid, spot] = String(n.ref).split("|");
      return n.kind === "event_spot"
        ? `<div class="hrow"><span class="t"><b>${esc(p.event || "An event")}</b><span>${esc(["a place for you", p.by ? `from ${p.by}` : ""].filter(Boolean).join(", "))}</span></span>${twoButtons("place", "noplace", `${eid}|${spot}`, ["Accept", "No"])}</div>`
        : `<a class="hrow" href="#series/${esc(eid)}" data-act="seen" data-key="${esc(N.keyOf(n))}"><span class="t"><b>You're in ${esc(p.event || "an event")}</b><span>see the rounds and the field</span></span><span class="chev">›</span></a>`; }),
    ...ask.map(n => noteLine(n)),
    ...wants.map(p => `<div class="hrow"><span class="t"><b>${esc(p.name)}</b><span>wants to be your friend</span></span>${twoButtons("accept", "decline", p.id, ["Accept", "No"])}</div>`),
    ...maybe.map(x => `<div class="hrow"><span class="t"><b>Is this you? ${esc(x.name)}</b><span>${esc([`${plural(x.cards.filter(c => !c.taken).length, "card")}${x.by ? ` kept by ${x.by}` : ""}`, BECAUSE[x.why[0]]].filter(Boolean).join(", "))}</span></span>${twoButtons("maybe", "notme", x.golfer, ["Look", "Not me"])}</div>`),
    ...offers.map(o => `<div class="hrow"><span class="t"><b>Add ${esc(firstName(o.name))} as a friend?</b><span>you played together ${esc(shortDate(o.date))}</span></span>${twoButtons("befriend", "nofriend", o.id)}</div>`),
  ];
}

/** Another society's card today, one tap from it. */
function dayRow(r) {
  const g = S.getLeague(r.leagueId), seated = !!S.mySeat(r);
  return `<div class="hrow lead">${leagueBadge(g)}<span class="t"><b>${esc(g ? g.name : r.name)}</b><span>${esc([courseTitle(courseBy(r.course) || { name: r.course }), dayIs(r), plural(r.entries.filter(e => e.role !== "team").length, "player")].filter(Boolean).join(", "))}</span></span>
    ${seated ? `<a class="btn small" href="${resumeHash(r)}">Open</a>` : `<button class="btn small primary" data-act="dayjoin" data-rid="${esc(r.id)}">I'm playing</button>`}</div>`;
}

/** What the front page has to say apart from the society itself: banners, what waits on me, and what else is on. */
export function front(gid = null) {
  const rounds = S.rounds(), open = openRounds(), today = S.today();
  const here = r => gid && r.leagueId === gid && r.date === today;   // today in this society is the page's own card
  const events = comingUp().filter(r => !open.includes(r) && !here(r));
  const days = societyDays().filter(r => !open.includes(r) && !r.event && !here(r));
  const setup = settingUp() + (gid ? settingUp(gid) : ""), waiting = waitingRows();
  const newRow = gid ? "" : `<button class="hrow more" data-act="new-event"><span class="t"><b>New event</b><span>A day for a group: the field, tee times, the draw and a live board</span></span></button>`;
  return { cur: open[0] || null, banners: bannerList(rounds).join(""),
    waiting: waiting.length ? panel("friend", "Waiting on you", `<div class="rows">${waiting.join("")}</div>`) : "",
    others: open.length > 1 ? panel("play", "Also on the go", `<div class="rows">${open.slice(1).map(r => `<a class="hrow" href="${resumeHash(r)}"><span class="t"><b>${esc(roundName(r))}</b><span>${esc(formatLabel(r.format))}, ${esc(roundStatus(r))}</span></span><span class="chev">›</span></a>`).join("")}</div>`) : "",
    events: events.length || setup ? panel("flag", "Coming up", `<div class="rows">${setup}${events.map(eventRow).join("")}${newRow}</div>`) : "",
    days: days.length ? panel("leagues", gid ? "Today in another society" : "Today in your society", `<div class="rows">${days.map(dayRow).join("")}</div>`) : "",
    fresh: !rounds.length && !events.length && !days.length && !waiting.length,
    install: atDoor() ? `<a href="#get">Put Hagolf on this phone</a>` : "" };
}

/** The taps on what front() draws, on whichever page it stands. */
export async function frontClicks(ev) {
  const b = ev.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act;
  if (act === "retry") { await Y.pushAndPull(); return redraw(); }
  if (act === "update") { if (window.__updateWorker) window.__updateWorker.postMessage("skipWaiting"); return; }
  if (act === "moved-ok") { S.setSetting("movedSeen", 3); return redraw(); }
  if (act === "legal-ok") { S.setSetting("legalSeen", LEGAL_CHANGED); return redraw(); }
  if (act === "refused-seen") { S.seeRefusals(); return redraw(); }
  if (act === "dayjoin") { const { joinDay } = await import("./together.js"); return joinDay(b.dataset.rid); }
  if (act === "maybe") return takeMaybe(ui.maybeMe.find(x => x.golfer === b.dataset.g));
  if (["accept", "decline", "befriend"].includes(act)) {
    b.disabled = true;
    try { await (act === "accept" ? F.accept : act === "decline" ? F.decline : F.request)(b.dataset.g); } catch (e) { toast(e.message, 5000); }
    if (act === "befriend") toast("Asked");
    return redraw();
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
      if (e.status === 404) { N.drop(key); return redraw(); }
    }
    return act === "place" && S.getEvent(eid) ? go(`#series/${eid}`) : redraw();
  }
  if (act === "seen") { N.markSeen([b.dataset.key]); return; }
  if (act === "nofriend") { S.setSetting("friendNo", [...new Set([...(S.state.settings.friendNo || []), b.dataset.g])].slice(-200)); return redraw(); }
  if (act === "notme") { S.setSetting("notMe", [...new Set([...(S.state.settings.notMe || []), b.dataset.g])].slice(-200)); return redraw(); }
}
