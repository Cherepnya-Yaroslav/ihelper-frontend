import { chooseReviewPlatforms, expectReviewPlatforms, openReviewPlatforms } from "./utils/platform-filter";
import {
  act,
  fireEvent,
  render,
  screen,
  within
} from "@testing-library/react";
import { CasesCatalog } from "@/widgets/cases/ui/cases-catalog";
import { ReviewsSection } from "@/widgets/reviews/ui/reviews-section";
import {
  caseStudies,
  platforms
} from "@/widgets/cases/config/catalog";
import { reviewForCase, reviews } from "@/widgets/reviews/config/catalog";
import { resolveServiceId } from "@/widgets/services/config/services";
import { relevantPlatforms } from "@/shared/lib/catalog-filters";
import {
  readSiteFilters,
  sectionHref
} from "@/shared/lib/site-filters";

beforeEach(() => {
  window.history.replaceState(
    null,
    "",
    "/?modal=cases&utm_source=cascade"
  );
});
const caseCallbacks = {
  onClose: jest.fn(),
  onRequest: jest.fn(),
  onService: jest.fn()
};
const reviewCallbacks = {
  onClose: jest.fn(),
  onService: jest.fn(),
  onQuote: jest.fn()
};
function openPlatforms() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /^Площадки/
    })
  );
  return within(
    document.getElementById(
      "cases-platforms"
    )!
  );
}

it("uses the declared platform taxonomy and confirmed cross-direction content without hiding empty known platforms", () => {
  expect(
    relevantPlatforms("all")
  ).toHaveLength(17);
  expect(
    relevantPlatforms(
      "marketplaces"
    ).map((p) => p.id)
  ).toContain("avito");
  expect(
    relevantPlatforms(
      "performance"
    ).map((p) => p.id)
  ).toEqual([
    "yandex-market",
    "yandex-direct",
    "vk-ads"
  ]);
  expect(
    relevantPlatforms("smm").map(
      (p) => p.id
    )
  ).toEqual([
    "vk",
    "dzen",
    "vk-video",
    "rutube"
  ]);
});

it("cascades case options, preserves Apply and Reset, and removes an incompatible URL platform on history navigation", () => {
  render(
    <CasesCatalog {...caseCallbacks} />
  );
  const all = openPlatforms();
  expect(
    all.getAllByRole("checkbox")
  ).toHaveLength(17);
  expect(
    all.getByRole("checkbox", {
      name: "Avito"
    })
  ).toBeEnabled();
  fireEvent.click(
    all.getByRole("checkbox", {
      name: "Дзен"
    })
  );
  fireEvent.click(
    all.getByRole("button", {
      name: "Применить"
    })
  );
  expect(
    window.location.search
  ).toContain("platform=dzen");
  fireEvent.click(
    screen.getByRole("tab", {
      name: "Маркетплейсы"
    })
  );
  expect(
    window.location.search
  ).not.toContain("platform=");
  const marketplaceOptions =
    openPlatforms();
  expect(
    marketplaceOptions.getAllByRole(
      "checkbox"
    )
  ).toHaveLength(10);
  expect(
    marketplaceOptions.queryByRole(
      "checkbox",
      { name: "Дзен" }
    )
  ).not.toBeInTheDocument();
  fireEvent.click(
    marketplaceOptions.getByRole(
      "checkbox",
      { name: "OZON" }
    )
  );
  expect(
    window.location.search
  ).not.toContain("platform=");
  fireEvent.click(
    marketplaceOptions.getByRole(
      "button",
      { name: "Применить" }
    )
  );
  expect(
    window.location.search
  ).toContain("platform=ozon");
  act(() => {
    window.history.replaceState(
      null,
      "",
      "/?modal=cases&direction=smm&platform=ozon&platform=dzen&utm_source=cascade"
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    window.location.search
  ).not.toContain("platform=ozon");
  expect(
    window.location.search
  ).toContain("platform=dzen");
  expect(
    window.location.search
  ).toContain("utm_source=cascade");
  const smmOptions = openPlatforms();
  expect(
    smmOptions.getAllByRole("checkbox")
  ).toHaveLength(4);
  expect(
    smmOptions.getByRole("checkbox", {
      name: "Дзен"
    })
  ).toBeChecked();
  fireEvent.click(
    smmOptions.getByRole("button", {
      name: "Сбросить"
    })
  );
  expect(
    window.location.search
  ).not.toContain("platform=");
  expect(
    screen.getByRole("tab", {
      name: /^Соцсети\s+и\s+продвижение$/
    })
  ).toHaveAttribute(
    "aria-selected",
    "true"
  );
});

it("cascades review platforms, resets incompatible selections, and retains the confirmed performance/Market association", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&direction=smm&platform=ozon&utm_source=cascade"
  );
  render(
    <ReviewsSection
      {...reviewCallbacks}
    />
  );
  expectReviewPlatforms([]);
  expect(window.location.search).not.toContain("platform=ozon");
  let menu = openReviewPlatforms();
  expect(menu.getAllByRole("checkbox")).toHaveLength(4);
  chooseReviewPlatforms(["Дзен"]);
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 0");
  fireEvent.click(screen.getByRole("tab", { name: "Перформанс-маркетинг" }));
  expectReviewPlatforms([]);
  menu = openReviewPlatforms();
  expect(menu.getByRole("checkbox", { name: "Яндекс Маркет" })).toBeInTheDocument();
  expect(menu.queryByRole("checkbox", { name: "Дзен" })).not.toBeInTheDocument();
  chooseReviewPlatforms(["Яндекс Маркет"]);
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 1");
  fireEvent.click(screen.getByRole("tab", { name: "Все отзывы" }));
  expect(openReviewPlatforms().getAllByRole("checkbox")).toHaveLength(platforms.length);
});

