import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";

import styles from "@/features/dashboard/components/dashboard.module.css";
import type { ExerciseTemplate } from "@/lib/progress/types";
import { formatKg } from "@/lib/progress/weight-format";

const MAX_VISIBLE_EXERCISES = 6;

export interface DashboardRoutineReadyDay {
  /** Clave del día tal como la usa el panel (`weekDays`/`switchDay`). */
  day: string;
  /** Etiqueta visible: el día o, en horario flexible, el nombre de la rutina. */
  label: string;
  routineName: string;
  exercises: ExerciseTemplate[];
}

export interface DashboardRoutineReadyProps {
  firstName?: string;
  days: DashboardRoutineReadyDay[];
  activeDay: string;
  activeDayLabel: string;
  activeDayExercises: ExerciseTemplate[];
  activeDayRoutineName: string;
  /** Botón "Empezar entrenamiento de…" (lo decide y conecta `DashboardScreen`). */
  startAction: ReactNode;
  switchDay: (day: string) => void;
}

function formatPlannedKg(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? formatKg(value) : "Por registrar";
}

/** Estado 2 del panel: rutina creada y sin registros (`emptyState === "no-entries"`). */
export function DashboardRoutineReady({
  firstName,
  days,
  activeDay,
  activeDayLabel,
  activeDayExercises,
  activeDayRoutineName,
  startAction,
  switchDay,
}: DashboardRoutineReadyProps) {
  const visibleExercises = activeDayExercises.slice(0, MAX_VISIBLE_EXERCISES);
  const hiddenExerciseCount = Math.max(0, activeDayExercises.length - MAX_VISIBLE_EXERCISES);
  const totalExercises = days.reduce((total, item) => total + item.exercises.length, 0);

  return (
    <>
      <section className={styles.ready} aria-labelledby="dashboard-ready-title">
        <span className={styles.readyCheck} aria-hidden="true"><Check size={24} strokeWidth={2.6} /></span>
        <h2 id="dashboard-ready-title">
          {firstName ? <>¡Tu plan está listo, <span>{firstName}</span>!</> : "¡Tu plan está listo!"}
        </h2>
        <p>Inicia tu primer entrenamiento y desde ahí empezamos a medir tu progreso.</p>
        <div className={styles.unlock}>
          <span className={styles.unlockIcon} aria-hidden="true"><Lock size={14} strokeWidth={2.2} /></span>
          <span>Se activan al entrenar:</span>
          <span className={styles.unlockChip}>Volumen</span>
          <span className={styles.unlockChip}>Repeticiones</span>
          <span className={styles.unlockChip}>Progreso semanal</span>
        </div>
      </section>
      <div className={styles.readyLayout}>
        <section className={styles.card} aria-labelledby="dashboard-week-title">
          <div className={styles.cardHeader}>
            <div>
              <h3 id="dashboard-week-title">Tu semana</h3>
              <p>{days.length} {days.length === 1 ? "día" : "días"} · {totalExercises} ejercicios</p>
            </div>
          </div>
          <ol className={styles.timeline}>
            {days.map((item) => (
              <li key={item.day} className={item.day === activeDay ? styles.timelineNow : undefined}>
                <span className={styles.timelineDot} aria-hidden="true">{item.label.slice(0, 2)}</span>
                <div>
                  <b>{item.routineName ? `${item.label} · ${item.routineName}` : item.label}</b>
                  <span>{item.exercises.length} ejercicios</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className={`${styles.card} ${styles.todayCard}`} aria-labelledby="dashboard-today-title">
          {days.length > 1 ? (
            <div className={styles.dayPills} role="group" aria-label="Día de la rutina">
              {days.map((item) => (
                <button
                  type="button"
                  key={item.day}
                  aria-pressed={item.day === activeDay}
                  onClick={() => switchDay(item.day)}
                >
                  {item.label}
                  <small>{item.exercises.length} ejercicios</small>
                </button>
              ))}
            </div>
          ) : null}
          <div className={styles.todayHeader}>
            <div>
              <div className={styles.label}>Entrenamiento</div>
              <h3 id="dashboard-today-title">{activeDayRoutineName || activeDayLabel}</h3>
            </div>
            {activeDayExercises.length > 0 ? (
              <span className={`${styles.chip} ${styles.chipPending} ${styles.num}`}>Por empezar · 0 de {activeDayExercises.length}</span>
            ) : null}
          </div>
          {activeDayExercises.length > 0 ? (
            <ul className={styles.exerciseList}>
              {visibleExercises.map((exercise, index) => (
                <li key={exercise.trainingCycleExerciseId ?? exercise.id}>
                  <span className={styles.exerciseNumber}>{index + 1}</span>
                  <div>
                    <b title={exercise.name}>{exercise.name}</b>
                    <span className={styles.num}>{exercise.targetSets} series × {exercise.targetReps} reps</span>
                  </div>
                  <span className={`${styles.exerciseKg} ${styles.num}`}>{formatPlannedKg(exercise.baseWeight)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.mutedText}>No hay rutina registrada para {activeDayLabel}. Puedes agregarla desde Registro de entrenamiento.</p>
          )}
          {hiddenExerciseCount > 0 ? <p className={styles.moreText}>+ {hiddenExerciseCount} ejercicios más</p> : null}
          {startAction}
        </section>
      </div>
    </>
  );
}
