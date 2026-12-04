import assert from "node:assert/strict";
import test from "node:test";

import type { ExerciseLastPerformanceCandidateEntryRow } from "@/lib/training/exercise-last-performance-repository";
import { selectLatestExerciseWeightsByLineage } from "@/lib/training/exercise-last-weights-repository";

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER_USER = "22222222-2222-4222-8222-222222222222";
const SQUAT = "5460207e-0000-4000-8000-000000000001";
const DEADLIFT = "00c085f4-0000-4000-8000-000000000002";
const HIP = "a66b4a88-0000-4000-8000-000000000003";

function row(input: {
  id: string;
  sessionId: string;
  lineage: string;
  weight: number | string | null;
  trainedAt: string;
  userId?: string;
  status?: string;
  deletedAt?: string | null;
}): ExerciseLastPerformanceCandidateEntryRow {
  const userId = input.userId ?? USER;
  return {
    id: input.id,
    user_id: userId,
    session_id: input.sessionId,
    exercise_lineage_id: input.lineage,
    weight: input.weight,
    previous_weight: null,
    reps: [8, 8],
    rir: null,
    notes: null,
    created_at: input.trainedAt,
    training_sessions: {
      id: input.sessionId,
      user_id: userId,
      status: input.status ?? "completed",
      trained_date: input.trainedAt.slice(0, 10),
      trained_at: input.trainedAt,
      completed_at: input.trainedAt,
      deleted_at: input.deletedAt ?? null,
      created_at: input.trainedAt,
    },
  };
}

test("usa el último registro aunque pertenezca a un ciclo ya cerrado", () => {
  // Caso QA: el entrenamiento quedó en el ciclo anterior y el ciclo activo nuevo no tiene sesiones.
  const rows = [
    row({ id: "a", sessionId: "old", lineage: DEADLIFT, weight: 90, trainedAt: "2026-11-27T20:00:00.000Z" }),
    row({ id: "b", sessionId: "closed-cycle", lineage: DEADLIFT, weight: "110.00", trainedAt: "2026-12-04T20:04:06.000Z" }),
    row({ id: "c", sessionId: "closed-cycle", lineage: SQUAT, weight: "21.00", trainedAt: "2026-12-04T20:04:06.000Z" }),
  ];

  assert.deepEqual(
    selectLatestExerciseWeightsByLineage(rows, { userId: USER, exerciseLineageIds: [SQUAT, DEADLIFT, HIP] }),
    { [SQUAT]: 21, [DEADLIFT]: 110 },
  );
});

test("toma el mayor peso de la última sesión y omite pesos en cero", () => {
  const rows = [
    row({ id: "a", sessionId: "s1", lineage: HIP, weight: 60, trainedAt: "2026-12-01T20:00:00.000Z" }),
    row({ id: "b", sessionId: "s1", lineage: HIP, weight: 70, trainedAt: "2026-12-01T20:00:00.000Z" }),
    row({ id: "c", sessionId: "s1", lineage: SQUAT, weight: 0, trainedAt: "2026-12-01T20:00:00.000Z" }),
  ];

  assert.deepEqual(
    selectLatestExerciseWeightsByLineage(rows, { userId: USER, exerciseLineageIds: [HIP, SQUAT] }),
    { [HIP]: 70 },
  );
});

test("ignora sesiones de otro usuario, omitidas, borradas o posteriores al inicio del entrenamiento", () => {
  const rows = [
    row({ id: "a", sessionId: "base", lineage: SQUAT, weight: 40, trainedAt: "2026-12-01T20:00:00.000Z" }),
    row({ id: "b", sessionId: "foreign", lineage: SQUAT, weight: 200, trainedAt: "2026-12-03T20:00:00.000Z", userId: OTHER_USER }),
    row({ id: "c", sessionId: "skipped", lineage: SQUAT, weight: 150, trainedAt: "2026-12-03T21:00:00.000Z", status: "skipped" }),
    row({ id: "d", sessionId: "deleted", lineage: SQUAT, weight: 160, trainedAt: "2026-12-03T22:00:00.000Z", deletedAt: "2026-12-03T23:00:00.000Z" }),
    row({ id: "e", sessionId: "after-start", lineage: SQUAT, weight: 170, trainedAt: "2026-12-04T21:00:00.000Z" }),
  ];

  assert.deepEqual(
    selectLatestExerciseWeightsByLineage(rows, {
      userId: USER,
      exerciseLineageIds: [SQUAT],
      beforeTimestamp: "2026-12-04T20:30:00.000Z",
    }),
    { [SQUAT]: 40 },
  );
});

test("sin lineages válidos devuelve un mapa vacío", () => {
  assert.deepEqual(
    selectLatestExerciseWeightsByLineage([], { userId: USER, exerciseLineageIds: ["", "no-uuid"] }),
    {},
  );
});
