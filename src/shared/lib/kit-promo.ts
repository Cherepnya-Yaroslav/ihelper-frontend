/** The offer ends at midnight on January 1, Moscow time, regardless of browser timezone. */
export const KIT_PROMO_EXPIRES_AT = Date.parse("2027-01-01T00:00:00+03:00");

export function isKitPromoActive(now = Date.now()) {
  return now < KIT_PROMO_EXPIRES_AT;
}
