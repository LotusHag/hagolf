// One league, as a front page rather than a filing cabinet. The landing says what happened last time out,
// where you stand and whether you moved, then the whole field as ruled rows. Everything else -- a day, a
// player, a rivalry, the field's numbers, running the league -- is a screen of its own under the league's
// own hash, so the back button works and a table can be linked to. No tab row renders anywhere in here.
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import { brandField } from "./partner.js";
import { figRow, plainTips, page, bind, esc, go, toast, ui, plural, firstName, inits, ordinal, fmtDate, shortDate, resumeHash, roundWhere, roundClub, roundLoop, sect, tip, h2tip, infoBtn, sheet, confirmSheet, promptSheet, shareLink, qrHtml, avatar, themeRadios, bindChips, appTheme, leagueTheme, themePin, leagueLookName, swatchStrip, paint, themeHere, app, iconBtn, ICONS, leagueBadge, courseBy } from "../ui.js";
import { headToHead, leagueCards, leagueStats, fmtToPar, fmtIndex, memberSet, golfersOf, isMatchFormat, isTeamFormat, computeLeaving, roundRanking, dayCard, inSeatOrder, majorSetting, MAJOR_WEIGHTS, decidesMajor, eloSetting, ELO_KS, ELO_WINS, majorsStandings } from "../model.js";
import { ANIMALS, FIELDS, choices, crestOf, crestKey, swatchOf, isCrest } from "../avatar.js";
import { shownSeason, seasonRounds, FORMAT_NAMES, FORMAT_MODE, FORMAT_BLURB, formatNote, MATCH_BASIS, ELO_BASIS, H2H_BASES, basisRow, basisWord, leagueResults, standingsFor, standingsTable, boardLine, eloDelta, eloDay, sinceLast, isMyRow, myRow, boardOverTime, climbs, matchSentence, basisTaker, tieWords, leftOut, leftLine, seasonBar, pickSeason, placeText, placeOrdinal, dayWinners, nameHtml, numbered, rankedDay, isMajors, dayWhere, majorName, marksMajors, isMajorDay, layoutOf, majorTimes, dayIs, dayCount, daysPlayed, siteOf, unconfirmed } from "./formats.js";
import { societyNumbers, leaguePlayerBody, basisSheetBody, h2hParts, honourSheet, honoursPage, honoursRest, majorsStatsBody, majorsPlayerBody } from "./stats.js";
import { claimSheet, candidateSub } from "./gate.js";
import { sendTable, sendSeason, sendDay } from "../images.js";
import { comingUp, eventRow, newEvent, settingUp } from "./event.js";
import { inPlayoff, playoffSheet } from "./playoff.js";
import { playedMajor, planMark } from "./series.js";
import { rosterJoin, rosterLeave, rosterAct, resignWords, withList } from "./roster.js";

/** Whether this phone's account runs the league. */
export function runsIt(g) {
  const me = S.myAccount();
  if (!me) return false;
  if (!g.owner || g.owner === me) return true;
  const m = S.myMembership(g.id);
  return !!m && ["owner", "organiser"].includes(m.role);
}

// ---------------------------------------------------------------- inviting
// the names on each society's cards that nobody on Hagolf has said are them, as last asked for
const heldFree = new Map();

/** The unclaimed names on a society's cards: the last list asked for, or a fresh one. */
async function freeNames(gid) {
  if (heldFree.has(gid)) return heldFree.get(gid);
  const free = (await F.candidatesOf(gid)).candidates.filter(c => !c.claimedBy);
  heldFree.set(gid, free);
  return free;
}

/** A link that works once and joins whoever opens it as this name: its seats on the society's cards become theirs. */
async function sendNameLink(g, pid, name) {
  try { const r = await F.playerLink(g.id, pid); await shareLink(r.url, `${g.name} on Hagolf`, `Join ${g.name} on Hagolf as ${name}`); }
  catch (e) { toast(e.message, 5000); }
}

/** One unclaimed name with its Send link button; in a sheet the button answers the sheet. */
const nameRow = (c, all, inSheet = false) => `<div><span class="lead">${avatar(c.name)}<div><div class="name">${esc(c.name)}</div><div class="muted small">${esc(candidateSub(c, all))}</div></div></span>
  <button class="btn small" data-act="${inSheet ? `name:${esc(c.id)}` : "send-name"}" data-pid="${esc(c.id)}" data-name="${esc(c.name)}"${inSheet ? " data-sheet-act" : ""}>Send link</button></div>`;
const nameList = (free, inSheet) => `<div class="list">${free.map(c => nameRow(c, free, inSheet)).join("")}</div>`;
const nameWords = listed => `A link of their own works once and joins them as that name.${listed ? " Their address has to be on the members list too." : ""}`;

export async function inviteSheet(g) {
  if (!A.signedIn()) return toast("Sign in to invite people");
  const friends = F.held().friends;
  const listed = !!rosterOf(g);
  let free = heldFree.get(g.id) || null;
  const names = `<label>Names on the cards</label><p class="muted small">${esc(nameWords(listed))}</p>`;
  const v = await sheet({ title: `Invite people to ${g.name}`, lead: `Friends get it in their inbox. The group link is the same every time you share it and lets in ${listed ? "anyone on the members list" : "anyone"}: paste it in the group chat.`,
    body: `${friends.length ? `<div class="list">${friends.map(f => `<label style="margin:0;font:inherit"><span class="lead">${avatar(f.name, "", f.look)}<div><div class="name">${esc(f.name)}</div></div></span><input type="checkbox" name="fr" value="${esc(f.id)}"></label>`).join("")}</div>` : ""}
      <div data-names>${!free ? `${names}<p class="muted small">Loading…</p>` : free.length ? `${names}${nameList(free, true)}` : ""}</div>`,
    actions: [...(friends.length ? [{ label: "Invite ticked friends", value: "friends", kind: "primary" }] : []),
      { label: "Share the group link", value: "link", kind: friends.length ? "" : "primary" },
      { label: "Show a QR code", value: "qr" }, { label: "Cancel", value: "no" }],
    onOpen: el => {
      window.__sheetEl = el;
      // the names come from the server; until they do the sheet says so, and a list that comes back empty goes
      if (!free) freeNames(g.id).then(got => { free = got; }, () => { free = []; }).then(() => {
        const box = el.querySelector("[data-names]");
        if (box) box.innerHTML = free.length ? `${names}${nameList(free, true)}` : "";
      });
    } });
  const ids = window.__sheetEl ? [...window.__sheetEl.querySelectorAll("input[name=fr]:checked")].map(i => i.value) : [];
  window.__sheetEl = null;
  if (v && v.startsWith("name:")) {
    const c = (free || []).find(x => x.id === v.slice(5));
    return c && sendNameLink(g, c.id, c.name);
  }
  if (v === "friends") {
    if (!ids.length) return toast("Tick at least one friend");
    let n = 0;
    for (const id of ids) { try { await F.inviteFriend(g.id, id); n++; } catch (e) { toast(e.message, 4000); } }
    if (n) toast(`Invited ${plural(n, "friend")}`);
  } else if (v === "link" || v === "qr") {
    try {
      await Y.push();   // a society made a moment ago is not on the Worker yet
      const r = await F.groupLink(g.id);
      if (v === "link") await shareLink(r.url, `Join ${g.name} on Hagolf`, `Join ${g.name} on Hagolf`);
      else await sheet({ title: g.name, lead: `${listed ? "Anyone on the members list" : "Anyone"} who scans this joins. It is the group link, and stays the same until an organiser resets it in Settings.`, body: `${qrHtml(r.url)}<div class="linkbox">${esc(r.url)}</div>`, actions: [{ label: "Done", value: "ok", kind: "primary" }] });
    } catch (e) { toast(e.message, 5000); }
  }
}

async function boardShare(g, kind) {
  const v = await sheet({ title: "Share", lead: g.name, body: `<div class="list">
      ${leagueCards(leagueResults(g, shownSeason(g)).Ms).length ? `<button data-sheet="table"><span class="lead">${ICONS.image}<div><div class="name">Send the table</div><div class="muted small">An image for the group chat, seen before it goes</div></div></span><span class="chev">›</span></button>` : ""}
      <button data-sheet="link"><span class="lead">${ICONS.link}<div><div class="name">Send a link to the board</div><div class="muted small">Anyone can read it, no sign-in</div></div></span><span class="chev">›</span></button>
      <button data-sheet="images"><span class="lead">${ICONS.chart}<div><div class="name">Other images…</div><div class="muted small">Every table and the season's sheets, in any look</div></div></span><span class="chev">›</span></button></div>` });
  if (v === "table") return sendTable(g.id, kind);
  if (v === "images") return go(`#leagueimages/${g.id}/standings:${kind}`);
  if (v !== "link") return;
  if (!g.token || !g.visibility || g.visibility === "private") {
    const ok = await confirmSheet("Share the board?", "Anyone with the link can read the table, without signing in. Reading is not joining.", { label: "Make it readable by link" });
    if (!ok) return;
    try { const r = await setVisibility(g.id, { visibility: "link" }); Object.assign(g, { visibility: r.visibility, token: r.token }); S.afterPull(); } catch (e) { return toast(e.message, 5000); }
  }
  await shareLink(`${location.origin}${location.pathname}#board/${g.token}`, `${g.name} on Hagolf`, `The ${g.name} table`);
}

/** The Worker only knows a society once it has been pushed, so a new one goes up before its board is changed. */
async function setVisibility(gid, body) {
  await Y.push();
  return F.setVisibility(gid, body);
}

// ---------------------------------------------------------------- the pieces every view shares
/** Everything a view needs, computed once: a league is expensive enough that twice is worth avoiding. */
function ctx(g) {
  const { Ms, members } = leagueResults(g, shownSeason(g));
  const formats = S.cleanFormats(g.formats);
  const kind = formats.includes(ui.boardOf[g.id]) ? ui.boardOf[g.id] : formats[0];
  return { g, gid: g.id, Ms, members, formats, kind, me: S.me(), runs: runsIt(g) };
}

const cardKey = c => encodeURIComponent(c.key ?? c.id);
/** A day as it is headed: a major by its name, any other day by its date. */
const dayTitle = (g, c) => isMajorDay(g, c) ? majorName(c) : c.date ? fmtDate(c.date) : c.name;
/** Where a league member's own page lives: a contact has one, an account that claimed them has another. */
const personHash = id => (S.state.players.find(x => x.id === id && !x.deleted) ? `#player/${id}` : `#person/${id}`);

/** Invite, share and, for whoever runs it, the settings, as icons in the header. */
// a society of majors alone is its organisers' to invite to
const headActions = (g, runs, gear) => iconBtn("share-board", "share", "Share and images") + iconBtn("lgmenu", "more", "More");

/** ⋯: inviting, the settings and the table as an image, kept off the page. */
async function leagueMenu(C) {
  const { g } = C;
  const v = await sheet({ title: g.name, body: `<div class="list">
      ${C.runs || !isMajors(g) ? `<button data-sheet="invite"><span class="lead">${ICONS.friend}<div><div class="name">Invite people</div><div class="muted small">To their inbox, or the group link</div></div></span><span class="chev">›</span></button>` : ""}
      ${leagueCards(C.Ms).length ? `<button data-sheet="table"><span class="lead">${ICONS.image}<div><div class="name">Send the table</div><div class="muted small">An image for the group chat, seen before it goes</div></div></span><span class="chev">›</span></button>` : ""}
      ${C.runs ? `<button data-sheet="settings"><span class="lead">${ICONS.settings}<div><div class="name">Settings</div><div class="muted small">Name, scoring, Elo, majors, who can read it, look</div></div></span><span class="chev">›</span></button>` : ""}
    </div>`, actions: [{ label: "Close", value: "no" }] });
  if (v === "invite") return inviteSheet(g);
  if (v === "table") return sendTable(C.gid, C.kind);
  if (v === "settings") return go(`#league/${C.gid}/admin`);
}

/**
 * Board, Numbers, Head to head, Days and Members: one tap each, as the society's layout has them. A society of majors has
 * no head to head, calls its days majors, and shows Members to its organisers only; a tour adds its Majors.
 */
const segs = (g, on, runs) => {
  const layout = layoutOf(g);
  const tabs = layout === "majors" ? [["", "Board"], ["stats", "Numbers"], ["days", "Majors"], ...(runs ? [["members", "Members"]] : [])]
    : [["", "Board"], ["stats", "Numbers"], ...(layout === "tour" ? [["majors", "Majors"]] : []), ["vs", "Head to&nbsp;head"], ["days", "Days"], ["members", "Members"]];
  // the same strip as the stats tabs: full-size tabs that scroll when the phone is too narrow for all of them, the edges fading
  return `<div class="tabrow"><div class="subtabs lsegs">${tabs.map(([v, l]) => `<a href="#league/${g.id}${v ? `/${v}` : ""}" class="${on === v ? "on" : ""}">${l}</a>`).join("")}</div></div>`;
};

function shell(g, title, body, { back = "#leagues", keepScroll = false, runs = runsIt(g), seg = null, wide = false, gear = true } = {}) {
  const season = seg !== null && seg !== "members" ? seasonBar(g) : "";
  page(title, `${seg !== null ? segs(g, seg, runs) : ""}${season}${body}`, { back, actions: headActions(g, runs, gear), bell: false, keepScroll, wide });
}

/** Today: the society's day card while one is going; starting one lives under Days. */
function todayCard(C) {
  const today = S.today();
  const day = S.rounds().find(r => r.leagueId === C.gid && r.date === today && r.status !== "done");
  if (day && day.event) return `<div class="rows">${eventRow(day)}</div>`;
  if (day) {
    const seated = !!S.mySeat(day), n = day.entries.filter(e => e.role !== "team").length;
    return `<div class="card todaycard"><div><div class="k caps">Today</div><div class="name">${esc(roundWhere(day))}</div><div class="muted small">${esc([dayIs(day), plural(n, "player"), plural(new Set(day.entries.map(e => e.group || 1)).size, "group")].filter(Boolean).join(" · "))}</div></div>
      ${seated ? `<a class="btn primary" href="${resumeHash(day)}">Open</a>` : `<button class="btn primary" data-act="dayjoin" data-rid="${esc(day.id)}">I'm playing</button>`}</div>`;
  }
  return "";
}

// ---------------------------------------------------------------- the board
/**
 * One standings row. Three things across -- where they are, who they are, and the one number the league is
 * decided on -- with everything that used to be a column said underneath in words.
 */
function boardRow(C, r, move, Sx) {
  const L = boardLine(C.kind, r, C.g);
  const mine = isMyRow(r, C.me);
  const d = move && move.was ? (move.was.has(r.id) ? move.was.get(r.id) - r.place : null) : undefined;
  const arrow = d === undefined ? "" : d === null ? `<i class="mv new">new</i>`
    : d > 0 ? `<i class="mv up">▲${d}</i>` : d < 0 ? `<i class="mv dn">▼${-d}</i>` : `<i class="mv"></i>`;   // held its place: nothing shown, the width kept so the points line up
  const cls = `hrow lrow${mine ? " me" : ""}${r.place <= 3 ? " pod" : ""}`, href = `#league/${C.gid}/p/${esc(r.id)}`;
  const who = `<span class="lp num">${placeText(r)}</span>${C.g.showGolfers ? avatar(r.name, "", F.lookOf(r.id)) : ""}
    <span class="t"><b>${nameHtml(r)}</b><span>${esc(L.sub)}</span></span>`;
  const val = `${esc(L.value)}<small class="u">${esc(L.unit)}</small>`;
  // on an Elo table the score opens how the last day was worked out; the name still goes to the player
  if (C.kind in ELO_BASIS && r.lastDate) return `<div class="${cls} lsplit" data-flip="${esc(r.id)}"><a class="lrl" href="${href}">${who}</a>
    ${arrow}<button type="button" class="v num" data-act="elo-calc" data-id="${esc(r.id)}" data-day="${esc(r.lastDate)}" data-kind="${esc(C.kind)}" aria-label="How ${esc(firstName(r.name))}'s last day was worked out">${val}</button></div>`;
  return `<a class="${cls}" href="${href}" data-flip="${esc(r.id)}">${who}${arrow}<span class="v num">${val}</span></a>`;
}

/**
 * Who is winning and by how much: the one fact a table of totals makes you do arithmetic for. Your own
 * place is not repeated here, because the strip above the board already carries it with its arrow.
 */

