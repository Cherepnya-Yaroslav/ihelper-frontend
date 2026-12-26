"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft } from "lucide-react";

type Props = {
  children: ReactNode;
  preview: ReactNode;
  initialCatalog: boolean;
  showLabel: string;
  backLabel: string;
};

export function CatalogView({
  children,
  preview,
  initialCatalog,
  showLabel,
  backLabel
}: Props) {
  const [expanded, setExpanded] = useState(initialCatalog);
  const showingCatalog = expanded || !preview;
  return (
    <>
      {!showingCatalog && preview}
      <div className="catalog-switch">
        {preview && (
          <button
            type="button"
            aria-expanded={showingCatalog}
            onClick={(event) => {
              const section = event.currentTarget.closest("section");
              setExpanded(!showingCatalog);
              requestAnimationFrame(() => {
                section?.scrollIntoView?.({ block: "start" });
                section
                  ?.querySelector<HTMLElement>("h1,h2")
                  ?.focus({ preventScroll: true });
              });
            }}
          >
            {showingCatalog ? (
              <>
                <ArrowLeft size={18} />
                {backLabel}
              </>
            ) : (
              <>
                {showLabel}
                <ArrowDown size={18} />
              </>
            )}
          </button>
        )}
        {showingCatalog && children}
      </div>
    </>
  );
}
