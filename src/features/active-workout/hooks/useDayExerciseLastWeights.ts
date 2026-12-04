import { useEffect, useState } from "react";

import {
  getLatestExerciseWeightsByLineage,
  type LatestExerciseWeightsByLineage,
} from "@/lib/training/exercise-last-weights-repository";

export interface UseDayExerciseLastWeightsInput {
  /** Sólo carga mientras la pantalla de entrenamiento está visible y hay usuario autenticado. */
  enabled: boolean;
  userId: string | null;
  exerciseLineageIds: readonly string[];
  workoutStartedAt: string | null;
}

const EMPTY_WEIGHTS: LatestExerciseWeightsByLineage = Object.freeze({});

/**
 * Último peso registrado de cada ejercicio del día, leído de todo el historial del usuario (no sólo
 * del ciclo activo). Sólo lectura, sin storage ni estado global. Ante cualquier error devuelve un
 * mapa vacío y la tabla conserva su cálculo local previo.
 */
export function useDayExerciseLastWeights(
  input: UseDayExerciseLastWeightsInput,
): LatestExerciseWeightsByLineage {
  const { enabled, userId, exerciseLineageIds, workoutStartedAt } = input;
  const lineageKey = exerciseLineageIds.join(",");
  const requestKey = enabled && userId && lineageKey
    ? `${userId}|${lineageKey}|${workoutStartedAt ?? ""}`
    : "";
  const [state, setState] = useState<{ key: string; weights: LatestExerciseWeightsByLineage }>({
    key: "",
    weights: EMPTY_WEIGHTS,
  });

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    getLatestExerciseWeightsByLineage({
      exerciseLineageIds: lineageKey.split(","),
      beforeTimestamp: workoutStartedAt,
    })
      .then((weights) => {
        if (!cancelled) setState({ key: requestKey, weights });
      })
      .catch(() => {
        if (!cancelled) setState({ key: requestKey, weights: EMPTY_WEIGHTS });
      });
    return () => {
      cancelled = true;
    };
  }, [lineageKey, requestKey, workoutStartedAt]);

  return state.key === requestKey && requestKey ? state.weights : EMPTY_WEIGHTS;
}