/** The head of the last-day panel: what it is, who took it, where and when, read left to right in three short lines. */
const lastHead = (kicker, who, c) => `<div class="k caps">${kicker}</div><h2>${esc(who)}</h2>
  <p class="where">${esc([dayWhere(c), fmtDate(c.date)].filter(Boolean).join(" · "))}</p>`;

/**
 * What the day did to one player's rating, and where it came from: the change on the right of the row, its
 * parts in words underneath. Nothing when they had no game that day (alone among guests on their card).
 */
function eloMoved(Sx, id, day) {
  const r = Sx.rows.find(x => x.id === id);
  const h = r && r.history.find(x => String(x.date) === day);
  if (!h) return { side: "", under: "" };
  const E = eloDay(h);
  const words = [...E.parts.map(([name, v]) => `${eloDelta(v)} ${name}`), ...(E.floored ? ["held at 0"] : [])].join(" · ");
  const dir = E.change > 0 ? " up" : E.change < 0 ? " dn" : "";
  return { side: `<button type="button" class="dv${dir}" data-act="elo-calc" data-id="${esc(id)}" data-day="${esc(day)}" aria-label="How ${esc(firstName(r.name))} got ${eloDelta(E.change)}">${eloDelta(E.change)}</button>`, under: words ? `<small>${esc(words)}</small>` : "" };
}

/** The day the league last played, as the whole field that walked it rather than one group's sheet. */
function lastDay(C, Sx, move, cards) {
  if (!move) return "";
  const c = move.last;
  const [D, board] = rankedDay(C.kind, c, C.Ms, C.members);
  const m = (c.matches || [])[0];
  const link = text => `<a class="thru caps dayl" href="#league/${C.gid}/day/${cardKey(c)}">${text} ›</a>`;
  if (!board.length && m) {
    return `<div class="panel lastout">${lastHead(`${isMajors(C.g) ? esc(majorName(c)) : "Last time out"} · match play`, m.leader ? m.sides[m.leader].map(firstName).join(" & ") : "Halved", c)}
    ${link(esc(matchSentence(m)))}</div>`;
  }
  if (!board.length) return "";
  const elo = C.kind in ELO_BASIS;
  // one card in the league means the day and the season are the same list; printing it twice says nothing --
  // unless the table is a rating, where the day's own gains and losses are news the season list does not carry
  const rows = elo ? (board.length > 7 ? board.slice(0, 6) : board) : cards > 1 ? board.slice(0, 3) : [];
  const win = board[0];
  const shared = dayWinners(board);
  const who = shared.length > 1 ? shared.slice(0, 2).map(p => firstName(p.name)).join(" & ") : firstName(win.name);
  const row = x => {
    const e = elo && x.id !== null ? eloMoved(Sx, x.id, move.day) : { side: "", under: "" };
    return `<div><span class="p">${x.place ? placeText(x) : "–"}</span><span class="who">${nameHtml(x)}${e.under}</span><span class="v">${esc(D.value(x))}</span>${elo ? e.side || `<span class="dv"></span>` : ""}</div>`;
  };
  return `<div class="panel lastout">${lastHead(`${isMajors(C.g) ? esc(majorName(c)) : "Last time out"}${shared.length > 1 ? " · shared" : ""}`, who, c)}
    ${rows.length ? `<div class="board${elo ? " elo" : ""}">${rows.map(row).join("")}</div>` : ""}
    ${link(`${plural(board.length, "player")} · the whole day`)}</div>`;
}

/** The league's face, and your own place under it, so nobody has to find themselves in the table. */
/** The crest, the name, how many days and players, and where you stand: one line over the table. */
function socLine(C, Sx, move) {
  const r = myRow(Sx.rows, C.me);
  const L = r ? boardLine(C.kind, r, C.g) : null;
  const d = r && move && move.was ? (move.was.has(r.id) ? move.was.get(r.id) - r.place : null) : undefined;
  const mv = d === undefined ? "" : d === null ? " · new" : d > 0 ? ` · <i class="mv up">▲${d}</i>` : d < 0 ? ` · <i class="mv dn">▼${-d}</i>` : "";
  const suffix = r && !r.tied ? ordinal(r.place).slice(String(r.place).length) : "";
  return `<div class="socline lhero">${leagueBadge(C.g, "big")}<div class="nm"><b>${esc(C.g.name)}</b><span>${esc([daysPlayed(C.g, C.Ms), plural(Sx.rows.length, "player")].join(" · "))}</span></div>
    ${r ? `<a class="you" href="#league/${C.gid}/p/${esc(r.id)}"><b>${placeText(r)}${suffix}<small>of ${Sx.rows.length}</small></b><span>${esc(L.value)} ${esc(L.unit)}${mv}</span></a>` : ""}</div>`;
}
/** Under the board: the whole table, the other tables these days make, and how this one is ranked. */
function boardFoot(C) {
  const others = C.formats.filter(f => f !== C.kind), names = others.map(f => FORMAT_NAMES[f]);
  const said = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "";
  return `<div class="rows foot">
    <a class="hrow" href="#league/${C.gid}/table/${C.kind}"><span class="t"><b>The whole table</b><span>Every player, every column</span></span><span class="chev">›</span></a>
    ${others.length ? `<a class="hrow" href="#league/${C.gid}/table/${others[0]}"><span class="t"><b>${esc(said)}</b><span>The other ${others.length === 1 ? "table" : "tables"} these days make</span></span><span class="chev">›</span></a>` : ""}
    <button type="button" class="hrow" data-tip="How the table is ranked"><span class="t"><b>How the table is ranked</b></span><span class="chev">›</span></button><template>${formatNote(C.kind, C.g)}<p>${esc(tieWords(C.kind))}</p></template>
  </div>`;
}

// ---------------------------------------------------------------- the climb
const CLIMB_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18"/><path d="m4 16 5-5 4 3 7-8"/></svg>`;
const climbBtn = (kind, Ms, on = false) => climbs(kind) && datesIn(Ms) >= 2
  ? `<button type="button" class="gbtn${on ? " on" : ""}" data-act="board-graph" data-kind="${esc(kind)}" aria-pressed="${on}" aria-label="${esc(FORMAT_NAMES[kind])} over time">${CLIMB_ICON}</button>` : "";
/** The graph in the table's place: every player's line, the one picked in colour, its figure under it. */
function climbBlock(C, kind) {
  const T = boardOverTime(C.g, C.Ms, C.members, kind);
  if (T.days.length < 2 || !T.players.length) return "";
  const mine = T.players.find(p => isMyRow(p, C.me));
  const pick = T.players.some(p => p.id === ui.climbPick[C.gid]) ? ui.climbPick[C.gid] : (mine || T.players[0]).id;
  const p = T.players.find(x => x.id === pick), n = T.days.length;
  return `<div class="climbwrap">${climbSvg(T, pick)}</div><p class="muted small climbfoot"><b>${esc(p.name)}</b> · ${esc(String(p.vals[n - 1]))} after ${plural(p.played.filter(Boolean).length, "day")} · tap a line</p>`;
}
const datesIn = Ms => new Set(Ms.map(M => M.date).filter(Boolean)).size;

/**
 * A gentle curve through the points (monotone cubic, Fritsch–Carlson): it never overshoots a point, so a day
 * sat out stays flat and a line never dips below the floor it climbed off.
 */
function smoothPath(pts) {
  const n = pts.length, f = v => v.toFixed(1);
  if (n < 2) return n ? `M${f(pts[0][0])},${f(pts[0][1])}` : "";
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let out = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = (x1 - x0) / 3;
    out += `C${f(x0 + h)},${f(y0 + m[i] * h)} ${f(x1 - h)},${f(y1 - m[i + 1] * h)} ${f(x1)},${f(y1)}`;
  }
  return out;
}

/**
 * Which days get a date under them: at most six, evenly spaced. A step that lands on both the first and the
 * last day is preferred; where the count of days allows none with three or more, the step starts on day one
 * and stops short of the end rather than squeezing an odd gap in before it.
 */
function dateTicks(n, max = 6) {
  if (n <= max) return [...Array(n).keys()];
  const count = s => Math.floor((n - 1) / s) + 1;
  let s = 1;
  while (count(s) > max) s++;
  const ends = Array.from({ length: n - s }, (_, k) => s + k).find(t => (n - 1) % t === 0 && count(t) >= 3);
  const step = ends || s;
  return Array.from({ length: count(step) }, (_, k) => k * step);
}

/**
 * Every player's score after each day. Nothing but the lines, the floor they rise off and a name at the end of
 * each: one line is followed in the accent and the rest are the field behind it.
 */
function climbSvg(T, pick) {
  const n = T.days.length;
  const vals = T.players.flatMap(p => p.vals).filter(v => v !== null);
  const hi = Math.max(1, ...vals), lo = Math.min(0, ...vals);
  const W = 340, H = 210, padL = 6, padR = 78, padT = 12, padB = 24;
  const X = i => padL + (i / (n - 1)) * (W - padL - padR);
  const Y = v => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const f = x => x.toFixed(1);
  const lineOf = p => {
    const first = p.vals.findIndex(v => v !== null);
    // someone who joins later climbs off the floor from the day before, not out of thin air
    const pts = first > 0 ? [[X(first - 1), Y(0)]] : [];
    p.vals.forEach((v, i) => { if (v !== null) pts.push([X(i), Y(v)]); });
    return smoothPath(pts);
  };
  // the end labels are stacked out of each other's way; where they cannot all fit, the followed one and the top of the table are named
  const room = Math.floor((H - padT - padB) / 12) + 1;
  const named = T.players.filter(p => p.id === pick || p.place <= room - 1).slice(0, room);
  const tags = named.map(p => ({ p, y: Y(p.vals[n - 1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < tags.length; i++) tags[i].y = Math.max(tags[i].y, tags[i - 1].y + 12);
  if (tags.length) tags[tags.length - 1].y = Math.min(tags[tags.length - 1].y, H - padB);
  for (let i = tags.length - 2; i >= 0; i--) tags[i].y = Math.min(tags[i].y, tags[i + 1].y - 12);
  const short = s => (s.length > 9 ? `${s.slice(0, 8)}…` : s);
  const dates = dateTicks(n).map(i => `<text class="cdate" x="${f(X(i))}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}">${esc(shortDate(T.days[i]))}</text>`).join("");
  const order = [...T.players].sort((a, b) => (a.id === pick) - (b.id === pick));
  return `<svg class="climb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Each player's score after every day, oldest on the left">
    <line class="cfloor" x1="${padL}" y1="${f(Y(0))}" x2="${W - padR}" y2="${f(Y(0))}"></line>
    ${order.map(p => `<g class="cline${p.id === pick ? " on" : ""}" data-who="${esc(p.id)}"><path class="chit" d="${lineOf(p)}"></path>
      <path d="${lineOf(p)}"></path><title>${esc(p.name)}</title></g>`).join("")}
    ${tags.map(({ p, y }) => `<text class="ctag${p.id === pick ? " on" : ""}" data-who="${esc(p.id)}" x="${f(W - padR + 8)}" y="${f(y + 3.5)}">${esc(short(firstName(p.name)))} <tspan>${esc(String(p.vals[n - 1]))}</tspan></text>`).join("")}
    ${dates}</svg>`;
}

async function climbSheet(C, kind) {
  const T = boardOverTime(C.g, C.Ms, C.members, kind);
  if (T.days.length < 2 || !T.players.length) return;
  const mine = T.players.find(p => isMyRow(p, C.me));
  let pick = (mine || T.players[0]).id;
  const foot = () => {
    const p = T.players.find(x => x.id === pick), n = T.days.length;
    return `<b>${esc(p.name)}</b> · ${esc(String(p.vals[n - 1]))} after ${plural(p.played.filter(Boolean).length, "day")}`;
  };
  await sheet({ title: FORMAT_NAMES[kind],
    body: `<div class="climbwrap">${climbSvg(T, pick)}</div><p class="muted small climbfoot">${foot()}</p>`,
    onOpen: el => el.addEventListener("click", ev => {
      const w = ev.target.closest("[data-who]");
      if (!w || w.dataset.who === pick) return;
      pick = w.dataset.who;
      el.querySelector(".climbwrap").innerHTML = climbSvg(T, pick);
      el.querySelector(".climbfoot").innerHTML = foot();
    }) });
}

/** The sentences that are only true sometimes, and are therefore only drawn when they are. */
function boardNotes(C, Sx) {
  const out = [];
  if (C.g.bestN && !(C.kind in MATCH_BASIS) && !(C.kind in ELO_BASIS)) {
    const top = Sx.rows[0];
    out.push(top && top.counted_n >= C.g.bestN
      ? `Each player's best ${C.g.bestN} days count. ${esc(firstName(top.name))} is counting ${top.counted_n} of ${top.played}.`
      : `Each player's best ${C.g.bestN} days count — nobody has ${C.g.bestN} yet, so every day is counting.`);
  }
  // a member counts from the date beside them, so cards they played before it drop out: say so rather than let a day vanish
  const from = C.members.since, early = from ? C.Ms.flatMap(M => golfersOf(M).filter(p => from.get(p.id) && M.date && M.date < from.get(p.id))).length : 0;
  if (early) out.push(`${plural(early, "day")} played before a member's date ${early === 1 ? "does" : "do"} not count; the dates are under Members.`);
  return (out.length ? `<p class="muted small bnotes">${out.join(" ")}</p>` : "") + leftLine(leftOut(C.Ms, C.members, C.kind));
}

function boardView(C, keepScroll) {
  const { g, gid } = C;
  ui.statsWho[gid] = "";   // the stats poster reads this; the board is the field
  if (!C.Ms.length) return emptyBoard(C);
  const Sx = standingsFor(g, C.Ms, C.members, C.kind);
  const move = sinceLast(g, C.Ms, C.members, C.kind);
  const nCards = dayCount(g, C.Ms);
  const pick = C.formats.length > 1
    ? `<button class="tblhead" data-act="board-pick">${esc(FORMAT_NAMES[C.kind])} <i aria-hidden="true">⌄</i></button>`
    : `<div class="tblhead one">${esc(FORMAT_NAMES[C.kind])}</div>`;
  const graph = !!ui.graphOn[gid] && climbs(C.kind) && datesIn(C.Ms) >= 2;
  const SHOWN = 6;
  const shown = Sx.rows.length > SHOWN + 1 ? Sx.rows.slice(0, SHOWN) : Sx.rows;
  const table = Sx.rows.length ? `<div class="rows lboard">${shown.map(r => boardRow(C, r, move, Sx)).join("")}
      ${shown.length < Sx.rows.length ? `<a class="hrow more" href="#league/${gid}/table/${C.kind}"><span class="t"><b>The whole table</b><span>${plural(Sx.rows.length, "player")}</span></span><span class="chev">›</span></a>` : ""}</div>`
    : `<p class="muted center" style="margin:22px 0">${C.kind in ELO_BASIS ? "Nobody has a rating yet — it needs two of the society's players out on the same day." : C.kind in MATCH_BASIS ? `Nobody has played a match yet — a ${esc(FORMAT_NAMES[C.kind])} table needs two of its players out on the same day.` : "Nothing to rank yet."}</p>`;
  // the society and you on one line, the table (or its graph in the table's place), the last day, and the rest in rows
  const body = `
    ${todayCard(C)}
    ${claimBanner(C)}
    ${socLine(C, Sx, move)}
    <div class="tblbar">${pick}${climbBtn(C.kind, C.Ms, graph)}</div>
    ${graph ? climbBlock(C, C.kind) : table}
    ${boardNotes(C, Sx)}
    ${lastDay(C, Sx, move, nCards)}
    ${boardFoot(C)}`;
  shell(g, g.name, body, { keepScroll, runs: C.runs, seg: "" });
  wireBoard(C, Sx);
  freshGolfers(C, `#league/${gid}`, () => boardView(ctx(g), true));
}

/** A board that shows golfers asks for the members' latest ones, and draws again if any changed. */
function freshGolfers(C, hash, redraw) {
  if (!C.g.showGolfers || !A.signedIn()) return;
  F.membersOf(C.gid).then(r => { if (r.looksChanged && location.hash === hash) redraw(); }).catch(() => {});
}

/**
 * The whole table, with the page to itself. A board squeezed between a hero and a row of doors is the thing
 * that felt claustrophobic, so here it gets the room: the name of the table at the top is also how you change
 * which table you are reading, and nothing else competes with the rows.
 */
function tableView(C, fmt, keep = false) {
  const kind = C.formats.includes(fmt) ? fmt : C.kind;
  const Cx = { ...C, kind };
  if (!C.Ms.length) return emptyBoard(C);
  const Sx = standingsFor(C.g, C.Ms, C.members, kind);
  const move = sinceLast(C.g, C.Ms, C.members, kind);
  const mine = myRow(Sx.rows, C.me);
  const head = C.formats.length > 1
    ? `<button class="tblhead" data-act="table-pick">${esc(FORMAT_NAMES[kind])} <i aria-hidden="true">⌄</i></button>`
    : `<div class="tblhead one">${esc(FORMAT_NAMES[kind])}</div>`;
  shell(C.g, C.g.name, plainTips(`
    <div class="tblbar">${head}${climbBtn(kind, C.Ms)}${infoBtn(FORMAT_NAMES[kind], `${formatNote(kind, C.g)}<p>${esc(tieWords(kind))}</p>${C.formats.length > 1 ? `<p>${plural(C.formats.length, "way")} of scoring these days${mine ? `; you are ${placeOrdinal(mine)} here` : ""}. Tap the name over the table to change it.</p>` : ""}`)}</div>
    ${Sx.rows.length ? `<div class="rows lboard roomy">${Sx.rows.map(r => boardRow(Cx, r, move, Sx)).join("")}</div>`
      : `<p class="muted center" style="margin:22px 0">${kind in ELO_BASIS ? "Nobody has a rating yet — it needs two of the society's players out on the same day." : kind in MATCH_BASIS ? `Nobody has played a match yet — a ${esc(FORMAT_NAMES[kind])} table needs two of its players out on the same day.` : "Nothing to rank yet."}</p>`}
    ${boardNotes(Cx, Sx)}
    <div class="rows foot"><button class="hrow" data-act="board-cols"><span class="t"><b>Every column</b></span><span class="chev">›</span></button></div>`),
    { back: `#league/${C.gid}`, runs: C.runs, keepScroll: keep });
  freshGolfers(C, location.hash, () => tableView(ctx(C.g), fmt, true));
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "board-cols") return columnsSheet(Cx, Sx);
    if (b.dataset.act === "table-pick") {
      const v = await formatSheet(Cx);
      if (v) { ui.boardOf[C.gid] = v; go(`#league/${C.gid}/table/${v}`); }
    }
  });
}

/** Any member of the league, by name. The old screen had two selects; this is the same reach, one tap. */
async function pickMember(C, title, exclude) {
  const nameOf = id => saidIn(C, id);
  const list = C.members.filter(m => m !== exclude).sort((x, y) => nameOf(x).localeCompare(nameOf(y)));
  const v = await sheet({ title, lead: "Anybody who has played a day in this society.",
    body: `<div class="fmtpicks">${list.map(m => `<button class="fmtpick" data-sheet="${esc(m)}"><span><b>${esc(nameOf(m))}</b></span></button>`).join("")}</div>`,
    actions: [{ label: "Cancel", value: "no" }] });
  return v && v !== "no" ? v : null;
}

/** The pair the head-to-head opens on, named, so the menu says what is behind it. */
function h2hPair(C, Sx) {
  const mine = myRow(Sx.rows, C.me);
  const a = mine ? mine.id : (Sx.rows[0] && Sx.rows[0].id);
  const b = (Sx.rows.find(r => r.id !== a) || {}).id;
  if (!a || !b) return null;
  const them = Sx.rows.find(r => r.id === b);
  return { href: `#league/${C.gid}/vs/${a}/${b}`, sub: mine ? `You and ${firstName(them.name)}` : `${firstName(Sx.rows[0].name)} and ${firstName(them.name)}` };
}

/** Somebody has joined and the cards do not know which player is them. The prompt belongs where they are. */
function claimBanner(C) {
  if (!A.signedIn() || !C.me) return "";
  const m = S.myMembership(C.gid);
  return m && m.claim === "none" ? `<button class="banner accent" data-act="claim-me">Which player on these cards is you?</button>` : "";
}

function emptyBoard(C) {
  const { g, gid } = C;
  const attached = new Set(S.leagueRoundIds(gid));
  const loose = S.rounds().filter(r => r.status === "done" && !attached.has(r.id) && S.iPlayed(r)).length;
  const upcoming = comingUp().filter(r => r.leagueId === gid);
  // a society of majors alone plays the majors its organisers set up as events: nobody starts a card, only they add a round
  const majors = isMajors(g), adds = C.runs || !majors;
  shell(g, g.name, `
    <section class="inplay"><div class="rule"></div>
      <div class="k quiet">${majors ? "No major played yet" : "Nothing scored yet"}</div><h1>${esc(g.name)}</h1>
      <p class="where">${esc(C.formats.map(f => FORMAT_NAMES[f]).join(" · "))}${g.bestN ? ` · best ${g.bestN} days count` : ""}</p></section>
    ${majors && C.runs ? `<button class="btn primary plate" data-act="new-event">New major</button>` : ""}
    ${adds ? `${majors ? "" : `<button class="btn primary plate" data-act="new-in-league">Start the day</button>
    ${sect("Or")}`}
    <div class="rows">
      <a class="hrow" href="#league/${gid}/rounds"><span class="t"><b>Add a card you already played</b>
        <span>${loose ? `${plural(loose, "finished card")} of yours ${loose === 1 ? "is" : "are"} not in this society` : "Nothing of yours is waiting"}</span></span><span class="chev">›</span></a>
    </div>` : ""}
    ${upcoming.length || (C.runs && !majors) ? `${sect("Coming up")}<div class="rows">${upcoming.map(eventRow).join("")}${C.runs && !majors ? `<button class="hrow more" data-act="new-event"><span class="t"><b>New event</b><span>A date, a loop, the field, tee times and the draw</span></span></button>` : ""}</div>` : ""}`, { runs: C.runs });
  wireBoard(C, { rows: [] });
}

function wireBoard(C, Sx) {
  bind(async ev => {
    const w = ev.target.closest("[data-who]");
    if (w) { ui.climbPick[C.gid] = w.dataset.who; return boardView(ctx(C.g), true); }
    const b0 = ev.target.closest("[data-act=board-graph]");
    if (b0) { ui.graphOn[C.gid] = !ui.graphOn[C.gid]; return boardView(ctx(C.g), true); }
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "board-pick") { const v = await formatSheet(C); if (v) { ui.boardOf[C.gid] = v; league(C.gid); } return; }
    if (act === "board-cols") return columnsSheet(C, Sx);
    if (act === "new-in-league" && !isMajors(C.g)) return playToday(C);
    if (act === "new-event") return newEvent(C.gid);
    if (act === "claim-me") { try { const r = await F.candidatesOf(C.gid); await claimSheet(C.gid, r.candidates); league(C.gid); } catch (e) { toast(e.message, 5000); } }
  });
}

