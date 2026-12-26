/** Advertising identity and ERID supplied by the site owner. */
export const kitAdvertising = {
  advertiser: "ООО «Айхелпер»",
  inn: "9703201483",
  erid: "MvGzQC9JbZnS6fV7EXq8ABzE"
} as const;

export interface Promotion {
  id: string;
  label: string;
  logo: string;
  brand: string;
  copy: string;
  terms: string;
  termsUrl: string;
  action: string;
  href: string;
  disclosure: { advertiser: string; inn: string; erid: string };
}

export const homePromotions: readonly Promotion[] = [
  {
    id: "kit",
    label: "Яндекс KIT: запуск интернет-магазина",
    logo: "/img/platforms/yandex-kit-current.svg",
    brand: "Яндекс KIT",
    copy: "Запустите интернет-магазин. До +100% к бюджету на продвижение в Яндекс Директе.",
    terms: "До 31.12.2026.",
    termsUrl: "https://yastatic.net/s3/lpc-ext/ADV/pdf/Pravila_akcii_KIT_plus_Direct.pdf",
    action: "Перейти в Яндекс KIT",
    href: `https://kit.yandex.ru/?ref=15215400&erid=${kitAdvertising.erid}`,
    disclosure: kitAdvertising
  }
];
