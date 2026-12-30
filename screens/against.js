// Stats, the society half: where you stand on eight figures, one of them in full, and you beside one other player.
import * as S from "../store.js";
import * as F from "../social.js";
import { page, bind, esc, go, redraw, ordinal, firstName, avatar, emptyState } from "../ui.js";
import { leagueStats, headToHead, fix } from "../model.js";
import { isMyRow, isMajors, pickSeason, seasonRounds, seasonName, shownSeason } from "./formats.js";
import { ctx, saidIn, freshGolfers } from "./league.js";
import { societySheet } from "./leagues.js";
import { statSwitch, meButton, onMe } from "./mehead.js";
import { donut, pct, parOrBetter, mixedLengths } from "./stats.js";

const ENOUGH = 6;   // holes, before an average of them says anything
const percent = v => `${Math.round(v * 100)}%`, two = v => fix(v, 2);
const onPar = n => p => p.byPar[n] && p.byPar[n].holes >= ENOUGH ? p.byPar[n].pts : null;

/** The eight figures, higher always better: { k, label, of: player => value or null, say }. */
function figures(St) {
  const mixed = mixedLengths(St.rounds);
  return [
    { k: "points", label: mixed ? "Points per 18" : "Points a round", of: p => mixed ? p.per18.avg : p.avgPts, say: v => fix(v) },
    { k: "par", label: "Par or better", of: p => parOrBetter(p) / p.holes, say: percent },
    ...[3, 4, 5].map(n => ({ k: `par${n}`, label: `Par ${n} points`, of: onPar(n), say: two })),
    { k: "hard", label: "Hardest holes", of: p => p.bands[0].holes >= ENOUGH ? p.bands[0].pts : null, say: two },
    { k: "clean", label: "No double", of: p => 1 - (p.counts[4] + p.counts[5]) / p.holes, say: percent },
    { k: "bounce", label: "Bounce back", of: p => p.bounceOf >= ENOUGH ? p.bounce : null, say: percent },
  ];
}

/** Everyone with a value for one figure, best first and me ahead of anyone level with me, each with their place. */
function ranked(St, fig, me) {
  const rows = St.players.map(p => ({ p, v: fig.of(p) })).filter(x => x.v !== null)
    .sort((a, b) => Math.abs(b.v - a.v) > 1e-9 ? b.v - a.v : (b.p === me) - (a.p === me));
  rows.forEach((x, i) => { x.place = i && Math.abs(rows[i - 1].v - x.v) < 1e-9 ? rows[i - 1].place : i + 1; });
  return rows;
}

function read() {
  const g = S.homeLeague();
  if (!g) return null;
  const C = ctx(g), St = leagueStats(C.Ms, C.members);
  return { C, St, me: St.players.find(p => isMyRow(p, C.me)) || null, figs: figures(St) };
}

const face = (C, p) => avatar(p.name, "", C.g.showGolfers ? F.lookOf(p.id) : null);

/** First names, with the start of the surname where two players share one. */
function calledBy(players) {
  const n = new Map();
  players.forEach(p => { const f = firstName(p.name); n.set(f, (n.get(f) || 0) + 1); });
  return p => { const f = firstName(p.name), rest = String(p.name).trim().slice(f.length).trim(); return n.get(f) > 1 && rest ? `${f} ${rest[0]}` : f; };
}

function people({ C, St, me }, on) {
  const called = calledBy(St.players);
  const chip = (href, picture, name, is) => `<a href="${href}" class="${is ? "on" : ""}"${is ? ` aria-current="true"` : ""}>${picture}<span>${esc(name)}</span></a>`;
  return `<div class="whos">${chip("#stats/vs", `<span class="avatar">All</span>`, "Everyone", !on)}${St.players.filter(p => p !== me)
    .map(p => chip(`#stats/vs/${esc(p.id)}`, face(C, p), called(p), p === on)).join("")}</div>`;
}

function tile(x, fig) {
  const rows = ranked(x.St, fig, x.me), mine = rows.find(r => r.p === x.me);
  if (!rows.length) return "";
  const top = rows[0].v || 1;
  return `<a class="stile" href="#stats/by/${fig.k}"><span class="t">${esc(fig.label)}</span>
    <span class="v"><b class="num">${mine ? fig.say(mine.v) : "–"}</b>${mine ? `<span class="${mine.place === 1 ? "best" : ""}">${ordinal(mine.place)}<span class="sr"> of ${rows.length}</span></span>` : ""}</span>
    <span class="mini" aria-hidden="true">${[...rows].reverse().map(r => `<i class="${r === mine ? "on" : ""}" style="height:${Math.max(6, Math.round((r.v / top) * 100))}%"></i>`).join("")}</span></a>`;
}

