import { render } from "./lead-test-utils";
import { chooseReviewPlatforms, expectReviewPlatforms } from "./utils/platform-filter";
import {
  act,
  fireEvent,
  screen,
  within
} from "@testing-library/react";
import { ReviewsSection } from "@/widgets/reviews/ui/reviews-section";
import catalogPresentation from "@/shared/config/catalog-presentation.json";
import {
  reviews,
  reviewForCase,
  caseForReview
} from "@/widgets/reviews/config/catalog";
import { HomeLanding } from "@/widgets/landing/ui/home-landing";
import { caseStudies } from "@/widgets/cases/config/catalog";
import { CasesCatalog } from "@/widgets/cases/ui/cases-catalog";
import {
  resolveServiceId,
  serviceGroups
} from "@/widgets/services/config/services";
jest.mock(
  "@/widgets/infohub/ui/infohub-preview",
  () => ({ InfohubPreview: () => null })
);

beforeEach(() => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&utm_source=review-test"
  );
  jest
    .spyOn(window, "scrollTo")
    .mockImplementation(() => {});
});
const setup = (items = reviews) => {
  const callbacks = {
    onClose: jest.fn(),
    onService: jest.fn(),
    onQuote: jest.fn()
  };
  render(
    <ReviewsSection {...callbacks} items={items} />
  );
  return callbacks;
};
const cardFor = (name: string) =>
  screen.getByRole("article", {
    name: `Отзыв: ${name}`
  });
const showAllReviews = () => {
  let more;
  while ((more = screen.queryByRole("button", { name: "Показать ещё" }))) {
    fireEvent.click(more);
  }
};

it("publishes all supplied quotes, preserves three approved reviews, and never invents ratings/authors", () => {
  setup();
  expect(
    screen.getAllByRole("article")
  ).toHaveLength(3);
  expect(screen.getAllByRole("article").map((card) => card.id)).toEqual(catalogPresentation.featuredReviews);
  showAllReviews();
  expect(screen.getAllByRole("article")).toHaveLength(12);
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 12"
  );
  expect(
    reviews.filter((r) => r.sourceRow)
  ).toHaveLength(9);
  for (const review of reviews) {
    const card = cardFor(
      review.company_name
    );
    expect(
      within(card).getByText(
        review.quote
      )
    ).toBeVisible();
    const linked = caseForReview(review);
    const link = within(card).queryByRole("link", { name: "Смотреть кейс →" });
    if (linked) {
      const url = new URL(link!.getAttribute("href")!, window.location.href);
      expect(url.searchParams.get("case")).toBe(linked.id);
      expect(url.searchParams.get("modal")).toBe("cases");
      expect(url.searchParams.get("platform")).toBe(linked.platform);
      expect(url.searchParams.get("utm_source")).toBe("review-test");
    } else {
      expect(link).not.toBeInTheDocument();
    }
    expect(
      within(card).queryByRole("link", {
        name: /^Перейти\s+к\s+услуге\s+→$/
      })
    ).not.toBeInTheDocument();
    if (review.sourceRow) {
      expect(review.rating).toBeNull();
      expect(
        review.author_name
      ).toBe(review.company_name === "Мебель24" ? "Людмила" : null);
      expect(
        within(card).queryByLabelText(
          /Оценка/
        )
      ).not.toBeInTheDocument();
      expect(
        within(card).queryByText(
          "Уточнить оценку"
        )
      ).not.toBeInTheDocument();
      expect(
        within(card).queryByText("Уточнить должность")
      ).not.toBeInTheDocument();
      if (review.id === "rev-mebel24") {
        expect(
          within(card).getByText(
            "Людмила"
          )
        ).toBeVisible();
      }
    } else {
      expect(
        within(card).getByText(
          review.author_name!
        )
      ).toBeVisible();
      expect(
        within(card).getByText(
          review.author_role!
        )
      ).toBeVisible();
      expect(
        within(card).queryByLabelText(
          /Оценка/
        )
      ).not.toBeInTheDocument();
    }
    if (review.clientHref)
      expect(
        within(card).getByRole("link", {
          name: new RegExp(
            review.company_name
          )
        })
      ).toHaveAttribute(
        "href",
        review.clientHref
      );
  }
});

