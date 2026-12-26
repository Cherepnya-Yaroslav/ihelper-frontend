import { NextRequest, NextResponse } from "next/server";
import {
  DuplicateEmailError,
  loginOrRegisterWithYandexProfile
} from "@/server/ihelper-id/accounts";
import { REFERRAL_COOKIE_NAME } from "@/server/ihelper-id/config";
import { notifyIhelperIdRegistration } from "@/server/ihelper-id/registration-notifier";
import { getIhelperIdRedirectUrl } from "@/server/ihelper-id/redirect";
import { createSession } from "@/server/ihelper-id/session";
import {
  consumeYandexOAuthState,
  exchangeYandexCodeForProfile,
  OAuthInvalidStateError,
  OAuthProviderError
} from "@/server/ihelper-id/yandex-oauth";

export const runtime = "nodejs";

function redirectTo(path: string) {
  return NextResponse.redirect(getIhelperIdRedirectUrl(path));
}

function loginError(message: string) {
  return `/login?mode=login&error=${encodeURIComponent(message)}`;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const providerError = request.nextUrl.searchParams.get("error");

  if (providerError) {
    return redirectTo(
      loginError("Не удалось войти через Яндекс. Попробуйте позже.")
    );
  }
  if (!code || !state) {
    return redirectTo(
      loginError("Некорректный запрос авторизации.")
    );
  }

  let returnTo = "";
  try {
    returnTo = await consumeYandexOAuthState(state);
    const profile = await exchangeYandexCodeForProfile(code);
    const result = await loginOrRegisterWithYandexProfile({
      ...profile,
      ref: request.cookies.get(REFERRAL_COOKIE_NAME)?.value || ""
    });
    await createSession(result.account.id);
    if (result.isNewAccount) {
      await notifyIhelperIdRegistration(result.account);
    }
  } catch (error) {
    if (error instanceof OAuthInvalidStateError) {
      return redirectTo(
        loginError("Сессия авторизации истекла. Попробуйте войти снова.")
      );
    }
    if (error instanceof OAuthProviderError) {
      return redirectTo(
        loginError("Не удалось получить данные Яндекс ID.")
      );
    }
    if (error instanceof DuplicateEmailError) {
      return redirectTo(loginError(error.message));
    }
    return redirectTo(
      loginError("Не удалось войти через Яндекс. Попробуйте позже.")
    );
  }

  return redirectTo(returnTo || "/cabinet?welcome=1");
}
