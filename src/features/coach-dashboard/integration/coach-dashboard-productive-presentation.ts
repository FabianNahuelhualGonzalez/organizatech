import type { CoachActiveRelationshipsSnapshot } from "@/features/coach-clients/hooks/coach-active-relationships-controller-contract";
import type { CoachPendingInvitationsSnapshot } from "@/features/coach-clients/hooks/coach-pending-invitations-controller-contract";
import type {
  CoachClientRowView,
  CoachClientsContentView,
  CoachClientsViewModel,
  CoachClientTab,
} from "@/features/coach-clients/components/coach-clients-view";
import type { CoachDashboardViewModel, CoachMetricView } from "../components/coach-dashboard-view";
import type {
  CoachFeePreset,
  CoachFeePreviewRowView,
  CoachFeeSheetView,
} from "../components/coach-dashboard-sheet-view";
import type { CoachPreferencesControllerState } from "../hooks/coach-preferences-controller-contract";
import {
  calculateCoachCommercialMoney,
  formatCoachClpAmount,
  parseCoachMonthlyFeeInput,
} from "../model/coach-dashboard-money";
import type { CoachCommercialItem, CoachCommercialPortfolio } from "../model/coach-commercial-portfolio";

const UNKNOWN_LABEL = "Sin información";

function metric(value: number | null, label?: string | null): CoachMetricView {
  return Object.freeze({ value, label: label ?? UNKNOWN_LABEL });
}

function countMetric(value: number | null): CoachMetricView {
  return metric(value, value === null ? null : String(value));
}

function moneyMetric(value: number | null): CoachMetricView {
  return metric(value, formatCoachClpAmount(value));
}

function dateLabel(value: string): string | null {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    timeZone: "America/Santiago",
  }).format(new Date(time));
}

export function buildCoachDashboardView(input: {
  readonly coachName: string;
  readonly now: Date;
  readonly active: CoachActiveRelationshipsSnapshot;
  readonly pending: CoachPendingInvitationsSnapshot;
}): CoachDashboardViewModel {
  const activeCount = input.active.totalActive;
  const pendingInvitationCount = input.pending.totalPending;
  const todayLabel = Number.isFinite(input.now.getTime())
    ? new Intl.DateTimeFormat("es-CL", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "America/Santiago",
    }).format(input.now)
    : null;

  return Object.freeze({
    welcome: Object.freeze({ coachName: input.coachName, todayLabel }),
    income: Object.freeze({
      amount: moneyMetric(null),
      comparisonLabel: null,
      comparisonTone: "neutral" as const,
      formulaLabel: null,
      atRisk: moneyMetric(null),
      atRiskNote: null,
      potential: moneyMetric(null),
      potentialLabel: "SI ACEPTAN LAS INVITACIONES",
      potentialNote: "activos + invitaciones pendientes",
    }),
    portfolio: Object.freeze({
      totalLabel: null,
      active: countMetric(activeCount),
      alert: countMetric(null),
      pending: countMetric(pendingInvitationCount),
      inactive: countMetric(null),
      activeNote: "Vínculos aceptados",
    }),
    alerts: Object.freeze({
      description: "Inactividad y ciclos por vencer.",
      rows: Object.freeze([]),
      emptyLabel: "Datos de actividad no disponibles",
      footerLabel: null,
    }),
    chart: Object.freeze({
      months: Object.freeze([]),
      selectedMonthId: null,
      emptyLabel: "Histórico mensual no disponible",
      noSelectionLabel: null,
    }),
    renewals: Object.freeze({
      title: "Renovaciones",
      description: "Períodos pagados independientes del ciclo de entrenamiento.",
      atStake: metric(null, "—"),
      stack: null,
      rows: Object.freeze([]),
      emptyLabel: "Aún no hay datos de renovaciones.",
      retentionLabel: null,
    }),
  });
}

