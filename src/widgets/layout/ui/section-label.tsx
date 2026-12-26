import type { ReactNode } from "react";
import type { HeaderSection } from "../config/header";
import styles from "./layout-header.module.css";

type Section = HeaderSection | "blog";

const icons: Record<Section, ReactNode> = {
  about: (
    <>
      <circle cx="12" cy="9.5" r="3.25" />
      <path d="M6.3 20v-.8a5.7 5.7 0 0 1 11.4 0v.8M6.7 4.6a3.1 3.1 0 1 0-.7 6.1m11.3-6.1a3.1 3.1 0 1 1 .7 6.1M1.5 17v-.8a4.3 4.3 0 0 1 4.3-4.3M22.5 17v-.8a4.3 4.3 0 0 0-4.3-4.3" />
    </>
  ),
  services: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2.2" />
      <rect x="14" y="3" width="7" height="7" rx="2.2" />
      <rect x="3" y="14" width="7" height="7" rx="2.2" />
      <rect x="14" y="14" width="7" height="7" rx="2.2" />
    </>
  ),
  cases: <path d="M3 3v15a3 3 0 0 0 3 3h15M6.5 14l4.6-5 3.4 3.1L21 5m-5.5 0H21v5.5" />,
  reviews: (
    <>
      <path d="M8 18.8 3.7 21l.9-4.6a7.2 7.2 0 0 1-2.5-5.3C2.1 6.6 6.5 3 12 3s9.9 3.6 9.9 8.1-4.4 8.2-9.9 8.2a13 13 0 0 1-4-.5Z" />
      <path
        d="m12 6.7 1.31 2.81 3.09.4-2.25 2.1.54 3-2.69-1.5L9.31 15l.54-3L7.6 9.91l3.09-.4Z"
        strokeWidth="1.4"
        fill="currentColor"
      />
    </>
  ),
  blog: (
    <path d="M6.4 20.6h12.2a2.6 2.6 0 0 0 2.6-2.6V5.3a2 2 0 0 0-2-2h-10a2 2 0 0 0-2 2V18a2.3 2.3 0 0 1-4.6 0V7.5h4.6M10.7 7.5h7m-7 4.3h7m-7 4.3h3.9" />
  )
};

export function SectionLabel({ section, label }: { section: Section; label: string }) {
  return (
    <>
      <svg
        className={styles.sectionIcon}
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {icons[section]}
      </svg>
      <span className={styles.sectionName}>{label}</span>
    </>
  );
}
