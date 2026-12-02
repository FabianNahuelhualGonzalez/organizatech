"use client";

import { useRef, useState } from "react";
import styles from "../page.module.css";

const STEPS = [
  { tag: "01 · COACH", title: "Registra la solicitud", text: "Ingresa el correo del alumno, el monto de la asesoría y la frecuencia de cobro." },
  { tag: "02 · ORGANIZATECH", title: "Se genera un código", text: "Llega por correo y también puedes enviarlo por WhatsApp. Vence a los 7 días.", extra: "code" },
  { tag: "03 · ALUMNO", title: "Ingresa el código", text: "Desde su perfil escribe el código, ve el nombre de su coach y confirma." },
  { tag: "04 · LISTO", title: "Vínculo activo", text: "Ambos reciben la confirmación. El vínculo se activa sólo cuando el alumno acepta.", extra: "mail" },
] as const;

// Pasos de vinculación como tarjetas horizontales que se deslizan una a una.
export function LinkFlow() {
  const trackRef = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(0);

  const goTo = (index: number) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: "smooth" });
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children) as HTMLElement[];
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    if (atEnd) {
      setStep(cards.length - 1);
      return;
    }
    let nearest = 0;
    cards.forEach((card, index) => {
      const distance = Math.abs(card.offsetLeft - track.offsetLeft - track.scrollLeft);
      const best = Math.abs(cards[nearest].offsetLeft - track.offsetLeft - track.scrollLeft);
      if (distance < best) nearest = index;
    });
    setStep(nearest);
  };

  return (
    <div className={styles.linkFlow}>
      <div className={styles.linkFlowHead}>
        <div>
          <p className={styles.kicker}><span aria-hidden="true" /> Coach y alumno, conectados</p>
          <h3>Vincula a tus alumnos más rápido</h3>
        </div>
        <div className={styles.linkFlowNav}>
          <span aria-live="polite">Paso {step + 1} de {STEPS.length}</span>
          <button type="button" aria-label="Paso anterior" disabled={step === 0} onClick={() => goTo(step - 1)}>←</button>
          <button type="button" aria-label="Paso siguiente" disabled={step === STEPS.length - 1} onClick={() => goTo(step + 1)}>→</button>
        </div>
      </div>
      <ol className={styles.flowTrack} ref={trackRef} onScroll={onScroll} aria-label="Pasos para vincular a un alumno">
        {STEPS.map((item, index) => (
          <li className={styles.flowCard} data-active={index === step} key={item.tag}>
            <span className={styles.stepNumber}>{item.tag}</span>
            <h4>{item.title}</h4>
            <p>{item.text}</p>
            {"extra" in item && item.extra === "code" ? (
              <div className={styles.code} role="note" aria-label="Ejemplo de código de vinculación">
                <span>CÓDIGO DE VINCULACIÓN</span><b>K7Q-29X</b><small>Vence en 7 días</small>
              </div>
            ) : null}
            {"extra" in item && item.extra === "mail" ? (
              <div className={styles.mail} role="note" aria-label="Ejemplo de correo de confirmación">
                <span>VINCULACIÓN</span><b>Vinculación confirmada</b>Ya entrenas con tu coach en Organizatech.
              </div>
            ) : null}
            {index < STEPS.length - 1 ? <i className={styles.flowArrow} aria-hidden="true">→</i> : null}
          </li>
        ))}
      </ol>
      <div className={styles.flowDots} aria-hidden="true">
        {STEPS.map((item, index) => <i key={item.tag} data-active={index === step} />)}
      </div>
    </div>
  );
}
