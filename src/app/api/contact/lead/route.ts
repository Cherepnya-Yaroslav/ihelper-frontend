import { isSiteDemo } from "@/shared/config/demo";
import "server-only";
import { serviceNames } from "@/shared/lib/service-names";
import { NextResponse } from "next/server";
import { z } from "zod";
import logger from "@/lib/logger";
import { sendAiMaterialEmail } from "@/shared/server/material-mailer";
import { createPyrusQuoteLead } from "@/shared/server/pyrus-quote-lead";
import {
  createLeadSubmissionId,
  logLeadAudit
} from "@/shared/server/lead-audit";
import {
  isValidRussianPhone,
  normalizeRussianPhone,
  PHONE_FORMAT_ERROR
} from "@/shared/lib/phone";

const MAX_BODY_BYTES = 16 * 1024;

const leadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .optional(),
    phone: z
      .string()
      .trim()
      .min(1, "phone is required")
      .max(12)
      .refine(isValidRussianPhone, {
        message: PHONE_FORMAT_ERROR
      })
      .transform(normalizeRussianPhone),
    email: z
      .string()
      .trim()
      .email()
      .max(320)
      .optional(),
    message: z
      .string()
      .trim()
      .max(2000)
      .optional(),
    shopType: z
      .enum(["new", "existing"])
      .optional(),
    material: z
      .enum(["ai_marketplaces"])
      .optional(),
    requestType: z
      .enum(["quote", "service"])
      .optional(),
    serviceName: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .optional(),
    tariffId: z
      .enum([
        "marketplaces",
        "performance",
        "smm"
      ])
      .optional(),
    utm_source: z
      .string()
      .trim()
      .max(128)
      .optional(),
    utm_medium: z
      .string()
      .trim()
      .max(128)
      .optional(),
    utm_campaign: z
      .string()
      .trim()
      .max(128)
      .optional(),
    consent: z
      .enum(["accepted", "rejected"])
      .nullable()
      .optional()
  })
  .refine(
    (data) =>
      !data.material || data.email,
    {
      message:
        "email is required for material delivery"
    }
  )
  .refine(
    (data) =>
      data.requestType !== "quote" ||
      data.email,
    {
      message:
        "email is required for quote request"
    }
  )
  .refine(
    (data) =>
      data.requestType !== "service" ||
      data.serviceName,
    {
      message:
        "service name is required for service request"
    }
  );

const AI_MATERIAL_PATH =
  "/materials/ai-marketplaces.pdf";

function buildMaterialUrl(
  request: Request
) {
  const configuredSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const baseUrl =
    configuredSiteUrl ||
    new URL(request.url).origin;

  return new URL(
    AI_MATERIAL_PATH,
    baseUrl
  ).toString();
}

export async function POST(
  request: Request
) {
  if (isSiteDemo) {
    return NextResponse.json({ ok: false, error: "В демоверсии отправка заявок отключена." }, { status: 503 });
  }
  try {
    const contentLength = Number(
      request.headers.get(
        "content-length"
      ) ?? 0
    );
    if (
      contentLength > MAX_BODY_BYTES
    ) {
      return NextResponse.json(
        { error: "Payload too large" },
        { status: 413 }
      );
    }

    const data = leadSchema.parse(
      (await request.json()) as Record<
        string,
        unknown
      >
    );
    const submissionId =
      createLeadSubmissionId();

    if (data.consent !== "accepted") {
      return NextResponse.json(
        {
          error: "Consent is required"
        },
        { status: 400 }
      );
    }

    const pyrusResult =
      await createPyrusQuoteLead({
        kind: data.material
          ? "material"
          : (data.requestType ??
            "contact"),
        name: data.name,
        phone: data.phone,
        email: data.email ?? "",
        message: data.message,
        serviceName: data.tariffId
          ? serviceNames[data.tariffId]
          : data.serviceName,
        tariffName: data.tariffId
          ? serviceNames[data.tariffId]
          : undefined,
        shopType: data.shopType
      });
    const materialEmailResult =
      data.material
        ? await sendAiMaterialEmail({
            to: data.email ?? "",
            name: data.name
          }).catch((error) => {
            logger.error(
              error,
              "[contact] material email failed"
            );
            return {
              ok: false,
              reason:
                (error as Error)
                  .message ??
                "Unknown email delivery error"
            };
          })
        : undefined;

    logLeadAudit(
      "contact_lead",
      request,
      submissionId,
      data,
      materialEmailResult,
      pyrusResult
    );

    const materialUrl = data.material
      ? buildMaterialUrl(request)
      : undefined;
    const ok = pyrusResult.ok;

    return NextResponse.json(
      {
        ok,
        submissionId,
        materialEmail:
          materialEmailResult,
        pyrus: pyrusResult,
        materialUrl
      },
      { status: ok ? 200 : 502 }
    );
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error:
            error.issues[0]?.message ||
            "Invalid payload"
        },
        { status: 400 }
      );
    }
    logger.error(
      error,
      "[contact] unexpected"
    );
    return NextResponse.json(
      { error: "Unexpected error" },
      { status: 500 }
    );
  }
}
