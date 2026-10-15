# 05. Screen state matrix (proposed)

Board section J. What each screen shows in every state it owes, not only success. Empty states teach the next step. Errors name what failed, why, and what to do next. Placeholders stay static ruled rows (not shimmer), which matches today's `Placeholder` component.

| Screen | Loading | Empty | Error | Partial | Stale or offline | In progress | Permission |
|---|---|---|---|---|---|---|---|
| Home `/` | Static ruled rows per section | "No matches yet. First round at 14:45" + Enter CTA | Per section: "Couldn't load X." + Try again | Sections load independently | "Updated 20 s ago"; paused banner | Live board, next-round countdown | Public |
| Leaderboard | 8 ruled rows | "Be the first on the ladder" + Upload CTA | Retry inside the table block | House bots marked; 0-game bots "Not rated yet" | Freshness stamp; polls every 30 s | n/a | Public |
| Matches | 10 ruled rows | "First round starts at 14:45 IST" | Retry inside the list | Deleted bot shown as "deleted bot" | Freshness stamp | Waiting and Playing chips refresh on poll | Public |
| Match `/matches/[id]` | Rows + viewer frame at final size | n/a | Replay failed: static final board + Download | Crashed seat shows its reason | Polls while queued or running | "Not finished yet" + seat list; "Preparing replay" on first view | Public |
| Bot profile | 8 ruled rows | "No matches yet. Next round 14:45" | Retry per block | "a deleted account" owner | Freshness stamp | n/a | Public |
| My bot `/me` | 6 ruled rows | "Upload your first bot" + Quickstart link | Retry per block | Reports missing for some matches: show the rest | Paused banner with Status link | Checking with stage and queue position (realtime) | Signed out: sign-in, then back here |
| Upload | n/a | n/a | Inline field errors; server refusals with reason and next step | n/a | Offline: submit disabled with the reason | "Uploading…" at fixed width, `aria-disabled` | Owner only; Closed and Banned replace the form |
| Versions | Ruled rows | "No uploads yet" + CLI quickstart | Retry | Over 50 versions: paginate | n/a | Checking row updates live | Owner only |
| Diagnostics | Ruled rows | "No errors in your last 20 matches" | Retry | Report pending for the newest match | n/a | n/a | Owner only |
| Sign in | None needed | n/a | 4 coded errors: domain, cancelled, expired, failed | n/a | n/a | "Opening Google…" | Signed in: redirect to `next` |
| Status | Ruled rows | "All systems running" | "Status unavailable" (never a fake green) | n/a | Auto-refresh every 30 s | Incident in progress + expected resume | Public |
| Admin | Ruled rows | "No failed matches" | Inline action errors | n/a | n/a | Action pending, then confirmation | Admins only; others get Not found |

## Rules that apply to every screen

- A query error must never render as an empty state. Read the error flag explicitly.
- Retry from an error keeps the error block mounted until the retry resolves, so focus doesn't drop.
- Don't replay enter animations on polling or realtime updates.
- The pending button keeps its width (stacked label) and uses `aria-disabled`, not `disabled`, so focus survives.
- Status colour is always paired with text.
- Times are labelled IST.
