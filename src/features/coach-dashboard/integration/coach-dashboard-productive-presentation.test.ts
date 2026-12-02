import assert from "node:assert/strict";
import test from "node:test";

import type { CoachActiveRelationshipsSnapshot } from "@/features/coach-clients/hooks/coach-active-relationships-controller-contract";
import type { CoachPendingInvitationsSnapshot } from "@/features/coach-clients/hooks/coach-pending-invitations-controller-contract";
import type { CoachPreferencesControllerState } from "../hooks/coach-preferences-controller-contract";
import type { CoachCommercialPortfolio, CoachCommercialItem } from "../model/coach-commercial-portfolio";
import {
  buildCoachClientsView,
  buildCoachDashboardView,
  buildCoachFeeSheetView,
} from "./coach-dashboard-productive-presentation";

const active: CoachActiveRelationshipsSnapshot = Object.freeze({
  query: "",
  pageSize: 25,
  phase: "ready",
  items: Object.freeze([
    Object.freeze({
      id: "11111111-1111-4111-8111-111111111111",
      linkedAt: "2026-09-10T12:00:00.000Z",
      studentName: "Ana Pérez",
      studentEmail: "ana@example.test",
    }),
  ]),
  serverNow: "2026-09-16T12:00:00.000Z",
  totalActive: 2,
  matchingCount: 1,
  nextCursor: null,
  issue: null,
});

const pending: CoachPendingInvitationsSnapshot = Object.freeze({
  query: "",
  pageSize: 25,
  phase: "ready",
  items: Object.freeze([
    Object.freeze({
      id: "22222222-2222-4222-8222-222222222222",
      createdAt: "2026-09-15T12:00:00.000Z",
      issuedAt: "2026-09-15T12:00:00.000Z",
      expiresAt: "2026-09-22T12:00:00.000Z",
      recipientEmail: "pendiente@example.test",
      state: "pending" as const,
    }),
  ]),
  serverNow: "2026-09-16T12:00:00.000Z",
  totalPending: 1,
  matchingCount: 1,
  nextCursor: null,
  issue: null,
});

const preferences: CoachPreferencesControllerState = Object.freeze({
  confirmed: Object.freeze({
    monthlyFeeClp: 35_000,
    version: 3,
    chatInterestRegistered: false,
  }),
  feeDraft: null,
  chatOpen: false,
  pending: null,
  issue: null,
  needsRefresh: false,
});

test("separa invitaciones pendientes de pagos y conserva métricas sin fuente como desconocidas", () => {
  const view = buildCoachDashboardView({
    coachName: "Coach Uno",
    now: new Date("2026-09-16T12:00:00.000Z"),
    active,
    pending,
  });

  assert.deepEqual(view.portfolio.active, { value: 2, label: "2" });
  assert.deepEqual(view.portfolio.pending, { value: 1, label: "1" });
  assert.deepEqual(view.income.amount, { value: null, label: "Sin información" });
  assert.deepEqual(view.income.potential, { value: null, label: "Sin información" });
  assert.equal(view.income.formulaLabel, null);
  assert.equal(view.income.potentialLabel, "SI ACEPTAN LAS INVITACIONES");
  assert.equal(view.income.atRisk.value, null);
  assert.equal(view.chart.months.length, 0);
  assert.deepEqual(view.renewals.atStake, { value: null, label: "—" });
  assert.equal(view.renewals.emptyLabel, "Aún no hay datos de renovaciones.");
  assert.equal(view.renewals.rows.length, 0);
});

test("la fila pendiente expone sólo email y metadatos de invitación", () => {
  const view = buildCoachClientsView({ tab: "pending", query: "", active, pending,
    portfolio: null });
  assert.equal(view.content.kind, "rows");
  if (view.content.kind !== "rows") return;
  assert.equal(view.content.rows.length, 1);
  const row = view.content.rows[0];
  assert.equal(row?.state, "pending");
  assert.equal(row?.email, "pendiente@example.test");
  assert.equal(row && "name" in row, false);
  assert.equal(row && "initials" in row, false);
  assert.equal(row && "progressRatio" in row, false);
  assert.equal(view.content.canLoadMore, false);
  assert.equal(view.content.isLoadingMore, false);
});

