"use client";

import { CursorHint } from "@/shared/ui/cursor-hint";
import { useLeadRequest } from "@/shared/ui/lead-request-provider";
import { PromoCarousel } from "./promo-carousel";
import {ArrowUpRight, UserRound} from "lucide-react";
import { homePromotions, type Promotion } from "../config/promo";
import { withTypography } from "@/shared/lib/typography";
import { useSearchParams } from "next/navigation";
import { sectionHref } from "@/shared/lib/site-filters";
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useState
} from "react";
import UiLink from "@/shared/ui/ui-link";
import { Logo } from "@/shared/ui/logo";
import type { ServiceId } from "@/widgets/services/config/services";
import { ServicesSection } from "@/widgets/services/ui/services-section";
import {
  headerNavItems,
  type HeaderModalKind
} from "../config/header";
import { SectionLabel } from "./section-label";
import { LayoutNavigation } from "./layout-navigation";
import styles from "./layout-header.module.css";

interface LayoutHeaderProps {
  onRequestQuote?: () => void;
  onServiceExplore?: (
    kind: "cases" | "reviews",
    direction: ServiceId
  ) => void;
  onOpenModal?: (
    modal: HeaderModalKind
  ) => void;
  onServicesChange?: (
    isOpen: boolean
  ) => void;
  onHomeClick?: () => void;
  servicesOpen?: boolean;
  casesOpen?: boolean;
  reviewsOpen?: boolean;
  newsActive?: boolean;
  position?: "fixed" | "sticky";
  sectionViews?: boolean;
  showPromo?: boolean;
  promotions?: readonly Promotion[];
  onInfohubClick?: () => void;
}

function modalHref(
  modal: HeaderModalKind,
  search: string
) {
  return [
    "about",
    "services",
    "cases",
    "reviews"
  ].includes(modal)
    ? sectionHref(
        modal as
          | "about"
          | "services"
          | "cases"
          | "reviews",
        search
      )
    : `/?modal=${modal}`;
}

