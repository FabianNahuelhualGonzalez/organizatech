"use client";

import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";

import { ArrowRight } from "lucide-react";

import { DashboardCoachCard } from "@/features/dashboard/components/dashboard-coach-card";
import { DashboardDayDots } from "@/features/dashboard/components/dashboard-day-dots";
import { DashboardHelpButton } from "@/features/dashboard/components/dashboard-help-sheet";
import { DashboardMetricsCard } from "@/features/dashboard/components/dashboard-metrics-card";
import { DashboardRoutineReady } from "@/features/dashboard/components/dashboard-routine-ready";
import { DashboardTrainingCardContent } from "@/features/dashboard/components/dashboard-training-card-content";
import { DashboardWelcome } from "@/features/dashboard/components/dashboard-welcome";
import styles from "@/features/dashboard/components/dashboard.module.css";
import { WeeklyProgressSvg } from "@/features/dashboard/components/weekly-progress-svg";
import {
  buildDashboardCoachAnalytics,
  buildDashboardTrainingCardModel,
} from "@/lib/dashboard/dashboard-card-model";
import {
  resolveDashboardCardVisibility,
  resolveDashboardCarouselDays,
} from "@/lib/dashboard/dashboard-card-selector";
import {
  getCurrentSantiagoWeekDates,
  getTrainingDayCode,
} from "@/lib/dashboard/dashboard-santiago-calendar";
import {
  findDashboardEntries,
  findDashboardSessionForDay,
  getDashboardEntryExerciseIdentity,
  getDashboardExerciseIdentity,
} from "@/lib/dashboard/dashboard-session-selection";
import {
  buildEmptyCurrentWeekCoachFeedback,
  buildWeeklyProgressTrendLabel,
  resolveDashboardCoachVisualStatus,
  resolveIsCurrentWeekEmptyCoach,
} from "@/lib/dashboard/dashboard-presentation";
import type { DashboardTrainingCardData } from "@/lib/dashboard/dashboard-types";
import {
  calculateWeeklyComparison,
  calculateWeeklySummary,
} from "@/lib/progress/calculations";
import type {
  ExerciseEntry,
  ExerciseTemplate,
  TrainingSession,
} from "@/lib/progress/types";
import type { WeeklyEquivalentProgressResult } from "@/lib/progress/weekly-equivalent-progress";
import { getSessionEffectiveCalendarWeekStart } from "@/lib/training/cycle-calendar-week";
import { getCycleScopedDayCoverage } from "@/lib/training/cycle-scoped-plan-edit";
import { getSantiagoDateKey } from "@/lib/training/santiago-training-date";
import { flexibleRoutineLabel, formatFlexibleTrainingDate } from "@/lib/training/flexible-training-schedule";
import { latestFlexibleRoutineSession } from "@/lib/training/flexible-training-progress";
import { buildTrainingCoachDashboardInput } from "@/lib/training/training-coach-dashboard-mapper";
import { buildTrainingCoachFeedback } from "@/lib/training/training-coach-feedback";
import {
  resolveActiveCarouselIndex,
  resolveTrainingCarouselAction,
} from "@/lib/training/training-carousel-card-presentation";

const SANTIAGO_DAY_FORMATTER = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  weekday: "long",
  day: "numeric",
  month: "long",
});

/** Sólo el primer nombre, para el saludo. Sin nombre se usa el saludo genérico. */
function resolveGreetingName(firstName: string | null | undefined) {
  const [name] = (firstName ?? "").trim().split(/\s+/);
  return name ? name : undefined;
}

