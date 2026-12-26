import { act, fireEvent, render, screen } from "@testing-library/react";
import { isKitPromoActive, KIT_PROMO_EXPIRES_AT } from "@/shared/lib/kit-promo";
import { useKitPromo } from "@/shared/lib/use-kit-promo";

const originalNow = Date.now();
afterEach(() => jest.setSystemTime(originalNow));

function Promo({ initiallyVisible = true }: { initiallyVisible?: boolean }) {
  return useKitPromo(initiallyVisible) ? <aside>Яндекс KIT</aside> : null;
}

it("ends exactly at January 1 midnight in Moscow, rather than the viewer's timezone", () => {
  expect(isKitPromoActive(Date.parse("2026-12-31T20:59:59.999Z"))).toBe(true);
  expect(isKitPromoActive(Date.parse("2026-12-31T21:00:00Z"))).toBe(false);
});

it("removes the banner from an open page when the offer expires", () => {
  jest.setSystemTime(KIT_PROMO_EXPIRES_AT - 1000);
  render(<Promo />);
  expect(screen.getByRole("complementary")).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
});

it("rechecks expiry when a suspended page is opened again", () => {
  jest.setSystemTime(KIT_PROMO_EXPIRES_AT - 1000);
  render(<Promo />);
  jest.setSystemTime(KIT_PROMO_EXPIRES_AT + 1000);
  fireEvent(window, new Event("pageshow"));
  expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
});

it("does not schedule an overflowing month-long timer or leave timers after unmount", () => {
  jest.setSystemTime(Date.parse("2026-10-01T00:00:00Z"));
  const { unmount } = render(<Promo />);
  act(() => jest.advanceTimersByTime(86_400_000));
  expect(screen.getByRole("complementary")).toBeInTheDocument();
  unmount();
  act(() => jest.advanceTimersByTime(0));
  expect(jest.getTimerCount()).toBe(0);
});

it("keeps an expired offer hidden on first render", () => {
  jest.setSystemTime(KIT_PROMO_EXPIRES_AT);
  render(<Promo initiallyVisible={isKitPromoActive()} />);
  expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
});
