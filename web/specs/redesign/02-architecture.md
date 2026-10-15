# 02. System architecture

Board section B. Five lanes, left to right. The web app never runs bots; only the worker does, inside one sandbox per bot. Tags: `system` = backend that exists today, `change`, `new`.

## Lanes and components

### Participant laptop
| Component | Tag | Notes |
|---|---|---|
| Browser | exists | Any page. Realtime subscription only on `/me`. |
| papersseum CLI | exists | `new`, `play`, `eval`, `validate`, `render`, `version`. |
| CLI additions | new | `validate --strict` (server timing rules), `replay --agent --at` (re-run one decision). |

### Web app (Next.js 16)
| Component | Tag | Notes |
|---|---|---|
| Pages (server components) | exists | Read through RLS with the visitor's cookie. |
| Server actions | exists | `signInWithGoogle`, `signOut`, `uploadBot`. Client checks: `.py`, 1 MB, UTF-8. |
| LiveRefresh | change | Realtime change, then `router.refresh()`. Add a freshness stamp and a reconnecting state. Restrict to `/me`; public pages poll every 30 s. |
| Admin pages | new | Season, bots, matches, workers, banner. Gated on the `admins` table. Writes go through server actions or `security definer` functions. |

### Supabase
| Component | Tag | Notes |
|---|---|---|
| Auth | system | Google OAuth (PKCE). The `handle_new_user` trigger enforces the domain allowlist and creates the profile and bot. |
| Postgres | system | `season`, `profiles`, `bots`, `submissions`, `rounds`, `matches`, `match_players`, `jobs`, `workers`. `api_create_submission` enforces cooldown, frozen and banned. |
| Schema additions | new | `match_reports`, `notifications`, season dates, ban reason, cooldown refund, per-seat crash status, round skip records, renamed-bot redirects, a public worker-freshness view. Per-version stats need no table: aggregate `match_players` by `submission_id`. |
| Storage | change | `agents` (private), `replays` (public). Add: owner can download their own source; a `frames` bucket for on-demand viewer files with 7-day expiry; a larger limit if numpy weights are allowed. |
| Realtime | change | Publishes `bots`, `submissions`, `matches`. Keep subscriptions on `/me` only. Do not publish worker status; poll the freshness view instead. |
| pg_cron | change | `schedule_round` every 15 min, `requeue_expired` every 1 min. Add: stuck detector, season close at `closes_at`, final round trigger, frames cleanup. |

### Worker VM
| Component | Tag | Notes |
|---|---|---|
| Job loop | system | `claim_job` (skip locked), lease 5 min, heartbeat 60 s. Validate jobs (priority 10) run before match jobs (0). One job at a time per worker. |
| Validate job | system | Static scan, then a 200-decision test match: self-play in 2 slots plus 3 house bots. |
| Match job | system | 5 bots, seed, action log, replay `.jsonl.gz`. `complete_match` writes Elo, placements and coverage. |
| Match report | new | Re-runs the replay (about 8 s): deaths, killer, trail length at death, coverage curve (downsample to about 60 points), `act()` errors and strikes per seat. Kill attribution by wrapping `death.kill` at runtime, never by editing the engine. |
| Render job | new | Added after the constraints review. Draws viewer frames (about 137 KB) when a match is first opened, uploads to `frames`. |
| Idle stop | system | Powers off only when the season is not live. |

### Sandbox and outbound
| Component | Tag | Notes |
|---|---|---|
| Sandbox per bot | system | Docker: no network, 512 MB, 1 CPU, read-only root, 64 pids. 2 s reset, 50 ms per act, 1 s hard timeout. |
| Email notifications | new | Verdict, first match, weekly digest. Sent by the worker through Resend (free tier: 100 a day). |

## Connections

| From | To | Label |
|---|---|---|
| Browser | Pages | HTTPS |
| Browser | Server actions | form posts |
| Server actions | Auth | OAuth |
| Server actions | Postgres | create version + validate job |
| Server actions | Storage | store `.py` |
| Pages | Postgres | reads (RLS) |
| Realtime | LiveRefresh | row changes (`/me` only) |
| Admin pages | Schema additions | admin RPCs |
| Job loop | Postgres | claim, complete, heartbeat |
| Match job | Storage | upload replay |
| Match report | Schema additions | write reports |
| pg_cron | Job loop | jobs queued every 15 min |
| Validate job | Sandbox | run bot |
| Match job | Sandbox | run 5 bots |
| Match report | Email | notify owners |
| Job loop to Validate to Match to Report | | sequential in one worker |

## Measured costs (from the constraints review)

| What | Value |
|---|---|
| Match time on the worker | 40 s average, 70 s max (measured); up to about 2 min with real bots (est.) |
| Replay re-run (report cost) | 7.9 s |
| Replay file | 1.7 KB gzipped |
| Viewer frames file | 137 KB |
| Players per worker at 1 match per round | about 35 to 110 |

Details and platform limits: `../2026-10-15-constraints.md`.
