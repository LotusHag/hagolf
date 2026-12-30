// The top of Me, above the stats, and the rows its pages are made of.
import { ICONS, esc, avatar, plural } from "../ui.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import * as S from "../store.js";
import { fmtIndex } from "../model.js";

export const row = (href, icon, title, sub = "") => `<a href="${href}"><span class="lead">${ICONS[icon]}<div><div class="name">${esc(title)}</div>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></span><span class="chev">›</span></a>`;

/** The top of Me, above the stats: who you are, your golfer, your bag, your friends, and the way into settings. */
export function meHead() {
  const acct = A.account();
  const held = F.held();
  const clubs = S.bag().length;
  return `${acct ? `<div class="person"><a href="#me/golfer" aria-label="Your golfer">${avatar(acct.name || "?", "big", acct.look)}</a><div class="who"><div class="name">${esc(acct.name || "No name yet")}</div>
      <div class="handle">${acct.hi !== null && acct.hi !== undefined ? `index ${esc(fmtIndex(Number(acct.hi)))}` : "no index yet"}</div></div><a class="btn small" href="#me/account">Edit</a></div>`
      : `<div class="card"><div class="muted small">Not signed in.</div><a class="btn primary" href="#welcome" style="margin-top:8px">Sign in</a></div>`}
    <div class="list">
      ${acct ? row("#me/golfer", "golf", "Your golfer", acct.look ? "" : "Make one") : ""}
      ${row("#bag", "bag", "My bag", clubs ? "" : "Add your clubs")}
      ${acct ? row("#people", "people", "People", held.incoming.length ? `${plural(held.incoming.length, "request")} waiting` : "") : ""}
      ${row("#me/settings", "settings", "Settings")}
    </div>`;
}
