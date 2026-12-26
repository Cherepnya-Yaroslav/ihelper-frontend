"use client";

import { useLeadRequest } from "@/shared/ui/lead-request-provider";
import { withSiteTypography } from "@/shared/lib/typography";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { sectionHref } from "@/shared/lib/site-filters";
import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import BurgerMenuIcon from "@/shared/icons/burger-menu.svg";
import AccordionTriggerIcon from "@/shared/icons/accordion-trigger.svg";
import VkFillIcon from "@/shared/icons/vk-fill.svg";
import UiLink from "@/shared/ui/ui-link";
import {
  headerNavItems,
  type HeaderModalKind,
  MAX_URL,
  VK_URL
} from "../config/header";

interface LayoutNavigationProps {
  onRequestQuote?: () => void;
  isOpen?: boolean;
  casesOpen?: boolean;
  reviewsOpen?: boolean;
  servicesOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  onOpenModal?: (
    modal: HeaderModalKind
  ) => void;
  onToggleServices?: () => void;
  onInfohubClick?: () => void;
}

function modalHref(
  modal: HeaderModalKind, search: string
) {
  return ["about", "services", "cases", "reviews"].includes(modal) ? sectionHref(modal as "about" | "services" | "cases" | "reviews", search) : `/?modal=${modal}`;
}

