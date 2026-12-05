"use client";

import { Pencil } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import styles from "@/features/active-workout/active-workout.module.css";
import { ExerciseRegistrationSheet } from "@/features/active-workout/components/ExerciseRegistrationSheet";
import {
  canSaveActiveWorkoutDrafts,
  closeActiveWorkoutSheet,
  createActiveWorkoutRegistrationCommit,
  createActiveWorkoutSheetScopeKey,
  createActiveWorkoutSheetState,
  getActiveWorkoutTechniqueLabel,
  getLastRecordedWeight,
  isActiveWorkoutRegistrationComplete,
  openActiveWorkoutSheet,
  reconcileActiveWorkoutSheet,
  resolveActiveWorkoutRovingExerciseId,
  toggleActiveWorkoutSheetPanel,
  type ActiveWorkoutRegistrationCommit,
} from "@/features/active-workout/model/active-workout-sheet";
import type { ActiveWorkoutHistoryPublicationStatus } from "@/features/active-workout/model/active-workout-history-prefetch-controller";
import type { ActiveWorkoutCompletionStatus } from "@/features/active-workout/model/active-workout-boundary-contract";
import type { AdvancedWorkoutExecutionIntegration } from "@/lib/training/advanced-workout-execution-contract";
import type { ExerciseTemplate, TrainingSession } from "@/lib/progress/types";
import { getLastCompletedExerciseWeight } from "@/lib/training/active-workout-completion";
import { flexibleRoutineLabel } from "@/lib/training/flexible-training-schedule";
import {
  formatDecimalEs,
  formatKg,
  isDecimalWeightDraftInput,
  parseDecimalWeightInput,
} from "@/lib/progress/weight-format";
import {
  buildExerciseLastObservationPresentation,
  type ExerciseLastObservationPresentationInput,
} from "@/lib/training/exercise-last-observation-presentation";
import {
  buildExerciseLastPerformancePresentation,
  type ExerciseLastPerformancePresentationInput,
} from "@/lib/training/exercise-last-performance-presentation";
import { normalizeExerciseDraft, type ExerciseDraft } from "@/lib/training/training-exercise-draft";
import { IconButton } from "@/ui/buttons/icon-button";

type EditableExerciseDraftPatch = Partial<Pick<ExerciseDraft, "weight" | "reps" | "observation">>;

function readWeightInput(value: string, fallback: string) {
  return isDecimalWeightDraftInput(value) ? value : fallback;
}

function readOptionalNumber(value: string): number | "" {
  if (value.trim() === "") return "";
  return parseDecimalWeightInput(value) ?? "";
}

export interface ActiveWorkoutSheetBoundaryProps {
  day: string;
  flexibleSchedule?: boolean;
  routine: string;
  exercises: ExerciseTemplate[];
  historicalSessions: readonly TrainingSession[];
  /**
   * Último peso por lineage leído de todo el historial (no sólo del ciclo activo). Opcional: si falta
   * o no trae el ejercicio, la tabla usa el cálculo local sobre `historicalSessions`.
   */
  lastWeightByLineage?: Readonly<Record<string, number>>;
  targetSummary: { totalWeight: number; volume: number; reps: number; exerciseCount: number };
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  drafts: Record<string, ExerciseDraft>;
  latestExercisePerformance: ExerciseLastPerformancePresentationInput["latest"];
  latestExercisePerformanceError: string;
  latestExerciseObservation: ExerciseLastObservationPresentationInput["observation"];
  latestExerciseObservationLoading: boolean;
  latestExerciseObservationError: string;
  latestExerciseObservationDidQuery: boolean;
  updateDraft: (exercise: ExerciseTemplate, patch: Partial<ExerciseDraft>) => void;
  registerExercise: () => void;
  saveCompletedTraining: () => void;
  saveCompletedTrainingStatus: ActiveWorkoutCompletionStatus;
  retrySaveCompletedTraining: () => void;
  editRoutine: () => void;
  routineDays: string[];
  switchDay: (day: string) => void;
  notice: string;
  isBusy: boolean;
  latestExercisePerformanceStatus: ActiveWorkoutHistoryPublicationStatus;
  retryExerciseHistory: () => void;
  advancedExecution?: AdvancedWorkoutExecutionIntegration;
}

