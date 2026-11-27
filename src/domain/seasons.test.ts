import { describe, expect, it } from "vitest";
import { deriveOverviewStats } from "./deriveStats";
import { Match } from "./schema";
import { deriveLatestFinals, isFinals, regularMatches } from "./seasons";

const regular = (seq: number, alan: number, opponent: number): Match => ({
  id: `match-${seq}`,
  seq,
  surface: "astro",
  fidelity: "matchScore",
  matchScore: { alan, opponent },
});

const finals = (seq: number, extra: Partial<Match> = {}): Match =>
  ({
    id: `match-${seq}`,
    seq,
    date: "2026-11-29",
    stage: "finals",
    surface: "astro",
    fidelity: "sets",
    sets: [
      { alan: 4, opponent: 6 },
      { alan: 3, opponent: 6 },
    ],
    ...extra,
  }) as Match;

describe("finals selection", () => {
  it("keeps the finals out of the regular-season record", () => {
    const matches = [regular(1, 2, 0), regular(2, 2, 1), finals(3)];
    expect(regularMatches(matches).map((match) => match.id)).toEqual(["match-1", "match-2"]);
    expect(isFinals(matches[2])).toBe(true);

    const stats = deriveOverviewStats(regularMatches(matches));
    expect(stats.matchRecord).toEqual({ alan: 2, opponent: 0 });
    expect(stats.currentStreak).toEqual({ winner: "alan", count: 2 });
  });

  it("derives the champion and season year of the latest finals", () => {
    expect(deriveLatestFinals([regular(1, 2, 0)])).toBeNull();

    const outcome = deriveLatestFinals([regular(1, 2, 0), finals(2), regular(3, 0, 2), finals(4, { date: "2027-11-28", sets: [{ alan: 6, opponent: 1 }, { alan: 6, opponent: 2 }] } as Partial<Match>)]);
    expect(outcome).toMatchObject({ year: "2027", champion: "alan" });
    expect(outcome?.match.id).toBe("match-4");
  });

  it("has no champion while the finals is unfinished, and no year without a date", () => {
    const suspended = finals(2, { date: undefined, status: "unfinished", sets: [{ alan: 6, opponent: 4 }, { alan: 2, opponent: 3 }] } as Partial<Match>);
    expect(deriveLatestFinals([regular(1, 2, 0), suspended])).toMatchObject({ year: null, champion: null });
  });
});
