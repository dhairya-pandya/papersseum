# 01. Sitemap (proposed information architecture)

Board section A. Six areas hang off the root `papersseum.app`. Tags: `exists`, `change`, `new` (see `README.md`).

## Public (anyone, signed in or not)

| Page | Route | Tag | Holds |
|---|---|---|---|
| Home | `/` | change | Live board or next-round status. Season countdown (opens, closes, final). Top 5 ladder, latest 3 matches. CTAs: Watch a match, Enter the season. |
| Leaderboard | `/leaderboard` | change | Rank, bot, owner, rating, games, version. Provisional badge under 10 games. House bots marked, your row pinned. "Updated N s ago" and a reconnecting state. Polls every 30 s (no realtime; see README rule 3). |
| Matches | `/matches` | change | Filters: my bot, round, status. Version that played, per row. 50 per page, Newer and Older. |
| Match | `/matches/[id]` | change | Tabs: Watch, Results, Reports. Viewer: play, pause, step, 1x 2x 4x, scrubber, with step buttons as the single-pointer alternative. Markers for deaths, captures, lead changes. A failed match shows its reason. Download replay, seed, engine hash. First view shows "Preparing replay" while frames are drawn (README rule 4). |
| Bot profile | `/bots/[name]` | change | Rank, rating with a provisional band. Elo chart, last matches with version. Milestones vs house bots. Banned and no-active-version states. |
| Season | `/season` | new | Schedule: opens, uploads close, final. How the final round is scored. Final standings and winners. Past seasons archive. |
| Learn | `/getting-started` | change | Quickstart, rules, limits. The sandbox in plain words. How rating works. Local vs server check (`validate --strict`). |
| Status | `/status` | new | Matches running or paused. Last worker heartbeat, queue depth. Incidents and expected resume time. |
| Privacy | `/privacy` | new | Added after the constraints review. Required for Google brand verification. What is public (bot name, matches, ratings), what is stored (email, uploads), retention. |
| Terms | `/terms` | new | Added after the constraints review. Required for Google brand verification. Contest rules, code of conduct, ban policy. |

## Account

| Page | Route | Tag | Holds |
|---|---|---|---|
| Sign in | `/sign-in` | exists | Google only. Domain rule stated before the click. Errors: domain, cancelled, expired, failed. |
| Auth callback | `/auth/callback` | exists | Redirect only, maps errors to codes. |
| Welcome | `/welcome` | new | First sign-in only. Preview your public bot name. One free rename (old name redirects; README rule 7). What is public. Next step: Quickstart. |

## My bot (signed in, owner only)

| Page | Route | Tag | Holds |
|---|---|---|---|
| Overview | `/me` | change | Status card: active version, rank, next target. Stuck and paused banners. Milestones, latest match reports. "You are in the 14:45 round". Realtime, filtered to this bot. |
| Upload | `/me/upload` | change | Drop zone, client checks before send. "Replaces v3 on the ladder immediately". Cooldown timer, refunded on platform faults. Stages: queued, scan, test match. |
| Versions | `/me/versions` | change | History with status and reasons. Scorecard per version: win rate, coverage, deaths, strikes. Make active (rollback), download source. Compare two versions. |
| Diagnostics | `/me/diagnostics` | new | Crashes, `act()` errors, strikes per match. Too-slow trend vs the 50 ms budget. Each row links to the moment in the viewer. |
| Settings | `/me/settings` | new | Email: rejected, first match, weekly digest (opt-in). Rename once, delete account. What others can see. |

Open layout decision: Upload, Versions and Diagnostics are separate pages because scorecards and rollback do not fit beside the upload form. A single `/me` with tabs is the alternative; the flows do not change either way.

## Organiser (gated on the existing `admins` table)

| Page | Route | Tag | Holds |
|---|---|---|---|
| Season controls | `/admin/season` | new | Dates, freeze, games per round. Pin engine hash with a live check. Cooldown and backlog limits. |
| Bots | `/admin/bots` | new | Search, ban or unban with a reason. The reason is shown to the owner. |
| Matches | `/admin/matches` | new | Failed matches with their error, Retry. Re-run a match to settle a dispute. |
| Workers | `/admin/workers` | new | Heartbeat, current job, engine hash. Queue depth, oldest waiting job. |
| Announcements | `/admin/announce` | new | Site-wide banner text and expiry. |

Non-admins get Not found on every `/admin` route.

## Global chrome (every page)

| Element | Tag | Holds |
|---|---|---|
| Header nav | change | Leaderboard, Matches, Season, Learn, then My bot or Sign in. |
| System banner | new | "Matches are paused". "Uploads close in 24 h". "Live updates reconnecting". |
| Notifications | new | Inbox: verdicts, first match, milestones. Mirrors the email settings. |
| Footer | change | Season, engine hash, "Check your local version" link. |

## CLI (local, outside the site)

| Command | Tag | Does |
|---|---|---|
| `papersseum new` | exists | Writes a starter agent. |
| `papersseum play` / `eval` | exists | Local matches, benchmark vs baselines. |
| `papersseum validate --strict` | new | The server's timing rules (self-play, 2 s reset, 20% strike limit at 50 ms) without Docker. Call it "closer to the server", not identical: single-core speed differs between laptops. |
| `papersseum replay --agent --at` | new | Rebuilds what your bot saw at a tick and calls `act()`. Deterministic from seed and actions. |
| `papersseum render` / `version` | exists | MP4 from a replay, engine hash. |
