# Edge-case audit: Papersseum redesign/arena working tree

Docs audited: `06` = web/specs/redesign/06-edge-cases.md, `05` = 05-state-matrix.md, `03` = 03-state-machines.md, `TA` = web/specs/2026-10-15-task-analysis.md (sections 1, 5, 6, 7 only).
Paths below are relative to D:\Coding\papersseum. `web/` = web app, `worker/src/papersseum_worker/` = worker (abbreviated `w/`).
Schema fact checked: supabase/migrations contains only the original 12 files. None of asks A1, A4 to A12 exist in SQL yet. Web code for A1, A6, A7, A10, A12 is already written and degrades to "not switched on yet" (web/lib/server/rpc.ts:4,16).
Status key: BUILT, PARTIAL, MISSING (buildable now), NEEDS-DB (ask id from web/specs/redesign/10-db-asks-for-infra-owner.md), OUT-OF-SCOPE.

| Source doc | Edge case or state | Status | Evidence (file:line) | Note |
|---|---|---|---|---|
| 06 Identity | Subdomain email refused (exact domain match) | PARTIAL | web/app/sign-in/page.tsx:33; web/lib/auth-errors.ts:15 | Sign-in states the exact domain, so the policy is visible. Whether subdomains are accepted is decided in `handle_new_user` (SQL), which is unchanged. Changing it is a new ask. |
| 06 Identity | Roll number becomes public name: preview plus one rename on Welcome | NEEDS-DB | web/app/welcome/page.tsx:42-44,47; web/app/me/actions.ts:51-63 | Preview, public/private list and rename form are built. `rename_bot` is not in SQL, so the rename returns "not switched on yet". Ask A6. |
| 06 Identity | Handle collision gets `_a3f9`: show on Welcome, make renameable | NEEDS-DB | web/app/welcome/page.tsx:42 | Name shown on Welcome and in Settings; rename blocked on A6. |
| 06 Identity | Google app in testing mode | OUT-OF-SCOPE | web/app/privacy/page.tsx; web/app/terms/page.tsx | Google Cloud console task. Privacy and terms pages that brand verification needs already exist. |
| 06 Identity | Session expires mid-upload: keep file, show Sign in link | PARTIAL | web/app/me/actions.ts:18; web/app/me/upload-form.tsx:16-17 | Plain text "Your session expired. Sign in again." with no link. Chosen file is reset only on success, but no link/return. Fix: render a `/sign-in?next=/me` link in upload-form.tsx when the message is the session error. |
| 06 Upload | `.ipynb` uploaded: "Export it as .py" hint | MISSING | web/lib/upload-rules.ts:7 | Only "Choose a .py file." Add an `.ipynb` branch in checkFile. |
| 06 Upload | Same file twice: "Identical to v3", no cooldown charged | MISSING | web/lib/upload.ts:16-20,28 | sha256 is computed but only passed to the RPC. Compare against the latest `submissions.sha256` for the bot before storage upload and refuse early (cooldown is only charged inside `api_create_submission`). |
| 06 Upload | Two tabs upload at once: tell the second | PARTIAL | web/lib/upload-rules.ts:38-41; supabase/migrations/20261007100400_submissions_api.sql:36-44 | DB serialises and the second gets the PS004 cooldown copy. No message that another upload just started. Fix in uploadErrorMessage by checking for a very recent submission. |
| 06 Upload | Phone browser: "Best on desktop" note | MISSING | web/app/me/upload-form.tsx:47 | Nothing in the form. Add a small-viewport note. |
| 06 Upload | Upload while worker offline: accept, banner explains | BUILT | web/components/shell/paused-banner.tsx:10-14; web/app/me/page.tsx:71; web/components/me/check-progress.tsx:63 | Global banner says uploads still work; check card goes into paused state. |
| 06 Validation | `import torch` passes scan, fails at reset: say torch unavailable | MISSING | web/app/docs/getting-started/page.tsx:67 | Docs list torch as an allowed import and never say whether the sandbox image has it (TA says only built with `--build-arg TORCH=1`). Confirm with image owner, then edit copy; map the reset error in me/page.tsx:38. |
| 06 Validation | No `class Agent`: "Define a class named Agent", not a crash | PARTIAL | web/app/me/page.tsx:36-40 | `sub.error` printed verbatim ("must define a class named 'Agent'"). Add a friendly mapping in Details. |
| 06 Validation | Passes but plays badly: scorecard and rollback | NEEDS-DB | web/app/me/versions/page.tsx:19,39,50; web/lib/stats/scorecards.ts | Per-version scorecard is built. Rollback ("Make active") is wired but `set_active_submission` does not exist. Ask A7. |
| 06 Validation | Local validate passes, server says too slow: `validate --strict` | OUT-OF-SCOPE | n/a | Python CLI package (papersseum). Web copy at web/app/docs/getting-started/page.tsx:44 already says server is stricter. |
| 06 Validation | Infra fails 3 times: no cooldown charged, Retry button | NEEDS-DB | web/app/me/page.tsx:36-40; supabase/migrations/20261007100400_submissions_api.sql:36-44; w/runner.py:78-82 | Worker already raises (does not reject) on sandbox failure, and UI says "Try uploading again". Cooldown still counts all submissions. Ask A5. No Retry button exists; once A5 ships it is just a re-upload link. |
| 06 Matchmaking | House bots missing: admin warning | MISSING | web/lib/server/admin.ts:37-57 | `listBotsForAdmin` returns `isHouse` but there is no `/admin` page and no check for house bot count. Add the page plus a warning when fewer than 5 active house bots. |
| 06 Matchmaking | New version uploaded mid-queue: show version per match | MISSING | web/lib/queries.ts:216; web/lib/database.types.ts:76 | `match_players.submission_id` exists in schema but getMatch never selects it. Select `submissions(version)` and render vN per seat in web/app/matches/[id]/page.tsx. |
| 06 Matchmaking | Bot banned while queued: say so | MISSING | web/app/matches/[id]/page.tsx:155-158 | Only `/me` says banned (web/app/me/page.tsx:28). Select `bots.banned` in getMatch and annotate the seat. |
| 06 Matchmaking | Backlog over 60: record skipped round, countdown says so | PARTIAL | web/lib/server/arena-status.ts:41-52; web/app/status/page.tsx:20-25,64-68; web/components/next-round.tsx:18 | Skip is inferred and shown on Status. Countdown (`NextRound`) still counts down on every page. Pass `skipped` into NextRound. Exact record is ask A9. |
| 06 Rating | 0 games: "Not rated yet" | PARTIAL | web/components/leaderboard-table.tsx:59 | Built on the leaderboard and Welcome, but profile page shows a number: web/app/bots/[name]/page.tsx:60,57-66. Also 0-game bots are not in the leaderboard view at all until active. |
| 06 Rating | House bot outranks players: marker or tier | PARTIAL | web/components/leaderboard-table.tsx:56; web/app/bots/[name]/page.tsx:50 | Text "house bot" in the Owner column only, hidden in compact mode. No marker in the rank/name column or separate tier. |
| 06 Rating | Equal ratings: tie order games then age | PARTIAL | web/lib/queries.ts:99; supabase/migrations/20261007100200_access_control.sql:8 | View uses `rank()` so ties share a rank, web breaks ties by name. Spec says games then age. Order by games desc, active_since asc in getLeaderboard. |
| 06 Rating | New version inherits Elo: per-version scorecard | BUILT | web/app/me/versions/page.tsx:19-47; web/lib/stats/scorecards.ts | Uses `match_players.submission_id`. |
| 06 Replays | Local engine older than server's: CLI warns on hash mismatch | OUT-OF-SCOPE | n/a | Python CLI. Server hash is shown in footer (web/components/shell/site-footer.tsx:49). |
| 06 Replays | No ffmpeg: in-browser viewer | BUILT | web/components/replay-viewer.tsx:52; web/app/matches/[id]/page.tsx:127-132 | Pyodide replay viewer on the match page. |
| 06 Replays | Tab open overnight: reconnect, refresh, freshness stamp | PARTIAL | web/components/auto-refresh.tsx:46-51,68-76; web/components/live-refresh.tsx:12-14 | Poll+stamp+offline text on leaderboard, bot, status. Home has no stamp (web/app/page.tsx:246). `/matches`, `/matches/[id]`, `/me` use LiveRefresh which is silent on drop and has no stamp or polling fallback. |
| 06 Replays | Times in IST unlabelled | MISSING | web/lib/format.ts:3,22-27 | Times are formatted in Asia/Kolkata but no "IST" label is rendered anywhere. Add the suffix in clockTime/shortDateTime. |
| 06 Operations | Engine hash pinned wrong: live check before saving | MISSING | web/app/admin/actions.ts; supabase/migrations/20261007100500_worker_api.sql:23-25; w/main.py:45 | No admin action to set the hash. Also `claim_job` raising on mismatch is outside the try in `run_one`, so the worker process dies (crash-loop). Fix both: add action comparing against `workers.engine_hash`, and catch the mismatch in worker/main.py with a clear log and backoff. |
| 06 Operations | Worker VM preempted: lease expiry, banner after 5 min | BUILT | web/lib/server/arena-status.ts:5,38; web/components/shell/paused-banner.tsx:7,17-46 | Lease requeue is DB (core migrations); banner threshold is 300000 ms. |
| 06 Operations | Failed match never retried: admin Retry | NEEDS-DB | web/app/admin/actions.ts:45-54; web/lib/server/admin.ts:59-80 | Action and loader exist. `admin_requeue_job` is not in SQL. Ask A12. No `/admin` page to host the button (MISSING in web). |
| 06 Operations | Outage during the final: extend and announce | NEEDS-DB | w/final.py:1-85; web/lib/season-phase.ts:1-32 | No final-extension state anywhere; needs season dates and a way to start the final round. Ask A8 and A11. |
| 06 Added | Realtime quota exhausted: public pages poll, "Live updates reconnecting" | PARTIAL | web/components/live-refresh.tsx:12-14; web/components/auto-refresh.tsx:46 | Polling exists for leaderboard, bot, status, home. `/matches` and `/matches/[id]` still subscribe. No "reconnecting" text or status callback on `.subscribe()`. |
| 06 Added | Old match frames not drawn: "Preparing replay" then play, static board on failure | PARTIAL | web/components/replay-viewer.tsx:30-37,247-251 | Viewer replays in browser with Retry and Download, so no pre-render wait. No static final board fallback on error (error text only), no "Preparing replay" wording. |
| 06 Added | More players than one worker serves: record skipped, alert organiser | PARTIAL | web/lib/server/arena-status.ts:41-52 | Inferred skip reason on Status only. No organiser alert, no admin page. Exact record is ask A9. |
| 06 Added | Supabase free project paused | OUT-OF-SCOPE | n/a | Ops (run on Pro). Status route returns 503 and page shows "Couldn't read the arena status" (web/app/api/status/route.ts:5). |
| 06 Added | Email cap reached: inbox works, log dropped emails | BUILT | w/notify.py:19-27,55-57 | DailyCap(90) logs "email cap reached" and returns; inbox is DB-side. |
| 05 Home | Loading: static ruled rows per section | PARTIAL | web/app/page.tsx:203-211 | Roster fallback is `null`, stats fallback is an empty div. No ruled rows. |
| 05 Home | Empty: "No matches yet. First round at 14:45" + Enter CTA | MISSING | web/app/page.tsx (no match list or empty state); web/components/match-list.tsx:30-37 | Home is a marketing page; no recent-matches section with an empty state. Matches page has one. |
| 05 Home | Error: per section "Couldn't load X" + Try again | PARTIAL | web/app/page.tsx:202,207; web/components/load-boundary.tsx:7-12 | Both boundaries on home use `quiet`, so they render nothing on error (no message). |
| 05 Home | Partial: sections load independently | BUILT | web/app/page.tsx:202-211 | Independent Suspense and LoadBoundary. |
| 05 Home | Stale: "Updated 20 s ago", paused banner | PARTIAL | web/app/page.tsx:246; web/components/shell/site-header.tsx:46 | Paused banner global and built. `<AutoRefresh />` has no `stamp`. |
| 05 Home | In progress: live board, next-round countdown | BUILT | web/app/page.tsx:41,55; web/components/next-round.tsx:7-25 | Replay board plus countdown. |
| 05 Home | Permission: public | BUILT | web/app/page.tsx:28 | No gate. |
| 05 Leaderboard | Loading: 8 ruled rows | BUILT | web/app/leaderboard/page.tsx:37 | |
| 05 Leaderboard | Empty: "Be the first on the ladder" + Upload CTA | MISSING | web/components/leaderboard-table.tsx:28 | Plain "No bots on the ladder yet." Use EmptyState (web/components/ui/empty-state.tsx) with Upload link. |
| 05 Leaderboard | Error: retry inside the table block | BUILT | web/app/leaderboard/page.tsx:36; web/lib/queries.ts:99-100 | Query throws on error so it cannot render as empty (check() at queries.ts:23). |
| 05 Leaderboard | Partial: house bots marked, 0-game "Not rated yet" | PARTIAL | web/components/leaderboard-table.tsx:56,59 | See 06 Rating rows. |
| 05 Leaderboard | Stale: freshness stamp, polls every 30 s | BUILT | web/app/leaderboard/page.tsx:26; web/components/auto-refresh.tsx:46 | |
| 05 Leaderboard | Permission: public | BUILT | web/app/leaderboard/page.tsx | |
| 05 Matches | Loading: 10 ruled rows | BUILT | web/app/matches/page.tsx:22 | |
| 05 Matches | Empty: "First round starts at 14:45 IST" | PARTIAL | web/components/match-list.tsx:30-37 | Time shown via clockTime without the "IST" label. |
| 05 Matches | Error: retry inside list | BUILT | web/app/matches/page.tsx:21 | |
| 05 Matches | Partial: deleted bot shown as "deleted bot" | BUILT | web/components/matches/match-row.tsx:14 | |
| 05 Matches | Stale: freshness stamp | MISSING | web/app/matches/page.tsx:29 | Uses LiveRefresh only; no AutoRefresh stamp. Swap in `<AutoRefresh stamp />` (public pages should poll per redesign rule 3). |
| 05 Matches | In progress: Waiting and Playing chips refresh on poll | PARTIAL | web/lib/format.ts:80-81; web/app/matches/page.tsx:29 | Chips exist; refresh is realtime not poll, silent on drop. |
| 05 Match | Loading: rows plus viewer frame at final size | PARTIAL | web/app/matches/[id]/page.tsx:174 | Seven ruled rows, no reserved viewer frame, so layout shifts when the viewer mounts. |
| 05 Match | Error: replay failed, static final board + Download | PARTIAL | web/components/replay-viewer.tsx:30-37,251; web/app/matches/[id]/page.tsx:140 | Error text and Retry only for fetch/engine; no static final board. Download link is always present. |
| 05 Match | Partial: crashed seat shows its reason | NEEDS-DB | web/app/matches/[id]/page.tsx:67; w/main.py:36-37; w/runner.py:109-110 | UI says only "crashed". Worker already sends `status` and `error` per seat, but `match_players.status/error` columns and the `complete_match` read do not exist. Ask A4. |
| 05 Match | Stale: polls while queued or running | PARTIAL | web/app/matches/[id]/page.tsx:157 | Realtime only, filtered to this match. No polling fallback. |
| 05 Match | In progress: "Not finished yet" + seat list; "Preparing replay" | PARTIAL | web/app/matches/[id]/page.tsx:155-158 | Notice and seat list built. "Preparing replay" absent (viewer computes client-side). |
| 05 Match | Failed: "Couldn't be played: <reason>" | MISSING | web/app/matches/[id]/page.tsx:161-166; web/lib/queries.ts:178,225 | `matches.error` is selected into `match.error` but never rendered. Print `match.error` under the notice. Also listed in 03 C2 and TA section 7. |
| 05 Bot profile | Loading: 8 ruled rows | BUILT | web/app/bots/[name]/page.tsx:117 | |
| 05 Bot profile | Empty: "No matches yet. Next round 14:45" | PARTIAL | web/app/bots/[name]/page.tsx:74 | "No matches yet." without next-round time. |
| 05 Bot profile | Error: retry per block | PARTIAL | web/app/bots/[name]/page.tsx:114 | One boundary around the whole page, not per block. |
| 05 Bot profile | Partial: "a deleted account" owner | BUILT | web/app/bots/[name]/page.tsx:50 | |
| 05 Bot profile | Stale: freshness stamp | BUILT | web/app/bots/[name]/page.tsx:110 | |
| 05 Bot profile | Renamed bot's old link keeps working | NEEDS-DB | web/app/bots/[name]/page.tsx:35-38 | Web calls `resolve_bot_name`; function absent. Ask A6. |
| 05 My bot | Loading: 6 ruled rows | BUILT | web/app/me/page.tsx:155 | |
| 05 My bot | Empty: "Upload your first bot" + Quickstart link | MISSING | web/app/me/page.tsx:116 | Plain "No uploads yet." with no link to /docs/getting-started. Also TA 5. |
| 05 My bot | Error: retry per block | PARTIAL | web/app/me/page.tsx:154 | Single boundary for the whole content; check card has its own fallback (me/page.tsx:60-62). |
| 05 My bot | Partial: reports missing for some matches | MISSING | n/a | No per-match report strip on /me. Depends on report work (03 C2). |
| 05 My bot | Stale: paused banner with Status link | BUILT | web/components/shell/paused-banner.tsx:40-44; web/components/me/check-progress.tsx:96 | |
| 05 My bot | In progress: Checking with stage and queue position (realtime) | BUILT | web/lib/server/check-progress.ts:19-43; web/components/me/check-progress.tsx:35-48; web/app/me/page.tsx:145 | Stage, "N ahead of you", live via LiveRefresh. |
| 05 My bot | Permission: signed out goes to sign-in then back | BUILT | web/app/me/page.tsx:80 | Redirect with `next=/me`; callback honours it (web/app/auth/callback/route.ts:35-39). |
| 05 Upload | Inline field errors; server refusals with reason and next step | BUILT | web/lib/upload-rules.ts:6-45; web/app/me/upload-form.tsx:36-38,57-60 | Empty, over 1 MB, wrong type, not UTF-8, PS001, PS003, PS004. Storage-down and missing-bot still share a generic message (web/lib/upload.ts:31,42). |
| 05 Upload | Offline: submit disabled with the reason | MISSING | web/app/me/upload-form.tsx:54 | No `navigator.onLine` check. |
| 05 Upload | In progress: "Uploading…" fixed width, `aria-disabled` | PARTIAL | web/app/me/upload-form.tsx:54-56; web/components/ui/button.tsx:17,98 | Uses native `disabled` and a width-changing label. Shared Button already supports `pending` with aria-disabled; swap it in. |
| 05 Upload | Permission: Closed and Banned replace the form | BUILT | web/app/me/page.tsx:106-112 | |
| 05 Versions | Loading ruled rows | BUILT | web/app/me/versions/page.tsx:59 | |
| 05 Versions | Empty: "No uploads yet" + CLI quickstart | PARTIAL | web/app/me/versions/page.tsx:20 | Text only, no CLI quickstart link. |
| 05 Versions | Error: retry | PARTIAL | web/app/me/versions/page.tsx:58-60 | No LoadBoundary, so a failed read hits the route error page. |
| 05 Versions | Partial: over 50 versions paginate | PARTIAL | web/lib/queries.ts:382 | Hard `.limit(50)`; older versions silently disappear, no pager. |
| 05 Versions | In progress: Checking row updates live | MISSING | web/app/me/versions/page.tsx | No LiveRefresh on this page (only on /me overview, me/page.tsx:145). |
| 05 Versions | Permission: owner only | BUILT | web/lib/me.ts; web/app/me/versions/page.tsx:15 | `requireMyBot`. |
| 05 Diagnostics | Whole screen (loading, empty "No errors in your last 20 matches", error, report pending) | NEEDS-DB | web/app/me/layout.tsx; web/components/me/me-nav.tsx:8-14 | No Diagnostics route or tab exists. Per-seat reasons need A4; a crashed/strikes-only version could be built now. |
| 05 Sign in | States: 4 coded errors | BUILT | web/lib/auth-errors.ts:3-27; web/app/sign-in/page.tsx:24-31 | domain, cancelled, expired, failed. |
| 05 Sign in | In progress: "Opening Google…" | BUILT | web/components/sign-in-button.tsx | Per TA 5 (confirmed present). |
| 05 Sign in | Permission: signed in redirects to `next` | BUILT | web/app/sign-in/page.tsx:17; web/lib/redirect.ts:4 | `safeNext` sanitises `//evil.com`. |
| 05 Status | Loading ruled rows | PARTIAL | web/app/status/page.tsx:80 | Spinner (CellLoader), not ruled rows. |
| 05 Status | Empty: "All systems running" | PARTIAL | web/app/status/page.tsx:10-15 | Shows "Idle" or "Running" text; no literal all-clear state. |
| 05 Status | Error: "Status unavailable", never fake green | BUILT | web/app/status/page.tsx:34-40; web/app/api/status/route.ts:5 | Error block and 503. |
| 05 Status | Stale: auto-refresh every 30 s | BUILT | web/app/status/page.tsx:79 | |
| 05 Status | In progress: incident plus expected resume | PARTIAL | web/app/status/page.tsx:12-13,64-68 | Paused and skipped text; no expected-resume time. |
| 05 Admin | Entire screen (loading, empty "No failed matches", errors, pending, admins-only Not found) | MISSING | web/app/admin/actions.ts; web/lib/server/admin.ts:26-80 | Known: no `/admin` page. Loaders, actions, `requireAdmin` exist. Not-found for non-admins must be done in the page. |
| 05 Rules | Query error never renders as empty | BUILT | web/lib/queries.ts:19-34 | `check()` throws; boundaries show "Couldn't load". Admin loaders return `Result`. |
| 05 Rules | Retry keeps error block mounted until resolved | PARTIAL | web/components/load-boundary.tsx:9-12 | Uses `catchError` retry; the Status error uses a plain link (web/app/status/page.tsx:38). |
| 05 Rules | No enter animations replayed on poll | BUILT | web/app/template.tsx; web/lib/motion.ts | Not individually verified, assumed from motion tokens. Low confidence. |
| 05 Rules | Pending button keeps width, `aria-disabled` | PARTIAL | web/components/submit-button.tsx:22; web/app/me/upload-form.tsx:54 | Upload form and SubmitButton use `disabled`. ActionForm uses the good Button. |
| 05 Rules | Status colour paired with text | BUILT | web/components/ui/status.tsx | Status takes a label. |
| 05 Rules | Times labelled IST | MISSING | web/lib/format.ts:3,22-27 | See 06 Replays. |
| 03 C1 | Upload accepted: "Version N uploaded. It's being checked now." | BUILT | web/app/me/actions.ts:30 | |
| 03 C1 | pending: "Checking…" plus queue position | BUILT | web/lib/server/check-progress.ts:37-42; web/components/me/check-progress.tsx:42-46 | |
| 03 C1 | validating: stage (scan, then test match) | PARTIAL | web/components/me/check-progress.tsx:56-61 | Stage is queued vs checking; the scan and test-match steps are a static label, not live. |
| 03 C1 | stuck (older than 10 min): Status link | BUILT | web/components/me/check-progress.tsx:13,52,96 | Plus immediate paused state at me/page.tsx:71. |
| 03 C1 | active: "Active, playing on the ladder" | BUILT | web/app/me/page.tsx:27-28 | |
| 03 C1 | superseded: "Replaced by vN" | PARTIAL | web/app/me/page.tsx:29-30 | Says "replaced by a newer version", not the number. |
| 03 C1 | rejected: up to 20 violations with line numbers and fix hint | PARTIAL | web/app/me/page.tsx:20,32-52 | Cap of 20 and line numbers built. Fix hints not built. |
| 03 C1 | rejected: could not run, no cooldown, Retry | NEEDS-DB | web/app/me/page.tsx:36-40 | Ask A5. |
| 03 C1 | Make active (owner rollback; re-validate if hash changed) | NEEDS-DB | web/app/me/actions.ts:65-81; web/app/me/versions/page.tsx:39-55 | Fully wired including "revalidating" copy. Ask A7. |
| 03 C1 | Transition lease lost to pending | BUILT | supabase/migrations/20261007100500_worker_api.sql; w/main.py:62-76 | DB lease expiry. |
| 03 C1 | Transition pending to stuck (10 min) and back | BUILT | web/components/me/check-progress.tsx:52 | Clears when the row changes. |
| 03 C2 | queued / running / done labels | BUILT | web/lib/format.ts:79-84 | |
| 03 C2 | Scheduled: versions pinned, seed drawn | BUILT | supabase/migrations/20261007100600_matchmaking.sql; web/app/matches/[id]/page.tsx:118 | Seed is shown. |
| 03 C2 | report computed: deaths, coverage curve, errors per seat | PARTIAL | w/main.py:32-40; web/app/matches/[id]/page.tsx:62-68 | Coverage, deaths, strikes shown. No coverage curve and no per-seat error (A4) or report step in the worker. |
| 03 C2 | owners notified: inbox plus email if opted in | NEEDS-DB | w/notify.py:70-97; web/app/me/inbox/page.tsx:15-26; web/app/me/actions.ts:96-103 | Worker, inbox, settings toggle and mark-read are built; `internal.notify_validation/notify_match`, notifications table and `email_opt_in` absent. Ask A10. |
| 03 C2 | Attempts left? 3 attempts then failed | BUILT | supabase/migrations/20261007100500_worker_api.sql; w/main.py:62-76 | max_attempts in jobs; progress card shows attempts (check-progress.tsx:85). |
| 03 C2 | failed: reason rendered | MISSING | web/app/matches/[id]/page.tsx:161-166 | See 05 Match, Failed. |
| 03 C2 | Organiser retry from /admin/matches | NEEDS-DB | web/app/admin/actions.ts:45-54 | Ask A12; also no page. |
| 03 C3 | Draft: dates set | NEEDS-DB | web/lib/queries.ts:66-70 | `getSeasonDates` returns nulls with a comment. Ask A8. |
| 03 C3 | Open: uploads, round every 15 min | BUILT | web/app/me/page.tsx:86; web/components/next-round.tsx | Exists as `frozen = false`. |
| 03 C3 | Closing soon: T-24 h banner and email | NEEDS-DB | web/lib/season-phase.ts:6-19 | Phase logic is written and tested but not imported by any component. Needs dates (A8) and email (A10); banner component is MISSING in web. |
| 03 C3 | Uploads closed: frozen, ladder keeps playing | BUILT | web/app/me/page.tsx:108; web/app/admin/actions.ts:11-26 | |
| 03 C3 | Final round | NEEDS-DB | w/final.py:36-47 | Worker can rank a final round; no way to start one. Ask A11. |
| 03 C3 | Final standings: winners announced | NEEDS-DB | w/final.py:58-61 | `record_final_standings` absent and no results page. Ask A11. |
| 03 C3 | Archived: read-only, linked from /season | NEEDS-DB | n/a | Known: no /season page. Needs A8 and A11. |
| 03 C3 | Paused: no heartbeat, banner on every page | BUILT | web/components/shell/site-header.tsx:46; web/lib/server/arena-status.ts:38 | |
| 03 C3 | Final extended | NEEDS-DB | n/a | Ask A8 and A11. |
| TA 1 #1 | "Checking..." forever | BUILT | web/components/me/check-progress.tsx:13,52,96; web/components/shell/paused-banner.tsx | Stuck state and worker freshness now exist. Copy at web/app/me/page.tsx:26 still says "usually a few minutes" unconditionally. |
| TA 1 #2 | No way to watch your own match | BUILT | web/components/replay-viewer.tsx; web/app/matches/[id]/page.tsx:127-132 | |
| TA 1 #3 | Ladder errors invisible | NEEDS-DB | w/runner.py:109-110 | Same as 05 Match partial. Ask A4. |
| TA 1 #4 | Bad version replaces good, no way back | NEEDS-DB | web/app/me/versions/page.tsx:50 | Ask A7. |
| TA 1 #5 | Cooldown counts platform faults | NEEDS-DB | supabase/migrations/20261007100400_submissions_api.sql:36-40 | Ask A5. |
| TA 1 #7 | Trained weights cannot be submitted | NEEDS-DB | web/app/docs/getting-started/page.tsx:71-73; w/storage.py:16 | Worker stages a single `.py` per sha256 and bucket restricts types (supabase/migrations/20261007100800_storage.sql:8). Needs bucket and submissions change. New ask. |
| TA 1 #8 | Season has no end in the product | NEEDS-DB | web/lib/queries.ts:66-70 | Ask A8 and A11. |
| TA 1 #9 | Organisers have no tools | PARTIAL | web/app/admin/actions.ts:11-54; web/lib/server/admin.ts | Freeze, ban, requeue actions built; no page, no engine-hash, games-per-round, or worker health UI. |
| TA 1 #9b | Banned users and no-bot users see "Contact the organisers." with no contact | MISSING | web/app/me/page.tsx:83,107; web/app/welcome/page.tsx:35 | No email or link named. Add a contact address from config. |
| TA 1 #10 | Page lies when realtime drops or rounds skip | PARTIAL | web/components/auto-refresh.tsx; web/components/next-round.tsx:18 | See 06 Replays and 06 Matchmaking rows. |
| TA 5 | Page error ("Something went wrong") says nothing about what failed | PARTIAL | web/app/error.tsx:8-13 | Still generic and no Home link. Add which page failed and a Home link. |
| TA 5 | Sign-in loading renders nothing | PARTIAL | web/app/sign-in/page.tsx:54 | Suspense fallback is `null`. |
| TA 5 | Frozen season: home countdown hidden | BUILT | web/app/page.tsx:55; web/app/leaderboard/page.tsx:14 | Home shows "Frozen". |
| TA 5 | No JS: upload button disabled until hydration | PARTIAL | web/app/me/upload-form.tsx:54 | Intentional (`hydrated` gate); no noscript note. |
| TA 5 | /matches bad page number falls back to page 1 | BUILT | web/app/matches/page.tsx:13 | |
| TA 6.1 | Local part under 2 chars / unicode / long local part yields unrecognisable handle | NEEDS-DB | supabase/migrations/20261007100300_signup.sql | Derived in `handle_new_user`. Rename (A6) is the mitigation. |
| TA 6.1 | `next` tampering | BUILT | web/lib/redirect.ts:4 | |
| TA 6.1 | Profile exists but bot row doesn't: names a contact | PARTIAL | web/app/me/page.tsx:83 | Message present, no contact. |
| TA 6.1 | localhost vs 127.0.0.1 session | BUILT | web/app/auth/callback/route.ts:7-14 | Dev origin fix. |
| TA 6.2 | Wrong extension, empty, over 1 MB, binary | BUILT | web/lib/upload-rules.ts:6-12; web/lib/upload.ts:24-26 | |
| TA 6.2 | Double-click Upload | BUILT | web/app/me/upload-form.tsx:54; supabase/migrations/20261007100400_submissions_api.sql | Disabled while pending, DB serialises. |
| TA 6.2 | Upload as season freezes | BUILT | web/lib/upload-rules.ts:34-35; web/lib/upload.ts:48-53 | PS001 and stored file cleaned up. |
| TA 6.2 | Storage down vs no bot row: one generic message | PARTIAL | web/lib/upload.ts:31,42 | Same GENERIC_UPLOAD_ERROR for both. Split the copy. |
| TA 6.3 | Disallowed import, builtin, numpy.load, syntax error | BUILT | web/app/me/page.tsx:32-52 | Printed from `violations`; messages are authored in the Python package. |
| TA 6.3 | reset over 2 s, slow act, bad return | BUILT | w/runner.py:78-82 | Validation messages come from papersseum.sandbox. |
| TA 6.3 | Worker dies mid-validation: user sees something different | BUILT | web/components/me/check-progress.tsx:85-94 | Attempts line shown when attempts above 1. |
| TA 6.4 | Zero players, 1 to 4 players, N not multiple of 5 | BUILT | supabase/migrations/20261007100600_matchmaking.sql; web/components/match-list.tsx:30 | Matchmaking in SQL; empty copy on web. |
| TA 6.4 | One bot crashes mid-match: owner learns why | NEEDS-DB | web/app/matches/[id]/page.tsx:67 | Ask A4. |
| TA 6.4 | Engine hash set wrongly: nobody told | MISSING | w/main.py:45 | See 06 Operations. Worker should log and heartbeat a visible error state; status page could show "engine mismatch" from `workers.engine_hash` vs `season.engine_hash`. |
| TA 6.5 | 200 or more bots: leaderboard pagination and test | MISSING | web/lib/queries.ts:99-100; web/components/leaderboard-table.tsx:25 | No pagination or limit on the full table and no 200-row test. |
| TA 6.5 | Very long bot name (24 chars) at narrow widths | MISSING | web/components/leaderboard-table.module.css | No test or truncation evidence. Names are now up to 32 chars (web/lib/bot-name.ts:2). |
| TA 6.5 | Only one match per 15 min: raise `games_per_round` | OUT-OF-SCOPE | supabase/migrations/20261007100600_matchmaking.sql | Ops/season config, no web control. Admin page could expose it (web, schema column exists). |
| TA 6.6 | Home replay fails to load: static board stays | BUILT | web/components/board-replay.tsx | Per TA, unchanged. |
| TA 6.7 | Countdown during a skipped round is wrong | PARTIAL | web/components/next-round.tsx:18; web/lib/server/arena-status.ts:41-52 | Server knows `skipped`; NextRound does not use it. |
| TA 7 | "Elo decides who's on top when the season ends" with no end | NEEDS-DB | web/app/playground/[name]/hero/lineup.tsx:77 | Copy lives in the playground only now; real copy depends on A8. |
| TA 7 | "usually a few minutes" unbounded | PARTIAL | web/app/me/page.tsx:26 | Row copy is unconditional; the check card handles the stuck case. |
| TA 7 | "Validation could not run. Try uploading again." blocked by cooldown | NEEDS-DB | web/app/me/page.tsx:36-40 | Ask A5. |
| TA 7 | "Contact the organisers." names no contact | MISSING | web/app/me/page.tsx:83,107 | See TA 1 #9b. |
