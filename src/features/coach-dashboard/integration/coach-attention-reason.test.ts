import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { coachAttentionReason } from "./coach-commercial-dashboard-presentation";

test("the inactivity alert shows exact calendar days, including across a month boundary", () => {
  assert.equal(coachAttentionReason(["Sin entrenar desde hace 3 días o más"], "2026-11-28", "2026-12-01"),
    "Sin entrenar desde hace 3 días");
  assert.equal(coachAttentionReason(["Pago vencido", "Sin entrenar desde hace 3 días o más"],
    "2026-11-25", "2026-12-01"), "Pago vencido · Sin entrenar desde hace 6 días");
  assert.equal(coachAttentionReason(["Aún no registra entrenamientos"], null, "2026-12-01"),
    "Aún no registra entrenamientos");
});

test("after a completed workout, the server no longer includes the inactivity alert", () => {
  const sql = readFileSync("supabase/migrations/20261128110000_coach_student_attention_v1.sql", "utf8");
  assert.match(sql, /max\(s\.trained_date\)[\s\S]*?s\.status = 'completed' and s\.deleted_at is null/);
  assert.match(sql, /last_training_on <= v_today - 3/);
  assert.match(sql, /from facts where pg_catalog\.array_length\(reasons, 1\) > 0/);
});
