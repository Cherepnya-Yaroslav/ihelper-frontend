"use server";

import { redirect } from "next/navigation";
import {
  InvalidTokenError,
  PasswordReuseError,
  resetPasswordWithToken,
  TokenExpiredError
} from "@/server/ihelper-id/accounts";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function resetUrl(token: string, message: string) {
  const params = new URLSearchParams({
    token,
    error: message
  });
  return `/reset-password?${params.toString()}`;
}

export async function resetPasswordAction(formData: FormData) {
  const token = getString(formData, "token");
  const password = getString(formData, "password");
  const passwordRepeat = getString(formData, "passwordRepeat");

  if (password !== passwordRepeat) {
    redirect(resetUrl(token, "Пароли не совпадают"));
  }

  try {
    await resetPasswordWithToken(token, password);
  } catch (error) {
    if (
      error instanceof InvalidTokenError ||
      error instanceof TokenExpiredError ||
      error instanceof PasswordReuseError ||
      error instanceof Error
    ) {
      redirect(resetUrl(token, error.message));
    }
    redirect(
      resetUrl(
        token,
        "Не удалось изменить пароль. Попробуйте позже."
      )
    );
  }

  redirect("/login?mode=login&notice=password-reset");
}
