import { offers } from "@/widgets/services/config/services";
import { caseStudies } from "@/widgets/cases/config/catalog";
import { reviews } from "@/widgets/reviews/config/catalog";
import sourceCases from "@/widgets/cases/config/case-studies.json";
import sourceReviews from "@/widgets/reviews/config/reviews.json";

it("preserves customer quotes, catalog identities, prices and all numeric case results", () => {
  expect(reviews.map(item => item.quote)).toEqual(sourceReviews.map(item => item.quote));
  expect(reviews.map(item => item.id)).toEqual(sourceReviews.map(item => item.id));
  expect(caseStudies.map(item => item.metrics)).toEqual(sourceCases.map(item => item.metrics));
  expect(caseStudies.map(item => item.id)).toEqual(sourceCases.map(item => item.id));
  expect(offers.find(item => item.id === "smm")?.name).toBe("Соцсети и продвижение");
  expect(offers.find(item => item.id === "smm")?.price).toBe("150 000 ₽ за 1 бренд / проект");
  expect(offers.find(item => item.id === "product-seo")?.price).toBe("25 ₽ за оформление карточки");
});
