import { deriveMatchResult, isUnfinished } from "./deriveStats";
import { Match, PlayerKey } from "./schema";

// The year-end finals is a raw `stage: "finals"` match. It stands apart from the
// regular-season record: every regular stat (H2H, streaks, splits, timeline,
// narrative) is derived from `regularMatches`, and the finals is read on its own
// through `deriveLatestFinals`. The champion is always derived, never stored.

export const isFinals = (match: Match): boolean => match.stage === "finals";

// Every match except the finals — the input for all regular-season stats.
export function regularMatches(matches: Match[]): Match[] {
  return matches.filter((match) => !isFinals(match));
}

export type FinalsOutcome = {
  match: Match;
  // The season the finals closes, taken from its date's year; null when the
  // finals carries no date (the UI then reads simply "Year-End Finals").
  year: string | null;
  // The derived winner; null while the finals is unfinished.
  champion: PlayerKey | null;
};

export function deriveFinalsOutcome(match: Match): FinalsOutcome {
  return {
    match,
    year: match.date ? match.date.slice(0, 4) : null,
    champion: isUnfinished(match) ? null : deriveMatchResult(match).winner,
  };
}

// The most recent finals (highest seq), finished or not; null when none exists.
export function deriveLatestFinals(matches: Match[]): FinalsOutcome | null {
  const latest = matches.filter(isFinals).reduce<Match | null>((best, match) => (!best || match.seq > best.seq ? match : best), null);
  return latest ? deriveFinalsOutcome(latest) : null;
}