it("links all 23 cases to the exact review or direction, preserving campaign parameters and clearing stale targets", () => {
  render(
    <CasesCatalog {...caseCallbacks} />
  );
  while (
    screen.queryByRole("button", {
      name: "Показать ещё"
    })
  ) {
    fireEvent.click(
      screen.getByRole("button", {
        name: "Показать ещё"
      })
    );
  }
  for (const item of caseStudies) {
    const card =
      document.getElementById(
        `case-${item.id}`
      )!;
    const linked = reviewForCase(
      item.id
    );
    const hasDirection = reviews.some((review) => resolveServiceId(review.service_slug) === item.category);
    const link = within(card).getByRole(
      "link",
      {
        name: linked
          ? `Отзыв: ${item.client}`
          : hasDirection ? /Отзывы по направлению/ : "Отзывы клиентов"
      }
    );
    const destination = new URL(
      link.getAttribute("href")!,
      window.location.origin
    );
    expect(
      destination.searchParams.get(
        "modal"
      )
    ).toBe("reviews");
    expect(
      destination.searchParams.get(
        "direction"
      )
    ).toBe(hasDirection ? item.category : null);
    expect(
      destination.searchParams.get(
        "review"
      )
    ).toBe(linked?.id ?? null);
    expect(
      destination.searchParams.get(
        "case"
      )
    ).toBeNull();
    expect(
      destination.searchParams.get(
        "platform"
      )
    ).toBe(
      linked
        ? (platforms.find(
            (entry) =>
              entry.name ===
              linked.platform
          )?.id ?? null)
        : null
    );
    expect(
      destination.searchParams.get(
        "utm_source"
      )
    ).toBe("cascade");
  }
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(
    document.getElementById(
      "case-vollwerk-dzen"
    )
  ).toHaveTextContent("Vollwerk");
  expect(
    document.getElementById(
      "case-lite-mobile-yandex-kit"
    )
  ).toHaveTextContent(
    "Запуск интернет-магазина на Яндекс KIT с витриной на 9 287 товаров"
  );
});

it("shows supplied author names without review ratings or case conclusions", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews"
  );
  render(
    <ReviewsSection
      {...reviewCallbacks}
    />
  );
  let more;
  while ((more = screen.queryByRole("button", { name: "Показать ещё" }))) {
    fireEvent.click(more);
  }
  const publishedCases = new Map([
    ["rev-mebel24", "mebel24-yandex"],
    ["rev-sundays", "sundays-yandex"],
    ["rev-bbk-yandex", "bbk-yandex"],
    ["rev-smileking", "smileking-vk-video"]
  ]);
  expect(screen.getAllByRole("link", { name: "Смотреть кейс →" })).toHaveLength(publishedCases.size);
  for (const card of screen.getAllByRole("article")) {
    const link = within(card).queryByRole("link", { name: "Смотреть кейс →" });
    const id = publishedCases.get(card.id);
    if (id) expect(link).toHaveAttribute("href", expect.stringContaining(`case=${id}`));
    else expect(link).toBeNull();
    expect(
      card.querySelector("footer p")
    ).toBeNull();
  }
  expect(screen.queryByText("Уточнить оценку")).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/Оценка/)).not.toBeInTheDocument();
  expect(
    screen.getByText("Людмила")
  ).toBeVisible();
});

it("does not move focus to an embedded case while a different section is selected", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&case=sundays-yandex"
  );
  const scroll = jest.spyOn(
    HTMLElement.prototype,
    "scrollIntoView"
  );
  render(
    <CasesCatalog
      {...caseCallbacks}
      embedded
    />
  );
  expect(document.activeElement).toBe(
    document.body
  );
  expect(scroll).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("button", {
      name: /^←\s+На\s+главную$/
    })
  ).not.toBeInTheDocument();
});

