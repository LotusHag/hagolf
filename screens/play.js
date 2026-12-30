// Where? The course played last time first, then any club by name or by distance; a club of nines opens a small sheet
// for the loop. A new round opens on the last course with this one tap away, so Where? comes first only for a
// society's day, an event, or somebody who never played.
import { brandForCourse } from "../brand.js";
import * as S from "../store.js";
import { page, bind, esc, go, ui, plural, courseTitle, courseBy, sheet, ICONS, shortDate as uiShortDate } from "../ui.js";
import { dayCardId, joinDay } from "./together.js";
import { seriesCourse, playedMajor } from "./series.js";
import { siteOf, offeredFormat } from "./formats.js";
import { courseSwaps } from "./players.js";
import { seat } from "./seating.js";
import { teeFor } from "../flights.js";

// ---------------------------------------------------------------- where the clubs are
const REGION = (() => { try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; } })();
const countryName = code => { try { return (REGION && REGION.of(String(code).toUpperCase())) || code; } catch { return code; } };
export const placeOf = w => [w && w.town, w && w.country ? countryName(w.country) : ""].filter(Boolean).join(", ");

function kmApart(a, b) {
  const r = Math.PI / 180, R = 6371;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function clubList() {
  const out = new Map();
  for (const c of S.courses()) {
    if (!out.has(c.name)) out.set(c.name, { name: c.name, where: null, courses: [] });
    const club = out.get(c.name);
    club.courses.push(c);
    if (!club.where && c.where && (c.where.lat || c.where.town)) club.where = c.where;
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export const here = { lat: null, lng: null, asked: false, denied: false };

export function askWhereIAm(then) {
  if (!navigator.geolocation) { here.denied = true; return then(); }
  here.asked = true;
  then();
  navigator.geolocation.getCurrentPosition(
    p => { here.lat = p.coords.latitude; here.lng = p.coords.longitude; here.denied = false; then(); },
    () => { here.denied = true; here.asked = false; then(); },
    { timeout: 8000, maximumAge: 300000 });
}

// ---------------------------------------------------------------- nines
const ninesOf = club => S.courses().filter(c => c.name === club && (c.nines || []).length === 1);
// a club's courses that are not its nines nor made of them: a par-3 course beside the loops
const othersOf = club => S.courses().filter(c => c.name === club && !(c.nines || []).length);
const comboOf = (club, a, b) => S.courses().find(c => c.name === club && (c.nines || []).length === 2 && c.nines[0] === a && c.nines[1] === b) || null;
export const nineName = slug => { const c = courseBy(slug); return c ? (c.loop || c.name).replace(/, 9 holes$/, "") : slug; };

/** A club of nines: 9 or 18, then the first nine, then the second, all in one sheet that resolves to a course. */
async function ninesSheet(club) {
  const nines = ninesOf(club), others = othersOf(club);
  const st = { holes: 18, first: null };
  return sheet({
    title: club, lead: "Which way round did you walk it?", body: `<div id="nbody"></div>`,
    onOpen: (el, close) => {
      const draw = () => {
        const chip = (c, act, on = false, sub = `par ${c.course_par}`) => `<button class="pchip ${on ? "on" : ""}" data-n="${act}" data-slug="${esc(c.slug)}"><span>${esc(nineName(c.slug))}</span><small>${esc(sub)}</small></button>`;
        let inner = `<div class="filter"><button data-n="h9" class="${st.holes === 9 ? "on" : ""}">9 holes</button><button data-n="h18" class="${st.holes === 18 ? "on" : ""}">18 holes</button></div>`;
        if (st.holes === 9) inner += `<p class="pickline">Which nine?</p><div class="chips-wrap">${nines.map(c => chip(c, "nine")).join("")}</div>`;
        else if (!st.first) inner += `<p class="pickline">First nine</p><div class="chips-wrap">${nines.map(c => chip(c, "first")).join("")}</div>`;
        else {
          const rest = nines.filter(c => c.slug !== st.first && comboOf(club, st.first, c.slug));
          inner += `<p class="pickline">First nine</p><div class="chips-wrap">${chip(courseBy(st.first), "clear", true)}</div>
            <p class="pickline">Then</p><div class="chips-wrap">${rest.map(c => { const x = comboOf(club, st.first, c.slug); return chip(c, "second", false, `par ${x.course_par}${(x.notes || []).length ? ", worked out" : ""}`); }).join("")}</div>`;
        }
        if (others.length) inner += `<p class="pickline">Also here</p><div class="chips-wrap">${others.map(c => chip(c, "other", false, `${c.n} holes, par ${c.course_par}`)).join("")}</div>`;
        el.querySelector("#nbody").innerHTML = inner;
      };
      draw();
      el.addEventListener("click", ev => {
        const b = ev.target.closest("[data-n]");
        if (!b) return;
        const n = b.dataset.n;
        if (n === "h9") st.holes = 9, st.first = null;
        else if (n === "h18") st.holes = 18, st.first = null;
        else if (n === "first") st.first = b.dataset.slug;
        else if (n === "clear") st.first = null;
        else if (n === "nine" || n === "other") return close(b.dataset.slug);
        else if (n === "second") { const c = comboOf(club, st.first, b.dataset.slug); return close(c ? c.slug : null); }
        draw();
      });
    },
  });
}

/** A club of several fixed courses: which one. */
async function coursesSheet(club) {
  const cs = S.courses().filter(c => c.name === club);
  return sheet({ title: club, body: `<div class="list">${cs.map(c => `<button data-sheet="${esc(c.slug)}"><div><div class="name">${esc(c.loop || c.name)}</div><div class="muted small">${c.n} holes, par ${c.course_par}</div></div><span class="chev">›</span></button>`).join("")}</div>` });
}

/** The courses this phone has played, newest first, with the date of that round. */
function playedBefore(limit = 4) {
  const when = new Map();
  for (const r of S.rounds()) if (!when.has(r.course)) when.set(r.course, r.date || "");
  for (const s of S.state.settings.recentCourses || []) if (!when.has(s)) when.set(s, "");
  const all = S.courses();
  return [...when].map(([slug, date]) => ({ c: all.find(x => x.slug === slug), date })).filter(x => x.c).slice(0, limit);
}

const shortDate = d => { const t = d ? new Date(d + "T12:00:00") : null; return t && !isNaN(t) ? uiShortDate(d) : ""; };

// ---------------------------------------------------------------- Where?
export function newRound(slug = null, rid = null) {
  if (slug === "unlisted") return unlistedForm();
  // #new/swap/<round>: a club tapped by mistake, put right on the card already made
  const swap = slug === "swap" && S.getRound(rid) && courseSwaps(S.getRound(rid)) ? S.getRound(rid) : null;
  if (slug && !swap) return startRound(slug);
  const own = !swap && !ui.dayLeague && !ui.eventFor, draft = own && (S.heldDraft() || newDraft((playedBefore(1)[0] || {}).c));
  if (draft) return go(`#players/${draft.id}`);
  const pick = s => swap ? swapCourse(swap, s) : startRound(s);
  const unlisted = own || !!swap?.draft;
  const clubs = clubList();
  const near = here.lat !== null;
  const rec = playedBefore();
  const nines = new Map();
  for (const c of S.courses()) if ((c.nines || []).length === 1) nines.set(c.name, (nines.get(c.name) || 0) + 1);
  const clubRow = club => {
    const k = nines.get(club.name) || 0;
    const also = k >= 2 ? othersOf(club.name).length : 0;
    const what = k >= 2 ? `${plural(k, "nine")}, 9 or 18 holes${also ? `, ${plural(also, "other course")}` : ""}`
      : club.courses.length === 1 ? `${club.courses[0].n} holes, par ${club.courses[0].course_par}` : plural(club.courses.length, "course");
    const w = club.where;
    const away = near && w && w.lat ? kmApart(here, w) : null;
    return { away, html: `<button class="course" data-act="pick-club" data-club="${esc(club.name)}"
      data-q="${esc((club.name + " " + placeOf(w) + " " + club.courses.map(c => c.loop).join(" ")).toLowerCase())}">
      <div><div class="name">${esc(club.name)}</div><div class="muted small">${placeOf(w) ? esc(placeOf(w)) + ", " : ""}${what}</div></div>
      ${away !== null ? `<span class="away num">${Math.round(away)} km</span>` : ""}<span class="chev">›</span></button>` };
  };
  let rows = clubs.map(clubRow);
  if (near) rows = rows.sort((a, b) => (a.away ?? 1e9) - (b.away ?? 1e9));
  page("Where?", `
    ${rec.length ? `<h2>Played lately</h2><div class="list">${rec.map(({ c, date }) => `<button class="course" data-act="pick-course" data-slug="${esc(c.slug)}">
      <div><div class="name">${esc(courseTitle(c))}</div><div class="muted small">${date ? `last played ${esc(shortDate(date))}` : `${c.n} holes, par ${c.course_par}`}</div></div><span class="chev">›</span></button>`).join("")}</div>` : ""}
    <input id="q" class="search" placeholder="Search club or town" value="${esc(ui.courseQ || "")}" autocomplete="off">
    ${navigator.geolocation && !near && !here.denied ? `<button class="btn soft wide" data-act="near">${here.asked ? "Finding you…" : "Clubs near me"}</button>` : ""}
    ${near ? `<h2>Near you</h2>` : ""}
    <div class="list" id="courses">${rows.map(x => x.html).join("")}</div>
    <p id="cnone" class="muted center" hidden>Nothing matches.${!unlisted ? "" : ` <a href="#new/unlisted">Not listed? Play it anyway ›</a>`}</p>
    ${!unlisted ? "" : `<div class="list" id="unl"><a href="#new/unlisted"><span class="lead">${ICONS.plus}<div><div class="name">Not listed? Play it anyway</div><div class="muted small">Fill in each hole's par as you play it</div></div></span><span class="chev">›</span></a></div>`}`,
    { back: swap ? `#players/${swap.id}` : "#home", sub: swap ? "" : ui.eventFor ? ui.eventFor.label || "New event"
        : ui.dayLeague && S.getLeague(ui.dayLeague) ? `${S.getLeague(ui.dayLeague).name}, today` : "" });

  const q = document.getElementById("q");
  const apply = () => {
    const t = (ui.courseQ || "").toLowerCase().trim();
    let shown = 0;
    document.querySelectorAll("#courses .course").forEach(b => { const on = !t || (b.dataset.q || "").includes(t); b.style.display = on ? "" : "none"; if (on) shown++; });
    document.getElementById("cnone").hidden = !!shown;
    // searching, the way round a club that is not listed comes up to meet it; nothing found, the line above says it
    const unl = document.getElementById("unl");
    if (!unl) return;
    unl.hidden = !shown;
    if (t) q.after(unl); else document.getElementById("cnone").after(unl);
  };
  q.addEventListener("input", () => { ui.courseQ = q.value; apply(); });
  apply();
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "near") return askWhereIAm(() => { if (location.hash === (swap ? `#new/swap/${swap.id}` : "#new")) newRound(slug, rid); });
    if (act === "pick-course") return pick(b.dataset.slug);
    if (act === "pick-club") {
      const club = b.dataset.club;
      const slug = ninesOf(club).length ? await ninesSheet(club)
        : S.courses().filter(c => c.name === club).length > 1 ? await coursesSheet(club)
        : (S.courses().find(c => c.name === club) || {}).slug;
      if (slug) pick(slug);
    }
  });
}

