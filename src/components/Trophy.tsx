import { CSSProperties } from "react";
import { identityColor } from "./identityStyle";
import { PlayerKey } from "../domain/schema";

// The year-end finals mark. Coloured by the champion's identity through
// `--champion`; muted while the finals has no champion yet.
export function TrophyIcon({ className = "journal-finals-trophy", champion }: { className?: string; champion?: PlayerKey | null }) {
  const style = champion ? ({ ["--champion" as string]: identityColor(champion) } as CSSProperties) : undefined;
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.5M17 6h2.5a2.5 2.5 0 0 1-2.6 3.5" />
      <path d="M12 14v3.5M8.5 20.5h7M9.5 20.5l.5-3h4l.5 3" />
    </svg>
  );
}

// "Finals" pill with a small trophy in the champion's colour.
export function FinalsPill({ champion }: { champion: PlayerKey | null }) {
  return (
    <span className="status-pill finals-pill">
      <TrophyIcon className="finals-trophy-mark" champion={champion} />
      Finals
    </span>
  );
}
