// Dale's Daily: today's round (nine holes, three each in the woods, on the cliffs and in the desert; one hole on days
// before those began), played once for real, then the result, the board and the field's shots; past days to play
// again. A day's holes are built from keys the Worker hands out only once that day has come, so
// this screen asks for them; a round is sent shot by shot and replayed there, and kept on the phone until it is.
import * as A from "../auth.js";
import * as E from "../dales/engine.js";
import * as B from "../dales/bot.js";
import * as H from "../dales/handicap.js";
import { LIBRARY } from "../dales/library.js";
import { dateWords, scoreWord } from "../dales/words.js";
import { page, bind, esc, toast, panel, ordinal, redraw, app, ICONS } from "../ui.js";
import { markCls } from "../pad.js";

// ---------------------------------------------------------------- what the phone keeps, per account

// named for the game's first name, so phones keep what they hold
const KEY = () => `dales-hole:${A.account()?.id || "anon"}`;
const KEEP_DAYS = 60;
function store() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY())) || {}; } catch (e) { s = {}; }
  s.holes ??= {}; s.rounds ??= {}; s.results ??= {}; s.tips ??= {};
  return s;
}
function save(s) {
  const from = (s.me?.today || 0) - KEEP_DAYS;
  for (const k of ["holes", "rounds", "results"]) for (const d of Object.keys(s[k])) if (+d < from && !(k === "rounds" && !s[k][d].sent && s[k][d].over)) delete s[k][d];
  try { localStorage.setItem(KEY(), JSON.stringify(s)); } catch (e) { /* full or private: the round still goes to the server */ }
}
const update = fn => { const s = store(); fn(s); save(s); return s; };
const localIso = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
// a round on the wire is one hole's shots on a one-hole day and a list of each hole's on a nine-hole day
const shotsIn = (n, wire) => E.nest(n, wire).reduce((t, r) => t + r.length, 0);
// a round or result kept for a day whose holes have since changed (a day remade, as when nine holes began) is forgotten
function forgetOther(s, day, fp) {
  if (s.rounds[day] && s.rounds[day].fp !== fp) { delete s.rounds[day]; delete s.results[day]; }
}
// a round the server once had (finished and taken, or strokes it took) that it no longer holds was let go, as when a day
// is reset: forgotten here too, so the day plays afresh. One played offline and not yet sent is kept to send.
function forgetLetGo(s, day, mine) {
  const r = s.rounds[day];
  if (mine || !r || r.refused || !(r.sent || r.posted)) return;
  delete s.rounds[day]; delete s.results[day];
}

// ---------------------------------------------------------------- talking to the Worker

let asking = null, askedAt = 0;
/** The player's day as the Worker sees it: today, its keys, the streak and the last 60 days. */
async function fetchMe() {
  const me = await A.api("/daily/me");
  update(s => { s.me = { ...me, at: Date.now() }; s.holes[me.today] = { keys: me.keys, fp: me.fp }; forgetOther(s, me.today, me.fp); forgetLetGo(s, me.today, me.mine); });
  return me;
}
// the Play row reads what the phone kept and asks again now and then, redrawing Play if anything changed
function refreshSoon() {
  const s = store();
  if (asking || !A.signedIn() || (s.me && s.me.date === localIso() && Date.now() - askedAt < 5 * 60_000)) return;
  askedAt = Date.now();
  const before = JSON.stringify(s.me && { ...s.me, at: 0 });
  asking = sendPending().then(fetchMe).then(me => {
    if (JSON.stringify({ ...me, at: 0 }) !== before && (!location.hash || location.hash === "#home")) redraw();
  }).catch(() => {}).finally(() => { asking = null; });
}

/** A finished round still on the phone goes to the Worker; it stays until the Worker has it, or refuses it for good. */
async function sendPending() {
  const s = store();
  for (const [d, r] of Object.entries(s.rounds)) {
    if (!r.over || r.sent) continue;
    const day = +d;
    try {
      const res = await A.api(`/daily/${day}/finish`, { inputs: r.inputs, fp: r.fp, startedAt: r.startedAt });
      update(t => { t.rounds[day].sent = true; t.results[day] = res; });
    } catch (e) {
      if (!e.status) throw e;   // offline: try again later
      if (e.status === 409 && e.data?.reason === "played") update(t => { t.rounds[day].sent = true; });
      else if (e.status === 403 || e.status === 400 || (e.status === 409 && e.data?.reason === "elsewhere")) update(t => { t.rounds[day].sent = true; t.rounds[day].refused = e.message; });
      else throw e;
    }
  }
}

