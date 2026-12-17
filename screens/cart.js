// Cart Racer in the Arcade: six courses of 18 generated holes (cart/courses.js), driven on a phone. Only the time
// counts. Every hole keeps its quickest time, and a course's time is its 18 quickest added up, so playing any hole
// again can lower it; there is no round. The bests are kept on this phone per account and on the account (the Worker
// keeps the lower of what it has and what a phone sends, so sending twice or late changes nothing).
import * as A from "../auth.js";
import { COURSES, HOLES, PLACE_NAME, card, courseKey, buildHole } from "../cart/courses.js";
import { blankBest, mergeBest } from "../cart/bests.js";
import { clock } from "../cart/sim.js";
import { page, esc, go, toast, app, ICONS, figRow } from "../ui.js";
import { loadThree } from "./daily.js";

const KEY = id => `hagolf-cart:${id}`;
const me = () => (A.signedIn() && A.account()?.id) || null;
const held = (id = me()) => {
  const blank = { bests: {}, unsent: [], tip: false };
  if (!id) return blank;
  try { return { ...blank, ...(JSON.parse(localStorage.getItem(KEY(id))) || {}) }; } catch (e) { return blank; }
};
const keep = (v, id = me()) => { if (id) try { localStorage.setItem(KEY(id), JSON.stringify(v)); } catch (e) { /* full */ } };
const bestOf = c => held().bests[courseKey(c)] || blankBest();
// a course's time: its holes' quickest added up, once every hole has one; and the first hole still without a time
const played = c => bestOf(c).holes.filter(Boolean);
const total = c => (played(c).length === HOLES ? played(c).reduce((t, x) => t + x[0], 0) : null);
const nextHole = c => Math.max(0, bestOf(c).holes.findIndex(x => !x));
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

// a hole played: its time stands if it is that hole's quickest (the shots ride along unseen; the Worker's row wants them)
function record(c, k, r) {
  const h = held(), key = courseKey(c), b = h.bests[key] || blankBest();
  h.bests[key] = mergeBest(b, { holes: b.holes.map((x, i) => (i === k ? [r.ms, r.strokes] : null)) });
  h.tip = true;
  if (!h.unsent.includes(key)) h.unsent.push(key);
  keep(h);
  send().catch(() => {});
}

/** The Arcade's Cart Racer tab: the courses, each with its time. */
export function cartTab(redraw) {
  refresh(redraw);
  return `${onPhone() ? "" : `<p class="muted">${PC}</p>`}<div class="rows">${COURSES.map(c => {
    const t = total(c), n = played(c).length;
    return figRow(`#arcade/cart/${c.id}`, c.name, t == null ? NONE : clock(t), "", [PLACE_NAME[c.place], n && t == null ? `${n} of ${HOLES} holes` : ""].filter(Boolean).join(" · "));
  }).join("")}</div>`;
}

const fig = (label, value, sub = "") => `<div><span>${label}</span><b>${value}</b><small>${sub || "&nbsp;"}</small></div>`;
function courseScreen(c) {
  const b = bestOf(c), holes = card(c), t = total(c), n = played(c).length;
  const redraw = () => { if (location.hash === `#arcade/cart/${c.id}`) courseScreen(c); };
  page(c.name, `<div class="dh-stats">${fig("Course time", t == null ? NONE : clock(t))}${fig("Holes", `${n} of ${HOLES}`)}</div>
    <a class="btn primary wide" href="#arcade/cart/${c.id}/${nextHole(c)}">Play hole ${nextHole(c) + 1}</a>
    <h2>${ICONS.scorecard || ""}Holes</h2><div class="rows">${holes.map((h, k) => figRow(`#arcade/cart/${c.id}/${k}`, `Hole ${k + 1}`, b.holes[k] ? clock(b.holes[k][0]) : NONE, "", `${h.len} m`)).join("")}</div>`,
    { back: "#arcade/cart", bell: false });
  refresh(redraw);
}

let playing = null;
const say = html => { const g = app.querySelector("[data-game]"); if (g) g.innerHTML = `<div class="dh-stage dh-wait"><p>${html}</p></div>`; };
async function holeScreen(c, which) {
  playing?.destroy();
  playing = null;
  const k = +which, here = location.hash, back = `#arcade/cart/${c.id}`;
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
    hole, label: `Hole ${k + 1}`, tag: c.name, tip: !held().tip, best: bestOf(c).holes[k],
    onOver: r => record(c, k, r),
    actions: [{ label: "Again", fn: again }, { label: last ? "The course" : `Hole ${k + 2}`, primary: true, fn: () => go(last ? back : `#arcade/cart/${c.id}/${k + 1}`) }],
  });
}

/** #arcade/cart/<course>: its time and holes; #arcade/cart/<course>/<hole>: a hole on screen. */
export function cartScreen(id, which) {
  const c = COURSES.find(x => x.id === id);
  if (!c) { toast("That course isn't here"); return go("#arcade/cart"); }
  return which === undefined ? courseScreen(c) : holeScreen(c, which);
}
