"use client";

import { CursorHint } from "@/shared/ui/cursor-hint";
import { useLeadRequest } from "@/shared/ui/lead-request-provider";
import { withSiteTypography } from "@/shared/lib/typography";
import { homePromotions } from "@/widgets/layout/config/promo";
import { useKitPromo } from "@/shared/lib/use-kit-promo";
import { legacySection } from "@/shared/lib/section-navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { HubComparison } from "./hub-comparison";
import { useModalNavigation } from "@/shared/lib/use-modal-navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { LayoutViewport, LayoutHeader } from "@/widgets/layout";
import { ServicesSection } from "@/widgets/services/ui/services-section";
import {
  isValidRussianPhone,
  normalizeRussianPhone,
  PHONE_FORMAT_ERROR,
  sanitizeRussianPhoneInput
} from "@/shared/lib/phone";
import styles from "./home-landing.module.css";
import { sendLead } from "@/shared/lib/submit-lead";
import {
  CasesCatalog,
  type CaseRequestContext
} from "@/widgets/cases/ui/cases-catalog";
import { type PlatformId } from "@/widgets/cases/config/catalog";
import { PlatformMarquee } from "@/widgets/cases/ui/platform-marquee";
import { ReviewsSection } from "@/widgets/reviews/ui/reviews-section";
import {
  type ServiceId
} from "@/widgets/services/config/services";
import { ClientsMarquee } from "./clients-marquee";
import { DirectionLeads } from "@/shared/ui/direction-leads";
import {
  readSiteFilters,
  sectionHref,
  writeSiteFilters
} from "@/shared/lib/site-filters";

type ModalKind =
  | "about"
  | "services"
  | "cases"
  | "reviews"
  | "start"
  | "lead"
  | "cabinet"
  | null;

type Status =
  | { type: "idle" }
  | { type: "submitting" }
  | {
      type: "success";
      message: string;
      href?: string;
    }
  | { type: "error"; message: string };

interface HomeLandingProps {
  className?: string;
  initialKitPromoVisible?: boolean;
  initialWinter?: boolean;
}

interface ContactForm {
  name: string;
  phone: string;
  email: string;
}

const MODAL_QUERY_VALUES = new Set([
  "about",
  "services",
  "cases",
  "reviews",
  "start",
  "lead",
  "cabinet"
]);

