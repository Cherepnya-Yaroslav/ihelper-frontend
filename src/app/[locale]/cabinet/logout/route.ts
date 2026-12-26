import { NextResponse } from "next/server";
import { getIhelperIdRedirectUrl } from "@/server/ihelper-id/redirect";
import { destroyCurrentSession } from "@/server/ihelper-id/session";

export const runtime = "nodejs";

export async function POST() {
  await destroyCurrentSession();

  return NextResponse.redirect(getIhelperIdRedirectUrl("/login"), 303);
}
