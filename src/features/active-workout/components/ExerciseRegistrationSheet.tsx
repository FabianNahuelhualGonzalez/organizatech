"use client";

import { X } from "lucide-react";
import {
  Fragment,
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
import { ExerciseMethodGuide } from "@/features/active-workout/components/ExerciseMethodGuide";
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
import { formatDecimalEs, parseDecimalWeightInput } from "@/lib/progress/weight-format";
import type { ExerciseTemplate } from "@/lib/progress/types";
import type {
  AdvancedWorkoutCaptureSet,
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

type CaptureSetState = "done" | "current" | "pending";

function isCaptureSetDone(set: AdvancedWorkoutCaptureSet) {
  return set.completed && set.drops.every((drop) => drop.completed);
}

function getCaptureSetState(set: AdvancedWorkoutCaptureSet, index: number, currentIndex: number): CaptureSetState {
  if (isCaptureSetDone(set)) return "done";
  return index === currentIndex ? "current" : "pending";
}

function getDropStepState(done: boolean, current: boolean): CaptureSetState {
  return done ? "done" : current ? "current" : "pending";
}

function sumEnteredReps(set: AdvancedWorkoutCaptureSet) {
  return [set.reps, ...set.drops.map((drop) => drop.reps)]
    .reduce((total, value) => total + (/^\d+$/.test(value) ? Number(value) : 0), 0);
}

function formatSigned(value: number, unit: string) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${formatDecimalEs(Math.abs(value))} ${unit}`;
}

/** Diferencia entre una serie de pirámide y la anterior: "↑ +2 kg · −2 reps". */
function formatPyramidDelta(previous: AdvancedWorkoutCaptureSet, current: AdvancedWorkoutCaptureSet) {
  const kgDiff = current.targetKg - previous.targetKg;
  const repsDiff = previous.toFailure || current.toFailure ? null : current.targetReps - previous.targetReps;
  if (kgDiff === 0 && !repsDiff) return null;
  const arrow = kgDiff > 0 ? "↑" : kgDiff < 0 ? "↓" : "=";
  return `${arrow} ${formatSigned(kgDiff, "kg")}${repsDiff ? ` · ${formatSigned(repsDiff, "reps")}` : ""}`;
}

/** Separadores del drop set: series normales y serie(s) final(es) con bajadas. */
function buildDropSetSections(technique: AdvancedWorkoutTechnique | null, sets: readonly AdvancedWorkoutCaptureSet[]) {
  const sections = new Map<number, { text: string; tone: "neutral" | "drop" }>();
  if (technique !== "drop_set") return sections;
  const firstDropIndex = sets.findIndex((set) => set.drops.length > 0);
  if (firstDropIndex <= 0 || !sets.slice(firstDropIndex).every((set) => set.drops.length > 0)) return sections;
  sections.set(0, { text: "Series normales", tone: "neutral" });
  sections.set(firstDropIndex, {
    text: sets.length - firstDropIndex === 1 ? "Serie final" : "Series finales",
    tone: "drop",
  });
  return sections;
}

type PlanFeedbackTone = "above" | "below";

/**
 * Compara lo anotado con el objetivo de la misma serie o bajada: "+3 kg sobre el plan" (verde),
 * "2 reps menos" (ámbar). Sólo presentación; no participa en goals ni en el registro.
 */
function buildPlanFeedback(input: {
  readonly kg: string;
  readonly reps: string;
  readonly targetKg: number;
  readonly targetReps: number | null;
}) {
  const items: { text: string; tone: PlanFeedbackTone }[] = [];
  const kg = parseDecimalWeightInput(input.kg.trim().replace(/[,.]$/, ""));
  if (kg !== null) {
    const diff = Math.round((kg - input.targetKg) * 100) / 100;
    if (diff !== 0) {
      items.push({
        text: `${formatSigned(diff, "kg")} ${diff > 0 ? "sobre" : "bajo"} el plan`,
        tone: diff > 0 ? "above" : "below",
      });
    }
  }
  if (input.targetReps !== null && /^\d+$/.test(input.reps)) {
    const diff = Number(input.reps) - input.targetReps;
    if (diff !== 0) {
      const amount = Math.abs(diff);
      items.push({
        text: `${amount} ${amount === 1 ? "rep" : "reps"} ${diff > 0 ? "más" : "menos"}`,
        tone: diff > 0 ? "above" : "below",
      });
    }
  }
  return items;
}

function PlanFeedback(props: Parameters<typeof buildPlanFeedback>[0]) {
  const items = buildPlanFeedback(props);
  if (items.length === 0) return null;
  return (
    <span className={styles.workoutPlanFeedback}>
      {items.map((item, index) => (
        <Fragment key={item.text}>
          {index > 0 ? <span aria-hidden="true"> · </span> : null}
          <span data-tone={item.tone}>{item.text}</span>
        </Fragment>
      ))}
    </span>
  );
}

function SetStateNote({ state }: { readonly state: CaptureSetState }) {
  if (state === "done") return <em className={styles.workoutTechniqueState} data-tone="done">✓ Realizado</em>;
  if (state === "current") return <em className={styles.workoutTechniqueState} data-tone="current">Serie actual</em>;
  return null;
}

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
  const technique = techniqueCapture?.technique ?? null;
  const currentSetIndex = capture ? capture.sets.findIndex((set) => !isCaptureSetDone(set)) : -1;
  const sections = buildDropSetSections(technique, capture?.sets ?? []);
  const showPyramidDelta = technique === "ascending" || technique === "descending";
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
          <div className={styles.workoutSheetMain}>
            {videoReference ?? null}
            {capture ? (
              <div className={styles.workoutTechniqueCapture}>
                <ExerciseMethodGuide
                  key={exercise.id}
                  technique={technique ?? "linear"}
                  sets={capture.sets}
                  currentSetIndex={currentSetIndex}
                />
                <div className={styles.workoutTechniqueSets}>
                  {capture.sets.map((set, setIndex) => {
                    const setState = getCaptureSetState(set, setIndex, currentSetIndex);
                    const sectionLabel = sections.get(setIndex) ?? null;
                    const delta = showPyramidDelta && setIndex > 0
                      ? formatPyramidDelta(capture.sets[setIndex - 1], set)
                      : null;
                    const kgField = (
                      <label className={styles.workoutTechniqueField}>
                        <small aria-hidden="true">KG</small>
                        <input
                          className={styles.workoutTechniqueInput}
                          ref={setIndex === 0 ? weightInputRef : undefined}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder={formatDecimalEs(set.targetKg)}
                          value={set.kg}
                          aria-label={`KG de la serie ${setIndex + 1}`}
                          onChange={(event) => capture.updateValue(set.id, null, { kg: event.target.value })}
                        />
                      </label>
                    );
                    const repsField = (
                      <label className={styles.workoutTechniqueField}>
                        <small aria-hidden="true">REPS</small>
                        <input
                          className={styles.workoutTechniqueInput}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          placeholder={set.toFailure ? "–" : String(set.targetReps)}
                          value={set.reps}
                          aria-label={`Repeticiones de la serie ${setIndex + 1}`}
                          onChange={(event) => capture.updateValue(set.id, null, { reps: event.target.value })}
                        />
                      </label>
                    );

                    return (
                      <Fragment key={set.id}>
                        {sectionLabel ? (
                          <p className={styles.workoutTechniqueSection} data-tone={sectionLabel.tone}>
                            {sectionLabel.text}
                          </p>
                        ) : null}
                        {delta ? <p className={styles.workoutTechniqueDelta}>{delta}</p> : null}
                        {set.drops.length === 0 ? (
                          <fieldset className={styles.workoutTechniqueSet} data-state={setState}>
                            <legend className={styles.srOnly}>Serie {setIndex + 1}</legend>
                            <div className={styles.workoutTechniqueSetRow}>
                              <span className={styles.workoutTechniqueTarget}>
                                <span><strong>S{setIndex + 1}</strong> {formatActiveWorkoutCaptureTarget(set)}</span>
                                <span className={styles.workoutTechniqueNotes}>
                                  <SetStateNote state={setState} />
                                  <PlanFeedback
                                    kg={set.kg}
                                    reps={set.reps}
                                    targetKg={set.targetKg}
                                    targetReps={set.toFailure ? null : set.targetReps}
                                  />
                                </span>
                              </span>
                              <span className={styles.workoutTechniqueInputs}>{kgField}{repsField}</span>
                            </div>
                          </fieldset>
                        ) : (
                          <fieldset className={styles.workoutDropBlock} data-state={setState}>
                            <legend className={styles.srOnly}>
                              Serie {setIndex + 1}: {set.toFailure ? "al fallo" : "serie"} y {set.drops.length}{" "}
                              {set.drops.length === 1 ? "bajada" : "bajadas"} de peso
                            </legend>
                            <div className={styles.workoutDropBlockHeader}>
                              <div>
                                <strong>S{setIndex + 1} · Drop set</strong>
                                <span>Una sola serie larga: sin descanso entre pasos</span>
                              </div>
                              <span className={styles.workoutDropBlockTotal}>{sumEnteredReps(set)} reps</span>
                            </div>
                            <ol className={styles.workoutDropSteps}>
                              <li
                                className={styles.workoutDropStep}
                                data-state={getDropStepState(set.completed, setState === "current" && !set.completed)}
                              >
                                <span className={styles.workoutDropStepNumber} aria-hidden="true">
                                  {set.completed ? "✓" : 1}
                                </span>
                                <span className={styles.workoutDropStepLabel}>
                                  <strong>{set.toFailure ? "Al fallo" : "Serie"}</strong>
                                  <span>
                                    {formatDecimalEs(set.targetKg)} kg · {set.toFailure
                                      ? "Haz todas las que puedas"
                                      : `Objetivo ${set.targetReps} reps`}
                                  </span>
                                  <PlanFeedback
                                    kg={set.kg}
                                    reps={set.reps}
                                    targetKg={set.targetKg}
                                    targetReps={set.toFailure ? null : set.targetReps}
                                  />
                                </span>
                                <span className={styles.workoutTechniqueInputs}>{kgField}{repsField}</span>
                              </li>
                              {set.drops.map((drop, dropIndex) => {
                                const firstPendingDrop = set.drops.findIndex((item) => !item.completed);
                                const isCurrentStep = setState === "current" && set.completed && firstPendingDrop === dropIndex;
                                return (
                                  <Fragment key={drop.id}>
                                    <li className={styles.workoutDropLink} aria-hidden="true">
                                      <span>↓ sin descanso · baja a {formatDecimalEs(drop.targetKg)} kg</span>
                                    </li>
                                    <li
                                      className={styles.workoutDropStep}
                                      data-state={getDropStepState(drop.completed, isCurrentStep)}
                                    >
                                      <span className={styles.workoutDropStepNumber} aria-hidden="true">
                                        {drop.completed ? "✓" : dropIndex + 2}
                                      </span>
                                      <span className={styles.workoutDropStepLabel}>
                                        <strong>Bajada {dropIndex + 1}</strong>
                                        <span>{formatDecimalEs(drop.targetKg)} kg · Objetivo {drop.targetReps} reps</span>
                                        <PlanFeedback
                                          kg={drop.kg}
                                          reps={drop.reps}
                                          targetKg={drop.targetKg}
                                          targetReps={drop.targetReps}
                                        />
                                      </span>
                                      <span className={styles.workoutTechniqueInputs}>
                                        <label className={styles.workoutTechniqueField}>
                                          <small aria-hidden="true">KG</small>
                                          <input
                                            className={styles.workoutTechniqueInput}
                                            type="text"
                                            inputMode="decimal"
                                            autoComplete="off"
                                            placeholder={formatDecimalEs(drop.targetKg)}
                                            value={drop.kg}
                                            aria-label={`KG de la bajada ${dropIndex + 1} de la serie ${setIndex + 1}`}
                                            onChange={(event) => capture.updateValue(set.id, drop.id, { kg: event.target.value })}
                                          />
                                        </label>
                                        <label className={styles.workoutTechniqueField}>
                                          <small aria-hidden="true">REPS</small>
                                          <input
                                            className={styles.workoutTechniqueInput}
                                            type="number"
                                            min={0}
                                            step={1}
                                            inputMode="numeric"
                                            placeholder={String(drop.targetReps)}
                                            value={drop.reps}
                                            aria-label={`Repeticiones de la bajada ${dropIndex + 1} de la serie ${setIndex + 1}`}
                                            onChange={(event) => capture.updateValue(set.id, drop.id, { reps: event.target.value })}
                                          />
                                        </label>
                                      </span>
                                    </li>
                                  </Fragment>
                                );
                              })}
                            </ol>
                          </fieldset>
                        )}
                      </Fragment>
                    );
                  })}
                </div>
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
          </div>

          <div className={styles.workoutSheetAside}>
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
