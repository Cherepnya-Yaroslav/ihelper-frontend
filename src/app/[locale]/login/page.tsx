import { withSiteTypography } from "@/shared/lib/typography";
import {
  authReturnTo,
  withAuthReturnTo
} from "@/shared/lib/auth-navigation";
import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { REFERRAL_COOKIE_NAME } from "@/server/ihelper-id/config";
import { getCurrentAccount } from "@/server/ihelper-id/session";
import { AuthForm } from "./auth-form";
import styles from "@/shared/ui/account-shell/auth-form.module.css";

export const runtime = "nodejs";
type SearchParams = Promise<
  Record<
    string,
    string | string[] | undefined
  >
>;
function pick(
  value: string | string[] | undefined
) {
  return Array.isArray(value)
    ? value[0]
    : value;
}

function getNoticeText(
  notice?: string
) {
  if (
    notice === "verification-pending"
  ) {
    return "Аккаунт создан, но письмо подтверждения пока не отправлено. Запросите его повторно.";
  }
  if (notice === "verify-email") {
    return "Регистрация создана. Проверьте почту и подтвердите email, чтобы войти в Айхелпер ID.";
  }
  if (notice === "password-reset") {
    return "Пароль изменен. Войдите с новым паролем.";
  }
  if (notice === "reset-sent") {
    return "Если email зарегистрирован и подтвержден, ссылка для восстановления отправлена.";
  }
  if (notice === "verification-sent") {
    return "Если email зарегистрирован, письмо для подтверждения отправлено повторно.";
  }
  if (notice === "already-verified") {
    return "Адрес электронной почты уже подтвержден. Можно войти в Айхелпер ID.";
  }

  return "";
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const returnTo = authReturnTo(
    pick(params.return_to)
  );
  const account =
    await getCurrentAccount();
  if (account)
    redirect(returnTo || "/cabinet");
  const mode =
    pick(params.mode) === "register"
      ? "register"
      : "login";
  const loginTitle = returnTo ? "Вход в Айхелпер ID" : "Верификация клиента";
  const error = pick(params.error);
  const notice = getNoticeText(
    pick(params.notice)
  );
  const cookieStore = await cookies();
  const ref =
    pick(params.ref) ||
    cookieStore.get(
      REFERRAL_COOKIE_NAME
    )?.value ||
    "";
  const email =
    pick(params.email) || "";
  const loginParams =
    new URLSearchParams();
  if (returnTo)
    loginParams.set(
      "return_to",
      returnTo
    );
  const registerParams =
    new URLSearchParams(loginParams);
  registerParams.set(
    "mode",
    "register"
  );
  if (ref)
    registerParams.set("ref", ref);
  const loginHref = `/login${loginParams.size ? `?${loginParams}` : ""}`;
  const registerHref = `/login?${registerParams}`;
  const yandexHref = `/auth/yandex/authorize${loginParams.size ? `?${loginParams}` : ""}`;
  const isYandexLoginEnabled =
    process.env
      .IHELPER_ID_YANDEX_LOGIN_ENABLED ===
    "true";
  return withSiteTypography(
    <AccountShell centered>
      <section
        className={styles.panel}
        aria-labelledby="auth-title"
      >
        <div className={styles.heading}>
          <p>Айхелпер ID</p>
          <h1 id="auth-title">
            {mode === "login" ? loginTitle : "Создать аккаунт"}
          </h1>
        </div>
        <nav
          className={styles.tabs}
          aria-label="Вход и регистрация"
        >
          <Link
            href={loginHref}
            aria-current={
              mode === "login"
                ? "page"
                : undefined
            }
          >
            Вход
          </Link>
          <Link
            href={registerHref}
            aria-current={
              mode === "register"
                ? "page"
                : undefined
            }
          >
            Регистрация
          </Link>
        </nav>
        {notice && (
          <div
            role="status"
            className={`${styles.feedback} ${styles.notice}`}
          >
            {notice}
            {pick(params.notice) ===
              "verification-pending" && (
              <Link
                href={withAuthReturnTo(
                  `/resend-verification?email=${encodeURIComponent(email)}`,
                  returnTo
                )}
              >
                Отправить письмо
                повторно
              </Link>
            )}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className={styles.feedback}
          >
            <span>{error}</span>
            {email && (
              <Link
                href={withAuthReturnTo(
                  `/resend-verification?email=${encodeURIComponent(email)}`,
                  returnTo
                )}
              >
                Отправить письмо
                повторно
              </Link>
            )}
          </div>
        )}
        {mode === "login" &&
          isYandexLoginEnabled && (
            <>
              <Link
                href={yandexHref}
                prefetch={false}
                className={`${styles.button} ${styles.yandex}`}
              >
                <span aria-hidden="true">
                  Я
                </span>
                Войти с Яндекс ID
              </Link>
              <div
                className={
                  styles.divider
                }
              >
                или
              </div>
            </>
          )}
        <AuthForm
          key={mode}
          mode={mode}
          email={email}
          returnTo={returnTo}
          referralCode={ref}
        />
      </section>
    </AccountShell>
  );
}
