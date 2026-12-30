import { render } from "./lead-test-utils";
import { LayoutFooter } from "@/widgets/layout/ui/layout-footer";
import {
  act,
  fireEvent,
  screen,
  within
} from "@testing-library/react";
import {
  tariffCards,
  hubCards,
  extraCards,
  groupForOffer,
  resolveServiceId
} from "@/widgets/services/config/services";
import { ServicesSection } from "@/widgets/services/ui/services-section";
import { CasesCatalog } from "@/widgets/cases/ui/cases-catalog";
import catalogPresentation from "@/shared/config/catalog-presentation.json";
import { HomeLanding } from "@/widgets/landing/ui/home-landing";
import {
  caseStudies,
  type CaseStudy
} from "@/widgets/cases/config/catalog";
import { sendLead } from "@/shared/lib/submit-lead";
jest.mock(
  "@/shared/lib/submit-lead",
  () => ({ sendLead: jest.fn() })
);
jest.mock(
  "@/widgets/infohub/ui/infohub-preview",
  () => ({
    InfohubPreview: () => (
      <section id="infohub" />
    )
  })
);
let mobile = false;
beforeEach(() => {
  mobile = false;
  window.history.replaceState(
    null,
    "",
    "/"
  );
  jest
    .spyOn(window, "scrollTo")
    .mockImplementation(() => {});
  window.matchMedia = jest
    .fn()
    .mockImplementation(
      (query: string) => ({
        matches:
          query.includes("max-width") &&
          mobile,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn()
      })
    );
  (
    sendLead as jest.Mock
  ).mockResolvedValue({});
});

function fillQuoteContacts() {
  fireEvent.change(
    screen.getByLabelText("Имя"),
    { target: { value: "Анна" } }
  );
  fireEvent.change(
    screen.getByLabelText("Телефон"),
    { target: { value: "89009009090" } }
  );
  fireEvent.change(
    screen.getByLabelText("Электронная почта"),
    {
      target: {
        value: "client@example.com"
      }
    }
  );
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: /Согласен с/
    })
  );
}

it("keeps a draft comment through catalog navigation without showing service selection", () => {
  window.history.replaceState(null, "", "/?modal=services");
  window.history.replaceState(null, "", "/?modal=services&request=1");
  const { rerender } = render(<ServicesSection embedded />);
  expect(screen.queryByRole("group", { name: "Услуги" })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Комментарий"), { target: { value: "Нужна помощь с каталогом" } });
  window.history.pushState(null, "", "/?modal=cases");
  rerender(<ServicesSection embedded />);
  window.history.pushState(null, "", "/?modal=services");
  rerender(<ServicesSection embedded />);
  expect(screen.getByLabelText("Комментарий")).toHaveValue("Нужна помощь с каталогом");
});

it("compares all three tariffs on mobile and expands only the selected one", () => {
  mobile = true;
  render(<ServicesSection />);
  const toggles = screen.getAllByRole("button", { name: /^Состав тарифа/ });
  expect(toggles).toHaveLength(3);
  for (const toggle of toggles) expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggles[0]);
  expect(toggles[0]).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(toggles[1]);
  expect(toggles[0]).toHaveAttribute("aria-expanded", "false");
  expect(toggles[1]).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(toggles[1]);
  expect(toggles[1]).toHaveAttribute("aria-expanded", "false");
});

it("opens a deep-linked mobile tariff without expanding the others", () => {
  mobile = true;
  window.history.replaceState(null, "", "/?modal=services&service=performance#service-performance");
  render(<ServicesSection embedded />);
  const toggle = screen.getByRole("button", { name: /^Состав тарифа/, expanded: true });
  expect(toggle).toHaveAttribute("aria-controls", "plan-performance");
  expect(document.getElementById("plan-performance")).toHaveAttribute("data-expanded", "true");
});