// the keys of a day: kept, so holes fetched today still play with no connection; asked again when `ask` (a past
// day, whose round may have been played on another phone)
async function dayFor(day, s, ask = false) {
  if (!s.holes[day] || ask) {
    try {
      const h = await A.api(`/daily/${day}/hole`);
      update(t => { t.holes[day] = { keys: h.keys, fp: h.fp, mine: h.mine }; forgetOther(t, day, h.fp); });
      s = store();
    } catch (e) { if (e.status || !s.holes[day]) throw e; }
  }
  const kept = s.holes[day], holes = E.buildDay(day, kept.keys);
  return { holes, kept, stale: E.dayFp(holes.map(h => h.fp)) !== kept.fp };
}

// ---------------------------------------------------------------- words

const LINES = {
  win: ["Fair play. Don't tell anyone at the club.", "Lucky bounce, but I'll allow it.", "You've been practising. I can tell."],
  lose: ["Steady does it. That's the whole secret, that and the towel.", "Bad luck. Same time tomorrow?", "Close. Closer than my brother-in-law ever gets."],
  halve: ["Halved. Like a proper Tuesday.", "Level. I'll buy if you will."],
  ace: ["In one? Right. I'm going home."],
  ten: ["Happens to all of us. Mostly to me, if I'm honest."],
  shocker: ["We don't talk about today."],
  woods: ["Trees are ninety percent air. Except that one.", "Chip out sideways. My dad's only advice."],
  away: ["The sea doesn't give them back. I've checked.", "Wind off the water. Club down and keep it low.", "It's a dry heat. Mostly my mouth.", "Out there it runs forever. So did I, after that three-putt."],
};
function daleSays(day, mine, dale, shocker, n) {
  const key = n === 1 && mine === 1 ? "ace" : n === 1 && mine === H.TEN_PLUS ? "ten" : shocker && dale > mine ? "shocker" : mine < dale ? "win" : mine > dale ? "lose" : "halve";
  const pool = [...LINES[key], ...(key === "win" || key === "lose" ? [...LINES.woods, ...(n > 1 ? LINES.away : [])] : [])];
  return pool[E.hash32(day, key.length) % pool.length];
}
const shown = (s, n = 1) => n === 1 && s === H.TEN_PLUS ? "10+" : String(s);
// a day's total against its par: "Level par", "3 over", "2 under"
const toParWords = (s, par) => s === par ? "Level par" : s > par ? `${s - par} over` : `${par - s} under`;
const scoreVar = (s, par) => s === H.TEN_PLUS ? "--line2" : s - par <= -2 ? "--sc-eagle" : s - par === -1 ? "--sc-birdie" : s - par === 0 ? "--sc-par" : s - par === 1 ? "--sc-bogey" : s - par === 2 ? "--sc-double" : "--sc-triple";
const envName = h => LIBRARY.envs.find(e => e.id === h.env.id).name;
// when the day's numbers become final, in the phone's own clock
function closesWords(ms) {
  const t = new Date(ms), today = new Date(), days = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  const time = t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return days <= 0 ? `at ${time}` : days === 1 ? `at ${time} tomorrow` : `on ${dateWords(Math.floor(ms / 864e5))}`;
}

// ---------------------------------------------------------------- the Play row

