import Link from "next/link";
import styles from "../page.module.css";

const COACH_FEATURES = [
  { title: "Cobros y renovaciones", text: "Monto y frecuencia por alumno, pagos confirmados y las renovaciones de los próximos 30 días." },
  { title: "Alumnos que requieren atención", text: "Activos, en alerta, pendientes y bajas, para saber a quién contactar primero." },
  { title: "Ficha completa del alumno", text: "Ciclos, último registro de cada ejercicio, respuestas, documentos y fotos de check." },
  { title: "Evaluaciones a medida", text: "Plantillas reutilizables, fecha límite, recordatorios y aviso por correo cuando responden." },
  { title: "Reportes de progreso", text: "Fotos y documentos que tus alumnos te envían, agrupados y marcados como revisados." },
] as const;

export function CoachDetails() {
  return (
    <div className={styles.coach}>
      <div className={styles.coachCopy}>
        <p className={styles.kicker}><span aria-hidden="true" /> Para coach</p>
        <h3>El seguimiento también debería sentirse simple.</h3>
        <p>
          Tus alumnos, sus entrenamientos, sus evaluaciones y tus cobros en un solo lugar, sin convertir el trabajo
          diario en otra planilla más.
        </p>
        <Link className={styles.ctaSecondary} href="/login?mode=registro&tipo=coach">
          Quiero ser coach <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className={styles.featureGrid}>
        {COACH_FEATURES.map((feature) => (
          <article className={styles.feature} key={feature.title}>
            <h4>{feature.title}</h4>
            <p>{feature.text}</p>
          </article>
        ))}
        <article className={`${styles.feature} ${styles.featureSoon}`}>
          <span className={styles.tag}>PRONTO</span>
          <h4>Chat con tus alumnos</h4>
          <p>Conversa con cada alumno sin salir de Organizatech.</p>
        </article>
      </div>
    </div>
  );
}
