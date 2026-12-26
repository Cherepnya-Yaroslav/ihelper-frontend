import { useTranslations } from "next-intl";

export function SectionOneTimeOffer() {
  const t = useTranslations(
    "section.one-time-offer"
  );

  return (
    <section className="bg-(--primary-blue)">
      <div className="blog-container">
        <div className="min-h-15 py-2 flex items-center justify-between gap-8">
          <span className="max-w-50 sm:max-w-none text-white text-xs sm:text-base font-semibold">
            {t("title")}
          </span>
          <strong className="text-white sm:text-2xl font-ruberoid font-extrabold whitespace-nowrap">
            3 дня 02:48:36
          </strong>
        </div>
      </div>
    </section>
  );
}
