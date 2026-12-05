"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { AdvancedExerciseVideoReference } from "@/features/training-cycle-builder/active-workout/components/AdvancedExerciseExecutionFields";
import { TrainingCycleExecutionSyncStatus } from "@/features/training-cycle-builder/active-workout/components/TrainingCycleExecutionSyncStatus";
import { useTrainingCycleExecutionDraft, useTrainingCycleExecutionSync } from "@/features/training-cycle-builder/active-workout/hooks/use-training-cycle-execution";
import {
  buildRecordOwnTrainingCycleExecutionPayload,
  getTrainingCycleExecutionExerciseDraft,
  isTrainingCycleExecutionDraftReady,
  isTrainingCycleExecutionExerciseReady,
  projectTrainingCycleCaptureToLegacyDraft,
  requiresTrainingCycleSetCapture,
  resolveAdvancedWorkoutVideoReferences,
  summarizeTrainingCycleExecutionCapture,
  type AdvancedWorkoutExecutionContext,
  type RecordOwnTrainingCycleExecutionPayload,
} from "@/features/training-cycle-builder/active-workout/model/active-workout-execution";
import { ScopedTrainingCycleExecutionPayloadOwner } from "@/features/training-cycle-builder/active-workout/model/scoped-training-cycle-execution-payload-owner";
import type { TrainingCycleRpcSnapshot } from "@/features/training-cycle-builder/data/training-cycle-rpc-types";
import type {
  AdvancedWorkoutExecutionIntegration,
  AdvancedWorkoutExerciseCapture,
  AdvancedWorkoutLastExecution,
} from "@/lib/training/advanced-workout-execution-contract";
import { formatDecimalEs } from "@/lib/progress/weight-format";
import {
  buildCycleExerciseComparisonRows,
  getCycleExerciseLastTopKg,
  getCycleExerciseLastTotalReps,
  type CycleExerciseDetail,
  type CycleExerciseDetails,
} from "@/lib/training/cycle-exercise-details";
import { getOwnCycleExerciseDetails } from "@/lib/training/cycle-exercise-details-repository";
import type { ExerciseTemplate } from "@/lib/progress/types";
import type { BrowserStorageScope } from "@/lib/storage/browser-storage";
import type { ExerciseDraft } from "@/lib/training/training-exercise-draft";

export interface TrainingCycleActiveWorkoutControllerInput {
  readonly enabled: boolean;
  readonly userId: string | null;
  readonly storageScope: BrowserStorageScope | null;
  readonly snapshot: TrainingCycleRpcSnapshot | null;
  readonly workoutAttemptId: string | null;
  readonly performedAt: string | null;
  readonly exercises: readonly ExerciseTemplate[];
  readonly legacyDrafts: Readonly<Record<string, ExerciseDraft | undefined>>;
  readonly updateLegacyDraft: (
    exercise: ExerciseTemplate,
    patch: Partial<ExerciseDraft>,
  ) => void;
  readonly write: (payload: RecordOwnTrainingCycleExecutionPayload) => Promise<unknown>;
}

export interface TrainingCycleActiveWorkoutController {
  readonly integration?: AdvancedWorkoutExecutionIntegration;
  readonly syncStatus?: ReactNode;
  readonly captureLegacyOperationScope: () => string | null;
  readonly syncAfterLegacyCompletion: (capturedScopeKey: string | null) => void;
}

function toLastExecution(exercise: CycleExerciseDetail | undefined): AdvancedWorkoutLastExecution | null {
  if (!exercise?.last) return null;
  return {
    performedOn: exercise.last.performedOn,
    rows: buildCycleExerciseComparisonRows(exercise)
      .filter((row) => row.kind === "drop" || row.last || row.plan)
      .map((row) => ({
        key: row.key,
        kind: row.kind,
        label: row.kind === "set" ? `S${row.label}` : row.label,
        value: row.last
          ? `${row.last.reps} × ${formatDecimalEs(row.last.kg)} kg${row.last.reachedFailure ? " · fallo ✓" : ""}`
          : "—",
        reachedFailure: row.last?.reachedFailure ?? false,
      })),
    totalReps: getCycleExerciseLastTotalReps(exercise),
    topKg: getCycleExerciseLastTopKg(exercise),
  };
}

