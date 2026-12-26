import type { NextRequest } from "next/server";
import { GET } from "./route";
import { destroyCurrentSession } from "@/server/ihelper-id/session";
import { createYandexAuthorizeUrl } from "@/server/ihelper-id/yandex-oauth";

jest.mock("next/server", () => ({
  NextResponse: {
    redirect: (url: URL | string) => ({
      headers: {
        get: (name: string) =>
          name.toLowerCase() === "location" ? String(url) : null
      }
    })
  }
}));

jest.mock("@/server/ihelper-id/redirect", () => ({
  getIhelperIdRedirectUrl: (path: string) =>
    new URL(path, "https://ihelper-seller.com")
}));

jest.mock("@/server/ihelper-id/session", () => ({
  destroyCurrentSession: jest.fn()
}));

jest.mock("@/server/ihelper-id/yandex-oauth", () => ({
  createYandexAuthorizeUrl: jest.fn(),
  OAuthNotConfiguredError: class OAuthNotConfiguredError extends Error {}
}));

const createYandexAuthorizeUrlMock = jest.mocked(createYandexAuthorizeUrl);
const destroyCurrentSessionMock = jest.mocked(destroyCurrentSession);

function createRequest(url: string) {
  return {
    nextUrl: new URL(url)
  } as unknown as NextRequest;
}

describe("Yandex authorize route", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    createYandexAuthorizeUrlMock.mockResolvedValue(
      "https://oauth.yandex.ru/authorize?force_confirm=yes"
    );
  });

  it("ends the current IHelper ID session for a regular Yandex login", async () => {
    const response = await GET(
      createRequest(
        "https://ihelper-seller.com/auth/yandex/authorize?return_to=%2Fcabinet"
      )
    );

    expect(destroyCurrentSessionMock).toHaveBeenCalledTimes(1);
    expect(createYandexAuthorizeUrlMock).toHaveBeenCalledWith({
      returnTo: "/cabinet"
    });
    expect(response.headers.get("location")).toBe(
      "https://oauth.yandex.ru/authorize?force_confirm=yes"
    );
  });

  it("ends the current IHelper ID session before switching Yandex accounts", async () => {
    const response = await GET(
      createRequest(
        "https://ihelper-seller.com/auth/yandex/authorize?return_to=%2Fcabinet&force_confirm=true"
      )
    );

    expect(destroyCurrentSessionMock).toHaveBeenCalledTimes(1);
    expect(createYandexAuthorizeUrlMock).toHaveBeenCalledWith({
      returnTo: "/cabinet"
    });
    expect(
      createYandexAuthorizeUrlMock.mock.invocationCallOrder[0]
    ).toBeLessThan(destroyCurrentSessionMock.mock.invocationCallOrder[0]);
    expect(response.headers.get("location")).toBe(
      "https://oauth.yandex.ru/authorize?force_confirm=yes"
    );
  });
});
