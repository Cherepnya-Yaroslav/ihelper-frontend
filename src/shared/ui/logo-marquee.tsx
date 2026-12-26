"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { CatalogDialog } from "./catalog-dialog";
import styles from "./logo-marquee.module.css";

const labels = {
  clients: {
    title: "Бренды, с которыми сотрудничаем",
    list: "Клиенты Айхелпер",
    all: "Все бренды",
    motion: "движение логотипов",
    columns: 6
  },
  platforms: {
    title: "Работаем с площадками",
    list: "Площадки",
    all: "Все площадки",
    motion: "движение площадок",
    columns: 7
  }
};

type Props<T> = {
  kind: keyof typeof labels;
  items: readonly T[];
  logos?: readonly T[];
  listClassName: string;
  renderLogo: (item: T, copy: boolean) => ReactNode;
  renderEntry: (item: T, close: () => void) => ReactNode;
};

export function LogoMarquee<T extends { id: string; name: string }>({
  kind, items, logos = items, listClassName, renderLogo, renderEntry
}: Props<T>) {
  const label = labels[kind];
  const compact = useMediaQuery("(max-width: 991px)");
  const [query, setQuery] = useState("");
  const searchable = compact && kind === "clients";
  const filter = searchable ? query.toLocaleLowerCase("ru").trim() : "";
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const moving = !reducedMotion && logos.length > label.columns;
  const [paused, setPaused] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [visible, setVisible] = useState(true);
  const viewport = useRef<HTMLDivElement>(null);
  const close = () => {
    setShowAll(false);
    setQuery("");
  };
  const entries = showAll
    ? items.filter(item => item.name.toLocaleLowerCase("ru").includes(filter))
        .sort((a, b) => a.name.localeCompare(b.name, "ru"))
    : [];

  useEffect(() => {
    if (!showAll) return;
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, [showAll]);

  useEffect(() => {
    const node = viewport.current;
    if (!moving || !node) return;
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer?.observe(node);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [moving]);

  return (
    <section className={styles.section} data-strip={kind} aria-labelledby={kind + "-title"}>
      <div className={styles.heading}>
        <h2 id={kind + "-title"}>{label.title}</h2>
        {moving && (
          <button
            type="button"
            className={styles.pause}
            aria-label={`${paused ? "Возобновить" : "Приостановить"} ${label.motion}`}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
          </button>
        )}
        <button type="button" aria-haspopup="dialog" onClick={() => setShowAll(true)}>
          {label.all} <ArrowUpRight size={17} aria-hidden />
        </button>
      </div>
      <div ref={viewport} className={styles.viewport} data-moving={moving || undefined}>
        <div
          className={styles.track}
          data-paused={paused || showAll || !visible || undefined}
          style={{ "--logo-count": logos.length, "--columns": label.columns } as CSSProperties}
        >
          {(moving ? [false, true] : [false]).map((copy) => (
            <ul
              key={copy ? "copy" : "original"}
              className={styles.marquee + " " + listClassName}
              aria-label={copy ? undefined : label.list}
              aria-hidden={copy || undefined}
              onClickCapture={copy ? (event) => {
                // Forward pointer clicks across the seam without duplicating interactive elements.
                const index = (event.target as Element).closest<HTMLElement>("li")?.dataset.copyIndex;
                const original = event.currentTarget.previousElementSibling;
                if (index !== undefined) original?.children[Number(index)]?.querySelector<HTMLElement>("a,button")?.click();
              } : undefined}
            >
              {logos.map((item, index) => (
                <li key={item.id} data-copy-index={copy ? index : undefined} data-platform={kind === "platforms" ? item.id : undefined}>
                  {renderLogo(item, copy)}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {showAll && (
        <CatalogDialog
          title={label.all}
          heading={<>{label.all} <span className={styles.total}>{items.length}</span></>}
          onClose={close}
        >
          {searchable && (
            <div className={styles.search}>
              <input
                type="search"
                value={query}
                placeholder="Найти бренд"
                aria-label="Найти бренд"
                onChange={event => setQuery(event.target.value)}
              />
              {query && <button type="button" onClick={() => setQuery("")}>Сбросить</button>}
            </div>
          )}
          {filter && !entries.length && <p role="status">Такого бренда нет в списке.</p>}
          <ul className={styles.directory}>
            {entries.map((item) => (
              <li key={item.id}>{renderEntry(item, close)}</li>
            ))}
          </ul>
        </CatalogDialog>
      )}
    </section>
  );
}
