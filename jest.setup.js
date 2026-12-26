import "@testing-library/jest-dom";

if (typeof HTMLCanvasElement !== "undefined") HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
  arc: jest.fn(),
  beginPath: jest.fn(),
  clearRect: jest.fn(),
  clip: jest.fn(),
  closePath: jest.fn(),
  createLinearGradient: jest.fn(() => ({
    addColorStop: jest.fn(),
  })),
  fill: jest.fn(),
  lineTo: jest.fn(),
  moveTo: jest.fn(),
  rect: jest.fn(),
  restore: jest.fn(),
  save: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

jest.mock("next-intl", () => ({
  __esModule: true,
  useTranslations: () => ((k) => k),
  NextIntlClientProvider: ({ children }) => children,
}));

jest.mock("next-intl/navigation", () => ({
  __esModule: true,
  createNavigation: () => ({
    Link: ({ children }) => children,
    redirect: jest.fn(),
    permanentRedirect: jest.fn(),
    usePathname: () => "/",
    useRouter: () => ({ push: jest.fn() }),
  }),
}));

// Browser APIs used by pointer capabilities and section navigation.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (media) => ({
    media, matches: false, onchange: null,
    addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, dispatchEvent() { return true; }
  });
}
if (typeof HTMLElement !== "undefined" && !HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = function () {};
}
