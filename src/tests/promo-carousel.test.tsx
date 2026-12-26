import { act, fireEvent, render, screen } from "@testing-library/react";
import { homePromotions } from "@/widgets/layout/config/promo";
import { PromoCarousel } from "@/widgets/layout/ui/promo-carousel";

const first = homePromotions[0];
const second = { ...first, id: "second", brand: "Второй баннер", href: "https://example.org/" };
const items = [first, second];

it("shows controls only when multiple promotions are available", () => {
  const view = render(<PromoCarousel items={[]} />);
  expect(screen.queryByRole("complementary")).toBeNull();
  view.rerender(<PromoCarousel items={[first]} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("link", { name: "Условия акции" })).toHaveAttribute("href", first.termsUrl);
  expect(screen.getByRole("link", { name: first.action })).toHaveAttribute("href", first.href);
});

it("rotates configured ads, supports pause and keeps only the visible destination interactive", () => {
  const view = render(<PromoCarousel items={items} />);
  expect(screen.getByRole("img")).toHaveAccessibleName(first.brand);
  act(() => jest.advanceTimersByTime(9000));
  expect(screen.getByRole("img")).toHaveAccessibleName(second.brand);
  expect(screen.getByRole("link", { name: second.action })).toHaveAttribute("href", second.href);
  fireEvent.click(screen.getByRole("button", { name: "Остановить смену баннеров" }));
  act(() => jest.advanceTimersByTime(9000));
  expect(screen.getByRole("img")).toHaveAccessibleName(second.brand);
  fireEvent.click(screen.getByRole("button", { name: "Следующий баннер" }));
  expect(screen.getByRole("img")).toHaveAccessibleName(first.brand);
  fireEvent.keyDown(screen.getByRole("button", { name: "Предыдущий баннер" }), { key: "ArrowLeft" });
  expect(screen.getByRole("img")).toHaveAccessibleName(second.brand);
  view.rerender(<PromoCarousel items={[second]} />);
  expect(screen.getByRole("img")).toHaveAccessibleName(second.brand);
  expect(screen.queryByRole("button")).toBeNull();
});

it("respects reduced motion and allows swiping", () => {
  const media = window.matchMedia("test");
  const mock = jest.spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: true });
  try {
    render(<PromoCarousel items={items} />);
    act(() => jest.advanceTimersByTime(9000));
    const logo = screen.getByRole("img");
    expect(logo).toHaveAccessibleName(first.brand);
    expect(screen.queryByRole("button", { name: "Остановить смену баннеров" })).toBeNull();
    fireEvent.touchStart(logo, { touches: [{ clientX: 200, clientY: 30 }] });
    fireEvent.touchEnd(logo, { changedTouches: [{ clientX: 60, clientY: 32 }] });
    expect(screen.getByRole("img")).toHaveAccessibleName(second.brand);
  } finally {
    mock.mockRestore();
  }
});
