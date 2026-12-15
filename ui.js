// The pieces every screen is built from: the page shell, the tab bar, sheets in place of native dialogs, toasts,
// icons, the theme painter, and the small text helpers. Screens import this and the stores; nothing here
// imports a screen.
import { DATA } from "./data.js";
import * as B from "./brand.js";
import * as S from "./store.js";
import * as A from "./auth.js";
import * as N from "./notify.js";
import { loadFonts, makeTheme, pickTheme, phone } from "./draw.js";
import { isNative } from "./native.js";
import { golferSvg, crestSvg, parseLook } from "./avatar.js";
import { charts, fitDonuts } from "./charts.js";

export const app = document.getElementById("app");
export const scrollPos = () => app.scrollTop;
export const scrollAt = y => { app.scrollTop = y; };

/**
 * Back is up. The phone's history is kept as the path from the first screen down to this one, so the header's
 * arrow, Android's back gesture and the browser's button all return to the screen this one was opened from.
 * Moving sideways -- another hole, another board of the same page -- takes the place of the entry; going to a
 * screen already on the path goes back to it instead of stacking it again; a bottom tab starts the path afresh.
 * A screen's declared back is only the fallback for a link opened cold, with nothing behind it.
 */
const norm = h => (h && h !== "#" ? h : "#home");
// Each entry carries the path down to itself in its own state, so the path can never drift from the real history:
// not across a reload, nor when a link opens a fresh page in the same tab on top of an older one.
let trail = [], at = 0, replacing = false, then = null;
// a history.go in flight: where it lands, and when it left (a jump past the ends never lands, so it lapses)
let heading = null, headingAt = 0;
const inFlight = () => heading !== null && Date.now() - headingAt < 1500;
const stamp = () => {
  trail[at] = norm(location.hash);
  trail.length = at + 1;
  const { overlay, ...kept } = history.state || {};   // a screen's own entry is never an overlay's
  try { history.replaceState({ ...kept, at, path: trail.slice() }, ""); } catch (e) {}
};
if (history.state && typeof history.state.at === "number") {
  at = history.state.at;
  trail = Array.isArray(history.state.path) ? history.state.path.slice() : [];
}
stamp();
window.addEventListener("hashchange", ev => {
  const s = history.state, prevAt = at, wasReplacing = replacing, from = navFrom;
  navFrom = location.hash;
  if (s && typeof s.at === "number") { at = s.at; if (Array.isArray(s.path)) trail = s.path.slice(); }   // back or forward
  else if (!replacing) {
    // a link from outside (a deep link, the address bar) opened on top of a sheet: the sheet is left behind, and its
    // entries stay in the history, so the path counts them or every rebase after this lands one short
    const behind = Math.max(leftBehind, overlays.length);
    for (let k = 0; k < behind; k++) trail[at + 1 + k] = trail[at];
    at += behind + 1;
    abandonOverlays();
  }
  leftBehind = 0;
  replacing = false;
  stamp();
  // a rebase lands in two steps; the way it went is decided on the first
  if (!keepNav) nav = { dir: motionFor(norm(from), norm(location.hash), s && typeof s.at === "number" ? (s.at < prevAt ? "back" : "fwd") : wasReplacing ? "side" : "fwd"), at: Date.now() };
  keepNav = false;
  if (then === null) { tabJump = false; return; }
  const t = then;
  then = null;
  if (t !== location.hash) { ev.stopImmediatePropagation(); replacing = true; keepNav = true; location.replace(t); }
});

