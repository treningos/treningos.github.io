-- Kto už účet má, ale v partii nie je, vráti sa s platnou pozvánkou.
create function private.join_crew(c text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not exists (select 1 from public.invite where code = c) then return false; end if;
  insert into public.members (user_id) values ((select auth.uid())) on conflict do nothing;
  return true;
end $$;
revoke all on function private.join_crew(text) from public, anon;
grant execute on function private.join_crew(text) to authenticated;
create function public.join_crew(c text) returns boolean language sql security invoker set search_path = '' as $$ select private.join_crew(c) $$;
revoke all on function public.join_crew(text) from public, anon;
grant execute on function public.join_crew(text) to authenticated;
