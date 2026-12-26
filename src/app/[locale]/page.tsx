import { HomeLanding } from "@/widgets/landing";
import { isKitPromoActive } from "@/shared/lib/kit-promo";
import { WINTER_BANNER_END } from "@/widgets/landing/config/winter";
import type { Metadata } from "next";

// Evaluate expiry per request, including requests made after a cached build was published.
export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ modal?: string }> }): Promise<Metadata> {
  const { modal } = await searchParams;
  const titles: Record<string, string> = { about: "Направления", services: "Услуги", cases: "Кейсы клиентов", reviews: "Отзывы клиентов" };
  return modal && titles[modal] ? { title: titles[modal], ...(modal === "about" ? { description: "Направления работы Айхелпера — маркетплейсы, развитие брендов, реклама и автоматизация." } : {}) } : { title: "Айхелпер — сопровождение электронной торговли" };
}

export default function RootPage() {
  return <HomeLanding initialKitPromoVisible={isKitPromoActive()} initialWinter={Date.now() < WINTER_BANNER_END} />;
}
