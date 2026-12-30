import { fireEvent, screen, within } from "@testing-library/react";
import { DirectionLeads } from "@/shared/ui/direction-leads";
import { ServicesSection } from "@/widgets/services/ui/services-section";
import { render } from "./lead-test-utils";

beforeEach(() => {
  window.history.replaceState(null, "", "/?modal=about&utm_source=event");
});

it("shows all four capabilities and both actions without a profile dialog", () => {
  const request = jest.fn();
  const tariffs = jest.fn();
  render(
    <DirectionLeads onRequest={request} onTariffs={tariffs}>
      <h1>Наши направления</h1>
    </DirectionLeads>
  );
  expect(screen.getAllByRole("article")).toHaveLength(4);
  for (const card of screen.getAllByRole("article")) {
    expect(within(card).getByRole("heading")).toBeVisible();
    expect(card).toHaveTextContent("Направление ведёт");
    expect(within(card).queryByRole("button")).toBeNull();
  }
  const discuss = screen.getByRole("button", { name: "Обсудить проект" });
  const prices = screen.getByRole("button", { name: /^Тарифы\s+и\s+услуги$/ });
  expect(discuss).toHaveAttribute("data-variant", "outline");
  expect(prices).toHaveAttribute("data-variant", "outline");
  fireEvent.click(discuss);
  fireEvent.click(prices);
  expect(request).toHaveBeenCalledTimes(1);
  expect(tariffs).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("keeps all tariffs and HUB features visible, and expands only one-off services", () => {
  render(<ServicesSection />);
  const plans = within(document.getElementById("services-tariffs")!).getAllByRole("article");
  expect(plans).toHaveLength(3);
  for (const plan of plans) {
    expect(within(plan).getByText("Тариф")).toBeVisible();
    expect(within(plan).getAllByRole("listitem")).toHaveLength(5);
  }
  expect(plans[0]).not.toHaveTextContent(/ХАБ|70 000/);
  const toggle = screen.getByRole("button", { name: "Разовые услуги", expanded: false });
  expect(toggle).toHaveTextContent(/Показать\s*все 5/);
  expect(toggle).toHaveAttribute("aria-controls", "extras-list");
  expect(document.getElementById("extras-list")).toHaveAttribute("inert");
  expect(document.getElementById("extras-list")).not.toBeVisible();
  expect(screen.getByText(/Цены с НДС 22%/)).toBeVisible();
  const discuss = screen.getByRole("link", { name: "Обсудить проект" });
  expect(discuss.getAttribute("href")).not.toContain("service=");
  expect(screen.getAllByRole("link", { name: "Кейсы" })).toHaveLength(3);
  expect(screen.getAllByRole("link", { name: "Отзывы" })).toHaveLength(3);
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(toggle).toHaveTextContent("Свернуть");
  expect(document.getElementById("extras-list")).not.toHaveAttribute("inert");
  expect(screen.getByRole("link", { name: "Обсудить проект" })).toBe(discuss);
  fireEvent.click(toggle);
  expect(document.getElementById("extras-list")).not.toBeVisible();
});

it("opens the additional services for direct group links", () => {
  window.history.replaceState(null, "", "/?modal=services#services-extra");
  render(<ServicesSection />);
  expect(screen.getByRole("button", { name: "Разовые услуги", expanded: true })).toBeVisible();
  expect(document.getElementById("service-logo")).toBeVisible();
});

it.each([
  ["content", "services-hub", "product-seo"],
  ["it", "services-extra", "it-support"]
])(
  "highlights %s via a legacy direction without hiding the three monthly tariffs",
  (direction, group, service) => {
    window.history.replaceState(null, "", "/?modal=services&direction=" + direction);
    render(<ServicesSection />);
    const section = document.getElementById(group)!;
    expect(section).toBeVisible();
    const item = document.getElementById("service-" + service)!;
    expect(item).toBeVisible();
    expect(item).toHaveAttribute("data-selected", "true");
    expect(screen.getAllByRole("list")).toHaveLength(3);
    const details = item.querySelector("summary");
    if (details) fireEvent.click(details);
    expect(within(item).getByRole("link")).toHaveAttribute(
      "href",
      expect.stringContaining("service=" + service)
    );
  }
);