/** I am on my own card from the start, with my account on the seat; with no index yet, off 54 on this card. */
function addMe(r, c) {
  const me = S.me();
  if (me) seat(r, c, me, S.currentIndex(me), S.myAccount());
}

/** A card with nothing scored put on another course, everyone on it. */
function moveCard(r, slug, was, c, name = null) {
  const tees = Object.keys(c.tees), blank = () => new Array(c.n).fill(null);
  if (name || !was || was.unlisted || r.name === was.name) r.name = name || c.name;
  r.course = slug;
  r.defaultTee = tees.includes("yellow") ? "yellow" : tees[0];
  r.brand = (brandForCourse(slug) || {}).id || null;
  S.saveRound(r);
  if (!c.unlisted) S.noteRecentCourse(slug);
  if (was && was.unlisted) S.removeCourse(was.slug);
  for (const e of r.removed) Object.assign(e, { scores: blank(), scoreTs: blank(), stats: blank(), statsTs: blank() });
  for (const e of r.entries) {
    Object.assign(e, { scores: blank(), scoreTs: blank(), stats: blank(), statsTs: blank(), fromHole: e.fromHole > c.n ? 1 : e.fromHole, courseHandicap: null });
    e.tee = teeFor(c, e.gender, S.lastTee(e.contactId || e.playerId, slug, tees) || r.defaultTee);
    S.saveEntry(r, e);
  }
}

