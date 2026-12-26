import "server-only";
import { sendContactNotification } from "@/shared/server/contact-notifier";
import { IhelperAccount } from "./accounts";

function formatOptional(label: string, value: string) {
  return value.trim() ? `${label}: ${value.trim()}` : "";
}

export async function notifyIhelperIdRegistration(account: IhelperAccount) {
  const text = [
    "Новая регистрация Айхелпер ID",
    `ID: ${account.id}`,
    `Email: ${account.email}`,
    formatOptional("Имя", account.name),
    formatOptional("Телефон", account.phone),
    `Реферальный код: ${account.referralCode}`
  ]
    .filter(Boolean)
    .join("\n");

  return sendContactNotification(text);
}
