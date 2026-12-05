"use client";

import { useEffect, useState } from "react";

import { formatDecimalEs } from "@/lib/progress/weight-format";
import {
  getCycleExerciseLastTopKg,
  getCycleExerciseLastTotalReps,
  type CycleExerciseDetail,
  type CycleExerciseDetails,
} from "@/lib/training/cycle-exercise-details";
import { getOwnCycleExerciseDetails } from "@/lib/training/cycle-exercise-details-repository";
import { ExerciseTechniqueChip } from "@/ui/data-display/exercise-technique-chip";
import { ExerciseTechniqueComparison } from "@/ui/data-display/exercise-technique-comparison";

import styles from "./cycle-history.module.css";

type LoadState =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly details: CycleExerciseDetails };

interface RoutineGroup {
  readonly key: string;
  readonly routineName: string;
  readonly exercises: readonly CycleExerciseDetail[];
}

function groupByRoutine(exercises: readonly CycleExerciseDetail[]): readonly RoutineGroup[] {
  const groups: { key: string; routineName: string; exercises: CycleExerciseDetail[] }[] = [];
  for (const exercise of exercises) {
    const key = `${exercise.dayOrder}:${exercise.dayCode}`;
    const group = groups.find((item) => item.key === key);
    if (group) group.exercises.push(exercise);
    else groups.push({ key, routineName: exercise.routineName, exercises: [exercise] });
  }
  return groups;
}

/** Sección "Ejercicios del ciclo": método de cada ejercicio y su último registro por serie. */
export function CycleHistoryExerciseDetails({ userId, cycleId }: {
  readonly userId: string;
  readonly cycleId: string;
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    getOwnCycleExerciseDetails(userId, cycleId)
      .then((details) => { if (current) setState({ status: "ready", details }); })
      .catch(() => { if (current) setState({ status: "error" }); });
    return () => { current = false; };
  }, [userId, cycleId, attempt]);

  if (state.status === "ready" && state.details.exercises.length === 0) return null;

  return (
    <section className={styles.exerciseDetails} aria-label="Ejercicios del ciclo">
      <h2 className={styles.exerciseDetailsTitle}>Ejercicios del ciclo</h2>
      {state.status === "loading" ? <p className={styles.exerciseDetailsNote} role="status">Cargando ejercicios…</p> : null}
      {state.status === "error" ? (
        <p className={styles.exerciseDetailsNote} role="alert">
          No pudimos cargar el detalle de los ejercicios.{" "}
          <button type="button" className={styles.exerciseDetailsRetry} onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </button>
        </p>
      ) : null}
      {state.status === "ready" ? groupByRoutine(state.details.exercises).map((group) => (
        <div key={group.key} className={styles.exerciseRoutine}>
          <p className={styles.exerciseRoutineName}>{group.routineName}</p>
          {group.exercises.map((exercise) => {
            const topKg = getCycleExerciseLastTopKg(exercise);
            return (
              <details key={exercise.lineageId} className={styles.exerciseItem}>
                <summary>
                  <span className={styles.exerciseItemName}>
                    {exercise.name}
                    <ExerciseTechniqueChip technique={exercise.technique} />
                  </span>
                  <span className={styles.exerciseItemTop}>
                    {topKg !== null ? `máx. ${formatDecimalEs(topKg)} kg` : "Sin registro"}
                  </span>
                </summary>
                <div className={styles.exerciseItemBody}>
                  <ExerciseTechniqueComparison exercise={exercise} tableClassName={styles.exerciseTable} />
                  {exercise.last ? (
                    <p className={styles.exerciseDetailsNote}>
                      Total con drops: {getCycleExerciseLastTotalReps(exercise)} reps
                      {exercise.firstTopKg !== null && topKg !== null
                        ? ` · Partió con ${formatDecimalEs(exercise.firstTopKg)} kg → cerró con ${formatDecimalEs(topKg)} kg`
                        : ""}
                    </p>
                  ) : (
                    <p className={styles.exerciseDetailsNote}>Aún no lo registras en este ciclo.</p>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )) : null}
    </section>
  );
}
