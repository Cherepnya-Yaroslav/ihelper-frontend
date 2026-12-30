import { render } from "./lead-test-utils";
import { act, fireEvent, renderHook, screen, within } from "@testing-library/react";
import UiLink from "@/shared/ui/ui-link";
import { LayoutHeader } from "@/widgets/layout/ui/layout-header";
import { LayoutNavigation } from "@/widgets/layout/ui/layout-navigation";
import { useModalNavigation } from "@/shared/lib/use-modal-navigation";

import { AccountEntryProvider } from "@/widgets/layout/ui/account-entry";

const mockPrefetch = jest.fn();
const mockNavigate = jest.fn();
const mockLinkClick = jest.fn();
let mockQuery = "";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch: mockPrefetch }),
  useSearchParams: () => new URLSearchParams(mockQuery)
}));
jest.mock("next/link", () => ({
  __esModule: true,
  useLinkStatus: () => ({ pending: false }),
  default: ({ onClick, href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props} href={href} onClick={(event) => {
      onClick?.(event);
      mockLinkClick({ href, defaultPrevented: event.defaultPrevented });
      if (!event.defaultPrevented) mockNavigate(href);
      event.preventDefault();
    }}>{children}</a>
  )
}));

beforeEach(() => {
  mockQuery = "";
  window.history.replaceState(null, "", "/");
  document.body.style.overflow = "";
});

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Открыть меню" }));
}

