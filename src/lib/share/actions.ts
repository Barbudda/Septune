"use server";

import { revalidatePath } from "next/cache";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { newShareToken } from "./token";
import { shareUrl } from "./data";

type Result = { ok: boolean; url?: string; error?: string };

async function session() {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

const MIGRATION_HINT = "Couldn't update the share link. Has the 0009 migration been run?";

// Les ids d'audit sont des chaînes courtes ([a-z0-9_-]) : tout le reste est refusé avant la base.
const isAuditId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(v);

// Plafond de liens créés par compte et par heure : créer puis couper en boucle
// remplirait la table sans rien apporter.
const MAX_SHARES_PER_HOUR = 20;

/** Crée le lien public de cet audit, ou renvoie celui qui est déjà actif. */
export async function createReportShare(auditId: string): Promise<Result> {
  if (!isAuditId(auditId)) return { ok: false, error: "Audit not found." };
  const s = await session();
  if (!s) return { ok: false, error: "Sign in first." };
  // L'insertion se fait en service-role (la RLS de 0009 l'interdit au client) :
  // la vérification de propriété ci-dessous est donc la seule barrière, et elle passe par RLS.
  const admin = createAdminClient();
  if (!admin) return { ok: false, error: "Share links need SUPABASE_SECRET_KEY on the server." };

  // La lecture passe par RLS : un audit qui n'est pas à l'utilisateur est introuvable.
  const { data: audit } = await s.supabase.from("audits").select("id").eq("id", auditId).maybeSingle();
  if (!audit) return { ok: false, error: "Audit not found." };

  const active = () =>
    s.supabase.from("report_shares").select("token").eq("audit_id", auditId).is("revoked_at", null).maybeSingle();

  const existing = await active();
  if (existing.data) return { ok: true, url: shareUrl(existing.data.token) };

  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin
    .from("report_shares")
    .select("id", { count: "exact", head: true })
    .eq("user_id", s.user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_SHARES_PER_HOUR) {
    return { ok: false, error: "Too many share links this hour. Try again later." };
  }

  const token = newShareToken();
  const { error } = await admin
    .from("report_shares")
    .insert({ token, user_id: s.user.id, audit_id: auditId });
  if (error) {
    // Deux clics simultanés : l'index unique a refusé le second, le premier lien fait foi.
    const raced = await active();
    if (raced.data) return { ok: true, url: shareUrl(raced.data.token) };
    console.error("[createReportShare]", error.message);
    return { ok: false, error: MIGRATION_HINT };
  }
  revalidatePath(`/audits/${auditId}`);
  return { ok: true, url: shareUrl(token) };
}

/** Coupe le lien actif : la page publique répond 404 aussitôt. */
export async function revokeReportShare(auditId: string): Promise<Result> {
  if (!isAuditId(auditId)) return { ok: false, error: "Audit not found." };
  const s = await session();
  if (!s) return { ok: false, error: "Sign in first." };

  const { error } = await s.supabase
    .from("report_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("audit_id", auditId)
    .eq("user_id", s.user.id)
    .is("revoked_at", null);
  if (error) {
    console.error("[revokeReportShare]", error.message);
    return { ok: false, error: MIGRATION_HINT };
  }
  revalidatePath(`/audits/${auditId}`);
  return { ok: true };
}
