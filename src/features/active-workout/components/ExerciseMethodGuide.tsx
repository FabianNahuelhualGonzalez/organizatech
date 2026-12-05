"use client";

import { useState } from "react";

import styles from "@/features/active-workout/active-workout.module.css";
import { formatDecimalEs } from "@/lib/progress/weight-format";
import type {
  AdvancedWorkoutCaptureSet,
  AdvancedWorkoutTechnique,
} from "@/lib/training/advanced-workout-execution-contract";

const GUIDES: Readonly<Partial<Record<AdvancedWorkoutTechnique, { question: string; steps: readonly string[] }>>> = {
  ascending: {
    question: "¿Cómo se hace una pirámide ascendente?",
    steps: [
      "Empieza con el peso más liviano y más repeticiones.",
      "En cada serie sube el peso y haz menos repeticiones.",
      "La última serie es la más pesada.",
    ],
  },
  descending: {
    question: "¿Cómo se hace una pirámide descendente?",
    steps: [
      "Empieza con el peso más pesado y pocas repeticiones.",
      "En cada serie baja el peso y haz más repeticiones.",
      "La última serie es la más liviana.",
    ],
  },
  drop_set: {
    question: "¿Cómo se hace un drop set?",
    steps: [
      "Haz las series normales con su peso y repeticiones.",
      "En la última serie llega al fallo: haz todas las repeticiones que puedas con buena técnica.",
      "Sin descansar, baja el peso y sigue. Anota los kg y las repeticiones de cada paso.",
    ],
  },
};

type BarState = "done" | "current" | "drop" | "pending";

interface GuideBar {
  readonly key: string;
  readonly kg: number;
  readonly label: string;
  readonly reps: string;
  readonly isDrop: boolean;
  readonly state: BarState;
}

const BAR_FILL: Readonly<Record<BarState, string>> = {
  done: "rgba(74, 222, 128, 0.55)",
  current: "#3c7aff",
  drop: "rgba(251, 191, 36, 0.35)",
  pending: "rgba(255, 255, 255, 0.14)",
};

function buildBars(sets: readonly AdvancedWorkoutCaptureSet[], currentSetIndex: number): GuideBar[] {
  const bars: GuideBar[] = [];
  sets.forEach((set, setIndex) => {
    bars.push({
      key: set.id,
      kg: set.targetKg,
      label: `S${setIndex + 1}`,
      reps: set.toFailure ? "al fallo" : `${set.targetReps} reps`,
      isDrop: false,
      state: set.completed ? "done" : setIndex === currentSetIndex ? "current" : "pending",
    });
    set.drops.forEach((drop, dropIndex) => {
      bars.push({
        key: drop.id,
        kg: drop.targetKg,
        label: `B${dropIndex + 1}`,
        reps: `${drop.targetReps} reps`,
        isDrop: true,
        state: drop.completed ? "done" : "drop",
      });
    });
  });
  return bars;
}

function MethodPatternChart({ bars }: { readonly bars: readonly GuideBar[] }) {
  const width = 300;
  const height = 108;
  const gap = 6;
  const barWidth = (width - gap * Math.max(0, bars.length - 1)) / Math.max(1, bars.length);
  const max = Math.max(...bars.map((bar) => bar.kg));
  const min = Math.min(...bars.map((bar) => bar.kg));
  const description = bars
    .map((bar) => `${bar.label} ${formatDecimalEs(bar.kg)} kg ${bar.reps}`)
    .join(", ");

  return (
    <svg
      className={styles.methodGuideChart}
      viewBox={`0 0 ${width} ${height + 30}`}
      role="img"
      aria-label={`Patrón del método: ${description}`}
    >
      {bars.map((bar, index) => {
        const barHeight = 24 + ((bar.kg - min) / (max - min || 1)) * (height - 44);
        const x = index * (barWidth + gap);
        const y = height - barHeight;
        const center = x + barWidth / 2;
        return (
          <g key={bar.key}>
            <rect x={x} y={y} width={barWidth} height={barHeight} rx={6} fill={BAR_FILL[bar.state]} />
            <text x={center} y={y - 5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">
              {formatDecimalEs(bar.kg)}
            </text>
            <text
              x={center}
              y={height + 13}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              fill={bar.isDrop ? "#fbbf24" : "rgba(255, 255, 255, 0.7)"}
            >
              {bar.label}
            </text>
            <text x={center} y={height + 26} textAnchor="middle" fontSize={8.5} fill="rgba(255, 255, 255, 0.5)">
              {bar.reps}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Guía plegable del método (pirámides y drop set). Siempre inicia cerrada y su estado vive sólo
 * mientras la hoja está montada; el gráfico refleja en vivo lo ya anotado.
 */
export function ExerciseMethodGuide({
  technique,
  sets,
  currentSetIndex,
}: {
  readonly technique: AdvancedWorkoutTechnique;
  readonly sets: readonly AdvancedWorkoutCaptureSet[];
  readonly currentSetIndex: number;
}) {
  const [open, setOpen] = useState(false);
  const guide = GUIDES[technique];
  if (!guide || sets.length === 0) return null;
  const bodyId = `method-guide-${technique}`;
  const hasDrops = sets.some((set) => set.drops.length > 0);

  return (
    <section className={styles.methodGuide} data-open={open}>
      <button
        className={styles.methodGuideToggle}
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.methodGuideIcon} aria-hidden="true">?</span>
        <span>{guide.question}</span>
        <span className={styles.methodGuideChevron} aria-hidden="true">⌄</span>
      </button>
      {open ? (
        <div className={styles.methodGuideBody} id={bodyId}>
          <MethodPatternChart bars={buildBars(sets, currentSetIndex)} />
          <ol className={styles.methodGuideSteps}>
            {guide.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className={styles.methodGuideLegend}>
            <span><i data-kind="current" aria-hidden="true" />Serie actual</span>
            <span><i data-kind="done" aria-hidden="true" />Realizado</span>
            {hasDrops ? <span><i data-kind="drop" aria-hidden="true" />Bajada</span> : null}
            <span>Altura = kg</span>
          </p>
        </div>
      ) : null}
    </section>
  );
}