export function HomeLanding({
  className,
  initialWinter = false,
  initialKitPromoVisible = true
}: HomeLandingProps) {
  const kitPromoVisible = useKitPromo(initialKitPromoVisible);
  const [activeModal, setActiveModal] =
    useModalNavigation<
      Exclude<ModalKind, null>
    >(MODAL_QUERY_VALUES);
  useEffect(() => {
    const titles: Partial<Record<Exclude<ModalKind, null>, string>> = { about: "Направления", services: "Услуги", cases: "Кейсы клиентов", reviews: "Отзывы клиентов" };
    document.title = activeModal && titles[activeModal] ? `${titles[activeModal]} | Айхелпер` : "Айхелпер — сопровождение электронной торговли";
  }, [activeModal]);
  const isServicesOpen =
    activeModal === "services";
  const isHomeView = !["about", "services", "cases", "reviews"].includes(activeModal ?? "");
  const promotions = homePromotions.filter((item) => item.id !== "kit" || kitPromoVisible);
  const { openLead } = useLeadRequest();
  const [leadForm, setLeadForm] =
    useState<ContactForm>({
      name: "",
      phone: "",
      email: ""
    });
  const [leadStatus, setLeadStatus] =
    useState<Status>({ type: "idle" });
  const handleHomeClick =
    useCallback(() => {
      setActiveModal(null, "push");
      const url = new URL(
        window.location.href
      );
      for (const key of [
        "category",
        "platform",
        "case",
        "review",
        "direction",
        "service",
        "tab",
        "Маркетплейсы"
      ])
        url.searchParams.delete(key);
      url.hash = "";
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search
      );
      window.scrollTo({
        top: 0,
        behavior: "auto"
      });
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            'header a[href="/"]'
          )
          ?.focus({
            preventScroll: true
          })
      );
    }, [setActiveModal]);

  useEffect(() => {
    const restoreLegacy = () => {
      const url = new URL(
        window.location.href
      );
      if (
        MODAL_QUERY_VALUES.has(
          url.searchParams.get(
            "modal"
          ) ?? ""
        )
      )
        return;
      const section = legacySection(
        url.searchParams,
        url.hash
      );
      if (!section) return;
      if (section === "blog") {
        window.location.replace(
          sectionHref(
            "blog",
            url.searchParams
          )
        );
        return;
      }
      if (url.hash.startsWith("#rev-"))
        url.searchParams.set(
          "review",
          url.hash.slice(1)
        );
      if (url.hash.startsWith("#case-"))
        url.searchParams.set(
          "case",
          url.hash.slice(6)
        );
      window.history.replaceState(
        null,
        "",
        url.pathname +
          url.search +
          url.hash
      );
      setActiveModal(
        section,
        "replace"
      );
      requestAnimationFrame(() => {
        const target =
          document.getElementById(
            url.hash.slice(1)
          ) ??
          document.getElementById(
            `${section}-panel`
          );
        target?.scrollIntoView?.({
          block: "start",
          behavior: "instant"
        });
        const heading = target?.matches(
          "h1,h2"
        )
          ? target
          : target?.querySelector<HTMLElement>(
              "h1,h2"
            );
        heading?.focus({
          preventScroll: true
        });
      });
    };
    restoreLegacy();
    window.addEventListener(
      "popstate",
      restoreLegacy
    );
    window.addEventListener(
      "hashchange",
      restoreLegacy
    );
    return () => {
      window.removeEventListener(
        "popstate",
        restoreLegacy
      );
      window.removeEventListener(
        "hashchange",
        restoreLegacy
      );
    };
  }, [setActiveModal]);

  useEffect(() => {
    if (
      ![
        "about",
        "services",
        "cases",
        "reviews"
      ].includes(activeModal ?? "")
    )
      return;
    const url = new URL(
      window.location.href
    );
    if (
      url.searchParams.has("case") ||
      url.searchParams.has("review") ||
      url.hash
    )
      return;
    const section =
      document.getElementById(
        `${activeModal}-panel`
      );
    section?.scrollIntoView?.({
      block: "start",
      behavior: "instant"
    });
    section
      ?.querySelector<HTMLElement>(
        "h1,h2"
      )
      ?.focus({ preventScroll: true });
  }, [activeModal]);

  useEffect(() => {
    function onKeyDown(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented
      ) {
        handleHomeClick();
      }
    }

    window.addEventListener(
      "keydown",
      onKeyDown
    );
    return () =>
      window.removeEventListener(
        "keydown",
        onKeyDown
      );
  }, [handleHomeClick]);

  function openModal(
    modal: Exclude<ModalKind, null>
  ) {
    if (modal === "lead") {
      setLeadStatus({ type: "idle" });
    }
    if (modal === "start") {
      openLead();
      return;
    }
    setActiveModal(modal);
    if (
      [
        "about",
        "services",
        "cases",
        "reviews"
      ].includes(modal)
    ) {
      requestAnimationFrame(() => {
        const target =
          document.getElementById(
            `${modal}-panel`
          );
        target?.scrollIntoView?.({
          block: "start",
          behavior: "instant"
        });
        target
          ?.querySelector<HTMLElement>(
            "h1,h2"
          )
          ?.focus({
            preventScroll: true
          });
      });
    }
    if (
      [
        "cases",
        "reviews",
        "services",
        "about"
      ].includes(modal)
    ) {
      const url = new URL(
        window.location.href
      );
      const params = writeSiteFilters(
        url.searchParams,
        readSiteFilters(
          url.searchParams
        )
      );
      params.delete("case");
      params.delete("review");
      url.search = params.toString();
      url.hash = "";
      window.history.replaceState(
        null,
        "",
        url.pathname + url.search
      );
    } else {
      clearCasesQuery();
      clearServiceQuery();
      clearDirectionQuery();
    }
  }

  function clearDirectionQuery() {
    const url = new URL(
      window.location.href
    );
    url.searchParams.delete(
      "direction"
    );
    window.history.replaceState(
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );
  }

  function exploreService(
    kind: "cases" | "reviews",
    direction: ServiceId
  ) {
    openModal(kind);
    const url = new URL(
      window.location.href
    );
    url.search = writeSiteFilters(url.searchParams, {
      direction,
      platforms: readSiteFilters(url.searchParams).platforms
    }).toString();
    url.hash = "";
    window.history.replaceState(
      null,
      "",
      url.pathname + url.search
    );
    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
  }

  function explorePlatform(platform: PlatformId) {
    openModal("cases");
    const url = new URL(window.location.href);
    url.search = writeSiteFilters(url.searchParams, {
      direction: "all",
      platforms: [platform]
    }).toString();
    url.hash = "";
    window.history.replaceState(null, "", url.pathname + url.search);
  }

  function clearCasesQuery() {
    const url = new URL(
      window.location.href
    );
    for (const key of [
      "category",
      "platform",
      "case",
      "review",
      "direction",
      "service",
      "tab",
      "Маркетплейсы"
    ])
      url.searchParams.delete(key);
    if (legacySection(url.searchParams, url.hash))
      url.hash = "";
    window.history.replaceState(
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );
  }

  function clearServiceQuery() {
    const url = new URL(
      window.location.href
    );
    url.searchParams.delete("service");
    if (
      url.hash.startsWith(
        "#service-"
      ) ||
      [
        "#services-quote",
        "#services-contacts"
      ].includes(url.hash)
    )
      url.hash = "";
    window.history.replaceState(
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );
  }

  function closeCases() {
    setActiveModal(null, "push");
    clearCasesQuery();
    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
    const trigger = Array.from(
      document.querySelectorAll<HTMLElement>(
        "[data-cases-trigger]"
      )
    ).find(
      (element) =>
        element.getClientRects()
          .length > 0
    );
    trigger?.focus();
  }

  function closeReviews() {
    setActiveModal(null, "push");
    clearCasesQuery();
    window.scrollTo({
      top: 0,
      behavior: "auto"
    });
    const trigger = Array.from(
      document.querySelectorAll<HTMLElement>(
        "[data-reviews-trigger]"
      )
    ).find(
      (element) =>
        element.getClientRects()
          .length > 0
    );
    trigger?.focus();
  }

  function quoteFromReview(service?: ServiceId) {
    openLead(service ? { serviceId: service } : undefined);
  }

  function requestFromCase(context: CaseRequestContext) {
    openLead({ category: context.category, platform: context.platform, caseId: context.caseId, caseName: context.caseName });
  }

  function openService(service: ServiceId) {
    openModal("services");
    const url = new URL(window.location.href);
    url.search = writeSiteFilters(url.searchParams, {
      direction: service,
      platforms: activeModal === "about" ? [] : readSiteFilters(url.searchParams).platforms
    }).toString();
    url.searchParams.set("service", service);
    url.hash = `service-${service}`;
    window.history.replaceState(
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );
  }

  async function handleLeadSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (leadStatus.type === "submitting") return;
    if (
      !isValidRussianPhone(
        leadForm.phone
      )
    ) {
      setLeadStatus({
        type: "error",
        message: PHONE_FORMAT_ERROR
      });
      return;
    }

    const phone = normalizeRussianPhone(
      leadForm.phone
    );

    if (
      !leadForm.email.trim() ||
      !leadForm.email.includes("@")
    ) {
      setLeadStatus({
        type: "error",
        message:
          "Укажите корректный email, чтобы мы отправили материал."
      });
      return;
    }

    setLeadStatus({
      type: "submitting"
    });

    try {
      const result = await sendLead({
        name:
          leadForm.name.trim() ||
          undefined,
        phone,
        email:
          leadForm.email.trim() ||
          undefined,
        material: "ai_marketplaces",
        message:
          "Запрос материала по ИИ для маркетплейсов с главного лендинга"
      });
      setLeadStatus({
        type: "success",
        message:
          result.materialEmail?.ok ===
          false
            ? "Заявка принята. Если письмо не пришло, материал можно открыть по ссылке."
            : "Материал отправлен на указанную почту.",
        href: result.materialUrl
      });
      setLeadForm({
        name: "",
        phone: "",
        email: ""
      });
    } catch (error) {
      setLeadStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Сервис временно недоступен."
      });
    }
  }

  return withSiteTypography(
    <div
      className={`${styles.landing} ${className ?? ""}`}
      data-showcase=""
      data-home={isHomeView || undefined}
      data-has-promo={(isHomeView && promotions.length > 0) || undefined}
    >
      <LayoutViewport className={styles.view}>
        <LayoutHeader
          onRequestQuote={() => {
            const { direction } = readSiteFilters(window.location.search);
            quoteFromReview(activeModal === "reviews" && direction !== "all" ? direction : undefined);
          }}
          onOpenModal={openModal}
          onServiceExplore={
            exploreService
          }
          onHomeClick={handleHomeClick}
          servicesOpen={isServicesOpen}
          casesOpen={
            activeModal === "cases"
          }
          reviewsOpen={
            activeModal === "reviews"
          }
          position="sticky"
          sectionViews
          showPromo={isHomeView}
          promotions={promotions}
        />

        <main>
          <section
            className={styles.hero}
            id="home"
            hidden={!isHomeView}
          >
            <div
              className={styles.heroWrap}
            >
              <div
                className={
                  styles.heroLeft
                }
              >
                <h1
                  className={
                    styles.heroTitle
                  }
                >
                  Консалтинг и
                  операционное
                  сопровождение в
                  российской{" "}
                  электронной торговле
                </h1>
                <p
                  className={
                    styles.heroSub
                  }
                >
                  Ведём магазины на
                  маркетплейсах, запускаем
                  рекламу, продвигаем бренды
                  в соцсетях и анализируем
                  продажи.
                </p>
                <div className={styles.heroActions}>
                  <button
                    type="button"
                    className="showcase-action" data-variant="outline"
                    onClick={() =>
                      openModal(
                        "services"
                      )
                    }
                  >
                    Тарифы и услуги <ArrowRight aria-hidden />
                    {isHomeView && <CursorHint target="home-services" />}
                  </button>
                  {activeModal === null && (
                    <a
                      className="showcase-action"
                      data-variant="outline"
                      href="https://mp.ihelper-seller.com/?promo=BONUS2000"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Войти или зарегистрироваться в сервисе с промокодом BONUS2000"
                    >
                      2 000 бонусов <ArrowUpRight aria-hidden />
                    </a>
                  )}
                </div>
              </div>
              <HubComparison active={isHomeView} initialWinter={initialWinter} />
            </div>
            <ClientsMarquee />
          </section>
          <section
            id="about-panel"
            hidden={
              activeModal !== "about"
            }
            aria-labelledby="about-title"
            className={styles.aboutPage}
          >
            <DirectionLeads onRequest={() => openLead()} onTariffs={() => openModal("services")}>
              <h1 id="about-title" tabIndex={-1} className="showcase-section-title">
                Наши направления
              </h1>
            </DirectionLeads>
            <PlatformMarquee onSelect={explorePlatform} />
          </section>
          <section
            id="services-panel"
            hidden={!isServicesOpen}
            aria-label="Наши услуги"
            className={
              styles.servicesPage
            }
          >
            <ServicesSection
              embedded
              active={isServicesOpen}
              headingLevel={1}
              onExplore={exploreService}
            />
          </section>
          {activeModal === "cases" && (
            <CasesCatalog
              showcase
              onClose={closeCases}
              onRequest={requestFromCase}
              onService={openService}
            />
          )}
          {activeModal === "reviews" && (
            <ReviewsSection
              showcase
              onClose={closeReviews}
              onService={openService}
              onQuote={quoteFromReview}
            />
          )}

          {activeModal === "lead" && (
            <Modal
              onClose={() =>
                setActiveModal(null)
              }
            >
              <form
                className={
                  styles.formModal
                }
                aria-busy={leadStatus.type === "submitting"}
                onSubmit={
                  handleLeadSubmit
                }
              >
                <div
                  className={
                    styles.modalBadge
                  }
                >
                  🎁 Бесплатно
                </div>
                <h2>
                  Как ИИ помогает
                  продавать больше на
                  маркетплейсах
                </h2>
                <p>
                  Впишите данные — и мы
                  вышлем материал вам на
                  почту.
                </p>
                <div
                  className={
                    styles.guideCard
                  }
                >
                  <span>🤖</span>
                  <div>
                    <strong>
                      «ИИ на
                      маркетплейсах:
                      инструменты, которые
                      реально работают»
                    </strong>
                    <small>
                      PDF · от экспертов
                      Айхелпер
                    </small>
                  </div>
                </div>
                <Field
                  label="Имя"
                  value={leadForm.name}
                  placeholder="Ваше имя"
                  onChange={(value) =>
                    setLeadForm(
                      (current) => ({
                        ...current,
                        name: value
                      })
                    )
                  }
                />
                <Field
                  label="Номер телефона *"
                  type="tel"
                  value={leadForm.phone}
                  placeholder="+7 (___) ___-__-__"
                  onChange={(value) =>
                    setLeadForm(
                      (current) => ({
                        ...current,
                        phone:
                          sanitizeRussianPhoneInput(
                            value
                          )
                      })
                    )
                  }
                />
                <Field
                  label="Электронная почта"
                  type="email"
                  value={leadForm.email}
                  placeholder="example@mail.ru"
                  onChange={(value) =>
                    setLeadForm(
                      (current) => ({
                        ...current,
                        email: value
                      })
                    )
                  }
                />
                <button
                  className={
                    styles.fullButton
                  }
                  disabled={
                    leadStatus.type ===
                    "submitting"
                  }
                >
                  {leadStatus.type ===
                  "submitting"
                    ? "Отправляем..."
                    : "Получить материал →"}
                </button>
                <p
                  className={styles.note}
                >
                  Нажимая кнопку, вы
                  соглашаетесь с{" "}
                  <Link href="/documents/privacy">
                    политикой
                    конфиденциальности
                  </Link>
                </p>
                <StatusMessage
                  status={leadStatus}
                />
              </form>
            </Modal>
          )}

          {activeModal === "cabinet" && (
            <Modal
              onClose={() =>
                setActiveModal(null)
              }
            >
              <div className={styles.cabinetModal}>
                <h2>Верификация клиента</h2>
                <p>Войдите через Айхелпер ID. Для бонусов используйте ссылку на сервис на главной странице.</p>
                <Link href="/cabinet" className="showcase-action">
                  Перейти к верификации <ArrowRight aria-hidden />
                </Link>
              </div>
            </Modal>
          )}
        </main>
      </LayoutViewport>
    </div>
  );
}