/**
 * How this league is scored, and where you are in each of the ways it keeps. The eight formats are two
 * choices -- what a hole or a round is settled on, and how that is paid out -- so the sheet says both.
 */
async function formatSheet(C) {
  const rowOf = f => {
    const T = standingsFor(C.g, C.Ms, C.members, f);
    const mine = myRow(T.rows, C.me);
    return `<button class="fmtpick${f === C.kind ? " on" : ""}" data-sheet="${f}">
      <span><b>${esc(FORMAT_NAMES[f])}</b><small>${esc(FORMAT_BLURB[f])}</small></span>
      ${mine ? `<i>you ${placeOrdinal(mine)}</i>` : T.rows[0] ? `<i>${esc(firstName(T.rows[0].name))} leads</i>` : ""}</button>`;
  };
  const v = await sheet({ title: "How this society is scored",
    lead: "Every way this society keeps, and where you are in each. They are the same days read differently, so the places can disagree — that is the point.",
    body: `<div class="fmtpicks">${C.formats.map(rowOf).join("")}</div>`,
    actions: [{ label: "Cancel", value: "no" }] });
  return v && v !== "no" && C.formats.includes(v) ? v : null;
}

/** Every column of the table it is called on, as the app has always drawn it, with its own words under it. */
const columnsSheet = (C, Sx) => sheet({ title: FORMAT_NAMES[C.kind],
  body: `<div class="tscroll">${standingsTable(C.kind, Sx, C.g, C.me, "nowrap")}</div><div class="tipbody" style="margin-top:12px">${formatNote(C.kind, C.g)}</div>`,
  actions: [{ label: "Done", value: "ok", kind: "primary" }] });

// ---------------------------------------------------------------- the days
/** How many played the day's rounds of golf: one its board leaves out for want of an index played too. */
const dayField = (C, c) => new Set((c.rounds || []).filter(M => !isMatchFormat(M.format)).flatMap(golfersOf)
  .filter(p => p.id === null || memberSet(C.members).has(p.id, c.date)).map(p => p.id ?? `name:${p.name}`)).size;

/** A scramble's teams on the day, ranked as the card's own review ranks them: the society's tables count golfers, so they leave teams out. */
function teamBoards(c) {
  return (c.rounds || []).filter(M => isTeamFormat(M.format) && !isMatchFormat(M.format)).map(M => {
    const r = S.getRound(M.id), course = r && courseBy(r.course);
    if (!course) return null;
    try {
      const scored = S.toModelRound(r), left = computeLeaving(course, scored).left;
      scored.entries = inSeatOrder(scored.entries, e => e.id);
      return { M, rows: roundRanking(course, { ...scored, entries: scored.entries.filter(e => !left.some(x => x.id === e.id)), final: true }).rows };
    } catch (e) { return null; }
  }).filter(x => x && x.rows.length);
}
const teamsWon = T => T.rows.filter(x => x.place === 1).map(x => x.name).join(" & ");
const teamCount = Ts => plural(Ts.reduce((n, T) => n + T.rows.length, 0), "team");

/** The days played, newest first; `only` the majors of a tour, each with both its trophies. */
/** Who won each major's trophies, by the kind of trophy, for the table at the top of the majors tab. */
function majorWins(C, cards) {
  const won = new Map();
  const add = (p, kind) => {
    if (p.id === null || p.id === undefined) return;
    if (!won.has(p.id)) won.set(p.id, { id: p.id, name: p.name, n: 0, kinds: {} });
    const w = won.get(p.id); w.name = p.name; w.n += 1; w.kinds[kind] = (w.kinds[kind] || 0) + 1;
  };
  for (const c of cards) {
    for (const [kind, k] of [["Stableford", "stableford"], ["Gross", "stroke"]]) for (const p of rankedDay(k, c, C.Ms, C.members)[1].filter(x => x.place === 1)) add(p, kind);
    for (const m of c.matches || []) if (m.result && m.leader) for (const p of m.players[m.leader]) add(p, "Match");
  }
  return won;
}

function daysView(C, only = false) {
  const majors = isMajors(C.g);
  const cards = leagueCards(C.Ms).filter(c => !only || decidesMajor(c)).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const upcoming = comingUp().filter(r => r.leagueId === C.gid && (!only || dayIs(r, true) === "Major"));
  const setup = C.runs ? settingUp(C.gid) : "";
  const ranked = (k, c) => rankedDay(k, c, C.Ms, C.members);
  const row = c => {
    const [D, board] = ranked(only ? "stableford" : C.kind, c);
    const top = board[0];
    const n = dayField(C, c);
    // a major is its name and one line; who won its trophies is on its own page, since a major is won twice
    if (only || majors) {
      const ev = dayEvent(c), stages = ev ? S.eventRounds(ev.id).length : 0;
      return `<a class="hrow" href="#league/${C.gid}/day/${cardKey(c)}"><span class="t"><b>${esc(majorName(c))}</b>
        <span>${esc([c.date ? fmtDate(c.date) : "", dayWhere(c), stages > 1 ? plural(stages, "stage") : "", n ? `${n} played` : ""].filter(Boolean).join(" · "))}</span></span><span class="chev">›</span></a>`;
    }
    const won = dayWinners(board);
    const who = top ? (won.length > 1 ? won.slice(0, 2).map(p => firstName(p.name)).join(" & ") : firstName(top.name)) : "";
    const matches = (c.matches || []).map(matchSentence);
    const teams = top ? [] : teamBoards(c);
    const sub = [c.major ? decidesMajor(c) ? "Major" : "Major stage" : "", dayWhere(c), who ? `${who} won` : teams.length ? `${teamsWon(teams[0])} won` : "",
      n ? plural(n, "player") : teams.length ? teamCount(teams) : "", ...matches].filter(Boolean).join(" · ");
    return figRow(`#league/${C.gid}/day/${cardKey(c)}`, dayTitle(C.g, c), top ? esc(D.value(top)) : teams.length ? esc(teams[0].rows[0].main) : "", top ? D.unit : "", sub);
  };
  const newRow = `<button class="hrow more" data-act="new-event"><span class="t"><b>${majors || only ? "New major" : "New event"}</b></span><span class="chev">›</span></button>`;
  if (only) {
    const W = majorWins(C, cards);
    const kinds = ["Stableford", "Gross", "Match"].filter(k => [...W.values()].some(w => w.kinds[k]));
    const rows = majorsStandings(C.Ms, C.members).rows.map(r => ({ ...r, w: W.get(r.id) || { n: 0, kinds: {} } })).sort((x, y) => y.w.n - x.w.n || x.name.localeCompare(y.name));
    const table = rows.length ? `<h2>${ICONS.trophy}Major wins</h2><div class="card"><table class="formtbl"><tr><th>Player</th><th>Majors</th>${kinds.map(k => `<th>${k}</th>`).join("")}</tr>
      ${rows.map(r => `<tr${r.w.n ? "" : ' class="muted"'}><td>${nameHtml(r)}</td><td class="g">${r.w.n || "&ndash;"}</td>${kinds.map(k => `<td>${r.w.kinds[k] || "&ndash;"}</td>`).join("")}</tr>`).join("")}</table></div>` : "";
    shell(C.g, C.g.name, plainTips(`
      ${table}
      ${upcoming.length || setup ? `<h2>${ICONS.flag}Coming up</h2><div class="rows">${setup}${upcoming.map(eventRow).join("")}${C.runs ? newRow : ""}</div>` : C.runs ? `<div class="rows">${newRow}</div>` : ""}
      ${cards.length ? `<h2>${ICONS.trophy}Played</h2><div class="rows">${cards.map(row).join("")}</div>` : `<p class="muted center" style="margin:30px 0">No major played yet.</p>`}
      ${tip("<p>A major is a day that matters more. The organisers make a day one as they set it up, or once it is played. It hands out a Stableford and a gross trophy, a tie for either goes to extra holes, and the settings say what it counts for in the Elo.</p>", "What a major is")}`),
      { back: "#leagues", runs: C.runs, seg: "majors" });
    bind(async ev => {
      if (await common(C, ev)) return;
      if (ev.target.closest("[data-act=new-event]")) return newEvent(C.gid, true);
    });
    return;
  }
  // a player in a society of majors has no Members tab, so leaving it is offered here
  const leave = majors && !C.runs && S.myMembership(C.gid) ? `<button class="quietlink" data-act="leave">Leave this society</button>` : "";
  shell(C.g, C.g.name, plainTips(`
    ${upcoming.length || setup ? `<h2>${ICONS.flag}Coming up</h2><div class="rows">${setup}${upcoming.map(eventRow).join("")}${C.runs ? newRow : ""}</div>` : C.runs ? `<div class="rows">${newRow}</div>` : ""}
    ${cards.length ? `<h2>${ICONS.card}Played</h2><div class="rows">${cards.map(row).join("")}</div>` : `<p class="muted center" style="margin:30px 0">${majors ? "No major played yet." : "No days played in this society yet."}</p>`}
    ${majors ? "" : `<button class="btn primary big" data-act="new-in-league">Start the day</button>`}
    ${C.runs || (A.signedIn() && !majors) ? `<div class="rows" style="margin-top:18px"><a class="hrow" href="#league/${C.gid}/rounds"><span class="t"><b>Add or take out a card</b><span>Every finished card, in this society or waiting to go in</span></span><span class="chev">›</span></a></div>` : ""}
    ${leave}
    ${majors ? tip("<p>Every day this society plays is a major: every card in it with the same date on the same loop is one field, however many groups went out. Each major hands out two trophies, a Stableford one and a gross one.</p><p>Golfers level on the total for a trophy play extra holes for it, once every group is in: whoever is not best on one drops out, until one is left. An organiser enters each extra hole and the par it is played to.</p><p>The organisers set each major up as an event, with its field and tee times. Players score their own group on the day; once a card is finished only the organisers change it.</p>", "One day is one major")
      : tip("<p>A society counts by the day, not by the card a group handed in. Every card in this society with the same date on the same loop is one day, so two fourballs round the same nine on a Sunday are one field of eight rather than two fields of four. A golfer on two of those cards, going round again, makes the second a day of its own, so nobody is in one field twice.</p><p>That is what every table here is built on.</p>", "One day, every group's card")}`),
    { back: "#leagues", runs: C.runs, seg: "days" });
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (b && b.dataset.act === "new-in-league" && !majors) return playToday(C);
    if (b && b.dataset.act === "new-event") return newEvent(C.gid);
    if (b && b.dataset.act === "leave") return leaveSociety(C, null);
  });
}

