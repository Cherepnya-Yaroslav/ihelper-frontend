import { fireEvent, screen, within } from "@testing-library/react";
export function openReviewPlatforms(scope: Pick<typeof screen, "getByRole"> = screen) {
  const trigger = scope.getByRole("button", { name: /^Площадки/ });
  if (trigger.getAttribute("aria-expanded") !== "true") fireEvent.click(trigger);
  return within(document.getElementById("reviews-platforms")!);
}
export function chooseReviewPlatforms(names: string[], scope: Pick<typeof screen, "getByRole"> = screen) {
  const menu = openReviewPlatforms(scope);
  for (const input of menu.getAllByRole<HTMLInputElement>("checkbox")) {
    const label = input.parentElement!.textContent!.trim();
    if (input.checked !== names.includes(label)) fireEvent.click(input);
  }
  fireEvent.click(menu.getByRole("button", { name: "Применить" }));
}
export function expectReviewPlatforms(names: string[], scope: Pick<typeof screen, "getByRole"> = screen) {
  const menu = openReviewPlatforms(scope);
  for (const input of menu.getAllByRole<HTMLInputElement>("checkbox")) {
    expect(input.checked).toBe(names.includes(input.parentElement!.textContent!.trim()));
  }
  fireEvent.click(scope.getByRole("button", { name: /^Площадки/ }));
}