/**
 * Owner feature-local de selección explícita, roving focus y ciclo modal. Mantiene un único
 * origen de datos: los drafts/callbacks productivos recibidos; nunca importa repositories.
 */
export function ActiveWorkoutSheetBoundary({
  day,
  flexibleSchedule = false,
  routine,
  exercises,
  historicalSessions,
  lastWeightByLineage,
  activeIndex,
  setActiveIndex,
  drafts,
  latestExercisePerformance,
  latestExercisePerformanceError,
  latestExerciseObservation,
  latestExerciseObservationLoading,
  latestExerciseObservationError,
  latestExerciseObservationDidQuery,
  updateDraft,
  registerExercise,
  saveCompletedTraining: saveLegacyCompletedTraining,
  saveCompletedTrainingStatus,
  retrySaveCompletedTraining: retryLegacySaveCompletedTraining,
  editRoutine,
  routineDays,
  switchDay,
  notice,
  isBusy,
  latestExercisePerformanceStatus,
  retryExerciseHistory,
  advancedExecution,
}: ActiveWorkoutSheetBoundaryProps) {
  const selectedExercise = exercises[activeIndex] ?? exercises[0] ?? null;
  const exerciseIds = useMemo(() => exercises.map((exercise) => exercise.id), [exercises]);
  const scopeKey = useMemo(
    () => createActiveWorkoutSheetScopeKey({ day, routine, exercises }),
    [day, exercises, routine],
  );
  const [sheetState, setSheetState] = useState(createActiveWorkoutSheetState);
  const [rovingExerciseId, setRovingExerciseId] = useState<string | null>(
    () => selectedExercise?.id ?? null,
  );
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocusExerciseIdRef = useRef<string | null>(null);

  const openExerciseIndex = sheetState.openExerciseId === null
    ? -1
    : exercises.findIndex((exercise) => exercise.id === sheetState.openExerciseId);
  const openExercise = openExerciseIndex >= 0 ? exercises[openExerciseIndex] : null;
  const canMountSheet = Boolean(
    openExercise &&
    selectedExercise?.id === openExercise.id &&
    sheetState.openScopeKey === scopeKey,
  );
  const activeExercise = canMountSheet ? openExercise : selectedExercise;
  const draft = activeExercise
    ? normalizeExerciseDraft(activeExercise, drafts[activeExercise.id])
    : null;
  const isRegistrationComplete = (exercise: ExerciseTemplate) => {
    if (!isActiveWorkoutRegistrationComplete(exercise, drafts[exercise.id])) return false;
    return advancedExecution?.getExercise(exercise.id)?.isReady ?? true;
  };
  const completedCount = exercises.filter(isRegistrationComplete).length;
  const allRegistrationsComplete = exercises.length > 0 && completedCount === exercises.length;
  const advancedDraftReady = advancedExecution?.isReady ?? true;
  const canSaveTraining = canSaveActiveWorkoutDrafts(exercises, drafts)
    && advancedDraftReady;
  const remainingExercises = Math.max(0, exercises.length - completedCount);
  const isDuplicateConflict = notice.includes("Ya existe un entrenamiento");
  const currentRovingExerciseId = rovingExerciseId && exerciseIds.includes(rovingExerciseId)
    ? rovingExerciseId
    : selectedExercise?.id ?? exerciseIds[0] ?? null;

  const performanceStatus = latestExercisePerformanceStatus;
  const performancePresentation = activeExercise
    ? buildExerciseLastPerformancePresentation({
        planned: {
          targetSets: activeExercise.targetSets,
          targetReps: activeExercise.targetReps,
          baseWeight: activeExercise.baseWeight,
        },
        latest: latestExercisePerformance,
        loading: performanceStatus === "loading",
        error: performanceStatus === "error" ? latestExercisePerformanceError : "",
      })
    : null;
  const observationPresentation = buildExerciseLastObservationPresentation({
    observation: latestExerciseObservation,
    loading: latestExerciseObservationLoading,
    error: latestExerciseObservationError,
    hasQueried: latestExerciseObservationDidQuery,
  });

  useEffect(() => {
    setRovingExerciseId((current) => current && exerciseIds.includes(current)
      ? current
      : selectedExercise?.id ?? exerciseIds[0] ?? null);
  }, [exerciseIds, selectedExercise?.id]);

  useEffect(() => {
    const reconciliation = reconcileActiveWorkoutSheet(sheetState, {
      scopeKey,
      exerciseIds,
      selectedExerciseId: selectedExercise?.id ?? null,
    });
    if (!reconciliation.didClose) return;

    pendingFocusExerciseIdRef.current = reconciliation.focusExerciseId;
    if (reconciliation.focusExerciseId) {
      setRovingExerciseId(reconciliation.focusExerciseId);
    }
    setSheetState(reconciliation.state);
  }, [exerciseIds, scopeKey, selectedExercise?.id, sheetState]);

  useEffect(() => {
    if (sheetState.openExerciseId !== null) return;
    const exerciseId = pendingFocusExerciseIdRef.current;
    if (!exerciseId) return;
    if (!exerciseIds.includes(exerciseId)) {
      pendingFocusExerciseIdRef.current = null;
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      rowRefs.current.get(exerciseId)?.focus({ preventScroll: true });
      pendingFocusExerciseIdRef.current = null;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [exerciseIds, sheetState.openExerciseId]);

  function openExerciseSheet(exercise: ExerciseTemplate, index: number) {
    setRovingExerciseId(exercise.id);
    setActiveIndex(index);
    setSheetState((current) => openActiveWorkoutSheet(current, exercise.id, scopeKey));
  }

  function moveExerciseFocus(event: KeyboardEvent<HTMLButtonElement>, exerciseId: string) {
    const nextExerciseId = resolveActiveWorkoutRovingExerciseId({
      key: event.key,
      currentExerciseId: exerciseId,
      exerciseIds,
    });
    if (!nextExerciseId) return;

    event.preventDefault();
    setRovingExerciseId(nextExerciseId);
    rowRefs.current.get(nextExerciseId)?.focus({ preventScroll: true });
  }

  function closeExerciseSheet() {
    const focusExerciseId = sheetState.openerExerciseId &&
      exerciseIds.includes(sheetState.openerExerciseId)
      ? sheetState.openerExerciseId
      : null;
    pendingFocusExerciseIdRef.current = focusExerciseId;
    if (focusExerciseId) setRovingExerciseId(focusExerciseId);
    setSheetState((current) => closeActiveWorkoutSheet(current));
  }

  function commitExerciseRegistration(action: ActiveWorkoutRegistrationCommit) {
    if (!activeExercise || action.exerciseId !== activeExercise.id) return;
    if (action.mode === "register") registerExercise();
    closeExerciseSheet();
  }

  function updateSelectedExerciseDraft(patch: EditableExerciseDraftPatch) {
    if (!activeExercise) return;
    updateDraft(activeExercise, patch);
  }

  function publishAdvancedPayload() {
    return advancedExecution?.publishPendingPayload() ?? true;
  }

  function saveCompletedTraining() {
    if (publishAdvancedPayload()) saveLegacyCompletedTraining();
  }

  function retrySaveCompletedTraining() {
    if (publishAdvancedPayload()) retryLegacySaveCompletedTraining();
  }

  if (!selectedExercise || !activeExercise || !draft || !performancePresentation) {
    return (
      <div className={styles.guidedEmpty}>
        <h2 id="guided-routine-title">No hay ejercicios para {flexibleSchedule ? flexibleRoutineLabel(day) : day}</h2>
      </div>
    );
  }

  const activeAdvancedExercise = advancedExecution?.getExercise(activeExercise.id) ?? null;
  const activeVideoReference = advancedExecution?.getExerciseVideoReference(activeExercise.id) ?? null;
  const activeAdvancedExerciseReady = activeAdvancedExercise?.isReady ?? true;
  const registrationComplete = isActiveWorkoutRegistrationComplete(
    activeExercise,
    drafts[activeExercise.id],
  ) && activeAdvancedExerciseReady;
  const registrationCommit = activeAdvancedExerciseReady
    ? createActiveWorkoutRegistrationCommit(activeExercise, draft)
    : null;
  const isSavingCompletion = saveCompletedTrainingStatus === "saving";
  const finishButtonLabel = isSavingCompletion
    ? "Guardando…"
    : allRegistrationsComplete
      ? "Guardar entrenamiento"
      : remainingExercises === 1
        ? "Falta 1 ejercicio"
        : `Faltan ${remainingExercises} ejercicios`;

  return (
    <>
      <div className={styles.guidedBackground} inert={canMountSheet ? true : undefined}>
        <article className={styles.guidedRoutinePanel}>
          <header className={styles.guidedRoutineHeader}>
            <div>
              <h2 id="guided-routine-title">Entrenamiento de {flexibleSchedule ? flexibleRoutineLabel(day) : day}</h2>
              <p>{routine}</p>
            </div>

            <div className={styles.guidedRoutineControls}>
              <label className={styles.guidedDaySelector}>
                <span className={styles.srOnly}>{flexibleSchedule ? "Rutina de hoy" : "Día de entrenamiento"}</span>
                <select value={day} onChange={(event) => switchDay(event.target.value)}>
                  {routineDays.map((item) => (
                    <option value={item} key={item}>{flexibleSchedule ? flexibleRoutineLabel(item) : item}</option>
                  ))}
                </select>
              </label>
              <IconButton
                className={styles.guidedEditRoutine}
                type="button"
                aria-label="Editar rutina semanal"
                onClick={editRoutine}
              >
                <Pencil size={15} aria-hidden="true" />
              </IconButton>
            </div>
          </header>

          {notice && saveCompletedTrainingStatus !== "error" ? (
            <p
              className={styles.guidedNotice}
              data-kind={isDuplicateConflict ? "conflict" : "neutral"}
              role="status"
              aria-live="polite"
            >
              {notice}
            </p>
          ) : null}

          <section className={styles.guidedPlan} aria-labelledby="guided-plan-title">
            <div className={styles.guidedPlanHeading}>
              <h3 id="guided-plan-title">Ejercicios de la rutina</h3>
              <p>Selecciona el ejercicio dentro de la tabla para obtener los detalles</p>
            </div>

            <div
              className={styles.guidedExerciseTable}
              role="listbox"
              aria-label={`Ejercicios de ${routine} para ${flexibleSchedule ? flexibleRoutineLabel(day) : day}`}
            >
              <div className={styles.guidedTableHeader} aria-hidden="true">
                <span>Ejercicios</span>
                <span>Series</span>
                <span>Reps</span>
                <span>Último kg</span>
              </div>
              <div className={styles.guidedExerciseRows}>
                {exercises.map((exercise, index) => {
                  const isSelected = exercise.id === selectedExercise.id;
                  const isComplete = isRegistrationComplete(exercise);
                  const lineageKey = exercise.exerciseLineageId?.trim().toLowerCase() ?? "";
                  const localHistoricalWeight = getLastCompletedExerciseWeight({
                    sessions: historicalSessions,
                    cycleId: exercise.cycleId,
                    exerciseLineageId: exercise.exerciseLineageId,
                    trainingCycleExerciseId: exercise.trainingCycleExerciseId,
                    exerciseId: exercise.id,
                  });
                  const historicalWeight = (lineageKey ? lastWeightByLineage?.[lineageKey] : undefined)
                    ?? localHistoricalWeight;
                  const lastWeight = isSelected && performanceStatus === "ready"
                    ? getLastRecordedWeight(latestExercisePerformance) ?? historicalWeight
                    : historicalWeight;
                  const techniqueLabel = getActiveWorkoutTechniqueLabel(
                    advancedExecution?.getExercise(exercise.id)?.technique,
                  );

                  return (
                    <button
                      className={styles.guidedExerciseRow}
                      ref={(node) => {
                        if (node) rowRefs.current.set(exercise.id, node);
                        else rowRefs.current.delete(exercise.id);
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={currentRovingExerciseId === exercise.id ? 0 : -1}
                      aria-label={`${exercise.name}${techniqueLabel ? ` (${techniqueLabel.long})` : ""}: ${exercise.targetSets} series, ${exercise.targetReps} repeticiones, último peso ${lastWeight !== null ? formatKg(lastWeight) : "sin registro"}${isComplete ? ", registrado" : ""}`}
                      data-done={isComplete}
                      data-exercise-id={exercise.id}
                      title={exercise.name}
                      onFocus={() => setRovingExerciseId(exercise.id)}
                      onClick={() => openExerciseSheet(exercise, index)}
                      onKeyDown={(event) => moveExerciseFocus(event, exercise.id)}
                      key={exercise.id}
                    >
                      <span className={styles.guidedExerciseName}>
                        <span className={styles.guidedRowCheck} data-visible={isComplete} aria-hidden="true">✓</span>
                        <span className={styles.guidedExerciseText}>
                          <span>{exercise.name}</span>
                          {techniqueLabel ? (
                            <span className={styles.guidedTechniqueChip}>{techniqueLabel.short}</span>
                          ) : null}
                        </span>
                      </span>
                      <span>{exercise.targetSets}</span>
                      <span>{exercise.targetReps}</span>
                      <span>{lastWeight !== null ? formatDecimalEs(lastWeight) : "—"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section
            className={styles.guidedSessionProgress}
            data-complete={allRegistrationsComplete}
            aria-live="polite"
          >
            <div>
              <strong>Avance de la sesión</strong>
              <span>{completedCount} de {exercises.length} ejercicios registrados</span>
            </div>
            <strong>{Math.round((completedCount / exercises.length) * 100)}%</strong>
          </section>
        </article>

        <footer className={styles.guidedSessionFooter}>
          {saveCompletedTrainingStatus === "error" ? (
            <div className={styles.guidedSaveError} role="alert">
              <strong>No se pudo guardar el entrenamiento</strong>
              <span>{isDuplicateConflict ? notice : "Tus registros siguen aquí. Vuelve a intentarlo."}</span>
            </div>
          ) : null}
          <button
            className={styles.workoutPrimaryButton}
            type="button"
            onClick={saveCompletedTrainingStatus === "error"
              ? retrySaveCompletedTraining
              : saveCompletedTraining}
            disabled={!canSaveTraining || isBusy}
            aria-busy={isSavingCompletion || undefined}
          >
            {isSavingCompletion ? <span className={styles.workoutSpinner} aria-hidden="true" /> : null}
            {saveCompletedTrainingStatus === "error" ? "Reintentar guardado" : finishButtonLabel}
          </button>
        </footer>
      </div>

      {canMountSheet ? (
        <ExerciseRegistrationSheet
          exercise={activeExercise}
          exerciseIndex={openExerciseIndex}
          exerciseCount={exercises.length}
          draft={draft}
          registrationComplete={registrationComplete}
          registrationCommit={registrationCommit}
          isBusy={isBusy}
          performancePresentation={performancePresentation}
          latestExercisePerformance={latestExercisePerformance}
          performanceStatus={performanceStatus}
          observationPresentation={observationPresentation}
          retryExerciseHistory={retryExerciseHistory}
          openReferencePanel={sheetState.expandedPanel}
          onToggleReferencePanel={(panel) => {
            setSheetState((current) => toggleActiveWorkoutSheetPanel(current, panel));
          }}
          onWeightChange={(value) => updateSelectedExerciseDraft({
            weight: readWeightInput(value, draft.weight),
          })}
          onRepetitionsChange={(index, value) => {
            const next = [...draft.reps];
            next[index] = readOptionalNumber(value);
            updateSelectedExerciseDraft({ reps: next });
          }}
          observationValue={draft.observation}
          onObservationChange={(value) => updateSelectedExerciseDraft({ observation: value })}
          onCommitRegistration={commitExerciseRegistration}
          onClose={closeExerciseSheet}
          videoReference={activeVideoReference}
          techniqueCapture={activeAdvancedExercise?.capture
            ? { technique: activeAdvancedExercise.technique, capture: activeAdvancedExercise.capture }
            : null}
        />
      ) : null}
    </>
  );
}
