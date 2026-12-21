-- Smajlíky patria k udalosti na Nástenke, nie ku GIFu. Stará tabuľka reactions ostáva, kým ju čítajú otvorené staršie verzie.
create table public.event_reactions (
  event text not null check (length(event) between 3 and 120),
  user_id uuid not null default auth.uid() references public.members on delete cascade,
  emoji text not null check (emoji in ('❤️', '😂', '🔥', '💪', '👏', '😮')),
  created_at timestamptz not null default now(),
  primary key (event, user_id, emoji)
);
create index event_reactions_user on public.event_reactions (user_id);
create index event_reactions_created on public.event_reactions (created_at);
alter table public.event_reactions enable row level security;
revoke all on public.event_reactions from anon, authenticated;
grant select, delete on public.event_reactions to authenticated;
grant insert (event, user_id, emoji) on public.event_reactions to authenticated;
create policy read on public.event_reactions for select to authenticated using ((select private.is_member()));
create policy add on public.event_reactions for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()));
create policy remove on public.event_reactions for delete to authenticated using (user_id = (select auth.uid()));
