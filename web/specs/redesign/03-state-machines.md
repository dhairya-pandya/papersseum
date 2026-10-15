# 03. State machines

Board section C. Each state lists the label the user sees. `(new)` marks a proposed state or transition.

## C1. Upload (submission)

Database enum today: `pending`, `validating`, `active`, `rejected`, `superseded`.

| State | User sees | Tag |
|---|---|---|
| Upload accepted | "Version N uploaded. It's being checked now." | exists |
| pending | "Checking…" plus queue position | change (add position) |
| validating | "Checking…" plus the stage: scan, then test match | change (add stage) |
| stuck | "Still waiting for a test runner. Matches are paused." plus a Status link | new (UI state, not an enum value: pending or validating older than 10 min with no fresh worker) |
| active | "Active, playing on the ladder" | exists |
| superseded | "Replaced by vN" | exists |
| rejected | Up to 20 violations with line numbers and a fix hint | exists (add fix hints) |
| rejected: could not run | After 3 infra failures. No cooldown charged. Retry button | change |
| Make active | Owner rolls back to this version | new |

| From | To | Trigger |
|---|---|---|
| Upload accepted | pending | version created |
| pending | validating | worker claims |
| validating | active | passed |
| validating | rejected | scan or test match failed |
| validating | rejected: could not run | 3 infra failures |
| validating | pending | lease lost, retry |
| pending | stuck (new) | no claim in 10 min |
| stuck | pending | worker back |
| active | superseded | a newer version passes |
| superseded | Make active (new) | owner rollback |
| Make active | active | set active (re-validate first if `ENGINE_HASH` changed since it passed) |

## C2. Match

Database enum: `queued`, `running`, `done`, `failed`.

| State | User sees | Tag |
|---|---|---|
| Scheduled by round | versions pinned, seed drawn | exists |
| queued | "Waiting" | exists |
| running | "Playing" | exists |
| done | "Finished", replay saved, Elo updated | exists |
| report computed | deaths, coverage curve, errors per seat | new |
| owners notified | inbox, plus email if opted in | new |
| Attempts left? | decision: 3 attempts | exists |
| failed | "Couldn't be played: <reason>". The reason is in `matches.error` but is not rendered today | change |
| Organiser retry | from `/admin/matches` | new |

| From | To | Trigger |
|---|---|---|
| Scheduled | queued | round created |
| queued | running | worker claims |
| running | done | complete |
| done | report computed (new) | worker, after each match |
| report computed | owners notified (new) | |
| running | Attempts left? | crash, timeout, lease lost |
| Attempts left? | queued | yes, requeue |
| Attempts left? | failed | no (3 used) |
| failed | Organiser retry (new) | admin action |
| Organiser retry | queued | requeue |

## C3. Season

Today only a `frozen` flag exists, set by hand in SQL.

| State | User sees | Tag |
|---|---|---|
| Draft | dates set: opens, closes, final | new |
| Open | uploads, plus a round every 15 min | change (exists as `frozen = false`) |
| Closing soon | T-24 h banner and email | new |
| Uploads closed | frozen; the ladder keeps playing | change |
| Final round | N matches per bot, fixed versions | new |
| Final standings | winners announced | new |
| Archived | read-only, linked from `/season` | new |
| Paused | no worker heartbeat: banner on every page | new |
| Final extended | if paused during the final | new |

| From | To | Trigger |
|---|---|---|
| Draft | Open | `opens_at` |
| Open | Closing soon | `closes_at` minus 24 h |
| Closing soon | Uploads closed | `closes_at` |
| Uploads closed | Final round | `final_at` |
| Final round | Final standings | final complete (Plackett-Luce ranking computed by the worker) |
| Final standings | Archived | |
| Open | Paused | worker down 5 min |
| Paused | Open | resumes |
| Final round | Final extended | worker down |
| Final extended | Final round | resumes |