/** The same card on the club meant: its holes, tees and course handicaps come from the new course, its name too unless it was renamed. */
function swapCourse(r, slug) {
  const was = courseBy(r.course), c = courseBy(slug);
  if (!c || !courseSwaps(r)) return go(`#players/${r.id}`);
  if (slug !== r.course) moveCard(r, slug, was, c);
  go(`#players/${r.id}`);
}

/** The card a new round is set up on, with me on it; it is nobody else's until Start. */
function newDraft(c, name = null) {
  if (!c) return null;
  const tees = Object.keys(c.tees);
  S.dropDrafts();
  const r = S.createRound({ course: c.slug, name: name || c.name, date: S.today(), defaultTee: tees.includes("yellow") ? "yellow" : tees[0],
    allowance: 100, brand: (brandForCourse(c.slug) || {}).id || null, format: offeredFormat(S.state.settings.lastFormat), draft: true });
  addMe(r, c);
  S.save();
  return r;
}

/** A course picked: my own card is a draft on it; a society's day is made at once, as others join it. */
export function startRound(slug, { leagueId = ui.dayLeague || null, id = null } = {}) {
  const c = courseBy(slug);
  if (!c) return go("#new");
  const major = !!ui.dayMajor;
  ui.dayLeague = null;
  ui.dayMajor = false;
  if (ui.eventFor) return seriesCourse(slug);
  if (!leagueId) { ui.courseQ = ""; const r = newDraft(c); go(`#players/${r.id}`); return r; }
  // a society's day is one card: every phone that starts it for this loop today lands on the same id, and an
  // event planned for it is that card
  const planned = S.rounds().find(r => r.leagueId === leagueId && r.date === S.today() && r.course === slug && r.status !== "done");
  if (planned) { if (planned.event) go(`#event/${planned.id}`); else joinDay(planned.id); return planned; }
  id = id || dayCardId(leagueId, S.today(), slug);
  if (S.getRound(id)) { joinDay(id); return S.getRound(id); }
  const tees = Object.keys(c.tees);
  const r = S.createRound({ course: slug, name: c.name, date: S.today(), defaultTee: tees.includes("yellow") ? "yellow" : tees[0],
    allowance: 100, brand: (brandForCourse(slug) || {}).id || null, format: S.state.settings.lastFormat || "stableford", leagueId, id });
  S.setLeagueRound(leagueId, r.id, true, major || undefined);
  // a society with a site makes its draft from an event: the day's card gets one, as a day made a major once played does
  if (major && siteOf(S.getLeague(leagueId))) playedMajor(leagueId, r.name, [r]);
  addMe(r, c);
  S.save();
  ui.courseQ = "";
  go(`#players/${r.id}`);
  return r;
}