test("el vínculo aceptado sin acuerdo conserva una alerta en la cartera de alumnos", () => {
  const episodeId = active.items[0]?.id;
  assert.ok(episodeId);
  const view = buildCoachClientsView({ tab: "active", query: "", active, pending,
    portfolio: { serverToday: "2026-09-16", currentMonth: "2026-09", activeCount: 1, unlinkedCount: 0,
      items: [{ episodeId, studentName: "Ana Pérez", linkedAt: active.items[0].linkedAt,
        unlinkedAt: null, agreementStart: null, agreementEnd: null, status: "needs_agreement",
        version: null, latestPeriod: null }], periods: [], months: [] } });
  assert.equal(view.content.kind, "rows");
  if (view.content.kind !== "rows") return;
  const row = view.content.rows.find((candidate) => candidate.id === episodeId);
  assert.deepEqual(row?.state === "active" ? row.billing : null, { kind: "message", label: "Sin tarifa configurada" });
});

test("el resumen comercial diferencia cobro, pago, vencimiento y datos faltantes", () => {
  const id = active.items[0].id;
  const item: CoachCommercialItem = { episodeId: id, studentName: "Ana Pérez", linkedAt: active.items[0].linkedAt,
    unlinkedAt: null, agreementStart: "2026-09-01", agreementEnd: null, status: "active", version: null,
    latestPeriod: { id: "33333333-3333-4333-8333-333333333333", episodeId: id, startsOn: "2026-09-01",
      endsBefore: "2026-10-01", amountClp: 45_000, frequency: "monthly", paidAt: null } };
  const portfolio: CoachCommercialPortfolio = { serverToday: "2026-09-16", currentMonth: "2026-09",
    activeCount: 1, unlinkedCount: 0, items: [item], periods: [], months: [] };
  const row = (source: CoachCommercialPortfolio | null, students?: Readonly<Record<string, CoachCommercialItem>>) => {
    const view = buildCoachClientsView({ tab: "active", query: "", active, pending, portfolio: source, students });
    assert.equal(view.content.kind, "rows");
    const first = view.content.kind === "rows" ? view.content.rows[0] : null;
    return first?.state === "active" ? first.billing : null;
  };
  const paid = { ...item, latestPeriod: { ...item.latestPeriod!, paidAt: "2026-09-02T12:00:00Z" } };
  assert.deepEqual(row(portfolio), { kind: "period", amount: "$45.000 CLP/mes", status: "POR COBRAR",
    tone: "unpaid", detail: "Vence el 1 oct" });
  assert.deepEqual(row({ ...portfolio, items: [paid] }), { kind: "period", amount: "$45.000 CLP/mes",
    status: "PAGADO", tone: "paid", detail: "Próxima renovación: 1 oct" });
  for (const [today, tone] of [["2026-09-27", "paid"], ["2026-09-28", "warning"],
    ["2026-09-30", "warning"]] as const) {
    const result = row({ ...portfolio, serverToday: today, items: [paid] });
    assert.equal(result?.kind === "period" ? result.tone : null, tone);
  }
  assert.deepEqual(row({ ...portfolio, serverToday: "2026-09-30" }), { kind: "period", amount: "$45.000 CLP/mes",
    status: "POR COBRAR", tone: "unpaid", detail: "Vence el 1 oct" });
  assert.deepEqual(row({ ...portfolio, serverToday: "2026-10-02", items: [{ ...paid, status: "pending_renewal" }] }),
    { kind: "period", amount: "$45.000 CLP/mes", status: "VENCIDO", tone: "unpaid",
      detail: "Renovación pendiente · Venció el 1 oct" });
  assert.deepEqual(row({ ...portfolio, items: [] }), { kind: "message", label: "Información de cobro no disponible" });
  assert.equal(row({ ...portfolio, items: [] }, { [id]: item })?.kind, "period");
});

test("expone paginación sólo cuando el cursor autoritativo permite cargar otra página", () => {
  const view = buildCoachClientsView({
    tab: "active",
    query: "",
    active: {
      ...active,
      nextCursor: active.items[0] ? { linkedAt: active.items[0].linkedAt, id: active.items[0].id } : null,
    },
    pending,
  });
  assert.equal(view.content.kind, "rows");
  if (view.content.kind !== "rows") return;
  assert.equal(view.content.canLoadMore, true);
  assert.equal(view.content.isLoadingMore, false);
});

test("el preview de tarifa mantiene el potencial de invitaciones separado del cobro", () => {
  const view = buildCoachFeeSheetView({
    preferences: { ...preferences, feeDraft: "50000" },
    canSave: true,
    activeCount: 2,
    pendingCount: 1,
  });

  assert.equal(view.selectedPreset, "50000");
  assert.deepEqual(view.preview.map(({ amount }) => amount.value), [100_000, null, 150_000]);
  assert.equal(view.preview[2].label, "Activos + invitaciones pendientes");
});
