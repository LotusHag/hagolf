// Offline cache. The version is stamped by app/build.py; a new version replaces the whole cache on next load.
const VERSION = "20261230-222622";
const CACHE = `hagolf-${VERSION}`;
// Stamped by app/build.py from what dist/ actually holds, so a new screen file is never missing offline: each file and
// the start of its SHA-256.
const SHELL = {"./": "21e1b88780968204", "./app.css": "43006709c231cf62", "./app.js": "3bd2b5d638391912", "./auth.js": "b2f8216c19bb16d2", "./avatar.js": "01a31809b96c7cdb", "./boot.js": "847c79e24031733f", "./brand.js": "1bee23db65464cad", "./brandsheets.js": "952b72a4e58f7a9a", "./cards.js": "b6b655a2cab7e259", "./charts.js": "7edada13bc422090", "./data.js": "f3732f377708a8f1", "./distances.js": "7d8287d7c7ff7240", "./draw.js": "a6392bd60a1257e8", "./early.js": "8d4074ae56fa84e4", "./flights.js": "bf6d73b92ef4a1ee", "./idb.js": "096ce65de005809e", "./images.js": "6396b02f0a50b965", "./index.html": "21e1b88780968204", "./manifest.webmanifest": "10f071fe83959b4e", "./model.js": "385442c196670ad7", "./motion.css": "5ab8a3935bfacbc9", "./native.js": "464fc6148e491ff9", "./notify.js": "5512d92ec734226c", "./pad.js": "c57296784267634c", "./patch.js": "0f3babeccfa615dd", "./places.js": "2abe0ab1c06066b2", "./plan.js": "f7b8cb03e7c0d973", "./posters.js": "91a35407e3098911", "./reasons.js": "f0f586449d0f5687", "./router.js": "a004afd3ba5271a0", "./sample.js": "63ad825916ee6f17", "./sheet.js": "f379476b48720ff9", "./social.js": "550de183d6babb4f", "./statsposters.js": "0fc695e69ffcc5df", "./store.js": "60133af6e61a46c0", "./sync.js": "1bd655e458e15e8f", "./ui.js": "623bae4cd7ce7f71", "./fonts/alegreya-sans/AlegreyaSans-Bold.ttf": "714401741196ec01", "./fonts/alegreya-sans/AlegreyaSans-Regular.ttf": "25fdad1e302a9de3", "./fonts/alegreya-sc/AlegreyaSC-Bold.ttf": "e11ebd4f26504a60", "./fonts/anton/Anton-Regular.ttf": "d60ac50020f07c49", "./fonts/audiowide/Audiowide-Regular.ttf": "13df9a30394d422d", "./fonts/barlow/Barlow-Regular.ttf": "ee3a65d87ec54d9e", "./fonts/barlow/Barlow-SemiBold.ttf": "f6addfe159a716b5", "./fonts/barlow-condensed/BarlowCondensed-ExtraBoldItalic.ttf": "bd5c4ef9f9efccb0", "./fonts/cabin-sketch/CabinSketch-Bold.ttf": "0961688037b97947", "./fonts/cinzel/Cinzel-Bold.ttf": "76684df3c5af094d", "./fonts/crimson-pro/CrimsonPro-Regular.ttf": "049f2b5ade18b1ae", "./fonts/crimson-pro/CrimsonPro-SemiBold.ttf": "bda693e879ebc7a8", "./fonts/exo-2/Exo2-Bold.ttf": "40d7062afde644a4", "./fonts/exo-2/Exo2-Regular.ttf": "fd78bfe70ef26bcf", "./fonts/fredoka/Fredoka-SemiBold.ttf": "304fc16532c40c2f", "./fonts/graduate/Graduate-Regular.ttf": "971222b309851d86", "./fonts/ibm-plex-sans/IBMPlexSans-Regular.ttf": "73eacd26c1ee8cdc", "./fonts/ibm-plex-sans/IBMPlexSans-SemiBold.ttf": "8b1c499fcd85298b", "./fonts/ibm-plex-sans-condensed/IBMPlexSansCondensed-SemiBold.ttf": "dd1ed3ce499d7b46", "./fonts/inter/Inter-Regular.ttf": "a751f4612b280b0b", "./fonts/inter/Inter-SemiBold.ttf": "552c630dbfeaeb58", "./fonts/inter-tight/InterTight-ExtraBold.ttf": "01e79e03b60c71d0", "./fonts/josefin-sans/JosefinSans-Bold.ttf": "6cfbfc775a30c5d6", "./fonts/jost/Jost-Regular.ttf": "5c9c1fb14862b224", "./fonts/jost/Jost-SemiBold.ttf": "5e030df39afdd93c", "./fonts/kalam/Kalam-Bold.ttf": "2f6576601db015d4", "./fonts/libre-baskerville/LibreBaskerville-Bold.ttf": "62e23c5e6bf1e68f", "./fonts/libre-baskerville/LibreBaskerville-Regular.ttf": "df9fddf43dbd7de4", "./fonts/nunito/Nunito-Bold.ttf": "236ea37d091d811f", "./fonts/nunito/Nunito-Regular.ttf": "ecad4f27cf2c6f6a", "./fonts/nunito-sans/NunitoSans-ExtraBold.ttf": "6a0365cbf8459709", "./fonts/nunito-sans/NunitoSans-Regular.ttf": "d8820181b2ca349d", "./fonts/oswald/Oswald-SemiBold.ttf": "899e346a4c71623f", "./fonts/patrick-hand/PatrickHand-Regular.ttf": "0f173b3e6cb6d1af", "./fonts/pt-serif/PTSerif-Bold.ttf": "a4e4ed3f9cb90322", "./fonts/pt-serif/PTSerif-Regular.ttf": "5aa5752bbe0b6c8e", "./fonts/shrikhand/Shrikhand-Regular.ttf": "e38d824b9c911856", "./fonts/source-serif-4/SourceSerif4-Regular.ttf": "5197467d537e39a6", "./fonts/source-serif-4/SourceSerif4-SemiBold.ttf": "fcc3b1feb200fe95", "./fonts/vt323/VT323-Regular.ttf": "cf4de751ada78cea", "./icons/apple-touch-icon.png": "b8fc5d8396dd8b6b", "./icons/icon-192.png": "d7296d3fd5d50408", "./icons/icon-512.png": "6df48a74012bed54", "./icons/icon-maskable-512.png": "0e8508f5723fd767", "./screens/admin.js": "4e70dd6bdffe27c1", "./screens/against.js": "461221008613d788", "./screens/clubs.js": "d845870aa09448d6", "./screens/course.js": "ee19f9d3fc91ca2b", "./screens/elocalc.js": "78780444a1a51d23", "./screens/event.js": "c1432156f722fcbf", "./screens/eventseats.js": "c462e43fdc579443", "./screens/extras.js": "9a6d65a69ec243d4", "./screens/formats.js": "81b1052b4072a522", "./screens/front.js": "d58ef03a05f6aa1c", "./screens/gate.js": "69a0cc8e2fb9b2c6", "./screens/home.js": "ba660ec0dbd09fe9", "./screens/kinds.js": "c8a4d5a1888e61df", "./screens/league.js": "87adc89176eb9c9f", "./screens/leagues.js": "07e7d681ebf411de", "./screens/legal.js": "4a306e650c05f002", "./screens/live.js": "ec5e408039f59745", "./screens/liveboard.js": "e45f8f7a53835b25", "./screens/log.js": "d99691d56476b409", "./screens/me.js": "630535197f15ce75", "./screens/mehead.js": "f4a8c047ba807b5f", "./screens/mine.js": "52ebaea36473d90b", "./screens/partner.js": "9ba1a3e6be69ab5d", "./screens/people.js": "2e12a47ff8e7f326", "./screens/play.js": "00178281291d8d82", "./screens/players.js": "2856b86917d28d27", "./screens/playoff.js": "ca464607cdf148d3", "./screens/public.js": "c1d9d5b0c38eaab8", "./screens/range.js": "c2998d076f5f49c3", "./screens/report.js": "ca5027e50bf1e94b", "./screens/review.js": "aefb2f98fb0dd3cb", "./screens/rights.js": "18411c77c015f942", "./screens/roster.js": "c9aed895bf5ef28c", "./screens/score.js": "62a4ebaed89f383f", "./screens/seating.js": "efec5819362f95bf", "./screens/seatsheet.js": "bb71ab070ecc7ed3", "./screens/series.js": "202e57152ab4f2ea", "./screens/shots.js": "9b258d17381d2dd1", "./screens/stats.js": "1fc619516fd4fbf7", "./screens/together.js": "1c22d875389f65b6", "./screens/trends.js": "147e092cc9fa43bf", "./screens/updates.js": "9d96ace42823e84c", "./vendor/qrcode.js": "18ae399f81182bc9"};
const TRIES = 5, WAIT = 8000;

