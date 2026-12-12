-- Operator console (/admin): plan grants, suspensions, the operator's log and
-- the record of scheduled runs. Safe to run more than once.
--
-- Everything here is written with the service-role key, after the console's
-- own checks (src/lib/admin/guard.ts). Signed-in users can read two facts
-- about their own account (a granted plan, a suspension) and nothing else.

-- ── What the operator decided about an account ─────────────────────────
-- Kept apart from profiles on purpose: the Stripe webhook rewrites
-- profiles.plan on every event, and a granted plan must survive that.
create table if not exists public.account_overrides (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  comp_plan     text check (comp_plan in ('pro', 'studio')),
  comp_until    timestamptz,
  suspended_at  timestamptz,
  note          text check (char_length(note) <= 2000),
  updated_at    timestamptz not null default now()
);
alter table public.account_overrides enable row level security;

drop policy if exists "read own override" on public.account_overrides;
create policy "read own override" on public.account_overrides
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- The note is for the operator: column grants keep it out of the user's reach.
revoke all on public.account_overrides from anon, authenticated;
grant select (user_id, comp_plan, comp_until, suspended_at) on public.account_overrides to authenticated;

-- ── The operator's log ─────────────────────────────────────────────────
-- Sign-in attempts and every action taken from the console. Append-only:
-- the trigger refuses changes even to the service role.
create table if not exists public.admin_events (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  actor_id     uuid not null,
  actor_email  text not null,
  ip           text,
  action       text not null,
  target       text,
  detail       jsonb not null default '{}'
);
create index if not exists admin_events_created_idx on public.admin_events (created_at desc);
create index if not exists admin_events_actor_idx   on public.admin_events (actor_id, action, created_at desc);
create index if not exists admin_events_target_idx  on public.admin_events (target, created_at desc);
-- A one-time code opens the console once, even for two requests at the same instant.
create unique index if not exists admin_events_totp_once_idx
  on public.admin_events (actor_id, (detail ->> 'totp_step')) where action = 'login.ok';

alter table public.admin_events enable row level security;
revoke all on public.admin_events from anon, authenticated;

create or replace function public.admin_events_append_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'admin_events is append-only' using errcode = '42501';
end;
$$;
drop trigger if exists admin_events_append_only on public.admin_events;
create trigger admin_events_append_only
  before update or delete on public.admin_events
  for each row execute function public.admin_events_append_only();
drop trigger if exists admin_events_no_truncate on public.admin_events;
create trigger admin_events_no_truncate
  before truncate on public.admin_events
  for each statement execute function public.admin_events_append_only();

-- ── Scheduled runs ─────────────────────────────────────────────────────
-- One row per run of /api/cron/monitor, so a cron that stopped is visible.
create table if not exists public.job_runs (
  id           bigint generated always as identity primary key,
  job          text not null,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  ok           boolean,
  detail       jsonb not null default '{}'
);
create index if not exists job_runs_job_idx on public.job_runs (job, started_at desc);
alter table public.job_runs enable row level security;
revoke all on public.job_runs from anon, authenticated;

-- ── Reads for the console ──────────────────────────────────────────────
-- security definer because they join auth.users, which PostgREST doesn't
-- expose. Executable by the service role only.
create or replace function public.admin_list_users(
  p_search text default null,
  p_filter text default 'all',
  p_limit  int  default 50,
  p_offset int  default 0
)
returns table (
  id uuid, email text, name text, created_at timestamptz, last_sign_in_at timestamptz,
  confirmed boolean, plan text, subscription_status text, comp_plan text, comp_until timestamptz,
  suspended_at timestamptz, sites bigint, monitors bigint, total bigint
)
language sql stable security definer
set search_path = ''
as $$
  select
    u.id, u.email::text, p.name, u.created_at, u.last_sign_in_at,
    u.email_confirmed_at is not null,
    coalesce(p.plan, 'free'), p.subscription_status, o.comp_plan, o.comp_until, o.suspended_at,
    (select count(*) from public.repositories r where r.user_id = u.id),
    (select count(*) from public.monitors m where m.user_id = u.id and m.enabled),
    count(*) over ()
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.account_overrides o on o.user_id = u.id
  where (
      p_search is null or p_search = ''
      -- strpos, not like: an underscore or % typed in the search is literal.
      or strpos(lower(u.email), lower(p_search)) > 0
      or strpos(lower(coalesce(p.name, '')), lower(p_search)) > 0
      or u.id::text = p_search
      or p.stripe_customer_id = p_search
    )
    and case p_filter
      when 'paying'    then p.subscription_status in ('active', 'trialing', 'past_due')
      when 'past_due'  then p.subscription_status = 'past_due'
      when 'granted'   then o.comp_plan is not null and (o.comp_until is null or o.comp_until > now())
      when 'suspended' then o.suspended_at is not null
      else true
    end
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;

create or replace function public.admin_overview()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'users',            (select count(*) from auth.users),
    'users_7d',         (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d',        (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'active_30d',       (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'paying_pro',       (select count(*) from public.profiles where plan = 'pro' and subscription_status in ('active', 'past_due')),
    'paying_studio',    (select count(*) from public.profiles where plan = 'studio' and subscription_status in ('active', 'past_due')),
    'past_due',         (select count(*) from public.profiles where subscription_status = 'past_due'),
    'cancelling',       (select count(*) from public.profiles where cancel_at > now()),
    'granted',          (select count(*) from public.account_overrides where comp_plan is not null and (comp_until is null or comp_until > now())),
    'suspended',        (select count(*) from public.account_overrides where suspended_at is not null),
    'sites',            (select count(*) from public.repositories),
    'audits_7d',        (select count(*) from public.audits where created_at > now() - interval '7 days'),
    'monitors',         (select count(*) from public.monitors where enabled),
    'monitors_late',    (select count(*) from public.monitors where enabled and next_check_at < now() - interval '26 hours'),
    'checks_24h',       (select count(*) from public.monitor_checks where created_at > now() - interval '24 hours'),
    'checks_failed_24h',(select count(*) from public.monitor_checks where created_at > now() - interval '24 hours' and status = 'error'),
    'alerts_7d',        (select count(*) from public.monitor_checks where created_at > now() - interval '7 days' and alerted),
    'preorders_waiting',(select count(*) from public.preorders where notified_at is null),
    'signups_by_day',   (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'count', coalesce(c.n, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') as d(day)
      left join (select date_trunc('day', created_at) as day, count(*) as n from auth.users group by 1) c on c.day = d.day
    )
  );
$$;

revoke execute on function public.admin_list_users(text, text, int, int) from public, anon, authenticated;
revoke execute on function public.admin_overview() from public, anon, authenticated;
revoke execute on function public.admin_events_append_only() from public, anon, authenticated;
grant execute on function public.admin_list_users(text, text, int, int) to service_role;
grant execute on function public.admin_overview() to service_role;
