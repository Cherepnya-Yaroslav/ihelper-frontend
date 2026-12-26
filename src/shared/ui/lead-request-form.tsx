"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { isSiteDemo } from "@/shared/config/demo";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { isValidRussianPhone, PHONE_FORMAT_ERROR } from "@/shared/lib/phone";
import { MaskedPhoneInput } from "./masked-phone-input";
import styles from "./lead-request.module.css";

export const emptyDraft = {
  name: "",
  phone: "",
  email: "",
  comment: "",
  consent: false
};

type LeadDraft = typeof emptyDraft;
export type LeadStatus =
  | { type: "idle" | "submitting" }
  | { type: "error" | "success"; text: string };

type FormProps = {
  draft: LeadDraft;
  status: LeadStatus;
  update: <K extends keyof LeadDraft>(key: K, value: LeadDraft[K]) => void;
  onSubmit: () => void;
};

const messages = {
  name: "Укажите, как к вам обращаться.",
  phone: PHONE_FORMAT_ERROR,
  email: "Укажите почту в формате name@example.ru.",
  consent: "Подтвердите согласие на обработку персональных данных."
};

function invalidField(form: HTMLFormElement, draft: LeadDraft) {
  if (!draft.name.trim()) return "name";
  if (!isValidRussianPhone(draft.phone)) return "phone";
  for (const field of ["email", "consent"] as const) {
    const input = form.elements.namedItem(field);
    if (input instanceof HTMLInputElement && !input.validity.valid) return field;
  }
}

export function LeadRequestForm({ draft, status, update, onSubmit }: FormProps) {
  const form = useRef<HTMLFormElement>(null);
  const confirmation = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState<{ field: keyof typeof messages }>();
  const [checked, setChecked] = useState(false);
  const pending = status.type === "submitting";

  useEffect(() => {
    if (error) form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [error]);

  useEffect(() => {
    if (status.type === "success") confirmation.current?.focus();
  }, [status.type]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = invalidField(event.currentTarget, draft);
    if (field) {
      setError({ field });
      return;
    }
    setError(undefined);
    if (isSiteDemo) {
      setChecked(true);
      return;
    }
    onSubmit();
  }

  function fieldProps(name: keyof typeof messages) {
    const invalid = error?.field === name;
    return {
      name,
      id: "request-" + name,
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? "request-error" : undefined
    };
  }

  function feedback(name: keyof typeof messages) {
    if (error?.field !== name) return null;
    return <p id="request-error" role="alert" className={styles.error}>{messages[name]}</p>;
  }

  if (status.type === "success") {
    return (
      <div className={styles.success}>
        <p ref={confirmation} role="status" tabIndex={-1}>{status.text}</p>
        <button className="showcase-action" disabled>
          <Check aria-hidden="true" /> Заявка отправлена
        </button>
      </div>
    );
  }

  return (
    <form
      id="services-quote"
      ref={form}
      className={styles.form}
      onSubmit={submit}
      noValidate
      aria-describedby="lead-description"
      aria-busy={pending}
      onChange={(event) => {
        if (checked) setChecked(false);
        if (error && event.target instanceof HTMLInputElement && event.target.name === error.field) {
          setError(undefined);
        }
      }}
    >
      <h3 className={styles.title}>Ваши контакты</h3>
      <fieldset className={styles.fields} disabled={pending}>
        <div>
          <label htmlFor="request-name">Имя</label>
          <input
            {...fieldProps("name")}
            autoComplete="name"
            required
            maxLength={200}
            placeholder="Как вас зовут?"
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
          />
          {feedback("name")}
        </div>
        <div>
          <label htmlFor="request-phone">Телефон</label>
          <MaskedPhoneInput
            {...fieldProps("phone")}
            required
            value={draft.phone}
            onValueChange={(value) => update("phone", value)}
          />
          {feedback("phone")}
        </div>
        <div className={styles.full}>
          <label htmlFor="request-email">Электронная почта</label>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            required
            pattern=".+@.+[.].+"
            maxLength={320}
            placeholder="name@example.ru"
            value={draft.email}
            onChange={(e) => update("email", e.target.value)}
          />
          {feedback("email")}
        </div>
        <div className={styles.full}>
          <div className={styles.commentLabel}>
            <label htmlFor="request-comment">Комментарий</label>
            <span id="request-comment-hint">(необязательно)</span>
            <span aria-hidden="true">{draft.comment.length} / 500</span>
          </div>
          <textarea
            id="request-comment"
            aria-describedby="request-comment-hint"
            name="comment"
            maxLength={500}
            rows={3}
            placeholder="Расскажите о проекте и задаче"
            value={draft.comment}
            onChange={(e) => update("comment", e.target.value)}
          />
        </div>
      </fieldset>
      <div>
        <label className={styles.consent}>
          <input
            {...fieldProps("consent")}
            type="checkbox"
            required
            disabled={pending}
            checked={draft.consent}
            onChange={(e) => update("consent", e.target.checked)}
          />
          <span>
            Согласен с{" "}
            <Link href="/documents/privacy" target="_blank" rel="noopener noreferrer">
              условиями обработки персональных данных
            </Link>
          </span>
        </label>
        {feedback("consent")}
        {isSiteDemo && (
          <p role="status" className={styles.demo}>
            {checked ? "Поля заполнены верно. Заявка не отправлена." : "Демоверсия. Данные никуда не отправляются."}
          </p>
        )}
      </div>
      {status.type === "error" && !error && (
        <p role="alert" className={styles.error}>{status.text}</p>
      )}
      <button
        type="submit"
        className="showcase-action"
        disabled={pending}
        aria-label={isSiteDemo ? undefined : pending ? "Отправляем…" : "Оставить заявку →"}
      >
        {isSiteDemo ? (
          <>Проверить заявку {checked ? <Check aria-hidden /> : <ArrowRight aria-hidden />}</>
        ) : pending ? (
          <><LoaderCircle aria-hidden="true" className={styles.spinner} /> Отправляем…</>
        ) : (
          <>Оставить заявку <ArrowRight aria-hidden="true" /></>
        )}
      </button>
    </form>
  );
}
