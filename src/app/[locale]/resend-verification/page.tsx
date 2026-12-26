import {
  authReturnTo,
  withAuthReturnTo
} from "@/shared/lib/auth-navigation";
import { withSiteTypography } from "@/shared/lib/typography";
import styles from "@/shared/ui/account-shell/auth-form.module.css";
import Link from "next/link";
import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import { resendVerificationAction } from "./actions";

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

export default async function ResendVerificationPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const email =
    pick(params.email) || "";
  const returnTo = authReturnTo(
    pick(params.return_to)
  );
  const error = pick(params.error);

  return withSiteTypography(
    <AccountShell centered>
      <section className={styles.panel}>
        <div className={styles.heading}>
          <p>
            Айхелпер ID
          </p>
          <h1>
            Подтверждение email
          </h1>
          <p className={styles.intro}>
            Укажите email, и мы повторно
            отправим ссылку
            подтверждения, если аккаунт
            еще не активирован.
          </p>
        </div>

        <form
          action={
            resendVerificationAction
          }
          className={styles.form}
        >
          <input
            type="hidden"
            name="return_to"
            value={returnTo}
          />
          {error && (
            <div className={styles.feedback} role="alert">
              {error}
            </div>
          )}
          <label className={styles.field}>
            Электронная почта
            <input
              name="email"
              type="email"
              required
              defaultValue={email}
              autoComplete="email"
            />
          </label>
          <button className={styles.button}>
            Отправить письмо
          </button>
          <Link
            href={withAuthReturnTo(
              "/login",
              returnTo
            )}
            className={styles.back}
          >
            Вернуться ко входу
          </Link>
        </form>
      </section>
    </AccountShell>
  );
}
