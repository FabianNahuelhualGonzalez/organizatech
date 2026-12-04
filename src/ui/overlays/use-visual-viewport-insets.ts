"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * Mantiene una hoja inferior dentro del área visible cuando aparece el teclado del celular.
 *
 * En Safari de iPhone el teclado reduce el *visual viewport* pero no el *layout viewport*: una hoja
 * `position: fixed; bottom: 0` queda tapada y su parte superior (título, botón cerrar) sale de la
 * pantalla. Este hook expone dos variables CSS para la hoja:
 * - `--sheet-keyboard-inset`: distancia entre el borde inferior del layout y el del área visible.
 * - `--sheet-visible-height`: alto del área visible.
 * Sin `visualViewport` (o sin teclado) ambas quedan en sus valores neutros.
 */
export type VisualViewportInsetStyle = CSSProperties & {
  "--sheet-keyboard-inset"?: string;
  "--sheet-visible-height"?: string;
};

export function useVisualViewportInsets(active = true): VisualViewportInsetStyle {
  const [insets, setInsets] = useState<{ bottom: number; height: number } | null>(null);

  useEffect(() => {
    if (!active || typeof window === "undefined" || !window.visualViewport) return;
    const viewport = window.visualViewport;
    let frame = 0;

    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const bottom = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
        const height = Math.round(viewport.height);
        setInsets((current) =>
          current && current.bottom === bottom && current.height === height ? current : { bottom, height });
      });
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      window.cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      setInsets(null);
    };
  }, [active]);

  if (!insets) return {};
  return {
    "--sheet-keyboard-inset": `${insets.bottom}px`,
    "--sheet-visible-height": `${insets.height}px`,
  };
}
