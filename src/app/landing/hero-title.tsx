"use client";

import { useEffect, useState } from "react";
import styles from "../page.module.css";

const LINE_ONE = "Entrena con un plan.";
const LINE_TWO = "Avanza con evidencia.";
const TOTAL = LINE_ONE.length + LINE_TWO.length;

// Tiempos del bucle (ms): escribir ~1,5 s, mantener ~3 s, borrar ~0,5 s.
const TYPE_STEP = Math.round(1500 / TOTAL);
const DELETE_STEP = Math.round(500 / TOTAL);
const HOLD = 3000;
const PAUSE = 300;

function renderText(count: number) {
  const first = LINE_ONE.slice(0, Math.min(count, LINE_ONE.length));
  const second = LINE_TWO.slice(0, Math.max(0, count - LINE_ONE.length));
  return (
    <>
      {first}
      {count > LINE_ONE.length ? <><br /><em>{second}</em></> : null}
    </>
  );
}

// Título del hero escrito letra por letra en bucle. El texto completo queda disponible para lectores y buscadores,
// y el espacio se reserva desde el inicio para que la página no salte.
export function HeroTitle() {
  const [count, setCount] = useState(TOTAL);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnimated(true);
    let timer: ReturnType<typeof setTimeout>;
    let current = TOTAL;
    let phase: "hold" | "delete" | "pause" | "type" = "hold";

    const tick = () => {
      if (phase === "hold") {
        phase = "delete";
        timer = setTimeout(tick, HOLD);
        return;
      }
      if (phase === "delete") {
        current -= 1;
        setCount(current);
        if (current <= 0) phase = "pause";
        timer = setTimeout(tick, DELETE_STEP);
        return;
      }
      if (phase === "pause") {
        phase = "type";
        timer = setTimeout(tick, PAUSE);
        return;
      }
      current += 1;
      setCount(current);
      if (current >= TOTAL) phase = "hold";
      timer = setTimeout(tick, TYPE_STEP);
    };

    tick();
    return () => clearTimeout(timer);
  }, []);

  return (
    <h1 className={styles.heroTitle}>
      <span className={styles.srOnly}>{LINE_ONE} {LINE_TWO}</span>
      <span className={styles.titleGhost} aria-hidden="true">{renderText(TOTAL)}</span>
      <span className={styles.titleLive} aria-hidden="true">
        {renderText(count)}
        {animated ? <i className={styles.caret} /> : null}
      </span>
    </h1>
  );
}
