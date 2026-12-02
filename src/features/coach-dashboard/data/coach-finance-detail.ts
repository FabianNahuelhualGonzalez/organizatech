export type CoachFinanceDetailKind = "unpaid" | "started" | "renewals";

export interface CoachFinanceDetailRow {
  readonly id: string;
  readonly episodeId: string;
  readonly studentName: string;
  readonly startsOn: string;
  readonly endsBefore: string;
  readonly amountClp: number;
  readonly paidAt: string | null;
  readonly linked: boolean;
}

export interface CoachFinanceDetailPage {
  readonly serverToday: string;
  readonly totalCount: number;
  readonly totalAmount: number;
  readonly nextOffset: number | null;
  readonly rows: readonly CoachFinanceDetailRow[];
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const uuid = (value: unknown): value is string => typeof value === "string"
  && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const date = (value: unknown): value is string => typeof value === "string" && /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(`${value}T12:00:00Z`));
const money = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value)
  && value >= 0 && value <= 1_000_000_000_000_000;

export function parseCoachFinanceDetailPage(value: unknown): CoachFinanceDetailPage {
  if (!object(value) || !date(value.serverToday) || !money(value.totalCount)
    || !money(value.totalAmount) || !Array.isArray(value.rows) || value.rows.length > 40
    || value.rows.length > value.totalCount
    || (value.nextOffset !== null && (!money(value.nextOffset)
      || value.nextOffset > 10040 || value.nextOffset < value.rows.length))) {
    throw new Error("coach_finance_detail_invalid_response");
  }
  for (const row of value.rows) {
    if (!object(row) || !uuid(row.id) || !uuid(row.episodeId)
      || typeof row.studentName !== "string" || !row.studentName.trim() || row.studentName.length > 201
      || !date(row.startsOn) || !date(row.endsBefore) || row.endsBefore <= row.startsOn
      || !money(row.amountClp) || typeof row.linked !== "boolean" || (row.paidAt !== null
        && (typeof row.paidAt !== "string" || !Number.isFinite(Date.parse(row.paidAt))))) {
      throw new Error("coach_finance_detail_invalid_response");
    }
  }
  return value as unknown as CoachFinanceDetailPage;
}