export function LayoutHeader({
  onRequestQuote: requestQuote,
  onServiceExplore,
  onOpenModal,
  onServicesChange,
  onHomeClick,
  servicesOpen,
  casesOpen = false,
  reviewsOpen = false,
  newsActive = false,
  sectionViews = false,
  showPromo = false,
  promotions = homePromotions,
  onInfohubClick,
  position = "sticky"
}: LayoutHeaderProps) {
  const { openLead } = useLeadRequest();
  const onRequestQuote = requestQuote ?? (() => openLead());
  const search =
    useSearchParams().toString();
  const currentSection = new URLSearchParams(search).get("modal");
  const [isMenuOpen, setMenuOpen] =
    useState(false);
  const [
    internalServicesOpen,
    setServicesOpen
  ] = useState(false);
  const isServicesOpen =
    servicesOpen ??
    internalServicesOpen;

  const toggleServices = () => {
    if (sectionViews && onOpenModal) {
      onOpenModal("services");
      return;
    }
    const nextIsOpen = !isServicesOpen;

    setServicesOpen(nextIsOpen);
    onServicesChange?.(nextIsOpen);
  };

  const closeServices =
    useCallback(() => {
      setServicesOpen(false);
      onServicesChange?.(false);
    }, [onServicesChange]);

  useEffect(() => {
    if (
      !isServicesOpen ||
      sectionViews
    ) {
      return;
    }

    const handleKeyDown = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        closeServices();
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );
    return () =>
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
  }, [
    isServicesOpen,
    sectionViews,
    closeServices
  ]);

  const handleNavItemClick = (
    modal: HeaderModalKind
  ) => {
    if (modal === "services") {
      toggleServices();
      return;
    }

    if (onOpenModal) {
      setServicesOpen(false);
      onOpenModal(modal);
    } else {
      closeServices();
    }
  };

  const handleHomeClick = (
    event: MouseEvent<HTMLAnchorElement>
  ) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    setMenuOpen(false);
    closeServices();
    if (onHomeClick) {
      event.preventDefault();
      onHomeClick();
    }
  };

  return withTypography(
    <>
      <header
        className={`${styles.header} ${position === "fixed" ? styles.fixed : ""}`}
      >
        <div className={styles.inner}>
          <Logo onClick={handleHomeClick} />
          <nav
            className={styles.nav}
            aria-label="Навигация по разделам"
            aria-hidden={isMenuOpen || undefined}
          >
            {headerNavItems.map(
              (item) =>
                "href" in item ? (
                  <UiLink
                    key={item.label}
                    aria-current={newsActive ? "page" : undefined}
                    href={sectionHref(
                      "blog",
                      search
                    )}
                    onClick={(
                      event
                    ) => {
                      if (
                        onInfohubClick &&
                        event.button ===
                          0 &&
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.shiftKey &&
                        !event.altKey
                      ) {
                        event.preventDefault();
                        onInfohubClick();
                      }
                    }}
                  >
                    <SectionLabel section="blog" label={item.label} />
                  </UiLink>
                ) : onOpenModal ? (
                  <button
                    key={item.modal} aria-current={currentSection === item.modal ? "page" : undefined}
                    type="button"
                    onClick={() =>
                      handleNavItemClick(
                        item.modal
                      )
                    }
                    data-cases-trigger={
                      item.modal ===
                      "cases"
                        ? "true"
                        : undefined
                    }
                    data-reviews-trigger={
                      item.modal ===
                      "reviews"
                        ? "true"
                        : undefined
                    }
                    aria-controls={
                      item.modal ===
                      "about"
                        ? "about-panel"
                        : `${item.modal}-panel`
                    }
                    aria-expanded={
                      item.modal ===
                      "services"
                        ? isServicesOpen
                        : item.modal ===
                            "cases"
                          ? casesOpen
                          : item.modal ===
                              "reviews"
                            ? reviewsOpen
                            : undefined
                    }
                  >
                    <SectionLabel section={item.modal} label={item.label} />
                    {item.modal === "cases" && sectionViews && isServicesOpen && (
                      <CursorHint target="services-cases" />
                    )}
                  </button>
                ) : (
                  <UiLink
                    key={item.modal}
                    href={modalHref(
                      item.modal,
                      search
                    )}
                  >
                    <SectionLabel section={item.modal} label={item.label} />
                  </UiLink>
                )
            )}
          </nav>
          <div
            className={styles.actions}
            aria-hidden={isMenuOpen || undefined}
          >
            <button
              type="button"
              className={`${styles.primary} showcase-action`}
              onClick={onRequestQuote}
              aria-haspopup="dialog"
              data-lead-trigger
            >
              Оставить заявку <ArrowUpRight size={19} aria-hidden />
            </button>
            <UiLink
              href="/cabinet"
              aria-label="Верификация клиента"
              title="Верификация клиента"
              className={
                styles.secondary
              }
            >
              <UserRound aria-hidden size={21}/><span>Верификация клиента</span>
            </UiLink>
          </div>
          <LayoutNavigation
            onRequestQuote={
              onRequestQuote
            }
            isOpen={isMenuOpen}
            casesOpen={casesOpen}
            reviewsOpen={reviewsOpen}
            servicesOpen={
              isServicesOpen
            }
            onOpenChange={setMenuOpen}
            onOpenModal={
              onOpenModal
                ? handleNavItemClick
                : undefined
            }
            onToggleServices={
              onOpenModal ? toggleServices : undefined
            }
            onInfohubClick={
              onInfohubClick
            }
          />
        </div>
      </header>
      {showPromo && <PromoCarousel items={promotions} />}
      {isServicesOpen &&
        !sectionViews && (
          <section
            id="services-panel"
            className={
              styles.servicesPanel
            }
            aria-label="Наши услуги"
          >
            <div
              className={
                styles.servicesPanelInner
              }
            >
              <ServicesSection
                onExplore={
                  onServiceExplore
                }
              />
            </div>
          </section>
        )}
    </>
  );
}