function dayView(C, key) {
  const c = dayCard(leagueCards(C.Ms), key || "");   // router.js has already decoded it
  if (!c) return go(`#league/${C.gid}/days`);
  // a major is won twice, so it shows both boards: the Stableford one, then the gross one; a stage leading on to it
  // (a seeding or qualifying day) hands out no trophies, so it has one board, as an ordinary day does
  const crowned = decidesMajor(c) || (!c.major && (C.kind === "majors" || isMajors(C.g)));
  const boards = (crowned ? [["Stableford", "stableford"], ["Gross", "stroke"]] : [["", C.kind]]).map(([title, k]) => {
    const [D, board, run] = rankedDay(k, c, C.Ms, C.members);
    return { title, D, board, run };
  });
  const { D, board } = boards[0];
  const move = sinceLast(C.g, C.Ms, C.members, C.kind);
  const isLast = move && String(move.last.key ?? move.last.id) === String(c.key ?? c.id);
  // the table moves by the date, not the card: every card of the last date shows what that date did, and says so
  const changed = move && move.was && c.date && String(c.date) === move.day ? movedOnTheDay(C, move) : "";
  const sheets = c.rounds || [];
  const matches = c.matches || [];
  const teams = teamBoards(c);
  // on an Elo table each player's change that day sits at the end of their row, and opens how it was worked out
  const SxE = C.kind in ELO_BASIS && c.date ? standingsFor(C.g, C.Ms, C.members, C.kind) : null;
  const moved = p => SxE && p.id ? eloMoved(SxE, p.id, String(c.date)) : { side: "", under: "" };
  const rename = C.runs && crowned ? `<div class="sendrow"><button class="sendlink" data-act="rename-major">Rename this major</button></div>` : "";
  const major = isMajorDay(C.g, c), site = siteOf(C.g), rows = (c.rounds || []).map(M => S.leagueRoundRow(C.gid, M.id)).filter(Boolean);
  // marked in the app, a major of a society with a site is a draft there until announced or recorded, and the site's after
  const pending = rows.some(x => unconfirmed(C.g, x)), F = (rows.find(x => x.fixture) || {}).fixture || null, held = !!F && !F.draft;
  const ev = dayEvent(c);
  const mark = held ? `<div class="sendrow"><a class="sendlink" href="${esc(`${site ? site.url : ""}/results?m=${encodeURIComponent(F.id)}`)}" target="_blank" rel="noopener">${esc(site ? `On ${site.host}` : "On the society's site")}</a></div>`
    : C.runs && marksMajors(C.g) ? `<div class="sendrow"><button class="sendlink" data-act="mark-major">${major || pending ? "Not a major after all" : "Make this day a major"}</button></div>` : "";
  // the society's site confirms the champions; until then the board is the app's own
  const provisional = held && crowned && !F.champions ? `<p class="muted small">Provisional: the host confirms the champions on ${esc(site ? site.host : "the society's site")}.</p>` : "";
  shell(C.g, dayTitle(C.g, c), `
    <section class="inplay"><div class="rule"></div>
      <div class="k">${esc([major ? crowned ? "Major" : "Major stage" : pending && site ? `Major · not yet confirmed on ${site.host}` : "", dayWhere(c) || "The day"].filter(Boolean).join(" · "))}</div>
      <h1>${esc(board[0] ? firstName(board[0].name) : matches[0] && matches[0].leader ? matches[0].sides[matches[0].leader].map(firstName).join(" & ") : matches[0] ? "Halved" : teams[0] ? teamsWon(teams[0]) : "No scores")}</h1>
      <p class="where">${esc([c.date ? fmtDate(c.date) : "", dayField(C, c) ? plural(dayField(C, c), "player") : "", teams.length ? teamCount(teams) : ""].filter(Boolean).join(" · "))}</p></section>
    ${boards.map(({ title, D, board, run }) => board.length ? `${title ? sect(title) : ""}<div class="rows lboard">${board.map(p => { const e = moved(p);
      const inner = `<span class="lp num">${p.place ? placeText(p) : "–"}</span><span class="t"><b>${nameHtml(p)}</b><span>${esc([p.gross === null ? "no return" : `${p.gross} gross`, p.topar === null || D.basis === "gross" ? "" : fmtToPar(p.topar), D.basis !== "points" ? `${p.pts} pts` : ""].filter(Boolean).join(" · "))}</span>${e.under}</span>
      <span class="v num">${esc(D.value(p))}<small class="u">${esc(D.unit)}</small></span>`;
      const cls = `hrow lrow${isMyRow(p, C.me) ? " me" : ""}`, href = `#league/${C.gid}/p/${esc(p.id)}`;
      return e.side ? `<div class="${cls} lsplit"><a class="lrl" href="${href}">${inner}</a>${e.side}</div>`
        : p.id ? `<a class="${cls}" href="${href}">${inner}</a>` : `<div class="${cls}">${inner}</div>`; }).join("")}</div>${playoffBlock(C, c, title, D, board, run)}` : "").join("")}
    ${provisional}${leftLine(leftOut(sheets, C.members, C.kind, C.Ms))}
    ${board.length || matches.length ? `<div class="sendrow"><button class="sendlink" data-act="send-day">Send the day</button></div>` : ""}
    ${rename}${mark}
    ${matches.length ? `${sect("Match play")}<div class="rows">${matches.map(m => `<a class="hrow" href="#review/${m.roundId}"><span class="t"><b>${esc(`${m.sides.A.join(" & ")} v ${m.sides.B.join(" & ")}`)}</b><span>${esc(m.result || m.status)}</span></span><span class="chev">›</span></a>`).join("")}</div>` : ""}
    ${teams.map(T => `${sect(teams.length > 1 || board.length ? `Scramble · ${T.M.name}` : "Scramble")}<div class="rows lboard">${T.rows.map(x => `<a class="hrow lrow" href="#review/${T.M.id}">
      <span class="lp num">${x.place ? placeText(x) : "–"}</span><span class="t"><b>${esc(x.name)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ""}</span>
      <span class="v num">${esc(x.main)}</span></a>`).join("")}</div>`).join("")}
    ${teams.length ? `<p class="muted small">A scramble is played by teams, so it counts in none of the society's tables.</p>` : ""}
    ${changed}
    ${ev ? `${sect("The event")}<div class="rows"><a class="hrow" href="#series/${esc(ev.id)}"><span class="t"><b>${esc(ev.name)}</b><span>its stages and boards</span></span><span class="chev">›</span></a></div>` : ""}
    ${sect(sheets.length > 1 ? "The cards" : "The card")}
    <div class="rows">${sheets.map(M => `<a class="hrow" href="#review/${M.id}"><span class="t"><b>${esc(M.name)}</b><span>${teams.some(T => T.M === M) ? plural(teams.find(T => T.M === M).rows.length, "team") : plural(M.players.length, "player")}</span></span><span class="chev">›</span></a>`).join("")}</div>`,
    { back: isLast ? `#league/${C.gid}` : `#league/${C.gid}/days`, runs: C.runs });
  bind(async ev => {
    if (await common(C, ev)) return;
    if (ev.target.closest("[data-act=send-day]")) return sendDay(C.gid, dayImage(C, c, D, board, isLast ? move : null, boards[0].run), sheets.map(M => M.id));
    if (ev.target.closest("[data-act=rename-major]")) return renameMajor(C, c, key);
    if (ev.target.closest("[data-act=mark-major]")) return markMajor(C, c, key, !(major || pending));
    const po = ev.target.closest("[data-act=playoff]");
    if (po && await playoffSheet(C.gid, c, boards.find(x => x.run && x.run.basis === po.dataset.basis), Number(po.dataset.hole))) dayView(ctx(C.g), key);
  });
}

/**
 * A day made a major by whoever runs the society, or made an ordinary day again: every round of it, and the table moves with
 * it. Made a major once played, the day gets an event of its own for its page; made ordinary again, that event goes with it.
 */
async function markMajor(C, c, key, on) {
  const site = siteOf(C.g);
  const ok = await confirmSheet(on ? "Make this day a major?" : "Make this an ordinary day?",
    on ? site ? siteDraftWords(site) : `It hands out a Stableford and a gross trophy, a tie for either goes to extra holes, and it counts in the Majors table.${majorEloWords(C)}`
      : site ? `It counts as any other day again, and its draft on ${site.host} goes.` : "It counts as any other day again.",
    { label: on ? "Make it a major" : "Ordinary day" });
  if (!ok) return;
  // a card of an event with a plan takes its mark from the plan: a stage leading on to the major hands out no trophies
  S.setMajor(C.gid, (c.rounds || []).map(M => M.id), on, id => planMark(S.eventOfCard(id), id));
  const ev = dayEvent(c), cards = (c.rounds || []).map(M => S.getRound(M.id)).filter(r => r && r.date);
  if (on && !ev && cards.length) playedMajor(C.gid, majorName(c), cards);
  if (!on && ev && S.playedEvent(ev)) { ev.deleted = true; S.saveEvent(ev); }
  toast(on ? site ? `A major: a draft on ${site.host}` : "A major" : "An ordinary day");
  dayView(ctx(C.g), key);
}

/** What happens to a major made in the app of a society with a site, in one sentence. */
export const siteDraftWords = site => `It goes to ${site.host} as a draft ${site.word} for its host to finish, and counts as an ordinary day until it is announced or recorded there.`;

/** A major renamed by whoever runs the society: every card of the day, and the event it was set up as, take the name. */
async function renameMajor(C, c, key) {
  const v = await promptSheet("Rename this major", "Every member sees the new name, here and on its card.", { value: majorName(c), label: "Rename" });
  const name = String(v || "").trim().slice(0, 80);
  if (!name || name === majorName(c)) return;
  for (const M of c.rounds || []) {
    const r = S.getRound(M.id);
    if (!r) continue;
    r.name = name; S.saveRound(r);
  }
  const e = dayEvent(c);
  if (e && e.name !== name) { e.name = name; S.saveEvent(e); }
  toast(`Renamed ${name}`);
  dayView(ctx(C.g), key);
}

const dayEvent = c => (c.rounds || []).map(M => S.eventOfCard(M.id)).find(Boolean) || null;
/** Whether every card of a day is in: its event's of that date, else the society's on that loop that date. */
function dayAllIn(C, c) {
  const ev = dayEvent(c), loops = new Set((c.rounds || []).map(M => (S.getRound(M.id) || {}).course));
  const rs = ev && !S.playedEvent(ev) ? S.eventRounds(ev.id).filter(r => r.date === c.date)
    : S.leagueRoundIds(C.gid).map(S.getRound).filter(r => r && r.date === c.date && loops.has(r.course));
  return rs.every(r => r.status === "done");
}
/** What a major counts for in this society's Elo, as one sentence, or nothing when it counts like any day. */
function majorEloWords(C) {
  const m = majorSetting(C.g.majorElo);
  if (m.weight === 1 || !C.formats.some(f => f in ELO_BASIS)) return "";
  return m.counts === "won" ? ` In the Elo, what whoever tops a board wins there counts ${majorTimes(m.weight)}.` : ` In the Elo, the whole day counts ${majorTimes(m.weight)}.`;
}

function playoffBlock(C, c, title, D, board, run) {
  if (!run) return "";
  const name = id => firstName((board.find(p => String(p.id) === id) || {}).name || "?");
  const lead = board.find(p => run.players.includes(String(p.id)));
  const allIn = dayAllIn(C, c), edit = C.runs;
  const hole = (h, i) => {
    const out = run.out[i].map(name);
    const inner = `<span class="t"><b>Extra hole ${i + 1}</b><span>${esc([`Par ${h.par}`, inPlayoff(run, i).map(id => `${name(id)} ${h.strokes[id]}`).join(", "), out.length ? `${out.join(" & ")} out` : ""].filter(Boolean).join(" · "))}</span></span>`;
    return edit ? `<button class="hrow" data-act="playoff" data-basis="${run.basis}" data-hole="${i}">${inner}<span class="chev">›</span></button>` : `<div class="hrow">${inner}</div>`;
  };
  const said = run.winner ? `${name(run.winner)} takes the ${run.basis === "points" ? "Stableford" : "gross"} trophy on the ${ordinal(run.holes.length)} extra hole.`
    : `${run.alive.map(name).join(" & ")} ${run.holes.length ? "are still level" : `are level on ${D.value(lead)} ${D.unit}`}. ${allIn ? "Extra holes settle it: whoever is not best on one drops out." : "Once every group is in, extra holes settle it."}`;
  return `${sect(`${title} play-off`)}
    ${run.stale ? `<p class="muted small">The scores changed after the play-off was entered, so it starts again.</p>` : ""}
    ${run.holes.length ? `<div class="rows">${run.holes.map(hole).join("")}</div>` : ""}
    <p class="muted small">${esc(said)}</p>
    ${edit && allIn && !run.winner ? `<div class="rows"><button class="hrow more" data-act="playoff" data-basis="${run.basis}" data-hole="${run.holes.length}"><span class="t"><b>Extra hole ${run.holes.length + 1}</b><span>${esc(run.alive.map(name).join(", "))}</span></span></button></div>` : ""}`;
}

/** The day as dayPoster draws it: the field as the screen ranks it, the matches, and what it did to the table. */
function dayImage(C, c, D, board, move, run = null) {
  const line = p => [p.gross === null ? "no return" : `${p.gross} gross`, p.topar === null || D.basis === "gross" ? "" : fmtToPar(p.topar), D.basis !== "points" ? `${p.pts} pts` : ""].filter(Boolean).join("  ·  ");
  const now = move && move.was ? standingsFor(C.g, C.Ms, C.members, C.kind).rows : [];
  const moved = now.filter(r => move.was.has(r.id) && move.was.get(r.id) !== r.place)
    .sort((a, b) => Math.abs(move.was.get(b.id) - b.place) - Math.abs(move.was.get(a.id) - a.place)).slice(0, 5)
    .map(r => ({ name: r.name, from: move.was.get(r.id), to: r.place }));
  const top = board[0];
  return {
    kind: C.kind, title: dayTitle(C.g, c), kicker: C.g.name,
    sub: [dayWhere(c), board.length ? plural(board.length, "player") : ""].filter(Boolean).join("  ·  "),
    right: `${FORMAT_NAMES[C.kind]}\n${D.basis === "points" ? "Stableford points" : D.basis === "gross" ? "gross strokes against par" : "net strokes against par"}`,
    unit: D.unit === "pts" ? "Points" : D.unit === "net" ? "Net" : "Gross",
    rows: board.map(p => ({ place: p.place, tied: p.tied, name: p.name, value: D.value(p), sub: line(p) })),
    matches: (c.matches || []).map(matchSentence), moved, table: moved.length ? `${FORMAT_NAMES[C.kind]}, before the day and after it` : "",
    says: top ? `${dayWinners(board).length > 1 ? dayWinners(board).map(p => firstName(p.name)).join(" & ") : firstName(top.name)} first on ${D.value(top)} ${D.unit}${run && run.winner ? " after a play-off" : ""}` : plural((c.matches || []).length, "match", "matches"),
  };
}

/** What the last day did to the table: only ever drawn on the day that actually moved it. */
function movedOnTheDay(C, move) {
  const now = standingsFor(C.g, C.Ms, C.members, C.kind).rows;
  const climbed = now.map(r => ({ r, d: move.was.has(r.id) ? move.was.get(r.id) - r.place : null }))
    .filter(x => x.d !== null && x.d !== 0).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 3);
  if (!climbed.length) return "";
  const n = move.onTheDay.length;
  return `${h2tip("What it changed", `Where everybody stood in the ${esc(FORMAT_NAMES[C.kind])} table before this day, against where they stand after it.`)}
    ${n > 1 ? `<p class="muted small">All ${n} groups' cards of ${esc(fmtDate(move.day))} together: the table moves by the day.</p>` : ""}
    <div class="rows">${climbed.map(({ r, d }) => `<a class="hrow" href="#league/${C.gid}/p/${esc(r.id)}">
      <span class="t"><b>${nameHtml(r)}</b><span>${ordinal(move.was.get(r.id))} to ${placeOrdinal(r)}</span></span>
      ${d > 0 ? `<i class="mv up">▲${d}</i>` : `<i class="mv dn">▼${-d}</i>`}</a>`).join("")}</div>`;
}

// ---------------------------------------------------------------- one player, here
function playerView(C, pid, keep = false) {
  if (!C.members.includes(pid)) return go(`#league/${C.gid}`);
  ui.statsWho[C.gid] = pid;        // the stats poster takes its subject from here
  const Sx = standingsFor(C.g, C.Ms, C.members, C.kind);
  const row = Sx.rows.find(r => r.id === pid);
  const St = leagueStats(C.Ms, C.members);
  const p = St.players.find(x => x.id === pid);
  // a golfer with no index is in the tables without a handicap only, and has no Stableford season to show
  const name = p ? p.name : row ? row.name : (C.Ms.flatMap(golfersOf).find(x => x.id === pid) || {}).name;
  if (!name) return go(`#league/${C.gid}`);
  const L = row ? boardLine(C.kind, row, C.g) : null;
  const hi = (S.state.players.find(x => x.id === pid) || {}).hi;
  const others = Sx.rows.filter(r => r.id !== pid);
  // a name nobody has claimed can be sent a link that joins them as it; the list is asked for once, then this redraws
  const mayInvite = A.signedIn() && (C.runs || !isMajors(C.g));
  const free = mayInvite ? heldFree.get(C.gid) : null;
  const invite = free && free.find(c => c.id === pid)
    ? `<button class="hrow" data-act="send-name"><span class="t"><b>Invite ${esc(firstName(name))} to the society</b><span>A link that works once and joins them as ${esc(name)}</span></span><span class="chev">›</span></button>` : "";
  shell(C.g, name, plainTips(`
    <section class="inplay"><div class="rule"></div>
      <div class="k">${esc(FORMAT_NAMES[C.kind])}</div><h1>${esc(name)}</h1>
      <p class="where">${esc([row ? `${placeOrdinal(row)} of ${Sx.rows.length}` : "not in this table", L ? `${L.value} ${L.unit}` : "", hi === undefined ? "" : `index ${fmtIndex(Number(hi))}`].filter(Boolean).join(" · "))}</p></section>
    ${isMajors(C.g) ? `${majorsPlayerBody(C.g, C.Ms, C.members, pid)}
    <div class="rows"><a class="hrow" href="${personHash(pid)}"><span class="t"><b>Everything they have played</b><span>Every card, in every society</span></span><span class="chev">›</span></a>${invite}</div>` : `
    ${p ? leaguePlayerBody(C.g, C.Ms, C.members, pid) : `<p class="muted small center">No handicap index on these cards, so ${esc(firstName(name))} counts only in the tables played without a handicap.</p>`}
    ${sect(`${firstName(name)} against`)}
    <div class="rows">${others.slice(0, 5).map(o => `<a class="hrow" href="#league/${C.gid}/vs/${esc(pid)}/${esc(o.id)}">
      <span class="t"><b>${nameHtml(o)}</b><span>${placeOrdinal(o)} in this table</span></span><span class="chev">›</span></a>`).join("")}
      ${others.length > 5 ? `<button class="hrow" data-act="pick-rival"><span class="t"><b>Somebody else</b><span>${plural(others.length - 5, "more player")} in this society</span></span><span class="chev">›</span></button>` : ""}</div>
    ${sect("Elsewhere")}
    <div class="rows">
      <a class="hrow" href="${personHash(pid)}"><span class="t"><b>Everything they have played</b><span>Every card, in every society</span></span><span class="chev">›</span></a>
      ${invite}
      ${p ? `<button class="hrow" data-act="send-season"><span class="t"><b>Send ${esc(firstName(name))}'s season</b><span>One image: the form, the best, against the rest</span></span><span class="chev">›</span></button>` : ""}
    </div>`}`),
    { back: `#league/${C.gid}`, runs: C.runs, keepScroll: keep });
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "rivalbasis-open") {
      const v = await sheet({ title: "Compare them on", lead: "The same days, read three ways.", body: basisSheetBody(ui.basis[C.gid] || "points"), actions: [{ label: "Cancel", value: "no" }] });
      if (v && v !== "no") { ui.basis[C.gid] = v; playerView(C, pid, true); }
      return;
    }
    if (b.dataset.act === "pick-rival") {
      const v = await pickMember(C, `${firstName(name)} against`, pid);
      if (v) go(`#league/${C.gid}/vs/${pid}/${v}`);
      return;
    }
    if (b.dataset.act === "send-season") return sendSeason(C.gid, pid, C.kind);
    if (b.dataset.act === "send-name") return sendNameLink(C.g, pid, name);
  });
  const here = location.hash;
  if (mayInvite && !free) freeNames(C.gid).then(() => { if (location.hash === here) playerView(C, pid, true); }, () => {});
}

