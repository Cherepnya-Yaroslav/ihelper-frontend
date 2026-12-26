import Link from "next/link";
import {
  render,
  screen
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { htmlTypography } from "@/shared/lib/html-typography";
import {
  keepWordsTogether,
  keepSiteWordsTogether,
  withSiteTypography,
  withTypography
} from "@/shared/lib/typography";

it("keeps complete amounts, units and address references together only on opted-in pages", () => {
  const text = "900 000 ₽; 32,4 млн ₽; 174 700; 2 042 SKU; 45 шт.; д. 8 стр. 1; ст. 6; № 152-ФЗ";
  const formatted = keepSiteWordsTogether(text);
  expect(formatted).toBe("900\u00a0000\u00a0₽; 32,4\u00a0млн\u00a0₽; 174\u00a0700; 2\u00a0042\u00a0SKU; 45\u00a0шт.; д.\u00a08 стр.\u00a01; ст.\u00a06; №\u00a0152-ФЗ");
  expect(keepSiteWordsTogether(formatted)).toBe(formatted);
  expect(keepWordsTogether("Цена 50 000 ₽")).toBe("Цена 50 000 ₽");
  expect(htmlTypography("<p>Цена 50 000 ₽</p>")).toBe("<p>Цена 50 000 ₽</p>");
  expect(keepSiteWordsTogether("https://example.ru/2026/01?q=50%20SKU")).toBe("https://example.ru/2026/01?q=50%20SKU");
});

it("formats page copy without changing input values, links or protected content", () => {
  render(withSiteTypography(<div>
    <p data-testid="price">Не менее 50 000 ₽</p>
    <Link href="/catalog?price=50000">Каталог</Link>
    <input aria-label="Сумма" defaultValue="50 000 ₽" />
    <code>50 000 ₽</code>
  </div>));
  expect(screen.getByTestId("price").textContent).toBe("Не\u00a0менее 50\u00a0000\u00a0₽");
  expect(screen.getByRole("textbox")).toHaveValue("50 000 ₽");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/catalog?price=50000");
  expect(screen.getByText("50 000 ₽").tagName).toBe("CODE");
});

it("keeps Cyrillic short words and initials together without changing word contents", () => {
  expect(
    keepWordsTogether(
      "В магазине и в каталоге для клиентов, М. Кондратенко"
    )
  ).toBe(
    "В\u00a0магазине и\u00a0в\u00a0каталоге для\u00a0клиентов, М.\u00a0Кондратенко"
  );
  const prose =
    "Плотное сотрудничество с площадками и команда под задачи тарифов";
  expect(
    keepWordsTogether(
      keepWordsTogether(prose)
    )
  ).toBe(keepWordsTogether(prose));
  expect(
    keepWordsTogether(
      "Сайт, макет, вопрос; https://example.com/?a=1&b=2"
    )
  ).toBe(
    "Сайт, макет, вопрос; https://example.com/?a=1&b=2"
  );
});

it("formats dynamic React children and inline boundaries while preserving links and editable values", () => {
  render(
    withTypography(
      <div>
        <p data-testid="copy">
          Тарифы и услуги для{" "}
          <Link href="/blog?direction=smm">
            магазина
          </Link>
        </p>
        <input
          aria-label="Контакт"
          defaultValue="Иван и Анна"
        />
        <pre>Код и текст</pre>
        <div
          contentEditable
          suppressContentEditableWarning
        >
          Текст в редакторе
        </div>
        <span lang="en">
          A shop in Moscow
        </span>
      </div>
    )
  );
  expect(
    screen.getByTestId("copy")
      .textContent
  ).toBe(
    "Тарифы и\u00a0услуги для\u00a0магазина"
  );
  expect(
    screen.getByRole("link")
  ).toHaveAttribute(
    "href",
    "/blog?direction=smm"
  );
  expect(
    screen.getByRole("textbox")
  ).toHaveValue("Иван и Анна");
  expect(
    screen.getByText("Код и текст")
      .textContent
  ).toBe("Код и текст");
  expect(
    screen.getByText(
      "Текст в редакторе"
    ).textContent
  ).toBe("Текст в редакторе");
  expect(
    screen.getByText("A shop in Moscow")
      .textContent
  ).toBe("A shop in Moscow");
});

it("emits nonbreaking spaces in server output, with no after-hydration DOM patch", () => {
  expect(
    renderToStaticMarkup(
      withTypography(
        <h2>
          Работа с площадками и
          контентом
        </h2>
      )
    )
  ).toBe(
    "<h2>Работа с\u00a0площадками и\u00a0контентом</h2>"
  );
});

it("formats article text while leaving HTML attributes and code examples intact", () => {
  const html =
    '<p>Новости для <a href="/blog?x=и в" title="Текст с пробелами">каталоге</a> и обновления</p><code>код и текст</code><pre>текст в примере</pre>';
  expect(htmlTypography(html)).toBe(
    '<p>Новости для\u00a0<a href="/blog?x=и в" title="Текст с пробелами">каталоге</a> и\u00a0обновления</p><code>код и текст</code><pre>текст в примере</pre>'
  );
});
