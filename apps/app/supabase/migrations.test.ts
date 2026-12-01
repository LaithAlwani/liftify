// Runs the real migration in an in-memory Postgres (PGlite) and checks the
// security rules: users only ever see/change their own rows, size caps hold,
// and deleting an account removes everything. The browser talks to the
// database directly, so these rules ARE the backend — keep this test green.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const ALICE = "11111111-1111-1111-1111-111111111111";
const BOB = "22222222-2222-2222-2222-222222222222";
const ONE_EXERCISE = JSON.stringify([{ name: "Squat", sets: [{ reps: 5, weight: 100 }] }]);

const database = new PGlite();

// Runs SQL as a signed-in user, the way PostgREST does for browser requests.
async function runAs(userId: string, sql: string) {
  await database.exec(`set role authenticated; set request.jwt.claim.sub = '${userId}';`);
  try {
    return await database.query<Record<string, unknown>>(sql);
  } finally {
    await database.exec("reset role;");
  }
}

function insertWorkoutSql(exercisesJson: string, name = "Workout") {
  return `insert into workouts (name, date, exercises) values ('${name}', 1, '${exercisesJson}')`;
}

beforeAll(async () => {
  // Minimal stand-in for what Supabase provides: auth schema, auth.uid(), roles.
  // Like newer Supabase projects, NO default table privileges are granted to
  // the API roles, so the migrations must grant everything explicitly.
  await database.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public to anon, authenticated, service_role;
    grant usage on schema auth to authenticated, service_role;
    revoke execute on all functions in schema public from public;
    alter default privileges in schema public revoke execute on functions from public;
  `);
  // Every migration, in order — exactly what gets run in the SQL Editor.
  const migrationFiles = readdirSync("supabase/migrations").filter((file) => file.endsWith(".sql")).sort();
  for (const file of migrationFiles) {
    await database.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  await database.exec(`insert into auth.users values ('${ALICE}', 'a@x'), ('${BOB}', 'b@x');`);
});

describe("Supabase schema + row level security", () => {
  it("creates a profile for each new user", async () => {
    const result = await database.query<{ count: number }>("select count(*)::int as count from profiles");
    expect(result.rows[0].count).toBe(2);
  });

  it("keeps workouts private to their owner", async () => {
    await runAs(ALICE, insertWorkoutSql(ONE_EXERCISE));
    expect((await runAs(ALICE, "select id from workouts")).rows).toHaveLength(1);
    expect((await runAs(BOB, "select id from workouts")).rows).toHaveLength(0);
    expect((await runAs(BOB, "delete from workouts returning id")).rows).toHaveLength(0);
    await expect(
      runAs(
        BOB,
        `insert into workouts (user_id, name, date, exercises) values ('${ALICE}', 'W', 1, '${ONE_EXERCISE}')`,
      ),
    ).rejects.toThrow();
  });

  it("rejects oversized writes", async () => {
    const tooManyExercises = JSON.stringify(Array.from({ length: 31 }, () => ({ name: "x", sets: [] })));
    const tooManySets = JSON.stringify([
      { name: "x", sets: Array.from({ length: 21 }, () => ({ reps: 1, weight: 1 })) },
    ]);
    await expect(runAs(ALICE, insertWorkoutSql(tooManyExercises))).rejects.toThrow();
    await expect(runAs(ALICE, insertWorkoutSql(tooManySets))).rejects.toThrow();
    await expect(runAs(ALICE, insertWorkoutSql(ONE_EXERCISE, "x".repeat(81)))).rejects.toThrow();
    await expect(
      runAs(ALICE, `insert into body_entries (date, weight, notes) values (1, 80, '${"x".repeat(501)}')`),
    ).rejects.toThrow();
  });

  it("caps templates at 5 per user", async () => {
    const insertTemplate = `insert into templates (name, exercises, created_at) values ('T', '${ONE_EXERCISE}', 1)`;
    for (let count = 0; count < 5; count += 1) await runAs(ALICE, insertTemplate);
    await expect(runAs(ALICE, insertTemplate)).rejects.toThrow(/5 templates/);
  });

  it("lets users edit only their own profile, and never storage_units", async () => {
    const unitsUpdate = await runAs(ALICE, "update profiles set units = 'kg' returning units");
    expect(unitsUpdate.rows[0].units).toBe("kg");
    const storageUpdate = await runAs(ALICE, "update profiles set storage_units = 'kg' returning storage_units");
    expect(storageUpdate.rows[0].storage_units).toBe("lb");
    const otherProfile = await runAs(ALICE, `update profiles set units = 'kg' where id = '${BOB}' returning id`);
    expect(otherProfile.rows).toHaveLength(0);
  });

  it("keeps the exercise library read-only for users, writable by the seed script", async () => {
    await expect(runAs(ALICE, "insert into exercises (name) values ('hack')")).rejects.toThrow();
    await database.exec("set role service_role;");
    try {
      await database.exec(
        "insert into exercises (external_id, name) values ('push-up', 'Push Up') on conflict (external_id) do update set name = excluded.name",
      );
    } finally {
      await database.exec("reset role;");
    }
    const library = await runAs(ALICE, "select name from exercises");
    expect(library.rows).toEqual([{ name: "Push Up" }]);
  });

  it("gives signed-out (anon) callers nothing", async () => {
    await database.exec("set role anon;");
    await expect(database.query("select * from workouts")).rejects.toThrow();
    await database.exec("reset role;");
  });

  it("deletes all of a user's data with their account", async () => {
    await database.exec(`delete from auth.users where id = '${ALICE}'`);
    const leftovers = await database.query<{ count: number }>(`
      select ((select count(*) from workouts) + (select count(*) from templates)
        + (select count(*) from body_entries) + (select count(*) from profiles where id = '${ALICE}'))::int as count`);
    expect(leftovers.rows[0].count).toBe(0);
  });
});
