import { NextResponse } from "next/server";
import { githubAppConfigured } from "@/lib/github/app";
import { attachInstallation } from "@/lib/github/install";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Retour de GitHub après l'installation. Rien de ce qu'il y a dans l'URL n'est cru :
 *   - le `state` doit égaler le cookie posé par /api/github/install ;
 *   - l'utilisateur doit être connecté à Septune ;
 *   - GitHub doit confirmer, avec le jeton obtenu par le `code`, que CET utilisateur
 *     GitHub a accès à l'installation (voir attachInstallation).
 * Le jeton utilisateur n'est jamais stocké.
 */
export async function GET(request: Request) {
  if (!githubAppConfigured() || !isSupabaseConfigured) {
    return NextResponse.json({ error: "GitHub isn't set up on this server." }, { status: 404 });
  }
  const url = new URL(request.url);
  const done = (status: string) => {
    const res = NextResponse.redirect(new URL(`/settings?github=${status}`, request.url), { status: 303 });
    res.cookies.delete({ name: "gh_state", path: "/api/github" });
    return res;
  };
  const cookie = request.headers.get("cookie")?.match(/(?:^|;\s*)gh_state=([^;]+)/)?.[1];
  const code = url.searchParams.get("code");
  const rawId = url.searchParams.get("installation_id") ?? "";
  if (url.searchParams.get("error") || !code || !cookie || cookie !== url.searchParams.get("state")) return done("denied");
  // Un entier positif sûr : la valeur finit dans une comparaison avec la liste de GitHub.
  if (!/^[0-9]{1,15}$/.test(rawId)) return done("denied");

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const admin = createAdminClient();
  if (!data.user || !admin) return done("error");
  return done(await attachInstallation({ code, installationId: Number(rawId), userId: data.user.id, db: admin }));
}
