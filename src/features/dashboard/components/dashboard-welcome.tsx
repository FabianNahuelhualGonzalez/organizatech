import { ArrowRight, Lightbulb } from "lucide-react";

import styles from "@/features/dashboard/components/dashboard.module.css";
import { OnboardingDemo } from "@/features/dashboard/components/onboarding-demo";

export interface DashboardWelcomeProps {
  firstName?: string;
  startRegistration: () => void;
}

/** Estado 1 del panel: usuario nuevo sin ciclo (`emptyState === "no-plan"`). */
export function DashboardWelcome({ firstName, startRegistration }: DashboardWelcomeProps) {
  return (
    <div className={styles.newLayout}>
      <div className={styles.stack}>
        <section className={styles.welcome} aria-labelledby="dashboard-welcome-title">
          <span className={styles.welcomeOrb} aria-hidden="true" />
          <span className={`${styles.chip} ${styles.chipAccent}`}>Cuenta creada</span>
          <h2 id="dashboard-welcome-title">
            {firstName ? <>¡Hola, <span>{firstName}</span>!</> : "¡Hola!"}
            <br />
            Te damos la bienvenida.
          </h2>
          <p>Planifica tus entrenamientos y mira cómo avanzas, semana a semana.</p>
          <button type="button" className={styles.primaryButton} onClick={startRegistration}>
            Crear mi primer ciclo <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </section>
        <div className={styles.weightTip} role="note">
          <Lightbulb size={18} aria-hidden="true" />
          <div>
            <b>¿No sabes cuánto peso usar?</b>
            <span>Déjalo en 0 kg. Cuando entrenes, anota el peso real: lo guardamos para tus próximas semanas y las sugerencias se ajustan a lo que vayas registrando.</span>
          </div>
        </div>
      </div>
      <OnboardingDemo />
    </div>
  );
}
