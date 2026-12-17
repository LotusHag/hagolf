// The Arcade: games inside Hagolf. Dale's Daily, and a 1v1 against a friend: nine holes, stroke play, each at your own
// pace, and another nine in the same match as often as you both like. Their score on a hole shows once you have both
// finished it; the Worker decides what is shown (arcade.js there). The matches are a cached copy of what the Worker
// says, like friends (social.js), so the tab draws at once and offline. A nine's holes come from Dale's Daily's pool
// (the Worker draws them on accepting) and are played in the Daily's scene, each shot sent and replayed there. The
// Grind: holes one after another from the whole pool, alone, for a handicap lowered by playing (bottom).
import * as A from "../auth.js";
import * as N from "../notify.js";
import * as F from "../social.js";
import * as E from "../dales/engine.js";
import { LIBRARY } from "../dales/library.js";
import { scoreWord } from "../dales/words.js";
import { showDH } from "../dales/handicap.js";
import { page, bind, esc, go, toast, firstName, plural, avatar, sheet, confirmSheet, emptyState, panel, app, ICONS } from "../ui.js";
import { dailyRow, loadGame, tipsSeen, tipSeen, friendMark, arcadeBoard } from "./daily.js";
import { donut, donutKey, pct, parOrBetter } from "./stats.js";

// the Worker's last /arcade answer, kept per account (a shared phone never shows one player's matches to another) and
// shown only while signed in
const HOLES = 9, KEY = id => `hagolf-arcade:${id}`;
const held = () => {
  const id = A.signedIn() && A.account()?.id;
  if (!id) return { matches: [], rivals: [] };
  try { return { matches: [], rivals: [], ...(JSON.parse(localStorage.getItem(KEY(id))) || {}) }; } catch (e) { return { matches: [], rivals: [] }; }
};
const keep = (v, id = A.account()?.id) => { if (id) try { localStorage.setItem(KEY(id), JSON.stringify(v)); } catch (e) { /* full */ } };
// and the last /arcade/grind answer, the same way
const GKEY = id => `hagolf-grind:${id}`;
const grindHeld = () => {
  const id = A.signedIn() && A.account()?.id;
  if (!id) return null;
  try { return JSON.parse(localStorage.getItem(GKEY(id))); } catch (e) { return null; }
};
const keepGrind = (g, id = A.account()?.id) => { if (id) try { localStorage.setItem(GKEY(id), JSON.stringify({ ...(grindHeld() || {}), ...g })); } catch (e) { /* full */ } };
// the in-memory copies below belong to one account: dropped when another signs in (or nobody is)
let owner = null;
function ownerIs() {
  const id = (A.signedIn() && A.account()?.id) || null;
  if (id !== owner) { owner = id; nines.clear(); fetchedAt.clear(); askedAt = 0; }
}

