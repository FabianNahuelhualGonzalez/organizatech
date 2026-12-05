"use client";

import { X } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import styles from "@/features/active-workout/active-workout.module.css";
import { useBodyScrollLock } from "@/ui/overlays/use-body-scroll-lock";
import { useVisualViewportInsets } from "@/ui/overlays/use-visual-viewport-insets";
import { ExerciseGoalsCard } from "@/features/active-workout/components/ExerciseGoalsCard";
import { ExerciseLastPerformancePanel } from "@/features/active-workout/components/ExerciseLastPerformancePanel";
import {
  applyActiveWorkoutCaptureGoals,
  buildActiveWorkoutSheetGoals,
  formatActiveWorkoutCaptureTarget,
  getActiveWorkoutTechniqueLabel,
  getLastRecordedWeight,
  getActiveWorkoutSeriesColumns,
  type ActiveWorkoutRegistrationCommit,
  type ActiveWorkoutSheetPanel,
} from "@/features/active-workout/model/active-workout-sheet";
import type { ActiveWorkoutHistoryPublicationStatus } from "@/features/active-workout/model/active-workout-history-prefetch-controller";
import { formatDecimalEs } from "@/lib/progress/weight-format";
import type { ExerciseTemplate } from "@/lib/progress/types";
import type {
  AdvancedWorkoutExerciseCapture,
  AdvancedWorkoutTechnique,
} from "@/lib/training/advanced-workout-execution-contract";
import type { ExerciseLastObservationPresentation } from "@/lib/training/exercise-last-observation-presentation";
import type { ExerciseLastPerformancePresentation, ExerciseLastPerformancePresentationInput } from "@/lib/training/exercise-last-performance-presentation";
import type { ExerciseDraft } from "@/lib/training/training-exercise-draft";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "a[href]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

type SeriesGridStyle = CSSProperties & {
  "--active-workout-series-columns": number;
  "--active-workout-series-max-width": string;
};

export interface ExerciseRegistrationSheetProps {
  exercise: ExerciseTemplate;
  exerciseIndex: number;
  exerciseCount: number;
  draft: ExerciseDraft;
  registrationComplete: boolean;
  registrationCommit: ActiveWorkoutRegistrationCommit | null;
  isBusy: boolean;
  performancePresentation: ExerciseLastPerformancePresentation;
  latestExercisePerformance: ExerciseLastPerformancePresentationInput["latest"];
  performanceStatus: ActiveWorkoutHistoryPublicationStatus;
  observationPresentation: ExerciseLastObservationPresentation;
  observationValue: string;
  retryExerciseHistory: () => void;
  openReferencePanel: ActiveWorkoutSheetPanel | null;
  onToggleReferencePanel: (panel: ActiveWorkoutSheetPanel) => void;
  onWeightChange: (value: string) => void;
  onRepetitionsChange: (index: number, value: string) => void;
  onObservationChange: (value: string) => void;
  onCommitRegistration: (action: ActiveWorkoutRegistrationCommit) => void;
  onClose: () => void;
  videoReference?: ReactNode;
  /** Captura serie por serie de un ejercicio con técnica; ausente en ejercicios lineales. */
  techniqueCapture?: {
    technique: AdvancedWorkoutTechnique;
    capture: AdvancedWorkoutExerciseCapture;
  } | null;
}

