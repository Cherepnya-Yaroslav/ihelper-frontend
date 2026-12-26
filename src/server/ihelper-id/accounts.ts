import crypto from "node:crypto";
import { PoolClient } from "pg";
import {
  IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS,
  IHELPER_ID_PASSWORD_RESET_TTL_HOURS
} from "./config";
import { ensureIhelperIdSchema, getPool } from "./db";
import {
  assertPasswordPolicy,
  hashPassword,
  verifyPassword
} from "./password";
import {
  createOpaqueToken,
  hashOpaqueToken
} from "./tokens";

export interface IhelperAccount {
  id: string;
  email: string;
  emailVerified: boolean;
  yandexId: string;
  yandexLogin: string;
  avatarUrl: string;
  name: string;
  phone: string;
  referralCode: string;
  createdAt: Date;
}

export class DuplicateEmailError extends Error {}

export class InvalidCredentialsError extends Error {}

export class EmailNotVerifiedError extends Error {}

export class InvalidTokenError extends Error {}

export class EmailAlreadyVerifiedError extends Error {}

export class TokenExpiredError extends Error {}

export class PasswordReuseError extends Error {}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function mapAccount(row: Record<string, unknown>): IhelperAccount {
  return {
    id: String(row.id),
    email: String(row.email),
    emailVerified: Boolean(row.email_verified),
    yandexId: String(row.yandex_id || ""),
    yandexLogin: String(row.yandex_login || ""),
    avatarUrl: String(row.avatar_url || ""),
    name: String(row.name || ""),
    phone: String(row.phone || ""),
    referralCode: String(row.referral_code),
    createdAt: new Date(String(row.created_at))
  };
}

function generateReferralCode() {
  return crypto.randomBytes(5).toString("base64url").toUpperCase();
}

function addHours(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

async function selectAccountById(
  client: Pick<PoolClient, "query">,
  accountId: string
) {
  const result = await client.query(
    `
    SELECT
      id,
      email,
      email_verified,
      yandex_id,
      yandex_login,
      avatar_url,
      name,
      phone,
      referral_code,
      created_at
    FROM ihelper_accounts
    WHERE id = $1
    `,
    [accountId]
  );

  return result.rows[0] ? mapAccount(result.rows[0]) : null;
}

async function attachReferralAttribution(
  client: Pick<PoolClient, "query">,
  input: {
    referredAccountId: string;
    referralCode?: string;
    source?: string;
  }
) {
  const referralCode = input.referralCode?.trim().toUpperCase();
  if (!referralCode) {
    return;
  }

  await client.query(
    `
    INSERT INTO ihelper_referral_attributions (
      id,
      referrer_account_id,
      referred_account_id,
      referral_code,
      source
    )
    SELECT $1, referrer.id, $2, referrer.referral_code, $4
    FROM ihelper_accounts referrer
    WHERE referrer.referral_code = $3
      AND referrer.id <> $2
    ON CONFLICT (referred_account_id) DO NOTHING
    `,
    [
      crypto.randomUUID(),
      input.referredAccountId,
      referralCode,
      input.source?.trim() || "site"
    ]
  );
}

export async function createAccount(input: {
  email: string;
  password: string;
  name?: string;
  phone?: string;
  ref?: string;
}) {
  await ensureIhelperIdSchema();

  const emailNormalized = normalizeEmail(input.email);
  if (!emailNormalized.includes("@")) {
    throw new Error("Введите корректный email");
  }

  const passwordHash = await hashPassword(input.password);
  const pool = getPool();
  const accountId = crypto.randomUUID();
  let account: IhelperAccount;

  try {
    const result = await pool.query(
      `
      INSERT INTO ihelper_accounts (
        id,
        email,
        email_normalized,
        password_hash,
        email_verified,
        name,
        phone,
        referral_code
      )
      VALUES ($1, $2, $3, $4, false, $5, $6, $7)
      RETURNING id, email, email_verified, name, phone, referral_code, created_at
      `,
      [
        accountId,
        input.email.trim(),
        emailNormalized,
        passwordHash,
        input.name?.trim() || "",
        input.phone?.trim() || "",
        generateReferralCode()
      ]
    );
    account = mapAccount(result.rows[0]);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new DuplicateEmailError("Аккаунт с таким адресом электронной почты уже существует");
    }
    throw error;
  }

  await attachReferralAttribution(pool, {
    referredAccountId: account.id,
    referralCode: input.ref,
    source: "site"
  });

  return account;
}

