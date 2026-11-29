# ENGINE.md

Durable engineering manual for Deuceline.

## Architecture Principles

Deuceline v1 is static-first and reads from `public/data/deuceline-data.json`.

The app has three clear layers:

- Data loading: fetch the repo-hosted JSON dataset.
- Domain logic: validate and derive records from set scores.
- UI: render mobile-first Overview and Matches screens.

Do not mix domain calculations into React components when they can live in pure functions.

## Static Hosting Constraints

The read path has no app backend: everyone opening the published link fetches the same repo-hosted JSON, so browser-local writes are never the source of truth. The only server-side piece is a thin, stateless commit-proxy Function (see Data Update Flow) that writes back to that same JSON and stores nothing itself — the repo remains the single source of truth.

Use this v1 flow:

```text
Cloudflare Pages static site
  -> fetch public/data/deuceline-data.json
  -> validate dataset
  -> derive stats
  -> render UI
```

The loader asks the browser for a fresh dataset while online (`cache: "no-store"`);
the service worker remains network-first and keeps its same-version cached dataset as
the offline fallback. When a validator or dataset compatibility change ships, bump the
service-worker cache name in the same change. A failed validation is actionable in the
UI: the normal state explains that data could not be refreshed, provides **Reload data**,
and keeps raw technical validation details collapsed for diagnosis.

Visitor counts come from Cloudflare Web Analytics, enabled on the Pages project in the
dashboard (Metrics → Web Analytics). Cloudflare injects its cookieless beacon into the HTML
at the edge on each deployment, so there is no analytics code in the repo. The service
worker is compatible as-is: navigations are network-first (the injected HTML arrives), the
cross-origin beacon script is never cached (opaque response), and the beacon's POSTs bypass
the worker.

## Data Source Strategy

Canonical data file:

```text
public/data/deuceline-data.json
```

Optional schema:

```text
public/data/deuceline.schema.json
```

Store only raw match input. Each match records either per-set scores (`fidelity: "sets"`) or,
for partially-remembered matches, just the set tally (`fidelity: "matchScore"`). Do not store
derived values such as winner, set record, match record, current streak, decider record, or
surface split — derive them from the recorded score.

## Data Update Flow (add-match form)

The center add button opens `AddMatchSheet`, a standardized form. Its first layer is
date, surface, result and a set tally; per-set scores are an explicit **Add set scores**
expansion and location/weather/temperature/notes live under **Add details**. This changes
entry ergonomics only — both fidelity levels and all optional raw fields remain exactly
the same. The domain flow is unchanged; only the final hand-off changed — the app now
publishes in one tap through a Cloudflare Pages Function, and still never holds a GitHub
token itself:

```text
form input
  -> appendMatch (src/domain/addMatch.ts: next seq, free id, omit empty optionals)
  -> validateDataset (same validator the loader uses — bad data cannot pass)
  -> review step (winner scoreline + new H2H, so a mis-entry is caught by eye)
  -> POST { match } to /api/add-match (functions/api/add-match.ts)
       -> the Function re-reads the dataset, re-runs appendMatch + validateDataset,
          and commits — pushing to main, which redeploys the site.
```

The write Function (`functions/api/add-match.ts`) is guarded three ways, so a visitor with
only the public link can't write or delete:

- **Password gate** — the caller must send the shared password (a Cloudflare secret,
  `ADD_MATCH_PASSWORD`); the app stores it on-device only, never in the bundle. Every
  Cloudflare Function runs it through `guardPublishKey` (`_cloudflare.ts`): ten wrong
  passwords from one IP (IPv6: one /64) lock it out (`429`, even with the right password) until an
  hour passes without another wrong try. The count lives in Workers KV (`RATE_LIMIT`,
  bound in `wrangler.toml`), so it covers `pages.dev` as well as the custom domain; KV is
  eventually consistent, so the cap is approximate. Without the binding it fails open to
  the plain check. The mini program's cloud functions are not limited (testers only).
