"use client";

import { ArrowLeftRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import { type CSSProperties, type SyntheticEvent, useState } from "react";
import { useUntil } from "@/shared/lib/use-until";
import { WINTER_BANNER_END } from "../config/winter";
import styles from "./hub-comparison.module.css";

export function HubComparison({ active, initialWinter }: { active: boolean; initialWinter: boolean }) {
  const winter = useUntil(WINTER_BANNER_END, initialWinter);
  const [split, setSplit] = useState<number | null>(null);
  const position = split ?? 50;
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const required = winter ? ["tree"] : ["mountains", "sneaker"];
  const failed = required.some((part) => loaded[part] === false);
  const pending = !failed && required.some((part) => !loaded[part]);
  function imageEvents(part: string) {
    const settle = (ok: boolean) =>
      setLoaded((current) => current[part] === ok ? current : { ...current, [part]: ok });
    return {
      onLoad: (event: SyntheticEvent<HTMLImageElement>) => settle(event.currentTarget.naturalWidth > 0),
      onErrorCapture: () => settle(false)
    };
  }

  return (
    <div
      className={styles.comparison}
      style={{ "--hub-split": `${position}%` } as CSSProperties}
      data-winter={winter || undefined}
      aria-busy={pending}
      data-failed={failed || undefined}
      data-preview={(!pending && !failed && split === null) || undefined}
    >
      {winter ? (
        <>
          <Image
            {...imageEvents("tree")}
            className={styles.tree}
            src="/img/showcase/hub-winter.webp"
            alt="Ель в заснеженном лесу и та же ель с украшениями на карточке товара"
            width={1086}
            height={1448}
            priority={active}
            unoptimized
          />
          {loaded.tree && <div className={styles.forest} />}
          <div className={styles.labels} aria-hidden="true">
            <span>Исходное фото</span>
            <span>Карточка товара</span>
          </div>
        </>
      ) : (
        <>
          <Image
            {...imageEvents("mountains")}
            className={styles.mountains}
            src="/img/showcase/hub-mountains.webp"
            alt=""
            width={1440}
            height={960}
            priority={active}
            unoptimized
          />
          <div className={styles.studio} />
          <Image
            {...imageEvents("sneaker")}
            className={styles.sneaker}
            src="/img/showcase/hub-sneaker.webp"
            alt="Белый кроссовок на студийном фоне и в горах"
            width={1360}
            height={680}
            priority={active}
            unoptimized
          />
        </>
      )}
      {pending && <ShimmerSkeleton fill className={styles.loading} />}
      {failed && <span className={styles.unavailable}>Не удалось загрузить сравнение</span>}
      <input
        disabled={pending || failed}
        className={styles.slider}
        type="range"
        aria-label="Сравнить фото до и после обработки в ИИ-студии"
        aria-valuetext={`До обработки ${position}%, после обработки ${100 - position}%`}
        min={0}
        max={100}
        value={position}
        onFocus={() => setSplit(position)}
        onChange={(event) => setSplit(event.currentTarget.valueAsNumber)}
      />
      <div className={styles.divider} aria-hidden="true" />
      <span className={styles.handle} aria-hidden="true">
        <ArrowLeftRight />
      </span>
      <a
        className={styles.link}
        href="https://mp.ihelper-seller.com/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Открыть сервис Айхелпер ХАБ"
      >
        <span className={styles.title}>
          <strong>Айхелпер ХАБ</strong>
          ИИ-студия
        </span>
        <span className={styles.arrow}><ArrowUpRight aria-hidden="true" /></span>
      </a>
    </div>
  );
}
