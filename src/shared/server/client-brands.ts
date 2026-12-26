import "server-only";
import { createHash } from "node:crypto";
import snapshot from "./data/client-brands.json";
import { normalizeClientBrands, type BrandTask, type CatalogBrand, type LogoHint } from "@/shared/lib/client-brands";
import { nextClientBrandRefreshAt } from "@/shared/lib/client-brand-schedule";

const PAGE_SIZE = 1000;
const MAX_LOGO_BYTES = 2_000_000;
const logoHints = snapshot.hints as Record<string, LogoHint>;

type Config = { formId: number; apiUrl: string; authUrl: string; login: string; secret: string; token: string };
export type BrandCatalog = { updatedAt: string; brands: CatalogBrand[] };
type LogoImage = { bytes: Uint8Array; contentType: string; md5: string };

function configFromEnv(): Config | undefined {
  const read = (key: string) => process.env[key]?.trim() ?? "";
  const id = read("PYRUS_BOT_ID");
  const login = id.startsWith("bot@") ? id : id ? `bot@${id}` : "";
  const secret = read("PYRUS_BOT_SECRET");
  const token = read("PYRUS_ACCESS_TOKEN");
  const formId = Number(read("PYRUS_FORM_ID") || "2398976");
  if (!Number.isSafeInteger(formId) || formId <= 0 || (!token && (!login || !secret))) return undefined;
  return { formId, login, secret, token, apiUrl: read("PYRUS_API_URL") || "https://api.pyrus.com/v4", authUrl: read("PYRUS_AUTH_URL") || "https://accounts.pyrus.com/api/v4/auth" };
}

function publicApiUrl(value: string, configured: string): string {
  const url = new URL(value);
  if (url.protocol !== "https:" || (url.origin !== new URL(configured).origin && !url.hostname.endsWith(".pyrus.com"))) throw new Error("Unexpected Pyrus API host");
  return url.href.replace(/\/$/u, "");
}

