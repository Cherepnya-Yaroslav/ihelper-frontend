"use client";
import { withTypography } from "@/shared/lib/typography";
import styles from "./direction-tabs.module.css";

export function DirectionTabs<
  T extends string
>({
  id,
  label,
  value,
  options,
  onChange,
  controls
}: {
  id: string;
  label: string;
  value: T;
  options: readonly {
    id: T;
    label: string;
  }[];
  onChange: (value: T) => void;
  controls: string;
}) {
  return withTypography(
    <div
      className={styles.tabs}
      role="tablist"
      aria-label={label}
    >
      {options.map((item, index) => (
        <button
          key={item.id}
          id={`${id}-${item.id}`}
          type="button"
          role="tab"
          aria-controls={controls}
          aria-selected={
            value === item.id
          }
          tabIndex={
            value === item.id ||
            (!options.some(
              (o) => o.id === value
            ) &&
              index === 0)
              ? 0
              : -1
          }
          onClick={() =>
            onChange(item.id)
          }
          onKeyDown={(event) => {
            const next =
              event.key === "ArrowRight"
                ? (index + 1) %
                  options.length
                : event.key ===
                    "ArrowLeft"
                  ? (index +
                      options.length -
                      1) %
                    options.length
                  : event.key === "Home"
                    ? 0
                    : event.key ===
                        "End"
                      ? options.length -
                        1
                      : null;
            if (next === null) return;
            event.preventDefault();
            onChange(options[next].id);
            document
              .getElementById(
                `${id}-${options[next].id}`
              )
              ?.focus();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
