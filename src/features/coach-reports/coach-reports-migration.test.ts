import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

export const POST_PERF_06_MIGRATION_OWNERSHIP = {
  "20261017122521_coach_reports_inbox_v1.sql": "5b32fa547ad9fcf5cfd21ef0ea83664762a0b917d446f4260ac6ad8548975d47",
} as const;

const filename = "20261017122521_coach_reports_inbox_v1.sql";
const sql = readFileSync(`supabase/migrations/${filename}`, "utf8");

assert.equal(createHash("sha256").update(sql).digest("hex"), POST_PERF_06_MIGRATION_OWNERSHIP[filename]);

test("la bandeja Coach conserva ownership activo y usa los reportes privados existentes", () => {
  assert.match(sql, /create or replace function public\.list_own_coach_progress_reports/);
  assert.match(sql, /episode\.coach_user_id = v_coach/);
  assert.match(sql, /episode\.ended_at is null/);
  assert.match(sql, /not private\.can_coach_read_medical_document_asset/);
  assert.match(sql, /create or replace function public\.review_own_coach_progress_report/);
  assert.match(sql, /insert into private\.progress_report_reviews/);
  assert.match(sql, /update private\.progress_report_notifications/);
  assert.doesNotMatch(sql, /grant .* to anon/i);
});

test("compartir por primera vez un documento médico crea una sola entrega reutilizando el reporte", () => {
  assert.match(sql, /v_changed boolean := false/);
  assert.match(sql, /if p_shared and v_changed then/);
  assert.match(sql, /public\.create_own_progress_report\(\s*'medical_document'/);
  assert.match(sql, /create or replace function private\.materialize_progress_report_delivery/);
  assert.doesNotMatch(sql, /service_role|storage\.objects.*update|delete from private\.progress_reports/i);
});

test("las entregas de correo siguen siendo privadas e idempotentes", () => {
  assert.match(sql, /create or replace function public\.claim_progress_report_email_deliveries/);
  assert.match(sql, /delivery\.attempt_count < 5/);
  assert.match(sql, /for update of delivery skip locked/);
  assert.match(sql, /claimed\.idempotency_key/);
  assert.match(sql, /grant execute on function public\.list_own_coach_progress_reports\(integer\) to authenticated/);
});

test("rediseño de reportes separa lectura y revisión sin relajar permisos", () => {
  const update = readFileSync("supabase/migrations/20261128121403_20261128143000_coach_reports_review_and_compare_v1.sql", "utf8");
  assert.match(update, /create or replace function public\.get_own_coach_progress_report/);
  assert.match(update, /create or replace function public\.set_own_coach_progress_report_reviewed/);
  assert.match(update, /create or replace function public\.get_previous_own_coach_photo_report/);
  assert.match(update, /create or replace function public\.page_own_coach_progress_reports/);
  assert.match(update, /episode\.ended_at is null/g);
  assert.match(update, /not private\.can_coach_read_medical_document_asset/);
  assert.match(update, /private\.can_coach_read_shared_photo/);
  assert.match(update, /revoke all on function public\.get_own_coach_progress_report/);
  assert.doesNotMatch(update, /grant execute .* to anon|service_role/i);
});

test("anamnesis completada entra en reportes solo para el Coach vinculado y se revisa explícitamente", () => {
  const update = readFileSync("supabase/migrations/20261130180000_coach_evaluation_reports_inbox_v1.sql", "utf8");
  assert.match(update, /response\.state = 'completed'/g);
  assert.match(update, /episode\.ended_at is null/g);
  assert.match(update, /episode\.coach_user_id = v_coach/g);
  assert.match(update, /create table private\.evaluation_report_reviews/);
  assert.match(update, /create function public\.set_own_coach_inbox_report_reviewed/);
  assert.match(update, /from public, anon, authenticated/);
  assert.doesNotMatch(update, /grant execute .* to anon|service_role/i);
});
