/** @jest-environment node */
jest.mock("server-only", () => ({}), {
  virtual: true
});
jest.mock("next/navigation", () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  })
}));
jest.mock(
  "@/server/ihelper-id/accounts",
  () => ({
    createPasswordResetTokenForEmail:
      jest.fn(),
    createEmailVerificationToken:
      jest.fn(),
    getAccountByEmail: jest.fn(),
    EmailNotVerifiedError: class EmailNotVerifiedError extends Error {}
  })
);
jest.mock(
  "@/server/ihelper-id/mailer",
  () => ({
    sendPasswordResetEmail: jest.fn(),
    sendVerificationEmail: jest.fn()
  })
);

import { redirect } from "next/navigation";
import { forgotPasswordAction } from "@/app/[locale]/forgot-password/actions";
import { resendVerificationAction } from "@/app/[locale]/resend-verification/actions";
import {
  createPasswordResetTokenForEmail,
  getAccountByEmail,
  EmailNotVerifiedError
} from "@/server/ihelper-id/accounts";

const returnTo =
  "/auth/ihelper-id/authorize?client_id=mp&state=resume-after-help";
function form(value = returnTo) {
  const data = new FormData();
  data.set(
    "email",
    "qa@example.invalid"
  );
  data.set("return_to", value);
  return data;
}
function redirectedUrl() {
  return new URL(
    jest
      .mocked(redirect)
      .mock.calls.at(-1)![0],
    "https://account.invalid"
  );
}
beforeEach(() => {
  jest
    .mocked(redirect)
    .mockImplementation(
      (url: string) => {
        throw new Error(
          `REDIRECT:${url}`
        );
      }
    );
  jest
    .mocked(
      createPasswordResetTokenForEmail
    )
    .mockResolvedValue(null);
  jest
    .mocked(getAccountByEmail)
    .mockResolvedValue(null);
});

it.each([
  [
    "password recovery",
    forgotPasswordAction,
    "reset-sent"
  ],
  [
    "verification resend",
    resendVerificationAction,
    "verification-sent"
  ]
] as const)(
  "returns from %s to sign-in with the original SSO destination",
  async (_name, action, notice) => {
    await expect(
      action(form())
    ).rejects.toThrow(
      "REDIRECT:/login"
    );
    const url = redirectedUrl();
    expect(
      url.searchParams.get("notice")
    ).toBe(notice);
    expect(
      url.searchParams.get("return_to")
    ).toBe(returnTo);
  }
);

it.each([
  [
    "password recovery",
    forgotPasswordAction,
    createPasswordResetTokenForEmail,
    "/forgot-password"
  ],
  [
    "verification resend",
    resendVerificationAction,
    getAccountByEmail,
    "/resend-verification"
  ]
] as const)(
  "retains SSO context when %s fails and the helper page is retried",
  async (
    _name,
    action,
    dependency,
    pathname
  ) => {
    jest
      .mocked(dependency)
      .mockRejectedValue(
        new Error("offline")
      );
    await expect(
      action(form())
    ).rejects.toThrow(
      `REDIRECT:${pathname}`
    );
    const url = redirectedUrl();
    expect(url.pathname).toBe(pathname);
    expect(
      url.searchParams.get("return_to")
    ).toBe(returnTo);
    expect(
      url.searchParams.get("email")
    ).toBe("qa@example.invalid");
  }
);

it("retains context for the expected unverified-email recovery error", async () => {
  jest
    .mocked(
      createPasswordResetTokenForEmail
    )
    .mockRejectedValue(
      new EmailNotVerifiedError(
        "Подтвердите почту"
      )
    );
  await expect(
    forgotPasswordAction(form())
  ).rejects.toThrow(
    "REDIRECT:/forgot-password"
  );
  expect(
    redirectedUrl().searchParams.get(
      "return_to"
    )
  ).toBe(returnTo);
});

it.each([
  forgotPasswordAction,
  resendVerificationAction
])(
  "discards unsafe destinations at the Server Action boundary",
  async (action) => {
    await expect(
      action(form("//outside.invalid"))
    ).rejects.toThrow(
      "REDIRECT:/login"
    );
    expect(
      redirectedUrl().searchParams.has(
        "return_to"
      )
    ).toBe(false);
  }
);
