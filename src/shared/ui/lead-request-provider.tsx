"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { Mail, Phone } from "lucide-react";
import { CatalogDialog } from "./catalog-dialog";
import { LeadRequestForm, emptyDraft, type LeadStatus } from "./lead-request-form";
import { sendLead } from "@/shared/lib/submit-lead";
import { normalizeRussianPhone } from "@/shared/lib/phone";
import {
  offers,
  serviceGroups,
  resolveServiceId,
  tariffCards
} from "@/widgets/services/config/services";
import { platforms } from "@/widgets/cases/config/catalog";
import styles from "./lead-request.module.css";

export interface LeadContext {
  serviceId?: string;
  category?: string;
  platform?: string;
  caseId?: string;
  caseName?: string;
}
interface RequestState {
  context: LeadContext;
  revision: number;
  pushed: boolean;
}
const LeadRequestContext =
  createContext<{
    openLead: (
      context?: LeadContext
    ) => void;
  } | null>(null);
const historyKey = "ihelperLeadRequest";
const legacyAnchors = new Set([
  "#services-contacts",
  "#services-quote",
  "#lead-form"
]);

/** One form above every route. Drafts stay in memory; contact data never enters the URL. */
export function LeadRequestProvider({
  children
}: {
  children: ReactNode;
}) {
  const [request, setRequest] =
    useState<RequestState | null>(null);
  const revision = useRef(0);
  const pushed = useRef(false);
  const openLead = useCallback(
    (context: LeadContext = {}) => {
      const alreadyOpen =
        window.history.state?.[
          historyKey
        ];
      const state = {
        context,
        revision: ++revision.current,
        pushed: alreadyOpen
          ? Boolean(alreadyOpen.pushed)
          : true
      };
      pushed.current = state.pushed;
      window.history[
        alreadyOpen
          ? "replaceState"
          : "pushState"
      ](
        {
          ...window.history.state,
          [historyKey]: state
        },
        "",
        window.location.href
      );
      setRequest(state);
    },
    []
  );
  const closeLead = useCallback(() => {
    setRequest(null);
    if (
      pushed.current &&
      window.history.state?.[historyKey]
    ) {
      pushed.current = false;
      window.history.back();
    } else {
      const state = {
        ...window.history.state
      };
      delete state[historyKey];
      window.history.replaceState(
        state,
        "",
        window.location.href
      );
    }
  }, []);
  useEffect(() => {
    const sync = () => {
      const url = new URL(
        window.location.href
      );
      const legacy =
        url.searchParams.get(
          "modal"
        ) === "start" ||
        legacyAnchors.has(url.hash);
      if (
        url.searchParams.get(
          "request"
        ) === "1" ||
        legacy
      ) {
        const context = {
          serviceId:
            url.searchParams.get(
              "service"
            ) ?? undefined
        };
        url.searchParams.delete(
          "request"
        );
        if (
          url.searchParams.get(
            "modal"
          ) === "start"
        )
          url.searchParams.delete(
            "modal"
          );
        if (legacyAnchors.has(url.hash))
          url.hash = "";
        const state = {
          context,
          revision: ++revision.current,
          pushed: false
        };
        window.history.replaceState(
          {
            ...window.history.state,
            [historyKey]: state
          },
          "",
          url.pathname +
            url.search +
            url.hash
        );
        pushed.current = false;
        setRequest(state);
      } else {
        const state = window.history
          .state?.[historyKey] as
          | RequestState
          | undefined;
        pushed.current = Boolean(
          state?.pushed
        );
        if (state)
          revision.current = Math.max(
            revision.current,
            state.revision
          );
        setRequest(state ?? null);
      }
    };
    sync();
    window.addEventListener(
      "popstate",
      sync
    );
    window.addEventListener(
      "hashchange",
      sync
    );
    return () => {
      window.removeEventListener(
        "popstate",
        sync
      );
      window.removeEventListener(
        "hashchange",
        sync
      );
    };
  }, []);
  return (
    <LeadRequestContext.Provider
      value={{ openLead }}
    >
      {children}
      <LeadRequestDialog
        request={request}
        onClose={closeLead}
      />
    </LeadRequestContext.Provider>
  );
}

export function useLeadRequest() {
  const context = useContext(
    LeadRequestContext
  );
  if (!context)
    throw new Error(
      "LeadRequestProvider is required for application buttons"
    );
  return context;
}

