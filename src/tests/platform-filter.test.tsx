import { fireEvent, render, screen, within } from "@testing-library/react";
import { PlatformFilter } from "@/shared/ui/platform-filter";
import { platforms, type PlatformId } from "@/widgets/cases/config/catalog";

const options = [
  { id: "ozon" as const, name: "Ozon" },
  { id: "wildberries" as const, name: "Wildberries" }
];

describe("mobile platform picker", () => {
  beforeEach(() => {
    const media = window.matchMedia("screen");
    jest.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...media,
      matches: query === "(max-width: 991px)"
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([true, false])("keeps the picker anchored without locking the page and restores focus after applying (catalog=%s)", (catalog) => {
    const onChange = jest.fn();
    const { container } = render(
      <>
        <PlatformFilter id="platforms" catalog={catalog} options={platforms} value={[]} onChange={onChange} />
        <button>Хочу так же</button>
        <div className="cookie-notice">Принять</div>
      </>
    );
    const trigger = screen.getByRole("button", { name: catalog ? "Все площадки" : "Площадки" });
    fireEvent.click(trigger);
    const menu = screen.getByRole("group", { name: catalog ? "Все площадки" : "Площадки" });
    expect(trigger).toHaveAttribute("aria-controls", menu.id);
    expect(container).toContainElement(menu);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(container.inert).not.toBe(true);
    expect(document.body.style.overflow).not.toBe("hidden");
    const panel = within(menu);
    expect(panel.getAllByRole("checkbox")).toHaveLength(platforms.length);
    fireEvent.click(panel.getByRole("checkbox", { name: "Дзен" }));
    fireEvent.click(panel.getByRole("checkbox", { name: "Яндекс Кит" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(panel.getByRole("button", { name: "Применить" }));
    expect(onChange).toHaveBeenCalledWith(["dzen", "yandex-kit"]);
    expect(menu).not.toBeInTheDocument();
    expect(container.inert).not.toBe(true);
    expect(document.body.style.overflow).not.toBe("hidden");
    expect(trigger).toHaveFocus();
  });

  it("cancels the draft when the user taps outside or goes back", () => {
    const onChange = jest.fn();
    render(<PlatformFilter id="platforms" options={options} value={[]} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Площадки" });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("checkbox", { name: "Ozon" }));
    fireEvent.pointerDown(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(screen.getByRole("checkbox", { name: "Ozon" })).not.toBeChecked();
    fireEvent.popState(window);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("discards a cancelled selection and resets the applied selection explicitly", () => {
    const onChange = jest.fn();
    render(<PlatformFilter id="platforms" options={options} value={["ozon"]} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: "Площадки (1)" });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("checkbox", { name: "Wildberries" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    expect(screen.getByRole("checkbox", { name: "Wildberries" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Ozon" })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Сбросить" }));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(trigger).toHaveFocus();
  });
});

it("keeps the desktop dropdown inline without locking the page", () => {
  const { container } = render(<PlatformFilter id="desktop-platforms" options={options} value={[]} onChange={jest.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Площадки" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(container).toContainElement(screen.getByRole("group", { name: "Выберите площадки" }));
  expect(document.body.style.overflow).not.toBe("hidden");
});

it("keeps an unfinished platform selection when the parent refreshes unchanged filters", () => {
  const onChange = jest.fn();
  const props = { id: "platform-draft", options, onChange };
  const { rerender } = render(<PlatformFilter {...props} value={["ozon"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Площадки (1)" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Wildberries" }));

  rerender(<PlatformFilter {...props} value={["ozon"]} />);

  expect(screen.getByRole("checkbox", { name: "Wildberries" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Площадки (1)" })).toHaveAttribute("aria-expanded", "true");
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(onChange).toHaveBeenCalledWith(["ozon", "wildberries"]);
});

it("discards the draft when browser navigation actually changes selected platforms", () => {
  const props = { id: "platform-history", options, onChange: jest.fn() };
  const { rerender } = render(<PlatformFilter {...props} value={["ozon"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Площадки (1)" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Wildberries" }));

  rerender(<PlatformFilter {...props} value={[]} />);

  expect(screen.getByRole("button", { name: "Площадки" })).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Площадки" }));
  expect(screen.getByRole("checkbox", { name: "Ozon" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Wildberries" })).not.toBeChecked();
});

it("treats a reordered selection as unchanged and keeps the open draft", () => {
  const props = { id: "platform-order", options, onChange: jest.fn() };
  const { rerender } = render(<PlatformFilter {...props} value={["ozon", "wildberries"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Площадки (2)" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Ozon" }));

  rerender(<PlatformFilter {...props} value={["wildberries", "ozon"] as PlatformId[]} />);

  expect(screen.getByRole("checkbox", { name: "Ozon" })).not.toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Wildberries" })).toBeChecked();
});

it("discards an unfinished selection when navigation changes the available platforms", () => {
  const onChange = jest.fn();
  const props = { id: "platform-direction", onChange };
  const { rerender } = render(<PlatformFilter {...props} options={options} value={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Площадки" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Wildberries" }));

  rerender(<PlatformFilter {...props} options={options.slice(0, 1)} value={[]} />);

  expect(screen.getByRole("button", { name: "Площадки" })).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Площадки" }));
  expect(screen.queryByRole("checkbox", { name: "Wildberries" })).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Ozon" })).not.toBeChecked();
  expect(onChange).not.toHaveBeenCalled();
});
