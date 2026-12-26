jest.mock("server-only", () => ({}), {
  virtual: true
});

jest.mock("nodemailer", () => ({
  __esModule: true,
  createTransport: jest.fn()
}));

import { createTransport } from "nodemailer";
import { sendAiMaterialEmail } from "./material-mailer";

const mockSendMail = jest.fn();
const mockCreateTransport = jest.mocked(
  createTransport
);

describe("sendAiMaterialEmail", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateTransport.mockReturnValue({
      sendMail: mockSendMail
    } as never);
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_SITE_URL: "https://ihelper-seller.com",
      EMAIL_HOST: "smtp.yandex.ru",
      EMAIL_PORT: "465",
      EMAIL_USE_SSL: "true",
      EMAIL_HOST_USER: "mailer@example.com",
      EMAIL_HOST_PASSWORD: "secret-password",
      EMAIL_FROM: "iHelper <mailer@example.com>"
    };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("sends the public site material link", async () => {
    mockSendMail.mockResolvedValue({});

    const result = await sendAiMaterialEmail({
      to: "lead@example.com",
      name: "Анна"
    });

    expect(result).toEqual({ ok: true });
    expect(mockCreateTransport).toHaveBeenCalledWith({
      host: "smtp.yandex.ru",
      port: 465,
      secure: true,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: "mailer@example.com",
        pass: "secret-password"
      }
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "iHelper <mailer@example.com>",
        to: "lead@example.com",
        text: expect.stringContaining(
          "https://ihelper-seller.com/materials/ai-marketplaces.pdf"
        ),
        html: expect.stringContaining(
          "https://ihelper-seller.com/materials/ai-marketplaces.pdf"
        )
      })
    );
  });

  it("does not create an SMTP transport when public site URL is missing", async () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;

    const result = await sendAiMaterialEmail({
      to: "lead@example.com"
    });

    expect(result).toEqual({
      ok: false,
      skipped: true,
      reason: "Public site URL is not configured"
    });
    expect(mockCreateTransport).not.toHaveBeenCalled();
  });
});
