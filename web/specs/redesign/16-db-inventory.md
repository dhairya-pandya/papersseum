# Papersseum DB touchpoint inventory

Branch redesign/arena, working tree audit. Paths relative to D:\Coding\papersseum. Migrations = supabase/migrations/ (12 files, latest 20261015100000_repeat_lobbies.sql). No migration implements any of A1-A12.

Client key: SRV = server client (cookie session, publishable key, RLS applies; web/lib/supabase/server.ts). BRW = browser client (publishable key; web/lib/supabase/browser.ts). ADM = admin client (SUPABASE_SECRET_KEY, bypasses RLS; web/lib/supabase/admin.ts, server-only).

## 1. Tables and views (web)

| Table / view | Columns used | R/W | Client | file:line |
|---|---|---|---|---|
| season | name, frozen, engine_hash, allowed_email_domain, submission_cooldown (id=1) | R | SRV | web/lib/queries.ts:51 |
| season | frozen | R | SRV | web/lib/queries.ts:69 (getSeasonDates; unused by any page) |
| season | allowed_email_domain | R | SRV | web/app/auth/actions.ts:13 |
| season | id | R | ADM | web/app/admin/actions.ts:15 |
| season | frozen | W (update) | ADM, admin-gated | web/app/admin/actions.ts:20 |
| season | frozen, max_backlog | R | ADM | web/lib/server/arena-status.ts:73 |
| profiles | handle | R | SRV | web/lib/queries.ts:77 |
| profiles | handle (embedded via bots) | R | SRV | web/lib/queries.ts:272 |
| leaderboard (view) | select * (rank, bot_id, name, handle, is_house, elo, games, sigma, conservative, active_version) | R | SRV | web/lib/queries.ts:99 |
| leaderboard | bot_id (count) / rank, conservative, sigma / rank | R | SRV | web/lib/queries.ts:119, 280, 343 |
| matches | id (count), status | R | SRV | web/lib/queries.ts:120 |
| matches | id, round_id, status, created_at, finished_at + embed match_players(slot, placement, coverage, crashed, bots(name,is_house)) | R | SRV | web/lib/queries.ts:157 |
| matches | id, round_id, seed, status, error, replay_path, created_at, started_at, finished_at + match_players(slot, placement, coverage, deaths, strikes, crashed, elo_before, elo_after, bots(name,is_house)) | R | SRV | web/lib/queries.ts:215 |
| bots | id, name, is_house, banned, elo, games, active_version, active_since + profiles(handle) | R | SRV | web/lib/queries.ts:272 |
| bots | id, name, banned, active_version (by owner_id) | R | SRV | web/lib/queries.ts:338 |
| bots | id (by owner_id) | R | ADM | web/lib/upload.ts:28 |
| bots | id, name, is_house, banned, elo, games, active_version | R | ADM, admin-gated | web/lib/server/admin.ts:41 |
| bots | banned | W (update) | ADM, admin-gated | web/app/admin/actions.ts:34 |
| bots | count where is_house=false, banned=false, active_submission_id not null | R | ADM | web/lib/server/arena-status.ts:74 |
| match_players | match_id, placement, coverage, elo_before, elo_after + matches!inner(status, finished_at) (by bot_id) | R | SRV | web/lib/queries.ts:313 |
| match_players | match_id, slot, submission_id, placement, coverage, crashed, elo_before, elo_after + matches!inner + submissions(version) | R | SRV | web/lib/queries.ts:416 |
| match_players | match_id, slot, placement, bots(name,is_house) | R | SRV | web/lib/queries.ts:433 |
| submissions | id, version, status, error, violations, created_at (own, via RLS) | R | SRV | web/lib/queries.ts:378 |
| admins | user_id | R | ADM | web/lib/server/admin.ts:29 (requireAdmin) |
| jobs | id, kind, match_id, submission_id, last_error, attempts, created_at, finished_at where status=failed | R | ADM, admin-gated | web/lib/server/admin.ts:63 (no page calls it) |
| jobs | count by kind=match, status queued/running | R | ADM | web/lib/server/arena-status.ts:70-71 |
| jobs | id, status, attempts, max_attempts; count of queued validate jobs with lower id | R | ADM | web/lib/server/check-progress.ts:20, 34 |
| workers | last_seen (latest) | R | ADM | web/lib/server/arena-status.ts:69 |
| rounds | created_at (latest) | R | ADM | web/lib/server/arena-status.ts:72 |
| storage bucket agents (private) | upload / remove | W | ADM | web/lib/upload.ts:38, 53 |
| storage bucket replays (public) | public URL read, no client call | R | none (plain URL) | web/lib/queries.ts:249 |

