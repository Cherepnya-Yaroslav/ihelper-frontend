import { brandInitials, brandWebsite, normalizeClientBrands, publicClientBrands, type BrandTask, type LogoHint } from "@/shared/lib/client-brands";
import snapshot from "@/shared/server/data/client-brands.json";
import published from "@/widgets/landing/config/client-brands.json";

function task(id: number, name: string, website = "", status = 16): BrandTask {
  return { id, fields: [{ id: 99, value: name }, { id: 3, value: website }, { id: 14, value: { choice_id: status } }] };
}

it("publishes only explicitly filled cooperating brands, never task subjects or other fields", () => {
  const hidden = { id: 9, subject: "Private company", fields: [{ id: 14, value: { choice_id: 16 } }, { id: 65, value: "Private contact" }] };
  const result = publicClientBrands(normalizeClientBrands([task(1, "Brand", "https://brand.ru"), task(2, "Former", "", 17), hidden]));
  expect(result).toEqual([{ id: expect.any(String), name: "Brand", website: "https://brand.ru/" }]);
  expect(JSON.stringify(result)).not.toMatch(/Private|subject|fields|choice_id/);
});

it("merges exact duplicates and missing destinations, but keeps different Sundays websites", () => {
  const result = normalizeClientBrands([
    task(1, "Lite-Mobile"), task(2, "Lite-Mobile", "https://lite-mobile.ru"), task(3, "lite-mobile", "https://www.lite-mobile.ru"),
    task(4, "Sundays", "https://сандэйс.рф/"), task(5, "SUNDAYS", "http://sundays-sport.ru/")
  ]);
  expect(result).toHaveLength(3);
  expect(result[0].website).toBe("https://lite-mobile.ru/");
  expect(new Set(result.map(x => x.id)).size).toBe(3);
  expect(result.filter(x => x.name.toLowerCase() === "sundays")).toHaveLength(2);
});

it("splits multi-brand cards and does not attach one brand's website or logo to its neighbour", () => {
  const item = task(1, "Kinderovich; Активный сезон", "https://active-season.ru/");
  const md5 = "a".repeat(32);
  item.fields!.push({ id: 100, value: [{ id: 33, name: "Kinderovich-Активный-сезон.svg", size: 100, md5 }] });
  const result = normalizeClientBrands([item], { [md5]: { brand: "Активный сезон", tone: "dark" } });
  expect(result[0]).not.toHaveProperty("website");
  expect(result[0]).not.toHaveProperty("logoSrc");
  expect(result[1]).toMatchObject({ website: "https://active-season.ru/", logoTone: "dark", logoSrc: `/api/public/client-brands/logos/33?v=${md5}` });
});

it.each(["javascript:alert(1)", "https://user:password@brand.ru/", "http://127.0.0.1/", "http://192.168.0.1/", "http://172.20.1.1/", "https://brand.local/", "https://brand.ru/?access_token=secret"])("does not publish unsafe website %s", (url) => {
  expect(brandWebsite(url)).toBeUndefined();
});

it("covers every approved CRM brand in the public snapshot, with verified logo mappings", () => {
  const result = normalizeClientBrands(snapshot.tasks, snapshot.hints as Record<string, LogoHint>, snapshot.localLogos);
  expect(snapshot.tasks).toHaveLength(78);
  expect(result).toHaveLength(82);
  expect(new Set(result.map(x => x.id)).size).toBe(82);
  expect(result.filter(x => x.logoSrc)).toHaveLength(30);
  expect(result.filter(x => x.website)).toHaveLength(63);
  expect(publicClientBrands(result)).toEqual(published.brands);
  for (const name of snapshot.tasks.flatMap(t => String(t.fields.find(f => f.id === 99)?.value ?? "").split(/\s*;\s*/))) {
    expect(result.some(x => x.name.toLowerCase() === name.toLowerCase())).toBe(true);
  }
  expect(result.find(x => x.name === "ЕСТЬ ИДЕЯ")).not.toHaveProperty("logoSrc");
  expect(result.find(x => x.name === "PROFI&HOBBY")).toHaveProperty("logoSrc");
});

it("uses readable initials rather than inventing a brand logo", () => {
  expect(brandInitials("Активный сезон")).toBe("АС");
  expect(brandInitials("SmartTehnik")).toBe("SM");
});
