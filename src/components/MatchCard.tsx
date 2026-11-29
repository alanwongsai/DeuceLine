import { identityColor, identityTextStyle } from "./identityStyle";
import { formatNeutralScoreline, formatWinnerScoreline, isUnfinished } from "../domain/deriveStats";
import { Match, Player, PlayerKey } from "../domain/schema";
import { isFinals } from "../domain/seasons";
import { SurfaceBadge } from "./SurfaceBadge";
import { PlayerComparison } from "./PlayerComparison";
import { FinalsPill } from "./Trophy";

type MatchCardProps = {
  match: Match;
  players: Record<PlayerKey, Player>;
  onOpen: () => void;
};

export function MatchCard({ match, players, onOpen }: MatchCardProps) {
  if (isUnfinished(match)) {
    return <UnfinishedCard match={match} players={players} onOpen={onOpen} />;
  }

  const scoreline = formatWinnerScoreline(match);
  const winner = players[scoreline.winner];

  return (
    <button
      type="button"
      className={`match-card${isFinals(match) ? " match-card-finals" : ""}`}
      onClick={onOpen}
      aria-label={`${match.date ? formatDate(match.date) : `Match ${match.seq}, date unknown`}. ${winner.displayName} won ${scoreline.score}${isFinals(match) ? " in the Year-End Finals" : ""} on ${match.surface}, ${match.location ?? "location unknown"}. ${match.fidelity === "sets" ? "Full set scores" : "Score summary"}. Open match detail`}
    >
      <div className="match-card-stripe" aria-hidden="true" style={{ background: identityColor(scoreline.winner) }} />
      <div className="match-card-body">
        <div className="match-card-top">
          {match.date ? (
            <time dateTime={match.date}>{formatDate(match.date)}</time>
          ) : (
            <span className="match-seq">Match {match.seq} · Date unknown</span>
          )}
          {isFinals(match) ? <FinalsPill champion={scoreline.winner} /> : null}
          <SurfaceBadge surface={match.surface} />
        </div>
        <h2>
          <span style={identityTextStyle(scoreline.winner)}>{winner.displayName}</span> won <span style={identityTextStyle(scoreline.winner)}>{scoreline.score}</span>
        </h2>
        {scoreline.setScores ? (
          <p className="set-line">{scoreline.setScores.join("   ")}</p>
        ) : (
          <p className="set-line set-line-missing">{scoreline.score} final</p>
        )}
        <div className="match-card-footer">
          <p className="match-meta">{match.location ?? "Location unknown"}</p>
          <span className={`fidelity-label ${match.fidelity === "sets" ? "fidelity-detailed" : "fidelity-summary"}`}>
            {match.fidelity === "sets" ? "Full set scores" : "Score summary"}
          </span>
        </div>
        {match.notes ? <p className="match-notes">{match.notes}</p> : null}
      </div>
      <img className="match-card-chevron" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
    </button>
  );
}

// An unfinished match has no winner, so it can't be coloured by winner. The 6px
// edge stripe is too thin to split left/right legibly, so it splits top/bottom
// (Alan over Andy); the score itself reads Alan-left / Andy-right with each name
// in its own colour, and an "In progress" tag makes the no-winner state explicit.
function UnfinishedCard({ match, players, onOpen }: MatchCardProps) {
  const neutral = formatNeutralScoreline(match);
  const splitStripe = `linear-gradient(180deg, ${identityColor("alan")} 0 50%, ${identityColor("opponent")} 50% 100%)`;

  return (
    <button
      type="button"
      className="match-card match-card-unfinished"
      onClick={onOpen}
      aria-label={`${match.date ? formatDate(match.date) : `Match ${match.seq}, date unknown`}. ${isFinals(match) ? "Year-End Finals in progress" : "In progress"}, ${players.alan.displayName} ${neutral.alan}, ${players.opponent.displayName} ${neutral.opponent}, on ${match.surface}, ${match.location ?? "location unknown"}. ${match.fidelity === "sets" ? "Full set scores" : "Score summary"}. Open match detail`}
    >
      <div className="match-card-stripe" aria-hidden="true" style={{ background: splitStripe }} />
      <div className="match-card-body">
        <div className="match-card-top">
          {match.date ? (
            <time dateTime={match.date}>{formatDate(match.date)}</time>
          ) : (
            <span className="match-seq">Match {match.seq} · Date unknown</span>
          )}
          <span className="status-pill">In progress</span>
          {isFinals(match) ? <FinalsPill champion={null} /> : null}
          <SurfaceBadge surface={match.surface} />
        </div>
        <h2>
          <PlayerComparison alan={`${players.alan.displayName} ${neutral.alan}`} opponent={`${neutral.opponent} ${players.opponent.displayName}`} />
        </h2>
        {neutral.setScores ? (
          <p className="set-line">{neutral.setScores.join("   ")}</p>
        ) : (
          <p className="set-line set-line-missing">{neutral.alan}—{neutral.opponent} so far</p>
        )}
        <div className="match-card-footer">
          <p className="match-meta">{match.location ?? "Location unknown"}</p>
          <span className={`fidelity-label ${match.fidelity === "sets" ? "fidelity-detailed" : "fidelity-summary"}`}>
            {match.fidelity === "sets" ? "Full set scores" : "Score summary"}
          </span>
        </div>
        {match.notes ? <p className="match-notes">{match.notes}</p> : null}
      </div>
      <img className="match-card-chevron" src="./assets/icons/chevron-right.svg" alt="" aria-hidden="true" />
    </button>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}