### Columns the code expects that are NOT in migrations

Grep of supabase/migrations for appearance, opens_at, closes_at, final_at, round_skips, final_standings, email_opt_in, bot_name_aliases, notifications, match_players.status/error: zero hits.

| Missing | Where the code references it | Behaviour when missing |
|---|---|---|
| bots.appearance (A1) | web/lib/character/for-bot.ts:5 takes optional `appearance`; every caller passes only `{ name }` (app/me/page.tsx:62, app/welcome/page.tsx:32, components/bot-tag.tsx:8, home/roster-marquee.tsx:16, leaderboard-podium.tsx:17, matches/match-row.tsx:17, profile-hero.tsx:7). No query selects it. web/app/me/forge/page.tsx:12 hardcodes `saved={null}` | Hidden. Character is derived from bot name (genomeFromSeed). Forge keeps the design in the browser. No error. After A1 ships, the web must ALSO add `appearance` to the select lists (queries.ts:157, 215, 272, leaderboard) and pass it to characterFor; none of that is wired yet |
| season.opens_at / closes_at / final_at (A8) | web/lib/queries.ts:65-70 comment says to add them later; getSeasonDates returns nulls. web/lib/season-phase.ts takes SeasonDates; no page imports getSeasonDates | Hidden. Not selected, so no error. Countdown and phase UI cannot show real dates |
| match_players.status, match_players.error (A4) | Not selected anywhere in web. Worker already sends them (worker/src/papersseum_worker/main.py:45-46) | Ignored by complete_match (jsonb_to_recordset in migration 20261007100500:207 lists only slot, placement, coverage, deaths, strikes, crashed, score, elo_after; extra keys are dropped silently). Web shows `crashed` boolean only |
| round_skips (A9) | Not referenced. web/lib/server/arena-status.ts infers skips from the gap since last rounds.created_at, season.frozen, queue vs max_backlog, active player count | Degrades to inference, assumes a 15 minute cron boundary (matches cron '*/15 * * * *' in 20261007100900) |
| final_standings (A11) | No web reader at all (grep: none) | No final-results page exists yet; nothing breaks |
| notifications table + profiles.email_opt_in (A10) | Read only through RPC my_notifications; no direct table select; no browser Realtime subscription on notifications (LiveRefresh only allows bots, submissions, matches: web/components/live-refresh.tsx:9) | Inbox shows "not switched on" (available=false). The A10 note "/me listens (Realtime)" is NOT implemented in the web |

Other schema observations:
- Existing publication supabase_realtime includes bots, submissions, matches only (20261007100900:5). notifications and final_standings would need adding.
- RLS grant on bots: anon + authenticated can select ALL columns including owner_id and banned (access_control.sql:47-53). Adding bots.appearance is automatically public; fine. profiles.email_opt_in would ALSO be publicly readable because profiles has `public read` select to anon with using(true) and a table-level grant: put email_opt_in in a separate table or revoke column select, otherwise it leaks to anon.

## 2. RPC / SQL functions

