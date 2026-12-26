import { withSiteTypography } from "@/shared/lib/typography";
import styles from "@/shared/ui/account-shell/auth-form.module.css";
import Link from "next/link";
import { AccountShell } from "@/shared/ui/account-shell/account-shell";
import { resetPasswordAction } from "./actions";

export const runtime = "nodejs";

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = pick(params.token) || "";
  const error = pick(params.error);

  return withSiteTypography(
    <AccountShell centered>
      <section className={styles.panel}>
        <div className={styles.heading}>
          <p>
            Айхелпер ID
          </p>
          <h1>
            Новый пароль
          </h1>
          <p className={styles.intro}>
            Ссылка одноразовая. После смены пароля все активные сессии Айхелпер ID
            будут завершены.
          </p>
        </div>

        <form
          action={resetPasswordAction}
          className={styles.form}
        >
          {error && (
            <div className={styles.feedback} role="alert">
              {error}
            </div>
          )}
          {!token && (
            <div className={styles.feedback} role="alert">
              Ссылка восстановления некорректна.
            </div>
          )}
          <input type="hidden" name="token" value={token} />
          <label className={styles.field}>
            Новый пароль
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              disabled={!token}
            />
          </label>
          <label className={styles.field}>
            Повторите пароль
            <input
              name="passwordRepeat"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              disabled={!token}
            />
          </label>
          <button
            disabled={!token}
            className={styles.button}
          >
            Изменить пароль
          </button>
          <Link
            href="/login"
            className={styles.back}
          >
            Вернуться ко входу
          </Link>
        </form>
      </section>
    </AccountShell>
  );
}
