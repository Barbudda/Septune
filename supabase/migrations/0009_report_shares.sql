-- ─────────────────────────────────────────────────────────────────────
-- 0009 · Liens publics en lecture seule vers un rapport d'audit.
--
--   report_shares  un jeton aléatoire (43 caractères, 256 bits) par lien.
--                  Un seul lien actif par audit ; le révoquer pose revoked_at
--                  (la ligne reste, pour l'historique).
--
-- Le jeton est stocké en clair, volontairement : l'auteur doit pouvoir
-- recopier son lien quand il revient sur la page de l'audit, ce qu'un
-- condensat ne permettrait pas. Le jeton ne donne accès qu'à un rapport en
-- lecture seule, et RLS le réserve à son propriétaire.
--
-- Aucune politique « anon » : un visiteur n'interroge jamais cette table.
-- La page publique /r/[jeton] lit avec la clé service-role, après avoir
-- validé le format du jeton, et ne renvoie que des champs choisis un à un.
--
-- NOT RUN YET. À lancer dans l'éditeur SQL de Supabase après 0008 ; le
-- relancer ne change rien.
-- ─────────────────────────────────────────────────────────────────────

create table if not exists public.report_shares (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique,
  user_id     uuid not null references auth.users (id) on delete cascade,
  audit_id    text not null references public.audits (id) on delete cascade,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);

-- Un seul lien actif par audit ; les liens révoqués ne comptent pas.
create unique index if not exists report_shares_one_active_idx
  on public.report_shares (audit_id) where revoked_at is null;
create index if not exists report_shares_user_id_idx on public.report_shares (user_id);

alter table public.report_shares enable row level security;

-- Revue sécurité du 2026-12-10 : une politique « for all » laissait un compte
-- connecté insérer, par l'API PostgREST, un partage sur l'audit d'un autre
-- compte (seul user_id était vérifié), puis le lire par /r/<jeton>.
-- Désormais : le propriétaire lit ses partages et ne peut modifier que
-- revoked_at ; l'insertion passe par le client service-role, côté serveur,
-- après vérification de propriété (src/lib/share/actions.ts).
drop policy if exists "own report_shares" on public.report_shares;
drop policy if exists "read own report_shares" on public.report_shares;
create policy "read own report_shares" on public.report_shares
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "revoke own report_shares" on public.report_shares;
create policy "revoke own report_shares" on public.report_shares
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.audits a
      where a.id = audit_id and a.user_id = (select auth.uid())
    )
  );

revoke insert, update, delete on public.report_shares from anon, authenticated;
grant update (revoked_at) on public.report_shares to authenticated;