| Function | Args | Called by | file:line | In migrations? | When missing |
|---|---|---|---|---|---|
| api_create_submission | p_user_id, p_submission_id, p_storage_path, p_sha256, p_size_bytes | web upload, ADM (service_role only grant) | web/lib/upload.ts:45 | YES (20261007100400) | n/a |
| rename_bot | p_new_name | web action renameBot, SRV (user JWT) | web/app/me/actions.ts:55 | NO (A6) | callRpc classifies PGRST202/42883 as "unavailable": UI message "This isn't switched on yet. It needs a database update from the organisers." Maps 23505 and PS005 to custom text |
| resolve_bot_name | p_name | bots/[name] page when getBot returns null, SRV (anon ok) | web/app/bots/[name]/page.tsx:36 | NO (A6) | Silent: alias.ok false, falls to notFound() (404). Old links 404 |
| set_active_submission | p_submission | action setActiveSubmission, SRV | web/app/me/actions.ts:72 | NO (A7) | "unavailable" message. Maps PS006, PS004. Expects returned `{status: 'active'|'revalidating'}` (a table-returning function returns an array row via supabase-js; see risks) |
| set_bot_appearance | p_appearance (jsonb) | action saveAppearance, SRV | web/app/me/actions.ts:96 | NO (A1) | "unavailable" message |
| set_email_opt_in | p_opt_in | action setEmailOptIn, SRV | web/app/me/actions.ts:107 | NO (A10) | "unavailable" message |
| mark_notifications_read | p_ids (bigint[]) | action markNotificationsRead, SRV | web/app/me/actions.ts:117 | NO (A10) | returns the unavailable failure; component components/me/mark-read.tsx ignores or shows it |
| my_notifications | p_limit | getNotifications, SRV | web/lib/queries.ts:476 | NO (A10) | reason "unavailable" gives `available:false`, items [] (inbox renders not switched on). Other errors give inline error message |
| admin_requeue_job | p_job | action requeueJob, ADM after requireAdmin | web/app/admin/actions.ts:49 | NO (A12) | "unavailable" message. Maps PS007 |

callRpc (web/lib/server/rpc.ts:23): NOT_DEPLOYED codes = PGRST202, PGRST204, PGRST205, 42883, 42P01, 42703 -> `unavailable` (UNAVAILABLE_MESSAGE). 42501 -> forbidden. 23505 -> conflict. Any PSxxx -> "invalid" with the DB message. Everything else -> generic message plus console.error. Uses an untyped `client.rpc as unknown as RpcFn` cast (disclosed in the file; remove after database.types.ts is regenerated; types file currently only contains api_create_submission).

Worker calls (psycopg, DATABASE_URL role, internal schema):

| Function | Args | file:line | In migrations? | When missing |
|---|---|---|---|---|
| internal.claim_job | worker_id, engine_hash | worker/src/papersseum_worker/db.py:11 | YES | n/a |
| internal.heartbeat | 4 args | db.py:17 | YES | n/a |
| internal.complete_validation | job, worker, ok, error, violations, engine_hash | db.py:23 | YES | n/a |
| internal.fail_job | job, worker, error[:2000] | db.py:29 | YES | n/a |
| internal.lock_match_bots | match_id | db.py:35 | YES | n/a |
| internal.complete_match | job, worker, players jsonb, replay_path, engine_hash | db.py:39 | YES (ignores status/error keys) | n/a |
| internal.notify_validation | submission_id | worker/src/papersseum_worker/notify.py:73 via main.py:21 | NO (A10) | Caught psycopg UndefinedFunction, logs a warning once, job continues |
| internal.notify_match | match_id | notify.py:73 via main.py:53 | NO (A10) | Same: warn once, continue. Any other exception is logged and swallowed |
| internal.record_final_standings | round_id, standings jsonb | worker/src/papersseum_worker/final.py:59 (CLI papersseum-final --write) | NO (A11) | NOT handled: psycopg UndefinedFunction propagates, CLI exits with a traceback. Dry run (no --write) works |
| (not called anywhere) internal.schedule_final_round | n/a | no caller in web or worker | NO | A11 says "yours to design"; nothing expects a name |

Worker raw SQL reads (final.py:25-39): public.rounds(kind), public.matches(round_id, status, id), public.match_players(match_id, bot_id, placement), public.bots(id, name). All exist.

Existing but unused-by-app SQL: internal.schedule_round, requeue_expired, mark_job_failed, lobby_key, lobby_played, handle_new_user (trigger on auth.users). pg_cron jobs: schedule_round every 15 min, requeue_expired every minute.

## 3. Worker (worker/src/papersseum_worker)

| Area | Detail |
|---|---|
| Reads/writes | Only through internal.* functions above plus select-only queries in final.py. Storage: GET {SUPABASE_URL}/storage/v1/object/agents/<path> with `apikey` secret header (storage.py:9-20); replay upload to replays bucket (storage.py) |
| Per-seat data sent | complete_match players: slot, placement, coverage, deaths, strikes, crashed, score, elo_after, status (ok, reset_failed, crashed, unresponsive, too_slow), error (<=300 chars) (main.py:36-51, runner.py:109-110) |
| Notification flow | After complete_validation: notify.after_validation -> internal.notify_validation. After complete_match: notify.after_match -> internal.notify_match. Each returns rows (user_id, email, opt_in, kind, payload); email only if opt_in and email and kind in {submission_rejected, submission_passed, first_match}. final_results is inbox only |
| Email | Resend HTTPS POST https://api.resend.com/emails (notify.py:57), Idempotency-Key `kind:ref:user_id`, text-only, 10 s timeout. Requires RESEND_API_KEY and NOTIFY_FROM; if missing, warns once and returns False (notifications still recorded). In-process DailyCap of 90/day, resets per process (restart resets the cap, so not a true cap under Resend's 100/day free tier). Failures never fail a job |
| Email content | Links use SITE_URL: /me and /matches/<id>; hardcoded http://localhost:3000 default |

