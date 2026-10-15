# 04. User flows

Board sections D to I. Each flow lists the job it serves, the main path, and every branch. Tags follow `README.md`.

## D. Flow 1: first run (newcomer competitor)

Job: "When a contest is announced on campus, I want my first bot playing quickly, so I can see where I stand without embarrassing myself."

On today's product the cognitive walkthrough breaks at steps 11 and 12: "Checking…" shows no stages and has no ceiling.

| # | Step | Tag | Detail |
|---|---|---|---|
| 1 | Hears about it | terminal | Club post or a friend's link |
| 2 | Home | change | Live board, "next round in 6 min", season dates |
| 3 | Learn | change | Rules, limits, sandbox, how rating works |
| 4 | Sign in | exists | "Use your @iiitdmj.ac.in account" |
| 5 | College account? | decision | No: **Refused**. "Only open to @iiitdmj.ac.in", with the subdomain policy stated and a named organiser contact |
| 6 | Welcome | new | Preview public name, rename once |
| 7 | Quickstart | exists | `pip install papersseum`, `papersseum new` |
| 8 | Local loop | exists | `play`, `eval` vs baselines, watch the MP4 |
| 9 | `validate --strict` | new | Same timing rules as the server. Fails: loop back to step 8 |
| 10 | Upload v1 | change | "Joins the ladder once it passes" |
| 11 | Checking | change | Queue position, scan, test match. No runner for 10 min: **Stuck**. "Still waiting, matches are paused". Email when resumed |
| 12 | Verdict? | decision | Fail: **Rejected**. "line 12: import 'os' is not allowed" plus how to fix. Loop back to step 8 |
| 13 | Active | change | "You are in the 14:45 round" |
| 14 | First match report | new | Placed 3rd, 1 death, coverage 9% |
| 15 | Milestone unlocked | terminal | "Beat house random" |

## E. Flow 2: upload and validation, every branch

Job: "When I change my bot, I want to know fast whether the server accepts it, and exactly why if not."

Each failure says what failed, why, and what to do next. Platform faults never cost cooldown time.

| # | Step | Tag | Branches |
|---|---|---|---|
| 1 | On `/me/upload` | terminal | |
| 2 | Choose or drop a `.py` file | exists | |
| 3 | Client checks pass? | decision | Fail: **Inline field error** (`.py`, empty, over 1 MB, not UTF-8). Focus stays on the picker |
| 4 | Confirm | new | "This replaces v3 on the ladder immediately" |
| 5 | Server accepts? | decision | Frozen: **Closed**. "Uploads closed 20 Nov. Final on 22 Nov." Banned: **Banned**, with the reason and an organiser contact. Cooldown: **Cooldown**. "Upload again in 7 min". Refunded if the last failure was a platform fault |
| 6 | Stored as v4 | exists | "Version 4 uploaded. Checking now." |
| 7 | Queued | new | "2nd in line, about 1 min". No runner: **Stuck over 10 min**, with a banner, a Status link and an email when resumed |
| 8 | Static scan | system | Imports, builtins, size |
| 9 | Scan clean? | decision | No: **Rejected: scan**. Line N plus the fix, and the repro command `papersseum validate --strict` |
| 10 | Test match | system | 200 decisions, self-play plus 3 house bots. Infra fault: **Could not run**. Auto-retry 3x, then "Try again", no cooldown |
| 11 | Outcome? | decision | Fail: **Rejected: behaviour**. Reset over 2 s, crashed, too slow (k of n over 50 ms), or an `act()` error. Then back to the local loop (Flow 1, step 8) |
| 12 | Active | change | v3 marked Replaced; "Make active" stays available on v3 |
| 13 | Plays in the next round | terminal | |

## F. Flow 3: the improve loop (self-analysis and motivation)

Job: "When my bot loses, I want to see exactly why, so I can fix the right thing and know whether the fix worked."

Watch, diagnose, form a hypothesis, test locally, upload, compare. Today the loop breaks at diagnose (no viewer, and "crashed" hides the reason) and at compare (Elo belongs to the bot, not the version).

