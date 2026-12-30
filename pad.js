// One player, one hole, everything about it in one block: the score on a − / + stepper that starts at the par
// of the hole, and every extra that card is keeping on the same stepper beside it. Nothing is asked in
// sequence and nothing is folded away, so a player is filled in at a glance and in one go.
//
// Both screens draw it: the scoring screen once per player, and the check screen for the hole being corrected,
// so a number goes into a card one way and is put right the same way.
import { hasFairway, STAT_START, waterOf } from "./model.js";
import { haptic } from "./native.js";

/** Nested rings for under par, nested squares for over, plain ink for par: `scoreGlyph` in draw.js, in CSS. */
export const markCls = d => d <= -2 ? "c2" : d === -1 ? "c1" : d === 0 ? "" : d === 1 ? "s1" : "s2";

/**
 * One score as the card would write it. `v` is null (nothing yet), 0 (picked up) or the strokes.
 * A pick-up has no relationship to par, so it takes no glyph -- a P, in the bronze the styleguide reserves for it.
 */
export function mark(v, par, extra = "") {
  if (v === null || v === undefined) return `<span class="mk empty ${extra}">–</span>`;
  if (v === 0) return `<span class="mk pk ${extra}"><b aria-label="picked up">X</b></span>`;   // as on a paper card; a P would read as par
  return `<span class="mk ${markCls(v - par)} ${extra}"><b class="num">${v}</b></span>`;
}

// ---------------------------------------------------------------- the score
/**
 * The stepper. The first tap on either side enters the par of the hole -- the score most holes are nearest to,
 * and the one already under the thumb -- and after that they move by one. Where a hole can be picked up, a tap on
 * the number slides that out from behind it, over the minus: a slip on the plus can never lose a score.
 */
export function scoreStepper(e, i, h, par, pickUp = false) {
  const v = e.scores[h], asks = pickUp && v !== 0;
  return `<div class="pscore">
    <button class="sbtn" data-act="dec" data-i="${i}" aria-label="One fewer">−</button>
    ${asks ? `<span class="pkslide"><button data-act="pickup" data-i="${i}">Pick up</button></span>` : ""}
    <button class="sval" data-act="${asks ? "pick-ask" : "par"}" data-i="${i}" ${asks ? `aria-expanded="false"` : ""} aria-label="${asks ? `${v === null ? "No score" : `${v} strokes`}, pick up` : v === null ? `Enter par, ${par}` : v === 0 ? "Picked up, score it again" : `${v} strokes`}">${mark(v, par)}</button>
    <button class="sbtn" data-act="inc" data-i="${i}" aria-label="One more">+</button>
  </div>`;
}

// what a pick-up replaced, by round, golfer and hole, so a slip gives the score back; only while the app is open
const REPLACED = new Map();
/**
 * The score a tap leaves on a hole, or undefined when it changes nothing: the first tap is par, one below 1 is a pick-up,
 * which goes no lower. Off a pick-up it is the score that was there before it, else par.
 */
export function stepped(act, v, par, key = "") {
  if (act === "pickup") {
    if (v === 0) return undefined;
    if (v === null) REPLACED.delete(key); else REPLACED.set(key, v);
    return 0;
  }
  if (act === "dec") return v === 0 ? undefined : v === null ? par : v - 1;
  if (v === 0) return REPLACED.get(key) ?? par;
  return v === null ? par : act === "inc" ? Math.min(30, v + 1) : undefined;
}

// ---------------------------------------------------------------- the extras, on the same stepper
// Everything a card can count rather than choose. Putts first: it is the one that carries greens in regulation,
// up and down and sand saves with it.
const COUNTS = [["putts", "Putts"], ["bunker", "Sand"], ["penaltyShots", "Pen"]];