// ---------------------------------------------------------------- two players
// the two golfers face each other across the score
const vsFace = (C, id, name, mark, side, facing) => C.g.showGolfers && F.lookOf(id) ? avatar(name, "big", F.lookOf(id), facing)
  : `<span class="vsdisc ${side}${mark.length > 2 ? " long" : ""}">${esc(mark)}</span>`;
// Maurits van 't Hag and Maxim van Wijk are both MV: then each wears as much of the first name as tells them apart
function twoMarks(x, y) {
  const a = inits(x), b = inits(y);
  if (a !== b) return [a, b];
  const fx = firstName(x), fy = firstName(y);
  for (let n = 2; n <= 4; n++) if (fx.slice(0, n).toLowerCase() !== fy.slice(0, n).toLowerCase()) return [fx.slice(0, n), fy.slice(0, n)];
  return [`${a}1`, `${b}2`];
}

const VS_PAGES = { side: "Side by side", match: "As one long match", records: "Records" };
function vsView(C, a, b, part = "") {
  if (isMajors(C.g)) return go(`#league/${C.gid}`);
  if (!VS_PAGES[part]) part = "";
  const nameOf = id => { for (const M of C.Ms) { const p = M.players.find(x => x.id === id); if (p) return p.name; } return id; };
  if (!C.members.includes(a) || !C.members.includes(b) || a === b) {
    const pair = C.Ms.length ? h2hPair(C, standingsFor(C.g, C.Ms, C.members, C.kind)) : null;
    if (!pair) { shell(C.g, C.g.name, `<p class="muted center" style="margin:30px 0">Head-to-heads appear once two players play the same day in this society.</p>`, { runs: C.runs, seg: "vs" }); return bind(ev => common(C, ev)); }
    return go(pair.href);
  }
  const h2hKind = C.formats.find(f => f in MATCH_BASIS);
  const basis = H2H_BASES.some(([k]) => k === ui.basis[C.gid]) ? ui.basis[C.gid] : (h2hKind ? MATCH_BASIS[h2hKind] : "points");
  const H = headToHead(C.Ms, a, b, basis);
  const A_ = nameOf(a), B_ = nameOf(b), fA = firstName(A_), fB = firstName(B_), [mA, mB] = twoMarks(A_, B_);
  const [, basisName, roundWord, holeWord] = basisRow(basis);
  const head = infoBtn("Match play or stroke play?", `<p>This page keeps two scores, and they are two different games. Both are settled on ${esc(basisName.toLowerCase())}.</p>
      <p><b>Stroke play</b> settles the big score at the top: each day they played together goes to ${esc(roundWord)}. <b>Match play</b> settles the hole-by-hole part: every hole is its own contest, won by ${esc(holeWord)}, added up as one long match.</p>
      <p>${h2hKind ? `This society keeps a ${esc(FORMAT_NAMES[h2hKind])} table, so that is what it opens on.` : "A day only one of them finished a card for goes to the one who did, the way a hole does."}</p>`);
  const here = `#league/${C.gid}/vs/${esc(a)}/${esc(b)}`;
  const sides = `<div class="vspick">
    <button class="vsname-btn" data-act="pick-a"><span class="nm">${esc(A_)}</span><i aria-hidden="true">⌄</i></button>
    <button class="swapb" data-act="vsswap" title="Swap">&#8646;</button>
    <button class="vsname-btn" data-act="pick-b"><span class="nm">${esc(B_)}</span><i aria-hidden="true">⌄</i></button></div>`;
  let body;
  if (!H.rounds.length) body = `${sides}${head}<p class="muted center" style="margin:30px 0">${esc(fA)} and ${esc(fB)} have not played a day together in this society yet.</p>`;
  else {
    const tot = H.winsA + H.ties + H.winsB;
    const pc = n => `${(n / tot) * 100}%`;
    const verdict = H.winsA === H.winsB ? `All square at ${H.winsA}&#8211;${H.winsB}` : `${esc(H.winsA > H.winsB ? fA : fB)} leads ${Math.max(H.winsA, H.winsB)}&#8211;${Math.min(H.winsA, H.winsB)}`;
    const streak = H.streak.n >= 2 ? `${esc(H.streak.who === "a" ? fA : fB)} has won the last ${H.streak.n}` : H.streak.n === 1 ? `${esc(H.streak.who === "a" ? fA : fB)} won the last one` : "the last one was halved";
    const holes = H.holesA + H.holesB + H.holesHalved;
    const num = v => v === null ? "NR" : v;
    const hero = `<div class="card vscard"><div class="vsbig${C.g.showGolfers ? " figs" : ""}"><div class="vsside">${vsFace(C, a, A_, mA, "a", 1)}</div>
        <span class="n num">${H.winsA}<s>&#8211;</s>${H.winsB}</span>
        <div class="vsside">${vsFace(C, b, B_, mB, "b", -1)}</div></div>
      <div class="tug"><i class="a" style="width:${pc(H.winsA)}"></i><i class="t" style="width:${pc(H.ties)}"></i><i class="b" style="width:${pc(H.winsB)}"></i></div>
      <div class="vsline">${verdict}${H.ties ? ` &middot; ${plural(H.ties, "halved")}` : ""} &middot; ${plural(H.rounds.length, "day")} together &middot; ${streak}</div></div>`;
    const P = h2hParts(C.Ms, H, a, b, A_, B_, basis);
    const holesBlock = `${h2tip("Match play, hole by hole", `Every hole the two of them have played together, each one won by ${esc(holeWord)}. Added up as one long match: ${esc(fA)}'s holes on the left, halved holes in the middle, ${esc(fB)}'s on the right.`, "flag")}<div class="card">
      <div class="modeline"><span class="modetag">Match play</span><span>a hole goes to ${esc(basisTaker(basis))}</span></div>
      <div class="tug big"><i class="a" style="width:${(H.holesA / holes) * 100}%"></i><i class="t" style="width:${(H.holesHalved / holes) * 100}%"></i><i class="b" style="width:${(H.holesB / holes) * 100}%"></i></div>
      <div class="holeskey"><span><b>${H.holesA}</b> ${esc(fA)}</span><span class="muted">${H.holesHalved} halved</span><span><b>${H.holesB}</b> ${esc(fB)}</span></div>
      <p class="muted small" style="margin:10px 0 0">All ${holes} holes together as one long match: ${H.up === 0 ? "dead level" : `${esc(H.up > 0 ? fA : fB)} would be ${Math.abs(H.up)} up`}.</p></div>`;
    const list = `${h2tip("Every day together", `One line a day, newest first: the two ${esc(basisWord(basis))} totals for that day, the winner's in colour. The line underneath says how the same day went as a match, hole by hole.`, "card")}<div class="list">${[...H.rounds].reverse().map(r => `<a class="h2hrow" href="#review/${r.id}">
      <div class="when"><b>${esc(fmtDate(r.date))}</b><small class="muted">${esc(r.where)} &middot; ${r.up === 0 ? "match halved" : `${Math.abs(r.up)} up ${esc(firstName(r.up > 0 ? A_ : B_))}`}</small></div>
      <div class="sc"><b class="${r.winner === "a" ? "wa" : ""}">${num(r.scoreA)}</b><s>&#8211;</s><b class="${r.winner === "b" ? "wb" : ""}">${num(r.scoreB)}</b></div></a>`).join("")}</div>`;
    const more = `<h2>${ICONS.chart}More</h2><div class="rows">
      ${figRow(`${here}/side`, "Side by side", "", "", "points a round, par or better, par 3s, 4s and 5s")}
      ${figRow(`${here}/match`, "As one long match", H.up === 0 ? "AS" : Math.abs(H.up), H.up === 0 ? "" : "up", `${H.up === 0 ? "dead level" : esc(H.up > 0 ? fA : fB)} over ${plural(holes, "hole")}`)}
      ${P.records ? figRow(`${here}/records`, "Records", "", "", "biggest win, best round, longest run of wins") : ""}
      <button type="button" class="hrow" data-act="vsbasis"><span class="t"><b>Compared on ${esc(basisName.toLowerCase())}</b><span>stroke play settles the day, match play each hole</span></span><span class="chev">›</span></button></div>`;
    body = part === "side" ? sides + P.tapes : part === "match" ? sides + holesBlock : part === "records" ? sides + P.records
      : sides + hero + head + P.chart + P.holes + list + more;
  }
  shell(C.g, part ? VS_PAGES[part] : C.g.name, `${plainTips(body)}
    ${!part && C.members.length > 2 ? `${sect(`${fA} against`)}<div class="rows">${C.members.filter(m => m !== a && m !== b).slice(0, 5).map(m => `<a class="hrow" href="#league/${C.gid}/vs/${esc(a)}/${esc(m)}">
      <span class="t"><b>${esc(firstName(nameOf(m)))}</b></span><span class="chev">›</span></a>`).join("")}</div>` : ""}`,
    { runs: C.runs, seg: part ? null : "vs", back: part ? here : "#leagues" });
  freshGolfers(C, location.hash, () => vsView(ctx(C.g), a, b, part));
  bind(async ev => {
    if (await common(C, ev)) return;
    const el = ev.target.closest("[data-act]");
    if (el && el.dataset.act === "vsswap") return go(`#league/${C.gid}/vs/${b}/${a}`);
    if (el && (el.dataset.act === "pick-a" || el.dataset.act === "pick-b")) {
      const first = el.dataset.act === "pick-a";
      const v = await pickMember(C, first ? "On the left" : "On the right", first ? b : a);
      if (v) go(first ? `#league/${C.gid}/vs/${v}/${b}` : `#league/${C.gid}/vs/${a}/${v}`);
      return;
    }
    if (el && el.dataset.act === "vsbasis") {
      const v = await sheet({ title: "Compare them on",
        lead: "The same two players, read three ways. Stroke play settles the day; match play settles each hole.",
        body: `<div class="fmtpicks">${H2H_BASES.map(([k, label, rw]) => `<button class="fmtpick${k === basis ? " on" : ""}" data-sheet="${k}"><span><b>${esc(label)}</b><small>the day goes to ${esc(rw)}</small></span></button>`).join("")}</div>`,
        actions: [{ label: "Cancel", value: "no" }] });
      if (v && v !== "no") { ui.basis[C.gid] = v; league(C.gid, "vs", a, b); }
    }
  });
}

// ---------------------------------------------------------------- the field's numbers
const NUMBER_PAGES = { holes: "Holes by par", hardest: "Hardest holes", shots: "Shots", nines: "Nines", habits: "Habits", match: "Match play", records: "Records" };
function statsView(C, keep = false, part = "") {
  ui.statsWho[C.gid] = "";
  const majors = isMajors(C.g);
  const who = ui.numWho[C.gid] && C.members.includes(ui.numWho[C.gid][0]) ? ui.numWho[C.gid][0] : null;
  if (!NUMBER_PAGES[part]) part = "";
  const filter = majors || part ? "" : `<div class="filter"><button data-act="numall" class="${who ? "" : "on"}" aria-pressed="${!who}">Everyone</button><button data-act="numone" class="${who ? "on" : ""}" aria-pressed="${!!who}">${who ? esc(firstName(saidIn(C, who))) : "One player"}</button></div>`;
  const body = majors ? majorsStatsBody(C.g, C.Ms, C.members)
    : who ? `${part ? `<p class="subline">${esc(saidIn(C, who))} · ${esc(C.g.name)}</p>` : ""}${leaguePlayerBody(C.g, C.Ms, C.members, who, part) || `<p class="muted small center" style="margin:30px 0">No handicap index on these cards, so ${esc(firstName(saidIn(C, who)))} counts only in the tables played without a handicap.</p>`}`
    : societyNumbers(C.g, C.Ms, C.members, part);
  shell(C.g, part ? NUMBER_PAGES[part] : C.g.name, `${filter}${plainTips(body)}`, { back: part ? `#league/${C.gid}/stats` : "#leagues", runs: C.runs, keepScroll: keep, seg: part ? null : "stats" });
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "numall") { ui.numWho[C.gid] = null; return statsView(C, true); }
    if (b.dataset.act === "numone") { const v = await pickMember(C, "One player", null); if (v) { ui.numWho[C.gid] = [v]; statsView(C, true); } return; }
    if (b.dataset.act === "formby") { ui.formBy = b.dataset.v; return statsView(C, true, part); }
    if (b.dataset.act === "rivalbasis-open") {
      const v = await sheet({ title: "Compare them on", lead: "The same days, read three ways.", body: basisSheetBody(ui.basis[C.gid] || "points"), actions: [{ label: "Cancel", value: "no" }] });
      if (v && v !== "no") { ui.basis[C.gid] = v; statsView(C, true); }
    }
  });
  // the loop picker is a <select>: it speaks on change, which bind (clicks only) never hears
  document.querySelector("main select[data-act=ninetab]")?.addEventListener("change", ev => { ui.nineTab[C.gid] = ev.target.value; statsView(C, true, part); });
}

