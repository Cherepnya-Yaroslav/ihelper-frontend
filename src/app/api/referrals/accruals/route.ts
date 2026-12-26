import { NextRequest, NextResponse } from "next/server";
import {
  handleReferralError,
  resolveReferralAccountId
} from "@/server/referrals/http";
import { listReferralAccruals } from "@/server/referrals/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const accountId = await resolveReferralAccountId(request);
    const params = request.nextUrl.searchParams;

    return NextResponse.json({
      accruals: await listReferralAccruals(accountId, {
        status: params.get("status") || undefined,
        sourceService: params.get("source_service") || undefined,
        dateFrom: params.get("date_from") || undefined,
        dateTo: params.get("date_to") || undefined,
        limit: params.get("limit")
          ? Number.parseInt(params.get("limit") || "50", 10)
          : undefined
      })
    });
  } catch (error) {
    return handleReferralError(error);
  }
}

