import { NextRequest, NextResponse } from "next/server";
import {
  authenticateRequestService,
  handleReferralError,
  jsonError
} from "@/server/referrals/http";
import { recordReferralPurchaseEvent } from "@/server/referrals/service";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>;

  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  try {
    const sourceService = authenticateRequestService(
      request,
      String(payload.source_service || "")
    );

    const result = await recordReferralPurchaseEvent({
      sourceService,
      externalOrderId: String(payload.external_order_id || ""),
      buyerUserId: String(payload.buyer_user_id || ""),
      amount: Number(payload.amount),
      currency: String(payload.currency || "RUB"),
      occurredAt: payload.occurred_at
        ? new Date(String(payload.occurred_at))
        : new Date(),
      payload: payload.payload ?? payload
    });

    return NextResponse.json(result, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    return handleReferralError(error);
  }
}

