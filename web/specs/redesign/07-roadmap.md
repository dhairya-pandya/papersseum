# 07. Roadmap

Board section L. Ordered by what unblocks the improve loop first. Effort: **S** under a day, **M** a few days, **L** a week or more. The verdict column comes from `../2026-10-15-constraints.md`: **Fits** works on today's stack with a small change, **Change** needs schema, worker or infra work, **Blocked** needs a different approach than drawn.

## P0: this week, stop the bleeding

| Item | Effort | Verdict | Where it lands |
|---|---|---|---|
| Stuck state + "Matches paused" banner | S | Fits | Public view of the latest `workers.last_seen`; threshold 5 min; banner in global chrome |
| Refund cooldown on platform faults | S | Fits | `api_create_submission`: ignore earlier rejections whose error starts with "Validation could not run" |
| Crash reason per seat + failed-match reason | S | Fits | Store the seat status in `match_players`; render `matches.error` on the match page |
| Welcome page + one rename | S | Change | New route; redirect table for old bot names |
| Error page copy + freshness stamp | S | Fits | `app/error.tsx` says what failed and offers Try again and Home; "Updated N s ago" on polled pages |

## P1: next, close the improve loop

| Item | Effort | Verdict | Where it lands |
|---|---|---|---|
| Replay viewer with event markers | M-L | Blocked as drawn | On-demand `render` job, `frames` bucket with 7-day expiry, reuse `board-replay.tsx` drawing code |
| Match report per seat | M | Fits | Worker step after `complete_match`, about 8 s; `match_reports` table; kill events by wrapping `death.kill` |
| Make active (rollback) + version scorecards | M | Change | Owner-only `security definer` function; re-validate if `ENGINE_HASH` changed; scorecards are an aggregate over `match_players` |
| `validate --strict` + `replay --at` | M | Fits | CLI only, outside the engine modules |
| Season dates, T-24 h warning, final round | M | Change | `season` date columns, pg_cron freeze, worker computes the Plackett-Luce final |

## P2: later, scale and retain

| Item | Effort | Verdict | Where it lands |
|---|---|---|---|
| Organiser panel | M | Change | `/admin/*`, writes through server actions or functions that check `admins` |
| Notifications + weekly digest | M | Change | `notifications` table; worker sends email through Resend (100 a day free) |
| Milestones + near-peer targets | S-M | Fits | Derived from `match_players` rows against house bots |
| Weights upload | L | Blocked for torch | numpy only, about 5 MB, larger bucket limit, worker copies the weights folder |
| Past seasons archive | S | Change | Needs season history; today `season` is a single row |
| Privacy and terms pages | S | Fits | Added after the constraints review; needed for Google brand verification |

## Infrastructure to decide before a live season

| Decision | Recommendation | Cost |
|---|---|---|
| Supabase plan | Pro while a season runs (backups, no pause, 250 GB egress) | $25/month |
| Worker | e2-small on-demand; add a second above about 60 players; on-demand for the final | about $15/month each |
| Email | Resend free; Pro only if digests matter | $0 or $20/month |
| Web hosting | Not chosen yet (Vercel, or the worker VM) | open |

## What would change this order

If students care more about the final ranking than about watching their bot, season dates and the final round move into P0. Cheapest test: a cognitive walkthrough with 3 students on the first-run path, then ask each to pick between the viewer and the season page. Half a day, no tooling.

The participant count changes the infrastructure rows: under about 35 players one worker is plenty; over about 110 needs a second worker or a 30-minute round.
