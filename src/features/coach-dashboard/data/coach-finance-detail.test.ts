import assert from "node:assert/strict";
import test from "node:test";
import { parseCoachFinanceDetailPage } from "./coach-finance-detail";

const period = {
  id: "11111111-1111-4111-8111-111111111111", episodeId: "22222222-2222-4222-8222-222222222222",
  studentName: "Alumna de prueba", startsOn: "2026-12-01", endsBefore: "2027-01-01",
  amountClp: 45000, paidAt: null, linked: true,
};

test("financial details preserve exact totals and validated period identities", () => {
  const page = parseCoachFinanceDetailPage({ serverToday: "2026-12-01", totalCount: 2,
    totalAmount: 90000, nextOffset: 1, rows: [period] });
  assert.equal(page.rows[0].episodeId, period.episodeId);
  assert.equal(page.nextOffset, 1);
  assert.throws(() => parseCoachFinanceDetailPage({ ...page, rows: [{ ...period, episodeId: "foreign" }] }));
  assert.throws(() => parseCoachFinanceDetailPage({ ...page, totalAmount: -1 }));
  assert.throws(() => parseCoachFinanceDetailPage({ ...page, rows: [{ ...period, paidAt: "invalid" }] }));
});