/** The honours board, on a page of its own off the numbers: every record, and each one's top ten a tap away. */
function honoursView(C) {
  if (isMajors(C.g)) return go(`#league/${C.gid}/stats`);
  shell(C.g, "Honours board", C.Ms.length ? plainTips(honoursPage(C.g, C.Ms, C.members)) : `<p class="muted center" style="margin:30px 0">No days played in this society yet.</p>`,
    { back: `#league/${C.gid}/stats`, runs: C.runs });
  bind(async ev => {
    if (await common(C, ev)) return;
    const more = ev.target.closest("[data-act=more-honours]");
    const b = ev.target.closest("[data-act=honour]");
    const key = more ? await sheet(honoursRest(C.g, C.Ms, C.members, more.dataset.booby === "1")) : b && b.dataset.k;
    if (!key || key === "no") return;
    const S_ = honourSheet(C.g, C.Ms, C.members, key);
    const to = S_ && await sheet(S_);
    if (to && to.startsWith("#")) go(to);
  });
}

// ---------------------------------------------------------------- running the league
// Settings is for whoever runs the society. Every control saves the moment it is touched: no form, no Save.
const BEST_N = [0, 3, 4, 5, 6, 8, 10, 12, 15, 20];
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString("en-GB", { month: "long" }));
const countsBest = fs => fs.some(f => !(f in MATCH_BASIS) && !(f in ELO_BASIS));
const VIS_SAYS = { private: "Only members see the table.", link: "Anyone with the link can read the table, without signing in.", public: "Anyone can find the table and read it. Reading is not joining." };
const segs3 = (act, on, opts) => `<div class="segpick">${opts.map(([v, l]) => `<button type="button" data-act="${act}" data-v="${v}" class="${on === v ? "on" : ""}" aria-pressed="${on === v}">${l}</button>`).join("")}</div>`;
const lookLine = g => `${swatchStrip([leagueTheme(g) || appTheme()])}<span class="fname">${esc(leagueLookName(g) || "Each phone's own theme")}</span>`;

/** The ways it is scored, in the order the board offers them; the first is the one it opens on. */
function fmtRows(C) {
  const n = C.formats.length;
  return `<div class="rows fmtrows">${C.formats.map((f, i) => `<div class="hrow fmtrow" data-flip="fmt-${f}">
    <span class="lp num">${i + 1}</span>
    <span class="t"><b>${esc(FORMAT_NAMES[f])}</b><span>${esc(FORMAT_MODE[f])}</span></span>
    ${i ? iconBtn("fmt-up", "up", `Move ${FORMAT_NAMES[f]} up`, `data-f="${f}"`) : n > 1 ? `<span class="opens caps">Board opens here</span>` : ""}
    ${n > 1 ? iconBtn("fmt-out", "x", `Take ${FORMAT_NAMES[f]} off`, `data-f="${f}"`) : ""}</div>`).join("")}
    ${n < S.FORMATS.length ? `<button class="hrow more" data-act="fmt-add"><span class="t"><b>Add a way to score</b></span></button>` : ""}</div>`;
}

const LAYOUT_SAYS = {
  season: "Every day counts the same. An organiser can still make a day a major.",
  tour: "A season with majors in it: a Majors tab lists them, and they can count more in the Elo.",
  majors: "Every day is a major. Only organisers set one up or add a card; players score their own group on the day.",
};

// which normal wins each Elo table reads, so the form asks only for the ones in play
const ELO_WIN_GAMES = { elo: ["points", "strokes", "holes"], elopts: ["points"], elostroke: ["strokes"], elomatch: ["holes"] };
const ELO_WIN_LABELS = { points: ["A normal win in Stableford", "point"], strokes: ["A normal win in stroke play", "stroke"], holes: ["A normal win in a match", "hole"] };

/** The society's own Elo numbers: K a day, and what a normal win is in each game its tables play. */
function eloFields(C) {
  const { g } = C, e = eloSetting(g.elo), games = new Set(C.formats.flatMap(f => ELO_WIN_GAMES[f] || []));
  if (!games.size) return "";
  const pick = (key, label, list, text) => `<label for="lelo-${key}">${label}</label><select id="lelo-${key}" data-elo="${key}">${list.map(v => `<option value="${v}" ${v === e[key] ? "selected" : ""}>${text(v)}</option>`).join("")}</select>`;
  return `${sect("Elo")}
    ${pick("k", "K a day", ELO_KS, String)}
    ${["points", "strokes", "holes"].filter(k => games.has(k)).map(k => pick(k, ELO_WIN_LABELS[k][0], ELO_WINS[k], v => plural(v, ELO_WIN_LABELS[k][1]))).join("")}
    ${leagueCards(C.Ms).length ? `<p class="muted small says">A change here counts back: the table is worked out again from the first day.</p>` : ""}`;
}

/** How the society is laid out, and what a major counts for in its Elo. */
function majorsFields(C) {
  const { g } = C, layout = layoutOf(g), m = majorSetting(g.majorElo);
  const elo = layout !== "majors" && C.formats.some(f => f in ELO_BASIS);
  return `${sect("Majors")}
    ${segs3("llayout", layout, [["season", "Season"], ["tour", "Tour"], ["majors", "Majors"]])}
    <p class="muted small says">${LAYOUT_SAYS[layout]}</p>
    ${elo ? `<label for="lmajw">A major in the Elo</label><select id="lmajw">${MAJOR_WEIGHTS.map(w => `<option value="${w}" ${w === m.weight ? "selected" : ""}>${w === 1 ? "Counts like any day" : `Counts ${majorTimes(w)}`}</option>`).join("")}</select>
      ${m.weight === 1 ? "" : `${segs3("lmajc", m.counts, [["day", "The whole day"], ["won", "What its winners won"]])}
      <p class="muted small says">${m.counts === "won" ? "Only what whoever tops a board wins there counts more. What anyone loses counts as on any other day." : "Everyone's gains and losses on a major count more."}</p>`}
      <label>A major of several stages</label>${segs3("lmajs", m.stages, [["all", "Every stage counts"], ["final", "Only the final stage"]])}
      <p class="muted small says">${m.stages === "final" ? "A seeding or qualifying stage stays out of the Elo; the stage that decides the major counts." : "Every stage is a game in the Elo, a seeding or qualifying round too."}</p>
      ${S.state.leagueRounds.some(x => x.league_id === g.id && !x.deleted && Number(x.major) > 0) ? `<p class="muted small says majorsback">A change here counts back: the table is worked out again with every major already played.</p>` : ""}` : ""}`;
}

/** What switching a society's layout does, said before it is done: the past never changes. */
function layoutWords(C, to) {
  const from = layoutOf(C.g), ordinary = leagueCards(C.Ms).filter(c => !c.major).length;
  if (to === "majors") return `Every day becomes a major${ordinary ? `, the ${plural(ordinary, "day")} played as ordinary ones too` : ""}: take out any card that should not count first. Only organisers then set up a major or add a card.`;
  if (from === "majors") return "Every day played so far stays a major. Days from now on start as ordinary days, and an organiser makes one a major.";
  return to === "tour" ? "A Majors tab lists the days made majors. Nothing in the tables changes." : "The Majors tab goes. Days made majors stay majors.";
}

const SETTINGS = [["name", "Name and crest"], ["scoring", "Scoring"], ["elo", "Elo"], ["majors", "Majors"], ["read", "Who can read the table"], ["look", "Look"], ["link", "Group link"]];
function adminView(C, keep = false, section = "") {
  const { g, gid } = C;
  if (!C.runs) return go(`#league/${gid}/members`);
  if (!SETTINGS.some(([k]) => k === section)) section = "";
  const vis = g.visibility || "private", signed = A.signedIn(), elo = eloFields(C);
  if (!section) {
    const row = (k, title, value) => `<a href="#league/${gid}/admin/${k}"><span class="lead"><div><div class="name">${esc(title)}</div>${value ? `<div class="muted small">${esc(value)}</div>` : ""}</div></span><span class="chev">›</span></a>`;
    const scoring = [C.formats.map(f => FORMAT_NAMES[f]).join(", "), g.bestN ? `best ${g.bestN} days count` : "", g.seasonStart ? `a new table every ${MONTHS[g.seasonStart - 1]}` : ""].filter(Boolean).join(" · ");
    shell(g, "Settings", `<div class="list">
      ${row("name", "Name and crest", g.name)}
      ${row("scoring", "Scoring", scoring)}
      ${elo ? row("elo", "Elo", `K ${eloSetting(g.elo).k} a day`) : ""}
      ${row("majors", "Majors", { season: "A season", tour: "A tour", majors: "Majors alone" }[layoutOf(g)])}
      ${signed ? row("read", "Who can read the table", { private: "Members", link: "Anyone with the link", public: "Anyone" }[vis]) : ""}
      ${row("look", "Look", [leagueLookName(g) || "Each phone's own theme", g.showGolfers ? "golfers on the board" : ""].filter(Boolean).join(" · "))}
      ${signed ? row("link", "Group link", "Reset it") : ""}
    </div>
    ${g.createdBy ? `<p class="muted small center lfoot">Created by ${esc(g.createdBy)}${g.created ? ` on ${esc(fmtDate(g.created))}` : ""}</p>` : ""}
    <div class="center"><button class="btn ghost quietdanger" data-act="del-league">Delete this society</button></div>`,
      { back: `#league/${gid}`, runs: C.runs, keepScroll: keep, gear: false });
    return wireSettings(C, "");
  }
  const bests = [...new Set([...BEST_N, g.bestN || 0])].sort((a, b) => a - b);
  const parts = {
    name: `<label for="lname">Name</label><input id="lname" value="${esc(g.name)}" autocomplete="off">
    <div class="iconrow"><span id="liconprev">${leagueBadge(g, "big")}</span><span class="t"><b>Icon</b><span>${uploaded(g) ? "A picture you uploaded" : `Its crest, the ${crestOf(g).animal}`}, beside the name on every member's phone</span></span>
      ${uploaded(g) ? "" : `<a class="btn small" href="#league/${gid}/crest">Crest</a>`}
      <label class="btn small" id="liconpick">${uploaded(g) ? "Change" : "Upload"}<input type="file" accept="image/*" id="liconfile" hidden></label>
      ${uploaded(g) ? `<button class="btn small" data-act="icon-clear">Remove</button>` : ""}</div>`,
    scoring: `${fmtRows(C)}
    ${countsBest(C.formats) ? `<label for="lbest">Days that count</label><select id="lbest">${bests.map(k => `<option value="${k}" ${k === (g.bestN || 0) ? "selected" : ""}>${k ? `Each player's best ${k} days` : "Every day"}</option>`).join("")}</select>` : ""}
    <label for="lseason">Seasons</label><select id="lseason"><option value="0">Off: one table over every day</option>${MONTHS.map((m, i) => `<option value="${i + 1}" ${g.seasonStart === i + 1 ? "selected" : ""}>A new table every 1 ${m}</option>`).join("")}</select>`,
    elo: elo.replace(sect("Elo"), ""),
    majors: majorsFields(C).replace(sect("Majors"), ""),
    read: `${segs3("vis", vis, [["private", "Private"], ["link", "Link"], ["public", "Public"]])}
      <p class="muted small says">${VIS_SAYS[vis]}</p>
      ${vis !== "private" ? `${g.token ? `<div class="rows"><button class="hrow" data-act="share-board"><span class="t"><b>Send the board link</b></span><span class="chev">›</span></button>
        <button class="hrow" data-act="reset-board"><span class="t"><b>Reset the link</b><span>The old one stops working for everyone who has it</span></span></button></div>` : ""}
        <label class="switch"><span>Show handicaps on the board</span><input type="checkbox" id="showhcp" ${g.showHandicaps === false ? "" : "checked"}></label>` : ""}`,
    look: `<details class="lookfold" id="llook" open><summary>${lookLine(g)}</summary>
      ${brandField("lbrand", g.brand)}
      <div class="themes">${themeRadios("ltheme", leagueTheme(g) ? g.theme : "", { theme: appTheme(), label: "Each phone's own" })}</div>
      <div class="lmode"${g.theme ? "" : " hidden"}><label>Light or dark</label>${segs3("lmode", themePin(g.theme) || "auto", [["auto", "Like each phone"], ["light", "Light"], ["dark", "Dark"]])}</div>
    </details>
    <label class="switch"><span>Golfers on the board<small>Each member's golfer beside their name on the board and head to head, on screen only</small></span><input type="checkbox" id="showgolf" ${g.showGolfers ? "checked" : ""}></label>`,
    link: `<div class="rows"><button class="hrow" data-act="reset-invite"><span class="t"><b>Reset the group link</b><span>The old one stops working for everyone who has it; the next one shared is new</span></span></button></div>`,
  };
  shell(g, SETTINGS.find(([k]) => k === section)[1], `<div class="lset">${parts[section]}</div>`, { back: `#league/${gid}/admin`, runs: C.runs, keepScroll: keep, gear: false });
  wireSettings(C, section);
}

/** The society's crest: any of the ten animals or one its name unlocks, on any field, kept as its icon. */
function crestView(C) {
  const { g, gid } = C;
  if (!C.runs) return go(`#league/${gid}`);
  const now = crestOf(g), T = themeHere(), drawn = animal => leagueBadge({ ...g, icon: crestKey({ ...now, animal }) });
  shell(g, "Crest", `
    <div class="iconrow crestnow">${leagueBadge(g, "big")}${leagueBadge(g)}<span class="t"><b>The ${esc(now.animal)}</b><span>${uploaded(g) ? "Picking a crest takes the place of the uploaded picture" : "Kept when the society is renamed"}</span></span></div>
    ${sect("Animal")}
    <div class="crestgrid">${choices(g).map(({ animal, word }) => `<button class="crestpick ${animal === now.animal ? "on" : ""}" data-act="crest" data-animal="${animal}" aria-pressed="${animal === now.animal}">
      ${drawn(animal)}<span>${esc(animal[0].toUpperCase() + animal.slice(1))}</span>${word ? `<small>from “${esc(word)}”</small>` : ""}</button>`).join("")}</div>
    ${sect("Field")}
    <div class="swatches">${FIELDS.map(f => `<button style="--c:${swatchOf(T, "field", f)}" data-act="crest" data-field="${f}" aria-label="${f}" aria-pressed="${f === now.field}" class="${f === now.field ? "on" : ""}"><i></i></button>`).join("")}</div>`,
    { back: `#league/${gid}/admin`, runs: C.runs, gear: false });
  bind(ev => {
    const b = ev.target.closest("[data-act=crest]");
    if (!b) return;
    g.icon = crestKey({ ...now, animal: ANIMALS[b.dataset.animal] ? b.dataset.animal : now.animal, field: b.dataset.field || now.field });
    S.saveLeague(g);
    crestView(ctx(g));
  });
}

/** Which finished rounds count for the society: taken out by whoever played them or runs it. */
function roundsView(C, keep = false) {
  const { g, gid, runs } = C;
  if (!runs && isMajors(g)) return go(`#league/${gid}/days`);
  const attached = new Set(S.leagueRoundIds(gid));
  const byDate = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
  const done = S.rounds().filter(r => r.status === "done").sort(byDate);
  const inL = done.filter(r => attached.has(r.id));
  const rest = done.filter(r => !attached.has(r.id) && (S.iPlayed(r) || runs));
  const roundRow = (r, on) => {
    const q = [fmtDate(r.date), roundWhere(r), r.name, ...r.entries.map(e => e.name)].join(" ").toLowerCase();
    const canToggle = S.iPlayed(r) || runs;
    return `<div class="hrow arow" data-q="${esc(q)}" data-flip="r-${r.id}">
      <a class="t" href="#review/${r.id}"><b>${esc(shortDate(r.date))} · ${esc(roundClub(r))}</b><span>${esc([roundLoop(r), plural(r.entries.length, "player")].filter(Boolean).join(" · "))}</span></a>
      ${canToggle ? `<button class="btn small" data-act="toggle-round" data-rid="${r.id}" data-on="${on ? 0 : 1}">${on ? "Take out" : "Add"}</button>` : `<span class="chev">›</span>`}</div>`;
  };
  shell(g, "Cards", `
    ${sect("In this society")}
    ${inL.length ? `<div class="rows">${inL.map(r => roundRow(r, true)).join("")}</div>` : `<p class="muted small says">None yet.</p>`}
    ${sect("Not in it yet")}
    ${rest.length ? `${rest.length > 6 ? `<input id="rq" class="search" placeholder="Search by date, course or player" autocomplete="off">` : ""}<div class="rows" id="rlist">${rest.map(r => roundRow(r, false)).join("")}</div>`
      : `<p class="muted small says">Every finished card you played is in this society.</p>`}`, { back: `#league/${gid}/days`, runs, keepScroll: keep });
  const rq = document.getElementById("rq");
  if (rq) rq.addEventListener("input", () => {
    const t = rq.value.toLowerCase().trim();
    document.querySelectorAll("#rlist .arow").forEach(l => { l.style.display = !t || l.dataset.q.includes(t) ? "" : "none"; });
  });
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act=toggle-round]");
    if (!b) return;
    const rid = b.dataset.rid, on = b.dataset.on === "1";
    S.setLeagueRound(gid, rid, on);
    if (!on) toast("Taken out", 5000, { label: "Undo", fn: () => { S.setLeagueRound(gid, rid, true); if (location.hash === `#league/${gid}/rounds`) roundsView(ctx(g), true); } });
    roundsView(ctx(g), true);
  });
}

