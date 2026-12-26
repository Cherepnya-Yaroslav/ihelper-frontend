"use client";

import { ArrowUp } from "lucide-react";
import styles from "./layout-footer.module.css";

export function BackToTop() {
  function scrollToTop() {
    document.querySelector<HTMLElement>('header a[href="/"]')?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
  }

  return (
    <button
      type="button"
      className={styles.backToTop}
      aria-label="Наверх"
      title="Наверх"
      onClick={scrollToTop}
    >
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
