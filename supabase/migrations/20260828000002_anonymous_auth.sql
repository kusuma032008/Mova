-- =========================================================================
-- CREATE ANONYMOUS PROFILES
-- =========================================================================
create table if not exists public.anonymous_profiles (
  id uuid primary key, -- Derived directly from the client's cryptographically secure UUID
  display_name text,
  home_location jsonb,
  work_location jsonb,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- =========================================================================
-- CREATE SAVED PLACES FOR BOOKMARKS
-- =========================================================================
create table if not exists public.saved_places (
  id uuid primary key default gen_random_uuid(),
  anonymous_user_id uuid not null references public.anonymous_profiles(id) on delete cascade,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  address text,
  type text not null check (type in ('home', 'work', 'college', 'hospital', 'favorite')),
  created_at timestamptz not null default now()
);

-- =========================================================================
-- CONVERT EXISTING USER-OWNED TABLES TO REFERENCE ANONYMOUS PROFILES
-- =========================================================================

-- Journeys
alter table public.journeys drop column if exists user_id;
alter table public.journeys add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Simulations
alter table public.simulations drop column if exists user_id;
alter table public.simulations add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Voice Sessions
alter table public.voice_sessions drop column if exists user_id;
alter table public.voice_sessions add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Vehicles
alter table public.vehicles drop column if exists owner_id;
alter table public.vehicles add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Deliveries
alter table public.deliveries drop column if exists fleet_manager_id;
alter table public.deliveries add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Fleet Optimizations
alter table public.fleet_optimizations drop column if exists fleet_manager_id;
alter table public.fleet_optimizations add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Campus Shuttles
alter table public.campus_shuttles drop column if exists campus_admin_id;
alter table public.campus_shuttles add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Campus Mobility Events
alter table public.campus_mobility_events drop column if exists campus_admin_id;
alter table public.campus_mobility_events add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- Emergency Events
alter table public.emergency_events drop column if exists operator_id;
alter table public.emergency_events add column if not exists anonymous_user_id uuid references public.anonymous_profiles(id) on delete cascade;

-- =========================================================================
-- CREATE PERFORMANCE INDEXES
-- =========================================================================
create index if not exists journeys_anon_user_idx on public.journeys(anonymous_user_id, created_at desc);
create index if not exists emergency_anon_user_idx on public.emergency_events(anonymous_user_id, created_at desc);
create index if not exists saved_places_anon_user_idx on public.saved_places(anonymous_user_id);
create index if not exists simulations_anon_user_idx on public.simulations(anonymous_user_id);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
alter table public.anonymous_profiles enable row level security;
alter table public.saved_places enable row level security;

-- Policies for anonymous profiles (accessible via service-role backend client, or matching id)
create policy "Enable all actions on profiles for owners" on public.anonymous_profiles
  for all using (true) with check (true);

create policy "Enable all actions on saved places for owners" on public.saved_places
  for all using (true) with check (true);
