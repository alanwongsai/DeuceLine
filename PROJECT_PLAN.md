# PROJECT_PLAN.md

Implementation plan for Deuceline.

## Phase 0: Project Scaffold

- Inspect repo.
- Create Vite + React + TypeScript project.
- Add baseline scripts.
- Add PWA-ready files.

Status: complete.

## Phase 1: Data Foundation

- Add TypeScript schema.
- Add sample JSON dataset.
- Add dataset loader.
- Add validation.
- Add derived stats functions.

Status: complete.

## Phase 2: Overview UI

- Add large head-to-head score.
- Add match record.
- Add recent form.
- Add stat cards.
- Add surface split.

Status: complete for scaffold.

## Phase 3: Matches UI

- Add match cards.
- Sort newest first.
- Add surface badges.
- Show set scores clearly.

Status: complete for scaffold.

## Phase 4: Add/Edit Design

- Add center plus button.
- Add placeholder modal.
- Define future persistent edit workflow.
- Avoid pretending browser edits are canonical in v1.

Status: complete — the placeholder became the real `AddMatchSheet` form in v0.6.1
(see MAINTENANCE_LOG.md and ENGINE.md, Data Update Flow). Browser edits are still
never canonical: the form hands off to the GitHub editor for the commit.

## Phase 5: Data Update Workflow

- Document manual JSON update.
- Add validation command if practical.
- Consider future script for adding matches safely.

Status: superseded by the add-match form, now upgraded to **one-tap publish** (shipped).
The review screen POSTs the new match to a Cloudflare Pages Function
(`functions/api/add-match.ts`) that commits it, guarded by a password + append-only + a
repo-scoped fine-grained PAT (see ENGINE.md, Data Update Flow). The GitHub-editor
copy/paste flow remains as an automatic fallback. Moving hosting to Cloudflare Pages and
setting the two secrets (`GITHUB_TOKEN`, `ADD_MATCH_PASSWORD`) are one-time owner steps;
until then the app falls back to the editor. See MAINTENANCE_LOG.md.

## Phase 6: PWA And GitHub Pages Polish

- Add manifest.
- Add icon placeholder.
- Add responsive mobile layout.
- Add GitHub Pages deployment notes.

Status: initial scaffold complete.

## Post-Scaffold Progress

- Schema v2: matches carry a `fidelity` ("sets" | "matchScore") and a `seq`; `date` is optional.
- Real data loaded: 7 Bishop matches (Alan vs Andy).
- Domain layer covered by Vitest tests (`npm test`).
- Add-match modal has Escape / focus / scroll handling (still a placeholder for real editing).
- GitHub Pages deploy workflow existed for the scaffold; after the Cloudflare Pages move it is archived under `.github/retired-workflows/`.

## Phase 7: V-next Visual Refresh

Shift the app from win/loss coloring to player-identity coloring, plus richer presentation.

- Identity colors in schema (`Player.color` + `Player.abbr`); Alan terracotta, Andy grass. — done
- Recent form shows the winner's abbr in their color (no more W/L). — done
- Match-history cards stripe by the winner's identity color. — done
- Surface split bars/legend use identity colors. — done
- Replace the low-signal "Deciders" card with "Win rate". — done
- Multi-size PWA icon (favicon / apple-touch / 192 / 512 / maskable). — done
- Tennis-court-style hero score background (`CourtBackdrop`). — done
- Tap-to-open match detail (per-set, tiebreaks, H2H impact via `deriveMatchContext`). — done

Status: complete. Icons are PNGs rasterised from `public/assets/icon*.svg` (regenerate with
qlmanage if the art changes). Match entry/save deliberately deferred (still a placeholder).

## Phase 8: Wimbledon Skin + Skin Interface

Reskin the app to a Wimbledon palette and lay the interface for future Grand Slam skins.

- Skin token layer (`src/styles/skins.css`); chrome colour selected by `data-skin` on
  `<html>`, consumed by `global.css`. — done
- Wimbledon skin (default): cream / ivy-green / gold accent. — done
- Player identity colours → Alan purple `#57298a`, Andy grass green `#1e7a45` (in the
  dataset, not the skin). — done
- Hero rebuilt as a full split court; readability-tuned scores. — done
- Liquid-glass app icon; PNGs re-rasterised from `public/assets/icon*.svg`. — done

Status: complete. The runtime four-skin/day-evening extension is owned by the visual migration below.

