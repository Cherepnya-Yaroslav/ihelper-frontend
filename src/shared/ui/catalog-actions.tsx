import type { ButtonHTMLAttributes, ReactNode } from "react";
import { withSiteTypography } from "@/shared/lib/typography";
import styles from "./catalog-actions.module.css";

export function CatalogRequestCta({ children }: { children: ReactNode }) {
  return withSiteTypography(
    <div className={styles.cta}>
      <div>
        <h2>Обсудим вашу задачу</h2>
        <p>Подберём услуги под задачи вашего бизнеса.</p>
      </div>
      {children}
    </div>
  );
}

export function CatalogMoreButton(
  props: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">
) {
  return (
    <button {...props} type="button" className={styles.more}>
      Показать ещё
    </button>
  );
}
