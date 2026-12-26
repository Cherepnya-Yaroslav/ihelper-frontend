export type ClientBrand = {
  id: string;
  name: string;
  website?: string;
  logoSrc?: string;
  logoTone?: "light" | "dark" | "neutral";
};

export type BrandLogo = {
  id: number;
  name: string;
  md5: string;
  size: number;
};

export type BrandTask = {
  id: number;
  fields?: { id: number; value?: unknown }[];
};

export type LogoHint = {
  brand?: string;
  tone?: ClientBrand["logoTone"];
};

export type CatalogBrand = ClientBrand & { logo?: BrandLogo };

export function brandKey(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("ru").replace(/\s+/gu, " ").trim();
}

/** Only public HTTP(S) websites are published; credentials and local addresses are rejected. */
export function brandWebsite(value: string): string | undefined {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      !["https:", "http:"].includes(url.protocol) || url.username || url.password ||
      !host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") ||
      /^(?:localhost|127\.|10\.|169\.254\.|192\.168\.|0\.|172\.(?:1[6-9]|2\d|3[01])\.)/u.test(host) ||
      [...url.searchParams.keys()].some((key) => /^(?:token|access_token|password|secret|security_key|authorization)$/iu.test(key))
    ) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

function comparable(value: string): string {
  return brandKey(value).replace(/&/gu, "and").replace(/[^\p{L}\p{N}]/gu, "");
}

function hostKey(website?: string): string {
  return website ? new URL(website).hostname.replace(/^www\./u, "") : "";
}

function nameMatches(value: string, name: string): boolean {
  const alias = brandKey(name) === "активный сезон" ? "activeseason" : comparable(name);
  return !!alias && comparable(value).includes(alias);
}

function idFor(value: string): string {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  return `brand-${(hash >>> 0).toString(36)}`;
}

function filesIn(value: unknown): BrandLogo[] {
  if (!Array.isArray(value)) return [];
  return value.filter((file): file is BrandLogo =>
    file && Number.isSafeInteger(file.id) && file.id > 0 &&
    typeof file.name === "string" && /\.(?:svg|png|jpe?g|webp|gif|avif)$/iu.test(file.name) &&
    typeof file.md5 === "string" && /^[a-f\d]{32}$/iu.test(file.md5) &&
    Number.isFinite(file.size) && file.size > 0 && file.size <= 2_000_000
  ).map((file) => ({ id: file.id, name: file.name, md5: file.md5.toLowerCase(), size: file.size }));
}

/** A missing website is merged only when the same name has one unambiguous destination. */
export function normalizeClientBrands(
  tasks: BrandTask[],
  hints: Record<string, LogoHint> = {},
  localLogos: Record<string, string> = {}
): CatalogBrand[] {
  const entries: CatalogBrand[] = [];
  for (const task of [...tasks].sort((a, b) => a.id - b.id)) {
    const field = (id: number) => task.fields?.find((value) => value.id === id)?.value;
    const status = field(14) as { choice_id?: number; choice_ids?: number[] } | undefined;
    if (status?.choice_id !== 16 && !status?.choice_ids?.includes(16)) continue;
    const rawName = field(99);
    if (typeof rawName !== "string") continue;
    const names = [...new Set(rawName.split(/\s*;\s*/u).map((name) => name.trim()).filter(Boolean))];
    const rawSites = field(3);
    const sites = typeof rawSites === "string"
      ? [...rawSites.matchAll(/https?:\/\/[^\s]+/giu)].map((match) => brandWebsite(match[0].replace(/[;,]+$/u, ""))).filter((url): url is string => !!url)
      : [];
    const files = filesIn(field(100));
    for (const name of names) {
      const matchedSites = sites.filter((site) => nameMatches(new URL(site).hostname, name));
      const website = matchedSites[0] ?? (names.length === 1 ? sites[0] : undefined);
      const logo = files.find((file) => {
        const assignedBrand = hints[file.md5]?.brand;
        if (assignedBrand) return brandKey(assignedBrand) === brandKey(name);
        if (names.length === 1) return true;
        const matches = names.filter((brand) => nameMatches(file.name.replace(/\.[^.]+$/u, ""), brand));
        return matches.length === 1 && matches[0] === name;
      });
      entries.push({
        id: "", name, ...(website ? { website } : {}),
        ...(logo ? {
          logo,
          logoSrc: localLogos[logo.md5] ?? `/api/public/client-brands/logos/${logo.id}?v=${logo.md5}`,
          logoTone: hints[logo.md5]?.tone ?? "neutral"
        } : {})
      });
    }
  }
  const destinations = new Map<string, Set<string>>();
  for (const entry of entries) {
    const key = brandKey(entry.name);
    const hosts = destinations.get(key) ?? new Set<string>();
    if (entry.website) hosts.add(hostKey(entry.website));
    destinations.set(key, hosts);
  }
  const unique = new Map<string, CatalogBrand>();
  for (const entry of entries) {
    const name = brandKey(entry.name);
    const hosts = [...(destinations.get(name) ?? [])];
    const host = hostKey(entry.website) || (hosts.length === 1 ? hosts[0] : "");
    const key = `${name}|${host}`;
    const previous = unique.get(key);
    if (!previous) unique.set(key, { ...entry, id: idFor(key) });
    else unique.set(key, {
      ...previous,
      ...(!previous.website && entry.website ? { website: entry.website } : {}),
      ...(!previous.logo && entry.logo ? { logo: entry.logo, logoSrc: entry.logoSrc, logoTone: entry.logoTone } : {})
    });
  }
  return [...unique.values()];
}

export function publicClientBrands(brands: CatalogBrand[]): ClientBrand[] {
  return brands.map(({ id, name, website, logoSrc, logoTone }) => ({
    id, name, ...(website ? { website } : {}), ...(logoSrc ? { logoSrc, logoTone } : {})
  }));
}

export function brandInitials(name: string): string {
  const words = name.trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return (words.length > 1 ? words.slice(0, 2).map((word) => Array.from(word)[0]).join("") : Array.from(words[0] ?? name).slice(0, 2).join("")).toLocaleUpperCase("ru");
}
