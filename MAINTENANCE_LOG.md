# Maintenance Log — v0.x

> The running changelog for Deuceline. Single owner of "what shipped, when, and what
> version is running." One file per major version line; when a v1.0 line begins, start
> a new file and seal this one as history. Forward bets and "not built yet" live in
> [PROJECT_PLAN.md](PROJECT_PLAN.md), not here.

## Versioning (semver, pre-1.0)

`MAJOR.MINOR.PATCH` — while on the `0.x` line:
- **PATCH** (`0.3.0 → 0.3.1`) — bug fixes, robustness, tuning, data/content tweaks.
- **MINOR** (`0.4.0`) — a new feature or surface within the current direction.
- **MAJOR** (`1.0.0`) — the first stable release / a direction change. Record it in
  [PROJECT_PLAN.md](PROJECT_PLAN.md) first and start a new log file.
- When a new log file is started, update the file name in the `awk` command in
  AGENTS.md's startup core (Required Reading) in the same change. That command relies on
  the `## Log` heading and `### v` entry headings below, so keep both stable.

## What goes here / what doesn't

- **In**: changes to the running product / existing functionality — code, behavior,
  config, and doc fixes describing existing functionality. These bump the version.
- **Not in**: planning, forward bets, "not built yet" deliberations → those live in
  [PROJECT_PLAN.md](PROJECT_PLAN.md), their single owner.

## Entry format

```
### v0.X.Y — YYYY-MM-DD
- what changed / why (one or more bullets)
```

## Backlog (deferred maintenance)

- **`/api/update-match` has no rate limit — only `/api/add-match` does.** Found
  2026-08-09 while auditing the Cloudflare account. Both endpoints gate on the *same*
  `ADD_MATCH_PASSWORD` and drive the *same* `GITHUB_TOKEN` (`functions/api/_github.ts`),
  but the zone's one rate limiting rule matches
  `(http.request.uri.path wildcard r"/api/add-match")` only. So the brute-force
  protection on the front door is bypassed by knocking on the side door instead.

  **The fix is a Cloudflare dashboard change, not a code change** — nothing in this repo
  is wrong. `meltcado.com` → Security → Security rules → edit the existing `Protect`
  rule (the Free plan allows exactly **one** rate limiting rule per zone, so this must
  be a widening of that rule, not a second one):
  - expression → `(http.host eq "deuceline.meltcado.com" and starts_with(http.request.uri.path, "/api/"))`
  - period `10 seconds` → `1 minute`, mitigation timeout `10 seconds` → `1 hour`
    (both are the strictest values the Free plan offers; 5 requests/period stays)

  That takes a single IP from ~43k guesses/day down to ~120, and cannot affect normal
  use — publishing a match is one request. **Caveat worth stating plainly:** rate
  limiting only buys time. The actual backbone is `ADD_MATCH_PASSWORD` being long and
  random rather than memorable; if it is a guessable word, this rule delays an attacker
  rather than stopping one. Blast radius if guessed stays bounded by design (the
  endpoints are append/update-only and every write is a revertible commit) — the token
  itself is a fine-grained PAT scoped to this repo's Contents only.

## Log

