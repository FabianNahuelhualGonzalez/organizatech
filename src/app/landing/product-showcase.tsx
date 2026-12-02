"use client";

import { useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import styles from "../page.module.css";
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
    label: "Para coaches",
    shots: [
      { Screen: CoachPanelScreen, title: "Tu panel de coach", description: "Lo cobrado en el mes, lo que falta por cobrar y las próximas renovaciones." },
      { Screen: ClientsScreen, title: "Tus alumnos", description: "Activos, pendientes y bajas, con el estado de pago y la fecha de renovación de cada uno." },
      { Screen: StudentRecordScreen, title: "Ficha del alumno", description: "Todos sus ciclos y el último registro de cada ejercicio: con cuánto partió y con cuánto terminó." },
      { Screen: EvaluationsScreen, title: "Evaluaciones", description: "Crea plantillas, envíalas con fecha límite y manda recordatorios a quien no ha respondido." },
      { Screen: ReportsScreen, title: "Reportes de alumnos", description: "Fotos de progreso, documentos y evaluaciones respondidas, listos para revisar." },
      { Screen: AddClientScreen, title: "Suma alumnos en un paso", description: "Ingresa su correo, el monto y la frecuencia de cobro. Organizatech genera su código." },
    ] satisfies Shot[],
  },
] as const;

export function ProductShowcase() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + PANELS.length) % PANELS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <div className={styles.showcaseControls}>
        <p className={styles.hint}><i aria-hidden="true" />Toca las pantallas: puedes cambiar pestañas, ciclos y filtros</p>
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
          <div className={styles.shots}>
            {panel.shots.map(({ Screen, title, description }) => (
              <figure className={styles.shot} key={title}>
                <Screen />
                <figcaption>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className={styles.swipe}>Desliza para ver más →</p>
        </div>
      ))}
    </>
  );
}
