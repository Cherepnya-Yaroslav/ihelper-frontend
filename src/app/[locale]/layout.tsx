import "@/shared/server/fetch-logger";
import { PropsWithChildren } from "react";
import { cookies } from "next/headers";
import { IHELPER_ID_COOKIE_NAME } from "@/server/ihelper-id/config";
import { AccountEntryProvider } from "@/widgets/layout/ui/account-entry";
import { NextIntlClientProvider } from "next-intl";
import {
  Inter,
  Unbounded
} from "next/font/google";
import "@/shared/styles/stylesheet.css";
import "react-alice-carousel/lib/alice-carousel.css";
import "swiper/css";
import { CookieConsent } from "@/widgets/layout";
import { ReduxProvider } from "@/widgets/layout/ui/redux-provider";
import { LeadRequestProvider } from "@/shared/ui/lead-request-provider";
import IA from "../analytics/IA";
import type {
  Metadata,
  Viewport
} from "next";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--landing-inter"
});

const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  variable: "--landing-unbounded"
});

export const metadata: Metadata = {
  title: {
    default: "IHelper",
    template: "%s | IHelper"
  },
  icons: {
    icon: [
      { url: "/favicon.svg?v=20261222", type: "image/svg+xml" },
      { url: "/favicon.png?v=20261222", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico?v=20261222", sizes: "16x16 32x32", type: "image/x-icon" }
    ],
    apple: { url: "/apple-touch-icon.png?v=20261222", sizes: "180x180", type: "image/png" },
    other: [
      {
        rel: "mask-icon",
        url: "/img/brand/ihelper-mark.svg?v=20261222",
        color: "#4875ff"
      }
    ]
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

async function accountEntryHref() {
  if (process.env.IHELPER_ACCOUNT_ENTRY_ENABLED !== "1") return null;
  // This hint only saves a round trip. The destination still validates the session.
  return (await cookies()).get(IHELPER_ID_COOKIE_NAME)?.value ? "/cabinet" : "/login";
}

export default async function Layout({
  children
}: Readonly<PropsWithChildren>) {
  return (
    <html lang="ru">
      <body className={`${inter.variable} ${unbounded.variable}`}>
        <NextIntlClientProvider>
          <ReduxProvider>
            <IA />
            <AccountEntryProvider href={await accountEntryHref()}>
              <LeadRequestProvider>{children}</LeadRequestProvider>
            </AccountEntryProvider>
            <CookieConsent />
          </ReduxProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