async function boundedBytes(response: Response, limit: number): Promise<Uint8Array> {
  if (Number(response.headers.get("content-length")) > limit) throw new Error("Pyrus response too large");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Empty Pyrus response");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) throw new Error("Pyrus response too large");
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel();
    throw error;
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

/** Images are served as passive images, never as arbitrary CRM files or active documents. */
export function logoContentType(bytes: Uint8Array): string | undefined {
  const head = Buffer.from(bytes.subarray(0, 1024));
  if (head.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (head[0] === 255 && head[1] === 216 && head[2] === 255) return "image/jpeg";
  if (/^GIF8[79]a/u.test(head.toString("ascii", 0, 6))) return "image/gif";
  if (head.toString("ascii", 0, 4) === "RIFF" && head.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (head.toString("ascii", 4, 8) === "ftyp" && /avif|avis/u.test(head.toString("ascii", 8, 32))) return "image/avif";
  const svg = Buffer.from(bytes).toString("utf8");
  if (
    /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/iu.test(svg) &&
    !/<!DOCTYPE|<!ENTITY|<script\b|<foreignObject\b|\bon\w+\s*=|(?:href\s*=\s*["']\s*(?:https?:|\/\/|javascript:))|@import|url\(\s*["']?\s*(?:https?:|\/\/|javascript:)/iu.test(svg)
  ) return "image/svg+xml";
}

/** Bootstrap once, then refresh daily at 03:00 Moscow. Per-process, coalesced cache. A failed refresh never replaces the last complete catalog. */
export function createClientBrandStore({
  fetcher = fetch,
  getConfig = configFromEnv,
  now = Date.now
}: {
  fetcher?: typeof fetch;
  getConfig?: () => Config | undefined;
  now?: () => number;
} = {}) {
  let catalog: BrandCatalog = {
    updatedAt: snapshot.updatedAt,
    brands: normalizeClientBrands(snapshot.tasks as BrandTask[], logoHints, snapshot.localLogos)
  };
  let nextAttempt = 0;
  let refresh: Promise<BrandCatalog> | undefined;
  let accessToken = "";
  let apiUrl = "";
  const images = new Map<string, LogoImage>();
  const imageRequests = new Map<string, Promise<LogoImage | undefined>>();
  let imageBytes = 0;

  async function authorize(config: Config) {
    if (!config.login || !config.secret) throw new Error("Pyrus credentials unavailable");
    const response = await fetcher(config.authUrl, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login: config.login, security_key: config.secret })
    });
    if (!response.ok) throw new Error(`Pyrus authorization HTTP ${response.status}`);
    const data = JSON.parse(Buffer.from(await boundedBytes(response, 64_000)).toString("utf8"));
    if (typeof data.access_token !== "string" || !data.access_token) throw new Error("Pyrus token missing");
    accessToken = data.access_token;
    apiUrl = publicApiUrl(data.api_url || config.apiUrl, config.apiUrl);
  }

  async function request(endpoint: string, config: Config): Promise<Response> {
    if (!apiUrl) apiUrl = publicApiUrl(config.apiUrl, config.apiUrl);
    if (!accessToken) accessToken = config.token;
    if (!accessToken) await authorize(config);
    const read = () => fetcher(`${apiUrl}/${endpoint}`, {
      cache: "no-store", signal: AbortSignal.timeout(12_000),
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    let response = await read();
    if (response.status === 401 && config.login && config.secret) {
      await authorize(config);
      response = await read();
    }
    if (!response.ok) throw new Error(`Pyrus read HTTP ${response.status}`);
    return response;
  }

  async function update(config: Config): Promise<BrandCatalog> {
    const tasks: BrandTask[] = [];
    let after = 0;
    while (true) {
      const query = new URLSearchParams({ fld14: "16", field_ids: "14,99,100,3", include_archived: "y", item_count: String(PAGE_SIZE), sort: "id" });
      if (after) query.set("id", `gt${after}`);
      const response = await request(`forms/${config.formId}/register?${query}`, config);
      const data = JSON.parse(Buffer.from(await boundedBytes(response, 4_000_000)).toString("utf8"));
      if (!Array.isArray(data.tasks)) throw new Error("Pyrus register missing");
      const page: BrandTask[] = data.tasks;
      tasks.push(...page.map((task) => ({ id: task.id, fields: task.fields?.filter((field) => [14, 99, 100, 3].includes(field.id)) })));
      if (page.length < PAGE_SIZE) break;
      const last = Math.max(...page.map((task) => task.id));
      if (!Number.isSafeInteger(last) || last <= after || tasks.length >= 20_000) throw new Error("Pyrus register pagination incomplete");
      after = last;
    }
    const brands = normalizeClientBrands(tasks, logoHints, snapshot.localLogos);
    // An explicitly empty filtered register is valid; failures are handled separately.
    catalog = { brands, updatedAt: new Date(now()).toISOString() };
    nextAttempt = nextClientBrandRefreshAt(now());
    return catalog;
  }

  async function getCatalog(): Promise<BrandCatalog> {
    if (now() < nextAttempt) return catalog;
    if (refresh) return refresh;
    const config = getConfig();
    if (!config) { nextAttempt = nextClientBrandRefreshAt(now()); return catalog; }
    refresh = update(config).catch(() => {
      // No API bodies, personal data, credentials or signed file URLs in logs.
      console.warn("[client-brands] CRM refresh unavailable; retaining the saved catalog");
      nextAttempt = nextClientBrandRefreshAt(now());
      return catalog;
    }).finally(() => { refresh = undefined; });
    return refresh;
  }

  async function getLogo(fileId: number): Promise<LogoImage | undefined> {
    await getCatalog();
    const file = catalog.brands.find((brand) => brand.logo?.id === fileId)?.logo;
    if (!file) return undefined;
    const key = `${file.id}:${file.md5}`;
    const cached = images.get(key);
    if (cached) return cached;
    if (imageRequests.has(key)) return imageRequests.get(key);
    const config = getConfig();
    if (!config) return undefined;
    const pending = (async () => {
      try {
        const response = await request(`files/download/${file.id}`, config);
        const bytes = await boundedBytes(response, MAX_LOGO_BYTES);
        const md5 = createHash("md5").update(bytes).digest("hex");
        const contentType = logoContentType(bytes);
        if (md5 !== file.md5 || !contentType) return undefined;
        const image = { bytes, contentType, md5 };
        while (images.size && (images.size >= 128 || imageBytes + bytes.length > 20_000_000)) {
          const oldest = images.keys().next().value!;
          imageBytes -= images.get(oldest)!.bytes.length;
          images.delete(oldest);
        }
        images.set(key, image); imageBytes += bytes.length;
        return image;
      } catch { return undefined; }
      finally { imageRequests.delete(key); }
    })();
    imageRequests.set(key, pending);
    return pending;
  }

  return { getCatalog, getLogo };
}

const state = globalThis as typeof globalThis & { __clientBrandStore?: ReturnType<typeof createClientBrandStore> };
export function clientBrandStore() {
  return state.__clientBrandStore ??= createClientBrandStore();
}
