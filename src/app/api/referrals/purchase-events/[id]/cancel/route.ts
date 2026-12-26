import { NextRequest, NextResponse } from "next/server";
import {
  authenticateRequestService,
  handleReferralError
} from "@/server/referrals/http";
import { cancelReferralPurchaseEvent } from "@/server/referrals/service";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sourceService =
      request.nextUrl.searchParams.get("source_service") ||
      (await readSourceService(request));
    const authenticatedSource = authenticateRequestService(
      request,
      sourceService
    );
    const { id } = await params;
    const accrual = await cancelReferralPurchaseEvent(id, authenticatedSource);

    return NextResponse.json({
      accrual,
      cancelled: Boolean(accrual)
    });
  } catch (error) {
    return handleReferralError(error);
  }
}

async function readSourceService(request: NextRequest) {
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    return String(payload.source_service || "");
  } catch {
    return "";
  }
}
