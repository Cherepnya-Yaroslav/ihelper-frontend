jest.mock("server-only", () => ({}), {
  virtual: true
});
jest.mock("cross-fetch", () => ({
  __esModule: true,
  default: jest.fn()
}));
jest.mock("http-proxy-agent", () => ({
  HttpProxyAgent: jest
    .fn()
    .mockImplementation((url) => ({
      kind: "http",
      url
    }))
}));
jest.mock("https-proxy-agent", () => ({
  HttpsProxyAgent: jest
    .fn()
    .mockImplementation((url) => ({
      kind: "https",
      url
    }))
}));
jest.mock("socks-proxy-agent", () => ({
  SocksProxyAgent: jest
    .fn()
    .mockImplementation((url) => ({
      kind: "socks",
      url
    }))
}));
jest.mock("node:https", () => ({
  request: jest.fn()
}));

import { EventEmitter } from "node:events";
import { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import { request as httpsRequest } from "node:https";
import fetch from "cross-fetch";
import { SocksProxyAgent } from "socks-proxy-agent";
import { sendContactNotification } from "@/shared/server/contact-notifier";

const fetchMock = jest.mocked(fetch);
const httpsRequestMock = jest.mocked(httpsRequest);
const socksProxyAgentMock = jest.mocked(
  SocksProxyAgent
);

type MockRequest = EventEmitter & {
  write: jest.Mock;
  end: jest.Mock;
  destroy: jest.Mock;
};

function mockHttpsRequest({
  statusCode = 200,
  body = "",
  error
}: {
  statusCode?: number;
  body?: string;
  error?: Error;
} = {}) {
  const request =
    new EventEmitter() as MockRequest;

  request.write = jest.fn();
  request.destroy = jest.fn(
    (destroyError?: Error) => {
      if (destroyError) {
        request.emit("error", destroyError);
      }
    }
  );
  request.end = jest.fn(() => {
    if (error) {
      request.emit("error", error);
      return;
    }

    const callback =
      httpsRequestMock.mock.calls.at(-1)?.[2];
    const response =
      new IncomingMessage(new Socket());

    response.statusCode = statusCode;

    if (typeof callback === "function") {
      callback(response);
    }

    response.emit("data", Buffer.from(body));
    response.emit("end");
  });

  httpsRequestMock.mockReturnValue(
    request as unknown as ReturnType<
      typeof httpsRequest
    >
  );

  return request;
}

describe("sendContactNotification", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      TELEGRAM_BOT_TOKEN: "123456:secret-token",
      TELEGRAM_CHAT_ID: "-100123",
      TELEGRAM_TOPIC_ID: "42"
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("uses SOCKS proxy agent when TELEGRAM_PROXY_URL is set", async () => {
    process.env.TELEGRAM_PROXY_URL =
      "socks5h://host.docker.internal:10808";
    const request = mockHttpsRequest({
      body: "{\"ok\":true}"
    });

    const result =
      await sendContactNotification("test");

    expect(result).toEqual({ ok: true });
    expect(socksProxyAgentMock).toHaveBeenCalledWith(
      "socks5h://host.docker.internal:10808"
    );
    expect(httpsRequestMock).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({
        agent: expect.any(Object)
      }),
      expect.any(Function)
    );
    expect(request.write).toHaveBeenCalledWith(
      expect.stringContaining("\"text\":\"test\"")
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns a safe error when proxy URL is invalid", async () => {
    process.env.TELEGRAM_PROXY_URL =
      "ssh://host.docker.internal:10808";

    const result =
      await sendContactNotification("test");

    expect(result).toEqual({
      ok: false,
      reason:
        "Telegram proxy configuration is invalid"
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(httpsRequestMock).not.toHaveBeenCalled();
  });

  it("redacts token and proxy secret from delivery errors", async () => {
    process.env.TELEGRAM_PROXY_URL =
      "socks5h://user:pass@host.docker.internal:10808";
    process.env.TELEGRAM_PROXY_SECRET =
      "proxy-secret-value";
    mockHttpsRequest({
      error: new Error(
        "connect ETIMEDOUT /bot123456:secret-token/sendMessage via socks5h://user:pass@host.docker.internal:10808 proxy-secret-value"
      )
    });

    const result =
      await sendContactNotification("test");

    expect(result.ok).toBe(false);
    expect(result).toMatchObject({
      reason: expect.not.stringContaining(
        "123456:secret-token"
      )
    });
    expect(result).toMatchObject({
      reason: expect.not.stringContaining(
        "proxy-secret-value"
      )
    });
    expect(result).toMatchObject({
      reason: expect.not.stringContaining(
        "user:pass"
      )
    });
    expect(result).toMatchObject({
      reason: expect.stringContaining(
        "/bot[redacted]"
      )
    });
  });
});
