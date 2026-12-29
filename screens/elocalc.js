// One player's Elo day as a slideshow: the two cards, who was expected to win, each match into the formula, that
// player's total, everyone else, then the day. Each slide fills its numbers in, then the next one comes.
import * as S from "../store.js";
import { esc, sheet, firstName, fmtDate } from "../ui.js";
import { ELO, ELO_BASIS } from "../model.js";
import { eloWorking, eloDelta, majorTimes, handedIn, standingsFor, toWhole, FORMAT_NAMES } from "./formats.js";

const STEP_MS = 800, ENTER_MS = 900, LINGER_MS = 1800;
const NAMES = { points: "Stableford", gross: "Stroke play", netmatch: "Net match", match: "Gross match", net: "Net score", played: "Match play" };
const UNITS = { points: "points", gross: "strokes", net: "strokes", netmatch: "holes", match: "holes", played: "holes" };
const SHORT = { points: "Stbl", gross: "Strokes", netmatch: "Net", match: "Gross", net: "Net", played: "Match" };
const BOARDS = { points: "the Stableford board", gross: "the gross board", net: "the net board", netmatch: "the net matches", match: "the gross matches", played: "the match play" };

const frac = x => ({ 0.25: "¼", 0.5: "½", 0.75: "¾", 1.5: "1½" })[x] ?? String(+x.toFixed(2));
const sgn = (x, dp) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(dp)}`;
const rt = x => String(Math.round(x * 10) / 10);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Who took one match and by how much, in its own units, with the two names already escaped. */
function verdict(g, me, them) {
  const n = Math.abs(g.d ?? 0), who = g.s === 1 ? me : g.s === 0 ? them : null, lost = g.s === 1 ? them : me;
  if (g.b === "points") return who ? `${who} won by ${plural(n, "point")}` : "level on points";
  if (g.b === "played") return who ? `${who} won ${esc(g.margin || `${n} up`)}` : "halved";
  if (g.b === "match" || g.b === "netmatch") return who ? `${who} won, ${n} up` : "all square";
  if (g.d === null) return `${who} won: no card from ${lost}`;
  return who ? `${who} won by ${plural(n, "stroke")}` : "level";
}

/**
 * The slides as HTML. Every number sits in a slot holding its letter and its number in one grid cell, so a slot is
 * as wide as the wider of the two and nothing moves when it turns over; `data-st` is the step that turns it. Each
 * slide owns the steps from its first (shown, nothing filled) to its last.
 */
function slides(W, me, nameOf) {
  let n = 0;
  const step = () => ++n;
  const sl = (st, letter, value, cls = "") => `<span class="sl${cls}" data-st="${st}">${letter ? `<i aria-hidden="true">${letter}</i>` : ""}<b>${value}</b></span>`;
  const out = [];
  const slide = (title, build) => { const from = step(); const html = build(from); out.push({ title, html, from, to: n }); };
  const all = W.cards.flatMap(c => c.opponents.map(o => ({ ...o, c })));
  const byWeight = xs => [...xs].sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  // the player shown in full is the one who moved the day most, from a round of golf rather than a match play round
  const o = byWeight(all.filter(x => !x.played))[0] || byWeight(all)[0];
  const them = nameOf(o);
  const R = s => s === 1 ? "1" : s === 0 ? "0" : "½";
  const Rword = s => s === 1 ? "a win" : s === 0 ? "a loss" : "a draw";

  slide(`${me} v ${them}`, () => {
    if (o.played) {
      const s = step();
      return `<p class="es-lead">A match play round: one match, on the holes it was won by${o.games[0].w !== 1 ? `, worth ${frac(o.games[0].w)} of a game here` : ""}.</p>
        <div class="es-big">${sl(s, "", verdict(o.games[0], me, them), " es-txt")}</div>`;
    }
    const G = b => o.games.find(g => g.b === b);
    const rows = [
      { label: "Strokes", a: o.mine.gross, b: o.theirs.gross, g: G("gross") || G("net") },
      { label: "Stableford", a: o.mine.pts, b: o.theirs.pts, g: G("points") },
      ...(o.holes ? [["netmatch", "Net match"], ["match", "Gross match"]].map(([k, label]) => ({ label, sub: `holes won, ${o.holes[k].halved} halved`, a: o.holes[k].won, b: o.holes[k].lost, g: G(k) })) : []),
    ];
    const off = rows.some(r => !r.g);
    return `<div class="es-cards"><span></span><b>${me}</b><b>${them}</b>
      ${rows.map(r => { const v = step(), d = r.g ? step() : 0;
        return `<span class="l${r.g ? "" : " es-off"}">${r.label}${r.sub ? `<small>${r.sub}</small>` : ""}</span>${sl(v, "", r.a ?? "–", " v")}${sl(v, "", r.b ?? "–", " v")}
        ${r.g ? `<span class="es-vd">${sl(d, "", `→ ${verdict(r.g, me, them)}`, " es-txt")}</span>` : ""}`; }).join("")}</div>
      ${off ? `<p class="es-note">A row without an arrow does not count in this table.</p>` : ""}`;
  });

  slide("Who was expected to win", () => {
    const rS = step(), eS = step(), pS = step(), wS = step();
    const fav = o.E > 0.5 ? me : o.E < 0.5 ? them : null, p = Math.round(Math.max(o.E, 1 - o.E) * 100);
    return `<p class="es-lead">Ratings before the day</p>
      <div class="es-pair"><span>${me} ${sl(rS, "", rt(o.c.rating))}</span><span>${them} ${sl(rS, "", rt(o.rating))}</span></div>
      <div class="eln">E = 1 ÷ (1 + 10<sup>(${sl(eS, "theirs", rt(o.rating))} − ${sl(eS, "yours", rt(o.c.rating))}) ÷ ${ELO.scale}</sup>) = ${sl(eS, "E", o.E.toFixed(2), " sl-ans")}</div>
      <div class="es-big">${sl(pS, "", fav ? `${fav} was expected to win, ${p}%` : "An even game, 50%", " es-txt")}</div>
      <div class="eln">${sl(wS, "", `A win was worth 1 − ${o.E.toFixed(2)} = <b>${sgn(1 - o.E, 2)}</b> for ${me}, a loss −${o.E.toFixed(2)} × ${frac(ELO.loss)} = ${sgn(-o.E * ELO.loss, 2)}`, " es-txt")}</div>`;
  });

  for (const g of o.games) {
    slide(NAMES[g.b] || g.b, () => {
      const leans = g.d !== null && Math.abs(g.f - 1) > 0.005;
      const cost = g.L !== undefined && g.L !== 1;
      const rS = step(), mS = step(), lS = leans ? step() : 0, wS = g.w !== 1 ? step() : 0, cS = cost ? step() : 0, fS = step(), vS = step();
      const d = g.d === null ? null : Math.abs(g.d), raw = d === null ? 1 : Math.log(1 + 3 * d / g.t) / Math.log(4), most = g.most ?? 2;
      const unit = UNITS[g.b] || "";
      return `<p class="es-lead">${verdict(g, me, them)}</p>
        <div class="es-lets">
          <div><b>R</b> = ${sl(rS, "R", R(g.s))} <small>${Rword(g.s)} for ${me}</small></div>
          <div><b>M</b> = ${d === null ? `${sl(mS, "M", "1")} <small>no margin with a card missing</small>`
            : `ln(1 + 3 × ${sl(mS, "d", d)} ÷ ${sl(mS, "t", frac(g.t))}) ÷ ln 4 = ${sl(mS, "M", frac(leans ? g.m : g.M))} <small>won by d; ${frac(g.t)} ${unit} is a normal win${g.n !== 18 ? ` on ${g.n} holes` : ""}${raw > most ? `, and ${frac(most)} is the most${most !== 2 ? " without the handicap" : ""}` : raw < 0.5 ? ", and ½ the least" : ""}</small>`}</div>
          ${leans ? `<div>× ${sl(lS, "", frac(g.f))} = <b>${sl(lS, "", frac(g.M))}</b> <small>${g.f < 1 ? "the favourite won, so it counts a little less" : "the underdog won, so it counts a little more"}</small></div>` : ""}
          ${wS ? `<div><b>w</b> = ${sl(wS, "w", frac(g.w))} <small>its share of the game</small></div>` : ""}
          <div><b>E</b> = ${o.E.toFixed(2)} <small>from the slide before</small></div>
          ${cS ? `<div><b>L</b> = ${sl(cS, "L", frac(g.L))} <small>it cost ${me} points, so ${frac(g.L)} of it counts</small></div>` : ""}
        </div>
        <p class="elof">${g.w !== 1 ? `${sl(fS, "w", frac(g.w))} × ` : ""}${sl(fS, "M", frac(g.M))} × ${cS ? `${sl(fS, "L", frac(g.L))} × ` : ""}(${sl(fS, "R", R(g.s))} − ${sl(fS, "E", o.E.toFixed(2))}) = ${sl(vS, "", sgn(g.v, 3), " sl-ans")}</p>`;
    });
  }

  if (o.games.length > 1) slide(`Against ${them}`, () => {
    const parts = o.games.map(g => ({ g, s: step() })), tS = step();
    return `<div class="es-sum">${parts.map(({ g, s }) => `<span>${NAMES[g.b]}</span>${sl(s, "", sgn(g.v, 3))}`).join("")}
      <span class="es-tot">${them}</span>${sl(tS, "", sgn(o.v, 3), " sl-ans es-tot")}</div>`;
  });

  // everyone: a round of golf is a row with each of the table's matches; a match play round is one match, so its own section.
  // A day of nothing but match play was played against your own match alone: one opponent needs no list, a fourball's two do.
  W.cards.forEach((c, ci) => {
    const onlyMatches = c.opponents.every(x => x.played);
    if (onlyMatches && c.opponents.length < 2) return;
    slide(onlyMatches ? "Your match" : W.cards.length > 1 ? `Everyone on card ${ci + 1}` : "Everyone you played", from => {
      const golf = byWeight(c.opponents.filter(x => !x.played)), mp = byWeight(c.opponents.filter(x => x.played));
      const kinds = golf.length ? golf[0].games.map(g => g.b) : [];
      const split = kinds.length > 1, cols = split ? kinds.length : 1;
      const at = x => x.id === o.id && x.played === o.played && c === o.c ? from : step();
      const row = x => { const s = at(x);
        return `<tr${s === from ? ` class="es-me"` : ""}><td>${nameOf(x)}</td>${split && !x.played ? x.games.map(g => `<td>${sl(s, "", sgn(g.v, 3))}</td>`).join("")
          : `<td colspan="${cols}" class="es-w">${sl(s, "", verdict(x.games[0], me, nameOf(x)), " es-txt")}</td>`}<td>${sl(s, "", sgn(x.v, 3), " sl-ans")}</td></tr>`; };
      return `<table class="es-tbl"><thead><tr><th></th>${split ? kinds.map(k => `<th>${SHORT[k]}</th>`).join("") : `<th></th>`}<th>Total</th></tr></thead>
        <tbody>${golf.map(row).join("")}
        ${mp.length ? `<tr class="es-sec"><td colspan="${cols + 2}">Match play rounds</td></tr>${mp.map(row).join("")}` : ""}</tbody></table>`;
    });
  });

  slide("The day", () => {
    const blocks = W.cards.map((c, ci) => {
      const sS = step(), kS = step(), nS = step(), fS = step(), pS = step(), won = Object.keys(c.extra || {}), xS = won.length ? step() : 0;
      const golf = c.opponents.filter(x => !x.played).length, mp = c.opponents.length - golf, base = c.k * c.sum / c.N;
      return `${W.cards.length > 1 ? `<p class="es-lead">Card ${ci + 1}</p>` : ""}
        <div class="es-lets">
          <div>Everything added up = ${sl(sS, "", sgn(c.sum, 3))}</div>
          <div><b>K</b> = ${sl(kS, "K", c.k)} <small>a day, every day</small></div>
          <div><b>N</b> = ${sl(nS, "N", c.N)} <small>${plural(golf, "player")}${mp ? ` and ${plural(mp, "match play round")}` : ""}</small></div>
        </div>
        <p class="elof">K × total ÷ N = ${sl(fS, "K", c.k)} × ${sl(fS, "total", sgn(c.sum, 3))} ÷ ${sl(fS, "N", c.N)} = ${sl(pS, "", sgn(base, 2), won.length ? "" : " sl-ans")}</p>
        ${won.length ? `<div class="eln">${sl(xS, "", `${c.major.counts === "won" ? `A major, and ${me} topped ${won.map(b => BOARDS[b]).join(" and ")}: what was won there counts ${majorTimes(c.major.weight)}`
          : `A major: the whole day counts ${majorTimes(c.major.weight)}`}, ${sgn(c.delta - base, 2)}, so <b>${sgn(c.delta, 2)}</b>`, " es-txt")}</div>` : ""}`;
    }).join("");
    const fromS = step(), toS = step(), floored = W.before + W.delta < 0;
    return `${blocks}
      <div class="eln">rating = ${sl(fromS, "before", rt(W.before))} ${W.delta < 0 ? "−" : "+"} ${sl(fromS, "points", Math.abs(W.delta).toFixed(2))} = ${sl(toS, "", floored ? `${(W.before + W.delta).toFixed(1)}, held at 0` : rt(W.after))}</div>
      <div class="es-big">${sl(toS, "", `${Math.round(W.after)} <small>(${eloDelta(Math.round(W.after) - Math.round(W.before))})</small>`, " sl-ans")}</div>`;
  });
  return out;
}

/**
 * Plays the slides: each fills a step every STEP_MS, waits LINGER_MS on its last, and the next comes in. A tap on
 * the slide is the next step at once; Next finishes the slide or moves on; Back shows the slide before, finished,
 * and stops the playing until Next or a tap. With reduced motion every slide opens finished and nothing plays.
 */
function play(root) {
  const slots = [...root.querySelectorAll("[data-st]")], els = [...root.querySelectorAll(".es-slide")];
  const S = els.map(e => ({ from: +e.dataset.from, to: +e.dataset.to }));
  const back = root.querySelector("[data-es=back]"), next = root.querySelector("[data-es=next]"), count = root.querySelector(".es-count");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = S.at(-1).to;
  let at = 0, timer = null, auto = !still;
  const slideOf = k => S.findIndex(s => k >= s.from && k <= s.to);
  const show = k => {
    at = k;
    const i = slideOf(k);
    els.forEach((e, j) => { e.classList.toggle("on", j === i); e.classList.toggle("past", j < i); e.inert = j !== i; });
    for (const s of slots) { const st = +s.dataset.st; s.classList.toggle("sl-on", st <= k); s.classList.toggle("sl-now", st === k && st !== S[i].from && k < last); }
    count.textContent = `${i + 1} / ${S.length}`;
    back.disabled = i === 0;
    next.textContent = k >= last ? "Play again" : "Next ›";
  };
  const wait = k => { const s = S[slideOf(k)]; return k === s.from ? ENTER_MS : k === s.to ? LINGER_MS : STEP_MS; };
  const run = () => {
    clearTimeout(timer);
    if (!auto || at >= last) return;
    timer = setTimeout(() => { if (!root.isConnected) return; show(at + 1); run(); }, wait(at));
  };
  root.querySelector(".es-stage").addEventListener("click", () => {
    if (at >= last) return;
    auto = !still;
    show(still ? S[Math.min(slideOf(at) + 1, S.length - 1)].to : at + 1);
    run();
  });
  next.addEventListener("click", () => {
    const i = slideOf(at);
    if (at >= last) show(still ? S[0].to : S[0].from);
    else if (still) show(S[i + 1].to);
    else show(at < S[i].to ? S[i].to : S[i + 1].from);
    auto = !still; run();
  });
  back.addEventListener("click", () => { auto = false; clearTimeout(timer); const i = slideOf(at); if (i > 0) show(S[i - 1].to); });
  show(still ? S[0].to : S[0].from);
  run();
  return () => clearTimeout(timer);
}

/** Opens the slideshow for one row of a society's Elo table on one day. `rows` names opponents as the table does. */
export async function eloCalcSheet(C, kind, row, day, rows, title = null) {
  const W = eloWorking(C.g, C.Ms, C.members, kind, row.id, day);
  if (!W || !W.cards) return;
  const named = new Map(rows.map(r => [r.id, r.name]));
  const nameOf = o => esc(firstName(named.get(o.id) || o.name));
  const S = slides(W, esc(firstName(row.name)), nameOf);
  let stop = () => {};
  await sheet({
    title: title || `${firstName(row.name)}, ${fmtDate(day)}`,
    body: `<div class="eshow"><div class="es-stage">${S.map(s => `<section class="es-slide" data-from="${s.from}" data-to="${s.to}"><h4>${s.title}</h4>${s.html}</section>`).join("")}</div>
      <div class="es-nav"><button type="button" class="btn small" data-es="back">‹ Back</button><span class="es-count"></span><button type="button" class="btn small primary" data-es="next">Next ›</button></div></div>`,
    actions: [{ label: "Close", value: "no" }],
    onOpen: el => { stop = play(el); },
  });
  stop();
}

// ---------------------------------------------------------------- handing a card in
const ROW_MS = 550, FIRST_MS = 450;
const MARKS = { 1: ["W", "hi-w"], 0: ["L", "hi-l"], 0.5: ["½", "hi-h"] };
const GAME_ORDER = ["points", "gross", "net", "netmatch", "match"];

/**
 * Straight after a card goes in to a society with an Elo table: whoever handed it in, against everyone else out that
 * day, a row each turning over in turn (each game won, lost or halved, then what that player gave or cost), and then
 * their rating. Nothing when they have no seat on the card or no game in the table that day.
 */
export async function handInSheet(rid) {
  const r = S.getRound(rid), seat = r && S.mySeat(r);
  if (!seat) return;
  for (const g of S.leaguesOfRound(rid)) {
    const kind = S.cleanFormats(g.formats).find(f => f in ELO_BASIS);
    if (!kind) continue;
    const C = { g, ...handedIn(g, r) };
    const id = S.seatIdentity(seat);
    const W = eloWorking(g, C.Ms, C.members, kind, id, r.date);
    if (W && W.cards) return handInShow(C, kind, r, W, { id, name: seat.name });
  }
}

async function handInShow(C, kind, r, W, me) {
  const opps = W.cards.flatMap(c => c.opponents.map(o => ({ o, raw: c.k * o.v / c.N })));
  // a major's extra is its own line, so the rows still add up to the change
  const majors = W.cards.map(c => ({ c, raw: c.delta - c.k * c.sum / c.N })).filter(x => Math.abs(x.raw) > 1e-9);
  const floored = W.before + W.delta < 0, change = Math.round(W.after) - Math.round(W.before);
  const whole = toWhole([...opps, ...majors].map(x => x.raw), floored ? Math.round(W.delta) : change);
  opps.forEach((x, i) => { x.pts = whole[i]; });
  majors.forEach((x, i) => { x.pts = whole[opps.length + i]; });
  opps.sort((a, b) => b.pts - a.pts || b.raw - a.raw);
  const kinds = GAME_ORDER.filter(b => opps.some(x => !x.o.played && x.o.games.some(g => g.b === b)));
  const cols = Math.max(kinds.length, 1);
  const sl = (st, value, cls = "") => `<span class="sl${cls}" data-st="${st}"><i aria-hidden="true">·</i><b>${value}</b></span>`;
  const mark = (st, g, extra = "") => { const [w, cls] = MARKS[g.s] || MARKS[0.5]; return sl(st, `${w}${extra}`, ` ${cls}`); };
  const pts = (st, v) => sl(st, eloDelta(v), v > 0 ? " hi-w" : " hi-l");
  let st = 0;
  const rows = opps.map(({ o, pts: v }) => {
    const s = ++st;
    const games = o.played ? `<td colspan="${cols}" class="m">${mark(s, o.games[0], o.games[0].margin ? ` ${esc(o.games[0].margin)}` : "")}</td>`
      : kinds.map(b => { const g = o.games.find(x => x.b === b); return `<td class="m">${g ? mark(s, g) : ""}</td>`; }).join("");
    return `<tr><td>${esc(firstName(o.name))}</td>${games}<td>${pts(s, v)}</td></tr>`;
  });
  for (const { c, pts: v } of majors) rows.push(`<tr class="hi-major"><td colspan="${cols + 1}">A major: ${c.major.counts === "won" ? "what you won counts" : "counts"} ${majorTimes(c.major.weight)}</td><td>${pts(++st, v)}</td></tr>`);
  const last = ++st;
  const groups = [...new Set(r.entries.map(S.groupOf))], inNow = groups.filter(n => S.groupIn(r, n)).length;
  const partial = r.status !== "done" && inNow < groups.length;
  const lead = [FORMAT_NAMES[kind], partial ? `so far, ${inNow} of ${groups.length} groups in` : ""].filter(Boolean).join(" · ");
  const head = `<tr><th>You v</th>${kinds.length ? kinds.map(b => `<th class="m">${SHORT[b]}</th>`).join("") : `<th></th>`}<th>Elo</th></tr>`;
  let stop = () => {};
  const v = await sheet({ title: C.g.name, lead,
    body: `<div class="eshow handin"><table class="es-tbl hi-tbl"><thead>${head}</thead><tbody>${rows.join("")}</tbody></table>
      <div class="hi-sum"><span class="num">${Math.round(W.before)}</span> → ${sl(last, String(Math.round(W.after)), " sl-ans num")} ${sl(last, eloDelta(change), ` ${change > 0 ? "hi-w" : "hi-l"}`)}</div>
      ${floored ? `<p class="es-note">Held at 0: nobody goes below it.</p>` : ""}</div>`,
    actions: [{ label: "Done", value: "no", kind: "primary" }, { label: "How it was worked out", value: "why" }],
    onOpen: el => { stop = reveal(el.querySelector(".handin")); } });
  stop();
  if (v === "why") await eloCalcSheet(C, kind, me, String(r.date ?? ""), standingsFor(C.g, C.Ms, C.members, kind).rows);
}

/** One row a step, the rating last; a tap shows everything, and reduced motion opens it finished. */
function reveal(root) {
  const slots = [...root.querySelectorAll("[data-st]")];
  const last = Math.max(0, ...slots.map(s => +s.dataset.st));
  let at = 0, timer = null;
  const show = k => { at = k; for (const s of slots) s.classList.toggle("sl-on", +s.dataset.st <= k); };
  const run = () => { if (at < last) timer = setTimeout(() => { if (root.isConnected) { show(at + 1); run(); } }, at ? ROW_MS : FIRST_MS); };
  root.addEventListener("click", () => { clearTimeout(timer); show(last); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) show(last);
  else run();
  return () => clearTimeout(timer);
}

/** The worked example behind the "i": Isabel's last day in the invented showcase society, never anyone's own rounds. */
export async function eloDemoSheet(kind = "elo", elo = null) {
  const [{ showcaseLeague, showcaseMatch }, { standingsFor }] = await Promise.all([import("../sample.js"), import("./formats.js")]);
  const L = showcaseLeague(), Ms = [...L.Ms, showcaseMatch()];
  L.g.elo = elo;
  const Sx = standingsFor(L.g, Ms, L.members, kind);
  const row = Sx.rows.find(r => r.name.startsWith("Isabel")) || Sx.rows[0];
  const h = row && row.history.at(-1);
  if (h) await eloCalcSheet({ g: L.g, Ms, members: L.members }, kind, row, h.date, Sx.rows, `An example: ${firstName(row.name)}'s day`);
}
