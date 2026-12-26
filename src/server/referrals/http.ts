import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccount } from "@/server/ihelper-id/session";
import {
  authenticateReferralServiceToken,
  extractBearerToken,
  ReferralInsufficientBalanceError,
  ReferralNotFoundError,
  ReferralUnauthorizedError,
  ReferralValidationError
} from "./service";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function handleReferralError(error: unknown) {
  if (error instanceof ReferralUnauthorizedError) {
    return jsonError("Unauthorized", 401);
  }
  if (error instanceof ReferralValidationError) {
    return jsonError(error.message, 400);
  }
  if (error instanceof ReferralNotFoundError) {
    return jsonError(error.message, 404);
  }
  if (error instanceof ReferralInsufficientBalanceError) {
    return jsonError(error.message, 409);
  }

  return jsonError("Referral API failed", 500);
}

export function getRequestServiceToken(request: NextRequest) {
  return (
    extractBearerToken(request.headers.get("authorization")) ||
    request.headers.get("x-service-token") ||
    ""
  );
}

export function authenticateRequestService(
  request: NextRequest,
  sourceService?: string
) {
  return authenticateReferralServiceToken(
    getRequestServiceToken(request),
    sourceService
  );
}

export async function resolveReferralAccountId(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("user_id") || "";
  if (userId) {
    authenticateRequestService(request);
    return userId;
  }

  const account = await getCurrentAccount();
  if (!account) {
    throw new ReferralUnauthorizedError("Authentication required");
  }

  return account.id;
}