function LeadIntro() {
  return (
    <>
      <p id="lead-description" className={styles.description}>
        Менеджер свяжется с вами, уточнит задачу и подготовит предложение.
      </p>
      <svg className={styles.plane} viewBox="0 0 300 225" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="plane-wing" x1="0" y1="0" x2=".8" y2="1">
            <stop stopColor="#629dff" />
            <stop offset="1" stopColor="#1553df" />
          </linearGradient>
          <linearGradient id="plane-fold" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#1847c8" />
            <stop offset="1" stopColor="#92c1ff" />
          </linearGradient>
        </defs>
        <path d="M10 199c54-7 76-61 40-57-32 4-11 60 42 39l24-11" stroke="#78a8ff" strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round" fill="none" />
        <path d="M38 94 269 24 110 127 38 102Q29 98 38 94Z" fill="url(#plane-fold)" />
        <path d="m110 127 159-103-122 126-8 40q-3 6-6 0Z" fill="#163794" />
        <path d="M110 127 269 24 139 142l-4 51Z" fill="url(#plane-fold)" />
        <path d="m135 193 4-51 40 14Z" fill="#0b2f99" />
        <path d="M139 142 267 24q6-3 4 5l-54 150q-2 6-8 3Z" fill="url(#plane-wing)" />
        <path d="M139 142 267 24 150 140l61 42Z" fill="#9dcaff" opacity=".55" />
      </svg>
      <address className={styles.contacts}>
        <a href="tel:+79200014157">
          <Phone aria-hidden="true" size={18} />
          +7 920 001-41-57
        </a>
        <a href="mailto:info@ihelper-team.com">
          <Mail aria-hidden="true" size={18} />
          info@ihelper-team.com
        </a>
      </address>
    </>
  );
}

function LeadRequestDialog({
  request,
  onClose
}: {
  request: RequestState | null;
  onClose: () => void;
}) {
  const [draft, setDraft] =
    useState(emptyDraft);
  const [status, setStatus] =
    useState<LeadStatus>({ type: "idle" });
  const statusRef = useRef(status);
  statusRef.current = status;
  const submitting = useRef(false);
  const autoComment = useRef("");
  const previousRevision = useRef<
    number | undefined
  >(undefined);
  const context =
    request?.context ?? {};
  const group = serviceGroups.find(
    (entry) =>
      entry.id ===
      resolveServiceId(
        context.serviceId ??
          context.category ??
          ""
      )
  );
  const offer = context.serviceId
    ? (offers.find(
        (entry) =>
          entry.id === context.serviceId
      ) ??
      (group?.offerIds.length === 1
        ? offers.find(
            (entry) =>
              entry.id ===
              group.offerIds[0]
          )
        : undefined))
    : undefined;
  const platform = platforms.find(
    (entry) =>
      entry.id === context.platform
  );
  const serviceName =
    offer?.name ?? group?.title;
  const prefix = [
    serviceName
      ? `Услуга: ${serviceName}`
      : "",
    context.platform
      ? `Площадка: ${platform?.name ?? context.platform}`
      : "",
    context.caseId
      ? `Кейс: ${context.caseName ?? context.caseId}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");

  useEffect(() => {
    if (
      !request ||
      previousRevision.current ===
        request.revision
    )
      return;
    previousRevision.current =
      request.revision;
    const previous =
      autoComment.current;
    autoComment.current = prefix;
    const wasSuccess =
      statusRef.current.type ===
      "success";
    setDraft((current) => {
      const base = wasSuccess
        ? emptyDraft
        : current;
      const body =
        previous &&
        (base.comment === previous ||
          base.comment.startsWith(
            `${previous}\n`
          ))
          ? base.comment
              .slice(previous.length)
              .replace(/^\n/, "")
          : base.comment;
      const combined = [prefix, body]
        .filter(Boolean)
        .join("\n");
      return {
        ...base,
        comment:
          combined.length <= 500
            ? combined
            : body
      };
    });
    if (!submitting.current)
      setStatus({ type: "idle" });
  }, [request, prefix]);

  function update<
    K extends keyof typeof emptyDraft
  >(
    key: K,
    value: (typeof emptyDraft)[K]
  ) {
    setDraft((current) => ({
      ...current,
      [key]: value
    }));
  }
  async function submit() {
    if (submitting.current || status.type === "success") return;
    submitting.current = true;
    setStatus({ type: "submitting" });
    try {
      await sendLead({
        name: draft.name.trim(),
        phone: normalizeRussianPhone(
          draft.phone
        ),
        email: draft.email.trim(),
        requestType: context.category
          ? "service"
          : "quote",
        tariffId: tariffCards.find(
          (entry) =>
            entry.id === offer?.id
        )?.id,
        serviceName,
        message: [
          context.category
            ? "Заявка из раздела Кейсы."
            : "Заявка с сайта.",
          ...(offer
            ? [
                `Контекст перехода: ${offer.name} — ${offer.price}`
              ]
            : []),
          ...(prefix ? [prefix] : []),
          ...(context.caseId
            ? [
                `Кейс: ${context.caseId}`
              ]
            : []),
          ...(draft.comment.trim() ? [`Комментарий: ${draft.comment.trim()}`] : []),
          "Согласие с обработкой персональных данных получено."
        ].join("\n")
      });
      setStatus({
        type: "success",
        text: "Заявка принята. Мы свяжемся с вами для уточнения деталей."
      });
    } catch (error) {
      setStatus({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Не удалось отправить заявку."
      });
    } finally {
      submitting.current = false;
    }
  }

  if (!request) return null;
  return (
    <CatalogDialog
      title="Оставить заявку"
      intro={<LeadIntro />}
      size="form"
      onClose={onClose}
    >
      <LeadRequestForm
        draft={draft}
        status={status}
        update={update}
        onSubmit={submit}
      />
    </CatalogDialog>
  );
}
