import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { withSiteTypography } from "@/shared/lib/typography";
import { EmployerRating } from "@/shared/ui/employer-rating";
import UiLink from "@/shared/ui/ui-link";
import styles from "./layout-footer.module.css";

export function LayoutFooter() {
  return withSiteTypography(
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.company}>
          <p className={styles.copyright}>© {new Date().getFullYear()} Айхелпер</p>
          <p>123112, г. Москва, Пресненская наб., д. 8, стр. 1, помещ. 493м</p>
        </div>
        <div className={styles.details}>
          <address className={styles.contacts}>
            <a href="tel:+79200014157">
              <Phone aria-hidden="true" />
              +7 920 001-41-57
            </a>
            <a href="mailto:info@ihelper-team.com">
              <Mail aria-hidden="true" />
              info@ihelper-team.com
            </a>
          </address>
          <div className={styles.links}>
            <UiLink href="/documents">
              Правовая информация
              <ArrowUpRight aria-hidden="true" />
            </UiLink>
            <span id="service-yandex">
              <UiLink href="/partners">
                Партнёрские сервисы
                <ArrowUpRight aria-hidden="true" />
              </UiLink>
            </span>
          </div>
        </div>
        <div className={styles.community}><EmployerRating /></div>
      </div>
    </footer>
  );
}
