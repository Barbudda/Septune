-- 0013 : cloisonnement entre clients, au niveau des lignes liées.
--
-- Les politiques de 0001 et 0004 vérifiaient seulement user_id : un client
-- pouvait poser un moniteur, un audit, un correctif ou une PR à son nom sur le
-- dépôt d'un autre, s'il en connaissait l'identifiant. Désormais la ligne doit
-- aussi pointer vers un dépôt à soi.
--
-- Au passage, ce que l'application n'écrit jamais depuis le navigateur est
-- fermé : l'adresse du profil (elle suit auth.users, migration 0012) et la
-- suppression d'un moniteur (elle remettait à zéro le délai entre contrôles).
--
-- Rejouable sans risque.

do $$
declare t text;
begin
  foreach t in array array['audits', 'issues', 'pull_requests', 'monitors'] loop
    execute format('drop policy if exists %I on public.%I', 'own ' || t, t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check (
           (select auth.uid()) = user_id
           and exists (
             select 1 from public.repositories r
             where r.id = repo_id and r.user_id = (select auth.uid())
           )
         )', 'own ' || t, t);
  end loop;
end;
$$;

-- Retirer un site supprime toujours son moniteur : la cascade n'a pas besoin de ce droit.
revoke delete on public.monitors from anon, authenticated;

-- Le profil est créé par le déclencheur d'inscription et supprimé avec le compte.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, workspace_name) on public.profiles to authenticated;
