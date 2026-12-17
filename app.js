// Hagolf: wires the stores to the screens and starts the router. Everything on screen lives under screens/.
import * as S from "./store.js";
import * as Y from "./sync.js";
import * as A from "./auth.js";
import * as N from "./notify.js";
import * as F from "./social.js";
import * as B from "./brand.js";
import { applyBrand, toast, atDoor, TABS } from "./ui.js";
import { route } from "./router.js";
import { home } from "./screens/home.js";

const onHome = () => !location.hash || location.hash === "#home";

// a redraw is rude in the middle of typing, scoring, a sheet full of rendered images, or a hole of Dale's Daily
// the score screen takes another scorer's numbers too, but never under a thumb that is still tapping
let lastTap = 0;
document.addEventListener("pointerdown", () => { lastTap = Date.now(); }, true);
const undisturbed = () => !(document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))
  && !(document.querySelector(".thumbs, .progress, .sheet-wrap, .dh-stage") || location.hash.startsWith("#join/"))
  && !(location.hash.startsWith("#score/") && Date.now() - lastTap < 2500);

// A change held back while a sheet is open or a box is being typed in is drawn once that is over: the sheet closing
// and the box losing focus are watched only while something is owed, and the score pad's pause runs out by itself.
let owed = false, watch = null, timer = null;
const settle = () => {
  clearTimeout(timer);
  if (owed && !undisturbed()) { timer = setTimeout(settle, 1500); return; }
  if (watch) { watch.disconnect(); watch = null; }
  if (owed) { owed = false; route(); }
};
const redraw = () => {
  if (undisturbed()) { owed = false; return route(); }
  owed = true;
  if (!watch) { watch = new MutationObserver(() => setTimeout(settle, 0)); watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); }
  clearTimeout(timer);
  timer = setTimeout(settle, 1500);
};
document.addEventListener("focusout", () => setTimeout(settle, 0));
window.addEventListener("hashchange", () => { owed = false; settle(); });

// other phones' changes: redraw the current screen
let lastSyncStatus = Y.sync.status;
Y.onChange(({ changed, status }) => {
  const signedOutNow = Y.sync.status !== lastSyncStatus && (Y.sync.status === "signedout" || lastSyncStatus === "signedout");
  lastSyncStatus = Y.sync.status;
  if (changed || (signedOutNow && onHome())) redraw();
});
S.setOnSave(Y.schedulePush);

// Landing on a tab is when you look to see what changed, so it fetches; only on navigation, since route() also
// runs after every pull that changed something and syncing there would loop.
const onTab = () => { const h = location.hash || "#home"; return TABS.some(([, href]) => href === h); };
window.addEventListener("hashchange", () => { route(); if (onTab()) Y.pushAndPull(); });
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); window.__installPrompt = e; if (atDoor()) route(); else if (onHome()) home(); });
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").then(reg => {
    const watch = w => w && w.addEventListener("statechange", () => {
      if (w.state === "installed" && navigator.serviceWorker.controller) { window.__updateReady = true; window.__updateWorker = w; toast("New version ready: go Home and tap the banner", 4000); if (onHome()) home(); }
    });
    watch(reg.installing);
    reg.addEventListener("updatefound", () => watch(reg.installing));
    // The browser only looks for a new sw.js on a navigation, and an installed app on a phone almost never
    // navigates: it is resumed from the background and moves between screens by hash. So it asks each time the
    // app comes back to the front, at most once a minute; an unchanged sw.js costs one 304.
    let lastCheck = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck < 60_000) return;
      lastCheck = Date.now();
      reg.update().catch(() => {});  // offline or a flaky network: the next resume tries again
    });
  }).catch(e => console.warn("sw", e));
  navigator.serviceWorker.addEventListener("controllerchange", () => location.reload());
}

applyBrand();
A.onChange(applyBrand);
A.onChange(s => S.takeAccountKeep(s.account));
S.takeAccountKeep(A.account());

// What is waiting is asked for after every sync; the home screen and the bell redraw when it changes.
N.onChange(() => { if (onHome() || location.hash === "#updates" || /^#arcade(\/(daily|1v1))?$/.test(location.hash)) route(); else { const b = document.querySelector(".top .iconbtn[href='#updates']"); if (b) route(); } });
// Notices and friends change on the server without any synced row changing (a place sent to my address, a friend
// accepted elsewhere, an event called off), so they are asked after every pull and on coming back to the app, at
// most twice a minute unless rows changed.
let lastAsked = 0;
const askAgain = (now = false) => { if (!now && Date.now() - lastAsked < 30_000) return; lastAsked = Date.now(); N.refresh(); F.refresh(); };
Y.onChange(({ changed, status }) => { if (status) askAgain(!!changed); if (changed) B.refreshBrands().then(redraw); });
A.onChange(() => askAgain(true));
if (A.signedIn()) askAgain(true);
Y.start();
route();

// The account is read again whenever the app is opened or looked at again, and the screen redrawn only if its
// partner seats changed.
const recheck = async () => { if (await A.recheck() && undisturbed()) route(); };
recheck();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { recheck(); askAgain(); } });
