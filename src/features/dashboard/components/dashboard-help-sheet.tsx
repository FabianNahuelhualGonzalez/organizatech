"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import styles from "@/features/dashboard/components/dashboard.module.css";
import { useBodyScrollLock } from "@/ui/overlays/use-body-scroll-lock";

/*
 * Textos estáticos de los botones "?" del panel. Fuente de los cálculos que describen:
 * - Progreso semanal: calculateEquivalentWeeklyProgress / calculateEntriesVolume
 *   (src/lib/progress/weekly-equivalent-progress.ts).
 * - Puntaje: buildDashboardCoachAnalytics (src/lib/dashboard/dashboard-card-model.ts) y
 *   calculateWeeklySummary / evaluateExerciseObjective (src/lib/progress/calculations.ts).
 * Si cambian esos cálculos, actualizar estos textos.
 */
export type DashboardHelpTopic = "weekly-progress" | "score";

const HELP_CONTENT: Record<DashboardHelpTopic, { title: string; body: ReactNode }> = {
  "weekly-progress": {
    title: "¿Qué medimos aquí?",
    body: (
      <>
        <p><b>Volumen</b> = repeticiones × kg de cada serie, sumado en todos tus ejercicios. Ejemplo: 3 series de 10 repeticiones con 40 kg = 1.200 kg.</p>
        <ul>
          <li>Sólo cuentan los entrenamientos <b>completados</b> de tu ciclo activo.</li>
          <li>Un ejercicio registrado con 0 kg suma 0 kg de volumen (sus repeticiones sí cuentan en el total de repeticiones).</li>
          <li>La línea azul es lo que llevas esta semana, sumado día a día.</li>
          <li>La línea punteada es la <b>semana anterior hasta el mismo día</b>. Si hoy es viernes, comparamos de lunes a viernes contra lunes a viernes.</li>
          <li>En tu primera semana, si no hay semana anterior, comparamos contra la rutina que registraste (series × reps × kg del plan).</li>
        </ul>
        <p>Así sabes si vas a mejor ritmo sin esperar a que termine la semana.</p>
      </>
    ),
  },
  score: {
    title: "¿Cómo calculamos el puntaje?",
    body: (
      <>
        <p>El puntaje (0 a 100) resume tu semana con 4 factores:</p>
        <ul>
          <li><b>Cumplimiento · 40%</b>: % de ejercicios en que cumpliste o mejoraste el objetivo. Un ejercicio se cumple si hiciste todas las series planificadas, cada serie llegó a las repeticiones objetivo y no bajaste el peso.</li>
          <li><b>Repeticiones · 25%</b>: repeticiones hechas ÷ repeticiones planificadas.</li>
          <li><b>Carga · 20%</b>: % de ejercicios en que mantuviste o subiste los kg frente a la vez anterior.</li>
          <li><b>Volumen · 15%</b>: tu volumen comparado con la semana anterior. Si lo igualas o lo superas, vale 100.</li>
        </ul>
        <p><b>100% de cumplimiento</b> significa que en todos los ejercicios de la semana completaste las series y repeticiones del plan sin bajar el peso.</p>
        <p>Las lecturas (tendencia, fortaleza, atención y próximo objetivo) se basan en tus últimas 4 semanas.</p>
      </>
    ),
  },
};

export interface DashboardHelpButtonProps {
  topic: DashboardHelpTopic;
  label: string;
}

/** Botón "?" (32 px visibles, área táctil de 44 px) que abre la explicación como hoja/ventana. */
export function DashboardHelpButton({ topic, label }: DashboardHelpButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.helpButton}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        ?
      </button>
      {isOpen ? (
        <DashboardHelpSheet
          topic={topic}
          onClose={() => {
            setIsOpen(false);
            buttonRef.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function DashboardHelpSheet({ topic, onClose }: { topic: DashboardHelpTopic; onClose: () => void }) {
  useBodyScrollLock();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const content = HELP_CONTENT[topic];

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, [tabindex]:not([tabindex='-1'])"));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={styles.helpScrim}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} className={styles.helpSheet} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={styles.helpSheetHeader}>
          <h2 id={titleId}>{content.title}</h2>
          <button ref={closeRef} type="button" className={styles.helpClose} aria-label="Cerrar" onClick={onClose}>
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.helpSheetBody} tabIndex={0}>{content.body}</div>
      </div>
    </div>,
    document.body,
  );
}