export function LayoutNavigation({
  onRequestQuote: requestQuote,
  isOpen,
  casesOpen = false,
  reviewsOpen = false,
  servicesOpen = false,
  onOpenChange,
  onOpenModal,
  onToggleServices,
  onInfohubClick
}: LayoutNavigationProps) {
  const { openLead } = useLeadRequest();
  const onRequestQuote = requestQuote ?? (() => openLead());
  const search = useSearchParams().toString();
  const [internalOpen, setInternalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const slide = useRef<Animation | null>(null);
  const isVisible = isOpen ?? internalOpen;
  const setVisible = useCallback((next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  }, [onOpenChange]);
  const closeMenu = useCallback(() => {
    setVisible(false);
    menuButtonRef.current?.focus();
  }, [setVisible]);
  // Navigation should be immediate. Only reverse the entrance on an explicit dismissal.
  const dismissMenu = useCallback(() => {
    const animation = slide.current;
    if (!animation || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      closeMenu();
      return;
    }
    if (animation.playbackRate < 0) return;
    animation.onfinish = closeMenu;
    animation.reverse();
  }, [closeMenu]);

  useEffect(() => {
    if (!isVisible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slide.current = menuRef.current?.animate?.(
        [
          { transform: "translateY(-10px)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 }
        ],
        { duration: 180, easing: "ease-out" }
      ) ?? null;
    }
    const menuControls = () => Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []
    );
    menuControls()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissMenu();
      }
      if (event.key === "Tab") {
        const controls = [menuButtonRef.current, ...menuControls()].filter(
          (control): control is HTMLElement => control !== null
        );
        const activeIndex = controls.indexOf(document.activeElement as HTMLElement);
        const nextIndex = activeIndex < 0
          ? 1
          : (activeIndex + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
        event.preventDefault();
        controls[nextIndex]?.focus();
      }
    };
    const handleResize = () => {
      // Matches --breakpoint-md in shared/styles/stylesheet.css and md:hidden below.
      if (window.innerWidth >= 992) {
        const hadMenuFocus = menuRef.current?.contains(document.activeElement)
          || menuButtonRef.current === document.activeElement;
        closeMenu();
        if (hadMenuFocus) {
          document.querySelector<HTMLElement>("header nav a[href], header nav button")?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    window.addEventListener("popstate", closeMenu);
    return () => {
      slide.current?.cancel();
      slide.current = null;
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("popstate", closeMenu);
    };
  }, [isVisible, closeMenu, dismissMenu]);

  return withSiteTypography(
    <>
      {isVisible &&
        typeof document !== "undefined" &&
        createPortal(
          withSiteTypography(
          <div ref={menuRef} id="mobile-navigation" className="fixed inset-0 top-16 z-[2050] flex flex-col overflow-y-auto overscroll-contain bg-[#0b0e14] text-white md:hidden">
          <div className="grid gap-2">
            <nav aria-label="Навигация по разделам">
              <ul className="grid text-white/70">
                {headerNavItems.map((item) => (
                  <li
                    key={item.label}
                    className="flex"
                  >
                    {"href" in item ? (
                      <UiLink
                        href={item.href === "/blog" ? sectionHref("blog", search) : item.href}
                        onClick={(event) => {
                          closeMenu();
                          if (onInfohubClick && item.href === "/blog" && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                            event.preventDefault();
                            onInfohubClick();
                          }
                        }}
                        className="w-full px-4 py-3 text-lg font-semibold transition hover:text-white"
                      >
                        {item.label}
                      </UiLink>
                    ) : item.modal === "services" && onToggleServices ? (
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onToggleServices();
                        }}
                        aria-expanded={servicesOpen}
                        aria-controls="services-panel"
                        className="w-full cursor-pointer border-0 bg-transparent px-4 py-3 text-left text-lg font-semibold transition hover:text-white"
                      >
                        {item.label}
                      </button>
                    ) : onOpenModal ? (
                      <button
                        type="button"
                        onClick={() => {
                          closeMenu();
                          onOpenModal(item.modal);
                        }}
                        aria-expanded={item.modal === "cases" ? casesOpen : item.modal === "reviews" ? reviewsOpen : undefined}
                        aria-controls={item.modal === "cases" ? "cases-panel" : item.modal === "reviews" ? "reviews-panel" : undefined}
                        className="w-full cursor-pointer border-0 bg-transparent px-4 py-3 text-left text-lg font-semibold transition hover:text-white"
                      >
                        {item.label}
                      </button>
                    ) : (
                      <UiLink
                        href={modalHref(item.modal, search)}
                        onClick={closeMenu}
                        className="w-full px-4 py-3 text-lg font-semibold transition hover:text-white"
                      >
                        {item.label}
                      </UiLink>
                    )}
                  </li>
                ))}
                <li className="mx-4 my-3 grid gap-3 border-y border-white/10 py-4">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      closeMenu();
                      onRequestQuote();
                    }}
                    className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#2563eb] px-4 py-2 text-base font-semibold text-white transition hover:bg-white/[0.1]"
                  >
                    Оставить заявку
                  </button>
                  <UiLink
                    href="/cabinet"
                    aria-label="Верификация клиента"
                    onClick={closeMenu}
                    className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-white/18 bg-[#182030] px-4 py-2 text-base font-semibold text-white transition hover:bg-[#243047]"
                  >
                    Верификация клиента
                  </UiLink>
                </li>
              </ul>
            </nav>
            <nav aria-label="Социальные сети" className="mx-4 border-b border-white/10 pb-2">
              <ul className="flex items-center justify-center gap-4 text-sm text-white/70 xs:gap-8">
                <li>
                  <a
                    href={VK_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-0 py-4"
                    aria-label="Мы ВКонтакте"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#2b6fff]/30 bg-[#2b6fff]/12 text-[#4f8aff]">
                      <VkFillIcon className="h-4 w-4" />
                    </span>
                    <span className="text-nowrap font-semibold">
                      Мы ВКонтакте
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={MAX_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-0 py-4"
                    aria-label="Мы на MAX"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#f3f6fb]">
                      <Image
                        src="/img/max-messenger-sign-logo.svg"
                        alt=""
                        width={16}
                        height={16}
                        unoptimized
                      />
                    </span>
                    <span className="text-nowrap font-semibold">
                      Мы на MAX
                    </span>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <div className="mt-auto grid gap-4 px-4 pt-2">
            <ul className="flex flex-shrink-0 flex-col text-lg font-semibold text-white/55">
              <li>
                <a href="tel:+79200014157" className="inline-flex min-h-11 items-center">
                  +7 920 001-41-57
                </a>
              </li>
              <li>
                <a href="mailto:info@ihelper-team.com" className="inline-flex min-h-11 items-center">
                  info@ihelper-team.com
                </a>
              </li>
            </ul>
            <p className="text-center text-sm font-light text-white/42">
              © 2026 «Айхелпер». Все права защищены. 123112, город Москва,
              Пресненская наб, д. 8 стр. 1, помещ. 493м
            </p>
          </div>
          </div>),
          document.body
        )}
      <button
        ref={menuButtonRef}
        type="button"
        className="ml-auto inline-flex size-11 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9ec0ff] md:hidden"
        onClick={isVisible ? dismissMenu : () => setVisible(true)}
        aria-expanded={isVisible}
        aria-controls={isVisible ? "mobile-navigation" : undefined}
        data-cases-trigger="mobile"
        data-reviews-trigger="mobile"
        aria-label={isVisible ? "Закрыть меню" : "Открыть меню"}
      >
        {isVisible ? (
          <AccordionTriggerIcon className="h-8.5 w-8.5 flex-shrink-0 rotate-45 text-[#4f8aff]" />
        ) : (
          <BurgerMenuIcon className="h-8.5 w-8.5 flex-shrink-0 text-[#4f8aff]" />
        )}
      </button>
    </>
  );
}
