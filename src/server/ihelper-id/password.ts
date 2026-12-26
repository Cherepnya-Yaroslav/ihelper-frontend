import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const PASSWORD_MIN_LENGTH = 8;
const DJANGO_PBKDF2_SHA256_ALGORITHM = "pbkdf2_sha256";
const DJANGO_PBKDF2_SHA256_KEY_LENGTH = 32;

export type PasswordVerificationResult = {
  ok: boolean;
  needsRehash: boolean;
};

export function assertPasswordPolicy(password: string) {
  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new Error("Пароль должен быть не короче 8 символов");
  }
}

export function isDjangoPbkdf2Sha256Hash(passwordHash: string) {
  return passwordHash.startsWith(`${DJANGO_PBKDF2_SHA256_ALGORITHM}$`);
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function verifyDjangoPbkdf2Sha256(
  password: string,
  passwordHash: string
) {
  const [algorithm, iterationsRaw, salt, checksum] = passwordHash.split("$");
  const iterations = Number.parseInt(iterationsRaw || "", 10);
  if (
    algorithm !== DJANGO_PBKDF2_SHA256_ALGORITHM ||
    !Number.isFinite(iterations) ||
    iterations <= 0 ||
    !salt ||
    !checksum
  ) {
    return false;
  }

  const derived = crypto
    .pbkdf2Sync(
      password,
      salt,
      iterations,
      DJANGO_PBKDF2_SHA256_KEY_LENGTH,
      "sha256"
    )
    .toString("base64");

  return safeEqual(derived, checksum);
}

export async function hashPassword(password: string) {
  assertPasswordPolicy(password);
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<PasswordVerificationResult> {
  if (isDjangoPbkdf2Sha256Hash(passwordHash)) {
    const ok = verifyDjangoPbkdf2Sha256(password, passwordHash);
    return {
      ok,
      needsRehash: ok
    };
  }

  try {
    return {
      ok: bcrypt.compareSync(password, passwordHash),
      needsRehash: false
    };
  } catch {
    return {
      ok: false,
      needsRehash: false
    };
  }
}