it("passes the expanded mobile tariff to the shared action and clears it on collapse", () => {
  mobile = true;
  render(<ServicesSection />);
  const action = () => screen.getByRole("link", { name: "Обсудить проект" });
  const plans = screen.getAllByRole("button", { name: /^Состав тарифа/ });
  fireEvent.click(plans[0]);
  expect(action()).toHaveAttribute("href", expect.stringContaining("service=marketplaces"));
  fireEvent.click(plans[1]);
  expect(document.getElementById("plan-performance")).toContainElement(action());
  expect(plans[0]).toHaveAttribute("aria-expanded", "false");
  expect(action()).toHaveAttribute("href", expect.stringContaining("service=performance"));
  fireEvent.click(plans[1]);
  expect(action().getAttribute("href")).not.toContain("service=");
});

it("separates three priority tariffs, HUB services, extras and partners while preserving legacy links", () => {
  render(<ServicesSection />);
  expect(screen.queryByRole("button", { name: /^Состав тарифа/ })).toBeNull();
  const tariffs =
    document.getElementById(
      "services-tariffs"
    )!;
  expect(
    Array.from(
      tariffs.querySelectorAll(
        "[data-service-card]"
      ),
      (card) => card.id
    )
  ).toEqual([
    "service-marketplaces",
    "service-performance",
    "service-smm"
  ]);
  expect(
    document
      .getElementById("services-hub")!
      .querySelectorAll(
        "[data-service-card]"
      )
  ).toHaveLength(4);
  expect(
    document
      .getElementById("services-extra")!
      .querySelectorAll(
        "[data-service-card]"
      )
  ).toHaveLength(5);
  const extras = within(document.getElementById("services-extra")!);
  fireEvent.click(extras.getByRole("button", { name: "Разовые услуги", expanded: false }));
  for (const service of extraCards) {
    const link = within(document.getElementById("service-" + service.id)!).getByRole("link");
    expect(link).toHaveAttribute("href", expect.stringContaining("service=" + service.id));
    expect(link).not.toHaveTextContent("Обсудить проект");
  }
  expect(
    document.querySelectorAll(
      "[data-service-card]"
    )
  ).toHaveLength(12);
  expect(document.getElementById("service-yandex")).not.toBeInTheDocument();
  for (const id of [
    "content",
    "media",
    "branding",
    "audit",
    "it"
  ])
    expect(
      document.getElementById(
        `service-${id}`
      )
    ).not.toBeNull();
  expect(
    groupForOffer("consultation")?.id
  ).toBe("audit");
  expect(
    resolveServiceId(
      "IT-настройки и консультации"
    )
  ).toBe("it");
  expect(
    screen.queryByLabelText(
      /количество/i
    )
  ).not.toBeInTheDocument();
});

function selectService(id: string) {
  const card = document.getElementById("service-" + id)!;
  expect(card).toBeVisible();
  expect(within(card).queryByRole("button", { expanded: false })).not.toBeInTheDocument();
  return card;
}

function projectLink(card: HTMLElement) {
  const choice = within(card).getByRole("button", { name: /^Выбрать тариф/ });
  if (choice.getAttribute("aria-pressed") !== "true") fireEvent.click(choice);
  return screen.getByRole("link", { name: "Обсудить проект" });
}

it("uses the revised SMM unit and preserves its daily composition and price in a named quote", async () => {
  render(<ServicesSection />);
  const card = selectService("smm");
  expect(screen.queryByRole("button", { name: /Состав и детали|Скрыть|Состав и цены/ })).not.toBeInTheDocument();
  expect(
    within(card).getByText(
      /ежедневные посты и клипы/i
    )
  ).toBeVisible();
  expect(card).toHaveTextContent(
    /кросс-постинг/i
  );
  expect(card).not.toHaveTextContent(
    /30 постов|30 клипов|мини-сериал/
  );
  expect(card).toHaveTextContent("1 бренд / проект");
  expect(card).toHaveTextContent("150 000 ₽");
  fireEvent.click(projectLink(card));
  fillQuoteContacts();
  fireEvent.change(
    screen.getByLabelText("Комментарий"),
    { target: { value: "Запуск магазина" } }
  );
  await act(async () =>
    fireEvent.submit(
      screen
        .getByRole("button", {
          name: "Оставить заявку →"
        })
        .closest("form")!
    )
  );
  expect(sendLead).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "Анна",
      requestType: "quote",
      phone: "+79009009090",
      email: "client@example.com",
      serviceName:
        "Соцсети и продвижение",
      tariffId: "smm",
      message: expect.stringContaining(
        "150 000 ₽ за 1 бренд / проект"
      )
    })
  );
  expect(
    (sendLead as jest.Mock).mock
      .calls[0][0].message
  ).toContain(
    "Комментарий: Запуск магазина"
  );
  expect(
    (sendLead as jest.Mock).mock
      .calls[0][0].message
  ).not.toContain("количество");
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Заявка принята"
  );
});

