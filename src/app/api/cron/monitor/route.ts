import { NextResponse } from "next/server";
import type { Framework } from "@/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLAN_LIMITS, accountPlan } from "@/lib/pricing";
import { config } from "@/lib/config";
import { isMissingTable } from "@/lib/monitor/data";
import { processMonitor, type MonitorRow } from "@/lib/monitor/process";

/**
 * Scheduled monitoring. Vercel Cron calls this with
 * `Authorization: Bearer $CRON_SECRET` (vercel.json schedules it daily, the
 * most a Hobby project allows). Each run takes the monitors whose
 * next_check_at has passed, oldest first, three at a time, and stops before
 * the function's time limit; whatever is left waits for the next run.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const BUDGET_MS = 230_000;
const PARALLEL = 3;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Scheduled checks are off: CRON_SECRET is not set." }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "Scheduled checks are off: SUPABASE_SECRET_KEY is not set." }, { status: 503 });

  const started = Date.now();
  // The run's record, for the operator's console. Best effort: a missing
  // table (migration 0010) never stops the checks.
  const { data: run } = await db.from("job_runs").insert({ job: "monitor" }).select("id").maybeSingle();
  const finish = async (ok: boolean, detail: Record<string, unknown>) => {
    if (run) await db.from("job_runs").update({ finished_at: new Date().toISOString(), ok, detail }).eq("id", run.id);
  };
  const { data: due, error } = await db
    .from("monitors")
    .select("repo_id, user_id, enabled, frequency, alert_email, webhook_url, min_level, last_check_at, last_level, last_snapshot")
    .eq("enabled", true)
    .lte("next_check_at", new Date().toISOString())
    .order("next_check_at", { ascending: true })
    .limit(60);
  if (error) {
    console.error("[cron/monitor]", error.message);
    await finish(false, { error: "Could not read monitors." });
    return NextResponse.json({ error: "Could not read monitors." }, { status: 500 });
  }

  let skipped = 0;
  const queue = [...((due ?? []) as MonitorRow[])];
  const results: { repo: string; ok: boolean; level: string; alerted: boolean }[] = [];

  // The plan's site limit, enforced here too: monitors can be created through
  // the API without the app's checks, and a downgrade leaves extra ones on.
  // The oldest monitors within the limit keep running.
  const allowed = new Map<string, Promise<Set<string> | null>>();
  const withinLimit = (userId: string, sites: number) => {
    if (!allowed.has(userId)) {
      allowed.set(
        userId,
        Promise.resolve(
          db
            .from("monitors")
            .select("repo_id")
            .eq("user_id", userId)
            .eq("enabled", true)
            .order("created_at", { ascending: true })
            .limit(sites),
        ).then(({ data, error: e }) => (e ? null : new Set((data ?? []).map((r) => r.repo_id as string)))),
      );
    }
    return allowed.get(userId)!;
  };

  const worker = async () => {
    while (queue.length && Date.now() - started < BUDGET_MS) {
      const m = queue.shift()!;
      const [repoRead, profileRead, overrideRead] = await Promise.all([
        db.from("repositories").select("name, full_name, production_url, framework").eq("id", m.repo_id).maybeSingle(),
        db.from("profiles").select("plan, email").eq("id", m.user_id).maybeSingle(),
        // Fails alone before migration 0010: no grant, no suspension.
        db.from("account_overrides").select("comp_plan, comp_until, suspended_at").eq("user_id", m.user_id).maybeSingle(),
      ]);
      // A read that failed is not an empty answer: acting on it would pause a
      // paying customer's site. Leave the row due, the next run takes it.
      const readError = repoRead.error ?? profileRead.error ?? (isMissingTable(overrideRead.error) ? null : overrideRead.error);
      if (readError) {
        console.error("[cron/monitor] read:", m.repo_id, readError.message);
        skipped++;
        continue;
      }
      const repo = repoRead.data;
      const profile = profileRead.data;
      const override = overrideRead.data;
      if (override?.suspended_at) {
        // Suspended by the operator: nothing is crawled. Pushed back a day so
        // the row doesn't take a place in every run; it resumes on its own.
        await db.from("monitors").update({ next_check_at: new Date(Date.now() + 24 * 3600_000).toISOString() }).eq("repo_id", m.repo_id);
        continue;
      }
      if (!repo || !/^https?:\/\//i.test(repo.production_url ?? "")) {
        await db.from("monitors").update({ enabled: false }).eq("repo_id", m.repo_id);
        continue;
      }
      const plan = accountPlan(profile?.plan, override);
      const sites = PLAN_LIMITS[plan].sites;
      const within = await withinLimit(m.user_id, sites);
      if (!within) {
        skipped++;
        continue;
      }
      if (!within.has(m.repo_id)) {
        await db
          .from("monitors")
          .update({ enabled: false, last_summary: `Paused: your plan monitors up to ${sites} site${sites > 1 ? "s" : ""}.` })
          .eq("repo_id", m.repo_id);
        continue;
      }
      const res = await processMonitor(
        db,
        m,
        { name: repo.full_name || repo.name, productionUrl: repo.production_url, framework: repo.framework as Framework },
        { plan, trigger: "scheduled", appUrl: config.appUrl, ownerEmail: profile?.email ?? null },
      );
      results.push({ repo: m.repo_id, ok: res.ok, level: res.level, alerted: res.alerted });
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));

  await finish(skipped === 0, { skipped, checked: results.length, failed: results.filter((r) => !r.ok).length, alerted: results.filter((r) => r.alerted).length, remaining: queue.length });
  return NextResponse.json({ checked: results.length, remaining: queue.length, results });
}
