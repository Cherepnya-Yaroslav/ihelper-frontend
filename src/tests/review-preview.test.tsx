import { fireEvent, screen } from "@testing-library/react";
import { render } from "./lead-test-utils";
import { reviews, additionalReviews, caseForReview } from "@/widgets/reviews/config/catalog";
import { originalReviews } from "@/widgets/reviews/config/original-reviews";
import { ReviewsSection } from "@/widgets/reviews/ui/reviews-section";

jest.mock("@/shared/config/demo", () => ({ isSiteDemo: true }));

it("restores the seven original testimonials by new authors without inventing scope or cases", () => {
  expect(reviews).toHaveLength(19);
  expect(new Set(reviews.map(({ id }) => id)).size).toBe(19);
  expect(additionalReviews).toHaveLength(7);
  for (const review of additionalReviews) {
    const source = originalReviews.find(({ id }) => id === review.id)!;
    expect(review.quote).toBe(source.text);
    expect(review.author_name).toBe(source.name);
    expect(review.platform).toBeNull();
    expect(review.service_slug).toBeNull();
    expect(caseForReview(review)).toBeUndefined();
  }
});

it("shows demo authors on the carousel and excludes unclassified entries from service filters", () => {
  window.history.replaceState(null, "", "/?modal=reviews&review=rev-karcher&direction=smm&platform=vk");
  render(<ReviewsSection showcase onClose={jest.fn()} onService={jest.fn()} onQuote={jest.fn()} />);
  expect(screen.getByRole("article").id).toBe("rev-karcher");
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 19");
  expect(screen.queryByRole("link", { name: /Смотреть кейс/ })).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: "Маркетплейсы" }));
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 10");
  expect(screen.getByRole("article").id).not.toBe("rev-karcher");
  fireEvent.click(screen.getByRole("tab", { name: "Все направления" }));
  expect(screen.getByRole("status")).toHaveTextContent("Найдено: 19");
});
