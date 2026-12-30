import { render } from "./lead-test-utils";
import {
  act,
  fireEvent,
  screen,
  within
} from "@testing-library/react";
import { HubComparison } from "@/widgets/landing/ui/hub-comparison";
import { HomeLanding } from "@/widgets/landing/ui/home-landing";

jest.mock(
  "@/widgets/infohub/ui/infohub-preview",
  () => ({
    InfohubPreview: () => (
      <section
        id="infohub"
        aria-label="Новости"
      />
    )
  })
);

beforeEach(() => {
  window.history.replaceState(
    null,
    "",
    "/"
  );
  jest
    .spyOn(window, "scrollTo")
    .mockImplementation(() => {});
});

it("compares the original and studio backgrounds independently of the Hub link", () => {
  render(<HomeLanding />);
  const hero = within(document.getElementById("home")!);
  const banner = hero.getByRole("link", { name: "Открыть сервис Айхелпер ХАБ" });
  const slider = hero.getByRole("slider", { name: /Сравнить фото/ });
  expect(slider).toHaveValue("50");
  fireEvent.change(slider, { target: { value: "15" } });
  expect(slider).toHaveAttribute("aria-valuetext", "До обработки 15%, после обработки 85%");
  expect(slider.parentElement?.style.getPropertyValue("--hub-split")).toBe("15%");
  expect(hero.getByRole("img", { name: /Белый кроссовок|Ель в заснеженном/ })).toBeVisible();
  expect(banner).toHaveAttribute("href", "https://mp.ihelper-seller.com/");
  expect(banner).toHaveAttribute("target", "_blank");
  expect(banner).toHaveAttribute("rel", "noopener noreferrer");
});

it("changes the winter comparison at Moscow midnight on January 11, independently of KIT", () => {
  const now = Date.now();
  jest.setSystemTime(Date.parse("2027-01-10T23:59:59+03:00"));
  try {
    render(<HubComparison active initialWinter />);
    expect(screen.getByRole("img", { name: /Ель в заснеженном/ })).toBeVisible();
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByRole("img", { name: /Белый кроссовок/ })).toBeVisible();
    expect(screen.queryByRole("img", { name: /Ель в заснеженном/ })).toBeNull();
  } finally {
    jest.setSystemTime(now);
  }
});

it("shows one section at a time and preserves the popup draft between sections", async () => {
  // Keep the temporary KIT banner in its actual campaign window.
  jest.setSystemTime(new Date("2026-12-20T12:00:00+03:00"));
  render(<HomeLanding />);
  const home =
    document.getElementById("home")!;
  const services =
    document.getElementById(
      "services-panel"
    )!;
  expect(home).toBeVisible();
  expect(screen.getAllByRole("button", { name: "Оставить заявку" })).toHaveLength(1);
  expect(within(home).queryByRole("button", { name: "Оставить заявку" })).toBeNull();
  expect(screen.getByRole("complementary", {
    name: "Яндекс KIT: запуск интернет-магазина"
  })).toBeVisible();
  expect(services).not.toBeVisible();
  expect(
    document.getElementById(
      "about-panel"
    )
  ).not.toBeVisible();
  expect(
    document.getElementById(
      "cases-panel"
    )
  ).toBeNull();
  expect(
    document.getElementById(
      "reviews-panel"
    )
  ).toBeNull();
  fireEvent.click(
    screen.getByRole("button", {
      name: /^Тарифы\s+и\s+услуги$/
    })
  );
  expect(services).toBeVisible();
  expect(home).not.toBeVisible();
  expect(screen.queryByRole("complementary", {
    name: "Яндекс KIT: запуск интернет-магазина"
  })).not.toBeInTheDocument();
  expect(within(services).queryByLabelText("Имя")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Оставить заявку" }));
  fireEvent.change(
    screen.getByLabelText("Имя"),
    { target: { value: "Анна" } }
  );
  fireEvent.click(screen.getByRole("button", { name: "Закрыть: Оставить заявку" }));
  // Closing via Back is asynchronous in browsers; mirror the resulting history in jsdom.
  await act(async () => { jest.advanceTimersByTime(50); });
  fireEvent.click(
    screen.getByRole("button", {
      name: "Кейсы"
    })
  );
  expect(
    document.getElementById(
      "cases-panel"
    )
  ).toBeVisible();
  expect(services).not.toBeVisible();
  expect(home).not.toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: /Соцсети\s+и\s+продвижение/ }));
  fireEvent.click(
    screen.getByRole("button", {
      name: "Отзывы"
    })
  );
  expect(
    document.getElementById(
      "cases-panel"
    )
  ).toBeNull();
  expect(
    document.getElementById(
      "reviews-panel"
    )
  ).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Услуги"
    })
  );
  expect(
    document.getElementById(
      "reviews-panel"
    )
  ).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Оставить заявку" }));
  expect(screen.getByLabelText("Имя")).toHaveValue("Анна");
  fireEvent.click(screen.getByRole("button", { name: "Закрыть: Оставить заявку" }));
  await act(async () => { jest.advanceTimersByTime(50); });
  expect(within(services).queryByRole("group", { name: "Услуги" })).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("link", {
      name: /^Ай\s*хелпер$/
    })
  );
  expect(home).toBeVisible();
  expect(services).not.toBeVisible();
  expect(screen.getByRole("complementary", {
    name: "Яндекс KIT: запуск интернет-магазина"
  })).toBeVisible();
});

