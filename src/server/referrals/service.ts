import "server-only";
import crypto from "node:crypto";
import { PoolClient } from "pg";
import {
  getIhelperIdPublicUrl,
  REFERRAL_HOLD_DAYS,
  REFERRAL_RATE_PERCENT
} from "@/server/ihelper-id/config";
import { ensureIhelperIdSchema, getPool } from "@/server/ihelper-id/db";

export type ReferralSourceService = "learn" | "mp";
export type ReferralAccrualStatus = "pending" | "confirmed" | "cancelled";

export class ReferralUnauthorizedError extends Error {}
export class ReferralValidationError extends Error {}
export class ReferralNotFoundError extends Error {}
export class ReferralInsufficientBalanceError extends Error {}

type Queryable = Pick<PoolClient, "query">;

export type ReferralPurchaseEventInput = {
  sourceService: ReferralSourceService;
  externalOrderId: string;
  buyerUserId: string;
  amount: number;
  currency: string;
  occurredAt: Date;
  payload: unknown;
};

export type ReferralSpendEventInput = {
  sourceService: ReferralSourceService;
  externalSpendId: string;
  userId: string;
  amount: number;
  currency: string;
  occurredAt: Date;
  payload: unknown;
};

function normalizeCurrency(currency: string) {
  const normalized = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new ReferralValidationError("Invalid currency");
  }

  return normalized;
}

function assertPositiveAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new ReferralValidationError(
      "Amount must be a positive integer"
    );
  }
}

function assertUuid(value: string, field: string) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.trim()
    )
  ) {
    throw new ReferralValidationError(`${field} must be a UUID`);
  }
}

function assertExternalId(value: string, field: string) {
  if (!value.trim() || value.trim().length > 200) {
    throw new ReferralValidationError(`${field} is required`);
  }
}

function addDays(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function assertValidDate(value: Date, field: string) {
  if (Number.isNaN(value.getTime())) {
    throw new ReferralValidationError(`${field} must be a valid date`);
  }
}

function toInteger(value: unknown) {
  return Number.parseInt(String(value || "0"), 10);
}

function mapAccrual(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    referrerUserId: String(row.referrer_account_id),
    referredUserId: String(row.referred_account_id),
    purchaseEventId: String(row.purchase_event_id),
    sourceService: String(row.source_service || ""),
    externalOrderId: String(row.external_order_id || ""),
    amount: toInteger(row.amount),
    currency: String(row.currency || "RUB"),
    ratePercent: Number(row.rate_percent || 0),
    status: String(row.status) as ReferralAccrualStatus,
    availableAt: new Date(String(row.available_at)).toISOString(),
    createdAt: new Date(String(row.created_at)).toISOString(),
    confirmedAt: row.confirmed_at
      ? new Date(String(row.confirmed_at)).toISOString()
      : null,
    cancelledAt: row.cancelled_at
      ? new Date(String(row.cancelled_at)).toISOString()
      : null
  };
}

function timingSafeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function tokenForSource(source: ReferralSourceService) {
  if (source === "learn") {
    return (
      process.env.LEARN_SERVICE_TOKEN ||
      process.env.IHELPER_ID_LEARN_SERVICE_TOKEN ||
      ""
    ).trim();
  }

  return (
    process.env.MP_SERVICE_TOKEN ||
    process.env.IHELPER_ID_MP_SERVICE_TOKEN ||
    ""
  ).trim();
}

export function authenticateReferralServiceToken(
  token: string,
  sourceService?: string
) {
  const normalizedSource = sourceService?.trim() as ReferralSourceService;
  const sources: ReferralSourceService[] =
    normalizedSource === "learn" || normalizedSource === "mp"
      ? [normalizedSource]
      : ["learn", "mp"];

  for (const source of sources) {
    const expected = tokenForSource(source);
    if (token.trim() && expected && timingSafeEqual(token.trim(), expected)) {
      return source;
    }
  }

  throw new ReferralUnauthorizedError("Invalid service token");
}

