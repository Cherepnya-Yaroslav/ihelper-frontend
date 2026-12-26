export interface LeadRequest {
  name?: string;
  phone: string;
  email?: string;
  message: string;
  shopType?: "new" | "existing";
  material?: "ai_marketplaces";
  requestType?: "quote" | "service";
  serviceName?: string;
  tariffId?: string;
}
export async function sendLead(
  payload: LeadRequest
): Promise<{
  materialEmail?: { ok: boolean };
  materialUrl?: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch("/api/contact/lead", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, consent: "accepted" })
    });
    const result = await response.json();
    if (!response.ok || !result?.ok) {
      throw new Error(
        typeof result?.error === "string"
          ? result.error
          : "Не удалось отправить заявку. Попробуйте позже."
      );
    }
    return result;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("Не получили подтверждение отправки. Данные остались в форме. Попробуйте позже.");
    }
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error("Не удалось отправить заявку. Проверьте подключение и повторите попытку.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
