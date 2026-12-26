/** @jest-environment node */
jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("@/lib/logger", () => ({ __esModule: true, default: { error: jest.fn() } }));
jest.mock("@/shared/server/contact-notifier", () => ({ sendContactNotification: jest.fn() }));
jest.mock("@/shared/server/material-mailer", () => ({ sendAiMaterialEmail: jest.fn() }));
jest.mock("@/shared/server/pyrus-quote-lead", () => ({ createPyrusQuoteLead: jest.fn() }));
jest.mock("@/shared/server/lead-audit", () => ({ createLeadSubmissionId: () => "test-submission", logLeadAudit: jest.fn() }));

import { POST } from "@/app/api/contact/lead/route";
import { createPyrusQuoteLead } from "@/shared/server/pyrus-quote-lead";
import { sendContactNotification } from "@/shared/server/contact-notifier";
import { sendAiMaterialEmail } from "@/shared/server/material-mailer";

const crm = jest.mocked(createPyrusQuoteLead);
const notification = jest.mocked(sendContactNotification);
const materialEmail = jest.mocked(sendAiMaterialEmail);
const payload = { name: "ТЕСТ", phone: "+70000000000", email: "test@example.invalid", message: "Проверка", consent: "accepted" };
const request = (extra: Record<string, unknown> = {}) => new Request("https://stage.example.invalid/api/contact/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, ...extra }) });
beforeEach(() => {
  crm.mockResolvedValue({ ok: true, taskId: 123 });
  materialEmail.mockResolvedValue({ ok: true });
});

it.each([
  [{}, "contact"],
  [{ requestType: "quote" }, "quote"],
  [{ requestType: "service", serviceName: "Прочее" }, "service"],
  [{ material: "ai_marketplaces" }, "material"]
])("sends the form to CRM with its contacts and purpose: %j", async (extra, kind) => {
  const response = await POST(request(extra));
  expect(response.status).toBe(200);
  expect(crm).toHaveBeenCalledWith(expect.objectContaining({ kind, name: payload.name, phone: payload.phone, email: payload.email, message: payload.message }));
  const body = await response.json();
  expect(body.pyrus.taskId).toBe(123);
  expect(body).not.toHaveProperty("telegram");
  expect(notification).not.toHaveBeenCalled();
});

it("does not report success when CRM delivery fails", async () => {
  crm.mockResolvedValue({ ok: false, reason: "CRM unavailable" });
  const response = await POST(request());
  expect(response.status).toBe(502);
  expect((await response.json()).ok).toBe(false);
});

it("does not create a task without consent", async () => {
  expect((await POST(request({ consent: "rejected" }))).status).toBe(400);
  expect(crm).not.toHaveBeenCalled();
  expect(notification).not.toHaveBeenCalled();
});

it.each([
  ["marketplaces", "Маркетплейсы"],
  ["performance", "Перформанс-маркетинг"],
  ["smm", "Соцсети и продвижение"]
])("uses the canonical name for selected tariff %s", async (tariffId, tariffName) => {
  expect((await POST(request({ requestType: "quote", tariffId, serviceName: "Подменённое название" }))).status).toBe(200);
  expect(crm).toHaveBeenCalledWith(expect.objectContaining({ tariffName, serviceName: tariffName, message: payload.message }));
});

it("rejects unknown tariff IDs before creating a CRM task", async () => {
  expect((await POST(request({ tariffId: "unknown" }))).status).toBe(400);
  expect(crm).not.toHaveBeenCalled();
});
