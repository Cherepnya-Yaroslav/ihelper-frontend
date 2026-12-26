import "server-only";
import { NextResponse } from "next/server";
import logger from "@/lib/logger";
import {
  extractYandexPayOrderId,
  getYandexPayWebhookRoutes,
  resolveYandexPayWebhookRoute
} from "@/server/yandex-pay-router";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

function jsonResponse(
  payload: Record<string, unknown>,
  status: number
) {
  return NextResponse.json(payload, { status });
}

export async function POST(request: Request) {
  const contentLength = Number(
    request.headers.get("content-length") ?? 0
  );
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, error: "Payload too large" },
      413
    );
  }

  const rawBody = await request.text();
  const token = rawBody.trim();
  if (!token) {
    return jsonResponse(
      { ok: false, error: "Empty webhook body" },
      400
    );
  }

  const orderId = extractYandexPayOrderId(token);
  if (!orderId) {
    logger.warn(
      "[yandex-pay] webhook without orderId"
    );
    return jsonResponse(
      { ok: false, error: "orderId is missing" },
      400
    );
  }

  const route = resolveYandexPayWebhookRoute(
    orderId,
    getYandexPayWebhookRoutes()
  );
  if (!route) {
    logger.error(
      { orderId },
      "[yandex-pay] route is not configured"
    );
    return jsonResponse(
      { ok: false, error: "Webhook route is not configured" },
      503
    );
  }

  try {
    const response = await fetch(route.url, {
      method: "POST",
      headers: {
        "Content-Type":
          request.headers.get("content-type") ?? "text/plain",
        "X-Yandex-Pay-Order-ID": orderId,
        "X-Yandex-Pay-Route-Prefix": route.prefix
      },
      body: rawBody,
      redirect: "manual"
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      logger.error(
        {
          orderId,
          prefix: route.prefix,
          status: response.status,
          response: text.slice(0, 500)
        },
        "[yandex-pay] downstream webhook failed"
      );
      return jsonResponse(
        { ok: false, error: "Downstream webhook failed" },
        502
      );
    }

    logger.info(
      { orderId, prefix: route.prefix },
      "[yandex-pay] webhook routed"
    );
    return jsonResponse(
      { ok: true, routed: true, prefix: route.prefix },
      200
    );
  } catch (error) {
    logger.error(
      { error, orderId, prefix: route.prefix },
      "[yandex-pay] downstream webhook request failed"
    );
    return jsonResponse(
      { ok: false, error: "Downstream request failed" },
      502
    );
  }
}

export async function GET() {
  return jsonResponse(
    { ok: true, message: "Yandex Pay webhook router is running." },
    200
  );
}