// a penalty is added by saying where it went, in the tile's own place, as the fairway is; the count then wears a
// drop for the ones that went in the water
const DROP = `<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M6 1.2C4.4 3.6 1.6 6.6 1.6 9.1a4.4 4.4 0 0 0 8.8 0C10.4 6.6 7.6 3.6 6 1.2Z"/></svg>`;
const penAsk = i => `<div class="xst"><span class="xlab">Pen</span><div class="xrow2">
  <button class="xfwb" data-act="pen-add" data-v="water" data-i="${i}" aria-label="Penalty in the water">${DROP}Water</button>
  <button class="xfwb" data-act="pen-add" data-v="other" data-i="${i}" aria-label="Other penalty">Other</button></div></div>`;
const wetMark = (pen, water) => { const w = waterOf(pen, water) ?? 0; return w ? `<i class="xwet" aria-label="${w} in the water">${DROP}${w}</i>` : ""; };

// the fairway seen from the tee: hit in the middle, a miss on the side it went, long at the top
const ARROW = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10.5v-9M2.5 5 6 1.5 9.5 5"/></svg>`;
const TICK = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m1.8 6.6 2.8 2.8 5.6-6.6"/></svg>`;
const FW = { long: "Missed long", left: "Missed left", hit: "Fairway hit", right: "Missed right", short: "Missed short" };
const FW_WORD = { long: "Long", left: "Left", hit: "Fwy", right: "Right", short: "Short" };

/** The fairway as a small square saying what was chosen; a tap pops the pad out over the card, a tap beside it puts it away. */
function fairwayTile(set, i, open) {
  const cur = set ?? STAT_START.fairway, glyph = v => `<span class="fwg ${v}">${v === "hit" ? TICK : ARROW}</span>`;
  const btn = `<button class="xfwbtn ${set === null ? "soft" : ""}" data-act="fw-ask" data-i="${i}" aria-expanded="${open}" aria-label="${FW[cur] || "Fairway missed"}, change"><span class="xlab ${cur === "hit" ? "" : "miss"}">${FW_WORD[cur] || "Miss"}</span>${FW[cur] ? glyph(cur) : ""}</button>`;
  const pop = !open ? "" : `<div class="xscrim" data-act="fw-ask" data-i="${i}"></div><div class="xpop" data-at="${cur}" role="group" aria-label="Fairway"><div class="xin"><span class="xlab">Fairway</span><i class="xmark ${set === null ? "soft" : ""}"></i>
    ${Object.entries(FW).map(([v, label]) => `<button class="xfwb ${v}" data-act="st-fw" data-v="${v}" data-i="${i}" aria-label="${label}" aria-pressed="${set === v}">${glyph(v)}<small>${v === "hit" ? "Hit" : FW_WORD[v]}</small></button>`).join("")}</div></div>`;
  return `<div class="xfw">${btn}${pop}</div>`;
}
/** The open pad moved down by what would stand behind the header or off the top, when its row is scrolled up there. */
export function keepPadIn() {
  const pop = document.querySelector(".xpop:not(.shuts)");
  if (!pop) return;
  pop.style.removeProperty("--down");
  const over = (document.querySelector("header.top")?.getBoundingClientRect().bottom ?? 0) + 6 - pop.getBoundingClientRect().top;
  if (over > 0) pop.style.setProperty("--down", `${Math.ceil(over)}px`);
}
/**
 * Draws the card again after a tap on the fairway, and moves the pad: out of its button when it opens; on a pick the
 * marker goes to that side and the pad folds back. The card is already drawn by then, so nothing waits for the motion.
 */
export function movePad(tile, draw, pick = null) {
  const was = tile()?.querySelector(".xpop");
  draw();
  const now = tile();
  if (!now) return;
  const pop = now.querySelector(".xpop");
  if (pop) { keepPadIn(); pop.classList.add("opens"); return pop.querySelector(".xfwb.hit").focus({ preventScroll: true }); }
  now.querySelector(".xfwbtn").focus({ preventScroll: true });
  if (pick) haptic("LIGHT");
  if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  was.classList.replace("opens", "shuts") || was.classList.add("shuts");
  was.inert = true;
  now.append(was);
  if (pick) {
    now.classList.add("picked");
    void was.offsetWidth;   // the marker's old place has to be drawn once, or it would not travel
    was.dataset.at = pick;
    was.querySelector(".xmark").classList.remove("soft");
  }
  was.addEventListener("animationend", e => { if (e.target === was) was.remove(); });
}
globalThis.document?.addEventListener("keydown", e => { if (e.key === "Escape") { document.querySelector(".xscrim")?.click(); slidePick(document.querySelector(".pscore.out"), false); } });

