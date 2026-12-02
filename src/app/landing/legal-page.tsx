import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CookieNotice } from "./cookie-notice";
import { landingMono } from "./fonts";
import styles from "./legal.module.css";

// Datos del responsable publicados en las páginas legales y el footer.
export const LEGAL_OWNER = "Fabián Elías Nahuelhual González";
export const LEGAL_EMAIL = "fa.nahuelhual.g@gmail.com";
export const LEGAL_UPDATED_AT = "2 de diciembre de 2026";

export function LegalEmail() {
  return <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>;
}

type LegalPageProps = {
  title: string;
  toc: readonly { id: string; label: string }[];
  children: ReactNode;
};

export function LegalTable({ head, rows }: { head: readonly string[]; rows: readonly (readonly ReactNode[])[] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>{head.map((cell) => <th key={cell}>{cell}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalBox({ children }: { children: ReactNode }) {
  return <div className={styles.box}>{children}</div>;
}

export function LegalPage({ title, toc, children }: LegalPageProps) {
  return (
    <div className={`${styles.page} ${landingMono.variable}`}>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <Link className={styles.brand} href="/" aria-label="Organizatech, inicio">
            <Image src="/icon.svg" width={36} height={36} alt="" />
            <span>organizatech</span>
          </Link>
          <Link className={styles.back} href="/">← Volver al inicio</Link>
        </div>
      </header>
      <main className={`${styles.wrap} ${styles.layout}`}>
        <nav className={styles.toc} aria-label="Contenido">
          <b>CONTENIDO</b>
          {toc.map((item, index) => (
            <a href={`#${item.id}`} key={item.id}>{index + 1}. {item.label}</a>
          ))}
        </nav>
        <article className={styles.article}>
          <p className={styles.kicker}>Legal</p>
          <h1>{title}</h1>
          <p className={styles.meta}>Última actualización: {LEGAL_UPDATED_AT}</p>
          {children}
        </article>
      </main>
      <footer className={styles.footer}>
        <div className={`${styles.wrap} ${styles.footerInner}`}>
          <span>© 2026 Organizatech</span>
          <nav aria-label="Legal">
            <Link href="/privacidad">Política de privacidad</Link>
            <Link href="/cookies">Política de cookies</Link>
            <Link href="/">Inicio</Link>
          </nav>
        </div>
      </footer>
      <CookieNotice />
    </div>
  );
}
