import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  CompanyServiceCode,
  CompanySnapshotPayload,
  importCompanySnapshot
} from "@/server/ihelper-id/companies";
import {
  getIhelperIdCompanySnapshotSource,
  getIhelperIdCompanySyncToken
} from "@/server/ihelper-id/config";

export const runtime = "nodejs";

function authorized(request: NextRequest) {
  const expected = getIhelperIdCompanySyncToken();
  const supplied = request.headers.get("authorization") || "";
  const token = supplied.replace(/^Bearer\s+/i, "").trim();
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  return Boolean(expected) && left.length === right.length && crypto.timingSafeEqual(left, right);
}

function isServiceCode(value: string): value is CompanyServiceCode {
  return value === "learn" || value === "mp";
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ service: string }> }
) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { service } = await context.params;
  if (!isServiceCode(service)) {
    return NextResponse.json({ error: "Unknown service" }, { status: 404 });
  }

  const source = getIhelperIdCompanySnapshotSource(service);
  if (!source.url || !source.token) {
    return NextResponse.json(
      { error: "Company snapshot source is not configured" },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(source.url, {
      headers: { Authorization: `Bearer ${source.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(30_000)
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: `Company snapshot request failed: ${response.status}` },
        { status: 502 }
      );
    }

    const snapshot = (await response.json()) as CompanySnapshotPayload;
    return NextResponse.json(await importCompanySnapshot(service, snapshot));
  } catch {
    return NextResponse.json({ error: "Company sync failed" }, { status: 500 });
  }
}