export function extractBearerToken(value: string | null) {
  const header = value || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function confirmMaturedAccruals(accountId: string) {
  await getPool().query(
    `
    UPDATE ihelper_referral_accruals
    SET status = 'confirmed',
        confirmed_at = COALESCE(confirmed_at, now())
    WHERE referrer_account_id = $1
      AND status = 'pending'
      AND available_at <= now()
    `,
    [accountId]
  );
}

async function getReferralCode(accountId: string) {
  const result = await getPool().query(
    `
    SELECT referral_code
    FROM ihelper_accounts
    WHERE id = $1
    `,
    [accountId]
  );

  if (!result.rows[0]) {
    throw new ReferralNotFoundError("Account not found");
  }

  return String(result.rows[0].referral_code);
}

async function getBalanceRows(accountId: string) {
  const result = await getPool().query(
    `
    WITH accrual_totals AS (
      SELECT
        COALESCE(SUM(amount) FILTER (WHERE status = 'confirmed'), 0)::bigint AS confirmed_amount,
        COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0)::bigint AS pending_amount,
        COALESCE(SUM(amount) FILTER (WHERE status = 'cancelled'), 0)::bigint AS cancelled_amount,
        COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_count,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_count
      FROM ihelper_referral_accruals
      WHERE referrer_account_id = $1
        AND currency = 'RUB'
    ),
    spend_totals AS (
      SELECT COALESCE(SUM(amount), 0)::bigint AS spent_amount
      FROM ihelper_referral_spend_events
      WHERE account_id = $1
        AND currency = 'RUB'
    ),
    referral_totals AS (
      SELECT COUNT(*)::int AS referrals_count
      FROM ihelper_referral_attributions
      WHERE referrer_account_id = $1
    )
    SELECT *
    FROM accrual_totals, spend_totals, referral_totals
    `,
    [accountId]
  );

  return result.rows[0] || {};
}

export async function getReferralOverview(accountId: string) {
  await ensureIhelperIdSchema();
  await confirmMaturedAccruals(accountId);

  const [referralCode, totals] = await Promise.all([
    getReferralCode(accountId),
    getBalanceRows(accountId)
  ]);
  const confirmed = toInteger(totals.confirmed_amount);
  const spent = toInteger(totals.spent_amount);

  return {
    referralCode,
    referralLink: `${getIhelperIdPublicUrl()}/login?mode=register&ref=${encodeURIComponent(referralCode)}`,
    currency: "RUB",
    availableBalance: Math.max(confirmed - spent, 0),
    pendingBalance: toInteger(totals.pending_amount),
    totals: {
      confirmedAmount: confirmed,
      pendingAmount: toInteger(totals.pending_amount),
      cancelledAmount: toInteger(totals.cancelled_amount),
      spentAmount: spent,
      confirmedCount: toInteger(totals.confirmed_count),
      pendingCount: toInteger(totals.pending_count),
      cancelledCount: toInteger(totals.cancelled_count),
      referralsCount: toInteger(totals.referrals_count)
    }
  };
}

export async function listReferralAccruals(
  accountId: string,
  filters: {
    status?: string;
    sourceService?: string;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
  } = {}
) {
  await ensureIhelperIdSchema();
  await confirmMaturedAccruals(accountId);

  const values: unknown[] = [accountId];
  const where = ["accrual.referrer_account_id = $1"];

  if (
    filters.status === "pending" ||
    filters.status === "confirmed" ||
    filters.status === "cancelled"
  ) {
    values.push(filters.status);
    where.push(`accrual.status = $${values.length}`);
  }
  if (filters.sourceService === "learn" || filters.sourceService === "mp") {
    values.push(filters.sourceService);
    where.push(`event.source_service = $${values.length}`);
  }
  if (filters.dateFrom) {
    values.push(filters.dateFrom);
    where.push(`event.occurred_at >= $${values.length}`);
  }
  if (filters.dateTo) {
    values.push(filters.dateTo);
    where.push(`event.occurred_at <= $${values.length}`);
  }

  values.push(Math.min(Math.max(filters.limit || 50, 1), 100));

  const result = await getPool().query(
    `
    SELECT
      accrual.id,
      accrual.referrer_account_id,
      accrual.referred_account_id,
      accrual.purchase_event_id,
      accrual.amount,
      accrual.currency,
      accrual.rate_percent,
      accrual.status,
      accrual.available_at,
      accrual.created_at,
      accrual.confirmed_at,
      accrual.cancelled_at,
      event.source_service,
      event.external_order_id
    FROM ihelper_referral_accruals accrual
    JOIN ihelper_referral_purchase_events event
      ON event.id = accrual.purchase_event_id
    WHERE ${where.join(" AND ")}
    ORDER BY accrual.created_at DESC
    LIMIT $${values.length}
    `,
    values
  );

  return result.rows.map(mapAccrual);
}

async function selectPurchaseEvent(
  client: Queryable,
  sourceService: ReferralSourceService,
  externalOrderId: string
) {
  const result = await client.query(
    `
    SELECT id, source_service, external_order_id, buyer_account_id, amount, currency, created_at
    FROM ihelper_referral_purchase_events
    WHERE source_service = $1
      AND external_order_id = $2
    `,
    [sourceService, externalOrderId]
  );

  return result.rows[0] || null;
}

async function selectAccrualByPurchaseEvent(client: Queryable, eventId: string) {
  const result = await client.query(
    `
    SELECT
      accrual.id,
      accrual.referrer_account_id,
      accrual.referred_account_id,
      accrual.purchase_event_id,
      accrual.amount,
      accrual.currency,
      accrual.rate_percent,
      accrual.status,
      accrual.available_at,
      accrual.created_at,
      accrual.confirmed_at,
      accrual.cancelled_at,
      event.source_service,
      event.external_order_id
    FROM ihelper_referral_accruals accrual
    JOIN ihelper_referral_purchase_events event
      ON event.id = accrual.purchase_event_id
    WHERE accrual.purchase_event_id = $1
    `,
    [eventId]
  );

  return result.rows[0] ? mapAccrual(result.rows[0]) : null;
}

async function assertAccountExists(client: Queryable, accountId: string) {
  const result = await client.query(
    `
    SELECT id
    FROM ihelper_accounts
    WHERE id = $1
    `,
    [accountId]
  );

  if (!result.rows[0]) {
    throw new ReferralNotFoundError("Account not found");
  }
}

export async function recordReferralPurchaseEvent(
  input: ReferralPurchaseEventInput
) {
  await ensureIhelperIdSchema();
  assertExternalId(input.externalOrderId, "external_order_id");
  assertUuid(input.buyerUserId, "buyer_user_id");
  assertPositiveAmount(input.amount);
  assertValidDate(input.occurredAt, "occurred_at");
  const currency = normalizeCurrency(input.currency || "RUB");
  const buyerAccountId = input.buyerUserId.trim();

  const client = await getPool().connect();

  try {
    await client.query("BEGIN");
    await assertAccountExists(client, buyerAccountId);

    const inserted = await client.query(
      `
      INSERT INTO ihelper_referral_purchase_events (
        id,
        source_service,
        external_order_id,
        buyer_account_id,
        amount,
        currency,
        occurred_at,
        raw_payload
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
      ON CONFLICT (source_service, external_order_id) DO NOTHING
      RETURNING id, source_service, external_order_id, buyer_account_id, amount, currency, created_at
      `,
      [
        crypto.randomUUID(),
        input.sourceService,
        input.externalOrderId.trim(),
        buyerAccountId,
        input.amount,
        currency,
        input.occurredAt,
        JSON.stringify(input.payload ?? {})
      ]
    );

    const event =
      inserted.rows[0] ||
      (await selectPurchaseEvent(
        client,
        input.sourceService,
        input.externalOrderId.trim()
      ));
    const isDuplicate = !inserted.rows[0];

    if (!event) {
      throw new ReferralValidationError("Purchase event was not recorded");
    }

    if (!isDuplicate) {
      const relation = await client.query(
        `
        SELECT referrer_account_id, referred_account_id
        FROM ihelper_referral_attributions
        WHERE referred_account_id = $1
        `,
        [buyerAccountId]
      );
      const relationRow = relation.rows[0];
      if (relationRow) {
        const accrualAmount = Math.floor(
          (input.amount * REFERRAL_RATE_PERCENT) / 100
        );
        if (accrualAmount > 0) {
          await client.query(
            `
            INSERT INTO ihelper_referral_accruals (
              id,
              referrer_account_id,
              referred_account_id,
              purchase_event_id,
              amount,
              currency,
              rate_percent,
              status,
              available_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8)
            ON CONFLICT (purchase_event_id) DO NOTHING
            `,
            [
              crypto.randomUUID(),
              relationRow.referrer_account_id,
              relationRow.referred_account_id,
              event.id,
              accrualAmount,
              currency,
              REFERRAL_RATE_PERCENT,
              addDays(REFERRAL_HOLD_DAYS)
            ]
          );
        }
      }
    }

    const accrual = await selectAccrualByPurchaseEvent(client, event.id);

    await client.query("COMMIT");

    return {
      event: {
        id: String(event.id),
        sourceService: String(event.source_service),
        externalOrderId: String(event.external_order_id),
        buyerUserId: String(event.buyer_account_id),
        amount: toInteger(event.amount),
        currency: String(event.currency),
        createdAt: new Date(String(event.created_at)).toISOString()
      },
      accrual,
      duplicate: isDuplicate
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function cancelReferralPurchaseEvent(
  eventId: string,
  sourceService: ReferralSourceService
) {
  await ensureIhelperIdSchema();
  assertUuid(eventId, "id");

  const result = await getPool().query(
    `
    UPDATE ihelper_referral_accruals accrual
    SET status = 'cancelled',
        cancelled_at = COALESCE(cancelled_at, now())
    FROM ihelper_referral_purchase_events event
    WHERE event.id = accrual.purchase_event_id
      AND event.id = $1
      AND event.source_service = $2
      AND accrual.status <> 'cancelled'
    RETURNING
      accrual.id,
      accrual.referrer_account_id,
      accrual.referred_account_id,
      accrual.purchase_event_id,
      accrual.amount,
      accrual.currency,
      accrual.rate_percent,
      accrual.status,
      accrual.available_at,
      accrual.created_at,
      accrual.confirmed_at,
      accrual.cancelled_at,
      event.source_service,
      event.external_order_id
    `,
    [eventId, sourceService]
  );

  if (result.rows[0]) {
    return mapAccrual(result.rows[0]);
  }

  const existing = await getPool().query(
    `
    SELECT id
    FROM ihelper_referral_purchase_events
    WHERE id = $1
      AND source_service = $2
    `,
    [eventId, sourceService]
  );

  if (!existing.rows[0]) {
    throw new ReferralNotFoundError("Purchase event not found");
  }

  return null;
}

export async function recordReferralSpendEvent(input: ReferralSpendEventInput) {
  await ensureIhelperIdSchema();
  assertExternalId(input.externalSpendId, "external_spend_id");
  assertUuid(input.userId, "user_id");
  assertPositiveAmount(input.amount);
  assertValidDate(input.occurredAt, "occurred_at");
  const currency = normalizeCurrency(input.currency || "RUB");

  const client = await getPool().connect();

  try {
    await client.query("BEGIN");
    const accountLock = await client.query(
      "SELECT id FROM ihelper_accounts WHERE id = $1 FOR UPDATE",
      [input.userId.trim()]
    );
    if (!accountLock.rows[0]) {
      throw new ReferralNotFoundError("Account not found");
    }
    await client.query(
      `
      UPDATE ihelper_referral_accruals
      SET status = 'confirmed',
          confirmed_at = COALESCE(confirmed_at, now())
      WHERE referrer_account_id = $1
        AND status = 'pending'
        AND available_at <= now()
      `,
      [input.userId.trim()]
    );

    const duplicate = await client.query(
      `
      SELECT id, source_service, external_spend_id, account_id, amount, currency, created_at
      FROM ihelper_referral_spend_events
      WHERE source_service = $1
        AND external_spend_id = $2
      `,
      [input.sourceService, input.externalSpendId.trim()]
    );

    if (duplicate.rows[0]) {
      await client.query("COMMIT");
      return {
        spendEvent: {
          id: String(duplicate.rows[0].id),
          sourceService: String(duplicate.rows[0].source_service),
          externalSpendId: String(duplicate.rows[0].external_spend_id),
          userId: String(duplicate.rows[0].account_id),
          amount: toInteger(duplicate.rows[0].amount),
          currency: String(duplicate.rows[0].currency),
          createdAt: new Date(String(duplicate.rows[0].created_at)).toISOString()
        },
        duplicate: true
      };
    }

    const totals = await client.query(
      `
      WITH accrual_totals AS (
        SELECT COALESCE(SUM(amount), 0)::bigint AS confirmed_amount
        FROM ihelper_referral_accruals
        WHERE referrer_account_id = $1
          AND currency = $2
          AND status = 'confirmed'
      ),
      spend_totals AS (
        SELECT COALESCE(SUM(amount), 0)::bigint AS spent_amount
        FROM ihelper_referral_spend_events
        WHERE account_id = $1
          AND currency = $2
      )
      SELECT confirmed_amount, spent_amount
      FROM accrual_totals, spend_totals
      `,
      [input.userId.trim(), currency]
    );
    const available =
      toInteger(totals.rows[0]?.confirmed_amount) -
      toInteger(totals.rows[0]?.spent_amount);

    if (available < input.amount) {
      throw new ReferralInsufficientBalanceError("Insufficient balance");
    }

    const inserted = await client.query(
      `
      INSERT INTO ihelper_referral_spend_events (
        id,
        source_service,
        external_spend_id,
        account_id,
        amount,
        currency,
        occurred_at,
        raw_payload
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
      RETURNING id, source_service, external_spend_id, account_id, amount, currency, created_at
      `,
      [
        crypto.randomUUID(),
        input.sourceService,
        input.externalSpendId.trim(),
        input.userId.trim(),
        input.amount,
        currency,
        input.occurredAt,
        JSON.stringify(input.payload ?? {})
      ]
    );

    await client.query("COMMIT");

    return {
      spendEvent: {
        id: String(inserted.rows[0].id),
        sourceService: String(inserted.rows[0].source_service),
        externalSpendId: String(inserted.rows[0].external_spend_id),
        userId: String(inserted.rows[0].account_id),
        amount: toInteger(inserted.rows[0].amount),
        currency: String(inserted.rows[0].currency),
        createdAt: new Date(String(inserted.rows[0].created_at)).toISOString()
      },
      duplicate: false
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
