-- ─────────────────────────────────────────────────────────────────────
-- 0011 · GitHub App : installations et pull requests réelles.
--
--   github_installations     une installation de l'App rattachée à un compte
--                            Septune. Lecture par le propriétaire ; AUCUNE
--                            écriture par anon ni authenticated : le callback
--                            OAuth et le webhook écrivent avec la clé
--                            service-role, après avoir fait confirmer par
--                            GitHub que l'utilisateur a bien accès à
--                            l'installation (installation_id, dans l'URL de
--                            retour, est falsifiable).
--   pull_requests            + github_repo et github_pr_number : le dépôt et
--                            le numéro réels d'une PR ouverte par Septune.
--
-- Pourquoi un trigger sur pull_requests : la politique « own pull_requests »
-- (0001) laisse l'utilisateur écrire ses lignes, toutes colonnes comprises.
-- Sans garde, il pourrait y poser le dépôt et le numéro d'une PR qui n'est pas
-- la sienne : le webhook y écrirait son statut, et la limite hebdomadaire
-- compterait des PR qui n'existent pas. Ces deux colonnes (comme l'ensemble des
-- lignes « réelles ») ne s'écrivent donc que par la clé service-role.
--
-- NOT RUN YET. À lancer dans l'éditeur SQL de Supabase après 0009 (les
-- numéros 0010 et 0012 sont pris par d'autres chantiers) ; le relancer ne
-- change rien.
-- ─────────────────────────────────────────────────────────────────────

-- ── github_installations ─────────────────────────────────────────────
create table if not exists public.github_installations (
  installation_id bigint primary key,
  user_id         uuid not null references auth.users (id) on delete cascade,
  -- Login GitHub du compte ou de l'organisation où l'App est installée ; comparé,
  -- casse ignorée, au propriétaire d'un dépôt pour savoir si l'installation le couvre.
  account_login   text not null,
  account_type    text not null default 'User' check (account_type in ('User', 'Organization')),
  -- Id du compte ou de l'organisation où l'App est installée (les ids ne bougent pas, les logins si).
  account_id      bigint,
  -- Identité GitHub VÉRIFIÉE de la personne qui a rattaché l'installation (GET /user avec son
  -- jeton, au callback). Une installation d'organisation est visible de tous ses membres, et
  -- Septune agit avec le jeton de l'App : avant toute lecture ou écriture sur un dépôt, on
  -- exige que cette personne y ait write, maintain ou admin, et que l'id renvoyé par GitHub
  -- soit celui-ci (un login peut être renommé puis repris par un autre compte).
  github_user_id  bigint not null,
  github_login    text not null,
  -- Posé par le webhook installation.suspend, retiré par unsuspend.
  suspended_at    timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists github_installations_user_id_idx on public.github_installations (user_id);

alter table public.github_installations enable row level security;

drop policy if exists "read own github_installations" on public.github_installations;
create policy "read own github_installations" on public.github_installations
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Aucune politique d'écriture, et les droits de table retirés par précaution :
-- seule la clé service-role (qui contourne RLS) écrit ici.
revoke all on public.github_installations from anon, authenticated;
grant select on public.github_installations to authenticated;

-- ── pull_requests : la PR réelle ─────────────────────────────────────
alter table public.pull_requests
  -- « owner/repo » en minuscules, tel que GitHub l'écrit, pour retrouver la ligne depuis un webhook.
  add column if not exists github_repo      text,
  add column if not exists github_pr_number integer;

-- Une PR GitHub = une ligne, tous comptes confondus.
create unique index if not exists pull_requests_github_pr_uidx
  on public.pull_requests (github_repo, github_pr_number)
  where github_pr_number is not null;

create or replace function public.protect_pull_request_github()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- current_user : 'anon' / 'authenticated' pour un appel du navigateur,
  -- 'service_role' pour la clé secrète (voir 0005).
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.github_repo := null;
      new.github_pr_number := null;
    elsif new.github_repo is distinct from old.github_repo
       or new.github_pr_number is distinct from old.github_pr_number then
      raise exception 'github pull request fields are managed by Septune'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_pull_request_github on public.pull_requests;
create trigger protect_pull_request_github
  before insert or update on public.pull_requests
  for each row execute function public.protect_pull_request_github();
