// The top of Me, above the stats, and the rows its pages are made of.
import { ICONS, esc, avatar, subtabs } from "../ui.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import { fmtIndex } from "../model.js";

export const row = (href, icon, title, sub = "") => `<a href="${href}"><span class="lead">${ICONS[icon]}<div><div class="name">${esc(title)}</div>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></span><span class="chev">›</span></a>`;

/** Me's parts, as a society has its own: my numbers, my rounds, my bag, my people. */
export function meTabs(on) {
  const asks = F.held().incoming.length;
  return subtabs([["", "#me", "Numbers"], ["rounds", "#stats/rounds", "Rounds"], ["bag", "#bag", "Bag"], ["people", "#people", "People"]]
    .map(([k, href, label]) => `<a href="${href}" class="${k === on ? "on" : ""}">${label}${k === "people" && asks ? `<span class="n">${asks}</span>` : ""}</a>`).join(""));
}
/** How every part of Me is framed: the bottom tab lit, and the settings behind the gear. */
export const meFrame = (actions = "") => ({ back: "", tabs: "me", actions: `${actions}<a class="iconbtn" href="#me/settings" aria-label="Settings">${ICONS.settings}</a>` });

/** Who I am: a tap on the golfer changes it, Edit the rest. */
export function meHead() {
  const acct = A.account();
  return acct ? `<div class="person"><a href="#me/golfer" aria-label="Your golfer">${avatar(acct.name || "?", "big", acct.look)}</a><div class="who"><div class="name">${esc(acct.name || "No name yet")}</div>
      <div class="handle">${acct.hi !== null && acct.hi !== undefined ? `index ${esc(fmtIndex(Number(acct.hi)))}` : "no index yet"}</div></div><a class="btn small" href="#me/account">Edit</a></div>`
    : `<div class="card"><div class="muted small">Not signed in.</div><a class="btn primary" href="#welcome" style="margin-top:8px">Sign in</a></div>`;
}
