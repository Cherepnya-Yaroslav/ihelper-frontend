"use client";
import Image from "next/image";
import UiLink from "@/shared/ui/ui-link";
import { useTranslations } from "next-intl";

export function SectionSubscribeTelegram() {
  const t = useTranslations(
    "section.subscribe-telegram"
  );

  return (
    <UiLink
      href="https://max.ru/join/5Xgztahn75piNfH5PCZzQbQZwMbTU9QGsyJRbdRKjms"
      isExternal
      aria-label="Наш канал"
      className="block"
    >
      <section className="relative overflow-hidden py-5 bg-[url('/img/subscribe-telegram-bg.jpg')] bg-no-repeat bg-center bg-cover">
        <div className="pointer-events-none absolute inset-y-0 right-[18rem] hidden md:block w-72 xl:right-[24rem] xl:w-96">
          <div className="absolute right-24 top-1/2 h-36 w-36 -translate-y-1/2 rounded-full bg-cyan-300/25 blur-3xl xl:right-34 xl:h-44 xl:w-44" />
          <div className="absolute right-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-sky-400/25 blur-2xl xl:right-18 xl:h-28 xl:w-28" />
          <Image
            src="/img/max-messenger-sign-logo.svg"
            alt=""
            aria-hidden="true"
            width={160}
            height={160}
            unoptimized
            className="absolute right-22 top-1/2 z-10 h-32 w-32 -translate-y-1/2 rotate-[8deg] drop-shadow-[0_18px_34px_rgba(15,112,255,0.45)] xl:right-30 xl:h-40 xl:w-40"
          />
          <Image
            src="/img/max-messenger-sign-logo.svg"
            alt=""
            aria-hidden="true"
            width={112}
            height={112}
            unoptimized
            className="absolute right-2 top-1/2 h-24 w-24 -translate-y-1/2 rotate-[8deg] opacity-75 blur-[1px] xl:right-6 xl:h-28 xl:w-28"
          />
        </div>
        <div className="blog-container relative z-10 pr-6 md:pr-44 xl:pr-64">
          <h5 className="text-white text-2xl font-ruberoid font-extrabold">
            {t("title")}
          </h5>
          <p className="text-white/90 font-light">
            {t("subtitle")}
          </p>
        </div>
      </section>
    </UiLink>
  );
}
