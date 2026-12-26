import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { ClientsMarquee } from "@/widgets/landing/ui/clients-marquee";
import { nextClientBrandRefreshAt } from "@/shared/lib/client-brand-schedule";
import snapshot from "@/widgets/landing/config/client-brands.json";

const originalFetch = global.fetch;
let fetchMock: jest.Mock;
beforeEach(() => {
  fetchMock = jest.fn().mockRejectedValue(new Error("offline"));
  global.fetch = fetchMock;
});
afterEach(() => { global.fetch = originalFetch; });

it("finds a brand on a small screen and clears the search on close", async () => {
  const media = window.matchMedia("screen");
  const match = jest.spyOn(window, "matchMedia").mockImplementation(query => ({
    ...media, matches: query.includes("max-width")
  }));
  try {
    await act(async () => { render(<ClientsMarquee />); });
    const trigger = screen.getByRole("button", { name: "Все бренды" });
    fireEvent.click(trigger);
    const panel = within(screen.getByRole("dialog"));
    const search = panel.getByRole("searchbox", { name: "Найти бренд" });
    fireEvent.change(search, { target: { value: "  ветфарм " } });
    expect(panel.getAllByRole("listitem")).toHaveLength(1);
    expect(panel.getByText("ВетФармПродукт")).toBeVisible();
    fireEvent.change(search, { target: { value: "xyz123" } });
    expect(panel.getByRole("status")).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(trigger);
    expect(screen.getByRole("searchbox")).toHaveValue("");
  } finally {
    match.mockRestore();
  }
});

it("shows only real logos in the strip and retains the entire CRM directory with website links", async () => {
  await act(async () => { render(<ClientsMarquee />); });
  const strip = screen.getByRole("list", { name: "Клиенты Айхелпер" });
  const logos = snapshot.brands.filter((brand) => brand.logoSrc);
  const images = within(strip).getAllByRole("img");
  expect(within(strip).getAllByRole("listitem")).toHaveLength(logos.length);
  expect(images.map((image) => image.getAttribute("alt")).sort()).toEqual(logos.map((brand) => brand.name).sort());
  expect(images.slice(0, 6).map((image) => image.getAttribute("alt"))).toEqual([
    "BBK", "Аквафор", "Hisense", "SuperStep", "DAEWOO", "Lacoste"
  ]);
  expect(within(strip).getByRole("img", { name: "BBK" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Все бренды" }));
  const dialog = screen.getByRole("dialog", { name: "Все бренды 81" });
  const list = within(dialog).getByRole("list");
  expect(within(list).queryByRole("img")).toBeNull();
  expect(within(list).getAllByRole("listitem")).toHaveLength(81);
  expect(within(list).getAllByRole("link")).toHaveLength(62);
  expect(within(list).getAllByRole("link", { name: /sundays/i })).toHaveLength(2);
  expect(within(list).getAllByRole("link", { name: /ПОЛЬЗА/ })).toHaveLength(1);
  for (const brand of snapshot.brands.filter((brand) => brand.name !== "ПОЛЬЗА.РУ")) {
    const item = within(list).getAllByRole("listitem").find(x => x.querySelector('[title]')?.getAttribute("title") === brand.name && x.querySelector("a")?.getAttribute("href") === brand.website);
    if (brand.website) expect(item?.querySelector("a")).toHaveAttribute("target", "_blank");
  }
  const noWebsite = snapshot.brands.find(b => !b.website)!;
  expect(within(list).getByText(noWebsite.name).closest("a")).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: /Закрыть/ }));
  expect(dialog).not.toBeInTheDocument();
});

it("loops the same logos without doubling accessible links and pauses on demand", async () => {
  await act(async () => { render(<ClientsMarquee />); });
  const list = screen.getByRole("list", { name: "Клиенты Айхелпер" });
  const copy = list.nextElementSibling!;
  expect(copy).toHaveAttribute("aria-hidden", "true");
  expect(Array.from(copy.querySelectorAll("img"), (image) => image.src)).toEqual(
    Array.from(list.querySelectorAll("img"), (image) => image.src)
  );
  expect(within(list).getAllByRole("link")).toHaveLength(snapshot.brands.filter(x => x.website && x.logoSrc).length);
  expect(copy.querySelector("a, button, [tabindex]")).toBeNull();
  const track = list.parentElement!;
  expect(track).not.toHaveAttribute("data-paused");
  fireEvent.click(screen.getByRole("button", { name: "Приостановить движение логотипов" }));
  expect(track).toHaveAttribute("data-paused", "true");
  fireEvent.click(screen.getByRole("button", { name: "Возобновить движение логотипов" }));
  expect(track).not.toHaveAttribute("data-paused");
  fireEvent.click(screen.getByRole("button", { name: "Все бренды" }));
  expect(track).toHaveAttribute("data-paused", "true");
});

it("suspends movement outside the viewport and keeps a manual pause on return", async () => {
  const original = window.IntersectionObserver;
  const disconnect = jest.fn();
  let notify: (visible: boolean) => void;
  window.IntersectionObserver = jest.fn((callback) => {
    notify = (visible) => callback([{ isIntersecting: visible }]);
    return { observe: jest.fn(), disconnect };
  }) as unknown as typeof IntersectionObserver;
  try {
    const view = await act(async () => render(<ClientsMarquee />));
    const track = screen.getByRole("list").parentElement!;
    act(() => notify(true));
    expect(track).not.toHaveAttribute("data-paused");
    act(() => notify(false));
    expect(track).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: "Приостановить движение логотипов" }));
    act(() => notify(true));
    expect(track).toHaveAttribute("data-paused", "true");
    view.unmount();
    expect(disconnect).toHaveBeenCalled();
  } finally {
    window.IntersectionObserver = original;
  }
});

it("falls back to the accessible name if a logo fails to load", async () => {
  await act(async () => { render(<ClientsMarquee />); });
  const logo = screen.getByRole("list").querySelector("img")!;
  const item = logo.closest("li")!;
  const name = logo.alt;
  fireEvent.error(logo);
  expect(item.querySelector("img")).toBeNull();
  expect(item).toHaveTextContent(name);
});

it("refreshes changed brands without a reload and stops polling on unmount", async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ brands: [{ id: "new", name: "Новый бренд", website: "https://new-brand.ru/" }] }) });
  let unmount: () => void;
  await act(async () => { ({ unmount } = render(<ClientsMarquee />)); });
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: /движение логотипов/ })).toBeNull();
  expect(screen.getByRole("link", { name: "Новый бренд" })).toHaveAttribute("href", "https://new-brand.ru/");
  await act(async () => { jest.advanceTimersByTime(nextClientBrandRefreshAt() + 60_000 - Date.now()); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  unmount!();
  await act(async () => { jest.advanceTimersByTime(60_000); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
