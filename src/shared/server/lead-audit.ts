import "server-only";
import { randomUUID } from "crypto";
import logger from "@/lib/logger";

type LeadSource = "contact_lead";

type DeliveryAuditResult = {
  ok: boolean;
  reason?: string;
  skipped?: boolean;
};

type PyrusAuditResult = {
  ok: boolean;
  reason?: string;
  skipped?: boolean;
  taskId?: number;
};

function readHeader(
  request: Request,
  name: string
) {
  return request.headers.get(name)?.trim() || "";
}

function getClientIp(
  request: Request
) {
  const forwardedFor = readHeader(
    request,
    "x-forwarded-for"
  );
  if (forwardedFor) {
    return forwardedFor
      .split(",")[0]
      .trim();
  }

  return (
    readHeader(request, "x-real-ip") ||
    readHeader(request, "cf-connecting-ip") ||
    ""
  );
}

function getRequestMeta(
  request: Request
) {
  const url = new URL(request.url);

  return {
    method: request.method,
    path: url.pathname,
    clientIp: getClientIp(request),
    userAgent: readHeader(
      request,
      "user-agent"
    ),
    referer: readHeader(request, "referer"),
    host: readHeader(request, "host")
  };
}

export function createLeadSubmissionId() {
  return randomUUID();
}

export function logLeadAudit(
  source: LeadSource,
  request: Request,
  submissionId: string,
  payload: Record<string, unknown>,
  materialEmail?: DeliveryAuditResult,
  pyrus?: PyrusAuditResult
) {
  logger.info(
    {
      event: "lead_audit",
      source,
      submissionId,
      request: getRequestMeta(request),
      payload,
      materialEmail,
      pyrus
    },
    "[lead] audit"
  );
}
