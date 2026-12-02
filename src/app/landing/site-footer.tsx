import Image from "next/image";
import Link from "next/link";
import { CookieNoticeButton } from "./cookie-notice";
import { InstagramIcon } from "./icons";
import styles from "./site.module.css";

// Instagram queda en "Muy pronto" hasta que el dueño de producto entregue el usuario.
// Contacto: "[correo de contacto]" pendiente de completar por el dueño de producto.
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.footerWrap} ${styles.footerGrid}`}>
        <div className={styles.footerBrand}>
          <Link className={styles.brand} href="/" aria-label="Organizatech, inicio">
            <Image src="/icon.svg" width={34} height={34} alt="" />
            <span>organizatech</span>
          </Link>
          <p>Tu entrenamiento, con contexto.</p>
          <span className={styles.instagram} aria-disabled="true" title="Muy pronto">
            <InstagramIcon />
            <span>
              <b>Instagram</b>
              <small>Muy pronto</small>
            </span>
          </span>
        </div>
        <nav className={styles.column} aria-label="Producto">
          <h3>Producto</h3>
          <a href="#producto">Así se ve</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#coaches">Coaches</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <nav className={styles.column} aria-label="Legal">
          <h3>Legal</h3>
          <Link href="/privacidad">Política de privacidad</Link>
          <Link href="/cookies">Política de cookies</Link>
          <CookieNoticeButton className={styles.linkButton} />
        </nav>
        <div className={styles.column}>
          <h3>Contacto</h3>
          <span className={styles.placeholder}>[correo de contacto]</span>
          <span className={styles.mutedLine}>Santiago, Chile</span>
        </div>
      </div>
      <div className={`${styles.footerWrap} ${styles.footerBottom}`}>
        <small>© 2026 Organizatech. Todos los derechos reservados.</small>
        <small>Tratamos tus datos conforme a la Ley N.º 19.628 y la Ley N.º 21.719.</small>
      </div>
    </footer>
  );
}
