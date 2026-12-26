"use client";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState
} from "react";
import { withAuthReturnTo } from "@/shared/lib/auth-navigation";
import type { AuthFormState } from "@/shared/lib/auth-form-state";
import {
  loginAction,
  registerAction
} from "./actions";
import styles from "@/shared/ui/account-shell/auth-form.module.css";

export function AuthForm({
  mode,
  email = "",
  returnTo,
  referralCode
}: {
  mode: "login" | "register";
  email?: string;
  returnTo: string;
  referralCode: string;
}) {
  const registering =
    mode === "register";
  const [state, action, pending] =
    useActionState<
      AuthFormState,
      FormData
    >(
      registering
        ? registerAction
        : loginAction,
      {}
    );
  // Controlled fields survive an expected validation failure; no password is returned by the server or persisted.
  const [values, setValues] = useState({
    email,
    name: "",
    phone: "",
    password: "",
    passwordRepeat: ""
  });
  const errorRef =
    useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.message)
      errorRef.current?.focus();
  }, [state]);
  const field = (
    name: keyof typeof values
  ) => ({
    value: values[name],
    onChange: (
      event: React.ChangeEvent<HTMLInputElement>
    ) =>
      setValues((current) => ({
        ...current,
        [name]: event.target.value
      }))
  });
  return (
    <form
      action={action}
      className={styles.form}
      aria-busy={pending}
      onSubmit={(event) => {
        if (pending)
          event.preventDefault();
      }}
    >
      <input
        type="hidden"
        name="return_to"
        value={returnTo}
      />
      {registering && (
        <input
          type="hidden"
          name="ref"
          value={referralCode}
        />
      )}
      {state.message && (
        <div
          id="auth-error"
          role="alert"
          tabIndex={-1}
          ref={errorRef}
          className={styles.feedback}
        >
          <span>{state.message}</span>
          {state.verificationEmail && (
            <Link
              href={withAuthReturnTo(
                `/resend-verification?email=${encodeURIComponent(state.verificationEmail)}`,
                returnTo
              )}
            >
              Отправить письмо повторно
            </Link>
          )}
        </div>
      )}
      {registering && (
        <label
          className={styles.field}
          htmlFor="auth-name"
        >
          Имя
          <input
            id="auth-name"
            name="name"
            type="text"
            autoComplete="given-name"
            maxLength={200}
            {...field("name")}
          />
        </label>
      )}
      <label
        className={styles.field}
        htmlFor="auth-email"
      >
        Электронная почта
        <input
          id="auth-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          maxLength={320}
          {...field("email")}
        />
      </label>
      {registering && (
        <label
          className={styles.field}
          htmlFor="auth-phone"
        >
          Телефон
          <input
            id="auth-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={40}
            {...field("phone")}
          />
        </label>
      )}
      <div
        className={
          registering
            ? styles.passwords
            : undefined
        }
      >
        <label
          className={styles.field}
          htmlFor="auth-password"
        >
          Пароль
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            minLength={
              registering
                ? 8
                : undefined
            }
            autoComplete={
              registering
                ? "new-password"
                : "current-password"
            }
            aria-describedby={
              registering
                ? "password-hint"
                : undefined
            }
            {...field("password")}
          />
        </label>
        {registering && (
          <label
            className={styles.field}
            htmlFor="auth-password-repeat"
          >
            Повторите пароль
            <input
              id="auth-password-repeat"
              name="passwordRepeat"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              {...field(
                "passwordRepeat"
              )}
            />
          </label>
        )}
      </div>
      {registering ? (
        <p
          id="password-hint"
          className={styles.hint}
        >
          Не менее 8 символов.
        </p>
      ) : (
        <div className={styles.links}>
          <Link
            href={withAuthReturnTo(
              "/forgot-password",
              returnTo
            )}
          >
            Забыли пароль?
          </Link>
          <Link
            href={withAuthReturnTo(
              `/resend-verification${values.email ? `?email=${encodeURIComponent(values.email)}` : ""}`,
              returnTo
            )}
          >
            Повторить письмо
          </Link>
        </div>
      )}
      <button
        className={styles.button}
        disabled={pending}
      >
        {pending
          ? registering
            ? "Создаём аккаунт…"
            : "Входим…"
          : registering
            ? "Создать Айхелпер ID"
            : "Войти в Айхелпер ID"}
      </button>
    </form>
  );
}