// For about a minute after a release Cloudflare can still hand out an old file beside the new ones, and a mix of two
// versions opens as a blank screen. So a file that is not this version's is asked for again, and if it stays wrong the
// install fails: the phone keeps the version it has and tries again the next time the app opens.
async function store(cache, file) {
  for (let i = 1; ; i++) {
    const res = await fetch(`${file}?v=${VERSION}-${i}`, { cache: "reload" }).catch(() => null);
    if (res && res.ok) {
      const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", await res.clone().arrayBuffer()));
      if ([...sum.slice(0, 8)].map(b => b.toString(16).padStart(2, "0")).join("") === SHELL[file]) return cache.put(file, res);
    }
    if (i === TRIES) throw new Error(`${file} is not from ${VERSION}`);
    await new Promise(done => setTimeout(done, WAIT));
  }
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(Object.keys(SHELL).map(f => store(c, f))))
    .then(() => self.skipWaiting(), async err => { await caches.delete(CACHE); throw err; }));  // a new version takes over at once; the page reloads on controllerchange
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("message", e => {
  if (e.data === "skipWaiting") self.skipWaiting();
});

// A push carries no payload at all: it says a round has been added and nothing else, so no name, no course and
// no score travels through a push service. The app says which round once it is opened, and is told to go and
// look while it is already open.
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    await self.registration.showNotification("Hagolf", {
      body: "A new round has been added.",
      icon: "./icons/icon-192.png", badge: "./icons/icon-192.png",
      tag: "hagolf-round", renotify: false, data: { url: "./#home" },
    });
    for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) c.postMessage("notifications");
  })());
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL((e.notification.data && e.notification.data.url) || "./#home", self.registration.scope).href;
    for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) {
      if (c.url.startsWith(self.registration.scope)) { c.postMessage("notifications"); return c.focus(); }
    }
    return self.clients.openWindow(url);
  })());
});

// The Worker answers these paths on the app's own origin (run_worker_first in cloudflare/wrangler.toml); they are
// live data and must never be answered from, or written into, the offline cache.
const API = /^\/(rest|functions|auth|account|club|league|notifications|push|public|friends|round|contact|golfer|claims|event|society|redeem|enquiry|admin|health|\.well-known)(\/|$)/;

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && API.test(url.pathname)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  })));
});
