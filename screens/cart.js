// Cart Racer in the Arcade: six courses of 18 generated holes (cart/courses.js), driven on a phone. A hole's time and
// shots count as that hole's bests however it is played; a round is the 18 in order, a hole at a time, and its time and
// score are the course's. The bests are kept on this phone per account and on the account (the Worker keeps the lower of
// what it has and what a phone sends, so sending twice or late changes nothing); a round under way stays on the phone.
import * as A from "../auth.js";
import { COURSES, HOLES, PLACE_NAME, card, courseKey, buildHole } from "../cart/courses.js";
import { blankBest, mergeBest } from "../cart/bests.js";
import { clock } from "../cart/sim.js";
import { page, bind, esc, go, toast, app, ICONS, figRow, confirmSheet } from "../ui.js";
import { loadThree } from "./daily.js";

const KEY = id => `hagolf-cart:${id}`;
const me = () => (A.signedIn() && A.account()?.id) || null;
const held = (id = me()) => {
  const blank = { bests: {}, runs: {}, unsent: [], tip: false };
  if (!id) return blank;
  try { return { ...blank, ...(JSON.parse(localStorage.getItem(KEY(id))) || {}) }; } catch (e) { return blank; }
};
const keep = (v, id = me()) => { if (id) try { localStorage.setItem(KEY(id), JSON.stringify(v)); } catch (e) { /* full */ } };
const bestOf = c => held().bests[courseKey(c)] || blankBest();
const runOf = c => held().runs[courseKey(c)] || [];
const sum = (list, i) => list.reduce((t, x) => t + x[i], 0);
const toPar = d => (d === 0 ? "E" : d > 0 ? `+${d}` : `−${-d}`);
const coursePar = c => card(c).reduce((t, h) => t + h.par, 0);
// thumbs only: a phone or a tablet, never a mouse
const onPhone = () => (navigator.maxTouchPoints > 0 || "ontouchstart" in window) && matchMedia("(pointer: coarse)").matches;
const PC = "Cart Racer is steered by thumb, so it runs on a phone. Open Hagolf on yours to play.";
// a figure not set yet: a dash in grey
const NONE = `<span class="cr-none">–</span>`;

// what this phone has that the Worker has not taken yet goes up; what the Worker has comes down
async function send() {
  const who = me();
  for (const key of [...held().unsent]) {
    const r = await A.api("/arcade/cart", { course: key, ...held().bests[key] });
    if (me() !== who) return;
    const h = held();
    h.bests[key] = mergeBest(h.bests[key], r); h.unsent = h.unsent.filter(k => k !== key);
    keep(h);
  }
}
let askedAt = 0, askedBy = null;
async function refresh(redraw) {
  const who = me();
  if (!who || (askedBy === who && Date.now() - askedAt < 30_000)) return;
  askedAt = Date.now(); askedBy = who;
  try {
    await send();
    const r = await A.api("/arcade/cart"), h = held(), was = JSON.stringify(h.bests);
    if (me() !== who) return;
    for (const [key, b] of Object.entries(r.bests)) h.bests[key] = mergeBest(h.bests[key], b);
    keep(h);
    if (JSON.stringify(h.bests) !== was) redraw();
  } catch (e) { /* offline: the phone's copy stands */ }
}

// a hole played: its bests, and the round's when it was the round's next hole
function record(c, k, r, round) {
  const h = held(), key = courseKey(c), b = h.bests[key] || blankBest();
  h.bests[key] = mergeBest(b, { holes: b.holes.map((x, i) => (i === k ? [r.ms, r.strokes] : null)) });
  if (round) {
    const run = [...(h.runs[key] || []), [r.ms, r.strokes]];
    if (run.length < HOLES) h.runs[key] = run;
    else { delete h.runs[key]; h.bests[key] = mergeBest(h.bests[key], { time: sum(run, 0), score: sum(run, 1) }); }
  }
  h.tip = true;
  if (!h.unsent.includes(key)) h.unsent.push(key);
  keep(h);
  send().catch(() => {});
}