it("links Infohub to its own page with filter and campaign context", () => {
  window.history.replaceState(
    null,
    "",
    "/?modal=reviews&direction=smm&platform=vk&utm_source=navigation"
  );
  render(<HomeLanding />);
  const link = new URL(
    screen
      .getByRole("link", {
        name: "Новости"
      })
      .getAttribute("href")!,
    window.location.origin
  );
  expect(link.pathname).toBe("/blog");
  expect(
    link.searchParams.get("direction")
  ).toBe("smm");
  expect(
    link.searchParams.get("platform")
  ).toBe("vk");
  expect(
    link.searchParams.get("utm_source")
  ).toBe("navigation");
  expect(
    link.searchParams.has("modal")
  ).toBe(false);
  expect(
    document.getElementById("infohub")
  ).toBeNull();
});

it.each([
  ["/#about", "about-panel"],
  [
    "/#services-contacts",
    "services-panel"
  ],
  ["/#cases", "cases-panel"],
  ["/#reviews", "reviews-panel"],
  [
    "/?review=rev-smileking",
    "reviews-panel"
  ],
  ["/?case=smileking-vk", "cases-panel"]
])(
  "restores a separate view for legacy URL %s",
  (url, id) => {
    window.history.replaceState(
      null,
      "",
      url
    );
    render(<HomeLanding />);
    expect(
      document.getElementById(id)
    ).toBeVisible();
    expect(
      document.getElementById("home")
    ).not.toBeVisible();
    expect(screen.queryByRole("button", { name: /На\s+главную/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("complementary", {
      name: "Яндекс KIT: запуск интернет-магазина"
    })).not.toBeInTheDocument();
  }
);

it("shows the approved four About directions in a separate view without the director", () => {
  render(<HomeLanding />);
  expect(
    screen.queryByText(/академия/i)
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", {
      name: "Как начать"
    })
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: /^Направления$/
    })
  );
  const about = screen.getByRole(
    "region",
    {
      name: "Наши направления"
    }
  );
  expect(
    screen.queryByRole("dialog")
  ).not.toBeInTheDocument();
  expect(
    document.body.style.overflow
  ).not.toBe("hidden");
  expect(within(about).queryByText(/Поддерживаем плотную коммуникацию/)).not.toBeInTheDocument();
  for (const name of [
    "Маркетплейсы",
    "Реклама и соцсети",
    "Технические решения",
    "Айхелпер ХАБ"
  ]) {
    expect(
      within(about).getByRole(
        "heading",
        {
          name: (actual) =>
            actual.replace(
              /\u00a0/g,
              " "
            ) === name
        }
      )
    ).toBeInTheDocument();
  }
  expect(within(about).getAllByRole("article")).toHaveLength(4);
  for (const owner of ["Евгений Торшин", "Роман Дедов", "Данил Корнеев", "Илья Шаповалов"]) {
    expect(within(about).getByText(owner)).toBeVisible();
  }
  expect(about).not.toHaveTextContent("Михаил Кондратенко");
  expect(about).not.toHaveTextContent(
    "Уточнить:"
  );
  expect(within(about).getByRole("button", { name: "Приостановить движение площадок" })).toBeVisible();
  expect(within(about).getByRole("button", { name: "Обсудить проект" })).toBeVisible();
  expect(within(about).queryByRole("button", { name: "Оставить заявку" })).toBeNull();
  expect(
    document.getElementById(
      "about-title"
    )
  ).toHaveFocus();
});

