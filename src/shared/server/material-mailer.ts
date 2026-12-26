import "server-only";
import { createTransport } from "nodemailer";

type DeliveryResult =
  | { ok: true }
  | {
      ok: false;
      reason: string;
      skipped?: boolean;
    };

type AiMaterialEmailInput = {
  to: string;
  name?: string;
};

const AI_MATERIAL_TITLE =
  "ИИ на маркетплейсах: инструменты, которые реально работают";
const AI_MATERIAL_PATH = "/materials/ai-marketplaces.pdf";

function readEnv(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) {
      return value;
    }
  }

  return "";
}

function readBooleanEnv(key: string, fallback = false) {
  const value = process.env[key]?.trim().toLowerCase();
  if (!value) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(value);
}

function readPort() {
  const value = Number(process.env.EMAIL_PORT ?? 465);
  return Number.isFinite(value) && value > 0 ? value : 465;
}

function sanitizeText(value: string, sensitiveValues: string[]) {
  return sensitiveValues.reduce((current, sensitiveValue) => {
    if (!sensitiveValue) {
      return current;
    }

    return current.split(sensitiveValue).join("[redacted]");
  }, value);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizeUrl(url: string) {
  try {
    return new URL(url).toString();
  } catch {
    return "";
  }
}

function getPublicMaterialUrl() {
  const siteUrl = normalizeUrl(
    readEnv("NEXT_PUBLIC_SITE_URL")
  );
  if (!siteUrl) {
    return "";
  }

  return new URL(AI_MATERIAL_PATH, siteUrl).toString();
}

function getTransportConfig() {
  const host = readEnv("EMAIL_HOST") || "smtp.yandex.ru";
  const port = readPort();
  const user = readEnv("EMAIL_HOST_USER");
  const password = readEnv("EMAIL_HOST_PASSWORD");
  const from =
    readEnv("EMAIL_FROM") ||
    "iHelper <ihelper_smtp@ihelper-team.com>";
  const secure = readBooleanEnv(
    "EMAIL_USE_SSL",
    port === 465
  );

  return {
    host,
    port,
    secure,
    user,
    password,
    from
  };
}

function buildAiMaterialEmail({
  name,
  materialUrl
}: {
  name?: string;
  materialUrl: string;
}) {
  const greeting = name?.trim()
    ? `Здравствуйте, ${name.trim()}!`
    : "Здравствуйте!";
  const text = [
    greeting,
    "",
    `Вы запросили материал «${AI_MATERIAL_TITLE}».`,
    "Откройте его по ссылке:",
    materialUrl,
    "",
    "Если ссылка не открывается, скопируйте ее в адресную строку браузера.",
    "",
    "С уважением,",
    "Команда iHelper"
  ].join("\n");

  const safeGreeting = escapeHtml(greeting);
  const safeTitle = escapeHtml(AI_MATERIAL_TITLE);
  const safeUrl = escapeHtml(materialUrl);

  const html = `
    <div style="font-family:Arial,sans-serif;color:#111827;line-height:1.55">
      <p>${safeGreeting}</p>
      <p>Вы запросили материал «${safeTitle}».</p>
      <p>
        <a href="${safeUrl}" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#2b6fff;color:#ffffff;text-decoration:none;font-weight:700">
          Открыть материал
        </a>
      </p>
      <p style="color:#4b5563;font-size:14px">
        Если кнопка не работает, скопируйте ссылку в браузер:<br />
        <a href="${safeUrl}" style="color:#2b6fff">${safeUrl}</a>
      </p>
      <p>С уважением,<br />Команда iHelper</p>
    </div>
  `;

  return { text, html };
}

export async function sendAiMaterialEmail({
  to,
  name
}: AiMaterialEmailInput): Promise<DeliveryResult> {
  const publicMaterialUrl = getPublicMaterialUrl();
  const config = getTransportConfig();
  const sensitiveValues = [
    config.password,
    config.user
  ];

  if (!publicMaterialUrl) {
    return {
      ok: false,
      skipped: true,
      reason: "Public site URL is not configured"
    };
  }

  if (!config.user || !config.password) {
    return {
      ok: false,
      skipped: true,
      reason: "Email SMTP credentials are not configured"
    };
  }

  const transporter = createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: config.user,
      pass: config.password
    }
  });
  const { text, html } = buildAiMaterialEmail({
    name,
    materialUrl: publicMaterialUrl
  });

  try {
    await transporter.sendMail({
      from: config.from,
      to,
      subject: AI_MATERIAL_TITLE,
      text,
      html
    });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: sanitizeText(
        `Email delivery failed: ${(error as Error).message}`,
        sensitiveValues
      )
    };
  }
}