export function ExerciseRegistrationSheet({
  exercise,
  exerciseIndex,
  exerciseCount,
  draft,
  registrationComplete,
  registrationCommit,
  isBusy,
  performancePresentation,
  latestExercisePerformance,
  performanceStatus,
  observationPresentation,
  observationValue,
  retryExerciseHistory,
  openReferencePanel,
  onToggleReferencePanel,
  onWeightChange,
  onRepetitionsChange,
  onObservationChange,
  onCommitRegistration,
  onClose,
  videoReference,
  techniqueCapture = null,
}: ExerciseRegistrationSheetProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);
  const titleId = `exercise-sheet-title-${exercise.id}`;
  const descriptionId = `exercise-sheet-description-${exercise.id}`;
  const capture = techniqueCapture?.capture ?? null;
  const techniqueLabel = techniqueCapture ? getActiveWorkoutTechniqueLabel(techniqueCapture.technique) : null;
  const legacyGoals = buildActiveWorkoutSheetGoals(exercise, draft, performanceStatus === "ready" ? latestExercisePerformance : null);
  const goals = capture ? applyActiveWorkoutCaptureGoals(legacyGoals, capture.summary) : legacyGoals;
  const suggestedWeight = performanceStatus === "ready" ? getLastRecordedWeight(latestExercisePerformance) : null;
  const columns = getActiveWorkoutSeriesColumns(exercise.targetSets);
  const hasTwoRows = exercise.targetSets > columns;
  const seriesGridStyle: SeriesGridStyle = {
    "--active-workout-series-columns": columns,
    "--active-workout-series-max-width": `${columns * 76 + Math.max(0, columns - 1) * 5}px`,
  };

  useLayoutEffect(() => {
    weightInputRef.current?.focus({ preventScroll: true });
  }, [exercise.id]);

  useBodyScrollLock();
  const viewportInsetStyle = useVisualViewportInsets();

  function trapDialogFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
    ).filter((element) => element.getAttribute("aria-hidden") !== "true");
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const registerLabel = goals.canRegister
    ? draft.registered ? "Actualizar registro" : "Registrar y cerrar"
    : capture
      ? goals.filledSets === 0 ? "Anota al menos una serie" : "Completa las series"
    : goals.weightError === "missing"
      ? "Anota el peso"
      : goals.weightError === "invalid"
        ? "Corrige el peso"
      : goals.filledSets === 0
        ? "Anota al menos una serie"
        : "Completa las series";

  return (
    <>
      <button
        className={styles.workoutSheetScrim}
        type="button"
        aria-label="Cerrar"
        tabIndex={-1}
        onPointerDown={(event) => event.preventDefault()}
        onClick={onClose}
      />
      <div
        className={styles.workoutSheet}
        style={viewportInsetStyle}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={trapDialogFocus}
      >
        <div className={styles.workoutSheetGrip} aria-hidden="true"><span /></div>
        <header className={styles.workoutSheetHeader}>
          <div>
            <div className={styles.workoutSheetEyebrow}>
              <span>EJERCICIO {exerciseIndex + 1} DE {exerciseCount}</span>
              {registrationComplete ? <span className={styles.workoutSheetRegistered}>✓ REGISTRADO</span> : null}
            </div>
            <h2 id={titleId} title={exercise.name}>{exercise.name}</h2>
            <p id={descriptionId}>
              {capture
                ? `${techniqueLabel?.long ?? "Por serie"} · ${capture.sets.length} ${capture.sets.length === 1 ? "serie" : "series"}`
                : `Objetivo ${exercise.targetSets} × ${exercise.targetReps}${exercise.baseWeight > 0 ? ` × ${formatDecimalEs(exercise.baseWeight)} kg` : ""}`}
            </p>
          </div>
          <button className={styles.workoutSheetClose} type="button" aria-label="Cerrar" onClick={onClose}>
            <span><X size={14} aria-hidden="true" /></span>
          </button>
        </header>

        <div className={styles.workoutSheetBody}>
          {videoReference ?? null}
          {capture ? (
            <div className={styles.workoutTechniqueCapture}>
              <div className={styles.workoutTechniqueRow} data-heading="true" aria-hidden="true">
                <span>Serie · objetivo</span>
                <span>KG</span>
                <span>Reps</span>
              </div>
              {capture.sets.map((set, setIndex) => (
                <fieldset className={styles.workoutTechniqueSet} data-filled={set.completed} key={set.id}>
                  <legend className={styles.srOnly}>Serie {setIndex + 1}</legend>
                  <div className={styles.workoutTechniqueRow}>
                    <span className={styles.workoutTechniqueTarget}>
                      <strong>S{setIndex + 1}</strong>
                      <span>{formatActiveWorkoutCaptureTarget(set)}</span>
                    </span>
                    <input
                      className={styles.workoutTechniqueInput}
                      ref={setIndex === 0 ? weightInputRef : undefined}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="–"
                      value={set.kg}
                      aria-label={`KG de la serie ${setIndex + 1}`}
                      onChange={(event) => capture.updateValue(set.id, null, { kg: event.target.value })}
                    />
                    <input
                      className={styles.workoutTechniqueInput}
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      placeholder="–"
                      value={set.reps}
                      aria-label={`Repeticiones de la serie ${setIndex + 1}`}
                      onChange={(event) => capture.updateValue(set.id, null, { reps: event.target.value })}
                    />
                  </div>
                  {set.toFailure ? (
                    <label className={styles.workoutTechniqueFailure}>
                      <input
                        type="checkbox"
                        checked={set.reachedFailure}
                        disabled={!set.completed}
                        onChange={(event) => capture.updateValue(set.id, null, {
                          reachedFailure: event.target.checked,
                        })}
                      />
                      Llegué al fallo
                    </label>
                  ) : null}
                  {set.drops.map((drop, dropIndex) => (
                    <div className={styles.workoutTechniqueDrop} data-filled={drop.completed} key={drop.id}>
                      <div className={styles.workoutTechniqueRow}>
                        <span className={styles.workoutTechniqueTarget}>
                          <span>↓ Drop {dropIndex + 1} · {formatDecimalEs(drop.targetKg)} × {drop.targetReps}</span>
                        </span>
                        <input
                          className={styles.workoutTechniqueInput}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="–"
                          value={drop.kg}
                          aria-label={`KG del drop ${dropIndex + 1} de la serie ${setIndex + 1}`}
                          onChange={(event) => capture.updateValue(set.id, drop.id, { kg: event.target.value })}
                        />
                        <input
                          className={styles.workoutTechniqueInput}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          placeholder="–"
                          value={drop.reps}
                          aria-label={`Repeticiones del drop ${dropIndex + 1} de la serie ${setIndex + 1}`}
                          onChange={(event) => capture.updateValue(set.id, drop.id, { reps: event.target.value })}
                        />
                      </div>
                    </div>
                  ))}
                </fieldset>
              ))}
            </div>
          ) : (
            <div className={styles.workoutCapture} data-rows={hasTwoRows ? "2" : "1"}>
              <label className={styles.workoutWeightField}>
                <span>KG</span>
                <span className={styles.workoutWeightInput}>
                  <input
                    ref={weightInputRef}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder={formatDecimalEs(suggestedWeight ?? exercise.baseWeight)}
                    value={draft.weight}
                    onChange={(event) => onWeightChange(event.target.value)}
                  />
                  <span aria-hidden="true">kg</span>
                </span>
              </label>

              <fieldset className={styles.workoutSeriesField}>
                <legend>
                  <span>Repeticiones por serie</span>
                  <span>{goals.filledSets}/{exercise.targetSets}</span>
                </legend>
                <div className={styles.workoutSeriesGrid} style={seriesGridStyle}>
                  {draft.reps.map((repetitions, index) => {
                    const isFilled = repetitions !== "";
                    return (
                      <label className={styles.workoutSeriesInput} data-filled={isFilled} key={index}>
                        <span>S{index + 1}</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          placeholder="–"
                          value={repetitions}
                          aria-label={`Repeticiones de la serie ${index + 1} de ${exercise.targetSets}`}
                          onChange={(event) => onRepetitionsChange(index, event.target.value)}
                        />
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}

          <ExerciseGoalsCard goals={goals} weightLabel={capture ? "PESO MÁX." : "PESO"} />

          <ExerciseLastPerformancePanel
            presentation={performancePresentation}
            historyStatus={performanceStatus}
            exerciseId={exercise.id}
            targetSets={exercise.targetSets}
            observationPresentation={observationPresentation}
            observationValue={observationValue}
            onObservationChange={onObservationChange}
            openPanel={openReferencePanel}
            onTogglePanel={onToggleReferencePanel}
            retryExerciseHistory={retryExerciseHistory}
            techniqueLastExecution={capture?.lastExecution ?? null}
          />
        </div>

        <footer className={styles.workoutSheetFooter}>
          <button
            className={styles.workoutPrimaryButton}
            type="button"
            disabled={!registrationCommit || isBusy}
            aria-busy={isBusy || undefined}
            onClick={() => {
              if (registrationCommit) onCommitRegistration(registrationCommit);
            }}
          >
            {registerLabel}
          </button>
        </footer>
      </div>
    </>
  );
}
