import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  normalizeExerciseLineageId,
  normalizeHistoricalTimestamp,
  selectLatestCompletedSessionForLineage,
  type ExerciseLastPerformanceCandidateEntryRow,
} from "@/lib/training/exercise-last-performance-repository";

/**
 * Último peso registrado por ejercicio (lineage) en TODO el historial del usuario, sin importar el
 * ciclo. Sólo lectura. Usa la misma selección de sesión que el historial del ejercicio activo
 * (`selectLatestCompletedSessionForLineage`), de modo que la columna "Último kg" de la tabla coincide
 * con el detalle que muestra la hoja del ejercicio.
 */
export interface GetLatestExerciseWeightsByLineageInput {
  exerciseLineageIds: readonly string[];
  beforeTimestamp?: string | Date | null;
}

export type LatestExerciseWeightsByLineage = Readonly<Record<string, number>>;

const CANDIDATE_COLUMNS =
  "id,user_id,session_id,exercise_lineage_id,weight,previous_weight,reps,rir,notes,created_at,training_sessions!inner(id,user_id,status,trained_date,trained_at,completed_at,deleted_at,created_at)";

export async function getLatestExerciseWeightsByLineage(
  input: GetLatestExerciseWeightsByLineageInput,
): Promise<LatestExerciseWeightsByLineage> {
  const lineageIds = normalizeLineageIds(input.exerciseLineageIds);
  if (lineageIds.length === 0) return {};

  const supabase = getSupabaseBrowserClient() as SupabaseClient | null;
  if (!supabase) return {};
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (authError || !userId) return {};

  const { data, error } = await supabase
    .from("exercise_entries")
    .select(CANDIDATE_COLUMNS)
    .eq("user_id", userId)
    .in("exercise_lineage_id", lineageIds)
    .eq("training_sessions.user_id", userId)
    .eq("training_sessions.status", "completed")
    .is("training_sessions.deleted_at", null);

  if (error) throw error;

  return selectLatestExerciseWeightsByLineage(
    (data ?? []) as unknown as ExerciseLastPerformanceCandidateEntryRow[],
    {
      userId,
      exerciseLineageIds: lineageIds,
      beforeTimestamp: normalizeHistoricalTimestamp(input.beforeTimestamp),
    },
  );
}

export function selectLatestExerciseWeightsByLineage(
  rows: readonly ExerciseLastPerformanceCandidateEntryRow[],
  input: {
    userId: string;
    exerciseLineageIds: readonly string[];
    beforeTimestamp?: string | null;
  },
): LatestExerciseWeightsByLineage {
  const result: Record<string, number> = {};

  for (const exerciseLineageId of normalizeLineageIds(input.exerciseLineageIds)) {
    const lineageRows = rows.filter((row) => row.exercise_lineage_id === exerciseLineageId);
    const session = selectLatestCompletedSessionForLineage(lineageRows, {
      userId: input.userId,
      exerciseLineageId,
      beforeTimestamp: input.beforeTimestamp ?? null,
    });
    if (!session) continue;

    const weights = lineageRows
      .filter((row) => row.session_id === session.id && row.user_id === input.userId)
      .map((row) => Number(row.weight))
      .filter((weight) => Number.isFinite(weight) && weight > 0);
    if (weights.length > 0) result[exerciseLineageId] = Math.max(...weights);
  }

  return result;
}

function normalizeLineageIds(values: readonly string[]) {
  return [...new Set(values
    .map((value) => normalizeExerciseLineageId(value))
    .filter((value): value is string => value !== null))];
}
