export type YandexPayWebhookRoute = {
  prefix: string;
  url: string;
};

const PLATFORM_ORDER_PREFIX = "mp_";
const LEARN_ORDER_PREFIX = "ih_";
const LEARN_BACKEND_WEBHOOK_URL =
  "https://ihelper-seller.com/learn-backend/api/v1/payments/yandex/webhook";

function normalizeUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function parseRouteEntry(entry: string): YandexPayWebhookRoute | null {
  const separatorIndex = entry.indexOf("=");
  if (separatorIndex <= 0) {
    return null;
  }

  const prefix = entry.slice(0, separatorIndex).trim();
  const url = normalizeUrl(entry.slice(separatorIndex + 1));
  if (!prefix || !url) {
    return null;
  }

  return { prefix, url };
}

export function getYandexPayWebhookRoutes(
  env: NodeJS.ProcessEnv = process.env
): YandexPayWebhookRoute[] {
  const routesByPrefix = new Map<string, string>();
  const platformUrl = normalizeUrl(env.YANDEX_PAY_MP_WEBHOOK_URL ?? "");
  if (platformUrl) {
    routesByPrefix.set(PLATFORM_ORDER_PREFIX, platformUrl);
  }

  const learnBackendUrl = normalizeUrl(LEARN_BACKEND_WEBHOOK_URL);
  if (learnBackendUrl) {
    routesByPrefix.set(LEARN_ORDER_PREFIX, learnBackendUrl);
  }

  const rawRoutes = env.YANDEX_PAY_WEBHOOK_ROUTES ?? "";
  for (const entry of rawRoutes.split(/[\n,]+/)) {
    const route = parseRouteEntry(entry);
    if (route) {
      routesByPrefix.set(route.prefix, route.url);
    }
  }

  return [...routesByPrefix.entries()]
    .map(([prefix, url]) => ({ prefix, url }))
    .sort((left, right) => right.prefix.length - left.prefix.length);
}

function decodeBase64Url(value: string): string {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded =
    base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function extractYandexPayOrderId(token: string): string | null {
  const parts = token.trim().split(".");
  if (parts.length < 2 || !parts[1]) {
    return null;
  }

  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as unknown;
    if (!isRecord(payload)) {
      return null;
    }

    if (
      typeof payload.orderId === "string" &&
      payload.orderId.trim()
    ) {
      return payload.orderId.trim();
    }

    if (isRecord(payload.order)) {
      const nestedOrderId = payload.order.orderId;
      if (
        typeof nestedOrderId === "string" &&
        nestedOrderId.trim()
      ) {
        return nestedOrderId.trim();
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveYandexPayWebhookRoute(
  orderId: string,
  routes: YandexPayWebhookRoute[]
): YandexPayWebhookRoute | null {
  return routes.find((route) => orderId.startsWith(route.prefix)) ?? null;
}