/** Dale's Daily on Play: today's date, and either how to start or how it went. Read from what the phone kept. */
export function dailyRow() {
  if (!A.signedIn()) return "";
  refreshSoon();
  const s = store(), me = s.me, fresh = me && me.date === localIso();
  let title = "Today's round", line = "Open to fetch today's holes";
  if (fresh) {
    const day = me.today, n = me.holes || 1, par = me.days.find(x => x.day === day)?.par, res = s.results[day], round = s.rounds[day];
    title = `${dateWords(day)}${par ? ` · Par ${par}` : ""}`;
    const dd = me.dh !== null && me.dh !== undefined ? `DD ${H.showDH(me.dh)}` : "";
    const shots = round?.inputs ? shotsIn(n, round.inputs) : me.mine?.inputs ? shotsIn(n, me.mine.inputs) : 0;
    const holesDone = Math.max(round?.scores?.filter(x => x !== null && x !== undefined).length || 0, me.mine?.holes?.length || 0);
    if (res) line = [`You ${shown(res.score, n)}`, `Dale ${shown(res.dale, n)}`, `${res.tied ? "tied " : ""}${ordinal(res.place)} of ${res.of.toLocaleString("en")}`].join(" · ");
    else if (round?.over) line = `You ${shown(round.total ?? E.scoreOf(round.end), n)} · waiting to send`;
    else if (shots || me.mine?.started) line = n > 1 ? `Under way · hole ${Math.min(n, holesDone + 1)} of ${n}` : `Under way · ${shots} shot${shots === 1 ? "" : "s"} played`;
    else line = ["Not played yet", n > 1 ? `${n} holes` : "", me.streak ? `${me.streak}-day streak` : "", dd].filter(Boolean).join(" · ");
  }
  return panel("flag", "Dale's Daily", `<div class="rows"><a class="hrow" href="#daily"><span class="t"><b>${esc(title)}</b><span>${esc(line)}</span></span><span class="chev">›</span></a></div>`);
}

// ---------------------------------------------------------------- the screen

let three = null;
const loadThree = () => three ||= new Promise((ok, no) => {
  if (window.THREE) return ok();
  const el = document.createElement("script");
  el.src = "vendor/three.min.js"; el.onload = ok;
  el.onerror = () => { three = null; el.remove(); no(new Error("Couldn't load the 3D drawing. Check the connection and try again.")); };
  document.head.append(el);
});
const loadGame = async () => { await loadThree(); return import("../dales/game.js"); };

// the day on screen: { day, holes, k (the hole shown), kind, rounds (each hole's shots), scores, dales, fp, me, handle, field }
let cur = null;

// the game fills the screen, with nothing of the app's round it but a way out; what's under the hole scrolls up from below
function shell(title) {
  page(title, `<div class="dh dh-full"><a class="dh-close" href="#home" aria-label="Close ${esc(title)}">${ICONS.x}</a><div data-game><div class="dh-stage dh-wait"><p>Fetching the holes…</p></div></div></div><div class="dh-below" data-below></div>`, { bare: true });
  bind(onTap);
}
const say = (html, below = "") => {
  const g = app.querySelector("[data-game]");
  if (g) g.innerHTML = `<div class="dh-stage dh-wait"><p>${html}</p></div>`;
  const b = app.querySelector("[data-below]");
  if (b) b.innerHTML = below;
};

/** #daily (today), #daily/<day> (a past day, to play again; it never counts). */
export async function daily(arg) {
  cur?.handle?.destroy();
  cur = null;
  if (arg && +arg) return pastDay(+arg);
  return today();
}

async function today() {
  let s = store(), me = s.me && s.me.date === localIso() ? s.me : null;
  shell("Dale's Daily");
  try { await sendPending(); me = await fetchMe(); }
  catch (e) {
    if (e.status) return say(esc(e.message));
    if (!me) return say("Dale's Daily needs a connection once a day to fetch the day's holes.");
  }
  if (!app.querySelector("[data-game]") || location.hash !== "#daily") return;
  s = store();
  const day = me.today;
  let made;
  try { made = await dayFor(day, s); } catch (e) { return say(esc(e.message)); }
  if (made.stale) return stale();
  const n = made.holes.length, round = s.rounds[day] || {}, server = me.mine || {};
  // the longest of what this phone and the server hold is the round so far
  const inputs = shotsIn(n, server.inputs) > shotsIn(n, round.inputs) ? server.inputs : round.inputs || [];
  await open(made, server.finished || round.over ? "done" : "counts", E.nest(n, inputs), me);
}

async function pastDay(day) {
  shell(dateWords(day));
  let made;
  try { made = await dayFor(day, store(), true); } catch (e) { return say(esc(e.message), `<p class="center quietlinks"><a href="#daily">Today's round</a></p>`); }
  if (made.stale) return stale();
  const s = store(), n = made.holes.length, mine = s.rounds[day]?.over ? s.rounds[day].inputs : made.kept.mine?.finished ? made.kept.mine.inputs : null;
  await open(made, mine ? "done" : "past", E.nest(n, mine), s.me);
}

