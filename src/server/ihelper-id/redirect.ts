import "server-only";
import { getIhelperIdPublicUrl } from "./config";

export function getIhelperIdRedirectUrl(path: string) {
  const publicUrl = getIhelperIdPublicUrl();
  const url = new URL(path || "/", publicUrl);

  if (url.origin !== new URL(publicUrl).origin) {
    return new URL("/", publicUrl);
  }

  return url;
}