const uploaded = g => !!g.icon && !isCrest(g.icon);

// Square, small and re-encoded on the phone: every member pulls the league row, so the icon has to stay a few kB.
// Cropped to the middle square, so the picture fills the badge's square edge to edge and sits centred in it: the
// short side fits, the long side loses an equal strip at each end. See-through where the file is. A phone that
// cannot write webp writes png, which keeps the transparency jpeg would lose.
function shrinkIcon(file, size = 128) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const k = size / Math.min(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      c.getContext("2d").drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      URL.revokeObjectURL(url);
      const webp = c.toDataURL("image/webp", 0.82);
      ok(webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("That file is not an image this phone can read")); };
    img.src = url;
  });
}

const nameIn = (C, id) => { for (const M of C.Ms) { const p = M.players.find(x => x.id === id); if (p) return p.name; } return id; };
/** A golfer's name as the tables say it, with the number that tells two of one name apart. */
const saidIn = (C, id) => { const [x] = numbered([{ id, name: nameIn(C, id) }], C.Ms); return x.twin ? `${x.name} (${x.twin})` : x.name; };

function wireSettings(C, section = "") {
  const { g, gid } = C;
  const here = () => location.hash === `#league/${gid}/admin${section ? `/${section}` : ""}`;
  const redraw = () => { if (here()) adminView(ctx(g), true, section); };
  const setFormats = fs => { g.formats = S.cleanFormats(fs); delete ui.boardOf[gid]; S.saveLeague(g); redraw(); };
  const name = document.getElementById("lname");
  let typing = null;
  // a society made before crests had none kept; it keeps the one its old name gave it before taking the new name
  const commitName = () => { clearTimeout(typing); const v = name.value.trim(); if (v && v !== g.name) { if (!g.icon) g.icon = crestKey(crestOf(g)); g.name = v; S.saveLeague(g); } };
  // on input as well as change: a phone's back gesture leaves without a blur
  if (name) name.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(commitName, 400); });
  if (name) name.addEventListener("change", () => { commitName(); if (!name.value.trim()) name.value = g.name; });
  const iconFile = document.getElementById("liconfile");
  if (iconFile) iconFile.addEventListener("change", async ev => {
    const file = ev.target.files && ev.target.files[0], pick = document.getElementById("liconpick");
    if (!file) return;
    pick.setAttribute("aria-busy", "true");
    pick.firstChild.textContent = "Shrinking…";
    try { g.icon = await shrinkIcon(file); }
    catch (e) { ev.target.value = ""; pick.removeAttribute("aria-busy"); pick.firstChild.textContent = uploaded(g) ? "Change" : "Upload"; return toast(e.message, 4000); }
    S.saveLeague(g); redraw();
  });
  const best = document.getElementById("lbest");
  if (best) best.addEventListener("change", () => { g.bestN = Number(best.value) || 0; S.saveLeague(g); });
  const majw = document.getElementById("lmajw");
  if (majw) majw.addEventListener("change", () => { g.majorElo = { ...majorSetting(g.majorElo), weight: Number(majw.value) }; S.saveLeague(g); redraw(); });
  for (const sel of document.querySelectorAll("select[data-elo]")) sel.addEventListener("change", () => { g.elo = { ...eloSetting(g.elo), [sel.dataset.elo]: Number(sel.value) }; S.saveLeague(g); });
  const seasonSel = document.getElementById("lseason");
  if (seasonSel) seasonSel.addEventListener("change", ev => { g.seasonStart = Number(ev.target.value) || null; delete ui.season[gid]; S.saveLeague(g); });
  const look = document.getElementById("llook");
  const relook = () => {
    S.saveLeague(g); paint(themeHere());
    look.querySelector("summary").innerHTML = lookLine(g);
    look.querySelector(".lmode").hidden = !g.theme;
  };
  if (look) bindChips(look.querySelector(".themes"), v => { const pin = themePin(g.theme); g.theme = v ? (pin ? `${v}:${pin}` : v) : null; relook(); });
  const brand = document.getElementById("lbrand");
  if (brand) brand.addEventListener("change", () => { g.brand = brand.value || null; relook(); });
  const showGolf = document.getElementById("showgolf");
  if (showGolf) showGolf.addEventListener("change", ev => { g.showGolfers = ev.target.checked; S.saveLeague(g); redraw(); });
  const hcp = document.getElementById("showhcp");
  if (hcp) hcp.addEventListener("change", async () => {
    hcp.disabled = true;
    try { const r = await setVisibility(gid, { showHandicaps: hcp.checked }); g.showHandicaps = r.showHandicaps; S.afterPull(); }
    catch (e) { hcp.checked = !hcp.checked; toast(e.message, 5000); }
    hcp.disabled = false;
  });
  bind(async ev => {
    if (await common(C, ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "fmt-up" || act === "fmt-out") {
      const f = b.dataset.f, fs = [...C.formats], i = fs.indexOf(f);
      if (i < 0) return;
      if (act === "fmt-up") { if (i) [fs[i - 1], fs[i]] = [fs[i], fs[i - 1]]; return setFormats(fs); }
      if (fs.length < 2) return;
      fs.splice(i, 1);
      setFormats(fs);
      return toast(`Took off ${FORMAT_NAMES[f]}`, 5000, { label: "Undo", fn: () => { const back = S.cleanFormats(g.formats).filter(x => x !== f); back.splice(i, 0, f); setFormats(back); } });
    }
    if (act === "fmt-add") {
      const left = S.FORMATS.filter(f => !C.formats.includes(f));
      const v = await sheet({ title: "Add a way to score", lead: "It goes to the end of the list. Move it up to open the board on it.",
        body: ["Individual", "Match play", "Rating"].map(m => { const fs = left.filter(f => FORMAT_MODE[f] === m); return fs.length ? `${sect(m)}<div class="fmtpicks">${fs.map(f => `<button class="fmtpick" data-sheet="${f}"><span><b>${esc(FORMAT_NAMES[f])}</b><small>${esc(FORMAT_BLURB[f])}</small></span></button>`).join("")}</div>` : ""; }).join(""),
        actions: [{ label: "Cancel", value: "no" }] });
      if (v && left.includes(v)) setFormats([...C.formats, v]);
      return;
    }
    if (act === "lmode") {
      const base = look && look.querySelector("input[name=ltheme]:checked");
      if (!base || !base.value) return;
      g.theme = b.dataset.v === "auto" ? base.value : `${base.value}:${b.dataset.v}`;   // a pinned name is what pickTheme reads
      b.parentElement.querySelectorAll("button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      return relook();
    }
    if (act === "icon-clear") { g.icon = crestKey(crestOf({ ...g, icon: null })); S.saveLeague(g); return redraw(); }
    if (act === "lmajc") { g.majorElo = { ...majorSetting(g.majorElo), counts: b.dataset.v }; S.saveLeague(g); return redraw(); }
    if (act === "lmajs") { g.majorElo = { ...majorSetting(g.majorElo), stages: b.dataset.v }; S.saveLeague(g); return redraw(); }
    if (act === "llayout") {
      const to = b.dataset.v;
      if (to === layoutOf(g) || !await confirmSheet(`Lay it out as ${{ season: "a season", tour: "a tour", majors: "majors alone" }[to]}?`, layoutWords(C, to), { label: "Switch" })) return;
      try {
        await Y.push();
        const r = await F.setLayout(gid, to);
        Object.assign(g, { layout: r.layout, formats: S.cleanFormats(r.formats) });
        delete ui.boardOf[gid];
        S.afterPull();
        Y.pull();
        toast(r.marked ? `Laid out as ${to}, ${plural(r.marked, "day")} kept as majors` : `Laid out as ${to}`);
      } catch (e) { toast(e.message, 5000); }
      return redraw();
    }
    if (act === "vis") {
      if (b.classList.contains("on")) return;
      const grp = b.parentElement;
      grp.setAttribute("aria-busy", "true");
      grp.querySelectorAll("button").forEach(x => { x.disabled = true; });
      try {
        const r = await setVisibility(gid, { visibility: b.dataset.v });
        Object.assign(g, { visibility: r.visibility, token: r.token || g.token, showHandicaps: r.showHandicaps });
        S.afterPull();
      } catch (e) { toast(e.message, 5000); }
      return redraw();
    }
    if (act === "reset-board") {
      if (!await confirmSheet("Reset the board link?", "The old link stops working for everyone who has it.", { label: "Reset", danger: true })) return;
      try { const r = await setVisibility(gid, { resetLink: true }); g.token = r.token; S.afterPull(); toast("New link made"); } catch (e) { toast(e.message, 5000); }
      return;
    }
    if (act === "reset-invite") {
      if (!await confirmSheet("Reset the group link?", "The old link stops working for everyone who has it, in every group chat it was pasted in. Invite people then shares a new one.", { label: "Reset", danger: true })) return;
      try { await F.resetGroupLink(gid); toast("The old group link no longer works"); } catch (e) { toast(e.message, 5000); }
      return;
    }
    if (act === "del-league") {
      if (!await confirmSheet("Delete this society?", "It goes for every member. Rounds and players stay.", { label: "Delete", danger: true })) return;
      S.deleteLeague(gid); go("#leagues");
    }
  });
}

// ---------------------------------------------------------------- what every view answers
/** The header icons, handled once. Returns true when it took the event. */
async function common(C, ev) {
  const b = ev.target.closest("[data-act]");
  if (!b) return false;
  const act = b.dataset.act;
  if (act === "invite") { if (C.runs || !isMajors(C.g)) await inviteSheet(C.g); return true; }
  if (act === "lgsettings") { go(`#league/${C.gid}/admin`); return true; }
  if (act === "lgmenu") { await leagueMenu(C); return true; }
  if (act === "dayjoin") { const { joinDay } = await import("./together.js"); joinDay(b.dataset.rid); return true; }
  if (act === "share-board") { await boardShare(C.g, C.kind); return true; }
  if (act === "send-table") { await sendTable(C.gid, b.dataset.kind || C.kind); return true; }
  if (act === "board-graph") { await climbSheet(C, b.dataset.kind); return true; }
  if (act === "season") { await seasonSheet(C.g); return true; }
  if (act === "elo-calc") {
    const kind = b.dataset.kind || C.kind, Sx = standingsFor(C.g, C.Ms, C.members, kind);
    const row = Sx.rows.find(r => String(r.id) === b.dataset.id);
    const { eloCalcSheet } = await import("./elocalc.js");
    if (row) await eloCalcSheet(C, kind, row, b.dataset.day, Sx.rows);
    return true;
  }
  return false;
}

/** Every season this society has played, newest first; picking one turns every part of the society to it. */
async function seasonSheet(g) {
  if (await pickSeason(g, seasonRounds(g, null))) league(g.id, ...location.hash.split("/").slice(2).map(decodeURIComponent));
}

/** One league, one export. `view` is the second part of the hash; the router spreads the rest. */
export function league(gid, view, a, b, c) {
  const g = S.getLeague(gid);
  if (!g) return go("#leagues");
  const C = ctx(g);
  // from the hash the parts are strings; a redraw from inside passes `true` to keep the scroll
  const keep = c === true, part = typeof c === "string" ? c : "";
  if (view === "table") return tableView(C, a, keep);
  if (view === "days") return daysView(C);
  if (view === "majors") return daysView(C, true);
  if (view === "day") return dayView(C, a);
  if (view === "p") return playerView(C, a);
  if (view === "vs") return vsView(C, a, b, part);
  if (view === "stats") return statsView(C, false, typeof a === "string" ? a : "");
  if (view === "honours") return honoursView(C);
  if (view === "admin") return adminView(C, keep, typeof a === "string" ? a : "");
  if (view === "rounds") return roundsView(C, keep);
  if (view === "members") return membersView(C);
  if (view === "crest") return crestView(C);
  return boardView(C, keep);
}

/**
 * The society's day: its scoring picks the format, then the course; the card id is the same on every phone. An organiser
 * of a tour says first whether it is a major, so it is one before anybody tees off.
 */
async function playToday(C) {
  const f = ["stroke", "gpstroke", "elostroke"].includes(C.formats[0]) ? "stroke" : "stableford";
  let major = false;
  if (C.runs && layoutOf(C.g) === "tour") {
    const site = siteOf(C.g);
    const v = await sheet({ title: "Today", lead: site ? `A major: ${siteDraftWords(site).replace(/^It/, "it")}` : "A major hands out a Stableford and a gross trophy and counts in the Majors table.",
      actions: [{ label: "An ordinary day", value: "day", kind: "primary" }, { label: "A major", value: "major" }, { label: "Cancel", value: "no" }] });
    if (v !== "day" && v !== "major") return;
    major = v === "major";
  }
  S.setSetting("lastFormat", f);
  ui.dayLeague = C.gid;
  ui.dayMajor = major;
  ui.eventFor = null;
  go("#new");
}

// ---------------------------------------------------------------- members: who is in it, who counts, how people join
// the last answer per society, so a redraw shows the list it had while a fresh one is asked for
const heldMembers = new Map();
const rosterOf = g => (heldMembers.get(g.id) || {}).roster || null;
const ROLE = { owner: "Owner", organiser: "Organiser" };
const countWords = from => from ? `counts from ${shortDate(from)}` : "counts every day";
// a member's date is their own row's, whether or not this phone has pulled their membership yet (model.tableCounting)
const memberFrom = (gid, id) => (S.tableRows(gid).find(t => t.golfer_id === id) || {}).counts_from || null;

async function loadMembers(C) {
  const { gid, runs } = C;
  try {
    const [r, cands, inv] = await Promise.all([F.membersOf(gid), F.candidatesOf(gid).catch(() => null),
      runs ? F.invitesOf(gid).catch(() => ({ invites: [] })) : { invites: [] }]);
    const free = cands ? cands.candidates.filter(c => !c.claimedBy) : [];
    if (cands) heldFree.set(gid, free);   // a list that failed is asked for again, not kept as empty
    heldMembers.set(gid, { ...r, roster: await withList(r.roster), free, invites: inv.invites });
  } catch (e) { heldMembers.set(gid, { error: e.message }); }
}

/** What an organiser may change about one member; only the owner touches another organiser. */
function memberCan(C, m, R) {
  const me = S.myAccount(), iOwn = C.g.owner === me, owner = m.role === "owner", self = m.id === me, above = m.role === "organiser" && !iOwn;
  const can = { count: !!C.g.membersOnly, role: !owner && !self && !above, owner: iOwn && !owner, out: !R.roster && !owner && !self && !above, unclaim: !!m.playsAs && !self };
  return { ...can, any: Object.values(can).some(Boolean) };
}

/** The golfers on a members-only society's cards who are not members: in its table only once an organiser puts them in. */
function othersOnCards(C) {
  const { g, gid } = C;
  const ms = S.state.leagueMembers.filter(m => !m.deleted && m.league_id === gid);
  const members = new Set([g.owner, ...ms.map(m => m.account_id), ...ms.filter(m => m.claim_state === "confirmed").map(m => m.claimed_player)].filter(Boolean));
  return [...new Map(leagueResults(g, null).Ms.flatMap(golfersOf).filter(p => p.id && !members.has(p.id)).map(p => [p.id, p.name]))].sort((a, b) => a[1].localeCompare(b[1]));
}

/** All cards, or from a date the organiser fills in; somebody who is not a member can also be left out. */
const countPick = (pick, date, canOff) => `<label>Counts in the table</label>${segs3("cfrom", pick, [...canOff ? [["off", "Not in it"]] : [], ["all", "Every day"], ["from", "From a date"]])}
  <div class="cfdate"${pick === "from" ? "" : " hidden"}><label for="cfdate">They count from</label><input type="date" id="cfdate" value="${esc(date)}"></div>`;

/** One golfer's settings: how they count and, for a member, their role. Resolves the button picked with what was chosen. */
async function golferSheet({ title, lead, count, role, actions }) {
  const st = { pick: count ? count.pick : null, date: count ? count.date : null, role };
  const act = await sheet({ title, lead, actions,
    body: `${count ? countPick(st.pick, st.date, count.canOff) : ""}${role ? `<label>Role</label>${segs3("role", role, [["player", "Player"], ["organiser", "Organiser"]])}` : ""}`,
    onOpen: el => {
      el.addEventListener("click", ev => {
        const b = ev.target.closest(".segpick [data-act]");
        if (!b) return;
        st[b.dataset.act === "cfrom" ? "pick" : "role"] = b.dataset.v;
        b.parentElement.querySelectorAll("button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
        const d = el.querySelector(".cfdate");
        if (d) d.hidden = st.pick !== "from";
      });
      const d = el.querySelector("#cfdate");
      if (d) d.addEventListener("input", () => { st.date = d.value; });
    } });
  return { ...st, act };
}

/** A golfer's table row as the sheet left it, written only when it changed. False when the date is missing. */
function saveCount(gid, id, was, st, since) {
  if (st.pick === "from" && !/^\d{4}-\d{2}-\d{2}$/.test(st.date || "")) { toast("Fill in the date they count from", 4000); return false; }
  const from = st.pick === "from" ? st.date : null;
  if (st.pick === was.pick && (st.pick !== "from" || from === was.date)) return true;
  S.setTableRow(gid, id, st.pick === "off" ? { counts: false } : { counts: true, since: since || from || S.today(), counts_from: from });
  return true;
}

async function memberSheet(C, m, R) {
  const { gid } = C, can = memberCan(C, m, R), first = firstName(m.name) || "them";
  const since = (S.tableRows(gid).find(t => t.golfer_id === m.id) || {}).since || String(m.joined || "").slice(0, 10) || S.today();
  const from = memberFrom(gid, m.id), was = { pick: from ? "from" : "all", date: from };
  const role = m.role === "organiser" ? "organiser" : "player";
  const v = await golferSheet({ title: m.name || "Somebody", lead: [ROLE[m.role] || "Player", m.playsAs && m.playsAs !== m.name ? `on the cards as ${m.playsAs}` : ""].filter(Boolean).join(" · "),
    count: can.count ? { pick: was.pick, date: from || since } : null, role: can.role ? role : null,
    actions: [...can.count || can.role ? [{ label: "Save", value: "save", kind: "primary" }] : [],
      ...can.owner ? [{ label: `Hand ${first} the society`, value: "owner" }] : [],
      ...can.unclaim ? [{ label: `Not ${m.playsAs} on the cards`, value: "unclaim" }] : [],
      ...can.out ? [{ label: "Take out of the society", value: "remove", kind: "danger" }] : [],
      { label: "Cancel", value: "no" }] });
  try {
    if (v.act === "save") {
      if (can.count && !saveCount(gid, m.id, was, v, since)) return;
      if (can.role && v.role !== role) { await F.setRole(gid, m.id, v.role); await Y.pull(); }
    }
    if (v.act === "owner") {
      if (!await confirmSheet(`Hand ${first} the society?`, `${first} becomes its owner. You stay on as an organiser, and can leave it then.`, { label: "Hand it over" })) return;
      await F.handOver(gid, m.id); await Y.pull(); toast(`${first} owns the society now`);
    }
    if (v.act === "remove") {
      if (!await confirmSheet(`Take ${first} out?`, "They stop seeing the society. Their scores stay on its cards.", { label: "Take out", danger: true })) return;
      await F.removeMember(gid, m.id); await Y.pull(); toast(`${first} is out of the society`);
    }
    if (v.act === "unclaim") {
      if (!await confirmSheet(`Not ${m.playsAs}?`, "Their seats on this society's cards go back to the name, and they can pick again.", { label: "Undo", danger: true })) return;
      await F.unclaim(gid, m.id); await Y.pull(); toast("Undone");
    }
  } catch (e) { toast(e.message, 5000); }
  if (location.hash === `#league/${gid}/members`) league(gid, "members");
}

async function otherSheet(C, id, name) {
  const { g, gid } = C, row = S.tableRows(gid).find(t => t.golfer_id === id) || {};
  const counting = S.tableCountingOf(g), from = counting.get(id) || null;
  const was = { pick: counting.has(id) ? (from ? "from" : "all") : "off", date: from };
  const free = (heldFree.get(gid) || []).some(c => c.id === id);
  const v = await golferSheet({ title: name, lead: "Not a member. They count in the table only once you put them in.",
    count: { pick: was.pick, date: from || row.since || S.today(), canOff: true },
    actions: [{ label: "Save", value: "save", kind: "primary" }, ...(free ? [{ label: `Send ${firstName(name)} a link to join`, value: "link" }] : []), { label: "Cancel", value: "no" }] });
  // a link sent keeps whatever was picked above it, as Save would
  if ((v.act === "save" || v.act === "link") && saveCount(gid, id, was, v, row.since) && location.hash === `#league/${gid}/members`) membersView(ctx(g), true);
  if (v.act === "link") await sendNameLink(g, id, name);
}

/** Leaving, or resigning from a society with a members list (`roster`), after asking. */
async function leaveSociety(C, roster) {
  const [title, lead] = roster ? resignWords(C.g) : ["Leave this society?", "Your scores stay on its cards; you stop seeing the table."];
  if (!await confirmSheet(title, lead, { label: roster ? "Resign" : "Leave", danger: true })) return;
  try { await F.leaveLeague(C.gid); heldMembers.delete(C.gid); await Y.pull(); toast(roster ? "You resigned" : "You left the society"); go("#leagues"); } catch (e) { toast(e.message, 5000); }
}

/** Who is in it and who counts, each member's settings, how people join, and leaving: the people side of a society. */
function membersView(C, fresh = false) {
  const { g, gid, runs } = C;
  if (!runs && isMajors(g)) return go(`#league/${gid}`);
  const R = heldMembers.get(gid) || null, roster = R && R.roster, me = S.myAccount();
  const counting = g.membersOnly ? S.tableCountingOf(g) : null;
  const others = counting && !roster ? othersOnCards(C) : [];
  // two members (or golfers on the cards) of one name are numbered as the tables number them
  const named = new Map(numbered([...(R && R.members || []).map(m => ({ id: m.id, name: m.name || "Somebody" })), ...others.map(([id, name]) => ({ id, name }))], C.Ms).map(x => [x.id, x]));
  const memberRow = m => {
    const sub = [ROLE[m.role] || "", m.id === me ? "you" : "", m.playsAs && m.playsAs !== m.name ? `on the cards as ${m.playsAs}` : "", counting ? countWords(memberFrom(gid, m.id)) : ""].filter(Boolean).join(" · ");
    return `<div class="member">${avatar(m.name || "?", "", F.lookOf(m.id))}<a class="t" href="${m.id === me ? "#me" : `#person/${esc(m.id)}`}"><b>${nameHtml(named.get(m.id))}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</a>
      ${runs && memberCan(C, m, R).any ? `<button class="btn small" data-act="member" data-id="${esc(m.id)}">Edit</button>` : ""}</div>`;
  };
  const otherRow = ([id, name]) => `<div class="member">${avatar(name)}<span class="t"><b>${nameHtml(named.get(id))}</b><span>${counting.has(id) ? `In the table · ${countWords(counting.get(id))}` : "Not in the table"}</span></span>
    ${runs ? `<button class="btn small" data-act="other" data-id="${esc(id)}" data-name="${esc(name)}">Edit</button>` : ""}</div>`;
  const mineM = R && R.members && R.members.find(m => m.id === me);
  if (R && R.error) console.warn("members", R.error);
  const list = !A.signedIn() ? `<p class="muted">Sign in to see the members.</p>`
    : !R ? `<p class="muted small">Loading…</p>`
    : R.error ? `<p class="muted small">The members could not be read. Try again in a moment.</p>`
    : `<h2>${ICONS.users}${plural(R.members.length, "member")}</h2><div class="card">${R.members.map(memberRow).join("")}</div>
      ${mineM && mineM.claim === "none" && R.free.length ? `<button class="btn small" data-act="claim-me" style="margin-top:8px">Which player on the cards is me?</button>` : ""}`;
  const grp = R && R.invites ? R.invites.find(i => i.reusable) : null;
  const linksSub = !R || !R.invites ? "" : grp ? `the group link · ${plural(grp.uses || 0, "person", "people")} joined with it` : R.invites.length ? plural(R.invites.length, "link for one person", "links for one person") : "none yet";
  const rows = `<div class="list">
    ${runs || !isMajors(g) ? `<button data-act="invite"><span class="lead">${ICONS.friend}<div><div class="name">Invite people</div><div class="muted small">To their inbox, or the group link</div></div></span><span class="chev">›</span></button>` : ""}
    ${roster ? "" : runs && A.signedIn() ? `<button data-act="counts"><span class="lead">${ICONS.table}<div><div class="name">Who counts in the table</div><div class="muted small">${g.membersOnly ? "Members only, each from the date beside them" : "Everyone on the cards"}</div></div></span><span class="chev">›</span></button>`
      : `<div><span class="lead">${ICONS.table}<div><div class="name">Who counts in the table</div><div class="muted small">${g.membersOnly ? "Members only, each from the date beside them" : "Everyone on the cards"}</div></div></span></div>`}
    ${runs && A.signedIn() ? `<button data-act="links"><span class="lead">${ICONS.link}<div><div class="name">Invite links</div><div class="muted small">${esc(linksSub)}</div></div></span><span class="chev">›</span></button>` : ""}
    ${runs && C.members.length > 1 ? `<button data-act="merge-open"><span class="lead">${ICONS.people}<div><div class="name">Two spellings of one person?</div><div class="muted small">Merge them into one</div></div></span><span class="chev">›</span></button>` : ""}
  </div>`;
  // a name nobody on Hagolf has said is them, whether or not the golfer behind it has an account
  const unclaimed = R && R.free && R.free.length && (runs || !isMajors(g)) ? `<h2>${ICONS.users}Not claimed yet</h2>${roster ? `<p class="muted small" style="margin:-4px 4px 8px">A link joins them as that name; their address has to be on the members list too.</p>` : ""}${nameList(R.free, false)}` : "";
  const leave = !S.myMembership(gid) && g.owner !== me ? "" : g.owner === me
    ? (R && R.members && R.members.length > 1 ? `<p class="muted small center lfoot">To leave, first hand the society to another member: Edit beside their name.</p>` : "")
    : roster ? rosterLeave(roster) : `<button class="quietlink" data-act="leave">Leave this society</button>`;
  shell(g, g.name, `${list}
    ${others.length ? `<h2>${ICONS.users}Others on the cards</h2><div class="card">${others.map(otherRow).join("")}</div>` : ""}
    ${roster ? rosterJoin(g, roster) : ""}
    ${rows}
    ${unclaimed}
    ${leave}`, { runs, seg: "members", keepScroll: fresh });
  const again = () => league(gid, "members");
  bind(async ev => {
    if (await common(C, ev)) return;
    if (roster && await rosterAct(ev, roster)) return again();
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "counts") {
      await sheet({ title: "Who counts in the table", lead: "Everyone on the society's cards, every day; or members only, each from the date beside them, and anyone else an organiser puts in. Everyone stays on their own card.",
        body: segs3("only", g.membersOnly ? "members" : "everyone", [["everyone", "Everyone on the cards"], ["members", "Members only"]]),
        actions: [{ label: "Done", value: "no", kind: "primary" }],
        onOpen: el => el.addEventListener("click", ev2 => {
          const x = ev2.target.closest("[data-act=only]");
          if (!x) return;
          g.membersOnly = x.dataset.v === "members"; S.saveLeague(g);
          x.parentElement.querySelectorAll("button").forEach(y => { y.classList.toggle("on", y === x); y.setAttribute("aria-pressed", y === x); });
        }) });
      return membersView(ctx(g), true);
    }
    if (act === "links") {
      const inv = (R && R.invites) || [];
      const v = await sheet({ title: "Invite links", lead: inv.length ? "" : "No links yet. Invite people makes the group link.",
        body: `<div class="list">${inv.map(i => i.reusable ? `<div><div><div class="name">Group link</div><div class="muted small">${plural(i.uses || 0, "person", "people")} joined with it · reset it in Settings</div></div></div>`
          : `<div><div><div class="name">${i.personal ? "Invite to a friend" : "Link for one person"}</div><div class="muted small">works once · expires ${esc(shortDate(String(i.expires).slice(0, 10)))}</div></div><button class="btn small" data-sheet="revoke:${esc(i.id)}">Revoke</button></div>`).join("")}</div>`,
        actions: [{ label: "Done", value: "no", kind: "primary" }] });
      if (v && v.startsWith("revoke:")) { try { await F.revokeInvite(gid, v.slice(7)); toast("Link revoked"); again(); } catch (e) { toast(e.message, 5000); } }
      return;
    }
    if (act === "member") { const m = R.members.find(x => x.id === b.dataset.id); return m && memberSheet(C, m, R); }
    if (act === "other") return otherSheet(C, b.dataset.id, b.dataset.name);
    if (act === "merge-open") {
      const opts = sel => C.members.map((m, i) => `<option value="${m}" ${sel === i ? "selected" : ""}>${esc(saidIn(C, m))}</option>`).join("");
      window.__mg = [C.members[0], C.members[1]];
      const v = await sheet({ title: "Two spellings of one person?", lead: "Merge them: every round, score and course handicap moves to the kept name, and the old spelling becomes an alias.",
        body: `<div class="merge"><select id="mkeep">${opts(0)}</select><span>←</span><select id="mdrop">${opts(1)}</select></div>`,
        actions: [{ label: "Merge into the first name", value: "merge", kind: "primary" }, { label: "Cancel", value: "no" }],
        onOpen: el => el.addEventListener("change", () => { window.__mg = [el.querySelector("#mkeep").value, el.querySelector("#mdrop").value]; }) });
      const [keep, drop] = window.__mg; window.__mg = null;
      if (v !== "merge") return;
      if (keep === drop) return toast("Pick two different names");
      if (!await confirmSheet("Merge these names?", `${saidIn(C, drop)} becomes ${saidIn(C, keep)} on every phone. This cannot be undone.`, { label: "Merge", danger: true })) return;
      const merged = await Y.mergeFresh(keep, drop);
      if (!merged) return toast("Those two cannot be merged on this phone", 5000);
      if (merged.offline) return toast("Their cards could not be read from the server, so nothing was merged: try again when you're online", 6000);
      toast(merged.skipped ? `Merged. ${plural(merged.skipped, "card")} you don't run keep the old name` : "Merged", merged.skipped ? 6000 : undefined); return again();
    }
    if (act === "send-name") return sendNameLink(g, b.dataset.pid, b.dataset.name);
    if (act === "claim-me") { try { await claimSheet(gid, (await F.candidatesOf(gid)).candidates); again(); } catch (e) { toast(e.message, 5000); } }
    if (act === "leave") return leaveSociety(C, roster);
  });
  if (!fresh && A.signedIn()) loadMembers(C).then(() => { if (location.hash === `#league/${gid}/members`) membersView(ctx(g), true); });
}
