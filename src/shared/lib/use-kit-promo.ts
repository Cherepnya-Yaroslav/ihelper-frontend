"use client";

import { KIT_PROMO_EXPIRES_AT } from "./kit-promo";
import { useUntil } from "./use-until";

export function useKitPromo(initiallyVisible: boolean) {
  return useUntil(KIT_PROMO_EXPIRES_AT, initiallyVisible);
}
