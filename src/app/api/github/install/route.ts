import { NextResponse } from "next/server";
import { githubAppConfigured, githubEnv } from "@/lib/github/app";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Début de la connexion GitHub : l'utilisateur connecté part installer l'App.
 * Le `state` aléatoire est posé en cookie et revient dans l'URL de retour : sans
 * lui, le callback refuse (c'est ce qui empêche de faire valider à un autre
 * navigateur un retour fabriqué).
 */
export async function GET(request: Request) {
  const env = githubEnv();
  if (!githubAppConfigured() || !env || !isSupabaseConfigured) {
    return NextResponse.json({ error: "GitHub isn't set up on this server." }, { status: 404 });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login", request.url), { status: 303 });

  const state = crypto.randomUUID();
  const res = NextResponse.redirect(`https://github.com/apps/${env.slug}/installations/new?state=${state}`, { status: 303 });
  res.cookies.set("gh_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/github", maxAge: 600 });
  return res;
}
