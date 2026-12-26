"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { LoadingImage } from "@/shared/ui/loading-image";
import { useEffect, useRef, useState } from "react";
import { keepWordsTogether } from "@/shared/lib/typography";
import { useSlideControls } from "@/shared/ui/use-slide-controls";
import type { Promotion } from "../config/promo";
import styles from "./promo-carousel.module.css";

export function PromoCarousel({ items }: { items: readonly Promotion[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const count = items.length;
  const current = index < count ? index : 0;
  const { onKeyDown, ...swipe } = useSlideControls(move);

  useEffect(() => {
    if (count < 2) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const timer = window.setInterval(() => {
      if (document.hidden || viewport.current?.matches(":hover, :focus-within")) return;
      setIndex((value) => (value + 1) % count);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced]);

  if (!count) return null;

  function move(step: number) {
    setPaused(true);
    setIndex((current + step + count) % count);
  }

  return (
    <aside className={styles.slot} aria-label={count === 1 ? items[0].label : "Рекламные предложения"}>
      <div className={styles.slides} ref={viewport} {...(count > 1 && swipe)}>
        {items.map((item, position) => (
          <div key={item.id} className={styles.banner} inert={current !== position} aria-hidden={current !== position}>
            <span className={styles.logo}>
              <LoadingImage src={item.logo} alt={item.brand} width={156} height={38} unoptimized />
            </span>
            <span className={styles.copy}>{keepWordsTogether(item.copy)}</span>
            <span className={styles.terms}>
              {keepWordsTogether(item.terms)}{" "}
              <a href={item.termsUrl} target="_blank" rel="noopener noreferrer">Условия акции</a>
            </span>
            <div className={styles.disclosure}>
              <span>Реклама</span>
              <span>Рекламодатель: {item.disclosure.advertiser} · ИНН: {item.disclosure.inn} · erid: {item.disclosure.erid}</span>
            </div>
            <a href={item.href} aria-label={item.action} target="_blank" rel="noopener noreferrer" className={styles.action}>
              {keepWordsTogether(item.action)} <ArrowUpRight size={17} aria-hidden />
            </a>
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className={styles.controls} role="group" aria-label="Баннеры">
          <button type="button" onKeyDown={onKeyDown} onClick={() => move(-1)} aria-label="Предыдущий баннер">
            <ChevronLeft size={18} aria-hidden />
          </button>
          <span aria-live={paused || reduced ? "polite" : "off"}>{current + 1} из {count}</span>
          <button type="button" onKeyDown={onKeyDown} onClick={() => move(1)} aria-label="Следующий баннер">
            <ChevronRight size={18} aria-hidden />
          </button>
          {!reduced && (
            <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Возобновить смену баннеров" : "Остановить смену баннеров"}>
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
