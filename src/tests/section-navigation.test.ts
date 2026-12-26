import { legacySection } from "@/shared/lib/section-navigation";

it.each([
  ["/#about", "about"],
  ["/#services-quote", "services"],
  ["/#service-logo", "services"],
  ["/#cases", "cases"],
  ["/#case-smileking-vk", "cases"],
  ["/#rev-smileking", "reviews"],
  ["/?review=rev-smileking", "reviews"],
  ["/?case=smileking-vk", "cases"],
  ["/?service=logo", "services"],
  ["/#infohub", "blog"],
  [
    "/?utm_source=test&direction=smm",
    null
  ]
])(
  "resolves previously published section URL %s",
  (href, expected) => {
    const url = new URL(
      href!,
      "https://example.test"
    );
    expect(
      legacySection(
        url.searchParams,
        url.hash
      )
    ).toBe(expected);
  }
);
