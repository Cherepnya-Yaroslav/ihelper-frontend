export const PHONE_FORMAT_ERROR =
  "Введите телефон в формате 89009009090 или +79009009090.";

const PHONE_WITH_EIGHT_PATTERN = /^8\d{10}$/;
const PHONE_WITH_PLUS_SEVEN_PATTERN = /^\+7\d{10}$/;

export function sanitizeRussianPhoneInput(
  value: string
) {
  const trimmedStart = value.trimStart();
  const startsWithPlus =
    trimmedStart.startsWith("+");
  const digits = value.replace(/\D/g, "");
  const limitedDigits = digits.slice(0, 11);

  return startsWithPlus
    ? `+${limitedDigits}`
    : limitedDigits;
}

export function normalizeRussianPhone(
  value: string
) {
  const phone = value.trim();

  if (PHONE_WITH_EIGHT_PATTERN.test(phone)) {
    return `+7${phone.slice(1)}`;
  }

  if (PHONE_WITH_PLUS_SEVEN_PATTERN.test(phone)) {
    return phone;
  }

  return phone;
}

export function isValidRussianPhone(value: string) {
  const phone = value.trim();

  return (
    PHONE_WITH_EIGHT_PATTERN.test(phone) ||
    PHONE_WITH_PLUS_SEVEN_PATTERN.test(phone)
  );
}
