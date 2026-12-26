import { SpriteArt } from "@/shared/ui/loading-image";
import type { ReactNode } from "react";
import { LayoutContent, LayoutContext, LayoutFooter, LayoutHeader } from "@/widgets/layout";
import styles from "./information-page.module.css";

export function InformationPage({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <LayoutContext showcase="info">
      <LayoutHeader />
      <LayoutContent>
        <div className={styles.page}>
          <h1 className="showcase-title">{title}</h1>
          {children}
        </div>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}

type Subject = "documents" | "yandex-pay" | "yandex-delivery" | "yandex-kit";

export function CommerceArt({ subject }: { subject: Subject }) {
  return <SpriteArt sheet="commerce.webp" className={styles.art} data-subject={subject} />;
}
