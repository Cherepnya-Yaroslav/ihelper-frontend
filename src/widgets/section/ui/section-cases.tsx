"use client";

import { useTranslations } from "next-intl";
import { cn, tp } from "@/shared/lib/utils";
import { PropsWithClassName } from "@/shared/types/utils";
import { Button } from "@/shared/ui/button";
import Image from "next/image";
import {
  ReactNode,
  useEffect,
  useRef,
  useState
} from "react";

export interface SectionWelcomeCaseProps {
  title: string;
  subtitle: string;
  logo?: ReactNode;
  market?: ReactNode;
  company: string;
  time: string;
  details?: Array<{
    label: string;
    value: string;
  }>;
  metrics?: Array<{
    label: string;
    value: string;
  }>;
  attributes?:
    | {
        drr: string;
        growOrder: string;
        growRevenue: string;
      }
    | Record<string, string>;
}

export function SectionWelcomeCase({
  title,
  subtitle,
  attributes = {},
  logo,
  market,
  company,
  time,
  details,
  metrics,
  className
}: PropsWithClassName<SectionWelcomeCaseProps>) {
  const t = useTranslations(
    "welcome.cases"
  );

  return (
    <div className="flex flex-col gap-2.5">
      <div
        className={cn(
          "relative w-full px-5 pt-3 pb-4 rounded-[20px] bg-cover bg-center",
          className
        )}
      >
        <ul className="grid gap-1.5">
          {metrics
            ? metrics.map(
                ({
                  label,
                  value
                }) => (
                  <li
                    key={label}
                    className="flex flex-col text-white"
                  >
                    <span className="text-sm font-light">
                      {label}
                    </span>
                    <strong className="font-ruberoid font-semibold">
                      {value}
                    </strong>
                  </li>
                )
              )
            : Object.entries(
                attributes
              ).map(([key, value]) => (
                <li
                  key={key}
                  className="flex flex-col text-white"
                >
                  <span className="text-sm font-light">
                    {t(key)}
                  </span>
                  <strong className="font-ruberoid font-semibold">
                    {value}
                  </strong>
                </li>
              ))}
        </ul>
        {logo && (
          <div className="absolute top-5 right-5">
            {logo}
          </div>
        )}
        {market && (
          <div className="absolute bottom-5 right-5">
            {market}
          </div>
        )}
      </div>
      <div className="grid gap-3">
        <div className="grid gap-1">
          <h6 className="text-[var(--primary-black)] text-lg font-semibold leading-6">
            {tp.execute(title)}
          </h6>
          <ul className="grid">
            {details ? (
              details.map(
                ({
                  label,
                  value
                }) => (
                  <li
                    key={label}
                    className="flex gap-1"
                  >
                    <span className="text-[var(--primary-grey)] font-light">
                      {label}:
                    </span>
                    <span className="text-[var(--primary-blue)] font-light">
                      {value}
                    </span>
                  </li>
                )
              )
            ) : (
              <>
                <li className="flex gap-1">
                  <span className="text-[var(--primary-grey)] font-light">
                    Компания:
                  </span>
                  <span className="text-[var(--primary-blue)] font-light">
                    {company}
                  </span>
                </li>
                <li className="flex gap-1">
                  <span className="text-[var(--primary-grey)] font-light">
                    Срок:
                  </span>
                  <span className="text-[var(--primary-blue)] font-light">
                    {time}
                  </span>
                </li>
              </>
            )}
          </ul>
        </div>
        <p className="text-sm text-[var(--primary-grey)] font-light">
          {tp.execute(subtitle)}
        </p>
      </div>
    </div>
  );
}

