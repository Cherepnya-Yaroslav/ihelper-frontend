import "server-only";
import { ensureIhelperIdSchema, getPool } from "@/server/ihelper-id/db";

type DeliveryRow = {
  id: string;
  referrer_account_id: string;
  amount: string;
  currency: string;
};

function deliveryUrl() {
  return (process.env.MP_REFERRAL_CREDIT_URL || "").trim();
}

function serviceToken() {
  return (
    process.env.MP_SERVICE_TOKEN ||
    process.env.IHELPER_ID_MP_SERVICE_TOKEN ||
    ""
  ).trim();
}

export async function dispatchConfirmedReferralAccruals(limit = 50) {
  await ensureIhelperIdSchema();
  const url = deliveryUrl();
  const token = serviceToken();
  if (!url || !token) return { claimed: 0, delivered: 0 };

  await getPool().query(`
    UPDATE ihelper_referral_accruals
    SET status = 'confirmed',
        confirmed_at = COALESCE(confirmed_at, now()),
        next_delivery_at = COALESCE(next_delivery_at, now())
    WHERE status = 'pending'
      AND available_at <= now()
  `);

  const claimed = await getPool().query<DeliveryRow>(
    `
    WITH candidates AS (
      SELECT accrual.id
      FROM ihelper_referral_accruals accrual
      JOIN ihelper_referral_purchase_events purchase
        ON purchase.id = accrual.purchase_event_id
      WHERE accrual.status = 'confirmed'
        AND accrual.delivered_at IS NULL
        AND COALESCE(accrual.next_delivery_at, now()) <= now()
        AND purchase.source_service = 'mp'
      ORDER BY accrual.confirmed_at, accrual.id
      FOR UPDATE SKIP LOCKED
      LIMIT $1
    )
    UPDATE ihelper_referral_accruals accrual
    SET delivery_attempts = delivery_attempts + 1,
        next_delivery_at = now() + interval '5 minutes'
    FROM candidates
    WHERE accrual.id = candidates.id
    RETURNING accrual.id, accrual.referrer_account_id,
              accrual.amount, accrual.currency
    `,
    [Math.min(Math.max(limit, 1), 200)]
  );

  let delivered = 0;
  for (const row of claimed.rows) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          accrual_id: row.id,
          ihelper_account_id: row.referrer_account_id,
          amount: Number.parseInt(row.amount, 10),
          currency: row.currency
        }),
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) {
        throw new Error(`Hub returned HTTP ${response.status}`);
      }

      const client = await getPool().connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `
          INSERT INTO ihelper_referral_spend_events (
            id, source_service, external_spend_id, account_id,
            amount, currency, occurred_at, raw_payload
          )
          VALUES (gen_random_uuid(), 'mp', $1, $2, $3, $4, now(), $5::jsonb)
          ON CONFLICT (source_service, external_spend_id) DO NOTHING
          `,
          [
            `hub-accrual:${row.id}`,
            row.referrer_account_id,
            row.amount,
            row.currency,
            JSON.stringify({ accrual_id: row.id })
          ]
        );
        await client.query(
          `
          UPDATE ihelper_referral_accruals
          SET delivered_at = COALESCE(delivered_at, now()),
              next_delivery_at = NULL,
              last_delivery_error = NULL
          WHERE id = $1
          `,
          [row.id]
        );
        await client.query("COMMIT");
        delivered += 1;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await getPool().query(
        `
        UPDATE ihelper_referral_accruals
        SET last_delivery_error = $2
        WHERE id = $1 AND delivered_at IS NULL
        `,
        [row.id, message.slice(0, 1000)]
      );
    }
  }
  return { claimed: claimed.rowCount || 0, delivered };
}

export function startReferralDeliveryLoop() {
  if (globalThis.__ihelperReferralDeliveryTimer) return;
  const seconds = Number.parseInt(
    process.env.REFERRAL_DELIVERY_INTERVAL_SECONDS || "60",
    10
  );
  const intervalMs = Math.max(Number.isFinite(seconds) ? seconds : 60, 10) * 1000;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await dispatchConfirmedReferralAccruals();
    } catch (error) {
      console.error("[referrals] delivery iteration failed", error);
    } finally {
      running = false;
    }
  };
  void run();
  const timer = setInterval(() => void run(), intervalMs);
  timer.unref();
  globalThis.__ihelperReferralDeliveryTimer = timer;
}

declare global {
  var __ihelperReferralDeliveryTimer: NodeJS.Timeout | undefined;
}
