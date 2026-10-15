# Papersseum: backend, database and platform constraints

What limits the proposals in the task analysis (`2026-10-15-task-analysis.md`) and the FigJam board (https://www.figma.com/board/CqFXPKq02r0qmPv17SphFt). Written 2026-10-15.

**Where the numbers come from.** Measured locally on the running setup (hosted Supabase project `uwcopxhdhjonjijllylt`, worker on this laptop with the subprocess backend), read from the code at `f009d88`, or pulled from vendor pricing pages on 2026-10-15. Anything estimated rather than measured is marked **(est.)**.

---

## 1. The short version

Most of the proposals fit the current stack with small database and worker changes. Four don't fit as drawn:

| # | Proposal | What blocks it | What to do instead |
|---|---|---|---|
| 1 | **Replay viewer for every match** | A viewable replay is 137 KB of pre-drawn frames, against about 2 KB for the raw replay. Pre-drawing every match fills the free 1 GB of storage in about a week at 50 players. | Draw frames only when someone opens a match, keep them 7 days, and redraw on demand (replays are deterministic). |
| 2 | **Live updates on every page** | The free plan allows 2 million realtime messages a month, and every row change goes to every open tab. 50 people watching the leaderboard uses that in about 5 days **(est.)**. | Keep realtime only on `/me`, filtered to your own bot. Public pages refresh every 30 s instead. |
| 3 | **Uploading trained weights, including torch** | Each bot gets 512 MB of memory and 2 s to start. Loading torch alone likely exceeds both **(est., not measured)**, and the sandbox image doesn't include torch by default. | Accept numpy weights only (`.npy`, `.npz`), capped at about 5 MB. |
| 4 | **Email for every notification** | Resend's free tier sends 100 emails a day. One weekly digest to 100+ students uses it up. | The in-app inbox is the main channel. Email is opt-in and only for rejections and your first match. |

Two risks matter more than any single feature:

- **Worker capacity.** One worker plays one match at a time. At 40 s to 2 min per match, a 15-minute round fits roughly 7 to 22 matches, so about **35 to 110 players**. Past that, the backlog grows to 60 jobs and rounds get skipped without telling anyone.
- **Free-plan Supabase during a live season.** It has no backups and pauses after a week of inactivity. For a contest with results people care about, Pro at $25 a month is worth paying while the season runs.

---

## 2. Measured numbers

| What | Value | How measured |
|---|---|---|
| Match time on the worker | **40 s average, 70 s max** | 6 real matches on the hosted DB (`finished_at − started_at`), mostly house bots, subprocess backend |
| Match time with real student bots | **up to about 2 min (est.)** | 1,800 decisions. The runner waits for the slowest of 5 bots each decision, up to 50 ms, so up to 90 s of waiting plus about 25 s of engine time |
| Running a match in-process | 25.8 s | `run_match` with 5 baselines, this laptop |
| Re-running a replay | **7.9 s** | `replay_match`. This is the cost of producing a match report |
| Walking every frame | 7.5 s, 1,801 frames | `iter_frames` |
| Replay file (actions) | **1.7 KB gzipped** (30 KB raw) | One match's action log |
| Viewer file (pre-drawn frames) | **137 KB** | `web/public/home-replay.dat`, the format the home page already plays |
| Database size now | 12 MB | `pg_database_size`, after 6 matches |
| Worker concurrency | 1 job at a time | No thread or process pool in `worker/src`. Multiple workers are supported (`claim_job` uses `skip locked`) |

---

## 3. Platform limits that apply

### Supabase (free plan today)

| Limit | Free | Pro ($25/month) | Matters for |
|---|---|---|---|
| Database | 500 MB | 8 GB | Match reports, history |
| File storage | 1 GB | 100 GB | Replays, viewer files, weights |
| Egress | 5 GB + 5 GB cached | 250 GB + 250 GB | Viewer downloads |
| Realtime connections | 200 at once | 500 | Watching the final live |
| Realtime messages | 2 M a month, 100 a second | 5 M a month, 500 a second | Live leaderboard |
| Pausing | **After 1 week of inactivity** | Never | Between seasons, quiet weeks |
| Backups | **None** | Daily, kept 7 days | Losing season results |
| Free projects | 2 active per account | n/a | You have 1 active now (papersseum); the other 3 are paused |

Sources: supabase.com/pricing, supabase.com/docs/guides/realtime/quotas, supabase.com/docs/guides/platform/manage-your-usage/egress.

### Google sign-in

- Papersseum asks only for `openid`, `email` and `profile`. Those are **basic scopes**, so the app can be published to production without Google's security review, and the 100 test-user cap doesn't apply. Source: support.google.com/cloud/answer/15549945.
- **Brand verification** (about 2 to 3 business days) is still needed for the app name and logo to show on Google's consent screen. It needs a domain you own, a home page, a **privacy policy page** and a **terms page**. Neither page exists in the sitemap yet.

### Email

- Supabase's built-in email sends 2 an hour, only to your own team. That doesn't matter here, because Google sign-in sends no email.
- Resend free: **100 a day, 3,000 a month**. Pro is $20 a month for 50,000.

### Worker VM (Google Cloud, Mumbai)

| VM | On-demand | Spot (can be shut down by Google at any time) |
|---|---|---|
| e2-small | about $15/month | about $9/month |
| e2-medium | about $29/month | about $18/month |

Prices are from a third-party tracker, not Google's own table. A spot VM is fine for the ladder, because a killed job is retried after its 5-minute lease runs out. It isn't fine for the final round.

---

## 4. Proposal by proposal

**Fits** = works on today's stack with a small change. **Change** = needs a schema, worker or infrastructure change. **Blocked** = doesn't work as drawn, so it needs a different approach.

| Proposal (board ref) | Verdict | What it needs and what limits it |
|---|---|---|
| Stuck state + "Matches paused" banner (P0) | Fits | The `workers` table is private. Add a public view that exposes only the latest `last_seen`. The heartbeat is every 60 s, so mark "paused" after 5 min to avoid flicker. |
| Countdown that admits a round was skipped | Change | `schedule_round` returns nothing when it skips, and nothing is stored. Insert a `rounds` row with a status (skipped: frozen, backlog) so the UI can say so. |
| Refund cooldown for platform faults (P0) | Fits | One query change in `api_create_submission`: ignore earlier submissions rejected with "Validation could not run". |
| Crash reason per seat (P0) | Fits | The worker already knows each seat's status (reset_failed, crashed, unresponsive, too_slow). Store it in `match_players` instead of collapsing it to a `crashed` boolean. |
| Failed-match reason (P0) | Fits | Already in `matches.error`. The match page just doesn't render it. |
| Welcome + one rename (P0) | Change | Bot names are the URL (`/bots/[name]`), so renaming breaks shared links. Keep a table of old names that redirect, and reserve them. Names must still match `^[a-z0-9_]{2,32}$`. |
| Match report per seat (P1) | Fits | Re-running a replay costs about 8 s, which is roughly 10 to 20% of worker time. The engine knows who killed whom (`death.kill(..., killer=)`), but frames don't record it. Capture it by wrapping `kill` in the report code at runtime, **not** by editing the engine, because editing engine files changes `ENGINE_HASH` and forces a sandbox rebuild. Store the coverage curve as about 60 points, not 1,800. Roughly 5 KB per match puts 500 MB about 3 months away at 50 players **(est.)**. |
| Replay viewer (P1) | **Blocked as drawn** | See section 5. Recommended: draw the frames when someone first opens a match, through a new `render` job (8 s), then cache them for 7 days. |
| Bot's-eye view | Fits | The 31x31 view can be cropped and rotated in the browser from the frame the viewer already has (cells and heads), with heading taken from the head's last move. It's approximate, but good enough to see what the bot saw. |
| Version scorecards (P1) | Fits | `match_players.submission_id` already records which version played. This is a pure SQL aggregate; no new table. |
| Make active, i.e. rollback (P1) | Change | Needs a new owner-only database function. If the engine hash changed since that version passed, it must be re-validated before going live. |
| `validate --strict` (P1) | Fits | CLI only. It can run the server's timing rules (self-play, 2 s reset, 20% strike limit) without Docker. Single-core speed differs between laptops, so call it "closer to the server", not identical. |
| `replay --at` (P1) | Fits | CLI only. It's deterministic from seed and actions. |
| Season dates, T-24 h, freeze (P1) | Change | Add date columns to `season`, plus a pg_cron job that freezes uploads at `closes_at`. |
| Final round (P1) | Change | Nothing schedules a `final` round today. The Plackett-Luce ranking exists only in Python, so the worker has to compute it and write the result. Run the final on an on-demand VM, not spot. |
| Organiser panel (P2) | Change | The browser has no write access at all (by design). Admin actions must run on the server: either server actions using the secret key after checking the `admins` table, or database functions that check the signed-in user is an admin. |
| Notifications (P2) | Change | In-app inbox: a new `notifications` table, read through realtime on `/me` only. Email: the worker calls Resend after a verdict or first match. Free tier is 100 a day. |
| Milestones vs house bots (P2) | Fits | Derived from existing `match_players` rows where the opponents are house bots. |
| Weights upload (P2) | **Blocked for torch** | The storage bucket caps files at 1 MB, and the worker copies only the `.py` file into the sandbox. numpy weights work with a bigger bucket limit and a change to what the worker copies. torch is probably not viable at 512 MB and a 2 s start **(est.)**. |
| Live updates everywhere | **Blocked on free** | See section 6. |
| Status page | Fits | Built on the same worker-freshness view as the banner. |
| Privacy and terms pages | **Missing** | Required for Google brand verification. Not on the board yet. |

---

## 5. The replay viewer problem, in plain terms

A replay file stores only the **moves** each bot made (about 2 KB). To show the match, something has to re-run the game from those moves to work out what the board looked like at every moment. There are three places that can happen:

| Option | How it works | Cost | Rules out |
|---|---|---|---|
| **A. Pre-draw every match** | The worker saves a 137 KB frame file after each match | Storage: about 130 MB a day at 50 players, so the free 1 GB is full in about a week. Every view costs 137 KB of egress. | Staying on the free plan past a week |
| **B. Draw on first view (recommended)** | Opening a match queues a `render` job, the worker draws it in about 8 s, and the file is kept 7 days, then deleted. It can be redrawn any time because replays are deterministic. | Only matches people actually watch use storage. The first viewer waits about 10 s and needs a "Preparing replay" state. | Instant playback for old matches |
| **C. Run the engine in the browser** | Port the Python engine to TypeScript, or run Python in the browser with Pyodide | No storage. But a port must match numpy's random generator exactly, or replays drift. Pyodide is about a 10 MB download and slower on phones. | Nothing on the backend, but it's the riskiest to build and keep in sync with engine changes |

Recommendation: **B.** It reuses the job queue, costs almost nothing, and the 10-second first-view wait is an honest progress state rather than a broken one. Pre-draw (A) only for the home page loop and the final round.

---

## 6. The realtime problem, in plain terms

Live updates work by pushing each database change to every browser that's listening. Supabase counts each delivery as one message.

- One round at 50 players is about 10 matches. Each changes status 3 times, and all 50 bot rows update their rating, so about 80 changes.
- The home page and leaderboard listen to all of them. 50 open tabs times 80 changes times 96 rounds a day is **about 380,000 messages a day (est.)**.
- The free plan allows 2 million a month, so it lasts about 5 days.

Recommendation: keep realtime on `/me` only, filtered to your own bot. There it matters, because you're waiting for your verdict, and it's cheap. Public pages refresh every 30 s and show "Updated N s ago", which the state matrix already asks for. A watch party during the final can exceed 200 connections, so the final's live page should poll as well.

---

## 7. Capacity: how many players one worker can serve

| Average match time | Matches per 15-min round | Players at 1 match per round |
|---|---|---|
| 40 s (measured, mostly house bots) | about 22 | about 110 |
| 70 s (measured max) | about 12 | about 60 |
| 2 min (est. with real bots near the 50 ms limit) | about 7 | about 35 |

Validation jobs jump the queue, so a burst of uploads before a deadline slows matches further. Match reports add about 8 s per match.

**What happens when it's exceeded.** Jobs queue up until 60 are waiting, then `schedule_round` silently skips rounds. That's why the "round skipped" state matters.

**Fix.** Run a second worker VM (about $9 to $15 a month); the queue already supports several workers. Or raise the round interval from 15 to 30 minutes.

The number that decides this is **how many students will enter**. Nobody has written that down yet.

---

## 8. Cost to run a season

| Setup | Monthly | What you give up |
|---|---|---|
| All free (Supabase free, no VM, worker on a laptop) | $0 | Matches stop when the laptop sleeps, there are no backups, the project pauses after a quiet week, and there's no real sandbox without Docker. **Fine for testing only.** |
| Lean (Supabase free + e2-small spot) | about $9 | No backups. Pause risk. Viewer must use option B. Realtime only on `/me`. |
| **Recommended for a live season** (Supabase Pro + e2-small on-demand) | **about $40** | Nothing important up to about 60 players. Add a second VM (about $15) above that. |
| Email beyond 100 a day | +$20 | Only if email digests matter. |

Web hosting isn't included. The Next.js app has no production deployment yet, and that choice (Vercel, or the same VM) is still open.

---

## 9. Constraints from the current local setup

- **The worker on this laptop runs uploaded bots with no sandbox** (`SANDBOX_BACKEND=subprocess`), connected to the hosted database. That's fine while only seed bots exist. It must be stopped, or switched to Docker on a VM, before anyone else uploads code.
- It is still running and has played 6 rounds so far.
- The hosted project is on the free plan with no backups. Treat its data as disposable.
- `season.engine_hash` is unset, so nothing currently blocks a worker running a different engine version from playing matches.

---

## 10. Changes that would ripple

These look small but touch shared contracts:

1. **Anything in the engine modules** (constants, geometry, state, movement, trail, capture, death, respawn, engine, observation, env) changes `ENGINE_HASH`. Every worker then refuses jobs until the sandbox image is rebuilt and the hash is re-pinned, and published local results stop matching the ladder. Keep UX features (reports, kill events, viewer data) outside those files.
2. **Bot names in URLs.** Renaming needs redirects.
3. **The `leaderboard` view** is read by the home page, the leaderboard and bot pages. Changing how provisional bots rank changes all three.
4. **RLS is read-only for browsers.** Every new write (rollback, rename, settings, admin) has to go through a server action or a database function, never a direct table write.

---

## 11. Open questions that change the plan

| Question | Why it matters | Who answers |
|---|---|---|
| How many students will enter? | Decides workers, plan tier and round interval | Organisers |
| How long is a season? | Decides whether storage and database growth matter | Organisers |
| Is there a budget? $0, about $40, or more? | Decides free versus Pro, spot versus on-demand | Organisers |
| Do any students plan to use torch? | Decides whether to invest in a bigger sandbox or say numpy only | Club survey |
| Which domain will host it? | Needed for Google brand verification and email sending | Organisers |
