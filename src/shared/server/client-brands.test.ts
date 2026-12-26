jest.mock("server-only", () => ({}), { virtual: true });
import { createHash } from "node:crypto";
import { createClientBrandStore, logoContentType } from "./client-brands";
import { nextClientBrandRefreshAt } from "@/shared/lib/client-brand-schedule";
import type { BrandTask } from "@/shared/lib/client-brands";

const config = { formId: 2398976, apiUrl: "https://api.pyrus.com/v4", authUrl: "https://accounts.pyrus.com/api/v4/auth", login: "bot@test", secret: "test-secret", token: "test-token" };
const task = (id = 1): BrandTask => ({ id, fields: [{ id: 14, value: { choice_id: 16 } }, { id: 99, value: `Brand ${id}` }, { id: 3, value: `https://brand${id}.ru/` }] });
function response(data: unknown, status = 200) {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data));
  let read = false;
  return { ok: status === 200, status, headers: { get: () => null }, body: { getReader: () => ({ read: async () => read ? { done: true } : (read = true, { done: false, value: bytes }), cancel: async () => {} }) } } as unknown as Response;
}
let clock: number;
let fetcher: jest.Mock;
beforeEach(() => {
  jest.useRealTimers();
  clock = 1_800_000_000_000;
  fetcher = jest.fn();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
const store = () => createClientBrandStore({ fetcher, getConfig: () => config, now: () => clock });

it("coalesces refreshes, limits requested fields and retains the last complete list through outages", async () => {
  fetcher.mockResolvedValueOnce(response({ tasks: [task()] }));
  const cache = store();
  const [a, b] = await Promise.all([cache.getCatalog(), cache.getCatalog()]);
  expect(a).toEqual(b);
  expect(a.brands.map(x => x.name)).toEqual(["Brand 1"]);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const request = new URL(fetcher.mock.calls[0][0]);
  expect(request.searchParams.get("field_ids")).toBe("14,99,100,3");
  expect(request.searchParams.get("fld14")).toBe("16");
  clock = nextClientBrandRefreshAt(clock);
  fetcher.mockResolvedValueOnce(response({ error: "private information" }, 503));
  expect(await cache.getCatalog()).toEqual(a);
  await cache.getCatalog();
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(console.warn).toHaveBeenCalledWith("[client-brands] CRM refresh unavailable; retaining the saved catalog");
});

it("preserves the complete shipped list when credentials are not configured", async () => {
  const cache = createClientBrandStore({ fetcher, getConfig: () => undefined });
  expect((await cache.getCatalog()).brands).toHaveLength(82);
  expect(fetcher).not.toHaveBeenCalled();
});

it("re-authorizes an expired token once and accepts a valid empty cooperating register", async () => {
  fetcher.mockResolvedValueOnce(response({}, 401)).mockResolvedValueOnce(response({ access_token: "renewed", api_url: "https://api.pyrus.com/v4/" })).mockResolvedValueOnce(response({ tasks: [] }));
  expect((await store().getCatalog()).brands).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(fetcher.mock.calls[2][1].headers.Authorization).toBe("Bearer renewed");
});

it("reads beyond one full page rather than silently dropping brands", async () => {
  fetcher.mockResolvedValueOnce(response({ tasks: Array.from({ length: 1000 }, (_, i) => task(i + 1)) })).mockResolvedValueOnce(response({ tasks: [task(1001)] }));
  expect((await store().getCatalog()).brands).toHaveLength(1001);
  expect(new URL(fetcher.mock.calls[1][0]).searchParams.get("id")).toBe("gt1000");
});

it("does not replace the saved list with a partial pagination result", async () => {
  const page = { tasks: Array.from({ length: 1000 }, (_, i) => task(i + 1)) };
  fetcher.mockResolvedValueOnce(response(page)).mockResolvedValueOnce(response(page));
  expect((await store().getCatalog()).brands).toHaveLength(82);
});

it("only proxies current brand logos and verifies content and checksum before caching", async () => {
  const bytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><defs><mask id="m"><path fill="white" d="M0 0"/></mask></defs><path mask="url(#m)" d="M0 0"/></svg>');
  const md5 = createHash("md5").update(bytes).digest("hex");
  const brand = task();
  brand.fields!.push({ id: 100, value: [{ id: 123, name: "brand.svg", md5, size: bytes.length }] });
  fetcher.mockResolvedValueOnce(response({ tasks: [brand] })).mockResolvedValueOnce(response(bytes));
  const cache = store();
  expect(await cache.getLogo(456)).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(1);
  const image = await cache.getLogo(123);
  expect(image?.contentType).toBe("image/svg+xml");
  expect(Buffer.from(image!.bytes)).toEqual(bytes);
  expect(await cache.getLogo(123)).toBe(image);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("rejects corrupted logo downloads", async () => {
  const brand = task();
  brand.fields!.push({ id: 100, value: [{ id: 123, name: "brand.png", md5: "a".repeat(32), size: 100 }] });
  fetcher.mockResolvedValueOnce(response({ tasks: [brand] })).mockResolvedValueOnce(response(Buffer.from("corrupt")));
  expect(await store().getLogo(123)).toBeUndefined();
});

it.each(['<html>error</html>', '<svg><script>alert(1)</script></svg>', '<svg onload="alert(1)"/>', '<svg><image href="https://example.ru/a"/></svg>', '<!DOCTYPE svg><svg/>'])("rejects active or non-image logo content", svg => {
  expect(logoContentType(Buffer.from(svg))).toBeUndefined();
});

it("keeps one catalog throughout the day and refreshes at 03:00 Moscow", async () => {
  clock = Date.parse("2026-12-08T03:00:00+03:00");
  fetcher.mockResolvedValueOnce(response({ tasks: [task(1)] })).mockResolvedValueOnce(response({ tasks: [task(2)] }));
  const cache = store();
  await cache.getCatalog();
  clock = Date.parse("2026-12-09T02:59:59+03:00");
  expect((await cache.getCatalog()).brands[0].name).toBe("Brand 1");
  expect(fetcher).toHaveBeenCalledTimes(1);
  clock += 1000;
  expect((await cache.getCatalog()).brands[0].name).toBe("Brand 2");
  expect(fetcher).toHaveBeenCalledTimes(2);
});
