import { Pool } from "pg";
import { getDatabaseUrl } from "./config";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS ihelper_accounts (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  email_verified_at TIMESTAMPTZ,
  yandex_id TEXT UNIQUE,
  yandex_login TEXT,
  avatar_url TEXT,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  referral_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE ihelper_accounts
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE ihelper_accounts
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;

ALTER TABLE ihelper_accounts
  ADD COLUMN IF NOT EXISTS yandex_id TEXT;

ALTER TABLE ihelper_accounts
  ADD COLUMN IF NOT EXISTS yandex_login TEXT;

ALTER TABLE ihelper_accounts
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS ux_ihelper_accounts_yandex_id
  ON ihelper_accounts(yandex_id)
  WHERE yandex_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS ihelper_sessions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_sessions_account_id
  ON ihelper_sessions(account_id);

CREATE INDEX IF NOT EXISTS ix_ihelper_sessions_expires_at
  ON ihelper_sessions(expires_at);

CREATE TABLE IF NOT EXISTS ihelper_email_verifications (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_email_verifications_account_id
  ON ihelper_email_verifications(account_id);

CREATE INDEX IF NOT EXISTS ix_ihelper_email_verifications_expires_at
  ON ihelper_email_verifications(expires_at);

CREATE TABLE IF NOT EXISTS ihelper_password_resets (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_password_resets_account_id
  ON ihelper_password_resets(account_id);

CREATE INDEX IF NOT EXISTS ix_ihelper_password_resets_expires_at
  ON ihelper_password_resets(expires_at);

CREATE TABLE IF NOT EXISTS ihelper_oauth_states (
  id UUID PRIMARY KEY,
  provider TEXT NOT NULL,
  state_hash TEXT NOT NULL UNIQUE,
  return_to TEXT,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_oauth_states_expires_at
  ON ihelper_oauth_states(expires_at);

CREATE TABLE IF NOT EXISTS ihelper_sso_codes (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_sso_codes_expires_at
  ON ihelper_sso_codes(expires_at);

CREATE TABLE IF NOT EXISTS ihelper_service_links (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  service_code TEXT NOT NULL,
  service_user_id TEXT,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (account_id, service_code)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_ihelper_service_links_service_user
  ON ihelper_service_links(service_code, service_user_id)
  WHERE service_user_id IS NOT NULL AND service_user_id <> '';

CREATE TABLE IF NOT EXISTS ihelper_referral_attributions (
  id UUID PRIMARY KEY,
  referrer_account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  referred_account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  referral_code TEXT,
  source TEXT NOT NULL DEFAULT 'site',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (referred_account_id)
);

ALTER TABLE ihelper_referral_attributions
  ADD COLUMN IF NOT EXISTS referral_code TEXT;

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_attributions_referrer
  ON ihelper_referral_attributions(referrer_account_id);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_attributions_code
  ON ihelper_referral_attributions(referral_code);

CREATE TABLE IF NOT EXISTS ihelper_referral_purchase_events (
  id UUID PRIMARY KEY,
  source_service TEXT NOT NULL CHECK (source_service IN ('learn', 'mp')),
  external_order_id TEXT NOT NULL,
  buyer_account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  amount BIGINT NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'RUB',
  occurred_at TIMESTAMPTZ NOT NULL,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_service, external_order_id)
);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_purchase_events_buyer
  ON ihelper_referral_purchase_events(buyer_account_id);

CREATE TABLE IF NOT EXISTS ihelper_referral_accruals (
  id UUID PRIMARY KEY,
  referrer_account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  referred_account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  purchase_event_id UUID NOT NULL UNIQUE REFERENCES ihelper_referral_purchase_events(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'RUB',
  rate_percent NUMERIC(5, 2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  available_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_accruals_referrer
  ON ihelper_referral_accruals(referrer_account_id);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_accruals_status
  ON ihelper_referral_accruals(status);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_accruals_available_at
  ON ihelper_referral_accruals(available_at);

ALTER TABLE ihelper_referral_accruals
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

ALTER TABLE ihelper_referral_accruals
  ADD COLUMN IF NOT EXISTS delivery_attempts INTEGER NOT NULL DEFAULT 0;

ALTER TABLE ihelper_referral_accruals
  ADD COLUMN IF NOT EXISTS next_delivery_at TIMESTAMPTZ;

ALTER TABLE ihelper_referral_accruals
  ADD COLUMN IF NOT EXISTS last_delivery_error TEXT;

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_accruals_delivery
  ON ihelper_referral_accruals(status, next_delivery_at)
  WHERE delivered_at IS NULL;

CREATE TABLE IF NOT EXISTS ihelper_referral_spend_events (
  id UUID PRIMARY KEY,
  source_service TEXT NOT NULL CHECK (source_service IN ('learn', 'mp')),
  external_spend_id TEXT NOT NULL,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id),
  amount BIGINT NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'RUB',
  occurred_at TIMESTAMPTZ NOT NULL,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_service, external_spend_id)
);

CREATE INDEX IF NOT EXISTS ix_ihelper_referral_spend_events_account
  ON ihelper_referral_spend_events(account_id);

CREATE TABLE IF NOT EXISTS ihelper_companies (
  id UUID PRIMARY KEY,
  identity_key TEXT UNIQUE,
  name TEXT NOT NULL,
  legal_name TEXT,
  inn TEXT,
  ogrn TEXT,
  kpp TEXT,
  legal_address TEXT,
  actual_address TEXT,
  company_email TEXT,
  company_phone TEXT,
  contact_person TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_ihelper_companies_inn
  ON ihelper_companies(inn)
  WHERE inn IS NOT NULL AND inn <> '';

CREATE TABLE IF NOT EXISTS ihelper_company_service_links (
  id UUID PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES ihelper_companies(id) ON DELETE CASCADE,
  service_code TEXT NOT NULL CHECK (service_code IN ('learn', 'mp')),
  service_company_id TEXT NOT NULL,
  source_updated_at TIMESTAMPTZ,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_code, service_company_id)
);

CREATE INDEX IF NOT EXISTS ix_ihelper_company_service_links_company
  ON ihelper_company_service_links(company_id);

CREATE TABLE IF NOT EXISTS ihelper_account_company_memberships (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES ihelper_accounts(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES ihelper_companies(id) ON DELETE CASCADE,
  service_code TEXT NOT NULL CHECK (service_code IN ('learn', 'mp')),
  service_membership_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'employee', 'billing_contact')),
  active BOOLEAN NOT NULL DEFAULT true,
  source_updated_at TIMESTAMPTZ,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (service_code, service_membership_id)
);

CREATE INDEX IF NOT EXISTS ix_ihelper_account_company_memberships_account
  ON ihelper_account_company_memberships(account_id)
  WHERE active = true;

CREATE INDEX IF NOT EXISTS ix_ihelper_account_company_memberships_company
  ON ihelper_account_company_memberships(company_id)
  WHERE active = true;
`;

declare global {
  var __ihelperIdPool: Pool | undefined;
  var __ihelperIdSchemaReady: Promise<void> | undefined;
}

export function getPool() {
  if (!globalThis.__ihelperIdPool) {
    globalThis.__ihelperIdPool = new Pool({
      connectionString: getDatabaseUrl()
    });
  }

  return globalThis.__ihelperIdPool;
}

export async function ensureIhelperIdSchema() {
  if (!globalThis.__ihelperIdSchemaReady) {
    globalThis.__ihelperIdSchemaReady = getPool()
      .query(SCHEMA_SQL)
      .then(() => undefined);
  }

  return globalThis.__ihelperIdSchemaReady;
}
