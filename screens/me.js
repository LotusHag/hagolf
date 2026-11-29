// Me: who you are, and every setting, each on its own short screen instead of one long one.
import { DATA } from "../data.js";
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import * as N from "../notify.js";
import * as F from "../social.js";
import { TEXT_SIZES, page, bind, esc, go, toast, plural, fmtDate, avatar, sheet, confirmSheet, promptSheet, shareLink, qrHtml, saveFiles, slugFile, themeRadios, bindChips, appTheme, lookTitle, arrive, paint, themeHere, lookMode, parseHI, hiOk, app, ICONS, roundWhere } from "../ui.js";
import { fmtIndex, STAT_SWITCHES } from "../model.js";
import { KINDS_WORDS } from "./kinds.js";
import { myLink } from "./people.js";
import { refusalText } from "./home.js";
import { keepPage } from "./mine.js";
import { CLOTH, HAIR, STANCES, BLANK, swatchOf, parseLook, lookString } from "../avatar.js";

const row = (href, icon, title, sub = "") => `<a href="${href}"><span class="lead">${ICONS[icon]}<div><div class="name">${esc(title)}</div>${sub ? `<div class="muted small">${sub}</div>` : ""}</div></span><span class="chev">›</span></a>`;

export async function resyncNow() {
  toast("Fetching everything…", 4000);
  const n = await Y.resync();
  toast(Y.sync.status === "error" ? `Could not fetch: ${Y.sync.error}` : `Fetched ${plural(n.rounds, "round")}, ${plural(n.players, "player")}, ${plural(n.leagues, "society", "societies")}`, 5000);
  location.reload();
}