export interface DashboardScreenProps {
  /** Nombre del perfil del alumno (opcional). Sólo se muestra el primer nombre. */
  firstName?: string | null;
  exercises: ExerciseTemplate[];
  hasTrainingEntries: boolean;
  hasRoutinePlan: boolean;
  usesCycleScopedSessions: boolean;
  flexibleSchedule?: boolean;
  day: string;
  weekDays: readonly string[];
  dayExercises: ExerciseTemplate[];
  summary: ReturnType<typeof calculateWeeklySummary>;
  weeklyEquivalentProgress: WeeklyEquivalentProgressResult;
  currentWeek: number;
  entries: ExerciseEntry[];
  sessions: TrainingSession[];
  startRegistration: () => void;
  goToRoutine: () => void;
  viewSummary: (day: string) => void;
  switchDay: (day: string) => void;
}

export function DashboardScreen({
  firstName,
  exercises,
  hasTrainingEntries,
  hasRoutinePlan,
  usesCycleScopedSessions,
  flexibleSchedule = false,
  day,
  weekDays,
  dayExercises,
  summary,
  weeklyEquivalentProgress,
  currentWeek,
  entries,
  sessions,
  startRegistration,
  goToRoutine,
  viewSummary,
  switchDay,
}: DashboardScreenProps) {
  const hasTodayRoutine = dayExercises.length > 0;
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const lastCarouselDay = useRef(day);
  const programmaticScrollDay = useRef<string | null>(null);
  const [activeCarouselDay, setActiveCarouselDay] = useState(day);
  const carouselDays = useMemo(
    () => resolveDashboardCarouselDays(hasRoutinePlan, weekDays, day),
    [hasRoutinePlan, weekDays, day],
  );
  const currentWeekDates = useMemo(() => getCurrentSantiagoWeekDates(), []);
  const currentWeekStart = currentWeekDates.Lunes;
  const activeSessions = useMemo(
    () => sessions.filter((session) => (
      session.status === "completed" &&
      !session.deletedAt &&
      (usesCycleScopedSessions
        ? getSessionEffectiveCalendarWeekStart(session) === currentWeekStart
        : session.calendarWeekStart === currentWeekStart)
    )),
    [sessions, currentWeekStart, usesCycleScopedSessions],
  );

  useEffect(() => {
    setActiveCarouselDay(day);
    lastCarouselDay.current = day;
    programmaticScrollDay.current = null;
    const index = carouselDays.indexOf(day);
    const container = carouselRef.current;
    const slide = index >= 0 ? container?.children.item(index) as HTMLElement | null : null;
    const firstSlide = container?.children.item(0) as HTMLElement | null;
    if (container && slide && firstSlide) {
      const targetLeft = slide.offsetLeft - firstSlide.offsetLeft;
      if (Math.abs(container.scrollLeft - targetLeft) < 2) return;
      // Las flechas y los puntos cambian `day`: mientras dura el desplazamiento animado se ignoran
      // las posiciones intermedias para no devolver el carrusel a un día anterior.
      programmaticScrollDay.current = day;
      container.scrollTo({ left: targetLeft, behavior: "smooth" });
      const releaseTimer = setTimeout(() => {
        programmaticScrollDay.current = null;
      }, 1000);
      return () => clearTimeout(releaseTimer);
    }
  }, [day, carouselDays]);

  function getDashboardDayData(item: string): DashboardTrainingCardData & {
    title: string;
    session: TrainingSession | undefined;
  } {
    const itemExercises = exercises.filter((exercise) => (exercise.day ?? item) === item);
    const expectedDate = currentWeekDates[item] ?? "";
    const plannedDay = getTrainingDayCode(item);
    const session = flexibleSchedule
      ? latestFlexibleRoutineSession(activeSessions, itemExercises[0]?.cycleDayId)
      : findDashboardSessionForDay(activeSessions, itemExercises, expectedDate, plannedDay, usesCycleScopedSessions);
    const sessionEntries = session ? findDashboardEntries(session.entries, itemExercises, expectedDate, usesCycleScopedSessions) : [];
    const allMatchingEntries = usesCycleScopedSessions ? [] : findDashboardEntries(entries, itemExercises, expectedDate, false);
    const fallbackEntries = sessionEntries.length > 0 ? [] : allMatchingEntries;
    const itemEntries = usesCycleScopedSessions
      ? sessionEntries
      : sessionEntries.length > 0
        ? sessionEntries
        : fallbackEntries;
    const itemMetrics = itemEntries.length > 0 ? calculateWeeklyComparison(itemEntries) : [];
    const coverage = usesCycleScopedSessions
      ? getCycleScopedDayCoverage(itemExercises, itemEntries)
      : null;
    const status = coverage?.status ?? (Boolean(session) || fallbackEntries.length > 0 ? "completed" : "pending");
    const isCompleted = status === "completed";
    const pendingExercises = coverage
      ? itemExercises.filter((exercise) =>
        !coverage.registeredIds.has(exercise.trainingCycleExerciseId ?? exercise.id))
      : isCompleted
        ? []
        : itemExercises;

    return {
      day: item,
      displayDay: flexibleSchedule ? flexibleRoutineLabel(item) : undefined,
      completedOn: flexibleSchedule && session ? formatFlexibleTrainingDate(session.trainedDate) : undefined,
      title: itemExercises.length > 0 ? `Entrenamiento · ${flexibleSchedule ? flexibleRoutineLabel(item) : item}` : `Entrenamiento · ${item}: no registra entrenamientos`,
      exercises: itemExercises,
      metrics: itemMetrics,
      session,
      status,
      registeredCount: coverage?.registeredCount ?? itemMetrics.length,
      plannedCount: coverage?.plannedCount ?? itemExercises.length,
      pendingExercises,
      isToday: flexibleSchedule ? session?.trainedDate === getSantiagoDateKey(new Date()) : expectedDate === getSantiagoDateKey(new Date()),
      hasRoutine: itemExercises.length > 0 || isCompleted,
      isCompleted,
    };
  }

  const activeDayData = getDashboardDayData(activeCarouselDay);
  const activeCoachEntries = getDashboardCoachEntries(entries, activeDayData.exercises, usesCycleScopedSessions);
  const activeCoachMetrics = activeDayData.metrics;
  const activeCoachSummary = calculateWeeklySummary(activeCoachMetrics, currentWeek);
  const analytics = buildDashboardCoachAnalytics(activeCoachSummary, activeCoachMetrics);
  const coachInput = useMemo(() => buildTrainingCoachDashboardInput({
    activeDay: activeCarouselDay,
    activeDayCoverage: {
      registeredExercises: activeDayData.registeredCount,
      plannedExercises: activeDayData.plannedCount,
    },
    summary: activeCoachSummary,
    currentMetrics: activeCoachMetrics,
    entries: activeCoachEntries,
    currentWeek,
    weeklyEquivalentProgress,
  }), [
    activeCarouselDay,
    activeCoachEntries,
    activeCoachMetrics,
    activeCoachSummary,
    activeDayData.plannedCount,
    activeDayData.registeredCount,
    currentWeek,
    weeklyEquivalentProgress,
  ]);
  const coachFeedback = useMemo(() => buildTrainingCoachFeedback(coachInput), [coachInput]);
  const isCurrentWeekEmptyCoach = resolveIsCurrentWeekEmptyCoach(
    activeCoachEntries,
    activeCoachMetrics,
    currentWeek,
  );
  const displayedCoachFeedback = isCurrentWeekEmptyCoach
    ? buildEmptyCurrentWeekCoachFeedback()
    : coachFeedback;
  const coachVisualStatus = resolveDashboardCoachVisualStatus({
    isCurrentWeekEmptyCoach,
    comparisonStatus: coachInput.comparisonStatus,
    displayedCoachFeedback,
    comparisonSource: weeklyEquivalentProgress.comparisonSource,
  });
  const activeDayAction = resolveTrainingCarouselAction(activeDayData.status);
  const cardVisibility = resolveDashboardCardVisibility({
    hasRoutinePlan,
    hasTrainingEntries,
    hasTodayRoutine,
    activeDayHasRoutine: activeDayData.hasRoutine,
  });

  function handleTrainingCarouselScroll(event: UIEvent<HTMLDivElement>) {
    const container = event.currentTarget;
    const children = Array.from(container.children) as HTMLElement[];
    const nearestIndex = resolveActiveCarouselIndex({
      scrollLeft: container.scrollLeft,
      viewportWidth: container.clientWidth,
      slides: children.map((child) => ({
        offsetLeft: child.offsetLeft,
        offsetWidth: child.offsetWidth,
      })),
    });

    const nextDay = carouselDays[nearestIndex] ?? activeCarouselDay;
    if (programmaticScrollDay.current) {
      if (nextDay === programmaticScrollDay.current) programmaticScrollDay.current = null;
      return;
    }
    if (nextDay !== lastCarouselDay.current) {
      lastCarouselDay.current = nextDay;
      setActiveCarouselDay(nextDay);
      switchDay(nextDay);
    }
  }

  const greetingName = resolveGreetingName(firstName);
  const getDayLabel = (item: string) => (flexibleSchedule ? flexibleRoutineLabel(item) : item);

  if (cardVisibility.emptyState === "no-plan") {
    return (
      <section className={`screen ${styles.root}`}>
        <DashboardWelcome firstName={greetingName} startRegistration={startRegistration} />
      </section>
    );
  }

  if (cardVisibility.emptyState === "no-entries") {
    // "Tu semana": sólo días de la rutina con ejercicios (weekDays + getDashboardDayData).
    const routineDays = weekDays
      .map((item) => {
        const itemData = getDashboardDayData(item);
        return {
          day: item,
          label: getDayLabel(item),
          routineName: itemData.exercises[0]?.routine ?? "",
          exercises: itemData.exercises,
        };
      })
      .filter((item) => item.exercises.length > 0);
    const selectedDayData = getDashboardDayData(day);

    return (
      <section className={`screen ${styles.root}`}>
        <DashboardRoutineReady
          firstName={greetingName}
          days={routineDays}
          activeDay={day}
          activeDayLabel={getDayLabel(day)}
          activeDayExercises={selectedDayData.exercises}
          activeDayRoutineName={selectedDayData.exercises[0]?.routine ?? ""}
          switchDay={switchDay}
          startAction={cardVisibility.showEmptyRoutineAction ? (
            <button type="button" className={`${styles.primaryButton} ${styles.todayButton}`} onClick={goToRoutine}>
              Empezar entrenamiento de {flexibleSchedule ? getDayLabel(day) : getDayLabel(day).toLowerCase()} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </button>
          ) : null}
        />
      </section>
    );
  }

  const weekDateLabel = SANTIAGO_DAY_FORMATTER.format(new Date());
  const isProgressAhead = weeklyEquivalentProgress.differenceValue > 0;
  const progressToneClass = weeklyEquivalentProgress.differenceValue > 0
    ? styles.diffUp
    : weeklyEquivalentProgress.differenceValue < 0
      ? styles.diffDown
      : styles.diffFlat;

  return (
    <section className={`screen ${styles.root}`}>
      <p className={`${styles.weekDate} ${styles.num}`}>Semana {currentWeek} · {weekDateLabel}</p>
      <DashboardMetricsCard summary={summary} currentWeek={currentWeek} />
      <div className={styles.dataLayout}>
        <div className={styles.dataColumn}>
          <section className={styles.card} data-section="weekly-progress" aria-labelledby="dashboard-progress-title">
            <div className={styles.cardHeader}>
              <div>
                <h3 id="dashboard-progress-title">Progreso semanal</h3>
                <p>Volumen acumulado día a día, contra el mismo punto de la semana anterior.</p>
              </div>
              <DashboardHelpButton topic="weekly-progress" label="¿Qué medimos en el progreso semanal?" />
            </div>
            {weeklyEquivalentProgress.status === "ready" ? (
              <div className={styles.progressBoxes}>
                <div className={styles.progressBox}>
                  <span className={styles.label}>{weeklyEquivalentProgress.referenceLabel}</span>
                  <b className={styles.num}>{weeklyEquivalentProgress.previousVolumeLabel}</b>
                </div>
                <div className={styles.progressBox}>
                  <span className={styles.label}>{weeklyEquivalentProgress.currentLabel}</span>
                  <b className={styles.num}>{weeklyEquivalentProgress.currentVolumeLabel}</b>
                </div>
                <div className={`${styles.progressBox} ${styles.progressDiff} ${progressToneClass}`}>
                  <span className={styles.label}>Diferencia</span>
                  <div className={styles.progressDiffRow}>
                    <b className={styles.num}>{weeklyEquivalentProgress.primaryLabel}</b>
                    <span className={`${styles.chip} ${isProgressAhead ? styles.chipOk : styles.chipMuted}`}>
                      {isProgressAhead ? "✓ " : ""}{buildWeeklyProgressTrendLabel(weeklyEquivalentProgress)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.progressEmpty}>
                <b className={styles.num}>{weeklyEquivalentProgress.primaryLabel}</b>
                <span>{weeklyEquivalentProgress.detailLabel}</span>
                <small>Completa esta semana para crear tu primera referencia</small>
              </div>
            )}
            <WeeklyProgressSvg progress={weeklyEquivalentProgress} />
          </section>
          <section className={`${styles.card} ${styles.trainingCard} ${styles[`trainingCard_${activeDayData.status}`] ?? ""}`} data-section="training-carousel" aria-label="Entrenamientos de la semana">
            <div className={styles.trainingCarousel} ref={carouselRef} onScroll={handleTrainingCarouselScroll}>
              {carouselDays.map((item) => {
                const itemData = getDashboardDayData(item);
                const itemModel = buildDashboardTrainingCardModel(itemData);

                return (
                  <article className={styles.trainingSlide} key={item}>
                    {itemData.hasRoutine ? (
                      <DashboardTrainingCardContent model={itemModel} />
                    ) : (
                      <p className={styles.mutedText}>No hay rutina registrada para {getDayLabel(item)}. Puedes agregarla desde Registro de entrenamiento.</p>
                    )}
                  </article>
                );
              })}
            </div>
            {cardVisibility.showTrainingCardAction ? (
              <button
                type="button"
                className={activeDayAction.action === "summary" ? styles.summaryButton : styles.primaryButton}
                onClick={() => activeDayAction.action === "summary" ? viewSummary(activeDayData.day) : goToRoutine()}
              >
                {activeDayAction.label} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
              </button>
            ) : null}
            <DashboardDayDots day={activeCarouselDay} weekDays={carouselDays} getDayLabel={getDayLabel} onSelectDay={switchDay} />
          </section>
        </div>
        <div className={styles.coachColumn} data-section="coach">
          <DashboardCoachCard feedback={displayedCoachFeedback} analytics={analytics} visualStatus={coachVisualStatus} />
        </div>
      </div>
    </section>
  );
}

function getDashboardCoachEntries(
  entries: ExerciseEntry[],
  dayExercises: ExerciseTemplate[],
  usesCycleScopedSessions: boolean,
) {
  if (dayExercises.length === 0) return [];

  const exerciseIds = new Set(dayExercises.map((exercise) => getDashboardExerciseIdentity(exercise, usesCycleScopedSessions)));
  const lineageIds = new Set(dayExercises.map((exercise) => exercise.exerciseLineageId?.trim()).filter(Boolean));
  const legacyIds = new Set(dayExercises.map((exercise) => exercise.sourceLegacyExerciseId?.trim()).filter(Boolean));

  return entries.filter((entry) => {
    const identity = getDashboardEntryExerciseIdentity(entry, usesCycleScopedSessions);
    if (exerciseIds.has(identity)) return true;

    const lineageId = entry.exerciseLineageId?.trim();
    if (lineageId && lineageIds.has(lineageId)) return true;

    return legacyIds.has(entry.exerciseId);
  });
}
