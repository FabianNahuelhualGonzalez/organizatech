import { ChevronRight } from "lucide-react";

import styles from "@/features/dashboard/components/dashboard.module.css";
import { resolveDashboardDotIndex } from "@/lib/dashboard/dashboard-carousel-state";
import { DASHBOARD_DOTS_ARIA_LABEL } from "@/lib/dashboard/dashboard-presentation";

export interface DashboardDayDotsProps {
  day: string;
  weekDays: string[];
  /** Etiqueta visible de cada día (horario flexible usa el nombre de la rutina). */
  getDayLabel?: (day: string) => string;
  /** Misma acción que deslizar el carrusel: `switchDay`. */
  onSelectDay?: (day: string) => void;
}

/** Paginación del carrusel: flechas + puntos. Cada control llama a `switchDay`. */
export function DashboardDayDots({ day, weekDays, getDayLabel = (item) => item, onSelectDay }: DashboardDayDotsProps) {
  const activeIndex = resolveDashboardDotIndex(weekDays, day);
  if (weekDays.length <= 1) return null;

  const previousDay = activeIndex > 0 ? weekDays[activeIndex - 1] : undefined;
  const nextDay = activeIndex < weekDays.length - 1 ? weekDays[activeIndex + 1] : undefined;

  return (
    <div className={styles.pager}>
      <button
        type="button"
        className={`${styles.pagerArrow} ${styles.pagerArrowPrevious}`}
        aria-label="Día anterior"
        disabled={!previousDay || !onSelectDay}
        onClick={() => previousDay && onSelectDay?.(previousDay)}
      >
        {/* Flecha del carrusel (no es navegación Back): ChevronRight espejado por CSS. */}
        <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
      </button>
      <div className={styles.pagerDots} role="group" aria-label={DASHBOARD_DOTS_ARIA_LABEL}>
        {weekDays.map((item, index) => (
          <button
            type="button"
            key={item}
            aria-label={getDayLabel(item)}
            aria-current={index === activeIndex ? "true" : undefined}
            onClick={() => onSelectDay?.(item)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <button
        type="button"
        className={styles.pagerArrow}
        aria-label="Día siguiente"
        disabled={!nextDay || !onSelectDay}
        onClick={() => nextDay && onSelectDay?.(nextDay)}
      >
        <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
}
