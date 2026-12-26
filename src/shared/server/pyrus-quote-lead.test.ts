jest.mock("server-only", () => ({}), {
  virtual: true
});
jest.mock("@/lib/logger", () => ({
  __esModule: true,
  default: {
    warn: jest.fn(),
    error: jest.fn()
  }
}));

import { createPyrusQuoteLead } from "./pyrus-quote-lead";

const originalEnv = process.env;
const originalFetch = global.fetch;
const fetchMock = jest.fn();
beforeEach(() => {
  process.env = {
    ...originalEnv,
    PYRUS_FORM_ID: "1",
    PYRUS_ACCESS_TOKEN:
      "test-only-token",
    PYRUS_API_URL:
      "https://pyrus.invalid/v4",
    PYRUS_RESPONSIBLE_ID: "",
    PYRUS_FALLBACK_RESPONSIBLE_IDS: "",
    PYRUS_BOT_ID: "",
    PYRUS_BOT_SECRET: ""
  };
  global.fetch = fetchMock;
  fetchMock.mockImplementation(
    async (url: string) => ({
      ok: true,
      text: async () =>
        JSON.stringify(
          url.endsWith("/tasks")
            ? { task: { id: 123 } }
            : url.includes("/forms/")
              ? { fields: [
                  { id: 4, info: { code: "source", options: [{ choice_id: 3, choice_value: "Сайт" }] } },
                  { id: 14, info: { code: "Status", options: [{ choice_id: 2, choice_value: "Заявки" }] } }
                ] }
              : {}
        )
    })
  );
});
afterEach(() => {
  process.env = originalEnv;
  global.fetch = originalFetch;
});

it.each(["new", "existing"] as const)(
  "includes all case request details in the comment for a %s shop",
  async (shopType) => {
    const result =
      await createPyrusQuoteLead({
        name: "Клиент",
        phone: "+79009009090",
        email: "client@example.com",
        shopType,
        serviceName:
          "Ведение магазина на маркетплейсе",
        message:
          "Заявка из раздела Кейсы. Услуга: Ведение магазина на маркетплейсе. Площадка: Wildberries. Кейс: animal-wildberries"
      });
    expect(result).toEqual({
      ok: true,
      taskId: 123
    });
    expect(
      fetchMock
    ).toHaveBeenCalledTimes(3);
    const [url, request] =
      fetchMock.mock.calls[2];
    expect(url).toBe(
      "https://pyrus.invalid/v4/tasks/123/comments"
    );
    const { text } = JSON.parse(
      request.body
    );
    expect(text).toContain(
      "Имя / компания: Клиент"
    );
    expect(text).toContain(
      "Телефон: +79009009090"
    );
    expect(text).toContain(
      "Email: client@example.com"
    );
    expect(text).toContain(
      `Тип магазина: ${shopType === "new" ? "Новый магазин" : "Действующий магазин"}`
    );
    expect(text).toContain(
      "Площадка: Wildberries. Кейс: animal-wildberries"
    );
  }
);

it("includes quote contacts, company, service prices and requisites in the comment without requiring a shop type", async () => {
  const message =
    "Запрос КП. Услуги: SMM — 150 000 ₽ за 1 сообщество\nИНН: 1234567890\nДата старта: 2026-12-10\nКомментарий / количество: Одно сообщество\nСогласие с обработкой персональных данных и авансовым порядком расчётов получено.";
  expect(
    await createPyrusQuoteLead({
      name: "ООО Пример",
      phone: "+79009009090",
      email: "client@example.com",
      message
    })
  ).toEqual({ ok: true, taskId: 123 });
  const { text } = JSON.parse(
    fetchMock.mock.calls[2][1].body
  );
  expect(text).toContain(
    "Имя / компания: ООО Пример"
  );
  expect(text).toContain(
    "Телефон: +79009009090"
  );
  expect(text).toContain(
    "Email: client@example.com"
  );
  expect(text).toContain(message);
  expect(text).not.toContain(
    "Тип магазина:"
  );
  const task = JSON.parse(
    fetchMock.mock.calls[1][1].body
  );
  expect(task.form_id).toBe(1);
  expect(task.fields).toHaveLength(4);
  expect(task.fields).toContainEqual({ code: "source", value: { choice_ids: [3] } });
  expect(task.fields).toContainEqual({ id: 65, value: expect.stringContaining("Запрос КП с сайта") });
  expect(task.fields).toContainEqual({ code: "Status", value: { choice_ids: [2] } });
  expect(task.fields.find((field: { code?: string }) => field.code === "contacts").value[0].cells).toContainEqual({ code: "ContactEmail", value: "client@example.com" });
});

it.each(["contact", "material"] as const)("labels %s requests without turning them into quote requests", async (kind) => {
  await createPyrusQuoteLead({ kind, name: "ТЕСТ", phone: "+70000000000", email: "test@example.invalid", message: "Проверка" });
  const task = JSON.parse(fetchMock.mock.calls[1][1].body);
  const title = task.fields.find((field: { id?: number }) => field.id === 65).value;
  expect(title).toContain(kind === "contact" ? "Заявка с сайта" : "Запрос материала по ИИ");
  expect(title).not.toContain("Запрос КП");
});

it("does not create a task with silently missing source when the configured option is absent", async () => {
  process.env.PYRUS_SITE_SOURCE_NAME = "Несуществующий источник";
  expect(await createPyrusQuoteLead({ phone: "+70000000000", email: "test@example.invalid" }))
    .toEqual({ ok: false, reason: "Pyrus CRM task creation failed" });
  expect(fetchMock.mock.calls.some(([url]) => url.endsWith("/tasks"))).toBe(false);
});

it("puts the selected tariff on the first comment line and keeps the client message", async () => {
  expect(await createPyrusQuoteLead({
    kind: "quote", name: "Клиент", phone: "+79009009090", email: "client@example.invalid",
    serviceName: "Маркетплейсы", tariffName: "Маркетплейсы", message: "Нужны две площадки"
  })).toEqual({ ok: true, taskId: 123 });
  const { text } = JSON.parse(fetchMock.mock.calls[2][1].body);
  expect(text.split("\n")[0]).toBe("Выбранный тариф: Маркетплейсы");
  expect(text).toContain("Комментарий: Нужны две площадки");
});
