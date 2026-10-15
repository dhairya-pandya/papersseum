# Papersseum Backend Functions: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the application backend for the redesign: the web server layer (server actions, route handlers, private reads, admin), the derived stats, the worker features (seat reasons, notifications, final standings) and the CLI tools (`report`, `replay --at`, `validate --strict`). Database schema and Google Cloud stay with the infra owner.

**Architecture:** Every new write goes through a database function the infra owner ships. Our code calls it through one helper, `callRpc`, that turns "this function doesn't exist yet" into a typed `unavailable` result, so a feature lights up the moment its function is deployed and shows an honest "not switched on yet" state until then. Reads of private tables (workers, jobs, rounds, admins) happen only on the server with the secret key and return derived fields, never raw rows. Match analysis (kills, coverage curve) is pure Python outside the engine hash, used by the CLI now and by the browser engine from PR #18 later.

**Tech Stack:** Next.js 16 server actions and route handlers, `@supabase/supabase-js`, Vitest. Python 3.12 with psycopg and httpx in the worker, pytest. Resend's HTTP API for email (no SDK).

**Spec:** `web/specs/2026-10-15-constraints.md` (section 4 is the feature list and its verdicts), `web/specs/2026-10-15-task-analysis.md`, `research/backend-audit.md` (what exists today, with signatures), and `08-frontend-implementation-plan.md` (pages and design system). Database asks with draft SQL are in `10-db-asks-for-infra-owner.md`.

## Global Constraints

- No em dashes or en dashes in any file, comment, copy, or commit message.
- **Scope:** no files under `supabase/` or `deploy/` change. Schema, SQL functions, policies, cron, buckets and VMs are the infra owner's. Everything we need from them is in `10-db-asks-for-infra-owner.md`, with draft SQL they are free to rewrite.
- **Engine hash:** never edit `constants, geometry, state, movement, trail, capture, death, respawn, engine, observation, env`. A test asserts `ENGINE_HASH` is unchanged (Task P1).
- **Participant resources:** `COMPETITION.md`, `README.md`, `papersseum/templates.py`, `examples/*`, `resources/**` keep their text. New CLI flags get documented in the CLI's own `--help`, not by editing those files.
- **Writes:** browsers never write tables. User writes go through `callRpc` to a function the infra owner ships. The only direct table writes from our code are the two admin flips that touch existing columns (`season.frozen`, `bots.banned`), each behind `requireAdmin()`.
- **Secret key:** imported only from files that start with `import "server-only"`. Functions that use it return derived plain objects; a test per loader checks no extra keys leak.
- **One disclosed cast:** `web/lib/server/rpc.ts` calls `client.rpc` through a single untyped adapter (`as unknown as RpcFn`) because the generated `database.types.ts` won't know the new function names until the infra owner ships them and the types are regenerated. That is the only cast; remove it when types are regenerated (tracked in Task B1, Step 6).
- **Errors:** never swallow. Every caught error is either returned as a typed `Fail` or logged with `console.error` (web) / `log.exception` (worker), and the user sees what failed, why, and what to do.
- **Copy:** sentence case, buttons say what happens, errors name what failed and what to do next.
- **Commits:** end with `Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>`.

## Review Focus

1. **A function the infra owner hasn't shipped yet.** Every action whose RPC is missing returns `reason: "unavailable"` and the page shows a disabled control with "Not switched on yet", never a 500. Pinned in Task B1 (`rpc.test.ts`, codes `PGRST202` and `42883`) and Task B4 (each action's unavailable test).
2. **A signed-out or non-admin visitor hitting an admin action directly** (server actions are public POST endpoints). Returns `forbidden` and writes nothing. Pinned in Task B5 (`admin.test.ts`: no session, non-admin, admin lookup error).
3. **Clock edges in status.** Heartbeat exactly 5 minutes old, no heartbeat ever, no round ever, and a round due right at a quarter-hour boundary. Pinned in Task B2 (`arena-status.test.ts`).
4. **Worker side effects failing.** Resend down, notification function missing, or a bad email address must never fail or retry the match or validation job. Pinned in Task P4 (`test_notify.py`: raises inside send, job still completes).
5. **Odd match data in reports and stats.** A match where a bot never moves, a bot that dies on the first decision, a crashed seat, a house-only lobby, and a submission with zero matches. Pinned in Task P1 (`test_report.py`) and Task B6 (`scorecards.test.ts`, `milestones.test.ts`).

---

## 0. Decisions (plain terms)

Each one names the options, the pick, what it costs and what it rules out.