## 4. Environment variables

| Host | Variable | Required | Where read |
|---|---|---|---|
| web | NEXT_PUBLIC_SUPABASE_URL | yes | web/lib/supabase/{server,browser,admin}.ts, web/proxy.ts:8, web/lib/queries.ts:249 (replay URL) |
| web | NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | yes | lib/supabase/server.ts:11, browser.ts:8, proxy.ts:9 |
| web | SUPABASE_SECRET_KEY | yes (uploads, admin, /status, check progress) | lib/supabase/admin.ts:7 (server-only import) |
| web | NEXT_PUBLIC_SITE_URL | optional, falls back to http://localhost:3000 (A3) | web/app/layout.tsx:18 (metadataBase). app/opengraph-image.tsx does not read it directly |
| web | NEXT_PUBLIC_AGENTATION_ENDPOINT | dev only | web/components/dev/agentation-toolbar.tsx:25 |
| web | NODE_ENV | built in | gates dev personas (lib/dev-auth.ts:20), playground routes, auth callback host handling (app/auth/callback/route.ts:12), layout.tsx:42 |
| web | .env.local present with first three set (values not read here) | | |
| worker | DATABASE_URL | yes | worker/src/papersseum_worker/config.py:5 |
| worker | SUPABASE_URL | yes | config.py:6 |
| worker | SUPABASE_SECRET_KEY | yes | config.py:7 |
| worker | WORKER_ID | default local-worker | config.py:8 |
| worker | AGENT_CACHE_DIR | optional | config.py:9 |
| worker | SANDBOX_BACKEND, SANDBOX_IMAGE, DOCKER | optional (docker, papersseum-sandbox, docker) | config.py:13-15 |
| worker | PAPERSSEUM_UNSAFE_LOCAL | must be "1" for subprocess backend | runner.py:38 |
| worker | RESEND_API_KEY, NOTIFY_FROM | optional (A13) | config.py:24-25 |
| worker | SITE_URL | default http://localhost:3000 (A13) | config.py:26 |

## 5. Asks A1..A13 status

| # | Ask | In migrations? | Web/worker already calls or expects |
|---|---|---|---|
| A1 | bots.appearance + set_bot_appearance | no | web/app/me/actions.ts:96 (RPC), web/lib/character/for-bot.ts:5, web/app/me/forge/page.tsx:12 (saved=null). Not yet read by any query |
| A2 | worker_status view | dropped | web reads workers with ADM key instead: web/lib/server/arena-status.ts:69 |
| A3 | NEXT_PUBLIC_SITE_URL | n/a (env) | web/app/layout.tsx:18 |
| A4 | match_players.status/error, complete_match | no (columns absent; complete_match ignores keys) | worker sends them: worker main.py:45-46. Web does not read them |
| A5 | cooldown ignores platform faults | no. Precondition exists: mark_job_failed writes error 'Validation could not run: ...' (20261007100550:19) | none in code (pure SQL). api_create_submission still counts those rows in max(created_at) |
| A6 | bot_name_aliases, rename_bot, resolve_bot_name | no | web/app/me/actions.ts:55, web/app/bots/[name]/page.tsx:36, components/me/rename-form.tsx |
| A7 | set_active_submission | no | web/app/me/actions.ts:72, app/me/versions/page.tsx |
| A8 | season.opens_at/closes_at/final_at + freeze at close | no | web/lib/queries.ts:65 (stub), web/lib/season-phase.ts (logic + tests, no page uses it). No freeze_at_close cron |
| A9 | round_skips | no | none; web infers (arena-status.ts:41-49) |
| A10 | notifications, email_opt_in, my_notifications, mark_notifications_read, set_email_opt_in, internal.notify_validation/notify_match | no | web: queries.ts:476, actions.ts:107,117, app/me/inbox/page.tsx, app/me/settings/page.tsx, components/me/mark-read.tsx. Worker: notify.py. No Realtime subscription on notifications |
| A11 | final_standings, internal.record_final_standings, start-final function | no (rounds.kind enum already has 'final') | worker/final.py:59 only. No web page. No schedule_final_round caller |
| A12 | admin_requeue_job | no | web/app/admin/actions.ts:49. There is NO /admin page: app/admin/ contains only actions.ts and its test; listBotsForAdmin and listFailedJobs (web/lib/server/admin.ts) have no caller |
| A13 | env vars | n/a | see section 4. SUPABASE_SECRET_KEY on web already required by uploads |

