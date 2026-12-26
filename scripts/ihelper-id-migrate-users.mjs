import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

const apply = process.argv.includes("--apply");

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name) {
  return process.env[name]?.trim() || "";
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function clean(value) {
  return String(value || "").trim();
}

function joinName(...parts) {
  return parts.map(clean).filter(Boolean).join(" ").slice(0, 200);
}

function randomReferralCode(existingCodes) {
  for (;;) {
    const code = crypto.randomBytes(5).toString("base64url").toUpperCase();
    if (!existingCodes.has(code)) {
      existingCodes.add(code);
      return code;
    }
  }
}

function randomPasswordHash() {
  return bcrypt.hashSync(crypto.randomBytes(32).toString("base64url"), 12);
}

async function queryRows(pool, sql, params = []) {
  const result = await pool.query(sql, params);
  return result.rows;
}

async function readLearnUsers(pool) {
  if (!pool) {
    return [];
  }

  return queryRows(
    pool,
    `
    SELECT
      id::text,
      lower(email) AS email,
      password,
      email_verified,
      is_active,
      name,
      surname,
      phone,
      created_at,
      updated_at
    FROM users
    WHERE nullif(email, '') IS NOT NULL
    ORDER BY lower(email), created_at
    `
  );
}

async function readMpAccounts(pool) {
  if (!pool) {
    return [];
  }

  return queryRows(
    pool,
    `
    SELECT
      id::text,
      lower(email) AS email,
      yandex_id,
      yandex_login,
      name,
      surname,
      user_pic,
      phone_number,
      is_active,
      created_at,
      updated_at
    FROM accounts
    WHERE nullif(email, '') IS NOT NULL
    ORDER BY lower(email), created_at
    `
  );
}

async function readExistingIhelperAccounts(pool) {
  const rows = await queryRows(
    pool,
    `
    SELECT
      id::text,
      email_normalized,
      yandex_id,
      referral_code
    FROM ihelper_accounts
    `
  );

  return {
    byEmail: new Map(rows.map((row) => [row.email_normalized, row])),
    byYandexId: new Map(
      rows
        .filter((row) => clean(row.yandex_id))
        .map((row) => [clean(row.yandex_id), row])
    ),
    referralCodes: new Set(rows.map((row) => row.referral_code))
  };
}

function mergeSources(learnUsers, mpAccounts) {
  const byEmail = new Map();
  const conflicts = [];

  for (const user of learnUsers) {
    const email = normalizeEmail(user.email);
    if (!email) {
      continue;
    }
    const plan = byEmail.get(email) || { email, learn: [], mp: [] };
    plan.learn.push(user);
    byEmail.set(email, plan);
  }

  for (const account of mpAccounts) {
    const email = normalizeEmail(account.email);
    if (!email) {
      continue;
    }
    const plan = byEmail.get(email) || { email, learn: [], mp: [] };
    plan.mp.push(account);
    byEmail.set(email, plan);
  }

  for (const plan of byEmail.values()) {
    if (plan.learn.length > 1) {
      conflicts.push({
        email: plan.email,
        reason: `learn has ${plan.learn.length} users with this email`
      });
    }
    if (plan.mp.length > 1) {
      conflicts.push({
        email: plan.email,
        reason: `mp has ${plan.mp.length} accounts with this email`
      });
    }
  }

  return {
    plans: [...byEmail.values()],
    conflicts
  };
}

function buildAccountInput(plan, existing) {
  const learn = plan.learn[0] || null;
  const mp = plan.mp[0] || null;
  const existingAccount = existing.byEmail.get(plan.email) || null;
  const yandexId = clean(mp?.yandex_id);
  const yandexAccount = yandexId ? existing.byYandexId.get(yandexId) : null;

  if (
    yandexAccount &&
    existingAccount &&
    yandexAccount.id !== existingAccount.id
  ) {
    return {
      conflict: {
        email: plan.email,
        reason: "yandex_id is already linked to another IHelper ID account"
      }
    };
  }

  return {
    accountId: existingAccount?.id || crypto.randomUUID(),
    existingAccount,
    email: plan.email,
    passwordHash: learn?.password || randomPasswordHash(),
    emailVerified: Boolean(learn?.email_verified) || Boolean(yandexId),
    yandexId,
    yandexLogin: clean(mp?.yandex_login),
    avatarUrl: clean(mp?.user_pic),
    name:
      joinName(learn?.name, learn?.surname) ||
      joinName(mp?.name, mp?.surname) ||
      plan.email,
    phone: clean(learn?.phone) || clean(mp?.phone_number),
    referralCode: randomReferralCode(existing.referralCodes),
    links: [
      learn
        ? {
            serviceCode: "learn",
            serviceUserId: learn.id
          }
        : null,
      mp
        ? {
            serviceCode: "mp",
            serviceUserId: mp.id
          }
        : null
    ].filter(Boolean)
  };
}

async function applyPlan(client, input) {
  if (input.existingAccount) {
    await client.query(
      `
      UPDATE ihelper_accounts
      SET email_verified = email_verified OR $2,
          email_verified_at = CASE
            WHEN email_verified OR $2 THEN COALESCE(email_verified_at, now())
            ELSE email_verified_at
          END,
          yandex_id = COALESCE(NULLIF(yandex_id, ''), NULLIF($3, '')),
          yandex_login = COALESCE(NULLIF(yandex_login, ''), NULLIF($4, '')),
          avatar_url = COALESCE(NULLIF(avatar_url, ''), NULLIF($5, '')),
          name = COALESCE(NULLIF(name, ''), $6),
          phone = COALESCE(NULLIF(phone, ''), NULLIF($7, ''), ''),
          updated_at = now()
      WHERE id = $1
      `,
      [
        input.accountId,
        input.emailVerified,
        input.yandexId,
        input.yandexLogin,
        input.avatarUrl,
        input.name,
        input.phone
      ]
    );
  } else {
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
      VALUES (
        $1, $2, $2, $3, $4,
        CASE WHEN $4 THEN now() ELSE NULL END,
        NULLIF($5, ''), NULLIF($6, ''), NULLIF($7, ''),
        $8, $9, $10
      )
      `,
      [
        input.accountId,
        input.email,
        input.passwordHash,
        input.emailVerified,
        input.yandexId,
        input.yandexLogin,
        input.avatarUrl,
        input.name,
        input.phone,
        input.referralCode
      ]
    );
  }

  for (const link of input.links) {
    await client.query(
      `
      INSERT INTO ihelper_service_links (
        id,
        account_id,
        service_code,
        service_user_id
      )
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (account_id, service_code)
      DO UPDATE SET service_user_id = EXCLUDED.service_user_id
      `,
      [
        crypto.randomUUID(),
        input.accountId,
        link.serviceCode,
        link.serviceUserId
      ]
    );
  }
}

async function main() {
  const targetPool = new Pool({
    connectionString: requireEnv("IHELPER_ID_DATABASE_URL")
  });
  const learnDatabaseUrl = optionalEnv("IHELPER_ID_LEARN_DATABASE_URL");
  const mpDatabaseUrl = optionalEnv("IHELPER_ID_MP_DATABASE_URL");
  const learnPool = learnDatabaseUrl
    ? new Pool({ connectionString: learnDatabaseUrl })
    : null;
  const mpPool = mpDatabaseUrl
    ? new Pool({ connectionString: mpDatabaseUrl })
    : null;

  try {
    const [learnUsers, mpAccounts, existing] = await Promise.all([
      readLearnUsers(learnPool),
      readMpAccounts(mpPool),
      readExistingIhelperAccounts(targetPool)
    ]);
    const { plans, conflicts } = mergeSources(learnUsers, mpAccounts);
    const inputs = [];
    const applyConflicts = [...conflicts];

    for (const plan of plans) {
      const input = buildAccountInput(plan, existing);
      if (input.conflict) {
        applyConflicts.push(input.conflict);
      } else {
        inputs.push(input);
      }
    }

    const bothServices = plans.filter(
      (plan) => plan.learn.length > 0 && plan.mp.length > 0
    ).length;
    const existingTargets = inputs.filter(
      (input) => input.existingAccount
    ).length;

    console.log(
      JSON.stringify(
        {
          mode: apply ? "apply" : "dry-run",
          learnUsers: learnUsers.length,
          mpAccounts: mpAccounts.length,
          uniqueEmails: plans.length,
          bothServices,
          existingIhelperAccounts: existing.byEmail.size,
          existingTargets,
          accountsToCreate: inputs.length - existingTargets,
          linksToUpsert: inputs.reduce(
            (total, input) => total + input.links.length,
            0
          ),
          conflicts: applyConflicts
        },
        null,
        2
      )
    );

    if (applyConflicts.length > 0) {
      process.exitCode = 1;
      return;
    }

    if (!apply) {
      return;
    }

    const client = await targetPool.connect();
    try {
      await client.query("BEGIN");
      for (const input of inputs) {
        await applyPlan(client, input);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    console.log("Migration applied.");
  } finally {
    await Promise.all([
      targetPool.end(),
      learnPool?.end(),
      mpPool?.end()
    ]);
  }
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      {
        message: error instanceof Error ? error.message : String(error),
        code: typeof error === "object" && error ? error.code : undefined
      },
      null,
      2
    )
  );
  process.exit(1);
});
