"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./site.module.css";

// Aviso informativo: hoy sólo se usan tecnologías estrictamente necesarias (sin analítica ni publicidad).
// Si algún día se agrega analítica, debe pasar a Aceptar / Rechazar y no cargar nada antes de aceptar.
const STORAGE_KEY = "ot-cookie-notice-v1";
const OPEN_EVENT = "ot:open-cookie-notice";

function readSeen() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSeen() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Safari privado u otros navegadores pueden bloquear el almacenamiento.
  }
}

export function CookieNotice() {
  const [visible, setVisible] = useState(false);
  const okRef = useRef<HTMLButtonElement>(null);
  const focusOnOpen = useRef(false);

  useEffect(() => {
    // Se lee después de montar para no desalinear el HTML del servidor.
    const frame = window.requestAnimationFrame(() => setVisible(!readSeen()));
    const open = () => {
      focusOnOpen.current = true;
      setVisible(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, []);

  useEffect(() => {
    if (visible && focusOnOpen.current) {
      focusOnOpen.current = false;
      okRef.current?.focus();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <section className={styles.cookie} role="region" aria-labelledby="cookie-notice-title">
      <div className={styles.cookieInner}>
        <div className={styles.cookieCopy}>
          <h2 id="cookie-notice-title">Usamos solo lo necesario</h2>
          <p>
            Guardamos en tu navegador lo mínimo para que inicies sesión y la app funcione. No usamos cookies de
            publicidad ni de seguimiento. <Link href="/cookies">Política de cookies</Link>
          </p>
        </div>
        <button
          ref={okRef}
          type="button"
          className={styles.cookieOk}
          onClick={() => {
            writeSeen();
            setVisible(false);
          }}
        >
          Entendido
        </button>
      </div>
    </section>
  );
}

export function CookieNoticeButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      Aviso de cookies
    </button>
  );
}
