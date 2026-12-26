"use client";

import { catalogCategories, platforms, type PlatformId } from "@/widgets/cases/config/catalog";
import { serviceGroups, type ServiceId } from "@/widgets/services/config/services";
import { PlatformFilter, ResetFilters } from "./platform-filter";
import { MobileDirection } from "./mobile-filter";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { DirectionTabs } from "./direction-tabs";
import styles from "./catalog-filters.module.css";

type Selection = {
  direction: ServiceId | "all";
  platforms: PlatformId[];
};

type Props = {
  section: "cases" | "reviews";
  embedded: boolean;
  count: number;
  filters: Selection;
  available: readonly PlatformId[];
  onChange: (filters: Selection) => void;
};

export function CatalogFilters({ section, embedded, count, filters, available, onChange }: Props) {
  const { direction, platforms: selected } = filters;
  const mobile = useMediaQuery("(max-width: 991px)");
  const Direction = mobile ? MobileDirection : DirectionTabs;
  const Heading = embedded ? "h2" : "h1";
  const options: { id: Selection["direction"]; label: string }[] = [
    { id: "all", label: "Все направления" },
    ...catalogCategories
  ];
  const extra = serviceGroups.find((entry) => entry.id === direction);
  if (extra && !options.some((option) => option.id === direction)) {
    options.push({ id: extra.id, label: extra.title });
  }
  const choices = platforms.filter(({ id }) => available.includes(id) || selected.includes(id));
  const controls = section + "-results";
  const isCases = section === "cases";

  return (
    <header className={styles.header}>
      <div className={styles.titleRow}>
        <Heading id={section + "-title"} tabIndex={-1} className="showcase-section-title">
          {isCases ? "Кейсы клиентов" : "Отзывы клиентов"}
        </Heading>
        <span role="status">Найдено: {count}</span>
      </div>
      <div className={styles.bar}>
        <Direction
          id={section + "-tab"}
          label={mobile ? "Все направления" : isCases ? "Направления кейсов" : "Направления отзывов"}
          value={direction}
          options={options}
          onChange={(next) => onChange({ direction: next, platforms: [] })}
          controls={controls}
        />
        <div className={styles.platforms}>
          {(direction !== "all" || selected.length > 0) && (
            <ResetFilters onReset={() => onChange({ direction: "all", platforms: [] })} />
          )}
          {choices.length > 0 && (
            <PlatformFilter
              id={section + "-platforms"}
              catalog
              hint={isCases ? undefined : "reviews-platforms"}
              options={choices}
              value={selected}
              onChange={(next) => onChange({ direction, platforms: next })}
            />
          )}
        </div>
      </div>
    </header>
  );
}
