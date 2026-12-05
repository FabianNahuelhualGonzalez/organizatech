import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { ExerciseTemplate } from "@/lib/progress/types";
import type { AdvancedWorkoutCaptureSet, AdvancedWorkoutExerciseCapture } from "@/lib/training/advanced-workout-execution-contract";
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
    "S1 · Drop set",
    "Una sola serie larga: sin descanso entre pasos",
    "15 reps",
    "Bajada 1",
    "60 kg · Objetivo 6 reps",
    "↓ sin descanso · baja a 60 kg",
    "40 kg · al fallo",
    "Serie actual",
    "¿Cómo se hace un drop set?",
    "de 22 repeticiones",
    "PESO MÁX.",
    "Completa las series",
  ]) assert.ok(markup.includes(copy), `falta: ${copy}`);
  assert.match(markup, /<strong>15<\/strong>/);
  assert.match(markup, /aria-label="KG de la bajada 1 de la serie 1"/);
  assert.match(markup, />KG</);
  assert.match(markup, />REPS</);
  assert.doesNotMatch(markup, /Llegué al fallo|type="checkbox"/, "el fallo se completa anotando kg y reps");
  assert.doesNotMatch(markup, /role="img"/, "la guía del método inicia cerrada");
  assert.doesNotMatch(markup, /Repeticiones por serie/, "la grilla lineal no se mezcla con la captura por serie");
});

test("un ejercicio lineal conserva la captura histórica sin cambios", () => {
  const markup = render(null);
  assert.ok(markup.includes("Objetivo 2 × 8 × 80 kg"));
  assert.ok(markup.includes("Repeticiones por serie"));
  assert.ok(markup.includes(">PESO<"));
  assert.doesNotMatch(markup, /Llegué al fallo|¿Cómo se hace|Serie actual/);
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

const pyramidCapture: AdvancedWorkoutCaptureSet[] = [
  { id: "p1", targetKg: 20, targetReps: 10, toFailure: false, kg: "20", reps: "10", completed: true, reachedFailure: false, drops: [] },
  { id: "p2", targetKg: 22, targetReps: 8, toFailure: false, kg: "", reps: "", completed: false, reachedFailure: false, drops: [] },
  { id: "p3", targetKg: 24.5, targetReps: 6, toFailure: false, kg: "", reps: "", completed: false, reachedFailure: false, drops: [] },
];

test("la pirámide marca serie hecha y actual, y muestra la diferencia entre series", () => {
  const markup = render({ technique: "ascending", capture: { ...capture, sets: pyramidCapture } });
  for (const copy of [
    "Pirámide ascendente · 3 series",
    "¿Cómo se hace una pirámide ascendente?",
    "✓ Realizado",
    "Serie actual",
    "↑ +2 kg · −2 reps",
    "↑ +2,5 kg · −2 reps",
    'placeholder="24,5"',
    'placeholder="6"',
  ]) assert.ok(markup.includes(copy), `falta: ${copy}`);
  assert.match(markup, /data-state="done"[\s\S]*data-state="current"[\s\S]*data-state="pending"/);
  assert.doesNotMatch(markup, /Series normales|Serie final/);
});

test("el drop set separa series normales de la serie final", () => {
  const sets: AdvancedWorkoutCaptureSet[] = [
    { ...pyramidCapture[0], id: "n1", targetKg: 20 },
    {
      id: "f1", targetKg: 20, targetReps: 10, toFailure: true, kg: "20", reps: "9", completed: true, reachedFailure: false,
      drops: [
        { id: "b1", targetKg: 16, targetReps: 8, kg: "16", reps: "8", completed: true },
        { id: "b2", targetKg: 12.5, targetReps: 8, kg: "12,5", reps: "", completed: false },
      ],
    },
  ];
  const markup = render({ technique: "drop_set", capture: { ...capture, sets } });
  for (const copy of [
    "Series normales",
    "Serie final",
    "Al fallo",
    "20 kg · Haz todas las que puedas",
    "Bajada 2",
    "↓ sin descanso · baja a 12,5 kg",
    'value="12,5"',
    "17 reps",
  ]) assert.ok(markup.includes(copy), `falta: ${copy}`);
});


test("cada serie y bajada compara lo anotado con su plan: verde sobre, ámbar bajo", () => {
  const sets: AdvancedWorkoutCaptureSet[] = [
    { id: "q1", targetKg: 20, targetReps: 10, toFailure: false, kg: "23", reps: "", completed: false, reachedFailure: false, drops: [] },
    { id: "q2", targetKg: 22, targetReps: 8, toFailure: false, kg: "22", reps: "6", completed: true, reachedFailure: false, drops: [] },
    {
      id: "q3", targetKg: 20, targetReps: 10, toFailure: true, kg: "18", reps: "12", completed: true, reachedFailure: false,
      drops: [{ id: "q3d", targetKg: 12.5, targetReps: 8, kg: "12,5", reps: "9", completed: true }],
    },
    { id: "q4", targetKg: 24, targetReps: 6, toFailure: false, kg: "24", reps: "6", completed: true, reachedFailure: false, drops: [] },
  ];
  const markup = render({ technique: "ascending", capture: { ...capture, sets } });
  for (const [copy, tone] of [
    ["+3 kg sobre el plan", "above"],
    ["2 reps menos", "below"],
    ["−2 kg bajo el plan", "below"],
    ["1 rep más", "above"],
  ] as const) assert.ok(markup.includes(`data-tone="${tone}">${copy}<`), `falta: ${copy} (${tone})`);
  assert.doesNotMatch(markup, /12 reps|reps más<\/span>[\s\S]*Al fallo/, "al fallo no compara reps");
  assert.doesNotMatch(markup, /0 kg (sobre|bajo)|0 reps/, "igual al plan no muestra diferencia");
});