Draft-SQL defects found in 10-db-asks-for-infra-owner.md against the real schema (they would fail or misbehave if pasted):
- A12: jobs column is `worker_id`, not `worker` (core: matches_and_jobs.sql, jobs.worker_id). Also should clear finished_at and last_error; and a failed validate job leaves submissions.status='rejected' ('Validation could not run...'), which stays rejected after requeue unless reset to 'pending'.
- A7: only sets bots.active_submission_id. Real activation (complete_validation, worker_api.sql:140-152) also sets older active to 'superseded', the chosen one to 'active', bots.active_version and bots.active_since. Without those the leaderboard shows the wrong version and /me shows two "active" rows. Also returns `table(status)` so supabase-js returns an array `[{status}]`, but web/app/me/actions.ts:72 types the result as a single object `{status}` and reads `r.data.status` (would be undefined). Same for rename_bot (`returns table (name)`) read as `r.data.name` at actions.ts:55-60. Either make them return scalars/jsonb or change the web to `data[0]`. One of the two sides must change.
- A5: submissions.error is the correct column; prefix matches. OK.
- A4: column list in jsonb_to_recordset must be extended in internal.complete_match; the update statement must also write them.
- A10: profiles has a public-read policy and table-level anon grant, so adding profiles.email_opt_in exposes it to anon via PostgREST. Needs a column-level grant change or a separate table.

## 6. Realtime / RLS assumptions

| Assumption | Where | Note |
|---|---|---|
| Public tables readable by anon via SRV client: season, profiles, bots, rounds, matches, match_players, leaderboard (security_invoker view) | all of web/lib/queries.ts | Policies "public read" in 20261007100200:51-56 |
| submissions readable only by owner via RLS | web/lib/queries.ts:378 (me/versions, me page) and LiveRefresh on submissions filtered by bot_id (me/page.tsx:145) | Realtime channel must be authenticated: LiveRefresh calls realtime.setAuth(access_token) before subscribing (components/live-refresh.tsx) |
| Realtime on bots, submissions, matches (postgres_changes, event *) | LiveRefresh on matches (matches/page.tsx:29, matches/[id]/page.tsx:157) and submissions | publication in 20261007100900:5. No notifications / final_standings in the publication |
| jobs, workers, admins have NO grants to anon/authenticated, service role only | web/lib/server/arena-status.ts, check-progress.ts, admin.ts | Correctly accessed only through ADM in server-only modules |
| /api/status and /status are PUBLIC (no auth) and use ADM | web/app/api/status/route.ts, web/app/status/page.tsx | Returns only aggregate counts, worker last_seen, last round time, derived skip reason. CDN-cacheable 15 s |
| loadCheckProgress uses ADM; ownership is implied, not checked inside it | web/lib/server/check-progress.ts:15; caller app/me/page.tsx:60 passes sub.id taken from the user's own RLS-filtered submissions | Safe today only because the caller derives the id from RLS rows. Calling it with an arbitrary id elsewhere would expose queue position and attempt counts of any upload |
| auth identity = getClaims() (verifies JWT signature) | web/lib/supabase/server.ts:32 | OK. Dev personas only when NODE_ENV==='development' |
| Sign-up domain enforcement is in the DB (handle_new_user, season.allowed_email_domain) | 20261007100300_signup.sql | web `hd` param is a UI hint only |
| public.matches has `error` and `engine_hash` columns readable by anon | web/lib/queries.ts:215 selects error | Worker error text becomes public for failed matches. A4's match_players.error (<=300 chars, bot stack traces or exceptions) would also be public under the match_players public-read policy; consider whether bot exception text should be public |
