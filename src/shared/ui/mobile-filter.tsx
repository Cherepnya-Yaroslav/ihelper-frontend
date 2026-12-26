"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Chevron } from "./chevron";
import styles from "./mobile-filter.module.css";

type FilterProps = {
  id: string;
  label: string;
  selected: boolean;
  align?: "left" | "right";
  onOpen?: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  children: (close: () => void) => ReactNode;
};

export function MobileFilter({
  id,
  label,
  selected,
  align = "left",
  open,
  onOpen,
  setOpen,
  children
}: FilterProps) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }, [setOpen]);

  useLayoutEffect(() => {
    const menu = panel.current;
    const button = trigger.current;
    if (!open || !menu || !button) return;
    const dismiss = () => setOpen(false);
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) dismiss();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };

    // Keep the list anchored in the document, including during page scroll.
    function fit() {
      if (!menu || !button) return;
      menu.style.removeProperty("margin-inline");
      const bounds = menu.getBoundingClientRect();
      const offset = Math.max(12 - bounds.left, Math.min(0, window.innerWidth - 12 - bounds.right));
      menu.style.marginInline = `${offset}px ${-offset}px`;
      const rect = menu.getBoundingClientRect();
      const nav = document.querySelector("header nav");
      const header = nav?.closest("header");
      const top = header?.getBoundingClientRect().bottom ?? 0;
      let limit = window.innerHeight;
      for (const element of [nav, document.querySelector(".cookie-notice")]) {
        const bounds = element?.getBoundingClientRect();
        if (bounds && bounds.top >= top && bounds.left < rect.right && bounds.right > rect.left) {
          limit = Math.min(limit, bounds.top);
        }
      }
      const room = limit - rect.top - 10;
      const shift = Math.min(button.getBoundingClientRect().top - top - 4, 240 - room);
      if (room < 180 && shift > 0) window.scrollBy({ top: shift, behavior: "instant" });
      menu.style.maxHeight = Math.max(116, limit - menu.getBoundingClientRect().top - 10) + "px";
    }
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("popstate", dismiss);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("popstate", dismiss);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, setOpen, close]);

  return (
    <div ref={root} className={styles.root}>
      <button
        type="button"
        ref={trigger}
        className={styles.trigger}
        data-selected={selected}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          trigger.current?.focus({ preventScroll: true });
          if (!open) onOpen?.();
          setOpen(!open);
        }}
      >
        <span>{label}</span>
        <Chevron />
      </button>
      {open && (
        <div
          className={styles.panel}
          role="group"
          aria-label={label}
          data-mobile-filter-panel
          data-align={align}
          id={id}
          ref={panel}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

export function MobileDirection<T extends string>({
  id,
  value,
  options,
  onChange,
  label = "Все направления"
}: {
  id: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const active = options.find((option) => option.id === value);
  return (
    <MobileFilter
      open={open}
      setOpen={setOpen}
      id={id}
      label={value === "all" ? label : (active?.label ?? label)}
      selected={value !== "all"}
    >
      {(close) => (
        <div className={styles.list}>
          {options.map((option) => (
            <button
              type="button"
              key={option.id}
              aria-pressed={option.id === value}
              onClick={() => {
                close();
                onChange(option.id);
              }}
            >
              {option.label}
              {option.id === value && <Check size={18} aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </MobileFilter>
  );
}
