// Module serveur uniquement : il importe le client service-role (jamais côté client).
import { cache } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { config } from "@/lib/config";
import type { CategoryScore, Severity } from "@/types";
import { isShareToken } from "./token";

export function shareUrl(token: string): string {
  return `${config.appUrl}/r/${token}`;
}

/** Le lien actif de l'utilisateur pour cet audit (lecture sous RLS), ou null. */
export async function getActiveShare(
  auditId: string,
): Promise<{ url: string; createdAt: string } | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("report_shares")
    .select("token, created_at")
    .eq("audit_id", auditId)
    .is("revoked_at", null)
    .maybeSingle();
  return data ? { url: shareUrl(data.token), createdAt: data.created_at } : null;
}

/** Ce que voit un visiteur : rien d'autre ne sort de la base. */
export interface SharedReport {
  siteName: string;
  siteUrl: string;
  auditedAt: string;
  score: number;
  categories: CategoryScore[];
  issues: {
    title: string;
    severity: Severity;
    category: string;
    page: string | null;
    description: string;
  }[];
}

const DESCRIPTION_MAX = 280;

function shorten(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > DESCRIPTION_MAX ? `${t.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…` : t;
}

/**
 * Rapport derrière un jeton. Le jeton est rejeté avant la base s'il est mal
 * formé ; ensuite le client service-role lit le lien non révoqué, l'audit, le
 * site et les problèmes. Aucun id interne ni nom de dépôt GitHub dans le retour.
 */
/** Mémoïsé par requête : generateMetadata et la page le lisent tous les deux. */
export const getSharedReport = cache(async (token: string): Promise<SharedReport | null> => {
  if (!isShareToken(token)) return null;
  const admin = createAdminClient();
  if (!admin) return null;

  const { data: share } = await admin
    .from("report_shares")
    .select("audit_id, user_id")
    .eq("token", token)
    .is("revoked_at", null)
    .maybeSingle();
  if (!share) return null;

  const { data: audit } = await admin
    .from("audits")
    .select("user_id, repo_id, score, categories, created_at")
    .eq("id", share.audit_id)
    .maybeSingle();
  // Défense en profondeur : un partage ne sert que l'audit de son propre auteur,
  // même si une ligne incohérente arrivait en base malgré les droits de 0009.
  if (!audit || audit.user_id !== share.user_id) return null;

  const [{ data: repo }, { data: issues }] = await Promise.all([
    admin.from("repositories").select("production_url").eq("id", audit.repo_id).maybeSingle(),
    admin
      .from("issues")
      .select("title, description, category, impact, affected_urls")
      .eq("audit_id", share.audit_id)
      // Ce qui reste à corriger : un problème réglé ou écarté par l'auteur n'a pas sa place dans un rapport client.
      .in("status", ["open", "pr_open"])
      .order("confidence", { ascending: false }),
  ]);
  if (!repo) return null;

  return {
    // Jamais repositories.name : c'est le nom du dépôt GitHub, parfois privé.
    siteName: hostOf(repo.production_url),
    siteUrl: repo.production_url,
    auditedAt: audit.created_at,
    score: audit.score,
    categories: audit.categories ?? [],
    issues: (issues ?? []).map((i) => ({
      title: i.title,
      severity: i.impact as Severity,
      category: i.category,
      page: (i.affected_urls as { url: string }[] | null)?.[0]?.url ?? null,
      description: shorten(i.description ?? ""),
    })),
  };
});

/** Nom affiché du site : l'hôte de l'URL de production, sinon un libellé neutre. */
function hostOf(url: string | null | undefined): string {
  try {
    return new URL(url ?? "").hostname || "your site";
  } catch {
    return "your site";
  }
}
