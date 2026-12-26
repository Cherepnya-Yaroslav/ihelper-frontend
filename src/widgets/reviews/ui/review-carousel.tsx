"use client";
import { SpriteArt } from "@/shared/ui/loading-image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { ProductArt, type Product } from "@/shared/ui/product-art";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { SlideDots } from "@/shared/ui/slide-dots";
import { useSlideControls } from "@/shared/ui/use-slide-controls";
import { keepWordsTogether } from "@/shared/lib/typography";
import type { Review } from "../config/catalog";
import styles from "./review-carousel.module.css";

const products: Record<string, Product> = {
  "rev-velostrana": "bicycle",
  "rev-maxler": "nutrition",
  "rev-sundays": "sofa",
  "rev-vertex-tools": "drill",
  "rev-diamant-online": "jewellery",
  "rev-labbra": "purse",
  "rev-bbk-yandex": "screen",
  "rev-mebel24": "chair",
  "rev-superstep": "shoe",
  "rev-3smart-effect": "appliance",
  "rev-biopuzzles": "puzzle",
  "rev-smileking": "bowl",
  "rev-bbk-original": "screen",
  "rev-velosklad": "bicycle",
  "rev-resanta": "drill"
};
const additionalProducts: Record<string, string> = {
  "rev-karcher": "left top",
  "rev-puls": "right top",
  "rev-simfer": "left bottom",
  "rev-r-climate": "right bottom"
};
const serial = (n: number) => String(n).padStart(2, "0");
const brandName = (item: Review) =>
  item.id === "rev-simfer" ? "ТБТ" : item.company_name.replace(/^ООО «(.*)»$/, "$1");
const rotationDelay = 8_000;

function useReviewRotation(enabled: boolean, index: number, next: () => void) {
  const stage = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const rotating = enabled && visible && !focused;

  useEffect(() => {
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    let observer: IntersectionObserver | undefined;
    if (stage.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          inView = entry.intersectionRatio >= 0.3;
          update();
        },
        { threshold: 0.3 }
      );
      observer.observe(stage.current);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(next, rotationDelay);
    return () => window.clearTimeout(timer);
  }, [rotating, index, next]);

  return { stage, rotating, setFocused };
}

function Badge({
  item,
  number,
  mobile,
  service,
  leaving
}: {
  item: Review;
  number: number;
  mobile?: boolean;
  service?: ReactNode;
  leaving: boolean;
}) {
  const product = products[item.id];
  const backgroundPosition = additionalProducts[item.id];
  return (
    <div className={styles.suspension} aria-hidden={leaving} data-leaving={leaving}>
      <div className={styles.band} aria-hidden />
      <div className={styles.badge}>
        <span className={styles.clip} aria-hidden />
        {mobile ? (
          <div className={styles.context}>
            {service ?? item.service_title}
            {item.platform && <span>{item.platform}</span>}
          </div>
        ) : (
          <span className={styles.code} aria-hidden>
            Клиент / {serial(number)}
          </span>
        )}
        <div className={styles.product} aria-hidden>
          {product && <ProductArt name={product} />}
          {backgroundPosition && (
            <SpriteArt
              sheet="review-products.webp"
              className={styles.additional}
              data-wide={item.id === "rev-r-climate" || undefined}
              style={{ backgroundPosition }}
            />
          )}
        </div>
        <strong className={styles.name} data-long={brandName(item).length > 11}>
          {mobile && item.clientHref ? (
            <a href={item.clientHref} target="_blank" rel="noopener noreferrer">
              {brandName(item)} <ArrowUpRight size={17} aria-hidden />
            </a>
          ) : (
            brandName(item)
          )}
        </strong>
        {(!mobile || item.author_name) && (
          <div className={styles.byline}>{item.author_name ?? item.platform}</div>
        )}
        {(!mobile || item.author_role) && (
          <span className={styles.position}>{item.author_role ?? item.service_title}</span>
        )}
        <div className={"showcase-barcode " + styles.barcode} aria-hidden />
      </div>
    </div>
  );
}

