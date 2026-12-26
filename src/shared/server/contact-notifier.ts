import "server-only";
import { request as httpsRequest } from "node:https";
import { SocksProxyAgent } from "socks-proxy-agent";

type DeliveryResult =
  | { ok: true }
  | {
      ok: false;
      reason: string;
      skipped?: boolean;
    };

const DEFAULT_API_BASE = [
  "https://api.",
  "telegram.org"
].join("");

type TelegramResponse = {
  ok: boolean;
  status: number;
  body: string;
};
type ProxyAttempt = {
  label: string;
  proxyUrl: string;
};

function readEnv(
  ...keys: string[]
) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) {
      return value;
    }
  }

  return "";
}

function buildEndpoint(
  botToken: string
) {
  const url = new URL(DEFAULT_API_BASE);
  url.pathname = `/bot${botToken}/sendMessage`;
  return url.toString();
}

function splitEnvList(
  value: string
) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function readEnvList(
  ...keys: string[]
) {
  for (const key of keys) {
    const values = splitEnvList(
      process.env[key] ?? ""
    );
    if (values.length > 0) {
      return values;
    }
  }

  return [];
}

function proxyLabel(
  proxyUrl: string
) {
  if (!proxyUrl) {
    return "direct";
  }

  try {
    const url = new URL(proxyUrl);
    return `${url.protocol}//${url.hostname}:${url.port}`;
  } catch {
    return "proxy";
  }
}

function isSupportedProxyUrl(
  proxyUrl: string
) {
  if (!proxyUrl) {
    return true;
  }

  try {
    const url = new URL(proxyUrl);
    return /^socks/i.test(url.protocol);
  } catch {
    return false;
  }
}

function sanitizeText(
  value: string,
  sensitiveValues: string[]
) {
  return sensitiveValues.reduce(
    (current, sensitiveValue) => {
      if (!sensitiveValue) {
        return current;
      }

      return current.split(sensitiveValue).join(
        "[redacted]"
      );
    },
    value.replace(
      /\/bot[0-9]+:[A-Za-z0-9_-]+/g,
      "/bot[redacted]"
    )
  );
}

function buildProxyAttempts(
  primaryProxyUrl: string,
  fallbackProxyUrls: string[]
): ProxyAttempt[] {
  const seen = new Set<string>();
  return [primaryProxyUrl, ...fallbackProxyUrls]
    .filter((proxyUrl, index) => {
      if (index === 0) {
        return true;
      }
      return Boolean(proxyUrl);
    })
    .filter((proxyUrl) => {
      const key = proxyUrl || "direct";
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .map((proxyUrl, index) => ({
      proxyUrl,
      label:
        index === 0
          ? `primary:${proxyLabel(proxyUrl)}`
          : `fallback:${proxyLabel(proxyUrl)}`
    }));
}

async function postJsonDirect(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<TelegramResponse> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload),
    cache: "no-store"
  });

  return {
    ok: response.ok,
    status: response.status,
    body: await response.text()
  };
}