describe("navigation regressions", () => {
  it("keeps all five section names accessible and marks only the selected section", () => {
    mockQuery = "modal=reviews";
    render(<LayoutHeader onOpenModal={jest.fn()} reviewsOpen sectionViews />);
    const nav = screen.getByRole("navigation", { name: "Навигация по разделам" });
    for (const name of ["Направления", "Услуги", "Кейсы", "Отзывы", "Новости"]) {
      const item = within(nav).getByRole(name === "Новости" ? "link" : "button", { name });
      expect(item.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(item.getAttribute("aria-current")).toBe(name === "Отзывы" ? "page" : null);
    }
  });

  it("identifies the news link on both the feed and article layouts", () => {
    render(<LayoutHeader newsActive />);
    expect(screen.getByRole("link", { name: "Новости", current: "page" })).toHaveAttribute("href", "/blog");
  });

  it("follows a link after its click callback", () => {
    const onClick = jest.fn();
    render(<UiLink href="/cabinet" onClick={onClick}>Кабинет</UiLink>);
    fireEvent.click(screen.getByRole("link"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/cabinet");
  });

  it("allows a caller to explicitly cancel navigation", () => {
    render(<UiLink href="/" onClick={event => event.preventDefault()}>Главная</UiLink>);
    fireEvent.click(screen.getByRole("link"));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("navigates home from a standalone page's header", () => {
    render(<LayoutHeader />);
    expect(screen.queryByRole("complementary", {
      name: "Яндекс KIT: запуск интернет-магазина"
    })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Айхелпер" }));
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it.each(["/blog", "/blog/standalone-article", "/documents", "/cabinet"])(
    "navigates to services after a hard entry to %s without inserting services above that page",
    pathname => {
      window.history.replaceState(null, "", pathname);
      render(<><LayoutHeader /><main>Содержимое текущей страницы</main></>);

      const services = screen.getByRole("link", { name: /^Услуги$/ });
      expect(services).toHaveAttribute("href", "/?modal=services");
      fireEvent.click(services);

      expect(mockNavigate).toHaveBeenCalledWith("/?modal=services");
      expect(screen.queryByRole("region", { name: "Наши услуги" })).not.toBeInTheDocument();
      expect(document.getElementById("services-panel")).toBeNull();
    }
  );

  it("carries relevant news filters and campaign parameters into the services destination", () => {
    mockQuery = "utm_source=news&direction=marketplaces&platform=ozon&platform=wildberries&tab=lifehacks";
    window.history.replaceState(null, "", `/blog?${mockQuery}`);
    render(<LayoutHeader />);

    const services = screen.getByRole("link", { name: /^Услуги$/ });
    const destination = new URL(services.getAttribute("href")!, window.location.origin);
    expect(destination.pathname).toBe("/");
    expect(destination.searchParams.get("modal")).toBe("services");
    expect(destination.searchParams.get("utm_source")).toBe("news");
    expect(destination.searchParams.get("direction")).toBe("marketplaces");
    expect(destination.searchParams.getAll("platform")).toEqual(["ozon", "wildberries"]);
    expect(destination.searchParams.has("tab")).toBe(false);
    fireEvent.click(services);
    expect(mockNavigate).toHaveBeenCalledWith(destination.pathname + destination.search);
    expect(document.getElementById("services-panel")).toBeNull();
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])(
    "leaves modified services-link clicks to the browser (%p)",
    modifier => {
      window.history.replaceState(null, "", "/blog");
      render(<LayoutHeader />);
      fireEvent.click(screen.getByRole("link", { name: /^Услуги$/ }), modifier);
      expect(mockLinkClick).toHaveBeenCalledWith({
        href: "/?modal=services",
        defaultPrevented: false
      });
      expect(document.getElementById("services-panel")).toBeNull();
    }
  );

  it("follows the services link from the standalone page's mobile header and unlocks scrolling", () => {
    window.history.replaceState(null, "", "/blog");
    document.body.style.overflow = "scroll";
    render(<LayoutHeader />);
    openMenu();
    expect(document.body.style.overflow).toBe("hidden");

    const drawer = document.getElementById("mobile-navigation")!;
    const services = within(drawer).getByRole("link", { name: /^Услуги$/ });
    expect(services).toHaveAttribute("href", "/?modal=services");
    fireEvent.click(services);

    expect(mockNavigate).toHaveBeenCalledWith("/?modal=services");
    expect(document.getElementById("mobile-navigation")).toBeNull();
    expect(document.body.style.overflow).toBe("scroll");
    expect(document.getElementById("services-panel")).toBeNull();
  });

  it("closes the mobile menu and landing section on logo click", () => {
    const onHomeClick = jest.fn();
    render(<LayoutHeader onHomeClick={onHomeClick} onOpenModal={jest.fn()} />);
    openMenu();
    fireEvent.click(screen.getByRole("link", { name: "Айхелпер" }));
    expect(onHomeClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Закрыть меню" })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("keeps modified logo clicks available to the browser", () => {
    const onHomeClick = jest.fn();
    render(<LayoutHeader onHomeClick={onHomeClick} />);
    fireEvent.click(screen.getByRole("link", { name: "Айхелпер" }), { ctrlKey: true });
    expect(onHomeClick).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it.each([undefined, jest.fn()])("opens the cabinet from the mobile menu (handler: %p)", handler => {
    render(
      <AccountEntryProvider href="/cabinet">
        <LayoutNavigation onOpenModal={handler} />
      </AccountEntryProvider>
    );
    openMenu();
    fireEvent.click(screen.getByRole("link", { name: "Верификация клиента" }));
    expect(mockNavigate).toHaveBeenCalledWith("/cabinet");
    expect(screen.queryByText("Направления")).not.toBeInTheDocument();
  });

  it("prefetches the sign-in route on hover and focus when the guest entry is enabled", () => {
    render(<AccountEntryProvider href="/login"><LayoutHeader /></AccountEntryProvider>);
    const link = screen.getByRole("link", { name: "Верификация клиента" });
    expect(link).toHaveAttribute("href", "/login");
    fireEvent.mouseEnter(link);
    expect(mockPrefetch).toHaveBeenCalledWith("/login");
    mockPrefetch.mockClear();
    fireEvent.focus(link);
    expect(mockPrefetch).toHaveBeenCalledWith("/login");
  });

  it("follows mobile section links from standalone pages", () => {
    render(<LayoutNavigation />);
    openMenu();
    fireEvent.click(screen.getByRole("link", { name: /^Направления$/ }));
    expect(mockNavigate).toHaveBeenCalledWith("/?modal=about");
  });

  it("closes the drawer with Escape and restores the previous scroll state", () => {
    document.body.style.overflow = "scroll";
    render(<LayoutNavigation />);
    openMenu();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Открыть меню" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("scroll");
  });

  it("only exposes one set of section links and one request action when the drawer is open", () => {
    render(<LayoutHeader />);
    const header = screen.getByRole("banner");
    openMenu();
    const nav = screen.getByRole("navigation", { name: "Навигация по разделам" });
    expect(header).not.toContainElement(nav);
    expect(within(nav).getByRole("link", { name: "Направления" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Оставить заявку" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Закрыть меню" }));
    expect(within(header).getByRole("link", { name: "Направления" })).toBeVisible();
    expect(within(header).getByRole("button", { name: "Оставить заявку" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Открыть меню" })).toHaveFocus();
  });

  it.each([false, true])("closes with an animation only when motion is enabled (reduced: %s)", reduced => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    jest.spyOn(window, "matchMedia").mockReturnValue({ ...query, matches: reduced });
    const animation = { reverse: jest.fn(), cancel: jest.fn(), onfinish: null as (() => void) | null };
    const animate = jest.fn(() => animation);
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "animate");
    Object.defineProperty(HTMLElement.prototype, "animate", { configurable: true, value: animate });
    try {
      render(<LayoutNavigation />);
      openMenu();
      expect(animate).toHaveBeenCalledTimes(reduced ? 0 : 1);
      fireEvent.keyDown(document, { key: "Escape" });
      if (!reduced) {
        expect(animation.reverse).toHaveBeenCalledTimes(1);
        expect(document.body.style.overflow).toBe("hidden");
        act(() => animation.onfinish?.());
      }
      expect(document.body.style.overflow).toBe("");
      expect(screen.getByRole("button", { name: "Открыть меню" })).toHaveFocus();
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, "animate", original);
      else Reflect.deleteProperty(HTMLElement.prototype, "animate");
    }
  });

  it("unlocks scrolling when resizing an open mobile drawer to desktop", () => {
    render(<LayoutNavigation />);
    openMenu();
    fireEvent(window, new Event("resize"));
    expect(screen.queryByRole("button", { name: "Закрыть меню" })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("closes services before opening another section through mobile navigation", () => {
    const onOpenModal = jest.fn();
    render(<LayoutHeader onOpenModal={onOpenModal} />);
    fireEvent.click(screen.getByRole("button", { name: "Услуги" }));
    expect(screen.getByRole("region", { name: "Наши услуги" })).toBeInTheDocument();
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: /^Направления$/ }));
    expect(onOpenModal).toHaveBeenCalledWith("about");
    expect(screen.queryByRole("region", { name: "Наши услуги" })).not.toBeInTheDocument();
  });

  it("shows service details immediately while keeping the quote form accessible", () => {
    render(<LayoutHeader onOpenModal={jest.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Услуги" }));
    expect(document.querySelector("[data-service-toggle]")).toBeNull();
    expect(document.querySelector("#service-marketplaces ul")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Полный прайс услуг/ })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Наши услуги" })).toBeInTheDocument();
    expect(document.getElementById("services-quote")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Разделы услуг" })).not.toBeInTheDocument();
    for (const id of ["services-tariffs", "services-hub", "services-extra"]) {
      expect(document.getElementById(id)).toBeInTheDocument();
    }
    expect(document.getElementById("services-terms")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Оставить заявку" }));
    expect(screen.getByRole("dialog", { name: "Оставить заявку" })).toBeInTheDocument();
    expect(document.getElementById("services-quote")).toBeInTheDocument();
  });
});

const allowed = new Set(["about", "cabinet", "lead"]);
describe("modal navigation", () => {
  it("closes a deep-linked section when navigation removes the query", () => {
    mockQuery = "modal=cabinet";
    const { result, rerender } = renderHook(() => useModalNavigation(allowed));
    expect(result.current[0]).toBe("cabinet");
    mockQuery = "";
    rerender();
    expect(result.current[0]).toBeNull();
  });

  it("keeps the URL in sync and preserves unrelated query parameters", () => {
    window.history.replaceState(null, "", "/?utm_source=test");
    const { result } = renderHook(() => useModalNavigation(allowed));
    act(() => result.current[1]("cabinet"));
    expect(result.current[0]).toBe("cabinet");
    expect(window.location.search).toBe("?utm_source=test&modal=cabinet");
    act(() => result.current[1](null));
    expect(result.current[0]).toBeNull();
    expect(window.location.search).toBe("?utm_source=test");
  });

  it("restores sections when browser history changes", () => {
    const { result } = renderHook(() => useModalNavigation(allowed));
    act(() => result.current[1]("cabinet"));
    act(() => {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current[0]).toBeNull();
    act(() => {
      window.history.replaceState(null, "", "/?modal=cabinet");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current[0]).toBe("cabinet");
  });

  it("ignores unknown modal query values", () => {
    mockQuery = "modal=invalid";
    const { result } = renderHook(() => useModalNavigation(allowed));
    expect(result.current[0]).toBeNull();
  });
});
