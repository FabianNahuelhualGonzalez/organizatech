import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  buildCycleExerciseComparisonRows,
  CycleExerciseDetailsParseError,
  getCycleExerciseLastTopKg,
  getCycleExerciseLastTotalReps,
  getCycleExerciseTechniqueLabel,
  parseCycleExerciseDetails,
} from "./cycle-exercise-details";

const CYCLE = "11111111-1111-4111-8111-111111111111";
const LINEAGE = "22222222-2222-4222-8222-222222222222";

const raw = () => ({
  cycleId: CYCLE,
  exercises: [{
    dayCode: "monday",
    routineName: "Piernas",
    dayOrder: 0,
    order: 0,
    lineageId: LINEAGE,
    name: "Hip thrust",
    technique: "drop_set",
    plan: [
      { targetReps: 8, targetKg: 80, toFailure: false, drops: [{ targetReps: 6, targetKg: 60 }] },
      { targetReps: 8, targetKg: 40, toFailure: true, drops: [] },
    ],
    last: {
      performedOn: "2026-11-28",
      sets: [
        {
          completed: true, reps: 8, kg: 82.5, reachedFailure: false, plannedToFailure: false,
          targetReps: 8, targetKg: 80,
          drops: [{ completed: true, reps: 7, kg: 60, targetReps: 6, targetKg: 60 }],
        },
        {
          completed: true, reps: 11, kg: 40, reachedFailure: true, plannedToFailure: true,
          targetReps: 8, targetKg: 40, drops: [],
        },
      ],
    },
    firstTopKg: 75,
  }],
});

test("parsea el detalle y calcula total con drops, carga máxima y filas intercaladas", () => {
  const details = parseCycleExerciseDetails(raw(), CYCLE);
  const exercise = details.exercises[0];
  assert.equal(getCycleExerciseLastTotalReps(exercise), 26);
  assert.equal(getCycleExerciseLastTopKg(exercise), 82.5);
  assert.deepEqual(buildCycleExerciseComparisonRows(exercise).map((row) => [row.kind, row.label]), [
    ["set", "1"], ["drop", "↓ Drop"], ["set", "2"],
  ]);
  const failureRow = buildCycleExerciseComparisonRows(exercise)[2];
  assert.deepEqual(failureRow.plan, { reps: 8, kg: 40, toFailure: true });
  assert.deepEqual(failureRow.last, { reps: 11, kg: 40, reachedFailure: true });
  assert.equal(getCycleExerciseTechniqueLabel("drop_set"), "Drop set");
  assert.equal(getCycleExerciseTechniqueLabel("linear"), null);
});

test("sin última ejecución las filas muestran sólo el plan y el total es cero", () => {
  const value = raw();
  value.exercises[0].last = null as never;
  const exercise = parseCycleExerciseDetails(value, CYCLE).exercises[0];
  assert.equal(getCycleExerciseLastTotalReps(exercise), 0);
  assert.equal(getCycleExerciseLastTopKg(exercise), null);
  assert.ok(buildCycleExerciseComparisonRows(exercise).every((row) => row.last === null));
});

test("las series incompletas no suman reps ni carga", () => {
  const value = raw();
  value.exercises[0].last.sets[0].completed = false;
  const exercise = parseCycleExerciseDetails(value, CYCLE).exercises[0];
  assert.equal(getCycleExerciseLastTotalReps(exercise), 11);
  assert.equal(getCycleExerciseLastTopKg(exercise), 40);
  assert.equal(buildCycleExerciseComparisonRows(exercise)[0].last, null);
});

test("el parser falla cerrado ante llaves extra, ciclo ajeno o valores inválidos", () => {
  const cases: Array<(value: ReturnType<typeof raw>) => unknown> = [
    (value) => ({ ...value, userId: "x" }),
    (value) => ({ ...value, cycleId: "33333333-3333-4333-8333-333333333333" }),
    (value) => { (value.exercises[0] as Record<string, unknown>).technique = "superset"; return value; },
    (value) => { (value.exercises[0] as Record<string, unknown>).lineageId = "no-uuid"; return value; },
    (value) => { (value.exercises[0].plan[0] as Record<string, unknown>).targetKg = -1; return value; },
    (value) => { (value.exercises[0].last.sets[0] as Record<string, unknown>).owner_id = "x"; return value; },
    (value) => { value.exercises[0].last.performedOn = "28-11-2026"; return value; },
  ];
  for (const mutate of cases) {
    assert.throws(() => parseCycleExerciseDetails(mutate(raw()), CYCLE), CycleExerciseDetailsParseError);
  }
  assert.throws(() => parseCycleExerciseDetails(null, CYCLE), CycleExerciseDetailsParseError);
});

test("la migración es de sólo lectura, security definer y con grants mínimos", () => {
  const sql = readFileSync(
    new URL("../../../supabase/migrations/20261205041434_training_cycle_exercise_details_read_v1.sql", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(sql, /\b(insert|update|delete|truncate|alter\s+table|create\s+table|drop)\b/i);
  assert.doesNotMatch(sql, /create\s+or\s+replace/i, "no reemplaza RPC existentes");
  assert.equal((sql.match(/security definer set search_path = ''/g) ?? []).length, 3);
  assert.match(sql, /revoke all on function private\.training_cycle_exercise_details_json\(uuid,uuid\)\s+from public, anon, authenticated, service_role;/);
  assert.match(sql, /grant execute on function public\.get_own_training_cycle_exercise_details\(uuid\),\s+public\.get_own_coach_student_cycle_exercise_details\(uuid,uuid\) to authenticated;/);
  assert.doesNotMatch(sql, /grant[^;]*\bto\s+(anon|public)\b/i);
  assert.match(sql, /auth\.uid\(\) is null/);
  assert.match(sql, /private\.require_own_coach_student_training_subject\(p_episode_id\)/);
  assert.match(sql, /c\.user_id = p_user_id\s+and c\.portal_scope = 'usuario' and c\.deleted_at is null/);
  for (const table of ["training_cycle_plan_drops", "training_cycle_plan_sets", "training_cycle_execution_drops", "training_cycle_execution_sets", "training_cycle_execution_exercises"]) {
    assert.match(sql, new RegExp(`public\\.${table}[\\s\\S]{0,200}user_id = p_user_id`), `${table} filtra por usuario`);
  }
});
