import { ArrowRight, ChartNoAxesCombined, Layers, ShoppingBag, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { withSiteTypography } from "@/shared/lib/typography";
import styles from "./direction-leads.module.css";

const directions = [
  {
    title: "Маркетплейсы",
    icon: ShoppingBag,
    summary: "Ведём магазины на маркетплейсах. Планируем поставки, следим за остатками, управляем ценами и акциями.",
    owner: "Евгений Торшин"
  },
  {
    title: "Реклама и соцсети",
    icon: ChartNoAxesCombined,
    summary: "Привлекаем покупателей через рекламу и соцсети. Создаём контент и измеряем вклад каждой кампании в продажи.",
    owner: "Роман Дедов"
  },
  {
    title: "Технические решения",
    icon: Workflow,
    summary: "Запускаем кабинеты продавцов, связываем склады с маркетплейсами через API и автоматизируем обмен данными.",
    owner: "Данил Корнеев"
  },
  {
    title: "Айхелпер ХАБ",
    icon: Layers,
    summary: "Синхронизируем каталоги на разных площадках. В ИИ‑студии готовим описания, инфографику и видео для карточек.",
    owner: "Илья Шаповалов"
  }
];

interface Props {
  children: ReactNode;
  onRequest: () => void;
  onTariffs: () => void;
}

export function DirectionLeads({ children, onRequest, onTariffs }: Props) {
  return withSiteTypography(
    <div className={styles.stage}>
      {children}
      <div className={styles.grid}>
        {directions.map(({ icon: Icon, title, summary, owner }) => (
          <article key={title}>
            <Icon aria-hidden strokeWidth={1.65} />
            <h2>{title}</h2>
            <p>{summary}</p>
            <p className={styles.owner}>Направление ведёт <strong>{owner}</strong></p>
          </article>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="button" className="showcase-action" data-variant="outline" onClick={onRequest} aria-haspopup="dialog">
          Обсудить проект <ArrowRight aria-hidden />
        </button>
        <button type="button" className="showcase-action" data-variant="outline" onClick={onTariffs}>
          Тарифы и услуги <ArrowRight aria-hidden />
        </button>
      </div>
    </div>
  );
}
