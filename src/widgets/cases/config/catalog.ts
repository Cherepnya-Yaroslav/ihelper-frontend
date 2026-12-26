import { serviceNames } from "@/shared/lib/service-names";
import caseData from "./case-studies.json";
import type { ServiceId } from "@/widgets/services/config/services";
export const categories = [
  {
    id: "marketplaces",
    label: serviceNames.marketplaces,
    serviceName: serviceNames.marketplaces,
    serviceId: "marketplaces"
  },
  {
    id: "performance",
    label: serviceNames.performance,
    serviceName: serviceNames.performance,
    serviceId: "performance"
  },
  {
    id: "smm",
    label: serviceNames.smm,
    serviceName: serviceNames.smm,
    serviceId: "smm"
  },
  {
    id: "it",
    label: serviceNames.it,
    serviceName: serviceNames.it,
    serviceId: "it"
  }
] as const satisfies readonly {
  id: string;
  label: string;
  serviceName: string;
  serviceId: ServiceId;
}[];
/** Shared public direction labels; URL and WordPress aliases are resolved separately. */
export const catalogCategories = categories.map((category) => ({
  ...category,
  label: serviceNames[category.id],
  serviceName: serviceNames[category.id]
}));
export type CategoryId =
  (typeof categories)[number]["id"];
/** Categories/platforms from the specification; all supplied rows imported on 04.12.2026. */
export const platforms = [
  {
    id: "wildberries",
    name: "Wildberries",
    category: "marketplaces"
  },
  {
    id: "ozon",
    name: "OZON",
    category: "marketplaces"
  },
  {
    id: "yandex-market",
    name: "Яндекс Маркет",
    category: "marketplaces"
  },
  {
    id: "megamarket",
    name: "Мегамаркет",
    category: "marketplaces"
  },
  {
    id: "magnit-market",
    name: "Магнит Маркет",
    category: "marketplaces"
  },
  {
    id: "sportmaster",
    name: "Спортмастер",
    category: "marketplaces"
  },
  {
    id: "mvideo-eldorado",
    name: "М.Видео — Эльдорадо",
    category: "marketplaces"
  },
  {
    id: "avito",
    name: "Avito",
    category: "marketplaces"
  },
  {
    id: "lamoda",
    name: "Lamoda",
    category: "marketplaces"
  },
  {
    id: "vseinstrumenti",
    name: "ВсеИнструменты.ру",
    category: "marketplaces"
  },
  {
    id: "yandex-direct",
    name: "Яндекс Директ",
    category: "performance"
  },
  {
    id: "vk-ads",
    name: "VK Реклама",
    category: "performance"
  },
  {
    id: "vk",
    name: "ВКонтакте",
    category: "smm"
  },
  {
    id: "dzen",
    name: "Дзен",
    category: "smm"
  },
  {
    id: "vk-video",
    name: "VK Видео",
    category: "smm"
  },
  {
    id: "rutube",
    name: "Rutube",
    category: "smm"
  },
  {
    id: "yandex-kit",
    name: "Яндекс Кит",
    category: "it"
  }
] as const;
export type PlatformId =
  (typeof platforms)[number]["id"];
export interface CaseStudy {
  id: string;
  title: string;
  category: CategoryId;
  platform: PlatformId;
  client: string;
  niche?: string;
  /** Confirmed store/community URL only; omitted when not supplied. */
  clientHref?: string;
  period?: string;
  logoSrc?: string;
  logoSource?: string;
  sourceLinks?: string[];
  metricNotes?: string[];
  sourceRow?: number;
  /** Only confirmed customer-specific review URLs; HTML mock links are not sources. */
  reviewHref?: string;
  metrics: {
    label: string;
    value: string;
  }[];
  summary: string;
  details?: {
    before?: string;
    actions: string[];
    after: string;
  };
}
/** Complete supplied case sheet, including updated Sundays; legacy IDs remain stable. */
export const caseStudies: CaseStudy[] = (caseData as CaseStudy[]).map(item => ({
  ...item,
  summary: item.summary
    .replace("push-уведомления", "уведомления приложения")
    .replace("доработали SEO карточек", "доработали карточки для поиска")
}));

/** Public IDs from the supplied HTML concepts, alongside previously published URLs. */
export function resolveCaseId(
  id: string | null
): string | undefined {
  if (!id) return;
  const aliases: Record<
    string,
    string
  > = {
    "sundays-ym": "sundays-yandex",
    "bbk-ym": "bbk-yandex",
    "mebel24-ym": "mebel24-yandex",
    "bonecrusher-ym":
      "bonecrusher-yandex",
    "profi-hobby-ym":
      "profi-hobby-yandex",
    "vitamin-online-ym":
      "vitamin-online-yandex",
    "lite-mobile-ym":
      "lite-mobile-yandex",
    "smileking-vk": "smileking-vk-video"
  };
  return aliases[id] ?? id;
}
