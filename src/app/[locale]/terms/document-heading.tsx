import { ArrowLeft } from "lucide-react";
import UiLink from "@/shared/ui/ui-link";
import styles from "@/shared/styles/page-typography.module.css";

export function DocumentHeading({ children }: { children: string }) {
  return (
    <>
      <UiLink href="/documents" className={styles.back}>
        <ArrowLeft size={18} aria-hidden="true" />
        Правовая информация
      </UiLink>
      <h1>{children}</h1>
    </>
  );
}
