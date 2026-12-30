// Who sits on a card: the index box, adding players, and the seat each gets, off the index and tee they last had.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import * as Mo from "../model.js";
import { esc, plural, firstName, parseHI, hiOk, confirmSheet, promptSheet, sheet, avatar } from "../ui.js";
import { fmtIndex } from "../model.js";
import { teeFor } from "../flights.js";

// a seat with no index shows an empty box, never "0.0": 0 is a scratch golfer
export const hasHi = e => e.hi !== null && e.hi !== undefined && e.hi !== "";
export const hiShown = e => hasHi(e) ? fmtIndex(Number(e.hi)) : "";
/** What an index box says: an index, null for an empty box (no index yet), NaN for one that is not an index. */
export const typedHi = v => { const t = String(v ?? "").trim(); if (!t) return null; const hi = parseHI(t); return hiOk(hi) ? hi : NaN; };
/** Sets the seat's index from its box; an empty box takes it back to no index. False when the box holds no index. */
export function setTypedHi(r, e, v) {
  const hi = typedHi(v);
  if (Number.isNaN(hi)) return false;
  if (hi === null) { if (hasHi(e)) { e.hi = null; S.saveEntry(r, e); } }
  else if (!hasHi(e) || hi !== Number(e.hi)) S.setEntryHi(r, e, hi);
  return true;
}
// one against one or two against two, each with a side; a scramble match picks sides by team
export const sidedMatch = f => f === "match" || f === "matchpts";

// ---------------------------------------------------------------- adding people
export const HI_RANGE = "Handicap index between +10 and 54, e.g. 18,4";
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

/** A course handicap the server takes: a whole number from -25 to 90 (api/shapes.js RANGES). */
export const chOk = n => Number.isInteger(n) && n >= -25 && n <= 90;
export const CH_RANGE = "A course handicap is a whole number from -25 to 90";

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
  const pwSub = ({ kind, p }) => [hiSub(S.currentIndex(p)), kind === "golfer" && twin(p.name) && keeper(p.owner) ? `kept by ${keeper(p.owner)}` : ""].filter(Boolean).join(", ");
  const hiSub = hi => hi !== null && hi !== undefined ? `index ${fmtIndex(Number(hi))}` : "no index yet";
  const line = (kind, id, name, sub, look = null) => `<button class="addrow" data-pick="${kind}:${esc(id)}" aria-pressed="false" data-q="${esc(name.toLowerCase())}">${avatar(name, "", look)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="plus">+</span></button>`;
  const picked = new Set();
  const v = await sheet({ title: "Add players", body: `
    <input id="aq" class="search" placeholder="Search, or type a new name" autocomplete="off" maxlength="80">
    <div id="alist">
      ${me && !onCard.has(me.id) ? line("roster", me.id, me.name, "you", F.lookOf(S.myAccount())) : ""}
      ${friends.length ? `<p class="pickline">Friends</p>${friends.map(f => line("friend", f.id, f.name, hiSub(f.hi), f.look)).join("")}` : ""}
      ${playedWith.length ? `<p class="pickline">Played with</p>${playedWith.map(x => line(x.kind, x.p.id, x.p.name, pwSub(x), x.p.linkedAccount && F.lookOf(x.p.linkedAccount))).join("")}` : ""}
    </div>
    <button class="addrow new" id="anew" data-sheet="new:" hidden><span class="plus">+</span><span><b id="anewname"></b><small>add to the card</small></span></button>`,
    actions: [{ label: "Add", value: "ok", kind: "primary" }],
    onOpen: el => {
      const add = el.querySelector("[data-sheet=ok]"), bar = add.closest(".acts");
      bar.classList.add("stay");
      bar.hidden = true;
      el.querySelector("#alist").addEventListener("click", ev => {
        const b = ev.target.closest("[data-pick]");
        if (!b) return;
        const on = !picked.delete(b.dataset.pick);
        if (on) picked.add(b.dataset.pick);
        b.setAttribute("aria-pressed", on);
        b.querySelector(".plus").textContent = on ? "✓" : "+";
        bar.hidden = !picked.size;
        add.textContent = `Add ${plural(picked.size, "player")}`;
      });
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
  for (const x of [...picked, ...(v === "ok" ? [] : [v])]) await addOne(r, c, x);
}

/** One picked in the sheet, seated: "kind:id", or "new:" and the name typed. */
async function addOne(r, c, pick) {
  const [kind, ...rest] = pick.split(":");
  const id = rest.join(":"), me = S.me(), match = Mo.isMatchFormat(r.format);
  // nobody plays off a handicap in a match, so nobody is asked for one; otherwise an index nobody knows is asked once; left empty they play off 54 on this card, and false is the sheet cancelled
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
