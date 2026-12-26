import { NextRequest, NextResponse } from "next/server";
import {
  exchangeSsoCode,
  SsoInvalidClientError,
  SsoInvalidCodeError,
  SsoInvalidRedirectUriError
} from "@/server/ihelper-id/sso";

export const runtime = "nodejs";

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>;

  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  try {
    const result = await exchangeSsoCode({
      clientId: String(payload.client_id || ""),
      clientSecret: String(payload.client_secret || ""),
      redirectUri: String(payload.redirect_uri || ""),
      code: String(payload.code || "")
    });

    return NextResponse.json({
      account: result.account
    });
  } catch (error) {
    if (
      error instanceof SsoInvalidClientError ||
      error instanceof SsoInvalidRedirectUriError
    ) {
      return jsonError("Invalid client", 401);
    }
    if (error instanceof SsoInvalidCodeError) {
      return jsonError("Invalid or expired code", 400);
    }

    return jsonError("SSO exchange failed", 500);
  }
}
