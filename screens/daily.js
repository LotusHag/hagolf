// Dale's Hole: today's hole, played once for real, then the result, the board and the field's shots; past days and the
// practice hole to play again. A day's hole is built from keys the Worker hands out only once that day has come, so
// this screen asks for them; a round is sent shot by shot and replayed there, and kept on the phone until it is.
import * as A from "../auth.js";
import * as E from "../daily/engine.js";
import * as B from "../daily/bot.js";
import * as H from "../daily/handicap.js";
import { dateWords, scoreWord } from "../daily/words.js";
import { page, bind, esc, go, toast, panel, ordinal, redraw, app } from "../ui.js";

// ---------------------------------------------------------------- what the phone keeps, per account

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

// ---------------------------------------------------------------- talking to the Worker

let asking = null, askedAt = 0;
/** The player's day as the Worker sees it: today, its keys, the streak and the last 60 days. */
async function fetchMe() {
  const me = await A.api("/daily/me");
  update(s => { s.me = { ...me, at: Date.now() }; s.holes[me.today] = { keys: me.keys, fp: me.fp }; });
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

// the keys of a day: kept, so a hole fetched today still plays with no connection; asked again when `ask` (a past
// day, whose round may have been played on another phone)
async function holeFor(day, s, ask = false) {
  if (!s.holes[day] || ask) {
    try {
      const h = await A.api(`/daily/${day}/hole`);
      update(t => { t.holes[day] = { keys: h.keys, fp: h.fp, mine: h.mine }; });
      s = store();
    } catch (e) { if (e.status || !s.holes[day]) throw e; }
  }
  const kept = s.holes[day], hole = E.buildHole(day, kept.keys);
  return { hole, kept, stale: hole.fp !== kept.fp };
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
};
function daleSays(day, mine, dale, shocker) {
  const key = mine === 1 ? "ace" : mine === H.TEN_PLUS ? "ten" : shocker && dale > mine ? "shocker" : mine < dale ? "win" : mine > dale ? "lose" : "halve";
  const pool = [...LINES[key], ...(key === "win" || key === "lose" ? LINES.woods : [])];
  return pool[E.hash32(day, key.length) % pool.length];
}
const shown = s => s === H.TEN_PLUS ? "10+" : String(s);
const scoreVar = (s, par) => s === H.TEN_PLUS ? "--line2" : s - par <= -2 ? "--sc-eagle" : s - par === -1 ? "--sc-birdie" : s - par === 0 ? "--sc-par" : s - par === 1 ? "--sc-bogey" : s - par === 2 ? "--sc-double" : "--sc-triple";
// when the day's numbers become final, in the phone's own clock
function closesWords(ms) {
  const t = new Date(ms), today = new Date(), days = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  const time = t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return days <= 0 ? `at ${time}` : days === 1 ? `at ${time} tomorrow` : `on ${dateWords(Math.floor(ms / 864e5))}`;
}

// ---------------------------------------------------------------- the Play row

/** Dale's Hole on Play: today's date, and either how to start or how it went. Read from what the phone kept. */
export function dailyRow() {
  if (!A.signedIn()) return "";
  refreshSoon();
  const s = store(), me = s.me, fresh = me && me.date === localIso();
  let title = "Today's hole", line = "Open to fetch today's hole";
  if (fresh) {
    const day = me.today, par = me.days.find(x => x.day === day)?.par, res = s.results[day], round = s.rounds[day];
    title = `${dateWords(day)}${par ? ` · Par ${par}` : ""}`;
    const dh = me.dh !== null && me.dh !== undefined ? `DH ${H.showDH(me.dh)}` : "";
    if (res) line = [`You ${shown(res.score)}`, `Dale ${shown(res.dale)}`, `${res.tied ? "tied " : ""}${ordinal(res.place)} of ${res.of.toLocaleString("en")}`].join(" · ");
    else if (round?.over) line = `You ${shown(E.scoreOf(round.end))} · waiting to send`;
    else if (round?.inputs?.length || me.mine?.started) line = `Under way · ${round?.inputs?.length || me.mine?.inputs?.length || 0} shot${(round?.inputs?.length || me.mine?.inputs?.length) === 1 ? "" : "s"} played`;
    else line = ["Not played yet", me.streak ? `${me.streak}-day streak` : "", dh].filter(Boolean).join(" · ");
  }
  return panel("flag", "Dale's Hole", `<div class="rows"><a class="hrow" href="#daily"><span class="t"><b>${esc(title)}</b><span>${esc(line)}</span></span><span class="chev">›</span></a></div>`);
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
const loadGame = async () => { await loadThree(); return import("../daily/game.js"); };

let cur = null;   // the hole on screen: { day, hole, handle, kind }

function shell(title, sub, below = "") {
  page(title, `<div class="dh" data-game><div class="dh-stage dh-wait"><p>Fetching the hole…</p></div></div><div data-below>${below}</div>`, { back: "#home", sub, bell: false });
  bind(onTap);
}
const say = (html, below = "") => {
  const g = app.querySelector("[data-game]");
  if (g) g.innerHTML = `<div class="dh-stage dh-wait"><p>${html}</p></div>`;
  const b = app.querySelector("[data-below]");
  if (b) b.innerHTML = below;
};

/** #daily (today), #daily/<day> (a past day, practice), #daily/practice. */
export async function daily(arg) {
  cur?.handle?.destroy();
  cur = null;
  const s = store();
  if (arg === "practice") return practice();
  if (!arg && !s.learnt) return go("#daily/practice");
  if (arg && +arg) return pastDay(+arg);
  return today();
}

async function practice() {
  shell("Practice hole", "Learn the controls; it never counts");
  update(s => { s.learnt = true; });
  try {
    const G = await loadGame(), root = app.querySelector("[data-game]");
    if (!root) return;
    cur = { day: 0, kind: "learn", hole: E.practiceHole() };
    cur.handle = G.mountGame(root, { hole: cur.hole, dale: null, tag: "Practice hole · learn the controls", onNext: () => go("#daily") });
    app.querySelector("[data-below]").innerHTML = `<p class="center quietlinks"><a href="#daily">Skip to today's hole</a></p>`;
  } catch (e) { say(esc(e.message)); }
}

async function today() {
  let s = store(), me = s.me && s.me.date === localIso() ? s.me : null;
  shell("Dale's Hole", me ? dateWords(me.today) : "Today");
  try { await sendPending(); me = await fetchMe(); }
  catch (e) {
    if (e.status) return say(esc(e.message));
    if (!me) return say("Dale's Hole needs a connection once a day to fetch the day's hole.", `<p class="center quietlinks"><a href="#daily/practice">Play the practice hole</a></p>`);
  }
  if (!app.querySelector("[data-game]") || location.hash !== "#daily") return;
  const sub = app.querySelector(".top .sub");
  if (sub) sub.textContent = dateWords(me.today);
  s = store();
  const day = me.today;
  let made;
  try { made = await holeFor(day, s); } catch (e) { return say(esc(e.message)); }
  if (made.stale) return stale();
  const round = s.rounds[day] || {}, server = me.mine || {};
  // the longest of what this phone and the server hold is the round so far
  const inputs = (server.inputs?.length || 0) > (round.inputs?.length || 0) ? server.inputs : round.inputs || [];
  const finished = !!(server.finished || round.over);
  await mount(made.hole, finished ? "done" : "counts", inputs, me);
}

async function pastDay(day) {
  shell(dateWords(day), "A past day: practice, it doesn't count");
  let made;
  try { made = await holeFor(day, store(), true); } catch (e) { return say(esc(e.message), `<p class="center quietlinks"><a href="#daily">Today's hole</a></p>`); }
  if (made.stale) return stale();
  const s = store(), played = s.rounds[day]?.inputs?.length ? s.rounds[day].inputs : made.kept.mine?.finished ? made.kept.mine.inputs : null;
  await mount(made.hole, played ? "done" : "past", played || [], s.me);
}

function stale() {
  say("This app has an older set of holes than the server. Update it to play.", `<p class="center"><button class="btn primary" data-act="update">Update the app</button></p>`);
}

const TAG = { counts: "Today · this round counts", replay: "Today again · practice, it doesn't count", past: "A past day · practice, it doesn't count" };

async function mount(hole, kind, inputs, me) {
  let G;
  try { G = await loadGame(); } catch (e) { return say(esc(e.message)); }
  const root = app.querySelector("[data-game]");
  if (!root) return;
  if (!G.canDraw()) return say("This phone can't draw 3D (WebGL is off), so Dale's Hole can't be played here.");
  const day = hole.day, dale = B.daleRound(hole), s = store();
  cur = { day, hole, kind, dale, me, field: null };
  cur.handle = G.mountGame(root, {
    hole, dale, inputs, tag: TAG[kind] || TAG.replay, tips: s.tips,
    onTip: k => update(t => { t.tips[k] = 1; }),
    onShot: kind === "counts" ? (ins, st) => shot(day, hole, ins, st) : null,
    onOver: () => { below(); if (kind === "counts") app.querySelector("[data-below] .panel")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); },
  });
  below();
}

// every stroke of the round that counts: kept on the phone, then sent; the last one sends the round
function shot(day, hole, inputs, st) {
  update(s => {
    const r = s.rounds[day] ||= { startedAt: new Date().toISOString(), fp: hole.fp };
    r.inputs = inputs;
    if (st.over) { r.over = true; r.end = { holed: st.holed, strokes: st.strokes }; }
  });
  if (!st.over) {
    A.api(`/daily/${day}/start`, { inputs }).catch(e => {
      if (e.status === 409 && e.data?.reason === "elsewhere") { toast("This round is already under way on another phone. Carrying on from there.", 5000); update(s => { s.rounds[day].inputs = e.data.inputs; }); daily(); }
    });
    return;
  }
  sendPending().then(() => { if (cur?.day === day) below(); }).catch(() => { if (cur?.day === day) below(); });
}

// ---------------------------------------------------------------- under the hole

function below() {
  const el = app.querySelector("[data-below]");
  if (!el || !cur) return;
  const { day, hole, kind, dale } = cur, st = cur.handle.state, s = store();
  const res = s.results[day], round = s.rounds[day], others = pastList(s);
  if (kind === "past" || kind === "replay" || (kind === "counts" && !st.over)) {
    el.innerHTML = `${kind === "counts" ? "" : `<p class="center quietlinks"><a href="#daily">Today's hole</a></p>`}${others}`;
    return;
  }
  if (kind === "done" && !res && !cur.asked) {
    cur.asked = true;
    A.api(`/daily/${day}/result`).then(r => { update(t => { t.results[day] = r; }); if (cur?.day === day) below(); }).catch(() => {});
  }
  const mine = res ? res.score : E.scoreOf(st), par = hole.par;
  const vs = `<div class="dh-vs"><div><b class="you">${shown(mine)}</b><span>You · ${esc(scoreWord(mine, par))}</span></div><div><b>${shown(dale.score)}</b><span>Dale · ${esc(scoreWord(dale.score, par))}</span></div></div>`;
  const quote = `<p class="dh-quote">Dale: “${esc(daleSays(day, mine, dale.score, dale.shocker))}”</p>`;
  let place = "", dh = "", bars = "";
  if (res) {
    const better = res.median !== null ? res.median - res.score : null;
    place = `<p class="dh-place">${res.tied ? "Tied " : ""}${ordinal(res.place)} of ${res.of.toLocaleString("en")}${better ? ` · ${Math.abs(better)} ${better > 0 ? "better" : "worse"} than the field` : res.of > 1 ? " · level with the field" : ""}</p>`;
    const d = res.dh;
    dh = d.after === null ? `<p class="dh-dh">DH counts once the day closes ${esc(closesWords(d.closes))}</p>`
      : `<p class="dh-dh">DH ${d.before === null ? "" : `${esc(H.showDH(d.before))} → `}<b>${esc(H.showDH(d.after))}</b>${d.provisional ? ` · counts ${esc(closesWords(d.closes))}` : ""}</p>`;
    bars = histogram(res.counts, res.score, dale.score, par);
  } else if (round?.refused) place = `<p class="dh-place">${esc(round.refused)}</p>`;
  else if (round?.over && !round.sent) place = `<p class="dh-place">Kept on this phone; it goes to the server once there's a connection.</p>`;
  const liked = res ? (res.liked === null || res.liked === undefined
    ? `<div class="dh-like"><span>Like this hole?</span><button class="btn small" data-act="like" data-v="1">Yes</button><button class="btn small" data-act="like" data-v="0">Not really</button></div>`
    : `<p class="dh-like done">${res.liked ? "You liked this hole." : "Noted: not one of your favourites."}</p>`) : "";
  const acts = `<div class="dh-acts">${res ? `<button class="btn small primary" data-act="share">Share</button><button class="btn small" data-act="field">${cur.field?.on ? "Back to the hole" : "Field's shots"}</button>` : ""}<button class="btn small" data-act="again">Play it again</button></div>`;
  el.innerHTML = `${panel("flag", day === cur.me?.today ? "Today" : dateWords(day), `${vs}${quote}${place}${dh}${bars}${liked}${acts}`)}
    <div data-board></div>${others}`;
  if (res) board(day);
}

function histogram(counts, mine, dale, par) {
  const top = Math.max(1, ...counts.slice(1));
  let lo = counts.findIndex((n, i) => i > 0 && n > 0), hi = counts.length - 1;
  while (hi > 1 && !counts[hi]) hi--;
  lo = Math.max(1, Math.min(lo < 1 ? mine : lo, mine, dale)); hi = Math.max(hi, mine, dale);
  let html = "";
  for (let s = lo; s <= hi; s++) {
    const n = counts[s] || 0, tag = s === mine ? "You" : s === dale ? "Dale" : "";
    html += `<div class="${s === mine ? "mine" : ""}"><small>${tag}</small><i style="height:${Math.max(2, n / top * 100)}%;background:var(${scoreVar(s, par)})"></i><span>${shown(s)}</span></div>`;
  }
  return `<div class="dh-hist" aria-label="How everyone scored">${html}</div>`;
}

async function board(day) {
  const el = app.querySelector("[data-board]");
  if (!el) return;
  try {
    const b = await A.api(`/daily/${day}/board`);
    if (!cur || cur.day !== day || !el.isConnected) return;
    const rows = [...b.people.map(p => ({ ...p })), { name: "Dale", dale: true, score: b.dale.score, dh: b.dale.dh }].sort((x, y) => x.score - y.score);
    if (rows.length < 3) { el.innerHTML = ""; return; }   // you and Dale are already above
    el.innerHTML = panel("friend", "Friends and society", `<div class="rows">${rows.map(r => {
      const place = 1 + rows.filter(o => o.score < r.score).length, tied = rows.filter(o => o.score === r.score).length > 1;
      return `<div class="hrow dh-brow${r.you ? " me" : ""}"><span class="n">${tied ? "=" : ""}${place}</span><span class="t"><b>${esc(r.you ? "You" : r.name)}</b><span>${r.dh === null || r.dh === undefined ? "DH —" : `DH ${esc(H.showDH(r.dh))}`}</span></span><span class="v">${shown(r.score)}</span></div>`;
    }).join("")}</div>`);
  } catch (e) { el.innerHTML = ""; }
}

function pastList(s) {
  const me = s.me, days = (me?.days || []).filter(x => x.day !== cur?.day && x.day !== me.today).slice(0, 14);
  if (!days.length) return "";
  return panel("chart", "Past days", `<div class="rows">${days.map(x => `<a class="hrow" href="#daily/${x.day}"><span class="t"><b>${esc(dateWords(x.day))}${x.par ? ` · Par ${x.par}` : ""}</b><span>${x.score !== null ? `You ${shown(x.score)}` : x.started ? "Started, not finished: 10+" : "Not played"}</span></span><span class="chev">›</span></a>`).join("")}</div>
    <p class="center quietlinks"><a href="#daily/practice">Practice hole</a></p>`);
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
  const { day, hole } = cur;
  if (act === "again") {
    cur.handle.destroy();
    const G = await loadGame(), root = app.querySelector("[data-game]");
    const isToday = day === cur.me?.today;
    cur.kind = isToday ? "replay" : "past"; cur.field = null;
    cur.handle = G.mountGame(root, { hole, dale: cur.dale, tag: TAG[cur.kind], tips: store().tips, onTip: k => update(t => { t.tips[k] = 1; }), onOver: () => below() });
    below();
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
    const toPar = r.score - hole.par, word = r.score === H.TEN_PLUS ? "10+" : `${r.score} on a par ${hole.par} (${toPar === 0 ? "level" : toPar > 0 ? `+${toPar}` : toPar})`;
    const text = `Dale's Hole · ${dateWords(day)}\n${word}\nDale took ${shown(r.dale)} · ${r.tied ? "tied " : ""}${ordinal(r.place)} of ${r.of.toLocaleString("en")}`;
    if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
    navigator.clipboard?.writeText(text).then(() => toast("Copied"), () => toast(text, 6000));
    return;
  }
  if (act === "field") {
    if (cur.field?.on) { cur.field.on = false; cur.handle.setMode("play"); below(); return; }
    b.disabled = true;
    try {
      if (!cur.field) {
        const f = await A.api(`/daily/${day}/field`);
        cur.field = { lines: f.lines.map(p => E.unpackPath(hole, p)), friends: f.friends.map(x => ({ name: x.name, shots: E.unpackPath(hole, x.path) })), n: f.n };
        cur.handle.showField(cur.field.lines, cur.field.friends);
      }
      cur.field.on = true; cur.handle.setMode("field"); below();
    } catch (e) { toast(e.message, 4000); b.disabled = false; }
  }
}
