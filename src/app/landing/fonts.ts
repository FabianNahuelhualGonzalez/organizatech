import localFont from "next/font/local";

// Roboto Mono sólo para el sitio público (kickers, etiquetas y pantallas de demostración).
// Archivo propio (subset latin, variable 400–700, Apache 2.0) para que el build no dependa de Google Fonts.
export const landingMono = localFont({
  src: [{ path: "./fonts/roboto-mono-latin.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
  variable: "--font-landing-mono",
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
});
