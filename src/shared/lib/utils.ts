import { keepWordsTogether } from "./typography";
import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import Typograf from "typograf";
import {
  CONSENT_COOKIE,
  MAX_AGE
} from "../constants/cookies";

export function generateKey(
  name: string,
  baseName: string,
  index: number
) {
  return `${baseName}-${name}-${index}`;
}

export function cn(
  ...inputs: ClassValue[]
) {
  return twMerge(clsx(inputs));
}

export function fixPrepositions(
  text: string
) {
  return keepWordsTogether(text);
}

export const tp = new Typograf({
  locale: ["ru", "en-US"]
});

export function getConsent():
  | "accepted"
  | "rejected"
  | null {
  if (typeof document === "undefined")
    return null;
  const v = document.cookie
    .split("; ")
    .find((c) =>
      c.startsWith("cookie_consent=")
    );
  if (!v) return null;
  const val = decodeURIComponent(
    v.split("=")[1]
  );
  return val === "accepted" ||
    val === "rejected"
    ? (val as "accepted" | "rejected")
    : null;
}

export function setConsent(
  val: "accepted" | "rejected"
) {
  document.cookie = `${CONSENT_COOKIE}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax`;
  document.cookie = `cookie_consent=${val}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax`;
}