Deferred / parked from this phase:
## Phase 9: Unfinished matches + one-tap update

Support recording a match that was suspended before a winner was decided, and completing it
later — the first workflow that edits an existing match rather than only appending.

- Raw `status: "unfinished"` on a match (absent = finished); validation allows a tied score
  only while unfinished. — done
- Unfinished matches excluded from every derived stat until completed; shown in the Matches
  list with a split identity stripe + "In progress" tag. — done
- Add-match form gains a **Result: Finished / Unfinished** toggle. — done
- **Update result** on an unfinished match reopens the form pre-filled and publishes via a
  new `POST /api/update-match` Function, which replaces the match by id **only while it is
  still unfinished** (decided history stays immutable). — done
- Write endpoints return the full updated dataset so the app refreshes immediately; GitHub
  `409` conflicts surface a reload prompt. — done

Status: complete. Boundary that stays parked: the update endpoint intentionally cannot edit a
*finished* match (no general match-editing / deletion in v1) — a mis-entered finished match is
still corrected via the GitHub-editor hand-off or a manual commit.

## Phase 10: Time & weather dimensions

Add analytical depth from time and weather without overbuilding into coaching analytics —
still deriving from raw match input, only one small new stored field.

- **Rivalry timeline** on Overview (v0.9.1): cumulative lead curve (indexed by `seq` so it
  reads correctly when early matches lack a date) and match cadence (days since last, last
  30/90 days — dated finished matches only). Recent form carries the last-five balance
  directly, avoiding a duplicate sparkline. Pure derivation, no new stored data. — done
- **Weather capture** (v0.9.2): optional raw `conditions` tags + `tempC` per match, entered
  manually (no weather API). Shown in the add-match form, review, and match detail. — done

Deferred / parked from this phase:
- **"By weather" analytical breakdown** (win rate / record per condition tag, like the
  surface split). Intentionally deferred until at least five finished matches carry
  `conditions`, with at least two finished matches in every displayed comparison group.
  Until then the overlapping-tag view is too sparse to be trustworthy.
- **Backfilling dates on the six undated early matches** stays optional; the timeline/cadence
  tolerate missing dates by design (undated finished matches are counted but off the time axis).

## Phase 11: Matchday Journal + deeper evidence

Turn the accepted Championships skin into a richer private rivalry archive while preserving
the single-rivalry data and publishing architecture.

- Matchday Journal Overview/Matches/detail/add visual system. — done
- Overview is the current-state and insight surface (H2H, actionable ledger, latest + two recent
  chapters, data coverage); Matches is the complete filterable archive, including unfinished
  rows and explicit full-score vs summary fidelity. — done
- The original physical-journal material shipped here; the CSS material replacement is
  owned by the visual migration below.
- Evidence-aware stat sheets with interactive match-order charts. — done
- Derived game totals, scoreline distribution, longest runs, maximum leads and surface form. — done
- Reduced-motion-safe sheet exits, count-up and timeline motion. — done
- Surface filtering and package-injected visible version. — done

Status: complete; see MAINTENANCE_LOG.md for the shipped version. No data-schema field, route,
dependency or write-path change.

Deferred / parked from this phase:
- **Per-surface lead curves**: current per-surface samples top out at four matches, too sparse
  for another line chart. Revisit only when a surface has enough match-order shape to read.
- **Matches-page stat strip**: Overview remains the single summary surface; Matches stays a
  filterable archive so the same metrics do not drift across two owners.

## Phase 12: WeChat mini program client (dual track)

Add a WeChat mini program as a second client next to the web PWA, in this repo, without
changing the web path. The port itself is done by Tencent WorkBuddy on CloudBase, following
[MINIPROGRAM.md](MINIPROGRAM.md).

Settled with Alan (2026-09-24):
- The GitHub repo JSON stays the single source of truth; no CloudBase database.
- Mini program writes use the same shared password as the web.
- Distribution is 体验版 (trial version) only for now.
- Visual fidelity: keep the design essence, not a 1:1 copy.
- Same repo, maintained in parallel (`miniprogram/`, `cloudfunctions/`, `project.config.json`).

- Shared publish core extracted from the Cloudflare Functions; `npm run build:core` bundles
  the domain + publish core + skin tokens for the mini program; port brief written. — done
