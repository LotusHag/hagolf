// Me: who you are, your golfer, bag and friends, with your stats straight under them; every setting is a tap further
// in, each on its own short screen instead of one long one.
import { DATA } from "../data.js";
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import * as N from "../notify.js";
import * as F from "../social.js";
import { TEXT_SIZES, page, bind, esc, go, toast, plural, avatar, sheet, confirmSheet, promptSheet, saveFiles, themeRadios, bindChips, appTheme, lookTitle, arrive, paint, themeHere, lookMode, parseHI, hiOk, app, ICONS } from "../ui.js";
import { fmtIndex, STAT_SWITCHES } from "../model.js";
import { wipe } from "../idb.js";
import { KINDS_WORDS } from "./kinds.js";
import { sendMyLink, showMyLink } from "./people.js";
import { keepPage, setUnits, stats } from "./mine.js";
import { courses } from "./clubs.js";
import { scanAnswer, answerScan } from "./course.js";
import { CLOTH, HAIR, STANCES, BLANK, swatchOf, parseLook, lookString } from "../avatar.js";

const row = (href, icon, title, sub = "") => `<a href="${href}"><span class="lead">${ICONS[icon]}<div><div class="name">${esc(title)}</div>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></span><span class="chev">›</span></a>`;

/** Everything Hagolf keeps on this phone gone, and the app started again from the door. */
async function clearPhone() {
  await wipe();
  history.replaceState(null, "", "#welcome");
  location.reload();
}

export function me(section) {
  if (section) return SECTIONS[section] ? SECTIONS[section]() : go("#me");
  stats();
}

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

function settings() {
  const acct = A.account();
  const keep = S.myKeep();
  const keepWord = !S.keepsAny(keep) ? "Simple: score only" : S.keepPreset(keep) === "all" ? "Advanced" : `Advanced: ${STAT_SWITCHES.filter(k => keep[k.key]).map(k => k.short).join(", ")}`;
  sub("Your settings", `
    <div class="list">
      ${row("#me/keep", "chart", "Stats I keep", esc(keepWord))}
      ${acct ? row("#partners", "club", "Courses and companies", (acct.clubs || []).length ? esc(acct.clubs.map(c => c.name).join(", ")) : "Have a code? Use it here") : ""}
      ${acct && acct.admin ? row("#admin", "settings", "Admin", "Course requests, look-ups, scans, partners") : ""}
      ${row("#me/updates", "bell", "Updates", N.pushState() === "granted" && S.state.settings.push ? "Push on" : "Push off")}
      ${row("#me/privacy", "shield", "Privacy", acct && acct.hidePublic ? "Initials on shared boards" : "")}
      ${row("#me/look", "sun", "Appearance", `${esc(lookTitle(appTheme()))} theme`)}
      ${row("#me/courses", "flag", "Courses", "Ask for a club to be added or put right")}
      ${acct ? row("#me/data", "db", "Your data", "Download it, or delete your account") : ""}
      ${row("#me/about", "info", "About Hagolf", `v${DATA.version.slice(4, 8)}.${DATA.version.slice(9)}`)}
    </div>
    ${acct ? `<div class="btnrow" style="margin-top:20px"><button class="btn" data-act="signout">${ICONS.logout} Sign out</button></div>` : ""}`, { back: "#me" });
  bind(async ev => {
    const b = ev.target.closest("[data-act=signout]");
    if (!b) return;
    const v = await sheet({ title: "Sign out?", lead: `${signOutWords()} Removing everything from this phone takes all of that off it too; what reached the server stays with your account.`,
      actions: [{ label: "Sign out", value: "ok", kind: "primary" }, { label: "Sign out and remove everything from this phone", value: "wipe", kind: "danger" }, { label: "Cancel", value: "no" }] });
    if (v !== "ok" && v !== "wipe") return;
    await A.signOut();
    if (v === "wipe") return clearPhone();
    go("#welcome");
  });
}

/**
 * What signing out leaves behind: the rounds stay on this phone; changes not sent yet are held for the account they
 * were made under until it signs in here again (for up to 30 days, store.js HELD_DAYS), whoever signs in meanwhile (sync.js mayPush), and what is changed
 * while signed out goes up with whoever signs in next here.
 */