- **Append-only** — the client sends only a new match; the Function re-appends server-side,
  so the endpoint can add one match but never delete or rewrite existing ones.
- **Least privilege** — the token (`GITHUB_TOKEN`) is a fine-grained PAT scoped to this repo,
  Contents-only; every write is a commit, so any bad write is git-revertible.

**Spectator gate (courtesy, not security).** On a device with no stored publish password,
both the add button and **Update result** first show `SpectatorGate` — a Hawk-Eye replay
calling the challenge OUT ("No no, only meltcado can add this.") — instead of a form a
visitor could never publish. Its "I'm meltcado" link checks the password against
`functions/api/check-key.ts` (`POST /api/check-key`, the same `checkPublishKey` gate and
nothing else); a confirmed key is stored and the form opens. If the check itself can't run
(offline, Function missing), the form opens anyway and the key is checked on submit as
before. The write endpoints keep checking the password on every call, so the gate changes
what a visitor sees, never what they can do. Its colours are skin tokens, so it follows
every theme and day/evening mode.

A second Function, `functions/api/update-match.ts` (`POST /api/update-match`), completes or
edits an **unfinished** match. It shares the password gate, least-privilege token, and GitHub
plumbing (the shared core — see Shared publish core below). Its append-only equivalent is a strict precondition:

- The **sole** precondition is that the *currently stored* match at `id` has
  `status: "unfinished"`. The submitted match may stay unfinished or become finished (drops
  `status`). Once finished, a later call for the same `id` is rejected — the stored match is
  no longer unfinished. So only a currently-unfinished match is mutable; all decided history
  (original or just-completed) is immutable through this endpoint. `replaceMatch`
  (`src/domain/addMatch.ts`) preserves the match's `id` and `seq`.

Both endpoints return the full updated dataset on success, so the app refreshes in memory
immediately instead of waiting for the redeploy. A concurrent-write conflict (GitHub `409`,
stale `sha`) is surfaced as a "reload and try again" message rather than swallowed.

The Function runs on Cloudflare Pages (`wrangler.toml`; secrets set in the Cloudflare
dashboard, or `.dev.vars` for `wrangler pages dev`). If a local/dev host does not provide the
Function, the app falls back to the original hand-off: `serializeDataset` to the clipboard +
open `DATASET_EDIT_URL` (`src/data/datasetSource.ts`) — paste over the file, commit, and let
Cloudflare Pages redeploy from `main`.

### Shared publish core (web + mini program)

The write gate and rules are host-agnostic so a second client can use them without copying:

- `functions/api/_publish.ts` — `checkPublishKey` (configured? right password? constant-time),
  `handleAddMatch`, `handleUpdateMatch`, `handleGetDataset`. Each takes a `DatasetStore` and the
  parsed body and returns `{ status, body }`; statuses and messages are the contract both
  clients rely on. Covered by `functions/api/_publish.test.ts` with an in-memory store.
- `functions/api/_github.ts` — `createGitHubStore(token)`, the canonical `DatasetStore` (GitHub
  Contents API read + commit; the blob sha is the optimistic-concurrency `version`, stale → 409).
  Web-standard globals only, so it runs on Cloudflare and on Node 18+.
- `functions/api/_cloudflare.ts` — Cloudflare-only glue (`Env`, `respond`). `add-match.ts` and
  `update-match.ts` are thin adapters: gate on the `x-deuceline-key` header, parse JSON, call
  the core, map the result to a `Response`.

`npm run build:core` (`scripts/build-core.mjs`) bundles `src/domain/index.ts` and
`functions/api/_mp-publisher.ts` into CommonJS for the WeChat mini program and its CloudBase
cloud functions, plus the default skin tokens as WXSS. The mini program's own read path is a
`getDataset` cloud function over the same store, so it never fetches a web domain. Layout,
cloud-function adapters and the sync rule are owned by [MINIPROGRAM.md](MINIPROGRAM.md).