const FREQUENCY_SHORT = { daily: "día", weekly: "semana", monthly: "mes", quarterly: "trimestre",
  semiannual: "semestre", annual: "año" } as const;

type ClientBilling = NonNullable<Extract<CoachClientRowView, { state: "active" }>["billing"]>;

function clientBilling(item: CoachCommercialItem | undefined, today: string | undefined): ClientBilling {
  if (!item || item.unlinkedAt !== null || !today)
    return { kind: "message", label: "Información de cobro no disponible" };
  if (item.status === "needs_agreement") return { kind: "message", label: "Sin tarifa configurada" };
  const period = item.latestPeriod;
  if (!period) return { kind: "message", label: "Sin período comercial registrado" };
  const amount = `${formatCoachClpAmount(period.amountClp)} CLP/${FREQUENCY_SHORT[period.frequency]}`;
  const due = dateLabel(`${period.endsBefore}T12:00:00Z`) ?? period.endsBefore;
  if (item.status === "not_continuing")
    return { kind: "period", amount, status: "NO CONTINÚA", tone: "neutral", detail: `Finaliza el ${due}` };
  if (period.endsBefore <= today)
    return { kind: "period", amount, status: "VENCIDO", tone: "unpaid", detail: `Renovación pendiente · Venció el ${due}` };
  if (period.startsOn > today)
    return { kind: "period", amount, status: "PROGRAMADO", tone: "neutral",
      detail: `Inicia el ${dateLabel(`${period.startsOn}T12:00:00Z`) ?? period.startsOn}` };
  if (period.paidAt === null)
    return { kind: "period", amount, status: "POR COBRAR", tone: "unpaid", detail: `Vence el ${due}` };
  const isFinalPeriod = item.agreementEnd !== null && item.agreementEnd <= period.endsBefore;
  const daysUntilDue = (Date.parse(`${period.endsBefore}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000;
  if (daysUntilDue >= 1 && daysUntilDue <= 3)
    return { kind: "period", amount, status: "POR VENCER", tone: "warning",
      detail: isFinalPeriod ? `Pagado · Finaliza el ${due}` : `Pagado · Próxima renovación: ${due}` };
  if (isFinalPeriod)
    return { kind: "period", amount, status: "PAGADO", tone: "paid", detail: `Finaliza el ${due}` };
  return { kind: "period", amount, status: "PAGADO", tone: "paid", detail: `Próxima renovación: ${due}` };
}

function activeRows(snapshot: CoachActiveRelationshipsSnapshot, portfolio: CoachCommercialPortfolio | null,
  students: Readonly<Record<string, CoachCommercialItem>>): readonly CoachClientRowView[] {
  const byId = new Map(portfolio?.items.map((item) => [item.episodeId, item]) ?? []);
  return snapshot.items.map((item) => Object.freeze({
    id: item.id,
    email: item.studentEmail,
    state: "active" as const,
    metaLabel: null,
    billing: clientBilling(students[item.id] ?? byId.get(item.id), portfolio?.serverToday),
    name: item.studentName.trim() || null,
    initials: item.studentName.trim()
      ? item.studentName.trim().split(/\s+/u).slice(0, 2).map((part) => [...part][0]).join("")
      : null,
    progressRatio: null,
  }));
}

function pendingRows(snapshot: CoachPendingInvitationsSnapshot): readonly CoachClientRowView[] {
  return snapshot.items.map((item) => Object.freeze({
    id: item.id,
    email: item.recipientEmail,
    state: "pending" as const,
    metaLabel: item.state === "expired"
      ? "Código vencido"
      : `Vence ${dateLabel(item.expiresAt) ?? "próximamente"}`,
  }));
}

function listContent(
  tab: CoachClientTab,
  active: CoachActiveRelationshipsSnapshot,
  pending: CoachPendingInvitationsSnapshot,
  portfolio: CoachCommercialPortfolio | null,
  students: Readonly<Record<string, CoachCommercialItem>>,
): CoachClientsContentView {
  if (tab === "inactive") {
    return Object.freeze({ kind: "message", tone: "polite", label: "Bajas no disponibles" });
  }
  const snapshot = tab === "active" ? active : pending;
  if (snapshot.phase === "idle" || snapshot.phase === "loading") {
    return Object.freeze({ kind: "message", tone: "polite", label: "Cargando…" });
  }
  if (snapshot.phase === "error" || snapshot.phase === "disposed") {
    return Object.freeze({ kind: "message", tone: "error", label: "No pudimos cargar esta lista." });
  }
  const rows = tab === "active" ? activeRows(active, portfolio, students) : pendingRows(pending);
  if (rows.length === 0) return Object.freeze({ kind: "empty", view: { kind: tab } });
  return Object.freeze({
    kind: "rows",
    rows,
    resultLabel: snapshot.matchingCount === null ? null : `${snapshot.matchingCount} resultados`,
    canLoadMore: snapshot.nextCursor !== null && snapshot.phase === "ready",
    isLoadingMore: snapshot.phase === "loading-next",
  });
}

export function buildCoachClientsView(input: {
  readonly tab: CoachClientTab;
  readonly query: string;
  readonly active: CoachActiveRelationshipsSnapshot;
  readonly pending: CoachPendingInvitationsSnapshot;
  readonly portfolio?: CoachCommercialPortfolio | null;
  readonly students?: Readonly<Record<string, CoachCommercialItem>>;
}): CoachClientsViewModel {
  return Object.freeze({
    selectedTab: input.tab,
    query: input.query,
    counts: Object.freeze({
      active: countMetric(input.active.totalActive),
      pending: countMetric(input.pending.totalPending),
      inactive: countMetric(null),
    }),
    content: listContent(input.tab, input.active, input.pending,
      input.portfolio ?? null, input.students ?? {}),
  });
}

export function buildCoachFeeSheetView(input: {
  readonly preferences: CoachPreferencesControllerState;
  readonly canSave: boolean;
  readonly activeCount: number | null;
  readonly pendingCount: number | null;
}): CoachFeeSheetView {
  const parsed = input.preferences.feeDraft === null
    ? null
    : parseCoachMonthlyFeeInput(input.preferences.feeDraft);
  const commercial = calculateCoachCommercialMoney({
    feeClp: parsed,
    activeCount: input.activeCount,
    pendingInvitationCount: input.pendingCount,
    declinedCount: null,
    confirmedPaymentsClp: null,
  });
  const selectedPreset = ["25000", "35000", "50000"].includes(input.preferences.feeDraft ?? "")
    ? input.preferences.feeDraft as CoachFeePreset
    : null;
  const issue = input.preferences.issue;
  return Object.freeze({
    isOpen: input.preferences.feeDraft !== null,
    isBusy: input.preferences.pending !== null,
    feeRaw: input.preferences.feeDraft,
    selectedPreset,
    canSave: input.canSave,
    isInvalid: input.preferences.feeDraft !== null
      && input.preferences.feeDraft.trim() !== ""
      && parsed === null,
    preview: Object.freeze([
      Object.freeze({ label: "Alumnos activos", amount: moneyMetric(commercial.activeEstimateClp) }),
      Object.freeze({ label: "En riesgo", amount: moneyMetric(null) }),
      Object.freeze({ label: "Activos + invitaciones pendientes", amount: moneyMetric(commercial.totalPotentialClp) }),
    ]) as readonly [CoachFeePreviewRowView, CoachFeePreviewRowView, CoachFeePreviewRowView],
    message: issue === null ? null : Object.freeze({
      tone: "error" as const,
      label: issue === "version_conflict"
        ? "La tarifa cambió en otra sesión. Vuelve a cargar antes de guardar."
        : "No pudimos completar la operación.",
    }),
  });
}