// Pick up takes a tap only once it has slid out: a tap meant for the minus still reaches the minus
const ARMED_AFTER = 300;
function slidePick(bar, out) {
  bar?.classList.toggle("out", out);
  bar?.classList.remove("armed");
  if (out) setTimeout(() => bar?.classList.toggle("armed", bar.classList.contains("out")), ARMED_AFTER);
  bar?.querySelector(".sval").setAttribute("aria-expanded", out);
}
// The screen may draw the row again in between, so the slide is found again by its golfer and moves on what is there now.
let slidOut = null;
const barOf = i => [...document.querySelectorAll(".pscore .sval")].find(b => b.dataset.i === i)?.parentElement;
globalThis.document?.addEventListener("click", () => { slidOut = document.querySelector(".pscore.out .sval")?.dataset.i ?? null; }, true);
globalThis.document?.addEventListener("click", ev => {
  const i = ev.target.closest?.("[data-act=pick-ask]")?.dataset.i ?? null, was = slidOut === null ? null : barOf(slidOut);
  if (was) {
    // a row drawn anew starts closed: put it back out first, or it would vanish instead of sliding home
    if (!was.classList.contains("out")) { was.classList.add("still", "out"); void was.offsetWidth; was.classList.remove("still"); }
    slidePick(was, false);
  }
  if (i === null || i === slidOut) return;
  const bar = barOf(i);
  if (bar) { void bar.offsetWidth; slidePick(bar, true); }
});

/** One stroke gets the ball going, so a hole can never have as many putts as strokes. */
export const mostPutts = v => v ? Math.min(9, v - 1) : 9;

/** Every extra this card keeps, for one player, as tiles: three counts and the fairway, which a par 3 has none of. */
export function extrasRows(c, e, i, h, kinds, asking = false, fwOpen = false) {
  if (!e.trackStats) return "";
  const x = e.stats[h] || {};
  const on = COUNTS.filter(([k]) => kinds[k]);
  const fw = kinds.fairway && hasFairway(c.par[h]);
  if (!on.length && !fw) return "";
  // Putts open on the ordinary two and are nudged off it; sand and penalties open on nothing and read as
  // nothing, so a quiet hole stays quiet. Until the hole is scored the opening answer is drawn muted.
  const step = ([k, label]) => {
    if (k === "penaltyShots" && asking) return penAsk(i);
    const v = x[k] ?? null, shown = v === null ? STAT_START[k] : v;
    // the card's notation on the greens: a two-putt rings once, anything better rings twice, worse rings not
    const ring = k !== "putts" ? "" : shown === 2 ? " r1" : shown <= 1 ? " r2" : "";
    const none = k !== "putts" && shown === 0, full = k === "putts" && shown >= mostPutts(e.scores[h]);
    return `<div class="xst"><span class="xlab">${label}</span><div class="xrow">
      <button class="xb" data-act="x-dec" data-k="${k}" data-i="${i}" aria-label="${label}, one fewer">−</button>
      <b class="xv num ${none ? "none" : v === null ? "soft" : "on"}${ring}">${shown}${k === "penaltyShots" && v > 0 ? wetMark(v, x.water) : ""}</b>
      <button class="xb" data-act="x-inc" data-k="${k}" data-i="${i}" aria-label="${label}, one more"${full ? ` aria-disabled="true"` : ""}>+</button></div></div>`;
  };
  return `<div class="pxtra">
    ${on.map(step).join("")}
    ${fw ? fairwayTile(x.fairway ?? null, i, fwOpen) : ""}</div>`;
}
