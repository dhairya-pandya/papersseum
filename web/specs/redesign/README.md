# Papersseum redesign: agent context

This folder is the written version of the FigJam board **"Papersseum: IA, architecture and user flows"** (https://www.figma.com/board/CqFXPKq02r0qmPv17SphFt), built on 2026-10-15 against `main` at `f009d88`. Read this file first, then only the section files your task needs.

Everything not marked `exists` is a **proposal**. None of it has been tested with students. Personas are inferred from seed data (IIITDM Jabalpur students, `@iiitdmj.ac.in`).

## Files

| File | Board section | Read it when |
|---|---|---|
| `01-sitemap.md` | A. Sitemap | Adding or changing a page or route |
| `02-architecture.md` | B. System architecture | Touching the database, worker, storage, realtime or the CLI |
| `03-state-machines.md` | C. State machines | Changing submission, match or season status |
| `04-flows.md` | D-I. Six user flows | Building any user-facing journey |
| `05-state-matrix.md` | J. State matrix | Building any screen (loading, empty, error and the rest) |
| `06-edge-cases.md` | K. Edge cases | Writing validation, error copy or tests |
| `07-roadmap.md` | L. Roadmap | Picking what to build next |
| `08-frontend-implementation-plan.md` | n/a | Building the redesign: design system, motion, pages |
| `09-backend-implementation-plan.md` | n/a | Building server actions, route handlers, worker features and CLI tools |
| `10-db-asks-for-infra-owner.md` | n/a | Handing database and infra work to the infra owner |
| `research/` | n/a | Repo, backend, skills and reference audits behind plans 08 and 09 |

Related docs one level up:
- `../2026-10-15-task-analysis.md`: what users need to do, where they fail today, severity-ranked.
- `../2026-10-15-constraints.md`: measured costs, platform limits and the verdict on each proposal.
- `../2026-10-13-web-app-design.md`: the original web app design spec.

## Status legend

| Tag | Board colour | Meaning |
|---|---|---|
| `exists` | White | Built today, no change proposed |
| `change` | Yellow | Built today, needs change |
| `new` | Green | Does not exist |
| `decision` | Violet diamond | A branch in a flow |
| `error` | Red | Failure or error state |
| `system` | Blue | Backend that exists today |
| `terminal` | Black | Start or end of a flow |

## Principles the design applies

1. Every wait has a stage and a ceiling. Each async state has a timeout state.
2. Diagnosis before motivation. Every loss is explainable from the match page.
3. Uploading never destroys a working bot. Versions are reversible.
4. Errors name what failed, why, and the next step. Platform faults never cost the user.
5. Honest system status. If matches are paused, every page says so.
6. Targets near the user, not only the top of the ladder.

## Hard rules for any agent building from this

These come from the constraints review. Breaking them breaks the platform or the budget.

1. **Do not edit the engine modules** (`papersseum/` constants, geometry, state, movement, trail, capture, death, respawn, engine, observation, env). Any edit changes `ENGINE_HASH`. Every worker then refuses jobs until the sandbox image is rebuilt and the hash re-pinned. Put UX features (reports, kill events, viewer data) in separate modules. To capture who killed whom, wrap `papersseum.death.kill` at runtime in the report code.
2. **Browsers have no write access** (RLS is read-only). Every new write (rollback, rename, settings, admin) goes through a server action or a `security definer` database function that checks `auth.uid()`. Never grant table writes to `anon` or `authenticated`.
3. **Realtime only on `/me`**, filtered to the user's own bot. Public pages poll every 30 s and show "Updated N s ago". The free plan's 2 M messages a month runs out in about 5 days if public pages subscribe.
4. **Replay viewer frames are drawn on demand.** Use a `render` job, cache the result for 7 days, then delete. Do not pre-draw every match: 137 KB each fills 1 GB of storage in about a week at 50 players.
5. **Weights are numpy only** (`.npy`, `.npz`), capped at about 5 MB. Torch is not viable at 512 MB and a 2 s reset (estimated).
6. **The in-app inbox is the main notification channel.** Email is opt-in, via Resend, which allows 100 a day on its free tier.
7. **Bot names are URL keys** (`/bots/[name]`). A rename must leave a redirect from the old name and reserve it.
8. **One worker plays one match at a time**, about 35 to 110 players per worker. Surface skipped rounds; never skip silently.
9. **Never ship a subprocess-backend worker against a shared database.** It is not a sandbox.

## Open questions that change the plan

- How many students will enter? This decides workers, plan tier and round interval.
- How long is a season?
- What's the budget: $0, about $40 a month, or more?
- Does anyone need torch?
- Which domain will host it? Google brand verification and email sending both need one.

## Code map (where things live today)

| Area | Path |
|---|---|
| Pages | `web/app/` (`page.tsx`, `leaderboard/`, `matches/`, `matches/[id]/`, `bots/[name]/`, `me/`, `getting-started/`, `sign-in/`, `auth/callback/`) |
| Data reads | `web/lib/queries.ts` |
| Upload rules | `web/lib/upload-rules.ts`, `web/lib/upload.ts`, `web/app/me/actions.ts` |
| Status labels | `web/lib/format.ts` |
| Realtime | `web/components/live-refresh.tsx` |
| Home replay canvas | `web/components/board-replay.tsx`, format in `web/scripts/make_replay.py` and `web/lib/replay-format.ts` |
| Schema and RPCs | `supabase/migrations/*.sql` |
| Worker | `worker/src/` (job loop, runner, db) |
| Static scan | `papersseum/security/static_check.py` |
| Sandbox runner | `papersseum/sandbox/` |
| Rating | `papersseum/rating.py` |
| Replays | `papersseum/match.py` (`replay_match`, `iter_frames`), `papersseum/replay_io.py` |
