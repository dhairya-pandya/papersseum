# Handoff for the database and infra owner (2026-10-15)

The web app and worker for the redesign are built against the contracts in `10-db-asks-for-infra-owner.md`. The database side isn't there yet: none of A1, A4 to A12 are in `supabase/migrations`.

Companion files, all in this folder:

- `10-db-asks-for-infra-owner.md`: the SQL drafts. Treat names, arguments, return shapes and error codes as the contract. A7 and A12 were corrected today.
- `16-db-inventory.md`: every table, column, function and env var the web and worker touch, with `file:line`.
- `15-edge-case-audit.md`: 165 edge cases and states from the FigJam board, each marked Built, Partial, Missing, Needs-DB or Out of scope.

## How the app behaves until your side ships

Every web call to a function that doesn't exist yet goes through `callRpc` (`web/lib/server/rpc.ts`). It maps `PGRST202` and `42883` to the message "This isn't switched on yet" and the page keeps working. So asks can ship in any order, and nothing breaks in between. Three exceptions:

| Call | What happens if it's missing | Who fixes it |
| --- | --- | --- |
| `resolve_bot_name` (A6) | Old bot links 404, which is also the right behaviour with no aliases | Nobody, it's fine |
| `internal.notify_validation`, `internal.notify_match` (A10) | Worker logs a warning once and carries on | Nobody, it's fine |
| `internal.record_final_standings` (A11) | `papersseum-final --write` crashes with a traceback | Us: the worker will say "not deployed" and exit non-zero |

## Fix these before writing the SQL

The inventory turned up places where the draft in doc 10 and the real schema or the web code disagree.

1. **`returns table` comes back as an array.** `rename_bot` and `set_active_submission` are drafted as `returns table (...)`, so supabase-js returns `[{...}]`. The web reads `r.data.name` and `r.data.status` as if it were one object. **Keep `returns table`;** we're changing the web to read the first row, so you don't need to change anything.
2. **A7 `set_active_submission` only set `bots.active_submission_id`.** The real activation in `internal.complete_validation` also marks the old active version `superseded`, sets the new one `active`, and sets `bots.active_version` and `active_since`. Doc 10 now does all of that. Without it the leaderboard would show the old version number.
3. **A12 `admin_requeue_job` used `jobs.worker`.** The column is `worker_id`. It also left the submission alone, but `internal.mark_job_failed` marks a submission `rejected` with the prefix "Validation could not run: " when its validation job fails. Doc 10 now sets that submission back to `pending` and clears `finished_at` on the job and the match.

Two privacy problems in the drafts:

4. **A10 puts `email_opt_in` on `profiles`, and `profiles` is publicly readable** (public-read policy plus a table-level anon grant). Anyone could list who opted in to email. Either put it in a new owner-only table (`notification_settings (user_id pk, email_opt_in)`), or revoke the column from `anon` and `authenticated` and read it through `set_email_opt_in` / a `my_settings()` function. The web only calls the functions, so either works for us.
5. **A4 puts the bot's exception text in `match_players.error`, and `match_players` is anon-readable.** A traceback can include a bot's source lines. Keep `status` public. Keep `error` owner-only: revoke the column from `anon` and `authenticated`, and expose it through `my_match_errors(p_match bigint)`, which returns rows only for the caller's bot. The web will show the reason to the owner and "crashed" to everyone else.

