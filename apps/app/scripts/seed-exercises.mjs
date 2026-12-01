// Seeds the exercise library from the Free Exercise DB (public domain).
// Safe to re-run: rows are upserted by their Free Exercise DB id.
//
// Run from apps/app (reads .env.local):
//   npm run seed:exercises
import { createClient } from "@supabase/supabase-js";

const REPO = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main";

// Fold the dataset's fine-grained muscles into the picker's filter groups.
const GROUP = {
  chest: "chest",
  lats: "back",
  "middle back": "back",
  "lower back": "back",
  traps: "back",
  shoulders: "shoulders",
  neck: "shoulders",
  biceps: "arms",
  triceps: "arms",
  forearms: "arms",
  abdominals: "core",
  quadriceps: "quads",
  hamstrings: "hamstrings",
  glutes: "glutes",
  abductors: "glutes",
  adductors: "glutes",
  calves: "calves",
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!supabaseUrl || !secretKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in apps/app/.env.local");
  process.exit(1);
}
// Easy mix-up: the publishable key acts as a signed-out visitor and gets
// "permission denied". Seeding needs the SECRET key.
if (secretKey.startsWith("sb_publishable_")) {
  console.error(
    "SUPABASE_SECRET_KEY is set to your PUBLISHABLE key. Use the secret key instead:\n" +
      "Supabase → Project Settings → API Keys → Secret keys (starts with sb_secret_).",
  );
  process.exit(1);
}
const supabase = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });

const response = await fetch(`${REPO}/dist/exercises.json`);
if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
const rawExercises = await response.json();

const rows = rawExercises.map((exercise) => {
  const primaryMuscle = exercise.primaryMuscles?.[0];
  return {
    external_id: exercise.id,
    name: exercise.name,
    muscle_group: primaryMuscle ? (GROUP[primaryMuscle] ?? primaryMuscle) : null,
    equipment: exercise.equipment ?? null,
    category: exercise.category ?? null,
    level: exercise.level ?? null,
    force: exercise.force ?? null,
    mechanic: exercise.mechanic ?? null,
    primary_muscles: exercise.primaryMuscles ?? [],
    secondary_muscles: exercise.secondaryMuscles ?? [],
    instructions: exercise.instructions ?? [],
    images: (exercise.images ?? []).map((path) => `${REPO}/exercises/${path}`),
  };
});

const CHUNK_SIZE = 200;
for (let start = 0; start < rows.length; start += CHUNK_SIZE) {
  const { error } = await supabase
    .from("exercises")
    .upsert(rows.slice(start, start + CHUNK_SIZE), { onConflict: "external_id" });
  if (error) throw new Error(error.message);
}
console.log(`Seeded ${rows.length} exercises.`);
