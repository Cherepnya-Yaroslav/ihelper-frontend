import {
  act,
  fireEvent,
  screen,
  within
} from "@testing-library/react";
import { render } from "./lead-test-utils";
import { useLeadRequest } from "@/shared/ui/lead-request-provider";
import { sendLead } from "@/shared/lib/submit-lead";
import { ServicesSection } from "@/widgets/services/ui/services-section";

jest.mock(
  "@/shared/lib/submit-lead",
  () => ({ sendLead: jest.fn() })
);
function Triggers() {
  const { openLead } = useLeadRequest();
  return (
    <>
      <button
        onClick={() => openLead()}
      >
        Общая заявка
      </button>
      <button
        onClick={() =>
          openLead({ serviceId: "smm" })
        }
      >
        Другой тариф
      </button>
    </>
  );
}
beforeEach(() => {
  window.history.replaceState(
    null,
    "",
    "/?request=1"
  );
  (
    sendLead as jest.Mock
  ).mockResolvedValue({});
});
function fillContacts() {
  fireEvent.change(
    screen.getByLabelText("Имя"),
    { target: { value: "Анна" } }
  );
  fireEvent.change(
    screen.getByLabelText("Телефон"),
    { target: { value: "89009009090" } }
  );
  fireEvent.change(
    screen.getByLabelText(
      "Электронная почта"
    ),
    {
      target: {
        value: "client@example.com"
      }
    }
  );
}
function form() {
  return screen
    .getByRole("button", {
      name: "Оставить заявку →"
    })
    .closest("form")!;
}
it("sends contacts and an optional comment without requesting or including company details", async () => {
  render(<Triggers />);
  const fields = form().querySelectorAll("input, textarea");
  expect(Array.from(fields, (el) => el.getAttribute("name"))).toEqual([
    "name", "phone", "email", "comment", "consent"
  ]);
  expect(form()).not.toHaveTextContent(/ИНН|Компания|дата старта/i);
  for (const label of ["Имя", "Телефон", "Электронная почта"]) {
    expect(screen.getByLabelText(label)).toBeRequired();
  }
  expect(screen.getByLabelText("Комментарий")).not.toBeRequired();
  expect(screen.getByLabelText("Комментарий")).toHaveAccessibleDescription(/необязательно/);
  fillContacts();
  fireEvent.change(screen.getByLabelText("Комментарий"), { target: { value: "Нужна консультация" } });
  fireEvent.click(screen.getByRole("checkbox"));
  await act(async () => fireEvent.submit(form()));
  expect(sendLead).toHaveBeenCalledTimes(1);
  expect(sendLead).toHaveBeenCalledWith(expect.objectContaining({
    name: "Анна",
    phone: "+79009009090",
    email: "client@example.com",
    message: expect.stringContaining("Комментарий: Нужна консультация")
  }));
  expect((sendLead as jest.Mock).mock.calls[0][0].message).not.toMatch(/ИНН|Компания|дата старта/i);
});

it("reports an incomplete email beside the field and keeps focus inside the form", () => {
  render(<Triggers />);
  fillContacts();
  const email = screen.getByLabelText("Электронная почта");
  fireEvent.change(email, { target: { value: "client@example" } });
  fireEvent.submit(form());
  expect(email).toHaveFocus();
  expect(email).toHaveAttribute("aria-invalid", "true");
  expect(email).toHaveAccessibleDescription(/Укажите почту/);
  expect(sendLead).not.toHaveBeenCalled();
});

