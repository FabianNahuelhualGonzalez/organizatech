import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const ROOT_PATH = "src/components/organizatech-app.tsx";
const PORTAL_PATH = "src/features/coach-portal/components/coach-portal.tsx";
const BOUNDARY_PATH = "src/features/coach-portal/components/coach-workspace-boundary.tsx";
const CONTROLLER_PATH = "src/features/coach-portal/hooks/use-coach-workspace-controller.ts";

test("el composition root sólo entrega identidad al boundary del portal Coach", () => {
  const root = readFileSync(ROOT_PATH, "utf8");
  assert.match(root, /import \{ CoachPortalBoundary \} from "@\/features\/coach-portal\/components\/coach-portal";/);
  assert.match(root, /coachDataIdentityGeneration=\{coachDataIdentityGeneration\}/);
  assert.doesNotMatch(root, /features\/coach-(?:clients|dashboard)/);
  assert.doesNotMatch(root, /createCoach(?:ActiveRelationships|PendingInvitations|Invitation|ClientDisconnection|Preferences)Runtime/);
});

test("el portal monta la composición productiva y la feature conserva sus runtimes", () => {
  const portal = readFileSync(PORTAL_PATH, "utf8");
  const boundary = readFileSync(BOUNDARY_PATH, "utf8");
  const controller = readFileSync(CONTROLLER_PATH, "utf8");

  assert.match(portal, /<CoachWorkspaceBoundary/);
  assert.match(boundary, /<CoachDashboardView/);
  assert.match(boundary, /<CoachClientsView/);
  assert.match(boundary, /<CoachReportsView/);
  assert.match(boundary, /<header className=\{styles\.alertsHeader\}>\s*<AppBackButton onBack=\{controller\.actions\.openDashboard\} \/>\s*<h2>Alumnos en alerta<\/h2>\s*<\/header>/);
  const alertsCss = readFileSync("src/features/coach-portal/components/coach-workspace-boundary.module.css", "utf8");
  const clientsCss = readFileSync("src/features/coach-clients/components/coach-clients-header.module.css", "utf8");
  for (const rule of ["display: flex", "align-items: center", "gap: 6px"]) {
    assert.ok(alertsCss.includes(rule) && clientsCss.includes(rule));
  }
  assert.match(alertsCss, /\.alertsHeader h2 \{[^}]*font-size: 15px; font-weight: 700;/);
  assert.doesNotMatch(boundary, /← Volver al panel/);
  assert.match(controller, /useCoachReports/);
  assert.match(controller, /openReports/);
  for (const runtime of [
    "createCoachActiveRelationshipsRuntime",
    "createCoachPendingInvitationsRuntime",
    "createCoachInvitationCreationRuntime",
    "createCoachInvitationDeliveryRuntime",
    "createCoachInvitationActionsRuntime",
    "createCoachClientDisconnectionRuntime",
    "createCoachChatInterestRuntime",
  ]) assert.match(controller, new RegExp(runtime));
  assert.match(controller, /creationController\?\.reconcile\(\)/);
  assert.match(controller, /creationController\?\.retry\(\)/);
  assert.match(controller, /setCreationEpoch\(\(value\) => value \+ 1\)/);
  assert.match(controller, /deliveryRuntime\?\.recoverInvitation\(invitationId\)/);
  assert.match(controller, /detailDeliveryPendingRef\.current !== null/);
  assert.match(controller, /detailDeliveryPendingRef\.current = selectedInvitationId/);
  assert.match(controller, /\.loadNext\(\)/);
  assert.doesNotMatch(controller, /training_sessions|exercise_entries/);
});

test("la creación distingue entrega pendiente y dirige al flujo aprobado sin código en URL", () => {
  const controller = readFileSync(CONTROLLER_PATH, "utf8");
  assert.match(controller, /La entrega por correo está pendiente; el código sigue vigente/);
  assert.match(controller, /Perfil > Coaching e ingresa este código/);
  assert.match(controller, /navigator\.share/);
  assert.doesNotMatch(controller, /wa\.me|coachCode=|URLSearchParams/);
});

test("Gestionar tarifas abre alumnos activos y no conecta el editor global legado", () => {
  const boundary = readFileSync(BOUNDARY_PATH, "utf8");
  const controller = readFileSync(CONTROLLER_PATH, "utf8");
  assert.match(boundary, /onManageRates: controller\.available \? \(\) => controller\.actions\.openClients\("active"\)/);
  assert.doesNotMatch(boundary, /CoachFeeSheet|saveFee|openFee/);
  assert.doesNotMatch(controller, /CoachFeeSheet|saveFee|openFee|monthlyFeeClp|createCoachPreferencesRuntime|read_own_coach_dashboard_preferences/);
  assert.match(controller, /chatInterest: createCoachChatInterestRuntime/);
  assert.match(controller, /item\.status === "needs_agreement"/);
  assert.match(controller, /setSelected\(\{ kind: "relationship", id: missing\.episodeId \}\)/);
});
