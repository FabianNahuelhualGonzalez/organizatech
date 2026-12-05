import {
  getCycleExerciseTechniqueLabel,
  type CycleExerciseTechnique,
} from "@/lib/training/cycle-exercise-details";

import styles from "./exercise-technique-comparison.module.css";

/** Indicador del método del ejercicio; los ejercicios lineales no muestran nada. */
export function ExerciseTechniqueChip({ technique }: { readonly technique: CycleExerciseTechnique }) {
  const label = getCycleExerciseTechniqueLabel(technique);
  return label ? <span className={styles.chip}>{label}</span> : null;
}