function signOutWords() {
  // only my own: another account's held changes wait for that account, whoever signs out (store.js queueFor)
  const n = Object.values(S.queueFor(S.myAccount())).reduce((k, m) => k + Object.keys(m || {}).length, 0);
  const later = "Anything changed here while signed out goes up with whoever signs in next on this phone, except on a card kept for somebody else, which waits for them.";
  return n ? `${plural(n, "change")} on this phone ${n === 1 ? "has" : "have"} not reached the server yet. ${n === 1 ? "It waits" : "They wait"} here for up to 30 days, until you sign in on this phone again, also if somebody else signs in meanwhile: ${n === 1 ? "it is" : "they are"} never sent under their account. After 30 days ${n === 1 ? "it is" : "they are"} dropped. ${later}`
    : `Your rounds stay on this phone. ${later}`;
}

const sub = (title, body, extra = {}) => page(title, body, { back: "#me/settings", bell: false, ...extra });

// ---------------------------------------------------------------- account
function account() {
  const a = A.account();
  if (!a) return go("#me");
  sub("Your account", `
    <form id="acctf" class="card">
      <label style="margin-top:0">Name<input name="name" maxlength="80" value="${esc(a.name || "")}" autocapitalize="words" required></label>
      <div class="two"><label>Handicap index<input name="hi" inputmode="decimal" value="${a.hi !== null && a.hi !== undefined ? esc(fmtIndex(Number(a.hi))) : ""}" placeholder="18,4"></label>
      <label>Rating<select name="gender"><option value="m" ${a.gender !== "f" ? "selected" : ""}>Men's</option><option value="f" ${a.gender === "f" ? "selected" : ""}>Women's</option></select></label></div>
      <div class="linkbox" id="mylink">${esc(F.myLink())}</div>
      <button class="btn primary wide" type="submit" style="margin-top:14px">Save</button>
    </form>
    <div class="btnrow"><button class="btn" data-act="mylink">${ICONS.link} Send my link</button><button class="btn" data-act="myqr">${ICONS.qr} My QR code</button></div>
    <h2>Your addresses</h2><div id="mailslot" class="list"><div><div class="muted small">Loading…</div></div></div>
    <div class="btnrow"><button class="btn" data-act="addmail">Add another address</button></div>
    <p class="muted small" style="margin:6px 4px 14px">A place in an event sent to any of these finds you. Nobody else sees them.</p>
    <div id="pkslot"></div>
    <div class="btnrow"><button class="btn small" data-act="signout-all">Sign out on every phone</button></div>`, { back: "#me" });
  const showLink = () => { const box = document.getElementById("mylink"); if (box) box.textContent = F.myLink(); };
  F.refresh().then(showLink);
  // the addresses an invite finds me at: one per way I sign in, and any I added (an Apple relay address hides the real one)
  F.myEmails().then(r => {
    const slot = document.getElementById("mailslot");
    if (slot) slot.innerHTML = (r.emails || []).map(x => `<div><div class="name">${esc(x)}</div></div>`).join("");
  }).catch(() => { const slot = document.getElementById("mailslot"); if (slot) slot.innerHTML = `<div><div class="muted small">Not loaded: you are offline.</div></div>`; });
  // a passkey is offered only where this backend takes them and this phone can make one
  A.config().then(cfg => {
    const slot = document.getElementById("pkslot");
    if (slot && (cfg.methods || []).includes("passkey") && A.passkeysAvailable())
      slot.innerHTML = `<div class="btnrow"><button class="btn" data-act="passkey">Add a passkey on this phone</button></div><p class="muted small" style="margin:6px 4px 14px">Then this phone signs you in with its own lock, Face ID or a fingerprint.</p>`;
  });
  document.getElementById("acctf").addEventListener("submit", async ev => {
    ev.preventDefault();
    const f = ev.target, raw = f.hi.value.trim(), hi = raw ? parseHI(raw) : null;
    if (!f.name.value.trim()) return toast("A name is needed");
    if (raw && !hiOk(hi)) return toast("Handicap index between +10 and 54");
    try {
      const acct = await A.update({ name: f.name.value.trim(), hi, gender: f.gender.value });
      S.linkMe(acct);
      const p = S.me();
      if (p && (p.name !== acct.name || p.hi !== acct.hi || p.gender !== acct.gender)) { p.hi = acct.hi; p.gender = acct.gender; if (p.name !== acct.name) S.renamePlayer(p, acct.name); else { S.touch("players", p); S.save(); } }
      toast("Saved"); account();
    } catch (e) { toast(e.message, 5000); }
  });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "mylink") return sendMyLink();
    if (b.dataset.act === "addmail") {
      const v = await promptSheet("Add another address", "We send a link to it. Open the link on this phone and it is yours.", { placeholder: "you@example.com", inputmode: "email", label: "Send the link" });
      if (!v) return;
      try { await F.addEmail(v.trim()); toast("Sent: open the link in that inbox", 5000); } catch (e) { toast(e.message, 5000); }
      return;
    }
    if (b.dataset.act === "passkey") {
      b.disabled = true;
      const label = /iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android phone" : "Browser";
      try { await A.registerPasskey(label); toast("Passkey added: this phone can sign you in with it"); }
      catch (e) { if (e && e.name !== "NotAllowedError" && e.name !== "AbortError") toast(e.message || "Could not add a passkey", 5000); }
      b.disabled = false;
      return;
    }
    if (b.dataset.act === "myqr") return showMyLink().then(showLink);
    if (b.dataset.act === "signout-all") { if (await confirmSheet("Sign out everywhere?", "Every phone signed in as you is signed out, and notifications stop.", { label: "Sign out everywhere", danger: true })) { await A.signOut(true); go("#welcome"); } }
  });
}