it("shows compact services with tariff labels, main prices and real partner destinations", () => {
  render(<ServicesSection />);
  const extras = document.getElementById("services-extra")!;
  expect(extras).toBeVisible();
  expect(screen.getByRole("heading", { name: "Наши услуги" })).toBeVisible();
  expect(within(document.getElementById("services-tariffs")!).getAllByRole("list")).toHaveLength(3);
  expect(screen.getByText("100 000 ₽")).toBeVisible();
  expect(screen.getByText("за 1 маркетплейс")).toBeVisible();
  expect(document.getElementById("service-marketplaces")).not.toHaveTextContent(/ХАБ|70 000/);
  expect(screen.getByText("150 000 ₽")).toBeVisible();
  expect(screen.queryByRole("button",{ name: /Полный прайс услуг/ })).not.toBeInTheDocument();
  expect(screen.getByText("10% от рекламного бюджета")).toBeVisible();
  expect(screen.getByText("от 50 000 ₽")).toBeVisible();
  fireEvent.click(within(extras).getByRole("button", { name: "Разовые услуги" }));
  selectService("logo");
  expect(extras).toBeVisible();
  expect(screen.getByText("100 000 ₽")).toBeVisible();
  expect(within(extras).getByText(/100 000 ₽ за логотип/)).toBeVisible();
  expect(within(extras).queryByText(/Айхелпер ХАБ:/)).not.toBeInTheDocument();
  selectService("product-seo");
  expect(screen.getByRole("link", {name:/Открыть Айхелпер ХАБ/})).toHaveAttribute("href","https://mp.ihelper-seller.com/");
  render(<LayoutFooter />);
  expect(screen.getByRole("link", { name: "Партнёрские сервисы" })).toHaveAttribute("href", "/partners");
});

it("links each service card only to available cases and reviews with its canonical direction", () => {
  const onExplore = jest.fn();
  render(
    <ServicesSection
      onExplore={onExplore}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Разовые услуги" }));
  for (const item of [
    ...tariffCards,
    ...hubCards,
    ...extraCards
  ]) {
    const card = selectService(item.id);
    for (const kind of [
      "cases",
      "reviews"
    ]) {
      const available = (
        kind === "cases"
          ? [
              "marketplaces",
              "smm",
              "performance",
              "it"
            ]
          : [
              "marketplaces",
              "performance",
              "smm"
            ]
      ).includes(item.direction);
      const link = within(
        card
      ).queryByRole("link", {
        name:
          kind === "cases"
            ? "Кейсы"
            : "Отзывы"
      });
      if (!available || item.kind !== "Тариф") {
        expect(
          link
        ).not.toBeInTheDocument();
        continue;
      }
      expect(link).toHaveAttribute(
        "href",
        expect.stringContaining(
          `direction=${item.direction}`
        )
      );
      fireEvent.click(link!);
      expect(
        onExplore
      ).toHaveBeenLastCalledWith(
        kind,
        item.direction
      );
    }
  }
});

it("accepts a quote without selected services and sends the customer's comment", async () => {
  window.history.replaceState(null, "", "/?request=1");
  render(<ServicesSection />);
  expect(screen.queryByRole("group", { name: "Услуги" })).not.toBeInTheDocument();
  fillQuoteContacts();
  fireEvent.change(screen.getByLabelText("Комментарий"), { target: { value: "Оформление карточек и перенос каталога" } });
  await act(async () => fireEvent.submit(document.getElementById("services-quote")!));
  expect(sendLead).toHaveBeenCalledWith(expect.objectContaining({ name: "Анна", requestType: "quote", serviceName: undefined, message: expect.stringContaining("Комментарий: Оформление карточек и перенос каталога") }));
  expect(screen.getByRole("status")).toHaveTextContent("Заявка принята");
});

it("requires a personal name even when a comment was supplied", async () => {
  window.history.replaceState(null, "", "/?request=1");
  render(<ServicesSection />);
  fireEvent.change(
    screen.getByLabelText("Комментарий"),
    { target: { value: "Запуск магазина" } }
  );
  await act(async () =>
    fireEvent.submit(
      screen
        .getByRole("button", {
          name: "Оставить заявку →"
        })
        .closest("form")!
    )
  );
  expect(
    screen.getByRole("alert")
  ).toHaveTextContent(
    "Укажите, как к вам обращаться"
  );
  expect(
    sendLead
  ).not.toHaveBeenCalled();
  expect(
    screen.getByLabelText("Имя")
  ).toBeRequired();
  expect(
    screen.getByLabelText("Телефон")
  ).toBeRequired();
  expect(
    screen.getByLabelText("Электронная почта")
  ).toBeRequired();
});

function renderCases(
  items?: CaseStudy[]
) {
  const onRequest = jest.fn(),
    onClose = jest.fn(),
    onService = jest.fn();
  render(
    <CasesCatalog
      onClose={onClose}
      onRequest={onRequest}
      onService={onService}
      items={items}
    />
  );
  return {
    onRequest,
    onClose,
    onService
  };
}
function openPlatforms() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /^Площадки/
    })
  );
}

