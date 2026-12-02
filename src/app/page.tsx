import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { CookieNotice } from "./landing/cookie-notice";
import { landingMono } from "./landing/fonts";
import { ConsentIcon, DocumentIcon, LockIcon, PersonIcon } from "./landing/icons";
import { ProductShowcase } from "./landing/product-showcase";
import { RegisterScreen } from "./landing/screens";
import { SiteFooter } from "./landing/site-footer";
import { MobileMenu } from "./mobile-menu";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Organizatech | Tu entrenamiento, con contexto",
  description:
    "Organiza tu rutina, registra cada sesión y entiende tu progreso sin depender de notas sueltas.",
};

// Zonas seguras (notch, isla dinámica y barra de inicio) sólo en el sitio público.
export const viewport: Viewport = {
  viewportFit: "cover",
};

const navigationItems = [
  { href: "#producto", label: "Producto" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#coaches", label: "Coaches" },
  { href: "#privacidad", label: "Privacidad" },
  { href: "#preguntas", label: "Preguntas" },
];

const workflow = [
  {
    number: "01",
    label: "Antes de entrenar",
    title: "Tu semana ya está ordenada.",
    description:
      "Define el ciclo, elige tus días y deja cada rutina preparada antes de llegar al gimnasio.",
    details: ["Ciclo activo", "Días de entrenamiento", "Rutina por sesión"],
  },
  {
    number: "02",
    label: "Durante la sesión",
    title: "Registra sin salir del entrenamiento.",
    description:
      "Anota series, repeticiones y cargas ejercicio por ejercicio. Lo justo para entrenar con foco.",
    details: ["Series y repeticiones", "Carga utilizada", "Estado del día"],
  },
  {
    number: "03",
    label: "Al cerrar la semana",
    title: "Mira lo que cambió de verdad.",
    description:
      "Compara tus resultados, revisa el ciclo completo y decide el próximo paso con información real.",
    details: ["Comparación semanal", "Historial de ciclos", "Lectura de progreso"],
  },
];

const privacyCards = [
  {
    Icon: LockIcon,
    title: "Fotos privadas por defecto",
    text: "Tus fotos de progreso son sólo tuyas. Tu coach ve únicamente las que eliges enviarle, en el orden que tú decides.",
  },
  {
    Icon: DocumentIcon,
    title: "Documentos bajo tu control",
    text: "Guarda exámenes, informes o recetas. Sólo tú los ves hasta que decidas compartirlos, y puedes dejar de compartirlos cuando quieras.",
  },
  {
    Icon: ConsentIcon,
    title: "Consentimiento explícito",
    text: "Si una evaluación pregunta por salud, lesiones, medicación o alimentación, debes aceptarlo antes de responder. Tu coach ve que lo confirmaste.",
  },
  {
    Icon: PersonIcon,
    title: "Sólo tu coach vinculado",
    text: "Tus respuestas y tus registros son visibles sólo para el coach con el que confirmaste el vínculo, para ajustar tu plan.",
  },
];

const coachFeatures = [
  { title: "Cobros y renovaciones", text: "Monto y frecuencia por alumno, pagos confirmados y las renovaciones de los próximos 30 días." },
  { title: "Alumnos que requieren atención", text: "Activos, en alerta, pendientes y bajas, para saber a quién contactar primero." },
  { title: "Ficha completa del alumno", text: "Ciclos, último registro de cada ejercicio, respuestas, documentos y fotos de check." },
  { title: "Evaluaciones a medida", text: "Plantillas reutilizables, fecha límite, recordatorios y aviso por correo cuando responden." },
  { title: "Reportes de progreso", text: "Fotos y documentos que tus alumnos te envían, agrupados y marcados como revisados." },
];

const faqs = [
  {
    question: "¿Necesito un coach para usar Organizatech?",
    answer:
      "No. Puedes crear tu ciclo, armar tu rutina y registrar tus entrenamientos por tu cuenta. Si después entrenas con un coach, te vinculas con su código.",
  },
  {
    question: "¿Hay que descargar una app?",
    answer:
      "No. Por ahora Organizatech funciona como página web: entras desde el navegador de tu celular, tablet o computador. Planeamos lanzar nuestra aplicación en un futuro no muy lejano.",
  },
  {
    question: "¿Quién puede ver mis fotos y documentos?",
    answer:
      "Sólo tú. Tu coach vinculado ve únicamente lo que decides enviarle, y puedes dejar de compartir un documento cuando quieras.",
  },
  {
    question: "¿Puedo guardar mi historial?",
    answer:
      "Sí. Cada ciclo terminado queda en tu historial con su volumen y ejercicios, y puedes descargarlo en PDF.",
  },
  {
    question: "Soy coach, ¿cómo sumo a mis alumnos?",
    answer:
      "Registras el correo del alumno con el monto y la frecuencia de cobro. Le llega un código que vence en 7 días; cuando lo ingresa y confirma, el vínculo queda activo.",
  },
];

export default function HomePage() {
  return (
    <main className={`${styles.site} ${landingMono.variable}`}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <MobileMenu />

          <Link className={styles.brand} href="/" aria-label="Organizatech, inicio">
            <Image src="/icon.svg" width={36} height={36} alt="" priority />
            <span>organizatech</span>
          </Link>

          <nav className={styles.navigation} aria-label="Navegación principal">
            {navigationItems.map((item) => <a href={item.href} key={item.href}>{item.label}</a>)}
          </nav>

          <Link className={styles.headerCta} href="/login">
            Iniciar sesión <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>

      <section className={`${styles.wrap} ${styles.hero}`}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}><span aria-hidden="true" /> Seguimiento de entrenamiento</p>
          <h1>
            Entrena con un plan.<br />
            <em>Avanza con evidencia.</em>
          </h1>
          <p className={styles.lead}>
            Organizatech reúne tu rutina, tus sesiones y tu progreso para que dejes de entrenar a ciegas.
          </p>
          <p className={`${styles.lead} ${styles.leadSmall}`}>
            ¿Tienes coach? Invítalo a Organizatech: podrá monitorearte a ti y a todos sus alumnos de una forma más
            rápida y eficiente.
          </p>
          <Link className={styles.cta} href="/login?mode=registro&tipo=usuario">
            Crear mi cuenta <span aria-hidden="true">→</span>
          </Link>
          <p className={styles.note}>Tu cuenta. Tus datos. Tu progreso.</p>
          <p className={styles.beta}><b aria-hidden="true">●</b> Por ahora somos página web · Pronto lanzaremos nuestra app</p>
        </div>
        <div className={styles.heroStage}>
          <div className={`${styles.float} ${styles.floatLeft}`} aria-hidden="true">
            <span>PESO</span><b>42,5 kg</b><span className={styles.up}>+2,5 kg sobre el último registro</span>
          </div>
          <div className={`${styles.float} ${styles.floatRight}`} aria-hidden="true">
            <span>REPETICIONES</span><b>18 de 16</b><span className={styles.up}>Superaste el objetivo</span>
          </div>
          <div className={styles.heroPhone}>
            <RegisterScreen label="Pantalla de ejemplo de Organizatech: registro de una serie de press plano con 42,5 kg, 18 de 16 repeticiones" />
          </div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.contextBar}`} aria-label="Resumen de propuesta de valor">
        <div><span>01</span><p>Un plan claro</p></div>
        <div><span>02</span><p>Registros útiles</p></div>
        <div><span>03</span><p>Progreso en contexto</p></div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} id="como-funciona">
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}><span aria-hidden="true" /> Así funciona</p>
          <h2>Empieza con la rutina que ya haces.</h2>
          <p>No tienes que cambiar tu forma de entrenar. Solo dejar de perder lo que ya estás haciendo.</p>
        </div>

        <div className={styles.workflowList}>
          {workflow.map((item) => (
            <article className={styles.workflowItem} key={item.number}>
              <div className={styles.workflowNumber}>{item.number}</div>
              <div className={styles.workflowCopy}>
                <span>{item.label}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <ul>
                {item.details.map((detail) => <li key={detail}>{detail}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.sectionTight}`} id="producto">
        <div className={`${styles.sectionIntro} ${styles.center}`}>
          <p className={styles.kicker}><span aria-hidden="true" /> El producto por dentro</p>
          <h2>Así se ve Organizatech.</h2>
          <p>Pantallas del producto real. Los nombres y las cifras son de ejemplo.</p>
        </div>
        <ProductShowcase />
        <p className={styles.disclaimer}>Pantallas recreadas a partir del producto en funcionamiento · Datos de ejemplo</p>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.sectionTight}`} id="vincular">
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}><span aria-hidden="true" /> Coach y alumno, conectados</p>
          <h2>Vincularse toma un minuto.</h2>
          <p>El coach invita, el alumno confirma y desde ahí los dos trabajan sobre la misma información.</p>
        </div>
        <div className={styles.steps}>
          <article className={styles.step}>
            <span className={styles.stepNumber}>01 · COACH</span>
            <h3>Registra la solicitud</h3>
            <p>Ingresa el correo del alumno, el monto de la asesoría y la frecuencia de cobro.</p>
          </article>
          <article className={styles.step}>
            <span className={styles.stepNumber}>02 · ORGANIZATECH</span>
            <h3>Se genera un código</h3>
            <p>Llega por correo y el coach también puede enviarlo por WhatsApp. Vence a los 7 días.</p>
            <div className={styles.code} role="note" aria-label="Ejemplo de código de vinculación">
              <span>CÓDIGO DE VINCULACIÓN</span><b>K7Q-29X</b><small>Vence en 7 días</small>
            </div>
          </article>
          <article className={styles.step}>
            <span className={styles.stepNumber}>03 · ALUMNO</span>
            <h3>Ingresa el código</h3>
            <p>Desde su perfil escribe el código, ve el nombre de su coach y confirma.</p>
          </article>
          <article className={styles.step}>
            <span className={styles.stepNumber}>04 · LISTO</span>
            <h3>Vínculo activo</h3>
            <p>Ambos reciben la confirmación. El vínculo se activa sólo cuando el alumno acepta.</p>
            <div className={styles.mail} role="note" aria-label="Ejemplo de correo de confirmación">
              <span>VINCULACIÓN</span><b>Vinculación confirmada</b>Ya entrenas con tu coach en Organizatech.
            </div>
          </article>
        </div>
      </section>

      <section className={`${styles.section} ${styles.privacy}`} id="privacidad">
        <div className={styles.wrap}>
          <div className={styles.sectionIntro}>
            <p className={styles.kicker}><span aria-hidden="true" /> Privacidad</p>
            <h2>Tus datos son tuyos. Tú decides qué compartir.</h2>
            <p>Organizatech está pensado para que tu información de salud y tus fotos no salgan de tu cuenta sin tu permiso.</p>
          </div>
          <div className={styles.privacyGrid}>
            {privacyCards.map(({ Icon, title, text }) => (
              <article className={styles.privacyCard} key={title}>
                <span className={styles.privacyIcon}><Icon /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.coach}`} id="coaches">
        <div className={styles.coachCopy}>
          <p className={styles.kicker}><span aria-hidden="true" /> Para coaches</p>
          <h2>El seguimiento también debería sentirse simple.</h2>
          <p>
            Tus alumnos, sus entrenamientos, sus evaluaciones y tus cobros en un solo lugar, sin convertir el trabajo
            diario en otra planilla más.
          </p>
          <Link className={styles.ctaSecondary} href="/login?mode=registro&tipo=coach">
            Quiero ser coach <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className={styles.featureGrid}>
          {coachFeatures.map((feature) => (
            <article className={styles.feature} key={feature.title}>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
          <article className={`${styles.feature} ${styles.featureSoon}`}>
            <span className={styles.tag}>PRONTO</span>
            <h3>Chat con tus alumnos</h3>
            <p>Conversa con cada alumno sin salir de Organizatech.</p>
          </article>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.sectionTight}`} id="preguntas">
        <div className={`${styles.sectionIntro} ${styles.center}`}>
          <p className={styles.kicker}><span aria-hidden="true" /> Preguntas frecuentes</p>
          <h2>Lo que más nos preguntan.</h2>
        </div>
        <div className={styles.faq}>
          {faqs.map((faq) => (
            <details key={faq.question}>
              <summary>{faq.question} <i aria-hidden="true">+</i></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.finalCta}`}>
        <p>EMPIEZA POR TU PRÓXIMA SESIÓN</p>
        <h2>Menos notas sueltas.<br />Más claridad para avanzar.</h2>
        <Link className={styles.cta} href="/login?mode=registro&tipo=usuario">Crear mi cuenta <span aria-hidden="true">→</span></Link>
        <small>Configura tu rutina y comienza a registrar.</small>
      </section>

      <SiteFooter />
      <CookieNotice />
    </main>
  );
}
