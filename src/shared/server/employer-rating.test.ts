jest.mock("server-only", () => ({}), { virtual: true });
import { extractEmployerRating, getEmployerRating } from "./employer-rating";

const originalFetch = global.fetch;
const fetchMock = jest.fn();
const state = globalThis as typeof globalThis & {
  __employerRating?: unknown;
  __employerRatingNextAttempt?: number;
  __employerRatingRequest?: unknown;
};
beforeEach(() => {
  jest.useRealTimers();
  global.fetch = fetchMock;
  delete state.__employerRating;
  delete state.__employerRatingNextAttempt;
  delete state.__employerRatingRequest;
});
afterEach(() => { global.fetch = originalFetch; });

it("parses decimal comma and rejects out-of-range ratings", () => {
  expect(extractEmployerRating('<span class="company__indicator-number">4,8</span>')).toBe("4.8");
  expect(extractEmployerRating('{"ratingValue": "5.9"}')).toBeUndefined();
  expect(extractEmployerRating("temporary error")).toBeUndefined();
});

it("refreshes from the source and shares the successful cache", async () => {
  fetchMock.mockResolvedValue({ ok: true, text: async () => '{"ratingValue": "4.8"}' });
  const [first, second] = await Promise.all([getEmployerRating(), getEmployerRating()]);
  expect(first).toEqual(second);
  expect(first).toMatchObject({ rating: "4.8", status: "live" });
  expect(new Date(first.updatedAt).getTime()).toBeGreaterThan(0);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await getEmployerRating();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("retains the last successful rating and timestamp when refresh fails", async () => {
  fetchMock.mockResolvedValueOnce({ ok: true, text: async () => '{"ratingValue": "4.7"}' });
  const first = await getEmployerRating();
  state.__employerRatingNextAttempt = 0;
  fetchMock.mockRejectedValueOnce(new Error("Offline"));
  expect(await getEmployerRating()).toEqual({ ...first, status: "stale" });
  expect(await getEmployerRating()).toEqual({ ...first, status: "stale" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
