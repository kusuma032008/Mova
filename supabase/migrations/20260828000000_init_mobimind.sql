-- Enable pgcrypto for generating random UUIDs
create extension if not exists "pgcrypto";

-- Enable schema-wide custom enums
create type public.app_role as enum (
  'user',
  'fleet_manager',
  'campus_admin',
  'emergency_operator',
  'admin'
);

create type public.transport_mode as enum (
  'walking',
  'bicycle',
  'motorcycle',
  'car',
  'bus',
  'metro',
  'multimodal'
);

create type public.preference_type as enum (
  'fastest',
  'safest',
  'cheapest',
  'eco',
  'least_walking',
  'balanced'
);

create type public.vehicle_status as enum (
  'available',
  'busy',
  'maintenance',
  'offline'
);

create type public.delivery_priority as enum (
  'low',
  'normal',
  'high',
  'urgent'
);

create type public.emergency_type as enum (
  'cardiac',
  'accident',
  'trauma',
  'respiratory',
  'critical',
  'other'
);

-- =========================================================================
-- TABLES DEFINITION
-- =========================================================================

-- Profiles (extends Supabase Auth Users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role public.app_role not null default 'user',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Journeys
create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  origin_text text not null,
  destination_text text not null,
  origin_lat double precision,
  origin_lng double precision,
  destination_lat double precision,
  destination_lng double precision,
  departure_time timestamptz,
  arrival_deadline timestamptz,
  transport_mode public.transport_mode not null,
  preference public.preference_type not null default 'balanced',
  selected_route jsonb,
  created_at timestamptz not null default now()
);

-- Route Recommendations
create table public.route_recommendations (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  route_name text not null,
  distance_km numeric(10,2),
  duration_minutes numeric(10,2),
  estimated_cost numeric(10,2),
  safety_score numeric(5,2),
  traffic_score numeric(5,2),
  weather_risk_score numeric(5,2),
  reliability_score numeric(5,2),
  environmental_score numeric(5,2),
  mobility_score numeric(7,2),
  is_recommended boolean not null default false,
  explanation text,
  data_source text,
  created_at timestamptz not null default now()
);

-- Parking Locations
create table public.parking_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  capacity integer not null check (capacity >= 0),
  current_occupancy integer not null default 0 check (current_occupancy >= 0),
  price numeric(10,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (current_occupancy <= capacity)
);

-- Vehicles
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  name text not null,
  vehicle_type text not null,
  capacity numeric(10,2),
  current_lat double precision,
  current_lng double precision,
  fuel_type text,
  status public.vehicle_status not null default 'available',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Deliveries
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  fleet_manager_id uuid not null references public.profiles(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  recipient_name text not null,
  destination_text text not null,
  latitude double precision,
  longitude double precision,
  priority public.delivery_priority not null default 'normal',
  package_size numeric(10,2),
  window_start timestamptz,
  window_end timestamptz,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- Fleet Optimizations
create table public.fleet_optimizations (
  id uuid primary key default gen_random_uuid(),
  fleet_manager_id uuid not null references public.profiles(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  input_data jsonb not null,
  before_metrics jsonb not null,
  after_metrics jsonb not null,
  optimized_route jsonb not null,
  ai_explanation text,
  created_at timestamptz not null default now()
);

-- Campus Shuttles
create table public.campus_shuttles (
  id uuid primary key default gen_random_uuid(),
  campus_admin_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  route_name text not null,
  capacity integer not null check (capacity > 0),
  current_occupancy integer not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

-- Campus Mobility Events
create table public.campus_mobility_events (
  id uuid primary key default gen_random_uuid(),
  campus_admin_id uuid not null references public.profiles(id) on delete cascade,
  event_type text not null,
  location_text text,
  severity text,
  event_data jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

-- Emergency Events
create table public.emergency_events (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.profiles(id) on delete cascade,
  ambulance_id uuid references public.vehicles(id) on delete set null,
  emergency_type public.emergency_type not null,
  priority text not null default 'critical',
  origin_text text not null,
  destination_text text not null,
  recommended_route jsonb,
  alternative_route jsonb,
  estimated_eta_minutes numeric(10,2),
  reliability_score numeric(5,2),
  status text not null default 'active',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Voice Sessions
create table public.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  mode text not null,
  transcript text,
  response_text text,
  intent jsonb,
  created_at timestamptz not null default now()
);

-- Simulations
create table public.simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  base_scenario jsonb not null,
  modified_scenario jsonb not null,
  before_result jsonb not null,
  after_result jsonb not null,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- INDEXES DEFINITIONS
-- =========================================================================
create index journeys_user_id_idx on public.journeys(user_id);
create index route_recommendations_journey_id_idx on public.route_recommendations(journey_id);
create index vehicles_owner_id_idx on public.vehicles(owner_id);
create index deliveries_manager_id_idx on public.deliveries(fleet_manager_id);
create index emergency_events_operator_id_idx on public.emergency_events(operator_id);
create index voice_sessions_user_id_idx on public.voice_sessions(user_id);
create index simulations_user_id_idx on public.simulations(user_id);

-- =========================================================================
-- PROFILE CREATION TRIGGER ON AUTH SIGNUP
-- =========================================================================
create or replace function public.handle_new_user()
returns trigger as $$
declare
  default_role public.app_role;
begin
  -- Automatically assign specific role based on raw_user_meta_data if present,
  -- otherwise fallback to standard 'user' role
  default_role := coalesce(
    (new.raw_user_meta_data->>'role')::public.app_role,
    'user'::public.app_role
  );

  insert into public.profiles (id, full_name, phone, role, preferences)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    default_role,
    '{}'::jsonb
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.journeys enable row level security;
alter table public.route_recommendations enable row level security;
alter table public.parking_locations enable row level security;
alter table public.vehicles enable row level security;
alter table public.deliveries enable row level security;
alter table public.fleet_optimizations enable row level security;
alter table public.campus_shuttles enable row level security;
alter table public.campus_mobility_events enable row level security;
alter table public.emergency_events enable row level security;
alter table public.voice_sessions enable row level security;
alter table public.simulations enable row level security;

-- PROFILES
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Allow all profiles read-access (for cross-role validation)" on public.profiles
  for select using (true);

-- JOURNEYS
create policy "Users can view their own journeys" on public.journeys
  for select using (auth.uid() = user_id);

create policy "Users can create their own journeys" on public.journeys
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own journeys" on public.journeys
  for update using (auth.uid() = user_id);

create policy "Users can delete their own journeys" on public.journeys
  for delete using (auth.uid() = user_id);

-- ROUTE RECOMMENDATIONS
create policy "Users can view route recommendations for their journeys" on public.route_recommendations
  for select using (
    exists (
      select 1 from public.journeys
      where journeys.id = route_recommendations.journey_id
      and journeys.user_id = auth.uid()
    )
  );

create policy "Allow insert on route recommendations for journey owner" on public.route_recommendations
  for insert with check (
    exists (
      select 1 from public.journeys
      where journeys.id = route_recommendations.journey_id
      and journeys.user_id = auth.uid()
    )
  );

-- PARKING LOCATIONS
create policy "Allow public read access to active parking locations" on public.parking_locations
  for select using (is_active = true);

create policy "Campus admins and admins can insert parking locations" on public.parking_locations
  for insert with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('campus_admin', 'admin')
    )
  );

create policy "Campus admins and admins can update parking locations" on public.parking_locations
  for update using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('campus_admin', 'admin')
    )
  );

