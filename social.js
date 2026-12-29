// Friends, on the phone: a cached copy of what the backend says, refreshed when asked, so the People tab draws
// at once and offline. Not a synced table: friendship is state the server decides, with actions, like
// membership, and there is no newest-wins to thread through sync.js.
import * as A from "./auth.js";
import * as S from "./store.js";
import { appBase } from "./ui.js";

const KEY = "hagolf-friends";
const EMPTY = { friends: [], incoming: [], outgoing: [], blocked: [], code: null };

export function held() {
  try { return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch (e) { return { ...EMPTY }; }
}
const keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* full */ } };

let listeners = [];
export function onChange(fn) { listeners.push(fn); }
const emit = () => listeners.forEach(fn => fn());

/** Asks the backend. Quiet about failure: the cached copy stands. */
export async function refresh() {
  if (!A.signedIn()) { try { localStorage.removeItem(LOOKS); } catch (e) { /* blocked */ } if (held().friends.length || held().code) { keep(EMPTY); emit(); } return held(); }
  try {
    const r = await A.api("/friends");
    const next = { ...EMPTY, ...r };
    if (JSON.stringify(next) !== JSON.stringify(held())) { keep(next); emit(); }
    return next;
  } catch (e) { return held(); }
}

export const friendById = id => held().friends.find(f => f.id === id) || null;
/** The golfer an account has made, where this phone knows it: mine, a friend's, or one asking or asked. */
export function lookOf(id) {
  const me = A.account();
  if (me && me.id === id) return me.look || null;
  const h = held();
  return ([...h.friends, ...h.incoming, ...h.outgoing].find(p => p.id === id) || {}).look || memberLooks()[id] || null;
}

/** What an account is called, from whatever this phone holds of it: a friend, a contact, a member, a seat on a card or an event's place. */
const memberNames = new Map();
export function nameOf(id) {
  const h = held(), p = [...h.friends, ...h.incoming, ...h.outgoing, ...h.blocked].find(x => x.id === id) || S.players().find(x => x.linkedAccount === id);
  if (p) return p.name;
  if (memberNames.has(id)) return memberNames.get(id);
  for (const r of S.rounds()) { const e = r.entries.find(x => x.accountId === id); if (e) return e.name; }
  return (S.state.eventSpots.find(s => s.account === id && !s.deleted) || {}).name || null;
}

// society members' golfers, as the members list last gave them, so a board draws them at once and offline
const LOOKS = "hagolf-member-looks";
function memberLooks() {
  try { return JSON.parse(localStorage.getItem(LOOKS)) || {}; } catch (e) { return {}; }
}
/** Keeps the golfers a members list carries. True when any of them changed. */
function keepLooks(members) {
  const had = memberLooks(), next = { ...had };
  for (const m of members) if (m.id) { if (m.look) next[m.id] = m.look; else delete next[m.id]; }
  if (JSON.stringify(next) === JSON.stringify(had)) return false;
  try { localStorage.setItem(LOOKS, JSON.stringify(next)); } catch (e) { /* full */ }
  return true;
}

export const search = q => A.api(`/friends/search?q=${encodeURIComponent(q)}`);
export const game = id => A.api(`/friends/${encodeURIComponent(id)}/game`);
export async function linkFriend(handle, code) {
  const r = await A.api("/friends/link", { handle, code });
  await refresh();
  return r;
}
/** My friend link. A Worker from before the codes gives none, and the link then goes without. */
export const myLink = () => `${appBase()}#add/${(A.account() || {}).handle || ""}${held().code ? `/${held().code}` : ""}`;
export async function newLink() {
  const { code } = await A.api("/friends/new-link", {});
  keep({ ...held(), code });
}

/** Every action re-reads the list afterwards, so the screen shows what the server holds and not what was hoped. */
async function act(what, accountId) {
  const r = await A.api(`/friends/${what}`, { accountId });
  await refresh();
  return r;
}
export const request = id => act("request", id);
export const accept = id => act("accept", id);
export const decline = id => act("decline", id);
export const remove = id => act("remove", id);
export const block = id => act("block", id);
export const unblock = id => act("unblock", id);
export const report = body => A.api("/account/reports", body);

// ---------------------------------------------------------------- a name on my cards, and its golfer
export const contactLink = contactId => A.api(`/contact/${encodeURIComponent(contactId)}/link`, {});
export const contactUnlink = contactId => A.api(`/contact/${encodeURIComponent(contactId)}/unlink`, {});
export async function openGolfer(token, except = []) {
  const r = await A.api("/golfer/open", { token, except });
  await refresh();
  return r;
}

// ---------------------------------------------------------------- cards
export const shareRound = (roundId, accountIds) => A.api(`/round/${encodeURIComponent(roundId)}/share`, { accountIds });
export const unshareRound = (roundId, accountId) => A.api(`/round/${encodeURIComponent(roundId)}/unshare`, { accountId });
export const cardLink = (roundId, reset = false) => A.api(`/round/${encodeURIComponent(roundId)}/link`, { reset });
export const cardUnlink = roundId => A.api(`/round/${encodeURIComponent(roundId)}/unlink`, {});
export const cardShares = roundId => A.api(`/round/${encodeURIComponent(roundId)}/shares`, {});
export const unclaimSeat = (roundId, seat) => A.api(`/round/${encodeURIComponent(roundId)}/unclaim`, { seat });