it("preserves selected direction, platform and UTM across catalog navigation", () => {
  render(<HomeLanding />);
  window.history.replaceState(
    null,
    "",
    "/?modal=cases&direction=smm&platform=vk&utm_source=review"
  );
  act(() =>
    window.dispatchEvent(
      new PopStateEvent("popstate")
    )
  );
  fireEvent.click(
    screen.getByRole("button", {
      name: "Отзывы"
    })
  );
  const query = new URLSearchParams(
    window.location.search
  );
  expect(query.get("modal")).toBe(
    "reviews"
  );
  expect(query.get("direction")).toBe(
    "smm"
  );
  expect(query.get("platform")).toBe(
    "vk"
  );
  expect(query.get("utm_source")).toBe(
    "review"
  );
});

it.each([
  ["about", "about-panel"],
  ["services", "services-panel"],
  ["cases", "cases-panel"],
  ["reviews", "reviews-panel"]
])("keeps %s in browser history after following the home logo", async (section, id) => {
  window.history.replaceState(null, "", `/?modal=${section}&utm_source=history`);
  render(<HomeLanding />);
  expect(document.getElementById(id)).toBeVisible();

  fireEvent.click(screen.getByRole("link", { name: /^Ай\s*хелпер$/ }));
  expect(document.getElementById("home")).toBeVisible();
  expect(window.location.search).toBe("?utm_source=history");

  await act(async () => {
    window.history.back();
    jest.advanceTimersByTime(50);
  });
  expect(window.location.search).toBe(`?modal=${section}&utm_source=history`);
  expect(document.getElementById(id)).toBeVisible();
  expect(document.getElementById("home")).not.toBeVisible();

  await act(async () => {
    window.history.forward();
    jest.advanceTimersByTime(50);
  });
  expect(window.location.search).toBe("?utm_source=history");
  expect(document.getElementById("home")).toBeVisible();
  const previousSection = document.getElementById(id);
  if (previousSection) expect(previousSection).not.toBeVisible();
});

it.each(["cases", "reviews"])("does not resurrect a legacy service target after escaping %s", section => {
  window.history.replaceState(null, "", `/?modal=${section}&service=performance&tab=Маркетплейсы&Маркетплейсы=озон&utm_source=legacy#services-extra`);
  render(<HomeLanding />);
  fireEvent.keyDown(document.getElementById(`${section}-panel`)!, { key: "Escape" });
  expect(document.getElementById("home")).toBeVisible();
  expect(window.location.search).toBe("?utm_source=legacy");
  expect(window.location.hash).toBe("");

  // The history entry must still mean Home when revisited or reloaded.
  act(() => window.dispatchEvent(new PopStateEvent("popstate")));
  expect(document.getElementById("home")).toBeVisible();
  expect(document.getElementById("services-panel")).not.toBeVisible();
});

it("opens tariffs from the team in one action and keeps campaign context", () => {
  window.history.replaceState(null, "", "/?utm_source=team");
  render(<HomeLanding />);
  fireEvent.click(screen.getByRole("button", { name: "Направления" }));
  fireEvent.click(screen.getByRole("button", { name: /^Тарифы\s+и\s+услуги$/ }));
  const params = new URLSearchParams(window.location.search);
  expect(params.get("modal")).toBe("services");
  expect(params.get("utm_source")).toBe("team");
  expect(screen.getByRole("heading", { name: "Наши услуги" })).toBeVisible();
  expect(document.querySelector('[data-cursor-hint="services-cases"]')).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("separates the bonus sign-in from customer verification and hides the promotion in sections", () => {
  render(<HomeLanding />);
  const promo = screen.getByRole("link", { name: /2\s*000 бонусов/ });
  expect(promo).toHaveAttribute("href", "https://mp.ihelper-seller.com/?promo=BONUS2000");
  expect(promo).toHaveAttribute("target", "_blank");
  expect(screen.queryByRole("link", { name: "Верификация клиента" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Кейсы" }));
  expect(promo).not.toBeInTheDocument();
  const cases = within(document.getElementById("cases-panel")!);
  expect(cases.getByRole("button", { name: "Все площадки" })).toBeVisible();
  expect(cases.getAllByRole("article")).toHaveLength(23);
  expect(cases.queryByRole("button", { name: "Следующие кейсы" })).toBeNull();
  expect(cases.getByRole("link", { name: "Отзыв: Sundays" })).toBeVisible();
});
