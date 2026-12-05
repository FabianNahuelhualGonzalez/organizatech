/**
 * Detalle por ejercicio de un ciclo (método, plan por serie y última ejecución con drops y fallo).
 * Alumno y coach reciben la misma forma desde sus RPC de lectura y comparten este parser estricto.
 */

export type CycleExerciseTechnique = "linear" | "ascending" | "descending" | "drop_set" | "failure";

const TECHNIQUES: readonly CycleExerciseTechnique[] = ["linear", "ascending", "descending", "drop_set", "failure"];

export interface CycleExercisePlanDrop { readonly targetReps: number; readonly targetKg: number }
export interface CycleExercisePlanSet {
  readonly targetReps: number;
  readonly targetKg: number;
  readonly toFailure: boolean;
  readonly drops: readonly CycleExercisePlanDrop[];
}
export interface CycleExerciseActualDrop {
  readonly completed: boolean;
  readonly reps: number | null;
  readonly kg: number | null;
  readonly targetReps: number;
  readonly targetKg: number;
}
export interface CycleExerciseActualSet extends CycleExerciseActualDrop {
  readonly reachedFailure: boolean;
  readonly plannedToFailure: boolean;
  readonly drops: readonly CycleExerciseActualDrop[];
}
export interface CycleExerciseLastExecution {
  readonly performedOn: string;
  readonly sets: readonly CycleExerciseActualSet[];
}
export interface CycleExerciseDetail {
  readonly dayCode: string;
  readonly routineName: string;
  readonly dayOrder: number;
  readonly order: number;
  readonly lineageId: string;
  readonly name: string;
  readonly technique: CycleExerciseTechnique;
  readonly plan: readonly CycleExercisePlanSet[];
  readonly last: CycleExerciseLastExecution | null;
  readonly firstTopKg: number | null;
}
export interface CycleExerciseDetails {
  readonly cycleId: string;
  readonly exercises: readonly CycleExerciseDetail[];
}

export class CycleExerciseDetailsParseError extends Error {
  constructor(message = "Detalle de ejercicios inválido") {
    super(message);
    this.name = "CycleExerciseDetailsParseError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(): never {
  throw new CycleExerciseDetailsParseError();
}
function obj(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail();
  const record = value as Record<string, unknown>;
  const actual = Object.keys(record);
  if (actual.length !== keys.length || !keys.every((key) => actual.includes(key))) fail();
  return record;
}
function arr(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail();
  return value;
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string" || value.length > max) fail();
  return value;
}
function int(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) fail();
  return value;
}
function kg(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 99_999.99) fail();
  return value;
}
function bool(value: unknown): boolean {
  if (typeof value !== "boolean") fail();
  return value;
}
function nullable<T>(value: unknown, parse: (value: unknown) => T): T | null {
  return value === null ? null : parse(value);
}

function parsePlanSet(value: unknown): CycleExercisePlanSet {
  const row = obj(value, ["targetReps", "targetKg", "toFailure", "drops"]);
  return {
    targetReps: int(row.targetReps, 1, 1_000),
    targetKg: kg(row.targetKg),
    toFailure: bool(row.toFailure),
    drops: arr(row.drops, 8).map((drop) => {
      const item = obj(drop, ["targetReps", "targetKg"]);
      return { targetReps: int(item.targetReps, 1, 1_000), targetKg: kg(item.targetKg) };
    }),
  };
}

function parseActualDrop(value: unknown): CycleExerciseActualDrop {
  const row = obj(value, ["completed", "reps", "kg", "targetReps", "targetKg"]);
  return {
    completed: bool(row.completed),
    reps: nullable(row.reps, (item) => int(item, 0, 1_000)),
    kg: nullable(row.kg, kg),
    targetReps: int(row.targetReps, 1, 1_000),
    targetKg: kg(row.targetKg),
  };
}

function parseActualSet(value: unknown): CycleExerciseActualSet {
  const row = obj(value, [
    "completed", "reps", "kg", "reachedFailure", "plannedToFailure", "targetReps", "targetKg", "drops",
  ]);
  return {
    completed: bool(row.completed),
    reps: nullable(row.reps, (item) => int(item, 0, 1_000)),
    kg: nullable(row.kg, kg),
    reachedFailure: bool(row.reachedFailure),
    plannedToFailure: bool(row.plannedToFailure),
    targetReps: int(row.targetReps, 1, 1_000),
    targetKg: kg(row.targetKg),
    drops: arr(row.drops, 8).map(parseActualDrop),
  };
}