// ---------------------------------------------------------------- leagues
export const inviteFriend = (leagueId, accountId) => A.api(`/league/${encodeURIComponent(leagueId)}/invite`, { forAccount: accountId });
export const groupLink = leagueId => A.api(`/league/${encodeURIComponent(leagueId)}/invite`, {});
export const playerLink = (leagueId, forPlayer) => A.api(`/league/${encodeURIComponent(leagueId)}/invite`, { forPlayer });
export const invitesOf = leagueId => A.api(`/league/${encodeURIComponent(leagueId)}/invites`);
export const revokeInvite = (leagueId, id) => A.api(`/league/${encodeURIComponent(leagueId)}/revoke`, { id });
export const resetGroupLink = leagueId => A.api(`/league/${encodeURIComponent(leagueId)}/reset-link`, {});
export const joinLeague = token => A.api("/league/join", { token });
export const declineInvite = token => A.api("/league/decline", { token });
export const leaveLeague = leagueId => A.api(`/league/${encodeURIComponent(leagueId)}/leave`, {});
export const setRole = (leagueId, accountId, role) => A.api(`/league/${encodeURIComponent(leagueId)}/role`, { accountId, role });
export const removeMember = (leagueId, accountId) => A.api(`/league/${encodeURIComponent(leagueId)}/remove`, { accountId });
export const handOver = (leagueId, accountId) => A.api(`/league/${encodeURIComponent(leagueId)}/owner`, { accountId });
export async function membersOf(leagueId) {
  const r = await A.api(`/league/${encodeURIComponent(leagueId)}/members`);
  r.looksChanged = keepLooks(r.members || []);
  for (const m of r.members || []) if (m.name) memberNames.set(m.id, m.name);
  return r;
}
export const candidatesOf = leagueId => A.api(`/league/${encodeURIComponent(leagueId)}/candidates`);
export const claim = (leagueId, golfer, except = []) => A.api(`/league/${encodeURIComponent(leagueId)}/claim`, { golfer, except });
export const suggestions = () => A.api("/claims/suggest");
export const claimSuggestion = (golfer, rounds) => A.api(`/golfer/${encodeURIComponent(golfer)}/claim`, { rounds });
export const unclaim = (leagueId, accountId = null) => A.api(`/league/${encodeURIComponent(leagueId)}/unclaim`, accountId ? { accountId } : {});
// ---------------------------------------------------------------- events: who is in the field, and how a place is taken
const ev = id => `/event/${encodeURIComponent(id)}`;
export const eventField = (id, add) => A.api(`${ev(id)}/field`, { add });
export const eventOut = (id, spot) => A.api(`${ev(id)}/field/remove`, { spot });
export const eventLink = (id, reset = false) => A.api(`${ev(id)}/link`, reset ? { reset: true } : {});
export const cancelEvent = id => A.api(`${ev(id)}/cancel`, {});
export const eventIndexes = id => A.api(`${ev(id)}/indexes`);
export const joinEvent = id => A.api(`${ev(id)}/join`, {});
export const acceptPlace = (id, spot) => A.api(`${ev(id)}/accept`, { spot });
export const declinePlace = (id, spot) => A.api(`${ev(id)}/decline`, { spot });
export const takeEventPlace = token => A.api("/event/take", { token });
// ---------------------------------------------------------------- the addresses an invite can find me at
export const myEmails = () => A.api("/auth/emails");
export const addEmail = email => A.api("/auth/email/add", { email });
export const confirmEmail = token => A.api("/auth/email/confirm", { token });
export const setVisibility = (leagueId, body) => A.api(`/league/${encodeURIComponent(leagueId)}/visibility`, body);
export const setLayout = (leagueId, layout) => A.api(`/league/${encodeURIComponent(leagueId)}/layout`, { layout });

// ---------------------------------------------------------------- what a link says before anybody signs in
async function open(path) {
  const origin = A.origin();
  if (!origin) throw new Error("This phone is not connected to Hagolf's server.");
  const res = await fetch(`${origin}${path}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `${res.status}`), { status: res.status });
  return data;
}
export const previewInvite = token => open(`/public/invite/${encodeURIComponent(token)}`);
export const previewHandle = handle => open(`/public/handle/${encodeURIComponent(handle)}`);
export const previewGolfer = token => open(`/public/golfer/${encodeURIComponent(token)}`);
export const previewEvent = token => open(`/public/event/${encodeURIComponent(token)}`);
export const previewCard = code => open(`/public/card-invite/${encodeURIComponent(String(code).toLowerCase())}`);
export const publicCard = token => open(`/public/card/${encodeURIComponent(token)}`);
export const publicBoard = token => open(`/public/league/${encodeURIComponent(token)}`);
