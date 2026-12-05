import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { ExerciseTemplate } from "@/lib/progress/types";
import type { AdvancedWorkoutExerciseCapture } from "@/lib/training/advanced-workout-execution-contract";
import { buildExerciseLastObservationPresentation } from "@/lib/training/exercise-last-observation-presentation";
import { buildExerciseLastPerformancePresentation } from "@/lib/training/exercise-last-performance-presentation";

const requireComponent = createRequire(import.meta.url);
const previousCssLoader = requireComponent.extensions[".css"];
requireComponent.extensions[".css"] = (module, filename) => {
  module.exports = Object.fromEntries([...readFileSync(filename, "utf8").matchAll(/\.([a-zA-Z][\w-]*)/g)]
    .map((match) => [match[1], match[1]]));
};
const { ExerciseRegistrationSheet } = requireComponent("./components/ExerciseRegistrationSheet.tsx") as typeof import("./components/ExerciseRegistrationSheet");
const { ExerciseTechniqueComparison } = requireComponent("../../ui/data-display/exercise-technique-comparison.tsx") as typeof import("@/ui/data-display/exercise-technique-comparison");
if (previousCssLoader) requireComponent.extensions[".css"] = previousCssLoader;
else delete requireComponent.extensions[".css"];

const exercise: ExerciseTemplate = {
  id: "hip-thrust",
  routine: "Piernas",
  day: "Viernes",
  name: "Hip thrust",
  targetSets: 2,
  targetReps: 8,
  baseWeight: 80,
};

const capture: AdvancedWorkoutExerciseCapture = {
  sets: [
    {
      id: "s1",
      targetKg: 80,
      targetReps: 8,
      toFailure: false,
      kg: "80",
      reps: "8",
      completed: true,
      reachedFailure: false,
      drops: [{ id: "d1", targetKg: 60, targetReps: 6, kg: "60", reps: "7", completed: true }],
    },
    {
      id: "s2",
      targetKg: 40,
      targetReps: 8,
      toFailure: true,
      kg: "",
      reps: "",
      completed: false,
      reachedFailure: false,
      drops: [],
    },
  ],
  summary: { completedReps: 15, targetReps: 22, completedSets: 1, totalSets: 2, topKg: 80 },
  lastExecution: {
    performedOn: "2026-11-28",
    rows: [
      { key: "set-0", kind: "set", label: "S1", value: "8 × 80 kg", reachedFailure: false },
      { key: "set-0-drop-0", kind: "drop", label: "↓ Drop", value: "6 × 60 kg", reachedFailure: false },
      { key: "set-1", kind: "set", label: "S2", value: "9 × 40 kg · fallo ✓", reachedFailure: true },
    ],
    totalReps: 23,
    topKg: 80,
  },
  updateValue: () => undefined,
};

function render(
  techniqueCapture: Parameters<typeof ExerciseRegistrationSheet>[0]["techniqueCapture"],
  openReferencePanel: "history" | null = null,
) {
  return renderToStaticMarkup(createElement(ExerciseRegistrationSheet, {
    exercise,
    exerciseIndex: 2,
    exerciseCount: 5,
    draft: { weight: "80", rir: "", reps: [8, ""], registered: false, observation: "" },
    registrationComplete: false,
    registrationCommit: null,
    isBusy: false,
    performancePresentation: buildExerciseLastPerformancePresentation({
      planned: { targetSets: 2, targetReps: 8, baseWeight: 80 },
      latest: null,
      loading: false,
      error: "",
    }),
    latestExercisePerformance: null,
    performanceStatus: "ready",
    observationPresentation: buildExerciseLastObservationPresentation({
      observation: null,
      loading: false,
      error: "",
      hasQueried: true,
    }),
    observationValue: "",
    retryExerciseHistory: () => undefined,
    openReferencePanel,
    onToggleReferencePanel: () => undefined,
    onWeightChange: () => undefined,
    onRepetitionsChange: () => undefined,
    onObservationChange: () => undefined,
    onCommitRegistration: () => undefined,
    onClose: () => undefined,
    techniqueCapture,
  }));
}