export async function loginOrRegisterWithYandexProfile(input: {
  yandexId: string;
  yandexLogin?: string;
  email: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
  ref?: string;
}) {
  await ensureIhelperIdSchema();

  const yandexId = input.yandexId.trim();
  if (!yandexId) {
    throw new Error("Не удалось получить ID Яндекса");
  }

  let emailNormalized = normalizeEmail(input.email);
  if (!emailNormalized.includes("@")) {
    emailNormalized = `user-${yandexId}@yandex.local`;
  }

  const email = input.email.trim().includes("@")
    ? input.email.trim()
    : emailNormalized;
  const name = input.name?.trim() || input.yandexLogin?.trim() || "";
  const phone = input.phone?.trim() || "";
  const yandexLogin = input.yandexLogin?.trim() || "";
  const avatarUrl = input.avatarUrl?.trim() || "";
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const byYandex = await client.query(
      `
      SELECT id
      FROM ihelper_accounts
      WHERE yandex_id = $1
      FOR UPDATE
      `,
      [yandexId]
    );
    const byEmail = await client.query(
      `
      SELECT id, yandex_id
      FROM ihelper_accounts
      WHERE email_normalized = $1
      FOR UPDATE
      `,
      [emailNormalized]
    );

    const yandexAccountId = byYandex.rows[0]?.id;
    const emailAccount = byEmail.rows[0];
    let accountId = yandexAccountId;
    const isNewAccount = !yandexAccountId && !emailAccount;

    if (
      yandexAccountId &&
      emailAccount &&
      String(emailAccount.id) !== String(yandexAccountId)
    ) {
      throw new DuplicateEmailError(
        "Адрес электронной почты из Яндекс ID уже занят другим аккаунтом"
      );
    }

    if (!accountId && emailAccount) {
      if (
        emailAccount.yandex_id &&
        String(emailAccount.yandex_id) !== yandexId
      ) {
        throw new DuplicateEmailError(
          "Адрес электронной почты из Яндекс ID уже занят другим аккаунтом"
        );
      }
      accountId = emailAccount.id;
    }

    if (accountId) {
      await client.query(
        `
        UPDATE ihelper_accounts
        SET email = $1,
            email_normalized = $2,
            email_verified = true,
            email_verified_at = COALESCE(email_verified_at, now()),
            yandex_id = $3,
            yandex_login = $4,
            avatar_url = $5,
            name = COALESCE(NULLIF($6, ''), name),
            phone = COALESCE(NULLIF($7, ''), phone),
            updated_at = now()
        WHERE id = $8
        `,
        [
          email,
          emailNormalized,
          yandexId,
          yandexLogin,
          avatarUrl,
          name,
          phone,
          accountId
        ]
      );
    } else {
      accountId = crypto.randomUUID();
      const passwordHash = await hashPassword(createOpaqueToken());
      await client.query(
        `
        INSERT INTO ihelper_accounts (
          id,
          email,
          email_normalized,
          password_hash,
          email_verified,
          email_verified_at,
          yandex_id,
          yandex_login,
          avatar_url,
          name,
          phone,
          referral_code
        )
        VALUES ($1, $2, $3, $4, true, now(), $5, $6, $7, $8, $9, $10)
        `,
        [
          accountId,
          email,
          emailNormalized,
          passwordHash,
          yandexId,
          yandexLogin,
          avatarUrl,
          name,
          phone,
          generateReferralCode()
        ]
      );
    }

    const account = await selectAccountById(client, accountId);
    if (!account) {
      throw new Error("Аккаунт не найден");
    }

    if (isNewAccount) {
      await attachReferralAttribution(client, {
        referredAccountId: account.id,
        referralCode: input.ref,
        source: "site"
      });
    }

    await client.query("COMMIT");
    return {
      account,
      isNewAccount
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function authenticateAccount(email: string, password: string) {
  await ensureIhelperIdSchema();

  const result = await getPool().query(
    `
    SELECT
      id,
      email,
      email_verified,
      yandex_id,
      yandex_login,
      avatar_url,
      name,
      phone,
      referral_code,
      password_hash,
      created_at
    FROM ihelper_accounts
    WHERE email_normalized = $1
    `,
    [normalizeEmail(email)]
  );

  const row = result.rows[0];
  if (!row) {
    throw new InvalidCredentialsError("Неверный email или пароль");
  }

  const passwordVerification = await verifyPassword(
    password,
    row.password_hash
  );
  if (!passwordVerification.ok) {
    throw new InvalidCredentialsError("Неверный email или пароль");
  }

  if (passwordVerification.needsRehash) {
    await getPool().query(
      `
      UPDATE ihelper_accounts
      SET password_hash = $1,
          updated_at = now()
      WHERE id = $2
        AND password_hash = $3
      `,
      [await hashPassword(password), row.id, row.password_hash]
    );
  }

  if (!row.email_verified) {
    throw new EmailNotVerifiedError(
      "Адрес электронной почты не подтвержден. Проверьте почту или запросите письмо повторно."
    );
  }

  return mapAccount(row);
}

export async function getAccountByEmail(email: string) {
  await ensureIhelperIdSchema();

  const result = await getPool().query(
    `
    SELECT
      id,
      email,
      email_verified,
      yandex_id,
      yandex_login,
      avatar_url,
      name,
      phone,
      referral_code,
      created_at
    FROM ihelper_accounts
    WHERE email_normalized = $1
    `,
    [normalizeEmail(email)]
  );

  return result.rows[0] ? mapAccount(result.rows[0]) : null;
}

export async function createEmailVerificationToken(accountId: string) {
  await ensureIhelperIdSchema();

  const token = createOpaqueToken();
  await getPool().query(
    `
    INSERT INTO ihelper_email_verifications (
      id,
      account_id,
      token_hash,
      expires_at
    )
    VALUES ($1, $2, $3, $4)
    `,
    [
      crypto.randomUUID(),
      accountId,
      hashOpaqueToken(token),
      addHours(IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS)
    ]
  );

  return token;
}

export async function verifyEmailToken(token: string) {
  await ensureIhelperIdSchema();

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenResult = await client.query(
      `
      SELECT id, account_id, expires_at, used_at
      FROM ihelper_email_verifications
      WHERE token_hash = $1
      FOR UPDATE
      `,
      [hashOpaqueToken(token)]
    );

    const tokenRow = tokenResult.rows[0];
    if (!tokenRow) {
      throw new InvalidTokenError("Неверный или использованный токен");
    }

    if (tokenRow.used_at) {
      const account = await selectAccountById(client, tokenRow.account_id);
      if (account?.emailVerified) {
        throw new EmailAlreadyVerifiedError(
          "Адрес электронной почты уже подтвержден. Можно войти в Айхелпер ID."
        );
      }

      throw new InvalidTokenError("Неверный или использованный токен");
    }

    if (new Date(tokenRow.expires_at) < new Date()) {
      throw new TokenExpiredError("Токен истек");
    }

    await client.query(
      `
      UPDATE ihelper_email_verifications
      SET used_at = now()
      WHERE id = $1
      `,
      [tokenRow.id]
    );

    await client.query(
      `
      UPDATE ihelper_accounts
      SET email_verified = true,
          email_verified_at = COALESCE(email_verified_at, now()),
          updated_at = now()
      WHERE id = $1
      `,
      [tokenRow.account_id]
    );

    const account = await selectAccountById(client, tokenRow.account_id);
    if (!account) {
      throw new InvalidTokenError("Аккаунт не найден");
    }

    await client.query("COMMIT");
    return account;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createPasswordResetTokenForEmail(email: string) {
  await ensureIhelperIdSchema();

  const account = await getAccountByEmail(email);
  if (!account) {
    return null;
  }

  if (!account.emailVerified) {
    throw new EmailNotVerifiedError(
      "Адрес электронной почты не подтвержден. Сначала пройдите подтверждение почты."
    );
  }

  const token = createOpaqueToken();
  await getPool().query(
    `
    INSERT INTO ihelper_password_resets (
      id,
      account_id,
      token_hash,
      expires_at
    )
    VALUES ($1, $2, $3, $4)
    `,
    [
      crypto.randomUUID(),
      account.id,
      hashOpaqueToken(token),
      addHours(IHELPER_ID_PASSWORD_RESET_TTL_HOURS)
    ]
  );

  return { account, token };
}

export async function resetPasswordWithToken(
  token: string,
  newPassword: string
) {
  await ensureIhelperIdSchema();
  assertPasswordPolicy(newPassword);

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenResult = await client.query(
      `
      SELECT
        reset.id,
        reset.account_id,
        reset.expires_at,
        account.password_hash
      FROM ihelper_password_resets reset
      JOIN ihelper_accounts account ON account.id = reset.account_id
      WHERE reset.token_hash = $1
        AND reset.used_at IS NULL
      FOR UPDATE
      `,
      [hashOpaqueToken(token)]
    );

    const tokenRow = tokenResult.rows[0];
    if (!tokenRow) {
      throw new InvalidTokenError("Неверный или использованный токен");
    }

    if (new Date(tokenRow.expires_at) < new Date()) {
      throw new TokenExpiredError("Токен истек");
    }

    const passwordVerification = await verifyPassword(
      newPassword,
      tokenRow.password_hash
    );
    if (passwordVerification.ok) {
      throw new PasswordReuseError(
        "Новый пароль должен отличаться от текущего"
      );
    }

    const passwordHash = await hashPassword(newPassword);
    await client.query(
      `
      UPDATE ihelper_accounts
      SET password_hash = $1,
          updated_at = now()
      WHERE id = $2
      `,
      [passwordHash, tokenRow.account_id]
    );

    await client.query(
      `
      UPDATE ihelper_password_resets
      SET used_at = now()
      WHERE id = $1
      `,
      [tokenRow.id]
    );

    await client.query(
      "DELETE FROM ihelper_sessions WHERE account_id = $1",
      [tokenRow.account_id]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getAccountBySessionHash(tokenHash: string) {
  await ensureIhelperIdSchema();

  const result = await getPool().query(
    `
    SELECT
      account.id,
      account.email,
      account.email_verified,
      account.yandex_id,
      account.yandex_login,
      account.avatar_url,
      account.name,
      account.phone,
      account.referral_code,
      account.created_at
    FROM ihelper_sessions session
    JOIN ihelper_accounts account ON account.id = session.account_id
    WHERE session.token_hash = $1
      AND session.expires_at > now()
      AND account.email_verified = true
    `,
    [tokenHash]
  );

  return result.rows[0] ? mapAccount(result.rows[0]) : null;
}
