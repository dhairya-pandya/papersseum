# Papersseum task analysis

What every kind of user needs to do on Papersseum, where the product stops them, and every state and edge case each screen owes. Written 2026-10-15 against `main` at `f009d88`, running locally against a hosted Supabase project with the worker on the subprocess backend.

**Method.** A job map (Outcome-Driven Innovation's eight steps) gives the skeleton. Each task gets a hierarchical breakdown, then a cognitive walkthrough on the first-run path, tagging each failure by mechanism: **G** goal (will they try it), **V** visibility (will they see it), **A** affordance (will they connect it to their goal), **F** feedback (will they see progress). Severity uses Nielsen's 0 to 4 scale, scored on frequency, impact and persistence. Screen states follow the vault rule that a screen owes empty, loading, skeleton, error, partial, offline, stale and permission-denied, not just success.

**Confidence.** One evaluator, no users. Heuristic agreement between single evaluators runs 5 to 65%, so treat every severity here as a hypothesis to check, not a finding. Personas are inferred from the seed data (`@iiitdmj.ac.in`, "Season 1 · IIITDM Jabalpur"). Nobody has been interviewed.

---

## 1. The ten problems that matter most

Ranked by severity, then by how many users hit it.

| # | Problem | Who hits it | Sev | Mechanism |
|---|---|---|---|---|
| 1 | **"Checking…" can last forever.** If the worker is down, a new upload sits on "Checking…" ("usually a few minutes") with no timeout, no stuck state and no sign the worker is offline. `workers.last_seen` is stored but never shown. | Every competitor, whenever ops slips | 4 | F |
| 2 | **No way to watch your own match on the site.** The match page says "The replay viewer isn't built yet." Watching needs `pip install`, the CLI and ffmpeg. "Watch my bot fight" is the job the whole product is built around. | Every competitor and every spectator | 4 | G, F |
| 3 | **Ladder errors are invisible.** In ladder play an `act()` exception or invalid action silently becomes "straight". A bot that throws on 30% of turns passes validation, then quietly loses, and its owner never learns why. The match page collapses reset_failed, unresponsive and too_slow into one label, "crashed". | Competitors iterating | 3 | F |
| 4 | **A bad version replaces a good one, with no way back.** The newest version that passes validation becomes active at once. There is no rollback and no choice of which version plays. Elo belongs to the bot, not the version, so v3 inherits v2's rating and a weak v3 drags it down. | Competitors iterating | 3 | G, F |
| 5 | **The cooldown punishes mistakes and platform faults.** The 10 minute cooldown counts rejected uploads, including "Validation could not run. Try uploading again." (our fault). Fixing a one-line syntax error costs 10 minutes, and the "try again" advice is blocked by the cooldown it triggers. | Newcomers especially | 3 | F |
| 6 | **Local validate passes what the server rejects.** `papersseum validate` runs in-process with no reset timeout, no self-play and no 50 ms enforcement (slow bots get "PASSED (but speed it up…)"). The server runs 1 CPU per container, self-play in two slots and a 20% strike limit. The web copy admits "the server's check is stricter" but never says how. | Competitors near the time budget | 3 | A |
| 7 | **Trained-weight bots cannot be submitted.** The README and `load_weights` promote neural nets, but the web takes one `.py` file and stages it alone, so there is nothing to load. `/getting-started` admits "Weights files can't be uploaded through the website yet". `torch` passes the import scan, but the sandbox image only ships torch with `--build-arg TORCH=1` (an inference from the Dockerfile). | ML-leaning competitors | 3 | G |
| 8 | **The season has no end in the product.** The home page says "Elo decides who's on top when the season ends", but there is no end date, no final round (the `final` kind exists, nothing schedules it) and no "season over" state. Only `frozen`, set by hand in SQL, exists. | Everyone, at the moment it matters most | 3 | G |
| 9 | **Organisers have no tools.** Banning, freezing, setting the engine hash, changing games per round and checking worker health all need direct SQL. Banned users see "Contact the organisers." with no contact named. | Organisers, banned users | 3 | V |
| 10 | **The page lies when realtime drops or rounds skip.** A dropped realtime connection is silent, and pages stay stale with no "last updated". The "next round in N min" countdown is computed from the wall clock, so it keeps counting when a round is skipped (backlog of 60 jobs, worker down). | Everyone watching live | 2 | F |

---

## 2. Who uses it (inferred, unvalidated)

| Persona | Who | What they come to do | What they're anxious about |
|---|---|---|---|
| **Newcomer competitor** | IIITDM student, comfortable with Python, has never written game AI. Arrives from a club announcement. | Get a bot on the ladder and see it play. | "Will my bot embarrass me on a public board under my own email?" |
| **Iterating competitor** | Same student, week two, or a stronger student with RL or search experience. | Improve rank fast through tight write, test and upload loops. | Losing a good version, opaque losses, wasted cooldown time. |
| **Spectator** | Friend, faculty, a recruiter following a link. Not signed in. | Look at the leaderboard and watch a match. | None. They bounce if there's nothing to watch. |
| **Organiser** | Club lead running the season. | Open and close the season, keep it fair, deal with cheaters, crown a winner. | Worker downtime, disputes, a broken final. |
| **Operator** | Often the same person as the organiser. Runs the worker VM. | Keep matches flowing and engines in sync. | Engine hash drift, stuck jobs, cost. |

Their forces (from Jobs to be Done): the **push** is a campus contest with public bragging rights. The **pull** is "upload Python, watch it fight". The **anxiety** is public failure and opaque judging. The **habit** is "I'll just run it locally", which the CLI already satisfies, so the website has to add something local runs can't: rivals, rank and spectacle.

---

## 3. What the product is made of

Five objects. Every task in section 4 reads or changes one of them.

**Bot.** Exactly one per user, created at first sign-in, named after the email local part (`[a-z0-9_]`, at most 24 characters, a `_xxxx` suffix on collision, "player" if shorter than 2). Not editable or deletable. Holds `elo` (starts at 1000), `games`, `banned` and the active version. Five house bots fill lobbies.

**Submission (version).**
```
upload ─► pending ─► validating ─┬─► active ─► superseded (when a newer version passes)
              ▲          │       └─► rejected (scan or smoke match failed)
              └──────────┘ retry (up to 3 attempts) ─► rejected "Validation could not run: …"
                         lease expired ─► pending, or rejected "Worker stopped responding"
```
UI labels: pending and validating both show "Checking…". Active shows "Active", rejected "Rejected", superseded "Replaced".

**Match.** `queued → running → done`, or `failed` after three attempts. UI labels: Waiting, Playing, Finished, Failed. Each player's version is pinned when the match is scheduled, so a match already queued plays your old version.

**Round.** pg_cron fires every 15 minutes. It skips if the season is frozen or 60 or more match jobs are waiting. It sorts players by Elo plus or minus 100 of noise, chunks them into fives, pads the last group with house bots, and plays `games_per_round` times (default 1). With N players that is ceil(N/5) matches per round and one match per player.

**Season.** A single row: name, `frozen`, allowed email domain, cooldown, engine hash, games per round, backlog cap. No dates, no history, no final round.

**Rating.** Margin-aware pairwise Elo, K=32. The score is coverage % plus a rank bonus (8, 6, 4, 2, 0). The leaderboard ranks by `elo − 2·350/√(1+games)`, so new bots start low and climb as games accumulate. House bots are ranked too.

---

## 4. Task inventory

✅ built · ◐ partly built · ❌ missing. Each task sits under the job-map step it serves.

### 4.1 Define: understand the game and decide to enter

| Task | Status | Where | Notes |
|---|---|---|---|
| Learn what Papersseum is | ✅ | `/` hero, looping board replay | The board replay has no caption: what am I watching, who is winning? |
| Read the rules | ✅ | "Read the rules" → `/getting-started` | Matches the README. |
| Check whether I'm eligible | ◐ | `/sign-in`: "Use your @{domain} Google account." | Only visible after you've clicked sign in. |
| See the stakes: prize, end date, final round | ❌ | none | "When the season ends" with no date (problem 8). |
| See who's competing | ✅ | `/leaderboard` | House bots are mixed in with players, and the home "10 bots" count includes the 5 house bots. |

### 4.2 Locate: get started

| Task | Status | Where | Notes |
|---|---|---|---|
| Install the library | ✅ | `/getting-started` | `pip install papersseum`. |
| Get a starter bot | ✅ | `papersseum new my_agent.py` | |
| Find the baselines to study | ◐ | README links `papersseum/agents/` | Not linked from the website. |
| See what my bot sees | ✅ | `ascii_obs` in the README | Not on the website. |

### 4.3 Prepare and confirm: build and test locally

| Task | Status | Notes |
|---|---|---|
| Write and run a match locally | ✅ | `papersseum play … --render match.mp4`. Rendering needs ffmpeg on PATH. |
| Benchmark against baselines | ✅ | `papersseum eval --games 30`. |
| Pre-check that the server will accept it | ◐ | `papersseum validate` is weaker than the server check (problem 6). |
| Check my engine matches the server's | ◐ | `papersseum version` prints the hash, and the site footer shows "engine {hash}". You compare by eye, with no warning. |
| Use trained weights | ◐ | Works locally, can't be submitted (problem 7). |

### 4.4 Execute: sign in and upload

| Step | Status | Walkthrough failure | Sev |
|---|---|---|---|
| 1. Click "Sign in with Google" | ✅ | none | |
| 2. Pick an account in Google | ✅ | V: `hd` filters the picker, but someone signed into a personal Gmail may not see their college account. | 1 |
| 3. Account is refused | ✅ | Copy is good: "Papersseum is only open to @iiitdmj.ac.in Google accounts." But the match is exact, so a student on a subdomain (e.g. `@students.iiitdmj.ac.in`) is refused with no route forward. | 2 |
| 4. Land on `/me` | ✅ | G: the bot name is auto-assigned from the email, so it can expose a roll number publicly, and it can't be changed. Nobody is told this before it happens. | 2 |
| 5. Choose a file | ✅ | Client checks for .py, empty, over 1 MB and non-UTF-8, with clear copy. | |
| 6. Read what happens next | ✅ | "It's checked first; if it passes it replaces version N." The replacement is permanent, and that isn't said (problem 4). | 3 |
| 7. Upload | ✅ | "Uploading…", then "Version N uploaded. It's being checked now." | |
| 8. Wait for checking | ◐ | F: one label covers two states (pending and validating), there's no stage progress, and no timeout (problem 1). | 4 |
| 9. Get the verdict | ✅ | Rejected reasons show "line N: detail", up to 20. Good. | |
| 10. Fix it and re-upload | ◐ | F: cooldown "You can upload again in X min Y s." (problem 5). | 3 |

### 4.5 Monitor: watch it compete

| Task | Status | Notes |
|---|---|---|
| Know when my bot's first match is | ◐ | The countdown shows the next round, not whether my bot is in it. |
| Find my bot's matches | ◐ | Bot page shows the last 15 of a 100-match history. `/matches` can't be filtered by bot. |
| Watch a match | ❌ | Not built (problem 2). You can only download the `.jsonl.gz` and render it with the CLI. |
| Understand a result | ◐ | Place, coverage, deaths, strikes, status and Elo before → after are shown. "Strikes" isn't explained, and "crashed" hides the actual reason. |
| Understand my rating | ◐ | The blurb explains the conservative score. Per-match Elo deltas are shown, but not why a delta was large. |
| See my rank move live | ✅ | Realtime refresh with a 400 ms debounce. |
| Get notified (rejected, first match, rank change) | ❌ | Out of scope in the spec. You have to keep the tab open. |
| See a failed match's reason | ❌ | The spec says it should show "This match couldn't be played: <error>". The code drops the error. |

### 4.6 Modify: iterate

| Task | Status | Notes |
|---|---|---|
| Upload a new version | ✅ | |
| See version history | ✅ | Owner-only, latest 50. |
| Roll back to a previous version | ❌ | Problem 4. |
| Download my own uploaded source | ❌ | The `agents` bucket has no policies, so even the owner can't fetch it. If you lose the local file, it's gone for you. |
| Compare versions' performance | ❌ | Elo is per bot. Matches don't show which version played. |
| Reproduce a ladder match locally | ◐ | Replay download plus `replay_match` re-runs the engine. The server's timing (late moves become 0) means your agent may not reproduce its own moves. |

### 4.7 Conclude: season end

| Task | Status | Notes |
|---|---|---|
| Know when uploads close | ◐ | "Submissions are closed for this season." appears only after the freeze. No warning beforehand. |
| See a final ranking | ❌ | The `final` round kind exists, nothing schedules it, and Plackett-Luce isn't wired into the ladder. |
| See an archive of past seasons | ❌ | Single-row season. |
| Leave: delete my account or bot | ❌ | "a deleted account" and "deleted bot" labels exist, but there's no flow. |

### 4.8 Spectator tasks (signed out)

| Task | Status | Notes |
|---|---|---|
| Browse leaderboard, matches, bot pages | ✅ | All public, as RLS intends. |
| Watch a match | ❌ | Only the home loop, which isn't a real ladder match. |
| Share a link to a match or bot | ✅ | Stable URLs `/matches/{id}` and `/bots/{name}`. No Open Graph preview image. |

### 4.9 Organiser and operator tasks

Every task below works only by direct SQL or with the service key. None has a UI.

| Task | How it works today | Risk |
|---|---|---|
| Open or close uploads | `update season set frozen = …` | Typo-prone. No warning reaches users. |
| Ban a bot | `update bots set banned = true` | No reason is stored or shown. Matches already queued still play. |
| Start a round now | `select internal.schedule_round()` | |
| Change games per round | `update season set games_per_round` | Raises match count and worker load. |
| Pin the engine version | `update season set engine_hash` | If it's wrong, every worker refuses jobs ("Engine hash mismatch") and, by inference, exits and crash-loops every 10 s under systemd. |
| See worker health | `select * from workers` | `last_seen` is invisible to users. |
| Retry a failed match | none | A failed match is never rescheduled. |
| Run the final round | none | Not built. |
| Resolve a dispute | Download the replay and re-run it | Works, because replays are deterministic from seed plus actions. This is the product's strongest trust feature, and the site barely mentions it. |

---

## 5. Screen state charts

Rows are the states each screen owes. ✅ handled · ◐ partly · ❌ missing · n/a.

| State | Home `/` | `/leaderboard` | `/matches` | `/matches/[id]` | `/bots/[name]` | `/me` | `/sign-in` |
|---|---|---|---|---|---|---|---|
| **Loading** | ✅ static ruled-row placeholder (5 and 3 rows) | ✅ 8 rows | ✅ 10 rows | ✅ 7 rows | ✅ 8 rows | ✅ 6 rows | ◐ renders nothing |
| **Empty** | ✅ | ✅ "No bots on the ladder yet." | ✅ "No matches yet. The first round starts at HH:MM." | n/a | ✅ "No matches yet." and "No rated matches yet." | ✅ "No uploads yet." | n/a |
| **Empty teaches** | ◐ | ❌ no "be the first: upload a bot" call to action | ✅ gives a time | n/a | ❌ | ❌ "No uploads yet." doesn't point to the CLI quickstart | n/a |
| **Section error** | ✅ "Couldn't load {what}. Try again" | ✅ | ✅ | ✅ | ✅ | ✅ | ◐ |
| **Page error** | ❌ "Something went wrong." / "The page hit an unexpected problem." says nothing about what failed or why | same | same | same | same | same | same |
| **Not found** | n/a | n/a | ✅ bad page number falls back to page 1 | ✅ | ✅ | n/a | n/a |
| **Permission denied** | n/a | n/a | n/a | n/a | n/a | ✅ redirects to `/sign-in?next=/me` | ✅ |
| **Partial** | ◐ independent Suspense boundaries | n/a | ❌ a deleted bot in a row shows "deleted bot", not handled beyond that | ◐ "crashed" seat, "deleted bot" | ◐ "a deleted account" | ◐ | n/a |
| **In progress** | n/a | n/a | ✅ Waiting, Playing | ✅ "This match hasn't finished yet." with a seat list, live | n/a | ◐ "Checking…" with no stage and no timeout | ✅ "Opening Google…" |
| **Failed** | n/a | n/a | ✅ "Failed" | ◐ "This match couldn't be played." with no reason | n/a | ✅ Rejected with violations | ✅ four error codes |
| **Stale** | ❌ no "updated N s ago" | ❌ | ❌ | ❌ | ❌ | ❌ | n/a |
| **Offline or realtime dropped** | ❌ silent | ❌ | ❌ | ❌ | ❌ | ❌ | n/a |
| **Frozen season** | ◐ countdown hidden | ◐ | n/a | n/a | n/a | ✅ upload form replaced | n/a |
| **Banned** | n/a | ✅ removed from the board | n/a | n/a | ✅ "This bot is banned." | ✅ "This bot is banned. Contact the organisers." | n/a |
| **Reduced motion** | ✅ static SVG fallback | n/a | n/a | n/a | n/a | n/a | n/a |
| **No JS** | ✅ SVG board | ✅ server-rendered | ✅ | ✅ | ✅ | ◐ upload button disabled until hydration | ◐ |

Two good decisions to keep. The placeholders are static ruled rows, not shimmer, which suits data that arrives in under a second. Every section has its own error boundary, so one failed query can't blank the page.

---

## 6. Edge cases by area

Each row: the case, what happens today, whether it's acceptable.

### 6.1 Sign-in and identity

| Case | Today | OK? |
|---|---|---|
| Non-college Google account | Refused with a clear domain message | ✅ |
| Subdomain email (`@cse.iiitdmj.ac.in`) | Refused (exact match) | ❌ decide the policy and say it in the copy |
| Google app still in "testing" mode | Only listed test users can sign in. Everyone else gets a Google error page, not ours | ❌ blocks launch |
| User cancels at Google | "Sign-in was cancelled." | ✅ |
| Sign-in link reused or expired | "That sign-in link expired or was already used. Try again." | ✅ |
| Email local part is a roll number | Becomes the public bot name and handle, permanently | ❌ privacy |
| Two students whose local parts clean to the same handle | Second gets `name_a3f9` | ◐ ugly, and not editable |
| Local part shorter than 2 valid characters | Becomes "player" or "player_xxxx" | ◐ |
| Unicode or very long local part | Stripped to `[a-z0-9_]`, cut to 24 characters | ◐ may become unrecognisable |
| Session expires mid-upload | "Your session expired. Sign in again." as plain text, no link | ◐ add the link and keep the chosen file |
| Signed in on `localhost`, browsing `127.0.0.1` | Looks signed out | dev only |
| `next` parameter tampering (`//evil.com`) | Sanitised to `/me` | ✅ |
| Profile row exists but the bot row doesn't | "Your account has no bot. Contact the organisers." | ◐ no contact named |

### 6.2 Upload

| Case | Today | OK? |
|---|---|---|
| Wrong extension, `.PY` uppercase | Case-insensitive pass | ✅ |
| `.ipynb` notebook | "Choose a .py file." | ◐ notebook users are likely here, so tell them how to export |
| Empty file, file over 1 MB, binary | Clear copy for each | ✅ |
| Exactly 1,000,000 bytes, or 1,048,576 | The web limit is 1,000,000, the bucket limit 1,048,576 | ✅ consistent at the web layer |
| Double-click Upload | Button disabled while pending. The DB serialises per bot (`for update`) | ✅ |
| Two tabs uploading at once | Serialised. The second hits the cooldown | ✅ but the message doesn't say it was the other tab |
| Same file uploaded twice | New version, cooldown spent, no dedupe on sha256 | ◐ warn "identical to vN" |
| Upload during cooldown | "You can upload again in X min Y s." | ✅ copy, ❌ policy (problem 5) |
| Upload just as the season freezes | PS001 "Submissions are closed for this season." and the stored file is cleaned up | ✅ |
| Banned user uploads | PS003 | ✅ |
| Storage is down | "Upload failed, please try again." (also shown when there's no bot row) | ◐ one generic message for different causes |
| Navigate away during "Uploading…" | The server action may finish without the user seeing it. `/me` shows the truth on return | ✅ |
| Phone browser | `accept=".py"` may grey out files on some mobile pickers. The whole dev loop is desktop anyway | ◐ say "best on desktop" |
| Upload while the worker is offline | "Checking…" forever | ❌ problem 1 |

### 6.3 Validation

| Case | Today | OK? |
|---|---|---|
| Disallowed import (`os`, `sys`, `pickle`) | Rejected: `line 1: import 'os' is not allowed` | ✅ |
| Blocked builtin (`open`, `getattr`, `eval`) | Rejected with line | ✅ |
| `numpy.load` | "'load' on numpy is not allowed; use papersseum.load_weights" | ✅ teaches the fix |
| Syntax error | Rejected with Python's message | ✅ |
| No `class Agent` | Rejected as a reset failure: "'…' must define a class named 'Agent'" | ◐ correct but phrased as a crash |
| `reset()` over 2 s (loading a big model) | Rejected "reset exceeded 2.0s" | ✅ but weights can't be uploaded anyway |
| `act()` over 50 ms on more than 20% of 200 decisions | Rejected "agent is too slow: k of n decisions over 50 ms" | ✅ copy, ◐ local validate passes it |
| `act()` returns 3 or `None` once | Validation rejects | ✅ strict, good |
| More than 20 violations | First 20 shown, then "and N more" | ✅ |
| Bot passes validation but plays terribly | Becomes active, replaces the good version | ❌ problem 4 |
| Bot is nondeterministic (uses `random` without the seed) | Allowed. Replays still reproduce, because actions are logged | ✅ |
| `import torch` | Passes the scan. Fails at reset if the image lacks torch (inference) | ❌ say whether torch is available |
| Infrastructure fails 3 times | "Validation could not run. Try uploading again.", but the cooldown blocks the retry | ❌ problem 5 |
| Worker dies mid-validation | Lease expires, the job is requeued within about a minute, or rejected "Worker stopped responding" after 3 tries | ✅ backend, ❌ user sees nothing different |

### 6.4 Matchmaking and matches

| Case | Today | OK? |
|---|---|---|
| Zero player bots | No round row, home shows "No matches yet" | ✅ |
| 1 to 4 players | Padded with house bots | ✅ |
| House bots missing (bad seed or migration) | Short groups are silently skipped, so some players never play (inference) | ❌ |
| N not a multiple of 5 | Last group padded with house bots | ✅ |
| New version uploaded while a match is queued | Old pinned version plays it | ◐ match page doesn't say which version played |
| Bot banned while its match is queued | Still plays | ◐ |
| Match crashes 3 times | "Failed", never retried, error not shown | ❌ |
| One bot crashes mid-match | Plays straight for the rest, rated normally, labelled "crashed" | ◐ owner never learns why |
| Backlog of 60 or more jobs | Rounds skipped silently, countdown still counts | ❌ problem 10 |
| Worker on preemptible VM is killed | Lease expires, job retried | ✅ |
| Engine hash set wrongly | All workers refuse jobs, nothing plays, nobody is told | ❌ |
| Idle-stop | Never powers off while the season is live | ✅ |

### 6.5 Rating and leaderboard

| Case | Today | OK? |
|---|---|---|
| Brand-new bot, 0 games | Not on the board until it has an active version. Then it ranks near the bottom (score about 300) | ◐ show "provisional" or "not yet rated" rather than a low number |
| House bot ranks above most players | Ranked alongside players | ◐ consider a separate tier or a marker in the rank column |
| Two bots with identical scores | Order not specified in the view | ◐ |
| New version much better or worse | Inherits the bot's Elo | ◐ say so, or show per-version Elo |
| Only one match per 15 minutes | 96 matches a day at most. Rating converges slowly early in the season | ◐ raise `games_per_round` when there are few players |
| Very long bot name (24 chars) | Fits. Untested at narrow widths | ◐ |
| 200 or more bots | Not paginated. Untested | ❌ test at 200 rows |

### 6.6 Replays and determinism

| Case | Today | OK? |
|---|---|---|
| Download replay of a finished match | "Download replay" with a note to render via CLI | ✅ |
| Failed match | No replay link | ✅ |
| Local engine older than the server's | Replay may not re-run identically. No warning | ◐ compare hashes in the CLI |
| Render without ffmpeg | CLI error | ◐ |
| Home replay fails to load | Static board stays, console warning | ✅ |
| Spectator on a slow phone | Canvas pauses off-screen | ✅ |

### 6.7 Time and live updates

| Case | Today | OK? |
|---|---|---|
| User outside India | All times in Asia/Kolkata with no label | ◐ campus is in IST, so acceptable. Label it |
| Tab left open overnight | Realtime may drop silently and data goes stale | ❌ |
| Countdown during a skipped round | Wrong | ❌ |
| 24 hour boundary | Switches from "N h ago" to "14 Oct" | ✅ |

---

## 7. Where the copy promises more than the code delivers

| The product says | What actually happens |
|---|---|
| "Elo decides who's on top when the season ends." | There is no season end, no date and no final round. |
| "usually a few minutes" (while checking) | Unbounded if the worker is down. |
| README: "Your agent can be … a trained neural net" | Weights can't be uploaded. |
| README: "a match with the server's hash means local results equal ladder results" | True for the engine. Not true for your agent's moves, because server timing turns late moves into "straight". |
| Spec: "This match couldn't be played: <error>" | The error is dropped. |
| "Validation could not run. Try uploading again." | The cooldown blocks the retry for 10 minutes. |
| "Contact the organisers." | No contact is named anywhere. |

---

## 8. Accessibility and responsive

| Check | Today | Sev |
|---|---|---|
| Landmarks, `lang`, `aria-current`, `role="status"` and `role="alert"` | ✅ present | |
| Focus ring | Browser default only. No custom `:focus-visible` token | 2 |
| Skip link | None | 1 |
| Player colours | 9 px swatches next to names. The board relies on hue alone across 5 players | 2 for colour-blind users |
| Elo chart | SVG with an aria-label giving start and end only. No table alternative | 1 |
| Status colour | Always paired with text | ✅ |
| Reduced motion | Board falls back to a static image | ✅ |
| Tables on mobile | Scroll horizontally inside a container | ✅ |
| Hit targets | Text links in tables. Unmeasured against the 24 px AA floor | check |
| Dark mode | Follows the system, both themes tokenised | ✅ |

---

## 9. Recommended fixes, in order

Each fix names the problem it closes. Effort is a rough guess: **S** under a day, **M** a few days, **L** a week or more.

1. **A stuck state for checking (problem 1), S.** After 10 minutes in pending or validating, show "Still waiting for a test runner. Our matches may be paused." Publish worker freshness (`workers.last_seen`) through a view and show "Matches paused" site-wide when no worker has been seen for 5 minutes. This also fixes the countdown lie (problem 10).
2. **Refund the cooldown for platform faults (problem 5), S.** Exclude submissions rejected with "Validation could not run" from the cooldown query. Consider excluding scan-rejected uploads too, because they cost the server almost nothing.
3. **Show why a seat crashed and how often a bot errored (problem 3), S to M.** Store the status (reset_failed, unresponsive, too_slow) and an error count per seat. Show it to the owner on the match page and as a strip on `/me`.
4. **Version control for owners (problem 4), M.** "Make this version active" on any previously active version, plus a note on upload that "This replaces vN on the ladder immediately." Show which version played on each match row.
5. **A replay viewer (problem 2), M to L.** The home page already decodes and draws a replay on canvas. Point that component at the match's replay with play, pause, step, a 1x/2x/4x speed control and a scrubber (with step buttons as the single-pointer alternative), plus player labels. This is the highest-value feature not yet built.
6. **Season lifecycle (problem 8), M.** Add `opens_at`, `closes_at` and a `final_at` to the season. Show a countdown to close, warn 24 hours before the freeze, then a final standings page.
7. **Make local validate match the server (problem 6), M.** Add a `--strict` mode that runs self-play, the 2 s reset limit and the 50 ms strike rule on one core, and make the web copy name it.
8. **A minimal organiser panel (problem 9), M.** Freeze, ban with a reason, retry a failed match, worker health. Gate it on the `admins` table that already exists. Name a contact on the banned and no-bot messages.
9. **Identity at signup, S.** Warn before first sign-in that the email local part becomes the public bot name, and allow one rename.
10. **Freshness and failure copy, S.** "Updated N s ago" with a reconnecting state, render `match.error`, and rewrite `app/error.tsx` to say what failed and offer "Try again" and "Home".
11. **Weights (problem 7), L.** Accept a zip or a second file upload with a size cap, and state plainly whether torch is in the image.

---

## 10. What would change this analysis

The ranking assumes competitors care most about watching their bot and iterating quickly. If competitors mostly want the final leaderboard and bragging rights, season lifecycle (fix 6) moves above the replay viewer (fix 5).

The cheapest test that settles it: run a cognitive walkthrough with 3 students from the target cohort on the first-run path (sign in, upload starter, wait, see first match), then ask each one which of fixes 5 and 6 they'd want first. Half a day, no tooling.

---

**Sources.** Code facts come from the web app, migrations, worker and `papersseum` package at `f009d88`, with file and line references in the research notes. Method and state rules come from the vault: `30 Resources/design-research/Cognitive walkthrough.md`, `Heuristic evaluation.md`, `Severity rating schemes.md`, `Outcome-Driven Innovation.md`, `Jobs to be Done progress lineage.md`, `Service design.md`, and `20 Areas/Design Engineering/Craft-Interaction/Empty, loading, skeleton, error - four states are the minimum a screen owes.md`, plus the Design Engineering notes on wait states, optimistic UI, confidence UX, non-determinism and reduced motion.

**Skills used:** design-slice (context ledger, state enumeration), cognitive walkthrough and heuristic evaluation (method), Outcome-Driven Innovation job map (task structure), Jobs to be Done forces (personas).