it("does not move focus to an embedded review while a different section is selected", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=cases&review=rev-maxler"
  );
  const scroll = jest.spyOn(
    HTMLElement.prototype,
    "scrollIntoView"
  );
  render(
    <ReviewsSection
      {...reviewCallbacks}
      embedded
    />
  );
  expect(document.activeElement).toBe(
    document.body
  );
  expect(scroll).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("button", {
      name: /^←\s+На\s+главную$/
    })
  ).not.toBeInTheDocument();
});

it("sets its own URL section when changing filters in the common page", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&utm_source=embedded"
  );
  const view = render(
    <CasesCatalog
      {...caseCallbacks}
      embedded
    />
  );
  fireEvent.click(
    screen.getByRole("tab", {
      name: "Маркетплейсы"
    })
  );
  expect(
    new URL(
      window.location.href
    ).searchParams.get("modal")
  ).toBe("cases");
  expect(
    new URL(
      window.location.href
    ).searchParams.get("utm_source")
  ).toBe("embedded");
  view.unmount();
  render(
    <ReviewsSection
      {...reviewCallbacks}
      embedded
    />
  );
  fireEvent.click(
    screen.getByRole("tab", {
      name: /^Соцсети\s+и\s+продвижение$/
    })
  );
  expect(
    new URL(
      window.location.href
    ).searchParams.get("modal")
  ).toBe("reviews");
  expect(
    new URL(
      window.location.href
    ).searchParams.get("utm_source")
  ).toBe("embedded");
});

it.each(["cases", "reviews"] as const)(
  "fully resets legacy marketplace filters in %s, including after history navigation",
  (section) => {
    window.history.replaceState(
      null,
      "",
      `/?modal=${section}&tab=Маркетплейсы&Маркетплейсы=озон&utm_source=legacy`
    );
    render(
      section === "cases" ? (
        <CasesCatalog {...caseCallbacks} />
      ) : (
        <ReviewsSection {...reviewCallbacks} />
      )
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Сбросить фильтры" })
    );
    const params = new URLSearchParams(window.location.search);
    expect(params.get("tab")).toBeNull();
    expect(params.get("Маркетплейсы")).toBeNull();
    expect(params.get("utm_source")).toBe("legacy");
    act(() => window.dispatchEvent(new PopStateEvent("popstate")));
    expect(
      screen.getByRole("tab", {
        name: section === "cases" ? "Все кейсы" : "Все отзывы"
      })
    ).toHaveAttribute("aria-selected", "true");
    expect(readSiteFilters(window.location.search)).toEqual({
      direction: "all",
      platform: "all",
      platforms: []
    });
  }
);

it.each([
  [
    "/?modal=cases&case=smileking-vk&utm_source=target",
    "smm",
    "Соцсети и продвижение",
    "vk-video",
    "VK Видео"
  ],
  [
    "/?modal=cases&case=sundays-ym&utm_source=target",
    "marketplaces",
    "Маркетплейсы",
    "yandex-market",
    "Яндекс Маркет"
  ],
  [
    "/?modal=reviews&review=rev-smileking&utm_source=target",
    "smm",
    "Соцсети и продвижение",
    "vk",
    "ВКонтакте"
  ]
])(
  "restores the same case, review and Infоhub context from legacy target URL %s",
  (
    url,
    direction,
    label,
    platform,
    name
  ) => {
    window.history.replaceState(
      null,
      "",
      url
    );
    render(
      <>
        <CasesCatalog
          {...caseCallbacks}
          embedded
        />
        <ReviewsSection
          {...reviewCallbacks}
          embedded
        />
      </>
    );
    const cases = within(
      document.getElementById(
        "cases-panel"
      )!
    );
    const reviews = within(
      document.getElementById(
        "reviews-panel"
      )!
    );
    expect(
      cases.getByRole("tab", {
        name: (name) => name.replace(/\u00a0/g, " ") === label
      })
    ).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(
      reviews.getByRole("tab", {
        name: (name) => name.replace(/\u00a0/g, " ") === label
      })
    ).toHaveAttribute(
      "aria-selected",
      "true"
    );
    fireEvent.click(
      cases.getByRole("button", {
        name: /^Площадки/
      })
    );
    expect(
      cases.getByRole("checkbox", {
        name
      })
    ).toBeChecked();
    expectReviewPlatforms([name], reviews);
    const shared = readSiteFilters(
      window.location.search
    );
    expect(shared).toEqual({
      direction,
      platform,
      platforms: [platform]
    });
    const infohub = new URL(
      sectionHref(
        "blog",
        window.location.search
      ),
      window.location.origin
    );
    expect(
      infohub.searchParams.get(
        "direction"
      )
    ).toBe(direction);
    expect(
      infohub.searchParams.get(
        "platform"
      )
    ).toBe(platform);
    expect(
      infohub.searchParams.get(
        "utm_source"
      )
    ).toBe("target");
    expect(
      infohub.searchParams.has(
        "case"
      ) ||
        infohub.searchParams.has(
          "review"
        )
    ).toBe(false);
  }
);