it("blocks invalid phone and missing consent, accepts a request without a comment", async () => {
  render(<Triggers />);
  fillContacts();
  fireEvent.change(
    screen.getByLabelText("Телефон"),
    { target: { value: "123" } }
  );
  await act(async () =>
    fireEvent.submit(form())
  );
  expect(
    screen.getByRole("alert")
  ).toHaveTextContent(
    "Введите телефон"
  );
  fireEvent.change(
    screen.getByLabelText("Телефон"),
    { target: { value: "89009009090" } }
  );
  await act(async () =>
    fireEvent.submit(form())
  );
  expect(
    sendLead
  ).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("checkbox")
  );
  await act(async () => fireEvent.submit(form()));
  expect(sendLead).toHaveBeenCalledTimes(1);
  expect((sendLead as jest.Mock).mock.calls[0][0].message).not.toMatch(/Комментарий|не указан/);
});
it("retains the complete draft after a delivery error and prevents duplicate in-flight submissions", async () => {
  render(<Triggers />);
  fillContacts();
  fireEvent.click(
    screen.getByRole("checkbox")
  );
  fireEvent.change(
    screen.getByLabelText(
      "Комментарий"
    ),
    {
      target: { value: "Текст клиента" }
    }
  );
  let reject!: (error: Error) => void;
  (
    sendLead as jest.Mock
  ).mockImplementationOnce(
    () =>
      new Promise(
        (_, rejectPromise) => {
          reject = rejectPromise;
        }
      )
  );
  const element = form();
  fireEvent.submit(element);
  fireEvent.submit(element);
  expect(
    sendLead
  ).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("button", {
      name: "Отправляем…"
    })
  ).toBeDisabled();
  await act(async () =>
    reject(
      new Error("Временная ошибка")
    )
  );
  expect(
    screen.getByRole("alert")
  ).toHaveTextContent(
    "Временная ошибка"
  );
  expect(screen.getByLabelText("Имя")).toHaveValue("Анна");
  expect(screen.getByLabelText("Электронная почта")).toHaveValue("client@example.com");
  expect(screen.getByLabelText("Комментарий")).toHaveValue("Текст клиента");
  await act(async () =>
    fireEvent.submit(element)
  );
  expect(
    sendLead
  ).toHaveBeenCalledTimes(2);
  expect(
    screen.getByRole("status")
  ).toHaveTextContent("Заявка принята");
  expect(screen.getByRole("status")).toHaveFocus();
  expect(
    screen.getByRole("button", {
      name: "Заявка отправлена"
    })
  ).toBeDisabled();
});
it("keeps drafts in memory, closes a direct link without navigating away, and clears only a successfully sent draft", async () => {
  render(<Triggers />);
  fillContacts();
  fireEvent.change(
    screen.getByLabelText(
      "Комментарий"
    ),
    {
      target: {
        value: "Черновик клиента"
      }
    }
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Закрыть: Оставить заявку"
    })
  );
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(window.location.pathname).toBe(
    "/"
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Общая заявка"
    })
  );
  expect(
    screen.getByLabelText("Имя")
  ).toHaveValue("Анна");
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue("Черновик клиента");
  expect(
    window.location.href
  ).not.toContain("Анна");
  expect(
    JSON.stringify(window.history.state)
  ).not.toContain("client@example.com");
  fireEvent.click(
    screen.getByRole("checkbox")
  );
  await act(async () =>
    fireEvent.submit(form())
  );
  // A new request starts afresh after successful delivery.
  fireEvent.click(
    screen.getByRole("button", {
      name: "Другой тариф",
      hidden: true
    })
  );
  expect(
    screen.getByLabelText("Имя")
  ).toHaveValue("");
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue(
    "Услуга: Соцсети и продвижение"
  );
});
it("does not truncate a client's full-length comment when adding tariff context", () => {
  render(<Triggers />);
  const text = "я".repeat(500);
  fireEvent.change(
    screen.getByLabelText(
      "Комментарий"
    ),
    { target: { value: text } }
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Другой тариф",
      hidden: true
    })
  );
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue(text);
});
it("highlights the requested extra service for a legacy anchor", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=services#service-logo"
  );
  render(<ServicesSection />);
  expect(
    document.getElementById(
      "services-extra"
    )
  ).toBeVisible();
  expect(document.getElementById("service-logo")).toHaveAttribute("data-selected", "true");
  expect(
    within(
      document.getElementById(
        "service-logo"
      )!
    ).getByText("Разработка логотипа")
  ).toBeVisible();
});

it("resolves an old service slug to the canonical tariff ID for CRM", async () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=services&service=mp-management#services-contacts"
  );
  render(<Triggers />);
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue("Услуга: Маркетплейсы");
  fillContacts();
  fireEvent.click(
    screen.getByRole("checkbox")
  );
  await act(async () =>
    fireEvent.submit(form())
  );
  expect(sendLead).toHaveBeenCalledWith(
    expect.objectContaining({
      tariffId: "marketplaces",
      serviceName: "Маркетплейсы"
    })
  );
});

it("restores the request and its in-memory draft on Back/Forward from a standalone page", () => {
  window.history.replaceState(
    null,
    "",
    "/blog?utm_source=qa"
  );
  render(<Triggers />);
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Другой тариф"
    })
  );
  const requestState =
    window.history.state;
  expect(window.location.pathname).toBe(
    "/blog"
  );
  expect(window.location.search).toBe(
    "?utm_source=qa"
  );
  fireEvent.change(
    screen.getByLabelText("Имя"),
    { target: { value: "Черновик" } }
  );
  act(() => {
    window.history.replaceState(
      null,
      "",
      "/blog?utm_source=qa"
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(
    document.body.style.overflow
  ).not.toBe("hidden");
  act(() => {
    window.history.replaceState(
      requestState,
      "",
      "/blog?utm_source=qa"
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    screen.getByRole("dialog", {
      name: "Оставить заявку"
    })
  ).toBeInTheDocument();
  expect(
    screen.getByLabelText("Имя")
  ).toHaveValue("Черновик");
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue(
    "Услуга: Соцсети и продвижение"
  );
});

it("reopens the same request context after a reload without persisting contact fields", () => {
  window.history.replaceState(
    null,
    "",
    "/documents"
  );
  const first = render(<Triggers />);
  fireEvent.click(
    screen.getByRole("button", {
      name: "Другой тариф"
    })
  );
  fireEvent.change(
    screen.getByLabelText("Имя"),
    {
      target: { value: "Не сохранять" }
    }
  );
  const requestState =
    window.history.state;
  first.unmount();
  // Mounting a fresh provider models a hard reload with the browser's history entry.
  window.history.replaceState(
    requestState,
    "",
    "/documents"
  );
  render(<Triggers />);
  expect(
    screen.getByRole("dialog", {
      name: "Оставить заявку"
    })
  ).toBeInTheDocument();
  expect(
    screen.getByLabelText("Имя")
  ).toHaveValue("");
  expect(
    screen.getByLabelText("Комментарий")
  ).toHaveValue(
    "Услуга: Соцсети и продвижение"
  );
  expect(window.location.pathname).toBe(
    "/documents"
  );
});