The previous GitHub Pages deployment workflow is intentionally retired: the historical YAML is
kept at `.github/retired-workflows/deploy-pages.yml`, outside `.github/workflows/`, so GitHub
Actions will not auto-run it on pushes. Cloudflare Pages is the only active deploy target.

Empty numeric fields map to `NaN` (never `0` — `Number("")` is `0`), so a half-filled
set is rejected loudly by the validator instead of silently scoring a bagel.

## Domain Model Rules

Supported surfaces:

- hard
- clay
- grass
- astro

Supported players:

- alan
- opponent

Each player is identity config in the dataset: `displayName`, `color` (a `#rrggbb` hex), and a
short `abbr` (1–3 chars). These are not derived. Dataset colours are the default identity
palette; web themes resolve display overrides without altering those inputs (see Skin /
Theme Layer below). `abbr` exists because both names start with "A" (Al / An).

Per-set scores are the deepest score level in v1. Matches that predate detailed records may
store only a set tally via `fidelity: "matchScore"`.

**Match format (Laver Cup rules, adopted 2026-09).** Best of three. Sets 1 and 2 are normal
sets (first to 6; 5-5 goes to 7-5; 6-6 goes to a 7-point tiebreak). At one set all the decider
is a **match tiebreak** — first to 10 points, win by 2 (11-9, 12-10, …) — stored as raw
`matchTiebreak: { alan, opponent }` points on a `fidelity: "sets"` match, **beside** `sets`,
never inside it. It counts as the deciding set in the match score (2—1) and in deciders, but
the **set record counts full sets only** (overall and per surface): a super tiebreak is ten
points, not a set's worth of games, so it is tallied separately in
`deriveScorelineDistribution` (record, points, closest). It never enters game-level stats
(`matchGamesTally`, biggest set margin), because points are not games. Every finished match
has a derived **shape** (`deriveMatchShape`): straight sets, super tiebreak, full third set
(older format), or an unrecorded decider (a 2—1 tally-only match — never guessed). It displays as `[10-8]` after the sets. Earlier matches with a
full third set stay valid unchanged, and the add form keeps a "Third set" option at one set
all. A match suspended at one set all stores two sets + `status: "unfinished"`; "Update
result" then adds the match tiebreak. A tally-only (`matchScore`) match cannot say how its
decider was played. Do not track point-by-point data, winners,
unforced errors, serve stats, or training data.

A match may also carry optional **weather** as raw input: `conditions` (a set of felt-condition
tags from `WEATHER_TAGS` in `schema.ts` — `sunny`/`cloudy`/`windy`/`hot`, overlapping allowed)
and `tempC` (a rough temperature in °C). Both are absent by default (early matches have neither),
recorded manually — no weather API. Display labels live in `src/components/weather.tsx`; extend
the vocabulary by adding a tag in `schema.ts` and its label there. These are captured and shown
(add-match form, review, match detail) but not yet sliced analytically — a "By weather" breakdown
is a deferred follow-up (see [PROJECT_PLAN.md](PROJECT_PLAN.md)), meaningful once matches carry it.

A match may also carry `status: "unfinished"` (raw input, orthogonal to `fidelity`): a match
suspended before a winner was decided. Absent means finished. An unfinished match has **no
winner** and counts toward nothing derived — it is excluded from match record, set record,
streaks, deciders, H2H and surface splits until it is completed. `deriveMatchResult` returns
`winner: null` for it; `deriveMatchContext` refuses one (there is no rivalry impact yet). It
still appears in the Matches list. Completing it = editing the same match to drop `status`
(see Data Update Flow).

