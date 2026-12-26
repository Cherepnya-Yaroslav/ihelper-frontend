import crypto from "node:crypto";
import { PoolClient } from "pg";
import { ensureIhelperIdSchema, getPool } from "./db";

export type CompanyServiceCode = "learn" | "mp";

export type CompanySnapshotMembership = {
  serviceMembershipId: string;
  serviceAccountId: string;
  ihelperAccountId?: string;
  role: "owner" | "admin" | "employee" | "billing_contact";
  active?: boolean;
  updatedAt?: string;
};

export type CompanySnapshot = {
  serviceCompanyId: string;
  name: string;
  legalName?: string;
  inn?: string;
  ogrn?: string;
  kpp?: string;
  legalAddress?: string;
  actualAddress?: string;
  companyEmail?: string;
  companyPhone?: string;
  contactPerson?: string;
  updatedAt?: string;
  memberships: CompanySnapshotMembership[];
};

export type CompanySnapshotPayload = { companies: CompanySnapshot[] };

type Queryable = Pick<PoolClient, "query">;

function clean(value: unknown, maxLength = 1000) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanDate(value: unknown) {
  const parsed = new Date(clean(value, 100));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function normalizeDigits(value: unknown, maxLength: number) {
  return clean(value, maxLength).replace(/\D/g, "");
}

function identityKey(input: CompanySnapshot) {
  const inn = normalizeDigits(input.inn, 12);
  const kpp = normalizeDigits(input.kpp, 9);
  const ogrn = normalizeDigits(input.ogrn, 15);
  if (!inn) {
    return null;
  }

  return `inn:${inn}|${kpp ? `kpp:${kpp}` : `ogrn:${ogrn}`}`;
}

function normalizeCompany(input: CompanySnapshot): CompanySnapshot | null {
  const serviceCompanyId = clean(input.serviceCompanyId, 200);
  const name = clean(input.name, 255);
  if (!serviceCompanyId || !name || !Array.isArray(input.memberships)) {
    return null;
  }

  return {
    serviceCompanyId,
    name,
    legalName: clean(input.legalName, 255),
    inn: normalizeDigits(input.inn, 12),
    ogrn: normalizeDigits(input.ogrn, 15),
    kpp: normalizeDigits(input.kpp, 9),
    legalAddress: clean(input.legalAddress, 2000),
    actualAddress: clean(input.actualAddress, 2000),
    companyEmail: clean(input.companyEmail, 255),
    companyPhone: clean(input.companyPhone, 32),
    contactPerson: clean(input.contactPerson, 255),
    updatedAt: clean(input.updatedAt, 100),
    memberships: input.memberships
  };
}

async function resolveAccountId(
  client: Queryable,
  serviceCode: CompanyServiceCode,
  membership: CompanySnapshotMembership
) {
  const directId = clean(membership.ihelperAccountId, 36);
  if (directId) {
    const direct = await client.query(
      "SELECT id FROM ihelper_accounts WHERE id = $1",
      [directId]
    );
    if (direct.rows[0]) {
      const serviceAccountId = clean(membership.serviceAccountId, 200);
      if (serviceAccountId) {
        await client.query(
          `
          INSERT INTO ihelper_service_links (id, account_id, service_code, service_user_id)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (service_code, service_user_id)
          WHERE service_user_id IS NOT NULL AND service_user_id <> ''
          DO NOTHING
          `,
          [crypto.randomUUID(), directId, serviceCode, serviceAccountId]
        );
      }
      return directId;
    }
  }

  const serviceAccountId = clean(membership.serviceAccountId, 200);
  if (!serviceAccountId) {
    return null;
  }
  const linked = await client.query(
    `
    SELECT account_id
    FROM ihelper_service_links
    WHERE service_code = $1 AND service_user_id = $2
    `,
    [serviceCode, serviceAccountId]
  );
  return linked.rows[0] ? String(linked.rows[0].account_id) : null;
}

async function upsertCompany(
  client: Queryable,
  serviceCode: CompanyServiceCode,
  input: CompanySnapshot
) {
  const existingLink = await client.query(
    `
    SELECT company_id
    FROM ihelper_company_service_links
    WHERE service_code = $1 AND service_company_id = $2
    `,
    [serviceCode, input.serviceCompanyId]
  );
  const key = identityKey(input);
  const companyId = existingLink.rows[0]?.company_id
    ? String(existingLink.rows[0].company_id)
    : crypto.randomUUID();

  const result = await client.query(
    `
    INSERT INTO ihelper_companies (
      id, identity_key, name, legal_name, inn, ogrn, kpp,
      legal_address, actual_address, company_email, company_phone, contact_person
    )
    VALUES ($1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''), NULLIF($7, ''),
      NULLIF($8, ''), NULLIF($9, ''), NULLIF($10, ''), NULLIF($11, ''), NULLIF($12, ''))
    ON CONFLICT (identity_key)
    DO UPDATE SET
      name = EXCLUDED.name,
      legal_name = COALESCE(EXCLUDED.legal_name, ihelper_companies.legal_name),
      inn = COALESCE(EXCLUDED.inn, ihelper_companies.inn),
      ogrn = COALESCE(EXCLUDED.ogrn, ihelper_companies.ogrn),
      kpp = COALESCE(EXCLUDED.kpp, ihelper_companies.kpp),
      legal_address = COALESCE(EXCLUDED.legal_address, ihelper_companies.legal_address),
      actual_address = COALESCE(EXCLUDED.actual_address, ihelper_companies.actual_address),
      company_email = COALESCE(EXCLUDED.company_email, ihelper_companies.company_email),
      company_phone = COALESCE(EXCLUDED.company_phone, ihelper_companies.company_phone),
      contact_person = COALESCE(EXCLUDED.contact_person, ihelper_companies.contact_person),
      updated_at = now()
    RETURNING id
    `,
    [
      companyId,
      key,
      input.name,
      input.legalName,
      input.inn,
      input.ogrn,
      input.kpp,
      input.legalAddress,
      input.actualAddress,
      input.companyEmail,
      input.companyPhone,
      input.contactPerson
    ]
  );
  const resolvedCompanyId = String(result.rows[0].id);
  await client.query(
    `
    INSERT INTO ihelper_company_service_links (
      id, company_id, service_code, service_company_id, source_updated_at
    )
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (service_code, service_company_id)
    DO UPDATE SET
      company_id = EXCLUDED.company_id,
      source_updated_at = EXCLUDED.source_updated_at
    `,
    [
      crypto.randomUUID(),
      resolvedCompanyId,
      serviceCode,
      input.serviceCompanyId,
      cleanDate(input.updatedAt)
    ]
  );
  return resolvedCompanyId;
}

export async function importCompanySnapshot(
  serviceCode: CompanyServiceCode,
  payload: CompanySnapshotPayload
) {
  await ensureIhelperIdSchema();
  const companies = Array.isArray(payload?.companies) ? payload.companies : [];
  const client = await getPool().connect();
  const summary = { companies: 0, memberships: 0, skippedMemberships: 0, invalidCompanies: 0 };

  try {
    await client.query("BEGIN");
    for (const rawCompany of companies) {
      const company = normalizeCompany(rawCompany);
      if (!company) {
        summary.invalidCompanies += 1;
        continue;
      }
      const resolvedMemberships: Array<{
        accountId: string;
        membership: CompanySnapshotMembership;
        membershipId: string;
      }> = [];
      for (const membership of company.memberships) {
        const membershipId = clean(membership.serviceMembershipId, 200);
        const role = membership.role;
        if (!membershipId || !["owner", "admin", "employee", "billing_contact"].includes(role)) {
          summary.skippedMemberships += 1;
          continue;
        }
        const accountId = await resolveAccountId(client, serviceCode, membership);
        if (!accountId) {
          summary.skippedMemberships += 1;
          continue;
        }
        resolvedMemberships.push({ accountId, membership, membershipId });
      }
      if (!resolvedMemberships.length) {
        continue;
      }
      const companyId = await upsertCompany(client, serviceCode, company);
      summary.companies += 1;

      for (const { accountId, membership, membershipId } of resolvedMemberships) {
        await client.query(
          `
          INSERT INTO ihelper_account_company_memberships (
            id, account_id, company_id, service_code, service_membership_id,
            role, active, source_updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (service_code, service_membership_id)
          DO UPDATE SET
            account_id = EXCLUDED.account_id,
            company_id = EXCLUDED.company_id,
            role = EXCLUDED.role,
            active = EXCLUDED.active,
            source_updated_at = EXCLUDED.source_updated_at,
            updated_at = now()
          `,
          [
            crypto.randomUUID(),
            accountId,
            companyId,
            serviceCode,
            membershipId,
            membership.role,
            membership.active !== false,
            cleanDate(membership.updatedAt) || cleanDate(company.updatedAt)
          ]
        );
        summary.memberships += 1;
      }
    }
    await client.query("COMMIT");
    return summary;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
