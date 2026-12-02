"use client";

import { useState } from "react";
import styles from "../page.module.css";

const STEPS = [
  {
    number: "01",
    title: "Un plan claro",
    label: "Antes de entrenar",
    heading: "Tu semana ya está ordenada.",
    description: "Define el ciclo, elige tus días y deja cada rutina lista antes de llegar al gimnasio.",
    details: ["Ciclo activo", "Días de entrenamiento", "Rutina por sesión"],
  },
  {
    number: "02",
    title: "Registros útiles",
    label: "Durante la sesión",
    heading: "Registra sin salir del entrenamiento.",
    description: "Anota series, repeticiones y cargas ejercicio por ejercicio. Lo justo para entrenar con foco.",
    details: ["Series y repeticiones", "Carga utilizada", "Estado del día"],
  },
  {
    number: "03",
    title: "Progreso en contexto",
    label: "Al cerrar la semana",
    heading: "Mira lo que cambió de verdad.",
    description: "Compara tus resultados, revisa el ciclo completo y decide el próximo paso con información real.",
    details: ["Comparación semanal", "Historial de ciclos", "Lectura de progreso"],
  },
] as const;

// Acordeón con un único elemento abierto: 01 por defecto; abrir otro cierra el anterior.
export function HowItWorks() {
  const [open, setOpen] = useState(0);

  return (
    <div className={styles.accordion}>
      {STEPS.map((step, index) => {
        const isOpen = open === index;
        return (
          <div className={styles.accordionItem} data-open={isOpen} key={step.number}>
            <h3>
              <button
                type="button"
                id={`paso-${step.number}`}
                aria-expanded={isOpen}
                aria-controls={`paso-${step.number}-contenido`}
                onClick={() => setOpen(index)}
              >
                <span className={styles.accordionNumber}>{step.number}</span>
                <span className={styles.accordionTitle}>{step.title}</span>
                <i aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </i>
              </button>
            </h3>
            <div
              className={styles.accordionPanel}
              id={`paso-${step.number}-contenido`}
              role="region"
              aria-labelledby={`paso-${step.number}`}
              hidden={!isOpen}
            >
              <div className={styles.accordionCopy}>
                <span>{step.label}</span>
                <h4>{step.heading}</h4>
                <p>{step.description}</p>
              </div>
              <ul>
                {step.details.map((detail) => <li key={detail}>{detail}</li>)}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}
