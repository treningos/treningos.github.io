-- Nástenka: na udalosti sa odpovedá GIFmi, na GIFy smajlíkmi. Udalosti sa počítajú zo zápisov v appke.
create table public.gifs (
  id uuid primary key default gen_random_uuid(),
  event text not null check (length(event) between 3 and 120),
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  gif text not null check (length(gif) <= 500 and gif ~ '^https://(media[0-9]*|i)[.]giphy[.]com/[A-Za-z0-9_./=?&%-]+$'),
  created_at timestamptz not null default now()
);
create index gifs_created on public.gifs (created_at);
create index gifs_user on public.gifs (user_id);
create table public.reactions (
  gif_id uuid not null references public.gifs on delete cascade,
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  emoji text not null check (emoji in ('❤️', '😂', '🔥', '💪', '👏', '😮')),
  primary key (gif_id, user_id, emoji)
);
create index reactions_user on public.reactions (user_id);
create table public.config (
  id boolean primary key default true check (id),
  giphy_key text not null default '' check (giphy_key ~ '^[A-Za-z0-9]{0,64}$')
);
insert into public.config default values;

-- Kedy bol mesačný cieľ splnený, nastavuje databáza.
alter table public.goals add column reached_at timestamptz;
create function private.goal_reached() returns trigger language plpgsql set search_path = '' as $$
begin
  new.reached_at := case when new.pct < 1 then null when tg_op = 'UPDATE' and old.pct >= 1 then old.reached_at else now() end;
  return new;
end $$;
revoke all on function private.goal_reached() from public, anon, authenticated;
create trigger goal_reached before insert or update on public.goals for each row execute function private.goal_reached();

alter table public.gifs enable row level security;
alter table public.reactions enable row level security;
alter table public.config enable row level security;
revoke all on public.gifs, public.reactions, public.config from anon, authenticated;
grant select, delete on public.gifs, public.reactions to authenticated;
grant insert (id, event, user_id, gif) on public.gifs to authenticated;
grant insert on public.reactions to authenticated;
grant select, update (giphy_key) on public.config to authenticated;

create policy read on public.gifs for select to authenticated using ((select private.is_member()));
create policy add on public.gifs for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()));
create policy remove on public.gifs for delete to authenticated using (user_id = (select auth.uid()) or (select private.is_owner()));
create policy read on public.reactions for select to authenticated using ((select private.is_member()));
create policy add on public.reactions for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()));
create policy remove on public.reactions for delete to authenticated using (user_id = (select auth.uid()));
create policy read on public.config for select to authenticated using ((select private.is_member()));
create policy change on public.config for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
