"use client";

import type { ComponentType, SVGProps } from "react";
import { ArrowUpRight } from "lucide-react";
import { LogoMarquee } from "@/shared/ui/logo-marquee";
import { platforms, type PlatformId } from "../config/catalog";
import styles from "./platform-marquee.module.css";

import Logo0 from "../../../../public/img/platforms/wildberries.svg";
import Logo1 from "../../../../public/img/platforms/ozon.svg";
import Logo2 from "../../../../public/img/platforms/yandex-market.svg";
import Logo3 from "../../../../public/img/platforms/megamarket.svg";
import Logo4 from "../../../../public/img/platforms/magnit-market.svg";
import Logo5 from "../../../../public/img/platforms/sportmaster.svg";
import Logo6 from "../../../../public/img/platforms/mvideo-eldorado.svg";
import Logo7 from "../../../../public/img/platforms/avito.svg";
import Logo8 from "../../../../public/img/platforms/lamoda.svg";
import Logo9 from "../../../../public/img/platforms/vseinstrumenti.svg";
import Logo10 from "../../../../public/img/platforms/yandex-direct.svg";
import Logo11 from "../../../../public/img/platforms/vk-ads.svg";
import Logo12 from "../../../../public/img/platforms/vk.svg";
import Logo13 from "../../../../public/img/platforms/dzen.svg";
import Logo14 from "../../../../public/img/platforms/vk-video.svg";
import Logo15 from "../../../../public/img/platforms/rutube.svg";
import Logo16 from "../../../../public/img/platforms/yandex-kit.svg";
const logos: Record<
  PlatformId,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  wildberries: Logo0,
  ozon: Logo1,
  "yandex-market": Logo2,
  megamarket: Logo3,
  "magnit-market": Logo4,
  sportmaster: Logo5,
  "mvideo-eldorado": Logo6,
  avito: Logo7,
  lamoda: Logo8,
  vseinstrumenti: Logo9,
  "yandex-direct": Logo10,
  "vk-ads": Logo11,
  vk: Logo12,
  dzen: Logo13,
  "vk-video": Logo14,
  rutube: Logo15,
  "yandex-kit": Logo16
};
export function PlatformMarquee({ onSelect }: { onSelect: (id: PlatformId) => void }) {
  return (
    <LogoMarquee
      kind="platforms"
      items={platforms}
      listClassName={styles.marquee}
      renderLogo={({ id, name }, copy) => {
        const Logo = logos[id];
        const content = (
          <>
            <Logo
              className={styles.logo}
              aria-hidden="true"
              focusable="false"
              {...(id === "vseinstrumenti" && { viewBox: "104 104 816 308" })}
            />
            {id === "dzen" && <span>Дзен</span>}
          </>
        );
        return copy ? (
          <span className={styles.badge} title={name}>{content}</span>
        ) : (
          <button
            className={styles.badge}
            type="button"
            aria-label={`Кейсы: ${name}`}
            title={name}
            onClick={() => onSelect(id)}
          >
            {content}
          </button>
        );
      }}
      renderEntry={({ id, name }, close) => (
        <button
          type="button"
          onClick={() => {
            close();
            onSelect(id);
          }}
        >
          {name} <ArrowUpRight size={15} aria-hidden />
        </button>
      )}
    />
  );
}