it.each(serviceGroups)(
  "accepts public slug, legacy ID and Russian service name for $id",
  (group) => {
    for (const value of [
      group.id,
      group.slug,
      group.title
    ])
      expect(
        resolveServiceId(value)
      ).toBe(group.id);
  }
);

it("shares four direction tabs, supports keyboard, preserves campaign parameters and restores history", () => {
  setup();
  expect(
    screen.getAllByRole("tab")
  ).toHaveLength(5);
  fireEvent.click(
    screen.getByRole("tab", {
      name: "Перформанс-маркетинг"
    })
  );
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 1"
  );
  expect(
    screen.getByText(
      "Александр Коростелев"
    )
  ).toBeVisible();
  chooseReviewPlatforms(["Яндекс Маркет"]);
  expect(
    window.location.search
  ).toContain("platform=yandex-market");
  const filtered = window.location.href;
  fireEvent.click(
    screen.getByRole("tab", {
      name: "Все отзывы"
    })
  );
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 11"
  );
  expect(
    window.location.search
  ).toContain("utm_source=review-test");
  act(() => {
    window.history.replaceState(
      null,
      "",
      filtered
    );
    window.dispatchEvent(
      new PopStateEvent("popstate")
    );
  });
  expect(
    screen.getByRole("tab", {
      name: "Перформанс-маркетинг"
    })
  ).toHaveAttribute(
    "aria-selected",
    "true"
  );
  expectReviewPlatforms(["Яндекс Маркет"]);
  fireEvent.keyDown(
    screen.getByRole("tab", {
      name: "Перформанс-маркетинг"
    }),
    { key: "ArrowRight" }
  );
  expect(
    screen.getByRole("tab", {
      name: /^Соцсети\s+и\s+продвижение$/
    })
  ).toHaveFocus();
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 1"
  );
  expect(
    screen.getByRole("link", {
      name: "SmileKing"
    })
  ).toBeVisible();
});

it.each([
  ["ozon", "OZON"],
  ["wildberries", "Wildberries"]
])(
  "keeps an empty %s platform filter after URL synchronization and direct entry",
  (id, name) => {
    const callbacks = {
      onClose: jest.fn(),
      onService: jest.fn(),
      onQuote: jest.fn()
    };
    const view = render(
      <ReviewsSection {...callbacks} />
    );
    chooseReviewPlatforms([name]);
    expect(window.location.search).toContain(`platform=${id}`);
    act(() => window.dispatchEvent(new PopStateEvent("popstate")));
    expectReviewPlatforms([name]);
    expect(screen.getByRole("status")).toHaveTextContent("Найдено: 0");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.getByRole("heading", { name: /^По\s+выбранным фильтрам отзывов пока нет$/ })).toBeVisible();
    view.unmount();
    render(<ReviewsSection {...callbacks} />);
    expectReviewPlatforms([name]);
    expect(screen.getByRole("status")).toHaveTextContent("Найдено: 0");
    fireEvent.click(screen.getByRole("button", { name: "Посмотреть все отзывы" }));
    expectReviewPlatforms([]);
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(window.location.search).not.toContain("platform=");
    expect(window.location.search).toContain("utm_source=review-test");
  }
);

it("restores empty and populated filters from history popstate URL changes", () => {
  setup();
  chooseReviewPlatforms(["OZON"]);
  const emptyUrl = window.location.href;
  chooseReviewPlatforms(["ВКонтакте"]);
  const populatedUrl = window.location.href;
  for (const [url, name, count] of [[emptyUrl, "OZON", 0], [populatedUrl, "ВКонтакте", 1]] as const) {
    act(() => { window.history.replaceState(null, "", url); window.dispatchEvent(new PopStateEvent("popstate")); });
    expectReviewPlatforms([name]);
    expect(screen.getByRole("status")).toHaveTextContent(`Найдено: ${count}`);
  }
});

