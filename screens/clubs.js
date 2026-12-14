// Courses: the clubs on the list, and asking for a missing one to be added or a listed one put right. The list is
// Hagolf's, kept from the course files, so a golfer asks rather than types a course in.
import * as A from "../auth.js";
import { page, bind, esc, toast, sheet, ago, ICONS } from "../ui.js";
import { clubList, placeOf } from "./play.js";

const STATUS = { open: "Waiting", done: "Done", declined: "Declined" };

/** Asks for a club to be added (kind add) or a listed one put right (kind update). Resolves true once sent. */
export async function askSheet({ kind = "add", club = "", town = "", course = null } = {}) {
  const update = kind === "update";
  let el = null;
  const v = await sheet({ title: update ? club : "Ask us to add a club",
    lead: update ? "What is wrong or missing: a tee, a par, a loop." : "We add it to the list and tell you under Updates.",
    body: `<form id="askf">${update ? "" : `<label style="margin-top:0">Club<input name="club" maxlength="120" value="${esc(club)}" autocapitalize="words"></label>
      <label>Town<input name="town" maxlength="120" value="${esc(town)}" autocapitalize="words"></label>`}
      <label ${update ? `style="margin-top:0"` : ""}>${update ? "What should change" : `Anything we should know <span class="muted">(optional)</span>`}<textarea name="message" rows="3" maxlength="2000"></textarea></label></form>`,
    actions: [{ label: "Send", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }], onOpen: s => { el = s; } });
  if (v !== "ok" || !el) return false;
  const f = el.querySelector("#askf");
  try {
    await A.api("/account/requests", { kind, course, club: update ? club : f.club.value, town: update ? null : f.town.value, message: f.message.value });
    toast("Sent. You hear back under Updates.", 5000);
    return true;
  } catch (e) { toast(e.message, 5000); return false; }
}

export function courses() {
  const clubs = clubList();
  page("Courses", `
    <div id="reqslot"></div>
    <input id="cq" class="search" placeholder="Search club or town" autocomplete="off">
    <div class="list"><button data-act="add"><span class="lead">${ICONS.plus}<div><div class="name">Not listed? Ask us to add it</div></div></span><span class="chev">›</span></button></div>
    <p class="muted small" style="margin:14px 4px 8px">Something wrong with a club on the list? Tap it and tell us.</p>
    <div class="list" id="clubs">${clubs.map(c => `<button data-act="fix" data-club="${esc(c.name)}" data-q="${esc(`${c.name} ${placeOf(c.where)}`.toLowerCase())}">
      <div><div class="name">${esc(c.name)}</div><div class="muted small">${esc(placeOf(c.where))}</div></div><span class="chev">›</span></button>`).join("")}</div>
    <p id="cnone" class="muted center" hidden>Nothing matches.</p>`, { back: "#me/settings", bell: false });
  const q = document.getElementById("cq");
  q.addEventListener("input", () => {
    const t = q.value.toLowerCase().trim();
    let shown = 0;
    document.querySelectorAll("#clubs button").forEach(b => { const on = !t || b.dataset.q.includes(t); b.style.display = on ? "" : "none"; if (on) shown++; });
    document.getElementById("cnone").hidden = !!shown;
  });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "add" && await askSheet({ club: q.value.trim() })) return courses();
    if (b.dataset.act !== "fix") return;
    const club = clubs.find(c => c.name === b.dataset.club);
    if (await askSheet({ kind: "update", club: club.name, course: club.courses.length === 1 ? club.courses[0].slug : null })) courses();
  });
  A.api("/account/requests").then(({ requests }) => {
    const slot = document.getElementById("reqslot");
    if (slot && requests.length) slot.innerHTML = `<h2>Your requests</h2><div class="list">${requests.map(r => `<div><div><div class="name">${esc(r.club)}${r.kind === "update" ? " · a change" : ""}</div>
      <div class="muted small">${STATUS[r.status]} · ${esc(ago(r.updated))}${r.reply ? ` · “${esc(r.reply)}”` : ""}</div></div></div>`).join("")}</div>`;
  }).catch(() => {});
}
