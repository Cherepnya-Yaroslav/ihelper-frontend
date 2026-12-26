import "server-only";
import logger from "@/lib/logger";

type QuoteLead = {
  kind?: "quote" | "service" | "contact" | "material";
  email: string;
  message?: string;
  name?: string;
  phone: string;
  serviceName?: string;
  tariffName?: string;
  shopType?: "new" | "existing";
};

export type PyrusQuoteLeadResult =
  | {
      ok: true;
      taskId: number;
    }
  | {
      ok: false;
      reason: string;
      skipped?: boolean;
    };

type PyrusConfigFailure = Extract<
  PyrusQuoteLeadResult,
  { ok: false }
>;

type PyrusConfig = {
  accessToken: string;
  apiUrl: string;
  authUrl: string;
  botId: string;
  botSecret: string;
  fallbackResponsibleIds: number[];
  formId: number;
  responsibleId: number | null;
  sourceName: string;
};

const DEFAULT_API_URL = "https://api.pyrus.com/v4";
const DEFAULT_AUTH_URL =
  "https://accounts.pyrus.com/api/v4/auth";

function readEnv(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) {
      return value;
    }
  }

  return "";
}

function parseResponsibleIds(rawValue: string) {
  const seen = new Set<number>();

  return rawValue
    .split(/[\s,;]+/)
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0)
    .filter((value) => {
      if (seen.has(value)) {
        return false;
      }

      seen.add(value);
      return true;
    });
}

function getConfig(): PyrusConfig | PyrusConfigFailure {
  const formId = Number(readEnv("PYRUS_FORM_ID"));
  const accessToken = readEnv("PYRUS_ACCESS_TOKEN");
  const botId = readEnv("PYRUS_BOT_ID");
  const botSecret = readEnv("PYRUS_BOT_SECRET");

  if (!Number.isInteger(formId) || formId <= 0) {
    return {
      ok: false,
      skipped: true,
      reason: "Pyrus CRM form is not configured"
    };
  }

  if (!accessToken && (!botId || !botSecret)) {
    return {
      ok: false,
      skipped: true,
      reason: "Pyrus CRM credentials are not configured"
    };
  }

  return {
    accessToken,
    apiUrl: readEnv("PYRUS_API_URL") || DEFAULT_API_URL,
    authUrl: readEnv("PYRUS_AUTH_URL") || DEFAULT_AUTH_URL,
    botId,
    botSecret,
    fallbackResponsibleIds: parseResponsibleIds(
      readEnv("PYRUS_FALLBACK_RESPONSIBLE_IDS")
    ),
    formId,
    responsibleId: parseResponsibleIds(
      readEnv("PYRUS_RESPONSIBLE_ID")
    )[0] || null,
    sourceName:
      readEnv("PYRUS_SITE_SOURCE_NAME") ||
      "Сайт"
  };
}

function isFailure(
  result: PyrusConfig | PyrusConfigFailure
): result is PyrusConfigFailure {
  return "ok" in result && !result.ok;
}

function buildField(
  identifier: string,
  value: unknown
) {
  const key = identifier.trim();
  if (!key) {
    return null;
  }

  const lowerKey = key.toLowerCase();
  if (lowerKey.startsWith("id:")) {
    return {
      id: Number(key.slice(3).trim()),
      value
    };
  }
  if (lowerKey.startsWith("name:")) {
    return {
      name: key.slice(5).trim(),
      value
    };
  }
  if (lowerKey.startsWith("code:")) {
    return {
      code: key.slice(5).trim(),
      value
    };
  }
  if (/^\d+$/.test(key)) {
    return {
      id: Number(key),
      value
    };
  }

  return {
    code: key,
    value
  };
}

function configuredField(
  envName: string,
  fallback: string,
  value: unknown
) {
  return buildField(
    readEnv(envName) || fallback,
    value
  );
}

