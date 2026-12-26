"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { AuthFormState } from "@/shared/lib/auth-form-state";
import { authReturnTo } from "@/shared/lib/auth-navigation";
import logger from "@/lib/logger";
import {
  authenticateAccount,
  createAccount,
  createEmailVerificationToken,
  DuplicateEmailError,
  EmailNotVerifiedError,
  InvalidCredentialsError
} from "@/server/ihelper-id/accounts";
import { sendVerificationEmail } from "@/server/ihelper-id/mailer";
import { notifyIhelperIdRegistration } from "@/server/ihelper-id/registration-notifier";
import { createSession } from "@/server/ihelper-id/session";

function getString(
  data: FormData,
  key: string
) {
  const value = data.get(key);
  return typeof value === "string"
    ? value
    : "";
}
function validEmail(email: string) {
  return z
    .string()
    .email()
    .max(320)
    .safeParse(email).success;
}
function noticeUrl(
  notice: string,
  email: string,
  returnTo: string
) {
  const params = new URLSearchParams({
    mode: "login",
    notice,
    email
  });
  if (returnTo)
    params.set("return_to", returnTo);
  return `/login?${params}`;
}

export async function loginAction(
  _state: AuthFormState,
  data: FormData
): Promise<AuthFormState> {
  const email = getString(
    data,
    "email"
  ).trim();
  const password = getString(
    data,
    "password"
  );
  const returnTo = authReturnTo(
    getString(data, "return_to")
  );
  if (!validEmail(email))
    return {
      message:
        "Введите корректный адрес электронной почты."
    };
  if (!password)
    return {
      message: "Введите пароль."
    };
  try {
    const account =
      await authenticateAccount(
        email,
        password
      );
    await createSession(account.id);
  } catch (error) {
    if (
      error instanceof
      InvalidCredentialsError
    )
      return { message: error.message };
    if (
      error instanceof
      EmailNotVerifiedError
    )
      return {
        message: error.message,
        verificationEmail: email
      };
    logger.error(
      "[ihelper-id] login failed"
    );
    return {
      message:
        "Не удалось войти. Попробуйте позже."
    };
  }
  // Next redirect is control flow, not a validation error.
  redirect(returnTo || "/cabinet");
}

export async function registerAction(
  _state: AuthFormState,
  data: FormData
): Promise<AuthFormState> {
  const email = getString(
    data,
    "email"
  ).trim();
  const password = getString(
    data,
    "password"
  );
  const name = getString(
    data,
    "name"
  ).trim();
  const phone = getString(
    data,
    "phone"
  ).trim();
  const returnTo = authReturnTo(
    getString(data, "return_to")
  );
  if (!validEmail(email))
    return {
      message:
        "Введите корректный адрес электронной почты."
    };
  if (password.length < 8)
    return {
      message:
        "Пароль должен быть не короче 8 символов."
    };
  if (
    password !==
    getString(data, "passwordRepeat")
  )
    return {
      message: "Пароли не совпадают."
    };
  if (
    name.length > 200 ||
    phone.length > 40
  )
    return {
      message:
        "Проверьте длину имени и телефона."
    };
  let createdEmail = "";
  let notice = "verify-email";
  try {
    const account = await createAccount(
      {
        email,
        password,
        name,
        phone,
        ref: getString(data, "ref")
      }
    );
    createdEmail = account.email;
    const token =
      await createEmailVerificationToken(
        account.id
      );
    const [delivery] =
      await Promise.allSettled([
        sendVerificationEmail(
          account,
          token
        ),
        notifyIhelperIdRegistration(
          account
        )
      ]);
    if (
      delivery.status !== "fulfilled" ||
      !delivery.value.ok
    ) {
      notice = "verification-pending";
      logger.error(
        "[ihelper-id] verification email delivery failed"
      );
    }
  } catch (error) {
    if (
      error instanceof
      DuplicateEmailError
    )
      return { message: error.message };
    logger.error(
      "[ihelper-id] registration failed"
    );
    if (createdEmail)
      return {
        message:
          "Аккаунт создан, но письмо подтверждения пока не отправлено. Запросите его повторно.",
        verificationEmail: createdEmail
      };
    return {
      message:
        "Не удалось создать аккаунт. Попробуйте позже."
    };
  }
  redirect(
    noticeUrl(
      notice,
      createdEmail,
      returnTo
    )
  );
}
