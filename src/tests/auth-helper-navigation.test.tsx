jest.mock("@/shared/ui/account-shell/auth-form.module.css", () => ({}));
import {
  render,
  screen,
  within
} from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthForm } from "@/app/[locale]/login/auth-form";
import ForgotPasswordPage from "@/app/[locale]/forgot-password/page";
import ResendVerificationPage from "@/app/[locale]/resend-verification/page";
import {
  authReturnTo,
  withAuthReturnTo
} from "@/shared/lib/auth-navigation";

jest.mock(
  "@/app/[locale]/login/actions",
  () => ({
    loginAction: jest.fn(),
    registerAction: jest.fn()
  })
);
jest.mock(
  "@/app/[locale]/forgot-password/actions",
  () => ({
    forgotPasswordAction: jest.fn()
  })
);
jest.mock(
  "@/app/[locale]/resend-verification/actions",
  () => ({
    resendVerificationAction: jest.fn()
  })
);
jest.mock(
  "@/shared/ui/account-shell/account-shell",
  () => ({
    AccountShell: ({
      children
    }: {
      children: ReactNode;
    }) => <>{children}</>
  })
);

const returnTo =
  "/auth/ihelper-id/authorize?client_id=mp&state=resume-after-help";
function localUrl(href: string | null) {
  return new URL(
    href!,
    "https://account.invalid"
  );
}

it("keeps the original SSO destination in both sign-in helper links", () => {
  render(
    <AuthForm
      mode="login"
      returnTo={returnTo}
      referralCode=""
    />
  );
  for (const name of [
    "Забыли пароль?",
    "Повторить письмо"
  ]) {
    const url = localUrl(
      screen
        .getByRole("link", { name })
        .getAttribute("href")
    );
    expect(
      url.searchParams.get("return_to")
    ).toBe(returnTo);
  }
});

it.each([
  [
    "password recovery",
    ForgotPasswordPage
  ],
  [
    "email verification",
    ResendVerificationPage
  ]
] as const)(
  "keeps context after a direct entry or reload of %s",
  async (_name, Page) => {
    render(
      await Page({
        searchParams: Promise.resolve({
          return_to: returnTo,
          email: "qa@example.invalid"
        })
      })
    );
    const backLink = screen.getByRole(
      "link",
      { name: /Вернуться\s+ко\s+входу/ }
    );
    const url = localUrl(
      backLink.getAttribute("href")
    );
    expect(url.pathname).toBe("/login");
    expect(
      url.searchParams.get("return_to")
    ).toBe(returnTo);
    const form =
      backLink.closest("form")!;
    expect(
      form.querySelector(
        'input[name="return_to"]'
      )
    ).toHaveValue(returnTo);
    expect(
      within(form).getByRole(
        "textbox",
        { name: "Электронная почта" }
      )
    ).toHaveValue("qa@example.invalid");
  }
);

it.each([
  "https://outside.invalid",
  "//outside.invalid",
  "/\\outside.invalid",
  "/\n/outside.invalid"
])(
  "does not carry an external or malformed return destination through helper pages: %s",
  (value) => {
    expect(authReturnTo(value)).toBe(
      ""
    );
    expect(
      withAuthReturnTo(
        "/login?notice=reset-sent&return_to=old",
        value
      )
    ).toBe("/login?notice=reset-sent");
  }
);
