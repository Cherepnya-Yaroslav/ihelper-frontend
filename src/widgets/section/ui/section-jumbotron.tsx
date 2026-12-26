"use client";

import { Button } from "@/shared/ui/button";
import CertifiedIcon from "@/shared/icons/certified.svg";
import Image from "next/image";
import { tp } from "@/shared/lib/utils";

export function SectionJumbotron() {
  return (
    <section className="bg-[url('/img/jumbotron-bg.jpg')] bg-center bg-cover">
      <div className="large-container py-4">
        <div className="relative overflow-hidden px-2 xl:pl-8 xl:pr-4 2xl:pl-15 2xl:pr-8 pt-5 pb-30 ms:py-6 2xl:py-5 border-1 border-[var(--white)]/20 bg-[var(--white)]/50 rounded-[30px] backdrop-blur-3xl">
          <div className="flex flex-col xl:flex-row items-center justify-between gap-4 ms:gap-5 xl:gap-4">
            <div className="inline-grid justify-items-center xl:justify-items-start gap-3.5">
              <div className="py-2 px-5 hidden md:inline-flex items-center gap-3 border-1 border-[var(--white)]/20 bg-[var(--white)]/10 backdrop-blur-3xl rounded-2xl">
                <CertifiedIcon className="w-6 text-[var(--primary-grey)] flex-shrink-0" />
                <p className="text-[var(--primary-grey)] font-light text-sm">
                  Сертифицированный
                  партнёр Яндекс Маркета
                  и Ozon
                </p>
              </div>
              <div className="grid gap-5">
                <div className="grid gap-3 justify-items-center xl:justify-items-start text-center xl:text-left">
                  <h1 className="max-w-78 ms:max-w-92 xl:max-w-89 2xl:max-w-110 w-full text-2xl ms:text-[28px] 2xl:text-[34px] ms:leading-[32px] 2xl:leading-[44px] text-[var(--primary-black)] font-ruberoid font-extrabold">
                    Найдите путь к росту
                    в&nbsp;онлайн-торговле
                    вместе
                    с&nbsp;Айхелпер
                  </h1>
                  <p className="xs:px-4 ms:px-0 ms:max-w-125 w-full text-[var(--primary-grey)] ms:text-lg font-light">
                    {tp.execute(
                      "Мы займемся продвижением и поможем вашему магазину увеличивать продажи на Яндекс Маркете, Ozon и Wildberries"
                    )}
                  </p>
                </div>
                <div className="absolute inset-x-0 bottom-0 ms:static px-4 py-5 ms:px-0 ms:py-0 flex flex-col ms:flex-row gap-3 justify-center xl:justify-start">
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
                  <Button
                    variant="outline-grey"
                    onClick={() => {
                      if (
                        typeof window !==
                        "undefined"
                      ) {
                        window.open(
                          "https://t.me/iHelper_Market_Bot",
                          "_blank"
                        );
                      }
                    }}
                  >
                    Написать нам
                  </Button>
                </div>
              </div>
            </div>
            <a
              href="https://mp.ihelper-seller.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full max-w-[620px] xl:max-w-[560px] 2xl:max-w-[630px] flex-shrink-0"
              aria-label="Перейти в сервис IHELPER"
            >
              <Image
                src="/img/jumbotron-promo.png"
                width={3832}
                height={2472}
                className="w-full h-auto rounded-[20px] select-none"
                alt="Рекламный баннер IHELPER"
                priority
                sizes="(min-width: 1280px) 630px, (min-width: 1160px) 560px, calc(100vw - 64px)"
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
