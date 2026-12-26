"use client";

import { tp } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import Image from "next/image";
import TelegramFillIcon from "@/shared/icons/telegram-fill.svg";
import TenchatFillIcon from "@/shared/icons/tenchat-fill.svg";
import { useEffect, useState } from "react";
import UiLink from "@/shared/ui/ui-link";

type WelcomeTab = "about" | "team";

export function SectionWelcome() {
  const [activeTab, setActiveTab] =
    useState<WelcomeTab>("about");
  const isAboutActive =
    activeTab === "about";
  const bannerTransitionClass =
    "col-start-1 row-start-1 transition-opacity duration-700 ease-in-out";

  const toggleTab = () => {
    setActiveTab((prev) =>
      prev === "about"
        ? "team"
        : "about"
    );
  };

  useEffect(() => {
    const interval = window.setInterval(
      toggleTab,
      3000
    );

    return () =>
      window.clearInterval(interval);
  }, []);

  return (
    <section className="my-12 grid gap-6">
      <div className="large-container heading">
        <h3 className="font-title">
          Время познакомиться
        </h3>
        <p className="font-subtitle">
          {tp.execute(
            "Мы помогаем развиваться нашим клиентам в сфере онлайн-торговли уже более 5 лет"
          )}
        </p>
      </div>
      <div className="grid gap-7.5">
        <div className="large-container">
          <div className="grid">
            <div
              className={`${bannerTransitionClass} ${
                isAboutActive
                  ? "pointer-events-auto opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
              aria-hidden={!isAboutActive}
            >
              <div className="px-6 pt-4 pb-[280px] md:pl-8 md:pr-4 md:py-6 2xl:px-15 2xl:py-6 md:min-h-[450px] bg-[url('/img/welcome/about-bg-mob.png'),linear-gradient(93.97deg,#466195_1.39%,#B0DEF0_101.84%)] md:bg-[url('/img/welcome/about-bg.png'),linear-gradient(93.97deg,#466195_1.39%,#B0DEF0_101.84%)] bg-no-repeat bg-bottom md:bg-center bg-[length:610px,100%] md:bg-cover rounded-[30px]">
                <div className="md:max-w-150 xl:max-w-178 grid gap-3 text-center md:text-left">
                  <h2 className="text-white text-2xl sm:text-[28px] sm:leading-[38px] font-ruberoid font-extrabold">
                    {tp.execute(
                      "Агентство Айхелпер — технологический партнёр Яндекс Маркета, Ozon и Wildberries"
                    )}
                  </h2>
                  <p className="mx-auto md:mx-0 max-w-160 text-white sm:text-lg font-light">
                    {tp.execute(
                      "Мы помогаем нашим клиентам развивать свой бизнес, увеличивать обороты онлайн-торговли и прокачивать узнаваемость своего бренда. А также отвечаем на вопросы по маркетплейсам, логистике и маркетингу"
                    )}
                  </p>
                  <p className="mx-auto md:mx-0 max-w-160 text-white sm:text-lg font-light">
                    {tp.execute(
                      "Мы сопровождаем клиентов на всех этапах работы с маркетплейсами — от запуска и настройки витрины до масштабирования продаж, рекламного продвижения и аналитики. Наша задача — сделать маркетплейсы стабильным каналом роста вашего бизнеса"
                    )}
                  </p>
                </div>
              </div>
            </div>
            <div
              className={`${bannerTransitionClass} ${
                isAboutActive
                  ? "pointer-events-none opacity-0"
                  : "pointer-events-auto opacity-100"
              }`}
              aria-hidden={isAboutActive}
            >
              <div className="px-6 py-4 md:pl-8 md:pr-4 md:py-6 2xl:px-15 2xl:py-6 text-[var(--white)] bg-[url('/img/welcome/team-bg.png'),linear-gradient(93.97deg,#466195_1.39%,#B0DEF0_101.84%)] bg-center bg-cover rounded-[30px]">
                <div className="flex flex-row items-end justify-between gap-4 2xl:gap-0">
                  <div className="w-full grid gap-4 ms:gap-8">
                    <h3 className="text-2xl sm:text-[28px] sm:leading-[38px] font-ruberoid font-extrabold text-center xl:text-left">
                      {tp.execute(
                        "Наша команда готова сделать ваш бизнес успешнее"
                      )}
                    </h3>
                    <div className="mx-auto xl:mx-0 grid ms:flex items-start gap-3">
                      <div className="mx-auto ms:mx-0 w-fit p-0.5 border border-[var(--white)] rounded-[16px] flex-shrink-0">
                        <Image
                          src="/img/welcome/team-director.jpeg"
                          width={0}
                          height={0}
                          className="w-auto h-25 rounded-[12px] select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="grid gap-1 text-center ms:text-left">
                        <div className="mx-auto ms:mx-0 flex items-center gap-2">
                          <Badge>
                            Генеральный
                            директор
                          </Badge>
                          <ul className="text-[var(--secondary-grey)] flex items-center gap-1">
                            <li>
                              <UiLink
                                href="https://t.me/Ihelper_agency"
                                isExternal
                                className="hover:opacity-50 transition ease-in-out"
                                aria-label="Открыть в Telegram"
                              >
                                <TelegramFillIcon className="h-5" />
                              </UiLink>
                            </li>
                            <li>
                              <UiLink
                                href="https://tenchat.ru/businessmisha"
                                isExternal
                                className="hover:opacity-50 transition ease-in-out"
                              >
                                <TenchatFillIcon className="h-6" />
                              </UiLink>
                            </li>
                          </ul>
                        </div>
                        <strong className="text-lg font-ruberoid font-semibold">
                          Михаил
                          Кондратенко
                        </strong>
                        <p className="max-w-120 xl:max-w-162 font-light">
                          {tp.execute(
                            "Айхелпер — это 5 лет успешной работы, более 500 селлеров-партнёров, огромное количество успешных кейсов и команда специалистов, нацеленная на результат"
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="relative w-full max-w-full sm:w-fit">
                      <div className="absolute inset-0 bg-[var(--white)]/10 backdrop-blur-3xl rounded-[20px] border-1 border-white mask-[linear-gradient(to_bottom_left,transparent_0%,black_50%,transparent_100%)]"></div>
                      <div className="relative z-10 text-[var(--text-dark-blue)] px-4 grid sm:flex items-center gap-1 sm:gap-4">
                        <strong className="grid text-center leading-[0.5px]">
                          <span className="text-[67px] font-ruberoid font-extrabold leading-[44px]">
                            30+
                          </span>
                          <span className="mt-2 text-[24px]">
                            специалистов
                          </span>
                        </strong>
                        <p className="mx-auto sm:mx-0 py-5 max-w-115 text-lg font-light text-center sm:text-left">
                          {tp.execute(
                            "ежедневно выполняющих ключевые задачи: от управления персоналом и продаж до дизайна и маркетинга"
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="hidden xl:flex flex-col flex-shrink-0">
                    <div className="relative z-5 mx-auto -mb-5 flex items-center">
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-6.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-7.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-8.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-9.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-10.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-11.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                      <div className="first:ml-0 -ml-4 w-fit p-px border border-[var(--white)] rounded-full">
                        <Image
                          src="/img/welcome/team-12.png"
                          width={0}
                          height={0}
                          className="w-auto h-10 rounded-full select-none"
                          alt="Photo"
                          unoptimized
                        />
                      </div>
                    </div>
                    <div className="max-w-76 pt-7 grid gap-3 text-center px-5 py-3 rounded-[20px] border-1 border-[var(--white)]/20 bg-[var(--black)]/20 backdrop-blur-sm">
                      <div className="grid pt-6">
                        <strong className="grid text-center">
                          <span className="text-[84px] leading-[25px] font-ruberoid font-extrabold">
                            +7
                          </span>
                          <span className="text-[24px]">
                            экспертов
                          </span>
                        </strong>
                        <p className="font-light">
                          {tp.execute(
                            "в категориях: Бытовая техника и электроника, Товары для дома и ремонта, Одежда и аксессуары, Фармацевтика, Спортивные товары и Автотовары"
                          )}
                        </p>
                      </div>
                      {/*// TODO run after magazine is complete*/}
                      <p className="mt-2.5 text-[17px] leading-[20px] font-semibold">
                        {tp.execute(
                          "А еще мы готовим экспертные статьи для селлеров"
                        )}
                      </p>
                      <Button variant="outline">
                        <UiLink
                          href="/blog"
                          target="_self"
                          isExternal={
                            false
                          }
                          className="w-full"
                        >
                          Читать
                        </UiLink>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline-grey"
          className="min-h-10 px-4"
          onClick={toggleTab}
          aria-label="Переключить на предыдущий слайд"
        >
          ←
        </Button>
        <Button
          variant="outline-grey"
          className="min-h-10 px-4"
          onClick={toggleTab}
          aria-label="Переключить на следующий слайд"
        >
          →
        </Button>
      </div>
    </section>
  );
}
