import { Activity, CalendarDays, Dumbbell } from "lucide-react";

import styles from "@/features/dashboard/components/dashboard.module.css";
import type { WeeklySummary } from "@/lib/progress/types";
import { formatDecimalEs } from "@/lib/progress/weight-format";

export interface DashboardMetricsCardProps {
  summary: WeeklySummary;
  currentWeek: number;
}

function MetricDelta({ value, suffix = "" }: { value: number; suffix?: string }) {
  const rounded = Math.round(value);
  const tone = rounded > 0 ? styles.deltaUp : rounded < 0 ? styles.deltaDown : styles.deltaFlat;
  const arrow = rounded > 0 ? "↑" : rounded < 0 ? "↓" : "=";
  const sign = rounded > 0 ? "más" : rounded < 0 ? "menos" : "sin cambio";
  return (
    <span className={`${styles.delta} ${tone} ${styles.num}`}>
      <span aria-hidden="true">{arrow} </span>
      {rounded === 0 ? <span aria-hidden="true">0{suffix}</span> : <span aria-hidden="true">{formatDecimalEs(Math.abs(rounded))}{suffix}</span>}
      <span className={styles.srOnly}>{rounded === 0 ? sign : `${formatDecimalEs(Math.abs(rounded))}${suffix} ${sign} que la semana anterior`}</span>
    </span>
  );
}

/**
 * Métricas de la semana (Volumen · Repeticiones · Ejercicios) en una sola tarjeta. Los valores y
 * variaciones vienen tal cual de `calculateWeeklySummary` (semana en curso vs. semana anterior completa).
 */
export function DashboardMetricsCard({ summary, currentWeek }: DashboardMetricsCardProps) {
  const volume = Math.round(summary.volumeTotal).toLocaleString("es-CL");

  return (
    <section className={`${styles.card} ${styles.metricsCard}`} aria-labelledby="dashboard-metrics-title">
      <h2 className={styles.srOnly} id="dashboard-metrics-title">Resumen de la semana</h2>
      <div className={styles.metricsGrid}>
        <div className={styles.metric}>
          <span className={styles.metricLabel}><Dumbbell aria-hidden="true" /> Volumen</span>
          <b className={`${styles.metricValue} ${styles.num}`}>{volume}<small> kg</small></b>
          <MetricDelta value={summary.volumePercentage} suffix="%" />
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}><Activity aria-hidden="true" /> Repeticiones</span>
          <b className={`${styles.metricValue} ${styles.num}`}>{summary.totalReps.toLocaleString("es-CL")}</b>
          <MetricDelta value={summary.repsDifference} />
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}><CalendarDays aria-hidden="true" /> Ejercicios</span>
          <b className={`${styles.metricValue} ${styles.num}`}>{summary.exerciseCount.toLocaleString("es-CL")}</b>
          <MetricDelta value={summary.exerciseDifference} />
        </div>
      </div>
      {currentWeek > 1 ? (
        <p className={styles.metricsNote}>
          Semana en curso comparada con la <b>semana {currentWeek - 1} completa</b>. Al cerrar la semana se compara de igual a igual.
        </p>
      ) : null}
    </section>
  );
}
