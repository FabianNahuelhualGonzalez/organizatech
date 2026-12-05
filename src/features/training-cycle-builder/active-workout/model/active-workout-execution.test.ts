import assert from "node:assert/strict";
import test from "node:test";

import {
  buildRecordOwnTrainingCycleExecutionPayload,
  createTrainingCycleExecutionDraft,
  getTrainingCycleExecutionExerciseDraft,
  projectTrainingCycleCaptureToLegacyDraft,
  requiresTrainingCycleSetCapture,
  resolveAdvancedWorkoutPlan,
  resolveAdvancedWorkoutVideoReferences,
  seedTrainingCycleExecutionDraftFromLegacy,
  summarizeTrainingCycleExecutionCapture,
  TrainingCycleExecutionPayloadError,
  updateTrainingCycleExecutionCaptureValue,
  updateTrainingCycleExecutionDrop,
  updateTrainingCycleExecutionSet,
  type AdvancedWorkoutExecutionContext,
} from "@/features/training-cycle-builder/active-workout/model/active-workout-execution";
import { mapUiExecutionToRpc } from "@/features/training-cycle-builder/data/training-cycle-rpc-mappers";
import type { TrainingCycleRpcSnapshot } from "@/features/training-cycle-builder/data/training-cycle-rpc-types";
import type { ExerciseTemplate } from "@/lib/progress/types";