- Port phase 0 — repo layout (`project.config.json`, `miniprogram/`, `cloudfunctions/`), the
  shared journal-header component, the Overview/Matches shells, the three cloud-function
  adapters, and `build:core` emitting the version bundle. — done (v0.11.6; see
  MAINTENANCE_LOG.md). Still owner-only: the mini program AppID, the CloudBase environment, the
  two cloud-function environment variables (`GITHUB_TOKEN`, `ADD_MATCH_PASSWORD`), and Andy
  added as an experience member.
- Port phase 1 — deploy `getDataset` (this also tests CloudBase → `api.github.com`
  reachability, the one real risk; if it is slow or blocked, stop and bring it back to Alan
  rather than switching the source of truth) and check the H2H against the web. — next
- Port phases 2–5 — Overview/Matches with the journal design, detail + evidence sheets,
  add/update through `addMatch`/`updateMatch`, then 体验版 upload. — pending

Deferred / parked from this phase:
- **Public release** (小程序备案, service category, review) — only once the 体验版 pipeline has
  proven itself.
- **CloudBase database as the source of truth** — only if CloudBase cannot reach GitHub
  reliably; it would reverse the repo-JSON decision and needs Alan's call.
- **WeChat OPENID allowlist** instead of the shared password for the mini program.
- Full mini client and 体验版 release remain a separate port stage; this visual migration
  synchronizes the existing skeleton only.

## Visual migration — staged delivery

Retain existing React/domain/publishing behavior while replacing physical journal materials
with the selected CSS glass study. No match-data changes or live test matches.

1. Material tokens, four skins + day/evening, Overview, Matches and navigation — implemented;
   stage validation and commit are recorded in MAINTENANCE_LOG.md.
2. All evidence sheets, charts, detail and complete add/update/review/publish/fallback — implemented;
   acceptance evidence is in design-qa.md.
3. PWA/cache, legacy resource cleanup, build:core and existing mini skeleton sync — implemented;
   complete web acceptance and native-tool limitations are recorded in design-qa.md.
4. Remote synchronization, Git → Cloudflare Pages deployment and live readback — complete;
   deployment evidence is recorded in MAINTENANCE_LOG.md and design-qa.md.

Full WeChat client behavior and 体验版 upload remain Phase 12, outside this migration.

## Phase 13: Year-End Finals + seasons

Settled with Alan (2026-11-27): the year-end finals stands apart from the regular season, and
a new season starts after each finals so next year's record begins at 0–0 while past seasons
stay reviewable.

- Raw `stage: "finals"` on a match (schema, validation, publish core, add/update form
  "Occasion" switch); finals excluded from the regular-season H2H; Overview finals card;
  "Finals" labels in Matches, detail and review. — done (v0.15.0)
- After the 2026 finals: the sidelines note and finals detail tell the finals story; every
  analysis (ledger, form, surfaces, timeline, lean) includes the finals, while the H2H stays
  regular-season; trophy marks the finals in lists and sheets. — done (v0.15.1, v0.15.2)
- The 2026 season may still get extra matches after the finals; the season split must not
  assume a finals is a hard end. Season split deferred to mid-December 2026.
- Seasons derived from finals boundaries (no stored season field — the six undated early
  matches belong by `seq`): season switcher on Overview (current season by default, with
  past seasons and All-time), season grouping/filter on Matches, and a new-season empty
  state that links back to the last season and all-time. — next
- Champion splash: a full-screen champion banner after a finals is decided, shown once per
  device per season (dismissal kept in `localStorage` as a UI preference, never data) and
  re-openable from the finals card. Ships with a CSS fallback poster; the illustrated
  "champion roar" artwork (one per possible champion) is added as static assets later. — next
- Mini program: picks up the domain (`regularMatches`, finals outcome) through `build:core`;
  its UI follows its own port phases.

## Future Phases

- General match editing / correction of finished matches (beyond completing an unfinished one).
  Revisit after the match-13 entry error: a 7:6 second set was stored as the first
  set's optional tiebreak points, then the finished match could not be corrected in
  the app. Candidate scope: edit an existing finished match while preserving its
  id/seq, show a clearly labeled per-set before/after review, reject tiebreak
  details that contradict the set winner, and keep corrections traceable through
  Git commits. This is a parked idea, not an implementation decision.
- Multi-rivalry support.
- Import/export as a non-canonical helper.
- Admin editor.
- Cloudflare Access (email-login) as a stronger auth upgrade over the shared publish
  password — parked; the shipped one-tap flow uses the password gate.
- Firebase or Supabase.
- Native iOS app.
