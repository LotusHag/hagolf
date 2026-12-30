// A session at the range, logged on the phone as it happens: the day, where, the conditions, and each club either
// shot by shot or roughly, picked per club. Saved as it is typed. A session comes into being with its first figure
// and goes again if its last one is cleared, so none is ever left empty.
import * as S from "../store.js";
import { page, bind, esc, go, plural, formSheet, confirmSheet } from "../ui.js";
import { CONDITIONS, TEMPS, figureOf, median } from "../distances.js";
import * as A from "../auth.js";

const isTemp = k => TEMPS.some(t => t.key === k);
/** One temperature band at a time; the conditions tick freely. */
const toggleTick = (on, k) => on.includes(k) ? on.filter(x => x !== k) : [...on.filter(x => !(isTemp(k) && isTemp(x))), k];
export const condWords = keys => [...TEMPS, ...CONDITIONS].filter(c => (keys || []).includes(c.key)).map(c => c.label).join(", ");

/** A session's temperature, one band, then its conditions as ticks. */
function ticksRow(on) {
  const temps = `<div class="temps"><span class="muted small">Temperature °C</span><div class="filter">${TEMPS.map(x =>
    `<button type="button" data-act="tick" data-v="${x.key}" class="${on.includes(x.key) ? "on" : ""}" aria-pressed="${on.includes(x.key)}" aria-label="${esc(x.label)}">${esc(x.short)}</button>`).join("")}</div></div>`;
  return `${temps}<div class="chips-wrap ticks">${CONDITIONS.map(c => {
    const sel = on.includes(c.key);
    return `<button type="button" class="pchip${sel ? " on" : ""}" data-act="tick" data-v="${c.key}" aria-pressed="${sel}"><span>${esc(c.label)}</span></button>`;
  }).join("")}</div>`;
}

export const unitsSwitch = () => { const u = S.units(); return `<div class="filter seg2"><button data-act="units" data-v="m" class="${u === "m" ? "on" : ""}">Metres</button><button data-act="units" data-v="yd" class="${u === "yd" ? "on" : ""}">Yards</button></div>`; };

// ---------------------------------------------------------------- the logging screen
// what is on screen: the session's id once it exists, what was typed before then, which club is open and in which mode
let R = null;
/** The next #range/new starts a new session rather than going back to the last one. */
export const freshSession = () => { R = null; };

const MAX_M = 400;
// the server takes a club's shots as one list of at most 20,000 characters: this many stays well inside it
const MAX_SHOTS = 300;
const inRange = m => m !== null && Number.isFinite(m) && m >= 1 && m <= MAX_M;
const outOfRange = () => `Between 1 and ${S.lengthIn(MAX_M)} ${S.units()}.`;

export function rangeScreen(key = "new") {
  const arriving = !R || R.key !== key;
  if (arriving) {
    const s = key !== "new" ? S.rangeSession(key) : null;
    if (key !== "new" && !s) return go("#bag");
    R = { key, id: s ? s.session_id : null, date: S.today(), place: "", conds: [], open: null, mode: {} };
  }
  draw(!arriving);
}

// the session as stored, once it has a figure; null before that, and again once its last figure is cleared
const live = () => (R.id && S.rangeSession(R.id)) || null;
const session = () => live() || { date: R.date, place: R.place, conditions: R.conds };
const entry = clubId => live() ? S.rangeEntry(R.id, clubId) : null;
/** What is typed about the day goes onto the session, or is held until the session exists. */
function setDay(fields) {
  if (live()) S.saveSession({ ...session(), ...fields });
  else Object.assign(R, { date: fields.date ?? R.date, place: fields.place ?? R.place, conds: fields.conditions ?? R.conds });
}
// the bag now, and any club already in this session that has left it since
function clubs() {
  const now = S.bag(), ids = new Set(now.map(c => c.club_id));
  const gone = live() ? S.rangeEntries(R.id).map(e => S.clubById(e.club_id)).filter(c => c && !ids.has(c.club_id)) : [];
  return [...now, ...gone];
}
const modeOf = (c, e) => R.mode[c.club_id] || (e ? (e.shots ? "shots" : "rough") : S.lastMode(c.club_id));

const figText = e => {
  const f = e && figureOf(e);
  return !f ? "–" : `${S.lengthIn(f.carry)}${f.shots ? ` <small>${plural(f.shots.length, "shot")}</small>` : ""}`;
};
const shotsHtml = e => e && e.shots ? e.shots.map((s, i) => `<button type="button" class="pchip rshot num" data-act="shot" data-i="${i}"><span>${S.lengthIn(s[0])}${s[1] ? `<small> / ${S.lengthIn(s[1])}</small>` : ""}</span></button>`).join("")
  : `<span class="muted small">No shots yet</span>`;