it("keeps the source brand link without adding a materials block", () => {
  renderCases([
    {
      ...caseStudies[0],
      clientHref:
        "https://example.com/store",
      sourceLinks: [
        "https://example.com/store",
        "https://example.com/clip"
      ]
    }
  ]);
  expect(
    screen.getByRole("link", {
      name: "BBK Store"
    })
  ).toHaveAttribute(
    "href",
    "https://example.com/store"
  );
  expect(
    screen.queryByText(
      /Материалы кейса|Материал 1/
    )
  ).not.toBeInTheDocument();
  expect(
    document.querySelector("details")
  ).not.toBeInTheDocument();
  expect(
    document.querySelector(
      'a[href="https://example.com/clip"]'
    )
  ).not.toBeInTheDocument();
});

it("applies multiple platforms on Apply and keeps all taxonomy platforms selectable under All", () => {
  renderCases();
  openPlatforms();
  const dropdown =
    document.getElementById(
      "cases-platforms"
    )!;
  expect(
    within(dropdown).getAllByRole(
      "checkbox"
    )
  ).toHaveLength(17);
  expect(
    within(dropdown).getByRole(
      "checkbox",
      { name: "Avito" }
    )
  ).toBeEnabled();
  fireEvent.click(
    within(dropdown).getByRole(
      "checkbox",
      { name: "Wildberries" }
    )
  );
  fireEvent.click(
    within(dropdown).getByRole(
      "checkbox",
      { name: "Яндекс Маркет" }
    )
  );
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 23"
  );
  fireEvent.click(
    within(dropdown).getByRole(
      "button",
      { name: "Применить" }
    )
  );
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 8"
  );
  expect(
    new URLSearchParams(
      window.location.search
    ).getAll("platform")
  ).toEqual([
    "wildberries",
    "yandex-market"
  ]);
  expect(
    screen.getByRole("button", {
      name: "Площадки (2)"
    })
  ).toHaveAttribute(
    "aria-expanded",
    "false"
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Сбросить фильтры"
    })
  );
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 23"
  );
});

