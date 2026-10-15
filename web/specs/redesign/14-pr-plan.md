# PR plan for the redesign (2026-10-15)

How the work on `redesign/arena` reaches `main`. This file stays local with the rest of `specs/`; it is not part of any PR.

## Where things stand

- `redesign/arena` has 69 commits on top of `main` at `498c78d`. The first 17 are the Pyodide replay work, which already landed upstream as #18, so they drop out of the diff once `main` is merged in.
- `origin/main` is 48 commits ahead (#18 to #26). The one that matters is #22, which moved the web app into `features/<area>/` and all tests into `tests/unit` and `tests/integration`.
- A trial merge gives 25 conflicts. Every one is a file both sides touched, plus four new Learn files that #22's folder move left in the old place. No conflict is in logic we can't read both sides of.

## What ships and what stays local

| Ships in the PRs | Stays on `redesign/arena` only |
| --- | --- |
| Web app code, tests, assets | `web/specs/**` (all redesign docs, research, this plan, the handoff doc) |
| Worker and CLI code and tests | `web/app/playground/**` (hero variations and the UI kitchen sink) |
| `package.json` changes, CI workflow change | `web/CLAUDE.md` (design rules for agents) |
| Dev login and Agentation, both dead code outside `next dev` | `web/AGENTS.md` local edit, `my_agent.py` |

Nothing outside the playground imports from it, so removing it from the PR branches breaks nothing. Checked with grep.

## Step 1. Merge `main` into the work

On a separate worktree (`D:\Coding\papersseum-pr`, branch `redesign/arena-merge`) so the dev server on 3005 keeps running.

| Conflict | Resolution |
| --- | --- |
| `package.json`, `package-lock.json` | Union of dependencies, then `npm install` to regenerate the lock file. Never hand-edit the lock file. |
| `vitest.config.mts` | Upstream's `tests/` include pattern, plus our `styles/*.test.ts`. |
| `lib/supabase/server.ts` | Upstream body plus our dev-login short circuit in `getUserId`. |
| `features/ladder/queries.ts`, `leaderboard-table.tsx`, `match-list.tsx` | Upstream file location, our content. These files moved upstream but barely changed there, so diff upstream's edits against `498c78d` and re-apply them on top of ours. |
| `features/replay/components/board-replay.tsx`, `replay-viewer.tsx` | Upstream has review fixes (#21: seek clock, heartbeat reconnect); we have characters, the quieter HUD and key moments. Keep both and re-run the replay tests. |
| `app/privacy/page.tsx` (both added one) | Upstream's text, since it was reviewed for what we actually collect; our page layout around it. |
| `components/site-header.tsx`, `site-footer.tsx` (we deleted, upstream edited) | Keep the delete. Port upstream's edit (the Privacy link in the footer) into `components/shell/`. |
| Route pages (`app/page.tsx`, leaderboard, matches, bots, me, learn, sign-in) | Ours, with import paths moved to `features/`. |
| `components/learn/{course-map,lesson-art,progress}` | Move to `features/learn/components/`, as #22 did for the rest of Learn. |
| `worker/tests/test_main.py` | Keep both sides' tests. |

Then follow #22's convention for everything new we added: tests go to `tests/unit/...`, and feature code with one owner goes under `features/<area>/`. Shared UI (`components/ui`, `shell`, `brand`, `character`, `motion`) stays in `components/`.

Gate before moving on: `tsc`, `eslint`, `vitest`, `pytest` (worker and package), `next build`, and every route loaded in the browser in light, dark and at 390 px.

## Step 2. Close the edge cases

`15-edge-case-audit.md` walks 165 cases and states from the FigJam board, the state matrix and the task analysis: 60 Built, 47 Partial, 25 Missing, 28 Needs-DB, 5 Out of scope. Every Missing and Partial row the web or worker can handle with today's schema gets fixed on the merge branch before any PR opens. Needs-DB rows are in `13-handoff-for-db-owner.md`. The five out-of-scope rows are CLI and ops items (Google consent screen, Supabase free-tier pause, `games_per_round` tuning).

| Package | Cases |
| --- | --- |
| E1 Upload | Session expired links to sign-in; second tab says "another upload just started", not the cooldown; upload button uses `Button pending` (no width jump); storage down and missing bot get separate messages; `.ipynb` says "export as .py"; identical file is caught by hash before upload ("Identical to v4", no cooldown spent); submit disabled offline; phone shows "best on desktop"; "usually a few minutes" only when the queue is short; rejected rows show fix hints; superseded rows say which version replaced them |
| E2 Match page | Failed match shows why (`matches.error`); each seat shows the version that played; a bot banned while queued is marked; replay failure falls back to the final board; "Preparing replay" and a viewer-sized skeleton while loading; one error boundary per block |
| E3 Live data | Freshness stamp on `/matches` and Home; Realtime drop falls back to polling and says "Reconnecting"; Checking rows on `/me/versions` update live |
| E4 Ladder and profile | Ties ordered by games, then age; 0-game profile says "Not rated yet"; house-bot mark in the compact table; empty states with a next step on Leaderboard, `/me` and Home; leaderboard paginates past 100 bots; 32-character names tested at 390 px; times labelled IST; profile empty state gives the next round time; countdown hides when a round is being skipped for backlog |
| E5 Organiser | `/admin` page: bots with ban and unban, failed jobs with Retry, workers with last heartbeat, engine hash, a warning when house bots are missing, "No failed matches" empty state; non-organisers get Not found; Organiser test user in the dev login |
| E6 Worker | Check whether #23 already fixes the engine-hash crash (`claim_job` outside the `try`); if not, fix it. `papersseum-final --write` says "not deployed yet" and exits non-zero instead of a traceback |
| E7 Copy and errors | `torch` availability stated in the docs; "Contact the organisers" names a real contact; `app/error.tsx` gets a Home link; sign-in has a loading state; Status uses ruled rows and says when matches are expected to resume |
| E8 Hardening | `loadCheckProgress` checks ownership itself; rename and make-active read the first row of a `returns table` result |

Each package ends with the gate from step 1 and a browser pass over the routes it touched, in light, dark and at 390 px.

## Step 3. Cut a stack of four PRs

One 14k-line PR can't be reviewed properly, and the parts have different reviewers. The stack, with each layer passing the full gate on its own:

| # | Branch | Base | Contents | Size (approx.) |
| --- | --- | --- | --- | --- |
| 1 | `pr/worker` | `main` | Worker and CLI: seat status and error in results, notifications and opt-in email, final standings (Plackett-Luce), match reports, `replay --at`, `validate --strict` | 1.3k lines |
| 2 | `pr/server` | `main` | Web server layer: result type, RPC helper that reports undeployed functions, arena status, season phases, rename, make active, email opt-in, mark read, organiser guard with freeze, ban and requeue, scorecards, notifications query, upload check progress | 1.3k lines |
| 3 | `pr/ui` | PR 2 | Design system: tokens, Geist fonts, theme toggle, UI primitives, button hover, logo and icons, pixel characters, motion runtime, new shell and nav | 4k lines |
| 4 | `pr/pages` | PR 3 | Every route on the new system: home, leaderboard, matches, match viewer with key moments, bot profile, status, docs, Learn, me, welcome, sign-in, 404, legal. Plus the dev login and Agentation. | 7k lines |

PR 1 doesn't depend on any web PR, so it can merge first or in parallel. If PR 4 still runs past about 5k lines after the merge, it splits into 4a (public pages) and 4b (signed-in pages, welcome, dev login).

Branches are cut from the merge result by path (`git checkout redesign/arena-merge -- <paths>`), one commit per logical change, not replayed from the 69 original commits. The history in each PR then reads as the change, not as the order we happened to work in.

## Step 4. Each PR description

- What changed and why, in user terms first.
- How to test it: dev login links, the routes to open, what each test user shows.
- What waits on the database, with ask numbers from the handoff doc. Every feature that calls a function that doesn't exist yet says "Not switched on yet" instead of failing, and the PR says which those are.
- Screenshots in light and dark for any visual change.
- Known gaps, stated: the flaky `neural.test.ts` (fails about 1 run in 3, predates this work), and anything not verified.

## Step 5. Push and follow CI

Push each branch, open the PRs as a stack, link each to this thread, then watch CI (`gh run watch`) until green. A failing run gets read and fixed, not re-run until it passes.
