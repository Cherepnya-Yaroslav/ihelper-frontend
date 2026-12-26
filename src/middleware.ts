import {
  NextResponse,
  type NextRequest
} from "next/server";
import createMiddleware from "next-intl/middleware";
import {
  REFERRAL_COOKIE_NAME,
  REFERRAL_COOKIE_TTL_DAYS,
  isSecureCookie
} from "@/server/ihelper-id/config";
import { routing } from "@/shared/i18n/routing";

const intlMiddleware = createMiddleware(routing);

function persistReferralCode(req: NextRequest, response: NextResponse) {
  const ref = req.nextUrl.searchParams.get("ref")?.trim().toUpperCase();
  if (!ref || !/^[A-Z0-9_-]{3,32}$/.test(ref)) {
    return response;
  }

  response.cookies.set(REFERRAL_COOKIE_NAME, ref, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: REFERRAL_COOKIE_TTL_DAYS * 24 * 60 * 60
  });

  return response;
}

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/ru" || pathname.startsWith("/ru/")) {
    return persistReferralCode(req, NextResponse.next());
  }

  const response = intlMiddleware(req) as NextResponse;

  return persistReferralCode(req, response);
}

export const config = {
  matcher:
    "/((?!api|trpc|_next|_vercel|yandex-pay|.*\\..*).*)"
};
