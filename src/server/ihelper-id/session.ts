import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  IHELPER_ID_COOKIE_NAME,
  IHELPER_ID_SESSION_TTL_DAYS,
  isSecureCookie
} from "./config";
import { getPool, ensureIhelperIdSchema } from "./db";
import { getAccountBySessionHash } from "./accounts";
import { createOpaqueToken, hashOpaqueToken } from "./tokens";

function sessionMaxAgeSeconds() {
  return IHELPER_ID_SESSION_TTL_DAYS * 24 * 60 * 60;
}

export async function createSession(accountId: string) {
  await ensureIhelperIdSchema();

  const token = createOpaqueToken();
  const tokenHash = hashOpaqueToken(token);
  const maxAge = sessionMaxAgeSeconds();
  const expiresAt = new Date(Date.now() + maxAge * 1000);

  await getPool().query(
    `
    INSERT INTO ihelper_sessions (id, account_id, token_hash, expires_at)
    VALUES ($1, $2, $3, $4)
    `,
    [crypto.randomUUID(), accountId, tokenHash, expiresAt]
  );

  const cookieStore = await cookies();
  cookieStore.set(IHELPER_ID_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge
  });
}

export async function getCurrentAccount() {
  const cookieStore = await cookies();
  const token = cookieStore.get(IHELPER_ID_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return getAccountBySessionHash(hashOpaqueToken(token));
}

export async function destroyCurrentSession() {
  await ensureIhelperIdSchema();

  const cookieStore = await cookies();
  const token = cookieStore.get(IHELPER_ID_COOKIE_NAME)?.value;

  if (token) {
    await getPool().query(
      "DELETE FROM ihelper_sessions WHERE token_hash = $1",
      [hashOpaqueToken(token)]
    );
  }

  cookieStore.delete(IHELPER_ID_COOKIE_NAME);
}