function unlistedForm() {
  const st = ui.unlisted || (ui.unlisted = { holes: 18, name: (ui.courseQ || "").trim() });
  page("Unlisted course", `
    <div class="filter"><button data-act="holes" data-v="9" class="${st.holes === 9 ? "on" : ""}">9 holes</button><button data-act="holes" data-v="18" class="${st.holes === 18 ? "on" : ""}">18 holes</button></div>
    <div class="card"><label style="margin-top:0">Where is it? <span class="muted">(optional)</span><input id="rname" value="${esc(st.name || "")}" placeholder="The course, or anything you like"></label></div>`,
  { back: "#new", bar: `<button class="btn primary" data-act="create-unlisted">Next</button>` });
  bind(ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    st.name = document.getElementById("rname").value;
    if (b.dataset.act === "holes") { st.holes = Number(b.dataset.v); return unlistedForm(); }
    if (b.dataset.act !== "create-unlisted") return;
    const name = st.name.trim() || "Unlisted course", held = S.heldDraft(), c = courseBy(S.unlistedCourse(st.holes));
    if (held) moveCard(held, c.slug, courseBy(held.course), c, name);
    const r = held || newDraft(c, name);
    ui.unlisted = null;
    ui.courseQ = "";
    go(`#players/${r.id}`);
  });
}

/** Old links: the Play tab and the list of loops. */
export function play() { go("#home"); }
export function loops() { go("#new"); }
