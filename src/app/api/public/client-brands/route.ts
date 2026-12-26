import { NextResponse } from "next/server";
import { publicClientBrands } from "@/shared/lib/client-brands";
import { clientBrandStore } from "@/shared/server/client-brands";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await clientBrandStore().getCatalog();
  return NextResponse.json({ updatedAt: catalog.updatedAt, brands: publicClientBrands(catalog.brands) }, {
    headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=60" }
  });
}
