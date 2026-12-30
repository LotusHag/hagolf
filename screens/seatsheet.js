// The sheets of the new round page: the game, what it counts for, the round's own options, and one player's rare things.
import * as S from "../store.js";
import * as Mo from "../model.js";
import { esc, sheet, confirmSheet, firstName, teeColor } from "../ui.js";
import { fmtHcp } from "../model.js";
import { brandField } from "./partner.js";
import { readsMatches, isMajors } from "./formats.js";
import { runsIt } from "./rights.js";
import { pchOf } from "./liveboard.js";
import { sidedMatch, hiShown, typedHi, setTypedHi, chOk, HI_RANGE, CH_RANGE } from "./seating.js";
import { seatInfo, takeOff, teamsChanged } from "./players.js";

// ---------------------------------------------------------------- the game
/** The games on the switch, and how wide each stands; the rest are behind More, which is named after the one being played. */
export const GAMES = [["stableford", "Stableford", 1.3], ["match", "Match", 0.95], ["scramble", "Scramble", 1.2], ["more", "More", 0.95]];
const MORE = Mo.PLAY_KINDS.filter(k => !GAMES.some(g => g[0] === k.key));
const MORE_WORD = { scramblematch: "2 teams", groupmatch: "Groups" };

/** The switch: the games in one bar, the one being played filled in. */
export function gameSwitch(format) {
  const kind = Mo.kindOf(format), on = Math.max(0, GAMES.findIndex(g => g[0] === (MORE_WORD[kind] ? "more" : kind)));
  const all = GAMES.reduce((a, g) => a + g[2], 0), before = GAMES.slice(0, on).reduce((a, g) => a + g[2], 0);
  const word = ([key, label]) => key === "more" && MORE_WORD[kind] || (key === "stableford" && format === "stroke" ? "Strokes" : label);
  return `<div class="sw games" role="group" aria-label="The game" style="--cols:${GAMES.map(g => `${g[2]}fr`).join(" ")};--x:${(before / all).toFixed(4)};--w:${(GAMES[on][2] / all).toFixed(4)}">${GAMES.map((g, i) =>
    `<button data-act="game" data-k="${g[0]}" class="${i === on ? "on" : ""}" aria-pressed="${i === on}">${word(g)}</button>`).join("")}<i aria-hidden="true"></i></div>`;
}

/** The games behind More; the one picked, or null. */
export const moreGames = format => sheet({ title: "More ways to play", body: `<div class="fmtgrid rows">${MORE.map(k =>
  `<button class="fmttile ${k.key === Mo.kindOf(format) ? "on" : ""}" data-sheet="${k.key}"><b>${esc(k.label)}</b><small>${esc(k.blurb)}</small></button>`).join("")}</div>` });

/** The card turned into another game: sides given out for a match, teams taken apart when the game has none. */
export async function setGame(r, kind) {
  if (Mo.kindOf(r.format) === kind) return;
  const teams = r.entries.filter(e => e.role === "team");
  if (!Mo.isTeamFormat(kind) && teams.length) {
    if (teams.some(t => t.scores.some(v => v !== null)) && !await confirmSheet("Play without teams?", "The teams' scores on this card go.", { label: "Change the game", danger: true })) return;
    for (const t of teams) { S.setTeamMembers(r, t, []); S.removeEntry(r, r.entries.indexOf(t)); }
  }
  r.format = kind;
  S.state.settings.lastFormat = kind;
  S.saveRound(r);
  if (sidedMatch(kind)) r.entries.forEach((e, k) => { if (e.side !== "A" && e.side !== "B") S.setSide(r, e, k % 2 ? "B" : "A"); });
}

// ---------------------------------------------------------------- the societies it counts for
const reads = (r, g) => !Mo.isMatchFormat(r.format) || S.cleanFormats(g.formats).some(readsMatches);
/** The societies this card can count for: a match only where a table reads matches, and majors only for who runs them. */
export const countable = r => r.leagueId ? [] : S.leagues().filter(g => (!isMajors(g) || runsIt(g)) && reads(r, g));
/** The ones it does count for, as the card is being played now. */
export const countsFor = r => S.leaguesOfRound(r.id).filter(g => r.leagueId || reads(r, g));

