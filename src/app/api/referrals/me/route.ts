import { NextRequest, NextResponse } from "next/server";
import {
  handleReferralError,
  resolveReferralAccountId
} from "@/server/referrals/http";
import { getReferralOverview } from "@/server/referrals/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const accountId = await resolveReferralAccountId(request);
    return NextResponse.json(await getReferralOverview(accountId));
  } catch (error) {
    return handleReferralError(error);
  }
}

