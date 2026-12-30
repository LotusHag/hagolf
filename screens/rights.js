// Who runs a society, and what its site says of a major made here: apart from the society's pages, so the screens
// those pages open can ask too.
import * as S from "../store.js";

/** Whether this phone's account runs the league. */
export function runsIt(g) {
  const me = S.myAccount();
  if (!me) return false;
  if (!g.owner || g.owner === me) return true;
  const m = S.myMembership(g.id);
  return !!m && ["owner", "organiser"].includes(m.role);
}

/** What happens to a major made in the app of a society with a site, in one sentence. */
export const siteDraftWords = site => `It goes to ${site.host} as a draft ${site.word} for its host to finish, and counts as an ordinary day until it is announced or recorded there.`;

/** Whoever runs a card: its owner, or an organiser of the society whose day it is. */
export const runsCard = r => {
  const me = S.myAccount();
  if (!r.owner || r.owner === me) return true;
  const g = r.leagueId && S.getLeague(r.leagueId);
  return !!g && runsIt(g);
};

/**
 * A society fixture's card: the Worker makes its event, and on a site's major each stage's card, for a society. Postponing the fixture
 * is the way off it, never discarding the card; finished, it is still the fixture's result, so it stays the fixture's.
 */
export const fixtureEvent = S.fixtureEvent;
export const fixtureCard = r => !!r.eventId && fixtureEvent(S.getEvent(r.eventId));

/** Whoever runs an event's card (or a society fixture's): the card's runner, or the event's maker. */
export const runsEventCard = r => runsCard(r) || (!!r.eventId && (S.getEvent(r.eventId) || {}).owner === S.myAccount());

/** A finished card I do not run: I change my own scores on it and nothing else, as the server does (api/rights.js refusedOnCard). */
export const lockedCard = r => r.status === "done" && !runsEventCard(r);
