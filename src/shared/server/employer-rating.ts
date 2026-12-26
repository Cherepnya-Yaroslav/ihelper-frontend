import "server-only";
import snapshot from "../../../public/data/employer-rating.json";

export const EMPLOYER_SOURCE_URL = "https://dreamjob.ru/employers/1520102";
const REFRESH_MS = 24 * 60 * 60 * 1000;
export type EmployerRating = { rating: string; sourceUrl: string; updatedAt: string; status: "live" | "snapshot" | "stale" };

export function extractEmployerRating(html: string): string | undefined {
  const patterns = [
    /class=["'][^"']*company__indicator-number[^"']*["'][^>]*>\s*([0-5](?:[,.]\d+)?)/i,
    /"ratingValue"\s*:\s*"?([0-5](?:[,.]\d+)?)"?/i,
    /itemprop=["']ratingValue["'][^>]*content=["']([0-5](?:[,.]\d+)?)["']/i
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    const value = match ? Number(match[1].replace(",", ".")) : NaN;
    if (Number.isFinite(value) && value >= 0 && value <= 5) return value.toFixed(1);
  }
}

const state = globalThis as typeof globalThis & {
  __employerRating?: EmployerRating;
  __employerRatingNextAttempt?: number;
  __employerRatingRequest?: Promise<EmployerRating>;
};

/** Refresh on the first request after the daily TTL, without a server cron or CI side effects. */
export async function getEmployerRating(): Promise<EmployerRating> {
  const cached = state.__employerRating ?? {
    rating: snapshot.rating, sourceUrl: EMPLOYER_SOURCE_URL, updatedAt: snapshot.updatedAt, status: "snapshot" as const
  };
  if (Date.now() < (state.__employerRatingNextAttempt ?? 0)) return cached;
  if (state.__employerRatingRequest) return state.__employerRatingRequest;
  state.__employerRatingRequest = (async () => {
    try {
      const response = await fetch(EMPLOYER_SOURCE_URL, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
        headers: { Accept: "text/html", "User-Agent": "ihelper-rating-updater/1.0 (+https://ihelper-seller.com)" }
      });
      if (!response.ok) throw new Error("Rating source unavailable");
      const html = await response.text();
      if (html.length > 2_000_000) throw new Error("Unexpected rating response size");
      const rating = extractEmployerRating(html);
      if (!rating) throw new Error("Rating missing");
      const result: EmployerRating = { rating, sourceUrl: EMPLOYER_SOURCE_URL, updatedAt: new Date().toISOString(), status: "live" };
      state.__employerRating = result;
      state.__employerRatingNextAttempt = Date.now() + REFRESH_MS;
      return result;
    } catch {
      const result: EmployerRating = { ...cached, status: cached.status === "snapshot" ? "snapshot" : "stale" };
      state.__employerRating = result;
      state.__employerRatingNextAttempt = Date.now() + 15 * 60 * 1000;
      return result;
    } finally {
      state.__employerRatingRequest = undefined;
    }
  })();
  return state.__employerRatingRequest;
}