export function ReviewCarousel({
  items,
  initialId,
  onLeaveTarget,
  serviceLink,
  caseHref,
  paused,
  onPauseChange,
  onRead
}: {
  items: Review[];
  initialId?: string;
  onLeaveTarget: () => void;
  serviceLink: (item: Review) => ReactNode;
  caseHref: (item: Review) => string | undefined;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  onRead: () => void;
}) {
  const mobile = useMediaQuery("(max-width: 991px)");
  const [slide, setSlide] = useState({ index: 0, from: -1, step: 1 });
  const targetIndex = items.findIndex((entry) => entry.id === initialId);
  const index = targetIndex >= 0 ? targetIndex : slide.index;
  const { from, step } = slide;
  const move = useCallback(
    (delta: number) => {
      if (!delta || items.length < 2) return;
      if (initialId) onLeaveTarget();
      setSlide({
        from: index,
        index: (index + delta + items.length) % items.length,
        step: Math.sign(delta)
      });
    },
    [index, initialId, items.length, onLeaveTarget]
  );
  const next = useCallback(() => move(1), [move]);
  const rotation = useReviewRotation(items.length > 1 && !paused, index, next);
  useEffect(() => {
    if (paused || items.length < 2) return;
    function onScroll() {
      // Section navigation itself returns the page to the top.
      if (window.scrollY > 0) onRead();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [paused, items.length, onRead]);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion = () => {
      if (motion.matches) onPauseChange(true);
    };
    respectMotion();
    motion.addEventListener("change", respectMotion);
    return () => motion.removeEventListener("change", respectMotion);
  }, [onPauseChange]);
  function moveManually(delta: number) {
    onRead();
    move(delta);
  }
  const controls = useSlideControls(moveManually, items.length > 1 ? rotation.stage : undefined, mobile);
  const item = items[index];
  if (!item) return null;
  const project = caseHref(item);
  const first = Math.min(Math.floor(index / 3) * 3, Math.max(0, items.length - 3));
  return (
    <div
      ref={rotation.stage}
      className={styles.stage}
      role="region"
      aria-label="Отзывы клиентов"
      aria-roledescription="Карусель"
      onFocus={(event) =>
        rotation.setFocused(
          event.target.matches("a:focus-visible, button:not([data-playback]):focus-visible")
        )
      }
      onBlur={() => rotation.setFocused(false)}
      {...controls}
      style={{ "--step": step } as CSSProperties}
    >
      <div
        className={styles.holder}
        onPointerDown={mobile ? onRead : undefined}
        data-motion={from >= 0 && targetIndex < 0}
      >
        {!mobile && from >= 0 && targetIndex < 0 && (
          <Badge key={"exit" + from} item={items[from]} number={from + 1} leaving />
        )}
        <Badge
          key={item.id}
          item={item}
          number={index + 1}
          mobile={mobile}
          service={mobile ? serviceLink(item) : null}
          leaving={false}
        />
      </div>
      <article
        className={styles.text}
        id={item.id}
        onPointerDown={onRead}
        tabIndex={-1}
        aria-label={`Отзыв: ${item.company_name}`}
        aria-live={rotation.rotating ? "off" : "polite"}
        aria-atomic="true"
      >
        {!mobile && (
          <div className={styles.meta}>
            {item.clientHref ? (
              <a href={item.clientHref} target="_blank" rel="noopener noreferrer">
                {brandName(item)} <ArrowUpRight size={16} aria-hidden />
              </a>
            ) : (
              <strong>{brandName(item)}</strong>
            )}
            {serviceLink(item)}
            {item.platform && <span>{item.platform}</span>}
            {(item.author_name || item.author_role) && (
              <span className={styles.author} data-with-platform={item.platform ? true : undefined}>
                {item.author_name}
                {item.author_role && <span className={styles.authorRole}>{item.author_role}</span>}
              </span>
            )}
          </div>
        )}
        <blockquote
          key={item.id}
          className={styles.quote}
          data-long={item.quote.length > 230 || undefined}
        >
          {keepWordsTogether(item.quote)}
        </blockquote>
        {project && (
          <a className={styles.caseLink} href={project}>
            Смотреть кейс →
          </a>
        )}
      </article>
      {items.length > 1 && (
        <div className={styles.controls}>
          {mobile ? (
            <SlideDots index={index} total={items.length} label="Отзыв" onMove={moveManually} />
          ) : (
            <>
              <button
                type="button"
                className={styles.arrow}
                aria-label="Предыдущий отзыв"
                onClick={() => moveManually(-1)}
              >
                <ArrowLeft />
              </button>
              {items.slice(first, first + 3).map((review, i) => (
                <button
                  type="button"
                  className={styles.brand}
                  key={review.id}
                  data-long={brandName(review).length > 11}
                  aria-pressed={i + first === index}
                  onClick={() => moveManually(i + first - index)}
                >
                  {brandName(review)}
                  {rotation.rotating && i + first === index && (
                    <span
                      aria-hidden
                      className={styles.progress}
                      style={{ animationDuration: rotationDelay + "ms" }}
                    />
                  )}
                </button>
              ))}
              <button
                type="button"
                className={styles.arrow}
                aria-label="Следующий отзыв"
                onClick={() => moveManually(1)}
              >
                <ArrowRight />
              </button>
              <span className={styles.count}>
                {serial(index + 1)} / {serial(items.length)}
              </span>
            </>
          )}
          <button
            type="button"
            className={styles.playback}
            data-playback=""
            aria-label={paused ? "Включить автопрокрутку отзывов" : "Остановить автопрокрутку отзывов"}
            onClick={() => onPauseChange(!paused)}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      )}
    </div>
  );
}
