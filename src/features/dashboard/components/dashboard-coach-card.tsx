"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { DashboardHelpButton } from "@/features/dashboard/components/dashboard-help-sheet";
import styles from "@/features/dashboard/components/dashboard.module.css";
import {
  clampDashboardCoachFactorValue,
  resolveDashboardCoachFactorLabel,
} from "@/lib/dashboard/dashboard-card-model";
import type {
  DashboardAnalyticsSnapshot,
  DashboardCoachVisualStatus,
} from "@/lib/dashboard/dashboard-types";
import type {
  CoachInsight,
  CoachInsightTone,
  TrainingCoachFeedback,
} from "@/lib/training/training-coach-feedback";

export interface DashboardCoachCardProps {
  feedback: TrainingCoachFeedback;
  analytics: DashboardAnalyticsSnapshot;
  visualStatus: DashboardCoachVisualStatus;
}

type ReadingTone = "accent" | "ok" | "pending" | "muted";

interface CoachReading {
  id: string;
  label: string;
  title: string;
  body: string;
  action?: string;
  tone: ReadingTone;
}

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function toReadingTone(tone: CoachInsightTone): ReadingTone {
  if (tone === "positive") return "ok";
  if (tone === "warning") return "pending";
  return "accent";
}

function toReading(id: string, label: string, insight: CoachInsight): CoachReading {
  return {
    id,
    label,
    title: insight.title,
    body: insight.body,
    action: insight.action,
    tone: toReadingTone(insight.tone),
  };
}

export function DashboardCoachCard({
  feedback,
  analytics,
  visualStatus,
}: DashboardCoachCardProps) {
  const baseId = useId();
  const [openReading, setOpenReading] = useState<string | null>("first");
  const strength = feedback.strengths[0];
  const attention = feedback.attentions[0];
  const trend = feedback.historicalInsight;
  const factors = analytics.factors.slice(0, 4).map(([label, value]) => ({
    label: resolveDashboardCoachFactorLabel(String(label)),
    value: clampDashboardCoachFactorValue(value),
  }));
  const blocks: CoachReading[] = [];

  if (strength) blocks.push(toReading("strength", "Fortaleza", strength));
  if (attention) blocks.push(toReading("attention", "Atención", attention));
  if (feedback.readinessInsight) blocks.push(toReading("readiness", "Estado del cuerpo", feedback.readinessInsight));
  blocks.push({
    id: "next",
    label: feedback.nextTarget ? "Próximo objetivo" : "Consejo",
    title: feedback.nextTarget ?? "Siguiente paso",
    body: feedback.nextAdvice,
    tone: feedback.tone === "warning" ? "pending" : "accent",
  });

  // Mismas lecturas que la versión anterior: tendencia, lectura rápida y hasta 3 o 4 bloques.
  const readings: CoachReading[] = [
    ...(trend ? [toReading("trend", "Tendencia", trend)] : []),
    { id: "summary", label: "Lectura rápida", title: feedback.summary, body: "", tone: "muted" },
    ...blocks.slice(0, trend ? 3 : 4),
  ];
  const firstReadingId = readings.find((reading) => reading.body || reading.action)?.id;
  const score = Math.max(0, Math.min(100, analytics.score));

  return (
    <section className={`${styles.card} ${styles.coachCard}`} aria-labelledby={`${baseId}-title`}>
      <div className={styles.cardHeader}>
        <div>
          <div className={`${styles.label} ${styles.labelAccent}`}>Feedback Organizatech</div>
          <h3 id={`${baseId}-title`}>{feedback.headline}</h3>
        </div>
        <DashboardHelpButton topic="score" label="¿Cómo calculamos el puntaje?" />
      </div>
      <div className={styles.coachScore}>
        {visualStatus.showScore ? (
          <div className={styles.coachRing}>
            <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
              <defs>
                <linearGradient id={`${baseId}-ring`}>
                  <stop offset="0" stopColor="#3c7aff" />
                  <stop offset="1" stopColor="#4ade80" />
                </linearGradient>
              </defs>
              <circle cx="42" cy="42" r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
              <circle
                cx="42"
                cy="42"
                r={RING_RADIUS}
                fill="none"
                stroke={`url(#${baseId}-ring)`}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - score / 100)}
              />
            </svg>
            <div>
              <span>
                <b className={styles.num}>{analytics.score}</b>
                <small>de 100</small>
              </span>
            </div>
          </div>
        ) : (
          <span className={`${styles.chip} ${styles.chipMuted}`}>{visualStatus.badgeLabel ?? visualStatus.label}</span>
        )}
        <div>
          <h4>{visualStatus.label}</h4>
          <p>{visualStatus.detail}</p>
        </div>
      </div>
      {visualStatus.showFactors !== false ? (
        <div className={styles.coachFactors} role="group" aria-label={visualStatus.factorLabel}>
          {factors.map((factor) => (
            <div className={`${styles.coachFactor} ${factor.value < 80 ? styles.coachFactorLow : ""}`} key={factor.label}>
              <div className={styles.coachFactorRow}>
                <span>{factor.label}</span>
                <b className={styles.num}>{Math.round(factor.value)}/100</b>
              </div>
              <div className={styles.bar} aria-hidden="true"><i style={{ width: `${factor.value}%` }} /></div>
            </div>
          ))}
        </div>
      ) : null}
      <div className={styles.readings}>
        {readings.map((reading) => {
          const isOpen = openReading === reading.id || (openReading === "first" && reading.id === firstReadingId);
          const bodyId = `${baseId}-${reading.id}`;
          const hasBody = Boolean(reading.body || reading.action);
          const heading = (
            <span className={styles.readingText}>
              <span className={styles.readingKicker}>{reading.label}</span>
              <b>{reading.title}</b>
            </span>
          );
          return (
            <div className={`${styles.reading} ${styles[`reading_${reading.tone}`] ?? ""}`} data-open={isOpen && hasBody} key={reading.id}>
              {hasBody ? (
                <button
                  type="button"
                  className={styles.readingHead}
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => setOpenReading(isOpen ? null : reading.id)}
                >
                  {heading}
                  <ChevronDown className={styles.readingChevron} size={16} strokeWidth={2.4} aria-hidden="true" />
                </button>
              ) : (
                <div className={styles.readingHead}>{heading}</div>
              )}
              {hasBody ? (
                <div className={styles.readingBody} id={bodyId} inert={!isOpen}>
                  <div>
                    {reading.body ? <p>{reading.body}</p> : null}
                    {reading.action ? <p className={styles.readingAction}>{reading.action}</p> : null}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
