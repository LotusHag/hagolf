// Sync with the Hagolf backend over its REST API, no SDK. The shapes follow PostgREST, which is what the
// Worker answers. Local first: the phone keeps working offline, every change is queued, pushed when there is
// a connection, and other phones' changes are pulled by
// the server's own clock. Rows carry updated_at from the phone that wrote them; the newest write wins.
import { DATA } from "./data.js";
import * as S from "./store.js";
import * as A from "./auth.js";

const ts = s => s ? new Date(s).getTime() : 0;  // Postgres returns +00:00, phones write Z: compare as numbers
const iso = s => s ? new Date(s).toISOString() : s;
// a json column once served as text came back encoded twice, or more; undone wherever it is read or sent
const decoded = v => { while (typeof v === "string") { try { v = JSON.parse(v); } catch { return null; } } return v; };
const dev = () => S.state.settings.deviceId;
/** Newest updated_at wins; on an exact tie the higher device id wins, the same rule the server applies, so every phone converges. */
const newer = (row, existing) => ts(row.updated_at) > ts(existing.updated_at)
  || (ts(row.updated_at) === ts(existing.updated_at) && String(row.device_id || "") > String(existing.dev ?? dev()));

function findEntry(r, pid) {
  const i = r.entries.findIndex(e => e.playerId === pid), j = r.removed.findIndex(e => e.playerId === pid);
  return { e: i >= 0 ? r.entries[i] : j >= 0 ? r.removed[j] : null, i, j };
}

function roundFor(id) {
  let r = S.state.rounds.find(x => x.id === id);
  if (!r) { r = { id, stub: true, name: "", course: "", entries: [], removed: [], deleted: false, updated_at: null }; S.state.rounds.push(r); }
  return r;
}

const holesOf = c => c ? (c.par || []).length : 18;

/** A plan with every pick in `mine` that `theirs` lacks or made earlier (plan.at holds when each was made); `theirs` itself when there is none. */
function withPicks(theirs, mine) {
  if (!theirs || !mine || !mine.through) return theirs;
  const through = { ...(theirs.through || {}) }, at = { ...(theirs.at || {}) }, when = mine.at || {};
  let more = false;
  for (const [k, v] of Object.entries(mine.through)) {
    if (k in through && String(when[k] || "") <= String(at[k] || "")) continue;
    if (!same(through[k], v)) more = true;
    through[k] = v;
    if (when[k]) at[k] = when[k];
  }
  return more ? { ...theirs, through, at } : theirs;
}

