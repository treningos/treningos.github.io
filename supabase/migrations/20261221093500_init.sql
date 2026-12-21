-- Tréning OS: jedna partia. Účet si vytvorí len ten, kto má kód z pozvánky.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table private.setup (
  id boolean primary key default true check (id),
  owner_code text not null default replace(gen_random_uuid()::text, '-', '')
);
alter table private.setup enable row level security;
insert into private.setup default values;

create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  is_owner boolean not null default false,
  joined_at timestamptz not null default now()
);
create unique index members_one_owner on public.members (is_owner) where is_owner;

create table public.invite (
  id boolean primary key default true check (id),
  code text not null default replace(gen_random_uuid()::text, '-', '') check (length(code) >= 20)
);
insert into public.invite default values;

create function private.is_member() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where user_id = (select auth.uid())) $$;
create function private.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.members where user_id = (select auth.uid()) and is_owner) $$;
revoke all on function private.is_member(), private.is_owner() from public, anon;
grant execute on function private.is_member(), private.is_owner() to authenticated;

create function private.on_signup() returns trigger language plpgsql security definer set search_path = '' as $$
declare c text := new.raw_user_meta_data ->> 'invite';
begin
  if exists (select 1 from private.setup where owner_code = c) and not exists (select 1 from public.members where is_owner) then
    insert into public.members (user_id, is_owner) values (new.id, true);
  elsif exists (select 1 from public.invite where code = c) then
    insert into public.members (user_id) values (new.id);
  else
    raise exception 'invalid invite';
  end if;
  return new;
end $$;
revoke all on function private.on_signup() from public, anon, authenticated;
create trigger on_signup after insert on auth.users for each row execute function private.on_signup();

create table public.profiles (
  user_id uuid primary key references public.members on delete cascade,
  name text not null check (length(name) between 1 and 30),
  level smallint not null check (level between 1 and 3),
  train_goal smallint not null check (train_goal between 2 and 7),
  steps_goal integer not null check (steps_goal between 5000 and 50000),
  sleep_goal numeric(3,1) not null check (sleep_goal between 5 and 12)
);
create table public.days (
  user_id uuid not null references public.members on delete cascade,
  day date not null,
  steps integer not null default 0 check (steps between 0 and 200000),
  sleep numeric(4,2) not null default 0 check (sleep between 0 and 24),
  food text not null default '' check (length(food) <= 300),
  kcal integer not null default 0 check (kcal between 0 and 20000),
  sessions jsonb not null default '[]' check (jsonb_typeof(sessions) = 'array' and length(sessions::text) <= 40000),
  activities jsonb not null default '[]' check (jsonb_typeof(activities) = 'array' and length(activities::text) <= 10000),
  primary key (user_id, day)
);
create index days_day on public.days (day);
-- Len pre vlastníka: hodnotenie spánku, miery, update, presné ciele.
create table public.private_data (
  user_id uuid not null references public.members on delete cascade,
  key text not null check (length(key) <= 40),
  data jsonb not null check (length(data::text) <= 5000),
  primary key (user_id, key)
);
create table public.goals (
  user_id uuid not null references public.members on delete cascade,
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  label text not null check (length(label) between 1 and 90),
  pct numeric(4,3) not null check (pct between 0 and 1),
  primary key (user_id, month)
);
create table public.tips (
  id text primary key check (id ~ '^[a-z0-9]{6,40}$'),
  user_id uuid not null references public.members on delete cascade,
  kind text not null check (kind in ('ex', 'food')),
  title text not null check (length(title) between 1 and 50),
  note text not null default '' check (length(note) <= 160),
  url text not null default '' check (url = '' or (url like 'https://%' and length(url) <= 300)),
  photo boolean not null default false,
  created_at timestamptz not null default now()
);
create index tips_user on public.tips (user_id);
create table public.ratings (
  rater uuid not null default auth.uid() references public.members on delete cascade,
  target uuid not null references public.members on delete cascade,
  day date not null,
  score smallint not null check (score between 1 and 10),
  primary key (rater, target, day),
  check (rater <> target)
);
create index ratings_target on public.ratings (target, day);

alter table public.members enable row level security;
alter table public.invite enable row level security;
alter table public.profiles enable row level security;
alter table public.days enable row level security;
alter table public.private_data enable row level security;
alter table public.goals enable row level security;
alter table public.tips enable row level security;
alter table public.ratings enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select, delete on public.members to authenticated;
grant select, update (code) on public.invite to authenticated;
grant select, insert, update, delete on public.profiles, public.days, public.private_data, public.goals, public.tips, public.ratings to authenticated;

create policy read on public.members for select to authenticated using ((select private.is_member()));
create policy remove on public.members for delete to authenticated using ((select private.is_owner()) and user_id <> (select auth.uid()));
create policy read on public.invite for select to authenticated using ((select private.is_owner()));
create policy change on public.invite for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));

do $$ declare t text; begin
  foreach t in array array['profiles','days','goals','tips'] loop
    execute format('create policy read on public.%I for select to authenticated using ((select private.is_member()))', t);
  end loop;
  foreach t in array array['profiles','days','goals','tips','private_data'] loop
    execute format('create policy add on public.%I for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member()))', t);
    execute format('create policy edit on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_member()))', t);
    execute format('create policy remove on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;
create policy read on public.private_data for select to authenticated using (user_id = (select auth.uid()));
create policy read on public.ratings for select to authenticated using ((select private.is_member()));
create policy add on public.ratings for insert to authenticated with check (rater = (select auth.uid()) and (select private.is_member()));
create policy edit on public.ratings for update to authenticated using (rater = (select auth.uid())) with check (rater = (select auth.uid()) and (select private.is_member()));
create policy remove on public.ratings for delete to authenticated using (rater = (select auth.uid()));

-- Fotky: telo vidí len majiteľ, tipy celá partia. Cesta je <id používateľa>/<názov>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('telo', 'telo', false, 1500000, array['image/jpeg']), ('tipy', 'tipy', false, 1500000, array['image/jpeg']);
create policy "telo vlastne" on storage.objects for all to authenticated
  using (bucket_id = 'telo' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'telo' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_member()));
create policy "tipy citanie" on storage.objects for select to authenticated using (bucket_id = 'tipy' and (select private.is_member()));
create policy "tipy pridanie" on storage.objects for insert to authenticated with check (bucket_id = 'tipy' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_member()));
create policy "tipy zmena" on storage.objects for update to authenticated using (bucket_id = 'tipy' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'tipy' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_member()));
create policy "tipy mazanie" on storage.objects for delete to authenticated using (bucket_id = 'tipy' and (storage.foldername(name))[1] = (select auth.uid())::text);