function parseExercise(value: unknown): CycleExerciseDetail {
  const row = obj(value, [
    "dayCode", "routineName", "dayOrder", "order", "lineageId", "name", "technique", "plan", "last", "firstTopKg",
  ]);
  const technique = row.technique;
  if (typeof technique !== "string" || !TECHNIQUES.includes(technique as CycleExerciseTechnique)) fail();
  const lineageId = text(row.lineageId, 36);
  if (!UUID.test(lineageId)) fail();
  return {
    dayCode: text(row.dayCode, 32),
    routineName: text(row.routineName, 120),
    dayOrder: int(row.dayOrder, 0, 100),
    order: int(row.order, 0, 500),
    lineageId,
    name: text(row.name, 120),
    technique: technique as CycleExerciseTechnique,
    plan: arr(row.plan, 20).map(parsePlanSet),
    last: nullable(row.last, (item) => {
      const last = obj(item, ["performedOn", "sets"]);
      const performedOn = text(last.performedOn, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(performedOn)) fail();
      return { performedOn, sets: arr(last.sets, 20).map(parseActualSet) };
    }),
    firstTopKg: nullable(row.firstTopKg, kg),
  };
}

export function parseCycleExerciseDetails(value: unknown, expectedCycleId: string): CycleExerciseDetails {
  const row = obj(value, ["cycleId", "exercises"]);
  if (row.cycleId !== expectedCycleId) fail();
  return { cycleId: expectedCycleId, exercises: arr(row.exercises, 500).map(parseExercise) };
}

/** Carga más alta entre las series principales completas de la última ejecución. */
export function getCycleExerciseLastTopKg(exercise: CycleExerciseDetail): number | null {
  const weights = exercise.last?.sets
    .filter((set) => set.completed && set.kg !== null)
    .map((set) => set.kg as number) ?? [];
  return weights.length > 0 ? Math.max(...weights) : null;
}

/** Reps completas de la última ejecución, incluidas las de los drops. */
export function getCycleExerciseLastTotalReps(exercise: CycleExerciseDetail): number {
  return exercise.last?.sets.reduce((total, set) => {
    if (!set.completed) return total;
    const drops = set.drops.reduce((sum, drop) => sum + (drop.completed ? drop.reps ?? 0 : 0), 0);
    return total + (set.reps ?? 0) + drops;
  }, 0) ?? 0;
}

export interface CycleExerciseComparisonRow {
  readonly key: string;
  readonly kind: "set" | "drop";
  readonly label: string;
  readonly plan: { readonly reps: number; readonly kg: number; readonly toFailure: boolean } | null;
  readonly last: { readonly reps: number; readonly kg: number; readonly reachedFailure: boolean } | null;
}

/** Filas "Serie | Plan | Último" con los drops intercalados bajo su serie. */
export function buildCycleExerciseComparisonRows(exercise: CycleExerciseDetail): readonly CycleExerciseComparisonRow[] {
  const setCount = Math.max(exercise.plan.length, exercise.last?.sets.length ?? 0);
  const rows: CycleExerciseComparisonRow[] = [];
  for (let index = 0; index < setCount; index += 1) {
    const plan = exercise.plan[index] ?? null;
    const last = exercise.last?.sets[index] ?? null;
    rows.push({
      key: `set-${index}`,
      kind: "set",
      label: String(index + 1),
      plan: plan ? { reps: plan.targetReps, kg: plan.targetKg, toFailure: plan.toFailure } : null,
      last: last?.completed && last.reps !== null && last.kg !== null
        ? { reps: last.reps, kg: last.kg, reachedFailure: last.reachedFailure }
        : null,
    });
    const dropCount = Math.max(plan?.drops.length ?? 0, last?.drops.length ?? 0);
    for (let dropIndex = 0; dropIndex < dropCount; dropIndex += 1) {
      const planDrop = plan?.drops[dropIndex] ?? null;
      const lastDrop = last?.drops[dropIndex] ?? null;
      rows.push({
        key: `set-${index}-drop-${dropIndex}`,
        kind: "drop",
        label: dropCount > 1 ? `↓ Drop ${dropIndex + 1}` : "↓ Drop",
        plan: planDrop ? { reps: planDrop.targetReps, kg: planDrop.targetKg, toFailure: false } : null,
        last: lastDrop?.completed && lastDrop.reps !== null && lastDrop.kg !== null
          ? { reps: lastDrop.reps, kg: lastDrop.kg, reachedFailure: false }
          : null,
      });
    }
  }
  return rows;
}

const TECHNIQUE_LABELS: Readonly<Record<Exclude<CycleExerciseTechnique, "linear">, string>> = {
  ascending: "Pirámide ↑",
  descending: "Pirámide ↓",
  drop_set: "Drop set",
  failure: "Al fallo",
};

export function getCycleExerciseTechniqueLabel(technique: CycleExerciseTechnique) {
  return technique === "linear" ? null : TECHNIQUE_LABELS[technique];
}
