-- Virtual Earth persistent shared-world foundation
-- Run this file in Supabase SQL Editor for your project.
create extension if not exists pgcrypto;

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.player_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  save_key text not null,
  save_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key(user_id, save_key)
);
create table if not exists public.world_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player',
  current_page text not null default 'world',
  last_seen timestamptz not null default now()
);
create table if not exists public.world_businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id text not null,
  business_name text not null,
  category text not null default 'Other',
  public_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique(owner_id, business_id)
);
create index if not exists world_businesses_category_idx on public.world_businesses(category);
create index if not exists world_presence_last_seen_idx on public.world_presence(last_seen desc);

alter table public.player_profiles enable row level security;
alter table public.player_saves enable row level security;
alter table public.world_presence enable row level security;
alter table public.world_businesses enable row level security;

drop policy if exists "Profiles are readable by everyone" on public.player_profiles;
create policy "Profiles are readable by everyone" on public.player_profiles for select using (true);
drop policy if exists "Players create own profile" on public.player_profiles;
create policy "Players create own profile" on public.player_profiles for insert with check (auth.uid() = user_id);
drop policy if exists "Players update own profile" on public.player_profiles;
create policy "Players update own profile" on public.player_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Players read own saves" on public.player_saves;
create policy "Players read own saves" on public.player_saves for select using (auth.uid() = user_id);
drop policy if exists "Players insert own saves" on public.player_saves;
create policy "Players insert own saves" on public.player_saves for insert with check (auth.uid() = user_id);
drop policy if exists "Players update own saves" on public.player_saves;
create policy "Players update own saves" on public.player_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Presence visible to all players" on public.world_presence;
create policy "Presence visible to all players" on public.world_presence for select using (true);
drop policy if exists "Players publish own presence" on public.world_presence;
create policy "Players publish own presence" on public.world_presence for insert with check (auth.uid() = user_id);
drop policy if exists "Players update own presence" on public.world_presence;
create policy "Players update own presence" on public.world_presence for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Public businesses visible to all players" on public.world_businesses;
create policy "Public businesses visible to all players" on public.world_businesses for select using (true);
drop policy if exists "Owners publish own businesses" on public.world_businesses;
create policy "Owners publish own businesses" on public.world_businesses for insert with check (auth.uid() = owner_id);
drop policy if exists "Owners update own businesses" on public.world_businesses;
create policy "Owners update own businesses" on public.world_businesses for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners remove own businesses" on public.world_businesses;
create policy "Owners remove own businesses" on public.world_businesses for delete using (auth.uid() = owner_id);

-- Realtime is used for presence and public business directory updates.
do $$
begin
  alter publication supabase_realtime add table public.world_presence;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.world_businesses;
exception when duplicate_object then null;
end $$;


-- Explicit API grants: public directory reads are public; private saves require login.
grant usage on schema public to anon, authenticated;
grant select on public.player_profiles, public.world_presence, public.world_businesses to anon, authenticated;
grant insert, update on public.player_profiles to authenticated;
grant select, insert, update, delete on public.player_saves to authenticated;
grant insert, update on public.world_presence to authenticated;
grant insert, update, delete on public.world_businesses to authenticated;
