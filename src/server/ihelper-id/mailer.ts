import "server-only";
import { createTransport } from "nodemailer";
import {
  getIhelperIdPublicUrl,
  IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS,
  IHELPER_ID_PASSWORD_RESET_TTL_HOURS
} from "./config";
import { IhelperAccount } from "./accounts";

type DeliveryResult =
  | { ok: true }
  | {
      ok: false;
      reason: string;
      skipped?: boolean;
    };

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

function getGreeting(account: IhelperAccount) {
  return account.name.trim()
    ? `Здравствуйте, ${account.name.trim()}!`
    : "Здравствуйте!";
}

function buildMessage({
  account,
  title,
  actionText,
  actionUrl,
  description,
  expiresText
}: {
  account: IhelperAccount;
  title: string;
  actionText: string;
  actionUrl: string;
  description: string;
  expiresText: string;
}) {
  const greeting = getGreeting(account);
  const text = [
    greeting,
    "",
    description,
    "",
    actionUrl,
    "",
    expiresText,
    "",
    "Если вы не запрашивали это письмо, просто проигнорируйте его.",
    "",
    "С уважением,",
    "Команда iHelper"
  ].join("\n");

  const safeGreeting = escapeHtml(greeting);
  const safeTitle = escapeHtml(title);
  const safeActionText = escapeHtml(actionText);
  const safeDescription = escapeHtml(description);
  const safeExpiresText = escapeHtml(expiresText);
  const safeUrl = escapeHtml(actionUrl);

  const html = `
    <div style="font-family:Arial,sans-serif;color:#111827;line-height:1.55">
      <p>${safeGreeting}</p>
      <p>${safeDescription}</p>
      <p>
        <a href="${safeUrl}" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#2b6fff;color:#ffffff;text-decoration:none;font-weight:700">
          ${safeActionText}
        </a>
      </p>
      <p style="color:#4b5563;font-size:14px">
        ${safeExpiresText}<br />
        Если кнопка не работает, скопируйте ссылку в браузер:<br />
        <a href="${safeUrl}" style="color:#2b6fff">${safeUrl}</a>
      </p>
      <p style="color:#4b5563;font-size:14px">
        Если вы не запрашивали это письмо, просто проигнорируйте его.
      </p>
      <p>С уважением,<br />Команда iHelper</p>
      <p style="display:none">${safeTitle}</p>
    </div>
  `;

  return { text, html };
}

async function sendIhelperIdEmail({
  to,
  subject,
  text,
  html
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<DeliveryResult> {
  const config = getTransportConfig();
  const sensitiveValues = [
    config.password,
    config.user
  ];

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

  try {
    await transporter.sendMail({
      from: config.from,
      to,
      subject,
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

export async function sendVerificationEmail(
  account: IhelperAccount,
  token: string
) {
  const actionUrl = `${getIhelperIdPublicUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const subject = "Подтвердите email для Айхелпер ID";
  const { text, html } = buildMessage({
    account,
    title: subject,
    actionText: "Подтвердить email",
    actionUrl,
    description:
      "Для завершения регистрации в Айхелпер ID подтвердите ваш email.",
    expiresText: `Ссылка действительна в течение ${IHELPER_ID_EMAIL_VERIFICATION_TTL_HOURS} часов.`
  });

  return sendIhelperIdEmail({
    to: account.email,
    subject,
    text,
    html
  });
}

export async function sendPasswordResetEmail(
  account: IhelperAccount,
  token: string
) {
  const actionUrl = `${getIhelperIdPublicUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const subject = "Восстановление пароля Айхелпер ID";
  const { text, html } = buildMessage({
    account,
    title: subject,
    actionText: "Установить новый пароль",
    actionUrl,
    description:
      "Вы запросили восстановление пароля для Айхелпер ID.",
    expiresText: `Ссылка действительна в течение ${IHELPER_ID_PASSWORD_RESET_TTL_HOURS} часа.`
  });

  return sendIhelperIdEmail({
    to: account.email,
    subject,
    text,
    html
  });
}
