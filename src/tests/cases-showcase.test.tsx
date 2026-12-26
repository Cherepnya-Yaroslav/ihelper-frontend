import { fireEvent, render, screen, within } from "@testing-library/react";
import { reviewForCase } from "@/widgets/reviews/config/catalog";
import { caseStudies } from "@/widgets/cases/config/catalog";
import { CasesCatalog } from "@/widgets/cases/ui/cases-catalog";

function renderCases(query = "") {
  window.history.replaceState(null, "", `/?modal=cases&utm_source=test${query}`);
  const callbacks = { onRequest: jest.fn(), onService: jest.fn(), onClose: jest.fn() };
  render(<CasesCatalog showcase {...callbacks} />);
  return callbacks;
}

it("shows the full catalogue with a single appropriate review action per project", () => {
  renderCases();
  expect(screen.getAllByRole("tab")).toHaveLength(5);
  expect(screen.getByRole("button", { name: "Все площадки" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Применить" })).toBeNull();
  const cards = screen.getAllByRole("article");
  expect(cards.slice(0, 3).map((el) => el.querySelector("h2")?.textContent?.trim())).toEqual(["Sundays", "BBK Store", "Аквафор"]);
  expect(cards.map((el) => el.id).sort()).toEqual(caseStudies.map(({id}) => "case-" + id).sort());
  for (const card of cards) {
    expect(card.querySelector("img,[data-product]")).not.toBeNull();
    const linked = reviewForCase(card.id.slice(5));
    const review = within(card).getByRole("link", { name: /^Отзыв/ });
    const url = new URL(review.getAttribute("href")!, window.location.href);
    expect(url.searchParams.get("modal")).toBe("reviews");
    expect(url.searchParams.get("review")).toBe(linked?.id ?? null);
    expect(url.searchParams.get("utm_source")).toBe("test");
    expect(url.searchParams.has("case")).toBe(false);
    expect(review.textContent?.trim()).toBe(linked ? "Отзыв" : "Отзывы");
  }
});

it("keeps case context and linked reviews when expanding details inline", () => {
  const { onRequest } = renderCases();
  const card = within(screen.getAllByRole("article")[0]);
  fireEvent.click(card.getByText("Что сделали"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(card.getByRole("link", { name: "Отзыв: Sundays" })).toHaveAttribute(
    "href", expect.stringContaining("review=rev-sundays")
  );
  fireEvent.click(card.getByRole("button", { name: "Хочу так же" }));
  expect(onRequest).toHaveBeenCalledWith({
    caseId: "sundays-yandex",
    caseName: "Sundays",
    category: "marketplaces",
    platform: "yandex-market"
  });
});

it("refines the selection and offers reviews for the direction if the platform has none", () => {
  renderCases();
  const direction = screen.getByRole("tab", { name: "Перформанс-маркетинг" });
  fireEvent.click(direction);
  expect(direction).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect(screen.getByRole("group", { name: "Карточки кейсов" })).not.toHaveAttribute("data-hint");
  fireEvent.click(screen.getByRole("button", { name: "Все площадки" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Яндекс Директ" }));
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(window.location.search).toContain("platform=yandex-direct");
  const link = screen.getByRole("link", { name: "Отзывы клиентов" });
  const params = new URL(link.getAttribute("href")!, window.location.href).searchParams;
  expect(params.get("direction")).toBe("performance");
  expect(params.get("utm_source")).toBe("test");
  expect(params.has("platform")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Сбросить фильтры" }));
  expect(screen.getAllByRole("article")).toHaveLength(23);
});

it("avoids a dead end when a direction has cases but no reviews", () => {
  renderCases("&direction=it");
  for (const link of screen.getAllByRole("link", { name: /^Отзывы/ })) {
    const params = new URL(link.getAttribute("href")!, window.location.href).searchParams;
    expect(params.get("modal")).toBe("reviews");
    expect(params.has("direction")).toBe(false);
    expect(params.has("platform")).toBe(false);
  }
});

it("focuses the legacy deep link directly without a dialog", () => {
  renderCases("&case=sundays-ym#case-sundays-yandex");
  const target = document.getElementById("case-sundays-yandex");
  expect(target).toHaveAttribute("data-highlighted", "true");
  expect(target).toHaveFocus();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.search).toContain("utm_source=test");
});

it("switches directions by keyboard without an intermediate menu", () => {
  renderCases();
  const first = screen.getByRole("tab", { name: "Все направления" });
  fireEvent.keyDown(first, { key: "ArrowRight" });
  const next = screen.getByRole("tab", { name: "Маркетплейсы" });
  expect(next).toHaveFocus();
  expect(next).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(next, { key: "Home" });
  expect(first).toHaveFocus();
  expect(first).toHaveAttribute("aria-selected", "true");
});

it("requests the selected case directly without opening details", () => {
  const { onRequest } = renderCases();
  fireEvent.click(within(screen.getAllByRole("article")[0]).getByRole("button", { name: "Хочу так же" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onRequest).toHaveBeenCalledWith({
    caseId: "sundays-yandex", caseName: "Sundays", category: "marketplaces", platform: "yandex-market"
  });
});

it("applies a set of platforms and clears it without resetting the direction", () => {
  renderCases();
  fireEvent.click(screen.getByRole("tab", { name: "Маркетплейсы" }));
  fireEvent.click(screen.getByRole("button", { name: "Все площадки" }));
  for (const name of ["Wildberries", "OZON"]) {
    const choice = screen.getByRole("checkbox", { name });
    fireEvent.click(choice);
    expect(choice).toBeChecked();
  }
  expect(window.location.search).not.toContain("platform=");
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(new URLSearchParams(window.location.search).getAll("platform")).toEqual(["wildberries", "ozon"]);
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 2");
  fireEvent.click(screen.getByRole("button", { name: "Площадки (2)" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Wildberries" }));
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 1");
  fireEvent.click(screen.getByRole("button", { name: "OZON" }));
  fireEvent.click(screen.getByRole("button", { name: "Сбросить" }));
  expect(window.location.search).not.toContain("platform=");
  expect(window.location.search).toContain("direction=marketplaces");
});

it.each([320, 760, 844, 991, 992, 1120, 1280])("uses native scrolling at %ipx", (width) => {
  const media = window.matchMedia("screen");
  const match = jest.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...media,
    matches: width <= Number(query.match(/max-width: (\d+)px/)?.[1])
  }));
  try {
    renderCases();
    expect(screen.getAllByRole("article")).toHaveLength(caseStudies.length);
    expect(screen.queryByRole("button", { name: /Следующие кейсы|Предыдущие кейсы|Смотреть кейс/ })).toBeNull();
    const grid = screen.getByRole("group", { name: "Карточки кейсов" });
    expect(fireEvent.wheel(grid, { deltaX: 100 })).toBe(true);
    expect(fireEvent.wheel(grid, { deltaY: 100 })).toBe(true);
  } finally {
    match.mockRestore();
  }
});

it("shows a selected empty platform from a shared link and allows clearing it", () => {
  renderCases("&direction=marketplaces&platform=avito");
  fireEvent.click(screen.getByRole("button", { name: "Avito" }));
  expect(screen.getByRole("checkbox", { name: "Avito" })).toBeChecked();
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 0");
  fireEvent.click(screen.getByRole("button", { name: "Сбросить" }));
  fireEvent.click(screen.getByRole("button", { name: "Все площадки" }));
  expect(screen.queryByRole("checkbox", { name: "Avito" })).toBeNull();
  expect(screen.getAllByRole("article")).toHaveLength(caseStudies.filter(item => item.category === "marketplaces").length);
  expect(window.location.search).toContain("direction=marketplaces");
});


describe("mobile cases feed", () => {
  beforeEach(() => {
    const media = window.matchMedia("screen");
    jest.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...media,
      matches: query === "(max-width: 991px)"
    }));
  });
  afterEach(() => { jest.restoreAllMocks(); });

  it("lists the entire catalogue with every metric in the correct card", () => {
    renderCases();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(caseStudies.length);
    expect(cards.map((card) => card.id).sort()).toEqual(caseStudies.map((item) => `case-${item.id}`).sort());
    expect(screen.queryByRole("group", { name: "Перелистывание" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Следующие кейсы" })).toBeNull();
    for (const card of cards) {
      const item = caseStudies.find((entry) => card.id === `case-${entry.id}`)!;
      expect(within(card).getByRole("heading", { level: 3 })).toBeVisible();
      if (item.niche) expect(card).toHaveTextContent(item.niche);
      if (item.period) expect(card).toHaveTextContent(item.period);
      const rows = card.querySelectorAll("dl > div");
      expect(rows).toHaveLength(item.metrics.length);
      item.metrics.forEach(({ label, value }, row) => {
        expect(rows[row].querySelector("dt")).toHaveTextContent(label);
        expect(rows[row].querySelector("dd")).toHaveTextContent(value);
      });
    }
  });

  it("filters the whole list and leaves horizontal input to the browser", () => {
    renderCases("&platform=yandex-kit");
    const grid = screen.getByRole("group", { name: "Карточки кейсов" });
    const cards = within(grid).getAllByRole("article");
    expect(cards).toHaveLength(2);
    expect(grid).not.toHaveAttribute("data-paged");
    fireEvent.touchStart(grid, { touches: [{ clientX: 240, clientY: 180 }] });
    fireEvent.touchMove(grid, { touches: [{ clientX: 72, clientY: 180 }] });
    expect(grid).not.toHaveAttribute("data-dragging");
    fireEvent.touchEnd(grid, { changedTouches: [{ clientX: 72, clientY: 180 }] });
    expect(fireEvent.wheel(grid, { deltaX: 180 })).toBe(true);
    expect(within(grid).getAllByRole("article")).toEqual(cards);
    expect(window.location.search).toContain("platform=yandex-kit");

    fireEvent.click(screen.getByRole("button", { name: "Яндекс Кит" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Яндекс Кит" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Дзен" }));
    fireEvent.click(screen.getByRole("button", { name: "Применить" }));
    expect(screen.getByRole("status")).toHaveTextContent("Найдено: 1");
    expect(screen.getByRole("article")).toHaveTextContent("Дзен");
    fireEvent.click(screen.getByRole("button", { name: "Сбросить фильтры" }));
    expect(screen.getAllByRole("article")).toHaveLength(caseStudies.length);
  });

  it("preserves the list and request context for a case beyond the first screen", () => {
    const { onRequest } = renderCases();
    const cards = screen.getAllByRole("article");
    const last = cards[cards.length - 1];
    fireEvent.click(within(last).getByText("Что сделали"));
    expect(last.querySelector("details")).toHaveAttribute("open");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getAllByRole("article").at(-1)).toBe(last);
    fireEvent.click(within(last).getByRole("button", { name: "Хочу так же" }));
    expect(onRequest).toHaveBeenCalledWith(expect.objectContaining({ caseId: last.id.slice(5) }));
  });
});
