import { identityColor, identityTextStyle } from "../components/identityStyle";
import { ReactNode, useMemo, useState } from "react";
import { MatchDetail } from "../components/MatchDetail";
import { OverviewSheets, OverviewSheetState } from "../components/OverviewSheets";
import { SurfaceBadge } from "../components/SurfaceBadge";
import { TrophyIcon } from "../components/Trophy";
import { useCountUp } from "../components/useMotion";
import { deriveCadence, deriveFirstSetConversion, deriveOverviewStats, formatNeutralScoreline, formatWinnerScoreline, isUnfinished, sortMatchesNewestFirst } from "../domain/deriveStats";
import { deriveFinalsNote, deriveRivalryNote } from "../domain/narrative";
import { deriveLatestFinals, FinalsOutcome, isFinals, regularMatches } from "../domain/seasons";
import { DeucelineDataset, Match, PlayerKey } from "../domain/schema";

type OverviewPageProps = {
  dataset: DeucelineDataset;
  onUpdateMatch?: (match: Match) => void;
  onShowMatches?: () => void;
};

export function OverviewPage({ dataset, onUpdateMatch, onShowMatches }: OverviewPageProps) {
  // The head-to-head (score, win rate, its lead chart) is regular-season only;
  // the finals crowns a champion on its own card. Every analysis — ledger, form,
  // surfaces, timeline, lean — reads all finished matches, finals included.
  const regular = useMemo(() => regularMatches(dataset.matches), [dataset]);
  const finals = deriveLatestFinals(dataset.matches);
  const h2h = deriveOverviewStats(regular);
  const stats = deriveOverviewStats(dataset.matches);
  const cadence = deriveCadence(dataset.matches, new Date());
  const players = dataset.rivalry.players;
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [sheet, setSheet] = useState<OverviewSheetState | null>(null);
  const alanScore = useCountUp(h2h.matchRecord.alan);
  const opponentScore = useCountUp(h2h.matchRecord.opponent);
  const names = { alan: players.alan.displayName, opponent: players.opponent.displayName };
  // Display history includes unfinished matches; the stats object deliberately
  // excludes them from every record, streak, split, timeline and cadence view.
  const displayMatches = sortMatchesNewestFirst(dataset.matches);
  const latest = displayMatches[0];
  const earlier = displayMatches.slice(1, 3);
  // The timeline teaser follows the same finished-match boundary as every
  // derived rivalry stat. A dated suspended match must not extend the span.
  const datedMatches = stats.sortedMatches.filter((match) => match.date).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const firstDate = datedMatches[0]?.date;
  const lastDate = datedMatches.at(-1)?.date;
  const lead = h2h.matchRecord.alan - h2h.matchRecord.opponent;
  const recent = stats.recentForm.reduce(
    (record, item) => ({ ...record, [item.winner]: record[item.winner] + 1 }),
    { alan: 0, opponent: 0 },
  );
  const streakWinner = stats.currentStreak.winner;
  const winRates = formatPercentagePair(h2h.matchRecord.alan, h2h.matchRecord.opponent);
  const leader: PlayerKey | null = lead === 0 ? null : lead > 0 ? "alan" : "opponent";
  // While the finals is the latest finished chapter, the handnote tells its story.
  const note = deriveFinalsNote(dataset.matches, names) ?? deriveRivalryNote(dataset.matches, names);
  const conversion = deriveFirstSetConversion(dataset.matches);

  return (
    <main className="screen screen-overview journal-book">
      <header className="journal-page-heading">
        <div><p className="eyebrow">A shared competition</p><h1 data-page-title tabIndex={-1}>The rivalry.</h1></div>
        <span>{dataset.matches.length} chapters</span>
      </header>

      <section className="journal-page" aria-label="Rivalry journal overview">
        <div className="journal-main">
        {/* The champion leads the page, above the regular-season head-to-head, so the
            finals reads as its own occasion rather than a re-ordering of the season. */}
        {finals ? <FinalsCard outcome={finals} players={players} onOpen={() => setSelectedMatch(finals.match)} /> : null}
        <button
          className="journal-rivalry"
          type="button"
          onClick={() => setSheet({ kind: "story" })}
          aria-label={`Rivalry record: ${names.alan} ${h2h.matchRecord.alan}, ${names.opponent} ${h2h.matchRecord.opponent}; ${h2h.totalMatches} finished matches; win rate ${names.alan} ${winRates.alan}, ${names.opponent} ${winRates.opponent}. Open the full rivalry story`}
        >
          <span className="journal-rivalry-kicker">{finals ? "Head-to-head · Regular season" : "Head-to-head"}</span>
          <span className="journal-rivalry-names">
            <strong><span className="identity-mark" style={{ background: identityColor("alan") }} />{names.alan}</strong>
            <i>vs</i>
            <strong><span className="identity-mark" style={{ background: identityColor("opponent") }} />{names.opponent}</strong>
          </span>

          <span className="journal-rivalry-score" aria-hidden="true">
            <strong style={identityTextStyle("alan")}>{alanScore}</strong><i>—</i><strong style={identityTextStyle("opponent")}>{opponentScore}</strong>
          </span>
          <span className="journal-ratio" aria-hidden="true"><span style={{ flex: h2h.matchRecord.alan || 0.01, background: identityColor("alan") }} /><span style={{ flex: h2h.matchRecord.opponent || 0.01, background: identityColor("opponent") }} /></span>
          <span className="journal-rivalry-meta">{h2h.totalMatches} finished matches{h2h.totalMatches ? <> · {leader ? <b style={identityTextStyle(leader)}>{players[leader].displayName} {winRates[leader]}</b> : <b>50% each</b>}</> : null}</span>
          <span className="journal-rivalry-action">Open rivalry story <img src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" /></span>
        </button>


        <div className="journal-handnote">
          <span className="eyebrow">From the sidelines</span>
          <p>
            {note.length ? note.map((line, index) => <span key={index} className={index === 2 ? "journal-handnote-lean" : undefined}>{keepScoresTogether(line, names)}</span>) : <span>No finished chapters yet. The next result starts the rivalry story.</span>}
          </p>
        </div>

        <section className="journal-ledger" aria-labelledby="journal-ledger-title">
          <header>
            <strong id="journal-ledger-title">Rivalry ledger</strong>
            <span>Tap for evidence</span>
          </header>
          <div className="journal-ledger-grid">
            <LedgerButton
              label="Set record"
              alanValue={stats.setRecord.alan}
              opponentValue={stats.setRecord.opponent}
              players={players}
              onOpen={() => setSheet({ kind: "setRecord" })}
            />
            <LedgerButton
              label="Deciders"
              alanValue={stats.deciderRecord.alan}
              opponentValue={stats.deciderRecord.opponent}
              players={players}
              onOpen={() => setSheet({ kind: "deciders" })}
            />
            <LedgerButton
              label="Set 1 → win"
              alanValue={conversionRate(conversion.converted.alan, conversion.firstSetWins.alan)}
              opponentValue={conversionRate(conversion.converted.opponent, conversion.firstSetWins.opponent)}
              note={conversion.sample ? `${conversion.converted.alan}/${conversion.firstSetWins.alan} · ${conversion.converted.opponent}/${conversion.firstSetWins.opponent}` : undefined}
              players={players}
              onOpen={() => setSheet({ kind: "conversion" })}
            />
            <button
              type="button"
              className="journal-ledger-cell journal-ledger-streak"
              onClick={() => setSheet({ kind: "streak" })}
              aria-label={`Current run: ${streakWinner ? `${players[streakWinner].displayName} ${stats.currentStreak.count}` : "none"}. Open streak history`}
            >
              <span>Current run</span>
              <strong style={streakWinner ? identityTextStyle(streakWinner) : undefined}>{stats.currentStreak.count || "—"}</strong>
              <small>{streakWinner ? players[streakWinner].displayName : "No run"}</small>
            </button>
          </div>
        </section>

        </div>
        <div className="journal-recent">
        <h2 className="journal-section-title">Latest chapter</h2>
        {latest ? (
          <ExpandedChapter match={latest} number={latest.seq} players={players} onOpen={() => setSelectedMatch(latest)} />
        ) : null}

        <section className="journal-lens-strip" aria-label="Explore rivalry analysis">
          <button type="button" onClick={() => setSheet({ kind: "form" })}>
            <img src="./assets/icons/chart-line.svg" alt="" />
            <strong>Form</strong><span>Last 5</span>
            <small><b style={identityTextStyle("alan")}>{names.alan} {recent.alan}</b>—<b style={identityTextStyle("opponent")}>{recent.opponent} {names.opponent}</b></small>
          </button>
          <button type="button" onClick={() => setSheet({ kind: "surfaces" })}>
            <img src="./assets/icons/table-cells.svg" alt="" />
            <strong>Surfaces</strong><span>Tally</span>
            <small>{Object.entries(stats.surfaceSplit)
              .filter(([, value]) => value.played > 0)
              .sort(([, a], [, b]) => b.played - a.played)
              .slice(0, 3)
              .map(([surface, value]) => `${titleCase(surface)} ${value.played}`)
              .join(" · ") || "No finished matches"}</small>
          </button>
          <button type="button" onClick={() => setSheet({ kind: "timeline" })}>
            <img src="./assets/icons/clock.svg" alt="" />
            <strong>Timeline</strong><span>Span</span>
            <small>{firstDate && lastDate ? `${shortDate(firstDate)} — ${shortDate(lastDate)}` : `${cadence.datedCount} dated`}</small>
          </button>
        </section>

        <section className="journal-chapter-index" aria-label="Earlier chapters">
          {earlier.map((match) => (
            <ChapterRow key={match.id} match={match} number={match.seq} players={players} onOpen={() => setSelectedMatch(match)} />
          ))}
          {onShowMatches ? <button type="button" className="journal-view-all" onClick={onShowMatches}>View all {dataset.matches.length} matches <img src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" /></button> : null}
        </section>

        </div>
        <footer className="journal-coverage">
          <img src="./assets/icons/book-open.svg" alt="" />
          <p>
            <strong>Evidence behind the story</strong>
            <span>Dates {stats.coverage.datedMatches}/{stats.coverage.finishedMatches} · Set scores {stats.coverage.detailedScoreMatches}/{stats.coverage.finishedMatches} · Weather {stats.coverage.weatherMatches}/{stats.coverage.finishedMatches}</span>
          </p>
        </footer>
      </section>

      {selectedMatch ? (
        <MatchDetail
          match={selectedMatch}
          players={players}
          matches={dataset.matches}
          onClose={() => setSelectedMatch(null)}
          onUpdate={onUpdateMatch ? () => { const target = selectedMatch; setSelectedMatch(null); onUpdateMatch(target); } : undefined}
          onSelectMatch={setSelectedMatch}
        />
      ) : null}

      {sheet ? (
        <OverviewSheets
          key={sheet.kind === "surface" ? `surface-${sheet.surface}` : sheet.kind}
          sheet={sheet}
          dataset={dataset}
          stats={stats}
          h2hStats={h2h}
          regularMatches={regular}
          onChange={setSheet}
          onSelectMatch={(match) => {
            setSheet(null);
            setSelectedMatch(match);
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </main>
  );
}

// The year-end finals: crowned apart from the regular-season record. Coloured by
// the champion's identity once decided; split Alan/Andy while still in progress.
function FinalsCard({ outcome, players, onOpen }: { outcome: FinalsOutcome; players: DeucelineDataset["rivalry"]["players"]; onOpen: () => void }) {
  const { match, champion, year } = outcome;
  const title = `${year ? `${year} ` : ""}Year-End Finals`;
  // The date sits on the card so a screenshot of the first screen shows when it was
  // played; the year already leads the kicker, so it is dropped from the date.
  const kicker = match.date ? `${title} · ${dayMonth(match.date)}` : title;
  const spoken = match.date ? `${title}, ${shortDate(match.date)}` : title;
  if (!champion) {
    const score = formatNeutralScoreline(match);
    return (
      <button type="button" className="journal-finals journal-finals-pending" onClick={onOpen} aria-label={`${spoken} in progress. ${players.alan.displayName} ${score.alan}, ${players.opponent.displayName} ${score.opponent}. Open details`}>
        <TrophyIcon />
        <span className="journal-finals-copy">
          <span className="journal-finals-kicker">{kicker}</span>
          <strong>Title on the line</strong>
          <small><span style={identityTextStyle("alan")}>{players.alan.displayName} {score.alan}</span> — <span style={identityTextStyle("opponent")}>{score.opponent} {players.opponent.displayName}</span>{score.setScores ? ` · ${score.setScores.join(", ")}` : ""}</small>
        </span>
        <img className="journal-expand" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
      </button>
    );
  }
  const score = formatWinnerScoreline(match);
  return (
    <button type="button" className="journal-finals" style={{ ["--champion" as string]: identityColor(champion) }} onClick={onOpen} aria-label={`${spoken}: ${players[champion].displayName} is champion, winning ${score.score}. Open details`}>
      <TrophyIcon />
      <span className="journal-finals-copy">
        <span className="journal-finals-kicker">{kicker}</span>
        <strong><span style={identityTextStyle(champion)}>{players[champion].displayName}</span> · Champion</strong>
        <small>Won {score.score}{score.setScores ? ` · ${score.setScores.join(", ")}` : ""}</small>
      </span>
      <img className="journal-expand" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
    </button>
  );
}

type LedgerButtonProps = {
  label: string;
  alanValue: number | string;
  opponentValue: number | string;
  // Optional evidence line under the values (e.g. the conversion sample).
  note?: string;
  players: DeucelineDataset["rivalry"]["players"];
  onOpen: () => void;
};

function LedgerButton({ label, alanValue, opponentValue, note, players, onOpen }: LedgerButtonProps) {
  return (
    <button
      type="button"
      className="journal-ledger-cell"
      onClick={onOpen}
      aria-label={`${label}: ${players.alan.displayName} ${alanValue}, ${players.opponent.displayName} ${opponentValue}. Open evidence`}
    >
      <span>{label}</span>
      <strong>
        <b style={identityTextStyle("alan")}>{alanValue}</b>
        <i>—</i>
        <b style={identityTextStyle("opponent")}>{opponentValue}</b>
      </strong>
      {note ? <small>{note}</small> : null}
    </button>
  );
}

function ExpandedChapter({ match, number, players, onOpen }: ChapterProps) {
  if (isUnfinished(match)) {
    const score = formatNeutralScoreline(match);
    const splitStripe = `linear-gradient(180deg, ${identityColor("alan")} 0 50%, ${identityColor("opponent")} 50% 100%)`;
    return (
      <button type="button" className="journal-expanded-chapter journal-expanded-unfinished" onClick={onOpen} aria-label={`Latest match in progress. ${players.alan.displayName} ${score.alan}, ${players.opponent.displayName} ${score.opponent}. Open details`}>
        <span className="journal-chapter-stripe" style={{ background: splitStripe }} />
        <span className="journal-chapter-copy">
          <span className="journal-chapter-eyebrow">Chapter {number} · {isFinals(match) ? "Finals in progress" : "In progress"}</span>
          <span className="journal-chapter-date">{match.date ? shortDate(match.date) : `Match ${match.seq}`} · {match.location ?? "Location unknown"}</span>
          <strong><span style={identityTextStyle("alan")}>{players.alan.displayName} {score.alan}</span>—<span style={identityTextStyle("opponent")}>{score.opponent} {players.opponent.displayName}</span></strong>
          <span className="journal-set-scores">{score.setScores?.join(", ") ?? `${score.alan}—${score.opponent} so far`}</span>
          <em>Awaiting the final result.</em>
        </span>
        <SurfaceBadge surface={match.surface} />
        <img className="journal-collapse" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
      </button>
    );
  }
  const score = formatWinnerScoreline(match);
  const winner = players[score.winner];
  return (
    <button type="button" className="journal-expanded-chapter" onClick={onOpen} aria-label={`Latest chapter. ${winner.displayName} won ${score.score}. Open details`}>
      <span className="journal-chapter-stripe" style={{ background: identityColor(score.winner) }} />
      <span className="journal-chapter-copy">
        <span className="journal-chapter-eyebrow">{isFinals(match) ? <TrophyIcon className="finals-trophy-mark" champion={score.winner} /> : null}Chapter {number}{isFinals(match) ? " · Year-End Finals" : ""}</span>
        <span className="journal-chapter-date">{match.date ? shortDate(match.date) : `Match ${match.seq}`} · {match.location ?? "Location unknown"}</span>
        <strong><span className="identity-mark" style={{ background: identityColor(score.winner) }} /><span style={identityTextStyle(score.winner)}>{winner.displayName}</span> won <span style={identityTextStyle(score.winner)}>{score.score}</span></strong>
        <span className="journal-set-scores">{score.setScores?.join(", ") ?? `${score.score} final`}</span>
        <em>Read this chapter</em>
      </span>
      <SurfaceBadge surface={match.surface} />
      <img className="journal-collapse" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
    </button>
  );
}

function ChapterRow({ match, number, players, onOpen }: ChapterProps) {
  if (isUnfinished(match)) {
    const score = formatNeutralScoreline(match);
    const splitStripe = `linear-gradient(180deg, ${identityColor("alan")} 0 50%, ${identityColor("opponent")} 50% 100%)`;
    return (
      <button type="button" className="journal-chapter-row journal-chapter-row-unfinished" onClick={onOpen} aria-label={`Match in progress. ${players.alan.displayName} ${score.alan}, ${players.opponent.displayName} ${score.opponent}. Open match detail`}>
        <span className="journal-chapter-stripe" style={{ background: splitStripe }} />
        <span className="journal-chapter-number journal-chapter-number-neutral">{number}</span>
        <span className="journal-row-copy"><small>{match.date ? shortDate(match.date) : `Match ${match.seq} · date unknown`}{match.location ? ` · ${match.location}` : ""}</small><strong>In progress · {score.alan}—{score.opponent}</strong></span>
        <SurfaceBadge surface={match.surface} />
        <img className="journal-expand" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
      </button>
    );
  }
  const score = formatWinnerScoreline(match);
  const winner = players[score.winner];
  return (
    <button type="button" className="journal-chapter-row" onClick={onOpen} aria-label={`${winner.displayName} won ${score.score}. Open match detail`}>
      <span className="journal-chapter-stripe" style={{ background: identityColor(score.winner) }} />
      <span className="journal-chapter-number" style={{ background: identityColor(score.winner) }}>{number}</span>
      <span className="journal-row-copy"><small>{match.date ? shortDate(match.date) : `Match ${match.seq} · date unknown`}{match.location ? ` · ${match.location}` : ""}</small><strong><span className="identity-mark" style={{ background: identityColor(score.winner) }} /><span style={identityTextStyle(score.winner)}>{winner.displayName}</span> won <span style={identityTextStyle(score.winner)}>{score.score}</span>{isFinals(match) ? <TrophyIcon className="finals-trophy-mark" champion={score.winner} /> : null}</strong></span>
      <SurfaceBadge surface={match.surface} />
      <img className="journal-expand" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
    </button>
  );
}

type ChapterProps = {
  match: Match;
  number: number;
  players: DeucelineDataset["rivalry"]["players"];
  onOpen: () => void;
};

function dayMonth(value: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(new Date(`${value}T12:00:00`));
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// Scores like "8–6" or "10–8" must not break at the dash across handnote lines.
function keepScoresTogether(line: string, names: Record<PlayerKey, string>): ReactNode[] {
  // Match literal names without assuming a score in prose is Alan-first.
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tokens = new RegExp(`(\\d+–\\d+|${escape(names.alan)}|${escape(names.opponent)})`, "g");
  return line.split(tokens).map((part, index) => {
    if (part === names.alan || part === names.opponent) {
      return <span key={index} style={identityTextStyle(part === names.alan ? "alan" : "opponent")}>{part}</span>;
    }
    return /^\d+–\d+$/.test(part) ? <span key={index} className="nowrap">{part}</span> : part;
  });
}

// "—" when the player has never won a first set, rather than a misleading 0%.
function conversionRate(converted: number, firstSetWins: number): string {
  return firstSetWins ? `${Math.round((converted / firstSetWins) * 100)}%` : "—";
}

function formatPercentagePair(alan: number, opponent: number): Record<PlayerKey, string> {
  const total = alan + opponent;
  if (!total) return { alan: "0%", opponent: "0%" };
  const alanPercentage = Math.round((alan / total) * 100);
  return { alan: `${alanPercentage}%`, opponent: `${100 - alanPercentage}%` };
}
