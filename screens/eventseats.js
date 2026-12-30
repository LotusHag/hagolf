// Taking a seat on an event's tee sheet, and the teams that follow from it.
import * as Mo from "../model.js";
import { toast, firstName } from "../ui.js";
import * as S from "../store.js";
import { refreshTeam } from "./players.js";
import { runsCard } from "./rights.js";

export const planOf = r => ({ times: [], teams: [], ...(r.event || {}) });
export const people = r => r.entries.filter(e => e.role !== "team");
export const scrambleMatch = f => String(f || "").startsWith("scramblematch");
export const TEAM_MOST = 4;

/** A scramble plays one ball a team: a group is one team, or in a scramble match its two sides are. Made again whenever the groups change. */
export function rebuildTeams(r, c) {
  const old = r.entries.filter(e => e.role === "team");
  if (!Mo.isTeamFormat(r.format) && !old.length) return;
  if (old.some(e => e.scores.some(v => v !== null))) return toast("Teams already have scores; move players on the card itself");
  // a member's side is its team's id; it goes back to the team's A or B before the teams are made again
  for (const e of people(r)) if (e.role === "member") { const t = old.find(x => x.playerId === e.side); e.role = "player"; e.side = t && (t.side === "A" || t.side === "B") ? t.side : e.side === "A" || e.side === "B" ? e.side : null; S.saveEntry(r, e); }
  for (const t of old) S.removeEntry(r, r.entries.indexOf(t));
  if (!Mo.isTeamFormat(r.format)) return;
  const vs = scrambleMatch(r.format);
  for (const g of Mo.groupsOf(people(r))) {
    const mine = people(r).filter(e => S.groupOf(e) === g);
    for (const sd of vs ? ["A", "B"] : [null]) {
      const ms = mine.filter(e => !sd || e.side === sd);
      // a field not drawn yet is not one team of eight
      if (!ms.length || ms.length > TEAM_MOST) continue;
      const t = S.addTeam(r, c.n, { name: "Team", members: ms.map(e => e.playerId), tee: ms[0].tee || r.defaultTee, group: g });
      t.squad = ms[0].squad || 0;
      if (sd) t.side = sd;
      refreshTeam(r, c, t);
    }
  }
}

export const sideOf = (r, e) => {
  if (e.role !== "member") return e.side;
  const t = r.entries.find(x => x.role === "team" && (x.members || []).some(m => m === e.playerId || m === e.name));
  return t ? t.side : null;
};

/**
 * Somebody new on an event: the smallest group, the shorter side of its match, the smaller team. A drawn card keeps
 * its groups: on a match already drawn, or every group of it full, or a scramble card with a team on it, they get a
 * group of their own to be placed by hand, the way the draw leaves its odd ones out: true then. A drawn fourball never
 * takes a fifth, and a drawn team is never undone by a late name. `teamed` is whether the scramble had teams before a
 * batch of names went on, so a field put on one by one is not drawn by its own first name.
 */
export function seatOnEvent(r, c, e, teamed = r.entries.some(x => x.role === "team")) {
  const others = people(r).filter(x => x !== e), gs = Mo.groupsOf(others), match = Mo.isMatchFormat(r.format);
  const n = g => others.filter(x => S.groupOf(x) === g).length;
  const scored = x => x.scores.some(v => v !== null);
  const k = planOf(r).teams.length, onTeam = i => others.filter(x => x.squad === i).length;
  if (k && !e.squad) e.squad = Array.from({ length: k }, (_, i) => i + 1).sort((x, y) => onTeam(x) - onTeam(y))[0];
  const full = gs.length > 0 && gs.every(g => n(g) >= TEAM_MOST);
  const sided = match && others.some(x => sideOf(r, x));
  const drawn = sided && (gs.length > 1 || full || others.some(scored));
  const playing = Mo.isTeamFormat(r.format) && teamed;
  if (drawn || playing) {
    e.group = (gs[gs.length - 1] || 0) + 1;
    e.side = null;
    S.saveEntry(r, e);
    // never a lone golfer on a scramble card: a team of their own until they are placed
    if (Mo.isTeamFormat(r.format)) { const t = S.addTeam(r, c.n, { name: "Team", members: [e.playerId], tee: e.tee || r.defaultTee, group: e.group }); t.squad = e.squad || 0; refreshTeam(r, c, t); }
    toast(runsCard(r) ? `${firstName(e.name)} has no match yet: in group ${e.group} to place by hand` : `You're in group ${e.group} until whoever runs it gives you a match`, 5000);
    return true;
  }
  // one group before the draw is the whole field, however many; once there are groups, a full set opens another
  e.group = gs.length > 1 && full ? gs[gs.length - 1] + 1 : gs.length <= 1 ? gs[0] || 1 : gs.reduce((best, g) => (n(g) < n(best) ? g : best), gs[0]);
  // sides go on as people come while the group is still a match; a bigger field waits for the draw
  if (match) {
    const mates = others.filter(x => S.groupOf(x) === e.group), on = sd => mates.filter(x => sideOf(r, x) === sd).length;
    e.side = mates.length < TEAM_MOST ? (on("A") <= on("B") ? "A" : "B") : null;
  }
  S.saveEntry(r, e);
  rebuildTeams(r, c);
  return false;
}
