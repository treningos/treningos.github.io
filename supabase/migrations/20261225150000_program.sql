-- Súkromné doplnky (fitká, program, jedlá, formulár) a uzavreté týždne, ktoré vidí partia.
create table public.extras (
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  key text not null check (length(key) between 1 and 40),
  data jsonb not null check (length(data::text) <= 8000),
  primary key (user_id, key)
);
create table public.week_done (
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  week date not null check (extract(isodow from week) = 1),
  closed_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.extras enable row level security;
alter table public.week_done enable row level security;
revoke all on public.extras, public.week_done from anon, authenticated;
grant select, insert, update, delete on public.extras to authenticated;
grant select, delete on public.week_done to authenticated;
grant insert (user_id, week), update (user_id, week) on public.week_done to authenticated;

create policy read on public.extras for select to authenticated using (user_id = (select auth.uid()));
create policy add on public.extras for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()));
create policy edit on public.extras for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_member()));
create policy remove on public.extras for delete to authenticated using (user_id = (select auth.uid()));

create policy read on public.week_done for select to authenticated using ((select private.is_member()));
create policy add on public.week_done for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()) and week <= current_date);
create policy edit on public.week_done for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_member()) and week <= current_date);
create policy remove on public.week_done for delete to authenticated using (user_id = (select auth.uid()));