function clubBlock(c, list) {
  const e = entry(c.club_id), open = R.open === c.club_id, mode = modeOf(c, e), u = S.units();
  const body = !open ? "" : `<div class="rbody">
    <div class="filter seg2 mini"><button type="button" data-act="mode" data-v="rough" class="${mode === "rough" ? "on" : ""}" aria-pressed="${mode === "rough"}">Roughly</button>
      <button type="button" data-act="mode" data-v="shots" class="${mode === "shots" ? "on" : ""}" aria-pressed="${mode === "shots"}">Every shot</button></div>
    ${mode === "shots" ? `<div class="chips-wrap rshots">${shotsHtml(e)}</div>
      <form class="rshotf" data-form="shot" novalidate><label>Carry (${u})<input name="carry" inputmode="numeric" autocomplete="off" enterkeyhint="done"></label>
        <label>Total <span class="muted">optional</span><input name="total" inputmode="numeric" autocomplete="off" enterkeyhint="done"></label>
        <button class="btn" data-keep>Add</button></form>`
    : `<form data-form="rough" novalidate><label>Carry today (${u})<input name="rough" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${e && e.rough_m ? S.lengthIn(e.rough_m) : ""}"></label></form>`}</div>`;
  return `<div class="rclub${open ? " open" : ""}" data-club="${esc(c.club_id)}">
    <button type="button" class="rhead" data-act="open" aria-expanded="${open}"><span class="name">${esc(S.clubLabel(c, list))}</span><span class="num rfig">${figText(e)}</span></button>${body}</div>`;
}

function draw(keepScroll = true) {
  const s = session(), list = clubs();
  page("Range session", `
    ${unitsSwitch()}
    <form class="two" id="rangehead" novalidate><label>Date<input name="date" type="date" value="${esc(s.date)}" max="${S.today()}"></label>
      <label>Place <span class="muted">optional</span><input name="place" value="${esc(s.place || "")}" maxlength="80" autocomplete="off"></label></form>
    <h2>Conditions</h2>${ticksRow(s.conditions)}
    <h2>Clubs</h2>
    ${list.length ? `<div class="rclubs">${list.map(c => clubBlock(c, list)).join("")}</div>` : `<p class="muted">Your bag is empty. Add your clubs first.</p>`}
    <button class="btn primary wide" data-act="done">Done</button>
    <button class="btn wide danger" data-act="drop" ${live() ? "" : "hidden"}>Delete this session</button>`,
    { back: "#bag", bell: false, keepScroll });
  const main = document.querySelector("main");
  // the Add button never takes the focus, so the number pad stays up from one shot to the next
  main.addEventListener("pointerdown", ev => { if (ev.target.closest("[data-keep]")) ev.preventDefault(); });
  main.addEventListener("submit", ev => { ev.preventDefault(); const f = ev.target; if (f.dataset.form === "shot") addShot(f); else f.querySelector("input")?.blur(); });
  main.addEventListener("input", ev => {
    const t = ev.target;
    if (t.name === "rough") return setRough(t);
    if (t.name === "carry" || t.name === "total") t.setCustomValidity("");
    // as typed, so leaving by the back gesture without leaving the field loses nothing
    if (t.name === "place") setDay({ place: t.value.trim() });
  });
  main.addEventListener("change", ev => {
    if (ev.target.name !== "date") return;
    const v = ev.target.value;
    if (!v || v > S.today()) { ev.target.value = session().date; return; }
    setDay({ date: v });
  });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act, block = b.closest("[data-club]"), clubId = block && block.dataset.club;
    if (act === "units") { setUnits(b.dataset.v); return draw(); }
    if (act === "tick") { setDay({ conditions: toggleTick(session().conditions, b.dataset.v) }); return draw(); }
    if (act === "open") { R.open = R.open === clubId ? null : clubId; draw(); return focusOpen(); }
    if (act === "mode") return switchMode(clubId, b.dataset.v);
    if (act === "shot") return editShot(clubId, +b.dataset.i);
    if (act === "done") return go("#bag");
    if (act === "drop" && live() && await confirmSheet("Delete this session?", "Its clubs' figures go with it.", { label: "Delete", danger: true })) {
      S.removeSession(R.id);
      R = null;
      return go("#bag");
    }
  });
}

/** Sets one club's figure in the session, making the session first if need be, and letting it go once nothing is left in it. */
function setFigure(clubId, fig) {
  if (!live() && !(fig.shots && fig.shots.length) && !fig.rough_m) return;
  if (!live()) R.id = S.saveSession({ session_id: R.id, ...session() }).session_id;
  S.setEntry(R.id, clubId, fig);
  if (!S.rangeEntries(R.id).length) {
    // gone, but what was typed about the day stays on screen for the next figure
    const s = live();
    Object.assign(R, { date: s.date, place: s.place, conds: s.conditions });
    S.removeSession(R.id);
  }
  const drop = document.querySelector("main [data-act=drop]");
  if (drop) drop.hidden = !live();
}

