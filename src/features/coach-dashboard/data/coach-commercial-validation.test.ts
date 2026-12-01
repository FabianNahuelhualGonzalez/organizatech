import assert from "node:assert/strict";
import test from "node:test";
import { COACH_COMMERCIAL_INITIAL_VERSION, CoachCommercialError,
  type CoachCommercialCommand, type CoachCommercialReceipt } from "./coach-commercial-contract";
import { isDefinitiveCoachCommercialRejection, matchesCoachCommercialOperation,
  snapshotCoachCommercialCommand } from "./coach-commercial-operation";
import { mapCoachCommercialCommand, mapCoachCommercialOverview, mapCoachCommercialPage, mapCoachCommercialPortfolio,
  mapCoachCommercialReceipt } from "./coach-commercial-validation";

const episodeId = "10000000-0000-4000-8000-000000000001";
const requestId = "10000000-0000-4000-8000-000000000002";
const periodId = "10000000-0000-4000-8000-000000000003";
const version = "10000000-0000-4000-8000-000000000004";
const recordedVersion = "10000000-0000-4000-8000-000000000005";
const base = { action: "start", episodeId, requestId, expectedVersion: COACH_COMMERCIAL_INITIAL_VERSION,
  amountClp: 45000, frequency: "monthly", startsOn: "2026-10-05", agreementEndsOn: null };

test("write allowlist accepts exact commercial fields and rejects ownership injection", () => {
  const mapped = mapCoachCommercialCommand(base);
  assert.deepEqual(Object.keys(mapped.args), ["p_action", "p_episode_id", "p_request_id", "p_expected_version",
    "p_period_id", "p_amount_clp", "p_frequency", "p_starts_on", "p_agreement_ends_on"]);
  assert.equal(mapped.args.p_amount_clp, 45000);
  for (const injection of [{ ...base, coach_user_id: episodeId }, { ...base, student_user_id: episodeId },
    { ...base, amountClp: 0 }, { ...base, frequency: "hourly" }, { ...base, startsOn: "2026-02-30" }]) {
    assert.throws(() => mapCoachCommercialCommand(injection));
  }
  assert.throws(() => mapCoachCommercialCommand(null));
});

test("bounded overview validates server totals independently of visible rows", () => {
  const overview = {
    serverToday: "2026-10-05", currentMonth: "2026-10", items: [], itemCursor: "2026-10-01T00:00:00.000000+00:00|" + episodeId,
    months: [{ month: "2026-10", estimatedClp: 45000, confirmedPaymentsClp: 20000,
      periodCount: 1, students: 8, joined: 2, left: 0 }], monthCursor: "2026-10",
    stats: { activeCount: 8, unlinkedCount: 3, alertCount: 4, pendingCount: 2,
      renewedCount: 5, declinedCount: 1, pendingAmount: 70000,
      monthlyRiskCount: 2, monthlyRiskAmount: 70000, maxStudents: 10,
      currentBreakdown: [{ frequency: "monthly", amountClp: 45000, students: 1,
        periods: 1, estimatedClp: 45000 }],
      years: [{ year: 2026, estimatedClp: 500000, confirmedPaymentsClp: 200000 }] },
  };
  const mapped = mapCoachCommercialOverview(overview);
  assert.equal(mapped.stats?.alertCount, 4);
  assert.equal(mapped.months[0].estimatedClp, 45000);
  const financial = mapCoachCommercialOverview({ ...overview, stats: { ...overview.stats,
    unpaidAmount: 45000, unpaidCount: 1, upcomingRenewalAmount: 70000, upcomingRenewalCount: 2 } });
  assert.equal(financial.stats?.unpaidAmount, 45000);
  assert.equal(financial.stats?.upcomingRenewalCount, 2);
  assert.throws(() => mapCoachCommercialOverview({ ...overview, stats: { ...overview.stats,
    unpaidAmount: -1, unpaidCount: 1, upcomingRenewalAmount: 70000, upcomingRenewalCount: 2 } }));
  assert.throws(() => mapCoachCommercialOverview({ ...overview, ownerId: episodeId }));
  assert.throws(() => mapCoachCommercialOverview({ ...overview,
    stats: { ...overview.stats, pendingAmount: -1 } }));
  assert.deepEqual(mapCoachCommercialPage({ rows: [], nextCursor: null }, "periods").rows, []);
  assert.throws(() => mapCoachCommercialPage({ rows: [], nextCursor: "bad" }, "student"));
});