/** The Arcade's Cart Racer tab: the courses, each with its best round. */
export function cartTab(redraw) {
  refresh(redraw);
  return `${onPhone() ? "" : `<p class="muted">${PC}</p>`}<div class="rows">${COURSES.map(c => {
    const b = bestOf(c), n = runOf(c).length;
    return figRow(`#arcade/cart/${c.id}`, c.name, b.time == null ? NONE : clock(b.time), "", [PLACE_NAME[c.place], n ? `hole ${n + 1} next` : b.score == null ? "" : `best ${toPar(b.score - coursePar(c))}`].filter(Boolean).join(" · "));
  }).join("")}</div>`;
}

const fig = (label, value, sub = "", cls = "") => `<div class="${cls}"><span>${label}</span><b>${value}</b><small>${sub || "&nbsp;"}</small></div>`;
function courseScreen(c) {
  const b = bestOf(c), run = runOf(c), holes = card(c), par = coursePar(c), played = b.holes.filter(Boolean), all = played.length === HOLES;
  const redraw = () => { if (location.hash === `#arcade/cart/${c.id}`) courseScreen(c); };
  page(c.name, `<div class="dh-stats">${fig("Best time", b.time == null ? NONE : clock(b.time), "", b.time == null ? "" : "you")}${fig("Best score", b.score == null ? NONE : toPar(b.score - par), b.score == null ? "" : `${b.score} shots`)}${fig("Hole bests", all ? clock(sum(played, 0)) : NONE, all ? "" : `${played.length} of ${HOLES}`)}${fig("Par", par)}</div>
    <a class="btn primary wide" href="#arcade/cart/${c.id}/round">${run.length ? `Play hole ${run.length + 1}` : "Play a round"}</a>
    ${run.length ? `<p class="muted center">${esc(`Round under way · ${clock(sum(run, 0))} · ${toPar(sum(run, 1) - holes.slice(0, run.length).reduce((t, h) => t + h.par, 0))} after ${run.length}`)}</p><div class="btnrow"><button class="btn small" data-act="over">Start the round again</button></div>` : ""}
    <h2>${ICONS.scorecard || ""}Holes</h2><div class="rows">${holes.map((h, k) => figRow(`#arcade/cart/${c.id}/${k}`, `Hole ${k + 1}`, b.holes[k] ? clock(b.holes[k][0]) : NONE, "", `Par ${h.par} · ${h.len} m${b.holes[k] ? ` · best ${b.holes[k][1]}` : ""}`)).join("")}</div>`,
    { back: "#arcade/cart", bell: false });
  bind(async ev => {
    if (ev.target.closest("[data-act]")?.dataset.act !== "over") return;
    if (!await confirmSheet("Start the round again?", "The holes played so far in this round are let go. Each hole's own best stays.", { label: "Start again", danger: true })) return;
    const h = held(); delete h.runs[courseKey(c)]; keep(h); redraw();
  });
  refresh(redraw);
}

let playing = null;
const say = html => { const g = app.querySelector("[data-game]"); if (g) g.innerHTML = `<div class="dh-stage dh-wait"><p>${html}</p></div>`; };
// a hole on screen: `which` is "round" for the round's next hole, or a hole's number from 0 to play that hole alone
async function holeScreen(c, which) {
  playing?.destroy();
  playing = null;
  const round = which === "round", k = round ? runOf(c).length : +which, here = location.hash, back = `#arcade/cart/${c.id}`;
  if (!Number.isInteger(k) || k < 0 || k >= HOLES) return go(back);
  page("Cart Racer", `<div class="dh dh-full"><a class="dh-close" href="${back}" aria-label="Back to ${esc(c.name)}">${ICONS.x}</a><div data-game><div class="dh-stage dh-wait"><p>Laying the hole…</p></div></div></div>`, { bare: true });
  if (!onPhone()) return say(PC);
  let G;
  try { await loadThree(); G = await import("../cart/game.js"); } catch (e) { return say(esc(e.message)); }
  const root = app.querySelector("[data-game]");
  if (!root || location.hash !== here) return;
  if (!G.canDraw()) return say("This phone can't draw 3D (WebGL is off), so Cart Racer can't be played here.");
  const hole = buildHole(c, k), last = k === HOLES - 1, again = () => holeScreen(c, which);
  playing = G.mountCart(root, {
    hole, label: `Hole ${k + 1} · Par ${hole.par}`, tag: c.name, tip: !held().tip, best: bestOf(c).holes[k],
    onOver: r => record(c, k, r, round),
    actions: round ? [{ label: last ? "The card" : `Hole ${k + 2}`, primary: true, fn: last ? () => go(back) : again }]
      : [{ label: "Again", fn: again }, { label: last ? "The course" : `Hole ${k + 2}`, primary: true, fn: () => go(last ? back : `#arcade/cart/${c.id}/${k + 1}`) }],
  });
}

/** #arcade/cart/<course>: its bests and holes; #arcade/cart/<course>/round and /<hole>: a hole on screen. */
export function cartScreen(id, which) {
  const c = COURSES.find(x => x.id === id);
  if (!c) { toast("That course isn't here"); return go("#arcade/cart"); }
  return which === undefined ? courseScreen(c) : holeScreen(c, which);
}