// the link is spent by its first use; the screen is drawn again on every sync while the hash still holds it
const confirming = new Map();
/** #addemail/<token>: the link sent to an address being added. Opened here, signed in as whoever asked, it is theirs. */
export async function addEmailLink(token) {
  if (!A.signedIn()) { toast("Sign in first, as the account that asked for this"); return go("#welcome"); }
  if (confirming.has(token)) return confirming.get(token) && go("#me/account");
  confirming.set(token, false);
  try { const r = await F.confirmEmail(token); toast(`${r.email} is yours now`, 5000); await N.refresh(); }
  catch (e) { toast(e.message, 6000); }
  confirming.set(token, true);
  go("#me/account");
}

// ---------------------------------------------------------------- your golfer
// What you are being dressed in, until Save sends it to the account; leaving and coming back starts again from the account.
let draft = null;
function golfer(keep = false) {
  const a = A.account();
  if (!a) return go("#me");
  if (!keep) draft = parseLook(a.look) || { ...BLANK, fig: a.gender === "f" ? "f" : "m" };
  const sp = draft, T = themeHere(), on = (k, v) => String(sp[k]) === String(v);
  const label = t => `<p class="pickline">${t}</p>`;
  const segs = (k, opts) => `<div class="segpick">${opts.map(([v, l]) => `<button data-act="set" data-k="${k}" data-v="${v}" class="${on(k, v) ? "on" : ""}" aria-pressed="${on(k, v)}">${l}</button>`).join("")}</div>`;
  const swatches = (k, slot, names) => `<div class="swatches">${names.map(n => `<button data-act="set" data-k="${k}" data-v="${n}" style="--c:${swatchOf(T, slot, n)}" class="${on(k, n) ? "on" : ""}" aria-pressed="${on(k, n)}" aria-label="${slot === "skin" ? `skin tone ${n}` : n}"><i></i></button>`).join("")}</div>`;
  const cloth = Object.keys(CLOTH), legs = { trousers: "Trousers", shorts: "Shorts", skirt: "Skirt" };
  sub("Your golfer", `
    <div class="person">${avatar(a.name, "big", lookString(sp))}<div class="who"><div class="name">${esc(a.name || "")}</div><div class="handle">How friends and societies see you, drawn by whichever theme they use</div></div></div>
    <div class="figform">${label("Golfer")}${segs("fig", [["m", "Man"], ["f", "Woman"]])}
    ${label("Stance")}<div class="figgrid">${Object.entries(STANCES).map(([k, l]) => `<button class="figpick ${on("pose", k) ? "on" : ""}" data-act="set" data-k="pose" data-v="${k}" aria-pressed="${on("pose", k)}">${avatar("", "", lookString({ ...sp, pose: k }))}<span>${l}</span></button>`).join("")}</div>
    ${label("Shirt")}${swatches("top", "top", cloth)}
    ${label("Below")}${segs("legs", Object.entries(legs))}
    ${label(legs[sp.legs])}${swatches("bottom", "bottom", cloth)}
    ${label("On the head")}${segs("head", [["cap", "Cap"], ["visor", "Visor"], ["none", "Nothing"]])}
    ${sp.head !== "none" ? `${label(sp.head === "cap" ? "Cap" : "Visor")}${swatches("hat", "hat", cloth)}` : ""}
    ${label("Hair")}${segs("hair", [["short", "Short"], ["tied", "Tied back"], ["long", "Long"]])}
    ${label("Hair colour")}${swatches("hairc", "hair", Object.keys(HAIR))}
    ${label("Skin")}${swatches("skin", "skin", [1, 2, 3, 4, 5])}</div>
    <div class="btnrow" style="margin-top:20px"><button class="btn primary" data-act="save">Save</button>${a.look ? `<button class="btn" data-act="initials">Use my initials</button>` : ""}</div>`, { keepScroll: keep, back: "#me" });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "set") { draft = { ...sp, [b.dataset.k]: b.dataset.k === "skin" ? Number(b.dataset.v) : b.dataset.v }; return golfer(true); }
    b.disabled = true;
    b.textContent = "Saving…";
    try { await A.update({ look: b.dataset.act === "save" ? lookString(sp) : null }); toast("Saved"); golfer(); }
    catch (e) { toast(e.message, 5000); golfer(true); }
  });
}

