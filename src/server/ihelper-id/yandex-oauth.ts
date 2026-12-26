import "server-only";
import crypto from "node:crypto";
import {
  getYandexOAuthConfig
} from "./config";
import { ensureIhelperIdSchema, getPool } from "./db";
import { createOpaqueToken, hashOpaqueToken } from "./tokens";

const YANDEX_AUTHORIZE_URL = "https://oauth.yandex.ru/authorize";
const YANDEX_TOKEN_URL = "https://oauth.yandex.ru/token";
const YANDEX_USER_INFO_URL = "https://login.yandex.ru/info";
const STATE_TTL_SECONDS = 600;

export class OAuthNotConfiguredError extends Error {}

export class OAuthInvalidStateError extends Error {}

export class OAuthProviderError extends Error {}

export type YandexProfile = {
  yandexId: string;
  yandexLogin: string;
  email: string;
  name: string;
  phone: string;
  avatarUrl: string;
};

function addSeconds(seconds: number) {
  return new Date(Date.now() + seconds * 1000);
}

function normalizeReturnTo(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "";
  }
  return value;
}

function normalizePersonName(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function mapYandexProfile(payload: Record<string, unknown>): YandexProfile {
  const yandexId = String(payload.id || "");
  if (!yandexId) {
    throw new OAuthProviderError("Yandex profile does not contain id");
  }

  const yandexLogin = String(payload.login || "");
  const firstName =
    normalizePersonName(payload.first_name) ||
    normalizePersonName(payload.display_name) ||
    yandexLogin;
  const lastName = normalizePersonName(payload.last_name);
  const defaultAvatarId = String(payload.default_avatar_id || "");
  const defaultPhone =
    typeof payload.default_phone === "object" && payload.default_phone
      ? (payload.default_phone as Record<string, unknown>)
      : {};
  const emails = Array.isArray(payload.emails) ? payload.emails : [];
  const email =
    String(payload.default_email || emails[0] || "") ||
    `user-${yandexId}@yandex.local`;

  return {
    yandexId,
    yandexLogin,
    email: email.trim().toLowerCase(),
    name: [firstName, lastName].filter(Boolean).join(" ").trim(),
    phone: String(defaultPhone.number || ""),
    avatarUrl: defaultAvatarId
      ? `https://avatars.yandex.net/get-yapic/${defaultAvatarId}/islands-200`
      : ""
  };
}

export async function createYandexAuthorizeUrl({
  returnTo
}: {
  returnTo?: string | null;
}) {
  await ensureIhelperIdSchema();

  const config = getYandexOAuthConfig();
  if (
    !config.clientId.trim() ||
    !config.clientSecret.trim() ||
    !config.redirectUri.trim()
  ) {
    throw new OAuthNotConfiguredError("Yandex OAuth is not configured");
  }

  const state = createOpaqueToken();
  await getPool().query(
    `
    INSERT INTO ihelper_oauth_states (
      id,
      provider,
      state_hash,
      return_to,
      expires_at
    )
    VALUES ($1, 'yandex', $2, $3, $4)
    `,
    [
      crypto.randomUUID(),
      hashOpaqueToken(state),
      normalizeReturnTo(returnTo || null),
      addSeconds(STATE_TTL_SECONDS)
    ]
  );

  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    lang: "ru"
  });
  if (config.scope.trim()) {
    params.set("scope", config.scope.trim());
  }
  params.set("force_confirm", "yes");

  return `${YANDEX_AUTHORIZE_URL}?${params.toString()}`;
}

export async function consumeYandexOAuthState(state: string) {
  await ensureIhelperIdSchema();

  const result = await getPool().query(
    `
    UPDATE ihelper_oauth_states
    SET used_at = now()
    WHERE provider = 'yandex'
      AND state_hash = $1
      AND used_at IS NULL
      AND expires_at > now()
    RETURNING return_to
    `,
    [hashOpaqueToken(state)]
  );

  if (!result.rows[0]) {
    throw new OAuthInvalidStateError("OAuth state is invalid or expired");
  }

  return String(result.rows[0].return_to || "");
}

export async function exchangeYandexCodeForProfile(code: string) {
  const config = getYandexOAuthConfig();
  const auth = Buffer.from(
    `${config.clientId}:${config.clientSecret}`,
    "utf8"
  ).toString("base64");

  const tokenResponse = await fetch(YANDEX_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${auth}`
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirectUri
    }),
    cache: "no-store"
  });

  if (!tokenResponse.ok) {
    throw new OAuthProviderError(
      `Yandex token exchange failed: ${tokenResponse.status}`
    );
  }

  const tokenPayload = (await tokenResponse.json()) as Record<
    string,
    unknown
  >;
  const accessToken = tokenPayload.access_token;
  if (!accessToken || typeof accessToken !== "string") {
    throw new OAuthProviderError("Yandex token response has no access_token");
  }

  const profileResponse = await fetch(
    `${YANDEX_USER_INFO_URL}?format=json`,
    {
      headers: {
        Authorization: `OAuth ${accessToken}`
      },
      cache: "no-store"
    }
  );

  if (!profileResponse.ok) {
    throw new OAuthProviderError(
      `Yandex profile request failed: ${profileResponse.status}`
    );
  }

  return mapYandexProfile(
    (await profileResponse.json()) as Record<string, unknown>
  );
}
