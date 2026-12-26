import "server-only";
import crypto from "node:crypto";
import { getIhelperIdSsoClients, IhelperIdSsoClient } from "./config";
import { ensureIhelperIdSchema, getPool } from "./db";
import { createOpaqueToken, hashOpaqueToken } from "./tokens";

const SSO_CODE_TTL_SECONDS = 600;

export class SsoInvalidClientError extends Error {}

export class SsoInvalidRedirectUriError extends Error {}

export class SsoInvalidCodeError extends Error {}

function addSeconds(seconds: number) {
  return new Date(Date.now() + seconds * 1000);
}

function timingSafeEqualString(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function findClient(clientId: string) {
  return getIhelperIdSsoClients().find((client) =>
    timingSafeEqualString(client.clientId, clientId)
  );
}

function assertRedirectUri(client: IhelperIdSsoClient, redirectUri: string) {
  if (!client.redirectUris.includes(redirectUri)) {
    throw new SsoInvalidRedirectUriError("Invalid redirect_uri");
  }
}

export function validateSsoAuthorizeRequest(input: {
  clientId: string;
  redirectUri: string;
}) {
  const client = findClient(input.clientId);
  if (!client) {
    throw new SsoInvalidClientError("Invalid client_id");
  }

  assertRedirectUri(client, input.redirectUri);

  return client;
}

export function validateSsoTokenRequest(input: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}) {
  const client = validateSsoAuthorizeRequest(input);
  if (!timingSafeEqualString(client.clientSecret, input.clientSecret)) {
    throw new SsoInvalidClientError("Invalid client_secret");
  }

  return client;
}

export async function createSsoCode(input: {
  accountId: string;
  clientId: string;
  redirectUri: string;
}) {
  await ensureIhelperIdSchema();
  validateSsoAuthorizeRequest(input);

  const code = createOpaqueToken();
  await getPool().query(
    `
    INSERT INTO ihelper_sso_codes (
      id,
      account_id,
      client_id,
      redirect_uri,
      code_hash,
      expires_at
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    `,
    [
      crypto.randomUUID(),
      input.accountId,
      input.clientId,
      input.redirectUri,
      hashOpaqueToken(code),
      addSeconds(SSO_CODE_TTL_SECONDS)
    ]
  );

  return code;
}

export async function exchangeSsoCode(input: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
}) {
  await ensureIhelperIdSchema();
  validateSsoTokenRequest(input);

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      SELECT
        code.id,
        code.expires_at,
        account.id AS account_id,
        account.email,
        account.email_verified,
        account.name,
        account.phone,
        account.avatar_url,
        account.referral_code
      FROM ihelper_sso_codes code
      JOIN ihelper_accounts account ON account.id = code.account_id
      WHERE code.code_hash = $1
        AND code.client_id = $2
        AND code.redirect_uri = $3
        AND code.used_at IS NULL
      FOR UPDATE
      `,
      [hashOpaqueToken(input.code), input.clientId, input.redirectUri]
    );

    const row = result.rows[0];
    if (!row || new Date(row.expires_at) < new Date()) {
      throw new SsoInvalidCodeError("Invalid or expired code");
    }

    await client.query(
      `
      UPDATE ihelper_sso_codes
      SET used_at = now()
      WHERE id = $1
      `,
      [row.id]
    );

    await client.query("COMMIT");

    return {
      account: {
        id: String(row.account_id),
        email: String(row.email),
        emailVerified: Boolean(row.email_verified),
        name: String(row.name || ""),
        phone: String(row.phone || ""),
        avatarUrl: String(row.avatar_url || ""),
        referralCode: String(row.referral_code || "")
      }
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