test("la hoja muestra cada serie con su objetivo, drops, fallo y total con drops", () => {
  const markup = render({ technique: "drop_set", capture });
  for (const copy of [
    "Drop set · 2 series",
    "Serie · objetivo",
    "80 kg × 8",
    "↓ Drop 1 · 60 × 6",
    "40 kg · al fallo",
    "Llegué al fallo",
    "de 22 repeticiones",
    "PESO MÁX.",
    "Completa las series",
  ]) assert.ok(markup.includes(copy), `falta: ${copy}`);
  assert.match(markup, /<strong>15<\/strong>/);
  assert.match(markup, /aria-label="KG del drop 1 de la serie 1"/);
  assert.doesNotMatch(markup, /Repeticiones por serie/, "la grilla lineal no se mezcla con la captura por serie");
});

test("un ejercicio lineal conserva la captura histórica sin cambios", () => {
  const markup = render(null);
  assert.ok(markup.includes("Objetivo 2 × 8 × 80 kg"));
  assert.ok(markup.includes("Repeticiones por serie"));
  assert.ok(markup.includes(">PESO<"));
  assert.doesNotMatch(markup, /Serie · objetivo|Llegué al fallo/);
});

test("el registro de la semana pasada muestra series, drops, fallo y total con drops", () => {
  const markup = render({ technique: "drop_set", capture }, "history");
  for (const copy of [
    "ÚLTIMO REGISTRO · 28-11-2026",
    "↓ Drop",
    "6 × 60 kg",
    "9 × 40 kg · fallo ✓",
    "Total con drops: 23 reps · máx. 80 kg",
  ]) assert.ok(markup.includes(copy), `falta: ${copy}`);
  assert.match(markup, /data-kind="drop"/);
});

test("sin ejecución por serie el registro anterior conserva la vista histórica", () => {
  const markup = render({ technique: "drop_set", capture: { ...capture, lastExecution: null } }, "history");
  assert.doesNotMatch(markup, /Total con drops/);
  assert.ok(markup.includes("DETALLE DE SERIES") || markup.includes("sheetHistoryRows"));
});

test("la tabla Serie | Plan | Último intercala drops y marca el fallo alcanzado", () => {
  const markup = renderToStaticMarkup(createElement(ExerciseTechniqueComparison, {
    exercise: {
      dayCode: "monday", routineName: "Piernas", dayOrder: 0, order: 0,
      lineageId: "22222222-2222-4222-8222-222222222222", name: "Hip thrust", technique: "drop_set",
      plan: [
        { targetReps: 8, targetKg: 80, toFailure: false, drops: [{ targetReps: 6, targetKg: 60 }] },
        { targetReps: 8, targetKg: 40, toFailure: true, drops: [] },
      ],
      last: {
        performedOn: "2026-11-28",
        sets: [
          { completed: true, reps: 8, kg: 82.5, reachedFailure: false, plannedToFailure: false, targetReps: 8, targetKg: 80,
            drops: [{ completed: true, reps: 7, kg: 60, targetReps: 6, targetKg: 60 }] },
          { completed: true, reps: 11, kg: 40, reachedFailure: true, plannedToFailure: true, targetReps: 8, targetKg: 40, drops: [] },
        ],
      },
      firstTopKg: 75,
    },
  }));
  for (const copy of ["<th>Plan</th>", "8 × 80 kg", "↓ Drop", "6 × 60 kg", "7 × 60 kg", "Fallo · 40 kg", "11 × 40 kg", "82,5 kg", 'aria-label="llegó al fallo"']) {
    assert.ok(markup.includes(copy), `falta: ${copy}`);
  }
  assert.match(markup, /data-kind="drop"/);
});
