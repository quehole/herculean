-- Herculean Esports / Supabase schema
-- Run the whole file in Supabase SQL Editor as project owner.
-- Create the first Auth user, then insert its UUID into public.admin_users.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'HRC Administrator',
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  ign text not null,
  full_name text,
  role text not null default 'Flex' check (role in ('Duelist','Controller','Initiator','Sentinel','Flex','Coach','Manager')),
  country text,
  bio text,
  photo_url text,
  socials jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','bench','staff')),
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  opponent text not null,
  event_name text not null,
  match_date timestamptz not null,
  status text not null default 'upcoming' check (status in ('upcoming','live','completed','cancelled')),
  result text,
  score text,
  map_scores jsonb not null default '[]'::jsonb,
  stream_url text,
  notes text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  category text not null default 'Organisation',
  cover_image_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_name text not null,
  email text not null,
  in_game_name text not null,
  riot_id text,
  role text not null,
  current_rank text,
  peak_rank text,
  experience text,
  availability text,
  about text,
  status text not null default 'new' check (status in ('new','reviewing','accepted','rejected')),
  internal_notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  recruitment_open boolean not null default false,
  recruitment_notice text not null default 'Recruitment is currently closed. Official opportunities will be announced here.',
  public_email text,
  discord_url text,
  instagram_url text,
  x_url text,
  youtube_url text,
  updated_at timestamptz not null default now()
);

insert into public.site_settings(id) values (1) on conflict (id) do nothing;

create or replace function public.is_hrc_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_hrc_admin() from public;
grant execute on function public.is_hrc_admin() to authenticated;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

alter table public.admin_users enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.news enable row level security;
alter table public.applications enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "Admin can read own allow-list row" on public.admin_users;
create policy "Admin can read own allow-list row" on public.admin_users for select to authenticated using (user_id = auth.uid());

drop policy if exists "Public reads visible players" on public.players;
create policy "Public reads visible players" on public.players for select to anon, authenticated using (is_public = true);
drop policy if exists "HRC admins manage players" on public.players;
create policy "HRC admins manage players" on public.players for all to authenticated using (public.is_hrc_admin()) with check (public.is_hrc_admin());

drop policy if exists "Public reads visible matches" on public.matches;
create policy "Public reads visible matches" on public.matches for select to anon, authenticated using (is_public = true);
drop policy if exists "HRC admins manage matches" on public.matches;
create policy "HRC admins manage matches" on public.matches for all to authenticated using (public.is_hrc_admin()) with check (public.is_hrc_admin());

drop policy if exists "Public reads published news" on public.news;
create policy "Public reads published news" on public.news for select to anon, authenticated using (status = 'published' and published_at is not null and published_at <= now());
drop policy if exists "HRC admins manage news" on public.news;
create policy "HRC admins manage news" on public.news for all to authenticated using (public.is_hrc_admin()) with check (public.is_hrc_admin());

drop policy if exists "Public reads site settings" on public.site_settings;
create policy "Public reads site settings" on public.site_settings for select to anon, authenticated using (id = 1);
drop policy if exists "HRC admins manage site settings" on public.site_settings;
create policy "HRC admins manage site settings" on public.site_settings for all to authenticated using (public.is_hrc_admin()) with check (public.is_hrc_admin());

drop policy if exists "Public submits applications only while open" on public.applications;
create policy "Public submits applications only while open" on public.applications for insert to anon, authenticated with check (
  status = 'new' and exists(select 1 from public.site_settings where id = 1 and recruitment_open = true)
);
drop policy if exists "HRC admins manage applications" on public.applications;
create policy "HRC admins manage applications" on public.applications for all to authenticated using (public.is_hrc_admin()) with check (public.is_hrc_admin());

grant select on public.admin_users to authenticated;
grant select on public.players, public.matches, public.news, public.site_settings to anon, authenticated;
grant insert (applicant_name, email, in_game_name, riot_id, role, current_rank, peak_rank, experience, availability, about, status) on public.applications to anon, authenticated;
grant select, insert, update, delete on public.players, public.matches, public.news, public.site_settings to authenticated;
grant select, update, delete on public.applications to authenticated;

drop trigger if exists players_touch_updated_at on public.players;
create trigger players_touch_updated_at before update on public.players for each row execute function public.set_updated_at();
drop trigger if exists matches_touch_updated_at on public.matches;
create trigger matches_touch_updated_at before update on public.matches for each row execute function public.set_updated_at();
drop trigger if exists news_touch_updated_at on public.news;
create trigger news_touch_updated_at before update on public.news for each row execute function public.set_updated_at();
drop trigger if exists settings_touch_updated_at on public.site_settings;
create trigger settings_touch_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

-- After creating your Auth user, run this once with their real user UUID:
-- insert into public.admin_users (user_id, display_name)
-- values ('YOUR-AUTH-USER-UUID', 'HRC Administrator');