// asked again on a visit at most every 30 s (a sync redraws the screen often), and at once after an action; the screen is
// drawn again only if the answer differs
let askedAt = 0;
async function refresh(redraw, now = false) {
  if (!A.signedIn() || (!now && Date.now() - askedAt < 30_000)) return;
  askedAt = Date.now();
  const who = A.account()?.id;
  try {
    for (const id of Object.keys(shotsHeld())) await sendShots(id).catch(e => { if (!e.status) throw e; });
    const r = await A.api("/arcade"), was = JSON.stringify(held()), g = await A.api("/arcade/grind").catch(() => null), gWas = JSON.stringify(grindHeld());
    if (A.account()?.id !== who) return; // signed out or in as someone else meanwhile: not theirs to keep
    keep(r, who);
    if (g) keepGrind(g, who);
    if ((JSON.stringify(r) !== was || (g && JSON.stringify(grindHeld()) !== gWas)) && location.hash.startsWith("#arcade")) redraw();
  } catch (e) { /* offline: the copy stands */ }
}
// What the other player does (accepts, plays a hole, gives up) shows on an open Arcade screen without leaving it: a new
// 1v1 notice (a push, or the app's own ask) fetches again at once, and while a nine is waiting on them the screen asks
// every WATCH ms while the phone shows it. One timer at a time; it stops when the screen is left.
const WATCH = 15_000;
const here = () => { const m = location.hash.match(/^#arcade(?:\/([\w-]+))?$/); return m ? { id: m[1] || null } : null; };
function again() {
  const h = here();
  if (!h || h.id === "grind") return;
  if (h.id && !TABS.some(t => t[0] === h.id)) { fetchedAt.delete(h.id); match(h.id); } else { askedAt = 0; arcade(h.id); }
}
let watching = null;
function watch(hash, waiting, poll) {
  clearTimeout(watching);
  if (!waiting) return;
  watching = setTimeout(function tick() {
    if (location.hash !== hash) return;
    if (document.visibilityState === "visible") poll();
    watching = setTimeout(tick, WATCH);
  }, WATCH);
}
const noticed = () => JSON.stringify(N.held().filter(n => n.kind.startsWith("arcade_")).map(n => [N.keyOf(n), n.created]));
let notices = noticed();
N.onChange(() => {
  const now = noticed();
  if (now !== notices) { notices = now; again(); }
});

async function act(path, body, redraw) {
  try { const m = await A.api(path, body); fetchedAt.clear(); await refresh(() => {}, true); N.refresh(); redraw(); return m; }
  catch (e) { toast(e.message, 5000); redraw(); return null; }
}

const sum = s => s.reduce((t, x) => t + x, 0);
// the comparable part: over the holes both have finished, how you stand
function standing(m) {
  const n = m.theirs.length;
  if (!n) return "";
  const d = sum(m.mine.slice(0, n)) - sum(m.theirs);
  return `${d === 0 ? "level" : d < 0 ? `${-d} ahead` : `${d} behind`} after ${plural(n, "hole")}`;
}
// the match so far, after the nines already over
function matchWords(t, who) {
  if (!t.nines) return "";
  const lead = t.won === t.lost ? `level ${t.won}–${t.lost}` : t.won > t.lost ? `you lead ${t.won}–${t.lost}` : `${who} leads ${t.lost}–${t.won}`;
  return `${lead}${t.halved ? `, ${t.halved} halved` : ""} after ${plural(t.nines, "nine")}`;
}
function lineOf(m) {
  const who = firstName(m.them.name);
  if (m.state === "asked" && m.nine > 1) return m.asked === "by you" ? `waiting for ${who} to say yes to nine ${m.nine}` : `asks for nine ${m.nine}`;
  if (m.state === "asked") return m.asked === "by you" ? `waiting for ${who} to answer` : "challenges you to nine holes";
  if (m.state === "done") return m.resigned ? (m.resigned === "you" ? "you gave it up" : `${who} gave it up`) : resultWords(m);
  if (m.mine.length === HOLES) return `you're done · waiting for ${who} (${m.theirCount} of ${HOLES})`;
  return [`hole ${m.mine.length + 1} of ${HOLES}`, standing(m)].filter(Boolean).join(" · ");
}
function resultWords(m) {
  const by = Math.abs(sum(m.mine) - sum(m.theirs)), who = firstName(m.them.name);
  return m.result === "halved" ? `halved, ${sum(m.mine)} each` : m.result === "won" ? `you won by ${plural(by, "stroke")}` : `${who} won by ${plural(by, "stroke")}`;
}

// a hole not finished in ten counts 11, shown as 10+
const sc = x => (x === 11 ? "10+" : String(x));
// the nine's card: each hole's score of yours and, once you have both finished it, theirs; until the end the totals
// cover only the holes both have finished, so they compare like with like
function cardOf(m) {
  const who = firstName(m.them.name), done = m.state === "done", both = m.theirs.length;
  return `<table class="vcard num"><thead><tr><th>Hole</th><th>You</th><th>${esc(who)}</th></tr></thead><tbody>
    ${Array.from({ length: HOLES }, (_, k) => `<tr class="${k === m.mine.length && m.state === "playing" ? "on" : ""}"><td>${k + 1}</td><td>${k < m.mine.length ? sc(m.mine[k]) : "–"}</td><td>${k < both ? sc(m.theirs[k]) : "–"}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td>${done ? "Total" : `Thru ${both}`}</td><td>${both ? sum(m.mine.slice(0, both)) : "–"}</td><td>${both ? sum(m.theirs) : "–"}</td></tr></tfoot></table>`;
}

// ---------------------------------------------------------------- the tab

// the Arcade is three tabs, each its own hash: the Grind (#arcade), Dale's Daily and the 1v1s
const TABS = [["", "The Grind"], ["daily", "Dale's Daily"], ["1v1", "1v1"]];
let boardWho = "all";

export function arcade(id, k) {
  if (id === "grind") return grindScreen();
  if (id && k !== undefined) return holeScreen(id, +k);
  ownerIs();
  if (id && !TABS.some(t => t[0] === id)) return match(id);
  const tab = id || "";
  if (!A.signedIn()) return page("Arcade", emptyState("vs", "Sign in to play", "The Grind, Dale's Daily and a 1v1 with friends need an account.", `<a class="btn primary" href="#welcome">Sign in</a>`), { back: "", tabs: "arcade" });
  const { matches } = held(), open = matches.filter(m => m.state === "asked" || m.state === "playing");
  const waiting = open.filter(m => m.state === "asked" && m.asked === "by them").length;
  const strip = `<div class="tabrow"><div class="subtabs lsegs">${TABS.map(([v, l]) => `<a href="#arcade${v ? `/${v}` : ""}" class="${tab === v ? "on" : ""}">${l}${v === "1v1" && waiting ? `<span class="n" aria-label="${plural(waiting, "challenge")} waiting">${waiting}</span>` : ""}</a>`).join("")}</div></div>`;
  const redraw = () => { if ((here()?.id || "") === tab) arcade(id); };
  page("Arcade", strip + (tab === "daily" ? `${dailyRow()}<div data-dboard></div>` : tab === "1v1" ? vsTab(open) : grindTab()), { back: "", tabs: "arcade" });
  bind(onTap(redraw));
  if (tab === "daily") { const el = app.querySelector("[data-dboard]"); if (el) arcadeBoard(el, boardWho); }
  refresh(redraw);
  watch(`#arcade${tab ? `/${tab}` : ""}`, tab === "1v1" && open.length > 0, () => refresh(redraw, true));
}

// the Grind: four figures, one button to the next hole, how its holes have come out, and the handicap ladder
function grindTab() {
  const g = grindHeld(), counts = g?.counts || [0, 0, 0, 0, 0, 0], holes = sum(counts);
  const ring = donut(counts, holes ? `${pct(parOrBetter({ counts }), holes)}%` : "–", "par or better");
  return `${grindStats(g, true)}
    <a class="btn primary wide" href="#arcade/grind">${g?.holes ? `Play hole ${g.holes + 1}` : "Play the first hole"}</a>
    <h2>${ICONS.chart}Your holes</h2><div class="card statcard"><div class="dwrap">${ring}${donutKey(counts)}</div></div>
    ${g?.ladder?.length ? `<h2>${ICONS.rank}Handicap ladder</h2><div class="dh-bhead" aria-hidden="true"><span>Holes</span><span>Hcp</span></div><div class="rows">${g.ladder.map((r, i) => `${i && r.place - g.ladder[i - 1].place > 1 ? `<div class="dh-gap" aria-hidden="true">···</div>` : ""}<div class="hrow dh-brow${r.you ? " me" : ""}"><span class="n">${g.ladder.some(o => o !== r && o.place === r.place) ? "=" : ""}${r.place}</span><span class="t"><b>${esc(r.you ? "You" : r.name)}</b>${friendMark(r)}</span><span class="dd">${r.holes}</span><span class="v">${esc(showDH(r.handicap))}</span></div>`).join("")}</div>` : ""}`;
}

// the 1v1s: the nines under way and the challenges, then the record against each friend, then the nines played
function vsTab(open) {
  const { matches, rivals } = held(), friends = F.held().friends;
  const done = matches.filter(m => m.state === "done" && !open.some(o => o.series === m.series)).slice(0, 5);
  const row = m => m.state === "asked" && m.asked === "by them"
    ? `<div class="hrow lead">${avatar(m.them.name, "", m.them.look)}<span class="t"><b>${esc(m.them.name)}</b><span>${esc(lineOf(m))}</span></span>
        <span class="btnrow" style="margin:0;flex:none"><button class="btn small primary" data-act="accept" data-id="${esc(m.id)}">Accept</button><button class="btn small" data-act="decline" data-id="${esc(m.id)}">No</button></span></div>`
    : `<a class="hrow lead" href="#arcade/${esc(m.id)}">${avatar(m.them.name, "", m.them.look)}<span class="t"><b>${esc(m.them.name)}</b><span>${esc(lineOf(m))}</span></span><span class="chev">›</span></a>`;
  // the record against each rival as one figure, nines won and lost
  const record = r => `<a class="hrow lead" href="#arcade/${esc(r.last)}">${avatar(r.name, "", r.look)}<span class="t"><b>${esc(r.name)}</b><span>${r.halved ? `${plural(r.halved, "nine")} halved` : "nines won and lost"}</span></span><span class="v num">${r.won}–${r.lost}</span><span class="chev">›</span></a>`;
  const sec = (icon, title, inner) => `<h2>${ICONS[icon] || ""}${title}</h2>${inner}`;
  const playedRow = m => `<a class="hrow lead" href="#arcade/${esc(m.id)}">${avatar(m.them.name, "", m.them.look)}<span class="t"><b>${esc(m.them.name)}</b><span>${esc(m.match.nines > 1 ? matchWords(m.match, firstName(m.them.name)) : lineOf(m))}</span></span><span class="chev">›</span></a>`;
  return `<div class="rows">${open.map(row).join("")}
      <button class="hrow more" data-act="pick" ${friends.length ? "" : "disabled"}><span class="t"><b>Challenge a friend</b><span>${friends.length ? "Nine holes, stroke play, each at your own pace" : "Add a friend under Me, then challenge them here"}</span></span></button></div>
    ${rivals.length ? sec("trophy", "Your record", `<div class="rows">${rivals.map(record).join("")}</div>`) : ""}
    ${done.length ? sec("scorecard", "Played", `<div class="rows">${done.map(playedRow).join("")}</div>`) : ""}`;
}

/** Taps shared by the tab and a match. */
const onTap = redraw => async ev => {
  const b = ev.target.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "dwho") { boardWho = b.dataset.t; return redraw(); }
  if (a === "pick") return challenge(await pickFriend(), redraw);
  b.disabled = true;
  if (a === "again") {
    const m = await act(`/arcade/${encodeURIComponent(id)}/again`, {}, redraw);
    if (m) { toast(m.asked === "by them" ? `${firstName(m.them.name)} already asked for it` : m.state === "asked" ? `Asked ${firstName(m.them.name)} for nine ${m.nine}` : "That nine is already under way"); go(`#arcade/${m.id}`); }
    return;
  }
  if (a === "accept" || a === "decline") { const m = await act(`/arcade/${encodeURIComponent(id)}/${a}`, {}, redraw); if (m && a === "accept") go(`#arcade/${m.id}`); return; }
  if (a === "cancel") return act(`/arcade/${encodeURIComponent(id)}/cancel`, {}, redraw);
  if (a === "resign") {
    b.disabled = false;
    if (await confirmSheet("Give up this nine?", "It counts as a nine lost, in this match and in your record against them.", { label: "Give it up", danger: true })) act(`/arcade/${encodeURIComponent(id)}/resign`, {}, redraw);
  }
};

async function pickFriend() {
  const friends = F.held().friends;
  return sheet({ title: "Challenge a friend", lead: "Nine holes, stroke play. You both play whenever you like; a hole's scores show once you've both finished it.",
    body: `<div class="list">${friends.map(f => `<button data-sheet="${esc(f.id)}"><span class="lead">${avatar(f.name, "", f.look)}<div><div class="name">${esc(f.name)}</div></div></span><span class="chev">›</span></button>`).join("")}</div>` });
}
async function challenge(accountId, redraw) {
  if (!accountId) return;
  const m = await act("/arcade/challenge", { accountId }, redraw);
  if (!m) return;
  toast(m.asked === "by them" ? `${firstName(m.them.name)} already asked you` : m.state === "asked" ? `Challenge sent to ${firstName(m.them.name)}` : "You're already playing them");
  go(`#arcade/${m.id}`);
}

// ---------------------------------------------------------------- one match

// every nine of a match, as the Worker last said, by the id of any nine of it; asked again at most every 30 s per nine
const nines = new Map(), fetchedAt = new Map();

// asks the Worker for every nine of the match; the screen is drawn again only if the answer differs
function fetchMatch(id, redraw) {
  fetchedAt.set(id, Date.now());
  const asker = owner;
  A.api(`/arcade/${encodeURIComponent(id)}`).then(r => {
    ownerIs();
    if (owner !== asker) return;
    const was = JSON.stringify(nines.get(id));
    r.nines.forEach(x => nines.set(x.id, r.nines));
    if (JSON.stringify(r.nines) !== was && location.hash === `#arcade/${id}`) redraw();
  }).catch(e => { if (e.status === 404 && location.hash === `#arcade/${id}`) { toast("That match isn't here any more"); go("#arcade/1v1"); } });
}

function match(id) {
  const redraw = () => match(id);
  ownerIs();
  const all = nines.get(id), m = all?.find(x => x.id === id) || held().matches.find(x => x.id === id);
  if (Date.now() - (fetchedAt.get(id) || 0) > 30_000) fetchMatch(id, redraw);
  if (!m) return page("1v1", `<p class="muted center">Fetching the match…</p>`, { back: "#arcade/1v1", bell: false });
  const who = firstName(m.them.name), done = m.state === "done", card = cardOf(m);
  const playing = m.state === "playing", next = nextHole(m);
  const said = lineOf(m), head = done ? `<p class="vresult">${esc(said[0].toUpperCase() + said.slice(1))}</p>`
    : m.state === "asked" ? `<p class="muted center">${esc(m.asked === "by you" ? `Waiting for ${who} to say yes · lapses after a week` : m.nine > 1 ? `${who} asks for another nine` : `${who} challenges you to nine holes`)}</p>`
    : next === HOLES ? `<p class="muted center">${esc(`You're done · waiting for ${who}, ${m.theirCount} of ${HOLES} played`)}</p>`
    : standing(m) ? `<p class="muted center">${esc(standing(m))}</p>` : "";
  // a later nine of this match, already asked for or under way, is where the next tap goes
  const later = (all || []).find(x => x.nine > m.nine && x.state !== "done");
  const acts = playing && next < HOLES ? `<a class="btn primary wide" href="#arcade/${esc(m.id)}/${next}">Play hole ${next + 1}</a>
      <div class="btnrow"><button class="btn small" data-act="resign" data-id="${esc(m.id)}">Give up this nine</button></div>`
    : playing ? `<div class="btnrow"><button class="btn small" data-act="resign" data-id="${esc(m.id)}">Give up this nine</button></div>`
    : m.state === "asked" && m.asked === "by them" ? `<div class="btnrow"><button class="btn primary" data-act="accept" data-id="${esc(m.id)}">Accept</button><button class="btn" data-act="decline" data-id="${esc(m.id)}">No</button></div>`
    : m.state === "asked" ? `<div class="btnrow"><button class="btn" data-act="cancel" data-id="${esc(m.id)}">Call it off</button></div>`
    : later ? `<a class="btn primary wide" href="#arcade/${esc(later.id)}">Nine ${later.nine}: ${esc(lineOf(later))}</a>`
    : done && !(all || []).some(x => x.nine > m.nine) ? `<button class="btn primary wide" data-act="again" data-id="${esc(m.id)}">Another nine</button>` : "";
  const t = m.match, score = t.nines ? `<p class="vmatch num">${esc(matchWords(t, who)[0].toUpperCase() + matchWords(t, who).slice(1))}</p>` : "";
  const others = (all || []).filter(x => x.id !== m.id && x.state === "done").reverse();
  page(m.nine > 1 ? `Nine ${m.nine} v ${who}` : `You v ${who}`, `<div class="vhead">${avatar(A.account()?.name || "?", "", A.account()?.look)}<b class="caps">v</b>${avatar(m.them.name, "", m.them.look)}</div>
    ${score}${head}${m.state === "asked" ? "" : card}${acts}
    ${others.length ? `<h2>The other nines</h2><div class="rows">${others.map(x => `<a class="hrow" href="#arcade/${esc(x.id)}"><span class="t"><b>Nine ${x.nine}</b><span>${esc(lineOf(x))}</span></span><span class="chev">›</span></a>`).join("")}</div>` : ""}`,
    { back: "#arcade/1v1", bell: false });
  bind(onTap(redraw));
  watch(`#arcade/${id}`, (all || [m]).some(x => x.state === "asked" || x.state === "playing"), () => fetchMatch(id, redraw));
}

// ---------------------------------------------------------------- playing a hole

// each nine's holes under way on this phone, by hole, until the Worker has taken them: { [id]: { [k]: { inputs, fp, over, sent } } }
const SHOTS = () => `hagolf-arcade-shots:${A.account()?.id || "anon"}`;
const shotsHeld = () => { try { return JSON.parse(localStorage.getItem(SHOTS())) || {}; } catch (e) { return {}; } };
function keepShots(fn) {
  const t = shotsHeld(); fn(t);
  for (const id of Object.keys(t)) if (!Object.keys(t[id]).length) delete t[id];
  try { localStorage.setItem(SHOTS(), JSON.stringify(t)); } catch (e) { /* full: the shots still go to the server */ }
}
const find = id => (ownerIs(), nines).get(id)?.find(x => x.id === id) || held().matches.find(x => x.id === id);
function remember(m) {
  const h = held();
  keep({ ...h, matches: h.matches.map(x => (x.id === m.id ? m : x)) });
  const all = nines.get(m.id), i = all ? all.findIndex(x => x.id === m.id) : -1;
  if (i >= 0) all[i] = m;
}
// the hole to play next: the first not yet taken by the Worker nor finished on this phone
function nextHole(m) {
  const mine = shotsHeld()[m.id] || {};
  let k = m.mine.length;
  while (k < HOLES && mine[k]?.over) k++;
  return k;
}

// a hole the Worker has taken: the grind's by its count, a nine's by its scores
const taken = (m, id, k) => id === "grind" ? m.holes > +k : m.mine.length > +k || m.state !== "playing";
/** A nine's (or the grind's) shots kept on this phone go to the Worker in hole order; each finished hole it takes is let go here. */
async function sendShots(id) {
  let m = null;
  for (const [k, p] of Object.entries(shotsHeld()[id] || {}).sort((x, y) => x[0] - y[0])) {
    if (p.sent) continue;
    try { m = await A.api(`/arcade/${encodeURIComponent(id)}/hole/${k}`, { inputs: p.inputs, fp: p.fp }); }
    catch (e) {
      if (!e.status) throw e;   // offline: kept to send later
      keepShots(t => { if (t[id]) delete t[id][k]; });
      if (e.status === 409 && e.data?.reason === "elsewhere") keepShots(t => { (t[id] ||= {})[e.data.k] = { inputs: e.data.inputs, fp: p.fp, sent: true }; });
      throw e;
    }
    keepShots(t => {
      const q = t[id]?.[k];
      if (!q || q.inputs.length !== p.inputs.length) return;
      if (taken(m, id, k)) delete t[id][k]; else q.sent = true;
    });
    if (id === "grind") keepGrind(m); else remember(m);
  }
  return m;
}

let playing = null;
const sayHole = html => { const g = app.querySelector("[data-game]"); if (g) g.innerHTML = `<div class="dh-stage dh-wait"><p>${html}</p></div>`; };

/** #arcade/<id>/<k>: hole k of a nine, in the Daily's scene, with no Dale and no field. */
async function holeScreen(id, k) {
  playing?.handle?.destroy();
  playing = null;
  const here = `#arcade/${id}/${k}`, back = `#arcade/${id}`;
  page("1v1", `<div class="dh dh-full"><a class="dh-close" href="${esc(back)}" aria-label="Back to the match">${ICONS.x}</a><div data-game><div class="dh-stage dh-wait"><p>Fetching the hole…</p></div></div></div><div class="dh-below" data-below></div>`, { bare: true });
  try { await sendShots(id); } catch (e) { if (e.status && e.data?.reason !== "elsewhere") toast(e.message, 5000); }
  try {
    ownerIs();
    const asker = owner, r = await A.api(`/arcade/${encodeURIComponent(id)}`);
    ownerIs();
    if (owner !== asker) return;
    r.nines.forEach(x => nines.set(x.id, r.nines)); fetchedAt.set(id, Date.now());
  } catch (e) { if (e.status) return sayHole(esc(e.message)); }
  if (location.hash !== here) return;
  const m = find(id);
  if (!m || !m.course) return sayHole(m ? "This nine hasn't started." : "This match needs a connection to fetch its holes.");
  const next = nextHole(m);
  if (m.state !== "playing" || next >= HOLES) return go(back);
  if (k !== next) return go(`#arcade/${id}/${next}`);
  let G;
  try { G = await loadGame(); } catch (e) { return sayHole(esc(e.message)); }
  const root = app.querySelector("[data-game]");
  if (!root || location.hash !== here) return;
  if (!G.canDraw()) return sayHole("This phone can't draw 3D (WebGL is off), so the 1v1 can't be played here.");
  const ref = m.course.holes[k], entry = LIBRARY.pool.find(p => p.id === ref.id), hole = entry && E.poolHole(entry, m.course.day, k, ref.key);
  if (!hole || (ref.fp && ref.fp !== hole.fp)) return sayHole("This app has older holes than the server. Update it to play.");
  const kept = shotsHeld()[id]?.[k]?.inputs || [], server = k === m.mine.length ? m.live || [] : [];
  const inputs = server.length > kept.length ? server : kept, last = k === HOLES - 1;
  playing = { id, k };
  playing.handle = G.mountGame(root, {
    hole, dale: null, label: `Hole ${k + 1} of ${HOLES} · Par ${hole.par}`, tag: `You v ${firstName(m.them.name)}`, inputs,
    tips: tipsSeen(), onTip: tipSeen,
    onShot: (ins, st) => {
      keepShots(t => { (t[id] ||= {})[k] = { inputs: ins, fp: hole.fp, over: st.over }; });
      sendShots(id).then(() => { if (playing?.k === k) holeBelow(id); }).catch(e => {
        if (!e.status) return;
        toast(e.message, 5000);
        if (e.data?.reason === "elsewhere" && location.hash === here) holeScreen(id, k);
      });
    },
    onOver: () => holeBelow(id),
    onNext: () => go(last ? back : `#arcade/${id}/${k + 1}`), nextLabel: last ? "The card" : `Hole ${k + 2}`,
    overText: st => `Hole ${k + 1}: ${scoreWord(E.scoreOf(st), hole.par)}.`,
  });
  holeBelow(id);
}

// under the hole: the nine's card, as the Worker last said
function holeBelow(id) {
  const el = app.querySelector("[data-below]"), m = find(id);
  if (el && m) el.innerHTML = panel("vs", `You v ${firstName(m.them.name)}`, cardOf(m));
}

// ---------------------------------------------------------------- the Grind

// four figures: the handicap (and what it was before the last hole), the streak, the best run, and the holes played (under
// the hole) or the holes in one (on the tab)
function grindStats(g, tab = false) {
  const stat = (label, value, sub = "", cls = "") => `<div class="${cls}"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
  const h = g?.handicap ?? 36, last = g?.last;
  return `<div class="dh-stats">${stat("Handicap", esc(showDH(h)), last && last.after === h && last.before !== h ? `was ${esc(showDH(last.before))}` : "", "you")}${stat("Streak", g?.streak || 0)}${stat("Best run", g?.best || 0)}${tab ? stat("Holes in one", g?.aces || 0) : stat("Holes", g?.holes || 0)}</div>`;
}

/** #arcade/grind: the next hole of your grind, in the Daily's scene, and the next after it from the same screen. */
async function grindScreen() {
  playing?.handle?.destroy();
  playing = null;
  const here = "#arcade/grind";
  page("The Grind", `<div class="dh dh-full"><a class="dh-close" href="#arcade" aria-label="Back to the Arcade">${ICONS.x}</a><div data-game><div class="dh-stage dh-wait"><p>Fetching the hole…</p></div></div></div><div class="dh-below" data-below></div>`, { bare: true });
  if (!A.signedIn()) return go("#arcade");
  try { await sendShots("grind"); } catch (e) { if (e.status && e.data?.reason !== "elsewhere") toast(e.message, 5000); }
  const who = A.account()?.id;
  let g;
  try { g = await A.api("/arcade/grind"); if (A.account()?.id !== who) return; keepGrind(g, who); }
  catch (e) { if (e.status) return sayHole(esc(e.message)); g = grindHeld(); }
  if (location.hash !== here) return;
  grindBelow();
  if (!g?.next) return sayHole("The Grind needs a connection to fetch its next hole.");
  const n = g.next.n, kept = shotsHeld().grind?.[n];
  if (kept?.over) return sayHole("Your last hole is kept on this phone until there's a connection.");
  let G;
  try { G = await loadGame(); } catch (e) { return sayHole(esc(e.message)); }
  const root = app.querySelector("[data-game]");
  if (!root || location.hash !== here) return;
  if (!G.canDraw()) return sayHole("This phone can't draw 3D (WebGL is off), so the Grind can't be played here.");
  const entry = LIBRARY.pool.find(p => p.id === g.next.id), hole = entry && E.poolHole(entry, g.next.day, n, g.next.key);
  if (!hole || (g.next.fp && g.next.fp !== hole.fp)) return sayHole("This app has older holes than the server. Update it to play.");
  const server = g.next.inputs || [], mine = kept?.inputs || [];
  playing = { id: "grind", k: n };
  playing.handle = G.mountGame(root, {
    hole, dale: null, label: `Hole ${n + 1} · Par ${hole.par}`, tag: "The Grind", inputs: server.length > mine.length ? server : mine,
    tips: tipsSeen(), onTip: tipSeen,
    onShot: (ins, st) => {
      keepShots(t => { (t.grind ||= {})[n] = { inputs: ins, fp: hole.fp, over: st.over }; });
      sendShots("grind").then(() => { if (playing?.k === n) grindBelow(); }).catch(e => {
        if (!e.status) return;
        toast(e.message, 5000);
        if (e.data?.reason === "elsewhere" && location.hash === here) grindScreen();
      });
    },
    onOver: () => grindBelow(),
    onNext: () => grindScreen(), nextLabel: "Next hole",
    overText: st => `Hole ${n + 1}: ${scoreWord(E.scoreOf(st), hole.par)}.`,
  });
}

// under the hole: the figures as the Worker last said, and a hole still to send
function grindBelow() {
  const el = app.querySelector("[data-below]");
  if (!el) return;
  const g = grindHeld(), waiting = Object.values(shotsHeld().grind || {}).some(p => p.over && !p.sent);
  el.innerHTML = panel("gauge", "The Grind", `${grindStats(g)}${waiting ? `<p class="dh-note">Kept on this phone until there's a connection.</p>` : ""}`);
}
