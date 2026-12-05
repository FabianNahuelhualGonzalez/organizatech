import type { ReactNode } from "react";

export type AdvancedWorkoutTechnique =
  | "linear"
  | "ascending"
  | "descending"
  | "drop_set"
  | "failure";

export interface AdvancedWorkoutCaptureDrop {
  readonly id: string;
  readonly targetKg: number;
  readonly targetReps: number;
  readonly kg: string;
  readonly reps: string;
  readonly completed: boolean;
}

export interface AdvancedWorkoutCaptureSet {
  readonly id: string;
  readonly targetKg: number;
  readonly targetReps: number;
  readonly toFailure: boolean;
  readonly kg: string;
  readonly reps: string;
  readonly completed: boolean;
  readonly reachedFailure: boolean;
  readonly drops: readonly AdvancedWorkoutCaptureDrop[];
}

export interface AdvancedWorkoutCaptureSummary {
  /** Reps de series completas más sus drops completos. */
  readonly completedReps: number;
  /** Reps planificadas de todas las series más sus drops. */
  readonly targetReps: number;
  readonly completedSets: number;
  readonly totalSets: number;
  /** Carga más alta entre las series principales completas. */
  readonly topKg: number | null;
}

export interface AdvancedWorkoutCaptureValuePatch {
  readonly kg?: string;
  readonly reps?: string;
  readonly reachedFailure?: boolean;
}

export interface AdvancedWorkoutLastExecutionRow {
  readonly key: string;
  readonly kind: "set" | "drop";
  readonly label: string;
  /** "8 × 80 kg", con "· fallo ✓" cuando la serie llegó al fallo, o "—" si no se completó. */
  readonly value: string;
  readonly reachedFailure: boolean;
}

/** Última ejecución del ejercicio en el ciclo, con sus drops y fallo. */
export interface AdvancedWorkoutLastExecution {
  readonly performedOn: string;
  readonly rows: readonly AdvancedWorkoutLastExecutionRow[];
  /** Reps completas, incluidas las de los drops. */
  readonly totalReps: number;
  readonly topKg: number | null;
}

/** Captura serie por serie de un ejercicio con técnica (pirámide, drop set o fallo). */
export interface AdvancedWorkoutExerciseCapture {
  readonly sets: readonly AdvancedWorkoutCaptureSet[];
  readonly summary: AdvancedWorkoutCaptureSummary;
  /** `null` mientras carga, si falla o si aún no existe una ejecución por serie. */
  readonly lastExecution: AdvancedWorkoutLastExecution | null;
  readonly updateValue: (
    setId: string,
    dropId: string | null,
    patch: AdvancedWorkoutCaptureValuePatch,
  ) => void;
}

export interface AdvancedWorkoutExerciseIntegration {
  readonly isReady: boolean;
  readonly technique: AdvancedWorkoutTechnique;
  /** `null` cuando el ejercicio es lineal y conserva la captura histórica. */
  readonly capture: AdvancedWorkoutExerciseCapture | null;
}

/** Frontera estable consumida por Active Workout; no expone modelos internos del ciclo. */
export interface AdvancedWorkoutExecutionIntegration {
  readonly isReady: boolean;
  readonly publishPendingPayload: () => boolean;
  readonly getExercise: (legacyExerciseId: string) => AdvancedWorkoutExerciseIntegration | null;
  readonly getExerciseVideoReference: (legacyExerciseId: string) => ReactNode | null;
}