it("keeps legacy deep links, maps removed detail URLs to cards, and follows history", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=cases&category=marketplaces&platform=wildberries&case=animal-wildberries&utm_source=test"
  );
  const { onClose, onService } =
    renderCases();
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 1"
  );
  expect(
    screen.queryByRole("button", {
      name: /Подробнее/
    })
  ).not.toBeInTheDocument();
  const reviewUrl = new URL(
    screen
      .getByRole("link", {
        name: /^Отзывы\s+по\s+направлению:\s+Маркетплейсы$/
      })
      .getAttribute("href")!,
    window.location.origin
  );
  expect(
    reviewUrl.searchParams.get("modal")
  ).toBe("reviews");
  expect(
    reviewUrl.searchParams.get(
      "direction"
    )
  ).toBe("marketplaces");
  expect(
    reviewUrl.searchParams.get(
      "utm_source"
    )
  ).toBe("test");
  fireEvent.click(
    screen.getByRole("link", {
      name: /^Маркетплейсы$/
    })
  );
  expect(
    onService
  ).toHaveBeenCalledWith(
    "marketplaces"
  );
  act(() => {
    window.history.replaceState(
      null,
      "",
      "/?modal=cases&direction=content"
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    screen.getByRole("heading", {
      name: /^По\s+выбранным фильтрам кейсов пока нет$/
    })
  ).toBeInTheDocument();
  fireEvent.keyDown(
    screen.getByRole("region", {
      name: "Кейсы"
    }),
    { key: "Escape" }
  );
  expect(onClose).toHaveBeenCalledTimes(
    1
  );
});

it("closes the dropdown with Escape before closing the section", () => {
  const { onClose } = renderCases();
  openPlatforms();
  fireEvent.keyDown(
    screen.getByRole("checkbox", {
      name: "Wildberries"
    }),
    { key: "Escape" }
  );
  expect(
    screen.getByRole("button", {
      name: "Площадки"
    })
  ).toHaveAttribute(
    "aria-expanded",
    "false"
  );
  expect(
    onClose
  ).not.toHaveBeenCalled();
});

it("passes the selected empty-platform context to a request", () => {
  const { onRequest } = renderCases();
  openPlatforms();
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: "Avito"
    })
  );
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(
    screen.getByRole("heading", {
      name: /^По\s+выбранным фильтрам кейсов пока нет$/
    })
  ).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Оставить заявку: Avito"
    })
  );
  expect(
    onRequest
  ).toHaveBeenCalledWith({
    category: "marketplaces",
    platform: "avito"
  });
});

it.each([false, true])(
  "starts with three cards and adds three on every screen (mobile %p)",
  (isMobile) => {
    mobile = isMobile;
    renderCases(
      Array.from(
        { length: 13 },
        (_, index) => ({
          ...caseStudies[0],
          id: `fixture-${index}`
        })
      )
    );
    const panel =
      screen.getByRole("tabpanel");
    expect(
      within(panel).getAllByRole(
        "article"
      )
    ).toHaveLength(3);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Показать ещё"
      })
    );
    expect(
      within(panel).getAllByRole(
        "article"
      )
    ).toHaveLength(6);
  }
);

it("routes a case to its review in the catalog instead of a legacy external review link", () => {
  renderCases([
    {
      ...caseStudies.find(
        (item) =>
          item.id === "sundays-yandex"
      )!,
      reviewHref:
        "https://example.com/verified-review"
    }
  ]);
  expect(
    screen.getByRole("link", {
      name: "Отзыв: Sundays"
    })
  ).toHaveAttribute(
    "href",
    expect.stringContaining(
      "modal=reviews&direction=marketplaces&review=rev-sundays"
    )
  );
});

it("prioritizes three featured cases and reveals the complete catalogue without duplicates", () => {
  renderCases();
  const panel = screen.getByRole("tabpanel");
  expect(within(panel).getAllByRole("article").map((card) => card.id)).toEqual(catalogPresentation.featuredCases.map((id) => `case-${id}`));
  let more;
  while ((more = screen.queryByRole("button", { name: "Показать ещё" }))) {
    fireEvent.click(more);
  }
  expect(within(panel).getAllByRole("article").map((card) => card.id).sort()).toEqual(caseStudies.map((item) => `case-${item.id}`).sort());
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 23");
  fireEvent.click(screen.getByRole("tab", { name: "Маркетплейсы" }));
  expect(within(panel).getAllByRole("article")).toHaveLength(3);
});

it("reveals a deep-linked case beyond the first page and adds more from that position", () => {
  const items = Array.from({ length: 13 }, (_, index) => ({ ...caseStudies[0], id: `case-fixture-${index}` }));
  window.history.replaceState(null, "", "/?modal=cases&case=case-fixture-8");
  renderCases(items);
  expect(document.getElementById("case-case-fixture-8")).toHaveFocus();
  expect(screen.getAllByRole("article")).toHaveLength(9);
  fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
  expect(screen.getAllByRole("article")).toHaveLength(12);
});

