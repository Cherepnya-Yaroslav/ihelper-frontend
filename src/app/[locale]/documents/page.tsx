import type { Metadata } from "next";
import { ArrowUpRight, Cookie, FilePenLine, Mail, Phone, ScrollText, ShieldCheck } from "lucide-react";
import { withSiteTypography } from "@/shared/lib/typography";
import UiLink from "@/shared/ui/ui-link";
import { CommerceArt, InformationPage } from "../information-page";
import { RegistrationNumber } from "./registration-number";
import styles from "./documents-page.module.css";

export const metadata: Metadata = {
  title: "Правовая информация",
  description: "Документы и контактная информация основного сайта ihelper-seller.com."
};

export const dynamic = "force-static";

const commonDocuments = [
  {
    title: "Политика конфиденциальности",
    description: "Порядок обработки и защиты персональных данных пользователей.",
    href: "/documents/privacy",
    icon: ShieldCheck
  },
  {
    title: "Согласие на обработку персональных данных",
    description: "Согласие пользователя сайта на обработку персональных данных.",
    href: "/documents/personal-data",
    icon: FilePenLine
  },
  {
    title: "Политика в отношении файлов данных сайта (cookie)",
    description: "Информация о файлах данных сайта (cookie) и похожих технологиях на основном сайте Айхелпер.",
    href: "/documents/cookies",
    icon: Cookie
  },
  {
    title: "Публичная оферта",
    description: "Оферта на оказание услуг по действующим тарифам.",
    href: "/documents/offer",
    icon: ScrollText
  }
];

export default function DocumentsPage() {
  return withSiteTypography(
    <InformationPage title="Правовая информация">
      <div className={styles.layout}>
        <section className={styles.documents} aria-label="Правовые документы">
          {commonDocuments.map(({ href, title, description, icon: Icon }) => (
            <UiLink key={href} href={href} className={styles.document}>
              <Icon className={styles.icon} aria-hidden="true" />
              <span>
                <strong>{title}</strong>
                <span className={styles.description}>{description}</span>
              </span>
              <span className={styles.arrow}>
                <ArrowUpRight aria-hidden="true" />
              </span>
            </UiLink>
          ))}
        </section>

        <section className={styles.company} aria-label="Реквизиты и контакты">
          <div className={styles.identity}>
            <div>
              <p className="showcase-dot">Реквизиты</p>
              <h2>ООО «АЙХЕЛПЕР»</h2>
            </div>
            <CommerceArt subject="documents" />
          </div>
          <p className={styles.address}>
            123112, г. Москва, вн.тер.г. Муниципальный округ Пресненский, наб. Пресненская, д. 8 стр. 1, помещ. 493м
          </p>
          <div className={styles.registration}>
            <RegistrationNumber label="ИНН" value="9703201483" />
            <RegistrationNumber label="ОГРН" value="1257700000910" />
          </div>
          <address className={styles.contacts}>
            <h2>Контактная информация</h2>
            <a href="mailto:info@ihelper-team.com"><Mail aria-hidden="true" />info@ihelper-team.com</a>
            <a href="tel:+79200014157"><Phone aria-hidden="true" />+7 (920) 001-41-57</a>
          </address>
        </section>
      </div>
    </InformationPage>
  );
}
