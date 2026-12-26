import {
  isDjangoPbkdf2Sha256Hash,
  verifyPassword
} from "./password";

describe("IHelper ID password verification", () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  it("verifies bcrypt hashes without requiring rehash", async () => {
    const hash =
      "$2b$04$UQxdhHOS2tJXa4q7W/mkH.DkLbxBZwrfO7lmIHcAATc4kueviFUiC";

    await expect(verifyPassword("current-password", hash)).resolves.toEqual({
      ok: true,
      needsRehash: false
    });
    await expect(verifyPassword("wrong-password", hash)).resolves.toEqual({
      ok: false,
      needsRehash: false
    });
  });

  it("verifies Django pbkdf2_sha256 hashes and marks them for rehash", async () => {
    const djangoHash =
      "pbkdf2_sha256$720000$migrationsalt$cprOu95/2LcmKD9jfOgfcAqcblxsPSTv54ZpQPb9pzE=";

    expect(isDjangoPbkdf2Sha256Hash(djangoHash)).toBe(true);
    await expect(verifyPassword("learn-password", djangoHash)).resolves.toEqual({
      ok: true,
      needsRehash: true
    });
    await expect(verifyPassword("wrong-password", djangoHash)).resolves.toEqual({
      ok: false,
      needsRehash: false
    });
  });
});