it("retains case context and a free-text comment without a service selector", async () => {
  render(<HomeLanding />);
  fireEvent.click(screen.getByRole("button", { name: "Кейсы" }));
  const card = document.getElementById("case-sundays-yandex")!;
  fireEvent.click(within(card).getByRole("button", { name: "Хочу так же" }));
  const dialog=screen.getByRole("dialog");
  expect((within(dialog).getByLabelText("Комментарий") as HTMLTextAreaElement).value).toContain("Кейс: Sundays");
  expect(within(dialog).queryByLabelText("Услуга")).not.toBeInTheDocument();
  fireEvent.change(within(dialog).getByLabelText("Имя"), {target:{value:"Клиент"}});
  fireEvent.change(within(dialog).getByLabelText("Телефон"), {target:{value:"+79009009090"}});
  fireEvent.change(within(dialog).getByLabelText("Электронная почта"), {target:{value:"client@example.com"}});
  fireEvent.change(within(dialog).getByLabelText("Комментарий"), {target:{value:"Нужна консультация"}});
  fireEvent.click(within(dialog).getByRole("checkbox", {name:/Согласен с/}));
  await act(async()=>fireEvent.submit(within(dialog).getByRole("button",{name:"Оставить заявку →"}).closest("form")!));
  expect(sendLead).toHaveBeenCalledWith(expect.objectContaining({requestType:"service",serviceName:"Маркетплейсы",message:expect.stringContaining("Кейс: sundays-yandex")}));
  expect((sendLead as jest.Mock).mock.calls.at(-1)[0].message).toContain("Комментарий: Нужна консультация");
});

it("opens filtered cases from the About marquee and restores the view through browser history", () => {
  window.history.replaceState(null, "", "/?modal=about&direction=smm&platform=vk&case=smileking-vk&review=rev-smileking&utm_source=marquee");
  render(<HomeLanding />);
  fireEvent.click(
    within(document.getElementById("about-panel")!).getByRole("button", {
      name: "Кейсы: Wildberries"
    })
  );
  const section =
    document.getElementById(
      "cases-panel"
    )!;
  expect(
    section.closest("main")
  ).not.toBeNull();
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(
    document.body.style.overflow
  ).not.toBe("hidden");
  const filteredUrl =
    window.location.href;
  const params = new URL(filteredUrl).searchParams;
  expect(params.getAll("platform")).toEqual(["wildberries"]);
  expect(params.has("direction")).toBe(false);
  expect(params.has("case")).toBe(false);
  expect(params.has("review")).toBe(false);
  expect(params.get("utm_source")).toBe("marquee");
  fireEvent.click(
    screen.getByRole("link", {
      name: "Айхелпер"
    })
  );
  expect(
    section
  ).not.toBeInTheDocument();
  expect(
    document.getElementById("home")
  ).toBeVisible();
  act(() => {
    window.history.replaceState(
      null,
      "",
      filteredUrl
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    within(
      document.getElementById(
        "cases-panel"
      )!
    ).getByRole("status")
  ).toHaveTextContent(
    "Найдено: 1"
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Услуги"
    })
  );
  expect(
    screen.getByRole("region", {
      name: "Наши услуги"
    })
  ).toBeInTheDocument();
});

it("opens a service-filtered review list and permits resetting to all real reviews", () => {
  render(<HomeLanding />);
  fireEvent.click(
    screen.getByRole("button", {
      name: "Услуги"
    })
  );
  const card = document.getElementById(
    "service-marketplaces"
  )!;
  fireEvent.click(
    within(card).getByRole("link", {
      name: "Отзывы"
    })
  );
  const reviewsSection = within(
    document.getElementById(
      "reviews-panel"
    )!
  );
  expect(
    window.location.search
  ).toContain("direction=marketplaces");
  expect(
    reviewsSection.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 10"
  );
  fireEvent.click(
    reviewsSection.getByRole("tab", {
      name: /^Технические настройки и\s+запуск$/
    })
  );
  expect(
    window.location.search
  ).toContain("direction=it-setup");
  expect(
    screen.getByRole("heading", {
      name: /^Отзывы\s+по\s+направлению\s+готовятся\s+к\s+публикации$/
    })
  ).toBeInTheDocument();
  expect(
    reviewsSection.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 0"
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Посмотреть все отзывы"
    })
  );
  expect(
    reviewsSection.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 12"
  );
});

