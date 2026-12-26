const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya"
};

export function decodeSlug(value?: string): string {
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function toReadableSlug(value?: string): string {
  if (!value) return "";

  const decoded = decodeSlug(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const transliterated = decoded
    .toLowerCase()
    .split("")
    .map((char) => {
      if (CYRILLIC_TO_LATIN[char]) return CYRILLIC_TO_LATIN[char];
      if (/[a-z0-9]/.test(char)) return char;
      return "-";
    })
    .join("");

  const slug = transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || decoded;
}

const MULTI_LATIN_TO_CYRILLIC: Array<
  [string, string]
> = [
  ["sch", "щ"],
  ["sh", "ш"],
  ["ch", "ч"],
  ["yu", "ю"],
  ["ya", "я"],
  ["zh", "ж"],
  ["ts", "ц"]
];

const LATIN_TO_CYRILLIC: Record<string, string> = {
  a: "а",
  b: "б",
  c: "к",
  d: "д",
  e: "е",
  f: "ф",
  g: "г",
  h: "х",
  i: "и",
  j: "ж",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "к",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  w: "в",
  x: "кс",
  y: "ы",
  z: "з"
};

export function fromReadableSlug(
  readable?: string
): string {
  if (!readable) return "";
  const decoded = decodeSlug(readable);
  if (/[а-яё]/i.test(decoded)) return decoded;

  let result = "";
  let i = 0;
  const lower = decoded.toLowerCase();

  while (i < lower.length) {
    const slice = lower.slice(i);

    const multi = MULTI_LATIN_TO_CYRILLIC.find(
      ([latin]) => slice.startsWith(latin)
    );
    if (multi) {
      result += multi[1];
      i += multi[0].length;
      continue;
    }

    const char = lower[i];
    if (char === "-") {
      result += "-";
      i += 1;
      continue;
    }

    result += LATIN_TO_CYRILLIC[char] || char;
    i += 1;
  }

  return result;
}

function encodeBase64Url(input: string): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(input, "utf-8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }
  if (typeof btoa !== "undefined") {
    return btoa(input)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }
  return input;
}

export function decodeBase64Url(
  value: string
): string {
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(
      Math.ceil(value.length / 4) * 4,
      "="
    );
  if (typeof Buffer !== "undefined") {
    return Buffer.from(
      normalized,
      "base64"
    ).toString("utf-8");
  }
  if (typeof atob !== "undefined") {
    return atob(normalized);
  }
  return value;
}

export function buildSharePath(
  slug: string,
  locale?: string
): {
  path: string;
  readableSlug: string;
  decodedSlug: string;
  originalParam?: string;
} {
  const decodedSlug = decodeSlug(slug);
  const hasCyrillic = /[\u0400-\u04FF]/.test(decodedSlug);
  const readableSlug = hasCyrillic
    ? decodedSlug
    : toReadableSlug(decodedSlug);
  const prefix = locale ? `/${locale}` : "";
  const needsOrigParam =
    !hasCyrillic && readableSlug !== decodedSlug;
  const originalParam = needsOrigParam
    ? encodeBase64Url(decodedSlug)
    : undefined;
  const basePath = `${prefix}/blog/${readableSlug}`;
  const path = `${encodeURI(basePath)}${
    originalParam ? `?orig=${originalParam}` : ""
  }`;

  return {
    path,
    readableSlug,
    decodedSlug,
    originalParam
  };
}

export function buildShareUrl(
  baseUrl: string | null,
  slug: string,
  locale?: string
): string {
  const { path } = buildSharePath(slug, locale);
  if (!baseUrl) return path;

  try {
    return new URL(path, baseUrl).toString();
  } catch {
    return `${baseUrl}${path}`;
  }
}