function stale() {
  say("This app has an older set of holes than the server. Update it to play.", `<p class="center"><button class="btn primary" data-act="update">Update the app</button></p>`);
}

const TAG = { counts: "Today · this round counts", replay: "Today again · practice, it doesn't count", past: "A past day · practice, it doesn't count", done: "Your round" };

// each hole's score so far, replayed from its shots: a hole not yet over has none
function scoresOf(holes, rounds) {
  return holes.map((h, k) => { try { return rounds[k]?.length ? E.play(h, rounds[k]).score : null; } catch { return null; } });
}

async function open(made, kind, rounds, me) {
  let G;
  try { G = await loadGame(); } catch (e) { return say(esc(e.message)); }
  if (!app.querySelector("[data-game]")) return;
  if (!G.canDraw()) return say("This phone can't draw 3D (WebGL is off), so Dale's Daily can't be played here.");
  const { holes } = made, day = holes[0].day, n = holes.length;
  cur = { day, holes, kind, rounds, me, fp: made.kept.fp, dales: holes.map(h => B.daleRound(h)), scores: kind === "past" ? [] : scoresOf(holes, rounds), field: null, G };
  if (kind === "counts") update(s => { if (s.rounds[day]) s.rounds[day].scores = cur.scores; });
  // carry on at the first hole not yet over; a finished round shows its last hole
  const next = cur.scores.findIndex(x => x === null);
  mountHole(kind === "done" ? n - 1 : kind === "counts" && next >= 0 ? next : 0);
}