it("publishes supplied cases in all four directions and keeps existing Sundays links", () => {
  expect(
    caseStudies.filter(
      (item) => item.sourceRow
    )
  ).toHaveLength(23);
  expect(
    new Set(
      caseStudies.map((item) => item.id)
    ).size
  ).toBe(caseStudies.length);
  expect(
    caseStudies.filter(
      (item) =>
        item.category === "marketplaces"
    )
  ).toHaveLength(11);
  expect(
    caseStudies.filter(
      (item) => item.category === "smm"
    )
  ).toHaveLength(8);
  expect(
    caseStudies.filter(
      (item) =>
        item.category === "performance"
    )
  ).toHaveLength(2);
  expect(
    caseStudies.filter(
      (item) => item.category === "it"
    )
  ).toHaveLength(2);
  expect(
    caseStudies.find(
      (item) => item.id === "bbk-magnit"
    )
  ).toMatchObject({
    period: "3 месяца",
    platform: "magnit-market"
  });
  expect(
    caseStudies.find(
      (item) =>
        item.id === "animal-wildberries"
    )
  ).toMatchObject({
    period: "сентябрь — октябрь 2026"
  });
  expect(
    caseStudies.some(
      (item) =>
        item.id === "sundays-yandex"
    )
  ).toBe(true);
  expect(
    caseStudies.every(
      (item) => !item.reviewHref
    )
  ).toBe(true);
});

it.each([
  [
    "Соцсети и продвижение",
    8,
    "ВКонтакте"
  ],
  [
    "Перформанс-маркетинг",
    2,
    "Яндекс Директ"
  ],
  [
    "Технические настройки и запуск",
    2,
    "Яндекс Кит"
  ]
])(
  "opens newly populated direction %s",
  (name, count, platform) => {
    renderCases();
    fireEvent.click(
      screen.getByRole("tab", {
        name: (actual) =>
          actual.replace(
            /\u00a0/g,
            " "
          ) === String(name)
      })
    );
    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      `Найдено: ${count}`
    );
    expect(
      screen.queryByRole("heading", {
        name: /^По\s+выбранным фильтрам кейсов пока нет$/
      })
    ).not.toBeInTheDocument();
    openPlatforms();
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: String(platform)
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Применить" }));
    expect(
      screen
        .getByRole("tabpanel")
        .querySelectorAll("article")
        .length
    ).toBeGreaterThan(0);
  }
);

it("uses a client link only when supplied and keeps unlinked brands without an external-link hint", () => {
  renderCases([
    {
      ...caseStudies[0],
      clientHref: undefined
    },
    {
      ...caseStudies[0],
      id: "linked-brand",
      client: "Verified brand",
      clientHref:
        "https://example.com/verified-store"
    }
  ]);
  expect(
    screen.queryByRole("link", {
      name: "BBK Store"
    })
  ).not.toBeInTheDocument();
  const link = screen.getByRole(
    "link",
    { name: "Verified brand" }
  );
  expect(link).toHaveAttribute(
    "href",
    "https://example.com/verified-store"
  );
  expect(link).toHaveAttribute(
    "target",
    "_blank"
  );
  expect(link).toHaveAttribute(
    "rel",
    "noopener noreferrer"
  );
});

