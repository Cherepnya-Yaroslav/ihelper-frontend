import { render } from "./lead-test-utils";
import {
  fireEvent,
  screen
} from "@testing-library/react";
import Link from "next/link";
import { LayoutNavigation } from "@/widgets/layout/ui/layout-navigation";

describe("LayoutNavigation", () => {
  it("opens the mobile drawer when a modal handler is available", () => {
    const onOpenModal = jest.fn();

    render(
      <LayoutNavigation onOpenModal={onOpenModal} />
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Открыть меню"
      })
    );

    expect(onOpenModal).not.toHaveBeenCalled();
    expect(screen.getByText("Направления")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Верификация клиента" })
    ).not.toBeInTheDocument();
  });

  it("keeps the mobile drawer fallback without a modal handler", () => {
    render(<LayoutNavigation />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Открыть меню"
      })
    );

    expect(screen.getByText("Направления")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Закрыть меню"
      })
    ).toBeInTheDocument();
  });

  it("keeps keyboard focus in the portal and restores the menu button on Escape", () => {
    render(<LayoutNavigation />);
    fireEvent.click(
      screen.getByRole("button", { name: "Открыть меню" })
    );
    const closeButton = screen.getByRole("button", { name: "Закрыть меню" });
    const firstLink = screen.getByRole("link", { name: /^Направления$/ });
    expect(firstLink).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(closeButton).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("link", { name: "info@ihelper-team.com" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeButton).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.getElementById("mobile-navigation")).toBeNull();
    expect(screen.getByRole("button", { name: "Открыть меню" })).toHaveFocus();
  });

  it("keeps the drawer on tablet widths and closes at the actual desktop breakpoint", () => {
    render(<>
      <header><nav><Link href="/blog">Desktop navigation target</Link></nav></header>
      <LayoutNavigation />
    </>);
    fireEvent.click(
      screen.getByRole("button", { name: "Открыть меню" })
    );
    const width = jest.replaceProperty(window, "innerWidth", 820);
    fireEvent(window, new Event("resize"));
    expect(document.getElementById("mobile-navigation")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    width.replaceValue(991);
    fireEvent(window, new Event("resize"));
    expect(document.getElementById("mobile-navigation")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("button", { name: "Закрыть меню" })).toHaveFocus();
    width.replaceValue(992);
    fireEvent(window, new Event("resize"));
    expect(document.getElementById("mobile-navigation")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByRole("link", { name: "Desktop navigation target" })).toHaveFocus();
  });

  it("closes the mobile drawer on browser history navigation and restores scrolling", () => {
    document.body.style.overflow = "scroll";
    const { unmount } = render(<LayoutNavigation />);
    try {
      fireEvent.click(screen.getByRole("button", { name: "Открыть меню" }));
      expect(document.body.style.overflow).toBe("hidden");

      fireEvent(window, new PopStateEvent("popstate"));

      expect(document.getElementById("mobile-navigation")).toBeNull();
      expect(document.body.style.overflow).toBe("scroll");
      expect(screen.getByRole("button", { name: "Открыть меню" })).toHaveFocus();
    } finally {
      unmount();
      document.body.style.overflow = "";
    }
  });
});
