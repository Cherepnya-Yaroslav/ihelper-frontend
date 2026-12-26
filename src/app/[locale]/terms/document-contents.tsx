"use client";

import type { KeyboardEvent } from "react";
import { ChevronDown, List } from "lucide-react";
import styles from "@/shared/styles/page-typography.module.css";

function dismissOnEscape(event: KeyboardEvent<HTMLElement>) {
  const menu = event.currentTarget.closest("details");
  if (event.key !== "Escape" || !menu?.open) return;
  menu.open = false;
  menu.querySelector("summary")?.focus();
}

export function DocumentContents({ sections }: { sections: { id: string; title: string }[] }) {
  if (!sections.length) return null;
  return (
    <details
      className={styles.contents}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
    >
      <summary onKeyDown={dismissOnEscape}>
        <List size={18} aria-hidden />Содержание<ChevronDown size={18} aria-hidden />
      </summary>
      <nav aria-label="Разделы документа">
        {sections.map(({ id, title }) => (
          <a
            key={id}
            href={"#" + id}
            onKeyDown={dismissOnEscape}
            onClick={event => {
              const menu = event.currentTarget.closest("details");
              if (menu) menu.open = false;
            }}
          >
            {title}
          </a>
        ))}
      </nav>
    </details>
  );
}