function postJsonViaSocksProxy(
  endpoint: string,
  payload: Record<string, unknown>,
  proxyUrl: string
): Promise<TelegramResponse> {
  const body = JSON.stringify(payload);
  const url = new URL(endpoint);
  const agent = new SocksProxyAgent(proxyUrl);

  return new Promise((resolve, reject) => {
    const request = httpsRequest(
      url,
      {
        method: "POST",
        agent,
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
          "Content-Length":
            Buffer.byteLength(body)
        }
      },
      (response) => {
        const chunks: Buffer[] = [];

        response.on("data", (chunk) => {
          chunks.push(Buffer.from(chunk));
        });

        response.on("end", () => {
          resolve({
            ok:
              response.statusCode !== undefined &&
              response.statusCode >= 200 &&
              response.statusCode < 300,
            status: response.statusCode ?? 0,
            body: Buffer.concat(chunks).toString(
              "utf8"
            )
          });
        });
      }
    );

    request.on("timeout", () => {
      request.destroy(
        new Error("Telegram proxy request timed out")
      );
    });

    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

function postTelegramJson(
  endpoint: string,
  payload: Record<string, unknown>,
  proxyUrl: string
) {
  if (!proxyUrl) {
    return postJsonDirect(endpoint, payload);
  }

  if (!/^socks/i.test(proxyUrl)) {
    throw new Error(
      "Unsupported Telegram proxy protocol"
    );
  }

  return postJsonViaSocksProxy(
    endpoint,
    payload,
    proxyUrl
  );
}

function shouldTryNextProxy(
  response: TelegramResponse
) {
  return [502, 503, 504].includes(
    response.status
  );
}

async function postTelegramWithFallback(
  endpoint: string,
  payload: Record<string, unknown>,
  attempts: ProxyAttempt[]
) {
  const failures: string[] = [];

  for (const [index, attempt] of attempts.entries()) {
    try {
      const response = await postTelegramJson(
        endpoint,
        payload,
        attempt.proxyUrl
      );

      if (response.ok) {
        return response;
      }

      const failure = `${attempt.label} -> ${response.status}`;

      if (
        index < attempts.length - 1 &&
        shouldTryNextProxy(response)
      ) {
        failures.push(failure);
        continue;
      }

      return {
        ...response,
        body:
          failures.length > 0
            ? `${response.body}; attempts: ${[
                ...failures,
                failure
              ].join("; ")}`
            : response.body
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown delivery error";
      failures.push(
        `${attempt.label} -> ${message}`
      );

      if (index === attempts.length - 1) {
        throw new Error(failures.join("; "));
      }
    }
  }

  throw new Error(
    failures.join("; ") || "No delivery attempts were made"
  );
}

export async function sendContactNotification(
  text: string
): Promise<DeliveryResult> {
  const botToken = readEnv(
    "CONTACT_NOTIFY_BOT_TOKEN",
    "TELEGRAM_BOT_TOKEN"
  );
  const chatId = readEnv(
    "CONTACT_NOTIFY_CHAT_ID",
    "TELEGRAM_CHAT_ID"
  );
  const topicId = readEnv(
    "TELEGRAM_TOPIC_ID"
  );
  const proxyUrl = readEnv(
    "CONTACT_NOTIFY_PROXY_URL",
    "TELEGRAM_PROXY_URL"
  );
  const fallbackProxyUrls = readEnvList(
    "CONTACT_NOTIFY_FALLBACK_PROXY_URLS",
    "TELEGRAM_FALLBACK_PROXY_URLS"
  );
  const proxySecret = readEnv(
    "CONTACT_NOTIFY_PROXY_SECRET",
    "TELEGRAM_PROXY_SECRET"
  );
  const sensitiveValues = [
    botToken,
    proxyUrl,
    proxySecret,
    ...fallbackProxyUrls
  ];

  if (!botToken || !chatId) {
    return {
      ok: false,
      skipped: true,
      reason:
        "Notification target is not configured"
    };
  }

  if (
    ![
      proxyUrl,
      ...fallbackProxyUrls
    ].every(isSupportedProxyUrl)
  ) {
    return {
      ok: false,
      reason:
        "Telegram proxy configuration is invalid"
    };
  }

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text
  };

  if (topicId) {
    payload.message_thread_id =
      Number(topicId) || topicId;
  }

  try {
    const response = await postTelegramWithFallback(
      buildEndpoint(botToken),
      payload,
      buildProxyAttempts(
        proxyUrl,
        fallbackProxyUrls
      )
    );

    if (!response.ok) {
      return {
        ok: false,
        reason: sanitizeText(
          `Notification API error: ${response.status} ${response.body}`,
          sensitiveValues
        )
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: sanitizeText(
        `Notification delivery failed: ${(error as Error).message}`,
        sensitiveValues
      )
    };
  }
}
