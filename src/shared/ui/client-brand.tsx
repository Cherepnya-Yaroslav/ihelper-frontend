"use client";
import { useEffect, useState } from "react";
import { brandInitials } from "@/shared/lib/client-brands";
import { LoadingImage } from "@/shared/ui/loading-image";
import styles from "./client-brand.module.css";

/** One brand treatment for both catalogs; absent or invalid URLs render plain content. */
export function ClientBrand({
  name,
  logoSrc,
  href
}: {
  name: string;
  logoSrc?: string | null;
  href?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logoSrc]);
  const content = (
    <>
      {logoSrc && !failed ? (
        <LoadingImage
          src={logoSrc}
          alt=""
          width={32}
          height={32}
          className={
            ["/img/clients/ellumy.svg", "/img/clients/bonecrusher.svg"].includes(logoSrc)
              ? styles.lightLogo
              : undefined
          }
          unoptimized
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className={styles.initials}
          aria-hidden="true"
        >
          {brandInitials(name)}
        </span>
      )}
      <strong>{name}</strong>
    </>
  );
  return href &&
    /^https?:\/\//.test(href) ? (
    <a
      className={styles.brand}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
      <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <div className={styles.brand}>
      {content}
    </div>
  );
}
