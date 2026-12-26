"use client";
import { nextClientBrandRefreshAt } from "@/shared/lib/client-brand-schedule";

import { LoadingImage } from "@/shared/ui/loading-image";
import { ArrowUpRight } from "lucide-react";
import { LogoMarquee } from "@/shared/ui/logo-marquee";
import { useEffect, useState } from "react";
import {
  brandKey,
  brandWebsite,
  type ClientBrand
} from "@/shared/lib/client-brands";
import snapshot from "../config/client-brands.json";
import styles from "./clients-marquee.module.css";

function readBrands(
  value: unknown
): ClientBrand[] | undefined {
  if (
    !Array.isArray(value) ||
    value.length > 20_000
  )
    return;
  const brands: ClientBrand[] = [];
  const ids = new Set<string>();
  for (const entry of value) {
    if (
      !entry ||
      typeof entry.id !== "string" ||
      typeof entry.name !== "string" ||
      !entry.name.trim() ||
      ids.has(entry.id)
    )
      return;
    ids.add(entry.id);
    const logoSrc =
      typeof entry.logoSrc ===
        "string" &&
      /^\/(?:img\/clients\/[a-z\d/_.-]+|api\/public\/client-brands\/logos\/\d+\?v=[a-f\d]{32})$/iu.test(
        entry.logoSrc
      )
        ? entry.logoSrc
        : undefined;
    brands.push({
      id: entry.id,
      name: entry.name,
      website:
        typeof entry.website ===
        "string"
          ? brandWebsite(entry.website)
          : undefined,
      logoSrc,
      logoTone: [
        "light",
        "dark"
      ].includes(entry.logoTone)
        ? entry.logoTone
        : "neutral"
    });
  }
  return brands;
}

const featured = ["BBK", "Аквафор", "Hisense", "SuperStep", "DAEWOO", "Lacoste"];

function logoPriority(brand: ClientBrand) {
  const index = featured.indexOf(brand.name);
  return index === -1 ? featured.length : index;
}

function distinctBrands(brands: ClientBrand[]) {
  const distinct = new Map<string, ClientBrand>();
  for (const brand of brands) {
    // Merge e.g. ПОЛЬЗА / ПОЛЬЗА.РУ only when both point to the exact same site.
    const key = brand.website
      ? `${brand.website} ${brandKey(brand.name).replace(/\.(ру|ru)$/u, "")}`
      : brand.id;
    if (!distinct.has(key) || (!distinct.get(key)?.logoSrc && brand.logoSrc)) {
      distinct.set(key, brand);
    }
  }
  return [...distinct.values()];
}

function BrandBadge({ brand, textOnly = false, copy = false }: {
  brand: ClientBrand;
  textOnly?: boolean;
  copy?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const logoSrc = brand.logoSrc !== failedSrc ? brand.logoSrc : undefined;
  const content = textOnly || !logoSrc ? <span>{brand.name}</span> : (
    <LoadingImage
      src={logoSrc}
      alt={brand.name}
      width={180}
      height={56}
      unoptimized
      data-tone={brand.logoTone}
      onError={() => setFailedSrc(brand.logoSrc)}
    />
  );
  return brand.website && !copy ? (
    <a
      className={styles.logo}
      href={brand.website}
      target="_blank"
      rel="noopener noreferrer"
      title={brand.name}
    >
      {content}
      {textOnly && <ArrowUpRight size={15} aria-hidden />}
    </a>
  ) : (
    <span className={styles.logo} title={brand.name} data-link={brand.website ? true : undefined}>{content}</span>
  );
}

export function ClientsMarquee() {
  const [clients, setClients] =
    useState<ClientBrand[]>(
      snapshot.brands as ClientBrand[]
    );
  useEffect(() => {
    const controller =
      new AbortController();
    let pending = false;
    async function update() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch(
          "/api/public/client-brands",
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data =
          await response.json();
        const brands = readBrands(
          data.brands
        );
        if (
          brands &&
          !controller.signal.aborted
        )
          setClients(brands);
      } catch {
        /* Keep the complete saved list while the CRM is unavailable. */
      } finally {
        pending = false;
      }
    }
    void update();
    let timer: ReturnType<
      typeof setTimeout
    >;
    function schedule() {
      // Allow the server's nightly refresh to finish before updating open pages.
      timer = setTimeout(
        () => {
          void update();
          schedule();
        },
        nextClientBrandRefreshAt() +
          60_000 -
          Date.now()
      );
    }
    schedule();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  if (!clients.length) return null;
  const brands = distinctBrands(clients);
  const logos = brands.filter((brand) => brand.logoSrc)
    .sort((a, b) => logoPriority(a) - logoPriority(b));
  const strip = logos.length ? logos : brands;

  return (
    <LogoMarquee
      kind="clients"
      items={brands}
      logos={strip}
      listClassName={styles.marquee}
      renderLogo={(brand, copy) => <BrandBadge brand={brand} copy={copy} />}
      renderEntry={(brand) => <BrandBadge brand={brand} textOnly />}
    />
  );
}