// ---------------------------------------------------------------- updates
function updatesSettings() {
  const a = A.account();
  const mutes = new Set((a && a.mutes) || []);
  sub("Updates", `
    <div class="card">
      ${N.pushPossible() ? `<label class="switch"><span>Notify this phone<small>A push that says only that there is something new. The app then says what.</small></span><input type="checkbox" id="pushtoggle" ${N.pushState() === "granted" && S.state.settings.push ? "checked" : ""}></label>
        ${N.pushState() === "denied" ? `<p class="muted small">Notifications are blocked for Hagolf on this phone; turn them back on in its settings.</p>` : ""}` : `<p class="muted small">This phone cannot show notifications${/iPhone|iPad/.test(navigator.userAgent) ? " until Hagolf is on the home screen (Share, then Add to Home Screen)" : ""}. The inbox still says everything.</p>`}
    </div>
    <h2>What gets pushed</h2>
    <p class="muted small" style="margin:-4px 4px 8px">Everything still lands in your inbox; this is only about waking the phone.</p>
    <div class="card">${Object.entries(KINDS_WORDS).map(([k, w]) => `<label class="switch"><span>${esc(w)}</span><input type="checkbox" data-mute="${k}" ${mutes.has(k) ? "" : "checked"} ${a ? "" : "disabled"}></label>`).join("")}</div>`);
  const pt = document.getElementById("pushtoggle");
  if (pt) pt.addEventListener("change", async ev => {
    if (ev.target.checked) { try { await N.enablePush(); toast("You will be told when there is something new"); } catch (e) { toast(e.message, 6000); } }
    else { await N.disablePush(); toast("Notifications off"); }
    updatesSettings();
  });
  app.querySelectorAll("[data-mute]").forEach(el => el.addEventListener("change", async () => {
    const next = [...app.querySelectorAll("[data-mute]")].filter(x => !x.checked).map(x => x.dataset.mute);
    try { await A.update({ mutes: next }); } catch (e) { toast(e.message, 5000); }
  }));
}

// ---------------------------------------------------------------- privacy
function privacySettings() {
  const a = A.account();
  if (!a) return go("#me");
  sub("Privacy", `
    <div class="card"><label class="switch"><span>Keep me off shared boards<small>Initials instead of your name on any board or card that is not private.</small></span><input type="checkbox" id="hidepub" ${a.hidePublic ? "checked" : ""}></label>
      <label class="switch"><span>Read photos of scorecards<small>A photo you scan, with the names on it, and the names in your address book go to Anthropic, whose AI reads the scores.</small></span><input type="checkbox" id="scanok" ${scanAnswer() ? "checked" : ""}></label></div>
    <div class="list">${row("#legal/privacy", "shield", "Privacy policy", "What is kept, who sees it, and your rights")}${row("#legal/terms", "info", "Terms")}</div>
    <p class="muted small" style="margin:14px 4px">Blocked people are listed under People. Your data, and deleting your account, are under Your data.</p>`);
  document.getElementById("scanok").addEventListener("change", ev => answerScan(ev.target.checked));
  document.getElementById("hidepub").addEventListener("change", async ev => {
    try { await A.update({ hidePublic: ev.target.checked }); toast(ev.target.checked ? "You are initials on shared boards from now on" : "Your name is back on shared boards"); } catch (e) { toast(e.message, 5000); }
  });
}

