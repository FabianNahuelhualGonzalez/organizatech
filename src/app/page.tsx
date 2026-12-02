import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { CookieNotice } from "./landing/cookie-notice";
import { landingMono } from "./landing/fonts";
import { HowItWorks } from "./landing/how-it-works";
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
  { href: "#coach", label: "Coach" },
  { href: "#privacidad", label: "Privacidad" },
  { href: "#preguntas", label: "Preguntas" },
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
            Iniciar sesión{" "}
            <span className={styles.ctaIcon} aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
              </svg>
            </span>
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
            Tu rutina, tus sesiones y tu progreso en un solo lugar.
          </p>
          <p className={`${styles.lead} ${styles.leadSmall}`}>
            ¿Tienes coach? Invítalo y sigan tu progreso juntos.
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
            <RegisterScreen label="Pantalla de ejemplo de Organizatech: registro de una serie de sentadilla libre con 42,5 kg, 18 de 16 repeticiones" />
          </div>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`} id="como-funciona">
        <div className={styles.sectionIntro}>
          <p className={styles.kicker}><span aria-hidden="true" /> Así funciona</p>
          <h2>Empieza con la rutina que ya haces.</h2>
        </div>
        <HowItWorks />
      </section>

      <section className={`${styles.wrap} ${styles.section} ${styles.sectionTight} ${styles.productSection}`} id="producto">
        <div className={`${styles.sectionIntro} ${styles.center}`}>
          <h2>Interactúa con nuestra aplicación para que te familiarices</h2>
          <p className={styles.swipeHint}>Interactúa y desliza para ver más <span aria-hidden="true">→</span></p>
        </div>
        <ProductShowcase />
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