export function useTrainingCycleActiveWorkoutController(
  input: TrainingCycleActiveWorkoutControllerInput,
): TrainingCycleActiveWorkoutController {
  const { legacyDrafts } = input;
  const updateLegacyDraftRef = useRef(input.updateLegacyDraft);
  updateLegacyDraftRef.current = input.updateLegacyDraft;
  const payloadOwnerRef = useRef<ScopedTrainingCycleExecutionPayloadOwner | null>(null);
  if (!payloadOwnerRef.current) {
    payloadOwnerRef.current = new ScopedTrainingCycleExecutionPayloadOwner();
  }

  const identityScopeKey = input.enabled && input.userId && input.snapshot
    ? `${input.userId}:${input.snapshot.cycleId}`
    : null;
  const activeScopeKey = identityScopeKey && input.workoutAttemptId
    ? `${identityScopeKey}:${input.workoutAttemptId}`
    : null;

  // Ref fail-closed: el scope activo se invalida antes de ejecutar un callback legacy.
  payloadOwnerRef.current.replaceScope(activeScopeKey);

  const onPayloadReady = useCallback((payload: RecordOwnTrainingCycleExecutionPayload) => {
    payloadOwnerRef.current?.publish(payload);
  }, []);
  const context = useMemo<AdvancedWorkoutExecutionContext | undefined>(() => {
    if (
      !activeScopeKey
      || !input.snapshot
      || !input.storageScope
      || !input.workoutAttemptId
      || !input.performedAt
    ) return undefined;
    return {
      storageScope: input.storageScope,
      snapshot: input.snapshot,
      workoutAttemptId: input.workoutAttemptId,
      performedAt: input.performedAt,
      onPayloadReady,
    };
  }, [
    activeScopeKey,
    input.performedAt,
    input.snapshot,
    input.storageScope,
    input.workoutAttemptId,
    onPayloadReady,
  ]);

  const execution = useTrainingCycleExecutionDraft({
    context,
    exercises: input.exercises,
    legacyDrafts,
  });
  const { syncLegacyDrafts, updateCaptureValue } = execution;
  // Referencia por serie de la última ejecución del ciclo (sólo lectura y complementaria).
  const detailsScopeKey = identityScopeKey;
  const [lastDetails, setLastDetails] = useState<{
    readonly scopeKey: string;
    readonly details: CycleExerciseDetails;
  } | null>(null);
  const detailsUserId = input.userId;
  const detailsCycleId = input.snapshot?.cycleId ?? null;
  useEffect(() => {
    if (!detailsScopeKey || !detailsUserId || !detailsCycleId) return;
    let current = true;
    getOwnCycleExerciseDetails(detailsUserId, detailsCycleId)
      .then((details) => { if (current) setLastDetails({ scopeKey: detailsScopeKey, details }); })
      .catch(() => { /* Sin detalle: la hoja conserva el registro histórico actual. */ });
    return () => { current = false; };
  }, [detailsCycleId, detailsScopeKey, detailsUserId]);
  const lastExerciseByLineage = useMemo(() => {
    const map = new Map<string, CycleExerciseDetail>();
    if (lastDetails && lastDetails.scopeKey === detailsScopeKey) {
      for (const item of lastDetails.details.exercises) {
        if (!map.has(item.lineageId)) map.set(item.lineageId, item);
      }
    }
    return map;
  }, [detailsScopeKey, lastDetails]);
  const videoReferences = useMemo(
    () => resolveAdvancedWorkoutVideoReferences({
      enabled: input.enabled,
      userId: input.userId,
      storageScope: input.storageScope,
      snapshot: input.snapshot,
      exercises: input.exercises,
    }),
    [input.enabled, input.exercises, input.snapshot, input.storageScope, input.userId],
  );
  const payload = useMemo(() => {
    if (!execution.plan || !execution.draft) return null;
    try {
      return buildRecordOwnTrainingCycleExecutionPayload({
        plan: execution.plan,
        draft: execution.draft,
      });
    } catch {
      return null;
    }
  }, [execution.draft, execution.plan]);

  useEffect(() => {
    syncLegacyDrafts();
  }, [legacyDrafts, syncLegacyDrafts]);

  const integration = useMemo<AdvancedWorkoutExecutionIntegration | undefined>(() => {
    if ((!execution.plan || !execution.draft) && videoReferences.length === 0) return undefined;
    const exerciseByLegacyId = new Map<string, ReturnType<AdvancedWorkoutExecutionIntegration["getExercise"]>>();
    if (execution.plan && execution.draft) {
      for (const resolved of execution.plan.exercises) {
        const draft = getTrainingCycleExecutionExerciseDraft(
          execution.draft,
          resolved.plan.snapshotId,
        );
        if (!draft) {
          exerciseByLegacyId.set(resolved.legacyExercise.id, null);
          continue;
        }
        const { legacyExercise, plan: exercisePlan } = resolved;
        const capture: AdvancedWorkoutExerciseCapture | null = requiresTrainingCycleSetCapture(exercisePlan)
          ? {
              sets: exercisePlan.sets.flatMap((setPlan) => {
                const set = draft.sets.find((item) => item.planSetId === setPlan.snapshotId);
                if (!set) return [];
                return [{
                  id: setPlan.snapshotId,
                  targetKg: setPlan.targetKg,
                  targetReps: setPlan.targetReps,
                  toFailure: setPlan.toFailure,
                  kg: set.kg,
                  reps: set.reps,
                  completed: set.completed,
                  reachedFailure: set.reachedFailure,
                  drops: setPlan.drops.flatMap((dropPlan) => {
                    const drop = set.drops.find((item) => item.planDropId === dropPlan.snapshotId);
                    return drop ? [{
                      id: dropPlan.snapshotId,
                      targetKg: dropPlan.targetKg,
                      targetReps: dropPlan.targetReps,
                      kg: drop.kg,
                      reps: drop.reps,
                      completed: drop.completed,
                    }] : [];
                  }),
                }];
              }),
              summary: summarizeTrainingCycleExecutionCapture(exercisePlan, draft),
              lastExecution: toLastExecution(lastExerciseByLineage.get(exercisePlan.exerciseLineageId)),
              updateValue: (setId, dropId, patch) => {
                const next = updateCaptureValue({
                  planExerciseId: exercisePlan.snapshotId,
                  planSetId: setId,
                  planDropId: dropId,
                  patch,
                });
                const nextExercise = getTrainingCycleExecutionExerciseDraft(next, exercisePlan.snapshotId);
                if (!nextExercise) return;
                const projection = projectTrainingCycleCaptureToLegacyDraft(nextExercise);
                updateLegacyDraftRef.current(legacyExercise, {
                  weight: projection.weight,
                  reps: [...projection.reps],
                });
              },
            }
          : null;
        exerciseByLegacyId.set(legacyExercise.id, {
          isReady: isTrainingCycleExecutionExerciseReady(draft),
          technique: exercisePlan.technique,
          capture,
        });
      }
    }
    const videoReferenceByLegacyId = new Map(videoReferences.map((reference) => [
      reference.exerciseId,
      reference.safeVideoUrl,
    ]));
    const exerciseNameByLegacyId = new Map(input.exercises.map((exercise) => [exercise.id, exercise.name]));
    return {
      isReady: execution.plan && execution.draft
        ? payload !== null && isTrainingCycleExecutionDraftReady(execution.draft)
        : true,
      publishPendingPayload: () => {
        if (!execution.plan || !execution.draft) return true;
        if (!payload) return false;
        onPayloadReady(payload);
        return true;
      },
      getExercise: (legacyExerciseId) => exerciseByLegacyId.get(legacyExerciseId) ?? null,
      getExerciseVideoReference: (legacyExerciseId) => {
        const safeVideoUrl = videoReferenceByLegacyId.get(legacyExerciseId);
        const exerciseName = exerciseNameByLegacyId.get(legacyExerciseId);
        return safeVideoUrl && exerciseName ? (
          <AdvancedExerciseVideoReference
            exerciseName={exerciseName}
            safeVideoUrl={safeVideoUrl}
          />
        ) : null;
      },
    };
  }, [
    execution,
    input.exercises,
    lastExerciseByLineage,
    onPayloadReady,
    payload,
    updateCaptureValue,
    videoReferences,
  ]);

  const [syncScopeKey, setSyncScopeKey] = useState<string | null>(null);
  const syncIdentityRef = useRef<string | null>(null);
  useEffect(() => {
    if (identityScopeKey !== syncIdentityRef.current) {
      syncIdentityRef.current = identityScopeKey;
      setSyncScopeKey(activeScopeKey);
      return;
    }
    if (activeScopeKey) setSyncScopeKey(activeScopeKey);
  }, [activeScopeKey, identityScopeKey]);
  const sync = useTrainingCycleExecutionSync({ scopeKey: syncScopeKey, write: input.write });

  const captureLegacyOperationScope = useCallback(
    () => payloadOwnerRef.current?.captureLegacyOperationScope() ?? null,
    [],
  );
  const syncAfterLegacyCompletion = useCallback((capturedScopeKey: string | null) => {
    const pending = payloadOwnerRef.current?.consumeAfterLegacyCompletion(capturedScopeKey);
    if (pending) void sync.syncAfterLegacyCompletion(pending.payload);
  }, [sync]);
  const syncStatus = useMemo(() => {
    if (sync.state.status === "idle") return undefined;
    if (sync.state.status === "error") {
      return (
        <TrainingCycleExecutionSyncStatus
          presentation={{ status: "error", retry: () => { void sync.retry(); } }}
        />
      );
    }
    return <TrainingCycleExecutionSyncStatus presentation={{ status: sync.state.status }} />;
  }, [sync]);

  return {
    integration,
    syncStatus,
    captureLegacyOperationScope,
    syncAfterLegacyCompletion,
  };
}