it("opens the complete platform directory on Team and links to filtered cases", () => {
  render(<HomeLanding />);
  fireEvent.click(screen.getByRole("button", { name: /^Направления$/ }));
  expect(screen.getByRole("heading", { name: "Работаем с площадками" })).toBeVisible();
  const list = screen.getByRole(
    "list",
    { name: "Площадки" }
  );
  expect(
    within(list).getAllByRole("button")
  ).toHaveLength(17);
  fireEvent.click(screen.getByRole("button", { name: "Приостановить движение площадок" }));
  expect(screen.getByRole("button", { name: "Возобновить движение площадок" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Все площадки" }));
  const dialog = screen.getByRole("dialog", { name: "Все площадки 17" });
  expect(within(dialog).getAllByRole("listitem")).toHaveLength(17);
  fireEvent.click(within(dialog).getByRole("button", { name: "OZON" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(window.location.search).toContain("platform=ozon");
  const cases = within(document.getElementById("cases-panel")!);
  expect(cases.queryByRole("list", { name: "Площадки" })).toBeNull();
  fireEvent.click(cases.getByRole("button", { name: "OZON" }));
  expect(cases.getAllByRole("checkbox")).toHaveLength(new Set(caseStudies.map((item) => item.platform)).size);
  expect(cases.getByRole("checkbox", { name: "OZON" })).toBeChecked();
});

it("uses the revised Megamarket metrics and uses updated Sundays facts from the latest sheet", () => {
  expect(
    caseStudies.find(
      (item) =>
        item.id === "bunker-megamarket"
    )
  ).toMatchObject({
    niche:
      "бытовая техника и электроника",
    period: "октябрь — ноябрь 2026 (1 месяц)",
    metrics: [
      {
        label: "Оборот за ноябрь",
        value: "3,8 млн ₽"
      },
      {
        label: "ДРР на рекламу",
        value: "менее 1%"
      },
      {
        label: "Подготовлено SKU",
        value: "337"
      }
    ]
  });
  expect(
    caseStudies.find(
      (item) =>
        item.id === "sundays-yandex"
    )?.metrics
  ).toHaveLength(3);
});

it.each(tariffCards)("connects the selected tariff and writes $title in the visible comment and submitted request", async (tariff) => {
  render(<ServicesSection />);
  const card = selectService(tariff.id);
  expect(within(card).getAllByRole("link").map((link) => link.textContent?.trim())).toEqual(["Кейсы", "Отзывы"]);
  expect(projectLink(card)).toHaveAttribute("href",expect.stringContaining("service="+tariff.id));
  fireEvent.click(projectLink(card));
  expect(screen.getByLabelText("Комментарий")).toHaveValue(`Услуга: ${tariff.title}`);
  fillQuoteContacts();
  await act(async () => fireEvent.submit(screen.getByRole("button", { name: "Оставить заявку →" }).closest("form")!));
  expect(sendLead).toHaveBeenCalledWith(expect.objectContaining({ tariffId: tariff.id, message: expect.stringContaining(`Комментарий: Услуга: ${tariff.title}`) }));
});

it("replaces only the previously inserted service line while keeping the client's draft", () => {
  window.history.replaceState(null, "", "/?request=1");
  render(<ServicesSection />);
  const comment = screen.getByLabelText("Комментарий");
  fireEvent.change(comment, { target: { value: "Уже продаём на двух площадках" } });
  const connect = (id: string) => {
    const card = selectService(id);
    fireEvent.click(projectLink(card));
  };
  connect("marketplaces");
  connect("marketplaces");
  expect(comment).toHaveValue("Услуга: Маркетплейсы\nУже продаём на двух площадках");
  connect("smm");
  expect(comment).toHaveValue("Услуга: Соцсети и продвижение\nУже продаём на двух площадках");
});

it("prefills the service comment when a Connect link is opened in another tab", () => {
  window.history.replaceState(null, "", "/?modal=services&service=performance#services-contacts");
  render(<ServicesSection />);
  expect(screen.getByLabelText("Комментарий")).toHaveValue("Услуга: Перформанс-маркетинг");
});

it("shows all tariffs without changing the global direction filter or losing campaign parameters", () => {
  window.history.replaceState(null, "", "/?modal=services&utm_source=test");
  render(<ServicesSection />);
  for (const { id } of tariffCards) expect(within(selectService(id)).getByRole("list")).toBeVisible();
  const card = selectService("performance");
  expect(window.location.search).toBe("?modal=services&utm_source=test");
  expect(projectLink(card)).toHaveAttribute(
    "href",
    expect.stringContaining("service=performance")
  );
  expect(projectLink(card)).toHaveAttribute("href", expect.stringContaining("utm_source=test"));
});
