-- Liftify schema. Run once in Supabase → SQL Editor (or `supabase db push`).
--
-- Security model: the browser talks to Postgres directly with the anon key, so
-- Row Level Security is the ONLY thing standing between users. Every user table
-- has RLS on, rows are owned by `user_id = auth.uid()`, and the size caps that
-- used to live in Convex mutations are CHECK constraints here, so a hand-crafted
-- request can't bypass them (cost/abuse protection). The UI validates the same
-- limits first (lib/limits.ts) for friendly error messages.
--
-- Dates are epoch milliseconds (bigint) so the client code stays identical to
-- the old Convex shape.

-- ---------------------------------------------------------------------------
-- profiles: preferences, one row per auth user (created by trigger on sign-up)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  units text not null default 'lb' check (units in ('kg', 'lb')),
  -- Unit every stored weight is saved in. Fixed at creation; switching `units`
  -- only changes what's displayed (see lib/units.ts).
  storage_units text not null default 'lb' check (storage_units in ('kg', 'lb')),
  weekly_goal int check (weekly_goal between 1 and 14),
  rest_seconds int check (rest_seconds between 15 and 600),
  body_weight numeric check (body_weight between 0 and 5000),
  goal_weight numeric check (goal_weight between 0 and 5000),
  equipment text[] check (cardinality(equipment) <= 20),
  sensitive_areas text[] check (cardinality(sensitive_areas) <= 5),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- storage_units is set once; nobody may change it afterwards.
create function public.lock_storage_units() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.storage_units := old.storage_units;
  return new;
end $$;

create trigger profiles_lock_storage_units
  before update on public.profiles
  for each row execute function public.lock_storage_units();

-- ---------------------------------------------------------------------------
-- exercises: read-only library (seeded by scripts/seed-exercises.mjs)
-- ---------------------------------------------------------------------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  name text not null,
  muscle_group text,
  equipment text,
  category text,
  level text,
  force text,
  mechanic text,
  primary_muscles text[],
  secondary_muscles text[],
  instructions text[],
  images text[],
  -- Lets the picker show a "how-to" badge without downloading every instruction.
  has_detail boolean generated always as (
    coalesce(cardinality(images), 0) > 0 or coalesce(cardinality(instructions), 0) > 0
  ) stored
);
create index exercises_name_idx on public.exercises (name);
create index exercises_muscle_level_idx on public.exercises (muscle_group, level);

-- ---------------------------------------------------------------------------
-- Shared jsonb guard for the embedded exercise list (workouts + templates):
-- max 30 exercises, max 20 sets each, and a hard byte cap on the whole blob.
-- ---------------------------------------------------------------------------
create function public.exercise_list_ok(list jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(list) = 'array'
     and jsonb_array_length(list) <= 30
     and octet_length(list::text) <= 65536
     and not exists (
       select 1 from jsonb_array_elements(list) e
       where jsonb_typeof(e->'name') <> 'string'
          or length(e->>'name') > 80
          or jsonb_typeof(e->'sets') <> 'array'
          or jsonb_array_length(e->'sets') > 20
     )
$$;

-- ---------------------------------------------------------------------------
-- workouts / templates / body_entries
-- ---------------------------------------------------------------------------
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name) <= 80),
  date bigint not null,
  duration_sec int check (duration_sec between 0 and 86400),
  exercises jsonb not null check (public.exercise_list_ok(exercises))
);
create index workouts_user_date_idx on public.workouts (user_id, date desc);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name) <= 80),
  exercises jsonb not null check (public.exercise_list_ok(exercises)),
  created_at bigint not null
);
create index templates_user_idx on public.templates (user_id);

-- Max 5 templates per user.
create function public.enforce_template_cap() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.templates where user_id = new.user_id) >= 5 then
    raise exception 'You can only have 5 templates.';
  end if;
  return new;
end $$;

create trigger templates_cap
  before insert on public.templates
  for each row execute function public.enforce_template_cap();

create table public.body_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date bigint not null,
  weight numeric not null check (weight > 0 and weight <= 5000),
  notes text check (length(notes) <= 500),
  measurements jsonb check (
    measurements is null
    or (jsonb_typeof(measurements) = 'object' and octet_length(measurements::text) <= 512)
  )
);
create index body_entries_user_date_idx on public.body_entries (user_id, date desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.templates enable row level security;
alter table public.body_entries enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "library is readable" on public.exercises
  for select to authenticated using (true);

create policy "own workouts" on public.workouts
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own templates" on public.templates
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own body entries" on public.body_entries
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Signed-out (anon) callers get nothing. Trim the default grants so a missing
-- policy later can't silently expose a table to anon.
revoke all on public.profiles, public.exercises, public.workouts,
  public.templates, public.body_entries from anon;
revoke insert, delete on public.profiles from authenticated;
revoke insert, update, delete on public.exercises from authenticated;
