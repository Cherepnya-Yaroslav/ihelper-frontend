export type HeaderSection =
  | "about"
  | "services"
  | "cases"
  | "reviews";

export type HeaderModalKind =
  | HeaderSection
  | "start"
  | "lead"
  | "cabinet";

export { VK_URL, MAX_URL } from "@/shared/constants/social-links";

export const headerNavItems: Array<
  | { label: string; modal: HeaderSection }
  | { label: string; href: string }
> = [
  {
    label: "Направления",
    modal: "about"
  },
  {
    label: "Услуги",
    modal: "services"
  },
  {
    label: "Кейсы",
    modal: "cases"
  },
  {
    label: "Отзывы",
    modal: "reviews"
  },
  {
    label: "Новости",
    href: "/blog"
  }
];
