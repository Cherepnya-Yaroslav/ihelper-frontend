// Server-side global fetch logger to surface slow/failed outbound calls.
// Runs once on import (guarded) and wraps the built-in fetch.
function sanitizeUrl(
  url: string | undefined
) {
  if (!url) {
    return url;
  }

  return url.replace(
    /\/bot[0-9]+:[A-Za-z0-9_-]+/g,
    "/bot[redacted]"
  );
}

if (typeof window === "undefined") {
  const g = globalThis as typeof globalThis & {
    __fetch_logger_installed?: boolean;
  };
  if (!g.__fetch_logger_installed) {
    const originalFetch = globalThis.fetch;
    const WARN_MS = 2000;

    globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
      const started = Date.now();
      const url =
        typeof args[0] === "string"
          ? args[0]
          : args[0] instanceof URL
          ? args[0].toString()
          : args[0]?.url;
      const safeUrl = sanitizeUrl(url);
      try {
        return await originalFetch(...args);
      } catch (err) {
        console.error(
          "[fetch][error]",
          safeUrl,
          err
        );
        throw err;
      } finally {
        const dur = Date.now() - started;
        if (dur > WARN_MS) {
          console.warn(
            "[fetch][slow]",
            `${dur}ms`,
            safeUrl
          );
        }
      }
    };

    g.__fetch_logger_installed = true;
  }
}