export async function countsSheet(r) {
  const on = new Set(S.leaguesOfRound(r.id).map(g => g.id)), want = new Set(on);
  const v = await sheet({ title: "Counts for", body: `<div class="radios">${countable(r).map(g => `<label class="radiorow"><input type="checkbox" value="${esc(g.id)}" ${on.has(g.id) ? "checked" : ""}><span><b>${esc(g.name)}</b></span></label>`).join("")}</div>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }],
    onOpen: el => el.addEventListener("change", ev => { if (ev.target.checked) want.add(ev.target.value); else want.delete(ev.target.value); }) });
  if (v !== "ok") return;
  for (const g of countable(r)) if (want.has(g.id) !== on.has(g.id)) S.setLeagueRound(g.id, r.id, want.has(g.id));
}

// ---------------------------------------------------------------- the round's own options
/** Strokes or points inside a way of playing: each row is the format it turns the card into, the first the one a card starts on. */
const HOLES_ON = ["Fewest strokes", "the lower score wins the hole"], HOLES_PTS = ["Most Stableford points", "points against par; two blow-ups halve the hole"];
const VARIANTS = {
  match: ["Each hole goes to", [["match", ...HOLES_ON], ["matchpts", ...HOLES_PTS]]],
  scramble: ["Ranked on", [["scramble", "Net strokes", "the lowest net score wins"], ["scramblepts", "Stableford points", "the most points wins"]]],
  scramblematch: ["Each hole goes to", [["scramblematch", ...HOLES_ON], ["scramblematchpts", ...HOLES_PTS]]],
};

/** Name, date, allowance, and strokes or points; "drop" when the round is given up instead. */
export async function optionsSheet(r, drops) {
  const [head, rows] = VARIANTS[Mo.kindOf(r.format)] || [];
  let f = null;
  const v = await sheet({ title: "This round", body: `<form id="optf">
      ${rows ? `<p class="pickline">${head}</p><div class="card radios">${rows.map(([k, label, sub]) => `<label class="radiorow"><input type="radio" name="fmt" value="${k}" ${r.format === k ? "checked" : ""}><span><b>${label}</b><small>${sub}</small></span></label>`).join("")}</div>` : ""}
      <label>Name<input name="name" maxlength="80" value="${esc(r.name)}"></label>
      <div class="two"><label>Date<input name="date" type="date" value="${esc(r.date || "")}"></label>
      ${Mo.isMatchFormat(r.format) ? "" : `<label>Allowance<select name="allow">${[100, 95, 90, 85, 75].map(a => `<option value="${a}" ${Number(r.allowance) === a ? "selected" : ""}>${a}%</option>`).join("")}</select></label>`}</div>
      ${brandField("rbrand", r.brand || null)}
    </form>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(drops ? [{ label: r.status === "done" ? "Delete this round" : "Discard this round", value: "drop", kind: "danger" }] : [])],
    onOpen: el => {
      const form = el.querySelector("#optf"), keep = () => { f = new FormData(form); };
      form.addEventListener("input", keep); form.addEventListener("change", keep); keep();
    } });
  if (v !== "ok") return v;
  r.format = f.get("fmt") || r.format;
  r.name = String(f.get("name") || "").trim().slice(0, 80) || r.name;
  r.date = f.get("date") || r.date;
  if (f.get("allow") !== null) r.allowance = Number(f.get("allow")) || 100;
  if (f.get("rbrand") !== null) r.brand = f.get("rbrand") || null;
  S.saveRound(r);
  return v;
}