### v0.15.4 — 2026-11-29
- Overview: the finals champion card now leads the page, above the regular-season H2H card
  (Alan's call), so the finals reads as its own occasion rather than a re-ordering of the
  season. Spacing adjusted for its new first position.
- Typecheck, tests (144), build and build:core pass; first screen checked at 375px.

### v0.15.3 — 2026-11-29
- Overview finals card shows the date in its kicker ("2026 Year-End Finals · 29 Nov"), so a
  screenshot of the first screen shows when the finals was played; the accessible label reads
  the full date. Fits one line at 375px.
- Typecheck, tests (144), build and build:core pass; checked at 375px in the dev preview.

### v0.15.2 — 2026-11-29
- Analyses now include the finals; the head-to-head stays regular-season (Alan's call after
  the 2026 finals). Overview keeps 10–7 / 59% on the H2H card, while the ledger, Form,
  Surfaces, Timeline, coverage and their sheets read every finished match: set record 24–22,
  deciders 7–5, set 1 → win Alan 6/8, current run Andy 2, Clay 4, span to 29 Nov. The
  rivalry-story sheet (lead chart, gaps) stays regular-season and notes the finals stands apart.
- `deriveNextMatchLean`: form, court and super-tiebreak factors include the finals; the
  head-to-head factor stays regular-season. `deriveRivalryNote` takes the full list and keeps
  its story/standing regular-season internally.
- Trophy marks in the champion's colour (`src/components/Trophy.tsx`): the "Finals" pill
  (Matches cards, detail), the latest-chapter eyebrow and chapter row, the comeback row in the
  Set 1 → win sheet, and the finals dot in Form / surface form.
- Fix: detail-sheet rows could overlap a long value onto its label (exposed by the finals'
  "6-7 (6-8) 6-3 6-4"); the label column now keeps its longest word and comeback scores wrap
  only between sets.
- Docs: MEMORY (finals decision boundary revised), ENGINE, PROJECT_PLAN (Phase 13).
- Tests: 2 new narrative cases (144 total). Typecheck, tests, build, build:core pass; checked at
  375px in the dev preview with the live dataset.

### v0.15.1 — 2026-11-29
- Post-finals presentation fixes after the 2026 finals (match 18, Andy 6-7(6) 6-3 6-4). The
  regular-season record stays apart (10–7 unchanged); only the wording around the finals moves.
- "From the sidelines" no longer describes match 17 under the finals card: new
  `deriveFinalsNote` / `deriveFinalsStory` (`src/domain/narrative.ts`) tell how the title was
  won and where the regular season stands, plus the regular-season lean (kept — extra matches
  may still be played). A later finished regular match hands the note back.
- Finals detail "The crown" replaces the system-style line ("stands apart from…") with the
  same derived story.
- Finals detail eyebrow drops the repeated year from the date ("2026 Year-End Finals · 29 Nov"),
  so it no longer wraps an orphaned "2026" at 375px.
- Tests: 5 new narrative cases (142 total). Typecheck, tests, build and build:core pass;
  checked at 375px in the dev preview with the live dataset.
- Still open (not in this change): Overview Surfaces/Timeline are regular-season figures while
  the Matches filter counts the finals; season split deferred to mid-December.

### v0.15.0 — 2026-11-27
- Year-End Finals support, ahead of the 2026 finals on 2026-11-29. A match may carry raw
  `stage: "finals"` (schema, `validateDataset`, JSON schema, `appendMatch`/`replaceMatch`, and
  the publish core, whose commit message reads `Add match N (finals): …`).
- New `src/domain/seasons.ts`: `isFinals`, `regularMatches`, `deriveFinalsOutcome`,
  `deriveLatestFinals`. The finals is excluded from every regular-season stat (H2H, ledger,
  sheets, narrative, match context); its champion is derived, never stored.
- Add/update form gains an "Occasion" switch (Regular / Year-End Finals); review shows the
  champion line and that the regular-season H2H is unchanged.
- Overview: H2H kicker reads "Head-to-head · Regular season" once a finals exists, and a finals
  card (trophy, champion in identity colour, or "Title on the line" split card while
  unfinished) opens the finals detail ("The crown"). Matches cards and detail show a "Finals"
  pill; the latest chapter eyebrow reads "Year-End Finals".
- Docs: ENGINE (data shape + validation), PROJECT_PLAN (Phase 13), MEMORY (finals/season
  decision), MINIPROGRAM (data-flow snippet). Season switcher and champion splash are next.
- Typecheck (app + functions), tests (137), build and build:core pass. Verified in the dev
  preview at 375px with a temporary local finals entry (finished and unfinished), then the
  dataset was restored; no data change is committed.

### v0.14.8 — 2026-10-22
- Reverted v0.14.7 at Alan's request: the Overview head-to-head card and the Grand Slam
  theme picker are back to their v0.14.6 size and layout (`src/styles/journal.css` restored
  as of 446fd54). Version moves forward rather than back so the deployed label still
  changes. No other code touched.
- Typecheck, tests, build and build:core (version copies only) pass.

### v0.14.7 — 2026-10-22
- Tighter Overview top so more of the page fits on the first screen. Head-to-head card
  (`src/styles/journal.css`): same centered layout, score 86→68px (narrow phones 76→60,
  ≥760px 100→84), padding and gaps around names, score and ratio bar roughly halved — card
  291→223px at 375px. Grand Slam theme picker is now one horizontal row (dot beside the
  label, buttons sized to their text) at 32px instead of 52px, with 16px below instead of
  30px. Rivalry ledger now starts ~100px higher on a 375×812 phone.
- Chosen by Alan from two options each (card: compress vs names-beside-score; themes:
  inline row vs dots in the top bar). Mini program unchanged (no theme picker there).
- Typecheck, 130 tests, build and build:core (version copies only) pass. Checked in the
  dev preview at 375px, 320px (all four theme labels fit, no horizontal scroll) and 1000px.

### v0.14.6 — 2026-10-22
- Limit password guessing on the Cloudflare Functions. `add-match`, `update-match` and
  `check-key` now run the shared password check through `guardPublishKey`
  (`functions/api/_cloudflare.ts` → new `_rateLimit.ts`): each wrong password from an IP
  bumps a Workers KV counter (one-hour TTL, refreshed per failure); at ten, that IP gets
  `429 Too many wrong passwords. Try again in an hour.` even with the right password, until
  an hour passes without another wrong try. Correct passwords and 500s are not counted.
  IPv6 clients are counted per /64 so address-hopping within one prefix doesn't reset the
  count. KV read/write errors and a missing binding fail open to the plain check.
- New KV namespace `deuceline-rate-limit`, bound as `RATE_LIMIT` in `wrangler.toml` (the
  project's bindings are managed there, not in the dashboard). The Hawk-Eye gate shows
  "Out of challenges…" on 429 instead of opening the form; the add/update sheet already
  surfaces the server's error text. The mini program's CloudBase functions are unchanged
  and not limited. Password itself unchanged at Alan's request.
- Typecheck, 130 tests (6 new limiter tests), build, Functions typecheck and build:core
  (version copies only) pass. Local `wrangler pages dev` with the toml binding: ten wrong
  passwords → 401, eleventh → 429; after lockout the correct password and `add-match` both
  get 429; the gate shows the lockout message and keeps the form closed. Rebased onto
  match 16 (d4e2354), published from the app meanwhile. Documented in ENGINE and MEMORY.

### v0.14.5 — 2026-10-22
- Add a spectator gate for the shared link. On a device with no stored publish password,
  the add button and Update result open a Hawk-Eye replay sheet: the ball lands out, "OUT!",
  "Challenge unsuccessful. No no, only meltcado can add this.", with "Fine, I'll just watch"
  to close. "I'm meltcado →" asks for the password and checks it via the new stateless
  `POST /api/check-key` Function (shared `checkPublishKey` gate only); a confirmed key is
  stored and the form opens. An unreachable check falls back to the old submit-time check.
  Devices that already hold the key skip the gate. Write security is unchanged.
- Password storage helpers moved from `AddMatchSheet` to `src/components/publishKey.ts`.
  Gate colours come from skin tokens (court, chalk = sheet-solid, ink, danger); only the
  ball is fixed tennis-ball yellow. Ball landing animation respects reduced motion.
- Typecheck, 124 tests, build, Functions typecheck and build:core (version copies only)
  pass. Local `wrangler pages dev` acceptance at 375px: wrong password → 401 message,
  correct test password → Match 16 form with key stored, "just watch" closes, stored key
  skips the gate. Screenshots checked Wimbledon, Roland-Garros and US Open in day and evening
  plus Australian Open evening; Australian Open day not captured. Update result path shares
  the same code but was not clicked (no unfinished match in data). Mini program unaffected.
  Documented in ENGINE (Data Update Flow) and MEMORY.

### v0.14.4 — 2026-10-04 (local, not deployed)
- Resolve player display colours once at the web shell, with dataset colours as fallback.
  Wimbledon day keeps purple/green; Roland-Garros uses terracotta/graphite, US Open
  blue/bronze and Australian Open cyan/coral. Evening variants preserve each pairing
  with readable lighter tones. H2H, ledger, match record/history, detail, form/review,
  bars, SVG markers, Sideline names, court chrome and labelled surface pills share this
  mapping. Preserve winner-first score order and same-player sample fractions.
- Share 3px record tracks across homepage and Surfaces sheets; keep decorative rules
  thin. Give Impact the shared 14px inner radius and 16px padding without a nested chart
  plate. Match near-solid sheet tones to a solid sticky header; enlarge the close target
  to 44px around its 36px circle. Preserve Modal focus/scroll/draft behaviour.
- Acceptance also corrected a broad label selector that shrank nested comparison
  numbers, and themed the numerical pair in unfinished match cards. Chart captions now
  use the existing winner-first formatter: Andy's 2–1 win no longer reads "won · 1–2".
  Advance the PWA cache to v14; caching strategy and POST bypass are unchanged.
- Canonical data, domain and publish code are unchanged. Update the identity contract
  in AGENTS, ENGINE and MEMORY; document the default-only mini export seam in MINIPROGRAM.
  Refresh generated core/version copies. The mini client does not gain web theme switching.
- Final typecheck, 124 tests, build, build:core and Functions typecheck pass. Browser
  acceptance covers 64 main-page combinations and 72 sheet cases, keyboard navigation,
  and fictional local add/update validation, draft, review, 401/409/503 and success flows.
  Solid sheet text contrast is at least 4.73:1; this is not a full accessibility audit.
- Isolated worker checks pass for precache paths, v14 activation/old-cache deletion,
  shell/data/assets fallback and POST bypass. In-app-browser offline reload returned
  `ERR_FAILED`; installed-device offline acceptance remains unconfirmed. No push or
  live match submission. Detailed evidence and device limits: [design-qa.md](design-qa.md).
- 2026-10-11, docs only (no version bump — no running-product change; precedent 0f5a1f2):
  lower AI session startup cost. AGENTS.md's startup core now extracts only the latest
  log entry with one `awk` command instead of `head`/`sed` over this ~47KB file, forbids
  pre-reading other docs and whole-repo scans, and states that the repo-root `MEMORY.md`
  (decision ledger) is not Claude's auto-memory. On-demand docs are read by section.
  Current State is marked as a routing table, not a reading list. No code, data or
  generated copies touched; the `awk` command was verified to output exactly one entry.
- 2026-10-16, data only (no version bump — one field, no code or generated copies): correct
  match 15 (2026-10-16, Bishop) surface from `grass` to `astro`; it was mis-selected when
  submitted from the phone. Date, scores, conditions and everything else are unchanged.
- 2026-10-22, hosting config only (no version bump — no repo code changed): enabled
  Cloudflare Web Analytics on the `deuceline` Pages project in the dashboard so Alan can see
  whether anyone opens the shared link (anonymous counts only, no identities). Cloudflare
  auto-injects its cookieless beacon on the next deployment; no CSP exists to block it and
  the service worker needs no change. Document the setup in ENGINE (Static Hosting) and the
  "counts, not identities" boundary in MEMORY. This commit's push triggers the redeploy.

### v0.14.3 — 2026-10-04
- Give the shared web shell 32px of breathing room beyond the top safe area, following
  the Norns Flow spacing reference: mobile padding is
  `calc(max(32px, env(safe-area-inset-top, 0px)) + 32px)`. The old maximum alone let
  the inset replace the breathing room under iOS translucent status chrome. Both
  Overview and Matches inherit this once; no extra header inset or margin is added.
- Preserve the usual desktop 42px top spacing, with a safe-area-plus-32px guard on
  wider inset-bearing viewports. Bottom fixed navigation and bottom clearance are
  unchanged. No dataset, domain, publishing, theme or mini-skeleton behavior change.
- iOS viewport-fit/standalone/translucent-status settings remain in place. Typecheck,
  124 tests, build and build:core pass; generated copies reflect the patch version.
  Browser checks at 320/390/760/1280px cover both pages: mobile top is 64px (36px
  lower), usual desktop top is 42px, no horizontal overflow and fixed navigation stays
  at the same viewport coordinates. Actual installed iPhone/status-bar masking still
  needs owner device confirmation.

### v0.14.2 — 2026-10-04
- Stage 4 deployment: fetched origin/main immediately before publishing; it remained
  e62b9dd with no new match commits. Pushed the three reviewed stages through the existing
  Git → Cloudflare Pages integration. Cloudflare check for 2ca99ed completed successfully;
  custom domain https://deuceline.meltcado.com/ serves v0.14.2.
- Live readback: JS/CSS bytes, worker, manifest and canonical dataset match local build.
  Browser confirms 8–6, all 14 records, theme/mode navigation and match-14 detail; no
  console warnings/errors. Both publish Functions reject empty unauthenticated requests
  with 401. No live match write. Full WeChat client/体验版 and physical-device checks stay
  separate (PROJECT_PLAN.md / MINIPROGRAM.md).
- Visual migration stage 3: retire the unused book, paper, crest and stamp assets from
  web and mini skeleton; advance the service-worker cache and retain network-first
  dataset/navigation, offline fallback and POST bypass. Align manifest/launch chrome
  with Wimbledon day. Keep the existing installed tennis icons.
- Sync the existing WeChat shell to generated default-skin tokens, serif masthead and
  isolated-component badge material. No full-client implementation or CloudBase release.
  Refresh every generated core/version copy; clarify the default-block-only export seam.
- All five checks pass: typecheck, 124 tests, build, typecheck:functions and build:core.
  Browser acceptance covers 64 theme/mode/page/width combinations, and a real reload
  after the localhost source server was stopped still displays all 14 matches. Cache
  lifecycle/precache paths and non-GET bypass also pass the isolated worker check.
- Review confirms no change to canonical data, domain rules or publish endpoint source;
  .workbuddy remains untouched. No deployment of intermediate stages. Native DevTools,
  installed-device safe areas and OS accessibility preferences remain physical-device
  follow-up checks; existing CSS fallbacks were reviewed. See design-qa.md for evidence.

### v0.14.1 — 2026-10-04
- Visual migration stage 2: unify all analysis sheets, charts, match detail, add/update,
  review, discard and publisher-error/fallback states under the shared material. Fields,
  selected controls, error colours and icons follow skin/mode tokens; identity text stays
  dataset-owned and readable at night. Prune obsolete hero/header rules and overwritten
  CSS declarations without moving cascade order.
- Preserve every React/domain interaction, validation rule, Modal focus/scroll behavior
  and publish path. No schema/dataset/server change. Refreshed generated core/version copies.
- Verified typecheck, 124 tests, build, typecheck:functions, build:core and browser acceptance:
  all analysis kinds, surface drill-down, match paging, keyboard chart selection/focus loop,
  320px form, validation, draft keep/discard, both score fidelity modes, set/match tiebreak,
  third set, optional details, update/add success, 401/409/503 and reachable GitHub fallback.
  Publish checks use fictional in-memory localhost fixtures; no live match was written.
- Local staged commit only; cache cleanup, skeleton review and final matrix remain stage 3.

### v0.14.0 — 2026-10-04
- Visual migration stage 1: replace physical book/crest/stamp main-page presentation with
  shared CSS material; retain serif type, large H2H, derived story, ledger, chapter archive,
  analysis entry points, existing filters and navigation. Desktop uses two editorial columns;
  phones retain source order and safe-area clearance.
- Add Wimbledon / Roland-Garros / US Open / Australian Open and day/evening controls.
  Persist appearance only; player identity remains dataset-owned, with readable night text.
  Surface badges are labelled neutral pills. Remove retired page-era global CSS overrides.
- Existing sheets/forms/chart logic and match dataset are untouched. Generated default WXSS
  and version copies refreshed with build:core. This is a local staged commit, not deployed.
- Verified typecheck, 124 tests, build, typecheck:functions and build:core; browser checks
  cover desktop/mobile main pages, filters, theme persistence and navigation. Stage 2 owns
  complete evidence/form acceptance; stage 3 owns cache/resource cleanup and mini styling.

### v0.13.0 — 2026-10-04
- **The Overview note is now a derived story, not a fixed template.** It said "Alan edges ahead
  again on Hard. Two wins in a row and three of the last five." even while Andy held the run:
  the leader, streak owner and last-five leader were three different facts given one subject.
  `deriveRivalryNote` now writes what the latest match did (super tiebreak, comeback, third
  set, straight sets), where the head-to-head stands naming whose run it is, and a
  next-match lean (`deriveNextMatchLean`: head-to-head, last five, latest court, super
  tiebreaks; words not percentages; factors listed in the rivalry-story sheet).
- **Laver Cup-aware stats.** Set record counts full sets only (20–17 → 20–16; super tiebreaks
  are tallied on their own). Deciders keep their combined record but the sheet splits super
  tiebreak / third set (older format) / unrecorded decider, with decider rate, straight-set
  wins, super-tiebreak points and the closest one. "Avg sets" is gone. New **Set 1 → win**
  ledger cell and sheet: first-set conversion per player plus comebacks (tap to open).
- **Interaction fixes.** Chapter cards use a › "open" chevron instead of ^/⌄ (they never
  expanded); the ›s between Form / Surfaces / Timeline are gone; validation issues in the
  form read as plain language ("It's one set all — enter the match tiebreak…"); the streak
  shows once (ledger) and win rate moved under the head-to-head; the latest-chapter card drops
  its repeated date/location/surface block; ledger cells drop "AL · AN"; the form opens on
  per-set entry.
- 15 new tests (124 total). PWA cache v12 and the mini program core libs refreshed through
  `build:core`. Package version is 0.13.0.

### v0.12.0 — 2026-09-30
- **Laver Cup match format.** From now on a match at one set all is decided by a match
  tiebreak — first to 10 points, win by 2 — instead of a third set. It is stored as a new
  optional raw field, `matchTiebreak: { alan, opponent }`, beside `sets` on a detailed match.
  It counts as the deciding set (2—1: set record, deciders, surface splits), never as games,
  and reads `6-4 3-6 [10-8]` on cards, review, Overview and match detail. No existing match
  changed and `schemaVersion` stays 2.
- **Add/update form.** Set scores now take best of three: two set rows always, and once they
  are split 1–1 a decider block appears with **Match tiebreak** (default, "To 10" points) or
  **Third set**. The open-ended "+ Add set" button is gone. Suspended at one set all = leave
  the tiebreak empty and mark Unfinished; "Update result" adds it later.
- **Tennis scoring is now enforced for per-set scores** (closes the Backlog item): sets must
  be 6-0…6-4, 7-5 or 7-6 (the last set of an unfinished match may be in progress), no set
  after the match is won, set tiebreak points only on 7-6 and consistent with the set winner,
  and match-tiebreak points must be a legal first-to-10 result. All 13 recorded matches pass.
- JSON Schema gains `matchTiebreak` plus the previously missing `conditions`, `tempC` and
  `status`. 12 new tests (109 total). PWA cache v11 and the mini program core libs refreshed
  through `build:core`. Package version is 0.12.0.

### v0.11.6 — 2026-09-24
- **Mini program client skeleton — the web path is untouched.** The port of the WeChat client
  (MINIPROGRAM.md, PROJECT_PLAN.md phase 12) now has its bones: a root `project.config.json`
  (`miniprogramRoot: "miniprogram/"`, `cloudfunctionRoot: "cloudfunctions/"`), a native
  WXML/WXSS shell in `miniprogram/` (app config, the shared leather-cover component, Overview
  and Matches page shells, 108 KB of assets), and the three CloudBase cloud-function adapters
  (`getDataset`, `addMatch`, `updateMatch`) which only authenticate and translate into the
  shared publish core — they re-implement no rule. Nothing in `src/`, `functions/` or
  `public/` changed.
- **`npm run build:core` now also emits `deuceline-version.js`**, so the mini program's cover
  badge reads the version from `package.json` instead of keeping a second copy that would drift
  on every release. The domain, publisher and token outputs are unchanged in content.
- **Cover and assets settled for the small screen.** The leather band is a CSS gradient rather
  than the web's 1.7 MB book plate, and the brand stamp (a genuine brand element, kept beside
  Overview's handwritten note) is re-encoded to a 12 KB `journal-stamp.jpg`. The cover keeps
  the web's three-column strip with the dashed gold version/count badge top-right. Main package
  is 208 KB against the 2 MB limit.
- Package version is 0.11.6 and the PWA cache is unchanged. No dataset, UI, service-worker or
  write-path change: the live site behaves exactly as before.

### v0.11.5 — 2026-09-24
- **Mini-program-ready core; the web app behaves exactly as before.** The publish gate and
  write rules move out of the two Cloudflare handlers into a host-agnostic core
  (`functions/api/_publish.ts`) with the GitHub store in `_github.ts` and Cloudflare glue in
  `_cloudflare.ts`; `add-match.ts` / `update-match.ts` are now thin adapters with identical
  statuses and messages. New `functions/api/_publish.test.ts` (12 tests) covers the gate,
  append-only add, the unfinished-only update precondition, 409 and failure mapping.
- New `npm run build:core` (`scripts/build-core.mjs`, no new dependencies) bundles
  `src/domain` and the publish core as CommonJS for a WeChat mini program and its CloudBase
  cloud functions, exports the default skin tokens as WXSS, self-checks against the real
  dataset, and syncs into `miniprogram/` / `cloudfunctions/` once they exist. `dist-core/` and
  `project.private.config.json` are git-ignored.
- New [MINIPROGRAM.md](MINIPROGRAM.md): the port brief for WorkBuddy (settled decisions,
  dual-track architecture, repo layout, cloud-function reference code, design essence,
  acceptance checklist). AGENTS / ENGINE / PROJECT_PLAN (Phase 12) / MEMORY / README point to
  it. Package version is 0.11.5; no dataset, UI or service-worker change.

### v0.11.4 — 2026-09-23
- Correct match 13 from the mistaken two-set entry to the owner's confirmed
  Alan—Andy set scores: 6:7, 7:6, 1:6. Remove the mistakenly entered first-set
  tiebreak points; the actual tiebreak point scores are unknown. Match identity,
  date, surface, location, and winner remain unchanged. Package version is 0.11.4.

### v0.11.3 — 2026-07-13
- **Overview now finishes as one continuous paper-to-glass transition.** The redundant tiny
  footer version/count is removed because the leather cover already owns version identity, while
  the evidence-coverage line remains intact. Overview's final paper clearance now matches the
  height of the navigation plus a restrained 8px seam, bringing the evidence footer close to the
  Liquid Glass layer without letting the raised Add control cover it. Matches is unchanged.
  Package version is 0.11.3 and the PWA cache is v10.

### v0.11.2 — 2026-07-12
- **Matches is now a real archive page in the same journal, not Overview reused as a backdrop.**
  It has its own live leather cover and opaque ruled-paper body; the baked purple Overview
  bookmark no longer runs behind filters or rows. The old rounded archive container is replaced
  by scan-friendly ruled chapters while dates, surface, location, status, score fidelity, filters
  and match detail remain unchanged.
- **Installed iPhone web-app safe areas are owned by the correct layer.** The book plate and both
  semantic covers now begin important content below the top safe inset, preventing the Dynamic
  Island/status area from covering the title. In standalone mode, Liquid Glass navigation reaches
  the physical bottom edge and pads its controls above the Home Indicator, removing the empty band
  below the floating bar. Browser layout remains floating; reduced-transparency and no-blur
  fallbacks are unchanged. Loading and dataset-error panels also clear the top safe inset. Package
  version is 0.11.2 and the PWA cache is v9.

### v0.11.1 — 2026-07-12
- **Overview and Matches now have separate product jobs.** Overview answers the current-rivalry
  question with the H2H, an actionable Rivalry ledger, the latest chapter, exactly two compact
  recent chapters and one clear route to the full archive. Matches is the complete filterable
  record: every match remains browsable, location/date/surface/status stay visible, and full
  set evidence is explicitly distinguished from score-summary evidence. Unfinished matches are
  display history only; the domain layer still excludes them from every derived statistic.
- **The journal exposes its data depth instead of hiding it behind the visual.** Set record, Win
  rate, Deciders and Current run are visible at a glance and each opens evidence. Deciders gains
  its own pressure sheet; every played surface opens a single-surface breakdown; form markers
  and surface form open match detail. Detail uses an explicit Alan—Andy set-score legend,
  fidelity/location labels and earlier/later match navigation for finished and unfinished rows.
- **Physical journal content and Liquid Glass controls are one system.** Paper, rules and
  leather remain the content layer; translucent blurred material is restored only to the
  floating bottom navigation, centre Add action, modal sheets and analysis/form overlays. The
  original no-`backdrop-filter` and reduced-transparency solid fallbacks are final-cascade rules,
  while reduced motion, scroll lock, sticky sheet headers and 44px controls preserve the mobile
  interaction contract. Add's mutually exclusive segments now implement full radio-keyboard
  behavior, and its shared modal dismissal no longer triggers the fallback close after starting
  the animated exit.
- **Coverage is legible before interpretation.** The footer discloses date, full-set-score and
  weather evidence as numerator/denominator counts. Layouts were checked at the 320px CSS
  boundary, 390px mobile and a centred 760px tablet/desktop journal; page changes move focus to
  the new title, loading/error states are announced, and Add stays disabled before valid data
  loads. No schema, raw data, derivation rule, repo JSON, Cloudflare write path or dependency
  changed. Package version is 0.11.1 and the PWA cache is v8.

### v0.11.0 — 2026-07-10
- **Matchday Journal redesign.** Overview is now the accepted physical journal composition,
  not a reskinned dashboard: a real textured leather-and-paper book plate, stitched spine,
  purple bookmark, engraved crest, large rivalry spread, handwritten note, expanded latest
  chapter, three analysis lenses and a compact chapter index. Matches, detail and entry sheets
  share the paper-and-rule language, while the visible package-injected version remains part
  of the cover and semantic footer.
- **Every overview metric now opens a deeper evidence-aware sheet.** New pure derivations
  cover known game totals, scoreline distribution, longest runs, historical maximum leads
  and surface form. Match record and form sheets include a keyboard/touch-explorable match-
  order chart; set-level totals disclose that only 2 of 8 matches have full score evidence.
  Match detail adds its timeline position, known-game tally and previous/next chapter
  navigation. Weather analysis remains intentionally parked.
- **A restrained motion system, including real sheet exits.** Sheets and backdrops animate
  in and out, scores count to their new value, and timeline paths draw on entry; all motion
  disappears under `prefers-reduced-motion`. Modal dismissal has a double-close guard,
  animation-end completion and timeout fallback. Add-match form/review/discard phases are
  keyed so exit state cannot leak between them, while dirty-draft protection, focus return
  and iOS scroll restoration remain intact.
- **History filtering and freshness cues.** Matches gains derived surface filter chips;
  `package.json` now owns build version `0.11.0`, injected by Vite, and the Overview footer
  reports the raw number of recorded chapters (including any unfinished match). PWA cache
  moved to v7 and precaches the complete journal asset set. Typecheck (app + Functions),
  85 tests, 320/390px browser checks and production build pass; the final source-to-render
  comparison is recorded in `design-qa.md`.

### v0.10.0 — 2026-07-10
- **Record-first overview and entry flow.** Mobile now reads score → core stats → recent
  form → insights → surface breakdown in one semantic DOM order; desktop uses grid areas to
  retain a two-column view without a screen-reader/keyboard mismatch. Recent form gives the
  explicit last-five balance, and the duplicate rolling-form sparkline is gone.
- **Evidence-aware analysis from existing raw data only.** New derived `DataCoverage` shows
  date, detailed-score and weather coverage next to the cumulative-lead/cadence insight, so
  partial date history cannot look like complete cadence evidence. No raw schema field or
  coaching-style metric was added; by-weather remains parked until the defined sample gate.
- **Faster, safer match recording.** Set tally is the default fidelity; per-set games are
  an opt-in expansion and optional context is folded into Add details. Sheets now trap and
  restore focus; an in-progress draft gets a discard confirmation. Publish completion names
  the saved match and offers Record another; weather now reads as a quiet text summary.
- **Resilient data refresh.** Dataset reads request a fresh online response, PWA cache moved
  to v5, and a failed validation presents Reload data with collapsed technical detail instead
  of a dead-end error wall. Surface colour tokens were retuned so player identity remains the
  stronger visual cue. Typecheck, 72 tests, browser layout checks at 375/768/1280, and build
  pass.

### v0.9.2 — 2026-07-09
- **Optional weather per match — manual capture, no API.** Matches can now carry two new
  optional raw fields: `conditions` (a multi-select of felt-condition tags — ☀️ sunny /
  ⛅ cloudy / 💨 windy / 🥵 hot, overlapping allowed) and `tempC` (a rough °C reading glanced
  off a phone). Both are absent by default, so old matches need no backfill (same pattern as
  `date`). The add-match form gains a chip group + a temperature field (weather does **not**
  carry over from the last match — it's per-occasion); weather shows in the review summary and
  in match detail. Vocabulary lives in `WEATHER_TAGS` (`schema.ts`) + labels in
  `src/components/weather.tsx` — extend by adding one tag + one label. Validation (shared by
  the publish Function) rejects unknown/duplicate tags and out-of-range temperatures; a
  mistyped temp fails loudly rather than being silently dropped. New tests; typecheck (app +
  functions) + 71 tests + build pass, verified end-to-end in the browser. The "By weather"
  analytical split is intentionally deferred until matches carry weather (see PROJECT_PLAN.md).

### v0.9.1 — 2026-07-09
- **Rivalry timeline on Overview — time-dimension analysis from existing data.** A new panel
  (`RivalryTimeline`) under Recent form adds three views, all derived, no new stored fields:
  (1) a **cumulative lead curve** — Alan−Andy net matches over the rivalry, dots coloured by
  the match winner, indexed by `seq` so it reads correctly even when early matches lack a
  date; (2) a **cadence strip** — days since last (finished) match, plus matches in the last
  30/90 days, counting only dated finished matches and footnoting the count of undated ones;
  (3) a **rolling-form sparkline** — Alan's win share over the last five matches. New domain
  derivations `deriveTimeline` and `deriveCadence` (`deriveCadence` takes an injected `now`);
  covered by new tests. Charts are inline SVG scaled proportionally (round dots, no
  distortion), coloured from identity/skin tokens only. typecheck + 63 tests + build pass.

### v0.9.0 — 2026-07-07
- **Wide-screen adaptation for iPad and desktop.** Below 768px the phone layout is unchanged
  (mobile-first preserved); at ≥768px the shell widens to 900px and Overview reflows into two
  columns, with the Matches list going to a 2-column grid. At ≥1128px the shell reaches 1080px
  and Matches becomes a 3-column grid. The bottom nav stays a centered floating pill at every
  width — no desktop sidebar.
- **Two independent columns that keep mobile reading order.** Overview's sections are wrapped
  in `overview-main` (hero + Recent form) and `overview-rail` (stat grid + By surface). This
  pairing is deliberate: the DOM stays in the canonical mobile reading order (hero → recent
  form → stats → by surface), so on phones — where both wrappers are `display: contents` —
  source, tab, and visual order all agree with **no CSS `order` reshuffling** (an earlier draft
  used `order` and was rejected as a screen-reader/keyboard regression). At ≥768px the wrappers
  become real column stacks; the pairing also balances the two columns' heights, so neither
  inherits the other's height as a mid-column gap.
- **Modals float centered on wide screens** (requested by Alan alongside the layout work, so a
  deliberate extension of the original layout-only plan). `.modal-backdrop` switches from
  bottom-anchored (`align-items: end`, the phone bottom-sheet affordance) to `align-items:
  center` at ≥768px; mobile keeps the bottom sheet.
- **Implementation is CSS-only plus className hooks.** Layers added to `src/styles/global.css`;
  no domain logic, data, or dependencies changed. Overview's two same-classed panels gained
  `panel-form` / `panel-surface` modifiers, the two column wrappers were added, and each
  page's `<main>` gained a `screen-overview` / `screen-matches` class so the breakpoints can
  target them. Verified in-browser at 375 / 768 / 1280 (mobile DOM = tab = visual order and
  bottom-sheet unchanged, no horizontal overflow, desktop columns balanced and modal centered);
  typecheck, 57 tests, and build all pass.

### v0.8.1 — 2026-07-05
- **Retired the old GitHub Pages workflow without deleting its history.** The former
  `.github/workflows/deploy-pages.yml` now lives at
  `.github/retired-workflows/deploy-pages.yml`, outside GitHub Actions' auto-discovery path,
  so pushes to `main` no longer trigger a stale GitHub Pages deploy that can fail after the
  Cloudflare Pages migration. Docs now state that Cloudflare Pages is the only active deploy
  target, with the retired workflow kept as an inert archive.

### v0.8.0 — 2026-07-05
- **Record and later complete an unfinished match.** A match can now be saved with no
  winner yet — the add-match form has a **Result: Finished / Unfinished** toggle, and an
  unfinished match may carry a tied score (e.g. today's Alan–Andy suspended at 1–1, sets
  6-4 / 3-6). Stored as raw input `status: "unfinished"` on the match (schema still v2);
  absent means finished, so every existing match is untouched.
- **Unfinished matches count toward nothing until finished** — excluded from match
  record, set record, streaks, deciders, H2H and surface splits (and from Overview's
  "matches played"). They still appear in the Matches list with a split identity stripe
  (Alan colour / Andy colour) and an "In progress" tag, since there is no winner to
  colour by.
- **One-tap update to finish it.** Match detail on an unfinished match shows **Update
  result**, which reopens the form pre-filled and **defaults the Result toggle to Finished**
  (the intent is to complete it — you must consciously keep it unfinished); publishing hits a
  new `POST /api/update-match` Function that replaces the match by id **only while it is still
  unfinished** — decided history (original or just-completed) stays immutable, preserving
  the append-only guarantee for everything with a result.
- **Publish now refreshes local state.** Both write endpoints return the full updated
  dataset and the app applies it immediately, so a completed match flips from "In
  progress" to its final result without waiting for the redeploy. Concurrent-write
  conflicts (GitHub `409`) surface a "reload and try again" message instead of a false
  "Published ✓". Shared GitHub plumbing extracted to `functions/api/_github.ts`.

### v0.7.5 — 2026-07-04
- **Sheet backdrop is frosted glass again, not a solid scrim** (Alan: v0.7.4's near-opaque
  field felt 割裂 — the sheet should open naturally, just blur what's behind). The backdrop
  now covers with heavy blur instead of alpha: `blur(28px) saturate(1.3)` under a light
  `rgba(10,24,18,0.45)` tint. The page's dark-masthead/cream split still reads through, but
  at this blur it's a soft gradient — the accepted trade for the glass look, distinct from
  the hard dark-vs-milky band of the 0.72 era. The `html:has(body.modal-open)` safe-area
  canvas keeps its job but now matches the glass composite over cream (`rgb(138,144,135)`)
  instead of near-black, so an uncovered iOS fringe blends in rather than flipping dark.

### v0.7.4 — 2026-07-04
- **Add-match sheet backdrop is now one even dark field, top to bottom** (Alan: after v0.7.3
  the dim still looked dark up top and milky at the bottom — the three circled spots on his
  screenshot). Real root cause, reproduced in a desktop browser too: any *translucent* dim
  (v0.7.3 used 0.72 alpha) lets the page's own split — dark masthead above, cream content
  below — show through, so the backdrop can never look uniform. Fix: near-opaque scrim
  (`rgba(8,20,15,0.96)` + `blur(16px)`). Also darkened the root canvas via
  `html:has(body.modal-open)` so iOS safe-area fringes (home-indicator strip) can't paint
  cream under the sheet, and gave the sheet 10px breathing room below the status bar.
- **Date field no longer pokes past the sheet's right edge on iPhones.** The v0.7.3 font
  clamp didn't help because iOS sizes the native date control from its own intrinsic
  layout, ignoring `width: 100%`. Shipped the real cure: `-webkit-appearance: none` (the
  field stays tappable and still opens the system picker) with the value left-aligned via
  `::-webkit-date-and-time-value` to line up with Location. NOTE: this fix was written
  during the v0.7.3 session but never committed — Alan re-tested live v0.7.3 and correctly
  reported it unfixed.
- Dev tooling: `vite.config.ts` now honors a harness-assigned `PORT` in dev (no effect on
  builds); `.claude/launch.json` gained `autoPort` so previews work when 5173 is busy.

### v0.7.3 — 2026-07-04
- **Add-match sheet: killed the milky slab under the floating panel** (Alan: on his iPhone a
  cream band showed below the sheet, and the dim looked dark up top but light at the bottom —
  "上下对不齐"). Root cause: the bottom nav is its own `backdrop-filter` glass bar, and on iOS
  Safari a `backdrop-filter` element is *not* darkened by the dim painted above it, so the
  white nav bled through under the panel. Fix: `Modal.tsx` now adds `body.modal-open` while any
  sheet is open and CSS hides `.bottom-nav`, leaving one even dim around the floating glass;
  bumped the backdrop dim to `0.72` + `blur(12px)` so the page's own light/dark structure no
  longer shows through top-vs-bottom. Kept the floating rounded glass block (an earlier
  full-bleed attempt was reverted — not what was wanted).
- **Date field no longer clips its value on narrow iPhones.** The native date control can't
  ellipsize, so at 1rem bold "4 Jul 2026" could run into the picker icon; made it width-
  adaptive with `clamp(0.88rem, 3.7vw, 1rem)` (vw scales with width, never with the
  chrome-cropped height).

### v0.7.2 — 2026-07-04
- **Add-match sheet no longer wobbles sideways** (Alan: the modal content could be dragged
  left/right on his phone — ugly). Root cause: `.modal-panel` set only `overflow-y: auto`,
  which makes the browser compute `overflow-x` to `auto` too, turning the sheet into a
  horizontal scroll container that touch rubber-bands. Added `overflow-x: hidden` so it
  scrolls vertically only. Verified nothing overflows horizontally at 375px and down to
  320px (default, tiebreak, and tally states), so hiding overflow-x clips nothing.

### v0.7.1 — 2026-07-04
- **Hosting moved to Cloudflare Pages; docs synced.** The site now builds/deploys on
  Cloudflare Pages (which runs the v0.7.0 one-tap publish Function), reachable at the custom
  domain `deuceline.meltcado.com` (a Cloudflare-managed CNAME → `deuceline.pages.dev`). No
  code changes were needed — `base: "./"`, the manifest `start_url`/`scope`, and the
  `/api/add-match` fetch are all relative, so the app runs on any host. Updated README
  (deploy section, data-update flow, stale limitations), AGENTS.md scope line, and the
  ENGINE.md hosting-constraints heading to match. The `deploy-pages.yml` GitHub Pages
  workflow is being retired but is left in place until the custom domain is confirmed live.

### v0.7.0 — 2026-07-03
- **One-tap publish for adding a match** (Alan: on his phone, fill → review → one tap →
  saved, without the copy-paste-to-GitHub dance). The review screen now POSTs the new match
  to a Cloudflare Pages Function (`functions/api/add-match.ts`) that commits it to the
  canonical JSON; pushing to `main` redeploys the site. The domain flow (appendMatch →
  validateDataset → review) is unchanged — only the final hand-off moved from "copy JSON +
  open the GitHub editor" to the API call. That editor path stays as an automatic fallback
  (and covers local dev, where `/api/add-match` 404s — verified: submit surfaces the error
  and auto-opens the fallback).
- **Security — only Alan can write, and even he can't delete history through it.**
  (1) Password gate: the Function checks a shared password (Cloudflare secret
  `ADD_MATCH_PASSWORD`); the app stores it on-device only (localStorage), never in the
  bundle, so a visitor with just the link can't call it. (2) Append-only: the client sends
  only a new match; the Function re-appends + re-validates server-side, so it can add one
  match but never delete or rewrite existing ones. (3) Least privilege: the token
  (`GITHUB_TOKEN`) is a fine-grained PAT scoped to this repo, Contents-only; every write is a
  commit, so bad writes are git-revertible.
- **Cloudflare-ready** (`wrangler.toml`, `.dev.vars.example`, `@cloudflare/workers-types`
  dev dep, `typecheck:functions` script). Moving hosting to Cloudflare Pages + setting the two
  secrets are one-time owner steps; until then the site stays on GitHub Pages and the app uses
  the editor fallback. See ENGINE.md (Data Update Flow) and PROJECT_PLAN.md (Phase 5).

### v0.6.4 — 2026-07-03
- **Sheets are floating Liquid Glass again, done right — the bottom colour seam is gone**
  (Alan: v0.6.3 only *attached* the flush sheet to the bottom colour block; a colour
  difference remained). The flush bottom sheet was the cause: a translucent panel welded
  to the screen edge sampled a lighter backdrop up top and a darker one at the safe-area
  strip, reading as a vertical colour shift with a distinct block where it met the edge.
  Following Apple's Liquid Glass guidance (a modal is a *detached* glass surface floating
  over a dimming layer, fully rounded), `.modal-panel` now floats free of every edge:
  the `.modal-backdrop` padding is the margin it floats inside (`shell-pad` sides/top +
  `safe-area-inset-bottom`), all four corners rounded (`--radius-lg`), lifted off the
  backdrop by a hairline edge + drop shadow. The dim layer was strengthened to a uniform
  `rgba(8,20,15,0.58)` so the whole glass samples one even backdrop — no gradient, no
  seam. `max-height: 100%` (the backdrop padding now defines the gaps).

### v0.6.3 — 2026-07-03
- **Modals are now bottom sheets, not floating cards** (Alan: the gap below an open
  sheet looked unstable, and tall forms crammed the top). `.modal-panel` sits flush to
  the screen's bottom edge with only the top corners rounded; `env(safe-area-inset-bottom)`
  became the sheet's own bottom padding (no floating gap, no bottom corners clipping the
  device corner — retires the v0.5.3 backdrop-padding workaround); `max-height` capped at
  `100svh - 40px - safe-area-top` so it never crams the status bar and leaves a tappable
  backdrop strip at the top. Shadow flipped to cast upward.

### v0.6.2 — 2026-07-03
- **Fixed chrome drifting / page scrolling under sheets on a real phone** (Alan's
  device screenshots, mobile Chrome on iPhone — same WebKit engine as Safari).
  Two causes, both device-only (the preview browser can't reproduce touch scroll):
  - Mobile WebKit ignores `overflow: hidden` on body, so open sheets didn't lock the
    page behind them. `Modal` now pins the body with `position: fixed` + a remembered
    scroll offset, restored exactly on close.
  - `.bottom-nav` was centred with `transform: translateX(-50%)`; mobile browsers
    repaint transformed fixed elements late during scroll, making the bar drift.
    Now centred with `left/right: 0` + auto margins — no transform.
- `overscroll-behavior: contain` on the sheet and backdrop stops sheet scrolling from
  chaining into the page.

### v0.6.1 — 2026-07-03
- **The add button is real: standardized add-match form** (`AddMatchSheet`, replaces
  the placeholder). Date (defaults today) / surface segmented control (defaults to the
  last match's surface) / location (defaults likewise) / full-set-scores vs sets-tally
  toggle / per-set inputs with automatic tiebreak fields on 7-6 / optional notes.
- **The form cannot produce bad data**: it builds the candidate dataset via new domain
  helpers `appendMatch` + `serializeDataset` (`src/domain/addMatch.ts`, tested) and runs
  the same `validateDataset` the loader uses; issues render in-sheet. Empty numeric
  fields map to NaN, not 0, so half-filled sets fail loudly.
- **Review step before hand-off**: winner scoreline, surface/location/date, and "H2H
  becomes X—Y" so a mis-entry is caught by eye. Then one tap copies the full updated
  JSON and opens the GitHub web editor (`DATASET_EDIT_URL`) — paste over the file,
  commit, Pages redeploys. Clipboard-blocked browsers get a select-all textarea.
- Modal panels now cap their height and scroll, so long sheets fit small screens.

### v0.6.0 — 2026-07-03
- **Wimbledon skin retuned to the Championships look** (Alan: the cream/ivory base
  didn't read as Wimbledon — go by the official app). Background is now a cool
  near-white, panels pure white, and both pages open with a deep-green **masthead**
  band (gold eyebrow, white type) that bleeds to the shell edges. Gold accent
  desaturated; `theme-color` meta matches the masthead.
- **Liquid-Glass-style material layer**, restrained per Apple's guidance: glass only on
  the floating chrome (bottom nav, modal sheets, FAB specular highlight), never on
  content. New `--material-*` skin tokens + structural `--material-blur` / `--shell-pad`;
  solid-panel fallbacks for `prefers-reduced-transparency` and no-`backdrop-filter`
  browsers. This is the seam a future native app swaps for real platform materials.
- **Scorelines now read winner-first** (tennis convention): new tested domain helper
  `formatWinnerScoreline` — match cards and the detail title show "Andy won 2—1" with
  set lines flipped to match; fixed Alan-left layouts (detail set list, H2H) unchanged.
- Polish: "Astro · 2" no longer wraps in By surface; "Set scores not recorded" is
  smaller and quieter (and shows the winner-first final in the detail view); stat-card
  spacing tightened; remaining hardcoded chrome colours (surface track, match-card
  hover, shadows) moved onto tokens.

### v0.5.3 — 2026-06-30
- **Surface breakdown sheet grew two more rows**: Deciders (close-match record, per
  surface — `surfaceSplit[surface].decidersAlan/decidersOpponent`) and Current run
  (the win streak within just that surface — `OverviewStats.surfaceStreak`, reuses the
  existing streak algorithm filtered to one surface). Both still derived, nothing new
  stored.
- **Fixed modal sheets clipping into the device's rounded screen corners.** Alan
  flagged via screenshot that on a real iPhone, the sheet's bottom corners sat right in
  the curved safe-area zone. `.modal-backdrop` now reserves `env(safe-area-inset-bottom)`
  at the bottom, same pattern `.bottom-nav` / `.app-shell` already used.

### v0.5.2 — 2026-06-30
- **Tap-to-expand stat cards.** Match record / Set record / Win rate / Current streak
  and each By-surface row are now tappable, opening a shared `StatDetailSheet` (built
  on a new `Modal` component extracted from `MatchDetail`). Stat cards expand into a
  by-surface breakdown of that metric; a surface row expands into a by-metric
  breakdown of that surface; Current streak opens a newest-first streak-history list.
  All of it reuses existing derived stats plus two small additions: per-surface set
  tally (`surfaceSplit[surface].setsAlan/setsOpponent`) and `streakHistory` — both
  still derived from raw match scores, nothing new stored.
- **Corner radius unified** to an iOS-style two-tier scale (`--radius-lg` 22px for
  big cards/panels/modals, `--radius-md` 14px for buttons/badges/list chrome), tokens
  in `global.css` `:root`. Pills and circles untouched.
- **FAB centering bug fixed**: the add button had no flex/grid centering, so the "+"
  glyph sat off-center under default button box metrics. Now `display:grid;
  place-items:center`.
- **Accent gold cleaned up**: `--accent` `#c69b48` (read as muddy/brown) → `#d9ad53`
  (cleaner trophy gold), per Alan's call.

### v0.5.1 — 2026-06-30
- Slimmed the bottom nav bar: tighter padding, shorter nav-item min-height, and a
  smaller FAB (62px → 52px) so it takes up noticeably less of the screen on small
  devices. `.app-shell` bottom clearance reduced to match (96px → 78px).

### v0.5.0 — 2026-06-30
- Introduced a **skin token layer** (`src/styles/skins.css`): all chrome colour is now
  CSS custom properties under `[data-skin="…"]`, selected via `data-skin` on `<html>`.
  `global.css` consumes the vars and hardcodes no chrome colour, so future Grand Slam
  skins (Roland-Garros / US Open / Australian Open) are one new block + `data-skin`
  value, zero component changes.
- Shipped the **Wimbledon skin** (default): cream ground, ivy-green ink, gold accent
  (FAB / count pill / streak dot) replacing the old lime `--accent`.
- New **player identity colours** in the dataset: Alan purple `#57298a`, Andy grass
  green `#1e7a45` (was terracotta / grass). Identity colours stay in the dataset, not
  the skin.
- Rebuilt the hero into a **full split court** (`CourtBackdrop`): solid per-player
  halves, full white chalk lines, centre net as the divider, dark "pockets" + heavier
  text shadow behind each score for readability.
- New **liquid-glass app icon** (green→purple glass squircle, glossy tennis-ball orb,
  gold seam); all PNGs re-rasterised from `public/assets/icon*.svg`; service worker
  cache bumped to v4.

### v0.4.0 — 2026-06-29
- V-next redesign: shift from win/loss coloring to player-identity coloring (Alan
  terracotta, Andy grass) across recent form, match cards, and surface bars.
- Court-style hero score background (`CourtBackdrop`); tap-to-open `MatchDetail` modal
  with per-set scores, tiebreaks, and H2H/streak impact (`deriveMatchContext`).
- Replaced the low-signal "Deciders" card with "Win rate" (`deciderRecord` still
  derived, just no longer surfaced).
- Multi-size PWA icons rasterised from `public/assets/icon*.svg`; service worker cache
  bumped to v3.

### v0.3.1 — 2026-06-29
- Fix dataset freshness and validation guardrails.

### v0.3.0 — 2026-06-28
- Surface chart became a two-sided rivalry bar; scoreboard alignment fixes.

### v0.2.1 — 2026-06-28
- Fix GitHub Pages deploy: configure + auto-enable Pages.

### v0.2.0 — 2026-06-28
- Reconcile agent docs with schema v2; route `CLAUDE.md` to `AGENTS.md`.

### v0.1.0 — 2026-06-28
- Initial scaffold: Vite + React + TypeScript tennis head-to-head tracker.
- Added the match fidelity model, real rivalry data (7 Bishop matches, Alan vs Andy),
  renamed opponent to Andy, and domain tests (P1–P3).
