import assert from "node:assert/strict";
import test from "node:test";
import { createCoachCommercialRepository } from "./coach-commercial-repository";

const coachId = "20000000-0000-4000-8000-000000000001";
const overview = {
  serverToday: "2026-12-01", currentMonth: "2026-12", items: [], itemCursor: null,
  months: [{ month: "2026-12", estimatedClp: 0, confirmedPaymentsClp: 0,
    periodCount: 0, students: 0, joined: 0, left: 0 }], monthCursor: null,
  stats: { activeCount: 0, unlinkedCount: 0, alertCount: 0, pendingCount: 0,
    renewedCount: 0, declinedCount: 0, pendingAmount: 0, monthlyRiskCount: 0,
    monthlyRiskAmount: 0, maxStudents: 0, currentBreakdown: [], years: [] },
};

function repository(fetcher: typeof fetch) {
  return createCoachCommercialRepository({
    configuration: { url: "http://127.0.0.1:54321", publicKey: "sb_publishable_synthetic" },
    expectedIdentity: { userId: coachId, generation: 1 }, isCurrent: () => true,
    principal: { auth: {
      getSession: async () => ({ data: { session: { user: { id: coachId }, access_token: "synthetic-token" } }, error: null }),
      getUser: async () => ({ data: { user: { id: coachId } }, error: null }),
    } }, fetch: fetcher,
  });
}

const requestPath = (input: RequestInfo | URL) => new URL(
  typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
).pathname;

test("the new client reads the old RPC when the additive migration has not reached QA", async () => {
  const calls: string[] = [];
  const read = repository(async (input) => {
    const path = requestPath(input);
    calls.push(path);
    return path.endsWith("overview_v2")
      ? new Response(JSON.stringify({ code: "PGRST202", message: "function missing" }), {
        status: 404, headers: { "content-type": "application/json" },
      })
      : new Response(JSON.stringify(overview), { status: 200, headers: { "content-type": "application/json" } });
  });
  const result = await read.read();
  assert.deepEqual(calls, ["/rest/v1/rpc/read_own_coach_commercial_overview_v2",
    "/rest/v1/rpc/read_own_coach_commercial_overview"]);
  assert.equal(result.stats?.unpaidAmount, undefined);
  assert.equal(result.months[0].confirmedPaymentsClp, 0);
});

test("the new client uses the financial RPC after the migration is present", async () => {
  const calls: string[] = [];
  const read = repository(async (input) => {
    calls.push(requestPath(input));
    return new Response(JSON.stringify({ ...overview, stats: { ...overview.stats,
      unpaidAmount: 50000, unpaidCount: 1, upcomingRenewalAmount: 45000, upcomingRenewalCount: 1 } }), {
      status: 200, headers: { "content-type": "application/json" },
    });
  });
  const result = await read.read();
  assert.deepEqual(calls, ["/rest/v1/rpc/read_own_coach_commercial_overview_v2"]);
  assert.equal(result.stats?.unpaidAmount, 50000);
  assert.equal(result.stats?.upcomingRenewalAmount, 45000);
});

test("a denied financial read does not fall back to another RPC", async () => {
  const calls: string[] = [];
  const read = repository(async (input) => {
    calls.push(requestPath(input));
    return new Response(JSON.stringify({ code: "42501", message: "denied" }), {
      status: 403, headers: { "content-type": "application/json" },
    });
  });
  await assert.rejects(read.read(), { code: "forbidden" });
  assert.deepEqual(calls, ["/rest/v1/rpc/read_own_coach_commercial_overview_v2"]);
});
