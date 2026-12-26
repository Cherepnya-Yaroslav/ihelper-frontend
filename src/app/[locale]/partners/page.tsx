import type { Metadata } from "next";
import { ArrowUpRight, Info } from "lucide-react";
import { offers } from "@/widgets/services/config/services";
import { withSiteTypography } from "@/shared/lib/typography";
import { CommerceArt, InformationPage } from "../information-page";
import styles from "./partners.module.css";

export const metadata: Metadata = {
  title: "Партнёрские сервисы",
  description: "Оплата, доставка и запуск интернет-магазина: партнёрские сервисы для вашего бизнеса."
};

const benefits = {
  "yandex-pay": {
    title: "Удобная оплата заказов",
    text: "Яндекс Пэй помогает принимать оплату в интернет-магазине. Сплит позволяет покупателю разделить платёж на части. Подключение и доступность способов оплаты зависят от условий сервиса."
  },
  "yandex-delivery": {
    title: "Доставка покупателю",
    text: "Яндекс Доставка помогает организовать отправку заказов из интернет-магазина. Доступные способы, географию и стоимость доставки можно проверить на сайте сервиса."
  },
  "yandex-kit": {
    title: "Собственный интернет-магазин",
    text: "Яндекс KIT — платформа для запуска магазина с каталогом товаров, оплатой и доставкой. Айхелпер помогает с настройкой и сопровождением магазина."
  }
};

function isIllustrated(id: string): id is keyof typeof benefits {
  return Object.hasOwn(benefits, id);
}

export default function PartnersPage() {
  return withSiteTypography(
    <InformationPage title="Партнёрские сервисы">
      <div className={styles.grid}>
        {offers.map(({ type, href, id, name, description }) => {
          if (type !== "Партнёрская ссылка" || !href) return null;
          const benefit = isIllustrated(id) ? benefits[id] : undefined;
          return (
            <article key={id} className={styles.service}>
              <div className={styles.visual}>
                {isIllustrated(id) && <CommerceArt subject={id} />}
              </div>
              <span className={`showcase-dot ${styles.brand}`}>{name}</span>
              <h2>{benefit?.title ?? name}</h2>
              <p>{benefit?.text ?? description}</p>
              <a
                href={href}
                aria-label={`Перейти на сайт сервиса ↗ ${name}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Перейти на сайт сервиса <ArrowUpRight aria-hidden="true" />
              </a>
            </article>
          );
        })}
      </div>
      <p className={styles.note}>
        <Info size={18} aria-hidden="true" />
        Ссылки партнёрские. Условия подключения, тарифы и доступность услуг определяет соответствующий сервис.
      </p>
    </InformationPage>
  );
}
