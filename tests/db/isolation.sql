-- Cloisonnement entre clients, vérifié contre la base locale (npm run test:db).
-- Tout se passe dans une transaction annulée : rien ne reste.
-- Chaque ligne essaie ce qu'un client malveillant ferait avec son propre jeton.
begin;
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'a@iso.test', '{}', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'b@iso.test', '{}', 'authenticated', 'authenticated');
insert into public.repositories (id, user_id, owner, name, full_name, production_url, framework) values
  ('iso-a', '00000000-0000-4000-8000-00000000000a', '', 'a', 'a', 'https://a.test', 'nextjs'),
  ('iso-b', '00000000-0000-4000-8000-00000000000b', '', 'b', 'b', 'https://b.test', 'nextjs');
insert into public.support_tickets (id, user_id, subject) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b', 'privé');
insert into public.account_overrides (user_id, note) values ('00000000-0000-4000-8000-00000000000a', 'note interne');

create function pg_temp.refused(label text, stmt text) returns void language plpgsql as $$
declare n int;
begin
  begin
    execute stmt;
    get diagnostics n = row_count;
  exception when others then
    if sqlstate in ('42501', 'P0001') then raise notice 'ok   %', label; return; end if;
    raise exception 'ECHEC % : erreur inattendue % %', label, sqlstate, sqlerrm;
  end;
  if n = 0 then raise notice 'ok   %', label; return; end if;
  raise exception 'ECHEC % : accepté', label;
end $$;
create function pg_temp.allowed(label text, stmt text) returns void language plpgsql as $$
begin execute stmt; raise notice 'ok   %', label; end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';

select pg_temp.allowed('moniteur sur son site', $$insert into public.monitors (repo_id, user_id) values ('iso-a', auth.uid())$$);
select pg_temp.refused('moniteur sur le site d''un autre', $$insert into public.monitors (repo_id, user_id) values ('iso-b', auth.uid())$$);
select pg_temp.refused('moniteur déplacé vers le site d''un autre', $$update public.monitors set repo_id = 'iso-b' where repo_id = 'iso-a'$$);
select pg_temp.refused('suppression de son moniteur', $$delete from public.monitors where repo_id = 'iso-a'$$);
select pg_temp.refused('offre payante', $$update public.profiles set plan = 'studio' where id = auth.uid()$$);
select pg_temp.refused('adresse usurpée', $$update public.profiles set email = 'x@x.test' where id = auth.uid()$$);
select pg_temp.refused('suppression du profil', $$delete from public.profiles where id = auth.uid()$$);
select pg_temp.allowed('son nom', $$update public.profiles set name = 'A' where id = auth.uid()$$);
select pg_temp.refused('ticket antidaté', $$insert into public.support_tickets (user_id, subject, created_at) values (auth.uid(), 'x', now() - interval '1 day')$$);
select pg_temp.refused('ticket placé en tête', $$insert into public.support_tickets (user_id, subject, updated_at) values (auth.uid(), 'x', '2099-01-01')$$);
select pg_temp.allowed('ticket normal', $$select public.create_support_ticket('objet', 'other', 'message')$$);
select pg_temp.refused('message sur le ticket d''un autre', $$insert into public.support_messages (ticket_id, user_id, author, body) values ('00000000-0000-4000-8000-0000000000b1', auth.uid(), 'user', 'x')$$);
select pg_temp.refused('message signé de l''équipe', $$insert into public.support_messages (ticket_id, user_id, author, body) select id, auth.uid(), 'staff', 'x' from public.support_tickets limit 1$$);
select pg_temp.refused('offre accordée par soi-même', $$update public.account_overrides set comp_plan = 'studio' where user_id = auth.uid()$$);
select pg_temp.refused('lecture de la note interne', $$select note from public.account_overrides$$);
select pg_temp.refused('journal de la console', $$select * from public.admin_events$$);
select pg_temp.refused('liste des comptes', $$select public.admin_list_users()$$);
select pg_temp.refused('installation GitHub posée à la main', $$insert into public.github_installations (installation_id, user_id, account_login, github_user_id, github_login) values (1, auth.uid(), 'x', 1, 'x')$$);

reset role;
rollback;
