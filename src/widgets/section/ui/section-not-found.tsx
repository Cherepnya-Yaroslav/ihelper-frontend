"use client";

import Image from "next/image";
import { Button } from "@/shared/ui/button";

export interface SectionNotFoundItemProps {
  thumbnail: string;
  title: string;
}

export function SectionNotFoundItem({
  title,
  thumbnail
}: SectionNotFoundItemProps) {
  return (
    <div className="flex flex-col gap-1">
      <Image
        src={thumbnail}
        width={60}
        height={60}
        alt={title}
        className="mx-auto"
      />
      <p className="max-w-42 text-sm text-white leading-4 text-center">
        {title}
      </p>
    </div>
  );
}

export function SectionNotFound() {
  return (
    <section className="my-6 blog-container flex items-center gap-8">
      <div className="flex rounded-[20px] overflow-hidden">
        <div className="max-w-94 p-5 flex flex-col gap-3 text-white bg-[var(--primary-blue)] flex-shrink-0">
          <h4 className="text-3xl font-ruberoid font-extrabold">
            Не нашли нужного?
          </h4>
          <p className="mt-auto font-light leading-5">
            Свяжитесь с нами и мы
            подберем индивидуальное
            предложение под ваш бизнес
          </p>
        </div>
        <div className="p-3 w-full flex justify-center items-center gap-6 bg-[linear-gradient(94.32deg,#466195_1.41%,#B0DEF0_152.62%)]">
          <SectionNotFoundItem
            title="Прозрачный процесс сотрудничества"
            thumbnail="/img/not-found/1.png"
          />
          <SectionNotFoundItem
            title="Персональный менеджер всегда на связи"
            thumbnail="/img/not-found/2.png"
          />
          <SectionNotFoundItem
            title="Рассрочка для вашего бизнеса"
            thumbnail="/img/not-found/3.png"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 flex-shrink-0">
        <Button
          variant="primary"
          className="w-fit"
          onClick={() => {
            if (
              typeof window !==
              "undefined"
            ) {
              document
                .getElementById(
                  "contact-form"
                )
                ?.scrollIntoView({
                  behavior: "smooth"
                });
            }
          }}
        >
          Бесплатный аудит
        </Button>
        <Button
          variant="primary"
          className="w-fit"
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
    </section>
  );
}
