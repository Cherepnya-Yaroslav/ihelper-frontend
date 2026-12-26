export const IHELPER_ID_COOKIE_NAME =
  process.env.IHELPER_ID_COOKIE_NAME || "ihelper_id_session";

export const IHELPER_ID_SESSION_TTL_DAYS = Number.parseInt(
  process.env.IHELPER_ID_SESSION_TTL_DAYS || "30",
  10
);

export const IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS = Number.parseInt(
  process.env.IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS ||
    process.env.EMAIL_VERIFICATION_TTL_HOURS ||
    "24",
  10
);

export const IHELPER_ID_PASSWORD_RESET_TTL_HOURS = Number.parseInt(
  process.env.IHELPER_ID_PASSWORD_RESET_TTL_HOURS || "1",
  10
);

export const REFERRAL_COOKIE_NAME =
  process.env.REFERRAL_COOKIE_NAME || "ihelper_referral_code";

export const REFERRAL_COOKIE_TTL_DAYS = Number.parseInt(
  process.env.REFERRAL_COOKIE_TTL_DAYS || "90",
  10
);

export const REFERRAL_HOLD_DAYS = Number.parseInt(
  process.env.REFERRAL_HOLD_DAYS || "14",
  10
);

export const REFERRAL_RATE_PERCENT = Number.parseFloat(
  process.env.REFERRAL_RATE_PERCENT || "15"
);

export const IHELPER_ID_YANDEX_OAUTH_SCOPE =
  process.env.IHELPER_ID_YANDEX_OAUTH_SCOPE ||
  "login:info login:email login:avatar login:birthday login:default_phone";

export type IhelperIdSsoClient = {
  clientId: string;
  clientSecret: string;
  redirectUris: string[];
};

function splitCsv(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseSsoClientsJson(value: string) {
  if (!value.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => {
        const record =
          typeof item === "object" && item !== null
            ? (item as Record<string, unknown>)
            : {};
        const redirectUris = Array.isArray(record.redirectUris)
          ? record.redirectUris
          : [];

        return {
          clientId: String(record.clientId || ""),
          clientSecret: String(record.clientSecret || ""),
          redirectUris: redirectUris.map(String).filter(Boolean)
        };
      })
      .filter(
        (client) =>
          client.clientId && client.clientSecret && client.redirectUris.length
      );
  } catch {
    return [];
  }
}

export function getIhelperIdSsoClients(): IhelperIdSsoClient[] {
  const fromJson = parseSsoClientsJson(
    process.env.IHELPER_ID_SSO_CLIENTS || ""
  );
  if (fromJson.length) {
    return fromJson;
  }

  const learnSecret = process.env.IHELPER_ID_LEARN_CLIENT_SECRET || "";
  const mpSecret = process.env.IHELPER_ID_MP_CLIENT_SECRET || "";
  const clients: IhelperIdSsoClient[] = [];

  if (learnSecret.trim()) {
    clients.push({
      clientId: process.env.IHELPER_ID_LEARN_CLIENT_ID || "learn",
      clientSecret: learnSecret,
      redirectUris: splitCsv(
        process.env.IHELPER_ID_LEARN_REDIRECT_URIS ||
          "https://learn.ihelper-seller.com/login/ihelper-id-callback,http://localhost:3000/login/ihelper-id-callback"
      )
    });
  }

  if (mpSecret.trim()) {
    clients.push({
      clientId: process.env.IHELPER_ID_MP_CLIENT_ID || "mp",
      clientSecret: mpSecret,
      redirectUris: splitCsv(
        process.env.IHELPER_ID_MP_REDIRECT_URIS ||
          "https://mp.ihelper-seller.com/api/v1/auth/ihelper-id/callback,http://localhost:3000/api/v1/auth/ihelper-id/callback"
      )
    });
  }

  return clients;
}

export function getIhelperIdCompanySnapshotSource(
  serviceCode: "learn" | "mp"
) {
  const isLearn = serviceCode === "learn";
  const url = isLearn
    ? process.env.IHELPER_ID_LEARN_COMPANY_SNAPSHOT_URL ||
      "https://learn.ihelper-seller.com/api/v1/internal/ihelper-id/companies/"
    : process.env.IHELPER_ID_MP_COMPANY_SNAPSHOT_URL ||
      "https://mp.ihelper-seller.com/api/v1/internal/ihelper-id/companies";
  const token = isLearn
    ? process.env.LEARN_SERVICE_TOKEN ||
      process.env.IHELPER_ID_LEARN_SERVICE_TOKEN ||
      ""
    : process.env.MP_SERVICE_TOKEN || process.env.IHELPER_ID_MP_SERVICE_TOKEN || "";

  return { url, token };
}

export function getIhelperIdCompanySyncToken() {
  return (process.env.IHELPER_ID_COMPANY_SYNC_TOKEN || "").trim();
}

export function getYandexOAuthConfig() {
  return {
    clientId:
      process.env.IHELPER_ID_YANDEX_CLIENT_ID ||
      process.env.YANDEX_OAUTH_CLIENT_ID ||
      "",
    clientSecret:
      process.env.IHELPER_ID_YANDEX_CLIENT_SECRET ||
      process.env.YANDEX_OAUTH_CLIENT_SECRET ||
      "",
    redirectUri:
      process.env.IHELPER_ID_YANDEX_REDIRECT_URI ||
      `${getIhelperIdPublicUrl()}/auth/yandex/callback`,
    scope: IHELPER_ID_YANDEX_OAUTH_SCOPE
  };
}

export function getDatabaseUrl() {
  const url =
    process.env.IHELPER_ID_DATABASE_URL || process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      "IHELPER_ID_DATABASE_URL or DATABASE_URL must be configured"
    );
  }

  return url;
}

export function isSecureCookie() {
  return process.env.NODE_ENV === "production";
}

export function getIhelperIdPublicUrl() {
  return (
    process.env.IHELPER_ID_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://ihelper-seller.com"
  ).replace(/\/+$/, "");
}
