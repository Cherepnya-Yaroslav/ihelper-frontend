"use client";

import { withTypography } from "@/shared/lib/typography";
import { Star } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import snapshot from "../../../public/data/employer-rating.json";
import styles from "./employer-rating.module.css";
import { MAX_URL, VK_URL } from "@/shared/constants/social-links";

export function EmployerRating() {
  const [data, setData] = useState({ rating: snapshot.rating, updatedAt: snapshot.updatedAt, status: "snapshot" });
  useEffect(() => {
    if (typeof fetch !== "function") return;
    let cancelled = false;
    const controller = new AbortController();
    fetch("/api/public/employer-rating", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(value => {
        if (!cancelled && value && typeof value.rating === "string" && /^(?:[0-4](?:\.\d)?|5(?:\.0)?)$/.test(value.rating) && typeof value.updatedAt === "string" && ["live", "stale", "snapshot"].includes(value.status)) setData(value);
      }).catch(() => {});
    return () => { cancelled = true; controller.abort(); };
  }, []);
  return withTypography(
    <div className={styles.employer}>
      <a
        className={styles.rating}
        href="https://dreamjob.ru/employers/1520102"
        aria-label={`Рейтинг работодателя на HH: ${data.rating} из 5`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Image src="/img/hh-logo.svg" width={30} height={30} alt="HH" unoptimized />
        <Star size={16} aria-hidden="true" fill="currentColor" />
        <strong>{data.rating}</strong>
        <span>/ 5</span>
      </a>
      <nav className={styles.socials} aria-label="Мы в социальных сетях">
        <a href={MAX_URL} target="_blank" rel="noopener noreferrer" aria-label="МАКС — наш канал">
          <span className={styles.max}>
            <Image src="/img/max-messenger-sign-logo.svg" width={23} height={23} alt="МАКС" unoptimized />
          </span>
        </a>
        <a href={VK_URL} target="_blank" rel="noopener noreferrer" aria-label="ВКонтакте — наше сообщество">
          <Image src="/img/vk-sign.svg" width={32} height={32} alt="ВКонтакте" unoptimized />
        </a>
      </nav>
    </div>
  );
}