function uuid(value: number) {
  return `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;
}

const USER_ID = uuid(1);
const CYCLE_ID = uuid(2);
const SNAPSHOT_ID = uuid(3);
const DAY_ID = uuid(4);
const LEGACY_DAY_ID = uuid(5);
const EXERCISE_A_ID = uuid(6);
const EXERCISE_B_ID = uuid(7);
const LEGACY_EXERCISE_A_ID = uuid(8);
const LEGACY_EXERCISE_B_ID = uuid(9);
const LINEAGE_A_ID = uuid(10);
const LINEAGE_B_ID = uuid(11);
const SET_A_ID = uuid(12);
const SET_B_ID = uuid(13);
const DROP_B_ID = uuid(14);

function snapshot(
  videoUrl: string | null = "https://www.youtube.com/watch?v=ABCdef12345",
): TrainingCycleRpcSnapshot {
  return {
    cycleId: CYCLE_ID,
    portalScope: "usuario",
    cycleNumber: 1,
    goal: "strength",
    startDate: "2026-08-01",
    endDate: "2026-09-01",
    status: "active",
    daysUntilEnd: 3,
    version: 2,
    snapshotId: SNAPSHOT_ID,
    extensionCount: 0,
    sourceDraftId: null,
    sourceCycleId: null,
    closedAt: null,
    closedReason: null,
    createdAt: "2026-08-01T12:00:00.000Z",
    updatedAt: "2026-08-20T12:00:00.000Z",
    plan: {
      days: [{
        snapshotId: DAY_ID,
        day: "monday",
        name: "Día A",
        order: 0,
        legacyCycleDayId: LEGACY_DAY_ID,
        exercises: [
          {
            snapshotId: EXERCISE_B_ID,
            source: { kind: "catalog", id: uuid(21) },
            exerciseLineageId: LINEAGE_B_ID,
            name: "Nombre repetido",
            muscleGroup: "dorsal",
            order: 1,
            technique: "drop_set",
            videoUrl: null,
            legacyCycleExerciseId: LEGACY_EXERCISE_B_ID,
            sets: [{
              snapshotId: SET_B_ID,
              order: 0,
              targetReps: 8,
              targetKg: 80,
              toFailure: false,
              drops: [{ snapshotId: DROP_B_ID, order: 0, kg: 60, reps: 6 }],
            }],
          },
          {
            snapshotId: EXERCISE_A_ID,
            source: { kind: "catalog", id: uuid(20) },
            exerciseLineageId: LINEAGE_A_ID,
            name: "Nombre repetido",
            muscleGroup: "pectoral",
            order: 0,
            technique: "linear",
            videoUrl,
            legacyCycleExerciseId: LEGACY_EXERCISE_A_ID,
            sets: [{
              snapshotId: SET_A_ID,
              order: 0,
              targetReps: 10,
              targetKg: 70,
              toFailure: false,
              drops: [],
            }],
          },
        ],
      }],
    },
  };
}

function exercise(input: {
  id: string;
  lineage: string;
  name: string;
}): ExerciseTemplate {
  return {
    id: input.id,
    cycleId: CYCLE_ID,
    cycleDayId: LEGACY_DAY_ID,
    trainingCycleExerciseId: input.id,
    exerciseLineageId: input.lineage,
    routine: "Día A",
    day: "Lunes",
    name: input.name,
    targetSets: 1,
    targetReps: 10,
    baseWeight: 70,
  };
}

const exercises = [
  exercise({ id: LEGACY_EXERCISE_B_ID, lineage: LINEAGE_B_ID, name: "Nombre A" }),
  exercise({ id: LEGACY_EXERCISE_A_ID, lineage: LINEAGE_A_ID, name: "Nombre B" }),
];

function videoInput(overrides: Partial<Parameters<typeof resolveAdvancedWorkoutVideoReferences>[0]> = {}) {
  return {
    enabled: true,
    userId: USER_ID,
    storageScope: `supabase:${USER_ID}` as const,
    snapshot: snapshot(),
    exercises,
    ...overrides,
  };
}

function context(value = snapshot()): AdvancedWorkoutExecutionContext {
  return {
    storageScope: `supabase:${USER_ID}`,
    snapshot: value,
    workoutAttemptId: uuid(30),
    performedAt: "2026-08-29T15:00:00.000-04:00",
    onPayloadReady: () => undefined,
  };
}

function resolvedPlan(value = snapshot()) {
  const result = resolveAdvancedWorkoutPlan({ context: context(value), exercises });
  assert.equal(result.kind, "advanced");
  return result.plan;
}

test("resuelve sólo por legacyCycleExerciseId y conserva linajes/órdenes snapshot", () => {
  const plan = resolvedPlan();
  assert.deepEqual(
    plan.exercises.map(({ legacyExercise, plan: exercisePlan }) => ({
      legacyId: legacyExercise.id,
      planId: exercisePlan.snapshotId,
      lineage: exercisePlan.exerciseLineageId,
      order: exercisePlan.order,
    })),
    [
      { legacyId: LEGACY_EXERCISE_A_ID, planId: EXERCISE_A_ID, lineage: LINEAGE_A_ID, order: 0 },
      { legacyId: LEGACY_EXERCISE_B_ID, planId: EXERCISE_B_ID, lineage: LINEAGE_B_ID, order: 1 },
    ],
  );

  const sameNamesWrongId = exercises.map((item, index) => ({
    ...item,
    id: uuid(100 + index),
    trainingCycleExerciseId: uuid(100 + index),
    name: "Nombre repetido",
  }));
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({ context: context(), exercises: sameNamesWrongId }),
    { kind: "legacy" },
  );
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({
      context: context(),
      exercises: [{ ...exercises[0], exerciseLineageId: uuid(500) }, exercises[1]],
    }),
    { kind: "legacy" },
  );
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({
      context: context(),
      exercises: [{ ...exercises[0], targetSets: 2 }, exercises[1]],
    }),
    { kind: "legacy" },
  );
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({
      context: { ...context(), onPayloadReady: undefined } as unknown as AdvancedWorkoutExecutionContext,
      exercises,
    }),
    { kind: "legacy" },
  );
});

test("video sólo queda disponible para una URL YouTube allowlisted y el snapshot alterado falla cerrado", () => {
  assert.equal(resolvedPlan().exercises[0].plan.safeVideoUrl, "https://www.youtube.com/watch?v=ABCdef12345");
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({
      context: context(snapshot("https://evil.example.com/video/ABCdef12345")),
      exercises,
    }),
    { kind: "legacy" },
  );
});

test("un ciclo activado conserva la referencia de video aunque la captura avanzada caiga a legacy", () => {
  const visibleExercises = [exercises[1]];
  assert.deepEqual(
    resolveAdvancedWorkoutPlan({ context: context(), exercises: visibleExercises }),
    { kind: "legacy" },
    "la captura completa falla cerrado si el conjunto visible no coincide con el snapshot",
  );

  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ exercises: visibleExercises })),
    [{
      exerciseId: LEGACY_EXERCISE_A_ID,
      safeVideoUrl: "https://www.youtube.com/watch?v=ABCdef12345",
    }],
    "la acción segura del ejercicio visible no debe desaparecer con el fallback legacy",
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({
      snapshot: snapshot("https://evil.example.com/video/ABCdef12345"),
      exercises: visibleExercises,
    })),
    [],
    "un snapshot alterado nunca publica enlaces",
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ snapshot: snapshot(null) })),
    [],
    "un ejercicio sin video no publica una acción vacía",
  );
});

test("el video no depende del intento avanzado y falla cerrado sin bridges legacy", () => {
  const sourceSnapshot = snapshot();
  const withoutLegacyBridge: TrainingCycleRpcSnapshot = {
    ...sourceSnapshot,
    plan: {
      days: sourceSnapshot.plan.days.map((day) => ({
        ...day,
        legacyCycleDayId: null,
        exercises: day.exercises.map((item) => ({ ...item, legacyCycleExerciseId: null })),
      })),
    },
  };
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({
      snapshot: withoutLegacyBridge,
      exercises: [exercises[1]],
    })),
    [],
    "sin IDs puente no existe identidad de ejercicio suficiente para publicar el enlace",
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ exercises: [{
      ...exercises[1],
      id: uuid(200),
      trainingCycleExerciseId: uuid(200),
    }] })),
    [],
    "IDs visibles arbitrarios nunca sustituyen al ID de ejercicio del snapshot",
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ snapshot: null, exercises: [exercises[1]] })),
    [],
  );
});

test("el video desaparece al deshabilitar la identidad aunque sobreviva un snapshot stale", () => {
  assert.equal(resolveAdvancedWorkoutVideoReferences(videoInput()).length, 1);
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ enabled: false })),
    [],
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ userId: uuid(99) })),
    [],
    "el scope Supabase debe pertenecer a la identidad activa",
  );
  assert.deepEqual(
    resolveAdvancedWorkoutVideoReferences(videoInput({ storageScope: "demo" })),
    [],
  );
});

test("la captura histórica alimenta el draft avanzado sin inventar drops y es idempotente", () => {
  const draft = createTrainingCycleExecutionDraft(resolvedPlan(), 100);
  const synced = seedTrainingCycleExecutionDraftFromLegacy(draft, {
    [LEGACY_EXERCISE_A_ID]: {
      weight: "72,5",
      reps: [9],
      rir: "",
      registered: true,
      observation: "",
    },
    [LEGACY_EXERCISE_B_ID]: {
      weight: "80",
      reps: [8],
      rir: "",
      registered: true,
      observation: "",
    },
  });
  assert.equal(seedTrainingCycleExecutionDraftFromLegacy(synced, {
    [LEGACY_EXERCISE_A_ID]: { weight: "72,5", reps: [9], rir: "", registered: true, observation: "" },
    [LEGACY_EXERCISE_B_ID]: { weight: "80", reps: [8], rir: "", registered: true, observation: "" },
  }), synced);
  assert.deepEqual(synced.exercises.map((item) => item.sets[0]), [
    {
      planSetId: SET_A_ID,
      order: 0,
      completed: true,
      reps: "9",
      kg: "72,5",
      reachedFailure: false,
      drops: [],
    },
    {
      planSetId: SET_B_ID,
      order: 0,
      completed: true,
      reps: "8",
      kg: "80",
      reachedFailure: false,
      drops: [{
        planDropId: DROP_B_ID,
        order: 0,
        completed: false,
        reps: "",
        kg: "",
      }],
    },
  ]);
});

test("la captura por serie deriva completitud, suma drops y proyecta el peso más alto", () => {
  const plan = resolvedPlan();
  const [linear, dropSet] = plan.exercises;
  assert.equal(requiresTrainingCycleSetCapture(linear.plan), false);
  assert.equal(requiresTrainingCycleSetCapture(dropSet.plan), true);

  const update = (
    current: ReturnType<typeof createTrainingCycleExecutionDraft>,
    planDropId: string | null,
    patch: Parameters<typeof updateTrainingCycleExecutionCaptureValue>[1]["patch"],
  ) => updateTrainingCycleExecutionCaptureValue(current, {
    planExerciseId: EXERCISE_B_ID,
    planSetId: SET_B_ID,
    planDropId,
    patch,
    updatedAt: 200,
  });

  let draft = createTrainingCycleExecutionDraft(plan, 100);
  draft = update(draft, DROP_B_ID, { reps: "6", kg: "60" });
  let exercise = getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!;
  assert.equal(exercise.sets[0].drops[0].completed, false, "un drop no cuenta sin su serie principal");

  draft = update(draft, null, { reps: "8" });
  draft = update(draft, null, { reachedFailure: true });
  exercise = getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!;
  assert.equal(exercise.sets[0].completed, false);
  assert.equal(exercise.sets[0].reachedFailure, false, "el fallo exige una serie completa");

  draft = update(draft, null, { kg: "82,5" });
  draft = update(draft, null, { reachedFailure: true });
  exercise = getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!;
  assert.equal(exercise.sets[0].completed, true);
  assert.equal(exercise.sets[0].reachedFailure, true);
  assert.equal(exercise.sets[0].drops[0].completed, true, "el drop se completa al completar la serie");
  assert.equal(update(draft, null, { reps: "abc" }), draft, "valores inválidos no cambian el draft");
  assert.equal(update(draft, null, { reps: "8" }), draft, "un patch idéntico es idempotente");

  assert.deepEqual(summarizeTrainingCycleExecutionCapture(dropSet.plan, exercise), {
    completedReps: 14,
    targetReps: 14,
    completedSets: 1,
    totalSets: 1,
    topKg: 82.5,
  });
  assert.deepEqual(projectTrainingCycleCaptureToLegacyDraft(exercise), { weight: "82,5", reps: [8] });

  draft = update(draft, null, { kg: "" });
  exercise = getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!;
  assert.equal(exercise.sets[0].drops[0].completed, false);
  assert.deepEqual(projectTrainingCycleCaptureToLegacyDraft(exercise), { weight: "", reps: [""] });
});

test("el kg acepta decimales con coma mientras se escriben (12 → 12, → 12,5)", () => {
  const plan = resolvedPlan();
  const update = (
    current: ReturnType<typeof createTrainingCycleExecutionDraft>,
    patch: Parameters<typeof updateTrainingCycleExecutionCaptureValue>[1]["patch"],
    planDropId: string | null = null,
  ) => updateTrainingCycleExecutionCaptureValue(current, {
    planExerciseId: EXERCISE_B_ID,
    planSetId: SET_B_ID,
    planDropId,
    patch,
    updatedAt: 200,
  });
  let draft = createTrainingCycleExecutionDraft(plan, 100);
  for (const step of ["1", "12", "12,", "12,5"]) {
    draft = update(draft, { kg: step });
    assert.equal(getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!.sets[0].kg, step);
  }
  draft = update(draft, { kg: "7." }, DROP_B_ID);
  assert.equal(getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!.sets[0].drops[0].kg, "7.");
  assert.equal(update(draft, { kg: "12,5," }), draft, "dos separadores siguen siendo inválidos");

  draft = update(draft, { kg: "12," });
  draft = update(draft, { reps: "8" });
  const exercise = getTrainingCycleExecutionExerciseDraft(draft, EXERCISE_B_ID)!;
  assert.equal(exercise.sets[0].completed, true, "un separador final cuenta como entero");
  assert.equal(summarizeTrainingCycleExecutionCapture(plan.exercises[1].plan, exercise).topKg, 12);
});

test("legacy sólo recupera la captura por serie mientras está vacía", () => {
  const plan = resolvedPlan();
  const setCapturePlanExerciseIds = new Set([EXERCISE_B_ID]);
  const legacy = {
    [LEGACY_EXERCISE_B_ID]: { weight: "80", reps: [8] as Array<number | "">, rir: "", registered: false, observation: "" },
  };
  const seeded = seedTrainingCycleExecutionDraftFromLegacy(
    createTrainingCycleExecutionDraft(plan, 100),
    legacy,
    { setCapturePlanExerciseIds },
  );
  assert.equal(getTrainingCycleExecutionExerciseDraft(seeded, EXERCISE_B_ID)!.sets[0].kg, "80");

  const edited = updateTrainingCycleExecutionCaptureValue(seeded, {
    planExerciseId: EXERCISE_B_ID,
    planSetId: SET_B_ID,
    planDropId: DROP_B_ID,
    patch: { reps: "6", kg: "60" },
    updatedAt: 300,
  });
  const resynced = seedTrainingCycleExecutionDraftFromLegacy(
    edited,
    { [LEGACY_EXERCISE_B_ID]: { ...legacy[LEGACY_EXERCISE_B_ID], weight: "70" } },
    { setCapturePlanExerciseIds },
  );
  assert.equal(resynced, edited, "la proyección legacy nunca pisa valores capturados por serie");
});

test("borrador y payload conservan todos los IDs; gateway recibe órdenes RPC canónicas", () => {
  const plan = resolvedPlan();
  let draft = createTrainingCycleExecutionDraft(plan, 100);
  draft = updateTrainingCycleExecutionSet(draft, {
    planExerciseId: EXERCISE_A_ID,
    planSetId: SET_A_ID,
    patch: { completed: true, reps: "9", kg: "72,5", reachedFailure: true },
    updatedAt: 101,
  });
  draft = updateTrainingCycleExecutionSet(draft, {
    planExerciseId: EXERCISE_B_ID,
    planSetId: SET_B_ID,
    patch: { completed: true, reps: "8", kg: "80" },
    updatedAt: 102,
  });
  draft = updateTrainingCycleExecutionDrop(draft, {
    planExerciseId: EXERCISE_B_ID,
    planSetId: SET_B_ID,
    planDropId: DROP_B_ID,
    patch: { completed: true, reps: "6", kg: "60" },
    updatedAt: 103,
  });

  const payload = buildRecordOwnTrainingCycleExecutionPayload({ plan, draft });
  const retryPayload = buildRecordOwnTrainingCycleExecutionPayload({ plan, draft });
  assert.deepEqual(retryPayload, payload);
  assert.deepEqual(payload.execution.exercises.map((exercise) => exercise.order), [1, 2]);
  assert.deepEqual(mapUiExecutionToRpc(payload.execution), {
    dayId: DAY_ID,
    exercises: [
      {
        planExerciseId: EXERCISE_A_ID,
        order: 0,
        sets: [{
          planSetId: SET_A_ID,
          order: 0,
          completed: true,
          reps: 9,
          kg: 72.5,
          reachedFailure: true,
          drops: [],
        }],
      },
      {
        planExerciseId: EXERCISE_B_ID,
        order: 1,
        sets: [{
          planSetId: SET_B_ID,
          order: 0,
          completed: true,
          reps: 8,
          kg: 80,
          reachedFailure: false,
          drops: [{
            planDropId: DROP_B_ID,
            order: 0,
            completed: true,
            reps: 6,
            kg: 60,
          }],
        }],
      },
    ],
  });
  assert.deepEqual(Object.keys(payload).sort(), ["cycleId", "execution", "expectedVersion", "performedAt"]);
  assert.doesNotMatch(JSON.stringify(payload), /user_id|owner_id|profile_id|requestId|portalScope/);
  assert.equal(Object.isFrozen(payload), true);
});

test("builder falla cerrado ante resultados incompletos o estructura ajena al snapshot", () => {
  const plan = resolvedPlan();
  let draft = createTrainingCycleExecutionDraft(plan, 100);
  draft = updateTrainingCycleExecutionSet(draft, {
    planExerciseId: EXERCISE_A_ID,
    planSetId: SET_A_ID,
    patch: { completed: true },
    updatedAt: 101,
  });
  assert.throws(
    () => buildRecordOwnTrainingCycleExecutionPayload({ plan, draft }),
    TrainingCycleExecutionPayloadError,
  );

  const validDraft = createTrainingCycleExecutionDraft(plan, 102);
  const exerciseDraft = getTrainingCycleExecutionExerciseDraft(validDraft, EXERCISE_A_ID);
  assert.ok(exerciseDraft);
  const tampered = {
    ...validDraft,
    exercises: validDraft.exercises.map((item) => item.planExerciseId === EXERCISE_A_ID
      ? { ...item, exerciseLineageId: uuid(999) }
      : item),
  };
  assert.throws(
    () => buildRecordOwnTrainingCycleExecutionPayload({ plan, draft: tampered }),
    TrainingCycleExecutionPayloadError,
  );
});
