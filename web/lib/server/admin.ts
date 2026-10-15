import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserId } from "@/lib/supabase/server";
import { fail, ok, type Result } from "@/lib/server/result";

export type AdminBot = {
  id: string;
  name: string;
  isHouse: boolean;
  banned: boolean;
  elo: number | null;
  games: number;
  activeVersion: number | null;
};

export type FailedJob = {
  id: number;
  kind: "validate" | "match";
  matchId: number | null;
  submissionId: string | null;
  error: string | null;
  attempts: number;
  updatedAt: string;
};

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

export async function listBotsForAdmin(): Promise<Result<AdminBot[]>> {
  const who = await requireAdmin();
  if (!who.ok) return who;
  const { data, error } = await createAdminClient()
    .from("bots")
    .select("id, name, is_house, banned, elo, games, active_version")
    .order("name", { ascending: true });
  if (error) {
    console.error("admin: bots read failed", error);
    return fail("error", "Couldn't load the bots.");
  }
  return ok(data.map((b) => ({
    id: b.id,
    name: b.name,
    isHouse: b.is_house,
    banned: b.banned,
    elo: b.elo,
    games: b.games,
    activeVersion: b.active_version,
  })));
}

export async function listFailedJobs(limit = 50): Promise<Result<FailedJob[]>> {
  const who = await requireAdmin();
  if (!who.ok) return who;
  const { data, error } = await createAdminClient()
    .from("jobs")
    .select("id, kind, match_id, submission_id, last_error, attempts, created_at, finished_at")
    .eq("status", "failed")
    .order("id", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("admin: failed jobs read failed", error);
    return fail("error", "Couldn't load the failed jobs.");
  }
  return ok(data.map((j) => ({
    id: j.id,
    kind: j.kind,
    matchId: j.match_id,
    submissionId: j.submission_id,
    error: j.last_error,
    attempts: j.attempts,
    updatedAt: j.finished_at ?? j.created_at,
  })));
}