// ---------------------------------------------------------------- the theme's screen change
// Each theme moves the way its own object does (themes/<name>.motion.css). It plays on going forward, going back
// and turning to another hole; a bottom tab, a sideways board and every redraw stay instant.
let nav = null, navFrom = location.hash, keepNav = false, tabJump = false;
const holeIn = h => { const m = /^#score\/[^/]+\/(\d+)/.exec(h); return m ? Number(m[1]) : null; };
function motionFor(from, to, kind) {
  if (tabJump) return null;
  if (kind !== "side") return kind;
  const a = holeIn(from), b = holeIn(to);
  if (a !== null && b !== null) return b > a ? "fwd" : "back";
  if (/^#score\//.test(from) && /^#review\//.test(to)) return "fwd";
  if (/^#review\//.test(from) && /^#score\//.test(to)) return "back";
  return /^#(new|scan|j|players)(\/|$)/.test(from) && /^#(players|score)\//.test(to) ? "fwd" : null;
}
const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The way the screen being drawn was reached, once; null for a redraw or a hash change long since drawn. */
function takeNav() {
  const n = nav;
  nav = null;
  return n && n.dir && Date.now() - n.at < 3000 && !stillPlease() ? n.dir : null;
}
let screenDone = null;
/** The old screen, frozen where it was scrolled to, laid over the new one while the theme carries one off the other. */
function swapScreens(write, dir) {
  if (screenDone) screenDone();
  const old = app.cloneNode(true), top = app.scrollTop, root = document.documentElement;
  old.removeAttribute("id");
  old.className = "vt-old";
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  unlabel(old);
  // nor is it a page: its landmarks become plain boxes that keep their look (app.css styles both)
  old.querySelectorAll("main, header, footer, nav").forEach(el => {
    const d = document.createElement("div");
    d.className = `${el.className} x-${el.localName}`;
    d.append(...el.childNodes);
    el.replaceWith(d);
  });
  write();
  document.body.appendChild(old);
  old.scrollTop = top;
  root.dataset.nav = dir;
  app.classList.add("vt-new");
  getComputedStyle(app).animationName;   // starts the theme's animations, so they can be counted
  const done = () => {
    if (screenDone !== done) return;
    screenDone = null;
    old.remove();
    app.classList.remove("vt-new");
    delete root.dataset.nav;
  };
  screenDone = done;
  const runs = [...old.getAnimations(), ...app.getAnimations()];
  if (!runs.length) return done();
  Promise.all(runs.map(a => a.finished.catch(() => {}))).then(done);
  setTimeout(done, 900);
}

/** Where every keyed row of a board stands before a redraw, measured down the page rather than the screen. */
function flipSpots() {
  const els = app.querySelectorAll("[data-flip]");
  if (!els.length) return null;
  const m = new Map();
  els.forEach(el => m.set(el.dataset.flip, el.getBoundingClientRect().top + app.scrollTop));
  return m;
}
/** After it: a row whose place on the board changed slides from where it was to where it is. */
function slideMoved(was) {
  app.querySelectorAll("[data-flip]").forEach(el => {
    const y0 = was.get(el.dataset.flip);
    if (y0 === undefined) return;
    const dy = y0 - (el.getBoundingClientRect().top + app.scrollTop);
    if (Math.abs(dy) < 2 || Math.abs(dy) > 1200) return;
    el.style.transform = `translateY(${dy}px)`;
    void el.offsetWidth;
    el.classList.add("moved");
    el.style.transform = "";
    el.addEventListener("transitionend", () => el.classList.remove("moved"), { once: true });
  });
}

/** The theme's moment for being picked, once: whatever it does to the whole screen, then nothing. */
export function arrive() {
  const root = document.documentElement;
  if (stillPlease()) return;
  root.classList.remove("arrive");
  void app.offsetWidth;
  root.classList.add("arrive");
  getComputedStyle(app).animationName;
  const runs = app.getAnimations();
  const done = () => root.classList.remove("arrive");
  if (!runs.length) return done();
  Promise.all(runs.map(a => a.finished.catch(() => {}))).then(done);
}

/** Plays the theme's moment on a mark that was just written: a score landing. */
export function land(el) { if (el && !stillPlease()) el.classList.add("run"); }

const SETUP = /^#(new|scan|j)(\/|$)/;
// a link that acts once: left on the path, back would land on it and it would send you on again, for ever
const ONCE = /^#(add|join|you|j|signin|redeem|newevent)\//;
const SEGS = ["days", "stats", "vs", "members"];
/** Screens that are one place seen different ways: the holes and check of a card, the stats tabs, a society's parts. */
function placeOf(h) {
  const [n, a, b, c, , e] = h.slice(1).split("/");
  if (n === "score" || n === "review") return `card/${a}`;
  if ((n === "stats" || n === "me") && !a) return "stats";   // #stats is Me; a number's page and the rounds are screens of their own under it
  if (n === "league" && b === "table") return `league/${a}/table`;
  // a society's tabs are one place: the board, a tab, or a head-to-head pair; a page under a tab (Numbers' holes
  // by par, a pair's records) is a screen of its own, so back from it lands on the tab
  if (n === "league" && a && (!b || (SEGS.includes(b) && !c) || (b === "vs" && !e))) return `league/${a}`;
  return null;
}
// A screen that sends you on before it has drawn anything is not a place: it gives its entry to where it sends you,
// or back would land on it and it would send you on again.
let drawn = true;
export function arriving() { drawn = false; }
// the router, handed in by router.js (which imports this file): draws the screen of the hash already there
let router = null;
export const setRouter = fn => { router = fn; };
export const redraw = () => router && router();
const samePlace = (x, y) => x === y || (!!placeOf(x) && placeOf(x) === placeOf(y));
/** To the k-th screen of the path, then that screen swapped for `to`. */
function rebase(k, to) {
  const from = norm(location.hash);
  if (k > at) { location.hash = to; return; }
  if (k === at || norm(trail[k]) === from) { if (to !== location.hash) { replacing = true; location.replace(to); } return; }
  heading = norm(trail[k]); headingAt = Date.now();
  then = heading === to ? null : to;
  history.go(k - at);
}
export function go(hash) {
  const to = norm(hash), from = norm(location.hash);
  if (to === location.hash) return;
  // a second go before the first has landed would count from where the first left: it only changes where that one ends
  if (inFlight()) { then = heading === to ? null : to; return; }
  // a sheet still open holds an entry of its own: shut it first, or every count below is one off
  if (overlays.length) { const shutting = afterShut !== null; afterShut = hash; if (!shutting) history.go(-overlays.length); return; }
  if (TABS.some(t => t[1] === to)) { tabJump = true; return rebase(to === "#home" || norm(trail[0]) !== "#home" ? 0 : 1, to); }
  for (let k = at - 1; k >= 0; k--) if (trail[k] && samePlace(to, norm(trail[k]))) return rebase(k, to);
  const players = from.match(/^#players\/([^/]+)/);
  if (!drawn || samePlace(to, from) || ONCE.test(from) || (SETUP.test(from) && /^#(players|score|review|event|series)\//.test(to)) || (players && placeOf(to) === `card/${players[1]}`)) return rebase(at, to);
  location.hash = to;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-goback]");
  if (b) {
    ev.preventDefault();
    if (at > 0) history.back(); else rebase(0, norm(b.dataset.goback));
    return;
  }
  if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = ev.target.closest("a[href^='#']");
  if (!a || a.target || a.closest(".sheet-wrap, .viewer")) return;
  ev.preventDefault();
  go(a.getAttribute("href"));
});
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const plural = (n, w, ws = `${w}s`) => `${n} ${n === 1 ? w : ws}`;
export const firstName = n => String(n || "").trim().split(/\s+/)[0];
/** Tees are named after the markers' colour, so the picker shows the colour itself. */
const TEE_INK = { white: "#FFFFFF", yellow: "#EFC63C", blue: "#2E6FB7", red: "#C8433A", black: "#17181A", orange: "#E07B23",
  green: "#2E8B57", gold: "#D4A017", silver: "#B9BDC1", grey: "#8A9095", gray: "#8A9095", brown: "#8A6D3B",
  pink: "#E58FA6", purple: "#7A5AA8", bronze: "#D9A46A" };
export const teeColor = t => TEE_INK[String(t || "").toLowerCase()] || "var(--card2)";
export const inits = n => String(n || "").trim().split(/\s+/).slice(0, 2).map(w => [...w][0].toUpperCase()).join("");
export const ordinal = n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
export const sum = xs => xs.reduce((a, b) => a + b, 0);
// one formatter per style: toLocaleDateString builds a new one on every call, and a list of rounds makes hundreds
const dateIn = o => { const f = new Intl.DateTimeFormat("en-GB", o); return t => f.format(t); };
const longDay = dateIn({ weekday: "short", day: "numeric", month: "short", year: "numeric" }), dayMon = dateIn({ day: "numeric", month: "short" }), wkday = dateIn({ weekday: "short" });
export const monthShort = dateIn({ month: "short" });
/** "Sat 5 Sep 2026" from an ISO date; the raw text if it is not a date. */
export const fmtDate = d => { const t = d ? new Date(d + "T12:00:00") : null; return t && !isNaN(t) ? longDay(t) : (d || ""); };
export const shortDate = d => { const t = d ? new Date(d + "T12:00:00") : null; return t && !isNaN(t) ? dayMon(t) : (d || "–"); };
const monYear = dateIn({ month: "short", year: "numeric" });
export const monthYear = d => { const t = d ? new Date(d + "T12:00:00") : null; return t && !isNaN(t) ? monYear(t) : (d || ""); };
/** "just now", "3 h ago", "Tue", "5 Sep": how long ago something was, briefly. */
export function ago(iso) {
  const t = iso ? new Date(iso).getTime() : 0;
  if (!t) return "";
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return wkday(new Date(t));
  return dayMon(new Date(t));
}
export const courseTitle = c => c.loop ? `${c.name} · ${c.loop}` : c.name;
export const courseBy = slug => S.courseBy(slug);
// iPadOS calls itself a Macintosh in Safari's default desktop mode, so touch points are what give an iPad away.
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isAndroid = () => /Android/.test(navigator.userAgent);
export const onPhone = () => isIOS() || isAndroid();
export const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
/**
 * A browser inside another app -- WhatsApp, Instagram, Facebook, LinkedIn -- which is exactly where a shared
 * card or an invite lands. On iOS it can install nothing at all; on Android it has no install prompt either.
 * It is the reason the door always keeps one way through: told to install and unable to, you would be stuck.
 * Chrome and Firefox on iOS keep "Safari" in the string and are not caught by the fallback.
 */
export const inAppBrowser = () => /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Line\/|Snapchat|Twitter|WhatsApp|MicroMessenger/.test(navigator.userAgent)
  || (isIOS() && !/Safari/.test(navigator.userAgent));
/** What this particular browser can actually be asked to do about installing. One of the door's panels. */
export function installRoute() {
  if (window.__installPrompt) return "prompt";          // Chrome and Edge hand over their own, and one tap does it
  if (inAppBrowser()) return isIOS() ? "ios-elsewhere" : "android-elsewhere";
  if (isIOS()) return "ios";
  if (isAndroid()) return "android";
  return "desktop";
}
/**
 * Whether installing is worth offering here: a browser that is not already the installed app. It is an offer,
 * never a wall -- the app runs in any browser. localhost and file: are how this is developed and tested, and
 * the iOS shell is the installed app, though WebKit does not report it standalone.
 */
export const atDoor = () => !isStandalone() && !isNative() && location.protocol !== "file:"
  && !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
/** Wide enough to be a laptop: the organiser's screens spread out, and the tabs become a rail down the side. */
export const onDesk = () => window.matchMedia("(min-width: 900px)").matches;
export const appBase = () => `${location.origin}${location.pathname}`;

/** Handicap index as typed: "19,9", "+2.1" (plus handicap), "18". */
export function parseHI(s) {
  s = String(s || "").trim().replace(",", ".");
  if (!s) return NaN;
  const plus = s.startsWith("+");
  const v = Number(s.replace(/^\+/, ""));
  return plus ? -v : v;
}
export const hiOk = hi => hi >= -10 && hi <= 54;

/** Screen state that survives a redraw but not a reload. Keyed per screen where a screen has several instances. */
export const ui = { season: {}, expanded: null, selHole: null, blobs: [], groupFilter: {}, roundsFilter: "all", nineTab: {}, boardOf: {}, basis: {}, statsWho: {},
  numWho: {}, formBy: "pts", pane: {}, graphOn: {}, climbPick: {}, boardFmt: null, authMethods: ["google"], search: "", courseQ: "", unlisted: null, found: null };

// ---------------------------------------------------------------- icons
const I = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}${extra}</svg>`;
export const ICONS = {
  home: I(`<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>`),
  play: I(`<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>`),
  leagues: I(`<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8 21h8"/><path d="M9 17h6v4"/>`),
  people: I(`<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15.5a5 5 0 0 1 5.5 4.5"/>`),
  me: I(`<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`),
  bell: I(`<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>`),
  share: I(`<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v8h14v-8"/>`),
  thumbup: I(`<path d="M7 10v10H4V10z"/><path d="M7 10l4-7c1.7 0 2.6 1.2 2.2 2.8L12.5 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7"/>`),
  thumbdown: I(`<path d="M7 14V4H4v10z"/><path d="M7 14l4 7c1.7 0 2.6-1.2 2.2-2.8L12.5 15H19a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 4H7"/>`),
  link: I(`<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>`),
  plus: I(`<path d="M12 5v14"/><path d="M5 12h14"/>`),
  search: I(`<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`),
  qr: I(`<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M20 14v7h-3"/>`),
  check: I(`<path d="m5 12 5 5 9-10"/>`),
  x: I(`<path d="M6 6l12 12"/><path d="M18 6 6 18"/>`),
  up: I(`<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>`),
  camera: I(`<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>`),
  flag: I(`<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>`),
  // a clubhouse, its flag on the roof: courses and companies, where Friends already has the two people
  club: I(`<path d="M3 21h18"/><path d="M5 21v-9l7-5 7 5v9"/><path d="M10 21v-5h4v5"/><path d="M12 7V2.5l3.5 1.4L12 5.3"/>`),
  card: I(`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>`),
  friend: I(`<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 14 0"/><path d="M19 8v6"/><path d="M16 11h6"/>`),
  trophy: I(`<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8 21h8"/>`),
  spoon: I(`<g transform="rotate(35 12 12)"><ellipse cx="12" cy="6" rx="3.4" ry="4.4"/><path d="M12 10.4V21"/><path d="M10.8 21h2.4"/></g>`),
  settings: I(`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`),
  lock: I(`<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`),
  chart: I(`<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>`),
  users: I(`<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 15.5a5 5 0 0 1 5.5 4.5"/>`),
  info: I(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>`),
  logout: I(`<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4"/><path d="M8 12h10"/>`),
  sun: I(`<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`),
  shield: I(`<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>`),
  db: I(`<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>`),
  more: I(`<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>`),
  menu: I(`<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>`),
  image: I(`<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>`),
  table: I(`<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M3 15h18"/><path d="M9 4v16"/>`),
  // a joystick on its base: the Arcade
  arcade: I(`<path d="M4 17h16v3H4z"/><path d="M12 17v-6"/><circle cx="12" cy="7.5" r="3.5"/><path d="M7 17v-1.5h3V17"/>`),
  vs: I(`<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M2 20a5 5 0 0 1 10 0"/><path d="M12 20a5 5 0 0 1 10 0"/>`),
  edit: I(`<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m12 8 4 4"/>`),
  inbox: I(`<path d="M4 4h16v16H4z"/><path d="M4 14h5l1.5 2h3L15 14h5"/>`),
  mail: I(`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`),
  golf: I(`<path d="M7 21V4l9 3.5L7 11"/><ellipse cx="12" cy="21" rx="7" ry="1.5"/>`),
  // a stand bag, tilted on its leg, three clubs out of the top
  bag: I(`<g transform="rotate(-16 12 12)"><path d="M7.5 8.5h8V20a1.8 1.8 0 0 1-1.8 1.8H9.3A1.8 1.8 0 0 1 7.5 20z"/><path d="M7.5 11.5h8"/><path d="M9.6 8.5V3.8l-2.2-.8"/><path d="M11.5 8.5V2.3h2.3"/><path d="M13.4 8.5V4.3l2.1-.8"/></g><path d="M16.2 12.6 19.3 21.2"/>`),
  // the Shots tab follows the ball: a shot gaining ground, the tee, the approach, the bunker, the putt.
  // A dotted flight is a dash of length zero every 3.2, which only shows with round caps.
  gained: I(`<circle cx="6" cy="17.5" r="2.5"/><path d="M8.5 15.5C11 10 14.5 7 20 5"/><path d="M15.5 4.5 20 5l-1.6 4.3"/>`),
  tee: I(`<circle cx="12" cy="5.5" r="3.5"/><path d="M8 10.5h8l-2.5 2.5v6l-1.5 2.5-1.5-2.5v-6z"/><path d="M3 15.5h4.5"/><path d="M16.5 15.5H21"/>`),
  approach: I(`<path d="M15 18V3l5 2.2L15 7.4"/><ellipse cx="14" cy="18.5" rx="7.5" ry="2.5"/><path d="M2.5 16C4 10 7.5 7.5 11 7.5" stroke-dasharray="0 3.2"/>`),
  // the ball blasted out of the bowl in a burst of sand
  bunker: I(`<path d="M2 13.5h3.6c1.4 3.6 3.6 5.5 6.4 5.5s5-1.9 6.4-5.5H22"/><path d="M9.4 15.2 8.2 12.4"/><path d="M12 14.6v-3.4"/><path d="M14.6 15.2l1.2-2.8"/><circle cx="19.2" cy="6.8" r="1.8"/>`),
  putt: I(`<path d="M4 3.5 8 15.2"/><path d="M6 15.8l4-1.3"/><circle cx="13" cy="17.6" r="1.9"/><ellipse cx="19.3" cy="19.2" rx="2.4" ry="1"/>`),
  // and the rest of the stats headings: kinds of hole, stroke index, habits, handicap, the card, a ball, a loop, form, a podium
  holes: I(`<path d="M5 20V12l3 1.2-3 1.2"/><path d="M11.5 20V8.5l3 1.2-3 1.2"/><path d="M18 20V5l3 1.2L18 7.4"/><path d="M2.5 20.5h19"/>`),
  habits: I(`<path d="M5 5.5h14"/><path d="M5 18.5h14"/><path d="M3 12c1.5-3.5 3-3.5 4.5 0s3 3.5 4.5 0 3-3.5 4.5 0 3 3.5 4.5 0"/>`),
  gauge: I(`<path d="M3.5 17a8.5 8.5 0 1 1 17 0"/><path d="M12 17l4.2-5.6"/><circle cx="12" cy="17" r="1.4"/><path d="M6.2 11.2l1.2 1M12 8.5v1.5M17.8 11.2l-1.2 1"/>`),
  scorecard: I(`<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8.5h16"/><path d="M10 8.5V21"/><circle cx="15" cy="14.5" r="2.6"/>`),
  ball: I(`<circle cx="12" cy="12" r="8.5"/><path d="M9 9.5h.01M12.5 8h.01M15 10.5h.01M10.5 13h.01M14 14h.01M8.5 16h.01"/>`),
  loop: I(`<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M17.8 2.8l-.3 4.1-4.1-.3"/><path d="M11 16V8.5l3.5 1.4-3.5 1.4"/>`),
  trend: I(`<path d="M3 17l5.5-5.5 4 4L20 8"/><path d="M15 8h5v5"/>`),
  // the head to head's records: the gap between two columns, a best day, wins one after another
  margin: I(`<path d="M2.5 20.5h19"/><path d="M4 20.5v-5h6v5"/><path d="M14 20.5V4h6v16.5"/><path d="M7 12.5V6.5"/><path d="m5 8.5 2-2 2 2"/>`),
  star: I(`<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>`),
  streak: I(`<path d="m3.5 7 5 5-5 5"/><path d="m10 7 5 5-5 5"/><path d="m16.5 7 4 5-4 5"/>`),
  rank: I(`<path d="M3 20.5h18"/><path d="M9 20.5V9h6v11.5"/><path d="M3.5 20.5V14H9"/><path d="M15 16h5.5v4.5"/><path d="M11.5 12.5 12.6 12v4"/>`),
};

/**
 * One trophy for each record on a society's honours board, drawn in the same strokes as the icons above so
 * every theme's weight and corners carry over. A numeral on the plinth says nine or eighteen holes. The prizes
 * nobody wants are the honours turned over: a wooden spoon for last place, a fallen star, a duck's egg for a
 * hole without a point, a snowflake for a cold run, a snowman for the big number, a cracked cup.
 */
const cup = `<path d="M8.5 2h7v4.5a3.5 3.5 0 0 1-7 0z"/><path d="M8.5 3.5H6a2 2 0 0 0 2.7 3.3"/><path d="M15.5 3.5H18a2 2 0 0 1-2.7 3.3"/><path d="M12 10v3"/>`;
const starPath = `<path d="M12 1.6l1.1 3.1 3.3.1-2.6 2 .9 3.1L12 8.1l-2.7 1.8.9-3.1-2.6-2 3.3-.1z"/>`;
const star = `${starPath}<path d="M12 8.1V13"/>`;
const plinth = n => `<path d="M5.5 13h13v9h-13z"/><text x="12" y="20.3" text-anchor="middle">${n}</text>`;
const base = `<path d="M7 18h10v3.5H7z"/>`;
export const TROPHIES = {
  low18: I(cup + plinth(18)),
  low9: I(cup + plinth(9)),
  stb18: I(star + plinth(18)),
  stb9: I(star + plinth(9)),
  birdies: I(`<path d="M9 3h6v5a3 3 0 0 1-6 0z"/><path d="M9 4.5C6.5 3.5 4.3 4 2.5 2.5c.6 3 2.7 5.4 6.6 5.6"/><path d="M15 4.5c2.5-1 4.7-.5 6.5-2-.6 3-2.7 5.4-6.6 5.6"/><path d="M12 11v3"/><path d="M8.5 14h7v3h-7z"/><path d="M6.5 17h11v4.5h-11z"/>`),
  // the birdie's winged cup with a second pair of wings: one better
  eagles: I(`<path d="M9 3h6v5a3 3 0 0 1-6 0z"/><path d="M9 4.5C6.5 3.5 4.3 4 2.5 2.5c.6 3 2.7 5.4 6.6 5.6"/><path d="M15 4.5c2.5-1 4.7-.5 6.5-2-.6 3-2.7 5.4-6.6 5.6"/><path d="M9.6 9.8C7 10.4 4.4 9.8 2.5 7.8"/><path d="M14.4 9.8c2.6.6 5.2 0 7.1-2"/><path d="M12 11v3"/><path d="M8.5 14h7v3h-7z"/><path d="M6.5 17h11v4.5h-11z"/>`),
  run: I(`<path d="M12 2.5c3.2 3.5 5 6.2 5 9.2a5 5 0 0 1-10 0c0-2 1-3.6 2.5-5 .3 2 1.2 3 2.5 3.5-.6-2.5-.2-5 0-7.7z"/>${base}`),
  // a small cup on the tall step of a podium, the next step well below it
  margin: I(`<path d="M2.5 21.5h19"/><path d="M4 21.5V12h8v9.5"/><path d="M12 21.5V17.5h7.5v4"/><path d="M5.5 2h5v3.5a2.5 2.5 0 0 1-5 0z"/><path d="M5.5 3H4a1.5 1.5 0 0 0 1.8 2.3"/><path d="M10.5 3H12a1.5 1.5 0 0 1-1.8 2.3"/><path d="M8 8v4"/>`),
  // each bounce higher than the last, the ball on its way up
  bounce: I(`<path d="M2.5 21.5h19"/><path d="M2.5 21.5c.8-5.5 3.2-5.5 4 0"/><path d="M6.5 21.5c1-10 4.5-10 5.5 0"/><path d="M12 21.5c1-6.5 3-11 5.4-13.6"/><circle cx="18.8" cy="6.2" r="2.2"/>`),
  // the fairway narrowing away from the tee, the ball in the middle of it
  fairways: I(`<path d="M4 21.5 9.5 2.5"/><path d="M20 21.5 14.5 2.5"/><circle cx="12" cy="13" r="2"/>`),
  // the flag on the green
  gir: I(`<ellipse cx="12" cy="18" rx="9" ry="3.5"/><path d="M12 18V2.5"/><path d="M12 3l6 2.6-6 2.6"/>`),
  oneputts: I(`<circle cx="12" cy="6" r="2.5"/><path d="M12 10v3.5"/><path d="m10.3 12 1.7 1.7 1.7-1.7"/><ellipse cx="12" cy="18" rx="7.5" ry="2.8"/><path d="M8.5 18.4a3.5 1 0 0 0 7 0"/>`),
  putts18: I(`<path d="M7.5 2l5 11.5"/><path d="M11 13h5.5v2.5H11z"/><circle cx="18.5" cy="14" r="1.6"/><path d="M5 18.5h14v3H5z"/>`),
  elo: I(`<path d="M2.5 20 9 9.5l3.2 4.6 2.3-3L21.5 20z"/><path d="M9 9.5V3l4.5 1.7L9 6.4"/><path d="M2 21.5h20"/>`),
  aces: I(`<path d="M15 2.5v13.5"/><path d="M15 3l5.5 2.5L15 8"/><circle cx="8.5" cy="13" r="2.5"/><path d="M4.5 16h15v5.5h-15z"/>`),
  played: I(`<path d="M8 8h8l-1 13.5H9z"/><path d="M9.5 8 8.5 2.5"/><path d="M12 8V2"/><path d="m14.5 8 1-5.5"/><path d="M16 10c2.2.8 2.2 5.2 0 6"/><path d="M8.5 13h7"/>`),
  // the booby prizes
  lastplaces: ICONS.spoon,
  lowstb18: I(`<g transform="rotate(180 12 5.8)">${starPath}</g><path d="M12 10v3"/>${plinth(18)}`),
  // a duck's egg: a hole without a point
  blobs: I(`<path d="M12 2.5c2.9 0 5 4.4 5 7.6a5 5 0 0 1-10 0c0-3.2 2.1-7.6 5-7.6z"/><path d="M12 15.1V18"/>${base}`),
  // the flame of the good run, gone cold
  blobrun: I(`<path d="M12 2v13"/><path d="M6.4 5.3l11.2 6.4"/><path d="M17.6 5.3 6.4 11.7"/><path d="m10.3 2.8 1.7 1.7 1.7-1.7"/><path d="m10.3 14.2 1.7-1.7 1.7 1.7"/>${base}`),
  // a snowman, the eight on one hole
  worsthole: I(`<circle cx="12" cy="6" r="3.2"/><circle cx="12" cy="14.5" r="5.3"/><path d="M4.5 21.5h15"/>`),
  threeputts: I(`<circle cx="6.5" cy="8" r="2.2"/><circle cx="12" cy="5" r="2.2"/><circle cx="17.5" cy="8" r="2.2"/><ellipse cx="12" cy="18" rx="7.5" ry="2.8"/><path d="M8.5 18.4a3.5 1 0 0 0 7 0"/>`),
  // the ball going into the water
  penalties: I(`<circle cx="12" cy="4.5" r="2.2"/><path d="M12 8.5v3.5"/><path d="M8.5 11.5 7 9.5"/><path d="m15.5 11.5 1.5-2"/><path d="M2.5 15.5c1.6-1.3 3.2-1.3 4.8 0s3.2 1.3 4.7 0 3.2-1.3 4.7 0 3.2 1.3 4.8 0"/><path d="M2.5 20c1.6-1.3 3.2-1.3 4.8 0s3.2 1.3 4.7 0 3.2-1.3 4.7 0 3.2 1.3 4.8 0"/>`),
  // a bucket and spade: a day at the beach
  bunker: I(`<path d="M4.5 10h10l-1.5 11.5H6z"/><path d="M6 10a3.5 3.5 0 0 1 7 0"/><path d="M19 2.5v11"/><path d="M17 13.5h4l-.6 4.5a1.4 1.4 0 0 1-2.8 0z"/>`),
  blowups:I(`<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="m12.6 4-1.4 2.4 1.8 1.4-1.3 2.4"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8 21h8"/><path d="M9 17h6v4"/>`),
};
export const TABS = [["home", "#home", "Play", "golf"], ["leagues", "#leagues", "Societies", "leagues"], ["arcade", "#arcade", "Arcade", "arcade"], ["me", "#me", "Me", "me"]];

// ---------------------------------------------------------------- the page shell
let toastTimer = null;

/**
 * One screen. A top-level screen (tabs given) carries the brand, the bell and the gear; a sub-screen carries a back arrow
 * and a title. `actions` are extra header buttons, `bar` a fixed action bar instead of the tabs, `bare` the
 * gate (no chrome at all). A screen with no `back` and a `tabs` key is top level and gets the centred masthead.
 */
export function page(title, body, { back = "#home", bar = "", sub = "", tabs = null, brand = false, keepScroll = false, bare = false, actions = "", bell = true, wide = false } = {}) {
  drawn = true;
  const y = keepScroll ? scrollPos() : 0;
  const badge = N.actionable();
  const nav = tabs ? `<nav class="tabs">${TABS.map(([k, h, l, ic]) => `<a href="${h}" class="${k === tabs ? "on" : ""}">${ICONS[ic]}${l}${tabBadge(k) ? `<span class="n">${tabBadge(k)}</span>` : ""}</a>`).join("")}</nav>` : "";
  const bellBtn = bell && A.signedIn() ? `<a class="iconbtn ${location.hash === "#updates" ? "on" : ""}" href="#updates" aria-label="Updates">${ICONS.bell}${badge ? `<span class="n">${badge}</span>` : N.unread() ? `<span class="n quiet">${N.unread()}</span>` : ""}</a>` : "";
  const gearBtn = "";
  // a top-level screen (a tab, nothing to go back to) carries the masthead: the title centred between the
  // bell and the gear. Everything reached from one keeps the back arrow and a title on the left.
  const head = !back && tabs
    ? `<header class="top mast"><div class="acts">${bellBtn}</div>
      <div class="ttl">${brand ? `<div class="wordmark">Hagolf</div>` : `<h1>${esc(title)}</h1>`}${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
      <div class="acts end">${actions}${gearBtn}</div></header>`
    : `<header class="top">${back ? `<button class="back" data-goback="${esc(back)}" aria-label="Back">‹</button>` : "<span class='back none'></span>"}
      <div class="ttl">${brand ? `<div class="brand">Hagolf</div>` : `<h1>${esc(title)}</h1>`}${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
      <div class="acts">${actions}${bellBtn}${gearBtn}</div></header>`;
  const write = () => {
    app.innerHTML = bare ? `<main class="bare">${body}</main>` : `${head}
    <main class="${bar ? "with-bar" : tabs ? "with-tabs" : ""}${wide ? " wide" : ""}">${body}</main>
    ${bar ? `<footer class="bar">${bar}</footer>` : nav}`;
    scrollAt(y);
  };
  const dir = takeNav();
  if (dir && !bare && app.firstElementChild) swapScreens(write, dir);
  else { const was = !dir && !stillPlease() ? flipSpots() : null; write(); if (was) slideMoved(was); }
  cueTabs();
  charts(app.querySelector("main"), dir && !bare ? 240 : 0);
  fitDonuts(app.querySelector("main"));
}
/** Friend requests waiting, for the People tab's badge. */
const tabBadge = k => (k === "me" ? pendingPeople() : k === "arcade" ? N.held().filter(n => !n.seen && n.kind === "arcade_challenge").length : 0);
function pendingPeople() { try { return (JSON.parse(localStorage.getItem("hagolf-friends")) || {}).incoming?.length || 0; } catch (e) { return 0; } }

/** Click handler for this screen only: main and the bar are rebuilt by page(), so nothing stacks up. */
export function bind(fn) {
  app.querySelectorAll("main, footer.bar, header.top").forEach(el => el.addEventListener("click", fn));
}

/**
 * Two or more readings of the same numbers behind one switch. Every pane is drawn; the switch only shows one and
 * hides the rest (the listener under this), so no screen needs a handler of its own, nothing redraws and the page
 * does not jump. The pick holds in `ui.pane[key]` across redraws and screens. `list` is [{ k, label, html }]; an
 * empty pane is dropped, and a single one is drawn without a switch. `wrap` places the panes, such as inside a card
 * under a figure they share.
 */
export function switched(key, list, wrap = body => body) {
  const ps = list.filter(p => p && p.html);
  if (!ps.length) return "";
  const on = ps.some(p => p.k === ui.pane[key]) ? ui.pane[key] : ps[0].k;
  const picks = ps.length < 2 ? "" : `<div class="filter mini">${ps.map(p => `<button data-act="pane" data-v="${esc(p.k)}" class="${p.k === on ? "on" : ""}" aria-pressed="${p.k === on}">${esc(p.label)}</button>`).join("")}</div>`;
  return `<div data-panes="${esc(key)}">${picks}${wrap(ps.map(p => `<div data-pane="${esc(p.k)}"${p.k === on ? "" : " hidden"}>${p.html}</div>`).join(""))}</div>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act=pane]");
  const box = b && b.closest("[data-panes]");
  if (!box) return;
  ui.pane[box.dataset.panes] = b.dataset.v;
  // only this switch's own buttons and panes, never those of a switch drawn inside one of its panes
  const mine = el => el.closest("[data-panes]") === box;
  box.querySelectorAll("[data-act=pane]").forEach(x => { if (mine(x)) { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); } });
  box.querySelectorAll("[data-pane]").forEach(p => { if (mine(p)) p.hidden = p.dataset.pane !== b.dataset.v; });
});

/** An icon button for the header. */
export const iconBtn = (act, icon, label, extra = "") => `<button class="iconbtn" data-act="${act}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${ICONS[icon]}</button>`;

export function toast(msg, ms = 2600, action = null) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg.charAt(0).toUpperCase() + msg.slice(1);
  t.classList.toggle("action", !!action);
  if (action) {
    const b = document.createElement("button");
    b.className = "toastbtn"; b.textContent = action.label;
    b.onclick = () => { t.classList.remove("show"); action.fn(); };
    t.appendChild(b);
  }
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
export const hideToast = () => { const t = document.getElementById("toast"); if (t && !t.classList.contains("action")) t.classList.remove("show"); };

// ---------------------------------------------------------------- the keyboard
// Android's and iOS's keyboards cover the page rather than shrink it, and a sheet sits at the very bottom: what
// is being typed would be under the keys. The part of the screen the keyboard takes is kept in --kb, and an
// open sheet stands on it.
const vv = window.visualViewport;
function keyboardRoom() {
  const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  const root = document.documentElement.style;
  root.setProperty("--kb", `${kb}px`);
  root.setProperty("--vvh", `${Math.round(vv.height)}px`);
  const f = document.activeElement;
  if (kb && f && f.closest && f.closest(".sheet")) f.scrollIntoView({ block: "nearest" });
}
if (vv) { vv.addEventListener("resize", keyboardRoom); vv.addEventListener("scroll", keyboardRoom); }

// ---------------------------------------------------------------- back shuts what is on top
// A sheet or the image viewer is a place of its own, so each takes a history entry while it is open: Android's
// back gesture and the browser's back button shut it instead of leaving the screen.
const overlays = [];
// the overlay count already on the entry the first overlay opened from: an entry left behind with one keeps it
let afterShut = null, overlayBase = 0, leftBehind = 0;
function abandonOverlays() { afterShut = null; while (overlays.length) overlays.pop()(); }
window.addEventListener("popstate", () => {
  heading = null;
  // a fresh entry (a link opened from outside) fires this before its hashchange, with the overlays still counted
  if (!(history.state && typeof history.state.at === "number")) leftBehind = overlays.length;
  const depth = ((history.state && history.state.overlay) || 0) - overlayBase;
  while (overlays.length > depth) overlays.pop()();
  // a rebase that landed on an entry with the same hash gets no hashchange to finish it on
  if (then !== null && location.hash === navFrom) {
    const t = then;
    then = null;
    if (history.state && typeof history.state.at === "number") { at = history.state.at; if (Array.isArray(history.state.path)) trail = history.state.path.slice(); }
    if (t !== location.hash) { replacing = true; keepNav = true; location.replace(t); }
  }
  if (!overlays.length && afterShut !== null) { const h = afterShut; afterShut = null; go(h); }
});
/**
 * Opens an overlay's own history entry and returns the way out of it. Every way of leaving -- back, the cross,
 * Escape, a button -- goes through that entry, so the two can never drift apart: asking to leave only asks the
 * browser to go back, and the overlay shuts when the entry does.
 */
function backShuts(shut) {
  if (!overlays.length) overlayBase = (history.state && history.state.overlay) || 0;
  try { history.pushState({ ...(history.state || {}), overlay: overlayBase + overlays.length + 1 }, ""); }
  catch (e) { return shut; }   // no history to lean on (file://): shut it outright
  overlays.push(shut);
  return () => { if (overlays.includes(shut)) history.back(); };
}

/**
 * A sheet goes the way it came. An unlabelled copy takes its place and fades, so nothing looking for the open sheet
 * -- the next one, a redraw, a test -- can find it, and it is gone a moment later. The sheet itself leaves whole, so
 * whoever answers it can still read its form.
 */
function leaveSoftly(el) {
  if (stillPlease()) return el.remove();
  const ghost = el.cloneNode(true), top = el.querySelector(".sheet")?.scrollTop || 0;
  ghost.classList.replace("sheet-wrap", "sheet-gone");
  ghost.querySelector(".sheet")?.classList.replace("sheet", "sheet-out");
  unlabel(ghost);
  el.replaceWith(ghost);
  const out = ghost.querySelector(".sheet-out");
  if (out) out.scrollTop = top;
  setTimeout(() => ghost.remove(), 150);
}
/** Strips what code finds things by -- ids, names, data- attributes -- from a copy that is only there to be seen. */
function unlabel(el) {
  el.querySelectorAll("*").forEach(n => [...n.attributes].forEach(a => { if (a.name.startsWith("data-") || a.name === "id" || a.name === "name") n.removeAttribute(a.name); }));
}

// ---------------------------------------------------------------- sheets: what confirm(), prompt() and alert() used to do
/**
 * A bottom sheet. `body` is trusted HTML; `actions` are [{label, value, kind}] drawn as buttons under it. Resolves
 * with the value tapped, or null when dismissed. Anything inside the body with data-act resolves with that too.
 * `check(value, sheetEl)` returning a message keeps the sheet open, with what was typed, and the message shown in it.
 */
export function sheet({ title = "", lead = "", body = "", actions = [], onOpen = null, check = null } = {}) {
  return new Promise(resolve => {
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <div class="sheethead"><span class="grip"></span><button class="sheetx" data-sheet-x aria-label="Close">&times;</button></div>
      ${title ? `<h3>${esc(title)}</h3>` : ""}${lead ? `<p class="lead">${esc(lead)}</p>` : ""}${body}
      <p class="banner warn sheeterr" role="alert" hidden></p>
      ${actions.length ? `<div class="acts">${actions.map(a => `<button class="btn ${a.kind || ""}" data-sheet="${esc(a.value)}">${esc(a.label)}</button>`).join("")}</div>` : ""}</div>`;
    let gone = false, picked = null, follow = null, typed = false, asking = false;
    const shut = () => { if (gone) return; gone = true; leaveSoftly(wrap); document.removeEventListener("keydown", onKey); resolve(picked); if (follow) go(follow); };
    const leave = backShuts(shut);
    const close = v => {
      if (gone) return;
      const why = check && v !== null ? check(v, wrap.querySelector(".sheet")) : null;
      if (why) { const err = wrap.querySelector(".sheeterr"); err.textContent = why; err.hidden = false; err.scrollIntoView({ block: "nearest" }); return; }
      picked = v; leave();
    };
    // a tap beside the sheet or Escape is easily a slip: what was typed or picked is only thrown away when asked
    const dismiss = async () => {
      if (asking || gone) return;
      if (typed) {
        asking = true;
        const drop = await confirmSheet("Discard your changes?", "", { label: "Discard", cancel: "Keep editing" });
        asking = false;
        if (!drop) return;
      }
      close(null);
    };
    const onKey = e => { if (e.key === "Escape") dismiss(); };
    const touched = ev => { if (ev.isTrusted && ev.target.matches("input, select, textarea")) typed = true; };
    wrap.addEventListener("input", touched);
    wrap.addEventListener("change", touched);
    wrap.addEventListener("click", ev => {
      // a link in a sheet is followed once the sheet's own entry is gone, never underneath it
      const link = ev.target.closest("a[href^='#']");
      if (link) { ev.preventDefault(); if (!link.hasAttribute("data-sheet")) { follow = link.getAttribute("href"); return close(null); } }
      if (ev.target === wrap) return dismiss();
      if (ev.target.closest("[data-sheet-x]")) return close(null);
      const b = ev.target.closest("[data-sheet]");
      if (b) return close(b.dataset.sheet);
      const a = ev.target.closest("[data-act]");
      if (a && a.dataset.sheetAct !== undefined) return close(a.dataset.act);
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(wrap);
    if (onOpen) onOpen(wrap.querySelector(".sheet"), close);
  });
}
/** Yes or no, with the destructive button drawn as such. Resolves true or false. */
export async function confirmSheet(title, lead, { label = "Confirm", danger = false, cancel = "Cancel" } = {}) {
  const v = await sheet({ title, lead, actions: [{ label, value: "ok", kind: danger ? "danger fill" : "primary" }, { label: cancel, value: "no" }] });
  return v === "ok";
}
/** One line of text. Resolves with the text, or null. `check(text)` as sheet's, on the text when it is answered. */
export async function promptSheet(title, lead, { placeholder = "", value = "", label = "Save", inputmode = "text", check = null } = {}) {
  let text = String(value).trim();
  // answered once the sheet has shut, so whatever the answer opens next is not stacked on the sheet's entry
  const v = await sheet({ title, lead, body: `<form id="sheetf"><input name="v" value="${esc(value)}" placeholder="${esc(placeholder)}" inputmode="${inputmode}" autocomplete="off"></form>`,
    actions: [{ label, value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }],
    check: check && ((v, el) => v === "ok" ? check(el.querySelector("#sheetf input").value.trim()) : null),
    onOpen: (el, close) => {
      const f = el.querySelector("#sheetf"), input = f.querySelector("input");
      input.focus();
      input.addEventListener("input", () => { text = input.value.trim(); });
      f.addEventListener("submit", ev => { ev.preventDefault(); text = input.value.trim(); close("ok"); });
    } });
  return v === "ok" ? text : null;
}
/** A sheet holding a form: resolves with the button picked and the form as it was then. `check(value, formData)` as sheet's. */
export async function formSheet({ title = "", lead = "", body = "", actions = [], onOpen = null, check = null }) {
  let fd = null;
  const v = await sheet({ title, lead, body: `<form id="formsheet">${body}</form>`, actions,
    check: check && ((v, el) => check(v, new FormData(el.querySelector("#formsheet")))), onOpen: el => {
    const f = el.querySelector("#formsheet"), keep = () => { fd = new FormData(f); };
    f.addEventListener("input", keep); f.addEventListener("change", keep); f.addEventListener("submit", ev => ev.preventDefault()); keep();
    if (onOpen) onOpen(el);
  } });
  return [v, fd];
}
/** A sheet that just says something. */
export const alertSheet = (title, lead, body = "") => sheet({ title, lead, body, actions: [{ label: "OK", value: "ok", kind: "primary" }] });

const TALL = 1.5;   // height over width beyond which an image is a phone sheet
/** A rendered image looked at full screen, inside the app. A raw PNG thrown into a new browser tab is a jolt on
 *  a phone -- the app is gone, the way back is the browser's -- so the image opens over the screen instead:
 *  swipe or tap the arrows through the set, tap the image to read it up close, tap anywhere else to leave.
 *  Items are { url, label, blob?, w?, h? }; the full-size blob is turned into a URL only when looked at, and
 *  let go on the way out, so nothing the caller owns is revoked. */
export function viewer(items, start = 0) {
  const list = (items || []).filter(x => x && (x.url || x.blob));
  if (!list.length) return;
  let i = Math.min(Math.max(start, 0), list.length - 1), big = false, swiped = false;
  const made = new Map();
  const srcOf = n => { if (!made.has(n)) made.set(n, list[n].blob ? URL.createObjectURL(list[n].blob) : list[n].url); return made.get(n); };
  const wrap = document.createElement("div");
  wrap.className = "viewer";
  wrap.innerHTML = `<div class="vbar" role="dialog" aria-modal="true"><span class="vof"></span><button class="vx" data-v="close" aria-label="Close">&times;</button></div>
    <div class="vstage"><img alt=""></div>
    <div class="vfoot"><button class="vnav" data-v="-1" aria-label="Previous">&#8249;</button>
      <figcaption><span class="vlabel"></span><span class="vhint">Tap to look closer</span></figcaption>
      <button class="vnav" data-v="1" aria-label="Next">&#8250;</button></div>`;
  const img = wrap.querySelector("img"), stage = wrap.querySelector(".vstage");
  // a phone sheet is read down the screen at its own width, not shrunk until the whole height fits
  const tallNow = (w, h) => stage.classList.toggle("tall", !!w && h > w * TALL);
  img.addEventListener("load", () => tallNow(img.naturalWidth, img.naturalHeight));
  const zoom = on => { big = on; stage.classList.toggle("big", on); stage.scrollTop = 0; stage.scrollLeft = on ? (stage.scrollWidth - stage.clientWidth) / 2 : 0; };
  const show = () => {
    tallNow(list[i].w, list[i].h);
    img.src = srcOf(i);
    img.alt = list[i].label || "";
    wrap.querySelector(".vlabel").textContent = list[i].label || "";
    wrap.querySelector(".vof").textContent = list.length > 1 ? `${i + 1} of ${list.length}` : "";
    wrap.querySelectorAll(".vnav").forEach(b => { b.hidden = list.length < 2; });
    zoom(false);
  };
  const step = d => { i = (i + d + list.length) % list.length; show(); };
  let gone = false;
  const shut = () => {
    if (gone) return;
    gone = true;
    wrap.remove();
    document.removeEventListener("keydown", onKey, true);
    made.forEach((u, n) => { if (list[n].blob) URL.revokeObjectURL(u); });
  };
  const close = backShuts(shut);
  // caught on the way down, so Escape shuts the image and not the sheet underneath it as well
  const onKey = e => {
    const act = { Escape: close, ArrowLeft: () => step(-1), ArrowRight: () => step(1) }[e.key];
    if (!act) return;
    e.stopPropagation();
    e.preventDefault();
    act();
  };
  wrap.addEventListener("click", ev => {
    if (swiped) { swiped = false; return; }
    const b = ev.target.closest("[data-v]");
    if (b) return b.dataset.v === "close" ? close() : step(Number(b.dataset.v));
    if (ev.target === img) return zoom(!big);
    if (!ev.target.closest(".vfoot, .vbar")) close();
  });
  let x0 = null;
  stage.addEventListener("touchstart", e => { x0 = big || e.touches.length > 1 ? null : e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    const dx = x0 === null ? 0 : e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50 && list.length > 1) { swiped = true; step(dx < 0 ? 1 : -1); }
  }, { passive: true });
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(wrap);
  show();
}

// ---------------------------------------------------------------- explanations behind an "i", tab rows
// The words ride in a <template> beside the button, built where the numbers are built, and open in a sheet.
export const infoBtn = (title, text, cls = "") => `<button type="button" class="ibtn${cls ? ` ${cls}` : ""}" data-tip="${esc(title)}" aria-label="How this works${title ? `: ${esc(title)}` : ""}"><i aria-hidden="true">i</i></button><template>${text}</template>`;
export const h2tip = (title, text, icon = "") => `<div class="tiphead"><h2>${icon ? ICONS[icon] : ""}${esc(title)}</h2>${infoBtn(title, text)}</div>`;
export const tip = (text, label = "How this works") => `<div class="tiphead solo"><span>${esc(label)}</span>${infoBtn(label, text)}</div>`;
/** A section label with the hairline running off it, and an optional link or control at the far end. */
export const sect = (label, end = "") => `<div class="sect"><span class="caps">${esc(label)}</span><span class="fill"></span>${end}</div>`;
/** The same, where the label is itself a control (the board's heading is its own format switch). */
export const sectRaw = (labelHtml, end = "") => `<div class="sect">${labelHtml}<span class="fill"></span>${end}</div>`;
/** A part of a screen in a box of its own, headed by an icon, so one part never runs into the next. */
export const panel = (icon, label, inner, end = "", cls = "") => `<section class="panel ${cls}"><div class="ph">${ICONS[icon] || ""}<span class="caps">${esc(label)}</span>${end}</div>${inner}</section>`;
/** A row with one figure on it: the title, a line under it, the number with its unit, and a chevron. A link, or a button with `act`. */
export const figRow = (href, title, fig, unit = "", sub = "", act = "") => {
  const v = fig === null || fig === undefined || fig === "" ? "" : `<span class="v num">${fig}${unit ? `<small class="u">${esc(unit)}</small>` : ""}</span>`;
  const inner = `<span class="t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</span>${v}<span class="chev">›</span>`;
  return href ? `<a class="hrow lead" href="${href}">${inner}</a>` : `<button type="button" class="hrow lead" data-act="${esc(act)}">${inner}</button>`;
};
/**
 * A screen without its (i) buttons: every one is taken off the headings it sat on and gathered into one row at the
 * foot, "How this is worked out", that opens them all in one sheet. The charts stay where they are.
 */
export function plainTips(html, label = "How this is worked out") {
  const tips = [];
  const out = html.replace(/<button type="button" class="ibtn[^"]*" data-tip="([^"]*)"[^>]*><i aria-hidden="true">i<\/i><\/button><template>([\s\S]*?)<\/template>/g, (m, title, text) => { tips.push([title, text]); return ""; })
    .replace(/<div class="tiphead solo"><span>[^<]*<\/span><\/div>/g, "");
  if (!tips.length) return out;
  const body = tips.map(([t, x]) => `<h4>${t}</h4>${/^\s*<p[\s>]/.test(x) ? x : `<p>${x}</p>`}`).join("");
  return `${out}<div class="rows foot explain"><button type="button" class="hrow" data-tip="${esc(label)}"><span class="t"><b>${esc(label)}</b></span><span class="chev">›</span></button><template>${body}</template></div>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-tip]");
  const t = b && b.nextElementSibling;
  if (!t || t.tagName !== "TEMPLATE") return;
  ev.preventDefault();   // an i inside a <summary> would otherwise toggle the fold behind the sheet
  const html = t.innerHTML.trim();
  sheet({ title: b.dataset.tip, body: `<div class="tipbody">${/^<(p|h4)[\s>]/.test(html) ? html : `<p>${html}</p>`}</div>` });
});
export const subtabs = (buttons, small = false) => `<div class="tabrow"><div class="subtabs${small ? " small" : ""}">${buttons}</div></div>`;
export function cueTabs() {
  document.querySelectorAll(".tabrow").forEach(w => {
    const s = w.querySelector(".subtabs");
    const mark = () => { w.classList.toggle("more-l", s.scrollLeft > 2); w.classList.toggle("more-r", s.scrollLeft + s.clientWidth < s.scrollWidth - 2); };
    if (!w.dataset.cued) {
      w.dataset.cued = "1"; s.addEventListener("scroll", mark, { passive: true }); requestAnimationFrame(mark);
      // a strip wider than the phone opens with the tab that is on in view, not scrolled back to its first tab
      const on = s.querySelector(".on");
      if (on && on.offsetLeft + on.offsetWidth > s.clientWidth) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2;
    }
    mark();
  });
}
window.addEventListener("resize", cueTabs);
// the golfer or crest is drawn in the colours of the screen it is on, which the router paints before any screen draws
let shown = null;
const onScreen = () => shown || appTheme();
/** A person's face: their golfer when they have made one, else their initials. */
export const avatar = (name, cls = "", look = null, facing = 0) => {
  const sp = parseLook(look);
  return sp ? `<span class="avatar fig ${cls}" aria-hidden="true">${golferSvg(sp, onScreen(), cls.includes("big") ? 64 : 40, facing)}</span>`
    : `<span class="avatar ${cls}" aria-hidden="true">${esc(inits(name) || "?")}</span>`;
};
// only an image the phone itself shrank is drawn, so a league row can never carry a script into a src
const ICON_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
/** A society's face: its uploaded icon, else its crest, else (with nothing to go on) its initials. */
export const leagueBadge = (g, cls = "") => g && g.icon && ICON_URL.test(g.icon) ? `<img class="lbadge ${cls}" src="${g.icon}" alt="">`
  : g && g.id ? `<span class="lbadge crest ${cls}" aria-hidden="true">${crestSvg(g, onScreen(), cls.includes("big") ? 60 : 38)}</span>`
  : `<span class="lbadge mono ${cls}" aria-hidden="true">${esc(inits(g && g.name) || "?")}</span>`;
export const emptyState = (icon, title, text = "", action = "") => `<div class="empty">${ICONS[icon] || ""}<b>${esc(title)}</b>${text ? `<div>${esc(text)}</div>` : ""}${action}</div>`;

// ---------------------------------------------------------------- the look
// Every theme comes in a light and a dark version. A name can pin one -- `paper:dark`, which is also what a retired
// dark theme maps to -- and otherwise the version follows the phone's own choice in Appearance, or the phone itself.
const RETIRED = (DATA.retired && DATA.retired.themes) || {};
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
export const lookMode = () => S.state.settings.mode || "auto";
export const darkNow = () => lookMode() === "dark" || (lookMode() !== "light" && darkQuery.matches);
/** A theme by name: in the version asked for, else the one its name pins, else the one the phone is in now. */
export const themeNamed = (n, dark = null) => (n && (pickTheme(DATA, n, dark, darkNow()) || B.brandThemeNamed(n))) || null;
/** Every theme, each in the version the phone is in now. */
export const looks = () => DATA.themes.map(t => themeNamed(t.name));
// a course's members wear the course on every screen unless they chose a look of their own; a company stays on its rounds
const clubTheme = () => {
  if (S.state.settings.themeChosen) return null;
  const c = B.myBrands().find(x => x.kind !== "company");
  return c ? B.brandTheme(B.brandById(c.id) || c) : null;
};
// light or dark picked in Appearance beats the version an old theme name pins; left to the phone, the pin holds
export const appTheme = () => clubTheme() || themeNamed(S.state.settings.theme, lookMode() === "auto" ? null : darkNow()) || themeNamed("paper");
/** The light or dark a theme name pins, if it pins one. */
export const themePin = n => (n && String(RETIRED[n] || n).split(":")[1]) || null;
/** A society's look in words: the theme, and the version it pins. */
export const leagueLookName = g => { const t = leagueTheme(g), pin = themePin(g && g.theme); return t ? `${lookTitle(t)}${pin ? `, ${pin}` : ""}` : ""; };
export const leagueTheme = g => (g && (B.brandTheme(B.brandOfLeague(g)) || themeNamed(g.theme))) || null;
export const themeFor = g => leagueTheme(g) || appTheme();
export const themeForRound = rid => B.brandTheme(B.brandOfRound(rid)) || S.leaguesOfRound(rid).map(leagueTheme).find(Boolean) || appTheme();
const LEAGUE_SCREENS = ["league", "leagueimages", "leagueposter", "statsposter"];
const ROUND_SCREENS = ["players", "score", "review", "attach", "graphics"];
export function themeHere() {
  const [name, arg] = location.hash.replace(/^#/, "").split("/");
  if (arg && LEAGUE_SCREENS.includes(name)) return themeFor(S.getLeague(arg));
  if (arg && ROUND_SCREENS.includes(name)) return themeForRound(arg);
  return appTheme();
}
let painted = null;
/** The screen in a theme: its colours, its two faces, its corners and its icon stroke, and its own touches in app.css. */
export const TEXT_SIZES = [[1, "Standard"], [1.15, "Larger"], [1.3, "Largest"]];
export function paint(t) {
  document.documentElement.style.fontSize = `${(S.state.settings.textSize || 1) * 100}%`;
  const key = t && `${t.name}:${t.mode || "light"}`;
  if (!t || !t.ui || key === painted) return;
  painted = key;
  shown = t;
  const root = document.documentElement, h = t.HOUSE || {}, r = Math.min(16, Math.max(2, Math.round(6 * (h.radius ?? 1))));
  const vars = { ...t.ui, fd: `"${t.DISPLAY}", sans-serif`, ft: `"${t.TEXT}", sans-serif`, dw: t.DISPLAY_WEIGHT || 600, r: `${r}px`, "r-s": `${Math.max(2, Math.round(r * 0.66))}px`,
    "r-xs": `${Math.max(2, Math.round(r / 2))}px`, isw: (h.icons || 1.9) / 1.9, icap: (h.radius ?? 1) > 0.3 ? "round" : "square", ijoin: (h.radius ?? 1) > 0.3 ? "round" : "miter" };
  for (const [k, v] of Object.entries(vars)) if (k !== "scheme") root.style.setProperty(`--${k}`, v);
  root.style.colorScheme = t.ui.scheme;
  root.dataset.theme = t.name.split("·")[0];
  root.dataset.mode = t.mode || "light";
  root.toggleAttribute("data-caps", !!h.caps);
  if (t.fonts) loadFonts(t.fonts);
  const meta = document.querySelector("meta[name=theme-color]");
  if (meta) meta.content = t.ui.bg;
}
darkQuery.addEventListener("change", () => { if (lookMode() === "auto") paint(themeHere()); });
/** What the account brings to the look: a course's theme unless the phone chose its own. */
export function applyBrand() {
  painted = null;
  paint(themeHere());
  B.refreshBrands().then(() => { painted = null; paint(themeHere()); });
}
/** One chip a look: its emblem, or a swatch for a look that has none, in its own colours and display face. */
export function tchip(input, t, label, on) {
  const pic = t.EMBLEM ? `<span class="sw em"><svg viewBox="0 0 120 80" aria-hidden="true">${t.EMBLEM}</svg></span>`
    : `<span class="sw"><b>${esc(t.name.toUpperCase())}</b></span>`;
  return `<label class="tchip ${on ? "on" : ""}" style="--tbg:${t.BG};--tpanel:${t.PANEL};--tacc:${t.ACCENT};--tacc2:${t.ACCENT_2 || t.ACCENT};--tink:${t.INK};--tund:${t.UNDER};--tline:${t.LINE};--tfd:'${t.DISPLAY}'">
    ${input}${pic}<span class="tn">${esc(label)}</span></label>`;
}
export const lookTitle = t => (t && (t.TITLE || t.name)) || "";
/** A strip of one sliver per look, the set seen at a glance. */
export const swatchStrip = themes => `<span class="fstrip">${themes.map(t => `<i style="--tbg:${t.BG};--tpanel:${t.PANEL};--tacc:${t.ACCENT}"></i>`).join("")}</span>`;
// each chip names its theme in that theme's own display face
const lookGrid = chip => { loadFonts(DATA.fonts); return `<div class="tgrid">${looks().map(chip).join("")}</div>`; };
export function themeChips(selected) {
  return lookGrid(t => tchip(`<input type="checkbox" name="theme" value="${t.name}" ${selected.includes(t.name) ? "checked" : ""}>`, t, lookTitle(t), selected.includes(t.name)));
}
/** What the folded look row says it is set to: the swatches, then the name or how many. */
const lookSays = sel => {
  const ts = sel.map(n => themeNamed(n)).filter(Boolean);
  return `${swatchStrip(ts)}<span class="fname">${ts.length === 1 ? esc(lookTitle(ts[0])) : plural(ts.length, "theme")}</span>`;
};
/**
 * On a screen that is really about something else the looks are a grid to scroll past, so they fold to one row
 * that says what is set, and open on a tap -- or already open when more than one is ticked, which is never what
 * the row alone could say.
 */
export const themePicker = (selected, note = "") => `<details class="lookfold" ${selected.length > 1 ? "open" : ""}>
  <summary>${lookSays(selected)}</summary>
  ${note ? `<p class="muted small lookwhy">${note}</p>` : ""}
  <div class="themes">${themeChips(selected)}</div></details>`;
/** Keeps that row saying what is ticked under it. */
export function bindLook(el, onPick = null) {
  if (!el) return;
  const says = el.querySelector(":scope > summary");
  bindChips(el, v => {
    says.innerHTML = lookSays([...el.querySelectorAll("input[name=theme]:checked")].map(i => i.value));
    if (onPick) onPick(v);
  });
}

export function themeRadios(name, sel, dflt = null) {
  const none = dflt ? tchip(`<input type="radio" name="${name}" value="" ${sel ? "" : "checked"}>`, dflt.theme, dflt.label, !sel) : "";
  const base = sel && String(RETIRED[sel] || sel).split(":")[0];
  loadFonts(DATA.fonts);
  return `<div class="tgrid">${none}${looks().map(t => tchip(`<input type="radio" name="${name}" value="${t.name}" ${t.name === base ? "checked" : ""}>`, t, lookTitle(t), t.name === base)).join("")}</div>`;
}
export function bindChips(el, onPick = null) {
  if (!el) return;
  el.addEventListener("change", ev => {
    const l = ev.target.closest(".tchip");
    if (!l) return;
    if (ev.target.type === "radio") el.querySelectorAll(".tchip").forEach(x => x.classList.toggle("on", x === l));
    else l.classList.toggle("on", ev.target.checked);
    if (onPick) onPick(ev.target.value);
  });
}

// ---------------------------------------------------------------- sharing and saving
/** The share sheet where there is one, the clipboard where there is not, and a sheet where even that is blocked. */
export async function shareLink(link, title, text) {
  if (navigator.share) { try { await navigator.share({ title, text, url: link }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(link); toast("Link copied"); }
  catch (e) { await alertSheet("Copy this link", "", `<div class="linkbox">${esc(link)}</div>`); }
}
/** A link as a QR, white behind it whatever the theme, so it scans. */
export function qrHtml(link) {
  if (typeof window.qrcode !== "function") return "";
  try {
    const q = window.qrcode(0, "M"); q.addData(link); q.make();
    return `<div class="qr">${q.createSvgTag(4, 0).replace("<svg ", '<svg style="width:100%;height:100%" ')}</div>`;
  } catch (e) { return ""; }
}
export function canShareFiles() {
  try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })); } catch (e) { return false; }
}
const allImages = files => files.every(f => f.type.startsWith("image/"));
// Android's share sheet has no way into the gallery, but a downloaded image lands in it; an iPhone can only reach Photos through the sheet
const sheetForPhotos = () => canShareFiles() && !isAndroid();
export async function saveFiles(files, title) {
  const photos = allImages(files);
  if (canShareFiles() && navigator.canShare({ files }) && !(photos && isAndroid())) {
    // iOS can leave "Save Image" out of the sheet when the share carries words, so images go alone
    try { await navigator.share(photos ? { files } : { files, title }); return; } catch (err) { if (err.name === "AbortError") return; console.warn(err); }
  }
  await download(files);
}
/** To whoever the phone's own share sheet reaches, on Android too, so the group chat is one tap away; a download where there is no sheet. */
export async function sendFiles(files) {
  if (canShareFiles() && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return true; } catch (err) { if (err.name === "AbortError") return false; console.warn(err); }
  }
  await download(files);
  return true;
}
async function download(files) {
  const photos = allImages(files);
  for (const f of files) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    await new Promise(res => setTimeout(res, 400));
  }
  if (photos && isAndroid()) toast(files.length === 1 ? "Saved to your photos" : `${files.length} images saved to your photos`);
  else toast(files.length === 1 ? "Saved to your downloads" : `${files.length} files sent to your downloads`);
}
export function slugFile(s) {
  return String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "round";
}
async function thumbnail(fig) {
  const w = 720, h = Math.round(fig.canvas.height * w / fig.canvas.width);
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  cv.getContext("2d").drawImage(fig.canvas, 0, 0, w, h);
  return cv.convertToBlob ? cv.convertToBlob({ type: "image/jpeg", quality: 0.85 }) : new Promise(res => cv.toBlob(res, "image/jpeg", 0.85));
}
// a phone sheet's thumbnail shows its top at full width and fades out, so a list of them is not a mile of scrolling
const thumbImg = (x, i) => {
  const img = `<img src="${x.thumbUrl}" alt="${esc(x.label)}" data-act="open" data-i="${i}">`;
  return x.h > x.w * TALL ? `<span class="tthumb">${img}</span>` : img;
};
const toFile = x => new File([x.blob], x.file, { type: "image/png" });

/**
 * Renders jobs one by one with a progress line into #out, then shows thumbnails with save buttons. A job is
 * { label, file, make }: the label is what a person calls it, the file what it is saved as.
 */
export async function runJobs(jobs) {
  const out = document.getElementById("out");
  out.innerHTML = `<div class="progress">Loading fonts…</div><div class="thumbs"></div>`;
  const making = out.querySelector(".thumbs");
  ui.blobs.forEach(b => b.thumbUrl && URL.revokeObjectURL(b.thumbUrl));
  ui.blobs = [];
  await loadFonts(DATA.fonts);
  const results = [];
  for (let i = 0; i < jobs.length; i++) {
    out.querySelector(".progress").textContent = `Drawing ${jobs[i].label}, ${i + 1} of ${jobs.length}`;
    await new Promise(res => setTimeout(res, 0));
    try {
      const fig = jobs[i].make();
      const blob = await fig.toBlob();
      const thumb = await thumbnail(fig);
      results.push({ label: jobs[i].label, file: jobs[i].file, blob, thumbUrl: URL.createObjectURL(thumb), w: fig.canvas.width, h: fig.canvas.height });
      making.insertAdjacentHTML("beforeend", `<figure>${thumbImg(results[i], i)}<figcaption><span class="tname">${esc(jobs[i].label)}</span></figcaption></figure>`);
    } catch (err) {
      console.error(err);
      results.push({ label: jobs[i].label, error: err.message });
    }
  }
  ui.blobs = results;
  const ok = results.filter(x => x.blob);
  const one = ok.length === 1;
  out.innerHTML = `
    <div class="saveall"><button class="btn primary" data-act="save-all">${sheetForPhotos() ? (one ? "Save to Photos" : `Save all ${ok.length} to Photos`) : onPhone() ? (one ? "Save to phone" : `Save all ${ok.length} to phone`) : one ? "Download" : `Download all ${ok.length}`}</button>
      ${canShareFiles() ? `<button class="btn" data-act="send-all">Send</button>` : ""}</div>
    <div class="thumbs done">${results.map((x, i) => x.blob ? `
      <figure>${thumbImg(x, i)}<figcaption><span class="tname">${esc(x.label)}</span>
        ${one ? "" : `<button class="btn small" data-act="save-one" data-i="${i}">Save</button>`}</figcaption></figure>`
      : `<figure class="err"><figcaption>${esc(x.label)}: ${esc(x.error)}</figcaption></figure>`).join("")}</div>`;
  out.onclick = async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "save-all") await saveFiles(ok.map(toFile));
    if (b.dataset.act === "send-all") await sendFiles(ok.map(toFile));
    if (b.dataset.act === "save-one") await saveFiles([toFile(results[Number(b.dataset.i)])]);
    if (b.dataset.act === "open") viewer(ok.map(x => ({ url: x.thumbUrl, blob: x.blob, label: x.label, w: x.w, h: x.h })), ok.indexOf(results[Number(b.dataset.i)]));
  };
  out.scrollIntoView({ behavior: stillPlease() ? "auto" : "smooth" });
}
export { makeTheme, loadFonts, phone };

/**
 * The one sheet behind every "Send the …". The image is drawn first and shown, so the tap that sends it is a
 * tap of its own -- an iPhone opens its share sheet only straight from one -- and nobody posts a sheet unseen.
 * `choices` are [{ label, sub, render: () => [{ fig, file }] }]: the first is drawn on opening, the others only
 * when picked. Resolves "more" when every image and look is asked for, otherwise null.
 */
export function previewSheet({ title, lead = "", choices, more = true }) {
  const made = new Map();
  const drawing = c => `<p class="muted small pvwait">Drawing ${esc(c.label.charAt(0).toLowerCase() + c.label.slice(1))}…</p>`;
  const body = `<div class="pv"><div class="pvimg">${drawing(choices[0])}</div>
    ${choices.length > 1 ? `<div class="list pvalts" role="radiogroup" aria-label="Which image">${choices.map((c, i) =>
      `<button type="button" role="radio" aria-checked="${i === 0}" data-pv="${i}" class="${i === 0 ? "on" : ""}"><span class="lead"><div><div class="name">${esc(c.label)}</div>${c.sub ? `<div class="muted small">${esc(c.sub)}</div>` : ""}</div></span><span class="tick" aria-hidden="true">${ICONS.check}</span></button>`).join("")}</div>` : ""}
    <div class="acts pvacts"><button class="btn primary" data-pv-send disabled>${canShareFiles() ? "Send" : "Download"}</button>${isAndroid() && canShareFiles() ? `<button class="btn" data-pv-save disabled>Save to photos</button>` : ""}</div></div>`;
  const draw = async c => {
    await loadFonts(DATA.fonts);
    await new Promise(res => setTimeout(res, 0));   // let the sheet paint before the canvas work starts
    const out = await c.render();
    const files = await Promise.all(out.map(async o => new File([await o.fig.toBlob()], o.file, { type: "image/png" })));
    const fig = out[0].fig, w = fig.canvas.width, h = fig.canvas.height;
    return { files, url: URL.createObjectURL(await thumbnail(fig)), w, h };
  };
  let files = null, shown = null;
  return sheet({ title, lead, body, actions: more ? [{ label: "Other images…", value: "more" }] : [], onOpen: (el, close) => {
    const box = el.querySelector(".pvimg"), send = el.querySelector("[data-pv-send]"), save = el.querySelector("[data-pv-save]");
    const ready = on => { send.disabled = !on; if (save) save.disabled = !on; };
    const show = async i => {
      shown = i; files = null; ready(false);
      el.querySelectorAll("[data-pv]").forEach(b => { const on = Number(b.dataset.pv) === i; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
      if (!made.has(i)) { box.innerHTML = drawing(choices[i]); made.set(i, draw(choices[i])); }
      let r;
      try { r = await made.get(i); } catch (e) { console.error(e); made.delete(i); if (shown === i) box.innerHTML = `<p class="muted small pvwait">${esc(e.message)}</p>`; return; }
      if (shown !== i) return;
      files = r.files;
      box.innerHTML = `<img src="${r.url}" alt="${esc(choices[i].label)}" class="${r.h > r.w * TALL ? "tall" : ""}" data-pv-open>`;
      ready(true);
    };
    el.addEventListener("click", async ev => {
      const alt = ev.target.closest("[data-pv]");
      if (alt) return show(Number(alt.dataset.pv));
      if (ev.target.closest("[data-pv-open]")) {
        const r = await made.get(shown);
        return viewer([{ url: r.url, blob: r.files[0], label: choices[shown].label, w: r.w, h: r.h }]);
      }
      if (!files) return;
      if (ev.target.closest("[data-pv-send]") && await sendFiles(files)) close(null);
      else if (ev.target.closest("[data-pv-save]")) { await download(files); close(null); }
    });
    show(0);
  } }).then(v => { made.forEach(p => p.then(r => URL.revokeObjectURL(r.url), () => {})); return v; });
}
/** A look in the sizes this phone last chose, each with "_phone" on the phone one. */
export const sizedLooks = T => ({ full: [[T, ""]], phone: [[phone(T), "_phone"]], both: [[T, ""], [phone(T), "_phone"]] })[S.imageSize()];

// ---------------------------------------------------------------- rounds: small shared readers
export function safeCompute(compute, r, collapse = false) {
  const c = courseBy(r.course);
  if (!c) return null;
  try { return Object.assign(compute(c, S.toModelRound(r, collapse)), { id: r.id }); } catch (e) { return null; }
}
export function roundStatus(r) {
  const c = courseBy(r.course);
  const n = c ? c.n : 0;
  if (r.status === "setup") return `${plural(r.entries.length, "player")} · not started`;
  if (r.status === "scoring") return `scoring · hole ${Math.min(S.holeOf(r) + 1, n)} of ${n}`;
  return `done · ${plural(r.entries.length, "player")}`;
}
export function resumeHash(r) {
  if (r.status === "setup") return `#players/${r.id}`;
  if (r.status === "scoring") return `#score/${r.id}/${S.holeOf(r)}`;
  return `#review/${r.id}`;
}
// A round is read as club first, loop second: "18 holes" or "Oost" alone says nothing about where you were.
// An unlisted course has no name of its own: the round's name is where it was.
export const roundName = r => S.roundName(r);
/** The course, without the club again when the round is already called after it. */
export const roundPlace = (r, c) => !c || c.unlisted ? "" : roundName(r) === c.name ? (c.loop || "") : courseTitle(c);
export const roundClub = r => { const c = courseBy(r.course); return c && !c.unlisted ? c.name : r.name; };
export const roundLoop = r => { const c = courseBy(r.course); return c && c.loop ? c.loop : ""; };
export const roundWhere = r => { const c = courseBy(r.course); return c && !c.unlisted ? courseTitle(c) : r.name; };
export function noCourse(r, back = "#play") {
  page(roundName(r) || "Round", `<div class="banner warn">This round's course (${esc(r.course)}) is not on this phone yet. It arrives with the next sync.</div>`, { back });
}

// ---------------------------------------------------------------- the intent a link carried through the gate
const PENDING_KEY = "hagolf-pending";
export function rememberIntent(hash) { try { localStorage.setItem(PENDING_KEY, hash); } catch (e) { /* fine */ } }
export function peekIntent() { try { return localStorage.getItem(PENDING_KEY); } catch (e) { return null; } }
export function takeIntent() { try { const v = localStorage.getItem(PENDING_KEY); localStorage.removeItem(PENDING_KEY); return v; } catch (e) { return null; } }
