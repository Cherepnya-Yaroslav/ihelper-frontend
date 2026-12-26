const DAY_MS = 24 * 60 * 60 * 1000;

/** Next 03:00 Moscow (00:00 UTC), independent of the server/browser timezone.
 * @param {number} [now]
 */
function nextClientBrandRefreshAt(now = Date.now()) {
  return Math.floor(now / DAY_MS) * DAY_MS + DAY_MS;
}

module.exports = { nextClientBrandRefreshAt };
