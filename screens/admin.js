// The admin desk, for Hagolf's admins only (the Worker checks ADMIN_EMAILS on every /admin route; the app only hides
// the door): what golfers asked for, looking somebody up who wrote in, the month's scans, partners and enquiries,
// and the tools for this phone that used to sit under Me. It opens in any browser at app.hagolf.app, signed in.
import * as S from "../store.js";
import * as Y from "../sync.js";
import * as A from "../auth.js";
import { DATA } from "../data.js";
import { page, bind, esc, go, toast, ui, plural, leagueBadge, fmtDate, ago, sheet, confirmSheet, saveFiles, slugFile, subtabs, sect, roundWhere } from "../ui.js";
import { previewPage } from "./gate.js";
import { KIND_WORD } from "./partner.js";
import { refusalText } from "./home.js";
import { REASONS } from "../reasons.js";

const DESK = [["requests", "Course requests"], ["reports", "Reports"], ["people", "Look up"], ["scans", "Scans"], ["partners", "Partners"], ["enquiries", "Enquiries"], ["phone", "This phone"]];
const STATUS = { open: "Waiting", done: "Done", declined: "Declined" };

export async function admin(tab = "requests") {
  // a phone with no server to sign in to can only be pointed at one
  if (tab === "phone" && !Y.config()) return thisPhone();
  if (!A.signedIn()) return previewPage("Admin", `<h3>Hagolf's admin desk</h3><p class="muted">Sign in with an admin's account.</p>`, `#admin/${tab}`);
  if (!(A.account() || {}).admin) return page("Admin", `<div class="banner warn">This account is not an admin.</div>`, { back: "#me/settings", wide: true });
  if (tab === "phone") return thisPhone();
  page("Admin", `${tabRow(tab)}<div id="dcopy"></div><div id="dpane"><p class="muted center" style="margin:30px 0">Loading…</p></div>`, { back: "#me/settings", wide: true, bell: false });
  bindTabs();
  const pane = document.getElementById("dpane"), copy = document.getElementById("dcopy");
  A.api("/admin/backup").then(({ last, lateErasures, unsureErasures }) => {
    const late = !last || Date.now() - Date.parse(last.at) > 36 * 3600000;
    copy.innerHTML = `<div class="${late ? "banner warn" : "muted small"}">Last nightly copy: ${last ? `${esc(fmtDate(last.day))}, ${plural(last.rows, "row")}` : "none"}</div>${lateErasures ? `<div class="banner warn">${plural(lateErasures, "account deletion")} unfinished for more than a day</div>` : ""}${unsureErasures ? `<div class="banner warn">${plural(unsureErasures, "account deletion")} to check by hand: the record was damaged and names may be left</div>` : ""}`;
  }).catch(() => {});
  try { await (DESKS[tab] || DESKS.requests)(pane); } catch (e) { pane.innerHTML = `<div class="banner warn">${esc(e.message)}</div>`; }
}

const tabRow = on => subtabs(DESK.map(([t, l]) => `<button data-act="tab" data-t="${t}" class="${t === on ? "on" : ""}">${l}</button>`).join(""));
const bindTabs = () => bind(ev => { const b = ev.target.closest("[data-act=tab]"); if (b) go(`#admin/${b.dataset.t}`); });

