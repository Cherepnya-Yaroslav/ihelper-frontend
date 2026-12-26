import { render } from "./lead-test-utils";
jest.mock("@/shared/styles/page-typography.module.css", () => ({ document: "document" }));
import { fireEvent, screen, within } from "@testing-library/react";
import { LayoutHeader } from "@/widgets/layout/ui/layout-header";
import PartnersPage from "@/app/[locale]/partners/page";
import { LayoutFooter } from "@/widgets/layout/ui/layout-footer";
import { ClientBrand } from "@/shared/ui/client-brand";
import { kitAdvertising } from "@/widgets/layout/config/promo";
import { offers, serviceGroups, tariffCards } from "@/widgets/services/config/services";
import { catalogCategories } from "@/widgets/cases/config/catalog";

it("shows the advertising identity only when the home promotion is enabled", () => {
  const view = render(<LayoutHeader showPromo />);
  const promo = screen.getByRole("complementary", { name: "Яндекс KIT: запуск интернет-магазина" });
  expect(within(promo).getByText("Реклама")).toBeVisible();
  for (const value of Object.values(kitAdvertising)) expect(promo).toHaveTextContent(value);
  expect(within(promo).getByRole("img", { name: "Яндекс KIT" })).toHaveAttribute("src", "/img/platforms/yandex-kit-current.svg");
  view.rerender(<LayoutHeader showPromo={false} />);
  expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
});

it("keeps the same approved tariff names in forms, directions and catalog cards", () => {
  for (const tariff of tariffCards) {
    expect(offers.find((offer) => offer.id === tariff.id)?.name).toBe(tariff.title);
    expect(serviceGroups.find((group) => group.id === tariff.direction)?.title).toBe(tariff.title);
    expect(catalogCategories.find((category) => category.id === tariff.direction)?.serviceName).toBe(tariff.title);
  }
});

it("links to an embedded partner page with the three original destinations", () => {
  const view=render(<LayoutFooter />);
  expect(screen.getByRole("link", {name:"Партнёрские сервисы"})).toHaveAttribute("href", "/partners");
  expect(screen.queryByRole("navigation", {name:"Ссылки в подвале"})).not.toBeInTheDocument();
  view.unmount();
  render(<PartnersPage />);
  expect(screen.getByRole("heading",{name:"Партнёрские сервисы",level:1})).toBeInTheDocument();
  const links = screen.getAllByRole("link", { name: /Перейти на сайт сервиса ↗/ });
  expect(links).toHaveLength(3);
  const partnerOffers = offers.filter(offer => offer.type === "Партнёрская ссылка" && offer.href);
  expect(links.map(link => link.getAttribute("href"))).toEqual(partnerOffers.map(offer => offer.href));
  for (const link of links) {
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("keeps the footer free of the technical suffix and the redundant top action", () => {
  render(<LayoutFooter />);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).queryByRole("button", { name: "Наверх" })).toBeNull();
  expect(footer).not.toHaveTextContent("63y2lu7ieougy2dkВ");
  expect(within(footer).getByRole("link", { name: "Правовая информация" })).toBeVisible();
});

it("replaces a failed logo with initials while showing the brand name once", () => {
  const { container } = render(<ClientBrand name="Витамин Онлайн" logoSrc="/missing.svg" />);
  fireEvent.error(container.querySelector("img")!);
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getAllByText("Витамин Онлайн")).toHaveLength(1);
  expect(screen.getByText("ВО")).toHaveAttribute("aria-hidden", "true");
});

it("lists the four main-site documents once and keeps requisites in contacts only", async () => {
  const { default: DocumentsPage } = await import("@/app/[locale]/documents/page");
  render(<DocumentsPage />);
  for (const path of ["privacy", "personal-data", "cookies", "offer"]) {
    expect(document.querySelectorAll(`main a[href="/documents/${path}"]`)).toHaveLength(1);
  }
  expect(document.querySelector("main")).toHaveTextContent("ИНН 9703201483");
  expect(document.querySelector("main")).toHaveTextContent("ОГРН 1257700000910");
  expect(document.querySelector("footer")).not.toHaveTextContent(/9703201483|1257700000910/);
  expect(screen.queryByRole("heading", { name: "Документы по сервисам" })).not.toBeInTheDocument();
});

it("copies the selected registration number and explains how to copy it if access is denied", async () => {
  const { default: DocumentsPage } = await import("@/app/[locale]/documents/page");
  const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const writeText = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("Denied"));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    render(<DocumentsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Скопировать ИНН" }));
    expect(await screen.findByText("Скопировано")).toBeVisible();
    expect(writeText).toHaveBeenLastCalledWith("9703201483");
    fireEvent.click(screen.getByRole("button", { name: "Скопировать ОГРН" }));
    expect(await screen.findByText(/скопируйте вручную/)).toBeVisible();
    expect(writeText).toHaveBeenLastCalledWith("1257700000910");
  } finally {
    if (original) Object.defineProperty(navigator, "clipboard", original);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});
