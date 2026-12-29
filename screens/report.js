// Reporting a name, a society or a card to Hagolf's admins, and the way from a card, a society or an event to the
// people on it, whose own pages have Report and Block.
import * as S from "../store.js";
import * as A from "../auth.js";
import * as F from "../social.js";
import { REASONS } from "../reasons.js";
import { esc, go, toast, sheet, formSheet, avatar, ICONS } from "../ui.js";

const MAIL = "support@hagolf.app";
const THING = { person: "this person", society: "this society", card: "this card" };

/** Asks why and sends it. `what` is {kind, id} for something of mine to read, or {kind, token} for a page a link opened. */
export async function reportSheet(what, name) {
  const [v, fd] = await formSheet({ title: `Report ${name || THING[what.kind]}`, lead: "Hagolf's admins read it. Nobody else is told.",
    body: `<label>What is wrong?<select name="reason" required><option value="">Choose</option>${Object.entries(REASONS).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select></label>
      <label>Anything to add<textarea name="note" rows="2" maxlength="500"></textarea></label>`,
    actions: [{ label: "Report", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }],
    check: (act, f) => act === "ok" && !f.get("reason") ? "Choose what is wrong" : null });
  if (v !== "ok") return;
  try { await F.report({ ...what, reason: fd.get("reason"), note: fd.get("note") }); toast("Reported"); } catch (e) { toast(e.message, 5000); }
}

/** The accounts on these seats, once each, without mine. */
export const accountsOn = seats => [...new Map(seats.filter(x => x.account && x.account !== S.myAccount()).map(x => [x.account, x])).values()];

/** The row for a ⋯ menu, when there is anything to report or anybody to block. */
export const reportRow = shown => A.signedIn() && shown ? `<button data-sheet="report"><span class="lead">${ICONS.flag}<div><div class="name">Report or block</div></div></span><span class="chev">›</span></button>` : "";

/** The thing itself (when it is somebody else's) and everybody on it with an account: the thing is reported here, a person on their own page. */
export async function reportWhat(thing, people) {
  const v = await sheet({ title: "Report or block", body: `<div class="list">
      ${thing ? `<button data-sheet="thing"><span class="lead">${thing.kind === "society" ? ICONS.leagues : ICONS.card}<div><div class="name">${esc(thing.name)}</div><div class="muted small">${THING[thing.kind]}</div></div></span><span class="chev">›</span></button>` : ""}
      ${people.map(p => `<button data-sheet="${esc(p.account)}"><span class="lead">${avatar(p.name, "", F.lookOf(p.account))}<div><div class="name">${esc(p.name)}</div></div></span><span class="chev">›</span></button>`).join("")}
    </div>`, actions: [{ label: "Cancel", value: "no" }] });
  if (v === "thing") return reportSheet({ kind: thing.kind, id: thing.id }, thing.name);
  if (people.some(p => p.account === v)) go(`#person/${v}`);
}

/** The foot of a page a link opened: signed in it is a report, signed out a mail, since a report needs somebody behind it. */
export const publicReport = () => A.signedIn() ? ` <button class="linkish" data-act="report">Report</button>`
  : ` <a href="mailto:${MAIL}?subject=${encodeURIComponent("Report on Hagolf")}&body=${encodeURIComponent(location.href)}">Report</a>`;