function mountHole(k) {
  const root = app.querySelector("[data-game]");
  if (!root || !cur) return;
  cur.handle?.destroy();
  const { holes, kind, day, G } = cur, n = holes.length, hole = holes[k], s = store(), counts = kind === "counts", more = k < n - 1 && kind !== "done";
  cur.k = k; cur.field = null;
  cur.handle = G.mountGame(root, {
    hole, dale: cur.dales[k], label: n > 1 ? `Hole ${k + 1} of ${n} · Par ${hole.par}` : `${dateWords(day)} · Par ${hole.par}`, inputs: counts || kind === "done" ? cur.rounds[k] || [] : [], tag: n > 1 ? `${TAG[kind]} · hole ${k + 1} of ${n}` : TAG[kind],
    tips: s.tips, onTip: t => update(x => { x.tips[t] = 1; }),
    onShot: counts ? (ins, st) => shot(k, ins, st) : null,
    onOver: st => {
      cur.scores[k] = E.scoreOf(st);
      below();
      if (counts && k === n - 1) app.querySelector("[data-below] .panel")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
    ...(more ? {
      onNext: () => mountHole(k + 1),
      nextLabel: `Hole ${k + 2}${holes[k + 1].env.id !== hole.env.id ? `: ${envName(holes[k + 1])}` : ""}`,
      overText: st => `Hole ${k + 1}: ${scoreWord(E.scoreOf(st), hole.par)}. ${cardWords(k + 1)}`,
    } : {}),
  });
  below();
}
// how the day stands after `done` holes
function cardWords(done) {
  const { holes, scores } = cur, par = holes.slice(0, done).reduce((t, h) => t + h.par, 0), you = scores.slice(0, done).reduce((t, x) => t + (x ?? 0), 0);
  return `${toParWords(you, par)} after ${done}.`;
}

// every stroke of the round that counts: kept on the phone, then sent; the last one of the last hole sends the round
function shot(k, ins, st) {
  const { day, holes, fp } = cur, n = holes.length, end = st.over && k === n - 1;
  cur.rounds[k] = ins;
  if (st.over) cur.scores[k] = E.scoreOf(st);
  const wire = E.unnest(n, cur.rounds.slice(0, k + 1));
  update(s => {
    const r = s.rounds[day] ||= { startedAt: new Date().toISOString(), fp };
    r.inputs = wire; r.scores = cur.scores.slice();
    if (end) { r.over = true; r.total = E.dayTotal(cur.scores, n); }
  });
  if (!end) {
    A.api(`/daily/${day}/start`, { inputs: wire }).then(() => update(s => { if (s.rounds[day]) s.rounds[day].posted = true; })).catch(e => {
      if (e.status === 409 && e.data?.reason === "elsewhere") { toast("This round is already under way on another phone. Carrying on from there.", 5000); update(s => { s.rounds[day].inputs = e.data.inputs; }); daily(); }
    });
    return;
  }
  sendPending().then(() => { if (cur?.day === day) below(); }).catch(() => { if (cur?.day === day) below(); });
}

// ---------------------------------------------------------------- under the hole

// the day's card: each place's three holes, par, you and Dale; a played hole opens on a tap once the round is over
function scorecard() {
  const { holes, scores, dales, k, kind } = cur, n = holes.length;
  if (n === 1) return "";
  const open = kind !== "counts" || scores.every(x => x !== null);
  const cell = (j, html) => open ? `<button type="button" data-act="hole" data-k="${j}" aria-pressed="${j === k}">${html}</button>` : `<span${j === k ? ' class="on"' : ""}>${html}</span>`;
  const groups = [];
  holes.forEach((h, j) => { if (!groups.length || groups.at(-1).env !== h.env.id) groups.push({ env: h.env.id, name: envName(h), js: [] }); groups.at(-1).js.push(j); });
  const sum = xs => xs.every(x => x !== null && x !== undefined) ? xs.reduce((t, x) => t + x, 0) : "";
  const row = (label, f) => `<tr><th scope="row">${label}</th>${holes.map((h, j) => `<td>${f(j)}</td>`).join("")}<td><b>${f("t")}</b></td></tr>`;
  const you = j => j === "t" ? sum(scores) : scores[j] === null || scores[j] === undefined ? "" : `<span class="mk ${markCls(scores[j] - holes[j].par)}"><b class="num">${shown(scores[j])}</b></span>`;
  return `<div class="dh-card"><table>
    <thead><tr><th></th>${groups.map(g => `<th colspan="${g.js.length}" scope="colgroup">${esc(g.name.replace(/^The (.)/, (m, c) => c.toUpperCase()))}</th>`).join("")}<th></th></tr>
    <tr><th scope="row">Hole</th>${holes.map((h, j) => `<td>${cell(j, j + 1)}</td>`).join("")}<td>Total</td></tr></thead>
    <tbody>${row("Par", j => j === "t" ? holes.reduce((t, h) => t + h.par, 0) : holes[j].par)}${row("You", you)}${kind === "past" || kind === "replay" ? "" : row("Dale", j => j === "t" ? (open ? sum(dales.map(d => d.score)) : "") : scores[j] !== null && scores[j] !== undefined ? shown(dales[j].score) : "")}</tbody></table></div>`;
}

function below() {
  const el = app.querySelector("[data-below]");
  if (!el || !cur || !cur.handle) return;
  const { day, holes, kind, dales } = cur, n = holes.length, s = store();
  const res = s.results[day], round = s.rounds[day], others = pastList(s), card = scorecard(), over = cur.scores.every(x => x !== null && x !== undefined) && cur.scores.length === n;
  if (kind === "past" || kind === "replay" || (kind === "counts" && !over)) {
    el.innerHTML = `${card ? panel("chart", kind === "counts" ? "Your card" : "Practice card", card) : ""}${kind === "counts" ? "" : `<p class="center quietlinks"><a href="#daily">Today's round</a></p>`}${others}`;
    return;
  }
  if (kind === "done" && !res && !cur.asked) {
    cur.asked = true;
    A.api(`/daily/${day}/result`).then(r => { update(t => { t.results[day] = r; }); if (cur?.day === day) below(); }).catch(() => {});
  }
  const par = holes.reduce((t, h) => t + h.par, 0), dale = dales.reduce((t, d) => t + d.score, 0);
  const mine = res ? res.score : E.dayTotal(cur.scores, n), word = x => n === 1 ? scoreWord(x, par) : toParWords(x, par);
  const vs = `<div class="dh-vs"><div><b class="you">${shown(mine, n)}</b><span>You · ${esc(word(mine))}</span></div><div><b>${shown(dale, n)}</b><span>Dale · ${esc(word(dale))}</span></div></div>`;
  const quote = `<p class="dh-quote">Dale: “${esc(daleSays(day, mine, dale, n === 1 && dales[0].shocker, n))}”</p>`;
  let place = "", dd = "", bars = "";
  if (res) {
    const better = res.median !== null ? res.median - res.score : null;
    place = `<p class="dh-place">${res.tied ? "Tied " : ""}${ordinal(res.place)} of ${res.of.toLocaleString("en")}${better ? ` · ${Math.abs(better)} ${better > 0 ? "better" : "worse"} than the field` : res.of > 1 ? " · level with the field" : ""}</p>`;
    const d = res.dh;
    dd = d.after === null ? `<p class="dh-dh">DD counts once the day closes ${esc(closesWords(d.closes))}</p>`
      : `<p class="dh-dh">DD ${d.before === null ? "" : `${esc(H.showDH(d.before))} → `}<b>${esc(H.showDH(d.after))}</b>${d.provisional ? ` · counts ${esc(closesWords(d.closes))}` : ""}</p>`;
    bars = histogram(res.counts, res.score, dale, par, n);
  } else if (round?.refused) place = `<p class="dh-place">${esc(round.refused)}</p>`;
  else if (round?.over && !round.sent) place = `<p class="dh-place">Kept on this phone; it goes to the server once there's a connection.</p>`;
  const these = n === 1 ? "this hole" : "today's holes";
  const liked = res ? (res.liked === null || res.liked === undefined
    ? `<div class="dh-like"><span>Like ${these}?</span><button class="btn small" data-act="like" data-v="1">Yes</button><button class="btn small" data-act="like" data-v="0">Not really</button></div>`
    : `<p class="dh-like done">${res.liked ? `You liked ${these}.` : "Noted: not one of your favourites."}</p>`) : "";
  const acts = `<div class="dh-acts">${res ? `<button class="btn small primary" data-act="share">Share</button><button class="btn small" data-act="field">${cur.field?.on ? "Back to the hole" : n > 1 ? `Field's shots, hole ${cur.k + 1}` : "Field's shots"}</button>` : ""}<button class="btn small" data-act="again">Play ${n > 1 ? "them" : "it"} again</button></div>`;
  el.innerHTML = `${panel("flag", day === cur.me?.today ? "Today" : dateWords(day), `${vs}${quote}${place}${dd}${bars}${card}${liked}${acts}`)}
    <div data-board></div>${others}`;
  if (res) board(day, n);
}

function histogram(counts, mine, dale, par, n) {
  const top = Math.max(1, ...counts.slice(1));
  let lo = counts.findIndex((c, i) => i > 0 && c > 0), hi = counts.length - 1;
  while (hi > 1 && !counts[hi]) hi--;
  lo = Math.max(1, Math.min(lo < 1 ? mine : lo, mine, dale)); hi = Math.max(hi, mine, dale);
  let html = "";
  for (let s = lo; s <= hi; s++) {
    const c = counts[s] || 0, tag = s === mine ? "You" : s === dale ? "Dale" : "";
    // a day's total colours like a hole's score a third the size over par, and only every fifth total is numbered
    const v = n === 1 ? scoreVar(s, par) : scoreVar(par + Math.round((s - par) / 3), par), label = n === 1 || tag || s % 5 === 0 ? shown(s, n) : "";
    html += `<div class="${s === mine ? "mine" : ""}"><small>${tag}</small><i style="height:${Math.max(2, c / top * 100)}%;background:var(${v})"></i><span>${label}</span></div>`;
  }
  return `<div class="dh-hist" aria-label="How everyone scored">${html}</div>`;
}

async function board(day, n) {
  const el = app.querySelector("[data-board]");
  if (!el) return;
  try {
    const b = await A.api(`/daily/${day}/board`);
    if (!cur || cur.day !== day || !el.isConnected) return;
    const rows = [...b.people.map(p => ({ ...p })), { name: "Dale", dale: true, score: b.dale.score, dh: b.dale.dh }].sort((x, y) => x.score - y.score);
    if (rows.length < 3) { el.innerHTML = ""; return; }   // you and Dale are already above
    el.innerHTML = panel("friend", "Friends and society", `<div class="rows">${rows.map(r => {
      const place = 1 + rows.filter(o => o.score < r.score).length, tied = rows.filter(o => o.score === r.score).length > 1;
      return `<div class="hrow dh-brow${r.you ? " me" : ""}"><span class="n">${tied ? "=" : ""}${place}</span><span class="t"><b>${esc(r.you ? "You" : r.name)}</b><span>${r.dh === null || r.dh === undefined ? "DD —" : `DD ${esc(H.showDH(r.dh))}`}</span></span><span class="v">${shown(r.score, n)}</span></div>`;
    }).join("")}</div>`);
  } catch (e) { el.innerHTML = ""; }
}

function pastList(s) {
  const me = s.me, days = (me?.days || []).filter(x => x.day !== cur?.day && x.day !== me.today).slice(0, 14);
  if (!days.length) return "";
  return panel("chart", "Past days", `<div class="rows">${days.map(x => { const n = x.holes || 1; return `<a class="hrow" href="#daily/${x.day}"><span class="t"><b>${esc(dateWords(x.day))}${x.par ? ` · Par ${x.par}` : ""}${n > 1 ? ` · ${n} holes` : ""}</b><span>${x.score !== null ? `You ${shown(x.score, n)}` : x.started ? `Started, not finished${n === 1 ? ": 10+" : ""}` : "Not played"}</span></span><span class="chev">›</span></a>`; }).join("")}</div>`);
}

async function onTap(ev) {
  const b = ev.target.closest("[data-act]");
  if (!b || !cur && b.dataset.act !== "update") return;
  const act = b.dataset.act;
  if (act === "update") {
    if (window.__updateWorker) { window.__updateWorker.postMessage("skipWaiting"); return; }
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update().catch(() => {});
    toast("Looking for a new version. The app reloads when it's ready.", 4000);
    return;
  }
  const { day, holes } = cur, n = holes.length, hole = holes[cur.k];
  if (act === "hole") { mountHole(+b.dataset.k); return; }
  if (act === "again") {
    cur.kind = day === cur.me?.today ? "replay" : "past"; cur.scores = [];
    mountHole(0);
    return;
  }
  if (act === "like") {
    const liked = b.dataset.v === "1";
    b.disabled = true;
    try { await A.api(`/daily/${day}/like`, { liked }); update(t => { if (t.results[day]) t.results[day].liked = liked; }); below(); }
    catch (e) { toast(e.message, 4000); b.disabled = false; }
    return;
  }
  if (act === "share") {
    const r = store().results[day]; if (!r) return;
    const par = holes.reduce((t, h) => t + h.par, 0), toPar = r.score - par, sign = toPar === 0 ? "level" : toPar > 0 ? `+${toPar}` : toPar;
    const word = n === 1 && r.score === H.TEN_PLUS ? "10+" : `${r.score} on a par ${par} (${sign})`;
    const card = n > 1 && r.holes ? `\n${[0, 3, 6].map(i => r.holes.slice(i, i + 3).map(x => shown(x)).join(" ")).join(" · ")}` : "";
    const text = `Dale's Daily · ${dateWords(day)}\n${word}${card}\nDale took ${shown(r.dale, n)} · ${r.tied ? "tied " : ""}${ordinal(r.place)} of ${r.of.toLocaleString("en")}`;
    if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
    navigator.clipboard?.writeText(text).then(() => toast("Copied"), () => toast(text, 6000));
    return;
  }
  if (act === "field") {
    if (cur.field?.on) { cur.field.on = false; cur.handle.setMode("play"); below(); return; }
    b.disabled = true;
    try {
      // the day's paths come once, a list of each hole's per player on a nine-hole day; the hole shown takes its own
      cur.paths ||= await A.api(`/daily/${day}/field`);
      if (!cur.field) {
        const f = cur.paths, k = cur.k, at = p => E.nest(n, p)[k];
        cur.field = { lines: f.lines.map(at).filter(p => p?.length).map(p => E.unpackPath(hole, p)), friends: f.friends.filter(x => at(x.path)?.length).map(x => ({ name: x.name, shots: E.unpackPath(hole, at(x.path)) })), n: f.n };
        cur.handle.showField(cur.field.lines, cur.field.friends);
      }
      cur.field.on = true; cur.handle.setMode("field"); below();
      app.querySelector(".dh-stage")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } catch (e) { toast(e.message, 4000); b.disabled = false; }
  }
}
