"use client";

import { useEffect, useMemo, useState } from "react";

import styles from "@/features/dashboard/components/dashboard.module.css";
import { buildWeeklyProgressAriaLabel } from "@/lib/dashboard/dashboard-presentation";
import { formatKgNullable } from "@/lib/progress/weight-format";
import {
  buildAreaPath,
  buildSvgPath,
  buildWeeklyProgressChart,
} from "@/lib/progress/weekly-progress-chart";
import type { WeeklyEquivalentProgressResult } from "@/lib/progress/weekly-equivalent-progress";

// Mismas líneas guía que el gráfico anterior: 5 marcas alineadas con `axisLabels` (máximo → 0).
const AXIS_GRID_Y = [18, 42, 65, 89, 112] as const;

export interface WeeklyProgressSvgProps {
  progress: WeeklyEquivalentProgressResult;
}

export function WeeklyProgressSvg({ progress }: WeeklyProgressSvgProps) {
  const hasPreviousReference = progress.status === "ready";
  const chart = useMemo(() => buildWeeklyProgressChart({
    currentSeries: progress.points.map((point) => ({
      label: point.label,
      value: point.currentVolume,
      comparable: point.currentVolume !== null,
      volume: point.currentVolume,
    })),
    previousSeries: progress.points.map((point) => ({
      label: point.label,
      value: hasPreviousReference ? point.previousVolume : null,
      comparable: hasPreviousReference && point.previousVolume !== null,
      volume: hasPreviousReference ? point.previousVolume : null,
    })),
    unit: "kg",
  }), [hasPreviousReference, progress.points]);
  const [activeIndex, setActiveIndex] = useState(chart.activeIndex);
  const labels = chart.labels;
  const currentPoints = chart.currentPoints;
  const previousPoints = chart.previousPoints;
  const chartViewBoxHeight = 144;

  useEffect(() => {
    setActiveIndex(chart.activeIndex);
  }, [chart.activeIndex, labels.length]);

  const activeCurrentPoint = currentPoints[activeIndex] ?? currentPoints.find((point) => point.value !== null) ?? currentPoints[0];
  const activePreviousPoint = previousPoints[activeIndex] ?? previousPoints[0];
  const currentPath = buildSvgPath(currentPoints);
  const previousPath = buildSvgPath(previousPoints);
  const currentAreaPath = buildAreaPath(currentPoints);
  const activeDay = progress.points[activeIndex]?.day ?? activeCurrentPoint?.label ?? "";
  const progressAriaLabel = buildWeeklyProgressAriaLabel(progress);

  return (
    <div className={styles.chart} role="group" aria-label={progressAriaLabel}>
      <div className={styles.chartLegend} aria-hidden="true">
        <span><i className={styles.legendCurrent} /> {progress.currentLabel}</span>
        {hasPreviousReference ? <span><i className={styles.legendPrevious} /> {progress.referenceLabel}</span> : null}
      </div>
      <div className={styles.chartStage}>
        <div className={styles.chartAxis} aria-hidden="true">
          {chart.axisLabels.map((label, index) => (
            <span key={label} style={{ top: `${(AXIS_GRID_Y[index] ?? 112) / chartViewBoxHeight * 100}%` }}>{label}</span>
          ))}
        </div>
        <div className={styles.chartPlot}>
          <svg viewBox={`0 0 480 ${chartViewBoxHeight}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="weeklyProgressArea" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#3c7aff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#3c7aff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {AXIS_GRID_Y.map((y) => <line className={styles.chartGridLine} key={y} x1="0" x2="480" y1={y} y2={y} />)}
            {currentAreaPath ? <path className={styles.chartArea} d={currentAreaPath} fill="url(#weeklyProgressArea)" /> : null}
            {hasPreviousReference && previousPath ? <path className={styles.chartLinePrevious} d={previousPath} /> : null}
            {currentPath ? <path className={styles.chartLineCurrent} d={currentPath} /> : null}
          </svg>
          {currentPoints.map((point, index) => point.y === null ? null : (
            <button
              type="button"
              key={`current-${point.label}-${index}`}
              className={`${styles.chartPoint} ${index === activeIndex ? styles.chartPointActive : ""}`}
              style={{ left: `${(point.x / 480) * 100}%`, top: `${(point.y / chartViewBoxHeight) * 100}%` }}
              aria-pressed={index === activeIndex}
              aria-label={`${progress.points[index]?.day ?? point.label}: ${progress.currentLabel.toLowerCase()} ${formatKgNullable(point.value)}, ${progress.referenceLabel.toLowerCase()} ${formatKgNullable(hasPreviousReference ? previousPoints[index]?.value ?? null : null)}`}
              onClick={() => setActiveIndex(index)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
          <div className={styles.chartDays} aria-hidden="true">
            {labels.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className={index === activeIndex ? styles.chartDayActive : undefined}
                style={{ left: `${((currentPoints[index]?.x ?? previousPoints[index]?.x ?? 240) / 480) * 100}%` }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
      {activeCurrentPoint ? (
        <p className={`${styles.chartReadout} ${styles.num}`} aria-live="polite">
          {activeDay}: <b>{formatKgNullable(activeCurrentPoint?.value ?? null)}</b>
          {hasPreviousReference ? <span> · {progress.referenceLabel.toLowerCase()} {formatKgNullable(activePreviousPoint?.value ?? null)}</span> : null}
        </p>
      ) : null}
    </div>
  );
}
