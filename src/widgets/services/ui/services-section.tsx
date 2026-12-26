"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown } from "lucide-react";
import { withSiteTypography } from "@/shared/lib/typography";
import { readSiteFilters, sectionHref, writeSiteFilters } from "@/shared/lib/site-filters";
import { useLeadRequest } from "@/shared/ui/lead-request-provider";
import { caseStudies } from "@/widgets/cases/config/catalog";
import { reviews } from "@/widgets/reviews/config/catalog";
import {
  tariffCards,
  hubCards,
  extraCards,
  offers,
  resolveServiceId,
  type ServiceId,
  type ServiceCardData,
  type TariffCard
} from "../config/services";
import styles from "./services-section.module.css";

const all = [...tariffCards, ...hubCards, ...extraCards];

type Props = {
  embedded?: boolean;
  active?: boolean;
  headingLevel?: 1 | 2;
  onExplore?: (kind: "cases" | "reviews", direction: ServiceId) => void;
};

type CardProps = {
  card: ServiceCardData;
  query: string;
  selected: boolean;
  onExplore?: Props["onExplore"];
};

function cardFromLocation(request: string | null, anchor: string) {
  const key = anchor.startsWith("service-") ? anchor.slice(8) : request;
  const direction = resolveServiceId(key);
  return (
    all.find((card) => card.id === key || (key && card.legacyAnchor === key)) ??
    all.find((card) => card.direction === direction)
  );
}

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

function ProjectLink({ card, query }: Pick<CardProps, "card" | "query">) {
  const { openLead } = useLeadRequest();
  const params = writeSiteFilters(query, { direction: "all", platforms: [] });
  params.delete("case");
  params.delete("review");
  params.set("modal", "services");
  params.set("service", card.id);
  return (
    <a
      className={card.kind === "Тариф" ? "showcase-action" : styles.connect}
      aria-haspopup="dialog"
      href={"/?" + params + "#services-contacts"}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        openLead({ serviceId: card.id });
      }}
    >
      Обсудить проект <ArrowRight aria-hidden />
    </a>
  );
}

function ExploreLinks({ card, query, onExplore }: Pick<CardProps, "card" | "query" | "onExplore">) {
  const params = writeSiteFilters(query, {
    direction: card.direction,
    platforms: readSiteFilters(query).platforms
  });
  const links = (["cases", "reviews"] as const).filter((kind) =>
    kind === "cases"
      ? caseStudies.some((item) => item.category === card.direction)
      : reviews.some((item) => resolveServiceId(item.service_slug) === card.direction)
  );
  return links.map((kind) => (
    <a
      key={kind}
      href={sectionHref(kind, params)}
      onClick={(event) => {
        if (!onExplore || !isPlainClick(event)) return;
        event.preventDefault();
        onExplore(kind, card.direction);
      }}
    >
      {kind === "cases" ? "Кейсы" : "Отзывы"} <ArrowUpRight aria-hidden size={16} />
    </a>
  ));
}

function TariffPrice({ price }: { price: string }) {
  const [amount, unit] = price.split(" за ");
  const [rate, minimum] = price.split(", но не менее ");
  return withSiteTypography(
    <div className={styles.price}>
      <strong>{minimum ? "от " + minimum : amount}</strong>
      <span>{minimum ? rate : unit && "за " + unit.replace("1 МП", "1 маркетплейс")}</span>
    </div>
  );
}

type TariffProps = CardProps & {
  card: TariffCard;
  expanded: boolean;
  onToggle?: () => void;
};

function Tariff({ card, query, selected, onExplore, expanded, onToggle }: TariffProps) {
  const offer = offers.find((item) => item.id === card.id);
  if (!offer) return null;
  return (
    <article
      className={styles.tariff}
      id={`service-${card.id}`}
      data-service-card
      data-selected={selected}
    >
      <div className={styles.summary}>
        <div className={styles.tariffTitle}>
          <h3>{card.title}</h3>
          <span>{card.kind}</span>
        </div>
        <TariffPrice price={offer.price} />
        {onToggle && <button
          className={styles.planToggle}
          type="button"
          aria-label={`Состав тарифа «${card.title}»`}
          aria-expanded={expanded}
          aria-controls={`plan-${card.id}`}
          onClick={onToggle}
        >
          <ChevronDown size={21} aria-hidden />
        </button>}
      </div>
      <div className={styles.planDetails} id={`plan-${card.id}`} data-expanded={expanded}>
        <ul className={styles.composition}>
          {card.features.map((task) => (
            <li key={task}><Check aria-hidden size={16} /><span>{task}</span></li>
          ))}
        </ul>
        <ProjectLink card={card} query={query} />
        <div className={styles.links}>
          <ExploreLinks card={card} query={query} onExplore={onExplore} />
        </div>
      </div>
    </article>
  );
}

