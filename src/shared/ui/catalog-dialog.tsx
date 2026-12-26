"use client";
import {
  useId,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import styles from "./catalog-dialog.module.css";

/** Portal, focus containment, background isolation, scroll lock and focus restoration. */
export function CatalogDialog({
  id,
  title,
  heading,
  intro,
  size = "wide",
  contentClassName,
  children,
  onClose
}: {
  id?: string;
  title: string;
  heading?: ReactNode;
  intro?: ReactNode;
  size?: "wide" | "compact" | "form";
  contentClassName?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] =
    useState(false);
  const dialogRef =
    useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!mounted || !dialogRef.current)
      return;
    const dialog = dialogRef.current;
    const previousFocus =
      document.activeElement as HTMLElement | null;
    const previousOverflow =
      document.body.style.overflow;
    const previousGutter =
      document.documentElement.style
        .scrollbarGutter;
    document.documentElement.style.scrollbarGutter =
      "stable";
    const portal =
      dialog.parentElement!;
    const siblings = Array.from(
      document.body.children
    ).filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        el !== portal
    );
    const inertStates = siblings.map(
      (el) => ({ el, inert: el.inert })
    );
    siblings.forEach((el) => {
      el.inert = true;
    });
    document.body.style.overflow =
      "hidden";
    dialog.focus();
    const keydown = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select, textarea, [tabindex="0"]'
        )
      ).filter(
        (el) =>
          el.tabIndex >= 0 &&
          !el.closest(
            "[hidden], [inert]"
          )
      );
      const first = focusable[0];
      const last =
        focusable[focusable.length - 1];
      if (!first) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement ===
          first ||
          document.activeElement ===
            dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement ===
          last ||
          document.activeElement ===
            dialog)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    const focusin = (
      event: FocusEvent
    ) => {
      if (
        !dialog.contains(
          event.target as Node
        )
      )
        dialog.focus();
    };
    document.addEventListener(
      "keydown",
      keydown,
      true
    );
    document.addEventListener(
      "focusin",
      focusin
    );
    return () => {
      document.body.style.overflow =
        previousOverflow;
      document.documentElement.style.scrollbarGutter =
        previousGutter;
      inertStates.forEach(
        ({ el, inert }) => {
          el.inert = inert;
        }
      );
      document.removeEventListener(
        "keydown",
        keydown,
        true
      );
      document.removeEventListener(
        "focusin",
        focusin
      );
      if (previousFocus?.isConnected)
        previousFocus.focus();
    };
  }, [mounted]);
  if (!mounted) return null;
  return createPortal(
    <div
      className={styles.overlay}
      data-size={size}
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
        id={id}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
        data-size={size}
      >
        <header
          className={styles.header}
        >
          <h2 id={titleId}>{heading ?? title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Закрыть: ${title}`}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
          {intro}
        </header>
        <div className={contentClassName ? `${styles.content} ${contentClassName}` : styles.content}>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
