"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppBackButton } from "@/ui/navigation/app-back-button";
import { civilDate, clp } from "../../model/coach-commercial-display";
import type { CoachFinanceDetailKind, CoachFinanceDetailPage } from "../../data/coach-finance-detail";
import styles from "./coach-finance-detail.module.css";

const labels: Record<CoachFinanceDetailKind, { title: string; description: string }> = {
  unpaid: { title: "Por cobrar", description: "Períodos iniciados sin pago confirmado de alumnos vinculados." },
  started: { title: "Períodos iniciados", description: "Períodos que comenzaron este mes. Incluye pagos confirmados y pendientes." },
  renewals: { title: "Próximas renovaciones", description: "Estimación de los próximos 30 días; todavía no es un cobro." },
};

export function CoachFinanceDetail({ kind, readPage, onBack, onStudent }: {
  readonly kind: CoachFinanceDetailKind;
  readonly readPage: (kind: CoachFinanceDetailKind, offset: number, signal?: AbortSignal) => Promise<CoachFinanceDetailPage>;
  readonly onBack: () => void;
  readonly onStudent: (episodeId: string, studentName: string) => void;
}) {
  const [page, setPage] = useState<CoachFinanceDetailPage | null>(null);
  const [busy, setBusy] = useState(true);
  const [issue, setIssue] = useState(false);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setIssue(false);
    try {
      const result = await readPage(kind, 0, controller.signal);
      if (!controller.signal.aborted) setPage(result);
    } catch { if (!controller.signal.aborted) setIssue(true); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [kind, readPage]);

  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);

  async function loadMore() {
    if (busy || !page || page.nextOffset === null) return;
    const offset = page.nextOffset;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setIssue(false);
    try {
      const next = await readPage(kind, offset, controller.signal);
      if (!controller.signal.aborted) setPage((prior) => prior?.nextOffset === offset
        ? { ...next, rows: [...prior.rows, ...next.rows] } : prior);
    } catch { if (!controller.signal.aborted) setIssue(true); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }

  return <section className={styles.screen} aria-label={labels[kind].title}>
    <header className={styles.header}>
      <AppBackButton onBack={onBack} />
      <h2>{labels[kind].title}</h2>
    </header>
    <p className={styles.description}>{labels[kind].description}</p>
    {page ? <p className={styles.total}>{page.totalCount} {page.totalCount === 1 ? "período" : "períodos"} · {clp(page.totalAmount)}</p> : null}
    {page?.rows.length ? <ul className={styles.list}>
      {page.rows.map((row) => <li key={row.id}>
        <button type="button" disabled={!row.linked}
          onClick={() => onStudent(row.episodeId, row.studentName)}>
          <span className={styles.name}>{row.studentName}</span>
          <strong>{clp(row.amountClp)}</strong>
          <span>Inicio: {civilDate(row.startsOn)} · Término: {civilDate(row.endsBefore)} (exclusivo)</span>
          <span>{kind === "renewals" ? "Posible renovación" : row.paidAt ? "Pago confirmado" : "Pago sin confirmar"}
            {!row.linked ? " · Vínculo finalizado" : null}</span>
        </button>
      </li>)}
    </ul> : !busy && !issue ? <p className={styles.empty}>No hay períodos en esta sección.</p> : null}
    {issue ? <div role="alert" className={styles.empty}>No pudimos actualizar este detalle. <button type="button" onClick={() => { void refresh(); }}>Reintentar</button></div> : null}
    {busy ? <p role="status" className={styles.empty}>Cargando detalle…</p> : null}
    {page?.nextOffset !== null && page && !issue ? <button className={styles.more} type="button" disabled={busy}
      onClick={() => { void loadMore(); }}>Cargar más</button> : null}
  </section>;
}
