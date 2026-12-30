import { render } from "./lead-test-utils";
import {
  screen
} from "@testing-library/react";
import RootPage from "@/app/[locale]/page";

jest.mock(
  "@/widgets/infohub/ui/infohub-preview",
  () => ({
    InfohubPreview: () => (
      <section id="infohub" />
    )
  })
);

describe("RootPage", () => {
  it("renders the home landing content", () => {
    render(<RootPage />);

    expect(
      screen.getByRole("heading", {
        name: /Консалтинг и\s+операционное сопровождение/
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Айхелпер академия"
      )
    ).not.toBeInTheDocument();
  });

  it("hides the account entry by default", () => {
    render(<RootPage />);

    expect(
      document.querySelector(
        'header a[aria-label="Верификация клиента"]'
      )
    ).not.toBeInTheDocument();
  });
});