| # | Step | Tag | Detail |
|---|---|---|---|
| 1 | Notification | new | "Match 1234: you placed 4th" |
| 2 | Match report | new | Coverage curve vs the winner, 3 deaths, trail 41 cells at death. Errors found: **Diagnostics tab**. "act() raised 37 times in match 1234", then open that moment in the viewer |
| 3 | Viewer | new | Jump to death markers, step frame by frame. First open shows "Preparing replay" (about 10 s) |
| 4 | Bot's-eye toggle | new | The 31x31 view at that tick, cropped and rotated in the browser from the frame |
| 5 | Local replay | new | `papersseum replay game.jsonl.gz --agent my_agent.py --at 1234` |
| 6 | Hypothesis + change | exists | "Head home when the trail is over 20 cells" |
| 7 | Test | change | `validate --strict`, `eval` vs baselines, 30 games |
| 8 | Upload v5 | exists | Flow 2 |
| 9 | Version scorecard | new | After 10 matches: v5 vs v4 on win rate, coverage, deaths, strikes |
| 10 | Better? | decision | No: **Roll back**. Make v4 active, note what failed, then try another idea (back to step 6) |
| 11 | Keep v5 | new | Next target: the bot one rank above you |
| 12 | Milestone or personal best | new | "Beat house hunter", best coverage 24% |
| 13 | Weekly digest | terminal | What changed in your matches, what to try. In-app; email only if opted in |

## G. Flow 4: spectator to participant

Job: "When a friend shares their bot, I want to see it fight and understand who is winning, without signing in."

A shared link is the most common way in. The page has to show a match playing within a second, then make entering obvious. For a match nobody has opened yet, show the static final board while frames are prepared.

| # | Step | Tag | Branches |
|---|---|---|---|
| 1 | Shared link | terminal | Match or bot page |
| 2 | Match viewer autoplays | new | Player names on the board, colour plus a pattern per player. Fetch or decode fails: **Replay failed to load**. Static final board plus Download replay |
| 3 | Results + public report | change | Place, coverage, deaths, Elo change |
| 4 | Bot profile | change | Rank, milestones, Elo chart |
| 5 | Leaderboard | change | Who is on top, season countdown |
| 6 | IIITDM student? | decision | No: **Follow the season** (final date, standings, archive) |
| 7 | Enter the season | terminal | Sign in, then Flow 1 |

## H. Flow 5: season lifecycle

Job: "When the season is ending, I want to know the deadline in advance and see a fair, final result."

Today the season is one `frozen` flag set in SQL, and the home page promises an ending that doesn't exist.

| # | Step | Tag | Detail |
|---|---|---|---|
| 1 | Organiser sets dates | new | `/admin/season`: opens, closes, final |
| 2 | Announce | new | Site banner, plus email to every participant (watch the 100-a-day free limit) |
| 3 | Open | change | Ladder every 15 min, uploads allowed, countdown on Home |
| 4 | T-24 h | new | "Uploads close tomorrow at 18:00" |
| 5 | Freeze | change | Form replaced by "Closed. Final on 22 Nov" |
| 6 | Final round | new | Fixed versions, extra games, live results page that polls (realtime would hit 200 connections at a watch party). Run on an on-demand VM, not spot |
| 7 | Ran cleanly? | decision | Worker outage: **Extend the final**. Banner with the new time, plus email. Rerun |
| 8 | Final standings | new | Winners, replays of the deciding matches (pre-drawn) |
| 9 | Archive | terminal | Read-only season page |

## I. Flow 6: organiser operations

Job: "When something breaks or someone cheats, I want to see it, fix it and tell participants, without opening a database console."

Everything here is direct SQL today.

Outage path:

| # | Step | Tag | Branches |
|---|---|---|---|
| 1 | Alert | terminal | No worker heartbeat for 5 min |
| 2 | Banner turns on | new | "Matches are paused" on every page |
| 3 | `/admin/workers` | new | Last seen, current job, engine hash |
| 4 | Cause? | decision | Hash differs: **Engine mismatch**. Rebuild the image, pin the hash with a live check, then step 6 |
| 5 | Restart VM or worker | exists | |
| 6 | Matches resume | new | Banner clears, queue drains |
| 7 | Retry failed matches | new | `/admin/matches` |

Dispute path:

| # | Step | Tag | Branches |
|---|---|---|---|
| 1 | Cheating report or a suspicious result | terminal | |
| 2 | Re-run the replay | exists | Deterministic from seed plus actions |
| 3 | Rule broken? | decision | No: **Dismiss**, and reply to the reporter with the replay |
| 4 | Ban with a reason | new | The owner sees the reason and a contact |
| 5 | Leaves the ladder | change | Queued matches still play. Say so |
