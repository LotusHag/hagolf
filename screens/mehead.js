// The two halves of Stats, the menu behind your face, and the rows the pages of Me are made of.
import { ICONS, esc, avatar, sheet, go, plural } from "../ui.js";
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import { fmtIndex } from "../model.js";

export const row = (href, icon, title, sub = "") => `<a href="${href}"><span class="lead">${ICONS[icon]}<div><div class="name">${esc(title)}</div>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></span><span class="chev">›</span></a>`;

/** You or your society: the two halves of Stats. */
export const statSwitch = on => `<nav class="sw" style="--i:${on}" aria-label="Whose stats">${[["#me", "You"], ["#stats/vs", "Society"]].map(([h, l], i) => `<a href="${h}" class="${i === on ? "on" : ""}"${i === on ? ` aria-current="page"` : ""}>${l}</a>`).join("")}<i aria-hidden="true"></i></nav>`;

/** Your own face in the header of Stats, opening everything else that is yours. */
export function meButton() {
  const acct = A.account(), asks = F.held().incoming.length;
  return `<button type="button" class="iconbtn mebtn" data-act="memenu" aria-haspopup="dialog" aria-label="Your rounds, bag, people and settings">${avatar(acct ? acct.name || "?" : "?", "", acct ? acct.look : null)}${asks ? `<span class="n">${asks}</span>` : ""}</button>`;
}
export async function onMe(ev) {
  if (!ev.target.closest("[data-act=memenu]")) return false;
  const acct = A.account(), asks = F.held().incoming.length, rounds = S.rounds().length, clubs = S.bag().length;
  const item = (to, lead, name, sub = "", n = 0) => `<button data-sheet="${to}"><span class="lead">${lead}<div><div class="name">${esc(name)}</div>${sub ? `<div class="muted small">${esc(sub)}</div>` : ""}</div></span>${n ? `<span class="n">${n}</span>` : ""}<span class="chev">›</span></button>`;
  const v = await sheet({ title: "Yours", body: `<div class="list memenu">
    ${acct ? item("#me/account", avatar(acct.name || "?", "", acct.look), acct.name || "No name yet", acct.hi !== null && acct.hi !== undefined ? `index ${fmtIndex(Number(acct.hi))}` : "no index yet") : item("#welcome", ICONS.people, "Sign in")}
    ${item("#stats/rounds", ICONS.scorecard, "Rounds", rounds ? plural(rounds, "round") : "")}
    ${item("#bag", ICONS.bag, "Bag", clubs ? plural(clubs, "club") : "")}
    ${item("#people", ICONS.people, "People", asks ? plural(asks, "friend request") : "", asks)}
    ${item("#me/settings", ICONS.settings, "Settings")}</div>` });
  if (v && v.startsWith("#")) go(v);
  return true;
}
/** How a page of mine is framed: back to Stats, the bottom tab lit. */
export const underMe = (actions = "") => ({ back: "#me", tabs: "me", actions });
