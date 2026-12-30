import type { ReactNode } from "react";
import {
  LayoutViewport,
  LayoutHeader
} from "@/widgets/layout";
import styles from "./account-shell.module.css";

/** Common site navigation and footer around account pages. */
export function AccountShell({
  children,
  centered = false
}: {
  children: ReactNode;
  centered?: boolean;
}) {
  return (
    <div className={styles.shell} data-showcase={centered ? "auth" : undefined}>
      <LayoutViewport>
        <LayoutHeader />
        <main className={`${styles.main} ${centered ? styles.centered : ""}`}>
          {children}
        </main>
      </LayoutViewport>
    </div>
  );
}
