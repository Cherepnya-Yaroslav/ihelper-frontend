import { serviceNames } from "@/shared/lib/service-names";
import offersData from "./offers.json";

/** Prices and partner URLs: Pyrus 393135075, attachment 469622886, Лист1 A2:G16.
 * SMM unit: consolidated site TZ, section 2.3 (brand / project). */
// Translate display labels, preserving the supplied source and stable offer IDs.
export const offers = offersData.map(offer => ({
  ...offer,
  // The HUB discount for marketplace management is not available yet.
  price: offer.id === "marketplaces"
    ? offer.price.split(" (")[0]
    : offer.price.replaceAll("iHelperHUB", "Айхелпер ХАБ"),
  category: offer.category.replace("SMM и соцсети", "Соцсети"),
  name: (serviceNames[offer.id as keyof typeof serviceNames] ?? offer.name)
    .replace("SMM (продвижение в соцсетях)", "Продвижение в соцсетях")
    .replace("Оформление и SEO карточки товара", "Оформление карточки товара для поиска")
    .replace("IT-специалиста", "технического специалиста"),
  description: offer.description.replace("SEO-описание", "описание для поиска")
}));
export type Offer =
  (typeof offers)[number];
export const serviceGroups = [
  {
    id: "marketplaces",
    slug: "mp-management",
    startPrice: 100000,
    summary:
      "Персональный менеджер, остатки и поставки, цены, реклама и акции на маркетплейсе.",
    title: serviceNames.marketplaces,
    kind: "Тариф",
    icon: "store",
    accents: [
      "Wildberries",
      "Ozon",
      "Яндекс Маркет",
      "Мегамаркет"
    ],
    offerIds: ["marketplaces"]
  },
  // Consolidated TZ, section 2.1: marketplace → performance → SMM.
  {
    id: "performance",
    slug: "performance",
    startPrice: 50000,
    summary:
      "Семантика, креативы, запуск и оптимизация рекламных кампаний, аналитика и отчётность.",
    title: serviceNames.performance,
    kind: "Тариф",
    icon: "target",
    accents: [
      "Яндекс Директ",
      "Google Ads",
      "Таргетинг"
    ],
    offerIds: ["performance"]
  },
  {
    id: "smm",
    slug: "smm-social",
    startPrice: 150000,
    summary:
      "Персональный менеджер; сообщество VK и витрина Ozon; ежедневные посты и клипы с цифровой наклейкой товара; кросс-постинг и VK AdBlogger.",
    title: serviceNames.smm,
    kind: "Тариф",
    icon: "social",
    accents: [
      "VK",
      "Дзен",
      "Кросс-постинг"
    ],
    offerIds: ["smm"]
  },
  {
    id: "content",
    slug: "catalog-seo",
    startPrice: 25,
    summary:
      "Оформление карточек и описания для поиска, перенос и синхронизация товарного каталога между площадками.",
    title: "Карточки для поиска и каталог",
    kind: "Разовые услуги",
    icon: "catalog",
    accents: ["Айхелпер ХАБ"],
    offerIds: [
      "product-seo",
      "catalog-transfer"
    ]
  },
  {
    id: "media",
    slug: "visual-video",
    startPrice: 90,
    summary:
      "Инфографика для карточек товаров и генерация видео в ИИ-студии Айхелпер ХАБ.",
    title: "Инфографика и видеоконтент",
    kind: "Разовые услуги",
    icon: "video",
    accents: ["Айхелпер ХАБ"],
    offerIds: ["infographics", "video"]
  },
  {
    id: "branding",
    slug: "branding",
    startPrice: 3000,
    summary:
      "Разработка логотипа с тремя вариантами и исходниками, баннеры под форматы площадок.",
    title:
      "Брендинг: логотипы и баннеры",
    kind: "Разовые услуги",
    icon: "design",
    accents: ["Креативный дизайн"],
    offerIds: ["logo", "banner"]
  },
  {
    id: "audit",
    slug: "audit",
    startPrice: 15000,
    summary:
      "Анализ кабинета селлера, точки роста и консультации по развитию магазина.",
    title: "Аналитика и консультации",
    kind: "Разовая услуга",
    icon: "audit",
    accents: ["Экспертность"],
    offerIds: ["audit", "consultation"]
  },
  {
    id: "it",
    slug: "it-setup",
    startPrice: 3500,
    summary:
      "Настройка интеграций и кабинетов, поддержка технического специалиста.",
    title: serviceNames.it,
    kind: "Разовые услуги",
    icon: "automation",
    accents: ["Автоматизация"],
    offerIds: ["it-support"]
  },
  {
    id: "yandex",
    slug: "yandex-services",
    startPrice: 0,
    summary:
      "Подключение Яндекс Пэй, Яндекс Доставки и Яндекс Кит по партнёрским ссылкам.",
    title: "Сервисы Яндекса",
    kind: "Партнёрские сервисы",
    icon: "partners",
    accents: [
      "Яндекс Пэй",
      "Яндекс Доставка",
      "Яндекс Кит"
    ],
    offerIds: [
      "yandex-pay",
      "yandex-delivery",
      "yandex-kit"
    ]
  }
] as const;
export type ServiceGroup =
  (typeof serviceGroups)[number];
export type ServiceId =
  ServiceGroup["id"];
export type ServiceSlug =
  ServiceGroup["slug"];

/** Public offer cards are separate from legacy service directions and URL aliases. */
export type ServiceCardData = {
  id: string;
  direction: ServiceId;
  image: ServiceId;
  kind:
    | "Тариф"
    | "Айхелпер ХАБ"
    | "Брендинг"
    | "Аналитика"
    | "Техподдержка";
  title: string;
  summary: string;
  startPrice: number;
  legacyAnchor?: string;
};