function buildTaskPayload(
  lead: QuoteLead,
  config: PyrusConfig
) {
  const contactLabel = lead.name || lead.email || lead.phone;
  const taskTitle = lead.serviceName
    ? `Заявка на сервис «${lead.serviceName}» с сайта: ${contactLabel}`
    : lead.kind === "material"
      ? `Запрос материала по ИИ с сайта: ${contactLabel}`
    : lead.kind === "contact"
      ? `Заявка с сайта: ${contactLabel}`
    : `Запрос КП с сайта: ${contactLabel}`;
  const contactCells = [
    configuredField(
      "PYRUS_CRM_FIELD_CONTACT_FULL_NAME",
      "SenderName",
      lead.name || "Заявка с сайта"
    ),
    configuredField(
      "PYRUS_CRM_FIELD_CONTACT_PHONE",
      "PhoneNumberFrom",
      lead.phone
    ),
    configuredField(
      "PYRUS_CRM_FIELD_CONTACT_EMAIL",
      "ContactEmail",
      lead.email
    )
  ].filter(Boolean);

  const fields = [
    configuredField(
      "PYRUS_CRM_FIELD_LEAD_NAME",
      "id:65",
      taskTitle
    ),
    configuredField(
      "PYRUS_CRM_FIELD_REQUEST_TYPE",
      "",
      {
        choice_names: [
          readEnv("PYRUS_CRM_REQUEST_TYPE_QUOTE_NAME") ||
            "Запрос КП"
        ]
      }
    ),
    configuredField(
      "PYRUS_CRM_FIELD_STATUS",
      "Status",
      { choice_names: ["Заявки"] }
    ),
    configuredField(
      "PYRUS_CRM_FIELD_SOURCE",
      "source",
      {
        choice_names: [config.sourceName]
      }
    ),
    configuredField(
      "PYRUS_CRM_FIELD_CONTACTS",
      "contacts",
      [
        {
          row_id: 0,
          cells: contactCells
        }
      ]
    )
  ].filter(Boolean);

  return {
    form_id: config.formId,
    fields
  };
}

async function requestJson(
  url: string,
  init: RequestInit
) {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000)
  });
  const text = await response.text();
  let data: Record<string, unknown> = {};

  try {
    data = text
      ? (JSON.parse(text) as Record<string, unknown>)
      : {};
  } catch {
    data = { raw: text.slice(0, 500) };
  }

  if (!response.ok) {
    const error = new Error(
      `Pyrus API request failed with status ${response.status}`
    ) as Error & { body?: Record<string, unknown>; status?: number };
    error.body = data;
    error.status = response.status;
    throw error;
  }

  return data;
}

async function authorize(config: PyrusConfig) {
  const login = config.botId.startsWith("bot@")
    ? config.botId
    : `bot@${config.botId}`;
  const data = await requestJson(config.authUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      login,
      security_key: config.botSecret
    })
  });
  const token = data.access_token;

  if (typeof token !== "string" || !token) {
    throw new Error("Pyrus authorization response has no access token");
  }

  return token;
}

type FormField = {
  id: number;
  name?: string;
  code?: string;
  info?: {
    code?: string;
    fields?: FormField[];
    options?: { choice_id: number; choice_value: string; deleted?: boolean; fields?: FormField[] }[];
  };
};

function flattenFormFields(fields: FormField[]): FormField[] {
  return fields.flatMap((field) => [
    field,
    ...flattenFormFields(field.info?.fields ?? []),
    ...(field.info?.options ?? []).flatMap((option) => flattenFormFields(option.fields ?? []))
  ]);
}

// The REST API writes choice IDs. Sending choice names can be silently ignored.
function resolveChoiceFields(
  fields: ReturnType<typeof buildTaskPayload>["fields"],
  schema: FormField[]
) {
  const formFields = flattenFormFields(schema);
  return fields.map((field) => {
    if (!field || !field.value || typeof field.value !== "object" || !("choice_names" in field.value)) {
      return field;
    }
    const names = field.value.choice_names as string[];
    const definition = formFields.find((candidate) =>
      "id" in field ? candidate.id === field.id :
      "name" in field ? candidate.name === field.name :
      (candidate.code ?? candidate.info?.code) === field.code
    );
    const ids = names.map((name) => {
      const option = definition?.info?.options?.find((candidate) =>
        !candidate.deleted && candidate.choice_value.trim() === name.trim()
      );
      if (!option) throw new Error(`Pyrus form choice is not configured: ${name}`);
      return option.choice_id;
    });
    return { ...field, value: { choice_ids: ids } };
  });
}

async function createTask(
  config: PyrusConfig,
  lead: QuoteLead,
  token: string
) {
  const apiUrl = config.apiUrl.replace(/\/$/, "");
  const form = await requestJson(`${apiUrl}/forms/${config.formId}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` }
  });
  const payload = buildTaskPayload(lead, config);
  payload.fields = resolveChoiceFields(payload.fields, form.fields as FormField[]);
  return requestJson(`${apiUrl}/tasks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
}

async function reassignTask(
  config: PyrusConfig,
  taskId: number,
  token: string,
  responsibleId: number
) {
  return requestJson(
    `${config.apiUrl.replace(/\/$/, "")}/tasks/${taskId}/comments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ reassign_to: { id: responsibleId } })
    }
  );
}