function AdditionalService({ card, query, selected }: CardProps) {
  const offer = offers.find((item) => item.id === card.id);
  if (!offer) return null;
  return (
    <article className={styles.row} id={`service-${card.id}`} data-service-card data-selected={selected}>
      {card.legacyAnchor && <span className={styles.anchor} id={`service-${card.legacyAnchor}`} />}
      <h3>{card.title}</h3>
      {card.kind !== "Айхелпер ХАБ" && <p>{card.summary}</p>}
      <strong>{offer.price.replace("за оформление карточки", "за карточку")}</strong>
      <ProjectLink card={card} query={query} />
    </article>
  );
}

export function ServicesSection({ active, embedded = false, headingLevel = 2, onExplore }: Props) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const search = useSearchParams();
  const query = search.toString();
  const request = search.get("service") ?? search.get("direction");
  const isActive = active ?? (!embedded || search.get("modal") === "services");
  const [selected, setSelected] = useState<ServiceCardData>();
  const compact = useMediaQuery("(max-width: 900px)");
  const [expandedPlan, setExpandedPlan] = useState<string>();
  const [extrasOpen, setExtrasOpen] = useState(false);
  useEffect(() => {
    if (!isActive) return;
    let frame: number;
    const sync = () => {
      const anchor = window.location.hash.slice(1);
      const isGroup = anchor === "services-hub" || anchor === "services-extra";
      const target = isGroup ? undefined : cardFromLocation(request, anchor);
      setSelected(target);
      setExpandedPlan(target?.kind === "Тариф" ? target.id : undefined);
      setExtrasOpen(anchor === "services-extra" || Boolean(target && extraCards.includes(target)));
      cancelAnimationFrame(frame);
      if ((!target && !isGroup) || anchor === "services-contacts" || anchor === "services-quote") return;
      frame = requestAnimationFrame(() => {
        const destination = document.getElementById(target ? "service-" + target.id : anchor);
        destination?.scrollIntoView({ block: target && target.kind !== "Тариф" ? "center" : "start" });
        const controls = destination?.querySelectorAll<HTMLElement>("button, a");
        Array.from(controls ?? []).find(control => control.getClientRects().length)?.focus({ preventScroll: true });
      });
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", sync);
    };
  }, [request, isActive]);

  function toggleExtras(event: MouseEvent<HTMLButtonElement>) {
    const toggle = event.currentTarget;
    setExtrasOpen(!extrasOpen);
    if (extrasOpen) return;
    requestAnimationFrame(() => {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      toggle.closest("section")?.scrollIntoView?.({ block: "start", behavior: reduced ? "instant" : "smooth" });
    });
  }

  return withSiteTypography(
    <div className={"showcase-page " + styles.section}>
      <Heading id="services-title" tabIndex={-1} className="showcase-section-title">Наши услуги</Heading>
      <div className={styles.shortcuts}>
        <a href="#services-hub">Айхелпер ХАБ <ArrowDown size={16} aria-hidden /></a>
        <a href="#services-extra" onClick={() => setExtrasOpen(true)}>Разовые услуги <ArrowDown size={16} aria-hidden /></a>
      </div>
      <section id="services-tariffs" aria-label="Тарифы" className={styles.tariffs}>
        {tariffCards.map((card) => (
          <Tariff
            key={card.id}
            card={card}
            query={query}
            selected={selected === card}
            onExplore={onExplore}
            expanded={expandedPlan === card.id}
            onToggle={compact ? () => {
              if (expandedPlan === card.id) return setExpandedPlan(undefined);
              setExpandedPlan(card.id);
              requestAnimationFrame(() =>
                document.getElementById("service-" + card.id)?.scrollIntoView({ block: "nearest" })
              );
            } : undefined}
          />
        ))}
      </section>
      <section id="services-hub" aria-labelledby="hub-title" className={styles.hub}>
        <div className={styles.intro}>
          <div>
            <h2 id="hub-title">Айхелпер ХАБ</h2>
            <p>Управляйте каталогами площадок в одном окне и создавайте контент в ИИ-студии.</p>
          </div>
          <a className="showcase-action" href="https://mp.ihelper-seller.com/" target="_blank" rel="noopener noreferrer">
            Открыть Айхелпер ХАБ <ArrowUpRight aria-hidden />
          </a>
        </div>
        <div className={styles.features}>
          {hubCards.map((card) => (
            <AdditionalService key={card.id} card={card} query={query} selected={selected === card} />
          ))}
        </div>
      </section>
      <section className={styles.extras} id="services-extra" aria-labelledby="extras-title">
        <h2>
          <button type="button" id="extras-title" aria-expanded={extrasOpen} aria-controls="extras-list" onClick={toggleExtras}>
            Разовые услуги
            <span className={styles.disclosure} aria-hidden>
              {extrasOpen ? "Свернуть" : <>Показать <span>все {extraCards.length}</span></>}
              <ChevronDown size={21} />
            </span>
          </button>
        </h2>
        <div id="extras-list" className={styles.extraList} hidden={!extrasOpen} inert={!extrasOpen}>
          <div>
            {extraCards.map((card) => (
              <AdditionalService key={card.id} card={card} query={query} selected={selected === card} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
