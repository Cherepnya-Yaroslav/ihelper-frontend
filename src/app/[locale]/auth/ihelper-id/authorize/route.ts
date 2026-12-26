import { NextRequest, NextResponse } from "next/server";
import { getIhelperIdRedirectUrl } from "@/server/ihelper-id/redirect";
import {
  destroyCurrentSession,
  getCurrentAccount
} from "@/server/ihelper-id/session";
import {
  createSsoCode,
  SsoInvalidClientError,
  SsoInvalidRedirectUriError,
  validateSsoAuthorizeRequest
} from "@/server/ihelper-id/sso";

export const runtime = "nodejs";

function redirectToLogin(request: NextRequest) {
  const returnTo = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const params = new URLSearchParams({
    mode: "login",
    return_to: returnTo
  });

  return NextResponse.redirect(
    getIhelperIdRedirectUrl(`/login?${params.toString()}`)
  );
}

function buildReturnToWithoutSwitchMode(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.searchParams.delete("mode");
  url.searchParams.delete("switch_account");
  url.searchParams.delete("force_account");

  return `${url.pathname}${url.search}`;
}

function redirectToYandex(request: NextRequest) {
  const params = new URLSearchParams({
    return_to: buildReturnToWithoutSwitchMode(request)
  });

  return NextResponse.redirect(
    getIhelperIdRedirectUrl(`/auth/yandex/authorize?${params.toString()}`)
  );
}

function redirectWithError(redirectUri: string, state: string, error: string) {
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  if (state) {
    url.searchParams.set("state", state);
  }

  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const clientId = request.nextUrl.searchParams.get("client_id") || "";
  const redirectUri = request.nextUrl.searchParams.get("redirect_uri") || "";
  const state = request.nextUrl.searchParams.get("state") || "";
  const mode = request.nextUrl.searchParams.get("mode") || "";

  try {
    validateSsoAuthorizeRequest({ clientId, redirectUri });
  } catch (error) {
    if (
      error instanceof SsoInvalidClientError ||
      error instanceof SsoInvalidRedirectUriError
    ) {
      return new NextResponse("Invalid SSO request", { status: 400 });
    }
    throw error;
  }

  if (
    mode === "yandex" ||
    request.nextUrl.searchParams.get("switch_account") === "1" ||
    request.nextUrl.searchParams.get("force_account") === "1"
  ) {
    await destroyCurrentSession();
    return redirectToYandex(request);
  }

  const account = await getCurrentAccount();
  if (!account) {
    return redirectToLogin(request);
  }

  try {
    const code = await createSsoCode({
      accountId: account.id,
      clientId,
      redirectUri
    });
    const url = new URL(redirectUri);
    url.searchParams.set("code", code);
    if (state) {
      url.searchParams.set("state", state);
    }

    return NextResponse.redirect(url);
  } catch {
    return redirectWithError(redirectUri, state, "server_error");
  }
}