async function withAuthorizationRetry<T>(
  config: PyrusConfig,
  token: string,
  request: (accessToken: string) => Promise<T>
) {
  try {
    return {
      result: await request(token),
      token
    };
  } catch (error) {
    if (
      (error as { status?: number }).status !== 401 ||
      !config.botId ||
      !config.botSecret
    ) {
      throw error;
    }

    const refreshedToken = await authorize(config);
    return {
      result: await request(refreshedToken),
      token: refreshedToken
    };
  }
}

async function assignTaskResponsible(
  config: PyrusConfig,
  taskId: number,
  token: string
) {
  const responsibleIds = parseResponsibleIds(
    [
      config.responsibleId?.toString() || "",
      ...config.fallbackResponsibleIds.map(String)
    ].join(",")
  );
  const rejectedIds: number[] = [];
  let currentToken = token;

  for (const responsibleId of responsibleIds) {
    try {
      const response = await withAuthorizationRetry(
        config,
        currentToken,
        (accessToken) =>
          reassignTask(config, taskId, accessToken, responsibleId)
      );
      currentToken = response.token;

      if (responsibleId !== config.responsibleId) {
        logger.warn(
          {
            taskId,
            primaryResponsibleId: config.responsibleId,
            responsibleId
          },
          "[pyrus] fallback responsible was assigned"
        );
      }

      return {
        responsibleId,
        rejectedIds,
        token: currentToken
      };
    } catch (error) {
      rejectedIds.push(responsibleId);
      logger.warn(
        { error, responsibleId, taskId },
        "[pyrus] responsible assignment was rejected"
      );
    }
  }

  return {
    responsibleId: null,
    rejectedIds,
    token: currentToken
  };
}

async function addTaskComment(
  config: PyrusConfig,
  taskId: number,
  token: string,
  lead: QuoteLead
) {
  const comment = [
    lead.tariffName
      ? `Выбранный тариф: ${lead.tariffName}`
      : lead.serviceName
      ? `Заявка на сервис «${lead.serviceName}» с сайта iHelper.`
      : lead.kind === "material"
        ? "Запрос материала по ИИ с сайта Айхелпер."
      : lead.kind === "contact"
        ? "Заявка с сайта Айхелпер."
      : "Запрос КП с сайта iHelper.",
    lead.name ? `Имя / компания: ${lead.name}` : "",
    `Телефон: ${lead.phone}`,
    lead.email ? `Email: ${lead.email}` : "",
    lead.shopType ? `Тип магазина: ${lead.shopType === "new" ? "Новый магазин" : "Действующий магазин"}` : "",
    lead.message ? `Комментарий: ${lead.message}` : ""
  ]
    .filter(Boolean)
    .join("\n");

  await addTextTaskComment(config, taskId, token, comment);
}

async function addTextTaskComment(
  config: PyrusConfig,
  taskId: number,
  token: string,
  text: string
) {
  await requestJson(
    `${config.apiUrl.replace(/\/$/, "")}/tasks/${taskId}/comments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text })
    }
  );
}

export async function createPyrusQuoteLead(
  lead: QuoteLead
): Promise<PyrusQuoteLeadResult> {
  const config = getConfig();
  if (isFailure(config)) {
    return config;
  }

  try {
    let token = config.accessToken || await authorize(config);
    const createdTask = await withAuthorizationRetry(
      config,
      token,
      (accessToken) => createTask(config, lead, accessToken)
    );
    token = createdTask.token;
    const result = createdTask.result;

    const task = result.task as { id?: unknown } | undefined;
    const taskId = Number(task?.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      throw new Error("Pyrus task creation response has no task id");
    }

    const assignment = await assignTaskResponsible(config, taskId, token);
    token = assignment.token;

    try {
      await addTaskComment(config, taskId, token, lead);

      if (assignment.rejectedIds.length && !assignment.responsibleId) {
        await addTextTaskComment(
          config,
          taskId,
          token,
          "Не удалось автоматически назначить ответственного. " +
            `Отклонённые Pyrus user id: ${assignment.rejectedIds.join(", ")}.`
        );
      }
    } catch (error) {
      logger.warn(
        error,
        "[pyrus] quote task was created but initial comment failed"
      );
    }

    return {
      ok: true,
      taskId
    };
  } catch (error) {
    logger.error(error, "[pyrus] quote task creation failed");
    return {
      ok: false,
      reason: "Pyrus CRM task creation failed"
    };
  }
}
