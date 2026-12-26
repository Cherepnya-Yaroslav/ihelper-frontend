import { isSiteDemo } from "@/shared/config/demo";

export async function register() {
  if (isSiteDemo || process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startReferralDeliveryLoop } = await import(
    "@/server/referrals/delivery"
  );
  startReferralDeliveryLoop();
}