it("retains service and quote destinations without advertising an unpublished case", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&direction=mp-management"
  );
  const callbacks = setup();
  showAllReviews();
  expect(
    screen.getByRole("status")
  ).toHaveTextContent(
    "Найдено: 10"
  );
  const card = cardFor(
    reviews[0].company_name
  );
  fireEvent.click(
    within(card).getByRole("link", {
      name: (name) =>
        name.replace(/\u00a0/g, " ") ===
        reviews[0].service_title
    })
  );
  expect(
    callbacks.onService
  ).toHaveBeenCalledWith(
    "marketplaces"
  );
  expect(within(card).queryByRole("link", { name: "Смотреть кейс →" })).toBeNull();
  fireEvent.click(
    screen.getByRole("link", {
      name: "Оставить заявку"
    })
  );
  expect(
    callbacks.onQuote
  ).toHaveBeenCalledWith(
    "marketplaces"
  );
});

it("matches brand AND platform, accepts explicit IDs and keeps BBK's two channels separate", () => {
  expect(
    reviewForCase("bbk-magnit")
  ).toBeUndefined();
  expect(
    reviewForCase("bbk-yandex")
      ?.company_name
  ).toBe("ТД ББК");
  expect(
    reviewForCase("sundays-yandex")
      ?.company_name
  ).toBe("Sundays");
  expect(
    reviewForCase("mebel24-yandex")
      ?.company_name
  ).toBe("Мебель24");
  expect(
    reviewForCase("smileking-vk-video")
      ?.company_name
  ).toBe("SmileKing");
  expect(
    caseStudies.filter((c) =>
      reviewForCase(c.id)
    )
  ).toHaveLength(4);
  for (const review of reviews) {
    const linked =
      caseForReview(review);
    if (linked)
      expect(
        reviewForCase(linked.id)?.id
      ).toBe(review.id);
  }
});

it("links a case to the full linked quote in the inline reviews section", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=cases&utm_source=review-test&platform=dzen&case=sundays-yandex"
  );
  const item = caseStudies.find(
    (c) => c.id === "sundays-yandex"
  )!;
  const view = render(
    <CasesCatalog
      onClose={jest.fn()}
      onRequest={jest.fn()}
      onService={jest.fn()}
      items={[item]}
    />
  );
  // The stale platform from the previous catalogue must not leak into the destination.
  const trigger = screen.getByRole(
    "link",
    { name: "Отзыв: Sundays" }
  );
  const href =
    trigger.getAttribute("href")!;
  expect(href).toContain(
    "modal=reviews"
  );
  expect(href).toContain(
    "review=rev-sundays"
  );
  expect(href).toContain(
    "utm_source=review-test"
  );
  expect(href).not.toMatch(
    /platform=dzen|case=/
  );
  expect(
    new URL(
      href,
      window.location.origin
    ).searchParams.get("platform")
  ).toBe("yandex-market");
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  view.unmount();
  window.history.pushState(
    null,
    "",
    href
  );
  setup();
  expect(
    within(
      cardFor("Sundays")
    ).getByText(
      reviewForCase(item.id)!.quote
    )
  ).toBeVisible();
  expect(
    cardFor("Sundays")
  ).toHaveFocus();
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
});

it("focuses a linked review and restores its direction", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&review=rev-maxler"
  );
  setup();
  expect(
    screen.getByRole("tab", {
      name: "Маркетплейсы"
    })
  ).toHaveAttribute(
    "aria-selected",
    "true"
  );
  expect(
    cardFor("MAXLER")
  ).toHaveFocus();
});

it("opens a separate review view and restores navigation focus on Escape", () => {
  window.history.replaceState(
    null,
    "",
    "/"
  );
  render(<HomeLanding />);
  const trigger = screen.getByRole(
    "button",
    { name: "Отзывы" }
  );
  fireEvent.click(trigger);
  jest
    .spyOn(trigger, "getClientRects")
    .mockReturnValue([
      { width: 100, height: 20 }
    ] as unknown as DOMRectList);
  const section = screen.getByRole(
    "region",
    {
      name: "Отзывы"
    }
  );
  expect(
    section.closest("main")
  ).not.toBeNull();
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(trigger).toHaveAttribute(
    "aria-expanded",
    "true"
  );
  expect(
    within(section).queryByRole(
      "button",
      { name: /^←\s+На\s+главную$/ }
    )
  ).not.toBeInTheDocument();
  expect(within(section).getByRole("heading", { name: "Отзывы клиентов" })).toBeVisible();
  expect(within(section).getAllByRole("article")).toHaveLength(1);
  expect(within(section).getByRole("button", { name: "Все площадки" })).toBeVisible();
  expect(within(section).queryByText("Оставить заявку")).toBeNull();
  fireEvent.keyDown(
    within(section).getByRole("tab", {
      name: "Все направления"
    }),
    { key: "Escape" }
  );
  expect(
    screen.queryByRole("region", {
      name: "Отзывы"
    })
  ).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});

