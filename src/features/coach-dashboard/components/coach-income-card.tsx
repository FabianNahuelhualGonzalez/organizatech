"use client";

import { useId } from "react";
import type { CoachIncomeView } from "./coach-dashboard-view";
import type { CoachFinanceDetailKind } from "../data/coach-finance-detail";
import common from "./coach-dashboard-card.module.css";
import styles from "./coach-income-card.module.css";

export function CoachIncomeCard({ view, onManageRates, onFinanceDetail }: {
  readonly view: CoachIncomeView;
  readonly onManageRates?: () => void;
  readonly onFinanceDetail?: (kind: CoachFinanceDetailKind) => void;
}) {
  const titleId = useId();
  return (
    <section className={`${common.card} ${styles.card}`} aria-labelledby={titleId}>
      <div className={styles.main}>
        <div className={styles.head}>
          <h3 id={titleId} className={`${common.eyebrow} ${styles.heading}`}>COBRADO ESTE MES</h3>
          <button className={styles.edit} type="button" disabled={!onManageRates} onClick={onManageRates}>
            <span>Ver alumnos</span>
          </button>
        </div>
        <div className={styles.figure}>
          <span className={`${common.number} ${styles.amount}`} data-known={view.amount.value !== null}>{view.amount.label}</span>
          {view.comparisonLabel !== null ? (
            <span className={`${common.tone} ${styles.delta}`} data-tone={view.comparisonTone}>{view.comparisonLabel}</span>
          ) : null}
        </div>
        {view.formulaLabel !== null ? <p className={common.description}>{view.formulaLabel}</p> : null}
        <p className={common.note}>Pagos que confirmaste manualmente este mes.</p>
      </div>
      <div className={styles.split}>
        <button className={styles.detail} type="button" aria-label="Ver detalle por cobrar"
          onClick={() => onFinanceDetail?.("unpaid")} disabled={!onFinanceDetail || view.atRisk.value === null}>
          <p className={common.label}>POR COBRAR</p>
          <strong className={`${common.number} ${common.tone}`} data-tone="pending" data-known={view.atRisk.value !== null}>{view.atRisk.label}</strong>
          {view.atRiskNote !== null ? <p className={common.note}>{view.atRiskNote}</p> : null}
        </button>
        <button className={styles.detail} type="button" aria-label="Ver detalle de períodos iniciados"
          onClick={() => onFinanceDetail?.("started")} disabled={!onFinanceDetail || view.potential.value === null}>
          <p className={common.label}>{view.potentialLabel}</p>
          <strong className={`${common.number} ${common.tone}`} data-tone="ok" data-known={view.potential.value !== null}>{view.potential.label}</strong>
          {view.potentialNote !== null ? <p className={common.note}>{view.potentialNote}</p> : null}
        </button>
      </div>
      <div className={styles.split}>
        <button className={styles.detail} type="button" aria-label="Ver próximas renovaciones"
          onClick={() => onFinanceDetail?.("renewals")} disabled={!onFinanceDetail || view.upcomingRenewals?.value == null}>
          <p className={common.label}>PRÓXIMAS RENOVACIONES</p>
          <strong className={`${common.number} ${common.tone}`} data-tone="pending" data-known={view.upcomingRenewals?.value != null}>{view.upcomingRenewals?.label ?? "Sin información"}</strong>
          <p className={common.note}>{view.upcomingNote ?? "Estimación de próximos 30 días; aún no es un cobro."}</p>
        </button>
      </div>
    </section>
  );
}
