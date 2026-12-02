import { Roboto_Mono } from "next/font/google";

// Roboto Mono sólo para el sitio público (kickers, etiquetas y pantallas de demostración).
export const landingMono = Roboto_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-landing-mono",
});