it("shows quotes without separate headlines and Mebel24's supplied author only once", () => {
  setup();
  showAllReviews();
  for (const review of reviews) {
    expect(within(cardFor(review.company_name)).queryByRole("heading")).not.toBeInTheDocument();
  }
  const furniture = cardFor("Мебель24");
  expect(within(furniture).getAllByText("Людмила")).toHaveLength(1);
  expect(furniture.querySelector("blockquote")).not.toHaveTextContent("Людмила");
});

it("reveals three more reviews per click, preserves every record and resets pagination with filters", () => {
  setup();
  for (const count of [6, 9, 12]) {
    fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
    expect(screen.getAllByRole("article")).toHaveLength(count);
    expect(screen.getByRole("status")).toHaveTextContent("Найдено: 12");
  }
  expect(screen.queryByRole("button", { name: "Показать ещё" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("article").map((card) => card.id).sort()).toEqual(reviews.map((review) => review.id).sort());
  fireEvent.click(screen.getByRole("tab", { name: "Маркетплейсы" }));
  expect(screen.getAllByRole("article")).toHaveLength(3);
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 10");
  fireEvent.click(screen.getByRole("tab", { name: "Все отзывы" }));
  expect(screen.getAllByRole("article")).toHaveLength(3);
});

it("reveals and focuses a deep-linked review beyond the first page and immediately adds more on request", () => {
  const items = Array.from({ length: 13 }, (_, index) => ({ ...reviews[0], id: `review-fixture-${index}` }));
  window.history.replaceState(null, "", "/?modal=reviews&review=review-fixture-8");
  setup(items);
  expect(document.getElementById("review-fixture-8")).toHaveFocus();
  expect(screen.getAllByRole("article")).toHaveLength(9);
  fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
  expect(screen.getAllByRole("article")).toHaveLength(12);
  fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
  expect(screen.getAllByRole("article")).toHaveLength(13);
  act(() => {
    window.history.pushState(null, "", "/?modal=reviews");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect(screen.getAllByRole("article")).toHaveLength(3);
});

describe("review showcase", () => {
  const setupShowcase = () => {
    render(
      <ReviewsSection showcase onClose={jest.fn()} onService={jest.fn()} onQuote={jest.fn()} />
    );
    return within(screen.getByRole("region", { name: "Отзывы" }));
  };

  const tick = () => act(() => { jest.advanceTimersByTime(8_000); });
  const mockViewport = (width: number) => {
    const media = window.matchMedia("screen");
    jest.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...media,
      matches: width <= Number(query.match(/max-width: (\d+)px/)?.[1])
    }));
  };

  it("includes the supplied author and role on the badge without duplicating them in the quote", () => {
    mockViewport(390);
    const section = setupShowcase();
    const article = within(section.getByRole("region", { name: "Отзывы клиентов" }));
    expect(section.getByRole("article")).not.toHaveTextContent("Александр Коростелев");
    expect(section.queryByRole("button", { name: "Следующий отзыв" })).toBeNull();
    expect(article.getByText("Александр Коростелев")).toBeInTheDocument();
    expect(article.getByText("Руководитель направления")).toBeInTheDocument();
    fireEvent.click(section.getByRole("button", { name: "Отзыв 2 из 12" }));
    expect(section.getByRole("article")).not.toHaveTextContent("Александр Коростелев");
  });

  it.each([320, 390, 844])("keeps the current review while scrolling at %ipx until playback is restarted", width => {
    mockViewport(width);
    const section = setupShowcase();
    fireEvent.scroll(window);
    tick();
    expect(section.getByRole("button", { name: "Отзыв 2 из 12" })).toHaveAttribute("aria-current", "true");
    jest.replaceProperty(window, "scrollY", 182);
    fireEvent.scroll(window);
    tick();
    tick();
    expect(section.getByRole("button", { name: "Отзыв 2 из 12" })).toHaveAttribute("aria-current", "true");
    fireEvent.click(section.getByRole("button", { name: "Включить автопрокрутку отзывов" }));
    tick();
    expect(section.getByRole("button", { name: "Отзыв 3 из 12" })).toHaveAttribute("aria-current", "true");
  });

  it("pauses mobile autoplay on reading, manual selection, swipe, and filtering", () => {
    mockViewport(390);
    const section = setupShowcase();
    const resume = () => fireEvent.click(section.getByRole("button", { name: "Включить автопрокрутку отзывов" }));
    fireEvent.pointerDown(section.getByRole("article"), { pointerType: "touch" });
    tick();
    expect(section.getByRole("button", { name: "Отзыв 1 из 12" })).toHaveAttribute("aria-current", "true");
    resume();
    fireEvent.click(section.getByRole("button", { name: "Отзыв 2 из 12" }));
    tick();
    expect(section.getByRole("button", { name: "Отзыв 2 из 12" })).toHaveAttribute("aria-current", "true");
    resume();
    const stage = section.getByRole("region", { name: "Отзывы клиентов" });
    fireEvent.touchStart(stage, { touches: [{ clientX: 60, clientY: 80 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 160, clientY: 76 }] });
    tick();
    expect(section.getByRole("button", { name: "Отзыв 1 из 12" })).toHaveAttribute("aria-current", "true");
    resume();
    fireEvent.click(section.getByRole("button", { name: "Все направления" }));
    fireEvent.click(section.getByRole("button", { name: "Маркетплейсы" }));
    tick();
    expect(section.getByRole("button", { name: "Отзыв 1 из 10" })).toHaveAttribute("aria-current", "true");
  });

  it("keeps desktop autoplay after scrolling and manual navigation", () => {
    mockViewport(1440);
    const section = setupShowcase();
    jest.replaceProperty(window, "scrollY", 182);
    fireEvent.scroll(window);
    fireEvent.click(section.getByRole("button", { name: "Следующий отзыв" }));
    tick();
    expect(section.getByText("03 / 12")).toBeVisible();
  });

  it("shows the full linked review inline and stays paused on the requested review", () => {
    window.history.replaceState(null, "", "/?modal=reviews&review=rev-mebel24");
    const section = setupShowcase();
    tick();
    expect(section.getByRole("button", { name: "Включить автопрокрутку отзывов" })).toBeVisible();
    const card = within(cardFor("Мебель24"));
    const name = "Смотреть кейс →";
    const href = card.getByRole("link", { name }).getAttribute("href");
    expect(href).toContain("case=mebel24-yandex");
    expect(card.queryByRole("button", { name: "Читать целиком" })).toBeNull();
    expect(section.getByRole("article")).toHaveTextContent("Спасибо за продуктивное сотрудничество!");
    expect(screen.queryByRole("dialog")).toBeNull();
    tick();
    expect(section.getByRole("article").id).toBe("rev-mebel24");
  });

  it("shows each badge once and retains all four linked projects in a single view", () => {
    const section = setupShowcase();
    expect(section.getAllByRole("heading", { name: "Отзывы клиентов" })).toHaveLength(1);
    expect(section.queryByRole("button", { name: "Показать ещё" })).toBeNull();
    const seen: string[] = [];
    let links = 0;
    for (let i = 0; i < reviews.length; i++) {
      const current = section.getByRole("article");
      const review = reviews.find(({ id }) => id === current.id)!;
      expect(current).toHaveTextContent(review.quote);
      expect(section.queryByRole("button", { name: "Читать целиком" })).toBeNull();
      seen.push(current.id);
      const link = section.queryByRole("link", { name: /Смотреть кейс/ });
      const project = caseForReview(review);
      if (project) {
        expect(link).toHaveAttribute("href", expect.stringContaining("case=" + project.id));
        links++;
      } else {
        expect(link).toBeNull();
      }
      fireEvent.click(section.getByRole("button", { name: "Следующий отзыв" }));
    }
    expect(seen.sort()).toEqual(reviews.map((item) => item.id).sort());
    expect(links).toBe(4);
    expect(section.getByText("01 / 12")).toBeVisible();
    fireEvent.click(section.getByRole("button", { name: "Предыдущий отзыв" }));
    expect(section.getByText("12 / 12")).toBeVisible();
  });

  it("focuses a linked review, clears its target on navigation and preserves campaign context", () => {
    window.history.replaceState(null, "", "/?modal=reviews&review=rev-biopuzzles&utm_source=test");
    const section = setupShowcase();
    expect(document.getElementById("rev-biopuzzles")).toHaveFocus();
    expect(section.getByRole("status")).toHaveTextContent("Найдено: 10");
    fireEvent.click(section.getByRole("button", { name: "Предыдущий отзыв" }));
    expect(section.getByRole("article").id).not.toBe("rev-biopuzzles");
    expect(window.location.search).not.toContain("review=");
    fireEvent.click(section.getByRole("button", { name: "Сбросить фильтры" }));
    expect(section.getByText("01 / 12")).toBeVisible();
    expect(window.location.search).toContain("utm_source=test");
  });

  it("rotates every eight seconds and respects a manual pause across filter changes", () => {
    const section = setupShowcase();
    expect(section.getByText("01 / 12")).toBeVisible();
    tick();
    expect(section.getByText("02 / 12")).toBeVisible();
    fireEvent.click(section.getByRole("button", { name: "Остановить автопрокрутку отзывов" }));
    tick();
    expect(section.getByText("02 / 12")).toBeVisible();
    fireEvent.click(section.getByRole("tab", { name: "Маркетплейсы" }));
    tick();
    expect(section.getByText("01 / 10")).toBeVisible();
    fireEvent.click(section.getByRole("button", { name: "Включить автопрокрутку отзывов" }));
    tick();
    expect(section.getByText("02 / 10")).toBeVisible();
  });

  it("turns once per horizontal wheel gesture and lets vertical scrolling through", () => {
    const section = setupShowcase();
    const stage = section.getByRole("region", { name: "Отзывы клиентов" });
    expect(fireEvent.wheel(stage, { deltaX: 18, deltaY: 60 })).toBe(true);
    expect(fireEvent.wheel(stage, { deltaX: 90, ctrlKey: true })).toBe(true);
    expect(section.getByText("01 / 12")).toBeVisible();
    for (const deltaX of [24, 23, 68, 21, 12]) fireEvent.wheel(stage, { deltaX });
    expect(section.getByText("02 / 12")).toBeVisible();
    fireEvent.wheel(stage, { deltaX: -55 });
    expect(section.getByText("01 / 12")).toBeVisible();
  });

  it("supports keyboard and touch, pauses for keyboard focus and avoids unrelated platform reviews", () => {
    const section = setupShowcase();
    const next = section.getByRole("button", { name: "Следующий отзыв" });
    act(() => next.focus());
    tick();
    expect(section.getByText("01 / 12")).toBeVisible();
    fireEvent.keyDown(next, { key: "ArrowRight" });
    expect(section.getByText("02 / 12")).toBeVisible();
    fireEvent.touchStart(next, { touches: [{ clientX: 40, clientY: 10 }] });
    fireEvent.touchEnd(next, { changedTouches: [{ clientX: 145, clientY: 12 }] });
    expect(section.getByText("01 / 12")).toBeVisible();
    fireEvent.click(section.getByRole("button", { name: "Все площадки" }));
    fireEvent.click(section.getByRole("checkbox", { name: "ВКонтакте" }));
    fireEvent.click(section.getByRole("button", { name: "Применить" }));
    expect(section.getByRole("article").id).toBe("rev-smileking");
    expect(section.queryByRole("button", { name: "Следующий отзыв" })).toBeNull();
    expect(section.getByRole("status")).toHaveTextContent("Найдено: 1");
  });

  it("starts paused when users prefer reduced motion and keeps the selected brand on screen", () => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    jest.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...media, matches: query === "(prefers-reduced-motion: reduce)"
    }));
    const section = setupShowcase();
    tick();
    expect(section.getByText("01 / 12")).toBeVisible();
    expect(section.getByRole("button", { name: "Включить автопрокрутку отзывов" })).toBeVisible();
    fireEvent.click(section.getByRole("tab", { name: "Перформанс-маркетинг" }));
    expect(section.getByRole("article").id).toBe("rev-velostrana");
    expect(section.getByRole("status")).toHaveTextContent("Найдено: 1");
  });
});