// ---------------------------------------------------------------- one player, the rare things
/** Why a fixture card's index, tee, start hole and rating cannot be changed here. */
export const FIXED_WHY = "Indexes, tees, start holes and ratings are the society's: they are set on its site.";
/** Why they cannot on an event's card whoever runs it set them on. */
export const GUEST_WHY = "Indexes, tees, start holes and ratings are set by whoever runs the event.";
/** `why` says why the seat's tee, start, rating and group are fixed here (none: they are not); `hiOff`, the index too. */
export async function playerSheet(r, c, shown, why = null, hiOff = false) {
  const fixed = !!why;
  let e = shown;
  const tees = Object.keys(c.tees);
  const info = seatInfo(r, c, e);
  const ov = pchOf(r, e);
  // a fixture's groups and field are its flights: a golfer is taken off, or moved, on the society's site
  const showGroups = !fixed && (r.entries.length > 4 || r.entries.some(x => (x.group || 1) > 1));
  const v = await sheet({ title: e.name, lead: Mo.isMatchFormat(r.format) ? "Match play: no handicap" : info.error ? info.error : `Course handicap ${fmtHcp(info.ch)}, plays off ${fmtHcp(info.ph)}`, body: `<form id="psf">
      ${Mo.isMatchFormat(r.format) ? "" : `<div class="two"><label>Handicap index <span class="muted">(empty: none yet)</span><input name="hi" inputmode="decimal" value="${esc(hiShown(e))}" ${hiOff ? "disabled" : ""}></label>
        ${fixed ? "" : `<label>Course hcp <span class="muted">(club table)</span><input name="pch" inputmode="numeric" value="${ov ?? ""}" placeholder="worked out"></label>`}</div>`}
      ${c.unlisted ? "" : `<p class="pickline">Tee</p><div class="tees">${tees.map(t => `<label class="tee ${t === e.tee ? "on" : ""}" style="--c:${teeColor(t)}"><input type="radio" name="tee" value="${esc(t)}" ${t === e.tee ? "checked" : ""} ${fixed ? "disabled" : ""} hidden><i></i></label>`).join("")}</div>`}
      <div class="two"><label>Starts at<select name="from" ${fixed ? "disabled" : ""}>${c.par.map((_, k) => `<option value="${k + 1}" ${(e.fromHole || 1) === k + 1 ? "selected" : ""}>Hole ${c.first_hole + k}</option>`).join("")}</select></label>
        <label>Tees rated for<select name="gender" ${fixed ? "disabled" : ""}><option value="m" ${e.gender !== "f" ? "selected" : ""}>Men</option><option value="f" ${e.gender === "f" ? "selected" : ""}>Women</option></select></label></div>
      ${fixed ? `<p class="muted small">${esc(why)}</p>` : ""}
      ${showGroups ? `<label>Group<input name="grp" inputmode="numeric" maxlength="2" value="${e.group || 1}"></label>` : ""}
      <label class="switchrow"><input type="checkbox" name="track" ${e.trackStats ? "checked" : ""}> Keep putts, fairways and the rest for ${esc(firstName(e.name))}</label>
    </form>`,
    actions: [{ label: "Done", value: "ok", kind: "primary" }, ...(fixed ? [] : [{ label: `Take ${firstName(e.name)} off the card`, value: "remove", kind: "danger" }])],
    check: (v, el) => {
      if (v !== "ok") return null;
      const f = new FormData(el.querySelector("#psf")), raw = String(f.get("pch") || "").trim();
      if (f.get("hi") !== null && Number.isNaN(typedHi(f.get("hi")))) return `${HI_RANGE}; empty for none`;
      return f.get("pch") !== null && raw !== "" && raw !== String(ov ?? "") && !chOk(Number(raw)) ? CH_RANGE : null;
    },
    onOpen: el => {
      el.querySelectorAll(".tees input").forEach(i => i.addEventListener("change", () => el.querySelectorAll(".tees .tee").forEach(t => t.classList.toggle("on", t.querySelector("input").checked))));
      const keep = () => { window.__ps = new FormData(el.querySelector("#psf")); };
      el.addEventListener("change", keep); el.addEventListener("input", keep); keep();
    } });
  const f = window.__ps;
  window.__ps = null;
  e = r.entries.find(x => x.playerId === shown.playerId);   // looked up again: the card may have moved on while the sheet was open
  if (!e) return;
  if (v === "remove" && !fixed) {
    if (e.scores.every(s => s === null) || await confirmSheet(`Take ${e.name} off?`, "Their scores on this card go too.", { label: "Take off", danger: true })) {
      takeOff(r, c, e);
    }
    return;
  }
  if (v !== "ok" || !f) return;
  if (f.get("hi") !== null) setTypedHi(r, e, f.get("hi"));
  // a disabled field is not in the form: a fixture's tee, start hole and rating stay as the society set them
  if (!fixed) {
    if (f.get("tee")) e.tee = f.get("tee");
    e.fromHole = Number(f.get("from")) || 1;
    e.gender = f.get("gender") === "f" ? "f" : "m";
  }
  if (f.get("grp") !== null) e.group = Math.min(40, Math.max(1, Math.floor(Number(f.get("grp")) || 1)));   // the server takes groups 1..40
  e.trackStats = f.get("track") === "on";
  const raw = String(f.get("pch") || "").trim();
  // only a number typed here is written: a match sheet has no such box, and Done on a box left as it was must not wipe
  // the club table. A finished card keeps its own number on the seat and never writes the club table.
  if (!fixed && f.get("pch") !== null && raw !== String(ov ?? "")) {
    const n = raw === "" ? null : Number(raw);
    if (r.status === "done") e.courseHandicap = n;
    else { e.courseHandicap = null; S.setPch(e.contactId || e.playerId, r.course, e.tee, n); }
  }
  S.saveEntry(r, e);
  teamsChanged(r, c);
}
