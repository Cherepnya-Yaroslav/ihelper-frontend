import {
  extractYandexPayOrderId,
  getYandexPayWebhookRoutes,
  resolveYandexPayWebhookRoute
} from "@/server/yandex-pay-router";

function makeJwt(payload: Record<string, unknown>) {
  const encode = (value: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(value))
      .toString("base64url");

  return `${encode({ alg: "ES256", typ: "JWT" })}.${encode(payload)}.signature`;
}

describe("Yandex Pay webhook router", () => {
  it("extracts orderId from root payload", () => {
    const token = makeJwt({
      merchantId: "merchant-1",
      orderId: "mp_123"
    });

    expect(extractYandexPayOrderId(token)).toBe("mp_123");
  });

  it("extracts orderId from nested order payload", () => {
    const token = makeJwt({
      merchantId: "merchant-1",
      order: { orderId: "mp_456" }
    });

    expect(extractYandexPayOrderId(token)).toBe("mp_456");
  });

  it("builds routes from platform and generic env values", () => {
    const routes = getYandexPayWebhookRoutes({
      YANDEX_PAY_MP_WEBHOOK_URL:
        "https://mp.ihelper-seller.com/api/v1/webhook",
      YANDEX_PAY_WEBHOOK_ROUTES:
        "crm_=https://crm.example.test/webhook"
    } as unknown as NodeJS.ProcessEnv);

    expect(routes).toEqual([
      {
        prefix: "crm_",
        url: "https://crm.example.test/webhook"
      },
      {
        prefix: "mp_",
        url: "https://mp.ihelper-seller.com/api/v1/webhook"
      },
      {
        prefix: "ih_",
        url:
          "https://ihelper-seller.com/learn-backend/api/v1/payments/yandex/webhook"
      }
    ]);
  });

  it("allows env routes to override the built-in ih_ route", () => {
    const routes = getYandexPayWebhookRoutes({
      YANDEX_PAY_WEBHOOK_ROUTES:
        "ih_=https://learn.example.test/api/v1/payments/yandex/webhook"
    } as unknown as NodeJS.ProcessEnv);

    expect(routes).toContainEqual({
      prefix: "ih_",
      url: "https://learn.example.test/api/v1/payments/yandex/webhook"
    });
  });

  it("routes by orderId prefix", () => {
    const route = resolveYandexPayWebhookRoute(
      "mp_123",
      [
        {
          prefix: "crm_",
          url: "https://crm.example.test/webhook"
        },
        {
          prefix: "mp_",
          url: "https://mp.ihelper-seller.com/api/v1/webhook"
        },
        {
          prefix: "ih_",
          url:
            "https://ihelper-seller.com/learn-backend/api/v1/payments/yandex/webhook"
        }
      ]
    );

    expect(route?.url).toBe(
      "https://mp.ihelper-seller.com/api/v1/webhook"
    );
  });

  it("routes ihelper-backend orders by ih_ prefix", () => {
    const route = resolveYandexPayWebhookRoute(
      "ih_123",
      [
        {
          prefix: "mp_",
          url: "https://mp.ihelper-seller.com/api/v1/webhook"
        },
        {
          prefix: "ih_",
          url:
            "https://ihelper-seller.com/learn-backend/api/v1/payments/yandex/webhook"
        }
      ]
    );

    expect(route?.url).toBe(
      "https://ihelper-seller.com/learn-backend/api/v1/payments/yandex/webhook"
    );
  });
});
