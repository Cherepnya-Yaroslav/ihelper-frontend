import { NextResponse } from "next/server";
import { getEmployerRating } from "@/shared/server/employer-rating";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json(await getEmployerRating(), { headers: { "Cache-Control": "no-store" } });
}
