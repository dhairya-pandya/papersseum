# Backend audit (non-DB-schema, non-deploy)

Source: working tree for worker/ and web/; origin/main for papersseum/ and supabase/ (local main is 32 commits behind, see notes).

## 1. worker/ (worker/src/papersseum_worker)
Modules: main.py (113 lines), db.py (41), runner.py (111), storage.py (39), ratings.py (12), config.py (20). Entry: `papersseum-worker = papersseum_worker.main:main` (worker/pyproject.toml). Python >=3.12, deps httpx, numpy==2.4.6, psycopg[binary], papersseum (uv workspace).

Job loop (main.py):
- main():84 runs runner.check_ready() (refuses to start without a usable sandbox), installs SIGINT/SIGTERM -> stopping event, connects, heartbeats once, starts the heartbeat thread, then loops `run_one(conn)`, sleeping POLL_SECONDS=5 when the queue is empty.
- run_one():62 claims a job and sets `current["job_id"]`. kind "validate" -> handle_validate():16, else -> handle_match():23. Any exception goes to db.fail_job(job_id, "Type: msg"[:2000]). If that also fails, the lease expires and pg_cron retries.
- OperationalError (main.py:102) -> wait 10 s, reconnect.
- Only two job types: validate and match.

Claim and report RPCs (db.py). It connects with psycopg directly using DATABASE_URL, autocommit. It does NOT use PostgREST. The internal schema is not exposed to the Data API.
- `select internal.claim_job(worker_id, engine_hash)` -> jsonb or null. Hash mismatch against season.engine_hash raises. Lease default 5 minutes, `for update skip locked`, ordered by priority desc, id. Validate payload: {job_id, kind, submission_id, storage_path, sha256}. Match payload: {job_id, kind, match_id, seed, players:[{slot, bot_id, submission_id, storage_path, builtin, sha256}]}.
- `internal.heartbeat(worker_id, engine_hash, WORKER_VERSION "0.1.0", job_id|null)` db.py:15. Upserts public.workers and extends the lease. The daemon thread (main.py:52) uses its own connection, every HEARTBEAT_SECONDS=60 (lease 5 min).
- `internal.complete_validation(job_id, worker_id, ok, error, violations jsonb, engine_hash)` db.py:21.
- `internal.fail_job(job_id, worker_id, error)` db.py:27. Re-queues until max_attempts (3), then mark_job_failed. A failed match goes to matches.status='failed' with the error. A failed validate sets the submission to 'rejected', "Validation could not run: ...".
- Match finish (db.py:32): one transaction doing `internal.lock_match_bots(match_id)` -> (slot, bot_id, elo, games), then `internal.complete_match(job_id, worker_id, players jsonb, replay_path, engine_hash)`.
- players payload per slot: {slot, placement, coverage, deaths, strikes, crashed(bool), score(blended), elo_after}. Nothing else is written. The per-seat crash reason (runner slot status/error) is dropped.
- The worker computes Elo itself via ratings.new_ratings -> papersseum.rating.elo_update + match_scores. It never writes sigma (the leaderboard view derives it).

