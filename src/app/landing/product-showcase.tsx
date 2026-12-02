"use client";

import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent, type PointerEvent } from "react";
import styles from "../page.module.css";
import { CoachDetails } from "./coach-details";
import { LinkFlow } from "./link-flow";
import {
  AddClientScreen,
  ClientsScreen,
  CoachPanelScreen,
  ComparisonScreen,
  CycleScreen,
  EvaluationsScreen,
  HistoryScreen,
  PhotosScreen,
  RegisterScreen,
  ReportsScreen,
  RoutineScreen,
  StudentRecordScreen,
} from "./screens";

type Shot = { Screen: ComponentType; title: string; description: string };

const PANELS = [
  {
    id: "dep",
    label: "Para deportistas",
    shots: [
      { Screen: RoutineScreen, title: "Tu rutina del día", description: "Cada ejercicio con sus series, repeticiones y el último peso que usaste." },
      { Screen: RegisterScreen, title: "Registra cada serie", description: "Anota kilos y repeticiones, y ve al instante si superaste tu último registro." },
      { Screen: ComparisonScreen, title: "Comparación semanal", description: "Cómo cambian tus cargas y repeticiones, semana a semana y ejercicio por ejercicio." },
      { Screen: CycleScreen, title: "Tu ciclo de entrenamiento", description: "Objetivo, fechas, días que restan y los días de tu rutina en un solo lugar." },
      { Screen: HistoryScreen, title: "Historial y PDF", description: "Revisa cada ciclo terminado y descarga toda su información en PDF." },
      { Screen: PhotosScreen, title: "Fotos de progreso privadas", description: "Frente, perfil y espalda, con una guía para tomarlas siempre igual. Tú decides cuáles ve tu coach." },
    ] satisfies Shot[],
  },
  {
    id: "coa",
    label: "Para coach",
    shots: [
      { Screen: CoachPanelScreen, title: "Tu panel de coach", description: "Lo cobrado en el mes, tus ganancias mes a mes y el estado de tus alumnos." },
      { Screen: ClientsScreen, title: "Tus alumnos", description: "Activos, pendientes y bajas, con el estado de pago y la fecha de renovación de cada uno." },
      { Screen: StudentRecordScreen, title: "Ficha del alumno", description: "Todos sus ciclos y el último registro de cada ejercicio: con cuánto partió y con cuánto terminó." },
      { Screen: EvaluationsScreen, title: "Evaluaciones", description: "Crea plantillas, envíalas con fecha límite y manda recordatorios a quien no ha respondido." },
      { Screen: ReportsScreen, title: "Reportes de alumnos", description: "Fotos de progreso, documentos y evaluaciones respondidas, listos para revisar." },
      { Screen: AddClientScreen, title: "Suma alumnos en un paso", description: "Ingresa su correo, el monto y la frecuencia de cobro. Organizatech genera su código." },
    ] satisfies Shot[],
  },
] as const;

const SWIPE_THRESHOLD = 50;

// Carrusel tipo álbum: un teléfono al centro y los vecinos más pequeños a los lados.
function Coverflow({ shots, label, onEnd }: { shots: readonly Shot[]; label: string; onEnd?: () => void }) {
  const [current, setCurrent] = useState(0);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const last = shots.length - 1;
  const go = (index: number) => setCurrent(Math.max(0, Math.min(last, index)));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    drag.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    go(current + (dx < 0 ? 1 : -1));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowRight") go(current + 1);
    if (event.key === "ArrowLeft") go(current - 1);
  };

  const active = shots[current];

  return (
    <div className={styles.coverflow} role="region" aria-roledescription="carrusel" aria-label={label}>
      <div
        className={styles.stage}
        tabIndex={0}
        aria-label={`${label}: usa las flechas para cambiar de pantalla`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {shots.map(({ Screen, title }, index) => {
          const offset = index - current;
          const distance = Math.abs(offset);
          const isActive = offset === 0;
          return (
            <div
              className={styles.slide}
              key={title}
              data-active={isActive}
              style={{
                transform: `translateX(calc(-50% + ${offset} * var(--cf-gap))) scale(${isActive ? 1 : distance === 1 ? 0.8 : 0.64})`,
                opacity: distance > 2 ? 0 : isActive ? 1 : distance === 1 ? 0.55 : 0.22,
                zIndex: 10 - distance,
                visibility: distance > 2 ? "hidden" : "visible",
              }}
              aria-hidden={!isActive}
              inert={!isActive}
            >
              <Screen />
              {!isActive ? (
                <button
                  type="button"
                  className={styles.slideCover}
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => go(index)}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className={styles.cfCaption} aria-live="polite">
        <h3>{active.title}</h3>
        <p>{active.description}</p>
      </div>

      <div className={styles.cfControls}>
        <button type="button" aria-label="Pantalla anterior" disabled={current === 0} onClick={() => go(current - 1)}>←</button>
        <div className={styles.cfDots}>
          {shots.map(({ title }, index) => (
            <button
              type="button"
              key={title}
              aria-label={`Ver ${title}`}
              aria-current={index === current ? "true" : undefined}
              onClick={() => go(index)}
            />
          ))}
        </div>
        <button type="button" aria-label="Pantalla siguiente" disabled={current === last} onClick={() => go(current + 1)}>→</button>
      </div>

      {onEnd && current === last ? (
        <button type="button" className={styles.coachInvite} onClick={onEnd}>
          ¿Eres coach? <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </div>
  );
}

export function ProductShowcase() {
  const [active, setActive] = useState(0);
  const coachIndex = PANELS.findIndex((panel) => panel.id === "coa");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // "#coach" (menú, footer o URL) abre la pestaña de coach.
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === "#coach") setActive(coachIndex);
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href="#coach"]');
      if (link) setActive(coachIndex);
    };
    sync();
    window.addEventListener("hashchange", sync);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", sync);
      document.removeEventListener("click", onClick);
    };
  }, [coachIndex]);

  const openCoach = () => {
    setActive(coachIndex);
    tabRefs.current[coachIndex]?.focus();
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + PANELS.length) % PANELS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div id="coach" className={styles.showcaseAnchor}>
      <div className={styles.showcaseControls}>
        <div className={styles.tabs} role="tablist" aria-label="Elige tu perfil">
          {PANELS.map((panel, index) => (
            <button
              key={panel.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${panel.id}`}
              aria-controls={`panel-${panel.id}`}
              aria-selected={active === index}
              tabIndex={active === index ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {panel.label}
              {panel.id === "coa" ? <span className={styles.tabBadge} aria-hidden="true">+3</span> : null}
            </button>
          ))}
        </div>
      </div>

      {PANELS.map((panel, index) => (
        <div
          key={panel.id}
          id={`panel-${panel.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${panel.id}`}
          hidden={active !== index}
        >
          {active === index ? (
            <Coverflow
              shots={panel.shots}
              label={`Pantallas ${panel.label.toLowerCase()}`}
              onEnd={panel.id === "coa" ? undefined : openCoach}
            />
          ) : null}
          {panel.id === "coa" ? (
            <div className={styles.coachExtras}>
              <LinkFlow />
              <CoachDetails />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