A match may also carry `stage: "finals"` (raw input, orthogonal to `fidelity` and `status`):
the **year-end finals**. It stands apart from the regular-season **head-to-head** only: the
H2H score and win rate, the rivalry-story sheet and its lead chart, the lean's head-to-head
factor, the sidelines note's story/standing, and a regular match's "Rivalry impact" (match
context) derive from `regularMatches(matches)` in `src/domain/seasons.ts`. Every analysis —
set/decider record, set 1 → win, streaks, form, surface splits, timeline, cadence, coverage,
and the lean's other factors — reads the full list, finals included; the UI marks the finals
with a trophy (`src/components/Trophy.tsx`) in the champion's identity colour.
The finals is read on its own through `deriveLatestFinals` / `deriveFinalsOutcome`: the
champion is its derived winner (null while unfinished) and the season label is its date's
year. No champion or season is ever stored. The Overview shows a finals card beside the
regular-season H2H; the Matches archive and match detail label it "Finals". Seasons are meant
to be bounded by finals (a season = the matches after one finals up to and including the
next); the season switcher is a planned follow-up (see [PROJECT_PLAN.md](PROJECT_PLAN.md)).

## Dataset Validation Strategy

`src/domain/validateDataset.ts` checks:

- supported schema version (2)
- rivalry and players (each player needs `displayName`, a hex `color`, and an `abbr`)
- unique match IDs
- unique, positive `seq` ordering
- optional `date`, but a real `YYYY-MM-DD` when present
- optional weather: `conditions` must be an array of known, non-duplicate `WEATHER_TAGS`;
  `tempC` must be a number in −30…55
- supported surfaces
- a valid `fidelity` ("sets" or "matchScore")
- an optional `status`, which must be exactly `"unfinished"` when present
- an optional `stage`, which must be exactly `"finals"` when present
- for "sets": non-empty, non-negative set scores, no tied set; no tied match score **unless
  the match is unfinished** (a suspended match may be level, e.g. 1–1)
- for "sets", tennis scoring (since v0.12.0): every set is 6-0…6-4, 7-5 or 7-6, except the
  last set of an unfinished match, which may be in progress (e.g. 5-3, 6-5); no set after a
  player has won two; set `tiebreak` points only on a 7-6 set, first to 7 and won by 2
  (exactly 2 apart past 7), won by the set's winner
- optional `matchTiebreak` (sets fidelity only): only after exactly two split sets, never on
  an unfinished match, first to 10 and won by 2 (exactly 2 apart past 10)
- for "matchScore": non-negative integers, at least one set recorded; not tied **unless the
  match is unfinished**

Validation is pragmatic. Historical tennis data may be imperfect, but obviously broken data should fail loudly.

## UI Principles

- Mobile-first for iPhone-style 20:9 screens.
- Overview is the default screen.
- Bottom navigation uses Overview / center Add / Matches.
- The three entries have one job each: **Overview** answers “what is this rivalry's state
  now?”, **Add** records or completes one raw match, and **Matches** answers “what happened?”
  with the complete archive. Overview renders the newest raw match plus two compact recent
  matches; Matches renders every raw match, including unfinished ones. Derived figures on both
  routes still use finished matches only.
- The large head-to-head score anchors a serif **Matchday Journal** with a shared CSS
  material, a derived sidelines note, an actionable ledger, latest/recent chapters and
  an evidence footer. Overview keeps that DOM order on phones; wider screens group the
  rivalry/ledger on the left and chapters/exploration on the right. Matches is a ruled
  archive. Physical book plates, paper textures, ribbons and stamps are retired.
- Results, records and charts share theme-aware player identity colours. Names and fixed
  Alan-left / Andy-right comparisons retain their identity in every theme and mode. Surface
  badges are explicitly labelled, with a subtle court tint separate from player records.
- Match scorelines read from the winner's perspective (`formatWinnerScoreline`); detail
  tables and head-to-head impact keep Alan-left / Andy-right with names attached.
- The Matches archive optimises for scanning and comparison rather than repeating Overview:
  surface filters remain, date/surface/location/status are always explicit, and every row labels
  whether it has full set scores or only a set-tally summary before opening shared match detail.
