import { fireEvent, render, screen } from "@testing-library/react";
import { emptyDraft, LeadRequestForm } from "@/shared/ui/lead-request-form";

jest.mock("@/shared/config/demo", () => ({ isSiteDemo: true }));

it("checks demo contacts locally without sending a lead", () => {
  const onSubmit = jest.fn();
  render(<LeadRequestForm
    draft={{ ...emptyDraft, name: "Анна", email: "test@example.com", phone: "+79009009090", consent: true }}
    status={{ type: "idle" }}
    update={jest.fn()}
    onSubmit={onSubmit}
  />);
  fireEvent.click(screen.getByRole("button", { name: "Проверить заявку" }));
  expect(screen.getByRole("status")).toHaveTextContent("Заявка не отправлена");
  expect(onSubmit).not.toHaveBeenCalled();
});
