import styles from "@/features/dashboard/components/dashboard.module.css";
import {
  buildDashboardCarouselTableAriaLabel,
  buildDashboardOverflowLabel,
} from "@/lib/dashboard/dashboard-presentation";
import type { TrainingCarouselCardModel } from "@/lib/training/training-carousel-card-presentation";

export interface DashboardTrainingCardContentProps {
  model: TrainingCarouselCardModel;
}

const STATUS_CHIP_CLASS: Record<TrainingCarouselCardModel["status"], string | undefined> = {
  completed: styles.chipOk,
  partial: styles.chipPending,
  pending: styles.chipMuted,
};

export function DashboardTrainingCardContent({ model }: DashboardTrainingCardContentProps) {
  const overflowLabel = buildDashboardOverflowLabel(model.additionalExerciseCount);

  return (
    <div className={styles.trainingContent}>
      <div className={styles.trainingHeading}>
        <span className={`${styles.chip} ${styles.chipMuted}`}>{model.day}</span>
        <span className={`${styles.chip} ${STATUS_CHIP_CLASS[model.status] ?? ""} ${styles.num}`}>
          {model.statusLabel}
        </span>
      </div>
      <p className={styles.trainingTitle}>
        <span className={styles[`trainingTitle_${model.status}`]}>Entrenamiento</span>
        <b>{model.routineName}</b>
      </p>
      {model.completedOn ? <p className={styles.mutedText}>Último entrenamiento: {model.completedOn}</p> : null}
      <div className={`${styles.exerciseTable} ${styles.num}`} role="table" aria-label={buildDashboardCarouselTableAriaLabel(model.day)}>
        <div className={`${styles.exerciseTableRow} ${styles.exerciseTableHead}`} role="row">
          <span role="columnheader">Ejercicio</span>
          <span role="columnheader">Series</span>
          <span role="columnheader">Reps</span>
          <span role="columnheader">kg</span>
        </div>
        {model.rows.map((row) => (
          <div className={styles.exerciseTableRow} role="row" key={`${row.source}-${row.id}`}>
            <strong role="cell" title={row.name}>{row.name}</strong>
            <span role="cell">{row.sets}</span>
            <span role="cell">{row.reps}</span>
            <span role="cell" className={row.kg === "—" ? styles.cellMuted : styles.cellKg}>{row.kg}</span>
          </div>
        ))}
      </div>
      {overflowLabel ? (
        <p className={styles.moreText}>{overflowLabel}</p>
      ) : null}
    </div>
  );
}