export function SectionWelcomeCases() {
  const viewportRef =
    useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({
    visibleCount: 1,
    cardWidth: 0
  });
  const [currentIndex, setCurrentIndex] =
    useState(0);
  const [
    isTransitioning,
    setIsTransitioning
  ] = useState(false);
  const [isPaused, setIsPaused] =
    useState(false);

  const cases: Array<
    SectionWelcomeCaseProps & {
      imageClassName: string;
      logoSrc?: string;
      logoClassName?: string;
      marketSrc?: string;
      marketClassName?: string;
    }
  > = [
    {
      title:
        "Комплексное сопровождение витрины и продаж",
      subtitle:
        "Добавление и редактирование каталога (СКУ), настройка РК, настройка логистических схем, настройка витрины.",
      company: "Сантехкомплект",
      time: "5 месяцев",
      attributes: {
        drr: "+5,52%",
        growOrder: "+71%",
        growRevenue: "+300%"
      },
      logoSrc: "/img/welcome/logo-1.png",
      logoClassName:
        "w-[154px] select-none",
      marketSrc:
        "/img/welcome/wildberries.png",
      marketClassName:
        "w-[90px] select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-1.jpg)]"
    },
    {
      title:
        "Комплексное сопровождение витрины и продаж",
      subtitle:
        "Добавление и редактирование каталога (СКУ), настройка РК, настройка логистических схем, настройка витрины, маркетинг и внешний трафик.",
      company: "Торговый дом BBK",
      time: "4 месяца",
      attributes: {
        drr: "+5,95%",
        growOrder: "+121%",
        growRevenue: "+54%"
      },
      logoSrc: "/img/welcome/logo-2.png",
      logoClassName:
        "w-[60px] select-none",
      marketSrc: "/img/welcome/ozon.png",
      marketClassName:
        "w-[60px] select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-2.jpg)]"
    },
    {
      title:
        "Продвижение и операционное сопровождение",
      subtitle:
        "Настроили и следили за результатами по базовым инструментам продвижения, принимали участие в регулярных акциях, подняли контент рейтинг до 95 минимум, организовали постоянный сток на складах FBI.",
      company: "MAXLER",
      time: "5 месяцев",
      attributes: {
        drr: "+2,16%",
        growOrder: "+102%",
        growRevenue: "+235%"
      },
      logoSrc: "/img/welcome/logo-3.png",
      logoClassName:
        "w-[68px] select-none",
      marketSrc:
        "/img/welcome/yandex.png",
      marketClassName:
        "w-auto h-6 select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-3.jpg)]"
    },
    {
      title:
        "Продвижение и операционное управление",
      subtitle:
        "Проводилась работа совместно с менеджером: запуск/отладка/контроль рекламы. Отладка каталога. Работа с акциями, логистикой, остатками товаров. Привлечение витрины.",
      company: "Эталон",
      time: "6 месяцев",
      attributes: {
        drr: "+6%",
        growOrder: "+465%",
        growRevenue: "+400%"
      },
      logoSrc: "/img/welcome/logo-4.png",
      logoClassName:
        "w-[28px] select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-4.jpg)]"
    },
    {
      title:
        "Запуск внешнего трафика из Яндекс Директа",
      subtitle:
        "За 1 месяц запустили 20+ рекламных кампаний, подключили ретаргетинг и ежедневную оптимизацию по Метрике. Результат: 142 заказа на сумму 753 226 ₽ при CPA 1 800 ₽.",
      company: "BBK",
      time: "1 месяц",
      metrics: [
        {
          label: "CPA",
          value: "1 800 ₽"
        },
        {
          label: "Заказы",
          value: "142"
        },
        {
          label: "Выручка",
          value: "753 226 ₽"
        }
      ],
      logoSrc: "/img/welcome/logo-2.png",
      logoClassName:
        "w-[60px] select-none",
      marketSrc:
        "/img/welcome/yandex.png",
      marketClassName:
        "w-auto h-6 select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-3.jpg)]"
    },
    {
      title:
        "Продвижение ювелирного бренда через Яндекс Директ",
      subtitle:
        "Задачей проекта было увеличить продажи ювелирных изделий на Яндекс Маркете за счёт привлечения внешнего трафика из Яндекс Директа при ограниченном рекламном бюджете. Рекламный бюджет на тестовый период составил 50 000 ₽.",
      company: "-",
      time: "1 месяц",
      details: [
        {
          label: "Площадка",
          value: "Яндекс Маркет"
        },
        {
          label: "Источник трафика",
          value: "Яндекс Директ"
        },
        {
          label: "Срок",
          value: "1 месяц"
        }
      ],
      metrics: [
        {
          label: "Выручка",
          value: "315 981 ₽"
        },
        {
          label: "Количество заказов",
          value: "20"
        },
        {
          label: "Экономия на комиссии",
          value: "139 000 ₽"
        }
      ],
      marketSrc:
        "/img/welcome/yandex.png",
      marketClassName:
        "w-auto h-6 select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-2.jpg)]"
    },
    {
      title:
        "Продвижение товаров в категории «Декор и бытовое освещение»",
      subtitle:
        "Была выстроена новая стратегия продвижения: запущены различные форматы рекламных кампаний с сегментацией по категориям для расширения охвата, подключён инструмент соинвестирования на все товары магазина, проведена SEO-оптимизация карточек (обновление заголовков, характеристик и ключевых запросов).",
      company: "-",
      time: "6 месяцев",
      details: [
        {
          label: "Категория",
          value: "Товары для дома"
        },
        {
          label: "Срок",
          value: "6 месяцев"
        }
      ],
      metrics: [
        {
          label: "ДРР",
          value: "<10%"
        },
        {
          label: "Рост недельной выручки",
          value: "+↑"
        },
        {
          label: "Рост оборота в несезон",
          value: "+8%"
        }
      ],
      imageClassName:
        "bg-[url(/img/welcome/case-1.jpg)]"
    },
    {
      title:
        "Продвижение бренда в категории «Кофе в зернах»",
      subtitle:
        "Была реализована комплексная стратегия продвижения: запуск медийной рекламы для повышения узнаваемости бренда, настройка различных типов рекламных кампаний с сегментацией по источникам трафика, использование механик лояльности (бонусы продавца и баллы за отзывы), оптимизация карточек товаров для улучшения видимости в поиске и запуск праздничных наборов для роста выручки в периоды высокого спроса.",
      company: "-",
      time: "12 месяцев",
      details: [
        {
          label: "Категория",
          value: "Кофе"
        },
        {
          label: "Срок",
          value: "12 месяцев"
        }
      ],
      metrics: [
        {
          label: "ДРР",
          value: "+8,5%"
        },
        {
          label: "Рост выручки",
          value: "×2"
        },
        {
          label: "Продано кофе",
          value: "40 тонн"
        }
      ],
      imageClassName:
        "bg-[url(/img/welcome/case-3.jpg)]"
    },
    {
      title:
        "Продвижение товаров в категории «Ветаптека»",
      subtitle:
        "Селлер ранее не использовал платные инструменты продвижения, что ограничивало видимость товаров в поисковой выдаче и снижало потенциальный объем продаж. Запустили рекламное продвижение товаров с использованием модели CPC.",
      company: "Animal ID",
      time: "-",
      details: [
        {
          label: "Компания",
          value: "Animal ID"
        },
        {
          label: "Площадка",
          value: "Wildberries"
        }
      ],
      metrics: [
        {
          label: "CTR карточек",
          value: "+39%"
        },
        {
          label: "Рост заказов",
          value: "+27%"
        },
        {
          label: "Рост позиций в категории",
          value: "↑"
        }
      ],
      marketSrc:
        "/img/welcome/wildberries.png",
      marketClassName:
        "w-[90px] select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-4.jpg)]"
    },
    {
      title:
        "Продвижение товаров через инструмент «Буст показов»",
      subtitle:
        "Партнёр Яндекс Маркета DIAMANT-ONLINE ранее не использовал инструмент продвижения «Буст показов» из-за негативного опыта. После аудита и настройки рекламных кампаний нашим агентством инструмент был повторно запущен и оптимизирован.",
      company: "DIAMANT-ONLINE",
      time: "2 месяца",
      details: [
        {
          label: "Компания",
          value: "DIAMANT-ONLINE"
        },
        {
          label: "Площадка",
          value: "Яндекс Маркет"
        },
        {
          label: "Срок",
          value: "2 месяца"
        }
      ],
      metrics: [
        {
          label: "ДРР",
          value: "< 2,5%"
        },
        {
          label: "Заказы из рекламы",
          value: "50+ млн ₽"
        },
        {
          label: "Рост показов товаров",
          value: "+30%"
        }
      ],
      marketSrc:
        "/img/welcome/yandex.png",
      marketClassName:
        "w-auto h-6 select-none",
      imageClassName:
        "bg-[url(/img/welcome/case-2.jpg)]"
    },
    {
      title:
        "Продвижение через маркетинговые инструменты площадки",
      subtitle:
        "Согласовали размещение на внутренних маркетинговых инструментах площадки: пуш-уведомления, пост в Telegram-канале Магнита и промо-полку 5 уровня в обмен на промокод со скидкой 20% на товары бренда.",
      company: "BBK",
      time: "-",
      details: [
        {
          label: "Компания",
          value: "BBK"
        },
        {
          label: "Площадка",
          value: "Магнит Маркет"
        }
      ],
      metrics: [
        {
          label: "Рост GMV",
          value: "+176%"
        },
        {
          label: "Рост доставленных заказов",
          value: "+100%"
        },
        {
          label: "Экономия рекламного бюджета",
          value: "126 000 ₽"
        }
      ],
      imageClassName:
        "bg-[url(/img/welcome/case-1.jpg)]"
    }
  ];

  const gap = 16;
  const autoplayDelayMs = 4200;
  const transitionDurationMs = 2600;
  const cloneCount = Math.min(
    layout.visibleCount,
    cases.length
  );
  const isCarouselEnabled =
    cases.length > layout.visibleCount;
  const caseItems = isCarouselEnabled
    ? [
        ...cases.slice(-cloneCount),
        ...cases,
        ...cases.slice(0, cloneCount)
      ]
    : cases;
  const stepWidth =
    layout.cardWidth + gap;

  useEffect(() => {
    if (!viewportRef.current) return;

    const syncLayout = () => {
      if (!viewportRef.current) return;

      const width =
        viewportRef.current.clientWidth;
      let visibleCount = 1;

      if (width >= 1160) {
        visibleCount = 5;
      } else if (width >= 992) {
        visibleCount = 3;
      } else if (width >= 768) {
        visibleCount = 2;
      }

      const cardWidth =
        (width -
          gap *
            (visibleCount - 1)) /
        visibleCount;

      setLayout({
        visibleCount,
        cardWidth
      });
    };

    syncLayout();

    const observer =
      new ResizeObserver(syncLayout);
    observer.observe(
      viewportRef.current
    );

    return () =>
      observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isCarouselEnabled) {
      setCurrentIndex(0);
      setIsTransitioning(false);
      return;
    }

    setCurrentIndex(cloneCount);
    setIsTransitioning(false);
  }, [cloneCount, isCarouselEnabled]);

  useEffect(() => {
    if (
      !isCarouselEnabled ||
      isTransitioning ||
      isPaused
    ) {
      return;
    }

    const timerId = window.setTimeout(
      () => {
        setIsTransitioning(true);
        setCurrentIndex(
          (prevIndex) =>
            prevIndex + 1
        );
      },
      autoplayDelayMs
    );

    return () =>
      window.clearTimeout(timerId);
  }, [
    currentIndex,
    isCarouselEnabled,
    isPaused,
    isTransitioning
  ]);

  const shiftTrack = (
    direction: "prev" | "next"
  ) => {
    if (
      !isCarouselEnabled ||
      isTransitioning
    ) {
      return;
    }

    setIsTransitioning(true);
    setCurrentIndex((prevIndex) =>
      prevIndex +
      (direction === "next"
        ? 1
        : -1)
    );
  };

  const handleTransitionEnd = () => {
    if (!isCarouselEnabled) {
      return;
    }

    setIsTransitioning(false);
    setCurrentIndex((prevIndex) => {
      if (
        prevIndex >=
        cases.length + cloneCount
      ) {
        return prevIndex - cases.length;
      }

      if (prevIndex < cloneCount) {
        return prevIndex + cases.length;
      }

      return prevIndex;
    });
  };

  return (
    <div className="w-full grid gap-6">
      <div className="relative w-full min-w-0">
        <div
          ref={viewportRef}
          className="w-full min-w-0 overflow-hidden"
          onMouseEnter={() =>
            setIsPaused(true)
          }
          onMouseLeave={() =>
            setIsPaused(false)
          }
        >
          <div
            className="flex flex-nowrap gap-4 will-change-transform"
            onTransitionEnd={
              handleTransitionEnd
            }
            style={{
              transform: `translate3d(-${
                stepWidth * currentIndex
              }px, 0, 0)`,
              transition:
                isTransitioning
                  ? `transform ${transitionDurationMs}ms linear`
                  : "none"
            }}
          >
            {caseItems.map(
              (
                caseItem,
                index
              ) => (
                <div
                  key={`${caseItem.title}-${index}`}
                  className="shrink-0"
                  aria-hidden={
                    isCarouselEnabled &&
                    (index < cloneCount ||
                      index >=
                        cases.length +
                          cloneCount)
                  }
                  style={{
                    width:
                      layout.cardWidth > 0
                        ? `${layout.cardWidth}px`
                        : undefined
                  }}
                >
                  <SectionWelcomeCase
                    title={
                      caseItem.title
                    }
                    subtitle={
                      caseItem.subtitle
                    }
                    company={
                      caseItem.company
                    }
                    time={caseItem.time}
                    attributes={
                      caseItem.attributes
                    }
                    details={
                      caseItem.details
                    }
                    metrics={
                      caseItem.metrics
                    }
                    logo={
                      caseItem.logoSrc ? (
                        <Image
                          src={
                            caseItem.logoSrc
                          }
                          width={0}
                          height={0}
                          className={
                            caseItem.logoClassName ||
                            "w-auto h-6 select-none"
                          }
                          alt="Logo"
                          unoptimized
                        />
                      ) : undefined
                    }
                    market={
                      caseItem.marketSrc ? (
                        <Image
                          src={
                            caseItem.marketSrc
                          }
                          width={0}
                          height={0}
                          className={
                            caseItem.marketClassName ||
                            "w-auto h-6 select-none"
                          }
                          alt="Market"
                          unoptimized
                        />
                      ) : undefined
                    }
                    className={
                      caseItem.imageClassName
                    }
                  />
                </div>
              )
            )}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent"></div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent"></div>
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button
            variant="outline-grey"
            className="min-h-10 px-4"
            onClick={() =>
              shiftTrack("prev")
            }
          >
            ←
          </Button>
          <Button
            variant="outline-grey"
            className="min-h-10 px-4"
            onClick={() =>
              shiftTrack("next")
            }
          >
            →
          </Button>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-8">
        <p className="sm:max-w-133 w-full text-[var(--primary-grey)] font-light text-md">
          Наша команда закрывает
          успешные кейсы день за
          днём, помогая достичь
          результата селлерам по
          всей России и странам
          СНГ
        </p>
        <div className="w-full sm:w-auto flex flex-col sm:flex-row gap-3">
          <Button
            variant="primary"
            onClick={() => {
              if (
                typeof window !==
                "undefined"
              ) {
                document
                  .getElementById(
                    "contact-form"
                  )
                  ?.scrollIntoView(
                    {
                      behavior:
                        "smooth"
                    }
                  );
              }
            }}
          >
            Бесплатный аудит
          </Button>
        </div>
      </div>
    </div>
  );
}