- Overview carries a **Rivalry timeline** lens and interactive sheet: a cumulative lead
  curve plus date-backed cadence evidence. Recent form supplies the last-five balance
  directly. The curve is indexed
  by match order (`seq`, always present) so it reads correctly even when early matches have
  no `date`; dates only feed the cadence strip. `DataCoverage` makes the supporting raw-data
  counts visible (dated, detailed-score and weather matches), so date-led claims never imply
  full coverage. It stores no new raw data — `deriveTimeline`, `deriveCadence` and
  `deriveDataCoverage` (`src/domain/deriveStats.ts`) derive everything from the existing
  dataset. `deriveCadence` takes an injected `now` to stay pure/testable, and counts only
  dated finished matches (undated ones are tallied separately, never guessed).
- Ledger cells and journal lenses open shared evidence-aware sheets. New pure helpers
  (`deriveGamesTally`, `deriveScorelineDistribution`, `deriveFirstSetConversion`, `longestRun`,
  `maxLead`, `deriveSurfaceForm`, `matchGamesTally`) deepen those views without changing the
  dataset. The Deciders sheet splits super tiebreak / third set / unrecorded decider and shows
  the decider rate; the Set 1 → win sheet uses only finished matches with set scores (sample
  stated) and lists comebacks. Win rate sits under the head-to-head instead of in the ledger.
- The **sidelines note** is derived, never stored: `deriveRivalryNote`
  (`src/domain/narrative.ts`) picks what the latest finished match did (super tiebreak,
  comeback, third set, straight sets), where the head-to-head stands from its winner's view
  (moves ahead / extends / still trails / level, naming whose run it is), and the next-match
  lean. `deriveNextMatchLean` is a fixed, transparent weighting — head-to-head 30%, last five
  35%, the latest court 25%, super tiebreaks 10% — where a factor below its minimum sample
  (2 on a court, 2 super tiebreaks) is shown but not weighed. It reads as words (toss-up /
  slightly favoured / favoured), never a percentage, and the rivalry-story sheet lists every
  factor. Display names are passed in so the mini program can reuse the same wording.
  While a finished finals is the latest finished chapter, `deriveFinalsNote` takes over the
  note: `deriveFinalsStory` (how the title was won, then where the regular season stands —
  which the finals never moves) plus the regular-season lean. The finals detail's "The crown"
  shows the same story. A later finished regular match hands the note back to
  `deriveRivalryNote`.
- The add/update form shows validation issues through `describeFormIssue`
  (`src/domain/formIssues.ts`), which rewords dataset-path messages ("match match-15 sets[0] …")
  into form language ("Set 1: …"). It only rewords; `validateDataset` still owns every rule.
  Per-set entry is the form's default; "Use match score only" is the fallback.
  `LeadSparkline` uses match order, not guessed dates; its interactive form exposes one
  native range control for touch and keyboard selection and a fixed-height live caption.
  Game totals always travel with detailed/finished match counts so partial evidence cannot
  appear complete.
- `src/components/Modal.tsx` is the single shared overlay shell (backdrop, escape-to-close,
  focus-on-open, focus trap, return-focus, body-scroll lock). `MatchDetail`,
  `StatDetailSheet` and `AddMatchSheet` all build on it — new modal-style UI should reuse it
  rather than re-implementing that chrome. It owns entry/exit motion and delays `onClose`
  until `backdrop-out` completes, with a 300ms fallback and reduced-motion short circuit.
  `dismissRef` lets form success/discard actions use the same exit path. Add form, review
  and discard phases keep distinct React keys so `closing` state cannot leak across a reused
  Modal instance. `AddMatchSheet` can intercept a requested close and show its own discard
  confirmation when a draft exists. The scroll lock pins the body
  with `position: fixed` + a remembered scroll offset, because mobile WebKit (Safari *and*
  iPhone Chrome) ignores `overflow: hidden` on body for touch scrolling.
- `.modal-panel` is a detached material sheet inside the existing blurred backdrop: fully
  rounded on phones, centered on wider screens, bounded by safe-area-aware backdrop padding,
  and internally scrollable. Exit animation finishes before body scroll/focus cleanup.