// ---------------------------------------------------------------- appearance
function look() {
  sub("Appearance", `<p class="muted small" style="margin:4px 4px 10px">The look of the app itself, and of every poster and card it makes. A society that has picked its own wears that instead.</p>
    <h2>Light or dark</h2>
    <div class="segpick">${[["auto", "Like the phone"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button data-act="mode" data-v="${v}" class="${lookMode() === v ? "on" : ""}">${l}</button>`).join("")}</div>
    <h2>Distances</h2>
    <div class="segpick">${[["m", "Metres"], ["yd", "Yards"]].map(([v, l]) => `<button data-act="units" data-v="${v}" class="${S.units() === v ? "on" : ""}">${l}</button>`).join("")}</div>
    <h2>Text size</h2>
    <div class="segpick">${TEXT_SIZES.map(([v, l]) => `<button data-act="text" data-v="${v}" class="${(S.state.settings.textSize || 1) === v ? "on" : ""}">${l}</button>`).join("")}</div>
    <h2>Theme</h2>
    <div class="themes">${themeRadios("apptheme", appTheme().name)}</div>`);
  bindChips(app.querySelector(".themes"), v => { S.setSetting("theme", v); S.setSetting("themeChosen", true); paint(themeHere()); arrive(); toast("Saved"); });
  bind(ev => {
    const b = ev.target.closest("[data-act=mode], [data-act=text], [data-act=units]");
    if (!b) return;
    if (b.dataset.act === "units") { setUnits(b.dataset.v); return look(); }
    if (b.dataset.act === "text") S.setSetting("textSize", Number(b.dataset.v));
    else S.setSetting("mode", b.dataset.v);
    paint(themeHere());
    look();
  });
}

// ---------------------------------------------------------------- data
function data() {
  if (!A.account()) return go("#me");
  sub("Your data", `<div class="card"><p class="muted small" style="margin:0 0 8px">Download: everything your account can see, as one file. Delete: the account and everything that is its own, your games in Dale's Daily and Cart Racer included, gone for good, and Hagolf's copy on this phone with it. Other people's records of you stay theirs, with your name taken off.</p>
    <div class="two"><button class="btn" data-act="export-me">Download my data</button><button class="btn danger" data-act="erase-me">Delete my account</button></div></div>`);
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "export-me") {
      try { const d = await A.api("/account/export"); await saveFiles([new File([JSON.stringify(d, null, 1)], `hagolf-${d.exported.slice(0, 10)}.json`, { type: "application/json" })], "My Hagolf data"); } catch (e) { toast(e.message, 5000); }
      return;
    }
    if (b.dataset.act !== "erase-me") return;
    const word = await promptSheet("Delete your account?", "Your rounds, your address book, your course requests, your games in Dale's Daily and Cart Racer and everything else that is your account's go, on every phone, for good, and so does everything Hagolf keeps on this phone. A card somebody else played on passes to them. A society you run passes to another organiser, or to its longest-standing member if it has none; one with nobody else in it closes. You leave every society and its members list, and only an invite brings you back. Other people's records of you stay theirs, with your name taken off. Type DELETE to confirm.", { placeholder: "DELETE", label: "Delete my account" });
    if (word === null) return;
    try { await A.api("/account/erase", { confirm: word }); } catch (e) { return toast(e.message, 6000); }
    A.forget();
    clearPhone();
  });
}

function about() {
  const st = Y.sync;
  const synced = st.status === "error" ? `Not synced: ${st.error}` : st.status === "syncing" ? "Syncing…" : st.status === "signedout" ? "Signed out" : st.status === "off" ? "Not connected" : `Synced${st.lastPull ? ` at ${new Date(st.lastPull).toTimeString().slice(0, 5)}` : ""}`;
  sub("About", `<div class="prose"><p><b>Hagolf</b> scores a round on the phone, keeps societies with the people you play with, and makes the posters and player cards, in any look.</p>
    <p>Version ${esc(DATA.version)} · ${S.courses().length} courses · ${DATA.themes.length} themes.</p>
    <p>Handicaps follow the World Handicap System: course handicap from index, slope and rating, strokes by stroke index, Stableford against net par. Check a course's rating against the card in the clubhouse before a competition.</p>
    <p>Questions, or anything about your data: <a href="mailto:privacy@hagolf.app">privacy@hagolf.app</a>.</p></div>
    <div class="card"><div class="row"><div class="name">${esc(synced)}</div><button class="btn small" data-act="sync-now">Sync now</button></div></div>
    <div class="list">${row("#legal/privacy", "shield", "Privacy policy")}${row("#legal/terms", "info", "Terms")}</div>`);
  bind(async ev => {
    if (!ev.target.closest("[data-act=sync-now]")) return;
    await Y.pushAndPull();
    toast(Y.sync.status === "error" ? `Sync problem: ${Y.sync.error}` : "Synced");
    about();
  });
}

const SECTIONS = { settings, account, golfer: () => golfer(), updates: updatesSettings, privacy: privacySettings, look, scoring: () => go("#me/keep"), keep: keepPage, courses, data, club: () => go("#partners"), about };
