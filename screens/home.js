// The first tab: your society's page, or a way in while there is none.
import * as S from "../store.js";
import * as A from "../auth.js";
import { page, bind, esc, ui, resumeHash, roundName, ICONS } from "../ui.js";
import { formatLabel } from "./formats.js";
import { carryOn, formatSheet, haveLink } from "./log.js";
import { front, frontClicks, liveLine } from "./front.js";
import { league } from "./league.js";
import { newLeagueSheet } from "./leagues.js";
import { newEvent } from "./event.js";

/** The first tab: the society you follow, or a way in while there is none. */
export function home() {
  const g = S.homeLeague();
  if (g) league(g.id); else start();
  if (ui.playSheet) { ui.playSheet = false; formatSheet(); }
}

function start() {
  const F1 = front(), cur = F1.cur;
  const hero = cur
    ? `<a class="playbtn cont" href="${resumeHash(cur)}"><span class="pk">${esc(formatLabel(cur.format))}, ${esc(roundName(cur))}</span><b>${carryOn(cur)}</b>${liveLine(cur)}</a>
       <button class="btn wide" data-act="play">${ICONS.plus} Start another round</button>`
    : `<button class="playbtn" data-act="play"><b>Play</b><span class="pk">Stroke play, Stableford, match play or scramble</span></button>`;
  page("Hagolf", `
    ${F1.banners}
    <section class="playhero">${hero}</section>
    ${F1.events}${F1.others}${F1.waiting}${F1.days}
    ${A.signedIn() ? `<h2>Your society</h2>
    <p class="muted">A running table for the people you play with.</p>
    <div class="btnrow"><button class="btn" data-act="new-society">${ICONS.plus} New society</button><button class="btn" data-act="have-link">${ICONS.link} Join one</button></div>` : ""}
    <p class="center quietlinks">${F1.fresh ? `<span>Played with someone on Hagolf? Ask them for the card's link.</span>` : ""}${A.signedIn() ? "" : `<button class="linkish" data-act="have-link">Have a link or a code?</button>`}${F1.events ? "" : `<button class="linkish" data-act="new-event">New event</button>`}${F1.install}</p>`,
    { back: "", tabs: "home", brand: "center" });
  bind(ev => {
    const act = ev.target.closest("[data-act]")?.dataset.act;
    if (act === "play") return formatSheet();
    if (act === "have-link") return haveLink();
    if (act === "new-event") return newEvent();
    if (act === "new-society") return newLeagueSheet();
    return frontClicks(ev);
  });
}
