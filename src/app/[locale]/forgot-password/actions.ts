"use server";

import { withAuthReturnTo } from "@/shared/lib/auth-navigation";
import { redirect } from "next/navigation";
import {
  createPasswordResetTokenForEmail,
  EmailNotVerifiedError
} from "@/server/ihelper-id/accounts";
import { sendPasswordResetEmail } from "@/server/ihelper-id/mailer";

function getString(
  formData: FormData,
  key: string
) {
  const value = formData.get(key);
  return typeof value === "string"
    ? value
    : "";
}

export async function forgotPasswordAction(
  formData: FormData
) {
  const email = getString(
    formData,
    "email"
  );
  const returnTo = getString(
    formData,
    "return_to"
  );

  try {
    const reset =
      await createPasswordResetTokenForEmail(
        email
      );
    if (reset) {
      await sendPasswordResetEmail(
        reset.account,
        reset.token
      );
    }
  } catch (error) {
    if (
      error instanceof
      EmailNotVerifiedError
    ) {
      redirect(
        withAuthReturnTo(
          `/forgot-password?email=${encodeURIComponent(email)}&error=${encodeURIComponent(error.message)}`,
          returnTo
        )
      );
    }
    redirect(
      withAuthReturnTo(
        `/forgot-password?email=${encodeURIComponent(email)}&error=${encodeURIComponent("Не удалось отправить письмо. Попробуйте позже.")}`,
        returnTo
      )
    );
  }

  redirect(
    withAuthReturnTo(
      "/login?mode=login&notice=reset-sent",
      returnTo
    )
  );
}
