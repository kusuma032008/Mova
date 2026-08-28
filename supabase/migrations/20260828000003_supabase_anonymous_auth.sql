-- =========================================================================
-- CLEAN TEMPORARY ANONYMOUS SYSTEM TABLES
-- =========================================================================
drop table if exists public.saved_places cascade;
drop table if exists public.anonymous_profiles cascade;

-- =========================================================================
-- RESTORE STANDARD COLUMNS TO USER-OWNED TABLES
-- =========================================================================

-- Journeys
alter table public.journeys drop column if exists anonymous_user_id;
alter table public.journeys add column if not exists user_id uuid references public.profiles(id) on delete cascade;

-- Simulations
alter table public.simulations drop column if exists anonymous_user_id;
alter table public.simulations add column if not exists user_id uuid references public.profiles(id) on delete cascade;

-- Voice Sessions
alter table public.voice_sessions drop column if exists anonymous_user_id;
alter table public.voice_sessions add column if not exists user_id uuid references public.profiles(id) on delete cascade;

-- Vehicles
alter table public.vehicles drop column if exists anonymous_user_id;
alter table public.vehicles add column if not exists owner_id uuid references public.profiles(id) on delete set null;

-- Deliveries
alter table public.deliveries drop column if exists anonymous_user_id;
alter table public.deliveries add column if not exists fleet_manager_id uuid references public.profiles(id) on delete cascade;

-- Fleet Optimizations
alter table public.fleet_optimizations drop column if exists anonymous_user_id;
alter table public.fleet_optimizations add column if not exists fleet_manager_id uuid references public.profiles(id) on delete cascade;

-- Campus Shuttles
alter table public.campus_shuttles drop column if exists anonymous_user_id;
alter table public.campus_shuttles add column if not exists campus_admin_id uuid references public.profiles(id) on delete cascade;

-- Campus Mobility Events
alter table public.campus_mobility_events drop column if exists anonymous_user_id;
alter table public.campus_mobility_events add column if not exists campus_admin_id uuid references public.profiles(id) on delete cascade;

-- Emergency Events
alter table public.emergency_events drop column if exists anonymous_user_id;
alter table public.emergency_events add column if not exists operator_id uuid references public.profiles(id) on delete cascade;

-- =========================================================================
-- RE-CREATE SAVED PLACES FOR BOOKMARKS REFERENCE PROFILES
-- =========================================================================
create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  address text,
  type text not null check (type in ('home', 'work', 'college', 'hospital', 'favorite')),
  created_at timestamptz not null default now()
);

-- =========================================================================
-- SECURE TRIGGER FUNCTION WITH DEFAULT "Traveler"
-- =========================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone, role, preferences)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Traveler'),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'user'::public.app_role, -- Always force standard commuter role
    '{}'::jsonb
  )
  on conflict (id) do nothing;
  return new;
exception
  when others then
    return new;
end;
$$ language plpgsql security definer;

-- =========================================================================
-- INDEXES DEFINITIONS
-- =========================================================================
create index if not exists journeys_user_id_idx on public.journeys(user_id, created_at desc);
create index if not exists emergency_events_operator_id_idx on public.emergency_events(operator_id, created_at desc);
create index if not exists saved_places_user_id_idx on public.saved_places(user_id);
create index if not exists simulations_user_id_idx on public.simulations(user_id);

-- =========================================================================
-- ENABLE ROW LEVEL SECURITY (RLS) & ASSIGN POLICIES (auth.uid() = user_id)
-- =========================================================================

alter table public.profiles enable row level security;
alter table public.journeys enable row level security;
alter table public.saved_places enable row level security;
alter table public.simulations enable row level security;
alter table public.vehicles enable row level security;
alter table public.deliveries enable row level security;
alter table public.fleet_optimizations enable row level security;
alter table public.campus_shuttles enable row level security;
alter table public.campus_mobility_events enable row level security;
alter table public.emergency_events enable row level security;
alter table public.voice_sessions enable row level security;

-- PROFILES
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- JOURNEYS
drop policy if exists "Users can view their own journeys" on public.journeys;
create policy "Users can view their own journeys" on public.journeys
  for select using (auth.uid() = user_id);

drop policy if exists "Users can insert their own journeys" on public.journeys;
create policy "Users can insert their own journeys" on public.journeys
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own journeys" on public.journeys;
create policy "Users can delete their own journeys" on public.journeys
  for delete using (auth.uid() = user_id);

-- SAVED PLACES
drop policy if exists "Users can view their own saved places" on public.saved_places;
create policy "Users can view their own saved places" on public.saved_places
  for select using (auth.uid() = user_id);

drop policy if exists "Users can insert their own saved places" on public.saved_places;
create policy "Users can insert their own saved places" on public.saved_places
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own saved places" on public.saved_places;
create policy "Users can delete their own saved places" on public.saved_places
  for delete using (auth.uid() = user_id);

-- SIMULATIONS
drop policy if exists "Users can manage their own simulations" on public.simulations;
create policy "Users can manage their own simulations" on public.simulations
  for all using (auth.uid() = user_id);

-- VEHICLES
drop policy if exists "Users can manage their own vehicles" on public.vehicles;
create policy "Users can manage their own vehicles" on public.vehicles
  for all using (auth.uid() = owner_id);

-- DELIVERIES
drop policy if exists "Users can manage their own deliveries" on public.deliveries;
create policy "Users can manage their own deliveries" on public.deliveries
  for all using (auth.uid() = fleet_manager_id);

-- FLEET OPTIMIZATIONS
drop policy if exists "Users can manage their own fleet optimizations" on public.fleet_optimizations;
create policy "Users can manage their own fleet optimizations" on public.fleet_optimizations
  for all using (auth.uid() = fleet_manager_id);

-- CAMPUS SHUTTLES
drop policy if exists "Users can manage their own campus shuttles" on public.campus_shuttles;
create policy "Users can manage their own campus shuttles" on public.campus_shuttles
  for all using (auth.uid() = campus_admin_id);

-- CAMPUS MOBILITY EVENTS
drop policy if exists "Users can manage their own campus events" on public.campus_mobility_events;
create policy "Users can manage their own campus events" on public.campus_mobility_events
  for all using (auth.uid() = campus_admin_id);

-- EMERGENCY EVENTS
drop policy if exists "Users can manage their own emergency events" on public.emergency_events;
create policy "Users can manage their own emergency events" on public.emergency_events
  for all using (auth.uid() = operator_id);

-- VOICE SESSIONS
drop policy if exists "Users can manage their own voice sessions" on public.voice_sessions;
create policy "Users can manage their own voice sessions" on public.voice_sessions
  for all using (auth.uid() = user_id);