/** Two players: a ring each, the days they won off each other, then the same eight figures as one split bar each. */
function pair({ C, me, figs }, them) {
  const H = isMajors(C.g) ? null : headToHead(C.Ms, me.id, them.id, "points");
  const ring = (p, name) => `<div>${donut(p.counts, `${pct(parOrBetter(p), p.holes)}%`, "")}<b>${esc(name)}</b></div>`;
  const score = H && H.rounds.length ? `<a class="dscore" href="#league/${esc(C.gid)}/vs/${esc(me.id)}/${esc(them.id)}"><b class="num">${H.winsA}–${H.winsB}</b><small>days won</small></a>` : `<span></span>`;
  const rows = figs.map(f => {
    const a = f.of(me), b = f.of(them);
    if (a === null || b === null) return "";
    const lead = Math.abs(a - b) < 1e-9 ? "" : a > b ? "a" : "b", t = a + b;
    const side = (s, v) => `<i class="${s}${lead === s ? " win" : ""}" style="flex-grow:${t ? Math.max(1, Math.round((v / t) * 100)) : 50}"></i>`;
    return `<div class="split2"><b class="num${lead === "a" ? " win" : ""}">${f.say(a)}</b><span>${esc(f.label)}</span><b class="num${lead === "b" ? " win" : ""}">${f.say(b)}</b><p>${side("a", a)}${side("b", b)}</p></div>`;
  }).join("");
  return `<div class="card duel">${ring(me, "You")}${score}${ring(them, firstName(them.name))}</div><div class="card splits">${rows}</div>`;
}

/** Which society and which season these are, when there is more than one to pick from. */
function where({ C }) {
  const many = S.leagues().length > 1, g = C.g;
  if (!many && !g.seasonStart) return "";
  return `<div class="statof">${many ? `<button type="button" data-act="soc-pick" aria-haspopup="dialog"><span>${esc(g.name)}</span><i class="chev" aria-hidden="true">›</i></button>` : ""}
    ${g.seasonStart ? `<button type="button" data-act="season" aria-haspopup="dialog"><span>${esc(seasonName(g, shownSeason(g)))}</span><i class="chev" aria-hidden="true">›</i></button>` : ""}</div>`;
}

const none = (title, text = "", action = "") => emptyState("chart", title, text, action);

function body(x, them) {
  if (!x.St.players.length) return none("No finished days yet", "Hand a card in to this society and everyone's numbers start here.");
  if (x.St.players.length < 2) return none("Nobody to compare with yet", "This starts with a second player's card.");
  if (them && !x.me) return `${people(x, them)}${none("You have no finished day here yet")}`;
  return `${people(x, them)}${them ? pair(x, them) : `<div class="stiles">${x.figs.map(f => tile(x, f)).join("")}</div>`}`;
}

/** The chip picked stays in sight in its row, wherever the row was scrolled to. */
function showPicked() {
  const row = document.querySelector(".whos"), on = row && row.querySelector(".on");
  if (!on) return;
  const l = on.offsetLeft - row.offsetLeft, r = l + on.offsetWidth;
  if (l < row.scrollLeft + 60 || r > row.scrollLeft + row.clientWidth - 60) row.scrollLeft = l - (row.clientWidth - on.offsetWidth) / 2;
}

export function against(who = "") {
  const x = read(), them = x && who ? x.St.players.find(p => p.id === who && p !== x.me) : null;
  if (who && !them) return go("#stats/vs");
  page("Stats", `${statSwitch(1)}${x ? where(x) + body(x, them)
    : none("No society yet", "", `<a class="btn primary" href="#leagues">Start or join one</a>`)}`, { back: "", tabs: "me", actions: meButton(), inPlace: "stats" });
  showPicked();
  if (x) freshGolfers(x.C, location.hash, () => against(who));
  bind(async ev => {
    if (await onMe(ev)) return;
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "soc-pick") return societySheet(x.C.gid);
    if (b.dataset.act === "season" && await pickSeason(x.C.g, seasonRounds(x.C.g, null))) redraw();
  });
}

/** One figure in full: everyone's, best first; a tap on somebody sets you beside them. */
export function rankingPage(k) {
  const x = read(), fig = x && x.figs.find(f => f.k === k);
  if (!fig) return go("#stats/vs");
  const rows = ranked(x.St, fig, x.me), top = rows.length ? rows[0].v || 1 : 1;
  page(fig.label, rows.length ? `<div class="ranks">${rows.map(r => {
    const mine = r.p === x.me, tag = mine || !x.me ? "div" : "a";
    return `<${tag} class="rbar${mine ? " me" : ""}"${tag === "a" ? ` href="#stats/vs/${esc(r.p.id)}"` : ""}><span class="num">${r.place}</span><b>${esc(saidIn(x.C, r.p.id))}</b><b class="num">${fig.say(r.v)}</b>
      <p aria-hidden="true"><i style="width:${Math.max(2, Math.round((r.v / top) * 100))}%"></i></p></${tag}>`;
  }).join("")}</div>` : none("Not enough holes yet"), { back: "#stats/vs", tabs: "me" });
}
