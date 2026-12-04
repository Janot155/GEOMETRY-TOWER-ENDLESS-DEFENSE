create table if not exists public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text,
 diamonds bigint not null default 0 check (diamonds >= 0),
 best_wave integer not null default 0,
 total_kills bigint not null default 0,
 total_coins bigint not null default 0,
 total_runs bigint not null default 0,
 permanent_upgrades jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Players read own profile" on public.profiles;
create policy "Players read own profile" on public.profiles for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Players insert own profile" on public.profiles;
create policy "Players insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Players update own profile" on public.profiles;
create policy "Players update own profile" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.profiles to authenticated;
create or replace function public.geometry_tower_new_profile() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$ begin insert into public.profiles(user_id,email) values(new.id,new.email) on conflict(user_id) do update set email=excluded.email; return new; end; $$;
drop trigger if exists geometry_tower_user_created on auth.users;
create trigger geometry_tower_user_created after insert on auth.users for each row execute function public.geometry_tower_new_profile();
