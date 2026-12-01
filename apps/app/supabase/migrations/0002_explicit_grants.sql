-- Explicit table permissions for the Supabase API roles.
--
-- Newer Supabase projects don't auto-grant privileges on new tables to anon /
-- authenticated / service_role, so 0001 left every table unreachable
-- ("permission denied for table …"). Grants decide WHICH operations a role may
-- attempt; the RLS policies in 0001 still decide WHICH ROWS.
--
-- Rule for future tables: add the table, its RLS policies AND its grants here
-- (or in the new migration), or the app can't see it.

-- Signed-out callers get nothing.
revoke all on public.profiles, public.exercises, public.workouts,
  public.templates, public.body_entries from anon;

-- Signed-in users: profiles are created by the sign-up trigger and removed by
-- the auth cascade, so users may only read/update theirs. Library is read-only.
grant select, update on public.profiles to authenticated;
grant select on public.exercises to authenticated;
grant select, insert, update, delete
  on public.workouts, public.templates, public.body_entries to authenticated;

-- service_role (the secret key: seed script + delete-account) bypasses RLS and
-- needs full access.
grant all on public.profiles, public.exercises, public.workouts,
  public.templates, public.body_entries to service_role;

-- Used inside CHECK constraints on workouts/templates.
grant execute on function public.exercise_list_ok(jsonb) to authenticated, service_role;
