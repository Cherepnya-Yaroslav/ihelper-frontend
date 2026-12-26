import { NextRequest, NextResponse } from "next/server";
import { getIhelperIdRedirectUrl } from "@/server/ihelper-id/redirect";
import {
  createYandexAuthorizeUrl,
  OAuthNotConfiguredError
} from "@/server/ihelper-id/yandex-oauth";
import { destroyCurrentSession } from "@/server/ihelper-id/session";

export const runtime = "nodejs";

function redirectTo(path: string) {
  return NextResponse.redirect(getIhelperIdRedirectUrl(path));
}

export async function GET(request: NextRequest) {
  const returnTo = request.nextUrl.searchParams.get("return_to");

  try {
    const authorizeUrl = await createYandexAuthorizeUrl({
      returnTo
    });
    await destroyCurrentSession();
    return NextResponse.redirect(authorizeUrl);
  } catch (error) {
    if (error instanceof OAuthNotConfiguredError) {
      return redirectTo(
        "/login?mode=login&error=Вход%20через%20Яндекс%20временно%20недоступен."
      );
    }
    return redirectTo(
      "/login?mode=login&error=Не%20удалось%20начать%20вход%20через%20Яндекс."
    );
  }
}
