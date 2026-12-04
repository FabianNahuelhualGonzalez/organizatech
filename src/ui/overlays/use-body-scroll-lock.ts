"use client";

import { useEffect } from "react";

/**
 * Bloqueo de scroll del documento mientras una hoja inferior (bottom sheet) está abierta.
 *
 * `overflow: hidden` sobre `body` no basta en Safari de iPhone: el arrastre táctil sigue moviendo la
 * pantalla de fondo. Aquí se fija `body` en su posición actual (`position: fixed` + `top: -scrollY`)
 * y al cerrar se restauran los estilos previos y la posición de scroll exacta.
 *
 * No toca `overflow`: así convive sin conflictos con los bloqueos `overflow: hidden` que algunas
 * hojas ya aplican por su cuenta.
 *
 * Con contador de referencias: si se abren hojas anidadas, sólo la última en cerrarse restaura.
 * No toca foco, teclado ni navegación (eso pertenece a `use-overlay-focus-management`).
 */
let lockCount = 0;
let savedScrollY = 0;
let savedStyles: Partial<Record<"position" | "top" | "left" | "right" | "width", string>> = {};

function lockBody() {
  lockCount += 1;
  if (lockCount > 1) return;
  const { body } = document;
  savedScrollY = window.scrollY;
  savedStyles = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
  };
  body.style.position = "fixed";
  body.style.top = `-${savedScrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
}

function unlockBody() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount > 0) return;
  const { body } = document;
  body.style.position = savedStyles.position ?? "";
  body.style.top = savedStyles.top ?? "";
  body.style.left = savedStyles.left ?? "";
  body.style.right = savedStyles.right ?? "";
  body.style.width = savedStyles.width ?? "";
  window.scrollTo(0, savedScrollY);
}

export function useBodyScrollLock(active = true) {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    lockBody();
    return unlockBody;
  }, [active]);
}

/** Variante declarativa para diálogos renderizados con un condicional: bloquea mientras está montado. */
export function BodyScrollLock() {
  useBodyScrollLock();
  return null;
}