-- VEHICLES
create policy "Fleet managers can view vehicles" on public.vehicles
  for select using (
    owner_id = auth.uid() or 
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('fleet_manager', 'emergency_operator', 'admin')
    )
  );

create policy "Fleet managers can insert vehicles" on public.vehicles
  for insert with check (
    owner_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('fleet_manager', 'emergency_operator', 'admin')
    )
  );

create policy "Fleet managers can update vehicles" on public.vehicles
  for update using (
    owner_id = auth.uid() or
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('fleet_manager', 'emergency_operator', 'admin')
    )
  );

create policy "Fleet managers can delete vehicles" on public.vehicles
  for delete using (
    owner_id = auth.uid() or
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('fleet_manager', 'admin')
    )
  );

-- DELIVERIES
create policy "Fleet managers can view their deliveries" on public.deliveries
  for select using (
    fleet_manager_id = auth.uid()
  );

create policy "Fleet managers can insert deliveries" on public.deliveries
  for insert with check (
    fleet_manager_id = auth.uid()
  );

create policy "Fleet managers can update deliveries" on public.deliveries
  for update using (
    fleet_manager_id = auth.uid()
  );

create policy "Fleet managers can delete deliveries" on public.deliveries
  for delete using (
    fleet_manager_id = auth.uid()
  );

-- FLEET OPTIMIZATIONS
create policy "Fleet managers can view their fleet optimizations" on public.fleet_optimizations
  for select using (
    fleet_manager_id = auth.uid()
  );

create policy "Fleet managers can insert optimizations" on public.fleet_optimizations
  for insert with check (
    fleet_manager_id = auth.uid()
  );

-- CAMPUS SHUTTLES
create policy "All authenticated users can view campus shuttles" on public.campus_shuttles
  for select using (auth.role() = 'authenticated');

create policy "Campus admins can manage shuttles" on public.campus_shuttles
  for all using (
    campus_admin_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('campus_admin', 'admin')
    )
  );

-- CAMPUS MOBILITY EVENTS
create policy "All authenticated users can view campus events" on public.campus_mobility_events
  for select using (auth.role() = 'authenticated');

create policy "Campus admins can manage campus events" on public.campus_mobility_events
  for all using (
    campus_admin_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('campus_admin', 'admin')
    )
  );

-- EMERGENCY EVENTS
create policy "Operators and admins can view emergency events" on public.emergency_events
  for select using (
    operator_id = auth.uid() or
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('emergency_operator', 'admin')
    )
  );

create policy "Operators can insert emergency events" on public.emergency_events
  for insert with check (
    operator_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('emergency_operator', 'admin')
    )
  );

create policy "Operators can update emergency events" on public.emergency_events
  for update using (
    operator_id = auth.uid() or
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
      and profiles.role in ('emergency_operator', 'admin')
    )
  );

-- VOICE SESSIONS
create policy "Users can view their own voice sessions" on public.voice_sessions
  for select using (user_id = auth.uid());

create policy "Users can insert their own voice sessions" on public.voice_sessions
  for insert with check (user_id = auth.uid());

-- SIMULATIONS
create policy "Users can view their own simulations" on public.simulations
  for select using (user_id = auth.uid());

create policy "Users can insert their own simulations" on public.simulations
  for insert with check (user_id = auth.uid());