Sandbox (runner.py):
- SANDBOX_BACKEND docker (default) or subprocess. Subprocess needs PAPERSSEUM_UNSAFE_LOCAL=1 (check_allowed:71).
- check_ready:85 runs the image with `--network none` and compares the image's ENGINE_HASH to the worker's.
- validate():116 -> validate_sandboxed(smoke SMOKE_DECISIONS=200). A result starting "validation run failed" raises SandboxMissing (platform fault, retried, not the uploader's).
- play():127 sorts by slot, uses in-process BASELINES for builtin houses, and runs run_sandboxed_match. A house-only match starts no sandbox. The replay is gzip JSONL (mtime=0). `crashed[slot]` = status != "ok"; `strikes` come from the slot.
- Limits come from papersseum/sandbox/runner.py: ACT_TIMEOUT_MS=50 (constants.py), HARD_TIMEOUT_S=1.0 (no answer -> unresponsive), RESET_TIMEOUT_S=2.0, MATCH_TIMEOUT_S=600, too_slow if strikes >20% of decisions (min 50) or over-budget wait >20 s, TIMING_SLACK_MS=25.
- Slot statuses: ok | reset_failed | crashed | unresponsive | too_slow.
- DockerBackend (runner.py:107): 512m, 1 cpu, pids 64, read-only, tmpfs /tmp 16m, cap-drop ALL, user 65534, nofile 256.

storage.py: httpx to `{SUPABASE_URL}/storage/v1` with `apikey: SUPABASE_SECRET_KEY`.
- agent_file(storage_path, sha256): GET /object/agents/{path}, verifies the sha256, caches at CACHE_DIR/{sha}.py.
- upload_replay(match_id, bytes): POST /object/replays/{id}.jsonl.gz with x-upsert, returns the path.

Env vars (config.py): DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY (all required), WORKER_ID (default local-worker), AGENT_CACHE_DIR, SANDBOX_BACKEND, SANDBOX_IMAGE (papersseum-sandbox), DOCKER, PAPERSSEUM_UNSAFE_LOCAL. worker/.env exists locally (values not read).

Tests: worker/tests has conftest, test_guard, test_main, test_ratings, test_runner, test_storage (35 tests). They use a fake DB and storage and the subprocess backend. Run: `cd worker && uv run pytest tests` (CI uses `uv run --frozen pytest tests -q`). worker/scripts/seed_local.py seeds local users. Force a round locally with `select internal.schedule_round();`.

## 2. papersseum/ package (origin/main, v0.5.1)
CLI: `papersseum = "papersseum.cli:main"` (pyproject.toml:27). Subcommands (origin/main cli.py): play (--vs, --seed, --render, --save-replay), validate (--seed, --decisions, default 0 = full match), eval (--vs, --games, --seed), render <replay> <out.mp4>, new, pack (weights --into/-o/--dtype float16|int8|float32), version.
- `validate` (cli.py:41): static scan_file, then validate_sandboxed with SubprocessBackend, a full match with your agent in two seats plus greedy, safe_expander, hunter. It prints warnings and PASSED. There is NO --strict flag and no replay --at.
- `render` (cli.py:96): load_replay then render_replay_mp4. render.py has frame_rgb, render_replay_gif(seed, action_log, path, stride=15), render_replay_mp4(seed, action_log, path, scale=5, ffmpeg="ffmpeg") and ascii views. MP4 needs pillow plus ffmpeg (the `viewer` extra).
- Ranking, all in rating.py:
  - match_scores(engine_scores): coverage + RANK_BONUS [8,6,4,2,0].
  - placements_from_scores: tiebreak coverage, time_avg_coverage, deaths, pid.
  - Ladder class: margin-aware pairwise Elo, ELO_K=32, MARGIN_SCALE=6, SIGMA_START=350, SIGMA_K=2.
  - elo_update(current, engine_scores, slot_ids): the worker helper.
  - fit_plackett_luce(rankings, n_players, iters=500, tol=1e-9): MM algorithm, strengths sum to n.
  - batch_ranking(rankings, n_players) -> (order, gamma).
  - final_ranking(matches) -> [(bot_id, strength)]: the final-round verdict, exists but is called nowhere in worker or web.
  - calibrate(n_matches, base_seed).
- match.py: run_match(seed, agents, weights_dirs=None), replay_match(seed, action_log) (re-runs the engine without observations, returns scores, placements, final_owner), iter_frames(seed, action_log) (yields {tick, owner, trail, heads} per decision, no observations).
- replay_io.py: dumps_replay, loads_replay, write_replay, load_replay. FORMAT_VERSION=1. Header {type, format, seed, engine_hash, numpy_version, players:[{slot, bot_id, submission_id}]}, then one action row per decision, then {type:"result", scores, placements}. No per-seat kills or coverage curve is stored; recomputing needs iter_frames.
- ENGINE_HASH (__init__.py): sha256 of the source of these modules, concatenated in order, first 16 hex chars: constants, geometry, state, movement, trail, capture, death, respawn, engine, observation, env. Not hashed: rating, sandbox, cli, nn, weights, render. The worker refuses a mismatching docker image and claim_job refuses a mismatch against season.engine_hash.
- Also: nn.py (numpy layers: linear, conv2d, pools, batch_norm), weights.py (pack_weights/unpack_weights/load_weights, MAX_UNPACKED_BYTES 64 MB), security/static_check.py (scan_source/scan_file, MAX_BYTES 1,000,000, ALLOWED_IMPORTS, torch banned, numpy load banned).
- Tests: tests/test_library, test_rating, test_sandbox, test_static_check on local main; origin/main adds test_nn_weights and test_resources. Run `pip install -e ".[dev]"` then `pytest -q`. Config is in pyproject; CI is .github/workflows/tests.yml and ci.yml.

## 3. web/ server side
"use server" actions (3):
- app/auth/actions.ts:8 `signInWithGoogle(formData)`: reads season.allowed_email_domain, calls signInWithOAuth (hd hint), redirects.
- app/auth/actions.ts:30 `signOut()`.
- app/me/actions.ts:11 `uploadBot(_prev, formData): Promise<UploadState>`: checkFile, then createSubmission(createAdminClient(), userId, ...).

Route handlers: only app/auth/callback/route.ts, `GET`: exchangeCodeForSession, then redirect via safeNext. No API routes, no cron, no webhooks.

proxy.ts: refreshes the Supabase session with the publishable key (getClaims), runs on all non-static paths.

lib/upload.ts `createSubmission(admin, userId, {name, bytes})`: checks UTF-8, looks up the bot with `admin.from("bots")`, uploads to the private `agents` bucket at `{bot.id}/{uuid}.py`, then `admin.rpc("api_create_submission", {p_user_id, p_submission_id, p_storage_path, p_sha256, p_size_bytes})`. On error it deletes the file. Expected refusals are PS001 frozen, PS003 banned, PS004 cooldown (PS002 is a missing bot). upload-rules.ts: MAX_BYTES 1,000,000, checkFile, waitText, uploadErrorMessage.

Supabase clients (lib/supabase):
- server.ts: createClient() uses the publishable key with the cookie session (RLS applies). getUserId() uses getClaims.
- browser.ts: publishable key, used only by components/live-refresh.tsx for Realtime.
- admin.ts: **service-role key IS used**: `SUPABASE_SECRET_KEY`, "server-only", used solely by the upload path (app/me/actions.ts).

queries.ts reads (all through the RLS server client): season (name, frozen, engine_hash, allowed_email_domain, submission_cooldown), profiles, leaderboard view, matches (+ match_players + bots), bots (+ profiles), match_players history, submissions. `replayUrl(path)` builds the public `replays` bucket URL. No .rpc from pages, no writes except uploadBot.

Realtime: bots, submissions, matches via LiveRefresh.

Env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY (server only), NODE_ENV. web/.env.local exists (not read).

Routes today: /, /leaderboard, /matches, /matches/[id], /bots/[name], /me, /sign-in, /getting-started, /auth/callback, plus Learn routes on origin/main. /matches/[id] currently says "The replay viewer isn't built yet" and offers a download. The in-browser replay viewer was added by PR #18.

Web tests: vitest (`npm test`, excludes *.int.test.ts); `npm run test:int` runs upload.int.test.ts against local Supabase; typecheck, lint and build in CI.

## 4. supabase/migrations (functions, tables, views)
Tables: season, profiles, admins, bots, submissions, rounds, matches, match_players, jobs, workers. origin/main adds matches.lobby_key and season.repeat_window_rounds. View: public.leaderboard (security_invoker). Enums: submission_status, round_kind, match_status, job_kind, job_status. Buckets: agents (private), replays (public read). Realtime publication: bots, submissions, matches. pg_cron: schedule_round every 15 min, requeue_expired every minute. Grants: admins, jobs and workers have no anon/authenticated grants at all.

Functions (all SECURITY INVOKER except handle_new_user):
- internal.handle_new_user() SECURITY DEFINER: auth.users trigger; enforces the email domain, creates the profile and bot.
- public.api_create_submission(p_user_id uuid, p_submission_id uuid, p_storage_path text, p_sha256 text, p_size_bytes integer): service_role only; frozen/banned/cooldown checks, inserts the submission and a validate job (priority 10).
- internal.claim_job(p_worker text, p_engine_hash text, p_lease interval='5 minutes'): claim the next job.
- internal.heartbeat(p_worker, p_engine_hash, p_version, p_job bigint=null, p_lease): upsert workers, extend the lease.
- internal.own_running_job(p_job bigint, p_worker text): ownership guard.
- internal.complete_validation(p_job, p_worker, p_ok, p_error, p_violations jsonb, p_engine_hash): marks the submission active or rejected, sets bots.active_*.
- internal.lock_match_bots(p_match bigint): locks the bots and returns their elo and games.
- internal.complete_match(p_job, p_worker, p_players jsonb, p_replay_path, p_engine_hash): writes seats, bot elo, match done.
- internal.mark_job_failed(p_job, p_error); internal.fail_job(p_job, p_worker, p_error): retry or fail.
- internal.requeue_expired(): returns the number of requeued jobs.
- internal.schedule_round(): bigint; builds the round. The origin/main version adds the repeat-lobby guard.
- origin/main only: internal.lobby_key(p_submissions uuid[]), internal.lobby_played(p_submissions uuid[], p_since bigint).
- House bots are seeded in migration 20261007100700.
pgTAP tests: supabase/tests/database 01 to 07 (08_repeat_lobbies on origin/main). Run `supabase test db`.

## 5. Gaps (code exists / missing non-DB / page)
Verified by grep: no Resend, notification, milestone, rename or appearance code exists anywhere in web, worker or papersseum.
- Stuck/paused worker status: public.workers table and heartbeat exist, but no RLS grant and no web read. Missing: a status query (service role or a public view) and a staleness rule. Page: /status.
- Skipped rounds: schedule_round returns null silently (frozen or backlog >= max_backlog). Nothing logged or stored. Missing: a recorded skip reason and a web read. Page: /status or admin.
- Refund cooldown on platform faults: the cooldown is computed from max(submissions.created_at), and a rejected "could not run" validation still counts. The worker already knows the failure is a platform fault (SandboxMissing). Missing: a worker-to-DB signal or a fault flag, and cooldown logic that ignores it. Page: /me.
- Per-seat crash reason: runner slots carry status and error, but complete_match only takes the crashed boolean. Missing: the worker sending status/error and a column. Page: /matches/[id].
- Failed-match reason display: matches.error is selected in getMatch but the failed branch shows only "couldn't be played". Page: /matches/[id] (web only).
- Bot rename with redirects: nothing exists; bots.name is unique and used in /bots/[name]. Missing: a server action, an alias table and a redirect. Pages: /me, /bots/[name].
- Match report per seat (kills, coverage curve): iter_frames and replay_match give the data; the worker stores no per-frame stats. Missing: a stats computation (worker or browser) and its storage. Page: /matches/[id]. PR #18 adds a frame encoder.
- Replay render-on-demand job: render_replay_mp4 exists in the library, but there is no job kind (job_kind is validate|match only) and no worker handler. Page: /matches/[id].
- Version scorecards: submissions has version, status, violations; getMySubmissions lists them. Missing: per-version aggregates (placements, elo delta) and a query. Page: /me, /bots/[name].
- Make-active rollback: complete_validation is the only code path that sets active_submission_id. Missing: an RPC and a server action to re-activate an older version. Page: /me.
- validate --strict: not present. The CLI validate already runs the full platform match, and --decisions defaults to 0. Warnings are printed but never fail.
- replay --at: not present. iter_frames can yield any frame. Missing: a replay subcommand taking a tick and ascii_frame/frame_rgb output.
- Season dates/freeze: only the boolean season.frozen and the web Season type; no dates, and no scheduler. Page: /, /leaderboard.
- Final round with Plackett-Luce: fit_plackett_luce and final_ranking exist in rating.py; round_kind enum includes 'final'. Missing: a final-round scheduler, the ranking job that calls final_ranking, and a results page. Page: /leaderboard.
- Organiser/admin panel: public.admins table exists with no grants and no web code at all. Missing: an admin check, actions (ban, freeze, requeue), an RLS or service-role strategy. Page: /admin.
- Notifications (inbox + Resend email): nothing exists. Missing: a table, a producer (worker or a trigger), a Resend sender and inbox UI. Pages: /me, a header bell.
- Milestones vs house bots: house bots exist (greedy, safe_expander, hunter, random), so beating one could be derived from match_players. No detection code exists. Page: /bots/[name], /me.
- numpy weights upload: library side is done on origin/main (pack embeds weights in the single .py; static_check bans numpy.load and torch). Web upload accepts only a single .py under 1 MB, so no separate weights upload exists. Page: /getting-started documents it; /me upload.
- Status page: no route. The data is in workers, jobs and rounds (the web has no grant). Page: /status.
- Privacy/terms pages: no routes exist. Pages: /privacy, /terms, plus footer links (components/site-footer.tsx).
- Bot appearance (character customisation) save: no column, action or UI. Page: /me.

## 6. PR #18 and branches
`git branch -r`: origin/main, origin/learn/part-a to part-e, origin/learn/skeleton only. The PR #18 branch is not in origin because it is a fork branch (LightCreator1007:web/pyodide-replays), so `git diff origin/main...origin/web/pyodide-replays` is not runnable. I used `gh pr diff`.
PR #18 "Web/pyodide replays" is OPEN, not draft, mergeable UNKNOWN, no reviewDecision. +4435 / -93, 36 files. Main additions:
- papersseum/frames.py (re-runs a match and encodes PSRP v1 frames).
- tests/test_frames.py and tests/test_web_engine.py.
- web/app/replay/page.tsx (local file drop page).
- web/components/replay-viewer.tsx and replay-drop.tsx.
- web/lib/engine-client.ts, engine-protocol.ts, replay-verdict.ts, replay-input.ts, replay-format.ts.
- web/public/engine/ (papersseum-0.5.0 wheel, manifest.json, runtime.mjs, worker.mjs).
- web/scripts/build_engine.py.
- A Pyodide Web Worker that runs the engine in the browser, plus edits to web/app/matches/[id]/page.tsx.
It makes the in-browser replay viewer and the "replay render" gap above largely a web-side concern. Its bundled wheel is 0.5.0, not 0.5.1.