function refresh(clubId) {
  const block = document.querySelector(`main .rclub[data-club="${CSS.escape(clubId)}"]`);
  if (!block) return;
  const e = entry(clubId);
  block.querySelector(".rfig").innerHTML = figText(e);
  const shots = block.querySelector(".rshots");
  if (shots) shots.innerHTML = shotsHtml(e);
}

/** A typed distance in metres; undefined, with the field saying why, when it can't be one. */
function metres(input, { optional = false, atLeast = 0 } = {}) {
  const raw = input.value.trim(), m = raw === "" ? null : S.lengthOut(raw);
  const why = raw === "" ? (optional ? "" : "Type how far it carried.") : !inRange(m) ? outOfRange() : m < atLeast ? "The total can't be shorter than the carry." : "";
  input.setCustomValidity(why);
  if (why) { input.reportValidity(); return undefined; }
  return m;
}

function addShot(f) {
  const clubId = f.closest("[data-club]").dataset.club, e = entry(clubId), had = (e && e.shots) || [];
  if (had.length >= MAX_SHOTS) { f.carry.setCustomValidity(`${MAX_SHOTS} shots is the most one club takes in a session.`); f.carry.reportValidity(); return; }
  const carry = metres(f.carry);
  if (carry === undefined) return;
  const total = metres(f.total, { optional: true, atLeast: carry });
  if (total === undefined) return;
  setFigure(clubId, { shots: [...had, [carry, total]] });
  f.carry.value = f.total.value = "";
  f.carry.focus();
  refresh(clubId);
}

/** The open club's first field, keeping what is in it. */
function focusOpen() {
  const i = document.querySelector("main .rclub.open input");
  if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}

// saved as each digit lands, without redrawing, so the number pad stays up
function setRough(input) {
  const clubId = input.closest("[data-club]").dataset.club, raw = input.value.trim(), m = raw === "" ? null : S.lengthOut(raw);
  input.setCustomValidity(raw === "" || inRange(m) ? "" : outOfRange());
  if (raw !== "" && !inRange(m)) return;
  setFigure(clubId, raw === "" ? {} : { rough_m: m });
  refresh(clubId);
}

async function switchMode(clubId, mode) {
  const e = entry(clubId);
  if (mode === "rough" && e && e.shots) {
    const m = median(e.shots.map(s => s[0]));
    if (!await confirmSheet(`Keep it as roughly ${S.lengthIn(m)} ${S.units()}?`, `The ${plural(e.shots.length, "shot")} go.`, { label: "Keep it roughly" })) return;
    setFigure(clubId, { rough_m: m });
  } else if (mode === "shots" && e && e.rough_m) setFigure(clubId, {});
  R.mode[clubId] = mode;
  draw();
  focusOpen();
}

async function editShot(clubId, i) {
  const e = entry(clubId), s = e && e.shots && e.shots[i], u = S.units();
  if (!s) return;
  let carry, total;
  const [v] = await formSheet({ title: `Shot ${i + 1}`,
    body: `<div class="two"><label>Carry (${u})<input name="carry" inputmode="numeric" value="${S.lengthIn(s[0])}"></label>
      <label>Total <span class="muted">optional</span><input name="total" inputmode="numeric" value="${s[1] ? S.lengthIn(s[1]) : ""}"></label></div>`,
    actions: [{ label: "Save", value: "ok", kind: "primary" }, { label: "Drop this shot", value: "drop", kind: "danger" }, { label: "Cancel", value: "no" }],
    check: v => {
      if (v !== "ok") return null;
      const f = document.querySelector("#formsheet");
      carry = metres(f.carry);
      total = carry === undefined ? undefined : metres(f.total, { optional: true, atLeast: carry });
      return carry === undefined || total === undefined ? "Check the distances." : null;
    } });
  // read again: a sync may have changed the list while the sheet was open
  const now = entry(clubId);
  if ((v !== "ok" && v !== "drop") || !now || !now.shots || !now.shots[i]) return draw();
  const shots = now.shots.slice();
  if (v === "drop") shots.splice(i, 1); else shots[i] = [carry, total];
  setFigure(clubId, { shots });
  draw();
}

/** Metres or yards, for the bag and every hole's length; kept on the account so another phone follows. */
export function setUnits(v) {
  S.setSetting("units", v);
  if (A.signedIn()) A.update({ units: v }).catch(() => {});
}
