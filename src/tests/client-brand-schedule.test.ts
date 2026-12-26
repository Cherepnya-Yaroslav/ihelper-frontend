/** @jest-environment node */
import { nextClientBrandRefreshAt } from "@/shared/lib/client-brand-schedule";
import { startClientBrandScheduler } from "../../runtime/client-brand-scheduler";

afterEach(() => jest.useRealTimers());

it.each([
  ["2026-12-08T02:59:59+03:00", "2026-12-08T03:00:00+03:00"],
  ["2026-12-08T03:00:00+03:00", "2026-12-09T03:00:00+03:00"],
  ["2026-12-31T23:59:00+03:00", "2027-01-01T03:00:00+03:00"]
])("schedules Moscow night correctly from %s", (from, to) => {
  expect(nextClientBrandRefreshAt(Date.parse(from))).toBe(Date.parse(to));
});

it("refreshes without visitors each night, with a single startup warmup and cleanup", async () => {
  jest.useFakeTimers({ now: new Date("2026-12-08T12:00:00+03:00") });
  const refresh = jest.fn().mockResolvedValue(undefined);
  const stop = startClientBrandScheduler(refresh);
  await jest.advanceTimersByTimeAsync(10_000);
  expect(refresh).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(15 * 60 * 60 * 1000 - 10_001);
  expect(refresh).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(refresh).toHaveBeenCalledTimes(2);
  await jest.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
  expect(refresh).toHaveBeenCalledTimes(3);
  stop();
  await jest.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
  expect(refresh).toHaveBeenCalledTimes(3);
});
