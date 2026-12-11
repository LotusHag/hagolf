// The iOS app is this same web app inside a Capacitor shell (app/native). This is the one place that knows: the
// rest of the app asks here, and in a browser or the Android TWA every answer is "no".
const cap = () => window.Capacitor;

export const isNative = () => { try { return !!cap()?.isNativePlatform?.(); } catch (e) { return false; } };
export const platform = () => isNative() ? cap().getPlatform() : "web";

const plugins = {};
/** A native plugin by its registered name, or null when absent, so the web build never breaks without it. */
export function plugin(name) {
  if (!isNative()) return null;
  if (!(name in plugins)) {
    const c = cap();
    let p = c.Plugins?.[name] || null;
    if (!p && c.isPluginAvailable?.(name)) { try { p = c.registerPlugin(name); } catch (e) { p = null; } }
    plugins[name] = p;
  }
  return plugins[name];
}

/** A tap on a phone that has one (style LIGHT, MEDIUM or HEAVY); nothing anywhere else. Safari on the web has no vibration. */
export function haptic(style = "LIGHT") {
  const h = plugin("Haptics");
  if (h) h.impact({ style }).catch(() => {});
  else if (navigator.vibrate) { try { navigator.vibrate({ LIGHT: 10, MEDIUM: 18, HEAVY: 28 }[style] || 10); } catch (e) { /* not allowed here */ } }
}
/** Something went right: the phone's own success pattern, or two short knocks. */
export function hapticSuccess() {
  const h = plugin("Haptics");
  if (h) h.notification({ type: "SUCCESS" }).catch(() => {});
  else if (navigator.vibrate) { try { navigator.vibrate([18, 70, 18]); } catch (e) { /* not allowed here */ } }
}

// The screen stays on while a card is being scored or a board is on the wall; the phone lets go when the app is hidden, so it is asked again on return.
let wake = null, wantAwake = false;
async function holdAwake() {
  if (!wantAwake || wake || document.visibilityState !== "visible" || !navigator.wakeLock) return;
  try {
    wake = await navigator.wakeLock.request("screen");
    wake.addEventListener("release", () => { wake = null; });
    if (!wantAwake) keepAwake(false);
  } catch (e) { wake = null; }
}
export function keepAwake(on) {
  wantAwake = on;
  if (on) holdAwake();
  else if (wake) { wake.release().catch(() => {}); wake = null; }
}
document.addEventListener("visibilitychange", holdAwake);

// A universal link tapped elsewhere opens the app, not the page: follow it, keeping the fragment the route lives in.
plugin("App")?.addListener?.("appUrlOpen", ({ url }) => {
  let u;
  try { u = new URL(url); } catch (e) { return; }
  if (u.origin !== location.origin) return;
  if (u.pathname === location.pathname && u.hash) location.hash = u.hash;
  else location.href = u.href;
});