One copy dependency: `/privacy` (written upstream in #25) says "we don't email you". That's true until A10 ships with `RESEND_API_KEY` set. The same change that switches email on has to update that paragraph, or the privacy page becomes wrong.

## Asks, in the order they unlock the most

| Ask | What the user gets | Web or worker side | Priority |
| --- | --- | --- | --- |
| A13 env vars | Status page, organiser panel, email | Code reads them today | Now |
| A4 seat status and error | "Your bot crashed on turn 212: ..." on the match page; Diagnostics later | Worker already sends both fields; `complete_match` drops them | P0 |
| A5 platform faults skip the cooldown | Nobody waits out the 10-minute cooldown for our outage | The "Validation could not run: " prefix already marks these rows | P0 |
| A6 rename with aliases | One rename per season, old links keep working | Rename form on `/welcome` and `/me/settings` is built | P0 |
| A7 make an older version active | Roll back to v3 from `/me/versions` | Button is built | P1 |
| A8 season dates and auto freeze | Countdown, "Closing soon", T-24h banner, the Season page | `lib/season-phase.ts` is written; nothing renders it until dates exist | P1 |
| A11 final round and standings | Final results on the Season page | Worker can rank a final (`worker/.../final.py`); nothing starts one | P1 |
| A1 bot appearance | Bot Forge saves to the account, not just the browser | We add `appearance` to the bot selects when you ship it | P1 |
| A10 notifications and opt-in | Inbox and email | Inbox, settings toggle and worker sender are built | P2 |
| A12 requeue a failed job | Retry in the organiser panel | Action is built; the panel ships in our PR | P2 |
| A9 record skipped rounds | Exact skip reason instead of inferred | Web infers today | P2 |

## New asks

Numbered after doc 10. Short on purpose; tell us the names you pick.

**A14. Ban reason.** `bots.ban_reason text`, set together with `banned`. The organiser panel will send a reason with every ban. Owner-only, like A4's `error`: the owner sees why on `/me`, the public sees "Banned". If you'd rather keep a history, a `bot_bans (bot_id, banned_at, reason, by_admin)` table works and is better for disputes.

**A15. Match reports.** The worker can compute per-seat kills, deaths and a coverage curve from a replay (`papersseum report`). Storing them lets the match page show them without re-running the replay, and is what the board's Diagnostics screen and weekly digest need. Proposed: `match_reports (match_id bigint, slot smallint, kills int, deaths int, coverage real[], computed_at timestamptz, primary key (match_id, slot))`, public read, written by the worker inside `complete_match` or right after it.

**A16. Notifications on Realtime.** The publication carries `bots`, `submissions` and `matches` only. Adding `notifications` lets the inbox count update without a refresh. Optional: the inbox polls for now.

**A17. Sign-up domain: nothing to do.** Already enforced: `handle_new_user` reads `season.allowed_email_domain` (`iiitdmj.ac.in`) and allows an exact match only, so `cs.iiitdmj.ac.in` and personal Gmail are refused. The sign-in page already turns that refusal into "Papersseum is only open to @iiitdmj.ac.in Google accounts." (`features/auth/auth-errors.ts` matches the exception text). Listed only so nobody re-opens it.

**A18. A way to start the final.** Doc 10 A11 mentions it; restating because nothing can start a final today. Something like `internal.schedule_final_round(p_matches_per_bot int)`, run by an organiser, reusing `schedule_round`'s lobby code, on an on-demand VM, not spot.

**A19 (decision, not SQL). Bigger bots.** Weights already have a path: `papersseum pack` embeds them in the single `.py` as `WEIGHTS = "..."`, and uploads cap at 1 MB (`MAX_BYTES`, the same limit in the web and in `papersseum/security/static_check.py`). A float16 network that fits is fine. If you want bigger models this season, raise both limits and the bucket's `file_size_limit` together; otherwise nothing to do, and we'll say "1 MB including weights" more plainly in the docs.

## Edge cases that wait on the database

From `15-edge-case-audit.md`, grouped by ask. Everything else on the list that the web or worker can handle with today's schema, we're fixing before the PRs open.

| Ask | Cases |
| --- | --- |
| A4 | Crashed seat shows why; owner sees the error, others see "crashed"; Diagnostics screen; the "my bot keeps crashing" problem |
| A5 | "Could not run" means retry with no cooldown; worker outage during a check |
| A6 | Rename away from a roll-number name or an `_a3f9` suffix; old links still resolve; email local-part collisions |
| A7 | Make active, roll back after a bad upload, re-check when the engine changed |
| A8 | Draft, Closing soon, Archived phases; T-24h banner; freeze at close without an organiser |
| A8 + A11 | Final round, final standings, final running long, outage during the final |
| A9 | Exact reason a bot skipped a round |
| A10 | Owner notified on verdict and first match, in the inbox and by email |
| A12 | Organiser Retry |
| A19 | Bots over 1 MB with packed weights |

## Environment variables

| Host | Required | Optional |
| --- | --- | --- |
| Web | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | `NEXT_PUBLIC_SITE_URL` (link previews; falls back to localhost, so set it in production) |
| Worker | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | `WORKER_ID`, `AGENT_CACHE_DIR`, `SANDBOX_BACKEND`, `SANDBOX_IMAGE`, `DOCKER`, `RESEND_API_KEY`, `NOTIFY_FROM`, `SITE_URL` |

`PAPERSSEUM_UNSAFE_LOCAL=1` is for the subprocess sandbox on a laptop. It must never be set on the VM.

## Things we checked that you don't need to change

- The secret key is read only in server code. No client component imports `createAdminClient`, and there's no write path without an auth check.
- `/status` and `/api/status` are public and use the secret key, but they return counts only (queue length, workers alive, last heartbeat), never rows.
- `loadCheckProgress` reads `jobs` with the secret key and doesn't check ownership itself. It's only called with a submission id that came from the user's own RLS-filtered query. We're adding an ownership check anyway so it stays safe if someone calls it from somewhere else.
- The worker's 90-emails-a-day cap lives in memory, so a restart resets it. Fine for one worker. If you run several, move the counter into a table.

## How to check each ask once it ships

The dev login (`/dev/login?as=player`) uses fixtures, so test DB changes with a real Google account on the deployed preview.

| Ask | Do this | Expect |
| --- | --- | --- |
| A1 | Save a character in the Bot Forge, open the bot page in another browser | Same character |
| A4 | Upload a bot that raises on turn 1, open its next match | Owner sees the exception; signed out sees "crashed". The web reads these fields once you tell us A4 is live; it's a small change on our side. |
| A5 | Stop the worker mid-check, start it again | "Could not run" with no cooldown; upload works at once |
| A6 | Rename on `/me/settings`, open the old `/bots/<old>` link | Redirects to the new name; a second rename is refused (PS005) |
| A7 | On `/me/versions`, Make active on an older version | Leaderboard shows that version within a round |
| A8 | Set `closes_at` to tomorrow | "Closing soon" banner; uploads freeze at that time with nobody touching it |
| A10 | Opt in on `/me/settings`, upload | Inbox entry, and an email if `RESEND_API_KEY` is set |
| A11 | Start a final, run `papersseum-final --round <id> --write` | Standings on the Season page |
| A12 | Fail a job, press Retry in `/admin` | Job back in the queue; Retry on a non-failed job is refused (PS007) |

Regenerate `web/lib/supabase/database.types.ts` after each migration so the one untyped cast in `rpc.ts` can go.