export type TariffCard = ServiceCardData & {
  features: readonly string[];
};

export const tariffCards: TariffCard[] =
  [
    {
      id: "marketplaces",
      direction: "marketplaces",
      image: "marketplaces",
      kind: "Тариф",
      title: serviceNames.marketplaces,
      features: [
        "Персональный менеджер",
        "Управление остатками и поставками",
        "Настройка ценовой стратегии",
        "Настройка рекламы",
        "Участие в акциях"
      ],
      summary: serviceGroups.find(
        (group) =>
          group.id === "marketplaces"
      )!.summary,
      startPrice: 100000
    },
    {
      id: "performance",
      direction: "performance",
      image: "performance",
      kind: "Тариф",
      title: serviceNames.performance,
      features: [
        "Персональный менеджер",
        "Сбор семантики",
        "Создание креативов и текстов",
        "Настройка, запуск и оптимизация рекламы",
        "Аналитика, отчётность и техподдержка"
      ],
      summary: serviceGroups.find(
        (group) =>
          group.id === "performance"
      )!.summary,
      startPrice: 50000
    },
    {
      id: "smm",
      direction: "smm",
      image: "smm",
      kind: "Тариф",
      title: serviceNames.smm,
      features: [
        "Персональный менеджер",
        "Ведение сообщества VK с витриной Ozon",
        "Ежедневные посты и клипы с цифровой наклейкой товара",
        "Кросс-постинг в другие соцсети",
        "Продвижение через VK AdBlogger"
      ],
      summary: serviceGroups.find(
        (group) => group.id === "smm"
      )!.summary,
      startPrice: 150000
    }
  ];

export const hubCards: ServiceCardData[] =
  [
    {
      id: "product-seo",
      direction: "content",
      image: "content",
      kind: "Айхелпер ХАБ",
      title:
        "Оформление карточки товара для поиска",
      summary:
        "Заполнение характеристик и описаний товарных карточек для поиска.",
      startPrice: 25,
      legacyAnchor: "content"
    },
    {
      id: "catalog-transfer",
      direction: "content",
      image: "content",
      kind: "Айхелпер ХАБ",
      title:
        "Перенос и синхронизация каталога",
      summary:
        "Перенос товарного каталога между площадками и синхронизация данных.",
      startPrice: 25
    },
    {
      id: "infographics",
      direction: "media",
      image: "media",
      kind: "Айхелпер ХАБ",
      title:
        "Инфографика для карточки товара",
      summary:
        "Создание картинки с инфографикой для карточки товара.",
      startPrice: 90,
      legacyAnchor: "media"
    },
    {
      id: "video",
      direction: "media",
      image: "media",
      kind: "Айхелпер ХАБ",
      title:
        "Видеообзор или 360-видео товара",
      summary:
        "Видеодемонстрация товара в использовании.",
      startPrice: 150
    }
  ];

export const extraCards: ServiceCardData[] =
  [
    {
      id: "logo",
      direction: "branding",
      image: "branding",
      kind: "Брендинг",
      title: "Разработка логотипа",
      summary:
        "Три варианта концепции, адаптация под площадки и передача исходников.",
      startPrice: 100000,
      legacyAnchor: "branding"
    },
    {
      id: "banner",
      direction: "branding",
      image: "branding",
      kind: "Брендинг",
      title: "Разработка баннера",
      summary:
        "Концепция и дизайн баннера, адаптация под форматы площадок и исходники.",
      startPrice: 3000
    },
    {
      id: "audit",
      direction: "audit",
      image: "audit",
      kind: "Аналитика",
      title:
        "Аудит магазина на маркетплейсе",
      summary:
        "Разбор кабинета селлера, поиск точек роста и рекомендации по развитию магазина.",
      startPrice: 15000
    },
    {
      id: "consultation",
      direction: "audit",
      image: "audit",
      kind: "Аналитика",
      title:
        "Консультация по маркетплейсам",
      summary:
        "Часовая онлайн-консультация по вопросам работы с маркетплейсами.",
      startPrice: 15000
    },
    {
      id: "it-support",
      direction: "it",
      image: "it",
      kind: "Техподдержка",
      title:
        "Техподдержка и технические настройки",
      summary:
        "Техническая поддержка, настройка интеграций и кабинетов с техническим специалистом.",
      startPrice: 3500,
      legacyAnchor: "it"
    }
  ];

/** Accept the specification's public slugs and existing links/bookmarks. */
export function resolveServiceId(
  value: string | null | undefined
): ServiceId | undefined {
  if (!value) return;
  const normalized = value
    .trim()
    .toLocaleLowerCase("ru");
  const aliases: Record<
    string,
    ServiceId
  > = {
    маркетплейсы: "marketplaces",
    "ведение магазина на маркетплейсе": "marketplaces",
    "продвижение в соцсетях": "smm",
    "техподдержка и технические настройки": "it",
    "smm и соцсети": "smm",
    "it и запуск": "it",
    "it-настройки и консультации": "it"
  };
  return (
    aliases[normalized] ??
    serviceGroups.find((group) =>
      [
        group.id,
        group.slug,
        group.title
      ].some(
        (candidate) =>
          candidate.toLocaleLowerCase(
            "ru"
          ) === normalized
      )
    )?.id ??
    groupForOffer(
      offers.find(
        (offer) =>
          offer.name.toLocaleLowerCase(
            "ru"
          ) === normalized
      )?.id ?? ""
    )?.id
  );
}
export function groupOffers(
  group: ServiceGroup
) {
  return group.offerIds.map(
    (id) =>
      offers.find(
        (offer) => offer.id === id
      )!
  );
}
export function groupForOffer(
  id: string
) {
  return serviceGroups.find((group) =>
    (
      group.offerIds as readonly string[]
    ).includes(id)
  );
}
