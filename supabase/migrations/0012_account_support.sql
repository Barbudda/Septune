-- ─────────────────────────────────────────────────────────────────────
-- 0012 · Espace client complet : support, sites regroupés par client,
-- e-mail du profil resynchronisé après un changement d'adresse.
--
--   support_tickets   une demande d'assistance (sujet, catégorie, statut)
--   support_messages  le fil : author = 'user' (le client) ou 'staff'
--   repositories.client_name   regroupement des sites par client (80 car. max)
--   profiles.email    recopié depuis auth.users quand l'adresse change
--
-- Droits côté client (RLS) : un utilisateur lit ses tickets, en crée par
-- create_support_ticket(), ajoute un message 'user' à SES tickets encore
-- ouverts. Il ne peut ni écrire en 'staff', ni changer le statut : le statut
-- suit les messages par trigger (réponse du staff -> 'answered', réponse du
-- client -> 'open'), et fermer un ticket passe par le client service-role.
-- Anti-rafale dans la base, pas en mémoire : 5 tickets et 20 messages par
-- heure et par utilisateur ; une insertion directe par PostgREST est
-- bornée de la même façon.
--
-- Suppression de compte : toutes les tables du projet portent
-- « references auth.users (id) on delete cascade » (directement ou par
-- repositories), sauf billing_events (aucun utilisateur) et preorders
-- (clé = e-mail, effacée à part par l'action de suppression).
--
-- NOT RUN YET. À lancer dans l'éditeur SQL de Supabase après 0009 (0010 et
-- 0011 sont à d'autres) ; le relancer ne change rien.
-- ─────────────────────────────────────────────────────────────────────

-- ── Sites regroupés par client ────────────────────────────────────────
-- La contrainte est posée avec la colonne : si elle existe déjà, rien ne bouge.
alter table public.repositories
  add column if not exists client_name text
    constraint repositories_client_name_len check (client_name is null or char_length(client_name) <= 80);

-- ── Support ───────────────────────────────────────────────────────────
create table if not exists public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  subject     text not null check (char_length(subject) between 3 and 120),
  category    text not null default 'other'
              check (category in ('billing', 'audits', 'monitoring', 'account', 'bug', 'other')),
  status      text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index if not exists support_tickets_status_idx on public.support_tickets (status, updated_at desc);

create table if not exists public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.support_tickets (id) on delete cascade,
  -- Le propriétaire du ticket (jamais l'auteur 'staff') : sert à la RLS et à la cascade.
  user_id     uuid not null references auth.users (id) on delete cascade,
  author      text not null check (author in ('user', 'staff')),
  body        text not null check (char_length(body) between 1 and 5000),
  created_at  timestamptz not null default now()
);
create index if not exists support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index if not exists support_messages_user_idx on public.support_messages (user_id, created_at desc);

alter table public.support_tickets  enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "read own support tickets" on public.support_tickets;
create policy "read own support tickets" on public.support_tickets
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Création directe permise seulement en 'open' ; l'appli passe par create_support_ticket().
drop policy if exists "create own support tickets" on public.support_tickets;
create policy "create own support tickets" on public.support_tickets
  for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'open');

drop policy if exists "read own support messages" on public.support_messages;
create policy "read own support messages" on public.support_messages
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Un message 'user', sur un de SES tickets, tant qu'il n'est pas fermé.
drop policy if exists "reply to own support tickets" on public.support_messages;
create policy "reply to own support tickets" on public.support_messages
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and author = 'user'
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and t.user_id = (select auth.uid())
        and t.status <> 'closed'
    )
  );

-- Aucune modification ni suppression par l'API côté client.
revoke insert, update, delete on public.support_tickets  from anon, authenticated;
revoke insert, update, delete on public.support_messages from anon, authenticated;
-- Les dates viennent de la base : choisies par le client, elles contournaient
-- l'anti-rafale et permettaient de passer devant tout le monde dans la file.
grant insert (user_id, subject, category)        on public.support_tickets  to authenticated;
grant insert (ticket_id, user_id, author, body)  on public.support_messages to authenticated;

-- Anti-rafale : seulement pour les appels de l'API côté client (le service-role passe).
create or replace function public.support_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_table_name = 'support_tickets' then
      if (select count(*) from public.support_tickets
          where user_id = new.user_id and created_at > now() - interval '1 hour') >= 5 then
        raise exception 'support_rate_limited' using errcode = 'P0001';
      end if;
    elsif new.author = 'user' then
      if (select count(*) from public.support_messages
          where user_id = new.user_id and author = 'user'
            and created_at > now() - interval '1 hour') >= 20 then
        raise exception 'support_rate_limited' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists support_tickets_rate_limit on public.support_tickets;
create trigger support_tickets_rate_limit
  before insert on public.support_tickets
  for each row execute function public.support_rate_limit();

drop trigger if exists support_messages_rate_limit on public.support_messages;
create trigger support_messages_rate_limit
  before insert on public.support_messages
  for each row execute function public.support_rate_limit();

-- Le statut suit le fil. security definer : l'utilisateur n'a pas le droit d'UPDATE.
-- Un ticket fermé reste fermé : seul le service-role le rouvre, à la main.
create or replace function public.support_touch_ticket()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.support_tickets
     set updated_at = now(),
         status = case
           when status = 'closed' then status
           when new.author = 'staff' then 'answered'
           else 'open'
         end
   where id = new.ticket_id;
  return new;
end;
$$;
revoke execute on function public.support_touch_ticket() from public, anon, authenticated;

drop trigger if exists support_messages_touch on public.support_messages;
create trigger support_messages_touch
  after insert on public.support_messages
  for each row execute function public.support_touch_ticket();

-- Un ticket et son premier message en une seule opération : jamais de ticket sans texte.
-- security invoker (défaut) : la RLS et l'anti-rafale s'appliquent à l'appelant.
create or replace function public.create_support_ticket(p_subject text, p_category text, p_body text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.support_tickets (user_id, subject, category)
  values ((select auth.uid()), p_subject, p_category)
  returning id into v_id;
  insert into public.support_messages (ticket_id, user_id, author, body)
  values (v_id, (select auth.uid()), 'user', p_body);
  return v_id;
end;
$$;
revoke execute on function public.create_support_ticket(text, text, text) from public, anon;
grant execute on function public.create_support_ticket(text, text, text) to authenticated;

-- ── profiles.email suit auth.users.email ──────────────────────────────
-- Après un changement d'adresse confirmé, l'appli lit toujours profiles.email.
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email and new.email is not null then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function public.sync_profile_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email();
