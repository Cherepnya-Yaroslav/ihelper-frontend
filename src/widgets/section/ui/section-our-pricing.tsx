"use client";

import { Button } from "@/shared/ui/button";
import Image from "next/image";
import MarketIcon from "@/shared/icons/market.svg";
import RubIcon from "@/shared/icons/rub.svg";
import { tp } from "@/shared/lib/utils";
import {
  useState,
  useEffect,
  useRef,
  type FormEvent
} from "react";
import {
  isValidRussianPhone,
  normalizeRussianPhone,
  PHONE_FORMAT_ERROR,
  sanitizeRussianPhoneInput
} from "@/shared/lib/phone";

type ServiceLead = {
  serviceName: string;
};

export function SectionOurPricing() {
  const [serviceLead, setServiceLead] =
    useState<ServiceLead | null>(null);
  const [serviceLeadName, setServiceLeadName] =
    useState("");
  const [serviceLeadPhone, setServiceLeadPhone] =
    useState("");
  const [serviceLeadConsent, setServiceLeadConsent] =
    useState(false);
  const [serviceLeadStatus, setServiceLeadStatus] =
    useState<{
      type: "idle" | "submitting" | "success" | "error";
      message?: string;
    }>({ type: "idle" });
  const serviceLeadNameRef = useRef<HTMLInputElement>(null);
  const serviceLeadFormRef = useRef<HTMLFormElement>(null);

  const handlerOpenAtol = () => {
    if (typeof window !== "undefined") {
      window.open(
        "https://online.atol.ru/lk/Account/Register?partnerUid=df7cafd7-d326-4dd7-89cf-e1f2681fc1a3",
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  const closeServiceLead = () => {
    setServiceLead(null);
    setServiceLeadName("");
    setServiceLeadPhone("");
    setServiceLeadConsent(false);
    setServiceLeadStatus({ type: "idle" });
  };

  const openServiceLead = (serviceName: string) => {
    setServiceLead({ serviceName });
    setServiceLeadStatus({ type: "idle" });
  };
  const [isDesktop, setIsDesktop] =
    useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsDesktop(
        window.innerWidth >= 1024
      ); // или ваш порог
    };
    checkScreenSize();
    window.addEventListener(
      "resize",
      checkScreenSize
    );
    return () =>
      window.removeEventListener(
        "resize",
        checkScreenSize
      );
  }, []);

  useEffect(() => {
    if (!serviceLead) {
      return;
    }

    const focusName = window.requestAnimationFrame(() => {
      serviceLeadFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
      });
      serviceLeadNameRef.current?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeServiceLead();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusName);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [serviceLead]);

  const handleServiceLeadSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!serviceLead) {
      return;
    }

    const name = serviceLeadName.trim();
    if (!name) {
      setServiceLeadStatus({
        type: "error",
        message: "Укажите имя."
      });
      return;
    }
    if (!isValidRussianPhone(serviceLeadPhone)) {
      setServiceLeadStatus({
        type: "error",
        message: PHONE_FORMAT_ERROR
      });
      return;
    }
    if (!serviceLeadConsent) {
      setServiceLeadStatus({
        type: "error",
        message: "Подтвердите согласие на обработку персональных данных."
      });
      return;
    }

    setServiceLeadStatus({ type: "submitting" });
    try {
      const response = await fetch("/api/contact/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone: normalizeRussianPhone(serviceLeadPhone),
          requestType: "service",
          serviceName: serviceLead.serviceName,
          message: `Заявка на подключение сервиса «${serviceLead.serviceName}».`,
          consent: "accepted"
        })
      });
      const result = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !result?.ok) {
        throw new Error(
          result?.error || "Не удалось отправить заявку. Попробуйте позже."
        );
      }

      setServiceLeadStatus({
        type: "success",
        message: "Заявка принята. Мы свяжемся с вами в течение рабочего дня."
      });
    } catch (error) {
      setServiceLeadStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Не удалось отправить заявку. Попробуйте позже."
      });
    }
  };

  return (
    <section className="relative my-12">
      <div className="">
        <div className="flex flex-col">
          <section
            aria-labelledby="pricing-tariffs"
            className="order-1"
          >
            <h4
              id="pricing-tariffs"
              className="blog-container mt-10 font-ruberoid text-2xl font-extrabold text-[var(--primary-black)] sm:text-3xl"
            >
              Тарифы
            </h4>
            <div className="w-full">
              <div className="mx-auto w-full max-w-[1500px] px-2">
                <div className="mt-6 grid ms:grid-cols-2 xl:flex gap-4">
              <div className="w-full flex flex-col p-3 bg-[var(--light)] rounded-[12px]">
                <span className="block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]">
                  Маркетплейсы
                </span>
                <ul className="mt-3.5 mb-8 text-sm text-[var(--primary-grey)] font-light list-disc pl-4 ml-2">
                  <li>Персональный менеджер</li>
                  <li>Сопровождение и оптимизация инструментов продвижения</li>
                  <li>Управление стоками и поставками</li>
                  <li>Работа с аукционом, акциями и ценовой стратегией</li>
                  <li>Запуск промоакций</li>
                </ul>
                <div className="priceSummary mt-auto grid">
                  <span className="text-[#5F6170] text-sm font-light leading-[20px] md:leading-[20px]">
                    Стоимость с НДС 22%
                  </span>
                  <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1">
                    100 000 <RubIcon />
                  </strong>
                </div>
              </div>
              <div className="w-full flex flex-col p-3 bg-[var(--light)] rounded-[12px]">
                <span className="block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]">
                  Расширенный
                </span>
                <ul className="mt-3.5 mb-8 text-sm text-[var(--primary-grey)] font-light list-disc pl-4 ml-2">
                  <li className="font-semibold">
                    Всё из пакета
                    «Базовый»
                  </li>
                  <li>
                    Настройка
                    логистических систем
                  </li>
                  <li className="flex items-center list-none">
                    <MarketIcon className="h-3.5 -ml-5 mr-1.5" />
                    Прайс-индекс цен
                  </li>
                  <li>
                    Расчёт
                    юнит-экономики
                  </li>
                  <li>
                    Оптимизация
                    PR-инструментов
                  </li>
                  <li>
                    Ежемесячный отчёт
                  </li>
                </ul>
                <div className="priceSummary mt-auto grid">
                  <span className="text-[var(--primary-grey)] text-[#5F6170] text-sm font-light leading-[20px] md:leading-[20px]">
                    Стоимость с НДС 22%
                  </span>
                  <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1">
                    145 200 <RubIcon />
                  </strong>
                </div>
              </div>
              <div className="w-full flex flex-col p-3 bg-[var(--primary-blue)] rounded-[12px]">
                <span className="block w-full px-4 py-1.5 rounded-[12px] text-[var(--primary-blue)] font-ruberoid font-bold text-center bg-[var(--white)]">
                  Профессиональный
                </span>
                <ul className="mt-3.5 mb-8 text-sm text-[var(--white)] font-light list-disc pl-4 ml-2">
                  <li className="font-semibold">
                    Всё из пакета
                    «Расширенный»
                  </li>
                  <li>
                    Работа с
                    бухгалтерией, деб.
                    задолженностью и
                    претензиями
                  </li>
                  <li className="flex items-center list-none">
                    <MarketIcon className="h-3.5 -ml-5 mr-1.5" />
                    Витрина магазина
                    «Под ключ»
                  </li>
                  <li>
                    Мониторинг отзывов и
                    вопросов
                  </li>
                  <li>
                    Аудит карточки
                    товаров
                  </li>
                  <li className="flex items-center list-none">
                    <MarketIcon className="h-3.5 -ml-5 mr-1.5" />
                    Промоакции
                  </li>
                  <li>
                    Категорийная
                    аналитика
                  </li>
                </ul>
                <div className="priceSummary mt-auto grid">
                  <span className="text-[var(--white)]/80 text-[#5F6170] text-sm font-light leading-[20px] md:leading-[20px]">
                    Стоимость с НДС 22%
                  </span>
                  <strong className="text-[var(--white)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1">
                    208 800 <RubIcon />
                  </strong>
                </div>
              </div>
              <div className="w-full flex flex-col p-3 bg-[var(--light)] rounded-[12px]">
                <span className="block w-full px-4 py-1.5 rounded-[12px] text-[var(--text-green)] font-ruberoid font-bold text-center bg-[var(--primary-green)]">
                  Performance-маркетинг
                </span>
                <ul className="mt-3.5 mb-8 text-sm text-[var(--primary-grey)] font-light list-disc pl-4 ml-2">
                  <li>
                    Персональный
                    менеджер
                  </li>
                  <li>
                    Сбор семантического
                    ядра
                  </li>
                  <li>
                    Настройка таргетинга
                  </li>
                  <li>
                    Запуск и разработка
                    РК
                  </li>
                  <li>
                    Работа над текстом и
                    креативами
                  </li>
                  <li>
                    Оптимизация
                    рекламных кампаний
                  </li>
                  <li>
                    Внутренняя аналитика
                    и отчётность
                  </li>
                  <li>
                    Мониторинг и тех
                    поддержка
                  </li>
                </ul>
                <div className="priceSummary mt-auto grid">
                  <span className="text-[var(--primary-grey)] text-[#5F6170] text-sm font-light leading-[20px] md:leading-[20px]">
                    Стоимость с НДС 22%
                  </span>
                  <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1">
                    48 000{" "}
                    <RubIcon />
                  </strong>
                </div>
              </div>
              <div className="w-full flex flex-col p-3 bg-[var(--light)] rounded-[12px]">
                <span className="block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]">
                  SMM
                </span>
                <ul className="mt-3.5 mb-8 text-sm text-[var(--primary-grey)] font-light list-disc pl-4 ml-2 space-y-2">
                  <li>Ведение VK-сообщества</li>
                  <li>Интеграция с витриной Ozon</li>
                  <li>Формирование постов и уникальных клипов</li>
                  <li>Создание видеороликов с цифровой наклейкой вашего товара</li>
                  <li>С помощью сотрудничества с VK AdBlogger выведем ваш товар в топ</li>
                  <li>До 22 постов и до 5 вертикальных видео</li>
                </ul>
                <div className="priceSummary mt-auto grid">
                  <span className="text-[var(--primary-grey)] text-[#5F6170] text-sm font-light leading-[20px] md:leading-[20px]">
                    Стоимость с НДС 22%
                  </span>
                  <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1">
                    50 000 <RubIcon />
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
          </section>
          <section
            aria-labelledby="pricing-additional"
            className="additionalServices order-3 mt-16"
          >
            <h4
              id="pricing-additional"
              className="blog-container font-ruberoid text-2xl font-extrabold text-[var(--primary-black)] sm:text-3xl"
            >
              Доп. услуги
            </h4>
            <div className="mt-8 space-y-12">
              <section
                aria-labelledby="additional-showcase"
                className="blog-container"
              >
                <h5
                  id="additional-showcase"
                  className="mb-5 font-ruberoid text-xl font-extrabold text-[var(--primary-black)] sm:text-2xl"
                >
                  Витрина
                </h5>
                  <div className="additionalServicesList text-[#545561]">
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Разработка витрины магазина"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Баннеры: до 7 шт; Основные разделы: до 3 шт; Подразделы: от 4 до 28 шт; Подготовка Тех.задания"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          75 840{" "}
                          <RubIcon />
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Имиджевый бренд"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Баннеры: до 7 шт; Основные разделы: до 3 шт; Подразделы: от 4 до 28 шт; Подготовка Тех.задания Настройка витрины магазина; Слайд-мануал: 1 шт; Логотип: в 3 вариантах"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          134 400{" "}
                          <RubIcon />
                        </strong>
                      </div>
                    </div>
                  </div>
              </section>
              <section
                aria-labelledby="additional-hub"
                className="blog-container"
              >
                <h5
                  id="additional-hub"
                  className="mb-5 font-ruberoid text-xl font-extrabold text-[var(--primary-black)] sm:text-2xl"
                >
                  Айхелпер ХАБ
                </h5>
                  <div className="additionalServicesList text-[#545561]">
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Обработка контента"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Заведение и редактирование карточек товаров в автоматическом режиме"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          25{" "}
                          <RubIcon /> /
                          1 SKU
                        </strong>
                        <a
                          href="https://mp.ihelper-seller.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--primary-blue)] px-4 text-sm font-semibold text-[var(--primary-black)] no-underline transition hover:bg-[var(--primary-blue)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-blue)]"
                        >
                          Сделать в Хабе
                        </a>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Поднятие контент-рейтинга"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Автоматически дополняем карточку недостающей информацией"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          25 <RubIcon />{" "}
                          / 1 SKU
                        </strong>
                        <a
                          href="https://mp.ihelper-seller.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--primary-blue)] px-4 text-sm font-semibold text-[var(--primary-black)] no-underline transition hover:bg-[var(--primary-blue)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-blue)]"
                        >
                          Сделать в Хабе
                        </a>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Инфографика карточки товара"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Изображение с ключевыми преимуществами товара для карточки"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          60{" "}
                          <RubIcon /> /
                          1 SKU
                        </strong>
                        <a
                          href="https://mp.ihelper-seller.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--primary-blue)] px-4 text-sm font-semibold text-[var(--primary-black)] no-underline transition hover:bg-[var(--primary-blue)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-blue)]"
                        >
                          Сделать в Хабе
                        </a>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Создание видео 360"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Видеообзор товара с вращением на 360° и акцентом на преимущества"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          99{" "}
                          <RubIcon />
                        </strong>
                        <a
                          href="https://mp.ihelper-seller.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--primary-blue)] px-4 text-sm font-semibold text-[var(--primary-black)] no-underline transition hover:bg-[var(--primary-blue)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-blue)]"
                        >
                          Сделать в Хабе
                        </a>
                      </div>
                    </div>
                  </div>
              </section>
              <section
                aria-labelledby="additional-another"
                className="blog-container"
              >
                <h5
                  id="additional-another"
                  className="mb-5 font-ruberoid text-xl font-extrabold text-[var(--primary-black)] sm:text-2xl"
                >
                  Другое
                </h5>
                  <div className="additionalServicesList text-[#545561]">
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute("Аудит кабинета на маркетплейсе")}
                        </h5>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          15 000 <RubIcon />
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute("Помощь айти специалиста")}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute("Помощь разработчика в области IT-услуг")}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          3 500 <RubIcon /> / час
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute("Консультация по работе на маркетплейсе")}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Онлайн-консультация с экспертом по категории в рамках 1-часовой сессии"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          12 200 <RubIcon /> / час
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Логотип"
                          )}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Концепция, дизайн 3-х вариантов, адаптация, исходники"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          85 400{" "}
                          <RubIcon />
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute("Рич-контент")}
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Расширенное описание товара: блоки с изображениями и текстом в карточке"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          36 600 <RubIcon /> / 1 шт
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Подразделы"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *258x258
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Малый формат"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (258x258)
                          </span>
                          {tp.execute(
                            ". Иконка/миниатюра, стоимость зависит от количества"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          3 000{" "}
                          <RubIcon /> /
                          1 шт
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Мануал в формате фото"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            {tp.execute(
                              '*Инструкция для покупателей "Как подписаться на магазин"'
                            )}
                          </span>
                        </h5>
                        <div>
                          <span className="md:hidden italic font-light text-xs">
                            {tp.execute(
                              '*Инструкция для покупателей "Как подписаться на магазин"'
                            )}
                          </span>
                          <p className="md:max-w-160 text-sm font-light">
                            {tp.execute(
                              "Создание уникального дизайна. Адаптация под ваш бренд. Готовый файл для загрузки. Высокое качество изображения"
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          6 000{" "}
                          <RubIcon />
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Мануал в формате видео"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            {tp.execute(
                              '*Инструкция для покупателей "Как подписаться на магазин"'
                            )}
                          </span>
                        </h5>
                        <div>
                          <span className="md:hidden italic font-light text-xs">
                            {tp.execute(
                              '*Инструкция для покупателей "Как подписаться на магазин"'
                            )}
                          </span>
                          <p className="md:max-w-160 text-sm font-light">
                            {tp.execute(
                              "Создание уникального дизайна. Адаптация под ваш бренд. Готовый файл для загрузки. Высокое качество изображения"
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          9 600{" "}
                          <RubIcon />
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Баннер"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *2912х1236
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Крупноформатный баннер"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (2912х1236)
                          </span>
                          {tp.execute(
                            ". Сложная композиция. Работа с текстом и изображениями. 2 баннера в строке — 9000 руб. за баннер / 3 баннера в строке — 7200 руб. за баннер"
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          10 800{" "}
                          <RubIcon /> /
                          1 шт
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Баннер для двух разделов"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *1426х600
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Средний формат"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (1426х600)
                          </span>
                          {tp.execute(
                            ". Тематическое оформление. Цена за 1 раздел х2 = 16.800 руб."
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          8 400{" "}
                          <RubIcon /> /
                          1 раздел
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Баннер для трех разделов"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *928х600
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Компактный формат"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (928х600)
                          </span>
                          {tp.execute(
                            ". Цена за 1 раздел х3 = 21.600 руб."
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          7 200{" "}
                          <RubIcon /> /
                          1 раздел
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Баннер"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *928х1286
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Адаптация под ваш ассортимент"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (928х1286)
                          </span>
                          {tp.execute(
                            ". Выдержка цветового стиля бренда. Работа с текстом и изображениями."
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[5px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          8 400{" "}
                          <RubIcon /> /
                          1 шт
                        </strong>
                      </div>
                    </div>
                    <div className="md:last:pb-0 p-3 mb-4 md:mb-0 last:mb-0 flex flex-col md:flex-row items-center justify-between gap-4 last:border-0 border-b border-[var(--light)] bg-[var(--light)] rounded-[12px] md:bg-white">
                      <div className="w-full md:w-auto grid gap-2.5">
                        <h5
                          className={
                            isDesktop
                              ? "text-lg font-ruberoid font-extrabold"
                              : "block w-full px-4 py-1.5 rounded-[12px] text-[var(--white)] font-ruberoid font-bold text-center bg-[var(--primary-blue)]"
                          }
                        >
                          {tp.execute(
                            "Баннер"
                          )}
                          <span className="hidden md:inline md:px-2 text-[var(--primary-blue)] font-light text-xs">
                            *1428х1236
                          </span>
                        </h5>
                        <p className="md:max-w-160 text-sm font-light">
                          {tp.execute(
                            "Адаптация под ваш ассортимент"
                          )}
                          <span className="md:hidden">
                            {" "}
                            (1428х1236)
                          </span>
                          {tp.execute(
                            ". Выдержка цветового стиля бренда. Работа с текстом и изображениями"
                          )}
                          <br />
                          {tp.execute(
                            "*Больше места для детализации товаров."
                          )}
                        </p>
                      </div>
                      <div className="w-full md:w-auto grid gap-1 md:text-right">
                        <span className="text-[#5F6170] text-sm font-light leading-[10px] md:leading-[20px]">
                          Стоимость с НДС 22%
                        </span>
                        <strong className="text-[var(--primary-black)] text-[24px] leading-[30px] font-ruberoid font-extrabold flex items-center gap-1 md:ml-auto">
                          9 600{" "}
                          <RubIcon /> /
                          1 шт
                        </strong>
                      </div>
                    </div>
                  </div>
              </section>
            </div>
          </section>
          <section
            aria-labelledby="pricing-services"
            className="order-2 mt-16 w-full"
          >
            <h4
              id="pricing-services"
              className="blog-container font-ruberoid text-2xl font-extrabold text-[var(--primary-black)] sm:text-3xl"
            >
              Сервисы
            </h4>
            <div className="mx-auto w-full max-w-[1500px] px-2">
              <div className="mt-6 grid ms:grid-cols-2 xl:grid-cols-5 gap-2 md:gap-5">
              <div className="w-full flex flex-col items-start p-5 text-[var(--primary-grey)] bg-[var(--light)] rounded-[20px]">
                <div className="serviceCardBrand">
                  <Image
                    src="/img/our-pricing/service-1.png"
                    width={0}
                    height={0}
                    className="w-auto h-6 rounded-full select-none"
                    alt="Яндекс Пэй"
                    unoptimized
                  />
                </div>
                <p className="text-sm font-semibold">
                  Сервис Яндекса для
                  удобного оформления
                  заказов и оплаты
                  онлайн
                </p>
                <ul className="mt-3 mb-6 pl-4 text-sm font-light list-disc">
                  <li className="ml-2">
                    Зарегистрируем вас в
                    данном сервисе
                  </li>
                  <li className="ml-2">
                    Все настроим и
                    подключим
                  </li>
                  <li className="ml-2">
                    Обеспечим рост
                    количества покупок
                  </li>
                  <li className="ml-2">
                    Настройка
                    сплит-оплаты
                  </li>
                </ul>
                <Button
                  variant="outline"
                  className="mt-auto w-full px-2.5 text-[13px] leading-4 whitespace-normal text-[var(--primary-black)] border-[var(--primary-blue)] ms:text-sm"
                  onClick={() => openServiceLead("Яндекс Пэй")}
                  aria-expanded={
                    serviceLead?.serviceName === "Яндекс Пэй"
                  }
                  aria-controls="service-lead-form"
                >
                  Попробовать бесплатно
                </Button>
              </div>
              <div className="w-full flex flex-col items-start p-5 text-[var(--primary-grey)] bg-[var(--light)] rounded-[20px]">
                <div className="serviceCardBrand">
                  <Image
                    src="/img/our-pricing/service-2.png"
                    width={0}
                    height={0}
                    className="w-auto h-6 rounded-full select-none"
                    alt="Контур Диадок"
                    unoptimized
                  />
                </div>
                <p className="text-sm font-semibold">
                  Перейдите на
                  электронный
                  документооборот с
                  контрагентами
                </p>
                <ul className="mt-3 mb-6 pl-4 text-sm font-light list-disc">
                  <li className="ml-2">
                    Быстрее получайте
                    оригиналы от
                    поставщиков и
                    покупателей
                  </li>
                  <li className="ml-2">
                    Выгружайте документы
                    из Диалога прямо в
                    Экстерн
                  </li>
                  <li className="ml-2">
                    Отслеживайте статусы
                    документов на каждом
                    этапе
                  </li>
                  <li className="ml-2">
                    Согласовывайте
                    документы между
                    отделами внутри
                    компании
                  </li>
                </ul>
                <Button
                  variant="outline"
                  className="mt-auto w-full px-2.5 text-[13px] leading-4 whitespace-normal text-[var(--primary-black)] border-[var(--primary-blue)] ms:text-sm"
                  onClick={() => openServiceLead("Контур Диадок")}
                  aria-expanded={
                    serviceLead?.serviceName === "Контур Диадок"
                  }
                  aria-controls="service-lead-form"
                >
                  Попробовать бесплатно
                </Button>
              </div>
              <div className="w-full flex flex-col items-start p-5 text-[var(--primary-grey)] bg-[var(--light)] rounded-[20px]">
                <div className="serviceCardBrand">
                  <Image
                    src="/img/our-pricing/service-3.png"
                    width={0}
                    height={0}
                    className="w-auto h-6 rounded-full select-none"
                    alt="Контур Маркет"
                    unoptimized
                  />
                </div>
                <p className="max-w-63 text-sm font-semibold">
                  Сохраним ваше
                  спокойствие в работе с
                  кассой и госсистемами
                </p>
                <ul className="mt-3 mb-6 pl-4 text-sm font-light list-disc">
                  <li className="ml-2">
                    Быстрее получайте
                    оригиналы от
                    поставщиков и
                    покупателей
                  </li>
                  <li className="ml-2">
                    Учетная система и
                    кассовая программа
                  </li>
                  <li className="ml-2">
                    Регистрируйте кассу
                    в ФНС прямо в личном
                    кабинете ОФД
                  </li>
                  <li className="ml-2">
                    Интеграция с 1С и
                    Бухгалтерией
                  </li>
                  <li className="ml-2">
                    Работа с
                    госистемами: ЕГАИС и
                    ФСРАР, Честный Знак,
                    ФГИС «Меркурий»
                  </li>
                </ul>
                <Button
                  variant="outline"
                  className="mt-auto w-full px-2.5 text-[13px] leading-4 whitespace-normal text-[var(--primary-black)] border-[var(--primary-blue)] ms:text-sm"
                  onClick={() => openServiceLead("Контур Маркет")}
                  aria-expanded={
                    serviceLead?.serviceName === "Контур Маркет"
                  }
                  aria-controls="service-lead-form"
                >
                  Попробовать бесплатно
                </Button>
              </div>
              <div className="w-full flex flex-col items-start p-5 text-[var(--primary-grey)] bg-[var(--light)] rounded-[20px]">
                <div className="serviceCardBrand">
                  <Image
                    src="/img/our-pricing/yandex-delivery-logo.svg"
                    width={0}
                    height={0}
                    className="w-auto h-6 select-none"
                    alt="Яндекс Доставка"
                    unoptimized
                  />
                </div>
                <p className="text-sm font-semibold">
                  Подключим Яндекс
                  Доставку для
                  курьерской, грузовой
                  и ПВЗ-доставки по
                  всей России
                </p>
                <ul className="mt-3 mb-6 pl-4 text-sm font-light list-disc">
                  <li className="ml-2">
                    120 000+ курьеров
                  </li>
                  <li className="ml-2">
                    1 200+ городов
                  </li>
                  <li className="ml-2">
                    30 000+
                    корпоративных
                    клиентов
                  </li>
                  <li className="ml-2">
                    10 000+ ПВЗ и
                    постаматов
                  </li>
                  <li className="ml-2">
                    Экспресс-доставка
                    курьером
                  </li>
                  <li className="ml-2">
                    Грузовые машины от
                    300 кг до 2 тонн
                  </li>
                  <li className="ml-2">
                    API-интеграция:
                    создание заказов,
                    расчет стоимости и
                    обновления статусов
                  </li>
                </ul>
                <Button
                  variant="outline"
                  className="mt-auto w-full px-2.5 text-[13px] leading-4 whitespace-normal text-[var(--primary-black)] border-[var(--primary-blue)] ms:text-sm"
                  onClick={() => openServiceLead("Яндекс Доставка")}
                  aria-expanded={
                    serviceLead?.serviceName === "Яндекс Доставка"
                  }
                  aria-controls="service-lead-form"
                >
                  Подключиться бесплатно
                </Button>
              </div>
              <div className="w-full flex flex-col items-start p-5 text-[var(--primary-grey)] bg-[var(--light)] rounded-[20px]">
                <div className="serviceCardBrand">
                  <span className="text-[28px] leading-[24px] font-ruberoid font-extrabold tracking-tight text-[#E31E24]">
                    АТОЛ
                  </span>
                </div>
                <p className="text-sm font-semibold">
                  Готовые решения для
                  бизнеса: онлайн-кассы,
                  POS-системы,
                  маркировка
                </p>
                <ul className="mt-3 mb-6 pl-4 text-sm font-light list-disc">
                  <li className="ml-2">
                    Подключение и запуск
                    под задачи бизнеса
                  </li>
                  <li className="ml-2">
                    Решения для офлайн-
                    и онлайн-продаж
                  </li>
                  <li className="ml-2">
                    Поддержка кассового
                    контура и
                    маркировки
                  </li>
                </ul>
                <Button
                  variant="outline"
                  className="mt-auto w-full px-2.5 text-[13px] leading-4 whitespace-normal text-[var(--primary-black)] border-[var(--primary-blue)] ms:text-sm"
                  onClick={() =>
                    handlerOpenAtol()
                  }
                >
                  Подключить
                </Button>
              </div>
              </div>
              {serviceLead && (
                <form
                  id="service-lead-form"
                  ref={serviceLeadFormRef}
                  onSubmit={handleServiceLeadSubmit}
                  className="mx-auto mt-5 grid w-full max-w-2xl gap-3 rounded-[20px] border border-[var(--primary-blue)]/45 bg-[var(--light)] p-4 text-[var(--primary-black)] shadow-[0_12px_36px_rgba(0,0,0,0.16)] sm:grid-cols-2 sm:p-5"
                >
                  <div className="sm:col-span-2 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h5 className="font-ruberoid text-lg font-extrabold sm:text-xl">
                        Подключение: {serviceLead.serviceName}
                      </h5>
                      <p className="mt-0.5 text-xs leading-4 text-[var(--primary-grey)] sm:text-sm">
                        Оставьте имя и номер — передадим заявку специалисту.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeServiceLead}
                      className="min-h-11 rounded-full px-3 text-sm font-semibold text-[var(--primary-grey)] transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-blue)]"
                    >
                      Скрыть
                    </button>
                  </div>
                  <label className="sr-only" htmlFor="service-lead-name">
                    Имя, обязательное поле
                  </label>
                  <input
                    ref={serviceLeadNameRef}
                    id="service-lead-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    aria-required="true"
                    placeholder="Имя *"
                    value={serviceLeadName}
                    onChange={(event) => setServiceLeadName(event.target.value)}
                    className="min-h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-base font-normal text-[var(--primary-black)] outline-none transition placeholder:text-[var(--primary-grey)]/70 focus:border-[var(--primary-blue)] focus:bg-white/15 focus:ring-2 focus:ring-[var(--primary-blue)]/25"
                  />
                  <label className="sr-only" htmlFor="service-lead-phone">
                    Номер телефона, обязательное поле
                  </label>
                  <input
                    id="service-lead-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    aria-required="true"
                    placeholder="Номер телефона *"
                    value={serviceLeadPhone}
                    onChange={(event) =>
                      setServiceLeadPhone(
                        sanitizeRussianPhoneInput(event.target.value)
                      )
                    }
                    className="min-h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-base font-normal text-[var(--primary-black)] outline-none transition placeholder:text-[var(--primary-grey)]/70 focus:border-[var(--primary-blue)] focus:bg-white/15 focus:ring-2 focus:ring-[var(--primary-blue)]/25"
                  />
                  <label className="sm:col-span-2 flex cursor-pointer items-start gap-2 text-xs leading-5 text-[var(--primary-grey)]">
                    <input
                      type="checkbox"
                      checked={serviceLeadConsent}
                      onChange={(event) => setServiceLeadConsent(event.target.checked)}
                      className="mt-1 size-4 shrink-0 accent-[var(--primary-blue)]"
                    />
                    <span>Согласен на обработку персональных данных.</span>
                  </label>
                  <div className="sm:col-span-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                    <p id="service-lead-status" aria-live="polite" className={`text-sm leading-5 ${
                      serviceLeadStatus.type === "error"
                        ? "text-red-600"
                        : serviceLeadStatus.type === "success"
                          ? "text-emerald-700"
                          : "text-[var(--primary-grey)]"
                    }`}>
                      {serviceLeadStatus.message}
                    </p>
                    <Button
                      type="submit"
                      disabled={
                        serviceLeadStatus.type === "submitting" ||
                        serviceLeadStatus.type === "success"
                      }
                      className="min-h-11 w-full sm:w-auto"
                    >
                      {serviceLeadStatus.type === "submitting"
                        ? "Отправляем..."
                        : serviceLeadStatus.type === "success"
                          ? "Заявка отправлена"
                          : "Отправить заявку"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </section>
          <section
            aria-labelledby="pricing-consultation"
            className="order-4 mt-16 pb-6"
          >
            <div className="blog-container">
              <div className="flex flex-col items-center gap-4 rounded-[20px] border border-white/12 bg-white/[0.06] px-6 py-9 text-center sm:px-10 sm:py-11">
                <h4
                  id="pricing-consultation"
                  className="font-ruberoid text-2xl font-extrabold text-[var(--primary-black)] sm:text-3xl"
                >
                  Нужно решение под ваши задачи?
                </h4>
                <p className="max-w-2xl text-sm leading-6 text-[var(--primary-grey)] sm:text-base">
                  Расскажите, что хотите улучшить — подберём формат работы и подготовим индивидуальное предложение.
                </p>
                <a
                  href="https://t.me/iHelper_Market_Bot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--primary-blue)] px-6 text-sm font-semibold text-white no-underline transition hover:-translate-y-px hover:bg-[#4f8aff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00ff8c]"
                >
                  Написать нам
                </a>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
