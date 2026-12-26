"use client";
import { withSiteTypography } from "@/shared/lib/typography";
import { useState } from "react";
import { CatalogDialog } from "@/shared/ui/catalog-dialog";
import { offers } from "@/widgets/services/config/services";
import styles from "./layout-footer.module.css";

export function PartnerServices() {
  const [open, setOpen] = useState(false);
  return withSiteTypography(<>
    <button id="service-yandex" type="button" className={styles.partnerTrigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>Партнёрские сервисы</button>
    {open && <CatalogDialog size="compact" title="Партнёрские сервисы" onClose={() => setOpen(false)}>
      <div className={styles.partnerDialog}>
        <p>Инструменты для вашего магазина. Условия подключения и использования указаны на сайте каждого сервиса.</p>
        <div className={styles.partnerLinks}>
          {offers.filter((offer) => offer.type === "Партнёрская ссылка" && offer.href).map((offer) => <a key={offer.id} href={offer.href!} target="_blank" rel="noopener noreferrer">{offer.name} ↗</a>)}
        </div>
      </div>
    </CatalogDialog>}
  </>);
}
