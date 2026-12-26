"use client";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import type { PlatformId } from "@/widgets/cases/config/catalog";
import { RotateCcw } from "lucide-react";
import { MobileFilter } from "./mobile-filter";
import { Chevron } from "./chevron";
import { CursorHint } from "./cursor-hint";
import styles from "./platform-filter.module.css";

export function ResetFilters({ onReset }: { onReset: () => void }) {
  return (
    <button
      type="button"
      className={styles.reset}
      aria-label="Сбросить фильтры"
      title="Сбросить фильтры"
      onClick={onReset}
    >
      <RotateCcw size={16} aria-hidden />
      <span>Сбросить</span>
    </button>
  );
}

export function PlatformFilter({
  id,
  value,
  options,
  onChange,
  hint,
  catalog
}: {
  catalog?: boolean;
  id: string;
  hint?: string;
  value: PlatformId[];
  options: readonly { id: PlatformId; name: string }[];
  onChange: (value: PlatformId[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const mobile = useMediaQuery("(max-width: 991px)");
  const [draft, setDraft] = useState(value);
  const [align, setAlign] = useState<"left" | "right">("right");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousValue = useRef(value);
  const previousOptions = useRef(options);
  useEffect(() => {
    const previous = previousValue.current;
    const available = previousOptions.current;
    previousValue.current = value;
    previousOptions.current = options;
    const sameSelection = previous.length === value.length && value.every((id) => previous.includes(id));
    const sameOptions =
      available.length === options.length &&
      options.every(({ id }) => available.some((item) => item.id === id));
    if (sameSelection && sameOptions) return;
    setOpen(false);
    setDraft(value);
  }, [value, options]);
  useEffect(() => {
    if (!open || mobile) return;
    const position = () => {
      const container = root.current;
      if (!container) return;
      const { right, bottom } = container.getBoundingClientRect();
      setAlign(right < Math.min(420, window.innerWidth - 40) + 20 ? "left" : "right");
      container.style.setProperty("--menu-top", `${bottom + 8}px`);
    };
    position();
    window.addEventListener("resize", position);
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("resize", position);
    };
  }, [open, mobile]);

  function toggle() {
    setDraft(value);
    setOpen(!open);
  }

  function apply(next: PlatformId[]) {
    onChange(next);
    setOpen(false);
    if (!mobile) trigger.current?.focus({ preventScroll: true });
  }

  const choices = open && (
    <div className={styles.options}>
      {options.map((option) => (
        <label className={styles.option} key={option.id}>
          <input
            type="checkbox"
            checked={draft.includes(option.id)}
            onChange={(event) => {
              const checked = event.target.checked;
              setDraft((current) =>
                checked ? [...current, option.id] : current.filter((id) => id !== option.id)
              );
            }}
          />
          <span>{option.name}</span>
        </label>
      ))}
    </div>
  );
  const actions = (close?: () => void) => (
    <div className={styles.actions}>
      <button
        type="button"
        onClick={() => {
          close?.();
          apply([]);
        }}
      >
        Сбросить
      </button>
      <button
        type="button"
        className={styles.apply}
        onClick={() => {
          close?.();
          apply(draft);
        }}
      >
        Применить
      </button>
    </div>
  );
  const single = catalog && value.length === 1 && options.find((entry) => entry.id === value[0]);
  const label = single
    ? single.name
    : value.length
      ? `Площадки (${value.length})`
      : catalog
        ? "Все площадки"
        : "Площадки";
  if (mobile) {
    return (
      <MobileFilter
        id={id}
        align="right"
        label={label}
        selected={value.length > 0}
        open={open}
        setOpen={setOpen}
        onOpen={() => setDraft(value)}
      >
        {(close) => (
          <div className={styles.panel}>
            {choices}
            {actions(close)}
          </div>
        )}
      </MobileFilter>
    );
  }
  return (
    <div className={styles.wrapper} data-catalog={catalog} ref={root}>
      <button
        type="button"
        className={styles.trigger}
        ref={trigger}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        data-filtered={value.length > 0 || undefined}
        onClick={toggle}
      >
        <span title={label}>{label}</span>
        <Chevron />
        {hint && <CursorHint target={hint} />}
      </button>
      {open && (
        <div className={styles.dropdown} id={id} data-platform-menu="" data-align={align}>
          <fieldset>
            <legend>Выберите площадки</legend>
            {choices}
          </fieldset>
          {actions()}
        </div>
      )}
    </div>
  );
}