const DESKS = {
  async requests(pane) {
    const { requests } = await A.api("/admin/requests");
    pane.innerHTML = requests.length ? requests.map(r => `<div class="card ${r.status === "open" ? "" : "muted"}">
        <div class="name">${esc(r.club)} <span class="muted small">· ${r.kind === "update" ? `a change${r.course ? ` to ${esc(r.course)}` : ""}` : "to add"}${r.town ? ` · ${esc(r.town)}` : ""} · ${STATUS[r.status]}</span></div>
        <div class="muted small">${esc(r.name || "A golfer")}${r.email ? ` · <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ""} · ${esc(fmtDate(r.created.slice(0, 10)))}</div>
        ${r.message ? `<p class="small" style="white-space:pre-wrap">${esc(r.message)}</p>` : ""}
        <form data-id="${esc(r.id)}"><label>Reply <span class="muted">(the golfer reads it under Updates)</span><textarea name="reply" rows="2" maxlength="2000">${esc(r.reply || "")}</textarea></label>
          <div class="btnrow"><button class="btn small primary" data-status="done">Done</button><button class="btn small" data-status="declined">Decline</button><button class="btn small" data-status="">Send the reply</button></div></form></div>`).join("")
      : `<p class="muted center" style="margin:30px 0">Nobody has asked for a course yet.</p>`;
    pane.onclick = async ev => {
      const b = ev.target.closest("[data-status]");
      if (!b) return;
      ev.preventDefault();
      const f = b.closest("form");
      b.disabled = true;
      try { await A.api(`/admin/requests/${f.dataset.id}`, { reply: f.reply.value, ...(b.dataset.status ? { status: b.dataset.status } : {}) }); toast("Sent"); admin("requests"); }
      catch (e) { b.disabled = false; toast(e.message, 5000); }
    };
  },

  async reports(pane) {
    const { reports } = await A.api("/admin/reports");
    const KIND = { person: "a person", society: "a society", card: "a card" };
    const mail = (name, email) => `${esc(name || "No name")}${email ? ` · <a href="mailto:${esc(email)}">${esc(email)}</a>` : ""}`;
    pane.innerHTML = reports.length ? reports.map(r => `<div class="card ${r.status === "open" ? "" : "muted"}">
        <div class="name">${r.kind === "society" && r.now ? `${leagueBadge(r.now)} ` : ""}${esc(r.shown || "No name")} <span class="muted small">· ${KIND[r.kind]} · ${STATUS[r.status]}</span></div>
        <div class="small">${esc(REASONS[r.reason] || r.reason)}</div>
        ${r.note ? `<p class="small" style="white-space:pre-wrap">${esc(r.note)}</p>` : ""}
        <div class="muted small">${!r.now ? "Gone since" : r.kind === "person" ? `Now ${mail(r.now.name, r.now.email)}` : `${r.now.name === r.shown ? "" : `Now ${esc(r.now.name)} · `}${r.now.date ? `${esc(fmtDate(r.now.date))} · ` : ""}run by ${mail(r.now.owner, r.now.email)}`}</div>
        ${r.now && r.now.names && r.now.names.length ? `<div class="muted small">On it: ${esc(r.now.names.join(", "))}</div>` : ""}
        <div class="muted small">Reported ${esc(fmtDate(r.updated.slice(0, 10)))} by ${r.by_name || r.by_email ? mail(r.by_name, r.by_email) : "somebody whose account is gone"}</div>
        <div class="btnrow">${r.status === "open" ? `<button class="btn small primary" data-id="${esc(r.id)}" data-status="done">Done</button><button class="btn small" data-id="${esc(r.id)}" data-status="declined">Decline</button>${r.kind === "person" && r.now && r.now.name ? `<button class="btn small danger" data-id="${esc(r.id)}" data-status="reset" data-name="${esc(r.now.name)}">Take the name off</button>` : ""}` : `<button class="btn small" data-id="${esc(r.id)}" data-status="open">Open again</button>`}</div></div>`).join("")
      : `<p class="muted center" style="margin:30px 0">Nothing has been reported.</p>`;
    pane.onclick = async ev => {
      const b = ev.target.closest("[data-status]");
      if (!b) return;
      const reset = b.dataset.status === "reset";
      if (reset && !await confirmSheet(`Take "${b.dataset.name}" off this account?`, "It goes from the boards and cards, though not from an event's finished cards or a society site's. This account can't take it again and is asked for another. Nobody tells them why, so mail them.", { label: "Take the name off", danger: true })) return;
      b.disabled = true;
      try { await A.api(`/admin/reports/${b.dataset.id}`, reset ? { resetName: true } : { status: b.dataset.status }); admin("reports"); } catch (e) { b.disabled = false; toast(e.message, 5000); }
    };
  },

  async people(pane) {
    pane.innerHTML = `<form id="lookf"><input name="q" class="search" placeholder="Name, address or society" autocomplete="off" value="${esc(ui.adminQ || "")}"></form><div id="found"></div>`;
    const f = pane.querySelector("#lookf"), found = pane.querySelector("#found");
    const look = async () => {
      ui.adminQ = f.q.value.trim();
      if (ui.adminQ.length < 2) { found.innerHTML = ""; return; }
      found.innerHTML = `<p class="muted small">Looking…</p>`;
      try {
        const { accounts, societies } = await A.api(`/admin/lookup?q=${encodeURIComponent(ui.adminQ)}`);
        const who = m => `${esc(m.name || "No name")} · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>`;
        found.innerHTML = `${sect("Accounts")}${accounts.length ? accounts.map(a => `<div class="card"><div class="name">${esc(a.name || "No name yet")}</div>
            <div class="muted small"><a href="mailto:${esc(a.email)}">${esc(a.email)}</a> · since ${esc(fmtDate(a.created.slice(0, 10)))}${a.last_seen ? ` · last seen ${esc(ago(a.last_seen))}` : ""}</div>
            <div class="small">${plural(a.rounds, "round")} · signs in with ${esc(a.signins.join(", ") || "nothing")}</div>
            ${a.societies.length ? `<div class="small">${a.societies.map(s => `${esc(s.name)} (${esc(s.role)})`).join(", ")}</div>` : ""}</div>`).join("") : `<p class="muted small">Nobody.</p>`}
          ${sect("Societies")}${societies.length ? societies.map(s => `<div class="card"><div class="name">${esc(s.name)}</div>
            <div class="muted small">${plural(s.members, "member")}${s.owner ? ` · run by ${who(s.owner)}` : ""}</div>
            ${s.organisers.length ? `<div class="small">Organisers: ${s.organisers.map(who).join("; ")}</div>` : ""}</div>`).join("") : `<p class="muted small">None.</p>`}`;
      } catch (e) { found.innerHTML = `<div class="banner warn">${esc(e.message)}</div>`; }
    };
    f.addEventListener("submit", ev => { ev.preventDefault(); look(); });
    if (ui.adminQ) look();
    f.q.focus();
  },

  async scans(pane) {
    const { month, scans } = await A.api("/admin/scans");
    pane.innerHTML = `${sect(`Card scans in ${month}`, `<span class="muted small">${scans.reduce((n, s) => n + s.n, 0)} in all</span>`)}
      ${scans.length ? `<div class="dtable"><table><thead><tr><th>Golfer</th><th>Address</th><th class="n">Used</th><th class="n">Allowed</th></tr></thead><tbody>
        ${scans.map(s => `<tr><td>${esc(s.name || "No name")}</td><td>${esc(s.email || "")}</td><td class="n">${s.n}</td><td class="n">${s.quota}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="muted center" style="margin:30px 0">No cards scanned this month.</p>`}`;
  },

  async partners(pane) {
    const { partners: list } = await A.api("/admin/partners");
    const contracts = (ui.adminContracts || (ui.adminContracts = await A.api("/admin/contracts"))).contracts;
    const tierSel = (name, sel) => `<select name="${name}">${contracts.map(k => `<option value="${k.key}" ${k.key === sel ? "selected" : ""}>${esc(k.name)} · ${k.seats} seats</option>`).join("")}</select>`;
    pane.innerHTML = `${list.length ? `<div class="dtable"><table><thead><tr><th>Partner</th><th>Kind</th><th>Contract</th><th class="n">Seats</th><th>Until</th><th>Owner</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr><td><a href="#partner/${esc(p.id)}">${esc(p.name)}</a>${p.plan ? `<br><span class="muted small">${esc(p.plan)}</span>` : ""}</td><td>${esc(KIND_WORD[p.kind] || p.kind)}</td><td>${esc(p.tier)}${p.live ? "" : " · <b>ended</b>"}</td>
        <td class="n">${p.used} of ${p.seats}</td><td>${p.expires ? esc(fmtDate(p.expires)) : ""}</td><td>${esc(p.owner || "")}</td><td><button class="btn small" data-act="plan" data-id="${esc(p.id)}">Contract</button></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="muted small">No partners yet.</p>`}
      ${sect("A new partner")}<div class="card"><form id="newp"><div class="two"><label style="margin-top:0">Name<input name="name" required maxlength="80"></label>
        <label style="margin-top:0">Kind<select name="kind"><option value="course">Golf course</option><option value="company">Company</option></select></label></div>
        <div class="two"><label>Contract${tierSel("tier", "crest")}</label><label>Owner's email <span class="muted">(signed in once)</span><input name="owner" type="email" required></label></div>
        <div class="two"><label>Until<input name="expires" type="date"></label><label>What was agreed<input name="plan" maxlength="200" placeholder="EUR 990 a year, invoiced"></label></div>
        <button class="btn primary" type="submit" style="margin-top:10px">Start the partner</button></form></div>`;
    pane.querySelector("#newp").addEventListener("submit", async ev => {
      ev.preventDefault();
      const fd = Object.fromEntries(new FormData(ev.target));
      try { const r = await A.api("/club", { ...fd, expires: fd.expires || null }); toast(`${r.name} started`); go(`#partner/${r.id}`); } catch (e) { toast(e.message, 6000); }
    });
    pane.onclick = async ev => {
      const b = ev.target.closest("[data-act=plan]");
      if (!b) return;
      const p = list.find(x => x.id === b.dataset.id);
      let el = null;
      const v = await sheet({ title: p.name, lead: "The contract: what it includes, how many seats, until when.",
        body: `<form id="planf"><label>Contract${tierSel("tier", p.tier)}</label><div class="two"><label>Seats <span class="muted">(empty: the contract's)</span><input name="seats" inputmode="numeric" placeholder="${p.seats}"></label>
          <label>Until<input name="expires" type="date" value="${esc(p.expires || "")}"></label></div><label>What was agreed<input name="plan" value="${esc(p.plan || "")}"></label>
          <label class="switch"><span>Active</span><input type="checkbox" name="active" ${p.active ? "checked" : ""}></label></form>`,
        actions: [{ label: "Save", value: "ok", kind: "primary" }, { label: "Cancel", value: "no" }], onOpen: s => { el = s; } });
      if (v !== "ok" || !el) return;
      const f = el.querySelector("#planf");
      try {
        await A.api(`/club/${p.id}/plan`, { tier: f.tier.value, ...(f.seats.value ? { seats: Number(f.seats.value) } : {}), expires: f.expires.value || null, plan: f.plan.value, active: f.active.checked });
        toast("Saved"); admin("partners");
      } catch (e) { toast(e.message, 5000); }
    };
  },

  async enquiries(pane) {
    const { enquiries } = await A.api("/admin/enquiries");
    pane.innerHTML = enquiries.length ? enquiries.map(e => `<div class="card ${e.handled ? "muted" : ""}"><div class="row"><div><div class="name">${esc(e.org)} <span class="muted small">· ${e.kind === "course" ? "golf course" : "company"}${e.tier ? ` · ${esc(e.tier)}` : ""}${e.size ? ` · ${esc(e.size)}` : ""}</span></div>
        <div class="muted small">${esc(e.name)} · <a href="mailto:${esc(e.email)}">${esc(e.email)}</a>${e.phone ? ` · ${esc(e.phone)}` : ""} · ${esc(fmtDate(e.created.slice(0, 10)))}</div></div>
        <label class="switch"><span>Handled</span><input type="checkbox" data-id="${esc(e.id)}" ${e.handled ? "checked" : ""}></label></div>${e.message ? `<p class="small" style="white-space:pre-wrap">${esc(e.message)}</p>` : ""}</div>`).join("")
      : `<p class="muted center" style="margin:30px 0">Nothing from the site yet.</p>`;
    pane.querySelectorAll("input[data-id]").forEach(i => i.addEventListener("change", async () => {
      try { await A.api(`/admin/enquiries/${i.dataset.id}`, { handled: i.checked }); } catch (e) { toast(e.message, 5000); i.checked = !i.checked; }
    }));
  },
};

// ---------------------------------------------------------------- this phone: its server, its own copy, its refusals
function thisPhone() {
  const cfg = Y.config() || { url: "", anonKey: "", label: "" };
  const st = Y.sync;
  const status = st.status === "off" ? "Not connected" : st.status === "error" ? `Problem: ${st.error}` : st.status === "syncing" ? "Syncing…" : `Synced with ${cfg.label || "the backend"}${st.lastPull ? " · last check " + new Date(st.lastPull).toTimeString().slice(0, 5) : ""}`;
  const done = S.rounds().filter(r => r.status === "done");
  // seen here: Home and the score pad stop saying so
  S.seeRefusals();
  page("Admin", `${Y.config() && A.signedIn() ? tabRow("phone") : ""}
    <div class="card"><div class="row"><div><div class="name">${esc(status)}</div><div class="muted small">${S.players().length} players · ${S.rounds().length} rounds · ${S.leagues().length} societies on this phone</div></div><button class="btn small" data-act="sync-now">Sync now</button></div>
      <div class="btnrow"><button class="btn small" data-act="resync">Fetch everything again</button>${DATA.sync && !Y.isDefault() ? `<button class="btn small" data-act="sync-default">Back to the built-in connection</button>` : ""}</div></div>
    <details class="card foldrow"><summary>Point this phone at another backend</summary>
      <p class="muted small">Only for somebody running their own Hagolf backend.</p>
      <form id="syncf">
        <label>Address<input name="url" value="${esc(cfg.url)}" placeholder="https://hagolf.….workers.dev" autocapitalize="off" autocorrect="off"></label>
        <label>Key<input name="anonKey" value="${esc(cfg.anonKey)}" autocapitalize="off" autocorrect="off"></label>
        <label>Name<input name="label" value="${esc(cfg.label || "")}" placeholder="e.g. Hagolf"></label>
        <button class="btn primary wide" type="submit" style="margin-top:12px">Test and save</button></form></details>
    ${sect("This phone's copy")}
    <div class="card"><p class="muted small" style="margin:0 0 8px">Everything this phone holds, as a file another phone can import${S.state.settings.lastExport ? `; last saved ${esc(S.state.settings.lastExport.slice(0, 16).replace("T", " "))}` : ""}.</p>
      <div class="two"><button class="btn" data-act="export">Save this phone's copy</button><label class="btn">Import a copy<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>
    ${S.state.quarantine.length ? `${sect("Refused by the server")}<div class="card"><div class="muted small">${S.state.quarantine.slice(-5).map(q => `${esc(q.table)} · ${esc(refusalText(q.reason))}`).join("<br>")}</div><button class="btn small danger" data-act="clear-q" style="margin-top:8px">Clear this list</button></div>` : ""}
    ${sect("For the desktop kit")}
    <div class="list">${done.slice(0, 20).map(r => `<div><div><div class="name">${esc(r.name)}</div><div class="muted small">${esc(roundWhere(r))} · ${esc(fmtDate(r.date))}</div></div><button class="btn small" data-act="yaml" data-rid="${r.id}">tournament.yaml</button></div>`).join("") || `<div class="muted small">No finished rounds yet.</div>`}</div>`,
    { back: "#me/settings", wide: true, bell: false });
  if (Y.config() && A.signedIn()) bindTabs();
  document.getElementById("syncf").addEventListener("submit", async ev => {
    ev.preventDefault();
    const c = { url: ev.target.url.value.trim(), anonKey: ev.target.anonKey.value.trim(), label: ev.target.label.value.trim() };
    if (!c.url && !c.anonKey) { Y.setConfig(null); toast("Back to the built-in connection"); return thisPhone(); }
    if (!c.url.startsWith("http") || !c.anonKey) return toast("Both the address and the key are needed");
    try { await Y.test(c); } catch (err) { return toast(`Could not connect: ${err.message}`, 6000); }
    Y.setConfig(DATA.sync && c.url === DATA.sync.url && c.anonKey === DATA.sync.anonKey ? null : c);
    toast("Connected"); thisPhone();
  });
  document.getElementById("imp").addEventListener("change", async ev => {
    const f = ev.target.files[0];
    if (!f) return;
    try { const res = S.importJSON(await f.text()); toast(`Imported: ${plural(res.added, "record")} added or updated`, 5000); thisPhone(); } catch (err) { toast(err.message, 5000); }
  });
  bind(async ev => {
    const b = ev.target.closest("[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "sync-now") { await Y.pushAndPull(); toast(Y.sync.status === "error" ? `Sync problem: ${Y.sync.error}` : "Synced"); return thisPhone(); }
    if (act === "resync") {
      toast("Fetching everything…", 4000);
      const n = await Y.resync();
      toast(Y.sync.status === "error" ? `Could not fetch: ${Y.sync.error}` : `Fetched ${plural(n.rounds, "round")}, ${plural(n.players, "player")}, ${plural(n.leagues, "society", "societies")}`, 5000);
      return location.reload();
    }
    if (act === "sync-default") { Y.setConfig(null); return thisPhone(); }
    if (act === "export") { await saveFiles([new File([S.exportJSON()], `hagolf-backup-${S.today()}.json`, { type: "application/json" })], "Hagolf backup"); return thisPhone(); }
    if (act === "clear-q") { S.state.quarantine = []; S.save(); return thisPhone(); }
    if (act === "yaml") { const r = S.getRound(b.dataset.rid); return saveFiles([new File([S.toYAML(r)], `${slugFile(r.name).toLowerCase()}-tournament.yaml`, { type: "text/plain" })], r.name); }
  });
}
