// Reading an old paper scorecard: photographed one card at a time and laid end to end. Courses themselves are the
// operator's, pushed from the course files; nothing here adds one.
import { brandField } from "./partner.js";
import { brandForCourse } from "../brand.js";
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import { page, bind, esc, go, toast, sheet, plural, courseTitle, tip, ICONS, ui, parseHI, hiOk } from "../ui.js";
import { fmtIndex, UNLISTED_TEE } from "../model.js";

/** What a failed scan means to the golfer holding the phone, from the Worker's status and words. */
export function scanTrouble(status, msg = "") {
  const quota = /used its (\d+) scans/.exec(msg);
  if (quota) return `You have used this month's ${quota[1]} scans. More come on the 1st.`;
  if (status === 429) return "That is a lot of scans in a short while. Try again in an hour.";
  if (status === 503) return "Reading photos is not switched on for this server yet.";
  if (status === 401) return "Sign in to read a scorecard.";
  if (status === 422) return "This photo could not be read as a scorecard. Try one taken straight on, in good light.";
  if (status === 400 || status === 413) return "This photo could not be sent. Take it again here, or pick another.";
  return msg || "The card could not be read just now; try again in a minute.";
}

export async function scanImage(cfg, b64, mime, holes, par, names) {
  // signed in, the scan is counted against this account's quota, not the shared key's
  let res;
  try {
    res = await fetch(`${cfg.url}/functions/v1/scan-card`, { method: "POST", headers: { apikey: cfg.anonKey, Authorization: `Bearer ${(await A.bearer()) || cfg.anonKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ image: b64, mime, holes, par, names }) });
  } catch (e) { throw new Error("The card is read online, and there is no connection. Try again when you have signal."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(scanTrouble(res.status, data.error || data.message || ""));
  return data;
}
async function downscale(file, max = 1400) {
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch (e) { throw new Error("This phone cannot open that photo (a HEIC photo, perhaps). Take the photo here, or pick a JPEG or PNG."); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  cv.getContext("2d").drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();
  const blob = cv.convertToBlob ? await cv.convertToBlob({ type: "image/jpeg", quality: 0.8 }) : await new Promise(res => cv.toBlob(res, "image/jpeg", 0.8));
  const b64 = await new Promise(res => { const rd = new FileReader(); rd.onload = () => res(rd.result.split(",")[1]); rd.readAsDataURL(blob); });
  return { b64, blob };
}

// ---------------------------------------------------------------- scan an old scorecard
/** Whether this account lets its photos go to be read: true, false, or null when it was never asked on this phone. */
export const scanAnswer = () => { const a = S.state.settings.scanPhotos; return a && a.by === S.myAccount() ? a.ok : null; };
export const answerScan = ok => S.setSetting("scanPhotos", { by: S.myAccount(), ok });

// Everything typed or picked lives here, never only in the page, since any change of course or holes draws it again.
const fresh = () => ({ cards: [], busy: false, courseSlug: null, date: null, name: null, brand: undefined });
const scanState = fresh();
const UNLISTED = "unlisted";

// The club's name as the card prints it, matched on its telling words: "het" or "golfclub" alone matches half the country.
const FILLER = new Set(["het", "de", "den", "van", "the", "and", "en", "golf", "golfclub", "golfbaan", "golfpark", "club", "country", "gc", "gcc", "baan", "holes"]);
const tellingWords = s => String(s || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !FILLER.has(w));
export function courseByCardName(name, list) {
  const want = tellingWords(name);
  let best = null, top = 0;
  for (const c of list) {
    const have = new Set(tellingWords(`${c.name} ${c.loop || ""}`));
    const k = want.filter(w => have.has(w)).length;
    if (k > top) { top = k; best = c; }
  }
  return best;
}

/**
 * The course a scan is of, once its first card is read: the one the card names when it has at least the holes read
 * so far (two nines of an 18-hole course start with nine). A card whose club is not recognised is left for the scorer.
 */
export function guessScanCourse(cardName, total, all) {
  const fits = all.filter(c => c.n >= total && (c.n === 9 || c.n === 18));
  return cardName ? courseByCardName(cardName, fits) : null;
}

/** Whether a name with an initial in it ("anna a", "a albers") is short for this full one, word by word in order. */
function abbreviates(k, full) {
  const w = k.split(" "), f = full.split(" ");
  const fits = (a, b) => a === b || (a.length === 1 && b[0] === a);
  if (!w.some(x => x.length === 1) || !fits(w[0], f[0])) return false;
  let i = 1;
  for (const x of f.slice(1)) if (i < w.length && fits(w[i], x)) i++;
  return i === w.length;
}

/**
 * The roster golfer a row's name is, when exactly one golfer goes by it, or else when exactly one golfer's name it
 * shortens to initials (a card says "Anna A."); two that fit are left to the scorer.
 */
export function rosterMatch(name, players, nameKey) {
  const k = name ? nameKey(name) : "";
  if (!k) return null;
  const keys = p => [nameKey(p.name), ...(p.aliases || [])];
  const hits = players.filter(p => keys(p).includes(k));
  if (hits.length) return hits.length === 1 ? hits[0] : null;
  const short = players.filter(p => p.name !== REMOVED && keys(p).some(full => abbreviates(k, full)));
  return short.length === 1 ? short[0] : null;
}

// a golfer erased from Hagolf is a placeholder on old cards, never a name to match a card against
const REMOVED = "Removed player";

/** What the reader is told to expect of the next card: the holes still to read of the course picked, and their pars. */
export function expectNext(course, covered) {
  if (!course) return { holes: null, par: [] };
  const left = course.n - covered;
  const holes = covered && left > 0 ? Math.min(9, left) : course.n;
  return { holes, par: (course.par || []).slice(covered && left > 0 ? covered : 0, (covered && left > 0 ? covered : 0) + holes) };
}

// the index a golfer plays off today, as a card's box wants it
const indexOf = p => { const hi = S.currentIndex(p); return hi === null || hi === undefined ? "" : fmtIndex(Number(hi)); };

export function scan() {
  const cfg = Y.config();
  const all = S.courses();
  const st = scanState;
  if (!cfg) return page("Scan a scorecard", `<div class="banner warn">Scanning reads the card on Hagolf's server, and this phone is not connected to it.</div>`, { back: "#new" });
  const recent = (S.state.settings.recentCourses || [])[0];
  const players = S.players().sort((a, b) => a.name.localeCompare(b.name));
  const covered = st.cards.reduce((a, c) => a + c.holes, 0);
  const offsets = st.cards.map((_, k) => st.cards.slice(0, k).reduce((a, c) => a + c.holes, 0));
  const fits = all.filter(c => c.n === 9 || c.n === 18);
  const unlisted = st.courseSlug === UNLISTED;
  // a club not on the list is played as one of its own, as many holes as the cards have, its pars filled in on the card
  const course = unlisted ? { unlisted: true, n: covered === 9 || covered === 18 ? covered : null, tees: { [UNLISTED_TEE]: {} } } : all.find(c => c.slug === st.courseSlug) || null;
  const want = course ? course.n : null;
  const missing = want === null ? null : want - covered;
  const tees = course ? Object.keys(course.tees) : [];
  const dfltTee = tees.includes("yellow") ? "yellow" : tees[0];
  if (course) for (const card of st.cards) for (const row of card.rows) {
    if (row.who === undefined) { row.who = ""; row.isNew = false; }
    if (!tees.includes(row.tee)) { const p = row.who ? S.players().find(x => x.id === row.who) : null; row.tee = (p && !unlisted && S.lastTee(p.id, course.slug, tees)) || dfltTee; }
  }
  const cardBlock = (card, k) => {
    const from = offsets[k] + 1, to = offsets[k] + card.holes;
    return `<h2>Card ${k + 1}${st.cards.length > 1 || missing > 0 ? ` · holes ${from} to ${to}` : ""}</h2>
      ${card.imageUrl ? `<img class="scan-prev" src="${card.imageUrl}" alt="scorecard ${k + 1}">` : ""}
      <label>Holes on this card<select class="choles" data-card="${k}"><option value="9" ${card.holes === 9 ? "selected" : ""}>9</option><option value="18" ${card.holes === 18 ? "selected" : ""}>18</option></select></label>
      ${card.rows.map((row, i) => {
        const tot = row.scores.reduce((a, v) => a + (v || 0), 0);
        const mismatch = row.total !== null && row.total !== undefined && row.total !== tot;
        const chosen = row.isNew || !row.who ? null : players.find(p => p.id === row.who);
        return `<div class="scan-row" data-card="${k}" data-i="${i}">
          <div class="row"><label class="small" style="margin:0"><input type="checkbox" class="use" ${row.use === false ? "" : "checked"}> <b>Row ${i + 1}</b></label><span class="muted small">${tot} entered${row.total !== null && row.total !== undefined ? ` · card says ${row.total}` : ""}</span></div>
          <div class="cells">${row.scores.map((v, h) => `<div><small>${offsets[k] + h + 1}</small><input inputmode="numeric" class="${row.unsure.includes(h) || v === null ? "unsure" : ""}" value="${v === null ? "" : v}" data-h="${h}"></div>`).join("")}</div>
          ${mismatch ? `<div class="warn small" style="margin-top:6px">These holes add up to ${tot}, the card says ${row.total}. Check the yellow cells.</div>` : ""}
          <div class="whorow"><select class="who"><option value="">Who played this row?</option>${players.map(p => `<option value="${p.id}" ${!row.isNew && p.id === row.who ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
          <div class="picked muted small" ${chosen ? "" : "hidden"}>${chosen ? lastOff(chosen) : ""}</div>
          <button type="button" class="btn small rownew"><span class="plus">+</span> Someone new</button>
          <div class="newp" ${row.isNew ? "" : "hidden"}><label style="margin-top:6px">Name<input class="nm" autocapitalize="words" maxlength="80" value="${esc(String(row.name || "").slice(0, 80))}"></label></div>
          <div class="${unlisted ? "" : "two "}rowhcp">${unlisted ? "" : `<label>Tee<select class="rowtee">${tees.map(t => `<option ${t === row.tee ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`}<label>Handicap index<input class="rowhi" inputmode="decimal" placeholder="18,4" value="${esc(row.hi || "")}"></label></div>
        </div>`;
      }).join("")}`;
  };
  const first = st.cards[0];
  // a round is called after its club; one not on the list after the name on the card
  const title = () => String(st.name ?? (unlisted ? first && first.course : course && course.name) ?? "").trim().slice(0, 80);
  const brand = () => st.brand !== undefined ? st.brand : ui.scanBrand || (course && !unlisted && (brandForCourse(course.slug) || {}).id) || null;
  const courseOpts = `<option value="" ${st.courseSlug ? "" : "selected"} disabled>Pick the course</option><option value="${UNLISTED}" ${unlisted ? "selected" : ""}>Not listed</option>`
    + fits.map(c => `<option value="${esc(c.slug)}" ${c.slug === st.courseSlug ? "selected" : ""}>${esc(courseTitle(c))} (${c.n})</option>`).join("");
  const body = st.cards.length ? `
    <h2>The round</h2>
    <label>Course walked<select id="scourse">${courseOpts}</select></label>
    ${!st.courseSlug ? `<div class="banner">${first.course ? `The card says “${esc(first.course)}”, which is not a club on the list.` : "The card does not say which club it is."} Pick the course, or Not listed.</div>`
      : unlisted ? `<div class="banner">${course.n ? "Played as a course that is not on the list: you fill in each hole's par on the card next. Once it is saved, you can ask us to add the club." : `${covered} holes are read; a course that is not on the list is 9 or 18. Start again, or pick a listed course.`}</div>`
      : missing > 0 ? `<div class="banner">${esc(courseTitle(course))} is ${want} holes and ${covered} are read so far. Take the next card: holes ${covered + 1} to ${want}.</div>` : missing < 0 ? `<div class="banner warn">${covered} holes have been read but ${esc(courseTitle(course))} is only ${want}. Pick an 18-hole course, or start again.</div>` : ""}
    <label>Played on<input id="sdate" type="date" value="${esc(st.date || first.date || S.today())}"></label>
    <label>Name of the round<input id="sname" maxlength="80" value="${esc(title())}" placeholder="The club"></label>
    ${brandField("sbrand", brand())}
    <h2>Whose card is this?</h2>
    <p class="muted small">Check the numbers read off the photo${st.cards.length > 1 ? "s" : ""}, then say who each row belongs to.</p>
    ${tip(`<p>The rows are in the order they sit on the card, and a number the reader was unsure of is marked in amber.</p><p>Walked 18 as two cards of nine? Pick the same player on both and the two halves become one round for them. Untick a row to leave that player out.</p>`, "Reading a photographed card")}
    ${st.cards.map(cardBlock).join("")}` : "";
  const label = st.busy ? "Reading the card…" : !st.cards.length ? "Take or choose a photo" : missing > 0 ? `Card ${st.cards.length + 1}: take or choose` : "Scan another photo";
  const sc = (A.account() || {}).scans, off = scanAnswer() === false;
  page("Scan a scorecard", `
    <p class="muted small">An old paper scorecard, laid flat and in good light: photograph it now, or pick a photo you already have. Two cards of nine for one 18-hole round? One after the other.</p>
    ${off ? `<div class="banner">Reading photos is off. Turn it on under <a href="#me/privacy">Privacy</a>, or type the scores in.</div><a class="btn primary big" href="#new">Type the scores in</a>`
      : `<label class="btn primary big filebtn" style="display:flex">${ICONS.camera} ${label}<input id="photo" class="sr" type="file" accept="image/*" ${st.busy ? "disabled" : ""}></label>`}
    ${sc && !off ? `<p class="muted small center">${Math.max(0, sc.quota - sc.used)} of ${sc.quota} scans left this month</p>` : ""}
    ${st.cards.length ? `<button class="btn small" data-act="scan-reset" style="margin-top:8px">Start again</button>` : ""}
    ${body}`, { back: "#play", bar: st.cards.length ? `<button class="btn primary" data-act="scan-create" ${missing === 0 ? "" : "disabled"}>Create round ›</button>` : "" });
  const photo = document.getElementById("photo");
  if (photo) photo.addEventListener("click", async ev => {
    if (scanAnswer()) return;
    ev.preventDefault();
    const v = await sheet({ title: "Send the photo to be read?", lead: "The photo, with the names on it, and the names in your address book go to Anthropic, whose AI reads the scores. Hagolf does not keep the photo.",
      actions: [{ label: "Send my photos", value: "yes", kind: "primary" }, { label: "No, I will type them in", value: "no" }] });
    if (!v) return;
    answerScan(v === "yes");
    if (v === "yes") photo.click(); else go("#new");
  });
  if (photo) photo.addEventListener("change", async ev => {
    const f = ev.target.files[0];
    if (!f) return;
    if (!scanAnswer()) return scan();   // answered no elsewhere, or another account, while the photo was being picked
    st.busy = true; scan();
    try {
      const { b64, blob } = await downscale(f);
      const known = unlisted ? null : all.find(c => c.slug === st.courseSlug) || all.find(c => c.slug === recent) || null;
      const next = expectNext(known, st.courseSlug ? covered : 0);
      const names = [...new Set(S.players().map(p => p.name).filter(n => n && n !== REMOVED))];
      const data = await scanImage(cfg, b64, "image/jpeg", next.holes, next.par, names);
      for (const row of data.rows || []) {
        row.name = String(row.name || "").trim().slice(0, 80);   // a seat's name is 80 at most: a longer one read off a card is refused
        const p = rosterMatch(row.name, players, S.nameKey);
        if (p) { row.who = p.id; row.hi = indexOf(p); }
      }
      st.cards.push({ ...data, imageUrl: URL.createObjectURL(blob) });
      if (!st.courseSlug) st.courseSlug = (guessScanCourse(data.course, st.cards.reduce((a, c) => a + c.holes, 0), all) || {}).slug || null;
      await A.whoami().catch(() => {});   // the month's count went up by one
    } catch (err) { toast(err.message, 6000); }
    st.busy = false; scan();
  });
  const scourse = document.getElementById("scourse");
  if (scourse) scourse.addEventListener("change", () => { st.courseSlug = scourse.value; scan(); });
  const keep = (id, k, evt = "input") => { const el = document.getElementById(id); if (el) el.addEventListener(evt, () => { st[k] = el.value; }); };
  keep("sdate", "date"); keep("sname", "name"); keep("sbrand", "brand", "change");
  document.querySelectorAll(".choles").forEach(sel => sel.addEventListener("change", () => {
    const card = st.cards[Number(sel.dataset.card)], n2 = Number(sel.value);
    card.holes = n2;
    for (const row of card.rows) { row.scores = Array.from({ length: n2 }, (_, h) => row.scores[h] ?? null); row.unsure = row.unsure.filter(h => h < n2); }
    scan();
  }));
  document.querySelectorAll(".scan-row").forEach(el => {
    const row = st.cards[Number(el.dataset.card)].rows[Number(el.dataset.i)];
    const who = el.querySelector(".who"), np = el.querySelector(".newp"), picked = el.querySelector(".picked");
    const teeSel = el.querySelector(".rowtee"), hiBox = el.querySelector(".rowhi");
    const takeFrom = p => {
      hiBox.value = indexOf(p); row.hi = hiBox.value; row.hiTyped = false;
      if (teeSel) { teeSel.value = (course && !unlisted && S.lastTee(p.id, course.slug, tees)) || teeSel.value; row.tee = teeSel.value; }
    };
    el.querySelector(".use").addEventListener("change", ev => { row.use = ev.target.checked; });
    who.addEventListener("change", () => {
      row.isNew = false; row.who = who.value; np.hidden = true; picked.hidden = !who.value;
      const p = players.find(x => x.id === who.value);
      if (p) { picked.textContent = lastOff(p); takeFrom(p); }
    });
    const nm = np.querySelector(".nm");
    hiBox.addEventListener("input", () => { row.hi = hiBox.value; row.hiTyped = true; });
    if (teeSel) teeSel.addEventListener("change", () => { row.tee = teeSel.value; });
    nm.addEventListener("input", () => {
      row.name = nm.value;
      const p = S.findPlayer(nm.value);
      picked.hidden = !p;
      if (!p) return;
      picked.textContent = `Already one of your golfers. ${lastOff(p)}`;
      if (!row.hiTyped) takeFrom(p);
    });
    el.querySelector(".rownew").addEventListener("click", () => { row.isNew = true; row.who = ""; who.value = ""; picked.hidden = true; np.hidden = false; nm.focus(); });
    const tally = el.querySelector(".row .muted");
    el.querySelectorAll(".cells input").forEach(inp => inp.addEventListener("input", () => {
      row.scores[Number(inp.dataset.h)] = inp.value.trim() === "" ? null : Number(inp.value);
      const t = row.scores.reduce((a, v) => a + (v || 0), 0);
      tally.textContent = tally.textContent.replace(/^\d+ entered/, `${t} entered`);
      inp.classList.toggle("unsure", inp.value.trim() === "");
    }));
  });
  bind(ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "scan-reset") { for (const c of st.cards) if (c.imageUrl) URL.revokeObjectURL(c.imageUrl); Object.assign(st, fresh()); return scan(); }
    if (b.dataset.act !== "scan-create" || !course || missing !== 0) return;
    const rows = st.cards.flatMap((card, k) => card.rows.map((row, i) => ({ row, k, nth: i + 1 }))).filter(x => x.row.use !== false);
    if (!rows.length) return toast("Tick at least one row");
    const byPlayer = new Map();
    for (const { row, k, nth } of rows) {
      if (!row.isNew && !row.who) return toast(`Card ${k + 1}, row ${nth}: choose who played it, add someone new, or untick it`);
      const known = row.isNew ? null : S.players().find(p => p.id === row.who);
      const name = known ? known.name : String(row.name || "").trim().slice(0, 80);
      const hi = parseHI(String(row.hi || ""));
      if (!name) return toast(`Card ${k + 1}, row ${nth}: the new player needs a name`);
      if (!hiOk(hi)) return toast(`${name}: handicap index between +10 and 54`);
      if (row.scores.some(v => v !== null && !(Number.isInteger(v) && v >= 0 && v <= 30))) return toast(`${name}: scores must be whole numbers 0 to 30`);
      const key = S.nameKey(name);
      if (!byPlayer.has(key)) byPlayer.set(key, { name, hi, tee: row.tee, gender: known ? known.gender : "m", cards: new Set(), scores: new Array(course.n).fill(null) });
      const e = byPlayer.get(key);
      if (e.cards.has(k)) return toast(`${name} is on card ${k + 1} twice; untick one of those rows`);
      e.cards.add(k);
      row.scores.forEach((v, h) => { e.scores[offsets[k] + h] = v; });
    }
    const short = [...byPlayer.values()].find(e => e.cards.size !== st.cards.length);
    if (short) return toast(`${short.name} is on ${plural(short.cards.size, "card")} of ${st.cards.length}. Pick them on the other one too, or untick them.`, 6000);
    const date = st.date || first.date || S.today();
    const r = unlisted ? S.createUnlistedRound({ name: title() || "Unlisted course", date, holes: course.n })
      : S.createRound({ course: course.slug, name: title() || course.name, date, defaultTee: [...byPlayer.values()][0].tee || dfltTee, allowance: 100 });
    r.brand = brand() || null;
    ui.scanBrand = null;
    for (const x of byPlayer.values()) {
      const e = S.addEntry(r, course.n, { name: x.name, hi: x.hi, tee: x.tee, gender: x.gender, courseHandicap: null });
      x.scores.forEach((v, h) => { if (v !== null) S.setScore(r, e, h, v); });
    }
    // a course of our own still needs its pars, which the card asks for before it can be saved
    if (!unlisted) r.status = "done";
    S.saveRound(r);
    for (const c of st.cards) if (c.imageUrl) URL.revokeObjectURL(c.imageUrl);
    Object.assign(st, fresh());
    go(`#review/${r.id}`);
  });
}

const lastOff = p => { const hi = indexOf(p); return hi ? `Last played off ${hi}` : "No index yet"; };