function Modal({
  children,
  onClose,
  wide = false,
  extraWide = false
}: {
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  extraWide?: boolean;
}) {
  const dialogRef =
    useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus =
      document.activeElement as HTMLElement | null;
    const previousOverflow =
      document.body.style.overflow;
    document.body.style.overflow =
      "hidden";
    dialog.focus();
    const onKeyDown = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled]), select, textarea"
        )
      ).filter(
        (element) =>
          element.tabIndex >= 0
      );
      const first = controls[0];
      const last =
        controls[controls.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement ===
          first ||
          document.activeElement ===
            dialog)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement ===
          last ||
          document.activeElement ===
            dialog)
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener(
      "keydown",
      onKeyDown,
      true
    );
    return () => {
      document.body.style.overflow =
        previousOverflow;
      document.removeEventListener(
        "keydown",
        onKeyDown,
        true
      );
      if (previousFocus?.isConnected)
        previousFocus.focus();
    };
  }, []);
  return withSiteTypography(
    <div
      className={styles.modalOverlay}
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Информация iHelper"
        className={`${styles.modal} ${
          wide ? styles.modalWide : ""
        } ${extraWide ? styles.modalExtraWide : ""}`}
      >
        <button
          className={styles.modalClose}
          onClick={onClose}
          aria-label="Закрыть окно"
        >
          ×
        </button>
        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "text" | "tel" | "email";
}) {
  return withSiteTypography(
    <label className={styles.field}>
      <span>{label}</span>
      <input
        type={type}
        inputMode={
          type === "tel"
            ? "tel"
            : undefined
        }
        maxLength={
          type === "tel"
            ? 12
            : undefined
        }
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(event.target.value)
        }
      />
    </label>
  );
}

function StatusMessage({
  status
}: {
  status: Status;
}) {
  if (
    status.type !== "success" &&
    status.type !== "error"
  ) {
    return null;
  }

  return withSiteTypography(
    <div
      className={
        status.type === "success"
          ? styles.statusSuccess
          : styles.statusError
      }
    >
      <span>{status.message}</span>
      {status.type === "success" &&
      status.href ? (
        <a
          href={status.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть материал
        </a>
      ) : null}
    </div>
  );
}