export function me(section) {
  if (section) return SECTIONS[section] ? SECTIONS[section]() : go("#me");
  const acct = A.account();
  const st = Y.sync;
  const syncWord = st.status === "off" ? "Not connected" : st.status === "error" ? "Sync problem" : st.status === "signedout" ? "Signed out" : st.status === "syncing" ? "Syncing…" : "Synced";
  const held = F.held();
  const keep = S.myKeep();
  const keepWord = !S.keepsAny(keep) ? "Simple: score only" : S.keepPreset(keep) === "all" ? "Advanced" : `Advanced: ${STAT_SWITCHES.filter(k => keep[k.key]).map(k => k.short).join(", ")}`;
  const clubs = S.bag().length;
  page("Me", `
    ${acct ? `<div class="person"><a href="#me/golfer" aria-label="Your golfer">${avatar(acct.name || "?", "big", acct.look)}</a><div class="who"><div class="name">${esc(acct.name || "No name yet")}</div>
      <div class="handle">${[acct.hi !== null && acct.hi !== undefined ? `index ${esc(fmtIndex(Number(acct.hi)))}` : "no index yet"].filter(Boolean).join(" · ")}</div></div><a class="btn small" href="#me/account">Edit</a></div>`
      : `<div class="card"><div class="muted small">Not signed in.</div><a class="btn primary" href="#welcome" style="margin-top:8px">Sign in</a></div>`}
    <div class="list">
      ${acct ? row("#me/golfer", "golf", "Your golfer", acct.look ? "How friends and societies see you" : "Initials for now: make one") : ""}
      ${row("#bag", "bag", "My bag", clubs ? `${plural(clubs, "club")} with distances` : "Your club distances, on every hole")}
      ${acct ? row("#people", "people", "Friends", held.incoming.length ? `${plural(held.incoming.length, "request")} waiting` : `${plural(held.friends.length, "friend")}`) : ""}
      ${row("#me/keep", "chart", "Stats I keep", esc(keepWord))}
      ${acct ? row("#partners", "club", "Courses and companies", (acct.clubs || []).length ? esc(acct.clubs.map(c => c.name).join(", ")) : "Have a code? Use it here") : ""}
      ${acct && acct.admin ? row("#admin", "settings", "Operator desk", "Partners and enquiries") : ""}
    </div>
    <h2>Settings</h2>
    <div class="list">
      ${row("#me/updates", "bell", "Notifications", N.pushState() === "granted" && S.state.settings.push ? "Push on" : "Push off")}
      ${row("#me/privacy", "shield", "Privacy", acct && acct.hidePublic ? "Initials on shared boards" : "")}
      ${row("#me/look", "sun", "Appearance", `${esc(lookTitle(appTheme()))} theme`)}
      ${row("#me/courses", "flag", "Courses", `${S.courses().length} courses`)}
      ${row("#me/data", "db", "Data and backup", "Export, import, download or delete")}
      ${row("#me/backend", "settings", "Connection", `${syncWord}${st.lastPull ? " · " + st.lastPull.slice(11, 16) : ""}`)}
      ${row("#me/about", "info", "About Hagolf", `v${DATA.version.slice(4, 8)}.${DATA.version.slice(9)}`)}
    </div>
    ${acct ? `<div class="btnrow" style="margin-top:20px"><button class="btn" data-act="signout">${ICONS.logout} Sign out</button></div>` : ""}`,
    { back: "", tabs: "me" });
  bind(async ev => {
    const b = ev.target.closest("[data-act=signout]");
    if (!b) return;
    if (!await confirmSheet("Sign out?", signOutWords(), { label: "Sign out" })) return;
    await A.signOut();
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

const sub = (title, body, extra = {}) => page(title, body, { back: "#me", bell: false, ...extra });

// ---------------------------------------------------------------- account
function account() {
  const a = A.account();
  if (!a) return go("#me");
  sub("Your account", `
    <form id="acctf" class="card">
      <label style="margin-top:0">Name<input name="name" maxlength="80" value="${esc(a.name || "")}" autocapitalize="words" required></label>
      <div class="two"><label>Handicap index<input name="hi" inputmode="decimal" value="${a.hi !== null && a.hi !== undefined ? esc(fmtIndex(Number(a.hi))) : ""}" placeholder="18,4"></label>
      <label>Rating<select name="gender"><option value="m" ${a.gender !== "f" ? "selected" : ""}>Men's</option><option value="f" ${a.gender === "f" ? "selected" : ""}>Women's</option></select></label></div>
      <div class="linkbox">${esc(myLink())}</div>
      <button class="btn primary wide" type="submit" style="margin-top:14px">Save</button>
    </form>
    <div class="btnrow"><button class="btn" data-act="mylink">${ICONS.link} Share my link</button><button class="btn" data-act="myqr">${ICONS.qr} My QR code</button></div>
    <h2>Your addresses</h2><div id="mailslot" class="list"><div><div class="muted small">Loading…</div></div></div>
    <div class="btnrow"><button class="btn" data-act="addmail">Add another address</button></div>
    <p class="muted small" style="margin:6px 4px 14px">A place in an event sent to any of these finds you. Nobody else sees them.</p>
    <div id="pkslot"></div>
    <div class="btnrow"><button class="btn small" data-act="signout-all">Sign out on every phone</button></div>`);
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
    if (b.dataset.act === "mylink") return shareLink(myLink(), "Add me on Hagolf", "Add me on Hagolf");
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
    if (b.dataset.act === "myqr") return sheet({ title: "Your friend link", lead: "Let them scan this with their camera.", body: `${qrHtml(myLink())}<div class="linkbox">${esc(myLink())}</div>`, actions: [{ label: "Done", value: "ok", kind: "primary" }] });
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
    <div class="btnrow" style="margin-top:20px"><button class="btn primary" data-act="save">Save</button>${a.look ? `<button class="btn" data-act="initials">Use my initials</button>` : ""}</div>`, { keepScroll: keep });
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
    <div class="card"><label class="switch"><span>Keep me off shared boards<small>Initials instead of your name on any board or card that is not private.</small></span><input type="checkbox" id="hidepub" ${a.hidePublic ? "checked" : ""}></label></div>
    <div class="list">${row("#legal/privacy", "shield", "Privacy policy", "What is kept, who sees it, and your rights")}${row("#legal/terms", "info", "Terms")}</div>
    <p class="muted small" style="margin:14px 4px">Blocked people are listed under Friends. Your data, and deleting your account, are under Data and backup.</p>`);
  document.getElementById("hidepub").addEventListener("change", async ev => {
    try { await A.update({ hidePublic: ev.target.checked }); toast(ev.target.checked ? "You are initials on shared boards from now on" : "Your name is back on shared boards"); } catch (e) { toast(e.message, 5000); }
  });
}

// ---------------------------------------------------------------- appearance
function look() {
  sub("Appearance", `<p class="muted small" style="margin:4px 4px 10px">The look of the app itself, and of every poster and card it makes. A society that has picked its own wears that instead.</p>
    <h2>Light or dark</h2>
    <div class="segpick">${[["auto", "Like the phone"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button data-act="mode" data-v="${v}" class="${lookMode() === v ? "on" : ""}">${l}</button>`).join("")}</div>
    <h2>Text size</h2>
    <div class="segpick">${TEXT_SIZES.map(([v, l]) => `<button data-act="text" data-v="${v}" class="${(S.state.settings.textSize || 1) === v ? "on" : ""}">${l}</button>`).join("")}</div>
    <h2>Theme</h2>
    <div class="themes">${themeRadios("apptheme", appTheme().name)}</div>`);
  bindChips(app.querySelector(".themes"), v => { S.setSetting("theme", v); S.setSetting("themeChosen", true); paint(themeHere()); arrive(); toast("Saved"); });
  bind(ev => {
    const b = ev.target.closest("[data-act=mode], [data-act=text]");
    if (!b) return;
    if (b.dataset.act === "text") S.setSetting("textSize", Number(b.dataset.v));
    else S.setSetting("mode", b.dataset.v);
    paint(themeHere());
    look();
  });
}

// ---------------------------------------------------------------- courses
// Courses are kept by Hagolf and arrive with the app and its syncs; a club that is missing is asked for, not typed in.
function courses() {
  sub("Courses", `<div class="card"><div class="muted small">${S.courses().length} courses on this phone. A club missing from the list? Play it as a course that is not on the list, and ask us to add it.</div></div>`);
}

// ---------------------------------------------------------------- data
function data() {
  const acct = A.account();
  // seen here: Home and the score pad stop saying so
  if (S.state.quarantine.length) S.setSetting("refusedSeen", S.state.quarantine[S.state.quarantine.length - 1].at);
  const done = S.rounds().filter(r => r.status === "done");
  // a round of an event that was called off went with the event: it is not this phone's to bring back
  const gone = S.recentlyDeleted().filter(r => (r.status !== "done" || S.iPlayed(r)) && !(r.eventId && !S.getEvent(r.eventId)));
  sub("Data and backup", `
    <div class="card"><div class="muted small">${S.players().length} players · ${S.rounds().length} rounds · ${S.leagues().length} societies${S.state.settings.lastExport ? ` · last export ${S.state.settings.lastExport.slice(0, 16).replace("T", " ")}` : ""}</div>
      <div class="two"><button class="btn primary" data-act="export">Export backup</button><label class="btn">Import backup<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>
    ${acct ? `<h2>Your account</h2><div class="card"><p class="muted small" style="margin:0 0 8px">Everything the account can see, as one file; or the account and everything that is its own, gone for good. Other people's records of you stay theirs, with your name taken off.</p>
      <div class="two"><button class="btn" data-act="export-me">Download my data</button><button class="btn danger" data-act="erase-me">Delete my account</button></div></div>` : ""}
    ${gone.length ? `<h2>Recently deleted</h2>
    <div class="list">${gone.map(r => `<div><div><div class="name">${esc(r.name)}</div><div class="muted small">${esc(roundWhere(r))} · ${esc(fmtDate(r.date))}</div></div><button class="btn small" data-act="restore" data-rid="${r.id}">Restore</button></div>`).join("")}</div>` : ""}
    <h2>For the desktop kit</h2>
    <p class="muted small" style="margin:-4px 4px 8px">A round as a tournament.yaml file for the desktop scripts.</p>
    <div class="list">${done.slice(0, 20).map(r => `<div><div><div class="name">${esc(r.name)}</div><div class="muted small">${esc(roundWhere(r))} · ${esc(fmtDate(r.date))}</div></div><button class="btn small" data-act="yaml" data-rid="${r.id}">tournament.yaml</button></div>`).join("") || `<div class="muted small">No finished rounds yet.</div>`}</div>
    ${S.state.quarantine.length ? `<h2>Refused by the server</h2><div class="card"><div class="muted small">${S.state.quarantine.slice(-5).map(q => `${esc(q.table)} · ${esc(refusalText(q.reason))}`).join("<br>")}</div><button class="btn small danger" data-act="clear-q" style="margin-top:8px">Clear this list</button></div>` : ""}`);
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "export") { await saveFiles([new File([S.exportJSON()], `hagolf-backup-${S.today()}.json`, { type: "application/json" })], "Hagolf backup"); return data(); }
    if (act === "yaml") { const r = S.getRound(b.dataset.rid); return saveFiles([new File([S.toYAML(r)], `${slugFile(r.name).toLowerCase()}-tournament.yaml`, { type: "text/plain" })], r.name); }
    if (act === "restore") { S.restoreRound(b.dataset.rid); toast("Restored on every phone"); return data(); }
    if (act === "clear-q") { S.state.quarantine = []; S.save(); return data(); }
    if (act === "export-me") {
      try { const d = await A.api("/account/export"); await saveFiles([new File([JSON.stringify(d, null, 1)], `hagolf-${d.exported.slice(0, 10)}.json`, { type: "application/json" })], "My Hagolf data"); } catch (e) { toast(e.message, 5000); }
      return;
    }
    if (act === "erase-me") {
      const word = await promptSheet("Delete your account?", "Your rounds, your address book and what you bought go, on every phone, for good. A card somebody else played on passes to them. Other people's records of you stay theirs, with your name taken off. Type DELETE to confirm.", { placeholder: "DELETE", label: "Delete my account" });
      if (word === null) return;
      try { await A.api("/account/erase", { confirm: word }); A.forget(); toast("Your account is gone. What is on this phone stays until you clear it.", 6000); go("#welcome"); }
      catch (e) { toast(e.message, 6000); }
    }
  });
  document.getElementById("imp").addEventListener("change", async ev => {
    const f = ev.target.files[0];
    if (!f) return;
    try { const res = S.importJSON(await f.text()); toast(`Imported: ${plural(res.added, "record")} added or updated`, 5000); data(); } catch (err) { toast(err.message, 5000); }
  });
}

// ---------------------------------------------------------------- the connection
function backend() {
  const cfg = Y.config() || { url: "", anonKey: "", label: "" };
  const st = Y.sync;
  const status = st.status === "off" ? "Not connected" : st.status === "error" ? `Problem: ${st.error}` : st.status === "syncing" ? "Syncing…" : `Synced with ${cfg.label || "the backend"}${st.lastPull ? " · last check " + st.lastPull.slice(11, 16) : ""}`;
  sub("Connection", `
    <div class="card"><div class="row"><div><div class="name">${esc(status)}</div><div class="muted small">Your rounds and societies live on the backend and follow your account to any phone.</div></div><button class="btn small" data-act="sync-now">Sync now</button></div>
      <div class="btnrow"><button class="btn small" data-act="resync">Fetch everything again</button>${DATA.sync && !Y.isDefault() ? `<button class="btn small" data-act="sync-default">Back to the built-in connection</button>` : ""}</div></div>
    <details class="card foldrow"><summary>Point this phone at another backend</summary>
      <p class="muted small">Only for somebody running their own Hagolf backend.</p>
      <form id="syncf">
        <label>Address<input name="url" value="${esc(cfg.url)}" placeholder="https://hagolf.….workers.dev" autocapitalize="off" autocorrect="off"></label>
        <label>Key<input name="anonKey" value="${esc(cfg.anonKey)}" autocapitalize="off" autocorrect="off"></label>
        <label>Name<input name="label" value="${esc(cfg.label || "")}" placeholder="e.g. Hagolf"></label>
        <button class="btn primary wide" type="submit" style="margin-top:12px">Test and save</button></form></details>`);
  document.getElementById("syncf").addEventListener("submit", async ev => {
    ev.preventDefault();
    const c = { url: ev.target.url.value.trim(), anonKey: ev.target.anonKey.value.trim(), label: ev.target.label.value.trim() };
    if (!c.url && !c.anonKey) { Y.setConfig(null); toast("Sync switched off on this phone"); return backend(); }
    if (!c.url.startsWith("http") || !c.anonKey) return toast("Both the address and the key are needed");
    try { await Y.test(c); } catch (err) { return toast(`Could not connect: ${err.message}`, 6000); }
    Y.setConfig(DATA.sync && c.url === DATA.sync.url && c.anonKey === DATA.sync.anonKey ? null : c);
    toast("Connected"); backend();
  });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "sync-now") { await Y.pushAndPull(); toast(Y.sync.status === "error" ? `Sync problem: ${Y.sync.error}` : "Synced"); backend(); }
    if (b.dataset.act === "resync") await resyncNow();
    if (b.dataset.act === "sync-default") { Y.setConfig(null); backend(); }
  });
}

function about() {
  sub("About", `<div class="prose"><p><b>Hagolf</b> scores a round on the phone, keeps societies with the people you play with, and makes the posters and player cards, in any look.</p>
    <p>Version ${esc(DATA.version)} · ${S.courses().length} courses · ${DATA.themes.length} themes.</p>
    <p>Handicaps follow the World Handicap System: course handicap from index, slope and rating, strokes by stroke index, Stableford against net par. Check a course's rating against the card in the clubhouse before a competition.</p></div>
    <div class="list">${row("#legal/privacy", "shield", "Privacy policy")}${row("#legal/terms", "info", "Terms")}</div>`);
}

const SECTIONS = { account, golfer: () => golfer(), updates: updatesSettings, privacy: privacySettings, look, scoring: () => go("#me/keep"), keep: keepPage, courses, data, club: () => go("#partners"), backend, about };