- Fixed chrome must not be positioned with `transform` (mobile browsers repaint it late
  during scroll, so it visibly drifts) — `.bottom-nav` centers with auto margins instead.
- `viewport-fit=cover` is intentional. The shell offsets important content
  by `env(safe-area-inset-top)` and leaves clearance beneath the floating navigation. In
  installed `display-mode: standalone`, the bottom navigation owns the whole bottom inset:
  controls remain above the Home Indicator while its glass material continues to the physical
  edge. Standalone height uses conservative `100vh` to avoid WebKit's dynamic-viewport gap.
- Avoid making everything bright green.
- Keep cards readable on a phone.

## Skin / Theme Layer

`src/styles/skins.css` owns chrome colours for Wimbledon, Roland-Garros, US Open and
Australian Open, each with day/evening overrides on `<html data-skin data-mode>`.
`ThemeControls` persists only appearance under `deuceline-appearance`; unavailable storage
falls back safely. The live browser theme-colour meta follows the selected base.

The default selector must stay `:root, [data-skin="wimbledon"]`: `build:core` extracts that
block only, including compatibility aliases, for the current mini program skeleton. Web
mode/skin overrides are not exported by that regex. `identityPaletteStyle` binds the web
shell's `--player-alan` / `--player-opponent` to optional `--theme-alan` / `--theme-opponent`
tokens, falling back to dataset colours. Wimbledon day omits those overrides. Other skins
provide terracotta/graphite, blue/bronze and cyan/coral palettes; evening uses brighter
variants of the same families. `identityColor` and `identityTextStyle` consume the resolved
variables for all text, fills, form inputs and SVG markers. No appearance code transforms
the canonical dataset or changes domain/publish rules.

`PlayerComparison` accepts explicit Alan-left / Andy-right values; sample fractions and
winner-first scorelines are never parsed into that component. Sideline prose colours literal
player names and keeps score tokens intact without inferring their order. Labelled surface
badges use court/material tokens; court and sideline chrome follow the same selected skin.

`global.css` owns shared evidence sheets, forms, charts and motion; `journal.css` owns the migrated
shell, Overview, archive and navigation. Structural radii and spacing are shared. Both
consume skin tokens. Retired physical-page rules and overwritten declarations have been removed from the cascade.
All add/update/review/discard states reuse the same material; their React logic remains intact.

## Material Layer

Ambient CSS washes, translucent content and floating chrome use one material vocabulary
from `skins.css`. Sheets use one near-solid theme tone with a matching solid sticky header
so the title does not compound translucent layers. Inner evidence cards use the content
material and shared medium radius; Impact contains its chart without a second card plate.
Record bars share a 3px track; decorative rules remain thin while focus/selection retains
its emphasis. The close control has a 44px target around a 36px visual circle.
Navigation centers with auto margins, never a fixed-element transform.
Sheets retain the shared Modal focus, dismissal and mobile body-scroll lock. No-blur and
reduced-transparency fallbacks use solid surfaces; reduced-motion keeps all interactions.

## Testing And Build Expectations

Run:

```bash
npm run typecheck
npm test
npm run build
```

Domain logic is covered by Vitest tests in `src/domain/*.test.ts`. Add focused tests around
domain logic before adding complex UI behavior.

## Future Migration Path

Possible future phases:

- Multi-rivalry model.
- Admin/editor UI.
- Manual JSON update script.
- PR-based data update flow.
- GitHub API commit flow with a protected token strategy.
- Firebase or Supabase backend.
- iOS wrapper or native app.
- WeChat mini program client — in progress as a parallel client over the same repo JSON; see
  [MINIPROGRAM.md](MINIPROGRAM.md) and [PROJECT_PLAN.md](PROJECT_PLAN.md) Phase 12.

Do not implement these in v1 unless Alan explicitly changes scope.
