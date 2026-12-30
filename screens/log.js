// + Log, in the middle of the bottom bar: everything that puts something on the books, one tap from either tab.
import * as S from "../store.js";
import { esc, go, ui, courseBy, resumeHash, roundName, sheet, toast, ICONS } from "../ui.js";
import { PLAY_GROUPS, kindOf } from "../model.js";
import { offeredFormat, isMajors } from "./formats.js";
import { newEvent } from "./event.js";
import { freshSession } from "./range.js";
import { runsIt } from "./rights.js";

/** The cards I am in the middle of. An event is one of them once my group has a score; until then it waits under Coming up. */
export function openRounds() {
  const off = r => { const s = S.mySeat(r); return !!s && r.entries.some(e => S.groupOf(e) === S.groupOf(s) && e.scores.some(v => v !== null)); };
  // a card I left is no card to carry on with, though a seat I played keeps it readable as my round
  return S.rounds().filter(r => r.status !== "done" && !S.leftCard(r) && (S.iPlayed(r) || S.isScorer(r)) && (!r.event || off(r)));
}
export const carryOn = r => (r.status === "scoring" ? `Continue hole ${Math.min(S.holeOf(r) + 1, (courseBy(r.course) || {}).n || 18)}` : "Continue");

/** Today's card of a society, while it is still being played. */
export const dayOn = gid => S.rounds().find(r => r.leagueId === gid && r.date === S.today() && r.status !== "done") || null;

export async function logSheet() {
  const g = S.homeLeague(), cur = openRounds()[0], day = g && dayOn(g.id);
  // a society of majors plays what its organisers set up, and nobody starts today's card twice
  const society = g && !isMajors(g) && !(day && (day.event || S.mySeat(day)));
  const tile = (key, icon, label, sub = "") => `<button class="logtile" data-sheet="${key}">${ICONS[icon]}<b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  const v = await sheet({ title: "Log", body: `
    ${cur ? `<button class="btn primary big round" data-sheet="on">${carryOn(cur)}</button><p class="center muted small logon">${esc(roundName(cur))}</p>` : ""}
    <div class="logtiles">${tile("round", "golf", "New round")}${society ? tile("day", "leagues", day ? "Join today" : "Society day", S.leagues().length > 1 ? g.name : "") : ""}${tile("scan", "camera", "Scan a card")}${tile("range", "bag", "Range")}</div>
    <p class="center quietlinks"><button class="linkish" data-sheet="link">Have a link or a code?</button><button class="linkish" data-sheet="event">New event</button></p>` });
  if (v === "on") return go(resumeHash(cur));
  if (v === "round") return formatSheet();
  if (v === "day") { if (!day) { const { ctx, playToday } = await import("./league.js"); return playToday(ctx(g)); } const { joinDay } = await import("./together.js"); return joinDay(day.id); }
  if (v === "scan") return go("#scan");
  if (v === "range") { freshSession(); return go("#range/new"); }
  if (v === "link") return haveLink();
  if (v === "event") return newEvent(g && runsIt(g) ? g.id : null);
}

/**
 * How are you playing? One tap: every kind, under the group it belongs to (how the ball is played), and the card
 * opens on it. The last kind played is lit. Strokes or points inside a kind is the round's Options, strokes first.
 */
export async function formatSheet() {
  const on = kindOf(offeredFormat(S.state.settings.lastFormat));
  const more = PLAY_GROUPS.find(g => g.key === "more");
  const v = await sheet({ title: "How are you playing?", body: `${PLAY_GROUPS.filter(g => g.kinds.length && g !== more).map(g => `<p class="pickline">${esc(g.label)}</p>
    <div class="fmtgrid">${g.kinds.map(k => `<button class="fmttile ${k.key === on ? "on" : ""}" data-sheet="${k.key}"><b>${esc(k.label)}</b><small>${esc(k.blurb)}</small></button>`).join("")}</div>`).join("")}
    <div class="fmtgrid rows"><button class="fmttile ${more.kinds.some(k => k.key === on) ? "on" : ""}" data-sheet="more"><b>More</b><small>${esc(more.blurb)}</small></button></div>
    <p class="center"><a class="linkish" href="#scan" data-sheet="scan">Scan a paper card instead ›</a></p>` });
  if (!v) return;
  if (v === "scan") return go("#scan");
  if (v === "more") return moreSheet();
  S.setSetting("lastFormat", v);
  ui.eventFor = null;
  go(`#new`);
}

/** The fifth tile: every other way of playing, one tile a row, as many as the list holds. */
async function moreSheet() {
  const on = kindOf(offeredFormat(S.state.settings.lastFormat)), more = PLAY_GROUPS.find(g => g.key === "more");
  const v = await sheet({ title: more.label, body: `<div class="fmtgrid rows">${more.kinds.map(k => `<button class="fmttile ${k.key === on ? "on" : ""}" data-sheet="${k.key}"><b>${esc(k.label)}</b><small>${esc(k.blurb)}</small></button>`).join("")}</div>` });
  if (!v) return;
  S.setSetting("lastFormat", v);
  ui.eventFor = null;
  go(`#new`);
}

/** A link or a code pasted in: an installed iPhone app cannot catch links, so this is how an invite reaches it. */
export async function haveLink() {
  const v = await sheet({ title: "Have a link or a code?", lead: "Paste an invite link, or type the code you were given.",
    body: `<form id="linkf"><input name="v" autocomplete="off" autocapitalize="off" placeholder="https://… or a 10-letter code"></form>`,
    actions: [{ label: "Open it", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }],
    onOpen: (el, close) => { const f = el.querySelector("#linkf"); f.v.focus(); f.addEventListener("submit", e => { e.preventDefault(); window.__linkV = f.v.value; close("ok"); }); el.querySelector("[data-sheet=ok]").addEventListener("click", () => { window.__linkV = f.v.value; }, { once: true }); } });
  const text = String(window.__linkV || "").trim();
  window.__linkV = null;
  if (v !== "ok" || !text) return;
  const hash = text.includes("#") ? text.slice(text.indexOf("#")) : null;
  if (hash && /^#(j|join|add|you|board|card|ev|addemail|live)\//.test(hash)) return go(hash);
  if (/^[a-z0-9]{10}$/i.test(text)) return go(`#j/${text.toLowerCase()}`);
  if (/^[A-Za-z0-9_-]{20,}$/.test(text)) return go(`#join/${text}`);
  toast("That doesn't look like a Hagolf link or code");
}