**D1. How new writes reach the database.**
- Options: (a) our server writes tables directly with the secret key; (b) the infra owner ships one database function per action and we call it; (c) a separate API service.
- Pick: (b). The rules that make a write safe (you own this bot, the name isn't taken, the cooldown passed) must run inside one database transaction, and the infra owner owns that layer. Our side validates input first for fast, friendly errors, then calls the function.
- Cost: features stay dark until each function ships. `callRpc` makes that visible and safe rather than broken.
- Rules out: nothing. If the infra owner prefers direct writes for a feature later, only that action's body changes.

**D2. Reading private tables (worker heartbeat, job queue, rounds, admins).**
- Options: (a) ask for public views; (b) read them on our server with the secret key and return only derived fields.
- Pick: (b), because it works today with no database change. The "matches paused" banner, the status page, skipped-round detection and the admin check all ship without waiting. The old ask A2 (a public `worker_status` view) becomes optional.
- Cost: the secret key is used in four more server files. Mitigation: `server-only` imports, derived return types, and a test per loader that the output has only the expected keys.
- Rules out: calling these from the browser. That's the point.

**D3. Admin actions.**
- Options: (a) database functions that check the caller is an admin; (b) server actions that check the `admins` table with the secret key, then act.
- Pick: (b) for the two flips on existing columns (freeze the season, ban or unban a bot), so the organiser panel works now. Anything that touches the job queue (requeue a failed match) goes through a function (ask A12), because the queue has its own invariants.
- Cost: a bug in `requireAdmin()` would let anyone freeze the season. Mitigation: one guard, called first in every action, with tests for no session, non-admin, and lookup failure.

**D4. Match reports (kills, coverage curve per seat).**
- Options: (a) the worker computes and stores a report after every match (about 8 s and 5 KB per match); (b) compute on demand from the replay, in the CLI today and in the browser via PR #18's in-browser engine.
- Pick: (b). Zero worker time and zero storage, and replays are deterministic so the result is identical. The same `papersseum/report.py` serves both.
- Cost: the browser report needs PR #18 merged. Until then the match page shows the stored scores and the CLI command.
- Rules out: report-based leaderboards across all matches (we'd need stored reports). Nobody asked for that.

**D5. Notifications and email.**
- Options: (a) database triggers create notifications and a database webhook calls an email function; (b) the worker, which already knows the moment a verdict or match finishes, calls a database function that records the notification and returns who to email, then sends the email itself.
- Pick: (b). The worker is our code; webhooks and edge functions are infra. The database decides who gets notified (first-match logic lives with the data); the worker only delivers.
- Cost: Resend free tier is 100 emails a day. The worker stops at 90 a day per process and logs the rest. Email is opt-in and limited to rejections, passes and your first match. Needs `RESEND_API_KEY`, `NOTIFY_FROM`, `SITE_URL` on the VM (infra owner sets them); without them the worker skips email silently and logs once.
- Rules out: email digests. They'd blow the free limit.

**D6. Final standings.**
- Options: (a) port Plackett-Luce to TypeScript and compute in the admin panel; (b) a worker command that reads the final round's matches, runs the existing `final_ranking`, prints the table and optionally records it.
- Pick: (b). One ranking implementation, the one that's already tested.
- Cost: an organiser runs one command on the worker VM after the final round finishes. The admin panel shows the standings once recorded.

---

## File Structure

```
web/lib/server/                     server only, never imported by client components
  result.ts                         Result<T>, Fail, ok(), fail()
  rpc.ts                            callRpc(), classify()
  arena-status.ts                   deriveArenaStatus() pure, loadArenaStatus() secret-key reads
  admin.ts                          requireAdmin(), admin reads
web/lib/season-phase.ts             seasonPhase(), countdown() pure
web/lib/stats/scorecards.ts         versionScorecards() pure
web/lib/stats/milestones.ts         milestones() pure
web/lib/notifications.ts            Notification type, describeNotification() pure
web/lib/bot-name.ts                 validateBotName() pure
web/app/api/status/route.ts         GET arena status JSON
web/app/me/actions.ts               (modify) add renameBot, setActiveSubmission, saveAppearance,
                                    setEmailOptIn, markNotificationsRead
web/app/admin/actions.ts            setSeasonFrozen, setBotBanned, requeueJob
web/app/bots/[name]/page.tsx        (modify) alias redirect
web/lib/queries.ts                  (modify) getSubmissionHistory, getNotifications, getSeasonDates
papersseum/report.py                match_report()
papersseum/cli.py                   (modify) report, replay --at, validate --strict
worker/src/papersseum_worker/
  main.py                           (modify) seat status, notify hooks
  runner.py                         (modify) seat status and error in play() result
  notify.py                         notification calls + Resend sender
  final.py                          final standings command
```

Pages that surface these (`/status`, `/me/versions`, `/me/inbox`, `/me/settings`, `/admin`, `/privacy`, `/terms`, match page additions) are Task W1 and W2, built on the design system from `08`.

## Execution order with plan 08

1. Branch `backend/functions` from `origin/main` (local main is 32 commits behind; never build on it).
2. Python tasks P1 to P5 and web tasks B1 to B7 don't touch any file plan 08 touches, so they run in parallel with plan 08 Phase A and B.
3. W1 and W2 run after plan 08 Phase B (shell, tokens, ui primitives) and alongside plan 08 Phase C.
4. PR stack: `cli/report-replay-strict` (P1, P2), `worker/seats-notify-final` (P3 to P5), `web/server-layer` (B1 to B7), `web/backend-pages` (W1, W2). Each under 1000 lines.

---

### Task B1: Result type and RPC helper

**Files:**
- Create: `web/lib/server/result.ts`, `web/lib/server/rpc.ts`
- Test: `web/lib/server/rpc.test.ts`

**Interfaces:**
- Produces:
  - `type Reason = "unavailable" | "forbidden" | "invalid" | "conflict" | "error"`
  - `type Fail = { ok: false; reason: Reason; message: string }`
  - `type Result<T> = { ok: true; data: T } | Fail`
  - `ok<T>(data: T): Result<T>`, `fail(reason: Reason, message: string): Fail`
  - `classify(error: { code?: string; message?: string }, messages?: Record<string, string>): Fail`
  - `callRpc<T>(client: { rpc: unknown }, fn: string, args: Record<string, unknown>, messages?: Record<string, string>): Promise<Result<T>>`
  - `UNAVAILABLE_MESSAGE = "This isn't switched on yet. It needs a database update from the organisers."`

- [ ] **Step 1: Set up the branch**

```bash
cd D:/Coding/papersseum
git fetch origin
git worktree add ../papersseum-backend -b backend/functions origin/main
cd ../papersseum-backend/web && npm ci
```

- [ ] **Step 2: Write the failing test**

```ts
// web/lib/server/rpc.test.ts
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { callRpc, classify, UNAVAILABLE_MESSAGE } from "@/lib/server/rpc";

const client = (result: { data?: unknown; error?: { code?: string; message?: string } | null }) => ({
  rpc: vi.fn(async () => ({ data: result.data ?? null, error: result.error ?? null })),
});

describe("classify", () => {
  it.each(["PGRST202", "42883", "PGRST205", "42P01"])("treats %s as not deployed yet", (code) => {
    expect(classify({ code })).toEqual({ ok: false, reason: "unavailable", message: UNAVAILABLE_MESSAGE });
  });
  it("maps permission errors to forbidden", () => {
    expect(classify({ code: "42501" }).reason).toBe("forbidden");
  });
  it("maps unique violations to conflict", () => {
    expect(classify({ code: "23505" }).reason).toBe("conflict");
  });
  it("uses a caller message for a known code first", () => {
    expect(classify({ code: "PS005", message: "raw" }, { PS005: "You renamed this season already." }))
      .toEqual({ ok: false, reason: "invalid", message: "You renamed this season already." });
  });
  it("passes through the database's own message for other PS codes", () => {
    expect(classify({ code: "PS009", message: "Season is closed" })).toEqual({ ok: false, reason: "invalid", message: "Season is closed" });
  });
  it("hides unknown errors behind a generic message", () => {
    expect(classify({ code: "XX000", message: "secret detail" })).toEqual({
      ok: false, reason: "error", message: "Something went wrong on our side. Try again in a minute.",
    });
  });
});

describe("callRpc", () => {
  it("returns data on success and passes the function name and args through", async () => {
    const c = client({ data: { name: "neo" } });
    await expect(callRpc(c, "rename_bot", { p_new_name: "neo" })).resolves.toEqual({ ok: true, data: { name: "neo" } });
    expect(c.rpc).toHaveBeenCalledWith("rename_bot", { p_new_name: "neo" });
  });
  it("returns unavailable when the function isn't deployed", async () => {
    const r = await callRpc(client({ error: { code: "PGRST202", message: "Could not find the function" } }), "rename_bot", {});
    expect(r).toMatchObject({ ok: false, reason: "unavailable" });
  });
  it("returns error, and logs, when the client throws", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const c = { rpc: vi.fn(async () => { throw new Error("network"); }) };
    await expect(callRpc(c, "x", {})).resolves.toMatchObject({ ok: false, reason: "error" });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `npx vitest run lib/server/rpc.test.ts`
Expected: FAIL, cannot resolve `@/lib/server/rpc`.

- [ ] **Step 4: Implement**

```ts
// web/lib/server/result.ts
export type Reason = "unavailable" | "forbidden" | "invalid" | "conflict" | "error";
export type Fail = { ok: false; reason: Reason; message: string };
export type Result<T> = { ok: true; data: T } | Fail;

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (reason: Reason, message: string): Fail => ({ ok: false, reason, message });
```

```ts
// web/lib/server/rpc.ts
import "server-only";
import { fail, type Fail, type Result } from "@/lib/server/result";

export const UNAVAILABLE_MESSAGE = "This isn't switched on yet. It needs a database update from the organisers.";
const GENERIC = "Something went wrong on our side. Try again in a minute.";

// PostgREST and Postgres codes for "this function, table or column doesn't exist yet".
const NOT_DEPLOYED = new Set(["PGRST202", "PGRST204", "PGRST205", "42883", "42P01", "42703"]);

type PgError = { code?: string; message?: string };
type RpcFn = (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: PgError | null }>;

export function classify(error: PgError, messages: Record<string, string> = {}): Fail {
  const code = error.code ?? "";
  if (messages[code]) return fail(code === "23505" ? "conflict" : "invalid", messages[code]);
  if (NOT_DEPLOYED.has(code)) return fail("unavailable", UNAVAILABLE_MESSAGE);
  if (code === "42501") return fail("forbidden", "You don't have permission to do that.");
  if (code === "23505") return fail("conflict", "That's already taken.");
  if (code.startsWith("PS")) return fail("invalid", error.message || "That wasn't allowed.");
  return fail("error", GENERIC);
}

export async function callRpc<T>(
  client: { rpc: unknown },
  fn: string,
  args: Record<string, unknown>,
  messages: Record<string, string> = {},
): Promise<Result<T>> {
  // The generated types don't know functions the infra owner hasn't shipped yet.
  // Remove this adapter when database.types.ts is regenerated with them.
  const rpc = (client.rpc as unknown as RpcFn).bind(client);
  try {
    const { data, error } = await rpc(fn, args);
    if (error) {
      const result = classify(error, messages);
      if (result.reason === "error") console.error(`rpc ${fn} failed`, error);
      return result;
    }
    return { ok: true, data: data as T };
  } catch (e) {
    console.error(`rpc ${fn} threw`, e);
    return fail("error", GENERIC);
  }
}
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run lib/server/rpc.test.ts`
Expected: PASS, 11 tests.

- [ ] **Step 6: Record the cast**

Add one line to `web/AGENTS.md` under its conventions: "`lib/server/rpc.ts` holds the only untyped cast in the app. Remove it when `database.types.ts` is regenerated after the infra owner ships the functions in `specs/redesign/10-db-asks-for-infra-owner.md`."

- [ ] **Step 7: Commit**

```bash
git add web/lib/server web/AGENTS.md
git commit -m "Add the server result type and an RPC helper that reports undeployed functions"
```

---

### Task B2: Arena status (paused worker, skipped rounds, next round)

**Files:**
- Create: `web/lib/server/arena-status.ts`, `web/app/api/status/route.ts`
- Test: `web/lib/server/arena-status.test.ts`

**Interfaces:**
- Consumes: `createAdminClient()` from `lib/supabase/admin.ts`.
- Produces:
  - `type WorkerState = "running" | "idle" | "paused" | "unknown"`
  - `type SkipReason = "frozen" | "backlog" | "no-players" | "unknown"`
  - `type ArenaStatus = { worker: WorkerState; lastSeenAt: string | null; queued: number; running: number; lastRoundAt: string | null; nextRoundAt: string; skipped: { reason: SkipReason; since: string } | null; checkedAt: string }`
  - `type StatusInput = { lastSeenAt: string | null; queued: number; running: number; lastRoundAt: string | null; frozen: boolean; maxBacklog: number; activePlayers: number }`
  - `deriveArenaStatus(input: StatusInput, now: Date): ArenaStatus`
  - `loadArenaStatus(): Promise<Result<ArenaStatus>>`
  - `GET /api/status` returns `ArenaStatus` JSON with `Cache-Control: public, s-maxage=15, stale-while-revalidate=30`, or 503 with `{ message }`.
  - Constants: `PAUSED_AFTER_MS = 300_000`, `ROUND_EVERY_MS = 900_000`, `ROUND_GRACE_MS = 120_000`.

Rules, from `2026-10-15-constraints.md` section 4: heartbeat every 60 s, so "paused" only after 5 minutes. Rounds are scheduled by cron at every quarter hour UTC (`*/15 * * * *`). `schedule_round` skips silently when the season is frozen, when match jobs pending reach `max_backlog`, or when there are no player bots, so a round is "skipped" when the last round is older than 15 minutes plus 2 minutes of grace.

- [ ] **Step 1: Write the failing test**

```ts
// web/lib/server/arena-status.test.ts
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { deriveArenaStatus, type StatusInput } from "@/lib/server/arena-status";

const now = new Date("2026-10-15T10:07:00Z");
const base: StatusInput = {
  lastSeenAt: "2026-10-15T10:06:30Z", queued: 0, running: 0,
  lastRoundAt: "2026-10-15T10:00:00Z", frozen: false, maxBacklog: 60, activePlayers: 12,
};

describe("deriveArenaStatus", () => {
  it("is idle with a fresh heartbeat and nothing running", () => {
    expect(deriveArenaStatus(base, now).worker).toBe("idle");
  });
  it("is running when a match job is running", () => {
    expect(deriveArenaStatus({ ...base, running: 1 }, now).worker).toBe("running");
  });
  it("is still not paused at exactly 5 minutes", () => {
    expect(deriveArenaStatus({ ...base, lastSeenAt: "2026-10-15T10:02:00Z" }, now).worker).toBe("idle");
  });
  it("is paused one second after 5 minutes", () => {
    expect(deriveArenaStatus({ ...base, lastSeenAt: "2026-10-15T10:01:59Z" }, now).worker).toBe("paused");
  });
  it("is unknown with no heartbeat ever", () => {
    expect(deriveArenaStatus({ ...base, lastSeenAt: null }, now).worker).toBe("unknown");
  });
  it("puts the next round on the next quarter hour", () => {
    expect(deriveArenaStatus(base, now).nextRoundAt).toBe("2026-10-15T10:15:00.000Z");
  });
  it("puts the next round 15 minutes on when now is exactly on a boundary", () => {
    expect(deriveArenaStatus(base, new Date("2026-10-15T10:15:00Z")).nextRoundAt).toBe("2026-10-15T10:30:00.000Z");
  });
  it("reports no skip inside the grace window", () => {
    expect(deriveArenaStatus(base, new Date("2026-10-15T10:17:00Z")).skipped).toBeNull();
  });
  it("reports a frozen skip once past the grace window", () => {
    const s = deriveArenaStatus({ ...base, frozen: true }, new Date("2026-10-15T10:17:01Z"));
    expect(s.skipped).toEqual({ reason: "frozen", since: "2026-10-15T10:15:00.000Z" });
  });
  it("reports a backlog skip when pending matches reach the limit", () => {
    const s = deriveArenaStatus({ ...base, queued: 60 }, new Date("2026-10-15T10:20:00Z"));
    expect(s.skipped?.reason).toBe("backlog");
  });
  it("reports no players when nobody has an active bot", () => {
    const s = deriveArenaStatus({ ...base, activePlayers: 0 }, new Date("2026-10-15T10:20:00Z"));
    expect(s.skipped?.reason).toBe("no-players");
  });
  it("says unknown when none of the known reasons apply", () => {
    expect(deriveArenaStatus(base, new Date("2026-10-15T10:40:00Z")).skipped?.reason).toBe("unknown");
  });
  it("has no skip when there has never been a round", () => {
    expect(deriveArenaStatus({ ...base, lastRoundAt: null }, now).skipped).toBeNull();
  });
  it("returns exactly the public keys", () => {
    expect(Object.keys(deriveArenaStatus(base, now)).sort()).toEqual(
      ["checkedAt", "lastRoundAt", "lastSeenAt", "nextRoundAt", "queued", "running", "skipped", "worker"],
    );
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run lib/server/arena-status.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement**

```ts
// web/lib/server/arena-status.ts
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, ok, type Result } from "@/lib/server/result";

export const PAUSED_AFTER_MS = 300_000;
export const ROUND_EVERY_MS = 900_000;
export const ROUND_GRACE_MS = 120_000;

export type WorkerState = "running" | "idle" | "paused" | "unknown";
export type SkipReason = "frozen" | "backlog" | "no-players" | "unknown";
export type ArenaStatus = {
  worker: WorkerState;
  lastSeenAt: string | null;
  queued: number;
  running: number;
  lastRoundAt: string | null;
  nextRoundAt: string;
  skipped: { reason: SkipReason; since: string } | null;
  checkedAt: string;
};
export type StatusInput = {
  lastSeenAt: string | null;
  queued: number;
  running: number;
  lastRoundAt: string | null;
  frozen: boolean;
  maxBacklog: number;
  activePlayers: number;
};

const nextBoundary = (t: number) => (Math.floor(t / ROUND_EVERY_MS) + 1) * ROUND_EVERY_MS;

export function deriveArenaStatus(i: StatusInput, now: Date): ArenaStatus {
  const t = now.getTime();
  let worker: WorkerState = "unknown";
  if (i.lastSeenAt) {
    const age = t - Date.parse(i.lastSeenAt);
    worker = age > PAUSED_AFTER_MS ? "paused" : i.running > 0 ? "running" : "idle";
  }

  let skipped: ArenaStatus["skipped"] = null;
  if (i.lastRoundAt) {
    const missedAt = nextBoundary(Date.parse(i.lastRoundAt));
    if (t > missedAt + ROUND_GRACE_MS) {
      const reason: SkipReason = i.frozen ? "frozen"
        : i.queued >= i.maxBacklog ? "backlog"
        : i.activePlayers === 0 ? "no-players"
        : "unknown";
      skipped = { reason, since: new Date(missedAt).toISOString() };
    }
  }

  return {
    worker,
    lastSeenAt: i.lastSeenAt,
    queued: i.queued,
    running: i.running,
    lastRoundAt: i.lastRoundAt,
    nextRoundAt: new Date(nextBoundary(t)).toISOString(),
    skipped,
    checkedAt: now.toISOString(),
  };
}

export async function loadArenaStatus(): Promise<Result<ArenaStatus>> {
  try {
    const db = createAdminClient();
    const [worker, queued, running, round, season, players] = await Promise.all([
      db.from("workers").select("last_seen").order("last_seen", { ascending: false }).limit(1).maybeSingle(),
      db.from("jobs").select("id", { count: "exact", head: true }).eq("kind", "match").eq("status", "queued"),
      db.from("jobs").select("id", { count: "exact", head: true }).eq("kind", "match").eq("status", "running"),
      db.from("rounds").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      db.from("season").select("frozen, max_backlog").limit(1).single(),
      db.from("bots").select("id", { count: "exact", head: true })
        .eq("is_house", false).eq("banned", false).not("active_submission_id", "is", null),
    ]);
    const firstError = [worker, queued, running, round, season, players].find((r) => r.error)?.error;
    if (firstError) {
      console.error("status: read failed", firstError);
      return fail("error", "Couldn't read the arena status.");
    }
    return ok(deriveArenaStatus({
      lastSeenAt: worker.data?.last_seen ?? null,
      queued: queued.count ?? 0,
      running: running.count ?? 0,
      lastRoundAt: round.data?.created_at ?? null,
      frozen: season.data!.frozen,
      maxBacklog: season.data!.max_backlog,
      activePlayers: players.count ?? 0,
    }, new Date()));
  } catch (e) {
    console.error("status: threw", e);
    return fail("error", "Couldn't read the arena status.");
  }
}
```

If `database.types.ts` doesn't list `workers`, `jobs` or `rounds` (they have no browser grants, so the generator may still include them since it reads the schema), regenerate types with `npx supabase gen types typescript --project-id uwcopxhdhjonjijllylt > lib/database.types.ts` and commit that file. Do not cast around a missing table.

```ts
// web/app/api/status/route.ts
import { loadArenaStatus } from "@/lib/server/arena-status";

export async function GET() {
  const r = await loadArenaStatus();
  if (!r.ok) return Response.json({ message: r.message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json(r.data, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } });
}
```

- [ ] **Step 4: Run tests, typecheck, and hit the route**

Run: `npx vitest run lib/server/arena-status.test.ts && npm run typecheck`
Expected: PASS, 14 tests; no type errors.
Run: `npm run dev -- -p 3005` then `curl -s -i localhost:3005/api/status | head -20`
Expected: `200` with the JSON keys above, or `503` with a message if `.env.local` has no secret key. Report which.

- [ ] **Step 5: Commit**

```bash
git add web/lib/server/arena-status.ts web/lib/server/arena-status.test.ts web/app/api/status
git commit -m "Derive arena status from the worker heartbeat, job queue and rounds"
```

---

### Task B3: Season phase and countdown

**Files:**
- Create: `web/lib/season-phase.ts`
- Modify: `web/lib/queries.ts` (add `getSeasonDates`)
- Test: `web/lib/season-phase.test.ts`

**Interfaces:**
- Produces:
  - `type SeasonDates = { opensAt: string | null; closesAt: string | null; finalAt: string | null; frozen: boolean }`
  - `type Phase = "unscheduled" | "upcoming" | "open" | "closing-soon" | "frozen" | "final" | "over"`
  - `seasonPhase(d: SeasonDates, now: Date): { phase: Phase; target: string | null }` where `target` is the next date the countdown counts to.
  - `countdown(target: string, now: Date): { days: number; hours: number; minutes: number; seconds: number; done: boolean }`
  - `getSeasonDates(): Promise<SeasonDates>` reads `opens_at, closes_at, final_at, frozen` from `season`; if those columns aren't deployed (ask A8), it falls back to `{ opensAt: null, closesAt: null, finalAt: null, frozen }`.

Phase rules: `frozen` true and no dates → `frozen`. Before `opensAt` → `upcoming` (target opensAt). Between open and `closesAt - 24 h` → `open` (target closesAt). Last 24 h → `closing-soon`. After `closesAt` and before `finalAt` → `frozen` (target finalAt). From `finalAt` for 24 h → `final`. Later → `over`. No dates and not frozen → `unscheduled`.

- [ ] **Step 1: Write the failing test**

```ts
// web/lib/season-phase.test.ts
import { describe, expect, it } from "vitest";
import { countdown, seasonPhase, type SeasonDates } from "@/lib/season-phase";

const d: SeasonDates = {
  opensAt: "2026-11-01T00:00:00Z", closesAt: "2026-11-30T18:00:00Z", finalAt: "2026-12-01T12:00:00Z", frozen: false,
};
const at = (s: string) => new Date(s);

describe("seasonPhase", () => {
  it("is unscheduled with no dates", () => {
    expect(seasonPhase({ opensAt: null, closesAt: null, finalAt: null, frozen: false }, at("2026-10-15T00:00:00Z")))
      .toEqual({ phase: "unscheduled", target: null });
  });
  it("is frozen with no dates when the flag is set", () => {
    expect(seasonPhase({ opensAt: null, closesAt: null, finalAt: null, frozen: true }, at("2026-10-15T00:00:00Z")).phase).toBe("frozen");
  });
  it("is upcoming before it opens", () => {
    expect(seasonPhase(d, at("2026-10-31T23:59:59Z"))).toEqual({ phase: "upcoming", target: d.opensAt });
  });
  it("is open at the opening instant", () => {
    expect(seasonPhase(d, at("2026-11-01T00:00:00Z"))).toEqual({ phase: "open", target: d.closesAt });
  });
  it("is closing soon in the last 24 hours", () => {
    expect(seasonPhase(d, at("2026-11-29T18:00:00Z")).phase).toBe("closing-soon");
  });
  it("is frozen between close and final, counting to the final", () => {
    expect(seasonPhase(d, at("2026-11-30T18:00:00Z"))).toEqual({ phase: "frozen", target: d.finalAt });
  });
  it("is final for 24 hours from the final", () => {
    expect(seasonPhase(d, at("2026-12-01T12:00:00Z")).phase).toBe("final");
  });
  it("is over afterwards", () => {
    expect(seasonPhase(d, at("2026-12-02T12:00:01Z"))).toEqual({ phase: "over", target: null });
  });
  it("treats the frozen flag as frozen even mid-season", () => {
    expect(seasonPhase({ ...d, frozen: true }, at("2026-11-10T00:00:00Z")).phase).toBe("frozen");
  });
});

describe("countdown", () => {
  it("splits the remaining time", () => {
    expect(countdown("2026-11-02T03:04:05Z", at("2026-11-01T00:00:00Z")))
      .toEqual({ days: 1, hours: 3, minutes: 4, seconds: 5, done: false });
  });
  it("never goes negative", () => {
    expect(countdown("2026-11-01T00:00:00Z", at("2026-11-01T00:00:01Z")))
      .toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0, done: true });
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run lib/season-phase.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement**

```ts
// web/lib/season-phase.ts
export type SeasonDates = { opensAt: string | null; closesAt: string | null; finalAt: string | null; frozen: boolean };
export type Phase = "unscheduled" | "upcoming" | "open" | "closing-soon" | "frozen" | "final" | "over";

const DAY = 86_400_000;

export function seasonPhase(d: SeasonDates, now: Date): { phase: Phase; target: string | null } {
  const t = now.getTime();
  const open = d.opensAt ? Date.parse(d.opensAt) : null;
  const close = d.closesAt ? Date.parse(d.closesAt) : null;
  const final = d.finalAt ? Date.parse(d.finalAt) : null;

  if (final !== null && t >= final + DAY) return { phase: "over", target: null };
  if (final !== null && t >= final) return { phase: "final", target: null };
  if (close !== null && t >= close) return { phase: "frozen", target: d.finalAt };
  if (d.frozen) return { phase: "frozen", target: d.finalAt };
  if (open !== null && t < open) return { phase: "upcoming", target: d.opensAt };
  if (close !== null && t >= close - DAY) return { phase: "closing-soon", target: d.closesAt };
  if (open !== null || close !== null) return { phase: "open", target: d.closesAt };
  return { phase: "unscheduled", target: null };
}

export function countdown(target: string, now: Date) {
  const ms = Math.max(0, Date.parse(target) - now.getTime());
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: ms === 0,
  };
}
```

Add to `web/lib/queries.ts`, beside `getSeason`, following that file's existing client and error style:

```ts
export async function getSeasonDates(): Promise<SeasonDates> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("season").select("opens_at, closes_at, final_at, frozen").limit(1).single();
  if (!error && data) {
    return { opensAt: data.opens_at, closesAt: data.closes_at, finalAt: data.final_at, frozen: data.frozen };
  }
  // Date columns not deployed yet (ask A8): fall back to the frozen flag only.
  if (error && error.code !== "42703" && error.code !== "PGRST204") console.error("season dates: read failed", error);
  const { data: s } = await supabase.from("season").select("frozen").limit(1).single();
  return { opensAt: null, closesAt: null, finalAt: null, frozen: s?.frozen ?? false };
}
```

Until A8 ships, the typed select of `opens_at` won't compile against the generated types. Build `getSeasonDates` with the fallback branch only (`select("frozen")`) and a `// A8:` comment naming the columns to add once types are regenerated; do not cast. The tests above cover the pure logic either way.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run lib/season-phase.test.ts && npm run typecheck`
Expected: PASS, 11 tests.

- [ ] **Step 5: Commit**

```bash
git add web/lib/season-phase.ts web/lib/season-phase.test.ts web/lib/queries.ts
git commit -m "Add season phases and a countdown that never goes negative"
```

---

### Task B4: Owner actions (rename, make active, appearance, email opt-in, mark read)

**Files:**
- Create: `web/lib/bot-name.ts`
- Modify: `web/app/me/actions.ts`, `web/app/bots/[name]/page.tsx`
- Test: `web/lib/bot-name.test.ts`, `web/app/me/actions.test.ts`

**Interfaces:**
- Consumes: `callRpc`, `Result`, `fail` (B1); `getUserId`, `createClient` from `lib/supabase/server.ts`; `parseGenome(input: unknown): BotGenome | null` from plan 08 Task 4 (`web/lib/character/genome.ts`). If plan 08 Task 4 hasn't landed, build `saveAppearance` last within this task.
- Produces (all `"use server"`, all return `Promise<ActionState>` where `type ActionState = { ok: boolean; reason?: Reason; message: string }`):
  - `renameBot(_prev: ActionState, form: FormData)` with field `name`; RPC `rename_bot(p_new_name text)` returns `{ name: string }`. Calls `revalidatePath("/me")` and `revalidatePath("/bots/" + name)` on success.
  - `setActiveSubmission(_prev, form)` with field `submission_id`; RPC `set_active_submission(p_submission uuid)` returns `{ status: "active" | "revalidating" }`.
  - `saveAppearance(_prev, form)` with field `appearance` (JSON string); RPC `set_bot_appearance(p_appearance jsonb)`.
  - `setEmailOptIn(_prev, form)` with field `opt_in` ("on" or absent); RPC `set_email_opt_in(p_opt_in boolean)`.
  - `markNotificationsRead(ids: number[])`; RPC `mark_notifications_read(p_ids bigint[])`.
  - `validateBotName(raw: string): { ok: true; name: string } | { ok: false; message: string }` and `RESERVED_NAMES: ReadonlySet<string>`.
  - `/bots/[name]`: when the bot isn't found, calls RPC `resolve_bot_name(p_name text)` returning the current name or null; on a hit, `permanentRedirect("/bots/" + current)`; otherwise the existing `notFound()`.

These run under the visitor's session (`createClient()` from `server.ts`), not the secret key, so the database function sees who is calling.

- [ ] **Step 1: Write the failing tests**

```ts
// web/lib/bot-name.test.ts
import { describe, expect, it } from "vitest";
import { validateBotName } from "@/lib/bot-name";

describe("validateBotName", () => {
  it("lowercases and trims", () => {
    expect(validateBotName("  Neo_Bot ")).toEqual({ ok: true, name: "neo_bot" });
  });
  it.each(["a", "x".repeat(33), "has space", "dash-name", "emoji😀", "ünï"])("rejects %s", (raw) => {
    expect(validateBotName(raw).ok).toBe(false);
  });
  it("accepts 2 and 32 characters", () => {
    expect(validateBotName("ab").ok).toBe(true);
    expect(validateBotName("a".repeat(32)).ok).toBe(true);
  });
  it.each(["admin", "greedy", "safe_expander", "hunter", "random", "me", "new"])("reserves %s", (raw) => {
    expect(validateBotName(raw)).toEqual({ ok: false, message: "That name is reserved. Pick another." });
  });
});
```

```ts
// web/app/me/actions.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  getUserId: vi.fn(async () => "user-1"),
  createClient: vi.fn(async () => ({ rpc })),
}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
import { getUserId } from "@/lib/supabase/server";
import { markNotificationsRead, renameBot, saveAppearance, setActiveSubmission, setEmailOptIn } from "@/app/me/actions";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const empty = { ok: false, message: "" };

beforeEach(() => rpc.mockReset());

describe("renameBot", () => {
  it("refuses without a session and calls nothing", async () => {
    vi.mocked(getUserId).mockResolvedValueOnce(null);
    expect(await renameBot(empty, form({ name: "neo" }))).toMatchObject({ ok: false, reason: "forbidden" });
    expect(rpc).not.toHaveBeenCalled();
  });
  it("validates before calling the database", async () => {
    expect(await renameBot(empty, form({ name: "x" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(rpc).not.toHaveBeenCalled();
  });
  it("renames", async () => {
    rpc.mockResolvedValueOnce({ data: { name: "neo" }, error: null });
    expect(await renameBot(empty, form({ name: "Neo" }))).toEqual({ ok: true, message: "Renamed to neo. Old links still work." });
    expect(rpc).toHaveBeenCalledWith("rename_bot", { p_new_name: "neo" });
  });
  it("explains a taken name", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "23505" } });
    expect(await renameBot(empty, form({ name: "neo" }))).toMatchObject({ ok: false, reason: "conflict", message: "Someone already has that name." });
  });
  it("explains the once-a-season limit", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PS005", message: "raw" } });
    expect((await renameBot(empty, form({ name: "neo" }))).message).toBe("You've already renamed your bot this season.");
  });
  it("says when the database function isn't deployed", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } });
    expect(await renameBot(empty, form({ name: "neo" }))).toMatchObject({ ok: false, reason: "unavailable" });
  });
});

describe("setActiveSubmission", () => {
  it("rejects a missing id", async () => {
    expect(await setActiveSubmission(empty, form({}))).toMatchObject({ ok: false, reason: "invalid" });
  });
  it("tells you when the version must be re-checked first", async () => {
    rpc.mockResolvedValueOnce({ data: { status: "revalidating" }, error: null });
    const r = await setActiveSubmission(empty, form({ submission_id: "6f1c1f1e-1111-4111-8111-111111111111" }));
    expect(r).toEqual({ ok: true, message: "The engine changed since this version passed, so it's being re-checked. It goes live if it passes." });
  });
  it("confirms an immediate switch", async () => {
    rpc.mockResolvedValueOnce({ data: { status: "active" }, error: null });
    const r = await setActiveSubmission(empty, form({ submission_id: "6f1c1f1e-1111-4111-8111-111111111111" }));
    expect(r).toEqual({ ok: true, message: "That version plays from the next round." });
  });
});

describe("saveAppearance", () => {
  it("rejects malformed JSON without calling the database", async () => {
    expect(await saveAppearance(empty, form({ appearance: "{" }))).toMatchObject({ ok: false, reason: "invalid" });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("setEmailOptIn", () => {
  it("sends a boolean", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await setEmailOptIn(empty, form({ opt_in: "on" }));
    expect(rpc).toHaveBeenCalledWith("set_email_opt_in", { p_opt_in: true });
  });
});

describe("markNotificationsRead", () => {
  it("does nothing for an empty list", async () => {
    expect(await markNotificationsRead([])).toEqual({ ok: true, message: "" });
    expect(rpc).not.toHaveBeenCalled();
  });
  it("drops non-integer ids", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await markNotificationsRead([1, 2.5, -3, 4]);
    expect(rpc).toHaveBeenCalledWith("mark_notifications_read", { p_ids: [1, 4] });
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run lib/bot-name.test.ts app/me/actions.test.ts`
Expected: FAIL, missing exports.

- [ ] **Step 3: Implement `bot-name.ts`**

```ts
// web/lib/bot-name.ts
// Same pattern the database enforces on bots.name.
const NAME = /^[a-z0-9_]{2,32}$/;

export const RESERVED_NAMES: ReadonlySet<string> = new Set([
  "admin", "api", "me", "new", "edit", "settings", "status", "docs", "learn",
  "greedy", "safe_expander", "hunter", "random", "papersseum",
]);

export function validateBotName(raw: string): { ok: true; name: string } | { ok: false; message: string } {
  const name = raw.trim().toLowerCase();
  if (!NAME.test(name)) return { ok: false, message: "Use 2 to 32 characters: lowercase letters, digits and underscores." };
  if (RESERVED_NAMES.has(name)) return { ok: false, message: "That name is reserved. Pick another." };
  return { ok: true, name };
}
```

Check `RESERVED_NAMES` against the house bot names in `supabase/migrations/20261007100700_house_bots.sql` and add any that differ.

- [ ] **Step 4: Implement the actions**

Append to `web/app/me/actions.ts` (keep `uploadBot` as is):

```ts
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { callRpc } from "@/lib/server/rpc";
import type { Reason } from "@/lib/server/result";
import { validateBotName } from "@/lib/bot-name";
import { parseGenome } from "@/lib/character/genome";

export type ActionState = { ok: boolean; reason?: Reason; message: string };

const SIGNED_OUT: ActionState = { ok: false, reason: "forbidden", message: "Your session expired. Sign in again." };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function session() {
  const userId = await getUserId();
  return userId ? await createClient() : null;
}

export async function renameBot(_prev: ActionState, form: FormData): Promise<ActionState> {
  const client = await session();
  if (!client) return SIGNED_OUT;
  const v = validateBotName(String(form.get("name") ?? ""));
  if (!v.ok) return { ok: false, reason: "invalid", message: v.message };
  const r = await callRpc<{ name: string }>(client, "rename_bot", { p_new_name: v.name }, {
    "23505": "Someone already has that name.",
    PS005: "You've already renamed your bot this season.",
  });
  if (!r.ok) return r;
  revalidatePath("/me");
  revalidatePath(`/bots/${r.data.name}`);
  return { ok: true, message: `Renamed to ${r.data.name}. Old links still work.` };
}

export async function setActiveSubmission(_prev: ActionState, form: FormData): Promise<ActionState> {
  const client = await session();
  if (!client) return SIGNED_OUT;
  const id = String(form.get("submission_id") ?? "");
  if (!UUID.test(id)) return { ok: false, reason: "invalid", message: "Pick a version first." };
  const r = await callRpc<{ status: "active" | "revalidating" }>(client, "set_active_submission", { p_submission: id }, {
    PS006: "Only versions that passed the check can be made active.",
    PS004: "Wait for the upload cooldown before switching versions.",
  });
  if (!r.ok) return r;
  revalidatePath("/me");
  return r.data.status === "revalidating"
    ? { ok: true, message: "The engine changed since this version passed, so it's being re-checked. It goes live if it passes." }
    : { ok: true, message: "That version plays from the next round." };
}

export async function saveAppearance(_prev: ActionState, form: FormData): Promise<ActionState> {
  const client = await session();
  if (!client) return SIGNED_OUT;
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(form.get("appearance") ?? ""));
  } catch {
    return { ok: false, reason: "invalid", message: "That character couldn't be read. Reset it and try again." };
  }
  const genome = parseGenome(parsed);
  if (!genome) return { ok: false, reason: "invalid", message: "That character has a part we don't recognise. Reset it and try again." };
  const r = await callRpc<null>(client, "set_bot_appearance", { p_appearance: genome });
  if (!r.ok) return r;
  revalidatePath("/me");
  return { ok: true, message: "Saved. Your character shows everywhere your bot plays." };
}

export async function setEmailOptIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  const client = await session();
  if (!client) return SIGNED_OUT;
  const optIn = form.get("opt_in") === "on";
  const r = await callRpc<null>(client, "set_email_opt_in", { p_opt_in: optIn });
  if (!r.ok) return r;
  return { ok: true, message: optIn ? "You'll get an email for verdicts and your first match." : "No more emails. The inbox still updates." };
}

export async function markNotificationsRead(ids: number[]): Promise<ActionState> {
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0);
  if (clean.length === 0) return { ok: true, message: "" };
  const client = await session();
  if (!client) return SIGNED_OUT;
  const r = await callRpc<null>(client, "mark_notifications_read", { p_ids: clean });
  return r.ok ? { ok: true, message: "" } : r;
}
```

The `catch` in `saveAppearance` returns a typed failure, which satisfies the no-silent-catch rule.

- [ ] **Step 5: Alias redirect on the bot page**

In `web/app/bots/[name]/page.tsx`, where the page currently calls `notFound()` for a missing bot, insert before it:

```ts
import { permanentRedirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { callRpc } from "@/lib/server/rpc";

const alias = await callRpc<string | null>(await createClient(), "resolve_bot_name", { p_name: name });
if (alias.ok && alias.data && alias.data !== name) permanentRedirect(`/bots/${alias.data}`);
```

Read `web/node_modules/next/dist/docs/` for `permanentRedirect` in Next 16 before writing this (per `web/AGENTS.md`).

- [ ] **Step 6: Run tests and typecheck**

Run: `npx vitest run lib/bot-name.test.ts app/me/actions.test.ts && npm run typecheck`
Expected: PASS, 26 tests.

- [ ] **Step 7: Commit**

```bash
git add web/lib/bot-name.ts web/lib/bot-name.test.ts web/app/me/actions.ts web/app/me/actions.test.ts "web/app/bots/[name]/page.tsx"
git commit -m "Add rename, make active, appearance, email opt-in and mark-read actions"
```

---

### Task B5: Admin guard, reads and actions

**Files:**
- Create: `web/lib/server/admin.ts`, `web/app/admin/actions.ts`
- Test: `web/lib/server/admin.test.ts`, `web/app/admin/actions.test.ts`

**Interfaces:**
- Consumes: `createAdminClient()`, `getUserId()`, `callRpc`, `Result`, `fail`, `ok`.
- Produces:
  - `requireAdmin(): Promise<Result<{ userId: string }>>`
  - `type AdminBot = { id: string; name: string; isHouse: boolean; banned: boolean; elo: number | null; games: number; activeVersion: number | null }`
  - `type FailedJob = { id: number; kind: "validate" | "match"; matchId: number | null; submissionId: string | null; error: string | null; attempts: number; updatedAt: string }`
  - `listBotsForAdmin(): Promise<Result<AdminBot[]>>`, `listFailedJobs(limit?: number): Promise<Result<FailedJob[]>>`
  - Actions (`"use server"`, return `ActionState` from B4): `setSeasonFrozen(frozen: boolean)`, `setBotBanned(botId: string, banned: boolean)`, `requeueJob(jobId: number)` (RPC `admin_requeue_job(p_job bigint)`, ask A12, called with the secret-key client since it's service-role only).
  - Every action calls `requireAdmin()` first and logs `console.info("admin", userId, action, target)` on success.

Read the `jobs` and `bots` column names from `supabase/migrations/20261007100100_matches_and_jobs.sql` and `20261007100000_core_tables.sql` before writing the selects; map them to the camelCase types above.

- [ ] **Step 1: Write the failing tests**

```ts
// web/lib/server/admin.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const maybeSingle = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) }),
}));
vi.mock("@/lib/supabase/server", () => ({ getUserId: vi.fn(async () => "u1") }));
import { getUserId } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/server/admin";

beforeEach(() => maybeSingle.mockReset());

describe("requireAdmin", () => {
  it("refuses a signed-out visitor without querying", async () => {
    vi.mocked(getUserId).mockResolvedValueOnce(null);
    expect(await requireAdmin()).toMatchObject({ ok: false, reason: "forbidden" });
    expect(maybeSingle).not.toHaveBeenCalled();
  });
  it("refuses a signed-in non-admin", async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    expect(await requireAdmin()).toMatchObject({ ok: false, reason: "forbidden" });
  });
  it("refuses, and does not grant, when the lookup errors", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    maybeSingle.mockResolvedValueOnce({ data: null, error: { code: "XX000" } });
    expect(await requireAdmin()).toMatchObject({ ok: false, reason: "error" });
    spy.mockRestore();
  });
  it("lets an admin through", async () => {
    maybeSingle.mockResolvedValueOnce({ data: { user_id: "u1" }, error: null });
    expect(await requireAdmin()).toEqual({ ok: true, data: { userId: "u1" } });
  });
});
```

```ts
// web/app/admin/actions.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const update = vi.fn();
const rpc = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc,
    from: () => ({ update: (v: unknown) => ({ eq: async (...a: unknown[]) => update(v, ...a) }), select: () => ({ limit: () => ({ single: async () => ({ data: { id: 1 }, error: null }) }) }) }),
  }),
}));
const requireAdmin = vi.fn();
vi.mock("@/lib/server/admin", () => ({ requireAdmin }));
import { requeueJob, setBotBanned, setSeasonFrozen } from "@/app/admin/actions";

beforeEach(() => { update.mockReset().mockResolvedValue({ error: null }); rpc.mockReset(); requireAdmin.mockReset(); });

describe("admin actions", () => {
  it.each([
    ["setSeasonFrozen", () => setSeasonFrozen(true)],
    ["setBotBanned", () => setBotBanned("6f1c1f1e-1111-4111-8111-111111111111", true)],
    ["requeueJob", () => requeueJob(5)],
  ])("%s writes nothing for a non-admin", async (_n, run) => {
    requireAdmin.mockResolvedValueOnce({ ok: false, reason: "forbidden", message: "nope" });
    expect(await run()).toMatchObject({ ok: false, reason: "forbidden" });
    expect(update).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
  it("freezes the season", async () => {
    requireAdmin.mockResolvedValueOnce({ ok: true, data: { userId: "u1" } });
    expect(await setSeasonFrozen(true)).toEqual({ ok: true, message: "Uploads are frozen. Matches keep running." });
    expect(update).toHaveBeenCalledWith({ frozen: true }, "id", 1);
  });
  it("rejects a malformed bot id", async () => {
    requireAdmin.mockResolvedValueOnce({ ok: true, data: { userId: "u1" } });
    expect(await setBotBanned("nope", true)).toMatchObject({ ok: false, reason: "invalid" });
  });
  it("requeues through the database function", async () => {
    requireAdmin.mockResolvedValueOnce({ ok: true, data: { userId: "u1" } });
    rpc.mockResolvedValueOnce({ data: null, error: null });
    expect((await requeueJob(5)).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("admin_requeue_job", { p_job: 5 });
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run lib/server/admin.test.ts app/admin/actions.test.ts`
Expected: FAIL, missing modules.

- [ ] **Step 3: Implement**

```ts
// web/lib/server/admin.ts
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserId } from "@/lib/supabase/server";
import { fail, ok, type Result } from "@/lib/server/result";

export async function requireAdmin(): Promise<Result<{ userId: string }>> {
  const userId = await getUserId();
  if (!userId) return fail("forbidden", "Sign in as an organiser to do that.");
  const { data, error } = await createAdminClient().from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) {
    console.error("admin: lookup failed", error);
    return fail("error", "Couldn't check organiser access. Try again in a minute.");
  }
  return data ? ok({ userId }) : fail("forbidden", "Only organisers can do that.");
}
```

Add `listBotsForAdmin()` and `listFailedJobs(limit = 50)` to the same file. Each calls `requireAdmin()` first, selects only the columns the types above need, maps to camelCase, and returns `fail("error", ...)` with a `console.error` on a query error.

```ts
// web/app/admin/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/server/admin";
import { callRpc } from "@/lib/server/rpc";
import type { ActionState } from "@/app/me/actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setSeasonFrozen(frozen: boolean): Promise<ActionState> {
  const who = await requireAdmin();
  if (!who.ok) return who;
  const db = createAdminClient();
  const { data: season, error: readError } = await db.from("season").select("id").limit(1).single();
  if (readError || !season) {
    console.error("admin: season read failed", readError);
    return { ok: false, reason: "error", message: "Couldn't find the season row." };
  }
  const { error } = await db.from("season").update({ frozen }).eq("id", season.id);
  if (error) {
    console.error("admin: freeze failed", error);
    return { ok: false, reason: "error", message: "Couldn't change the freeze. Nothing was changed." };
  }
  console.info("admin", who.data.userId, "setSeasonFrozen", frozen);
  revalidatePath("/", "layout");
  return { ok: true, message: frozen ? "Uploads are frozen. Matches keep running." : "Uploads are open again." };
}

export async function setBotBanned(botId: string, banned: boolean): Promise<ActionState> {
  const who = await requireAdmin();
  if (!who.ok) return who;
  if (!UUID.test(botId)) return { ok: false, reason: "invalid", message: "That isn't a bot id." };
  const { error } = await createAdminClient().from("bots").update({ banned }).eq("id", botId);
  if (error) {
    console.error("admin: ban failed", error);
    return { ok: false, reason: "error", message: "Couldn't change the ban. Nothing was changed." };
  }
  console.info("admin", who.data.userId, "setBotBanned", botId, banned);
  revalidatePath("/admin");
  revalidatePath("/leaderboard");
  return { ok: true, message: banned ? "Banned. The bot leaves the ladder from the next round." : "Unbanned. The bot plays from the next round." };
}

export async function requeueJob(jobId: number): Promise<ActionState> {
  const who = await requireAdmin();
  if (!who.ok) return who;
  if (!Number.isInteger(jobId) || jobId <= 0) return { ok: false, reason: "invalid", message: "That isn't a job id." };
  const r = await callRpc<null>(createAdminClient(), "admin_requeue_job", { p_job: jobId }, {
    PS007: "Only failed jobs can be requeued.",
  });
  if (!r.ok) return r;
  console.info("admin", who.data.userId, "requeueJob", jobId);
  revalidatePath("/admin");
  return { ok: true, message: `Job ${jobId} is back in the queue.` };
}
```

If the `season` table has no `id` column, use the primary key the migration defines; adjust the test's `update` expectation to match.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run lib/server/admin.test.ts app/admin/actions.test.ts && npm run typecheck`
Expected: PASS, 10 tests.

- [ ] **Step 5: Commit**

```bash
git add web/lib/server/admin.ts web/lib/server/admin.test.ts web/app/admin/actions.ts web/app/admin/actions.test.ts
git commit -m "Add the organiser guard, admin reads, freeze, ban and requeue"
```

---

### Task B6: Version scorecards and milestones

**Files:**
- Create: `web/lib/stats/scorecards.ts`, `web/lib/stats/milestones.ts`
- Modify: `web/lib/queries.ts` (add `getSubmissionHistory`)
- Test: `web/lib/stats/scorecards.test.ts`, `web/lib/stats/milestones.test.ts`

**Interfaces:**
- Produces:
  - `type SeatRow = { matchId: number; finishedAt: string; submissionId: string | null; version: number | null; placement: number; coverage: number; crashed: boolean; eloBefore: number | null; eloAfter: number | null; opponents: { name: string; isHouse: boolean; placement: number }[] }`
  - `type Scorecard = { submissionId: string; version: number | null; games: number; avgPlacement: number; winRate: number; top3Rate: number; avgCoverage: number; crashRate: number; eloDelta: number }`
  - `versionScorecards(rows: SeatRow[]): Scorecard[]`, newest version first; rows with a null `submissionId` are skipped.
  - `type Milestone = { id: string; label: string; reachedAt: string | null; matchId: number | null }`
  - `milestones(rows: SeatRow[]): Milestone[]` with ids in this order: `first-match`, `first-top3`, `first-win`, `beat-greedy`, `beat-safe_expander`, `beat-hunter`, `beat-all-house`, `games-10`, `games-50`, `games-100`, `clean-20` (20 matches in a row with no crash).
  - `getSubmissionHistory(botId: string): Promise<SeatRow[]>` reads `match_players` for the bot joined to `matches` (status `done`) and `submissions(version)`, plus the other seats of the same matches with their bot names and `is_house`, through the RLS server client.

"Beat X" means finishing above every seat played by that house bot in the same match. `beat-all-house` is reached at the first match where you finished above every house bot in a lobby that had at least two. Rows are processed in `finishedAt` order regardless of input order.

- [ ] **Step 1: Write the failing tests**

```ts
// web/lib/stats/scorecards.test.ts
import { describe, expect, it } from "vitest";
import { versionScorecards } from "@/lib/stats/scorecards";
import type { SeatRow } from "@/lib/stats/scorecards";

const row = (o: Partial<SeatRow>): SeatRow => ({
  matchId: 1, finishedAt: "2026-10-15T10:00:00Z", submissionId: "s1", version: 1, placement: 3,
  coverage: 0.2, crashed: false, eloBefore: 1500, eloAfter: 1500, opponents: [], ...o,
});

describe("versionScorecards", () => {
  it("returns nothing for no matches", () => {
    expect(versionScorecards([])).toEqual([]);
  });
  it("aggregates one version", () => {
    const [s] = versionScorecards([
      row({ matchId: 1, placement: 1, coverage: 0.4, eloBefore: 1500, eloAfter: 1520 }),
      row({ matchId: 2, placement: 4, coverage: 0.1, crashed: true, eloBefore: 1520, eloAfter: 1510 }),
    ]);
    expect(s).toEqual({
      submissionId: "s1", version: 1, games: 2, avgPlacement: 2.5, winRate: 0.5, top3Rate: 0.5,
      avgCoverage: 0.25, crashRate: 0.5, eloDelta: 10,
    });
  });
  it("orders newest version first and skips rows with no submission", () => {
    const out = versionScorecards([row({ submissionId: "s1", version: 1 }), row({ submissionId: "s2", version: 2 }), row({ submissionId: null })]);
    expect(out.map((s) => s.version)).toEqual([2, 1]);
  });
  it("treats a missing Elo as zero change", () => {
    expect(versionScorecards([row({ eloBefore: null, eloAfter: null })])[0].eloDelta).toBe(0);
  });
});
```

```ts
// web/lib/stats/milestones.test.ts
import { describe, expect, it } from "vitest";
import { milestones } from "@/lib/stats/milestones";
import type { SeatRow } from "@/lib/stats/scorecards";

const house = (name: string, placement: number) => ({ name, isHouse: true, placement });
const row = (matchId: number, placement: number, opponents: SeatRow["opponents"], crashed = false): SeatRow => ({
  matchId, finishedAt: new Date(Date.UTC(2026, 9, 15, 0, matchId)).toISOString(), submissionId: "s1", version: 1,
  placement, coverage: 0.2, crashed, eloBefore: null, eloAfter: null, opponents,
});
const byId = (rows: SeatRow[]) => Object.fromEntries(milestones(rows).map((m) => [m.id, m]));

describe("milestones", () => {
  it("lists every milestone unreached for no matches", () => {
    const all = milestones([]);
    expect(all).toHaveLength(11);
    expect(all.every((m) => m.reachedAt === null && m.matchId === null)).toBe(true);
  });
  it("marks the first match, top 3 and win at the right match", () => {
    const m = byId([row(1, 5, []), row(2, 3, []), row(3, 1, [])]);
    expect(m["first-match"].matchId).toBe(1);
    expect(m["first-top3"].matchId).toBe(2);
    expect(m["first-win"].matchId).toBe(3);
  });
  it("only counts beating a house bot when you finish above all its seats", () => {
    const m = byId([
      row(1, 3, [house("greedy", 2), house("greedy", 4)]),
      row(2, 2, [house("greedy", 3), house("greedy", 4)]),
    ]);
    expect(m["beat-greedy"].matchId).toBe(2);
  });
  it("needs two house bots in the lobby for beat-all-house", () => {
    expect(byId([row(1, 1, [house("hunter", 2)])])["beat-all-house"].matchId).toBeNull();
    expect(byId([row(1, 1, [house("hunter", 2), house("greedy", 3)])])["beat-all-house"].matchId).toBe(1);
  });
  it("resets the clean streak on a crash", () => {
    const rows = Array.from({ length: 25 }, (_, i) => row(i + 1, 3, [], i === 10));
    expect(byId(rows)["clean-20"].matchId).toBeNull();
    const more = Array.from({ length: 31 }, (_, i) => row(i + 1, 3, [], i === 10));
    expect(byId(more)["clean-20"].matchId).toBe(31);
  });
  it("sorts by time before counting", () => {
    const m = byId([row(2, 1, []), row(1, 5, [])]);
    expect(m["first-match"].matchId).toBe(1);
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run lib/stats`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement**

```ts
// web/lib/stats/scorecards.ts
export type SeatRow = {
  matchId: number;
  finishedAt: string;
  submissionId: string | null;
  version: number | null;
  placement: number;
  coverage: number;
  crashed: boolean;
  eloBefore: number | null;
  eloAfter: number | null;
  opponents: { name: string; isHouse: boolean; placement: number }[];
};

export type Scorecard = {
  submissionId: string;
  version: number | null;
  games: number;
  avgPlacement: number;
  winRate: number;
  top3Rate: number;
  avgCoverage: number;
  crashRate: number;
  eloDelta: number;
};

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function versionScorecards(rows: SeatRow[]): Scorecard[] {
  const groups = new Map<string, SeatRow[]>();
  for (const r of rows) {
    if (!r.submissionId) continue;
    groups.set(r.submissionId, [...(groups.get(r.submissionId) ?? []), r]);
  }
  return [...groups.entries()]
    .map(([submissionId, g]) => ({
      submissionId,
      version: g[0].version,
      games: g.length,
      avgPlacement: mean(g.map((r) => r.placement)),
      winRate: mean(g.map((r) => (r.placement === 1 ? 1 : 0))),
      top3Rate: mean(g.map((r) => (r.placement <= 3 ? 1 : 0))),
      avgCoverage: mean(g.map((r) => r.coverage)),
      crashRate: mean(g.map((r) => (r.crashed ? 1 : 0))),
      eloDelta: g.reduce((a, r) => a + ((r.eloAfter ?? 0) - (r.eloBefore ?? 0)), 0),
    }))
    .sort((a, b) => (b.version ?? 0) - (a.version ?? 0));
}
```

```ts
// web/lib/stats/milestones.ts
import type { SeatRow } from "@/lib/stats/scorecards";

export type Milestone = { id: string; label: string; reachedAt: string | null; matchId: number | null };

const HOUSE = ["greedy", "safe_expander", "hunter"] as const;

type Rule = { id: string; label: string; test: (r: SeatRow, i: number, state: { clean: number }) => boolean };

const beat = (name: string) => (r: SeatRow) => {
  const seats = r.opponents.filter((o) => o.isHouse && o.name === name);
  return seats.length > 0 && seats.every((o) => r.placement < o.placement);
};

const RULES: Rule[] = [
  { id: "first-match", label: "Played a first match", test: () => true },
  { id: "first-top3", label: "Finished in the top 3", test: (r) => r.placement <= 3 },
  { id: "first-win", label: "Won a match", test: (r) => r.placement === 1 },
  ...HOUSE.map((h) => ({ id: `beat-${h}`, label: `Finished above ${h}`, test: beat(h) })),
  {
    id: "beat-all-house",
    label: "Finished above every house bot in a match",
    test: (r) => {
      const h = r.opponents.filter((o) => o.isHouse);
      return h.length >= 2 && h.every((o) => r.placement < o.placement);
    },
  },
  { id: "games-10", label: "Played 10 matches", test: (_r, i) => i + 1 >= 10 },
  { id: "games-50", label: "Played 50 matches", test: (_r, i) => i + 1 >= 50 },
  { id: "games-100", label: "Played 100 matches", test: (_r, i) => i + 1 >= 100 },
  { id: "clean-20", label: "20 matches in a row without a crash", test: (_r, _i, s) => s.clean >= 20 },
];

export function milestones(rows: SeatRow[]): Milestone[] {
  const sorted = [...rows].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const out = new Map<string, Milestone>(RULES.map((r) => [r.id, { id: r.id, label: r.label, reachedAt: null, matchId: null }]));
  const state = { clean: 0 };
  sorted.forEach((row, i) => {
    state.clean = row.crashed ? 0 : state.clean + 1;
    for (const rule of RULES) {
      const m = out.get(rule.id)!;
      if (m.matchId === null && rule.test(row, i, state)) {
        m.matchId = row.matchId;
        m.reachedAt = row.finishedAt;
      }
    }
  });
  return [...out.values()];
}
```

Check `HOUSE` against `20261007100700_house_bots.sql`. `random` is excluded on purpose: beating it isn't an achievement.

Add `getSubmissionHistory(botId)` to `queries.ts` in that file's style. Use one query for this bot's seats with `matches!inner(id, finished_at, status)` and `submissions(version)`, filtered to `status = done`, then a second query for all seats of those match ids with `bots(name, is_house)`, and assemble `SeatRow[]`. Return `[]` and log on error, matching how the other query functions in the file handle errors.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run lib/stats && npm run typecheck`
Expected: PASS, 10 tests.

- [ ] **Step 5: Commit**

```bash
git add web/lib/stats web/lib/queries.ts
git commit -m "Add per-version scorecards and milestones from match history"
```

---

### Task B7: Notifications (types, wording, query)

**Files:**
- Create: `web/lib/notifications.ts`
- Modify: `web/lib/queries.ts` (add `getNotifications`)
- Test: `web/lib/notifications.test.ts`

**Interfaces:**
- Produces:
  - `type NotificationKind = "submission_passed" | "submission_rejected" | "first_match" | "final_results"`
  - `type Notification = { id: number; kind: NotificationKind; payload: Record<string, unknown>; createdAt: string; readAt: string | null }`
  - `describeNotification(n: Notification): { title: string; body: string; href: string }`. Unknown kinds or missing payload fields fall back to a generic line, never throw.
  - `getNotifications(limit = 30): Promise<{ items: Notification[]; available: boolean }>`; `available: false` when the table isn't deployed (ask A10), so the inbox can say so.

Payload fields the worker sends (Task P4 and ask A10): `submission_passed {version}`, `submission_rejected {version, error}`, `first_match {match_id, placement}`, `final_results {rank}`.

- [ ] **Step 1: Write the failing test**

```ts
// web/lib/notifications.test.ts
import { describe, expect, it } from "vitest";
import { describeNotification, type Notification } from "@/lib/notifications";

const n = (kind: string, payload: Record<string, unknown>): Notification =>
  ({ id: 1, kind: kind as Notification["kind"], payload, createdAt: "2026-10-15T10:00:00Z", readAt: null });

describe("describeNotification", () => {
  it("describes a pass", () => {
    expect(describeNotification(n("submission_passed", { version: 3 }))).toEqual({
      title: "Version 3 passed", body: "It plays from the next round.", href: "/me",
    });
  });
  it("quotes the rejection reason", () => {
    expect(describeNotification(n("submission_rejected", { version: 2, error: "agent is too slow" }))).toEqual({
      title: "Version 2 was rejected", body: "agent is too slow", href: "/me",
    });
  });
  it("links the first match", () => {
    expect(describeNotification(n("first_match", { match_id: 88, placement: 2 }))).toEqual({
      title: "Your first match is in", body: "You finished 2nd of 5.", href: "/matches/88",
    });
  });
  it("describes final results", () => {
    expect(describeNotification(n("final_results", { rank: 11 })).title).toBe("Final standings are out: you placed 11th");
  });
  it("falls back for a missing field", () => {
    expect(describeNotification(n("first_match", {}))).toEqual({ title: "Your first match is in", body: "Open it to see how it went.", href: "/matches" });
  });
  it("falls back for an unknown kind", () => {
    expect(describeNotification(n("something_new", {}))).toEqual({ title: "Update", body: "Something changed on your bot.", href: "/me" });
  });
  it.each([[1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [11, "11th"], [12, "12th"], [13, "13th"], [21, "21st"], [22, "22nd"], [111, "111th"]])(
    "ordinal %i is %s", (rank, text) => {
      expect(describeNotification(n("final_results", { rank })).title).toBe(`Final standings are out: you placed ${text}`);
    },
  );
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run lib/notifications.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// web/lib/notifications.ts
export type NotificationKind = "submission_passed" | "submission_rejected" | "first_match" | "final_results";
export type Notification = {
  id: number;
  kind: NotificationKind;
  payload: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : null);

export function ordinal(n: number) {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

export function describeNotification(n: Notification): { title: string; body: string; href: string } {
  const p = n.payload ?? {};
  switch (n.kind) {
    case "submission_passed": {
      const v = num(p.version);
      return { title: v ? `Version ${v} passed` : "Your upload passed", body: "It plays from the next round.", href: "/me" };
    }
    case "submission_rejected": {
      const v = num(p.version);
      return {
        title: v ? `Version ${v} was rejected` : "Your upload was rejected",
        body: str(p.error) ?? "Open your bot page to see why.",
        href: "/me",
      };
    }
    case "first_match": {
      const id = num(p.match_id);
      const place = num(p.placement);
      return {
        title: "Your first match is in",
        body: place ? `You finished ${ordinal(place)} of 5.` : "Open it to see how it went.",
        href: id ? `/matches/${id}` : "/matches",
      };
    }
    case "final_results": {
      const rank = num(p.rank);
      return {
        title: rank ? `Final standings are out: you placed ${ordinal(rank)}` : "Final standings are out",
        body: "See the full table.",
        href: "/leaderboard",
      };
    }
    default:
      return { title: "Update", body: "Something changed on your bot.", href: "/me" };
  }
}
```

Add `getNotifications(limit = 30)` to `queries.ts`: select `id, kind, payload, created_at, read_at` from `notifications` ordered by `created_at desc`. On error codes `42P01` or `PGRST205` return `{ items: [], available: false }` without logging; on other errors log and return `{ items: [], available: true }`. The typed select won't compile until A10 ships and types are regenerated; until then implement the body through `callRpc(client, "my_notifications", { p_limit: limit })` (ask A10 includes this function) so no cast is needed.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run lib/notifications.test.ts && npm run typecheck`
Expected: PASS, 16 tests.

- [ ] **Step 5: Commit**

```bash
git add web/lib/notifications.ts web/lib/notifications.test.ts web/lib/queries.ts
git commit -m "Add notification types, wording and the inbox query"
```

---

### Task P1: Match report (`papersseum/report.py`, `papersseum report`)

**Files:**
- Create: `papersseum/report.py`
- Modify: `papersseum/cli.py` (add `report` subcommand)
- Test: `tests/test_report.py`

**Interfaces:**
- Produces:
  - `match_report(seed: int, action_log: list[list[int]], points: int = 60) -> dict` returning
    `{"decisions": int, "seats": [{"slot": int, "kills": [{"decision": int, "victim": int}], "deaths": [{"decision": int, "killer": int | None}], "final_coverage": float, "peak_coverage": float, "curve": [float] * points}]}`
  - CLI: `papersseum report <replay.jsonl[.gz]> [--json]` prints a per-seat table or the JSON.

How kills are captured without touching the engine: `papersseum/engine.py` does `from papersseum.death import kill`, so the engine module holds its own `kill` name. The report temporarily swaps `papersseum.engine.kill` for a wrapper that records `(victim, killer)` and then calls the original, inside `try/finally`. `death.py` and `engine.py` are not edited, so `ENGINE_HASH` is unchanged. Coverage uses `papersseum.state.area_pct`, the function `Engine.scores()` uses, and is 0 while a player is dead, same as `scores()`. The curve samples `points` evenly spaced decisions including the last.

- [ ] **Step 1: Write the failing test**

```python
# tests/test_report.py
import papersseum
from papersseum.baselines import BASELINES
from papersseum.match import replay_match, run_match
from papersseum.report import match_report

HASH_BEFORE = papersseum.ENGINE_HASH


def _match(seed=7):
    agents = [BASELINES[n]() for n in ("greedy", "safe_expander", "hunter", "random", "greedy")]
    return run_match(seed, agents)


def test_shape_and_ranges():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    assert r["decisions"] == len(m["action_log"])
    assert [s["slot"] for s in r["seats"]] == [0, 1, 2, 3, 4]
    for s in r["seats"]:
        assert len(s["curve"]) == 60
        assert all(0.0 <= c <= 1.0 for c in s["curve"])
        assert s["peak_coverage"] >= s["final_coverage"]


def test_final_coverage_matches_the_engine():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    scores = {s["pid"]: s for s in replay_match(m["seed"], m["action_log"])["scores"]}
    for s in r["seats"]:
        assert abs(s["final_coverage"] - scores[s["slot"]]["coverage"]) < 1e-9


def test_deaths_match_the_engine_and_kills_pair_up():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    scores = {s["pid"]: s for s in replay_match(m["seed"], m["action_log"])["scores"]}
    for s in r["seats"]:
        assert len(s["deaths"]) == scores[s["slot"]]["deaths"]
    kills = sorted((k["decision"], k["victim"]) for s in r["seats"] for k in s["kills"])
    killed = sorted((d["decision"], s["slot"]) for s in r["seats"] for d in s["deaths"] if d["killer"] is not None)
    assert kills == killed


def test_engine_is_restored_after_an_error():
    import papersseum.engine as engine
    original = engine.kill
    try:
        match_report(7, [[9, 9, 9, 9, 9]])
    except Exception:
        pass
    assert engine.kill is original


def test_short_logs_and_custom_points():
    r = match_report(7, [[0, 0, 0, 0, 0]] * 3, points=10)
    assert all(len(s["curve"]) == 10 for s in r["seats"])


def test_engine_hash_unchanged():
    assert papersseum.ENGINE_HASH == HASH_BEFORE
```

If `papersseum.baselines` exposes the baselines under a different module path, use the one `worker/src/papersseum_worker/runner.py` imports `BASELINES` from. If action `9` is a valid action, replace it in `test_engine_is_restored_after_an_error` with a value outside the action space found in `papersseum/constants.py`.

- [ ] **Step 2: Run it to verify it fails**

Run: `pytest tests/test_report.py -q`
Expected: FAIL, `ModuleNotFoundError: papersseum.report`.

- [ ] **Step 3: Implement**

```python
# papersseum/report.py
"""Per-seat match analysis from a replay: kills, deaths and a coverage curve.

Lives outside the engine modules, so it does not change ENGINE_HASH. Used by
`papersseum report` and by the in-browser engine.
"""
from contextlib import contextmanager

import papersseum.constants as C
import papersseum.engine as engine_module
from papersseum.engine import Engine
from papersseum.state import area_pct


@contextmanager
def _recording_kills(events):
    original = engine_module.kill

    def kill(state, pid, killer=None):
        events.append((pid, killer if killer is not None and killer != pid else None))
        return original(state, pid, killer=killer)

    engine_module.kill = kill
    try:
        yield
    finally:
        engine_module.kill = original


def _sample(values, points):
    if not values:
        return [0.0] * points
    if points == 1:
        return [values[-1]]
    last = len(values) - 1
    return [values[round(i * last / (points - 1))] for i in range(points)]


def match_report(seed, action_log, points=60):
    eng = Engine(seed)
    n = C.N_PLAYERS
    curves = [[] for _ in range(n)]
    kills = [[] for _ in range(n)]
    deaths = [[] for _ in range(n)]
    decisions = 0

    def coverage(pid):
        return float(area_pct(eng.state, pid)) if eng.state.players[pid].alive else 0.0

    events = []
    with _recording_kills(events):
        for d, row in enumerate(action_log):
            for k in range(C.STEP_PER_DECISION):
                eng.advance_tick({p: row[p] for p in range(n)} if k == 0 else None)
            for victim, killer in events:
                deaths[victim].append({"decision": d, "killer": killer})
                if killer is not None:
                    kills[killer].append({"decision": d, "victim": victim})
            events.clear()
            for p in range(n):
                curves[p].append(coverage(p))
            decisions = d + 1
            if eng.is_over():
                break

    final = {s["pid"]: s["coverage"] for s in eng.scores()}
    return {
        "decisions": decisions,
        "seats": [{
            "slot": p,
            "kills": kills[p],
            "deaths": deaths[p],
            "final_coverage": float(final[p]),
            "peak_coverage": max(curves[p] + [float(final[p])]),
            "curve": _sample(curves[p], points),
        } for p in range(n)],
    }
```

Add the subcommand to `papersseum/cli.py`, following the existing `cmd_*` and `build_parser` style:

```python
def cmd_report(args):
    import json
    from papersseum.report import match_report
    rep = load_replay(args.replay)
    r = match_report(rep["seed"], rep["action_log"])
    if args.json:
        print(json.dumps(r))
        return 0
    print(f"{r['decisions']} decisions")
    print("slot  kills  deaths  final   peak")
    for s in r["seats"]:
        print(f"{s['slot']:>4}  {len(s['kills']):>5}  {len(s['deaths']):>6}  "
              f"{s['final_coverage']:>5.1%}  {s['peak_coverage']:>5.1%}")
    return 0
```

```python
    rp = sub.add_parser("report", help="kills, deaths and coverage per seat from a replay")
    rp.add_argument("replay", help="path to replay.jsonl or replay.jsonl.gz")
    rp.add_argument("--json", action="store_true", help="print the full report as JSON")
    rp.set_defaults(func=cmd_report)
```

Match how `cmd_render` loads replays (the name `load_replay` and its return keys come from `papersseum/replay_io.py`; use the same import the render command uses) and how existing subcommands are dispatched (`set_defaults` or a dict, whichever `main` uses).

- [ ] **Step 4: Run tests and the command**

Run: `pytest tests/test_report.py -q && papersseum play examples/my_agent.py --save-replay /tmp/r.jsonl.gz && papersseum report /tmp/r.jsonl.gz`
Expected: 6 passed; a 5-row table.

- [ ] **Step 5: Commit**

```bash
git add papersseum/report.py papersseum/cli.py tests/test_report.py
git commit -m "Add match reports: kills, deaths and coverage curves from a replay"
```

---

### Task P2: CLI `replay --at` and `validate --strict`

**Files:**
- Modify: `papersseum/cli.py`
- Test: `tests/test_cli_tools.py`

**Interfaces:**
- Produces:
  - `papersseum replay <replay> --at <decision>` prints the ASCII board at that decision (0 is the opening frame), each seat's head position or "dead", and each seat's coverage. `--at` past the end prints the last frame and says so. Negative `--at` exits 2 with a message.
  - `papersseum validate <agent> --strict` runs the normal validate, then fails (exit 1) on any warning, and fails if the slowest decision used more than 60% of the 50 ms budget, printing "Strict mode is closer to the server, not identical: single-core speed differs between machines." It also plays seeds `seed`, `seed+1`, `seed+2`.

`validate` already applies the server's timing rules (`cmd_validate` docstring). Strict mode adds headroom and treats warnings as errors; it doesn't claim to reproduce the server.

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_cli_tools.py
from pathlib import Path

import pytest

from papersseum.cli import main

EXAMPLE = str(Path(__file__).resolve().parents[1] / "examples" / "my_agent.py")


@pytest.fixture(scope="module")
def replay(tmp_path_factory):
    path = tmp_path_factory.mktemp("r") / "r.jsonl.gz"
    assert main(["play", EXAMPLE, "--seed", "3", "--save-replay", str(path)]) == 0
    return str(path)


def test_replay_at_opening_frame(replay, capsys):
    assert main(["replay", replay, "--at", "0"]) == 0
    out = capsys.readouterr().out
    assert "decision 0" in out
    assert out.count("slot") >= 5


def test_replay_at_past_the_end(replay, capsys):
    assert main(["replay", replay, "--at", "999999"]) == 0
    assert "past the end; showing the last frame" in capsys.readouterr().out


def test_replay_at_negative(replay, capsys):
    assert main(["replay", replay, "--at", "-1"]) == 2
    assert "--at must be 0 or more" in capsys.readouterr().err


def test_validate_strict_mentions_its_limits(capsys):
    code = main(["validate", EXAMPLE, "--strict", "--decisions", "50"])
    out = capsys.readouterr().out
    assert "closer to the server, not identical" in out
    assert code in (0, 1)


def test_validate_strict_fails_on_a_warning(monkeypatch, capsys):
    import papersseum.sandbox as sandbox
    real = sandbox.validate_sandboxed

    def with_warning(*a, **k):
        res = real(*a, **k)
        res["warnings"] = ["reset() took 1.8 s"]
        return res

    monkeypatch.setattr(sandbox, "validate_sandboxed", with_warning)
    assert main(["validate", EXAMPLE, "--strict", "--decisions", "50"]) == 1
    assert "strict: warning treated as failure" in capsys.readouterr().out
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pytest tests/test_cli_tools.py -q`
Expected: FAIL, unknown subcommand `replay` and unknown flag `--strict`.

- [ ] **Step 3: Implement `replay --at`**

```python
def cmd_replay(args):
    from papersseum.match import iter_frames
    from papersseum.render import ascii_frame
    if args.at < 0:
        print("--at must be 0 or more", file=sys.stderr)
        return 2
    rep = load_replay(args.replay)
    frame = None
    index = -1
    for index, frame in enumerate(iter_frames(rep["seed"], rep["action_log"])):
        if index == args.at:
            break
    if index < args.at:
        print(f"decision {args.at} is past the end; showing the last frame ({index})")
    print(f"decision {index}, tick {frame['tick']}")
    print(ascii_frame(frame))
    cells = frame["owner"].size
    for slot, head in enumerate(frame["heads"]):
        where = "dead" if head is None else f"head at row {head[0]}, col {head[1]}"
        cov = float((frame["owner"] == slot).sum()) / cells
        print(f"slot {slot}: {where}, coverage {cov:.1%}")
    return 0
```

Use the ASCII renderer `papersseum/render.py` already has (the audit lists "ascii views"); if its name or argument differs from `ascii_frame(frame)`, call it the way `render.py` defines it. Coverage here is owner cells over all cells; check it against `state.area_pct` and use the same denominator if it differs (for example if walls are excluded).

```python
    rp = sub.add_parser("replay", help="show the board at one decision of a replay")
    rp.add_argument("replay", help="path to replay.jsonl or replay.jsonl.gz")
    rp.add_argument("--at", type=int, required=True, help="decision number, 0 is the opening frame")
```

- [ ] **Step 4: Implement `validate --strict`**

Add the flag:

```python
    va.add_argument("--strict", action="store_true",
                    help="also fail on warnings or under 40%% time headroom, over 3 seeds")
```

At the end of `cmd_validate`, before `print("PASSED")`, wrap the existing single run in a loop over `seeds = [args.seed, args.seed + 1, args.seed + 2] if args.strict else [args.seed]`, keeping the existing per-run printing. After each run in strict mode:

```python
        if args.strict:
            if res["warnings"]:
                print("strict: warning treated as failure")
                return 1
            if st["max_ms"] > 0.6 * constants.ACT_TIMEOUT_MS:
                print(f"strict: slowest decision {st['max_ms']:.1f} ms is over 60% of the "
                      f"{constants.ACT_TIMEOUT_MS} ms budget")
                return 1
```

and print once at the start when `args.strict`: `"Strict mode is closer to the server, not identical: single-core speed differs between machines."`

The test monkeypatches `papersseum.sandbox.validate_sandboxed`, so `cmd_validate` must look it up from the module at call time (`from papersseum import sandbox` then `sandbox.validate_sandboxed(...)`), not bind it at import. The existing function-local import does that already; keep it local.

- [ ] **Step 5: Run tests**

Run: `pytest tests/test_cli_tools.py tests/test_library.py -q`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add papersseum/cli.py tests/test_cli_tools.py
git commit -m "Add replay --at and validate --strict to the CLI"
```

---

### Task P3: Worker sends each seat's status and error

**Files:**
- Modify: `worker/src/papersseum_worker/runner.py` (`play`), `worker/src/papersseum_worker/main.py` (`handle_match`)
- Test: `worker/tests/test_runner.py`, `worker/tests/test_main.py`

**Interfaces:**
- Produces: `runner.play(...)` result gains `"seats": {slot: {"status": str, "error": str | None}}` for every slot (`status` in `ok | reset_failed | crashed | unresponsive | too_slow`, `error` truncated to 300 chars). Each element of the `players` payload to `internal.complete_match` gains `"status"` and `"error"`. `crashed` stays as is.

`internal.complete_match` reads the payload with `jsonb_to_recordset(...) as x(<declared columns>)`, which ignores keys it doesn't declare, so the extra keys are harmless until ask A4 adds the columns and reads them.

- [ ] **Step 1: Write the failing tests**

Add to `worker/tests/test_runner.py`:

```python
def test_play_reports_every_seat_status():
    res = runner.play(7, [dict(p) for p in BUILTIN_LOBBY])
    assert set(res["seats"]) == {0, 1, 2, 3, 4}
    assert all(s == {"status": "ok", "error": None} for s in res["seats"].values())
```

Add to `worker/tests/test_main.py`, using the file's existing fake connection and `monkeypatch` style:

```python
def test_match_payload_carries_seat_status(monkeypatch, fake_conn):
    sent = {}
    monkeypatch.setattr(main.storage, "upload_replay", lambda mid, data: f"{mid}.jsonl.gz")
    monkeypatch.setattr(main.runner, "play", lambda seed, players: {
        "scores": [{"pid": i, "coverage": 0.1, "time_avg_coverage": 0.1, "deaths": 0} for i in range(5)],
        "placements": [0, 1, 2, 3, 4], "action_log": [], "strikes": {}, "crashed": {2: True},
        "seats": {i: {"status": "crashed" if i == 2 else "ok", "error": "boom" if i == 2 else None} for i in range(5)},
        "replay": b"",
    })
    monkeypatch.setattr(main.db, "finish_match",
                        lambda conn, job_id, match_id, compute, path: sent.setdefault("players", compute(
                            [(i, f"b{i}", 1500.0, 0) for i in range(5)])))
    main.handle_match(fake_conn, {"job_id": 1, "match_id": 9, "seed": 7, "players": [dict(p) for p in BUILTIN_LOBBY]})
    seat2 = next(p for p in sent["players"] if p["slot"] == 2)
    assert seat2["status"] == "crashed" and seat2["error"] == "boom" and seat2["crashed"] is True
```

If `test_main.py` names its fake connection fixture differently, use that name.

- [ ] **Step 2: Run them to verify they fail**

Run: `cd worker && uv run pytest tests/test_runner.py tests/test_main.py -q`
Expected: FAIL, `KeyError: 'seats'`.

- [ ] **Step 3: Implement**

In `runner.play`, add to the returned dict:

```python
        "seats": {i: {"status": s["status"], "error": (s["error"] or None) and str(s["error"])[:300]}
                  for i, s in enumerate(slots)},
```

In `main.handle_match`, inside the dict built by `compute_players`, add:

```python
            "status": result["seats"][slot]["status"],
            "error": result["seats"][slot]["error"],
```

- [ ] **Step 4: Run the worker tests**

Run: `cd worker && uv run pytest tests -q`
Expected: all pass (35 existing plus 2 new).

- [ ] **Step 5: Commit**

```bash
git add worker/src/papersseum_worker/runner.py worker/src/papersseum_worker/main.py worker/tests
git commit -m "Send each seat's status and error with match results"
```

---

### Task P4: Worker notifications and email

**Files:**
- Create: `worker/src/papersseum_worker/notify.py`
- Modify: `worker/src/papersseum_worker/config.py`, `worker/src/papersseum_worker/main.py`
- Test: `worker/tests/test_notify.py`

**Interfaces:**
- Consumes (ask A10): `internal.notify_validation(p_submission uuid)` and `internal.notify_match(p_match bigint)`, each `returns table (user_id uuid, email text, email_opt_in boolean, kind text, payload jsonb)`, inserting the notifications and returning them.
- Produces:
  - `notify.after_validation(conn, submission_id: str) -> None`
  - `notify.after_match(conn, match_id: int) -> None`
  - `notify.send_email(to: str, kind: str, payload: dict, key: str) -> bool`
  - `class DailyCap` with `take() -> bool` (90 a day, resets at UTC midnight).
  - Config: `RESEND_API_KEY` (optional), `NOTIFY_FROM` (optional, e.g. `Papersseum <arena@example.org>`), `SITE_URL` (optional, default `http://localhost:3000`).
- Never raises. Any exception is logged with `log.exception` and swallowed after logging, because a notification must never fail or retry the job (Review Focus 4). This is a deliberate, logged catch, not a silent one.

Emails go only for kinds `submission_rejected`, `submission_passed`, `first_match`, only when `email_opt_in` is true, only when `RESEND_API_KEY` and `NOTIFY_FROM` are set. Idempotency key: `f"{kind}:{submission_id or match_id}:{user_id}"`, sent as the `Idempotency-Key` header so a retried job doesn't send twice. Confirm the header name and the request body shape against Resend's current docs through Context7 (`resolve-library-id` "resend") before writing `send_email`.

- [ ] **Step 1: Write the failing tests**

```python
# worker/tests/test_notify.py
import datetime as dt

import psycopg
import pytest

from papersseum_worker import notify


class FakeConn:
    def __init__(self, rows=None, error=None):
        self.rows, self.error, self.calls = rows or [], error, []

    def execute(self, sql, params):
        self.calls.append((sql, params))
        if self.error:
            raise self.error
        return self

    def fetchall(self):
        return self.rows


ROW = ("u1", "a@b.c", True, "submission_rejected", {"version": 2, "error": "too slow"})


def test_sends_email_for_opted_in_rows(monkeypatch):
    sent = []
    monkeypatch.setattr(notify, "send_email", lambda to, kind, payload, key: sent.append((to, kind, key)) or True)
    notify.after_validation(FakeConn([ROW]), "sub-1")
    assert sent == [("a@b.c", "submission_rejected", "submission_rejected:sub-1:u1")]


def test_skips_opted_out_rows(monkeypatch):
    sent = []
    monkeypatch.setattr(notify, "send_email", lambda *a: sent.append(a) or True)
    notify.after_validation(FakeConn([("u1", "a@b.c", False, "submission_passed", {})]), "sub-1")
    assert sent == []


def test_missing_function_is_logged_once_and_never_raises(caplog):
    err = psycopg.errors.UndefinedFunction("function internal.notify_match does not exist")
    notify._warned.clear()
    notify.after_match(FakeConn(error=err), 9)
    notify.after_match(FakeConn(error=err), 10)
    assert sum("not deployed" in r.message for r in caplog.records) == 1


def test_email_failure_never_raises(monkeypatch):
    def boom(*a):
        raise RuntimeError("resend down")
    monkeypatch.setattr(notify, "send_email", boom)
    notify.after_validation(FakeConn([ROW]), "sub-1")


def test_no_key_means_no_request(monkeypatch):
    monkeypatch.setattr(notify.config, "RESEND_API_KEY", None)
    called = []
    monkeypatch.setattr(notify.httpx, "post", lambda *a, **k: called.append(1))
    assert notify.send_email("a@b.c", "first_match", {"match_id": 1, "placement": 2}, "k") is False
    assert called == []


def test_daily_cap_resets_at_midnight():
    cap = notify.DailyCap(limit=2)
    day1 = dt.datetime(2026, 10, 15, 23, 59, tzinfo=dt.timezone.utc)
    assert cap.take(day1) and cap.take(day1) and not cap.take(day1)
    assert cap.take(day1 + dt.timedelta(minutes=2))
```

- [ ] **Step 2: Run them to verify they fail**

Run: `cd worker && uv run pytest tests/test_notify.py -q`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement config**

Add to `config.py`:

```python
RESEND_API_KEY = os.environ.get("RESEND_API_KEY") or None
NOTIFY_FROM = os.environ.get("NOTIFY_FROM") or None
SITE_URL = os.environ.get("SITE_URL", "http://localhost:3000").rstrip("/")
```

- [ ] **Step 4: Implement `notify.py`**

```python
# worker/src/papersseum_worker/notify.py
"""Record notifications through the database and email people who opted in.

Nothing here may fail a job: every entry point logs and returns.
"""
import datetime as dt
import logging

import httpx
import psycopg

from papersseum_worker import config

log = logging.getLogger("notify")
EMAIL_KINDS = {"submission_rejected", "submission_passed", "first_match"}
_warned = set()


class DailyCap:
    def __init__(self, limit=90):
        self.limit, self.day, self.used = limit, None, 0

    def take(self, now=None):
        today = (now or dt.datetime.now(dt.timezone.utc)).date()
        if today != self.day:
            self.day, self.used = today, 0
        if self.used >= self.limit:
            return False
        self.used += 1
        return True


_cap = DailyCap()


def _subject_and_text(kind, payload):
    site = config.SITE_URL
    if kind == "submission_rejected":
        return (f"Version {payload.get('version', '')} was rejected".strip(),
                f"{payload.get('error') or 'Open your bot page to see why.'}\n\n{site}/me")
    if kind == "submission_passed":
        return (f"Version {payload.get('version', '')} passed".strip(),
                f"It plays from the next round.\n\n{site}/me")
    return ("Your first match is in",
            f"See how it went: {site}/matches/{payload.get('match_id', '')}")


def send_email(to, kind, payload, key):
    if not (config.RESEND_API_KEY and config.NOTIFY_FROM):
        return False
    if not _cap.take():
        log.warning("email cap reached for today; skipped %s", key)
        return False
    subject, text = _subject_and_text(kind, payload)
    r = httpx.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {config.RESEND_API_KEY}", "Idempotency-Key": key},
        json={"from": config.NOTIFY_FROM, "to": [to], "subject": subject, "text": text},
        timeout=10,
    )
    if r.status_code >= 300:
        log.error("email %s failed: %s %s", key, r.status_code, r.text[:300])
        return False
    return True


def _deliver(conn, fn, arg, ref):
    try:
        rows = conn.execute(f"select * from internal.{fn}(%s)", (arg,)).fetchall()
    except psycopg.errors.UndefinedFunction:
        if fn not in _warned:
            _warned.add(fn)
            log.warning("internal.%s is not deployed yet; notifications are off", fn)
        return
    except Exception:
        log.exception("could not record notifications for %s", ref)
        return
    for user_id, email, opt_in, kind, payload in rows:
        if not (opt_in and email and kind in EMAIL_KINDS):
            continue
        try:
            send_email(email, kind, payload or {}, f"{kind}:{ref}:{user_id}")
        except Exception:
            log.exception("email for %s to user %s failed", ref, user_id)


def after_validation(conn, submission_id):
    _deliver(conn, "notify_validation", submission_id, submission_id)


def after_match(conn, match_id):
    _deliver(conn, "notify_match", match_id, match_id)
```

The connection is in autocommit mode (`db.connect`), so a failed notify call doesn't poison a transaction.

- [ ] **Step 5: Hook it into the job handlers**

In `main.handle_validate`, after `db.complete_validation(...)`: `notify.after_validation(conn, job["submission_id"])`.
In `main.handle_match`, after `db.finish_match(...)`: `notify.after_match(conn, job["match_id"])`.
Add `notify` to the `from papersseum_worker import ...` line. Add `RESEND_API_KEY`, `NOTIFY_FROM`, `SITE_URL` to the env table in `worker/README.md` as optional.

- [ ] **Step 6: Run the worker tests**

Run: `cd worker && uv run pytest tests -q`
Expected: all pass. The existing `test_main.py` fakes may need `fetchall` returning `[]`; add it to the fake rather than skipping the call.

- [ ] **Step 7: Commit**

```bash
git add worker/src/papersseum_worker worker/tests/test_notify.py worker/README.md
git commit -m "Record notifications after verdicts and first matches, and email people who opted in"
```

---

### Task P5: Final standings command

**Files:**
- Create: `worker/src/papersseum_worker/final.py`
- Modify: `worker/pyproject.toml` (add script `papersseum-final = "papersseum_worker.final:main"`)
- Test: `worker/tests/test_final.py`

**Interfaces:**
- Consumes: `papersseum.rating.final_ranking(matches: list[list[bot_id]]) -> list[(bot_id, strength)]`; ask A11 `internal.record_final_standings(p_round bigint, p_standings jsonb)`.
- Produces:
  - `standings_for_round(conn, round_id: int, allow_ladder: bool = False) -> list[dict]` with `{"rank": int, "bot_id": str, "name": str, "strength": float, "matches": int}`.
  - CLI: `papersseum-final --round N [--write] [--allow-ladder]`. Prints a table. `--write` records it. Exits 2 if the round isn't `final` (unless `--allow-ladder`), has no finished matches, or still has queued or running matches.

- [ ] **Step 1: Write the failing test**

```python
# worker/tests/test_final.py
import pytest

from papersseum_worker import final


class FakeConn:
    def __init__(self, kind="final", pending=0, seats=None):
        self.kind, self.pending, self.seats = kind, pending, seats or []
        self.recorded = None

    def execute(self, sql, params=()):
        self.sql = sql
        if "record_final_standings" in sql:
            self.recorded = params
        return self

    def fetchone(self):
        if "from public.rounds" in self.sql:
            return (self.kind,) if self.kind else None
        if "count(*)" in self.sql:
            return (self.pending,)
        return None

    def fetchall(self):
        return self.seats


SEATS = [  # (match_id, bot_id, name, placement)
    (1, "a", "alpha", 1), (1, "b", "beta", 2), (1, "c", "gamma", 3),
    (2, "a", "alpha", 1), (2, "c", "gamma", 2), (2, "b", "beta", 3),
    (3, "b", "beta", 1), (3, "a", "alpha", 2), (3, "c", "gamma", 3),
]


def test_ranks_by_plackett_luce():
    out = final.standings_for_round(FakeConn(seats=SEATS), 5)
    assert [s["name"] for s in out] == ["alpha", "beta", "gamma"]
    assert [s["rank"] for s in out] == [1, 2, 3]
    assert all(s["matches"] == 3 for s in out)


def test_refuses_a_ladder_round():
    with pytest.raises(final.NotReady, match="is a ladder round"):
        final.standings_for_round(FakeConn(kind="ladder", seats=SEATS), 5)


def test_refuses_while_matches_are_pending():
    with pytest.raises(final.NotReady, match="2 matches are still queued or running"):
        final.standings_for_round(FakeConn(pending=2, seats=SEATS), 5)


def test_refuses_an_empty_round():
    with pytest.raises(final.NotReady, match="no finished matches"):
        final.standings_for_round(FakeConn(seats=[]), 5)


def test_refuses_a_missing_round():
    with pytest.raises(final.NotReady, match="round 5 doesn't exist"):
        final.standings_for_round(FakeConn(kind=None), 5)


def test_write_sends_jsonb(monkeypatch):
    conn = FakeConn(seats=SEATS)
    final.record(conn, 5, final.standings_for_round(conn, 5))
    assert conn.recorded[0] == 5
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd worker && uv run pytest tests/test_final.py -q`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement**

```python
# worker/src/papersseum_worker/final.py
"""Final standings: run batch Plackett-Luce over a final round's matches.

Run on the worker VM after the final round finishes:
    papersseum-final --round 412            # print
    papersseum-final --round 412 --write    # print and record
"""
import argparse
import sys
from collections import defaultdict

from psycopg.types.json import Jsonb

from papersseum.rating import final_ranking
from papersseum_worker import db


class NotReady(Exception):
    pass


def standings_for_round(conn, round_id, allow_ladder=False):
    row = conn.execute("select kind from public.rounds where id = %s", (round_id,)).fetchone()
    if row is None:
        raise NotReady(f"round {round_id} doesn't exist")
    if row[0] != "final" and not allow_ladder:
        raise NotReady(f"round {round_id} is a {row[0]} round; pass --allow-ladder to rank it anyway")
    pending = conn.execute(
        "select count(*) from public.matches where round_id = %s and status in ('queued', 'running')",
        (round_id,)).fetchone()[0]
    if pending:
        raise NotReady(f"{pending} matches are still queued or running; wait for them to finish")
    seats = conn.execute(
        """select m.id, mp.bot_id, b.name, mp.placement
             from public.matches m
             join public.match_players mp on mp.match_id = m.id
             join public.bots b on b.id = mp.bot_id
            where m.round_id = %s and m.status = 'done'
            order by m.id, mp.placement""", (round_id,)).fetchall()
    if not seats:
        raise NotReady(f"round {round_id} has no finished matches")

    orders, names, played = defaultdict(list), {}, defaultdict(int)
    for match_id, bot_id, name, _placement in seats:
        orders[match_id].append(str(bot_id))
        names[str(bot_id)] = name
        played[str(bot_id)] += 1
    ranked = final_ranking(list(orders.values()))
    return [{"rank": i + 1, "bot_id": b, "name": names[b], "strength": s, "matches": played[b]}
            for i, (b, s) in enumerate(ranked)]


def record(conn, round_id, standings):
    conn.execute("select internal.record_final_standings(%s, %s)", (round_id, Jsonb(standings)))


def main(argv=None):
    p = argparse.ArgumentParser(prog="papersseum-final")
    p.add_argument("--round", type=int, required=True)
    p.add_argument("--write", action="store_true", help="record the standings (needs the database function)")
    p.add_argument("--allow-ladder", action="store_true")
    args = p.parse_args(argv)
    conn = db.connect()
    try:
        standings = standings_for_round(conn, args.round, args.allow_ladder)
    except NotReady as e:
        print(f"not ready: {e}", file=sys.stderr)
        return 2
    print(f"{'rank':>4}  {'bot':<32} {'strength':>9} {'matches':>7}")
    for s in standings:
        print(f"{s['rank']:>4}  {s['name']:<32} {s['strength']:>9.3f} {s['matches']:>7}")
    if args.write:
        record(conn, args.round, standings)
        print(f"recorded {len(standings)} standings for round {args.round}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

House bots in a final round are ranked too; the results page filters `is_house` when it renders. Say that in the command's help if organisers want them hidden from the printout.

- [ ] **Step 4: Run tests**

Run: `cd worker && uv run pytest tests -q`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add worker/src/papersseum_worker/final.py worker/pyproject.toml worker/tests/test_final.py
git commit -m "Add the final standings command using batch Plackett-Luce"
```

---

### Task W1: Pages for the backend features

Runs after plan 08 Phase B, using its tokens, ui primitives, shell, `LoadBoundary`, `CellLoader` and motion rules. Visual details follow plan 08's Direction section; each page below lists its data, states and the one motion moment it gets. Every page is a server component that reads through the functions above and passes plain props to client islands.

**Files:**
- Create: `web/app/status/page.tsx`, `web/components/shell/paused-banner.tsx` (if plan 08 Task 6 didn't already create it, wire it to `/api/status`), `web/app/me/versions/page.tsx`, `web/app/me/inbox/page.tsx`, `web/app/me/settings/page.tsx`, `web/app/admin/page.tsx`, `web/app/admin/admin-table.tsx`, `web/app/privacy/page.tsx`, `web/app/terms/page.tsx`
- Modify: `web/app/matches/[id]/page.tsx` (seat status column, failed reason), `web/components/site-footer.tsx` (privacy, terms, status links), nav (add "Status" to the footer, not the main nav)
- Test: `web/tests/e2e/backend-pages.spec.ts` (Playwright)

**States per page** (built or skipped is reported row by row at the end of the task):

| Page | Data | Empty | Loading | Error | Unavailable (RPC or table not deployed) | Motion |
|---|---|---|---|---|---|---|
| `/status` | `loadArenaStatus()`, `seasonPhase()` | No rounds yet: "The first round starts at HH:MM" | `CellLoader` | "Couldn't read the arena status" plus retry | n/a | Worker dot pulses only while `running`; countdown digits tick with a 140 ms roll |
| Paused banner | `GET /api/status` every 30 s | hidden | hidden | hidden (never cry wolf on a failed poll) | n/a | Slides down 240 ms; reduced motion: appears |
| `/me/versions` | `getSubmissionHistory`, `versionScorecards`, `milestones` | "Upload a bot to start a scorecard" | skeleton rows | named error | "Make active" disabled with `UNAVAILABLE_MESSAGE` as its tooltip | Scorecard bars draw in with a 40 ms stagger |
| `/me/inbox` | `getNotifications` | "Nothing yet. Verdicts and your first match show up here." | skeleton | named error | "The inbox isn't switched on yet" | New item enters with a 240 ms fade and lift |
| `/me/settings` | bot name, email opt-in | n/a | n/a | inline form errors from `ActionState` | rename and opt-in disabled with the message | Press scale 0.96 only |
| `/admin` | `requireAdmin`, `listBotsForAdmin`, `listFailedJobs`, `loadArenaStatus` | "No failed jobs" | skeleton | named error | requeue disabled with the message | None. Admin is a working tool. |
| `/privacy`, `/terms` | static | n/a | n/a | n/a | n/a | None |
| Match page | existing `getMatch` | n/a | existing | `matches.error` shown verbatim under "This match couldn't be played" | seat status falls back to the `crashed` boolean | Seat status chip fades in with the row |

Non-admins visiting `/admin` get `notFound()`, not a "forbidden" page, so the route isn't advertised.

Edges to cover: a bot with 0, 1 and 200 versions; a 32-character bot name in every table; a notification with a missing payload field; a failed match whose error is 2000 characters (clamp to 6 lines with a "Show all" disclosure); status when the worker has never been seen; `/me/*` signed out (redirect to `/sign-in?next=...` using the existing `redirect.ts`).

`/privacy` and `/terms` text: draft plain-language pages covering what Papersseum stores (Google account email and name, uploaded code, match results), who can see what (bot names and results are public, code is private to organisers and the worker), retention (until the season's data is deleted by organisers), contact (the organisers' address). Mark the organiser name, contact address and governing jurisdiction as `{{organiser}}`, `{{contact}}`, `{{jurisdiction}}` in one constants file `web/lib/legal.ts` and list them in the PR description as needing organiser input. Run the text through `unslop` before committing.

- [ ] **Step 1:** Write `web/tests/e2e/backend-pages.spec.ts` covering: `/status` renders a worker state word and a next-round time; `/admin` returns 404 when signed out; `/me/versions` redirects to sign-in when signed out; `/privacy` and `/terms` return 200 and contain a heading; the match page for a failed match fixture shows its error text. Run it; it fails.
- [ ] **Step 2:** Build the pages in the order of the table, one commit per page, each with its states.
- [ ] **Step 3:** Run `npx playwright test tests/e2e/backend-pages.spec.ts`, then load each page in both themes and with reduced motion on (Playwright `emulateMedia`), read the console and network log, take one cropped screenshot per page per theme, and report status codes seen.
- [ ] **Step 4:** Walk the states table row by row in the PR description: built, or skipped and why.
- [ ] **Step 5:** Commit.

---

### Task W2: Match report in the browser (needs PR #18)

**Files:**
- Modify: PR #18's `web/scripts/build_engine.py` (include `papersseum/report.py` in the wheel), its `web/lib/engine-protocol.ts` (add a `report` request) and its worker script (call `match_report`)
- Create: `web/components/arena/match-report.tsx`
- Test: extend PR #18's `tests/test_web_engine.py` to call `match_report` through the same path the browser uses

**Interfaces:**
- Consumes: `match_report` (P1); PR #18's engine client.
- Produces: `requestReport(seed: number, actionLog: number[][]): Promise<MatchReport>` where `MatchReport` mirrors P1's dict in camelCase; `<MatchReport report seats />` renders per-seat kills, deaths, peak coverage and a 60-point sparkline (SVG polyline, drawn on with GSAP DrawSVG per plan 08).

- [ ] **Step 1:** Check PR #18's state with `gh pr view 18 --repo dhairya-pandya/papersseum --json state,mergeable`. If it isn't merged, stop this task and report it as blocked; the CLI report (P1) already covers the need.
- [ ] **Step 2:** Add the `report` message to the protocol and a failing test in `test_web_engine.py` asserting the browser path returns the same `final_coverage` as `replay_match`.
- [ ] **Step 3:** Implement, rebuild the wheel with `python web/scripts/build_engine.py`, run the test.
- [ ] **Step 4:** Render the panel below the viewer on `/matches/[id]`. States: computing ("Working out kills and coverage", `CellLoader`), error ("Couldn't analyse this replay" with the error), done.
- [ ] **Step 5:** Load a real match page, check console and network, screenshot both themes, commit.

---

### Task V: Verify and ship

- [ ] **Step 1:** Run everything: `cd web && npm run lint && npm run typecheck && npm test && npm run build`; `pytest -q` at the root; `cd worker && uv run pytest tests -q`. Report counts.
- [ ] **Step 2:** Grep the diff for disallowed patterns and report what's found: `git diff origin/main --stat`, then `git diff origin/main | grep -nE "as any|@ts-ignore|@ts-expect-error|eslint-disable|catch \{\s*\}"`, then `git diff origin/main | grep -nP "\x{2014}|\x{2013}"` for em and en dashes. Expected: only the one documented cast in `rpc.ts`, and no dashes.
- [ ] **Step 3:** Confirm no file under `supabase/` or `deploy/` changed: `git diff origin/main --name-only | grep -E "^(supabase|deploy)/"` prints nothing.
- [ ] **Step 4:** Open the four PRs in the stack (see Execution order), each description run through `unslop`, each ending with the Claude Code attribution line. Link each with `link_pull_request`. Watch CI with `gh run watch` and report the result.
- [ ] **Step 5:** Send the infra owner `10-db-asks-for-infra-owner.md` through the user, not directly.

---

## Self-review

**Spec coverage** (constraints doc section 4, every row):
- Stuck state and paused banner: B2, W1. Countdown and skipped rounds: B2, B3, W1.
- Refund cooldown for platform faults: ask A5 (database only); W1 shows the message the RPC returns.
- Crash reason per seat: P3, ask A4, W1 match page. Failed-match reason: W1 match page.
- Welcome and rename: B4, ask A6. Match report per seat: P1, W2.
- Replay viewer: PR #18 (not rebuilt here). Bot's-eye view: plan 08 match viewer.
- Version scorecards: B6, W1. Make active: B4, ask A7. `validate --strict` and `replay --at`: P2.
- Season dates and freeze: B3, ask A8, B5 manual freeze. Final round: P5, ask A11, W1.
- Organiser panel: B5, W1. Notifications: B7, P4, ask A10, W1. Milestones: B6, W1.
- Weights upload: already done in the library on origin/main (`papersseum pack` embeds weights in the `.py`); nothing to build.
- Live updates: kept to `/me` per the constraints doc; public pages poll `/api/status`.
- Status page: B2, W1. Privacy and terms: W1.
- Bot appearance save: B4, ask A1.

**Placeholder scan:** every logic unit has its test and code written out. Steps that depend on names in files the plan hasn't quoted (fixture names in `test_main.py`, the ASCII renderer's exact name, house bot names) say exactly where to look and what to match. The `{{organiser}}` tokens in W1 are content the organisers must supply, collected in one file and listed in the PR.

**Type consistency:** `Result`, `Fail`, `Reason`, `ActionState`, `ArenaStatus`, `StatusInput`, `SeasonDates`, `SeatRow`, `Scorecard`, `Milestone`, `Notification` are defined once and imported by name. RPC names match the asks file exactly: `rename_bot`, `resolve_bot_name`, `set_active_submission`, `set_bot_appearance`, `set_email_opt_in`, `mark_notifications_read`, `my_notifications`, `admin_requeue_job`, `internal.notify_validation`, `internal.notify_match`, `internal.record_final_standings`.

## What would change this plan

- **The infra owner prefers our server to write tables directly** for user actions. Only the bodies of the B4 actions change; their inputs, outputs and tests stay.
- **PR #18 is dropped.** W2 moves to the worker as a `report` job kind (ask a new enum value), storing about 5 KB per match.
- **More than about 60 players.** Notifications and reports don't change; the infra owner adds a worker VM (constraints doc section 7).
