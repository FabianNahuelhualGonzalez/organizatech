import {
  buildCycleExerciseComparisonRows,
  type CycleExerciseDetail,
} from "@/lib/training/cycle-exercise-details";
import { formatDecimalEs } from "@/lib/progress/weight-format";

import styles from "./exercise-technique-comparison.module.css";

const formatPlan = (plan: { reps: number; kg: number; toFailure: boolean }) => (
  plan.toFailure ? `Fallo · ${formatDecimalEs(plan.kg)} kg` : `${plan.reps} × ${formatDecimalEs(plan.kg)} kg`
);

/**
 * Tabla "Serie | Plan | Último" de un ejercicio con método: los drops van bajo su serie y el
 * fallo alcanzado se marca con ✓. `tableClassName` conserva el estilo de tabla de cada pantalla.
 */
export function ExerciseTechniqueComparison({
  exercise,
  tableClassName,
  lastLabel = "Último",
}: {
  readonly exercise: CycleExerciseDetail;
  readonly tableClassName?: string;
  readonly lastLabel?: string;
}) {
  const rows = buildCycleExerciseComparisonRows(exercise);
  return (
    <table className={[styles.table, tableClassName].filter(Boolean).join(" ")}>
      <thead><tr><th>Serie</th><th>Plan</th><th>{lastLabel}</th></tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} data-kind={row.kind}>
            <td>{row.label}</td>
            <td>{row.plan ? formatPlan(row.plan) : "—"}</td>
            <td>
              {row.last ? (
                <>
                  <b>{row.last.reps} × {formatDecimalEs(row.last.kg)} kg</b>
                  {row.last.reachedFailure ? (
                    <span className={styles.failure} aria-label="llegó al fallo" title="Llegó al fallo"> ✓</span>
                  ) : null}
                </>
              ) : "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
