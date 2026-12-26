import { NextRequest, NextResponse } from "next/server";
import {
  EmailAlreadyVerifiedError,
  InvalidTokenError,
  TokenExpiredError,
  verifyEmailToken
} from "@/server/ihelper-id/accounts";
import { getIhelperIdRedirectUrl } from "@/server/ihelper-id/redirect";
import { createSession } from "@/server/ihelper-id/session";

export const runtime = "nodejs";

function redirectTo(path: string) {
  return NextResponse.redirect(getIhelperIdRedirectUrl(path));
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  if (!token) {
    return redirectTo(
      `/login?mode=login&error=${encodeURIComponent("Ссылка подтверждения некорректна.")}`
    );
  }

  try {
    const account = await verifyEmailToken(token);
    await createSession(account.id);
  } catch (error) {
    if (error instanceof EmailAlreadyVerifiedError) {
      return redirectTo("/login?mode=login&notice=already-verified");
    }
    if (error instanceof TokenExpiredError) {
      return redirectTo(
        `/login?mode=login&error=${encodeURIComponent("Ссылка подтверждения истекла. Запросите письмо повторно.")}`
      );
    }
    if (error instanceof InvalidTokenError) {
      return redirectTo(
        `/login?mode=login&error=${encodeURIComponent(error.message)}`
      );
    }
    return redirectTo(
      `/login?mode=login&error=${encodeURIComponent("Не удалось подтвердить email. Попробуйте позже.")}`
    );
  }

  return redirectTo("/cabinet?welcome=1");
}
