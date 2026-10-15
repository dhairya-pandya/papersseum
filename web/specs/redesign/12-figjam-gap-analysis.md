# FigJam flows vs the app: gaps and build order (2026-10-15)

Source: the Papersseum FigJam board (`CqFXPKq02r0qmPv17SphFt`), sections A to L. I read every section: the sitemap, system architecture, the three state machines, flows 1 to 6, the screen state matrix, the edge-case stickies and the roadmap. Compared against `redesign/arena` at d81288f.

## Already built

| Board item | Where |
| --- | --- |
| Home, Leaderboard, Matches, Match viewer, Bot profile, Status | `/`, `/leaderboard`, `/matches`, `/matches/[id]`, `/bots/[name]`, `/status` |
| Learn and quickstart | `/learn`, `/docs`, `/docs/getting-started` |
| Sign in with the four coded errors | `/sign-in`, `lib/auth-errors.ts` |
| My bot overview, versions with scorecards and Make active, inbox, settings with rename and email | `/me`, `/me/versions`, `/me/inbox`, `/me/settings` |
| "Matches are paused" banner on every page | `components/shell/paused-banner.tsx` |
| Organiser data loaders | `lib/server/admin.ts` (no pages yet) |

## Gaps I can build now, in order

Each needs no schema change, or degrades to an honest "not switched on yet" state until the friend's ask ships.

| # | Gap | Board source | Priority | Waits on |
| --- | --- | --- | --- | --- |
| 1 | Upload progress on `/me`: the stage (queued, scan, test match) and a stuck state after 10 min with no runner, linking to Status | C1 state machine, Flow 1 steps 10 to 11, principle 1 | P0 | none |
| 2 | Welcome on first sign-in: preview the public bot name, one rename, next step is the quickstart | Sitemap "Welcome", Flow 1, Identity stickies | P0 | none (rename exists) |
| 3 | Freshness stamp, "Updated 20 s ago", on every polled page | Matrix column "Stale or offline" | P0 | none |
| 4 | Leaderboard: "Not rated yet" for 0 games, a provisional mark under 10 games, your own row pinned | Sitemap "Leaderboard", Rating stickies | P1 | none |
| 5 | Match viewer markers for deaths, captures and lead changes on the scrubber | Sitemap "Match", Flow 3 | P1 | none (`lib/arena/events.ts` derives them from the replay) |
| 6 | Season page: schedule, how the final is scored, standings | Sitemap "Season", Flow 5 | P1 | A8 dates, A11 final; shows "dates not set" until then |
| 7 | Organiser panel: bots with ban reason, failed matches with Retry, workers | Sitemap "Organiser", Flow 6 | P2 | A12 requeue for Retry |

## Gaps that belong to the database owner

Already filed in `10-db-asks-for-infra-owner.md`: crash reason per seat (A4), cooldown refund on platform faults (A5), season dates (A8), notifications (A10), final round (A11), requeue (A12). Match reports, Diagnostics and the weekly digest also need a `match_reports` table the board proposes; that is a new ask.

## Not started, by choice

- Separate `/me/upload` page: the upload form on `/me` covers the flow; a split adds a click.
- Header nav change to "Season": waits until the Season page exists.
- CLI items (`validate --strict`, `replay --at`): Python package work, outside the web app.