/** Each table: rows to push for a set of keys, and how to apply an incoming row. */
const TABLES = {
  players: {
    collect: keys => S.state.players.filter(p => keys.has(p.id)).map(p => ({ id: p.id, owner_account: p.owner || null,
      linked_account: p.linkedAccount || null, name: p.name, hi: p.hi, gender: p.gender || "m",
      hi_updated: p.hiUpdated || null, aliases: S.keptAliases(p.aliases), created: p.created || null, deleted: !!p.deleted, updated_at: p.updated_at, device_id: dev() })),
    apply(r) {
      const rec = { id: r.id, owner: r.owner_account || null, linkedAccount: r.linked_account || null,
        name: r.name, hi: r.hi === null ? null : Number(r.hi), gender: r.gender || "m", hiUpdated: iso(r.hi_updated),
        aliases: r.aliases || [], created: r.created, erased: !!r.erased, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id };
      return lww(S.state.players, p => p.id === r.id, rec, r);
    },
  },
  courses: {
    collect: keys => S.state.courses.filter(c => keys.has(c.slug)).map(c => ({ slug: c.slug, data: c.data, source: c.source || "phone",
      deleted: !!c.deleted, updated_at: c.updated_at, device_id: dev() })),
    apply(r) {
      const was = S.state.courses.find(c => c.slug === r.slug), pars = was && was.data && was.data.unlisted ? [...was.data.par] : null;
      const took = lww(S.state.courses, c => c.slug === r.slug, { slug: r.slug, data: r.data, source: r.source, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r);
      // two phones in one group fill in different holes before either has synced: keep every par, not the last row
      const now = S.state.courses.find(c => c.slug === r.slug), mine = took ? pars : r.data && r.data.unlisted ? r.data.par : null;
      if (now && !now.deleted && now.data.unlisted && mine && mine.some((p, h) => p && !now.data.par[h]))
        mine.forEach((p, h) => { if (p && !now.data.par[h]) S.setPar({ course: r.slug }, h, p); });
      return took;
    },
  },
  // An event: pushed by whoever runs it, like a league. `token` is the Worker's and only ever read.
  events: {
    collect: keys => S.state.events.filter(e => keys.has(e.id)).map(e => ({ id: e.id, owner_account: e.owner || null, league_id: e.leagueId || null, name: e.name,
      format: e.format || "stableford", spots: e.spots || 0, open_to: e.openTo || "none", plan: e.plan || null, deleted: !!e.deleted, updated_at: e.updated_at, device_id: dev() })),
    apply(r) {
      // the plan comes whole, but each pick in it is kept by when it was made: a stale copy from another device of whoever
      // runs it never undoes one, and the plan goes back up with what that copy dropped
      const was = S.state.events.find(e => e.id === r.id), mine = !!was && (!was.owner || was.owner === S.myAccount());
      const plan = mine ? withPicks(decoded(r.plan) || null, was.plan) : r.plan || null;
      const took = lww(S.state.events, e => e.id === r.id, { id: r.id, owner: r.owner_account || null, leagueId: r.league_id || null, name: r.name, format: r.format || "stableford",
        spots: Number(r.spots) || 0, openTo: r.open_to || "none", plan, token: r.token || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r);
      if (!mine) return took;
      const now = S.state.events.find(e => e.id === r.id), theirs = decoded(r.plan) || null;
      // stamped after the copy it mends, whatever this phone's clock says, or the server keeps the copy
      if (took) { if (plan !== theirs) { S.touch("events", now); if (ts(now.updated_at) <= ts(r.updated_at)) now.updated_at = new Date(ts(r.updated_at) + 1).toISOString(); } return true; }
      const kept = withPicks(now.plan, theirs);
      if (kept === now.plan) return false;
      now.plan = kept;
      S.touch("events", now);
      return true;
    },
  },
  // An event's field. Read only: places are filled through /event/*, which checks who is asking.
  event_spots: {
    collect: () => [],
    apply: r => lww(S.state.eventSpots, x => x.event_id === r.event_id && x.spot === r.spot, { event_id: r.event_id, spot: r.spot, golfer: r.golfer_id || null,
      account: r.account_id || null, name: r.name, invited: !!r.invited, erased: !!r.erased, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  // `live` is read and never pushed: the Worker sets it through /round/<id>/golive, without a stamp of its own.
  rounds: {
    row: r => ({ id: r.id, owner_account: r.owner || null, name: r.name, date: r.date || null, course: r.course,
      default_tee: r.defaultTee, allowance: r.allowance || 100, status: r.status, hole: r.hole || 0, created: r.created || null, brand: r.brand || null,
      format: r.format || "stableford", league_id: r.leagueId || null, event: decoded(r.event) || null, event_id: r.eventId || null,
      deleted: !!r.deleted, updated_at: r.updated_at, device_id: dev() }),
    collect: keys => S.state.rounds.filter(r => keys.has(r.id) && !r.stub).map(TABLES.rounds.row),
    apply(r, force = false) {
      const mine = roundFor(r.id);
      if (!force && mine.updated_at && !newer(r, mine)) {
        // the server's alone to set, whatever the stamps say: a card going live, and leaving its event (kept when it is called off)
        const theirs = { live: !!r.live, eventId: r.event_id || null, keptFrom: r.kept_from || null };
        if (Object.entries(theirs).every(([k, v]) => (k === "live" ? !!mine.live : mine[k] || null) === v)) return false;
        Object.assign(mine, theirs);
        return true;
      }
      Object.assign(mine, { owner: r.owner_account || null, name: r.name, date: r.date, course: r.course, defaultTee: r.default_tee, allowance: r.allowance || 100,
        status: r.status, hole: r.hole || 0, created: iso(r.created), brand: r.brand || null, format: r.format || "stableford", leagueId: r.league_id || null, live: !!r.live, event: decoded(r.event) || null, eventId: r.event_id || null,
        keptFrom: r.kept_from || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id, stub: false });
      const n = holesOf(S.courseBy(mine.course));
      for (const e of [...mine.entries, ...mine.removed]) {  // entries that arrived before the header were sized at 18
        if (e.scores.length !== n) { e.scores = Array.from({ length: n }, (_, h) => e.scores[h] ?? null); e.scoreTs = Array.from({ length: n }, (_, h) => e.scoreTs[h] ?? null); }
      }
      return true;
    },
  },
  round_entries: {
    row: (r, e) => ({ round_id: r.id, player_id: e.playerId, name: e.name, hi: e.hi, tee: e.tee, gender: e.gender || "m", course_handicap: e.courseHandicap ?? null,
      grp: e.group || 1, from_hole: e.fromHole || 1, penalties: decoded(e.penalties) || [], track_stats: !!e.trackStats,
      account_id: e.accountId || null, contact_id: e.contactId || e.playerId, side: e.side || null, role: e.role || "player", members: decoded(e.members) || [], squad: e.squad || 0, signed: !!e.signed,
      deleted: !!e.deleted, updated_at: e.updated_at, device_id: dev() }),
    collect(keys) {
      const rows = [];
      for (const r of S.state.rounds) for (const e of [...r.entries, ...r.removed]) if (keys.has(`${r.id}|${e.playerId}`)) rows.push(TABLES.round_entries.row(r, e));
      return rows;
    },
    apply(row, force = false) {
      const r = roundFor(row.round_id);
      const { e, i, j } = findEntry(r, row.player_id);
      // Who holds a seat is the server's to say (it checks consent), so it is taken even from a row that is not newer.
      if (!force && e && !newer(row, e)) {
        const acct = row.account_id || null;
        if ((e.accountId || null) === acct) return false;
        e.accountId = acct;
        return true;
      }
      const n = holesOf(S.courseBy(r.course));
      const rec = { playerId: row.player_id, name: row.name, hi: row.hi === null ? null : Number(row.hi), tee: row.tee, gender: row.gender || "m",
        courseHandicap: row.course_handicap, group: row.grp || 1, fromHole: row.from_hole || 1, penalties: decoded(row.penalties) || [], trackStats: !!row.track_stats,
        accountId: row.account_id || null, contactId: row.contact_id || row.player_id, side: row.side || null,
        role: row.role || "player", members: decoded(row.members) || [], squad: row.squad || 0, signed: !!row.signed,
        erasedKey: row.erased_key || null, deleted: !!row.deleted, updated_at: iso(row.updated_at), dev: row.device_id };
      if (!e) {
        (rec.deleted ? r.removed : r.entries).push({ ...rec, scores: new Array(n).fill(null), scoreTs: new Array(n).fill(null), stats: new Array(n).fill(null), statsTs: new Array(n).fill(null) });
        return true;
      }
      // the same object, in the same place: a screen or a sheet holding this seat, or its row number, still means this golfer
      Object.assign(e, rec);
      if (i >= 0 && j >= 0) r.removed.splice(j, 1);   // a stray copy in both lists: the live one stays
      if (rec.deleted && i >= 0) { r.entries.splice(i, 1); r.removed.push(e); }
      else if (!rec.deleted && i < 0) { r.removed.splice(j, 1); r.entries.push(e); }
      return true;
    },
  },
  scores: {
    collect(keys) {
      const rows = [];
      for (const r of S.state.rounds) for (const e of [...r.entries, ...r.removed]) e.scores.forEach((v, h) => {
        const k = `${r.id}|${e.playerId}|${h}`;
        if (keys.has(k)) rows.push({ round_id: r.id, player_id: e.playerId, hole: h, strokes: v, updated_at: e.scoreTs[h] || e.updated_at, device_id: dev() });
      });
      return rows;
    },
    apply(row) {
      const r = S.state.rounds.find(x => x.id === row.round_id);
      const e = r ? findEntry(r, row.player_id).e : null;
      if (!e) { S.state.orphanScores.push(row); return false; }  // entry not here yet; retried after every pull
      if (row.hole >= e.scores.length) return false;
      if (ts(e.scoreTs[row.hole]) >= ts(row.updated_at)) return false;
      e.scores[row.hole] = row.strokes;
      e.scoreTs[row.hole] = iso(row.updated_at);
      return true;
    },
  },
  // The extras. Deliberately a twin of `scores` rather than a widening of it: same key, own clock, so the
  // phone keeping the card and the phone adding its owner's putts write the same hole without colliding.
  hole_stats: {
    collect(keys) {
      const rows = [];
      for (const r of S.state.rounds) for (const e of [...r.entries, ...r.removed]) (e.stats || []).forEach((v, h) => {
        const k = `${r.id}|${e.playerId}|${h}`;
        if (!keys.has(k)) return;
        rows.push({ round_id: r.id, player_id: e.playerId, hole: h, putts: v ? v.putts : null, fairway: v ? v.fairway : null,
          gir: v && v.gir !== null && v.gir !== undefined ? !!v.gir : null, penalty_shots: v ? v.penaltyShots : null, water_shots: v ? v.water ?? null : null,
          bunker: v && v.bunker !== null && v.bunker !== undefined ? !!v.bunker : null,
          bunker_shots: v && v.bunker !== null && v.bunker !== undefined ? Number(v.bunker) : null,
          deleted: !v, updated_at: e.statsTs[h] || e.updated_at, device_id: dev() });
      });
      return rows;
    },
    apply(row) {
      const r = S.state.rounds.find(x => x.id === row.round_id);
      const e = r ? findEntry(r, row.player_id).e : null;
      if (!e) { S.state.orphanStats.push(row); return false; }   // entry not here yet; retried after every pull
      if (row.hole >= e.stats.length) return false;
      if (ts(e.statsTs[row.hole]) >= ts(row.updated_at)) return false;
      e.stats[row.hole] = row.deleted ? null : { putts: row.putts, fairway: row.fairway,
        gir: row.gir === null || row.gir === undefined ? null : !!row.gir, penaltyShots: row.penalty_shots, water: row.water_shots ?? null,
        bunker: row.bunker_shots !== null && row.bunker_shots !== undefined ? Number(row.bunker_shots)
          : row.bunker === null || row.bunker === undefined ? null : (row.bunker ? 1 : 0) };
      e.statsTs[row.hole] = iso(row.updated_at);
      return true;
    },
  },
  leagues: {
    // visibility, token and show_handicaps are read here but never pushed: the Worker owns them and takes
    // them only through /league/<id>/visibility, so a phone editing the name offline cannot undo them.
    collect: keys => S.state.leagues.filter(g => keys.has(g.id)).map(g => ({ id: g.id, owner_account: g.owner || null, name: g.name, best_n: g.bestN || 0, season_start: g.seasonStart || null, show_golfers: !!g.showGolfers, members_only: !!g.membersOnly, created_by: g.createdBy || null,
      created: g.created || null, formats: S.cleanFormats(g.formats), layout: g.layout || null, major_elo: g.majorElo || null, elo: g.elo || null, theme: g.theme || null, icon: g.icon || null, brand: g.brand || null, deleted: !!g.deleted, updated_at: g.updated_at, device_id: dev() })),
    apply: r => lww(S.state.leagues, g => g.id === r.id, { id: r.id, owner: r.owner_account || null, name: r.name, bestN: r.best_n || 0, seasonStart: r.season_start || null, createdBy: r.created_by, created: r.created, formats: S.cleanFormats(r.formats), layout: r.layout || null, majorElo: decoded(r.major_elo) || null, elo: decoded(r.elo) || null, theme: r.theme || null, icon: r.icon || null, brand: r.brand || null,
      visibility: r.visibility || "private", token: r.token || null, showHandicaps: r.show_handicaps !== false && r.show_handicaps !== 0, showGolfers: !!r.show_golfers, membersOnly: !!r.members_only,
      siteUrl: r.site_url || null, siteWord: r.site_word || null, sitePickup: r.site_pickup || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  league_rounds: {
    collect: keys => S.state.leagueRounds.filter(x => keys.has(`${x.league_id}|${x.round_id}`)).map(x => ({ league_id: x.league_id, round_id: x.round_id,
      deleted: !!x.deleted, major: Number(x.major) || 0, playoffs: x.playoffs || null, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.leagueRounds, x => x.league_id === r.league_id && x.round_id === r.round_id, { league_id: r.league_id, round_id: r.round_id, deleted: !!r.deleted, major: Number(r.major) || 0,
      playoffs: decoded(r.playoffs) || null, fixture: decoded(r.fixture) || null, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  league_members: {
    // Read only. Which leagues I am in is the server's to say -- joining, claiming and confirming all go through
    // /league/*, which checks who is asking -- so nothing here is ever pushed.
    collect: () => [],
    apply: r => lww(S.state.leagueMembers, x => x.league_id === r.league_id && x.account_id === r.account_id,
      { league_id: r.league_id, account_id: r.account_id, role: r.role, claimed_player: r.claimed_player, claim_state: r.claim_state,
        joined: r.joined, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  // Who a society that chooses counts in its table, and from when. Organisers push it; the Worker writes members' rows.
  league_table: {
    collect: keys => S.state.leagueTable.filter(x => keys.has(`${x.league_id}|${x.golfer_id}`)).map(x => ({ league_id: x.league_id, golfer_id: x.golfer_id,
      counts: !!x.counts, since: x.since || null, counts_from: x.counts_from || null, deleted: !!x.deleted, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.leagueTable, x => x.league_id === r.league_id && x.golfer_id === r.golfer_id, { league_id: r.league_id, golfer_id: r.golfer_id,
      counts: !!r.counts, since: r.since || null, counts_from: r.counts_from || null, set_by: r.set_by || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  // A card handed to me. Read only, like membership: the Worker writes it through /round/<id>/share.
  round_shares: {
    collect: () => [],
    apply: r => lww(S.state.roundShares, x => x.round_id === r.round_id && x.account_id === r.account_id,
      { round_id: r.round_id, account_id: r.account_id, shared_by: r.shared_by || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  // Who may score a card. Read only: the Worker writes it as seats are taken and invites spent.
  round_members: {
    collect: () => [],
    apply: r => lww(S.state.roundMembers, x => x.round_id === r.round_id && x.account_id === r.account_id,
      { round_id: r.round_id, account_id: r.account_id, role: r.role, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  club_bag: {
    collect: keys => S.state.bag.filter(x => keys.has(`${x.account_id}|${x.club_id}`)).map(x => ({ account_id: x.account_id, club_id: x.club_id, club: x.club, name: x.name || "",
      carry_m: x.carry_m ?? null, total_m: x.total_m ?? null, note: x.note || null, sort: x.sort || 0, retired: x.retired || null, fresh_from: x.fresh_from || null,
      deleted: !!x.deleted, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.bag, x => x.account_id === r.account_id && x.club_id === r.club_id, { account_id: r.account_id, club_id: r.club_id, club: r.club, name: r.name || "",
      carry_m: r.carry_m === null ? null : Number(r.carry_m), total_m: r.total_m === null ? null : Number(r.total_m), note: r.note || "", sort: r.sort || 0,
      retired: r.retired || null, fresh_from: r.fresh_from || null, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  range_sessions: {
    collect: keys => S.state.rangeSessions.filter(x => keys.has(`${x.account_id}|${x.session_id}`)).map(x => ({ account_id: x.account_id, session_id: x.session_id, date: x.date,
      place: x.place || null, conditions: x.conditions || [], deleted: !!x.deleted, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.rangeSessions, x => x.account_id === r.account_id && x.session_id === r.session_id, { account_id: r.account_id, session_id: r.session_id, date: r.date,
      place: r.place || "", conditions: r.conditions || [], deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  range_clubs: {
    collect: keys => S.state.rangeClubs.filter(x => keys.has(`${x.account_id}|${x.session_id}|${x.club_id}`)).map(x => ({ account_id: x.account_id, session_id: x.session_id,
      club_id: x.club_id, shots: x.shots || null, rough_m: x.rough_m ?? null, deleted: !!x.deleted, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.rangeClubs, x => x.account_id === r.account_id && x.session_id === r.session_id && x.club_id === r.club_id, { account_id: r.account_id,
      session_id: r.session_id, club_id: r.club_id, shots: r.shots || null, rough_m: r.rough_m === null ? null : Number(r.rough_m), deleted: !!r.deleted,
      updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
  player_course_handicap: {
    collect: keys => S.state.pch.filter(x => keys.has(`${x.player_id}|${x.course}|${x.tee}`)).map(x => ({ player_id: x.player_id, course: x.course, tee: x.tee, ch: x.ch ?? 0,
      deleted: !!x.deleted, updated_at: x.updated_at, device_id: dev() })),
    apply: r => lww(S.state.pch, x => x.player_id === r.player_id && x.course === r.course && x.tee === r.tee, { player_id: r.player_id, course: r.course, tee: r.tee, ch: r.ch, deleted: !!r.deleted, updated_at: iso(r.updated_at), dev: r.device_id }, r),
  },
};
const CONFLICT = { round_members: "round_id,account_id", club_bag: "account_id,club_id", range_sessions: "account_id,session_id", range_clubs: "account_id,session_id,club_id", round_shares: "round_id,account_id", league_members: "league_id,account_id", league_table: "league_id,golfer_id", league_rounds: "league_id,round_id", round_entries: "round_id,player_id", scores: "round_id,player_id,hole", hole_stats: "round_id,player_id,hole", courses: "slug", player_course_handicap: "player_id,course,tee" };

function lww(list, match, rec, row) {
  const i = list.findIndex(match);
  if (i >= 0 && !newer(row, list[i])) return false;
  if (i >= 0) list[i] = rec; else list.push(rec);
  return true;
}

// ---------------------------------------------------------------- what moved, column by column
// A card's header and seats are written by several phones at once. Sending the whole row let a phone with an old
// copy undo what others did since: a finished card back to scoring, a seat unsigned, the tee times gone. So each
// row keeps its base, the columns as this phone last heard them from the server, and a push carries only the
// columns that differ from it. The server keeps the rest; it answers with the row as it now stands, which is
// taken whole except for a column changed again on this phone while the push was out. Each changed column goes
// with its base value, which is also what tells the server this row is changed columns only, not an older build's whole row.
const DIFFED = { rounds: ["id"], round_entries: ["round_id", "player_id"] };
const BARE = ["updated_at", "device_id"];
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// a base never shares a list with the live record: a penalty taken off in place would take it off the base too, and the change would never go out
const copy = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const bases = table => { S.state.base = S.state.base || {}; return (S.state.base[table] = S.state.base[table] || {}); };

function recOf(table, key) {
  if (table === "rounds") return S.state.rounds.find(r => r.id === key && !r.stub) || null;
  const [rid, pid] = key.split("|"), r = S.state.rounds.find(x => x.id === rid && !x.stub);
  return r ? { r, e: findEntry(r, pid).e } : null;
}
/** The row this phone would push for a record, every column. */
function shapeOf(table, key) {
  const rec = recOf(table, key);
  if (table === "rounds") return rec ? TABLES.rounds.row(rec) : null;
  return rec && rec.e ? TABLES.round_entries.row(rec.r, rec.e) : null;
}
const stampOf = (table, key) => { const rec = recOf(table, key); return table === "rounds" ? rec : rec && rec.e; };

/** The base becomes the record as it now stands: what a pull or a push just settled. */
function rebase(table, key) {
  const row = shapeOf(table, key), rec = stampOf(table, key);
  if (row) bases(table)[key] = { ...copy(row), device_id: rec.dev ?? null }; else delete bases(table)[key];
  forgetSettled(table, key);
}

// When each column last moved on this phone, {column: {v, at}}, for the columns that differ from the base: a push
// sends these times (`_at`), so the server weighs a column by when it changed, not by the row's last stamp.
/** Notes the columns a save moved; false when it moved none, so the save keeps the record's stamp (store.touch). */
function noteColumns(table, key, rec, at) {
  if (!DIFFED[table]) return true;
  const b = bases(table)[key], row = shapeOf(table, key);
  if (!b || !row) return true;
  const was = rec.colAt || {}, now = {};
  let moved = false;
  for (const c of Object.keys(row)) {
    if (DIFFED[table].includes(c) || BARE.includes(c)) continue;
    if (same(row[c], b[c])) { if (was[c]) moved = true; continue; }
    if (was[c] && same(was[c].v, row[c])) now[c] = was[c]; else { now[c] = { v: copy(row[c]), at }; moved = true; }
  }
  rec.colAt = now;
  return moved;
}
S.setOnTouch(noteColumns);

/** Drops the change times of columns that are back to what the server holds. */
function forgetSettled(table, key) {
  const rec = stampOf(table, key), b = bases(table)[key], row = shapeOf(table, key);
  if (!rec || !rec.colAt) return;
  for (const c of Object.keys(rec.colAt)) if (!b || !row || same(row[c], b[c])) delete rec.colAt[c];
}

/** The columns that moved since the base, with the key and the stamp; null when nothing did, and the stamp goes back. */
function trim(table, row) {
  const key = keyOf(table, row), b = bases(table)[key];
  if (!b) return row;   // never heard from the server: the whole row, as it is created
  const out = {}, was = {}, at = {}, rec = stampOf(table, key), moved = (rec && rec.colAt) || {};
  for (const [c, v] of Object.entries(row)) {
    if (DIFFED[table].includes(c) || BARE.includes(c)) out[c] = v;
    else if (!same(v, b[c])) { out[c] = v; was[c] = b[c] ?? null; at[c] = moved[c] && same(moved[c].v, v) ? moved[c].at : row.updated_at; }
  }
  // what each column was changed from, and when: the server takes it whatever the clocks say while that is still so,
  // and otherwise when it changed after the stored column did (api/upsert.js upsert)
  if (Object.keys(was).length) return { ...out, _base: was, _at: at };
  if (rec) { rec.updated_at = b.updated_at; rec.dev = b.device_id; }
  return null;
}

/**
 * The server's answer to a push: its row is taken, except a column this phone changed again while the push was out.
 * Says whether the record now reads differently, so a screen showing it is drawn again.
 */
function settle(table, srow, sent) {
  const key = keyOf(table, srow), local = shapeOf(table, key), rec = stampOf(table, key);
  if (!local) return false;
  const live = table === "rounds" && !!rec.live;
  const was = { ...(bases(table)[key] || {}), ...(sent || {}) };
  const kept = Object.keys(local).filter(c => !BARE.includes(c) && !same(local[c], was[c]));
  const merged = { ...srow };
  for (const c of kept) merged[c] = local[c];
  if (kept.length) { merged.updated_at = local.updated_at; merged.device_id = rec.dev; }
  TABLES[table].apply(merged, true);
  const b = shapeOf(table, key);
  const moved = Object.keys(b).some(c => !BARE.includes(c) && !same(b[c], local[c])) || (table === "rounds" && live !== !!rec.live);
  for (const c of kept) b[c] = was[c];
  bases(table)[key] = { ...copy(b), updated_at: iso(srow.updated_at), device_id: srow.device_id ?? null };
  forgetSettled(table, key);
  return moved;
}

/** Applies a row from the server; a record that took it has the row as its base, unless it is still queued here. */
function take(table, row, dirty = null) {
  const did = TABLES[table].apply(row);
  if (did && DIFFED[table] && !(dirty && (dirty[table] || {})[keyOf(table, row)])) rebase(table, keyOf(table, row));
  return did;
}

/** A phone from before bases: every record not waiting to go out is as the server last had it. */
function seedBases() {
  if (S.state.base) return;
  const d = S.dirty(), q = t => d[t] || {};
  for (const r of S.state.rounds) {
    if (r.stub) continue;
    if (!q("rounds")[r.id]) rebase("rounds", r.id);
    for (const e of [...r.entries, ...r.removed]) if (!q("round_entries")[`${r.id}|${e.playerId}`]) rebase("round_entries", `${r.id}|${e.playerId}`);
  }
  bases("rounds");
}

/**
 * The keys whose server rows a pull holds back until their change has gone out: every queued one but another account's
 * card rows set aside (swapAside), which show the server's meanwhile.
 */
function holding() {
  const d = S.dirty(), theirs = S.queuedByOthers(accountId());
  // a key the signed-in account has queued since is its own again (store.mark): held for its push like any other
  for (const x of S.state.aside || []) if ((theirs[x.table] || {})[x.key]) delete d[x.table][x.key];
  return d;
}

// ---------------------------------------------------------------- a shared phone
// A change is the account's it was made under (store.mark). While another account is signed in, the card rows a
// signed-out account left unsent are set aside, values and bases, and the phone shows the server's; they are put back
// as they were, still queued under it, when it signs in here again. A row the server never had stays (store heldFor).
const ASIDE_TABLES = ["rounds", "round_entries", "scores", "hole_stats"];

/** One queued card row of another account, taken off the screen: what to put back, or null when it stays as it is. */
function setAside(table, key, by) {
  const [rid, pid, hole] = key.split("|"), h = Number(hole), r = S.state.rounds.find(x => x.id === rid && !x.stub);
  if (!r) return null;
  const base = bases(table)[key];
  if (table === "rounds") {
    if (!base) return null;
    const x = { by, table, key, row: shapeOf(table, key), base: copy(base), colAt: copy(r.colAt || {}) };
    TABLES.rounds.apply({ ...base, live: r.live, kept_from: r.keptFrom }, true);
    r.colAt = {};
    return x;
  }
  const e = findEntry(r, pid).e;
  if (!e) return null;
  if (table === "round_entries") {
    if (!base) { dropRow(table, key); return { by, table, key, entry: copy(e) }; }
    const x = { by, table, key, row: shapeOf(table, key), base: copy(base), colAt: copy(e.colAt || {}) };
    TABLES.round_entries.apply(base, true);
    e.colAt = {};
    return x;
  }
  const [vals, stamps] = table === "scores" ? [e.scores, e.scoreTs] : [e.stats, e.statsTs];
  if (!(h < vals.length)) return null;
  const x = { by, table, key, v: copy(vals[h]), at: stamps[h] };
  vals[h] = null;
  stamps[h] = null;   // the server's own value, read with the next pull, is newer than nothing
  return x;
}

/** A row set aside, back as its account left it. */
function putAsideBack(x) {
  const [rid, pid, hole] = x.key.split("|"), h = Number(hole), r = S.state.rounds.find(y => y.id === rid);
  if (x.table === "rounds") {
    TABLES.rounds.apply({ ...x.row, live: r ? r.live : false, kept_from: r ? r.keptFrom : null }, true);
    bases("rounds")[x.key] = x.base;
    S.state.rounds.find(y => y.id === rid).colAt = x.colAt;
    return;
  }
  if (!r) return;
  if (x.entry) { if (!findEntry(r, pid).e) (x.entry.deleted ? r.removed : r.entries).push(x.entry); return; }
  if (x.table === "round_entries") {
    TABLES.round_entries.apply(x.row, true);
    bases("round_entries")[x.key] = x.base;
    const e = findEntry(r, pid).e;
    if (e) e.colAt = x.colAt;
    return;
  }
  const e = findEntry(r, pid).e;
  if (!e) return;
  const [vals, stamps] = x.table === "scores" ? [e.scores, e.scoreTs] : [e.stats, e.statsTs];
  if (h < vals.length) { vals[h] = x.v; stamps[h] = x.at; }
}

/** Signed in: my rows set aside come back, still queued under me, and another account's go aside. Whether the phone moved. */
function swapAside() {
  const me = accountId();
  if (!me) return false;
  S.state.aside = S.state.aside || [];
  let moved = false;
  // held a month for an account that has not signed in here since: let go, with what was set aside for it
  const stale = S.dropStaleHeld(me), gone = x => !!(stale[x.table] || {})[x.key];
  if (S.state.aside.some(gone)) { S.state.aside = S.state.aside.filter(x => !gone(x)); moved = true; }
  const back = S.state.aside.filter(x => x.by === me);
  if (back.length) {
    const q = S.queueFor(me);
    // a key somebody else changed since is theirs now (store.mark): what I had on it goes
    for (const t of ASIDE_TABLES) for (const x of back.filter(y => y.table === t)) if ((q[t] || {})[x.key]) { putAsideBack(x); moved = true; }
    S.state.aside = S.state.aside.filter(x => x.by !== me);
  }
  const theirs = S.queuedByOthers(me), had = new Set(S.state.aside.map(x => `${x.table}|${x.key}`));
  for (const t of ASIDE_TABLES) for (const [key, by] of Object.entries(theirs[t] || {})) {
    if (had.has(`${t}|${key}`)) continue;
    const x = setAside(t, key, by);
    if (x) { S.state.aside.push(x); moved = true; }
  }
  if (moved) S.afterPull();
  return moved;
}

/** Rows held back during a pull because I had an unpushed change for them: applied once that change has gone out. */
function drainHeld() {
  const still = holding();
  let changed = false;
  const held = S.state.held.splice(0);
  for (const { table, row } of held) {
    if ((still[table] || {})[keyOf(table, row)]) { S.state.held.push({ table, row }); continue; }
    if (take(table, row)) changed = true;
  }
  S.afterPull();
  return changed;
}

/**
 * After a read from the start, drops what the server did not send: rows this account may no longer see, or
 * never should have -- a phone that synced on the shared key before its first sign-in held every contact in
 * the database. A round with anything unpushed stays whole; so does any other row that was queued when the read
 * began or is queued now, and any row changed on this phone since then, which the read could not have seen
 * (a new account's own contact, pushed while the read was under way).
 */
function sweep(seen, since) {
  const dirty = S.dirty();
  const queued = (table, key) => !!(dirty[table] || {})[key] || !!(since.queued[table] || {})[key];
  const recent = x => ts(x.updated_at) >= since.at;
  const inQueue = id => [dirty, since.queued].some(d => ["rounds", "round_entries", "scores", "hole_stats"].some(t => Object.keys(d[t] || {}).some(k => k === id || k.startsWith(id + "|"))));
  const roundQueued = r => recent(r) || inQueue(r.id);
  let dropped = 0;
  const prune = (list, keep) => { const left = list.filter(keep); dropped += list.length - left.length; list.splice(0, list.length, ...left); };
  prune(S.state.players, p => seen.players.has(p.id) || queued("players", p.id) || recent(p));
  prune(S.state.rounds, r => seen.rounds.has(r.id) || roundQueued(r));
  for (const r of S.state.rounds) {
    const keep = e => seen.round_entries.has(`${r.id}|${e.playerId}`) || roundQueued(r) || recent(e);
    prune(r.entries, keep);
    prune(r.removed, keep);
  }
  prune(S.state.leagues, g => seen.leagues.has(g.id) || queued("leagues", g.id) || recent(g));
  prune(S.state.leagueRounds, x => seen.league_rounds.has(`${x.league_id}|${x.round_id}`) || queued("league_rounds", `${x.league_id}|${x.round_id}`) || recent(x));
  prune(S.state.leagueMembers, x => seen.league_members.has(`${x.league_id}|${x.account_id}`));
  prune(S.state.leagueTable, x => seen.league_table.has(`${x.league_id}|${x.golfer_id}`) || queued("league_table", `${x.league_id}|${x.golfer_id}`) || recent(x));
  prune(S.state.events, x => seen.events.has(x.id) || queued("events", x.id) || recent(x));
  prune(S.state.eventSpots, x => seen.event_spots.has(`${x.event_id}|${x.spot}`));
  prune(S.state.roundShares, x => seen.round_shares.has(`${x.round_id}|${x.account_id}`));
  prune(S.state.roundMembers, x => seen.round_members.has(`${x.round_id}|${x.account_id}`));
  for (const [list, table] of [[S.state.bag, "club_bag"], [S.state.rangeSessions, "range_sessions"], [S.state.rangeClubs, "range_clubs"]]) {
    prune(list, x => seen[table].has(keyOf(table, x)) || queued(table, keyOf(table, x)) || recent(x));
  }
  prune(S.state.pch, x => seen.player_course_handicap.has(`${x.player_id}|${x.course}|${x.tee}`) || queued("player_course_handicap", `${x.player_id}|${x.course}|${x.tee}`) || recent(x));
  // a card on this phone only for another account's unsent changes is theirs: kept, and hidden from whoever reads now
  const me = accountId(), queues = S.cardQueues();
  for (const r of S.state.rounds) {
    const who = queues.get(r.id);
    if (me && !seen.rounds.has(r.id) && who && !who.has(me) && !who.has("")) r.heldFor = [...who][0]; else delete r.heldFor;
  }
  // and so is a golfer, event, society, club or course handicap only another account's unsent change keeps here (lane 3 #2)
  const others = me ? S.queuedByOthers(me) : {};
  for (const [list, table] of [[S.state.players, "players"], [S.state.events, "events"], [S.state.leagues, "leagues"], [S.state.bag, "club_bag"], [S.state.rangeSessions, "range_sessions"], [S.state.rangeClubs, "range_clubs"], [S.state.pch, "player_course_handicap"]]) {
    for (const x of list) { const by = (others[table] || {})[keyOf(table, x)]; if (by && !seen[table].has(keyOf(table, x))) x.heldFor = by; else delete x.heldFor; }
  }
  const held = new Set(S.state.rounds.map(r => r.id));
  for (const t of Object.keys(DIFFED)) for (const k of Object.keys(bases(t))) if (!held.has(k.split("|")[0])) delete bases(t)[k];
  if (dropped) console.info(`sync: dropped ${dropped} rows this account is not sent`);
  return dropped > 0;
}

function keyOf(table, row) {
  if (table === "league_rounds") return `${row.league_id}|${row.round_id}`;
  if (table === "league_members") return `${row.league_id}|${row.account_id}`;
  if (table === "league_table") return `${row.league_id}|${row.golfer_id}`;
  if (table === "event_spots") return `${row.event_id}|${row.spot}`;
  if (table === "round_shares" || table === "round_members") return `${row.round_id}|${row.account_id}`;
  if (table === "club_bag") return `${row.account_id}|${row.club_id}`;
  if (table === "range_sessions") return `${row.account_id}|${row.session_id}`;
  if (table === "range_clubs") return `${row.account_id}|${row.session_id}|${row.club_id}`;
  if (table === "round_entries") return `${row.round_id}|${row.player_id}`;
  if (table === "scores" || table === "hole_stats") return `${row.round_id}|${row.player_id}|${row.hole}`;
  if (table === "courses") return row.slug;
  if (table === "player_course_handicap") return `${row.player_id}|${row.course}|${row.tee}`;
  return row.id;
}

const CFG_KEY = "hagolf-sync-config", CURSOR_KEY = "hagolf-sync-cursors", ACCOUNT_KEY = "hagolf-sync-account", FULL_KEY = "hagolf-sync-full";
// A row deleted outright on the server never reaches a phone as a change, so only a read from the start lets go of it.
const FULL_EVERY = 24 * 3600 * 1000;

function cursors() { try { return JSON.parse(localStorage.getItem(CURSOR_KEY)) || {}; } catch (e) { return {}; } }
// Forgetting the cursors while a pull is out must outlast it: that pull began from the old ones and would write them
// back, so it writes nothing and a read from the start follows it (doPull).
let epoch = 0;
function forgetCursors() { epoch++; localStorage.removeItem(CURSOR_KEY); }
/** Whom the phone reads as: the account id, or "" on the shared key. */
const accountId = () => A.account() ? A.account().id : "";
export const sync = { status: "off", error: null, lastPull: null, config: null, pushing: false, pulling: false, timer: null };
window.__hagolfSync = sync;  // read by the tests
let listeners = [];

export function onChange(fn) { listeners.push(fn); }
const emit = detail => listeners.forEach(fn => fn(detail));

/** Build-time default from app/sync.json (DATA.sync), overridable on the phone. */
export function config() {
  let local = null;
  try { local = JSON.parse(localStorage.getItem(CFG_KEY)); } catch (e) { local = null; }
  const c = local && local.url ? local : (DATA.sync && DATA.sync.url ? DATA.sync : null);
  return c && c.url && c.anonKey ? { url: c.url.replace(/\/+$/, ""), anonKey: c.anonKey, label: c.label || (DATA.sync && DATA.sync.label) || "" } : null;
}

export function isDefault() {
  const c = config();
  return !!(c && DATA.sync && c.url === DATA.sync.url && c.anonKey === DATA.sync.anonKey);
}

export function setConfig(c) {
  if (c && c.url) localStorage.setItem(CFG_KEY, JSON.stringify(c));
  else localStorage.removeItem(CFG_KEY);
  forgetCursors();
  start();
}

export function enabled() { return !!sync.config; }

/**
 * Signed in, the session token goes as the bearer and the server scopes everything to that account. Not signed
 * in, the shared key goes instead, which the server still accepts until REQUIRE_ACCOUNT retires it.
 */
async function headers(extra = {}) {
  const access = await A.bearer();
  return { apikey: sync.config.anonKey, Authorization: `Bearer ${access || sync.config.anonKey}`, "Content-Type": "application/json", ...extra };
}

// A request that never answers (a dead 4G cell) would hold every later push behind it: given up after this, and the queue kept.
const WAIT = { POST: 20000, GET: 60000 };

async function rest(path, init = {}, retried = false) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT[init.method || "GET"] || WAIT.GET);
  try { return await answer(path, init, retried, stop.signal); }
  catch (e) { if (stop.signal.aborted) throw new Error(`${init.method || "GET"} ${path.split("?")[0]}: no answer from the server`); throw e; }
  finally { clearTimeout(timer); }
}

async function answer(path, init, retried, signal) {
  const res = await fetch(`${sync.config.url}/rest/v1/${path}`, { ...init, headers: await headers(init.headers), signal });
  const served = Date.parse(res.headers.get("date"));
  if (served) S.setServerTime(served);
  if (res.status === 401 && A.signedIn() && !retried) {
    // The access token ran out, which on a phone that lives offline is routine. One refresh, one retry; if the
    // refresh itself is refused the session is over and A.refresh has already forgotten it.
    try { await A.refresh(); } catch (e) { /* fall through to the 401 below */ }
    if (A.signedIn()) return rest(path, init, true);
  }
  if (!res.ok) {
    const body = (await res.text()).slice(0, 200);
    const e = new Error(`${init.method || "GET"} ${path.split("?")[0]}: ${res.status} ${body}`);
    e.status = res.status;
    try { e.reason = JSON.parse(body).reason || null; } catch (x) { e.reason = null; }
    throw e;
  }
  const text = await res.text();
  return text.trim() ? JSON.parse(text) : null;
}

let pushPromise = null, pullPromise = null;

/** Pushes every queued change, table by table, as upserts; a key changed again during the request stays queued. */
export function push() {
  if (!sync.config) return Promise.resolve();
  if (pushPromise) return pushPromise;  // a caller during a push waits for it instead of being dropped
  // a tap made while a push was out is in the queue, not in that push: it goes out next, not on the next timer
  pushPromise = doPush().finally(() => { pushPromise = null; if (!stuck() && queued()) schedulePush(); });
  return pushPromise;
}

// a push that failed or was refused waits for the next timer, a sign-in or the connection coming back
const stuck = () => sync.status === "error" || sync.status === "signedout";

/**
 * Each queued change goes out only under the account it was made under. Without a session, nothing goes out: the
 * server takes no new rows on the shared key, and a phone whose account was erased must not bring its golfers back;
 * what was changed signed out goes up with whoever signs in next, unless it is on a card held for another account, whose
 * queue it joins (store.mark). Made under another account, a change is never sent
 * as this one: it stays queued, held until that account signs in here again (store.queueFor). What to send, or null.
 */
function mayPush() {
  const me = accountId();
  if (!me) {
    sync.status = "signedout";
    sync.error = "Sign in to sync this phone";
    emit({ status: true });
    return null;
  }
  return S.queueFor(me);
}

async function doPush() {
  if (!S.hasDirty()) return;
  if (swapAside()) emit({ status: true, changed: true });
  const dirty = mayPush();
  if (!dirty || !Object.values(dirty).some(m => Object.keys(m).length)) return;
  sync.pushing = true;
  sync.status = "syncing";
  emit({ status: true });
  try {
    let refused = null, merged = false;
    const undo = {};   // refused keys, by table: put back to what the server holds
    for (const table of Object.keys(TABLES)) {
      const all = Object.keys(dirty[table] || {});
      for (let i = 0; i < all.length; i += BATCH) {  // a season of offline scoring goes out in slices the server can take in one transaction
        const sent = Object.fromEntries(all.slice(i, i + BATCH).map(k => [k, dirty[table][k]]));
        const diffed = !!DIFFED[table];
        let rows = TABLES[table].collect(new Set(Object.keys(sent)));
        if (diffed) rows = rows.map(r => trim(table, r)).filter(Boolean);
        rows = rows.map(restamp);
        try {
          const out = rows.length ? await rest(`${table}?on_conflict=${CONFLICT[table] || "id"}`, { method: "POST", body: JSON.stringify(rows),
            headers: { Prefer: `resolution=merge-duplicates,return=${diffed ? "representation" : "minimal"}` } }) : null;
          if (out && Array.isArray(out.rejected) && out.rejected.length) {  // the Worker took the rest and named the rows it will never take
            const bad = {};
            for (const x of out.rejected) if (x.key in sent) { bad[x.key] = sent[x.key]; delete sent[x.key]; }
            S.quarantine(table, bad, out.rejected[0].message);
            refused = out.rejected[0].message;
            (undo[table] = undo[table] || []).push(...Object.keys(bad));
          }
          S.clearDirty(table, sent);
          if (diffed) {
            const mine = new Map(rows.map(r => [keyOf(table, r), r]));
            for (const row of Array.isArray(out) ? out : (out && out.rows) || []) if (settle(table, row, mine.get(keyOf(table, row)))) merged = true;
          }
        } catch (e) {
          // A 401 is about who is asking, not about the rows: the queue is kept whole and goes out once the phone
          // is signed in again. Every other 4xx is the server saying it will never take these, so they are parked.
          if (e.status === 401 || e.status === 429) throw e;
          if (e.status && e.status >= 400 && e.status < 500) {
            S.quarantine(table, sent, e.message);
            refused = e.message;
            (undo[table] = undo[table] || []).push(...Object.keys(sent));
            continue;
          }
          throw e;
        }
      }
    }
    for (const [table, keys] of Object.entries(undo)) if (await putBack(table, keys)) merged = true;
    const changed = drainHeld() || merged;
    sync.status = "idle";
    sync.error = refused ? `some changes were refused by the server (${refused.slice(0, 80)}); see Settings` : null;
    sync.pushing = false;
    emit({ status: true, changed });
    return;
  } catch (e) {
    sync.status = e.status === 401 ? "signedout" : "error";
    sync.error = e.status === 401 ? "Sign in to sync this phone" : e.message;
    console.warn("sync push", e);
  } finally {
    sync.pushing = false;
    emit({ status: true });
  }
}

const PAGE = 1000, BATCH = 200;

// a change stamped while the phone's clock said a year before the app existed goes out stamped now: the server takes no such time
const EARLIEST = Date.UTC(2020, 0, 1);
export function restamp(row) {
  const now = S.clockNow(), old = s => !(Date.parse(s) >= EARLIEST);
  if (now < EARLIEST) return row;
  const at = new Date(now).toISOString();
  if (old(row.updated_at)) row.updated_at = at;
  if (row._at) for (const c of Object.keys(row._at)) if (old(row._at[c])) row._at[c] = at;
  return row;
}

// A card's rows the server refused, and an event's: the phone's copy goes back to the server's, so a score or a seat
// nobody else will ever see does not stay on this phone alone. A row the server never had is taken off, on a card it does have.
const CARD_TABLES = { rounds: "id", round_entries: "round_id", scores: "round_id", hole_stats: "round_id", events: "id" };
// any other table's refused rows go back the same way, read one key at a time (refusals are few); where on the phone each is kept
const OWN_ROWS = { players: ["players", ["id"]], leagues: ["leagues", ["id"]], courses: ["courses", ["slug"]], league_rounds: ["leagueRounds", ["league_id", "round_id"]],
  league_table: ["leagueTable", ["league_id", "golfer_id"]], club_bag: ["bag", ["account_id", "club_id"]], range_sessions: ["rangeSessions", ["account_id", "session_id"]],
  range_clubs: ["rangeClubs", ["account_id", "session_id", "club_id"]], player_course_handicap: ["pch", ["player_id", "course", "tee"]] };
// and one the server never had is taken off the phone only where nothing else hangs on it: a course handicap
const DROPS = new Set(["player_course_handicap"]);
async function putBackOwn(table, keys) {
  const [list, pk] = OWN_ROWS[table], have = new Map();
  try {
    for (const key of keys) {
      const vals = key.split("|"), q = pk.map((c, i) => `${c}=eq.${encodeURIComponent(vals[i] ?? "")}`).join("&");
      for (const row of await rest(`${table}?select=*&${q}`) || []) have.set(keyOf(table, row), row);
    }
  } catch (e) { console.warn("sync: reading back refused rows", e.message); return false; }
  let changed = false;
  for (const key of keys) {
    if ((S.dirty()[table] || {})[key]) continue;
    const row = have.get(key), at = S.state[list].findIndex(x => keyOf(table, x) === key);
    if (!row && !DROPS.has(table)) continue;
    if (at >= 0) S.state[list].splice(at, 1);
    if (row) TABLES[table].apply(row);
    changed = changed || !!row || at >= 0;
  }
  if (changed) S.afterPull();
  return changed;
}
async function putBack(table, keys) {
  if (OWN_ROWS[table]) return putBackOwn(table, keys);
  const col = CARD_TABLES[table];
  if (!col) return false;
  const ids = [...new Set(keys.map(k => k.split("|")[0]))], have = new Map(), cards = new Set();
  try {
    for (let i = 0; i < ids.length; i += 40) {
      const part = `in.(${ids.slice(i, i + 40).map(encodeURIComponent).join(",")})`;
      for (const row of await rest(`${table}?select=*&${col}=${part}&limit=5000`) || []) have.set(keyOf(table, row), row);
      for (const row of await rest(`rounds?select=id&id=${part}`) || []) cards.add(row.id);
    }
  } catch (e) { console.warn("sync: reading back refused rows", e.message); return false; }
  let changed = false;
  for (const key of keys) {
    if ((S.dirty()[table] || {})[key]) continue;   // changed again since: that change goes out and is judged on its own
    const row = have.get(key);
    if (row) { if (putRow(table, key, row)) changed = true; }
    else if (cards.has(key.split("|")[0])) { if (dropRow(table, key)) changed = true; }
  }
  if (changed) S.afterPull();
  return changed;
}

/** The server's row over this phone's, whatever the stamps say. */
function putRow(table, key, row) {
  if (table === "events") { S.state.events = S.state.events.filter(e => e.id !== key); return TABLES.events.apply(row); }
  if (DIFFED[table]) { TABLES[table].apply(row, true); rebase(table, key); return true; }
  const r = S.state.rounds.find(x => x.id === row.round_id), e = r && findEntry(r, row.player_id).e;
  if (!e) return false;
  (table === "scores" ? e.scoreTs : e.statsTs)[row.hole] = null;
  return TABLES[table].apply(row);
}

/** A row the server does not have, on a card it does: a seat or a hole that exists on this phone alone. */
function dropRow(table, key) {
  if (table === "rounds" || table === "events") return false;
  const [rid, pid, hole] = key.split("|"), h = Number(hole), r = S.state.rounds.find(x => x.id === rid);
  if (!r) return false;
  if (table === "round_entries") {
    const n = r.entries.length + r.removed.length;
    r.entries = r.entries.filter(e => e.playerId !== pid);
    r.removed = r.removed.filter(e => e.playerId !== pid);
    delete bases(table)[key];
    return r.entries.length + r.removed.length !== n;
  }
  const e = findEntry(r, pid).e;
  if (!e || h >= e.scores.length) return false;
  if (table === "scores") { e.scores[h] = null; e.scoreTs[h] = null; } else { e.stats[h] = null; e.statsTs[h] = null; }
  return true;
}

/**
 * Pulls rows the server accepted since the last pull (by the server's clock, so a phone with a slow clock cannot
 * slip a change past everyone's cursor) and applies them: newest updated_at wins, a record with my own unpushed
 * change is left alone until that change has gone out.
 */
export function pull() {
  if (!sync.config) return Promise.resolve(false);
  if (pullPromise) return pullPromise;
  pullPromise = doPull().finally(() => { pullPromise = null; });
  return pullPromise;
}

/**
 * Joining a league makes rows visible that are OLDER than the cursor, so an ordinary pull would never fetch them
 * and the league would appear with no history and no error.
 *
 * COMMERCIAL-PLAN.md proposed a cursor per scope -- `me` plus one per league -- which is the general answer and
 * threads a scope dimension through the whole pull loop, the held rows and the orphan retry. This does the same
 * job by noticing that membership changed and simply reading everything again from 1970. Joining a league is
 * rare, a phone's own visible data is a few hundred kilobytes, and one extra full pull on a rare event is a far
 * better trade than a permanent second dimension in the sync engine.
 */
function newLeaguesSince(before) {
  const now = S.myLeagueIds();
  for (const id of now) if (!before.has(id)) return true;
  return false;
}

async function doPull(again = false) {
  sync.pulling = true;
  sync.status = "syncing";
  emit({ status: true });
  if (Date.now() - ts(localStorage.getItem(FULL_KEY)) > FULL_EVERY) forgetCursors();
  const began = epoch, cur = cursors();  // one cursor per table: a row landing in an already-read table during the pull is not skipped
  const full = !Object.keys(cur).length, seen = {};   // a read from the start says what this account may see, in full
  const leaguesBefore = S.myLeagueIds();
  const sharesBefore = S.sharedWithMe();
  const arrived = new Set();   // rounds this pull told us about, as a header or as a card added to a league
  // what the sweep may not judge: rows queued when the read began, and rows changed here since
  const since = { queued: S.dirty(), at: S.clockNow() - 1000 };
  let lost = false;   // taken off a card: what I may no longer read is let go by a read from the start
  let changed = swapAside();
  if (drainHeld()) changed = true;
  try {
    for (const [table, t] of Object.entries(TABLES)) {
      let since = cur[table] || "1970-01-01T00:00:00Z", page;
      seen[table] = new Set();
      do {
        page = await rest(`${table}?select=*&server_ts=gt.${encodeURIComponent(since)}&order=server_ts.asc&limit=${PAGE}`);
        const dirtyKeys = holding()[table] || {};
        for (const row of page) {
          since = row.server_ts;
          if (full) seen[table].add(keyOf(table, row));
          if (dirtyKeys[keyOf(table, row)]) { S.state.held.push({ table, row }); changed = true; continue; }  // mine is unpushed: decide after the push
          if (!full && table === "round_members" && row.deleted && row.account_id === accountId() && S.state.rounds.some(r => r.id === row.round_id)) lost = true;
          if (take(table, row)) {
            changed = true;
            if (table === "rounds") arrived.add(row.id);
            if (table === "league_rounds" && !row.deleted) arrived.add(row.round_id);
          }
        }
        cur[table] = since;
        if (epoch === began) localStorage.setItem(CURSOR_KEY, JSON.stringify(cur));
      } while (page.length === PAGE);
    }
    const orphans = S.state.orphanScores.splice(0);  // scores that arrived before their entry
    for (const row of orphans) { if (TABLES.scores.apply(row)) changed = true; }
    const orphanStats = S.state.orphanStats.splice(0);
    for (const row of orphanStats) { if (TABLES.hole_stats.apply(row)) changed = true; }
    // signed out, the shared key sees next to nothing: what is on the phone stays, as signing out says
    if (full && accountId() && sweep(seen, since)) changed = true;
    if (full) { localStorage.setItem(ACCOUNT_KEY, accountId()); localStorage.setItem(FULL_KEY, new Date().toISOString()); }
    if (S.foldMe()) changed = true;
    if (changed || orphans.length || S.state.orphanScores.length) S.afterPull();
    // A card just handed to me is older than every cursor, so it is fetched by name rather than by re-reading
    // everything: shares are far more common than joining a league, and one is four small requests.
    const fresh = [...S.sharedWithMe()].filter(id => !sharesBefore.has(id) && !S.getRound(id));
    if (fresh.length) { await fetchRounds(fresh); changed = true; }
    // A round can become mine to read long after it was written -- added to a league later, or a contact on it
    // linked to me -- and its rows are then older than every cursor. What arrives is the header or the league's
    // row alone, so a round that came without its card is fetched whole.
    const late = [...arrived].filter(id => { const r = S.state.rounds.find(x => x.id === id); return !r || r.stub || (!r.deleted && !r.entries.length); });
    if (late.length) { await fetchRounds(late); changed = true; }
    // Somebody else's golfer on a card I can now read is older than my cursor too, so it is fetched by id.
    if (await fetchGolfers()) changed = true;
    // The golfers in my address book who have claimed themselves keep their own index on their account; a
    // round they are added to prefills from that rather than from this phone's copy. Best effort: a failure
    // here is not a sync failure.
    if (A.signedIn()) {
      try { const r = await A.api("/account/linked"); if (r && r.linked && S.applyLinkedIndexes(r.linked)) changed = true; } catch (e) { /* offline, or an older Worker */ }
    }
    // told to read from the start while this one was out (the read above is its last wait), it reads again (lane 4 B2)
    if (epoch !== began) return await pullAgain(again, changed);
    if (!again && (lost || newLeaguesSince(leaguesBefore))) {   // a league just became visible: its history predates the cursor
      forgetCursors();
      console.info(lost ? "sync: taken off a card, reading again from the start" : "sync: joined a league, reading its history from the start");
      return await pullAgain(true, changed);
    }
    sync.status = "idle";
    sync.error = null;
    sync.lastPull = new Date().toISOString();
    if (queued() && accountId()) schedulePush();   // a push that failed while this read went through goes again now
  } catch (e) {
    sync.status = e.status === 401 ? "signedout" : "error";
    sync.error = e.status === 401 ? "Sign in to sync this phone" : e.message;
    console.warn("sync pull", e);
  } finally {
    sync.pulling = false;
  }
  emit({ status: true, changed });
  return changed;
}

/** A pull run again from the start: what this one already changed is still news, or Home is not redrawn. */
async function pullAgain(again, changed) {
  sync.pulling = false;
  const more = await doPull(again);
  if (changed && !more) emit({ status: true, changed: true });
  return more || changed;
}

/**
 * Two golfers merged into one (store.mergePlayers), on cards read fresh first: a card still in play may hold scores
 * another phone sent for the seat that moves, which a stale copy would leave behind under the seat taken off. A phone
 * that cannot read them now merges nothing, and says so ({offline}); otherwise what store.mergePlayers says.
 */
export async function mergeFresh(keepId, dropId) {
  const ids = S.state.rounds.filter(r => r.status !== "done" && !r.deleted && r.entries.some(e => e.playerId === dropId)).map(r => r.id);
  if (ids.length && sync.config && A.signedIn()) { await push(); if (!await fetchRounds(ids)) return { offline: true }; }
  return S.mergePlayers(keepId, dropId);
}

/** One card, fetched whole now: what a phone needs the moment it is let onto somebody else's card. */
export async function fetchRound(id) { if (sync.config) await fetchRounds([id]); }

/** Reads named rounds in full -- header, entries, scores, extras -- and applies them like any pull. False when a read failed. */
async function fetchRounds(ids) {
  const dirty = S.dirty();
  for (let i = 0; i < ids.length; i += 40) {
    const part = `in.(${ids.slice(i, i + 40).map(encodeURIComponent).join(",")})`;
    for (const [table, col] of [["rounds", "id"], ["round_entries", "round_id"], ["scores", "round_id"], ["hole_stats", "round_id"], ["round_members", "round_id"]]) {
      let rows;
      try { rows = await rest(`${table}?select=*&${col}=${part}&limit=5000`); } catch (e) { console.warn("sync: fetching shared rounds", e.message); return false; }
      for (const row of rows || []) take(table, row, dirty);
    }
  }
  const orphans = S.state.orphanScores.splice(0);
  for (const row of orphans) TABLES.scores.apply(row);
  const orphanStats = S.state.orphanStats.splice(0);
  for (const row of orphanStats) TABLES.hole_stats.apply(row);
  S.afterPull();
  return true;
}

const golfersAsked = new Set();
/** The golfers on my cards that this phone does not hold yet, fetched once a session each. */
async function fetchGolfers() {
  const have = new Set(S.state.players.map(p => p.id));
  const want = [...new Set(S.state.rounds.flatMap(r => r.entries.map(e => e.contactId)))].filter(id => id && !have.has(id) && !golfersAsked.has(id));
  let got = false;
  for (let i = 0; i < want.length; i += 40) {
    const part = want.slice(i, i + 40);
    part.forEach(id => golfersAsked.add(id));
    let rows;
    try { rows = await rest(`players?select=*&id=in.(${part.map(encodeURIComponent).join(",")})&limit=40`); } catch (e) { console.warn("sync: fetching golfers", e.message); return got; }
    for (const row of rows || []) if (TABLES.players.apply(row)) got = true;
  }
  if (got) S.afterPull();
  return got;
}

let pushTimer = null;
const queued = () => { const d = S.queueFor(accountId()); return Object.keys(TABLES).some(t => Object.keys(d[t] || {}).length > 0); };
/** Called by the store after every save: pushes a moment later so a burst of taps is one request. */
export function schedulePush() {
  if (!sync.config || pushTimer || !S.hasDirty()) return;
  pushTimer = setTimeout(() => { pushTimer = null; push(); }, 800);
}

export async function pushAndPull() {
  await push();
  return pull();
}

/** Forgets where the pulls left off and fetches the whole database again; harmless, every row is newest-wins. */
export async function resync() {
  forgetCursors();
  await pull();
  return { players: S.players().length, rounds: S.rounds().length, leagues: S.leagues().length };
}

// ---------------------------------------------------------------- live: one card watched over a socket
// The socket carries no data, only "it moved"; the phone then reads that one card since its last look. A phone
// with no socket (offline, or a Worker without live rooms) falls back to pulling every 20 seconds while it watches.
const live = { id: null, ws: null, ts: "1970", open: false, retry: 0, timer: null, busy: null, again: false, soon: null };
sync.live = live;

async function pullRound(id) {
  if (!sync.config || !A.signedIn()) return false;
  let out;
  try { out = await A.api(`/round/${encodeURIComponent(id)}/since?ts=${encodeURIComponent(live.ts)}`); } catch (e) { return false; }
  if (live.id !== id) return false;   // the phone moved to another card meanwhile: its stamp is not this one's
  let changed = false;
  const dirty = holding();
  for (const table of ["rounds", "round_entries", "scores", "hole_stats", "round_members"]) {
    for (const row of out[table] || []) {
      if (String(row.server_ts) > live.ts) live.ts = String(row.server_ts);
      if ((dirty[table] || {})[keyOf(table, row)]) { S.state.held.push({ table, row }); continue; }
      if (take(table, row)) changed = true;
    }
  }
  if (out.upto && out.upto > live.ts) live.ts = out.upto;   // the server read every table up to here
  if (changed) { S.afterPull(); emit({ status: true, changed: true }); }
  return changed;
}

// One read of the watched card at a time; nudges that land meanwhile make one more read after it, not one each.
function pullLive() {
  if (live.busy) { live.again = true; return; }
  if (!live.id) return;
  live.busy = pullRound(live.id).finally(() => { live.busy = null; if (live.again) { live.again = false; pullLive(); } });
}

// A save pushes each table on its own, so one tap nudges several times: a second gathers them into one read.
function nudged() {
  if (!live.soon) live.soon = setTimeout(() => { live.soon = null; pullLive(); }, 1000);
}

function connect() {
  clearTimeout(live.timer);
  if (!live.id || !sync.config || !A.signedIn() || typeof WebSocket === "undefined") return;
  A.bearer().then(token => {
    if (!token || !live.id) return;
    const url = `${sync.config.url.replace(/^http/, "ws")}/round/${encodeURIComponent(live.id)}/live?t=${encodeURIComponent(token)}`;
    let ws;
    try { ws = new WebSocket(url); } catch (e) { return; }
    live.ws = ws;
    ws.onopen = () => { live.open = true; live.retry = 0; pullLive(); };
    ws.onmessage = ev => { if (ev.data !== "pong") nudged(); };
    ws.onclose = () => {
      live.open = false;
      if (live.ws !== ws || !live.id) return;
      live.retry = Math.min(live.retry + 1, 6);
      live.timer = setTimeout(connect, 1000 * 2 ** live.retry);
    };
  });
}

/** Watch one card live (the score screen, the round page, a live board), or none. */
export function watchRound(id) {
  if (id === live.id) return;
  if (live.ws) { const ws = live.ws; live.ws = null; try { ws.close(); } catch (e) { /* already */ } }
  clearTimeout(live.timer);
  Object.assign(live, { id: id || null, open: false, retry: 0, ts: "1970" });
  if (id) { pullLive(); connect(); }
}

let lastFull = 0;
export function start() {
  sync.config = config();
  clearInterval(sync.timer);
  seedBases();
  A.setOrigin(sync.config ? sync.config.url : null);   // sign-in happens against the same backend the data does
  if (!sync.config) { sync.status = "off"; emit({ status: true }); return; }
  sync.status = "idle";
  // an empty phone that still has pull bookmarks (the app was reinstalled, or the data was cleared) would otherwise never see anything
  if (!S.state.players.length && !S.state.rounds.length && Object.keys(cursors()).length) { console.warn("sync: empty phone with old cursors, fetching everything again"); forgetCursors(); }
  // Read as somebody else, or as nobody on the shared key: read again from the start, and drop what this account is not sent.
  if (localStorage.getItem(ACCOUNT_KEY) !== accountId()) forgetCursors();
  pushAndPull();
  lastFull = Date.now();
  // a full read every two minutes; a watched card with no socket is read on its own every twenty seconds
  sync.timer = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (Date.now() - lastFull >= 120000) { lastFull = Date.now(); pushAndPull(); }
    else if (live.id && !live.open) { push(); pullLive(); }
  }, 20000);
}

/** Tries connection settings once; throws with the server's answer when they do not work. */
export async function test(c) {
  const res = await fetch(`${c.url.replace(/\/+$/, "")}/rest/v1/leagues?select=id&limit=1`,
    { headers: { apikey: c.anonKey, Authorization: `Bearer ${c.anonKey}` } });
  if (!res.ok) throw new Error(`${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()).length;
}

/** The join link an organiser hands out: everything a phone needs to connect, in the URL fragment. */
/**
 * One round's history, newest first: every write the server actually applied, with what the value was, what
 * it became, and whose account did it. Fetched on demand and never stored -- the log is the server's record,
 * not a copy each phone keeps, and a phone that has been offline for a month has no business guessing at it.
 *
 * Only rows with a `before` come back. A row without one is the first time a value was written, which on a
 * scoring screen is every tap of every hole; what anyone opening this wants is what was *changed*.
 */
export async function roundHistory(roundId, limit = 500) {
  if (!sync.config) throw new Error("This phone is not connected to a shared database, so there is no history to read.");
  const rows = await rest(`change_log?round_id=eq.${encodeURIComponent(roundId)}&order=at.desc&limit=${limit}`);
  return (rows || []).filter(r => r.before && Object.keys(r.before).length);
}

/** Every write on one card, first ones included, oldest first: what the conflict check reads. */
export async function roundLog(roundId) {
  if (!sync.config) return [];
  return (await rest(`change_log?round_id=eq.${encodeURIComponent(roundId)}&order=at.asc&limit=2000`)) || [];
}

export function parseJoin(payload) {
  const b64 = payload.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((payload.length + 3) % 4);
  return JSON.parse(decodeURIComponent(escape(atob(b64))));
}

// A different account sees different rows, so signing in or out reads everything again. A token refresh also
// fires this and must not: it is the same account, and re-pulling every fifteen minutes would be the whole
// database on a loop.
let lastAccount = A.account() ? A.account().id : null;
A.onChange(s => {
  const id = s.account ? s.account.id : null;
  if (id === lastAccount) return;
  lastAccount = id;
  if (id) S.keepRefusalsOf(id);
  forgetCursors();
  if (sync.config) pushAndPull();
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pushAndPull(); });
window.addEventListener("online", () => pushAndPull());
