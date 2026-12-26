"use server";

import { withAuthReturnTo } from "@/shared/lib/auth-navigation";
import { redirect } from "next/navigation";
import {
  createEmailVerificationToken,
  getAccountByEmail
} from "@/server/ihelper-id/accounts";
import { sendVerificationEmail } from "@/server/ihelper-id/mailer";

function getString(
  formData: FormData,
  key: string
) {
  const value = formData.get(key);
  return typeof value === "string"
    ? value
    : "";
}

export async function resendVerificationAction(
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
  let successUrl =
    "/login?mode=login&notice=verification-sent";

  try {
    const account =
      await getAccountByEmail(email);
    if (account?.emailVerified) {
      successUrl =
        "/login?mode=login&notice=already-verified";
    } else if (account) {
      const token =
        await createEmailVerificationToken(
          account.id
        );
      await sendVerificationEmail(
        account,
        token
      );
    }
  } catch (_error) {
    redirect(
      withAuthReturnTo(
        `/resend-verification?email=${encodeURIComponent(email)}&error=${encodeURIComponent("Не удалось отправить письмо. Попробуйте позже.")}`,
        returnTo
      )
    );
  }

  redirect(
    withAuthReturnTo(
      successUrl,
      returnTo
    )
  );
}