test("receipt and portfolio reject forged episode, amount and unknown fields", () => {
  const receipt = { status: "recorded", action: "start", requestId, episodeId, periodId, version,
    recordedAt: "2026-10-05T12:00:00Z" };
  assert.equal(mapCoachCommercialReceipt(receipt, { action: "start", episodeId }).version, version);
  assert.throws(() => mapCoachCommercialReceipt(receipt, { episodeId: requestId }));
  assert.throws(() => mapCoachCommercialReceipt(receipt, { requestId: episodeId }));
  assert.throws(() => mapCoachCommercialReceipt({ ...receipt, ownerId: episodeId }));
  const portfolio = {
    serverToday: "2026-10-05", currentMonth: "2026-10", activeCount: 1, unlinkedCount: 0,
    items: [{ episodeId, studentName: "Synthetic", linkedAt: "2026-10-01T00:00:00Z", unlinkedAt: null,
      agreementStart: "2026-10-05"…2139 tokens truncated…g)) return bad();
  const episodeId = uuid(row.episodeId), requestId = uuid(row.requestId), version = uuid(row.version);
  if ((expected?.action && expected.action !== row.action) || (expected?.episodeId && expected.episodeId !== episodeId)
    || (expected?.requestId && expected.requestId !== requestId)
    || (row.action === "not_continuing") !== (row.periodId === null)) return bad();
  return Object.freeze({ status: "recorded", action: row.action as CoachCommercialReceipt["action"],
    requestId, episodeId, periodId: row.periodId === null ? null : uuid(row.periodId), version,
    recordedAt: timestamp(row.recordedAt) });
}

function mapPeriod(value: unknown): CoachCommercialPeriod {
  const row = record(value, ["id", "episodeId", "startsOn", "endsBefore", "amountClp", "frequency", "paidAt"]);
  const startsOn = date(row.startsOn), endsBefore = date(row.endsBefore);
  if (endsBefore <= startsOn) return bad();
  return Object.freeze({ id: uuid(row.id), episodeId: uuid(row.episodeId), startsOn, endsBefore,
    amountClp: amount(row.amountClp), frequency: frequency(row.frequency), paidAt: optionalTimestamp(row.paidAt) });
}
function mapItem(value: unknown): CoachCommercialItem {
  const hasCount = value !== null && typeof value === "object" && Object.hasOwn(value, "periodCount");
  const row = record(value, ["episodeId", "studentName", "linkedAt", "unlinkedAt", "agreementStart",
    "agreementEnd", "status", "version", "latestPeriod", ...(hasCount ? ["periodCount"] : [])]);
  if (typeof row.studentName !== "string" || !row.studentName.trim() || row.studentName.length > 201
    || !["needs_agreement", "active", "pending_renewal", "not_continuing"].includes(row.status as string)) return bad();
  const status = row.status as CoachCommercialItem["status"];
  const latestPeriod = row.latestPeriod === null ? null : mapPeriod(row.latestPeriod);
  const episodeId = uuid(row.episodeId);
  if ((status === "needs_agreement") !== (latestPeriod === null)
    || (status === "needs_agreement") !== (row.version === null)
    || (latestPeriod !== null && latestPeriod.episodeId !== episodeId)) return bad();
  return Object.freeze({ episodeId, studentName: row.studentName, linkedAt: timestamp(row.linkedAt),
    unlinkedAt: optionalTimestamp(row.unlinkedAt), agreementStart: optionalDate(row.agreementStart),
    agreementEnd: optionalDate(row.agreementEnd), status,
    version: row.version === null ? null : uuid(row.version), latestPeriod,
    ...(hasCount ? { periodCount: natural(row.periodCount) } : {}) });
}
function mapMonth(value: unknown): CoachCommercialMonth {
  const row = record(value, ["month", "estimatedClp", "confirmedPaymentsClp", "periodCount", "students", "joined", "left"]);
  if (typeof row.month !== "string" || !/^(?!0000)[0-9]{4}-(0[1-9]|1[0-2])$/.test(row.month)) return bad();
  return Object.freeze({ month: row.month, estimatedClp: natural(row.estimatedClp),
    confirmedPaymentsClp: natural(row.confirmedPaymentsClp), periodCount: natural(row.periodCount),
    students: natural(row.students), joined: natural(row.joined), left: natural(row.left) });
}
export function mapCoachCommercialPortfolio(value: unknown): CoachCommercialPortfolio {
  const row = record(value, ["serverToday", "currentMonth", "activeCount", "unlinkedCount", "items", "periods", "months"]);
  const serverToday = date(row.serverToday);
  if (row.currentMonth !== serverToday.slice(0, 7) || !Array.isArray(row.items)
    || !Array.isArray(row.periods) || !Array.isArray(row.months)) return bad();
  const items = row.items.map(mapItem), periods = row.periods.map(mapPeriod), months = row.months.map(mapMonth);
  const periodsById = new Map(periods.map((period) => [period.id, period]));
  const latestByEpisode = new Map<string, CoachCommercialPeriod>();
  for (const period of periods) {
    const prior = latestByEpisode.get(period.episodeId);
    if (!prior || period.startsOn > prior.startsOn) latestByEpisode.set(period.episodeId, period);
  }
  if (new Set(items.map((item) => item.episodeId)).size !== items.length
    || new Set(periods.map((period) => period.id)).size !== periods.length
    || new Set(months.map((month) => month.month)).size !== months.length
    || items.filter((item) => item.unlinkedAt === null).length !== row.activeCount
    || items.filter((item) => item.unlinkedAt !== null).length !== row.unlinkedCount
    || periods.some((period) => !items.some((item) => item.episodeId === period.episodeId))
    || items.some((item) => {
      const actual = latestByEpisode.get(item.episodeId) ?? null;
      const claimed = item.latestPeriod;
      return (actual === null) !== (claimed === null)
        || (claimed !== null && (periodsById.get(claimed.id)?.episodeId !== item.episodeId
          || actual?.id !== claimed.id || actual.amountClp !== claimed.amountClp
          || actual.frequency !== claimed.frequency || actual.startsOn !== claimed.startsOn
          || actual.endsBefore !== claimed.endsBefore || actual.paidAt !== claimed.paidAt));
    })) return bad();
  return Object.freeze({ serverToday, currentMonth: row.currentMonth,
    activeCount: natural(row.activeCount), unlinkedCount: natural(row.unlinkedCount),
    items: Object.freeze(items), periods: Object.freeze(periods), months: Object.freeze(months) });
}

const cursor = (value: unknown): string | null => value === null ? null
  : typeof value === "string" && value.length <= 100 ? value : bad();

export function mapCoachCommercialPage(value: unknown, kind: "items" | "student"): { rows: readonly CoachCommercialItem[]; nextCursor: string | null };
export function mapCoachCommercialPage(value: unknown, kind: "periods"): { rows: readonly CoachCommercialPeriod[]; nextCursor: string | null };
export function mapCoachCommercialPage(value: unknown, kind: "months"): { rows: readonly CoachCommercialMonth[]; nextCursor: string | null };
export function mapCoachCommercialPage(value: unknown, kind: "items" | "student" | "periods" | "months"):
  { rows: readonly (CoachCommercialItem | CoachCommercialPeriod | CoachCommercialMonth)[]; nextCursor: string | null };
export function mapCoachCommercialPage(value: unknown, kind: "items" | "student" | "periods" | "months"):
  { rows: readonly (CoachCommercialItem | CoachCommercialPeriod | CoachCommercialMonth)[]; nextCursor: string | null } {
  const row = record(value, ["rows", "nextCursor"]);
  if (!Array.isArray(row.rows) || row.rows.length > 50) return bad();
  const rows = kind === "periods" ? row.rows.map(mapPeriod)
    : kind === "months" ? row.rows.map(mapMonth) : row.rows.map(mapItem);
  const nextCursor = cursor(row.nextCursor);
  if (kind === "student" && (rows.length !== 1 || nextCursor !== null)) return bad();
  if (nextCursor !== null && rows.length === 0) return bad();
  return Object.freeze({ rows: Object.freeze(rows), nextCursor });
}

export function mapCoachCommercialOverview(value: unknown): CoachCommercialPortfolio {
  const row = record(value, ["serverToday", "currentMonth", "items", "itemCursor", "months", "monthCursor", "stats"]);
  const serverToday = date(row.serverToday);
  if (row.currentMonth !== serverToday.slice(0, 7) || !Array.isArray(row.items) || row.items.length > 30
    || !Array.isArray(row.months) || row.months.length > 12) return bad();
  const hasFinancialSummary = row.stats !== null && typeof row.stats === "object"
    && Object.hasOwn(row.stats, "unpaidAmount");
  const stats = record(row.stats, ["activeCount", "unlinkedCount", "alertCount", "pendingCount",
    "renewedCount", "declinedCount", "pendingAmount", "monthlyRiskCount", "monthlyRiskAmount",
    "maxStudents", "currentBreakdown", "years", ...(hasFinancialSummary
      ? ["unpaidAmount", "unpaidCount", "upcomingRenewalAmount", "upcomingRenewalCount"] : [])]);
  if (!Array.isArray(stats.currentBreakdown) || !Array.isArray(stats.years)) return bad();
  const breakdown = stats.currentBreakdown.map((entry) => {
    const part = record(entry, ["frequency", "amountClp", "students", "periods", "estimatedClp"]);
    return Object.freeze({ frequency: frequency(part.frequency), amountClp: amount(part.amountClp),
      students: natural(part.students), periods: natural(part.periods), estimatedClp: natural(part.estimatedClp) });
  });
  const years = stats.years.map((entry) => {
    const part = record(entry, ["year", "estimatedClp", "confirmedPaymentsClp"]);
    if (typeof part.year !== "number" || !Number.isInteger(part.year) || part.year < 1 || part.year > 9999) return bad();
    return Object.freeze({ year: part.year, estimatedClp: natural(part.estimatedClp),
      confirmedPaymentsClp: natural(part.confirmedPaymentsClp) });
  });
  return Object.freeze({ serverToday, currentMonth: row.currentMonth as string,
    activeCount: natural(stats.activeCount), unlinkedCount: natural(stats.unlinkedCount),
    items: Object.freeze(row.items.map(mapItem)), periods: Object.freeze([]),
    months: Object.freeze(row.months.map(mapMonth)),
    itemCursor: cursor(row.itemCursor), monthCursor: cursor(row.monthCursor),
    stats: Object.freeze({ alertCount: natural(stats.alertCount), pendingCount: natural(stats.pendingCount),
      renewedCount: natural(stats.renewedCount), declinedCount: natural(stats.declinedCount),
      pendingAmount: natural(stats.pendingAmount), monthlyRiskCount: natural(stats.monthlyRiskCount),
      monthlyRiskAmount: natural(stats.monthlyRiskAmount), maxStudents: natural(stats.maxStudents),
      ...(hasFinancialSummary ? { unpaidAmount: natural(stats.unpaidAmount), unpaidCount: natural(stats.unpaidCount),
        upcomingRenewalAmount: natural(stats.upcomingRenewalAmount),
        upcomingRenewalCount: natural(stats.upcomingRenewalCount) } : {}),
      currentBreakdown: Object.freeze(breakdown), years: Object.freeze(years) }),
  });
}
